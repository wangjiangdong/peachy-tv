import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ command }) => ({
  // 生产构建使用相对路径，便于部署到 GitHub Pages 的任意子路径以及 Electron 本地服务
  base: command === 'build' ? './' : '/',
  plugins: [react()],
  server: {
    host: '0.0.0.0',
    port: 5173,
  },
  preview: {
    host: '0.0.0.0',
    port: 4173,
  },
  build: {
    target: 'es2022',
    // hls.js 仅在播放 HLS 流时按需加载，单文件体积较大属于预期
    chunkSizeWarningLimit: 650,
  },
  test: {
    environment: 'node',
    include: ['tests/**/*.test.js'],
  },
}));
