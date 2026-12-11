import { expect, type Page } from '@playwright/test';
import type { Stage } from '../src/types';

/** 用真实鼠标轨迹触发 HTML5 原生拖拽，避免合成事件绕过 React 处理器。 */
export async function dragCardTo(page: Page, cardId: string, stage: Stage): Promise<void> {
  const source = page.getByTestId(`card-${cardId}`);
  const target = page.getByTestId(`column-${stage}`);
  await source.scrollIntoViewIfNeeded();
  await target.scrollIntoViewIfNeeded();
  const from = await source.boundingBox();
  const to = await target.boundingBox();
  if (!from || !to) throw new Error(`drag source/target not visible: ${cardId} -> ${stage}`);

  await page.mouse.move(from.x + from.width / 2, from.y + 16);
  await page.mouse.down();
  await page.mouse.move(from.x + from.width / 2 + 26, from.y + 30, { steps: 6 });
  await page.mouse.move(to.x + to.width / 2, to.y + Math.min(150, to.height - 30), { steps: 16 });
  await page.waitForTimeout(120);
  await page.mouse.up();
  await page.waitForTimeout(220);
}

export async function openBoard(page: Page, query = ''): Promise<void> {
  await page.goto(`/${query}`);
  await expect(page.getByTestId('board')).toBeVisible();
  await page.waitForTimeout(150);
}

export async function shot(page: Page, name: string, fullPage = false): Promise<void> {
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(120);
  await page.screenshot({ path: `docs/screenshots/${name}`, fullPage });
}
