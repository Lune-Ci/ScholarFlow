import {
  app,
  BrowserWindow,
  desktopCapturer,
  ipcMain,
  screen,
  session,
  systemPreferences
} from 'electron';
import path from 'node:path';
import { LocalEngineManager } from './localEngine';

let mainWindow: BrowserWindow | null = null;
let currentMode: 'studio' | 'hud' = 'studio';
let savedStudioBounds: Electron.Rectangle | null = null;
const localEngine = new LocalEngineManager();

const devServerUrl = process.env.VITE_DEV_SERVER_URL;

function createWindow() {
  const { workArea } = screen.getPrimaryDisplay();
  const width = Math.min(1040, Math.max(820, workArea.width - 180));
  const height = Math.min(740, Math.max(600, workArea.height - 120));

  mainWindow = new BrowserWindow({
    width,
    height,
    minWidth: 520,
    minHeight: 130,
    x: Math.round(workArea.x + (workArea.width - width) / 2),
    y: Math.round(workArea.y + (workArea.height - height) / 2),
    title: 'ScholarFlow · 学术同传智能体',
    backgroundColor: '#090c12',
    autoHideMenuBar: true,
    titleBarStyle: process.platform === 'darwin' ? 'hiddenInset' : 'default',
    trafficLightPosition: { x: 16, y: 14 },
    vibrancy: process.platform === 'darwin' ? 'under-window' : undefined,
    visualEffectState: 'active',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false
    }
  });

  if (devServerUrl) {
    mainWindow.loadURL(devServerUrl);
  } else {
    mainWindow.loadFile(path.join(__dirname, '../dist/index.html'));
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

function configureMediaCapture() {
  const defaultSession = session.defaultSession;

  // 确保本地推理服务（whisper-server / Ollama）在 file:// 或 localhost 下零 CORS 阻塞
  defaultSession.webRequest.onHeadersReceived(
    { urls: ['http://127.0.0.1:*/*', 'http://localhost:*/*'] },
    (details, callback) => {
      const headers = { ...(details.responseHeaders || {}) };
      headers['Access-Control-Allow-Origin'] = ['*'];
      headers['Access-Control-Allow-Headers'] = ['*'];
      headers['Access-Control-Allow-Methods'] = ['GET, POST, OPTIONS'];
      callback({ responseHeaders: headers });
    }
  );
  const allowedPermissions = new Set<string>([
    'media',
    'display-capture',
    'audioCapture',
    'clipboard-read',
    'clipboard-sanitized-write'
  ]);

  defaultSession.setPermissionCheckHandler((_webContents, permission) => {
    return allowedPermissions.has(permission);
  });

  defaultSession.setPermissionRequestHandler((_webContents, permission, callback) => {
    callback(allowedPermissions.has(permission));
  });

  // macOS 12.3+ / 15 ScreenCaptureKit 原生系统音频内录，Windows 自动走 WASAPI Loopback
  defaultSession.setDisplayMediaRequestHandler(async (_request, callback) => {
    try {
      const sources = await desktopCapturer.getSources({
        types: ['screen'],
        thumbnailSize: { width: 1, height: 1 }
      });

      if (sources.length > 0) {
        callback({ video: sources[0], audio: 'loopback' });
      } else {
        callback({});
      }
    } catch (err) {
      console.error('[ScreenCaptureKit] Failed to acquire loopback audio:', err);
      callback({});
    }
  });
}

function registerIpcHandlers() {
  ipcMain.handle('window:set-mode', (_event, mode: 'studio' | 'hud') => {
    if (!mainWindow) return;
    const { workArea } = screen.getPrimaryDisplay();

    if (mode === 'hud' && currentMode !== 'hud') {
      savedStudioBounds = mainWindow.getBounds();
      currentMode = 'hud';

      const hudWidth = Math.min(840, workArea.width - 140);
      const hudHeight = 160;
      const hudX = Math.round(workArea.x + (workArea.width - hudWidth) / 2);
      const hudY = Math.round(workArea.y + workArea.height - hudHeight - 28);

      mainWindow.setMinimumSize(480, 128);
      mainWindow.setAlwaysOnTop(true, 'floating', 1);
      if (process.platform === 'darwin') {
        mainWindow.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });
      }
      mainWindow.setBounds({ x: hudX, y: hudY, width: hudWidth, height: hudHeight }, true);
    } else if (mode === 'studio' && currentMode !== 'studio') {
      currentMode = 'studio';
      mainWindow.setAlwaysOnTop(false);
      if (process.platform === 'darwin') {
        mainWindow.setVisibleOnAllWorkspaces(false);
      }
      mainWindow.setOpacity(1);
      mainWindow.setMinimumSize(960, 620);

      if (savedStudioBounds) {
        mainWindow.setBounds(savedStudioBounds, true);
      } else {
        const width = Math.min(1360, workArea.width - 80);
        const height = Math.min(860, workArea.height - 80);
        mainWindow.setBounds(
          {
            x: Math.round(workArea.x + (workArea.width - width) / 2),
            y: Math.round(workArea.y + (workArea.height - height) / 2),
            width,
            height
          },
          true
        );
      }
    }
  });

  ipcMain.handle('window:set-opacity', (_event, opacity: number) => {
    if (!mainWindow) return;
    const clamped = Math.max(0.55, Math.min(1, opacity));
    mainWindow.setOpacity(clamped);
  });

  ipcMain.handle('window:toggle-top', (_event, flag: boolean) => {
    if (!mainWindow) return false;
    mainWindow.setAlwaysOnTop(flag, flag ? 'floating' : 'normal');
    return mainWindow.isAlwaysOnTop();
  });

  ipcMain.handle('system:info', async () => {
    let micAccess: string = 'granted';
    if (process.platform === 'darwin') {
      micAccess = systemPreferences.getMediaAccessStatus('microphone');
    }
    return {
      platform: process.platform,
      arch: process.arch,
      electron: process.versions.electron,
      micAccess
    };
  });

  ipcMain.handle('system:request-mic', async () => {
    if (process.platform === 'darwin') {
      return systemPreferences.askForMediaAccess('microphone');
    }
    return true;
  });

  ipcMain.handle('local:status', async () => {
    return localEngine.getStatus();
  });

  ipcMain.handle('local:start', async () => {
    return localEngine.ensureStarted();
  });
}

app.setName('ScholarFlow');

app.whenReady().then(() => {
  configureMediaCapture();
  registerIpcHandlers();
  createWindow();
  // 静默拉起本机 Apple Silicon 端侧免费引擎（若模型已就绪）
  localEngine.ensureStarted().catch(() => {});

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('before-quit', () => {
  localEngine.shutdown();
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
