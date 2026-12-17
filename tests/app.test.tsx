import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import App from '../src/App';
import { SEED_OPPORTUNITIES } from '../src/data/seed';
import { STAGES, stayDays, isStale, DEMO_TODAY } from '../src/lib/board';
import { containsMoney, findMoney } from '../src/lib/money';

afterEach(cleanup);

describe('看板渲染（AC1）', () => {
  it('渲染 6 列，每列列头有数量且总数与样例一致', () => {
    render(<App />);
    const board = screen.getByTestId('board');
    expect(board.dataset.columns).toBe('6');
    expect(STAGES).toHaveLength(6);

    let sum = 0;
    for (const stage of STAGES) {
      const column = screen.getByTestId(`column-${stage.id}`);
      const badge = screen.getByTestId(`col-count-${stage.id}`);
      const count = Number(badge.textContent);
      expect(count).toBe(Number(column.dataset.count));
      sum += count;
    }
    expect(sum).toBe(SEED_OPPORTUNITIES.length);
    expect(sum).toBeGreaterThanOrEqual(18);
  });

  it('超期卡片带红色停留天数样式，未超期不带', () => {
    render(<App />);
    for (const item of SEED_OPPORTUNITIES) {
      const days = stayDays(item, DEMO_TODAY);
      const el = screen.getByTestId(`card-days-${item.id}`);
      if (isStale(days)) {
        expect(el.className).toContain('card__days--stale');
      } else {
        expect(el.className).not.toContain('card__days--stale');
      }
    }
  });
});

describe('视图切换与筛选', () => {
  it('切到列表视图后看板隐藏、列表出现', () => {
    render(<App />);
    expect(screen.getByTestId('board')).toBeTruthy();
    fireEvent.click(screen.getByTestId('view-list'));
    expect(screen.queryByTestId('board')).toBeNull();
    expect(screen.getByTestId('list-view')).toBeTruthy();
    expect(screen.getByTestId('app').dataset.view).toBe('list');

    fireEvent.click(screen.getByTestId('view-board'));
    expect(screen.getByTestId('board')).toBeTruthy();
  });

  it('「只看我的」把看板收窄到当前员工的商机', () => {
    render(<App />);
    const toggle = screen.getByTestId('toggle-only-mine').querySelector('input')!;
    fireEvent.click(toggle);
    const counter = screen.getByTestId('toolbar-count');
    expect(counter.dataset.visible).toBe('5');
    expect(counter.dataset.total).toBe(String(SEED_OPPORTUNITIES.length));
    // 当前员工名下没有已关闭商机，该列被清空并显示空列占位
    const closed = screen.getByTestId('column-closed');
    expect(Number(closed.dataset.count)).toBe(0);
    expect(screen.getByTestId('empty-closed')).toBeTruthy();
  });
});

describe('已关闭卡片不可拖拽（AC4 前置）', () => {
  it('已关闭卡片标记 draggable=false，且带禁止拖出提示', () => {
    render(<App />);
    const closedColumn = screen.getByTestId('column-closed');
    const cards = within(closedColumn).getAllByRole('article');
    expect(cards.length).toBeGreaterThan(0);
    for (const node of cards) {
      expect(node.dataset.draggable).toBe('false');
    }
    expect(within(closedColumn).getByTestId('card-locked-OPP-2342')).toBeTruthy();
  });
});

describe('金额守卫（返修 #3）', () => {
  it('看板 20 张卡片的可见文本不含任何金额，价值徽标只显示 高 / 中 / 低', () => {
    render(<App />);
    const board = screen.getByTestId('board');
    expect(findMoney(board.textContent ?? '')).toEqual([]);
    for (const item of SEED_OPPORTUNITIES) {
      const value = screen.getByTestId(`card-value-${item.id}`).textContent ?? '';
      expect(value).toMatch(/^价值 [高中低]$/);
    }
    expect(screen.getAllByTestId(/^card-value-/)).toHaveLength(SEED_OPPORTUNITIES.length);
  });

  it('列表视图 20 行的可见文本同样不含金额', () => {
    render(<App />);
    fireEvent.click(screen.getByTestId('view-list'));
    const list = screen.getByTestId('list-view');
    expect(containsMoney(list.textContent ?? '')).toBe(false);
    expect(screen.getAllByTestId(/^row-OPP-/)).toHaveLength(SEED_OPPORTUNITIES.length);
  });
});
