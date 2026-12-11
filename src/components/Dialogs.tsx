import { useState } from 'react';
import type { CloseReason, Opportunity } from '../types';
import { CLOSE_REASONS, CLOSE_REASON_LABEL, MATCH_FORMS, validateClose, validateMatch } from '../lib/board';
import { IconBan, IconCheck, IconClose, IconWarn } from './Icons';

interface CloseProps {
  card: Opportunity;
  onCancel: () => void;
  onConfirm: (reason: CloseReason) => void;
}

export function CloseReasonDialog({ card, onCancel, onConfirm }: CloseProps) {
  const [reason, setReason] = useState<CloseReason | null>(null);
  const [touched, setTouched] = useState(false);
  const valid = validateClose(reason);

  const confirm = () => {
    if (!valid) {
      setTouched(true);
      return;
    }
    onConfirm(reason as CloseReason);
  };

  return (
    <div className="overlay" role="dialog" aria-modal="true" aria-labelledby="close-title" data-testid="dialog-close">
      <div className="modal">
        <div className="modal__head">
          <span className="modal__icon modal__icon--danger"><IconBan width={17} height={17} /></span>
          <div>
            <h2 className="modal__title" id="close-title">关闭商机 · 请选择原因</h2>
            <p className="modal__sub">
              将「{card.title}」移入「已关闭」，关闭后不可拖回其他阶段
            </p>
          </div>
          <button type="button" className="modal__close" onClick={onCancel} aria-label="取消关闭"><IconClose width={15} height={15} /></button>
        </div>

        <div className="modal__body">
          {CLOSE_REASONS.map((item) => (
            <label
              key={item.id}
              className={reason === item.id ? 'option option--on' : 'option'}
              data-testid={`close-reason-${item.id}`}
              data-selected={reason === item.id ? 'true' : 'false'}
            >
              <input
                type="radio"
                name="close-reason"
                value={item.id}
                checked={reason === item.id}
                onChange={() => setReason(item.id)}
              />
              <span className="option__radio" />
              <span>
                <span className="option__label">{item.label}</span>
                <span className="option__desc">{item.desc}</span>
              </span>
            </label>
          ))}
        </div>

        <div className="modal__foot">
          <span
            className={touched && !valid ? 'modal__foot-note modal__foot-note--warn' : 'modal__foot-note'}
            data-testid="close-hint"
          >
            {touched && !valid ? '请先选择关闭原因' : reason ? `已选：${CLOSE_REASON_LABEL[reason]}` : '关闭原因为必选项'}
          </span>
          <button type="button" className="btn" onClick={onCancel} data-testid="close-cancel">取消</button>
          <button
            type="button"
            className="btn btn--primary"
            onClick={confirm}
            data-testid="close-confirm"
            data-ready={valid ? 'true' : 'false'}
          >
            确认关闭
          </button>
        </div>
      </div>
    </div>
  );
}

interface MatchProps {
  card: Opportunity;
  onCancel: () => void;
  onConfirm: (form: string, date: string) => void;
}

export function MatchResultDialog({ card, onCancel, onConfirm }: MatchProps) {
  const [form, setForm] = useState<string>('');
  const [date, setDate] = useState<string>('2026-12-11');
  const [touched, setTouched] = useState(false);
  const valid = validateMatch(form, date);

  const confirm = () => {
    if (!valid) {
      setTouched(true);
      return;
    }
    onConfirm(form, date);
  };

  return (
    <div className="overlay" role="dialog" aria-modal="true" aria-labelledby="match-title" data-testid="dialog-match">
      <div className="modal">
        <div className="modal__head">
          <span className="modal__icon modal__icon--success"><IconCheck width={17} height={17} /></span>
          <div>
            <h2 className="modal__title" id="match-title">记录撮合结果</h2>
            <p className="modal__sub">「{card.title}」已完成撮合，补充成功形式与日期用于统计</p>
          </div>
          <button type="button" className="modal__close" onClick={onCancel} aria-label="取消"><IconClose width={15} height={15} /></button>
        </div>

        <div className="modal__body">
          <div className="match-summary">
            <IconCheck width={14} height={14} style={{ color: '#067647' }} />
            {card.demandOrg} → {card.supplyOrg ?? '待匹配'}
            <span style={{ marginLeft: 'auto', color: '#98a2b3' }}>负责：{card.ownerId === 'u-chen' ? '陈可欣' : '其他'}</span>
          </div>

          <div className="form-row">
            <label className="form-row__label">成功形式<span>*</span></label>
            <div className="form-chips">
              {MATCH_FORMS.map((item) => (
                <button
                  key={item}
                  type="button"
                  className={form === item ? 'form-chip form-chip--on' : 'form-chip'}
                  data-testid={`match-form-${item}`}
                  aria-pressed={form === item}
                  onClick={() => setForm(item)}
                >
                  {item}
                </button>
              ))}
            </div>
          </div>

          <div className="form-row">
            <label className="form-row__label" htmlFor="match-date">撮合日期<span>*</span></label>
            <input
              id="match-date"
              className="input"
              type="date"
              data-testid="match-date"
              value={date}
              onChange={(event) => setDate(event.target.value)}
            />
            <div className="form-hint">日期写入商机档案，用于月度撮合统计</div>
          </div>
        </div>

        <div className="modal__foot">
          <span
            className={touched && !valid ? 'modal__foot-note modal__foot-note--warn' : 'modal__foot-note'}
            data-testid="match-hint"
          >
            {touched && !valid ? '请填写成功形式与日期' : form ? `${form} · ${date}` : '两项均为必填'}
          </span>
          <button type="button" className="btn" onClick={onCancel} data-testid="match-cancel">取消</button>
          <button
            type="button"
            className="btn btn--primary"
            onClick={confirm}
            data-testid="match-confirm"
            data-ready={valid ? 'true' : 'false'}
          >
            确认提交
          </button>
        </div>
      </div>
    </div>
  );
}

export function WarnIcon() {
  return <IconWarn width={16} height={16} />;
}
