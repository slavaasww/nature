import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => {
  // Load env file based on `mode` in the current working directory.
  // Set the third parameter to '' to load all env regardless of the `VITE_` prefix.
  const env = loadEnv(mode, (process as any).cwd(), '');

  return {
    plugins: [react()],
    base: './', // Crucial for Capacitor
    build: {
      outDir: 'dist',
      emptyOutDir: true,
    },
    server: {
      host: true
    },
    define: {
      // Vital: Replace process.env.API_KEY with the actual string value during build
      'process.env.API_KEY': JSON.stringify(env.API_KEY || env.VITE_API_KEY || ''),
      // Polyfill process object to prevent "process is not defined" error
      'process.env': {}
    }
  };
});