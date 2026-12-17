import { defineConfig } from '@playwright/test';

/**
 * 端到端用例跑生产构建产物（vite preview 静态服务 site/），而不是 dev server：
 * 1) 证据对应真正交付的 site/index.html；2) 避免 Vite 文件监听在 Windows 上被
 * 编辑器的临时文件触发 EBUSY 而中断测试。file:// 直开由 e2e/static-html.spec.ts 单独验证。
 */
export const PREVIEW_PORT = 4416;
const BASE_URL = `http://127.0.0.1:${PREVIEW_PORT}`;

export default defineConfig({
  testDir: './e2e',
  timeout: 90_000,
  expect: { timeout: 10_000 },
  fullyParallel: false,
  workers: 1,
  retries: 0,
  reporter: [['list']],
  use: {
    baseURL: BASE_URL,
    viewport: { width: 1440, height: 900 },
    deviceScaleFactor: 1.5,
    trace: 'off',
    video: 'off',
    screenshot: 'off',
  },
  webServer: {
    command: `npm run build && npm run preview -- --port ${PREVIEW_PORT} --strictPort`,
    url: BASE_URL,
    reuseExistingServer: false,
    timeout: 180_000,
    stdout: 'ignore',
    stderr: 'pipe',
  },
});
