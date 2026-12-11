import type { BoardState } from '../types';

interface Props {
  simulateFailure: boolean;
  boardState: BoardState;
  onToggleFailure: () => void;
  onState: (state: BoardState) => void;
  onReset: () => void;
  dirty: boolean;
}

export function DemoBar({
  simulateFailure,
  boardState,
  onToggleFailure,
  onState,
  onReset,
  dirty,
}: Props) {
  return (
    <div className="demo-bar" data-testid="demo-bar">
      <span className="demo-bar__tag">
        <span className="demo-bar__dot" />
        原型演示条
      </span>
      <span className="demo-bar__sep" />
      <span>保存失败演示</span>
      <button
        type="button"
        className={simulateFailure ? 'demo-btn demo-btn--on' : 'demo-btn'}
        data-testid="demo-fail"
        aria-pressed={simulateFailure}
        onClick={onToggleFailure}
      >
        {simulateFailure ? '模拟保存失败：已开启' : '模拟保存失败：关闭'}
      </button>
      <span className="demo-bar__sep" />
      <span>状态画板</span>
      <button
        type="button"
        className={boardState === 'loading' ? 'demo-btn demo-btn--on' : 'demo-btn'}
        data-testid="demo-loading"
        onClick={() => onState('loading')}
      >
        加载
      </button>
      <button
        type="button"
        className={boardState === 'error' ? 'demo-btn demo-btn--on' : 'demo-btn'}
        data-testid="demo-error"
        onClick={() => onState('error')}
      >
        报错
      </button>
      <button
        type="button"
        className={boardState === 'empty' ? 'demo-btn demo-btn--on' : 'demo-btn'}
        data-testid="demo-empty"
        onClick={() => onState('empty')}
      >
        空看板
      </button>
      <button type="button" className="demo-btn" data-testid="demo-reset" onClick={onReset}>
        重置
      </button>
      <span className="demo-bar__hint" data-testid="demo-hint">
        {dirty ? '看板数据已在本机发生变化 · 重置可回到初始 20 张样例卡' : '本页为可点击原型，数据全部虚构'}
      </span>
    </div>
  );
}
