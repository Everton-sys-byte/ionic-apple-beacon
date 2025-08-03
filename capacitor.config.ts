import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'io.ionic.starter',
  appName: 'anvi-beacons',
  webDir: 'dist',
  plugins: {
    BluetoothLe: {
      androidAllowMultiple: true     
    }
  }
};

export default config;
