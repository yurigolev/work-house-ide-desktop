// Главный процесс Electron. Создаёт окно и грузит renderer:
// в dev — Nuxt dev-server (localhost:3000), в prod — статический бандл.
const { app, BrowserWindow, shell } = require('electron');
const path = require('node:path');

const isDev = process.env.ELECTRON_DEV === '1';

function createWindow() {
  const win = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 900,
    minHeight: 600,
    backgroundColor: '#f8fafc',
    titleBarStyle: 'hiddenInset', // нативный macOS-вид
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  if (isDev) {
    win.loadURL('http://localhost:4000');
    win.webContents.openDevTools({ mode: 'detach' });
  } else {
    // nuxt generate кладёт статику в .output/public
    win.loadFile(path.join(__dirname, '..', '.output', 'public', 'index.html'));
  }

  // внешние ссылки открываем в системном браузере, а не в окне приложения
  win.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url);
    return { action: 'deny' };
  });
}

app.whenReady().then(() => {
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  // на macOS приложение обычно живёт после закрытия окон
  if (process.platform !== 'darwin') app.quit();
});
