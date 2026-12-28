import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';

// The preview renders the real app components through react-native-web,
// with small shims for the native-only modules.
export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      'react-native-svg': path.resolve(__dirname, 'shims/svg.tsx'),
      '@react-native-async-storage/async-storage': path.resolve(__dirname, 'shims/async-storage.ts'),
      '@react-native-google-signin/google-signin': path.resolve(__dirname, 'shims/google-signin.ts'),
      'react-native': path.resolve(__dirname, 'node_modules/react-native-web'),
    },
    extensions: ['.web.tsx', '.web.ts', '.tsx', '.ts', '.jsx', '.js'],
  },
  define: {
    'process.env.KHUFU_API_URL': JSON.stringify(process.env.KHUFU_API_URL ?? ''),
    'process.env.KHUFU_WEB_CLIENT_ID': JSON.stringify(''),
  },
  base: './',
});
