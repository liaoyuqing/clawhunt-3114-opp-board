import type { BoardFilters, DemandType, Employee, ViewMode } from '../types';
import { DEMAND_TYPES, isFilterActive } from '../lib/board';
import { IconBoardView, IconListView, IconRefresh, IconClose } from './Icons';

interface Props {
  filters: BoardFilters;
  employees: Employee[];
  view: ViewMode;
  total: number;
  visible: number;
  currentUserId: string;
  onFilters: (next: BoardFilters) => void;
  onView: (view: ViewMode) => void;
  onRefresh: () => void;
}

export function Toolbar({
  filters,
  employees,
  view,
  total,
  visible,
  currentUserId,
  onFilters,
  onView,
  onRefresh,
}: Props) {
  const active = isFilterActive(filters, currentUserId);

  return (
    <div className="toolbar" data-testid="toolbar">
      <label className="field">
        <span className="field__label">负责员工</span>
        <select
          className="select"
          data-testid="filter-owner"
          value={filters.ownerId}
          onChange={(event) => onFilters({ ...filters, ownerId: event.target.value })}
        >
          <option value="all">全部员工</option>
          <option value="mine">我的商机</option>
          {employees.map((item) => (
            <option key={item.id} value={item.id}>{item.name}</option>
          ))}
        </select>
      </label>

      <label className="field">
        <span className="field__label">需求类型</span>
        <select
          className="select"
          data-testid="filter-type"
          value={filters.demandType}
          onChange={(event) => onFilters({ ...filters, demandType: event.target.value as DemandType | 'all' })}
        >
          <option value="all">全部类型</option>
          {DEMAND_TYPES.map((item) => (
            <option key={item.id} value={item.id}>{item.label}</option>
          ))}
        </select>
      </label>

      <label className="switch" data-testid="toggle-only-mine">
        <input
          type="checkbox"
          checked={filters.onlyMine}
          onChange={(event) => onFilters({ ...filters, onlyMine: event.target.checked })}
        />
        <span className="switch__track" />
        <span className="switch__text">只看我的</span>
      </label>

      {active ? (
        <button
          type="button"
          className="chip-filter"
          data-testid="filter-clear"
          onClick={() => onFilters({ ownerId: 'all', demandType: 'all', onlyMine: false })}
        >
          筛选中 · 清除
          <IconClose width={11} height={11} />
        </button>
      ) : null}

      <div className="toolbar__meta">
        <span className="toolbar__count" data-testid="toolbar-count" data-visible={visible} data-total={total}>
          显示 <b>{visible}</b> / {total} 张商机
        </span>
        <button type="button" className="btn btn--ghost" data-testid="refresh" onClick={onRefresh} style={{ padding: '0 8px' }}>
          <IconRefresh width={14} height={14} />
        </button>
        <div className="segmented" role="group" aria-label="视图切换">
          <button
            type="button"
            data-testid="view-board"
            aria-pressed={view === 'board'}
            onClick={() => onView('board')}
          >
            <IconBoardView width={13} height={13} />
            看板
          </button>
          <button
            type="button"
            data-testid="view-list"
            aria-pressed={view === 'list'}
            onClick={() => onView('list')}
          >
            <IconListView width={13} height={13} />
            列表
          </button>
        </div>
      </div>
    </div>
  );
}
