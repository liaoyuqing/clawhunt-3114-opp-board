import { describe, expect, it } from 'vitest';
import type { Opportunity } from '../src/types';
import {
  CLOSE_REASONS,
  DEMAND_TYPES,
  DEMO_TODAY,
  STAGES,
  canDragFrom,
  canDropTo,
  cardsByStage,
  daysBetween,
  DEFAULT_FILTERS,
  dropKind,
  isEmptyBoard,
  isStale,
  isStaleCard,
  matchesFilters,
  STALE_THRESHOLD,
  stageCount,
  stageCounts,
  stayDays,
  validateClose,
  validateMatch,
  visibleCards,
  VALUE_LEVELS,
} from '../src/lib/board';
import { CURRENT_USER_ID, EMPLOYEES, SEED_OPPORTUNITIES } from '../src/data/seed';

const card = (patch: Partial<Opportunity> = {}): Opportunity => ({
  id: 'OPP-T01',
  title: '测试商机',
  demandOrg: '测试需求方',
  supplyOrg: null,
  demandType: 'cooperation',
  valueLevel: 'medium',
  ownerId: 'u-chen',
  stage: 'registered',
  enteredAt: '2026-12-01',
  ...patch,
});

describe('停留天数计算', () => {
  it('按日历日计算天数差，跨月也正确', () => {
    expect(daysBetween('2026-12-01', '2026-12-11')).toBe(10);
    expect(daysBetween('2026-11-26', '2026-12-11')).toBe(15);
    expect(daysBetween('2026-12-11', '2026-12-11')).toBe(0);
  });

  it('停留天数为负时归零，避免脏数据显示负数', () => {
    expect(daysBetween('2026-12-20', '2026-12-11')).toBe(0);
  });

  it('stayDays 以进入当前阶段日期为准', () => {
    expect(stayDays(card({ enteredAt: '2026-11-18' }), DEMO_TODAY)).toBe(23);
    expect(stayDays(card({ enteredAt: DEMO_TODAY }), DEMO_TODAY)).toBe(0);
  });

  it('超过 14 天才算超期，14 天整不超期（边界）', () => {
    expect(STALE_THRESHOLD).toBe(14);
    expect(isStale(14)).toBe(false);
    expect(isStale(15)).toBe(true);
    expect(isStale(0)).toBe(false);
  });

  it('isStaleCard 与卡片数据联动：13 天不红、15 天标红', () => {
    expect(isStaleCard(card({ enteredAt: '2026-11-28' }))).toBe(false);
    expect(isStaleCard(card({ enteredAt: '2026-11-26' }))).toBe(true);
  });
});

describe('样例数据与列计数', () => {
  it('样例卡片不少于 18 张且 id 唯一', () => {
    expect(SEED_OPPORTUNITIES.length).toBeGreaterThanOrEqual(18);
    const ids = new Set(SEED_OPPORTUNITIES.map((item) => item.id));
    expect(ids.size).toBe(SEED_OPPORTUNITIES.length);
  });

  it('6 个阶段都有卡片，且需求类型/价值等级取值合法', () => {
    const counts = stageCounts(SEED_OPPORTUNITIES);
    expect(STAGES).toHaveLength(6);
    for (const stage of STAGES) expect(counts[stage.id]).toBeGreaterThan(0);
    const types = new Set(DEMAND_TYPES.map((item) => item.id));
    const levels = new Set(VALUE_LEVELS.map((item) => item.id));
    for (const item of SEED_OPPORTUNITIES) {
      expect(types.has(item.demandType)).toBe(true);
      expect(levels.has(item.valueLevel)).toBe(true);
    }
  });

  it('stageCounts 之和等于卡片总数，单列计数与筛选结果一致', () => {
    const counts = stageCounts(SEED_OPPORTUNITIES);
    const sum = Object.values(counts).reduce((acc, value) => acc + value, 0);
    expect(sum).toBe(SEED_OPPORTUNITIES.length);
    expect(stageCount(SEED_OPPORTUNITIES, 'registered')).toBe(
      cardsByStage(SEED_OPPORTUNITIES, 'registered').length,
    );
    expect(counts.registered).toBe(5);
    expect(counts.closed).toBe(2);
  });

  it('样例中同时存在超期与刚好 14 天的卡片（用于 AC3 截图与边界断言）', () => {
    const days = SEED_OPPORTUNITIES.map((item) => stayDays(item, DEMO_TODAY));
    expect(days.filter((value) => value > 14).length).toBeGreaterThanOrEqual(4);
    expect(days).toContain(14);
    expect(days).toContain(13);
  });
});

describe('筛选与「只看我的」', () => {
  it('按负责员工筛选', () => {
    const filters = { ...DEFAULT_FILTERS, ownerId: 'u-lin' };
    const result = visibleCards(SEED_OPPORTUNITIES, filters, CURRENT_USER_ID);
    expect(result.length).toBeGreaterThan(0);
    expect(result.every((item) => item.ownerId === 'u-lin')).toBe(true);
  });

  it('按需求类型筛选', () => {
    const filters = { ...DEFAULT_FILTERS, demandType: 'financing' as const };
    const result = visibleCards(SEED_OPPORTUNITIES, filters, CURRENT_USER_ID);
    expect(result.length).toBe(3);
    expect(result.every((item) => item.demandType === 'financing')).toBe(true);
  });

  it('「只看我的」仅保留当前登录员工的商机', () => {
    const filters = { ...DEFAULT_FILTERS, onlyMine: true };
    const mine = visibleCards(SEED_OPPORTUNITIES, filters, CURRENT_USER_ID);
    expect(mine.length).toBe(5);
    expect(mine.every((item) => item.ownerId === CURRENT_USER_ID)).toBe(true);
    expect(EMPLOYEES.some((item) => item.id === CURRENT_USER_ID)).toBe(true);
  });

  it('员工 + 类型 + 只看我的 组合筛选为交集', () => {
    const filters = { ownerId: 'u-chen', demandType: 'procurement' as const, onlyMine: true };
    const result = visibleCards(SEED_OPPORTUNITIES, filters, CURRENT_USER_ID);
    expect(result.length).toBe(2);
    for (const item of result) {
      expect(item.ownerId).toBe('u-chen');
      expect(item.demandType).toBe('procurement');
    }
  });

  it('matchesFilters 对不匹配的卡片返回 false', () => {
    const sample = card({ ownerId: 'u-sun', demandType: 'talent' });
    expect(matchesFilters(sample, { ...DEFAULT_FILTERS, ownerId: 'u-lin' }, CURRENT_USER_ID)).toBe(false);
    expect(matchesFilters(sample, { ...DEFAULT_FILTERS, demandType: 'financing' }, CURRENT_USER_ID)).toBe(false);
    expect(matchesFilters(sample, DEFAULT_FILTERS, CURRENT_USER_ID)).toBe(true);
  });
});

describe('拖拽合法性判定', () => {
  it('已关闭列不允许拖出，其余阶段允许', () => {
    expect(canDragFrom('closed')).toBe(false);
    for (const stage of STAGES.filter((item) => item.id !== 'closed')) {
      expect(canDragFrom(stage.id)).toBe(true);
    }
  });

  it('同列拖放与「已关闭」作为起点都判定为非法', () => {
    expect(canDropTo('registered', 'registered')).toBe(false);
    expect(canDropTo('closed', 'negotiating')).toBe(false);
    expect(canDropTo('registered', 'matching')).toBe(true);
    expect(canDropTo('negotiating', 'closed')).toBe(true);
  });

  it('落点类型区分普通流转 / 关闭 / 撮合成功', () => {
    expect(dropKind('matching')).toBe('plain');
    expect(dropKind('closed')).toBe('close');
    expect(dropKind('matched')).toBe('match');
  });
});

describe('弹框必填校验', () => {
  it('关闭原因必须是 4 个选项之一，未选或非法值都不通过', () => {
    expect(CLOSE_REASONS.map((item) => item.label)).toEqual(['需求取消', '无合适资源', '对方拒绝', '其他']);
    expect(validateClose(null)).toBe(false);
    expect(validateClose(undefined)).toBe(false);
    expect(validateClose('cancelled')).toBe(true);
    expect(validateClose('rejected')).toBe(true);
    expect(validateClose('whatever' as never)).toBe(false);
  });

  it('撮合结果必填成功形式 + 合法日期', () => {
    expect(validateMatch('', '2026-12-11')).toBe(false);
    expect(validateMatch('采购签约', '')).toBe(false);
    expect(validateMatch('采购签约', '2026/12/11')).toBe(false);
    expect(validateMatch('不存在的形式', '2026-12-11')).toBe(false);
    expect(validateMatch('采购签约', '2026-12-11')).toBe(true);
  });

  it('空看板判定', () => {
    expect(isEmptyBoard([])).toBe(true);
    expect(isEmptyBoard(SEED_OPPORTUNITIES)).toBe(false);
  });
});
