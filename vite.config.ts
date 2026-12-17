/// <reference types="vitest" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { viteSingleFile } from 'vite-plugin-singlefile';

/**
 * 交付物是可直接打开的静态 HTML：viteSingleFile 把 JS/CSS 全部内联进唯一的 site/index.html。
 * 输出放 site/（仓库队列会跳过名为 dist/build 的目录）；base 用相对路径，可放到任意目录或静态托管。
 */
export default defineConfig({
  base: './',
  plugins: [react(), viteSingleFile()],
  build: { outDir: 'site', emptyOutDir: true, sourcemap: false },
  test: {
    environment: 'jsdom',
    include: ['tests/**/*.test.ts', 'tests/**/*.test.tsx'],
    reporters: ['verbose'],
    css: false,
  },
});
