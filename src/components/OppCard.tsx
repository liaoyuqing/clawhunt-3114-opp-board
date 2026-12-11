import type { DragEvent } from 'react';
import type { Employee, Opportunity } from '../types';
import {
  CLOSE_REASON_LABEL,
  DEMAND_TYPE_LABEL,
  DEMO_TODAY,
  isStale,
  stayDays,
  VALUE_LEVEL_LABEL,
} from '../lib/board';
import { IconBan, IconArrowRight } from './Icons';

interface Props {
  card: Opportunity;
  owner?: Employee;
  today?: string;
  dragging: boolean;
  rollingBack: boolean;
  flashed: boolean;
  onDragStart: (card: Opportunity) => void;
  onDragEnd: () => void;
  onBlockedDrag: (card: Opportunity) => void;
}

export function OppCard({
  card,
  owner,
  today = DEMO_TODAY,
  dragging,
  rollingBack,
  flashed,
  onDragStart,
  onDragEnd,
  onBlockedDrag,
}: Props) {
  const days = stayDays(card, today);
  const stale = isStale(days);
  const closed = card.stage === 'closed';

  const className = [
    'card',
    closed ? 'card--closed' : '',
    stale ? 'card--stale' : '',
    dragging ? 'card--dragging' : '',
    rollingBack ? 'card--rollback' : '',
    flashed ? 'card--flash' : '',
  ].filter(Boolean).join(' ');

  const handleDragStart = (event: DragEvent<HTMLDivElement>) => {
    if (closed) {
      // AC4：已关闭的卡片不允许拖出，阻止默认拖拽并给出提示
      event.preventDefault();
      onBlockedDrag(card);
      return;
    }
    event.dataTransfer.effectAllowed = 'move';
    event.dataTransfer.setData('text/plain', card.id);
    onDragStart(card);
  };

  return (
    <div
      className={className}
      data-testid={`card-${card.id}`}
      data-card-id={card.id}
      data-stage={card.stage}
      data-draggable={closed ? 'false' : 'true'}
      data-stale={stale ? 'true' : 'false'}
      data-stay-days={days}
      draggable
      tabIndex={0}
      role="article"
      aria-roledescription="商机卡片"
      aria-label={`${card.title}，阶段${card.stage}`}
      onDragStart={handleDragStart}
      onDragEnd={onDragEnd}
    >
      <div className="card__top">
        <span className="card__id">{card.id}</span>
        <span className={`card__value value--${card.valueLevel}`} data-testid={`card-value-${card.id}`}>
          价值 {VALUE_LEVEL_LABEL[card.valueLevel]}
        </span>
      </div>

      <div className="card__title" title={card.title}>{card.title}</div>

      <div className="card__orgs">
        <span className="card__org" title={card.demandOrg}>{card.demandOrg}</span>
        <IconArrowRight className="card__arrow" />
        {card.supplyOrg ? (
          <span className="card__org card__org--supply" title={card.supplyOrg}>{card.supplyOrg}</span>
        ) : (
          <span className="card__org card__org--pending" data-testid={`card-pending-${card.id}`}>待匹配</span>
        )}
      </div>

      <div className="card__tags">
        <span className="tag tag--type">{DEMAND_TYPE_LABEL[card.demandType]}</span>
        {closed && card.closedReason ? (
          <span className="tag tag--close" data-testid={`card-reason-${card.id}`}>
            关闭：{CLOSE_REASON_LABEL[card.closedReason]}
          </span>
        ) : null}
        {closed ? (
          <span className="tag tag--lock" data-testid={`card-locked-${card.id}`}>
            <IconBan />
            不可拖出
          </span>
        ) : null}
        {card.matchResult ? (
          <span className="tag tag--match" data-testid={`card-match-${card.id}`}>
            {card.matchResult.form} · {card.matchResult.date}
          </span>
        ) : null}
      </div>

      <div className="card__foot">
        <span className="avatar" style={{ background: owner?.tint ?? '#98a2b3' }} title={owner ? `${owner.name}（${owner.role}）` : '未分配'}>
          {owner ? owner.name.slice(-2) : '—'}
        </span>
        <span className="card__owner" data-testid={`card-owner-${card.id}`}>{owner?.name ?? '未分配'}</span>
        <span
          className={stale ? 'card__days card__days--stale' : 'card__days'}
          data-testid={`card-days-${card.id}`}
          title={`进入当前阶段 ${card.enteredAt}`}
        >
          {stale ? <span className="card__days-dot" /> : null}
          停留 {days} 天
        </span>
      </div>
    </div>
  );
}
