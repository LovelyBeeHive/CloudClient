// Everything about vanilla Minecraft: version metadata, installing files,
// and turning a version JSON into a java command line.
const fsp = require('fs').promises;
const path = require('path');
const AdmZip = require('adm-zip');
const { fetchJson, readJson, writeJson, exists, osName, mavenPath, APP_NAME, APP_VERSION } = require('./util');
const { downloadAll } = require('./download');

const VERSION_MANIFEST = 'https://piston-meta.mojang.com/mc/game/version_manifest_v2.json';
const ASSET_BASE = 'https://resources.download.minecraft.net';
const LIBRARY_BASE = 'https://libraries.minecraft.net/';

class Minecraft {
  constructor(dataDir) {
    this.dirs = {
      versions: path.join(dataDir, 'versions'),
      libraries: path.join(dataDir, 'libraries'),
      assets: path.join(dataDir, 'assets'),
      natives: path.join(dataDir, 'natives'),
      runtimes: path.join(dataDir, 'runtimes'),
    };
    this.manifestCache = null;
  }

  /** Mojang's list of every version. Falls back to the cached copy when offline. */
  async getManifest() {
    if (this.manifestCache) return this.manifestCache;
    const file = path.join(this.dirs.versions, 'version_manifest_v2.json');
    try {
      this.manifestCache = await fetchJson(VERSION_MANIFEST);
      await writeJson(file, this.manifestCache);
    } catch (err) {
      this.manifestCache = await readJson(file, null);
      if (!this.manifestCache) throw err;
    }
    return this.manifestCache;
  }

  /** The raw JSON for one version (vanilla, or a mod loader profile already saved to disk). */
  async getVersionJson(id) {
    const file = path.join(this.dirs.versions, id, `${id}.json`);
    const cached = await readJson(file, null);
    if (cached) return cached;
    const manifest = await this.getManifest();
    const entry = manifest.versions.find((v) => v.id === id);
    if (!entry) throw new Error(`Unknown Minecraft version "${id}".`);
    const json = await fetchJson(entry.url);
    await writeJson(file, json);
    return json;
  }

  /** Version JSON with `inheritsFrom` parents merged in (needed for Fabric). */
  async resolveVersion(id) {
    const json = await this.getVersionJson(id);
    if (!json.inheritsFrom) return json;
    return mergeVersions(await this.resolveVersion(json.inheritsFrom), json);
  }

  /**
   * Download everything needed to play `versionId`.
   * onProgress(stage, done, total)
   */
  async install(versionId, onProgress = () => {}) {
    onProgress('Reading version info', 0, 0);
    const version = await this.resolveVersion(versionId);
    const tasks = [];

    const jarId = version.jar || version.id;
    const client = version.downloads?.client;
    const clientJar = path.join(this.dirs.versions, jarId, `${jarId}.jar`);
    if (client) tasks.push({ url: client.url, path: clientJar, sha1: client.sha1, size: client.size });

    const { classpath, natives, libraryTasks } = this.collectLibraries(version);
    tasks.push(...libraryTasks);

    onProgress('Reading asset index', 0, 0);
    const assets = await this.collectAssets(version);
    tasks.push(...assets.tasks);

    await downloadAll(tasks, { onProgress: (d, t) => onProgress('Downloading game files', d, t) });

    await this.placeLegacyAssets(assets);
    const nativesDir = path.join(this.dirs.natives, version.id);
    await this.extractNatives(natives, nativesDir);

    classpath.push(clientJar);
    return { version, classpath, nativesDir, legacyAssetsDir: assets.legacyDir };
  }

  collectLibraries(version) {
    const classpath = [];
    const natives = [];
    const libraryTasks = [];

    for (const lib of version.libraries || []) {
      if (!rulesAllow(lib.rules)) continue;

      const artifact = lib.downloads?.artifact;
      if (artifact) {
        const file = path.join(this.dirs.libraries, artifact.path || mavenPath(lib.name));
        libraryTasks.push({ url: artifact.url, path: file, sha1: artifact.sha1, size: artifact.size });
        classpath.push(file);
      } else if (!lib.downloads && !lib.natives) {
        // Maven-style entry (Fabric and friends): only a name and a repository URL.
        const rel = mavenPath(lib.name);
        const file = path.join(this.dirs.libraries, rel);
        const base = lib.url || LIBRARY_BASE;
        libraryTasks.push({ url: base.replace(/\/?$/, '/') + rel, path: file, sha1: lib.sha1, size: lib.size });
        classpath.push(file);
      }

      // Pre-1.19 versions ship natives as jars that must be unzipped.
      const classifier = lib.natives?.[osName()]?.replace('${arch}', process.arch === 'ia32' ? '32' : '64');
      const native = classifier && lib.downloads?.classifiers?.[classifier];
      if (native) {
        const file = path.join(this.dirs.libraries, native.path);
        libraryTasks.push({ url: native.url, path: file, sha1: native.sha1, size: native.size });
        natives.push({ file, exclude: lib.extract?.exclude || [] });
      }
    }

    return { classpath: [...new Set(classpath)], natives, libraryTasks };
  }

  async collectAssets(version) {
    const info = version.assetIndex;
    if (!info) return { tasks: [], index: null };
    const indexFile = path.join(this.dirs.assets, 'indexes', `${info.id}.json`);
    await downloadAll([{ url: info.url, path: indexFile, sha1: info.sha1, size: info.size }]);
    const index = await readJson(indexFile);

    const tasks = Object.values(index.objects).map(({ hash, size }) => ({
      url: `${ASSET_BASE}/${hash.slice(0, 2)}/${hash}`,
      path: path.join(this.dirs.assets, 'objects', hash.slice(0, 2), hash),
      sha1: hash,
      size,
    }));

    let legacyDir = null;
    if (index.virtual || index.map_to_resources) legacyDir = path.join(this.dirs.assets, 'virtual', info.id);
    return { tasks, index, legacyDir };
  }

  /** Very old versions (pre-1.7) read assets by file name instead of by hash. */
  async placeLegacyAssets({ index, legacyDir }) {
    if (!legacyDir || (await exists(path.join(legacyDir, '.done')))) return;
    for (const [name, { hash }] of Object.entries(index.objects)) {
      const target = path.join(legacyDir, name);
      await fsp.mkdir(path.dirname(target), { recursive: true });
      await fsp.copyFile(path.join(this.dirs.assets, 'objects', hash.slice(0, 2), hash), target);
    }
    await fsp.writeFile(path.join(legacyDir, '.done'), '');
  }

  async extractNatives(natives, nativesDir) {
    await fsp.mkdir(nativesDir, { recursive: true });
    if (!natives.length || (await exists(path.join(nativesDir, '.done')))) return;
    for (const { file, exclude } of natives) {
      const zip = new AdmZip(file);
      for (const entry of zip.getEntries()) {
        if (entry.isDirectory || exclude.some((e) => entry.entryName.startsWith(e))) continue;
        await fsp.writeFile(path.join(nativesDir, path.basename(entry.entryName)), entry.getData());
      }
    }
    await fsp.writeFile(path.join(nativesDir, '.done'), '');
  }

  /** Build the full java argument list. */
  buildArguments({ version, classpath, nativesDir, legacyAssetsDir, gameDir, account, accessToken = '0', userType = 'legacy', memory, extraJvm = [], joinServer = null }) {
    const vars = {
      auth_player_name: account.name,
      auth_uuid: account.uuid.replace(/-/g, ''),
      auth_access_token: accessToken,
      auth_session: accessToken === '0' ? '0' : `token:${accessToken}:${account.uuid.replace(/-/g, '')}`,
      auth_xuid: '0',
      clientid: '0',
      user_type: userType,
      user_properties: '{}',
      version_name: version.id,
      version_type: version.type || 'release',
      game_directory: gameDir,
      assets_root: this.dirs.assets,
      game_assets: legacyAssetsDir || this.dirs.assets,
      assets_index_name: version.assetIndex?.id || version.assets,
      natives_directory: nativesDir,
      library_directory: this.dirs.libraries,
      classpath: classpath.join(path.delimiter),
      classpath_separator: path.delimiter,
      launcher_name: APP_NAME,
      launcher_version: APP_VERSION,
    };

    let jvm;
    let game;
    if (version.arguments) {
      jvm = flattenArguments(version.arguments.jvm || []);
      game = flattenArguments(version.arguments.game || []);
    } else {
      jvm = ['-Djava.library.path=${natives_directory}', '-cp', '${classpath}'];
      if (osName() === 'osx') jvm.unshift('-XstartOnFirstThread');
      game = (version.minecraftArguments || '').split(' ').filter(Boolean);
    }

    if (joinServer) {
      // 1.20+ has Quick Play; older versions take --server/--port.
      if (JSON.stringify(version.arguments?.game || []).includes('quickPlayMultiplayer')) {
        game.push('--quickPlayMultiplayer', `${joinServer.host}:${joinServer.port}`);
      } else {
        game.push('--server', joinServer.host, '--port', String(joinServer.port));
      }
    }

    const fill = (arg) => arg.replace(/\$\{(\w+)\}/g, (m, key) => (key in vars ? vars[key] : m));
    return [
      `-Xms${memory.min}M`,
      `-Xmx${memory.max}M`,
      '-Dlog4j2.formatMsgNoLookups=true', // Log4Shell guard for 1.7–1.18
      ...extraJvm,
      ...jvm.map(fill),
      version.mainClass,
      ...game.map(fill),
    ];
  }
}

/** Evaluate Mojang's allow/disallow rules for the current computer. */
function rulesAllow(rules, features = {}) {
  if (!rules?.length) return true;
  let allowed = false;
  for (const rule of rules) {
    let match = true;
    if (rule.os) {
      if (rule.os.name && rule.os.name !== osName()) match = false;
      if (rule.os.arch && !archMatches(rule.os.arch)) match = false;
    }
    if (rule.features) {
      for (const [key, value] of Object.entries(rule.features)) if (!!features[key] !== value) match = false;
    }
    if (match) allowed = rule.action === 'allow';
  }
  return allowed;
}

function archMatches(arch) {
  if (arch === 'x86') return process.arch === 'ia32';
  return arch === process.arch;
}

function flattenArguments(list) {
  const out = [];
  for (const arg of list) {
    if (typeof arg === 'string') out.push(arg);
    else if (rulesAllow(arg.rules)) out.push(...[].concat(arg.value));
  }
  return out;
}

function libraryKey(lib) {
  const [group, artifact, , classifier] = lib.name.split('@')[0].split(':');
  return `${group}:${artifact}:${classifier || ''}`;
}

/** Merge a child profile (e.g. Fabric) onto its parent; child libraries win. */
function mergeVersions(parent, child) {
  const childKeys = new Set((child.libraries || []).map(libraryKey));
  const merged = {
    ...parent,
    ...child,
    libraries: [...(child.libraries || []), ...(parent.libraries || []).filter((l) => !childKeys.has(libraryKey(l)))],
    jar: parent.jar || parent.id,
    downloads: parent.downloads,
    assetIndex: parent.assetIndex,
    assets: parent.assets,
    javaVersion: child.javaVersion || parent.javaVersion,
  };
  delete merged.inheritsFrom;
  if (parent.arguments) {
    merged.arguments = {
      game: [...(parent.arguments.game || []), ...(child.arguments?.game || [])],
      jvm: [...(parent.arguments.jvm || []), ...(child.arguments?.jvm || [])],
    };
  } else {
    // Pre-1.13 parent: keep its minecraftArguments string.
    delete merged.arguments;
  }
  return merged;
}

module.exports = { Minecraft };
