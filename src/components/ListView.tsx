import type { Employee, Opportunity } from '../types';
import {
  CLOSE_REASON_LABEL,
  DEMAND_TYPE_LABEL,
  DEMO_TODAY,
  isStale,
  STAGES,
  stayDays,
  VALUE_LEVEL_LABEL,
} from '../lib/board';

interface Props {
  cards: Opportunity[];
  employees: Employee[];
  today?: string;
}

export function ListView({ cards, employees, today = DEMO_TODAY }: Props) {
  return (
    <div className="list-wrap" data-testid="list-view">
      <table className="table">
        <thead>
          <tr>
            <th style={{ width: 96 }}>商机编号</th>
            <th>商机标题</th>
            <th style={{ width: 120 }}>需求方</th>
            <th style={{ width: 120 }}>供给方</th>
            <th style={{ width: 78 }}>需求类型</th>
            <th style={{ width: 84 }}>价值等级</th>
            <th style={{ width: 116 }}>负责员工</th>
            <th style={{ width: 96 }}>停留天数</th>
            <th style={{ width: 132 }}>所处阶段</th>
          </tr>
        </thead>
        <tbody>
          {cards.map((card) => {
            const days = stayDays(card, today);
            const stale = isStale(days);
            const owner = employees.find((item) => item.id === card.ownerId);
            const stage = STAGES.find((item) => item.id === card.stage);
            return (
              <tr key={card.id} data-testid={`row-${card.id}`} data-stale={stale ? 'true' : 'false'}>
                <td><span className="table__id">{card.id}</span></td>
                <td>
                  <div className="table__title">{card.title}</div>
                  {card.closedReason ? (
                    <span className="tag tag--close" style={{ marginTop: 3, display: 'inline-block' }}>
                      关闭原因：{CLOSE_REASON_LABEL[card.closedReason]}
                    </span>
                  ) : null}
                </td>
                <td>{card.demandOrg}</td>
                <td style={{ color: card.supplyOrg ? '#1d4ed8' : '#98a2b3' }}>
                  {card.supplyOrg ?? '待匹配'}
                </td>
                <td><span className="tag tag--type">{DEMAND_TYPE_LABEL[card.demandType]}</span></td>
                <td><span className={`card__value value--${card.valueLevel}`}>{VALUE_LEVEL_LABEL[card.valueLevel]}</span></td>
                <td>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                    <span className="avatar" style={{ background: owner?.tint ?? '#98a2b3' }}>
                      {owner ? owner.name.slice(-2) : '—'}
                    </span>
                    {owner?.name}
                  </span>
                </td>
                <td className={stale ? 'table__days--stale' : ''} data-testid={`row-days-${card.id}`}>
                  {days} 天{stale ? ' · 超期' : ''}
                </td>
                <td>
                  <span className="stage-pill">
                    <i style={{ background: stage?.tone }} />
                    {stage?.label}
                  </span>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      {cards.length === 0 ? (
        <div style={{ padding: 48, textAlign: 'center', color: '#98a2b3' }} data-testid="list-empty">
          当前筛选条件下没有商机
        </div>
      ) : null}
    </div>
  );
}
