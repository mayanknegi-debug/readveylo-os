const path = require('node:path');
const net = require('node:net');
const { app, BrowserWindow, Menu, WebContentsView, ipcMain, session, shell } = require('electron');

const DEV_URL = app.isPackaged ? '' : (process.env.READVEYLO_DEV_URL || '');
const PANEL_PARTITION = 'readveylo-web-session';

function configureSessionSecurity(targetSession) {
  if (!targetSession) return;
  targetSession.setPermissionRequestHandler((_webContents, permission, callback) => {
    callback(permission === 'fullscreen');
  });
  targetSession.setPermissionCheckHandler((_webContents, permission) => {
    return permission === 'fullscreen';
  });
}

let mainWindow = null;
const panelViews = new Map();

function isPrivateOrReservedIpv4(ip) {
  const parts = ip.split('.').map(Number);
  if (parts.length !== 4 || parts.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) {
    return true;
  }
  const [a, b] = parts;
  if (a === 0 || a === 10 || a === 127) return true;
  if (a === 100 && b >= 64 && b <= 127) return true;
  if (a === 169 && b === 254) return true;
  if (a === 172 && b >= 16 && b <= 31) return true;
  if (a === 192 && b === 168) return true;
  if (a === 198 && (b === 18 || b === 19)) return true;
  if (a >= 224) return true;
  return false;
}

function isDisallowedHost(rawHost) {
  const host = String(rawHost || '').trim().toLowerCase();
  if (
    !host ||
    host === 'localhost' ||
    host.endsWith('.localhost') ||
    host.endsWith('.local') ||
    host.endsWith('.internal')
  ) {
    return true;
  }

  const stripped = host.replace(/^\[|\]$/g, '').split('%')[0];
  const version = net.isIP(stripped);
  if (version === 4) return isPrivateOrReservedIpv4(stripped);
  if (version === 6) {
    if (stripped === '::' || stripped === '::1') return true;
    if (stripped.startsWith('fc') || stripped.startsWith('fd')) return true;
    if (/^fe[89ab]/.test(stripped)) return true;
    if (stripped.startsWith('ff')) return true;
    if (stripped.startsWith('::ffff:')) {
      const rest = stripped.slice('::ffff:'.length);
      if (net.isIP(rest) === 4) return isPrivateOrReservedIpv4(rest);
      return true;
    }
  }
  return false;
}

function validateExternalUrl(rawUrl) {
  if (typeof rawUrl !== 'string') return null;
  let parsed;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    return null;
  }
  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    return null;
  }
  if (parsed.username || parsed.password) {
    return null;
  }
  if (isDisallowedHost(parsed.hostname)) {
    return null;
  }
  return parsed.toString();
}

function sanitizePanelId(panelId) {
  if (typeof panelId !== 'string') return null;
  const clean = panelId.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64);
  return clean || null;
}

function isViewAlive(entry) {
  return Boolean(
    entry && entry.view && entry.view.webContents && !entry.view.webContents.isDestroyed()
  );
}

function emitPanelState(panelId, extra = {}) {
  if (!mainWindow || mainWindow.isDestroyed()) return;
  const entry = panelViews.get(panelId);
  if (!isViewAlive(entry)) return;

  const wc = entry.view.webContents;
  const history = wc.navigationHistory;
  mainWindow.webContents.send('web-panel:state', {
    panelId,
    url: wc.getURL() || entry.lastRequestedUrl || '',
    title: wc.getTitle() || '',
    isLoading: wc.isLoading(),
    canGoBack: history ? history.canGoBack() : false,
    canGoForward: history ? history.canGoForward() : false,
    ...extra,
  });
}

function destroyPanelView(panelId) {
  const entry = panelViews.get(panelId);
  if (!entry) return false;
  panelViews.delete(panelId);
  if (mainWindow && !mainWindow.isDestroyed()) {
    try {
      mainWindow.contentView.removeChildView(entry.view);
    } catch {
      // Ignore if view was already detached.
    }
  }
  if (entry.view && entry.view.webContents && !entry.view.webContents.isDestroyed()) {
    try {
      entry.view.webContents.close();
    } catch {
      // Ignore shutdown cleanup errors.
    }
  }
  return true;
}

function createOrGetPanelView(panelId, initialUrl) {
  const existing = panelViews.get(panelId);
  if (existing && !existing.view.webContents.isDestroyed()) {
    return existing;
  }
  if (existing) {
    panelViews.delete(panelId);
  }

  const view = new WebContentsView({
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      devTools: !app.isPackaged,
      partition: PANEL_PARTITION,
      spellcheck: true,
    },
  });

  view.setBackgroundColor('#ffffff');
  view.setVisible(false);

  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.contentView.addChildView(view);
  }

  const entry = {
    view,
    lastRequestedUrl: initialUrl || '',
  };
  panelViews.set(panelId, entry);

  const wc = view.webContents;
  wc.on('did-start-loading', () => emitPanelState(panelId, { error: null }));
  wc.on('did-stop-loading', () => emitPanelState(panelId));
  wc.on('did-finish-load', () => emitPanelState(panelId, { error: null }));
  wc.on('page-title-updated', () => emitPanelState(panelId));
  wc.on('did-navigate', (_e, navigatedUrl) => {
    entry.lastRequestedUrl = navigatedUrl;
    emitPanelState(panelId, { error: null });
  });
  wc.on('did-navigate-in-page', (_e, navigatedUrl) => {
    entry.lastRequestedUrl = navigatedUrl;
    emitPanelState(panelId);
  });
  wc.on('did-fail-load', (_e, errorCode, errorDescription, validatedUrl, isMainFrame) => {
    if (!isMainFrame || errorCode === -3) return;
    emitPanelState(panelId, {
      error: `${errorDescription || 'Unable to load website'} (${errorCode})`,
      failedUrl: validatedUrl,
    });
  });

  wc.on('will-navigate', (event, targetUrl) => {
    if (!validateExternalUrl(targetUrl)) {
      event.preventDefault();
    }
  });

  wc.setWindowOpenHandler(({ url: targetUrl }) => {
    const safeUrl = validateExternalUrl(targetUrl);
    if (safeUrl && !wc.isDestroyed()) {
      entry.lastRequestedUrl = safeUrl;
      void wc.loadURL(safeUrl);
    }
    return { action: 'deny' };
  });

  wc.on('before-input-event', (event, input) => {
    if (
      input.type === 'keyDown' &&
      input.key === 'F11' &&
      !input.control &&
      !input.alt &&
      !input.meta &&
      !input.shift &&
      mainWindow &&
      !mainWindow.isDestroyed()
    ) {
      event.preventDefault();
      mainWindow.setFullScreen(!mainWindow.isFullScreen());
    }
  });

  return entry;
}

async function loadPanelUrlSafely(entry, safeUrl) {
  entry.lastRequestedUrl = safeUrl;
  try {
    await entry.view.webContents.loadURL(safeUrl);
    return { ok: true };
  } catch (err) {
    // Ignore ERR_ABORTED (-3) caused when a new navigation or redirect supersedes an in-flight load.
    if (err && (err.errno === -3 || err.code === 'ERR_ABORTED')) {
      return { ok: true };
    }
    return { ok: false, error: err && err.message ? err.message : 'Unable to load website' };
  }
}

function registerIpc() {
  ipcMain.handle('web-panel:mount', async (_event, { panelId, url }) => {
    const cleanId = sanitizePanelId(panelId);
    if (!cleanId) return { ok: false, error: 'Invalid panel ID.' };

    const safeUrl = validateExternalUrl(url);
    if (!safeUrl) return { ok: false, error: 'Only external public http/https websites are allowed.' };

    const entry = createOrGetPanelView(cleanId, safeUrl);
    const current = entry.view.webContents.getURL();
    const isAlreadyLoadingSame =
      entry.lastRequestedUrl === safeUrl && entry.view.webContents.isLoading();

    if (!isAlreadyLoadingSame && current !== safeUrl && entry.lastRequestedUrl !== safeUrl) {
      const outcome = await loadPanelUrlSafely(entry, safeUrl);
      if (!outcome.ok) {
        emitPanelState(cleanId, { error: outcome.error, failedUrl: safeUrl });
        return outcome;
      }
    } else if (!isAlreadyLoadingSame && !current) {
      const outcome = await loadPanelUrlSafely(entry, safeUrl);
      if (!outcome.ok) {
        emitPanelState(cleanId, { error: outcome.error, failedUrl: safeUrl });
        return outcome;
      }
    }
    emitPanelState(cleanId);
    return { ok: true };
  });

  ipcMain.handle('web-panel:navigate', async (_event, { panelId, url }) => {
    const cleanId = sanitizePanelId(panelId);
    if (!cleanId) return { ok: false, error: 'Invalid panel ID.' };

    const safeUrl = validateExternalUrl(url);
    if (!safeUrl) return { ok: false, error: 'Only external public http/https websites are allowed.' };

    const entry = createOrGetPanelView(cleanId, safeUrl);
    const outcome = await loadPanelUrlSafely(entry, safeUrl);
    if (!outcome.ok) {
      emitPanelState(cleanId, { error: outcome.error, failedUrl: safeUrl });
      return outcome;
    }
    emitPanelState(cleanId);
    return { ok: true };
  });

  ipcMain.handle('web-panel:update-bounds', (_event, { panelId, bounds, visible }) => {
    const cleanId = sanitizePanelId(panelId);
    if (!cleanId) return false;
    const entry = panelViews.get(cleanId);
    if (!isViewAlive(entry)) return false;

    const width = Math.max(0, Math.round(Number(bounds?.width) || 0));
    const height = Math.max(0, Math.round(Number(bounds?.height) || 0));
    const x = Math.round(Number(bounds?.x) || 0);
    const y = Math.round(Number(bounds?.y) || 0);

    const shouldShow = Boolean(visible && width >= 24 && height >= 24);
    entry.view.setVisible(shouldShow);
    if (shouldShow) {
      entry.view.setBounds({ x, y, width, height });
    }
    return true;
  });

  ipcMain.handle('web-panel:back', (_event, { panelId }) => {
    const cleanId = sanitizePanelId(panelId);
    const entry = cleanId ? panelViews.get(cleanId) : null;
    if (!entry || entry.view.webContents.isDestroyed()) return false;
    const history = entry.view.webContents.navigationHistory;
    if (history && history.canGoBack()) {
      history.goBack();
      return true;
    }
    return false;
  });

  ipcMain.handle('web-panel:forward', (_event, { panelId }) => {
    const cleanId = sanitizePanelId(panelId);
    const entry = cleanId ? panelViews.get(cleanId) : null;
    if (!entry || entry.view.webContents.isDestroyed()) return false;
    const history = entry.view.webContents.navigationHistory;
    if (history && history.canGoForward()) {
      history.goForward();
      return true;
    }
    return false;
  });

  ipcMain.handle('web-panel:reload', (_event, { panelId }) => {
    const cleanId = sanitizePanelId(panelId);
    const entry = cleanId ? panelViews.get(cleanId) : null;
    if (!entry || entry.view.webContents.isDestroyed()) return false;
    entry.view.webContents.reload();
    return true;
  });

  ipcMain.handle('web-panel:destroy', (_event, { panelId }) => {
    const cleanId = sanitizePanelId(panelId);
    if (!cleanId) return false;
    return destroyPanelView(cleanId);
  });

  ipcMain.handle('web-panel:hide-all', () => {
    for (const entry of panelViews.values()) {
      if (entry.view && entry.view.webContents && !entry.view.webContents.isDestroyed()) {
        entry.view.setVisible(false);
      }
    }
    return true;
  });

  ipcMain.handle('window-control:set-fullscreen', (_event, { fullscreen }) => {
    if (!mainWindow || mainWindow.isDestroyed()) return { ok: false, isFullscreen: false };
    const target = Boolean(fullscreen);
    mainWindow.setFullScreen(target);
    return { ok: true, isFullscreen: mainWindow.isFullScreen() };
  });

  ipcMain.handle('window-control:get-fullscreen', () => {
    if (!mainWindow || mainWindow.isDestroyed()) return false;
    return mainWindow.isFullScreen();
  });
}

function isAllowedAppUrl(targetUrl) {
  if (DEV_URL && targetUrl.startsWith(DEV_URL)) return true;
  return targetUrl.startsWith('file://');
}

function createMainWindow() {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 820,
    minWidth: 900,
    minHeight: 600,
    show: true,
    title: 'ReadVeylo Workspace',
    autoHideMenuBar: true,
    icon: path.join(__dirname, 'icon.png'),
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      devTools: !app.isPackaged,
    },
  });

  mainWindow.once('ready-to-show', () => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.show();
      mainWindow.focus();
    }
  });

  mainWindow.webContents.on('will-navigate', (event, targetUrl) => {
    if (!isAllowedAppUrl(targetUrl)) {
      event.preventDefault();
    }
  });

  mainWindow.webContents.setWindowOpenHandler(({ url: targetUrl }) => {
    if (validateExternalUrl(targetUrl)) {
      void shell.openExternal(targetUrl);
    }
    return { action: 'deny' };
  });

  mainWindow.on('enter-full-screen', () => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send('window-control:fullscreen-changed', { isFullscreen: true });
    }
  });

  mainWindow.on('leave-full-screen', () => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send('window-control:fullscreen-changed', { isFullscreen: false });
    }
  });

  mainWindow.on('closed', () => {
    for (const panelId of [...panelViews.keys()]) {
      destroyPanelView(panelId);
    }
    mainWindow = null;
  });

  if (DEV_URL) {
    void mainWindow.loadURL(DEV_URL);
  } else {
    void mainWindow.loadFile(path.join(__dirname, '..', 'dist', 'index.html'));
  }
}

app.setName('ReadVeylo Workspace');

app.whenReady().then(() => {
  if (app.isPackaged) {
    Menu.setApplicationMenu(null);
  }
  configureSessionSecurity(session.defaultSession);
  configureSessionSecurity(session.fromPartition(PANEL_PARTITION));
  registerIpc();
  createMainWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createMainWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
