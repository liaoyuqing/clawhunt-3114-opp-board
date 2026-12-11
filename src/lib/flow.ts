import type { CloseReason, MatchResult, Opportunity, Stage } from '../types';
import { canDropTo, DEMO_TODAY, validateClose, validateMatch } from './board';

export type DropErrorCode =
  | 'forbidden_closed'
  | 'same_column'
  | 'need_reason'
  | 'need_match'
  | 'save_failed';

export interface DropRequest {
  cardId: string;
  from: Stage;
  to: Stage;
  reason?: CloseReason | null;
  match?: MatchResult | null;
}

export interface DropOk {
  ok: true;
  cards: Opportunity[];
  moved: Opportunity;
}

export interface DropFail {
  ok: false;
  code: DropErrorCode;
  message: string;
  /** 回弹用：始终是这次拖拽之前的卡片数组，调用方据此还原 */
  cards: Opportunity[];
}

export type DropOutcome = DropOk | DropFail;

export const DROP_MESSAGES: Record<DropErrorCode, string> = {
  forbidden_closed: '已关闭的商机不能再拖回其他阶段',
  same_column: '卡片已在该阶段，无需移动',
  need_reason: '请先选择关闭原因',
  need_match: '请填写成功形式与日期',
  save_failed: '保存失败，卡片已回到原阶段',
};

/** 保存失败开关打开时，真实拖放会走回弹分支（AC4 的回弹画板）。 */
export interface DropOptions {
  simulateSaveFailure?: boolean;
  today?: string;
}

/**
 * 拖拽落点的唯一判定入口：成功返回新卡片数组，失败原样返回旧数组，
 * 因此调用方不需要自己备份状态，天然满足「回弹」语义。
 */
export function planDrop(
  cards: Opportunity[],
  request: DropRequest,
  options: DropOptions = {},
): DropOutcome {
  const { cardId, from, to, reason, match } = request;
  const fallback = (code: DropErrorCode): DropFail => ({
    ok: false,
    code,
    message: DROP_MESSAGES[code],
    cards,
  });

  const index = cards.findIndex((card) => card.id === cardId);
  if (index < 0) return fallback('save_failed');

  const actualFrom = cards[index].stage;
  if (!canDropTo(actualFrom, to)) {
    return fallback(actualFrom === 'closed' ? 'forbidden_closed' : 'same_column');
  }

  if (to === 'closed' && !validateClose(reason)) return fallback('need_reason');
  if (to === 'matched' && !validateMatch(match?.form, match?.date)) return fallback('need_match');

  if (options.simulateSaveFailure) return fallback('save_failed');

  const today = options.today ?? DEMO_TODAY;
  const next: Opportunity = {
    ...cards[index],
    stage: to,
    enteredAt: today,
    closedReason: to === 'closed' ? (reason as CloseReason) : undefined,
    matchResult: to === 'matched' ? (match as MatchResult) : cards[index].matchResult,
  };
  const copy = cards.slice();
  copy[index] = next;
  return { ok: true, cards: copy, moved: next };
}

/** 回弹动画时长（毫秒），用例与样式共用同一个常量。 */
export const ROLLBACK_MS = 620;

export interface RollbackState {
  cardId: string;
  from: Stage;
  to: Stage;
  message: string;
  at: number;
}

export function makeRollback(
  request: DropRequest,
  message: string,
  at: number = 0,
): RollbackState {
  return { cardId: request.cardId, from: request.from, to: request.to, message, at };
}
