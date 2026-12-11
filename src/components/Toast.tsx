import { IconBan, IconCheck, IconWarn } from './Icons';

export interface ToastData {
  id: number;
  text: string;
  tone: 'error' | 'warn' | 'success';
}

export function ToastLayer({ toast }: { toast: ToastData | null }) {
  if (!toast) return null;
  const Icon = toast.tone === 'success' ? IconCheck : toast.tone === 'warn' ? IconBan : IconWarn;
  return (
    <div className="toast-layer" role="status" aria-live="polite">
      <div className={`toast toast--${toast.tone}`} data-testid="toast" data-tone={toast.tone}>
        <Icon width={15} height={15} />
        <span data-testid="toast-text">{toast.text}</span>
      </div>
    </div>
  );
}
