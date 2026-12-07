// Electron main process: owns the window and forwards UI calls to CloudCore.
const { app, BrowserWindow, ipcMain, shell, safeStorage, dialog } = require('electron');
const path = require('path');
const { CloudCore } = require('../core');

app.setName('CloudClient');
// Account tokens are encrypted with the OS keychain (Keychain on macOS, DPAPI on Windows).
const core = new CloudCore(app.getPath('userData'), {
  protect: (text) =>
    safeStorage.isEncryptionAvailable() ? `enc:${safeStorage.encryptString(text).toString('base64')}` : text,
  unprotect: (stored) =>
    stored.startsWith('enc:') ? safeStorage.decryptString(Buffer.from(stored.slice(4), 'base64')) : stored,
  // Deleted worlds and mods go to the Trash / Recycle Bin, so mistakes can be undone.
  trash: (p) => shell.trashItem(p),
});
let win;

function createWindow() {
  win = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 960,
    minHeight: 600,
    backgroundColor: '#111317',
    title: 'CloudClient',
    titleBarStyle: process.platform === 'darwin' ? 'hiddenInset' : 'default',
    trafficLightPosition: { x: 18, y: 18 },
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });
  win.removeMenu?.();
  win.loadFile(path.join(__dirname, '../renderer/index.html'));

  // Links open in the real browser, never inside the launcher.
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('https://')) shell.openExternal(url);
    return { action: 'deny' };
  });
  win.webContents.on('will-navigate', (e) => e.preventDefault());
}

const send = (type, payload) => win?.webContents.send('core:event', { type, ...payload });
core.on('state', (p) => send('state', p));
core.on('progress', (p) => send('progress', p));
core.on('log', (p) => send('log', p));

// Every UI call goes through one channel; the method must be on this list.
const api = {
  getSettings: () => core.getSettings(),
  setSettings: (patch) => core.setSettings(patch),
  getAccounts: () => core.getAccounts(),
  addOfflineAccount: (name) => core.addOfflineAccount(name),
  startMicrosoftLogin: () => core.startMicrosoftLogin(),
  finishMicrosoftLogin: () => core.finishMicrosoftLogin(),
  cancelMicrosoftLogin: () => core.cancelMicrosoftLogin(),
  setSkinFromUsername: (id, name) => core.setSkinFromUsername(id, name),
  setSkinModel: (id, model) => core.setSkinModel(id, model),
  resetSkin: (id) => core.resetSkin(id),
  pickSkinFile: async (id, model) => {
    const res = await dialog.showOpenDialog(win, { title: 'Choose a skin', properties: ['openFile'], filters: [{ name: 'Skin (PNG)', extensions: ['png'] }] });
    return res.canceled ? null : core.setSkinFromFile(id, res.filePaths[0], model);
  },
  setSkinFromFile: (id, file, model) => core.setSkinFromFile(id, file, model),
  listServers: () => core.listServers(),
  pingServer: (address) => core.pingServer(address),
  addServer: (server) => core.addServer(server),
  removeServer: (address) => core.removeServer(address),
  removeAccount: (id) => core.removeAccount(id),
  selectAccount: (id) => core.selectAccount(id),
  listVersions: () => core.listVersions(),
  fabricGameVersions: () => core.fabricGameVersions(),
  listInstances: () => core.listInstances(),
  getInstance: (id) => core.getInstance(id),
  createInstance: (opts) => core.createInstance(opts),
  renameInstance: (id, name) => core.renameInstance(id, name),
  deleteInstance: (id) => core.deleteInstance(id),
  openInstanceFolder: (id) => shell.openPath(core.instanceDir(id)),
  openDataFolder: () => shell.openPath(core.dataDir),
  launch: (id, options) => {
    core.launch(id, options); // runs in the background; progress arrives as events
  },
  kill: (id) => core.kill(id),
  getLogs: (id) => core.getLogs(id),
  listContent: (id, opts) => core.listContent(id, opts),
  updateContent: (id, ids) => core.updateContent(id, ids),
  setContentEnabled: (id, ids, enabled) => core.setContentEnabled(id, ids, enabled),
  removeContent: (id, ids) => core.removeContent(id, ids),
  addContentFiles: (id, files) => core.addContentFiles(id, files),
  pickContentFiles: async (id) => {
    const res = await dialog.showOpenDialog(win, {
      title: 'Add mods, resource packs or shaders',
      properties: ['openFile', 'multiSelections'],
      filters: [{ name: 'Mods and packs', extensions: ['jar', 'zip'] }],
    });
    return res.canceled ? null : core.addContentFiles(id, res.filePaths);
  },
  searchProjects: (opts) => core.searchProjects(opts),
  installedProjects: (id) => core.installedProjects(id),
  installProject: (id, projectId, type) => core.installProject(id, projectId, type),
  boostInstance: (id) => core.boostInstance(id),
  listWorlds: (id) => core.listWorlds(id),
  deleteWorld: (id, folder) => core.deleteWorld(id, folder),
  openWorldFolder: (id, folder) => shell.openPath(core.safePath(id, path.join('saves', path.basename(folder)))),
  listFiles: (id, rel) => core.listFiles(id, rel),
  showFile: (id, rel) => shell.showItemInFolder(core.safePath(id, rel)),
  openSubfolder: (id, rel) => shell.openPath(core.safePath(id, rel)),
  showContentFile: (id, contentId) => {
    const { dir, file } = core.resolveContent(id, contentId);
    shell.showItemInFolder(path.join(dir, file));
  },
  openExternal: (url) => {
    if (typeof url === 'string' && url.startsWith('https://')) shell.openExternal(url);
  },
};

ipcMain.handle('core:call', async (_event, method, args) => {
  if (!Object.hasOwn(api, method)) throw new Error(`Unknown method ${method}`);
  return api[method](...(args || []));
});

app.whenReady().then(() => {
  createWindow();
  app.on('activate', () => BrowserWindow.getAllWindows().length === 0 && createWindow());
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
