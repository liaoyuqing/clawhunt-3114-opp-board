import { describe, expect, it } from 'vitest';
import { planDrop, DROP_MESSAGES, ROLLBACK_MS } from '../src/lib/flow';
import { SEED_OPPORTUNITIES } from '../src/data/seed';
import { DEMO_TODAY, stayDays } from '../src/lib/board';

const seed = () => SEED_OPPORTUNITIES.map((item) => ({ ...item }));
const byId = (cards: typeof SEED_OPPORTUNITIES, id: string) => cards.find((item) => item.id === id)!;

describe('拖拽流转：成功路径', () => {
  it('拖到下一阶段会更新阶段并把停留天数重置为 0', () => {
    const cards = seed();
    const outcome = planDrop(cards, { cardId: 'OPP-2411', from: 'registered', to: 'matching' });
    expect(outcome.ok).toBe(true);
    if (!outcome.ok) return;
    const moved = byId(outcome.cards, 'OPP-2411');
    expect(moved.stage).toBe('matching');
    expect(moved.enteredAt).toBe(DEMO_TODAY);
    expect(stayDays(moved)).toBe(0);
  });

  it('拖拽失败时返回原始数组，调用方可直接回弹', () => {
    const cards = seed();
    const snapshot = JSON.stringify(cards);
    const outcome = planDrop(cards, { cardId: 'OPP-2411', from: 'registered', to: 'matching' }, {
      simulateSaveFailure: true,
    });
    expect(outcome.ok).toBe(false);
    expect(outcome.cards).toBe(cards);
    expect(JSON.stringify(outcome.cards)).toBe(snapshot);
  });
});

describe('拖拽流转：关闭与撮合', () => {
  it('未选关闭原因时拒绝落库', () => {
    const cards = seed();
    const outcome = planDrop(cards, { cardId: 'OPP-2411', from: 'registered', to: 'closed' });
    expect(outcome.ok).toBe(false);
    if (outcome.ok) return;
    expect(outcome.code).toBe('need_reason');
    expect(outcome.message).toBe(DROP_MESSAGES.need_reason);
  });

  it('选择原因后写入关闭原因并进入已关闭列', () => {
    const cards = seed();
    const outcome = planDrop(cards, {
      cardId: 'OPP-2411',
      from: 'registered',
      to: 'closed',
      reason: 'no_resource',
    });
    expect(outcome.ok).toBe(true);
    if (!outcome.ok) return;
    const moved = byId(outcome.cards, 'OPP-2411');
    expect(moved.stage).toBe('closed');
    expect(moved.closedReason).toBe('no_resource');
  });

  it('撮合成功缺少形式或日期时拒绝落库', () => {
    const cards = seed();
    const missingForm = planDrop(cards, { cardId: 'OPP-2411', from: 'negotiating', to: 'matched' });
    expect(missingForm.ok).toBe(false);
    if (!missingForm.ok) expect(missingForm.code).toBe('need_match');

    const badDate = planDrop(cards, {
      cardId: 'OPP-2411',
      from: 'negotiating',
      to: 'matched',
      match: { form: '采购签约', date: '2026/12/11' },
    });
    expect(badDate.ok).toBe(false);
  });

  it('撮合成功写入成功形式与日期', () => {
    const cards = seed();
    const outcome = planDrop(cards, {
      cardId: 'OPP-2365',
      from: 'negotiating',
      to: 'matched',
      match: { form: '合作签约', date: '2026-12-11' },
    });
    expect(outcome.ok).toBe(true);
    if (!outcome.ok) return;
    expect(byId(outcome.cards, 'OPP-2365').matchResult).toEqual({ form: '合作签约', date: '2026-12-11' });
  });
});

describe('拖拽流转：禁止与回弹', () => {
  it('从「已关闭」拖回其他列被拒绝并给出禁止提示', () => {
    const cards = seed();
    const outcome = planDrop(cards, { cardId: 'OPP-2342', from: 'closed', to: 'registered' });
    expect(outcome.ok).toBe(false);
    if (outcome.ok) return;
    expect(outcome.code).toBe('forbidden_closed');
    expect(outcome.message).toContain('已关闭');
    expect(outcome.cards).toBe(cards);
  });

  it('同列拖放不产生变更', () => {
    const cards = seed();
    const outcome = planDrop(cards, { cardId: 'OPP-2411', from: 'registered', to: 'registered' });
    expect(outcome.ok).toBe(false);
    if (outcome.ok) return;
    expect(outcome.code).toBe('same_column');
  });

  it('保存失败回弹状态：卡片仍在原列、提示文案与动画时长固定', () => {
    const cards = seed();
    const outcome = planDrop(
      cards,
      { cardId: 'OPP-2408', from: 'registered', to: 'matching' },
      { simulateSaveFailure: true },
    );
    expect(outcome.ok).toBe(false);
    if (outcome.ok) return;
    expect(outcome.code).toBe('save_failed');
    expect(outcome.message).toBe('保存失败，卡片已回到原阶段');
    expect(byId(outcome.cards, 'OPP-2408').stage).toBe('registered');
    expect(ROLLBACK_MS).toBeGreaterThan(0);
    expect(ROLLBACK_MS).toBeLessThan(1200);
  });
});
