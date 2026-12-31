// Desktop shell: serves the built app from disk. No server or internet needed.
const { app, BrowserWindow, Menu, net, protocol, shell } = require('electron');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const root = path.join(__dirname, 'web');
// Written into package.json by build-windows.sh.
const server = require('./package.json').server;

// A fixed origin keeps saved data in the same place across app updates.
protocol.registerSchemesAsPrivileged([
  { scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true } },
]);

function createWindow() {
  const win = new BrowserWindow({
    width: 1280,
    height: 860,
    minWidth: 720,
    minHeight: 560,
    title: 'Rhythm Score Tracker',
  });
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('https://')) shell.openExternal(url);
    return { action: 'deny' };
  });
  win.webContents.on('will-navigate', (event, url) => {
    if (!url.startsWith('app://local/')) event.preventDefault();
  });
  win.loadURL('app://local/');
}

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('second-instance', () => {
    const [win] = BrowserWindow.getAllWindows();
    if (win) {
      if (win.isMinimized()) win.restore();
      win.focus();
    }
  });
  app.whenReady().then(() => {
    Menu.setApplicationMenu(null);
    protocol.handle('app', async (request) => {
      const { pathname, search } = new URL(request.url);
      if (pathname.startsWith('/api/')) {
        const headers = {};
        for (const name of ['accept', 'authorization', 'content-type']) {
          const value = request.headers.get(name);
          if (value) headers[name] = value;
        }
        const body = ['GET', 'HEAD'].includes(request.method) ? undefined : await request.arrayBuffer();
        try {
          return await net.fetch(server + pathname + search, { method: request.method, headers, body });
        } catch {
          return Response.json({ error: 'No internet connection.' }, { status: 503 });
        }
      }
      let file = path.join(root, decodeURIComponent(pathname));
      // App routes (and anything outside the app folder) get the main page.
      if (!file.startsWith(root + path.sep) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
        file = path.join(root, 'index.html');
      }
      return net.fetch(pathToFileURL(file).toString());
    });
    createWindow();
  });
  app.on('window-all-closed', () => app.quit());
}
