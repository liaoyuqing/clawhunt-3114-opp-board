import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { BoardFilters, BoardState, CloseReason, Opportunity, Stage, ViewMode } from './types';
import {
  CLOSE_REASON_LABEL,
  DEFAULT_FILTERS,
  DEMO_TODAY,
  STAGE_LABEL,
  STAGES,
  isFilterActive,
  isStale,
  stayDays,
  visibleCards,
} from './lib/board';
import { ROLLBACK_MS, planDrop } from './lib/flow';
import { CURRENT_USER_ID, EMPLOYEES, SEED_OPPORTUNITIES } from './data/seed';
import { Shell } from './components/Shell';
import { DemoBar } from './components/DemoBar';
import { Toolbar } from './components/Toolbar';
import { Board } from './components/Board';
import { ListView } from './components/ListView';
import { CloseReasonDialog, MatchResultDialog } from './components/Dialogs';
import { EmptyBoard, ErrorState, LoadingBoard } from './components/StateScreens';
import { ToastLayer, type ToastData } from './components/Toast';
import { IconPlus, IconWarn } from './components/Icons';

const TODAY = DEMO_TODAY;
const ME = EMPLOYEES.find((item) => item.id === CURRENT_USER_ID)!;

type DialogKind = 'none' | 'close' | 'match';

interface Pending {
  cardId: string;
  from: Stage;
  to: Stage;
}

function initialState(boardState: BoardState, view: ViewMode, simulateFail: boolean) {
  return { boardState, view, simulateFail };
}

export default function App() {
  const params = useMemo(() => new URLSearchParams(window.location.search), []);
  const boot = useMemo(
    () =>
      initialState(
        (params.get('state') as BoardState | null) ?? 'ready',
        (params.get('view') as ViewMode | null) ?? 'board',
        params.get('fail') === '1',
      ),
    [params],
  );

  const [cards, setCards] = useState<Opportunity[]>(SEED_OPPORTUNITIES);
  const [filters, setFilters] = useState<BoardFilters>(DEFAULT_FILTERS);
  const [view, setView] = useState<ViewMode>(boot.view);
  const [boardState, setBoardState] = useState<BoardState>(boot.boardState);
  const [simulateFail, setSimulateFail] = useState(boot.simulateFail);
  const [dragging, setDragging] = useState<Opportunity | null>(null);
  const [pending, setPending] = useState<Pending | null>(null);
  const [dialog, setDialog] = useState<DialogKind>('none');
  const [toast, setToast] = useState<ToastData | null>(null);
  const [rollbackId, setRollbackId] = useState<string | null>(null);
  const [flashId, setFlashId] = useState<string | null>(null);
  const [dirty, setDirty] = useState(false);
  const [lastDrop, setLastDrop] = useState<'ok' | 'failed' | 'blocked' | 'none'>('none');
  const timers = useRef<number[]>([]);

  const later = useCallback((fn: () => void, ms: number) => {
    const id = window.setTimeout(fn, ms);
    timers.current.push(id);
  }, []);

  useEffect(() => () => timers.current.forEach((id) => window.clearTimeout(id)), []);

  const notify = useCallback(
    (text: string, tone: ToastData['tone']) => {
      setToast({ id: Date.now() + Math.random(), text, tone });
    },
    [],
  );

  useEffect(() => {
    if (!toast) return;
    const id = window.setTimeout(() => setToast(null), 4200);
    return () => window.clearTimeout(id);
  }, [toast]);

  const shown = useMemo(() => visibleCards(cards, filters, CURRENT_USER_ID), [cards, filters]);
  const stats = useMemo(() => {
    const stale = cards.filter((card) => isStale(stayDays(card, TODAY))).length;
    const closed = cards.filter((card) => card.stage === 'closed').length;
    const done = cards.filter((card) => card.stage === 'matched').length;
    return { total: cards.length, stale, closed, done };
  }, [cards]);

  const commit = useCallback(
    (request: Pending, reason?: CloseReason, match?: { form: string; date: string }) => {
      const outcome = planDrop(
        cards,
        { ...request, reason: reason ?? null, match: match ?? null },
        { simulateSaveFailure: simulateFail, today: TODAY },
      );

      if (outcome.ok) {
        setCards(outcome.cards);
        setDirty(true);
        setLastDrop('ok');
        setFlashId(request.cardId);
        later(() => setFlashId(null), 1000);
        notify(`已移动到「${STAGE_LABEL[request.to]}」`, 'success');
        return;
      }

      if (outcome.code === 'save_failed') {
        setLastDrop('failed');
        setRollbackId(request.cardId);
        later(() => setRollbackId(null), ROLLBACK_MS);
        notify('保存失败，卡片已回到原阶段', 'error');
        return;
      }

      setLastDrop('blocked');
      notify(outcome.message, 'warn');
    },
    [cards, later, notify, simulateFail],
  );

  const handleDropStage = useCallback(
    (stage: Stage) => {
      if (!dragging) return;
      const request: Pending = { cardId: dragging.id, from: dragging.stage, to: stage };
      setDragging(null);
      if (stage === 'closed') {
        setPending(request);
        setDialog('close');
        return;
      }
      if (stage === 'matched') {
        setPending(request);
        setDialog('match');
        return;
      }
      commit(request);
    },
    [commit, dragging],
  );

  const handleBlockedDrag = useCallback(
    () => {
      setLastDrop('blocked');
      notify('已关闭的商机不能拖回其他阶段', 'warn');
    },
    [notify],
  );

  const reset = useCallback(() => {
    setCards(SEED_OPPORTUNITIES);
    setFilters(DEFAULT_FILTERS);
    setView('board');
    setBoardState('ready');
    setSimulateFail(false);
    setDialog('none');
    setPending(null);
    setDragging(null);
    setToast(null);
    setDirty(false);
    setLastDrop('none');
  }, []);

  const filteredActive = isFilterActive(filters, CURRENT_USER_ID);

  return (
    <div className="app" data-testid="app" data-view={view} data-board-state={boardState} data-last-drop={lastDrop}>
      <DemoBar
        simulateFailure={simulateFail}
        boardState={boardState}
        onToggleFailure={() => setSimulateFail((value) => !value)}
        onState={(state) => setBoardState(state)}
        onReset={reset}
        dirty={dirty}
      />

      <Shell employeeName={ME.name} employeeRole={ME.role} employeeTint={ME.tint}>
        <div className="page-head">
          <div>
            <h1 className="page-title">商机看板</h1>
            <p className="page-sub" data-testid="page-sub">
              {STAGES.length} 个阶段 · 共 {stats.total} 张商机 · {stats.stale} 张停留超 14 天 · 今日 {TODAY}
              <span style={{ marginLeft: 8, color: '#98a2b3' }}>WB-OPP-BOARD · /opportunities</span>
            </p>
          </div>
          <div className="page-head__actions">
            <button type="button" className="btn" data-testid="export-board">导出看板</button>
            <button type="button" className="btn btn--primary" data-testid="create-opp">
              <IconPlus width={14} height={14} />新建商机
            </button>
          </div>
        </div>

        <Toolbar
          filters={filters}
          employees={EMPLOYEES}
          view={view}
          total={cards.length}
          visible={shown.length}
          currentUserId={CURRENT_USER_ID}
          onFilters={setFilters}
          onView={setView}
          onRefresh={() => {
            setBoardState('loading');
            later(() => setBoardState('ready'), 900);
          }}
        />

        {simulateFail ? (
          <div
            data-testid="fail-banner"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              marginBottom: 10,
              padding: '7px 12px',
              borderRadius: 9,
              background: '#fef3f2',
              border: '1px solid #fecdca',
              color: '#b42318',
              fontSize: 12,
            }}
          >
            <IconWarn width={14} height={14} />
            保存失败演示已开启：下一次拖拽会触发「保存失败 → 卡片回弹 → 红色提示」，用于截图 AC4 的回弹画板。
          </div>
        ) : null}

        {boardState === 'loading' ? (
          <LoadingBoard />
        ) : boardState === 'error' ? (
          <ErrorState
            onRetry={() => {
              setBoardState('loading');
              later(() => setBoardState('ready'), 900);
            }}
          />
        ) : boardState === 'empty' ? (
          <EmptyBoard
            onCreate={() => {
              setBoardState('ready');
              notify('已进入新建商机表单（原型示意）', 'success');
            }}
          />
        ) : view === 'board' ? (
          <Board
            cards={shown}
            employees={EMPLOYEES}
            draggingId={dragging?.id ?? null}
            rollbackId={rollbackId}
            flashId={flashId}
            today={TODAY}
            onDragStart={setDragging}
            onDragEnd={() => setDragging(null)}
            onDropStage={handleDropStage}
            onBlockedDrag={handleBlockedDrag}
          />
        ) : (
          <ListView cards={shown} employees={EMPLOYEES} today={TODAY} />
        )}

        {filteredActive && shown.length === 0 && boardState === 'ready' && view === 'board' ? (
          <div
            data-testid="filtered-empty"
            style={{ marginTop: 10, fontSize: 12, color: '#667085', textAlign: 'center' }}
          >
            当前筛选条件下没有商机，可点击工具栏「清除」恢复全部 {cards.length} 张。
          </div>
        ) : null}
      </Shell>

      {dialog === 'close' && pending ? (
        <CloseReasonDialog
          card={cards.find((card) => card.id === pending.cardId)!}
          onCancel={() => {
            setDialog('none');
            setPending(null);
          }}
          onConfirm={(reason) => {
            setDialog('none');
            commit(pending, reason);
            setPending(null);
          }}
        />
      ) : null}

      {dialog === 'match' && pending ? (
        <MatchResultDialog
          card={cards.find((card) => card.id === pending.cardId)!}
          onCancel={() => {
            setDialog('none');
            setPending(null);
          }}
          onConfirm={(form, date) => {
            setDialog('none');
            commit(pending, undefined, { form, date });
            setPending(null);
          }}
        />
      ) : null}

      <ToastLayer toast={toast} />
    </div>
  );
}
