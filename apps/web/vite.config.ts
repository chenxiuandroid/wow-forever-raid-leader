import path from 'node:path';
import { fileURLToPath } from 'node:url';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, '..', '..');

export default defineConfig({
  base: process.env.VITE_BASE_PATH ?? '/',
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@wow-rl/shared': path.resolve(repoRoot, 'packages/shared/src/index.ts'),
      '@wow-rl/core': path.resolve(repoRoot, 'packages/core/src/index.ts'),
      '@data': path.resolve(repoRoot, 'data'),
    },
  },
  build: {
    target: ['es2019', 'chrome80', 'safari13.1'],
    cssTarget: 'chrome80',
    modulePreload: false,
    chunkSizeWarningLimit: 1200,
    rollupOptions: {
      output: {
        // 合并首屏同步依赖为单一入口包，大幅降低手机弱网访问 GitHub Pages 时多分包丢包导致白屏卡死的概率
        inlineDynamicImports: true,
      },
    },
  },
  server: {
    port: 5173,
    host: '127.0.0.1',
    fs: {
      allow: [repoRoot],
    },
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:3001',
        changeOrigin: true,
      },
    },
  },
});
