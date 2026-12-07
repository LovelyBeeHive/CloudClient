// The only bridge between the web UI and the launcher. Exposes `window.cloud`.
const { contextBridge, ipcRenderer, webUtils } = require('electron');

const call = (method) => (...args) => ipcRenderer.invoke('core:call', method, args);
const methods = [
  'getSettings', 'setSettings',
  'getAccounts', 'addOfflineAccount', 'startMicrosoftLogin', 'finishMicrosoftLogin', 'cancelMicrosoftLogin',
  'setSkinFromUsername', 'setSkinModel', 'resetSkin', 'pickSkinFile', 'setSkinFromFile',
  'listServers', 'pingServer', 'addServer', 'removeServer', 'removeAccount', 'selectAccount',
  'listVersions', 'fabricGameVersions',
  'listInstances', 'getInstance', 'createInstance', 'renameInstance', 'deleteInstance',
  'openInstanceFolder', 'openDataFolder',
  'launch', 'kill', 'getLogs',
  'listContent', 'updateContent', 'setContentEnabled', 'removeContent', 'addContentFiles', 'pickContentFiles',
  'searchProjects', 'installedProjects', 'installProject', 'boostInstance',
  'listWorlds', 'deleteWorld', 'openWorldFolder', 'listFiles', 'showFile', 'openSubfolder', 'showContentFile',
  'openExternal',
];

contextBridge.exposeInMainWorld('cloud', {
  ...Object.fromEntries(methods.map((m) => [m, call(m)])),
  platform: process.platform,
  // Real path of a file dropped onto the window.
  pathForFile: (file) => webUtils.getPathForFile(file),
  onEvent: (handler) => {
    const listener = (_e, payload) => handler(payload);
    ipcRenderer.on('core:event', listener);
    return () => ipcRenderer.removeListener('core:event', listener);
  },
});
