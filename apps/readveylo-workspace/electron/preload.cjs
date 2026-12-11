const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('readveyloBrowser', {
  isAvailable: true,
  mount: (panelId, url) => ipcRenderer.invoke('web-panel:mount', { panelId, url }),
  updateBounds: (panelId, bounds, visible) =>
    ipcRenderer.invoke('web-panel:update-bounds', { panelId, bounds, visible }),
  navigate: (panelId, url) => ipcRenderer.invoke('web-panel:navigate', { panelId, url }),
  goBack: (panelId) => ipcRenderer.invoke('web-panel:back', { panelId }),
  goForward: (panelId) => ipcRenderer.invoke('web-panel:forward', { panelId }),
  reload: (panelId) => ipcRenderer.invoke('web-panel:reload', { panelId }),
  destroy: (panelId) => ipcRenderer.invoke('web-panel:destroy', { panelId }),
  hideAll: () => ipcRenderer.invoke('web-panel:hide-all'),
  onStateChange: (callback) => {
    if (typeof callback !== 'function') return () => {};
    const handler = (_event, payload) => callback(payload);
    ipcRenderer.on('web-panel:state', handler);
    return () => {
      ipcRenderer.removeListener('web-panel:state', handler);
    };
  },
});

contextBridge.exposeInMainWorld('readveyloWindow', {
  isAvailable: true,
  platform: process.platform,
  arch: process.arch,
  setFullscreen: (fullscreen) =>
    ipcRenderer.invoke('window-control:set-fullscreen', { fullscreen }),
  isFullscreen: () => ipcRenderer.invoke('window-control:get-fullscreen'),
  onFullscreenChange: (callback) => {
    if (typeof callback !== 'function') return () => {};
    const handler = (_event, payload) => callback(payload);
    ipcRenderer.on('window-control:fullscreen-changed', handler);
    return () => {
      ipcRenderer.removeListener('window-control:fullscreen-changed', handler);
    };
  },
});
