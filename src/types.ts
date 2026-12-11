export type Stage =
  | 'registered'
  | 'matching'
  | 'referred'
  | 'negotiating'
  | 'matched'
  | 'closed';

export type DemandType = 'financing' | 'procurement' | 'cooperation' | 'talent' | 'venue';

export type ValueLevel = 'high' | 'medium' | 'low';

export type CloseReason = 'cancelled' | 'no_resource' | 'rejected' | 'other';

export interface MatchResult {
  form: string;
  date: string;
}

export interface Opportunity {
  id: string;
  title: string;
  /** 需求方会员企业（虚构） */
  demandOrg: string;
  /** 供给方企业，未匹配时为 null，界面显示「待匹配」 */
  supplyOrg: string | null;
  demandType: DemandType;
  valueLevel: ValueLevel;
  ownerId: string;
  stage: Stage;
  /** 进入当前阶段的日期（ISO，本地日历日），停留天数由它推算 */
  enteredAt: string;
  closedReason?: CloseReason;
  matchResult?: MatchResult;
}

export interface Employee {
  id: string;
  name: string;
  role: string;
  /** 头像底色（不引外部图片） */
  tint: string;
}

export interface BoardFilters {
  ownerId: string | 'all';
  demandType: DemandType | 'all';
  onlyMine: boolean;
}

export type ViewMode = 'board' | 'list';

export type BoardState = 'ready' | 'loading' | 'error' | 'empty';
