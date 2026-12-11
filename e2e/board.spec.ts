import { expect, test } from '@playwright/test';
import { dragCardTo, openBoard, shot } from './helpers';
import { STAGES } from '../src/lib/board';

test.describe.configure({ mode: 'serial' });

test('AC1 看板六列齐全，列头显示数量，样例卡片 20 张', async ({ page }) => {
  await openBoard(page);
  await expect(page.getByTestId('board')).toHaveAttribute('data-columns', '6');
  await shot(page, '01-board-overview.png', true);

  let total = 0;
  for (const stage of STAGES) {
    const column = page.getByTestId(`column-${stage.id}`);
    await expect(column).toBeVisible();
    const badge = page.getByTestId(`col-count-${stage.id}`);
    const text = (await badge.textContent())?.trim() ?? '';
    expect(text).toMatch(/^\d+$/);
    const count = Number(text);
    const cards = column.locator('[data-card-id]');
    expect(await cards.count()).toBe(count);
    expect(count).toBe(Number(await column.getAttribute('data-count')));
    total += count;
  }
  expect(STAGES).toHaveLength(6);
  expect(total).toBe(20);
  expect(total).toBeGreaterThanOrEqual(18);

  await page.getByTestId('board').screenshot({ path: 'docs/screenshots/02-column-counts.png' });
});

test('AC3 停留超过 14 天的卡片显示红色停留天数', async ({ page }) => {
  await openBoard(page);
  const rows = await page.evaluate(() => {
    const cards = Array.from(document.querySelectorAll('[data-testid^="card-days-"]'));
    return cards.map((node) => {
      const el = node as HTMLElement;
      const card = el.closest('[data-card-id]') as HTMLElement;
      return {
        id: card?.dataset.cardId ?? '',
        days: Number(card?.dataset.stayDays ?? -1),
        color: getComputedStyle(el).color,
        staleClass: el.className.includes('card__days--stale'),
        text: (el.textContent ?? '').trim(),
      };
    });
  });

  expect(rows.length).toBe(20);
  const stale = rows.filter((row) => row.days > 14);
  const fresh = rows.filter((row) => row.days <= 14);
  expect(stale.length).toBe(6);

  for (const row of stale) {
    expect(row.color).toBe('rgb(220, 38, 38)');
    expect(row.staleClass).toBe(true);
    expect(row.text).toContain(`停留 ${row.days} 天`);
  }
  for (const row of fresh) {
    expect(row.color).not.toBe('rgb(220, 38, 38)');
    expect(row.staleClass).toBe(false);
  }
  // 边界：14 天整不标红，13 天也不标红
  expect(rows.find((row) => row.id === 'OPP-2384')?.days).toBe(14);
  expect(rows.find((row) => row.id === 'OPP-2384')?.staleClass).toBe(false);
  expect(rows.find((row) => row.id === 'OPP-2394')?.days).toBe(13);

  await page.getByTestId('column-matching').screenshot({ path: 'docs/screenshots/03-stale-red-days.png' });
  await page.getByTestId('card-OPP-2388').screenshot({ path: 'docs/screenshots/04-card-anatomy.png' });
});

test('AC2 拖到「已关闭」弹出关闭原因框，4 个原因可见且必选', async ({ page }) => {
  await openBoard(page);
  await dragCardTo(page, 'OPP-2411', 'closed');

  const dialog = page.getByTestId('dialog-close');
  await expect(dialog).toBeVisible();
  const reasons = dialog.locator('[data-testid^="close-reason-"]');
  await expect(reasons).toHaveCount(4);
  for (const label of ['需求取消', '无合适资源', '对方拒绝', '其他']) {
    await expect(dialog.getByText(label, { exact: true })).toBeVisible();
  }
  await shot(page, '05-close-dialog.png');

  // 未选原因直接确认：不落库，并出现必填提示
  await expect(page.getByTestId('close-confirm')).toHaveAttribute('data-ready', 'false');
  await page.getByTestId('close-confirm').click();
  await expect(page.getByTestId('close-hint')).toHaveText('请先选择关闭原因');
  await expect(dialog).toBeVisible();
  await shot(page, '06-close-dialog-required.png');

  await page.getByTestId('close-reason-no_resource').click();
  await expect(page.getByTestId('close-reason-no_resource')).toHaveAttribute('data-selected', 'true');
  await expect(page.getByTestId('close-hint')).toHaveText('已选：无合适资源');
  await shot(page, '07-close-dialog-selected.png');

  await expect(page.getByTestId('close-confirm')).toHaveAttribute('data-ready', 'true');
  await page.getByTestId('close-confirm').click();
  await expect(dialog).toBeHidden();
  await expect(page.getByTestId('card-OPP-2411')).toHaveAttribute('data-stage', 'closed');
  await expect(page.getByTestId('card-reason-OPP-2411')).toHaveText('关闭：无合适资源');
  await expect(page.getByTestId('col-count-closed')).toHaveText('3');
  await expect(page.getByTestId('col-count-registered')).toHaveText('4');
  await shot(page, '08-close-result.png', true);
});

test('撮合成功需记录成功形式与日期', async ({ page }) => {
  await openBoard(page);
  await dragCardTo(page, 'OPP-2365', 'matched');

  const dialog = page.getByTestId('dialog-match');
  await expect(dialog).toBeVisible();
  await expect(dialog.locator('[data-testid^="match-form-"]')).toHaveCount(5);
  await shot(page, '09-match-dialog.png');

  await page.getByTestId('match-confirm').click();
  await expect(page.getByTestId('match-hint')).toHaveText('请填写成功形式与日期');

  await page.getByTestId('match-form-合作签约').click();
  await expect(page.getByTestId('match-date')).toHaveValue('2026-12-11');
  await page.getByTestId('match-confirm').click();

  await expect(dialog).toBeHidden();
  await expect(page.getByTestId('card-OPP-2365')).toHaveAttribute('data-stage', 'matched');
  await expect(page.getByTestId('card-match-OPP-2365')).toHaveText('合作签约 · 2026-12-11');
  await shot(page, '10-match-result.png');
});

test('AC4 从「已关闭」拖回显示禁止提示与禁止光标', async ({ page }) => {
  await openBoard(page);
  const closedCard = page.getByTestId('card-OPP-2342');
  await expect(closedCard).toHaveAttribute('data-draggable', 'false');
  expect(await closedCard.evaluate((node) => getComputedStyle(node).cursor)).toBe('not-allowed');

  await dragCardTo(page, 'OPP-2342', 'registered');
  await expect(page.getByTestId('toast-text')).toHaveText('已关闭的商机不能拖回其他阶段');
  await expect(page.getByTestId('app')).toHaveAttribute('data-last-drop', 'blocked');
  await expect(closedCard).toHaveAttribute('data-stage', 'closed');
  await expect(page.getByTestId('col-count-closed')).toHaveText('2');
  await shot(page, '11-closed-drag-forbidden.png');
});

test('AC4 保存失败时卡片回弹并提示', async ({ page }) => {
  await openBoard(page);
  await page.getByTestId('demo-fail').click();
  await expect(page.getByTestId('fail-banner')).toBeVisible();

  await dragCardTo(page, 'OPP-2408', 'matching');
  await expect(page.getByTestId('toast-text')).toHaveText('保存失败，卡片已回到原阶段');
  await expect(page.getByTestId('app')).toHaveAttribute('data-last-drop', 'failed');
  await expect(page.getByTestId('card-OPP-2408')).toHaveAttribute('data-stage', 'registered');
  await expect(page.getByTestId('col-count-registered')).toHaveText('5');
  await shot(page, '12-save-failure-rollback.png');

  // 关闭失败开关后同一次拖拽成功，证明回弹不是死路
  await page.getByTestId('demo-fail').click();
  await dragCardTo(page, 'OPP-2408', 'matching');
  await expect(page.getByTestId('card-OPP-2408')).toHaveAttribute('data-stage', 'matching');
  await expect(page.getByTestId('col-count-matching')).toHaveText('5');
});

test('筛选：负责员工、需求类型、「只看我的」与空列占位', async ({ page }) => {
  await openBoard(page);

  await page.getByTestId('filter-owner').selectOption('u-lin');
  await expect(page.getByTestId('toolbar-count')).toHaveAttribute('data-visible', '5');
  const owners = await page.locator('[data-testid^="card-owner-"]').allTextContents();
  expect(owners.every((name) => name.trim() === '林泽宇')).toBe(true);
  await shot(page, '13-filter-owner.png', true);

  await page.getByTestId('filter-clear').click();
  await page.getByTestId('filter-type').selectOption('financing');
  await expect(page.getByTestId('toolbar-count')).toHaveAttribute('data-visible', '3');
  await shot(page, '14-filter-type.png', true);

  await page.getByTestId('filter-clear').click();
  await page.getByTestId('toggle-only-mine').click();
  await expect(page.getByTestId('toolbar-count')).toHaveAttribute('data-visible', '5');
  await expect(page.getByTestId('empty-closed')).toBeVisible();
  await expect(page.getByTestId('empty-closed')).toContainText('该阶段暂无商机');
  await shot(page, '15-only-mine-empty-column.png', true);
});

test('看板 / 列表视图切换，列表同样标注超期', async ({ page }) => {
  await openBoard(page);
  await page.getByTestId('view-list').click();
  await expect(page.getByTestId('board')).toBeHidden();
  await expect(page.getByTestId('list-view')).toBeVisible();
  await expect(page.locator('[data-testid^="row-OPP-"]')).toHaveCount(20);
  await expect(page.getByTestId('row-days-OPP-2388')).toHaveText('17 天 · 超期');
  await expect(page.getByTestId('row-days-OPP-2384')).toHaveText('14 天');
  await shot(page, '16-list-view.png', true);

  await page.getByTestId('view-board').click();
  await expect(page.getByTestId('board')).toBeVisible();
});

test('加载、报错、空看板三种状态', async ({ page }) => {
  await openBoard(page);

  await page.getByTestId('demo-loading').click();
  await expect(page.getByTestId('state-loading')).toBeVisible();
  await expect(page.getByTestId('state-loading')).toHaveAttribute('aria-busy', 'true');
  await shot(page, '17-loading.png');

  await page.getByTestId('demo-error').click();
  await expect(page.getByTestId('state-error')).toBeVisible();
  await shot(page, '18-error.png');
  await page.getByTestId('error-retry').click();
  await expect(page.getByTestId('board')).toBeVisible({ timeout: 5000 });

  await page.getByTestId('demo-empty').click();
  await expect(page.getByTestId('state-empty')).toBeVisible();
  await shot(page, '19-empty-board.png');

  await page.getByTestId('demo-reset').click();
  await expect(page.getByTestId('board')).toBeVisible();
  await expect(page.getByTestId('toolbar-count')).toHaveAttribute('data-visible', '20');
});
