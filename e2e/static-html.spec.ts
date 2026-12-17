import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { dragCardTo } from './helpers';

const SITE_HTML = path.resolve(process.cwd(), 'site', 'index.html');
const FILE_URL = pathToFileURL(SITE_HTML).href;

/**
 * 返修 #2 的验收：不装依赖、不起服务，Chromium 直接用 file:// 打开交付的 site/index.html。
 * - 静态产物必须自包含（无外链 script/link，页面运行期间不发任何 http(s) 请求）；
 * - 打开后就是可交互看板：20 张卡；真实鼠标把 OPP-2411 拖到已关闭，完成关闭原因全流程；
 * - 看板/列表可点击切换。
 */
test('静态 HTML 单文件：file:// 直接打开、零安装、零外链，关闭商机全流程可点击', async ({ page }) => {
  const html = fs.readFileSync(SITE_HTML, 'utf8');
  const bytes = fs.statSync(SITE_HTML).size;
  // 构建产物本身必须自包含：无带 src 的 script、无带 href 的 link；不能还是引用 TS 源码的开发页。
  expect(html).not.toContain('/src/main.tsx');
  expect(/<script\b[^>]*\bsrc\s*=/.test(html)).toBe(false);
  expect(/<link\b[^>]*\bhref\s*=/.test(html)).toBe(false);
  expect((html.match(/<script\b/g) || []).length).toBeGreaterThanOrEqual(1);
  expect((html.match(/<style\b/g) || []).length).toBeGreaterThanOrEqual(1);
  // 构建产物里不能残留被替换掉的金额标题，且必须包含改写后的两张标题（证明 site/ 是当前源码构建的）。
  expect(html).not.toContain('5000 万');
  expect(html).not.toContain('1.2 亿');
  expect(html).toContain('A 轮融资进行中，寻产业资本领投');
  expect(html).toContain('新材料产线扩产，寻长期资本支持');
  console.log(`[static-html] opened site/index.html via file:// bytes=${bytes} scriptTags=${(html.match(/<script\b/g) || []).length} styleTags=${(html.match(/<style\b/g) || []).length}`);

  const httpRequests: string[] = [];
  const pageErrors: string[] = [];
  page.on('request', (req) => { if (/^https?:/i.test(req.url())) httpRequests.push(req.url()); });
  page.on('pageerror', (err) => pageErrors.push(String(err)));

  await page.goto(FILE_URL);
  await expect(page.getByTestId('board')).toBeVisible();
  await expect(page.getByTestId('column-registered')).toBeVisible();
  await expect(page.getByTestId('column-closed')).toBeVisible();
  await expect(page.locator('[data-card-id]')).toHaveCount(20);
  expect(httpRequests).toEqual([]);
  expect(pageErrors).toEqual([]);

  // 真实鼠标轨迹：需求登记的 OPP-2411 → 已关闭
  await dragCardTo(page, 'OPP-2411', 'closed');
  const dialog = page.getByTestId('dialog-close');
  await expect(dialog).toBeVisible();
  const reasons = page.locator('[data-testid^="close-reason-"] .option__label');
  await expect(reasons).toHaveCount(4);
  await expect(reasons).toHaveText(['需求取消', '无合适资源', '对方拒绝', '其他']);
  for (const id of ['cancelled', 'no_resource', 'rejected', 'other']) await expect(page.getByTestId(`close-reason-${id}`)).toBeVisible();

  // 不选原因点确认：被拦下，弹框保留，卡片原地不动
  await page.getByTestId('close-confirm').click();
  await expect(page.getByTestId('close-hint')).toHaveText('请先选择关闭原因');
  await expect(dialog).toBeVisible();
  await expect(page.getByTestId('card-OPP-2411')).toHaveAttribute('data-stage', 'registered');
  await expect(page.getByTestId('col-count-closed')).toHaveText('2');

  // 选「无合适资源」后确认
  await page.getByTestId('close-reason-no_resource').click();
  await expect(page.getByTestId('close-hint')).toHaveText('已选：无合适资源');
  await page.getByTestId('close-confirm').click();
  await expect(dialog).toBeHidden();
  const card = page.getByTestId('card-OPP-2411');
  await expect(card).toHaveAttribute('data-stage', 'closed');
  await expect(card).toHaveAttribute('data-draggable', 'false');
  await expect(page.getByTestId('card-reason-OPP-2411')).toHaveText('关闭：无合适资源');
  await expect(page.getByTestId('col-count-closed')).toHaveText('3');
  await expect(page.getByTestId('col-count-registered')).toHaveText('4');
  await card.scrollIntoViewIfNeeded();
  await expect(card).toBeVisible();
  await expect(page.getByTestId('card-reason-OPP-2411')).toBeVisible();

  // 静态产物里的看板 / 列表切换可点击
  await page.getByTestId('view-list').click();
  await expect(page.getByTestId('list-view')).toBeVisible();
  await expect(page.locator('[data-testid^="row-OPP-"]')).toHaveCount(20);
  await page.getByTestId('view-board').click();
  await expect(page.getByTestId('board')).toBeVisible();
  await expect(page.getByTestId('card-OPP-2411')).toHaveAttribute('data-stage', 'closed');

  expect(httpRequests).toEqual([]);
  expect(pageErrors).toEqual([]);
});
