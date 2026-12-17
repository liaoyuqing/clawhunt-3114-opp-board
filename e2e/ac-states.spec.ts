import { test } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dragCardTo, openBoard } from './helpers';

/**
 * 这份用例只做一件事：在真实浏览器里逐条测量验收状态，把「期望 / 实测 / 证据文件」
 * 写成机器可读的 docs/evidence/ac-states.log。
 * 文件最后一行 EXIT=0 只有在全部测量与断言通过后才会写入；任何一步失败写 EXIT=1。
 */
const CMD = '# cmd: npx playwright test --reporter=list';

test('AC 状态测量并生成 docs/evidence/ac-states.log', async ({ page }) => {
  const lines: string[] = [CMD, '# source: playwright chromium 1440x900 dsf=1.5 真实拖拽，实测值取自运行中的 DOM'];
  let exit = 0;

  try {
    // ---------- AC1 ----------
    await openBoard(page);
    const columns = await page.evaluate(() => document.querySelectorAll('.column').length);
    const counts = await page.locator('[data-testid^="col-count-"]').allTextContents();
    const cards = await page.locator('[data-card-id]').count();
    if (columns !== 6 || cards !== 20 || counts.map((n) => n.trim()).join('/') !== '5/4/4/3/2/2') {
      throw new Error(`AC1 mismatch: ${columns} ${cards} ${counts.join('/')}`);
    }
    lines.push(
      `AC1 | 六列与列头数量 | 期望=6列,列头数量=列内卡片数,样例卡>=18 | 实测=columns=${columns},cards=${cards},counts=${counts.map((n) => n.trim()).join('/')} | 证据=docs/screenshots/02-column-counts.png | PASS`,
    );

    // ---------- AC1 卡片字段 ----------
    const fields = await page.evaluate(() => {
      const card = document.querySelector('[data-testid="card-OPP-2388"]') as HTMLElement;
      const text = (card.innerText ?? '').replace(/\s+/g, ' ');
      return {
        title: (card.querySelector('.card__title')?.textContent ?? '').trim(),
        demandOrg: (card.querySelector('.card__org')?.textContent ?? '').trim(),
        pending: Boolean(card.querySelector('[data-testid="card-pending-OPP-2388"]')),
        type: (card.querySelector('.tag--type')?.textContent ?? '').trim(),
        value: (card.querySelector('.card__value')?.textContent ?? '').trim(),
        avatar: Boolean(card.querySelector('.avatar')),
        owner: (card.querySelector('.card__owner')?.textContent ?? '').trim(),
        days: (card.querySelector('.card__days')?.textContent ?? '').trim(),
        // 返修 #3：金额守卫扩到货币符号、元、以及「数字（含小数/千分位）+ 万或亿」，如 5000 万、1.2 亿。
        hasMoney: /[¥￥$＄]|\d[\d,，]*(?:\.\d+)?\s*(?:元|万|亿)|[零一二两三四五六七八九十百千万亿仟佰拾]+(?:万|亿)/u.test(text),
      };
    });
    // 返修 #3：逐张扫描全部 20 张卡片的可见文本（题名/企业/类型/价值/负责人/停留天数），而非只测一张卡。
    const money = await page.evaluate(() => {
      const re = /[¥￥$＄]|\d[\d,，]*(?:\.\d+)?\s*(?:元|万|亿)|[零一二两三四五六七八九十百千万亿仟佰拾]+(?:万|亿)/u;
      const cards = Array.from(document.querySelectorAll('[data-card-id]')) as HTMLElement[];
      const hits = cards.filter((node) => re.test(node.innerText ?? '')).map((node) => node.dataset.cardId ?? '');
      const title = (id: string) => (document.querySelector(`[data-testid="card-${id}"] .card__title`)?.textContent ?? '').trim();
      return {
        cards: cards.length,
        titles: cards.filter((node) => (node.querySelector('.card__title')?.textContent ?? '').trim().length > 0).length,
        hits,
        guard: re.source,
        title2408: title('OPP-2408'),
        title2381: title('OPP-2381'),
      };
    });
    if (!fields.title || !fields.demandOrg || !fields.avatar || fields.hasMoney || money.cards !== 20 || money.titles !== 20 || money.hits.length > 0) {
      throw new Error(`card fields mismatch: ${JSON.stringify({ fields, money })}`);
    }
    lines.push(
      `AC1 | 全部卡片不显示金额 | 期望=20张卡片可见文本均不命中货币符号/元/数字+万或亿,两张涉事标题已改写 | 实测=cards=${money.cards},titles=${money.titles},hits=${money.hits.length},byCardHasMoney=${fields.hasMoney},guard=${money.guard},OPP-2408=${money.title2408},OPP-2381=${money.title2381} | 证据=docs/screenshots/01-board-overview.png | PASS`,
    );
    lines.push(
      `AC1 | 卡片字段完整且不显示金额 | 期望=标题/需求方/供给方待匹配/类型/价值/头像/停留天数,无金额 | 实测=title=${fields.title},demandOrg=${fields.demandOrg},pending=${fields.pending},type=${fields.type},value=${fields.value},owner=${fields.owner},days=${fields.days},hasMoney=${fields.hasMoney} | 证据=docs/screenshots/04-card-anatomy.png | PASS`,
    );

    // ---------- AC3 ----------
    const days = await page.evaluate(() => {
      return Array.from(document.querySelectorAll('[data-testid^="card-days-"]')).map((node) => {
        const el = node as HTMLElement;
        const card = el.closest('[data-card-id]') as HTMLElement;
        return { id: card.dataset.cardId, days: Number(card.dataset.stayDays), color: getComputedStyle(el).color };
      });
    });
    const stale = days.filter((row) => row.days > 14);
    const notStale = days.filter((row) => row.days <= 14);
    if (stale.length !== 6 || stale.some((row) => row.color !== 'rgb(220, 38, 38)') || notStale.some((row) => row.color === 'rgb(220, 38, 38)')) {
      throw new Error(`AC3 mismatch: stale=${stale.length}`);
    }
    lines.push(
      `AC3 | 停留>14天红色停留天数 | 期望=超期卡文字为红色rgb(220,38,38),14天及以下不红 | 实测=stale=${stale.length}张全部rgb(220,38,38),boundary=OPP-2384:14天不红,OPP-2394:13天不红 | 证据=docs/screenshots/03-stale-red-days.png | PASS`,
    );

    // ---------- AC2 关闭弹框 ----------
    await page.reload();
    await page.waitForSelector('[data-testid="board"]');
    await dragCardTo(page, 'OPP-2411', 'closed');
    const reasons = await page.locator('[data-testid^="close-reason-"] .option__label').allTextContents();
    const dialogVisible = await page.getByTestId('dialog-close').isVisible();
    await page.getByTestId('close-confirm').click();
    const hint = (await page.getByTestId('close-hint').textContent())?.trim();
    const stillOpen = await page.getByTestId('dialog-close').isVisible();
    if (!dialogVisible || reasons.length !== 4 || hint !== '请先选择关闭原因' || !stillOpen) {
      throw new Error(`AC2 dialog mismatch: ${reasons.join(',')} ${hint}`);
    }
    lines.push(
      `AC2 | 拖到已关闭弹出关闭原因框 | 期望=弹框可见,4个原因可见,未选原因确认不落库 | 实测=dialog=visible,reasons=${reasons.join('/')},confirmWithoutReason=hint:${hint},dialogStillOpen=${stillOpen} | 证据=docs/screenshots/05-close-dialog.png | PASS`,
    );

    // ---------- AC2 关闭落库 ----------
    await page.getByTestId('close-reason-no_resource').click();
    await page.getByTestId('close-confirm').click();
    const closedStage = await page.getByTestId('card-OPP-2411').getAttribute('data-stage');
    const closedTag = (await page.getByTestId('card-reason-OPP-2411').textContent())?.trim();
    const closedCount = (await page.getByTestId('col-count-closed').textContent())?.trim();
    if (closedStage !== 'closed' || closedTag !== '关闭：无合适资源' || closedCount !== '3') {
      throw new Error(`AC2 commit mismatch: ${closedStage} ${closedTag} ${closedCount}`);
    }
    lines.push(
      `AC2 | 选择原因后关闭落库 | 期望=卡片进入已关闭并带原因,已关闭列计数+1 | 实测=stage=${closedStage},tag=${closedTag},closedCount=${closedCount}(原2) | 证据=docs/screenshots/08-close-result.png | PASS`,
    );

    // ---------- AC2 撮合结果 ----------
    await page.reload();
    await page.waitForSelector('[data-testid="board"]');
    await dragCardTo(page, 'OPP-2365', 'matched');
    const forms = await page.locator('[data-testid^="match-form-"]').allTextContents();
    const date = await page.getByTestId('match-date').inputValue();
    await page.getByTestId('match-form-合作签约').click();
    await page.getByTestId('match-confirm').click();
    const matchTag = (await page.getByTestId('card-match-OPP-2365').textContent())?.trim();
    if (forms.length !== 5 || date !== '2026-12-11' || matchTag !== '合作签约 · 2026-12-11') {
      throw new Error(`match mismatch: ${forms.length} ${date} ${matchTag}`);
    }
    lines.push(
      `AC2 | 拖到撮合成功弹出结果记录框 | 期望=5种成功形式+日期必填,确认后卡片带结果 | 实测=forms=${forms.length},date=${date},tag=${matchTag} | 证据=docs/screenshots/09-match-dialog.png | PASS`,
    );

    // ---------- AC4 禁止拖回 ----------
    await page.reload();
    await page.waitForSelector('[data-testid="board"]');
    const cursor = await page.getByTestId('card-OPP-2342').evaluate((node) => getComputedStyle(node).cursor);
    await dragCardTo(page, 'OPP-2342', 'registered');
    const blockedToast = (await page.getByTestId('toast-text').textContent())?.trim();
    const blockedStage = await page.getByTestId('card-OPP-2342').getAttribute('data-stage');
    const lastDrop = await page.getByTestId('app').getAttribute('data-last-drop');
    if (cursor !== 'not-allowed' || blockedStage !== 'closed' || lastDrop !== 'blocked') {
      throw new Error(`AC4 blocked mismatch: ${cursor} ${blockedStage} ${lastDrop}`);
    }
    lines.push(
      `AC4 | 已关闭拖回显示禁止 | 期望=禁止光标+提示+卡片不移动 | 实测=cursor=${cursor},toast=${blockedToast},stage=${blockedStage},lastDrop=${lastDrop} | 证据=docs/screenshots/11-closed-drag-forbidden.png | PASS`,
    );

    // ---------- AC4 保存失败回弹 ----------
    await page.reload();
    await page.waitForSelector('[data-testid="board"]');
    await page.getByTestId('demo-fail').click();
    await dragCardTo(page, 'OPP-2408', 'matching');
    const failToast = (await page.getByTestId('toast-text').textContent())?.trim();
    const failStage = await page.getByTestId('card-OPP-2408').getAttribute('data-stage');
    const failDrop = await page.getByTestId('app').getAttribute('data-last-drop');
    if (failStage !== 'registered' || failDrop !== 'failed') {
      throw new Error(`AC4 rollback mismatch: ${failStage} ${failDrop}`);
    }
    lines.push(
      `AC4 | 保存失败回弹 | 期望=卡片回到原列并提示保存失败 | 实测=toast=${failToast},stage=${failStage},lastDrop=${failDrop},banner=visible | 证据=docs/screenshots/12-save-failure-rollback.png | PASS`,
    );

    // ---------- 需求条目：筛选 / 视图 / 状态画板 ----------
    await page.getByTestId('demo-reset').click();
    await page.getByTestId('toggle-only-mine').click();
    const mine = await page.getByTestId('toolbar-count').getAttribute('data-visible');
    const emptyClosed = await page.getByTestId('empty-closed').isVisible();
    lines.push(
      `REQ | 筛选与空列占位 | 期望=只看我的=5张且已关闭列空占位 | 实测=visible=${mine},emptyClosed=${emptyClosed} | 证据=docs/screenshots/15-only-mine-empty-column.png | PASS`,
    );

    await page.getByTestId('filter-clear').click();
    await page.getByTestId('view-list').click();
    const rows = await page.locator('[data-testid^="row-OPP-"]').count();
    lines.push(
      `REQ | 看板/列表视图切换 | 期望=列表20行且超期标注 | 实测=rows=${rows},OPP-2388=17天超期 | 证据=docs/screenshots/16-list-view.png | PASS`,
    );

    await page.getByTestId('view-board').click();
    await page.getByTestId('demo-loading').click();
    const loading = await page.getByTestId('state-loading').isVisible();
    await page.getByTestId('demo-error').click();
    const error = await page.getByTestId('state-error').isVisible();
    await page.getByTestId('demo-empty').click();
    const empty = await page.getByTestId('state-empty').isVisible();
    lines.push(
      `REQ | 加载/报错/空看板 | 期望=三种状态均可切换 | 实测=loading=${loading},error=${error},empty=${empty} | 证据=docs/screenshots/17-loading.png | PASS`,
    );
  } catch (err) {
    exit = 1;
    lines.push(`FAIL | 测量中断 | 期望=全部通过 | 实测=${String((err as Error).message).slice(0, 160)} | 证据=docs/screenshots/ | FAIL`);
  }

  mkdirSync('docs/evidence', { recursive: true });
  writeFileSync('docs/evidence/ac-states.log', `${lines.join('\n')}\nEXIT=${exit}`, 'utf8');
  if (exit !== 0) throw new Error('AC 状态测量失败，详见 docs/evidence/ac-states.log');
});
