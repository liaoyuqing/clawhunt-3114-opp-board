// 静态交付物自检（不启动浏览器）：site/index.html 是否为自包含单文件，且构建自当前源码。
// 用法：node scripts/verify-static.mjs   （npm run verify:static）
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const FILE = path.join(ROOT, 'site', 'index.html');
const html = fs.readFileSync(FILE, 'utf8');
const bytes = fs.statSync(FILE).size;
const count = (re) => (html.match(re) || []).length;
const scriptTags = count(/<script\b/g);
const styleTags = count(/<style\b/g);
const scriptWithSrc = count(/<script\b[^>]*\bsrc\s*=/g);
const linkWithHref = count(/<link\b[^>]*\bhref\s*=/g);
const refsMainTsx = html.includes('/src/main.tsx') ? 1 : 0;
const old2408 = html.includes('5000 万') ? 1 : 0;
const old2381 = html.includes('1.2 亿') ? 1 : 0;
const new2408 = html.includes('A 轮融资进行中，寻产业资本领投') ? 1 : 0;
const new2381 = html.includes('新材料产线扩产，寻长期资本支持') ? 1 : 0;
const files = fs.readdirSync(path.join(ROOT, 'site'));
const checks = [
  ['site 目录只有一个文件 index.html', files.length === 1 && files[0] === 'index.html'],
  ['文件大小 > 150000 字节', bytes > 150000],
  ['无指向 TS 源码的开发入口', refsMainTsx === 0],
  ['无外链 script src', scriptWithSrc === 0],
  ['无外链 link href', linkWithHref === 0],
  ['至少 1 个内联 script 与 1 个内联 style', scriptTags >= 1 && styleTags >= 1],
  ['不残留两张涉事金额标题', old2408 === 0 && old2381 === 0],
  ['包含改写后的两张标题', new2408 === 1 && new2381 === 1],
];
const failed = checks.filter(([, ok]) => !ok);
console.log('# verify-static: site/index.html 自包含与数据一致性');
console.log(`STATIC | files=${files.join(',')} | bytes=${bytes} | scriptTags=${scriptTags}(src=${scriptWithSrc}) | styleTags=${styleTags} | linkWithHref=${linkWithHref} | refsMainTsx=${refsMainTsx} | oldMoneyTitles=${old2408 + old2381} | newTitles=${new2408 + new2381}`);
for (const [name, ok] of checks) console.log(`  [${ok ? 'PASS' : 'FAIL'}] ${name}`);
if (failed.length) { console.error('[verify-static] FAILED: ' + failed.map(([n]) => n).join('; ')); process.exit(1); }
console.log('[verify-static] OK ' + checks.length + ' checks');
process.exit(0);
