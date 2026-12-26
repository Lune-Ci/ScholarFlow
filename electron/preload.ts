import { contextBridge, ipcRenderer } from 'electron';

export interface LocalEngineStatus {
  whisperBinaryFound: boolean;
  whisperModelReady: boolean;
  whisperServerRunning: boolean;
  whisperUrl: string;
  whisperModelPath: string;
  ollamaBinaryFound: boolean;
  ollamaRunning: boolean;
  ollamaModels: string[];
  ollamaUrl: string;
}

export interface ScholarFlowBridge {
  setWindowMode: (mode: 'studio' | 'hud') => Promise<void>;
  setWindowOpacity: (opacity: number) => Promise<void>;
  toggleAlwaysOnTop: (flag: boolean) => Promise<boolean>;
  getSystemInfo: () => Promise<{
    platform: string;
    arch: string;
    electron: string;
    micAccess: string;
  }>;
  requestMicPermission: () => Promise<boolean>;
  getLocalEngineStatus: () => Promise<LocalEngineStatus>;
  startLocalEngine: () => Promise<LocalEngineStatus>;
}

const api: ScholarFlowBridge = {
  setWindowMode: (mode) => ipcRenderer.invoke('window:set-mode', mode),
  setWindowOpacity: (opacity) => ipcRenderer.invoke('window:set-opacity', opacity),
  toggleAlwaysOnTop: (flag) => ipcRenderer.invoke('window:toggle-top', flag),
  getSystemInfo: () => ipcRenderer.invoke('system:info'),
  requestMicPermission: () => ipcRenderer.invoke('system:request-mic'),
  getLocalEngineStatus: () => ipcRenderer.invoke('local:status'),
  startLocalEngine: () => ipcRenderer.invoke('local:start')
};

contextBridge.exposeInMainWorld('scholarflow', api);
