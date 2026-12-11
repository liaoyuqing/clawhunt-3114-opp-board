import type {
  BoardFilters,
  CloseReason,
  DemandType,
  Employee,
  Opportunity,
  Stage,
  ValueLevel,
} from '../types';

export interface StageMeta {
  id: Stage;
  label: string;
  hint: string;
  /** 列头圆点颜色 */
  tone: string;
}

export const STAGES: StageMeta[] = [
  { id: 'registered', label: '需求登记', hint: '待受理', tone: '#2F6BFF' },
  { id: 'matching', label: '匹配中', hint: '筛资源', tone: '#8B5CF6' },
  { id: 'referred', label: '已引荐', hint: '已推荐', tone: '#0EA5A5' },
  { id: 'negotiating', label: '洽谈中', hint: '沟通中', tone: '#F59E0B' },
  { id: 'matched', label: '撮合成功', hint: '待记录', tone: '#16A34A' },
  { id: 'closed', label: '已关闭', hint: '选原因', tone: '#94A3B8' },
];

export const STAGE_LABEL: Record<Stage, string> = {
  registered: '需求登记',
  matching: '匹配中',
  referred: '已引荐',
  negotiating: '洽谈中',
  matched: '撮合成功',
  closed: '已关闭',
};

export const DEMAND_TYPES: { id: DemandType; label: string }[] = [
  { id: 'financing', label: '融资' },
  { id: 'procurement', label: '采购' },
  { id: 'cooperation', label: '合作' },
  { id: 'talent', label: '人才' },
  { id: 'venue', label: '场地' },
];

export const DEMAND_TYPE_LABEL: Record<DemandType, string> = {
  financing: '融资',
  procurement: '采购',
  cooperation: '合作',
  talent: '人才',
  venue: '场地',
};

export const VALUE_LEVELS: { id: ValueLevel; label: string }[] = [
  { id: 'high', label: '高' },
  { id: 'medium', label: '中' },
  { id: 'low', label: '低' },
];

export const VALUE_LEVEL_LABEL: Record<ValueLevel, string> = {
  high: '高',
  medium: '中',
  low: '低',
};

export const CLOSE_REASONS: { id: CloseReason; label: string; desc: string }[] = [
  { id: 'cancelled', label: '需求取消', desc: '会员主动撤回需求' },
  { id: 'no_resource', label: '无合适资源', desc: '池内无可匹配供给方' },
  { id: 'rejected', label: '对方拒绝', desc: '供给方明确表示不接' },
  { id: 'other', label: '其他', desc: '重复登记、无效线索等' },
];

export const CLOSE_REASON_LABEL: Record<CloseReason, string> = {
  cancelled: '需求取消',
  no_resource: '无合适资源',
  rejected: '对方拒绝',
  other: '其他',
};

export const MATCH_FORMS: string[] = [
  '股权融资',
  '采购签约',
  '合作签约',
  '人才入职',
  '场地租赁',
];

/** 原型使用固定「今天」，让停留天数在截图与用例中可复现。 */
export const DEMO_TODAY = '2026-12-11';

export const STALE_THRESHOLD = 14;

const DAY_MS = 86_400_000;

export function parseDay(iso: string): number {
  const [y, m, d] = iso.split('-').map((piece) => Number(piece));
  return Date.UTC(y, (m ?? 1) - 1, d ?? 1);
}

/** 日历日之差（to - from），永不返回负数。 */
export function daysBetween(fromIso: string, toIso: string): number {
  const diff = parseDay(toIso) - parseDay(fromIso);
  return Math.max(0, Math.round(diff / DAY_MS));
}

export function stayDays(card: Opportunity, todayIso: string = DEMO_TODAY): number {
  return daysBetween(card.enteredAt, todayIso);
}

/** 停留「超过」14 天才标红，14 天整不标红。 */
export function isStale(days: number, threshold: number = STALE_THRESHOLD): boolean {
  return days > threshold;
}

export function isStaleCard(card: Opportunity, todayIso: string = DEMO_TODAY): boolean {
  return isStale(stayDays(card, todayIso));
}

export const DEFAULT_FILTERS: BoardFilters = {
  ownerId: 'all',
  demandType: 'all',
  onlyMine: false,
};

export function isFilterActive(filters: BoardFilters, currentUserId: string): boolean {
  if (filters.onlyMine && currentUserId) return true;
  return filters.ownerId !== 'all' || filters.demandType !== 'all';
}

/** filters.ownerId 取 'all' | 'mine' | 具体员工 id；'mine' 与 onlyMine 等价。 */
export function matchesFilters(
  card: Opportunity,
  filters: BoardFilters,
  currentUserId: string,
): boolean {
  if (filters.demandType !== 'all' && card.demandType !== filters.demandType) return false;
  if (filters.onlyMine || filters.ownerId === 'mine') {
    return card.ownerId === currentUserId;
  }
  if (filters.ownerId !== 'all' && card.ownerId !== filters.ownerId) return false;
  return true;
}

export function visibleCards(
  cards: Opportunity[],
  filters: BoardFilters,
  currentUserId: string,
): Opportunity[] {
  return cards.filter((card) => matchesFilters(card, filters, currentUserId));
}

export function cardsByStage(cards: Opportunity[], stage: Stage): Opportunity[] {
  return cards.filter((card) => card.stage === stage);
}

export function stageCount(cards: Opportunity[], stage: Stage): number {
  return cardsByStage(cards, stage).length;
}

export function stageCounts(cards: Opportunity[]): Record<Stage, number> {
  const counts = {
    registered: 0,
    matching: 0,
    referred: 0,
    negotiating: 0,
    matched: 0,
    closed: 0,
  } as Record<Stage, number>;
  for (const card of cards) counts[card.stage] += 1;
  return counts;
}

/** 已关闭的卡片不允许再拖出（AC4）。 */
export function canDragFrom(stage: Stage): boolean {
  return stage !== 'closed';
}

/** 同列拖放与「已关闭」作为起点都视为非法。 */
export function canDropTo(from: Stage, to: Stage): boolean {
  if (!canDragFrom(from)) return false;
  return from !== to;
}

export function dropKind(to: Stage): 'close' | 'match' | 'plain' {
  if (to === 'closed') return 'close';
  if (to === 'matched') return 'match';
  return 'plain';
}

export function validateClose(reason: CloseReason | null | undefined): boolean {
  if (!reason) return false;
  return CLOSE_REASONS.some((item) => item.id === reason);
}

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export function validateMatch(form?: string | null, date?: string | null): boolean {
  if (!form || !MATCH_FORMS.includes(form)) return false;
  if (!date || !DATE_RE.test(date)) return false;
  return parseDay(date) > 0;
}

export function isEmptyBoard(cards: Opportunity[]): boolean {
  return cards.length === 0;
}

export function ownerOf(employees: Employee[], ownerId: string): Employee | undefined {
  return employees.find((item) => item.id === ownerId);
}

export function avatarText(name: string): string {
  return name.slice(-2);
}
