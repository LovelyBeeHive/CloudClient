// CloudCore: the launcher's brain. No Electron code here, so it can be
// tested from plain Node and reused by any front end.
//
// Events:
//   'state'    { instanceId, state: 'installing' | 'running' | 'stopped' | 'error', message?, code? }
//   'progress' { instanceId, stage, done, total }
//   'log'      { instanceId, line }
const { EventEmitter } = require('events');
const { spawn } = require('child_process');
const crypto = require('crypto');
const fsp = require('fs').promises;
const path = require('path');
const { readJson, writeJson, offlineUUID } = require('./util');
const { Minecraft } = require('./minecraft');
const { ensureJava } = require('./java');
const { fabricGameVersions, installFabric } = require('./fabric');
const { searchProjects, installProject } = require('./modrinth');
const ms = require('./microsoft');
const content = require('./content');
const { listWorlds } = require('./worlds');
const skins = require('./skins');
const servers = require('./servers');

const DEFAULT_SETTINGS = { minMemory: 512, maxMemory: 4096, javaPath: '', azureClientId: '', optimizeJava: true, inGameSkins: true, servers: [] };
const CUSTOM_SKIN_LOADER = 'customskinloader';

// "Boost FPS": well-known Fabric performance mods. Ones not out yet for a version are skipped.
const PERFORMANCE_MODS = [
  ['sodium', 'Sodium', 'much faster rendering'],
  ['lithium', 'Lithium', 'faster game logic'],
  ['ferrite-core', 'FerriteCore', 'less memory use'],
  ['entityculling', 'EntityCulling', 'skips mobs and chests you can’t see'],
  ['immediatelyfast', 'ImmediatelyFast', 'faster text, HUD and maps'],
  ['modernfix', 'ModernFix', 'faster loading and less memory'],
];

// Garbage collector tuning for a game client: short, frequent pauses instead of long stutters.
// Works on every Java that Minecraft uses (8 and newer).
const OPTIMIZED_JVM_FLAGS = [
  '-XX:+UnlockExperimentalVMOptions',
  '-XX:+UseG1GC',
  '-XX:G1NewSizePercent=20',
  '-XX:G1ReservePercent=20',
  '-XX:MaxGCPauseMillis=50',
  '-XX:G1HeapRegionSize=32M',
];
const MAX_LOG_LINES = 5000;

/**
 * A brand-new game shows an accessibility "Welcome" screen first, and while it is up
 * Quick Play never connects. Turn it off so "Play" on a server goes straight in.
 */
async function skipWelcomeScreen(gameDir) {
  const file = path.join(gameDir, 'options.txt');
  const text = await fsp.readFile(file, 'utf8').catch(() => '');
  if (/^onboardAccessibility:false$/m.test(text)) return;
  const next = /^onboardAccessibility:/m.test(text)
    ? text.replace(/^onboardAccessibility:.*$/m, 'onboardAccessibility:false')
    : `${text}${text && !text.endsWith('\n') ? '\n' : ''}onboardAccessibility:false\n`;
  await fsp.writeFile(file, next);
}

class CloudCore extends EventEmitter {
  /**
   * secrets.protect / secrets.unprotect encrypt account tokens at rest
   * (Electron passes OS-keychain encryption; plain Node keeps them as-is).
   */
  constructor(dataDir, secrets = {}) {
    super();
    this.protect = secrets.protect || ((s) => s);
    this.unprotect = secrets.unprotect || ((s) => s);
    // Deleting worlds and content goes to the system trash when the host provides one.
    this.trash = secrets.trash || ((p) => fsp.rm(p, { recursive: true, force: true }));
    this.updateCache = new Map(); // instanceId -> { sha1: update }
    this.pendingLogin = null;
    this.dataDir = dataDir;
    this.instancesDir = path.join(dataDir, 'instances');
    this.minecraft = new Minecraft(dataDir);
    this.processes = new Map(); // instanceId -> child process
    this.busy = new Set(); // instanceIds being installed/launched
    this.logs = new Map(); // instanceId -> string[]
  }

  // ---------- settings ----------
  async getSettings() {
    return { ...DEFAULT_SETTINGS, ...(await readJson(path.join(this.dataDir, 'settings.json'), {})) };
  }

  async setSettings(patch) {
    const next = { ...(await this.getSettings()), ...patch };
    next.minMemory = Math.max(256, Number(next.minMemory) || DEFAULT_SETTINGS.minMemory);
    next.maxMemory = Math.max(next.minMemory, Number(next.maxMemory) || DEFAULT_SETTINGS.maxMemory);
    await writeJson(path.join(this.dataDir, 'settings.json'), next);
    return next;
  }

  // ---------- accounts ----------
  // Stored accounts can hold encrypted tokens; the UI only ever sees publicAccounts().
  async loadAccounts() {
    return readJson(path.join(this.dataDir, 'accounts.json'), { accounts: [], selected: null });
  }

  async publicAccounts(data) {
    const accounts = [];
    for (const { secrets, ...a } of data.accounts) {
      // Offline players with a custom skin get it as a data URL, so the UI can draw it.
      if (a.type === 'offline' && a.skin) a.skinUrl = await skins.readSkinDataUrl(this.dataDir, a.id);
      a.skinModel = a.skin?.model || a.skinModel || 'classic';
      accounts.push(a);
    }
    return { selected: data.selected, accounts };
  }

  async getAccounts() {
    return this.publicAccounts(await this.loadAccounts());
  }

  async saveAccounts(data) {
    await writeJson(path.join(this.dataDir, 'accounts.json'), data);
    return this.publicAccounts(data);
  }

  // ---------- skins (offline accounts) ----------
  async offlineAccount(data, id) {
    const account = data.accounts.find((a) => a.id === id);
    if (!account) throw new Error('That account no longer exists.');
    if (account.type !== 'offline') throw new Error('Microsoft accounts change their skin on minecraft.net.');
    return account;
  }

  async setSkinFromFile(accountId, file, model = 'classic') {
    const data = await this.loadAccounts();
    const account = await this.offlineAccount(data, accountId);
    await skins.saveSkin(this.dataDir, account.id, await fsp.readFile(file));
    account.skin = { model, source: path.basename(file) };
    return this.saveAccounts(data);
  }

  async setSkinFromUsername(accountId, name) {
    const data = await this.loadAccounts();
    const account = await this.offlineAccount(data, accountId);
    const { png, model, from } = await skins.skinFromUsername(name);
    await skins.saveSkin(this.dataDir, account.id, png);
    account.skin = { model, source: from };
    return this.saveAccounts(data);
  }

  async setSkinModel(accountId, model) {
    const data = await this.loadAccounts();
    const account = await this.offlineAccount(data, accountId);
    if (!account.skin) throw new Error('Pick a skin first.');
    account.skin.model = model === 'slim' ? 'slim' : 'classic';
    return this.saveAccounts(data);
  }

  async resetSkin(accountId) {
    const data = await this.loadAccounts();
    const account = await this.offlineAccount(data, accountId);
    delete account.skin;
    await fsp.rm(skins.skinFile(this.dataDir, account.id), { force: true });
    return this.saveAccounts(data);
  }

  /** Put (or clear) an offline player's skin where CustomSkinLoader looks, installing the mod if needed. */
  async prepareInGameSkin(instanceId, meta, account, settings) {
    if (account.type !== 'offline' || meta.loader !== 'fabric') return;
    const gameDir = this.instanceDir(instanceId);
    const target = path.join(gameDir, 'CustomSkinLoader', 'LocalSkin', 'skins', `${account.name}.png`);
    if (!account.skin || !settings.inGameSkins) {
      await fsp.rm(target, { force: true });
      return;
    }
    await fsp.mkdir(path.dirname(target), { recursive: true });
    await fsp.copyFile(skins.skinFile(this.dataDir, account.id), target);
    const mods = await fsp.readdir(path.join(gameDir, 'mods')).catch(() => []);
    if (mods.some((f) => /customskinloader/i.test(f))) return;
    try {
      const cache = await this.contentCache(instanceId);
      await installProject(path.join(gameDir, 'mods'), CUSTOM_SKIN_LOADER, { gameVersion: meta.gameVersion, loaders: ['fabric'], installed: new Set(), cache });
      await this.saveContentCache(instanceId, cache);
      this.log(instanceId, '[CloudClient] Added CustomSkinLoader so your skin shows in-game.');
    } catch (err) {
      this.log(instanceId, `[CloudClient] Couldn’t add CustomSkinLoader (${err.message}); your skin won’t show in-game.`);
    }
  }

  // ---------- servers ----------
  /** Partner servers (from GitHub) and the player's own saved servers, without status. */
  async listServers() {
    const [partners, settings] = await Promise.all([servers.loadPartners(), this.getSettings()]);
    const clean = (s) => ({ name: String(s.name || s.address), address: String(s.address), description: s.description ? String(s.description) : '' });
    return {
      partners: partners.filter((s) => s && s.address).map((s) => ({ ...clean(s), partner: true })),
      mine: (settings.servers || []).map(clean),
    };
  }

  pingServer(address) {
    return servers.ping(address);
  }

  async addServer({ name, address }) {
    address = String(address || '').trim();
    servers.parseAddress(address); // validates
    const settings = await this.getSettings();
    const list = (settings.servers || []).filter((s) => s.address.toLowerCase() !== address.toLowerCase());
    list.push({ name: String(name || '').trim() || address, address });
    await this.setSettings({ servers: list });
    return this.listServers();
  }

  async removeServer(address) {
    const settings = await this.getSettings();
    await this.setSettings({ servers: (settings.servers || []).filter((s) => s.address !== address) });
    return this.listServers();
  }

  async addOfflineAccount(name) {
    name = String(name || '').trim();
    if (!/^[A-Za-z0-9_]{3,16}$/.test(name)) {
      throw new Error('Usernames must be 3–16 characters: letters, numbers and _ only.');
    }
    const data = await this.loadAccounts();
    if (data.accounts.some((a) => a.type === 'offline' && a.name.toLowerCase() === name.toLowerCase())) {
      throw new Error(`You already have an account called ${name}.`);
    }
    const account = { id: crypto.randomUUID(), type: 'offline', name, uuid: offlineUUID(name) };
    data.accounts.push(account);
    data.selected = account.id;
    return this.saveAccounts(data);
  }

  async removeAccount(id) {
    const data = await this.loadAccounts();
    data.accounts = data.accounts.filter((a) => a.id !== id);
    await fsp.rm(skins.skinFile(this.dataDir, id), { force: true });
    if (data.selected === id) data.selected = data.accounts[0]?.id || null;
    return this.saveAccounts(data);
  }

  async selectAccount(id) {
    const data = await this.loadAccounts();
    if (data.accounts.some((a) => a.id === id)) data.selected = id;
    return this.saveAccounts(data);
  }

  // ---------- Microsoft accounts ----------
  /** Start sign-in. Returns the code to show the player; then call finishMicrosoftLogin(). */
  async startMicrosoftLogin() {
    this.cancelMicrosoftLogin();
    // A client ID in settings overrides the built-in one (for testing another Azure app).
    const clientId = (await this.getSettings()).azureClientId?.trim() || ms.CLIENT_ID;
    const device = await ms.startDeviceCode(clientId);
    this.pendingLogin = { clientId, device, signal: { cancelled: false } };
    const { user_code, verification_uri, expires_in } = device;
    return { userCode: user_code, verificationUri: verification_uri, expiresIn: expires_in };
  }

  /** Wait for the player to finish signing in, then save the account. */
  async finishMicrosoftLogin() {
    const login = this.pendingLogin;
    if (!login) throw new Error('No sign-in in progress.');
    try {
      const msTokens = await ms.pollDeviceCode(login.clientId, login.device, login.signal);
      const mc = await ms.minecraftFromMicrosoft(msTokens.access_token);
      return await this.saveMicrosoftAccount(mc, msTokens.refresh_token, login.clientId);
    } finally {
      if (this.pendingLogin === login) this.pendingLogin = null;
    }
  }

  cancelMicrosoftLogin() {
    if (this.pendingLogin) this.pendingLogin.signal.cancelled = true;
    this.pendingLogin = null;
  }

  async saveMicrosoftAccount(mc, refreshToken, clientId, existingId) {
    const data = await this.loadAccounts();
    let account = data.accounts.find((a) => a.id === existingId || (a.type === 'microsoft' && a.uuid === mc.uuid));
    if (!account) {
      account = { id: crypto.randomUUID(), type: 'microsoft' };
      data.accounts.push(account);
    }
    Object.assign(account, {
      name: mc.name,
      uuid: mc.uuid,
      skinUrl: mc.skinUrl,
      skinModel: mc.skinModel,
      secrets: this.protect(
        JSON.stringify({ refreshToken, clientId, mcToken: mc.mcToken, mcTokenExpiresAt: mc.mcTokenExpiresAt }),
      ),
    });
    if (!existingId) data.selected = account.id;
    return this.saveAccounts(data);
  }

  /** Token and user type for launching; refreshes Microsoft tokens when they are about to expire. */
  async launchAuth(account) {
    if (account.type !== 'microsoft') return { accessToken: '0', userType: 'legacy', account };
    let secrets;
    try {
      secrets = JSON.parse(this.unprotect(account.secrets));
    } catch {
      throw new Error('Couldn’t read the saved sign-in for this account. Remove it and sign in again.');
    }
    if (secrets.mcTokenExpiresAt - Date.now() > 10 * 60 * 1000) {
      return { accessToken: secrets.mcToken, userType: 'msa', account };
    }
    const msTokens = await ms.refreshMicrosoft(secrets.clientId, secrets.refreshToken);
    const mc = await ms.minecraftFromMicrosoft(msTokens.access_token);
    await this.saveMicrosoftAccount(mc, msTokens.refresh_token || secrets.refreshToken, secrets.clientId, account.id);
    return { accessToken: mc.mcToken, userType: 'msa', account: { ...account, name: mc.name, uuid: mc.uuid } };
  }

  // ---------- versions ----------
  async listVersions() {
    const manifest = await this.minecraft.getManifest();
    return {
      latest: manifest.latest,
      versions: manifest.versions.map(({ id, type, releaseTime }) => ({ id, type, releaseTime })),
    };
  }

  fabricGameVersions() {
    return fabricGameVersions();
  }

  // ---------- instances ----------
  instanceDir(id) {
    if (!/^[\w-]+$/.test(id)) throw new Error('Bad instance id');
    return path.join(this.instancesDir, id);
  }

  async getInstance(id) {
    const meta = await readJson(path.join(this.instanceDir(id), 'instance.json'), null);
    if (!meta) throw new Error('That instance no longer exists.');
    return meta;
  }

  async saveInstance(meta) {
    await writeJson(path.join(this.instanceDir(meta.id), 'instance.json'), meta);
    return meta;
  }

  async listInstances() {
    await fsp.mkdir(this.instancesDir, { recursive: true });
    const out = [];
    for (const entry of await fsp.readdir(this.instancesDir, { withFileTypes: true })) {
      if (!entry.isDirectory()) continue;
      const meta = await readJson(path.join(this.instancesDir, entry.name, 'instance.json'), null);
      if (meta) out.push({ ...meta, running: this.processes.has(meta.id), busy: this.busy.has(meta.id) });
    }
    return out.sort((a, b) => (b.lastPlayed || b.created).localeCompare(a.lastPlayed || a.created));
  }

  async createInstance({ name, version, loader = 'vanilla' }) {
    name = String(name || '').trim() || `Minecraft ${version}`;
    if (!version) throw new Error('Pick a Minecraft version.');
    const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 24) || 'instance';
    const id = `${slug}-${crypto.randomUUID().slice(0, 6)}`;

    const meta = {
      id,
      name,
      gameVersion: version,
      loader,
      loaderVersion: null,
      launchVersionId: version,
      created: new Date().toISOString(),
      lastPlayed: null,
      playTimeSeconds: 0,
    };
    if (loader === 'fabric') {
      const fabric = await installFabric(this.minecraft.dirs.versions, version);
      meta.loaderVersion = fabric.loaderVersion;
      meta.launchVersionId = fabric.launchVersionId;
    } else if (loader !== 'vanilla') {
      throw new Error(`The ${loader} loader is not supported yet.`);
    }

    for (const sub of ['mods', 'resourcepacks', 'shaderpacks', 'saves']) {
      await fsp.mkdir(path.join(this.instanceDir(id), sub), { recursive: true });
    }
    return this.saveInstance(meta);
  }

  async renameInstance(id, name) {
    const meta = await this.getInstance(id);
    meta.name = String(name || '').trim() || meta.name;
    return this.saveInstance(meta);
  }

  async deleteInstance(id) {
    if (this.processes.has(id) || this.busy.has(id)) throw new Error('Stop the game before deleting it.');
    await fsp.rm(this.instanceDir(id), { recursive: true, force: true });
    this.logs.delete(id);
    this.updateCache.delete(id);
  }

  // ---------- playing ----------
  getLogs(id) {
    return this.logs.get(id) || [];
  }

  log(instanceId, line) {
    const list = this.logs.get(instanceId) || [];
    list.push(line);
    if (list.length > MAX_LOG_LINES) list.splice(0, list.length - MAX_LOG_LINES);
    this.logs.set(instanceId, list);
    this.emit('log', { instanceId, line });
  }

  /** Start the game. `options.server` ("host" or "host:port") joins that server once it has loaded. */
  async launch(instanceId, options = {}) {
    if (this.processes.has(instanceId) || this.busy.has(instanceId)) return;
    this.busy.add(instanceId);
    this.logs.set(instanceId, []);
    this.emit('state', { instanceId, state: 'installing' });
    const progress = (stage, done, total) => this.emit('progress', { instanceId, stage, done, total });

    try {
      const accounts = await this.loadAccounts();
      const selected = accounts.accounts.find((a) => a.id === accounts.selected);
      if (!selected) throw new Error('Add an account before playing.');
      progress('Signing in', 0, 0);
      const auth = await this.launchAuth(selected);
      const account = auth.account;

      const meta = await this.getInstance(instanceId);
      const settings = await this.getSettings();
      const gameDir = this.instanceDir(instanceId);

      const joinServer = options.server ? servers.parseAddress(options.server) : null;
      const installed = await this.minecraft.install(meta.launchVersionId, progress);
      await this.prepareInGameSkin(instanceId, meta, account, settings);
      if (joinServer) await skipWelcomeScreen(gameDir);
      const javaPath =
        settings.javaPath ||
        (await ensureJava(
          this.minecraft.dirs.runtimes,
          installed.version.javaVersion?.component || 'jre-legacy',
          (d, t) => progress('Downloading Java', d, t),
        ));

      const args = this.minecraft.buildArguments({
        ...installed,
        gameDir,
        account,
        accessToken: auth.accessToken,
        userType: auth.userType,
        memory: { min: settings.minMemory, max: settings.maxMemory },
        extraJvm: settings.optimizeJava ? OPTIMIZED_JVM_FLAGS : [],
        joinServer,
      });

      progress('Starting game', 0, 0);
      this.log(instanceId, `[CloudClient] Launching ${meta.launchVersionId} as ${account.name}`);
      const child = spawn(javaPath, args, { cwd: gameDir });
      this.processes.set(instanceId, child);
      const started = Date.now();
      // Listeners go on before any await: a missing java fires 'error' right away.
      for (const stream of [child.stdout, child.stderr]) {
        let buffer = '';
        stream.setEncoding('utf8');
        stream.on('data', (chunk) => {
          buffer += chunk;
          const lines = buffer.split(/\r?\n/);
          buffer = lines.pop();
          for (const line of lines) this.log(instanceId, line);
        });
      }

      let ended = false;
      const finish = async (state, extra) => {
        if (ended) return;
        ended = true;
        this.processes.delete(instanceId);
        try {
          const latest = await this.getInstance(instanceId);
          latest.playTimeSeconds = (latest.playTimeSeconds || 0) + Math.round((Date.now() - started) / 1000);
          await this.saveInstance(latest);
        } catch {
          /* instance was deleted */
        }
        this.emit('state', { instanceId, state, ...extra });
      };
      child.on('error', (err) => {
        const message = err.code === 'ENOENT' ? `Java wasn't found at ${javaPath}. Check Settings → Custom Java path.` : err.message;
        this.log(instanceId, `[CloudClient] ${message}`);
        finish('error', { message });
      });
      child.on('exit', (code) => {
        this.log(instanceId, `[CloudClient] Game exited with code ${code}`);
        finish('stopped', { code });
      });

      meta.lastPlayed = new Date().toISOString();
      await this.saveInstance(meta);
      if (!ended) this.emit('state', { instanceId, state: 'running' });
    } catch (err) {
      this.log(instanceId, `[CloudClient] ${err.message}`);
      this.emit('state', { instanceId, state: 'error', message: err.message });
    } finally {
      this.busy.delete(instanceId);
    }
  }

  kill(instanceId) {
    this.processes.get(instanceId)?.kill();
  }

  killAll() {
    for (const child of this.processes.values()) child.kill();
  }

  // ---------- content (mods, resource packs, shaders) ----------
  async contentCache(instanceId) {
    return readJson(path.join(this.instanceDir(instanceId), '.cloudclient', 'content-cache.json'), {});
  }

  async saveContentCache(instanceId, cache) {
    await writeJson(path.join(this.instanceDir(instanceId), '.cloudclient', 'content-cache.json'), cache);
  }

  /**
   * Everything installed in an instance, identified on Modrinth.
   * With { checkUpdates: true } each item also gets `update` when a newer version exists.
   */
  async listContent(instanceId, { checkUpdates = false } = {}) {
    const meta = await this.getInstance(instanceId);
    const dir = this.instanceDir(instanceId);
    const items = await content.scan(dir);
    const cache = await this.contentCache(instanceId);
    let offline = false;
    try {
      if (await content.identify(items, cache)) await this.saveContentCache(instanceId, cache);
    } catch {
      offline = true;
    }
    let updates = {};
    if (checkUpdates && !offline) {
      updates = await content.findUpdates(items, cache, meta).catch(() => ({}));
      this.updateCache.set(instanceId, updates);
    } else {
      updates = this.updateCache.get(instanceId) || {};
    }
    return {
      offline,
      items: items
        .map((item) => {
          const info = cache[item.sha1] || {};
          return {
            ...item,
            id: `${item.type}/${item.file}`,
            title: info.title || item.file.replace(/\.disabled$/, '').replace(/\.(jar|zip)$/i, ''),
            projectId: info.projectId || null,
            slug: info.slug || null,
            iconUrl: info.iconUrl || null,
            author: info.author || null,
            authorAvatar: info.authorAvatar || null,
            versionNumber: info.versionNumber || null,
            update: updates[item.sha1] ? { versionNumber: updates[item.sha1].versionNumber } : null,
          };
        })
        .sort((a, b) => a.title.localeCompare(b.title)),
    };
  }

  /** Install updates for the given item ids (or every item that has one). */
  async updateContent(instanceId, ids) {
    const dir = this.instanceDir(instanceId);
    const items = await content.scan(dir);
    const cache = await this.contentCache(instanceId);
    const updates = this.updateCache.get(instanceId) || {};
    let count = 0;
    for (const item of items) {
      const update = updates[item.sha1];
      if (!update || (ids && !ids.includes(`${item.type}/${item.file}`))) continue;
      await content.applyUpdate(dir, item, update, cache);
      delete updates[item.sha1];
      count++;
    }
    await this.saveContentCache(instanceId, cache);
    return count;
  }

  resolveContent(instanceId, id) {
    const [type, ...rest] = String(id).split('/');
    const t = content.TYPES[type];
    if (!t) throw new Error('Unknown content type');
    const dir = path.join(this.instanceDir(instanceId), t.dir);
    return { dir, file: path.basename(rest.join('/')) };
  }

  async setContentEnabled(instanceId, ids, enabled) {
    for (const id of ids) {
      const { dir, file } = this.resolveContent(instanceId, id);
      const isDisabled = file.endsWith('.disabled');
      if (enabled === !isDisabled) continue;
      const next = enabled ? file.replace(/\.disabled$/, '') : `${file}.disabled`;
      await fsp.rename(path.join(dir, file), path.join(dir, next));
    }
  }

  async removeContent(instanceId, ids) {
    for (const id of ids) {
      const { dir, file } = this.resolveContent(instanceId, id);
      await this.trash(path.join(dir, file));
    }
  }

  /** Copy files the player picked or dropped into the right folders. */
  async addContentFiles(instanceId, files) {
    const added = [];
    const skipped = [];
    for (const file of files) {
      const type = content.detectType(file);
      if (!type) {
        skipped.push(path.basename(file));
        continue;
      }
      const dir = path.join(this.instanceDir(instanceId), content.TYPES[type].dir);
      await fsp.mkdir(dir, { recursive: true });
      await fsp.copyFile(file, path.join(dir, path.basename(file)));
      added.push({ type, file: path.basename(file) });
    }
    return { added, skipped };
  }

  async searchProjects({ query, projectType = 'mod', instanceId, offset, categories, sort }) {
    let gameVersion;
    let loader = 'fabric';
    if (instanceId) {
      const meta = await this.getInstance(instanceId);
      gameVersion = meta.gameVersion;
      loader = meta.loader;
    }
    return searchProjects({ query, projectType, gameVersion, loader, offset, categories, sort });
  }

  /** Project ids installed in an instance (for "Installed" badges). */
  async installedProjects(instanceId) {
    const { items } = await this.listContent(instanceId);
    return items.map((i) => i.projectId).filter(Boolean);
  }

  async installProject(instanceId, projectId, projectType = 'mod') {
    const meta = await this.getInstance(instanceId);
    const dir = this.instanceDir(instanceId);
    const cache = await this.contentCache(instanceId);
    const installed = new Set(await this.installedProjects(instanceId));
    const added = [];
    try {
      if (projectType === 'mod' || projectType === 'shader') {
        if (meta.loader === 'vanilla') throw new Error(`Vanilla instances can’t use ${projectType === 'mod' ? 'mods' : 'shaders'}. Create a Fabric instance.`);
      }
      // Shaders need Iris; install it (with Sodium) first if it's missing.
      if (projectType === 'shader' && !installed.has('YL57xq9U')) {
        await installProject(path.join(dir, 'mods'), 'iris', { gameVersion: meta.gameVersion, loaders: [meta.loader], installed, cache }, added);
      }
      const t = content.TYPES[projectType];
      await installProject(path.join(dir, t.dir), projectId, {
        gameVersion: meta.gameVersion,
        loaders: projectType === 'mod' ? [meta.loader] : projectType === 'shader' ? ['iris', 'optifine'] : undefined,
        installed,
        cache,
        depDir: path.join(dir, 'mods'),
        depLoaders: [meta.loader],
      }, added);
    } finally {
      await this.saveContentCache(instanceId, cache);
    }
    // The project the player clicked first, then what it pulled in.
    added.sort((a, b) => (b.projectId === projectId || b.slug === projectId) - (a.projectId === projectId || a.slug === projectId));
    return added;
  }

  /** Install the performance mod pack. Returns what was added and what had no version yet. */
  async boostInstance(instanceId) {
    const meta = await this.getInstance(instanceId);
    if (meta.loader !== 'fabric') throw new Error('FPS boost needs a Fabric instance.');
    const dir = this.instanceDir(instanceId);
    const cache = await this.contentCache(instanceId);
    const installed = new Set(await this.installedProjects(instanceId));
    const added = [];
    const unavailable = [];
    let alreadyHad = 0;
    try {
      for (const [slug, title] of PERFORMANCE_MODS) {
        const before = added.length;
        try {
          await installProject(path.join(dir, 'mods'), slug, { gameVersion: meta.gameVersion, loaders: [meta.loader], installed, cache }, added);
          if (added.length === before) alreadyHad++;
        } catch {
          unavailable.push(title);
        }
      }
    } finally {
      await this.saveContentCache(instanceId, cache);
    }
    return { added, unavailable, alreadyHad };
  }

  // ---------- worlds & files ----------
  listWorlds(instanceId) {
    return listWorlds(this.instanceDir(instanceId));
  }

  async deleteWorld(instanceId, folder) {
    await this.trash(path.join(this.instanceDir(instanceId), 'saves', path.basename(folder)));
  }

  /** Resolve a path inside an instance folder, refusing anything outside it. */
  safePath(instanceId, rel = '') {
    const root = this.instanceDir(instanceId);
    const full = path.resolve(root, rel);
    if (full !== root && !full.startsWith(root + path.sep)) throw new Error('That path is outside the instance.');
    return full;
  }

  async listFiles(instanceId, rel = '') {
    const dir = this.safePath(instanceId, rel);
    const out = [];
    for (const entry of await fsp.readdir(dir, { withFileTypes: true }).catch(() => [])) {
      if (entry.name === '.cloudclient' || entry.name === '.DS_Store') continue;
      const stat = await fsp.stat(path.join(dir, entry.name)).catch(() => null);
      if (!stat) continue;
      out.push({
        name: entry.name,
        dir: stat.isDirectory(),
        size: stat.isDirectory() ? null : stat.size,
        modified: stat.mtimeMs,
        count: stat.isDirectory() ? (await fsp.readdir(path.join(dir, entry.name)).catch(() => [])).length : null,
      });
    }
    return out.sort((a, b) => b.dir - a.dir || a.name.localeCompare(b.name));
  }
}

module.exports = { CloudCore };
