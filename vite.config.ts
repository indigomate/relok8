import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import {defineConfig, loadEnv} from 'vite';

export default defineConfig(({mode}) => {
  const env = loadEnv(mode, process.cwd(), '');
  const clerkKey = env.VITE_CLERK_PUBLISHABLE_KEY || process.env.VITE_CLERK_PUBLISHABLE_KEY || '';
  const convexUrl = env.VITE_CONVEX_URL || process.env.VITE_CONVEX_URL || '';
  const useMockBackend =
    !clerkKey ||
    !convexUrl ||
    clerkKey.includes('YOUR_') ||
    !convexUrl.startsWith('https://');

  const alias: Record<string, string> = {
    '@': path.resolve(import.meta.dirname, '.'),
  };

  if (useMockBackend) {
    alias['@clerk/react'] = path.resolve(import.meta.dirname, 'src/lib/mocks/clerk.tsx');
    alias['convex/react'] = path.resolve(import.meta.dirname, 'src/lib/mocks/convex.tsx');
    alias['convex/react-clerk'] = path.resolve(import.meta.dirname, 'src/lib/mocks/convexClerk.tsx');
  }

  return {
    plugins: [react(), tailwindcss()],
    resolve: {
      alias,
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
