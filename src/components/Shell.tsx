import type { ReactNode } from 'react';
import {
  IconBell,
  IconBook,
  IconHome,
  IconKanban,
  IconSearch,
  IconSpark,
  IconUsers,
} from './Icons';

interface Props {
  children: ReactNode;
  employeeName: string;
  employeeRole: string;
  employeeTint: string;
}

const NAV = [
  { key: 'home', label: '工作台概览', icon: IconHome },
  { key: 'members', label: '会员企业', icon: IconUsers },
  { key: 'opps', label: '商机看板', icon: IconKanban, active: true },
  { key: 'match', label: '资源对接', icon: IconSpark },
  { key: 'kb', label: '知识库与 SOP', icon: IconBook },
];

export function Shell({ children, employeeName, employeeRole, employeeTint }: Props) {
  return (
    <div className="shell">
      <nav className="rail" aria-label="主导航">
        <div className="rail__brand" title="会员空间平台">会</div>
        {NAV.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.key}
              type="button"
              className={item.active ? 'rail__item rail__item--active' : 'rail__item'}
              title={item.label}
              aria-label={item.label}
              aria-current={item.active ? 'page' : undefined}
            >
              <Icon />
            </button>
          );
        })}
        <div className="rail__spacer" />
        <div className="rail__avatar" title={employeeName}>{employeeName.slice(-2)}</div>
      </nav>

      <div className="canvas">
        <header className="topbar">
          <span className="topbar__name">会员空间平台 · 员工工作台</span>
          <span className="topbar__crumb">/ 商机流转 / 商机看板</span>
          <label className="topbar__search">
            <IconSearch width={14} height={14} />
            <input type="search" placeholder="搜索会员企业、商机标题" aria-label="全局搜索" />
          </label>
          <div className="topbar__right">
            <button type="button" className="topbar__icon" aria-label="通知"><IconBell width={15} height={15} /></button>
            <div className="topbar__me">
              <span className="avatar avatar--lg" style={{ background: employeeTint }}>{employeeName.slice(-2)}</span>
              <span>
                <span className="topbar__me-name">{employeeName}</span>
                <br />
                <span className="topbar__me-role">{employeeRole}</span>
              </span>
            </div>
          </div>
        </header>
        <main className="page">{children}</main>
      </div>
    </div>
  );
}
