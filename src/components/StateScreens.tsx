import { IconCloudOff, IconInbox, IconPlus, IconRefresh } from './Icons';

export function LoadingBoard() {
  return (
    <div className="skeleton-board" data-testid="state-loading" aria-busy="true" aria-label="看板加载中">
      {Array.from({ length: 6 }).map((_, index) => (
        <div className="skeleton-col" key={index}>
          <div className="skeleton-line skeleton-line--head" />
          <div className="skeleton-card" />
          <div className="skeleton-card" style={{ height: 72 }} />
          <div className="skeleton-card" style={{ height: 96 }} />
        </div>
      ))}
    </div>
  );
}

export function ErrorState({ onRetry }: { onRetry: () => void }) {
  return (
    <div className="state" data-testid="state-error" role="alert">
      <div className="state__inner">
        <div className="state__art state__art--error"><IconCloudOff /></div>
        <h3 className="state__title">看板加载失败</h3>
        <p className="state__desc">
          商机服务暂时不可用（错误码 WB-OPP-BOARD-503）。已保留上一次的筛选条件，重试不会丢失草稿。
        </p>
        <div className="state__actions">
          <button type="button" className="btn btn--primary" onClick={onRetry} data-testid="error-retry">
            <IconRefresh width={14} height={14} />重新加载
          </button>
          <button type="button" className="btn" data-testid="error-feedback">反馈问题</button>
        </div>
      </div>
    </div>
  );
}

export function EmptyBoard({ onCreate }: { onCreate: () => void }) {
  return (
    <div className="state" data-testid="state-empty">
      <div className="state__inner">
        <div className="state__art state__art--empty"><IconInbox /></div>
        <h3 className="state__title">看板还没有商机</h3>
        <p className="state__desc">
          当会员提交对接需求，或在会员详情页「发起商机」后，卡片会出现在「需求登记」列。
        </p>
        <div className="state__actions">
          <button type="button" className="btn btn--primary" onClick={onCreate} data-testid="empty-create">
            <IconPlus width={14} height={14} />登记第一条商机
          </button>
          <button type="button" className="btn" data-testid="empty-import">从会员需求导入</button>
        </div>
      </div>
    </div>
  );
}
