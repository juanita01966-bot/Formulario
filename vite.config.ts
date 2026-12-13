import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  build: {
    sourcemap: false,
    minify: 'esbuild',
    rollupOptions: {
      output: {
        manualChunks(id) {
          const normalizedId = id.replace(/\\/g, '/');
          if (!normalizedId.includes('/node_modules/')) return;

          if (
            normalizedId.includes('/node_modules/react/') ||
            normalizedId.includes('/node_modules/react-dom/') ||
            normalizedId.includes('/node_modules/react-router-dom/') ||
            normalizedId.includes('/node_modules/scheduler/')
          ) {
            return 'vendor-react';
          }

          if (
            normalizedId.includes('/node_modules/framer-motion/') ||
            normalizedId.includes('/node_modules/motion-dom/') ||
            normalizedId.includes('/node_modules/motion-utils/')
          ) {
            return 'vendor-motion';
          }

          if (normalizedId.includes('/node_modules/lucide-react/')) {
            return 'vendor-icons';
          }

          if (
            normalizedId.includes('/node_modules/qrcode/') ||
            normalizedId.includes('/node_modules/dijkstrajs/') ||
            normalizedId.includes('/node_modules/encode-utf8/') ||
            normalizedId.includes('/node_modules/pngjs/')
          ) {
            return 'vendor-qr';
          }
        },
      },
    },
  },
  server: {
    port: 5173,
    watch: {
      ignored: ['**/server/**'],
    },
    proxy: {
      '/api': {
        target: 'http://localhost:3001',
        changeOrigin: true,
      },
    },
  },
});
