import type { DragEvent } from 'react';
import { useState } from 'react';
import type { Employee, Opportunity, Stage } from '../types';
import { STAGES, cardsByStage, DEMO_TODAY } from '../lib/board';
import { OppCard } from './OppCard';
import { IconLock } from './Icons';

interface Props {
  cards: Opportunity[];
  employees: Employee[];
  draggingId: string | null;
  rollbackId: string | null;
  flashId: string | null;
  onDragStart: (card: Opportunity) => void;
  onDragEnd: () => void;
  onDropStage: (stage: Stage) => void;
  onBlockedDrag: (card: Opportunity) => void;
  today?: string;
}

export function Board({
  cards,
  employees,
  draggingId,
  rollbackId,
  flashId,
  onDragStart,
  onDragEnd,
  onDropStage,
  onBlockedDrag,
  today = DEMO_TODAY,
}: Props) {
  const [overStage, setOverStage] = useState<Stage | null>(null);

  const handleDragOver = (event: DragEvent<HTMLElement>, stage: Stage) => {
    if (!draggingId) return;
    // 允许落在任意列（含「已关闭」），关闭意图由弹框确认，不能靠 dropEffect 拦截。
    event.preventDefault();
    event.dataTransfer.dropEffect = 'move';
    if (overStage !== stage) setOverStage(stage);
  };

  // 子元素之间的 dragleave 会冒泡到列上，只有指针真正离开列的矩形范围才清除高亮。
  const handleDragLeave = (event: DragEvent<HTMLElement>, stage: Stage) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const { clientX, clientY } = event;
    const outside = clientX < rect.left || clientX > rect.right || clientY < rect.top || clientY > rect.bottom;
    if (outside) setOverStage((current) => (current === stage ? null : current));
  };

  const handleDrop = (event: DragEvent<HTMLElement>, stage: Stage) => {
    event.preventDefault();
    setOverStage(null);
    onDropStage(stage);
  };

  return (
    <div className="board" data-testid="board" data-columns={STAGES.length} data-over={overStage ?? ''} data-dragging={draggingId ?? ''}>
      {STAGES.map((stage) => {
        const items = cardsByStage(cards, stage.id);
        const locked = stage.id === 'closed';
        const columnClass = [
          'column',
          overStage === stage.id ? 'column--over' : '',
          locked ? 'column--locked' : '',
        ].filter(Boolean).join(' ');

        return (
          <section
            key={stage.id}
            className={columnClass}
            data-testid={`column-${stage.id}`}
            data-stage={stage.id}
            data-count={items.length}
            aria-label={`${stage.label}，${items.length} 张商机`}
            onDragOver={(event) => handleDragOver(event, stage.id)}
            onDragLeave={(event) => handleDragLeave(event, stage.id)}
            onDrop={(event) => handleDrop(event, stage.id)}
          >
            <header className="column__head">
              <span className="column__dot" style={{ background: stage.tone }} />
              <span className="column__title">{stage.label}</span>
              <span
                className={items.length === 0 ? 'column__count column__count--zero' : 'column__count'}
                data-testid={`col-count-${stage.id}`}
              >
                {items.length}
              </span>
              {locked ? (
                <span className="column__lock" title="已关闭的商机不能拖回其他阶段">
                  <IconLock width={10} height={10} />
                  禁止拖出
                </span>
              ) : (
                <span className="column__hint">{stage.hint}</span>
              )}
            </header>

            <div className="column__body" data-testid={`column-body-${stage.id}`}>
              {items.length === 0 ? (
                <div className="column__empty" data-testid={`empty-${stage.id}`}>
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                    <path d="M4 8.5 12 4l8 4.5-8 4.5-8-4.5Z" />
                    <path d="M4 12.5 12 17l8-4.5" />
                    <path d="M4 16.5 12 21l8-4.5" />
                  </svg>
                  <span>该阶段暂无商机</span>
                  <span style={{ fontSize: 10.5 }}>把卡片拖到这里即可流转</span>
                </div>
              ) : (
                items.map((card) => (
                  <OppCard
                    key={card.id}
                    card={card}
                    owner={employees.find((item) => item.id === card.ownerId)}
                    today={today}
                    dragging={draggingId === card.id}
                    rollingBack={rollbackId === card.id}
                    flashed={flashId === card.id}
                    onDragStart={onDragStart}
                    onDragEnd={onDragEnd}
                    onBlockedDrag={onBlockedDrag}
                  />
                ))
              )}
            </div>
          </section>
        );
      })}
    </div>
  );
}
