// 录一段 AC2 的完整交互：拖到已关闭 → 4 个原因可见 → 未选原因确认被拦 → 选原因确认 → 卡片进已关闭带原因标签。
// 用法：npm run build && npm run record
// 录的是交付静态产物 site/index.html 本身（file:// 直接打开，不依赖开发服务器）。
// 输出 docs/recordings/close-reason-flow.webm；如 FFMPEG_PATH / PATH 里有 ffmpeg，另转一份 .mp4。
// 为便于观看，录屏时在页面上叠加了指针圆环与底部字幕，并把 toast 上移以免被字幕遮挡（仅录制时注入，应用源码与构建产物未改动）。
import { chromium } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { spawnSync } from 'node:child_process';

const ROOT = process.cwd();
const HTML = path.join(ROOT, 'site', 'index.html');
if (!fs.existsSync(HTML)) { console.error('缺少 site/index.html，请先 npm run build'); process.exit(1); }
const OUT_DIR = path.join(ROOT, 'docs', 'recordings');
fs.mkdirSync(OUT_DIR, { recursive: true });
const RAW_DIR = path.join(ROOT, 'test-results', 'recording-raw');
fs.rmSync(RAW_DIR, { recursive: true, force: true });
fs.mkdirSync(RAW_DIR, { recursive: true });
const W = 1440; const H = 1100;
const WEBM = path.join(OUT_DIR, 'close-reason-flow.webm');
const MP4 = path.join(OUT_DIR, 'close-reason-flow.mp4');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const started = Date.now();
const timeline = [];

const browser = await chromium.launch();
const context = await browser.newContext({
  viewport: { width: W, height: H },
  deviceScaleFactor: 1,
  locale: 'zh-CN',
  recordVideo: { dir: RAW_DIR, size: { width: W, height: H } },
});
const page = await context.newPage();
const video = page.video();
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
const requests = [];
page.on('request', (r) => { if (/^https?:/i.test(r.url())) requests.push(r.url()); });
await page.goto(pathToFileURL(HTML).href);
await page.getByTestId('board').waitFor({ state: 'visible' });
await sleep(500);

// 录制专用叠层：字幕 + 指针圆环（pointer-events:none，不改变任何交互）。
await page.evaluate(() => {
  const style = document.createElement('style');
  style.id = 'recording-overlay-style';
  style.textContent = [
    '#rec-halo{position:fixed;left:-99px;top:-99px;width:26px;height:26px;margin:-13px 0 0 -13px;border-radius:50%;',
    'border:2px solid rgba(37,99,235,.95);background:rgba(59,130,246,.22);box-shadow:0 0 0 6px rgba(59,130,246,.16);',
    'z-index:2147483647;pointer-events:none;transition:transform .07s ease,background .07s ease,border-color .07s ease}',
    '#rec-halo.is-down{transform:scale(.7);background:rgba(239,68,68,.4);border-color:rgba(239,68,68,.95)}',
    '#rec-caption{position:fixed;left:50%;bottom:22px;transform:translateX(-50%);max-width:1320px;padding:11px 26px;',
    'border-radius:16px;background:rgba(15,23,42,.94);color:#fff;font:600 18px/1.5 "Microsoft YaHei","PingFang SC",system-ui,sans-serif;',
    'letter-spacing:.2px;white-space:nowrap;z-index:2147483646;pointer-events:none;box-shadow:0 10px 28px rgba(15,23,42,.3)}',
    '.toast-layer{bottom:116px !important}',
  ].join('');
  document.head.appendChild(style);
  const halo = document.createElement('div'); halo.id = 'rec-halo'; document.body.appendChild(halo);
  window.addEventListener('mousemove', (e) => { halo.style.left = e.clientX + 'px'; halo.style.top = e.clientY + 'px'; }, true);
  window.addEventListener('mousedown', () => halo.classList.add('is-down'), true);
  window.addEventListener('mouseup', () => halo.classList.remove('is-down'), true);
  const cap = document.createElement('div'); cap.id = 'rec-caption'; cap.textContent = '① 初始看板：6 列 · 20 张商机卡'; document.body.appendChild(cap);
});
const pos = { x: 720, y: 640 };
async function glide(x, y, steps = 24, gap = 18) {
  const from = { ...pos };
  for (let i = 1; i <= steps; i++) { await page.mouse.move(from.x + (x - from.x) * i / steps, from.y + (y - from.y) * i / steps); await sleep(gap); }
  pos.x = x; pos.y = y;
}
async function caption(text, hold = 1200) {
  timeline.push({ atMs: Date.now() - started, caption: text });
  await page.evaluate((t) => { const el = document.getElementById('rec-caption'); if (el) el.textContent = t; }, text);
  console.log('[rec] ' + String(((Date.now() - started) / 1000).toFixed(1)).padStart(5) + 's  ' + text);
  await sleep(hold);
}
async function clickLoc(testId, holdAfter = 250) {
  const el = page.getByTestId(testId);
  const b = await el.boundingBox();
  if (!b) throw new Error('no box for ' + testId);
  await glide(b.x + b.width / 2, b.y + b.height / 2, 22, 16);
  await sleep(180);
  await page.mouse.down(); await sleep(110); await page.mouse.up();
  await sleep(holdAfter);
}
async function assertVisible(testId) { await page.getByTestId(testId).waitFor({ state: 'visible', timeout: 5000 }); }

await page.mouse.move(720, 640); await sleep(120);
// ① 初始看板
const c0 = await page.getByTestId('card-OPP-2411').boundingBox();
await caption('① 初始看板：6 列 · 20 张；把「需求登记」的 OPP-2411 拖到「已关闭」', 700);
await glide(c0.x + c0.width / 2, c0.y + 20, 26, 16); await sleep(350);
// ② 真实鼠标拖拽：mouse.down → 多步 move → drop
const t0 = await page.getByTestId('column-closed').boundingBox();
await page.mouse.down(); await sleep(80);
await glide(c0.x + c0.width / 2 + 24, c0.y + 34, 8, 28);
await glide(t0.x + t0.width / 2, t0.y + 150, 44, 20);
await sleep(420);
await page.mouse.up();
await assertVisible('dialog-close');
const reasons = await page.locator('[data-testid^="close-reason-"] .option__label').allTextContents();
if (reasons.length !== 4) throw new Error('expected 4 reasons, got ' + JSON.stringify(reasons));
await caption('② 拖到「已关闭」→ 弹出关闭原因框；4 个原因选项可见：需求取消 / 无合适资源 / 对方拒绝 / 其他', 600);
// 指针依次掠过四个选项（只悬停，不选择）
for (const id of ['close-reason-cancelled', 'close-reason-no_resource', 'close-reason-rejected', 'close-reason-other']) {
  const b = await page.getByTestId(id).boundingBox();
  await glide(b.x + b.width / 2 + 120, b.y + b.height / 2, 12, 16); await sleep(260);
}
await page.waitForTimeout(1600);
// ③ 不选原因直接点确认 → 被拦下
await glide(820, 660, 26, 16); await sleep(220);
await caption('③ 不选原因，直接点「确认关闭」', 480);
const bc = await page.getByTestId('close-confirm').boundingBox();
await glide(bc.x + bc.width / 2, bc.y + bc.height / 2, 20, 16); await sleep(160);
await page.mouse.down(); await sleep(110); await page.mouse.up(); await sleep(380);
const hint = await page.getByTestId('close-hint').innerText();
if (!hint.includes('请先选择关闭原因')) throw new Error('missing required hint: ' + hint);
await caption('③ 不选原因点确认被拦下：红字提示「请先选择关闭原因」，弹框仍在，卡片未移动', 2200);
// ④ 选择原因「无合适资源」
const br = await page.getByTestId('close-reason-no_resource').boundingBox();
await glide(br.x + br.width / 2 + 60, br.y + br.height / 2, 26, 16); await sleep(260);
await caption('④ 点选原因「无合适资源」', 420);
await page.mouse.down(); await sleep(110); await page.mouse.up(); await sleep(420);
const hint2 = await page.getByTestId('close-hint').innerText();
if (!hint2.includes('已选：无合适资源')) throw new Error('missing selected hint: ' + hint2);
await caption('④ 已选中「无合适资源」：提示变为「已选：无合适资源」', 1600);
// ⑤ 确认关闭
await glide(bc.x + bc.width / 2 + 6, bc.y + bc.height / 2, 24, 16); await sleep(260);
await caption('⑤ 点「确认关闭」：卡片进入「已关闭」列，并带「关闭：无合适资源」标签', 420);
await page.mouse.down(); await sleep(110); await page.mouse.up(); await sleep(750);
await page.getByTestId('dialog-close').waitFor({ state: 'hidden', timeout: 5000 });
const card = page.getByTestId('card-OPP-2411');
const stage = await card.getAttribute('data-stage');
const tag = await page.getByTestId('card-reason-OPP-2411').innerText();
const closedCount = await page.getByTestId('col-count-closed').innerText();
const registeredCount = await page.getByTestId('col-count-registered').innerText();
if (stage !== 'closed' || tag.trim() !== '关闭：无合适资源' || closedCount.trim() !== '3' || registeredCount.trim() !== '4') {
  throw new Error('final state mismatch: ' + JSON.stringify({ stage, tag, closedCount, registeredCount }));
}
const targetBox = await page.getByTestId('column-closed').boundingBox();
const tagBox = await page.getByTestId('card-reason-OPP-2411').boundingBox();
// 让指针停在已关闭列下方空白处 / 标签右侧的空白处，避免圆环遮挡原因标签文字。
await glide(targetBox.x + targetBox.width - 24, tagBox.y + tagBox.height + 44, 28, 16); await sleep(400);
await caption('⑤ 结果：已关闭列 2→' + closedCount.trim() + '，卡片带标签「' + tag.trim() + '」；需求登记列 5→' + registeredCount.trim() + '，卡片在「已关闭」列最上方', 2600);
await caption('✓ 全流程完成：拖到已关闭 → 4 个原因可见 → 未选被拦 → 选「无合适资源」确认 → 进入已关闭列并带原因标签', 2400);

if (errors.length) throw new Error('page errors: ' + errors.join('; '));
if (requests.length) throw new Error('unexpected http requests during file:// recording: ' + requests.join(', '));
const rawPath = await video.path();
await context.close();
await browser.close();
fs.copyFileSync(rawPath, WEBM);
const size = fs.statSync(WEBM).size;
if (size < 50 * 1024) throw new Error('recording too small: ' + size);
console.log('[rec] webm=' + WEBM + ' bytes=' + size);

// ffmpeg 转 mp4（可选）
const ffmpeg = process.env.FFMPEG_PATH || ['ffmpeg'];
function findFfmpeg() {
  const candidates = []; if (process.env.FFMPEG_PATH) candidates.push(process.env.FFMPEG_PATH); candidates.push('ffmpeg');
  for (const c of candidates) { const r = spawnSync(c, ['-version'], { encoding: 'utf8' }); if (r.status === 0) return c; }
  return null;
}
const ff = findFfmpeg();
let mp4Bytes = 0;
if (ff) {
  const r = spawnSync(ff, ['-y', '-hide_banner', '-loglevel', 'error', '-i', WEBM, '-c:v', 'libx264', '-preset', 'medium', '-crf', '23', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', '-an', MP4], { stdio: 'inherit' });
  if (r.status === 0 && fs.existsSync(MP4)) { mp4Bytes = fs.statSync(MP4).size; console.log('[rec] mp4=' + MP4 + ' bytes=' + mp4Bytes); }
  else console.warn('[rec] ffmpeg 转码失败，仅保留 webm');
} else { console.warn('[rec] 未找到 ffmpeg，仅输出 webm（可用 FFMPEG_PATH 指定）'); }

const meta = {
  recordedAt: new Date().toISOString(),
  durationMsApprox: Date.now() - started,
  viewport: { width: W, height: H }, deviceScaleFactor: 1,
  sourceArtifact: 'site/index.html', openedVia: 'file://',
  httpRequests: requests.length, pageErrors: errors.length,
  reasons, final: { stage, tag: tag.trim(), closedCount: closedCount.trim(), registeredCount: registeredCount.trim() },
  webm: { path: 'docs/recordings/close-reason-flow.webm', bytes: size },
  mp4: mp4Bytes ? { path: 'docs/recordings/close-reason-flow.mp4', bytes: mp4Bytes } : null,
  timelineMsFromScriptStart: timeline,
};
fs.mkdirSync(path.join(ROOT, 'docs', 'evidence'), { recursive: true });
fs.writeFileSync(path.join(ROOT, 'docs', 'evidence', 'recording-meta.json'), JSON.stringify(meta, null, 2) + '\n', 'utf8');
fs.rmSync(RAW_DIR, { recursive: true, force: true });
console.log('[rec] OK ' + JSON.stringify({ webmBytes: size, mp4Bytes, durationMsApprox: meta.durationMsApprox }));
process.exit(0);
