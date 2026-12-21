import { readFileSync } from 'node:fs';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const packageJson = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8'));
const apiPort = Number.parseInt(process.env.FLORIVOW_API_PORT || process.env.PORT || '8787', 10) || 8787;

export default defineConfig(({ mode }) => {
  const appBuild = mode === 'app';

  return {
    define: { __APP_VERSION__: JSON.stringify(packageJson.version) },
    plugins: [react()],
    publicDir: appBuild ? 'public-app' : 'public',
    build: {
      outDir: appBuild ? 'dist-app' : 'dist',
      emptyOutDir: true,
      rollupOptions: {
        output: {
          manualChunks: {
            'react-vendor': ['react', 'react-dom', 'react-router-dom'],
            motion: ['framer-motion'],
            icons: ['lucide-react'],
          },
        },
      },
    },
    server: {
      allowedHosts: ['terminal.local'],
      proxy: {
        '/api': {
          target: `http://127.0.0.1:${apiPort}`,
          changeOrigin: false,
        },
      },
    },
  };
});
