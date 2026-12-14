import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import {defineConfig} from 'vite';

export default defineConfig(() => {
  if (process.env.VITE_CLERK_PUBLISHABLE_KEY?.includes('YOUR_')) {
    delete process.env.VITE_CLERK_PUBLISHABLE_KEY;
  }
  if (process.env.VITE_CONVEX_URL?.includes('YOUR_')) {
    delete process.env.VITE_CONVEX_URL;
  }

  return {
    plugins: [react(), tailwindcss()],
    resolve: {
      alias: {
        '@': path.resolve(import.meta.dirname, '.'),
      },
    },
    build: {
      rollupOptions: {
        output: {
          chunkFileNames: (chunkInfo) => {
            const sanitized = (chunkInfo.name || 'chunk').replace(/error/gi, 'handler');
            return `assets/${sanitized}-[hash].js`;
          },
        },
      },
    },
    server: {
      host: '0.0.0.0',
      port: 3000,
      allowedHosts: true,
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
