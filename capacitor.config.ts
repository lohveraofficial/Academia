import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.lohvera.academia',
  appName: 'Academia',
  webDir: 'dist',
  backgroundColor: '#F8F7F4',
  android: {
    allowMixedContent: false,
    captureInput: true,
    webContentsDebuggingEnabled: false,
  },
};

export default config;
