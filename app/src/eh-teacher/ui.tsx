import type { ReactNode } from 'react';
import type { AnswerText, ScreenOptions } from './types';
import './teacher.css';

const paths = {
  clipboard: <><rect x="5" y="4.5" width="14" height="16.5" rx="2.5"/><path d="M9 3h6v3H9zM9 10h6m-6 4h6"/></>,
  house: <path d="M3 11 12 3l9 8v9h-6v-6H9v6H3z"/>,
  bank: <path d="m3 8 9-5 9 5H3Zm1 12h16M5 10v8m4-8v8m6-8v8m4-8v8"/>,
  book: <><rect x="4" y="3" width="16" height="18" rx="2"/><path d="M4 17h16"/></>,
  users: <><circle cx="9" cy="8" r="3"/><path d="M2 20v-2a5 5 0 0 1 5-5h4a5 5 0 0 1 5 5v2m0-15a3 3 0 0 1 0 6m5 9v-2a5 5 0 0 0-3-4"/></>,
  chart: <path d="M4 20v-6m5 6V9m5 11V5m5 15V2"/>,
  medal: <><circle cx="12" cy="9" r="5"/><path d="m9 13-1 8 4-2 4 2-1-8"/></>,
  folder: <path d="M3 18V6a2 2 0 0 1 2-2h5l2 3h7a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z"/>,
  settings: <><circle cx="12" cy="12" r="4"/><path d="M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2m0-14-2 2M7 17l-2 2"/></>,
  exit: <path d="M11 20H5V4h6m-1 8h11m-4-4 4 4-4 4"/>,
  search: <><circle cx="10.5" cy="10.5" r="5.5"/><path d="m15 15 5 5"/></>,
  calendar: <><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M8 3v4m8-4v4M3 10h18"/></>,
  bell: <path d="M5 16h14l-2-3V9a5 5 0 0 0-10 0v4l-2 3zm5 3h4"/>,
  right: <path d="m9.5 6 6 6-6 6"/>,
  check: <path d="m5 12.6 4.8 4.8L19 7"/>,
};
export function Icon({ name, size = 18 }: { name: keyof typeof paths; size?: number }) {
  return <svg aria-hidden="true" focusable="false" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">{paths[name]}</svg>;
}

const nav = [ ['house','الرئيسية'], ['clipboard','الامتحانات'], ['bank','بنك الأسئلة'], ['book','الواجبات'], ['users','الطلاب'], ['chart','التقارير'], ['medal','الشهادات'], ['folder','الملفات'], ['settings','الإعدادات'] ] as const;

interface FrameProps extends ScreenOptions {
  page: 'grant' | 'result';
  children: ReactNode;
}
export function Frame({ children, chrome, onBack, page }: FrameProps) {
  const tab = page === 'grant' ? 'إذن الدخول' : 'نتيجة الامتحان';
  return <section className="examhub-teacher" dir="rtl" lang="ar" aria-label={tab}>
    <div className={`eh-frame${chrome ? ' eh-with-chrome' : ''}`}>
      {chrome && <aside className="eh-sidebar" aria-hidden="true">
        <div className="eh-brand"><span className="eh-brand-mark"><Icon name="clipboard" size={22}/></span><div><strong dir="ltr">ExamHub</strong><small>لوحة المعلم</small></div></div>
        <div className="eh-menu-label">القائمة الرئيسية</div>
        <ul>{nav.map(([icon, label]) => <li key={label} className={icon === 'users' ? 'eh-active' : undefined}><Icon name={icon}/>{label}</li>)}</ul>
        <div className="eh-account"><span className="eh-avatar">{chrome.teacher.initials}</span><div><strong>{chrome.teacher.name}</strong><small>{chrome.teacher.subjectLabel}</small></div><span className="eh-exit"><Icon name="exit"/></span></div>
      </aside>}
      <div className="eh-stage">
        {chrome && <div className="eh-topbar" aria-hidden="true">
          <div><strong>الطلاب</strong><small>الطلاب / {page === 'grant' ? 'إذن دخول الامتحانات' : 'نتيجة امتحان'}</small></div>
          <div className="eh-toolbar"><div className="eh-fake-search"><Icon name="search"/>ابحث عن امتحان أو طالب...</div>{chrome.dateLabel && <div className="eh-date">{chrome.dateLabel}<Icon name="calendar"/></div>}</div>
          <div className="eh-account-top"><span className="eh-avatar">{chrome.teacher.initials}</span><span className="eh-bell"><Icon name="bell"/></span></div>
        </div>}
        <div className="eh-mobile-bar">
          {onBack ? <button type="button" className="eh-back" onClick={onBack} aria-label="رجوع"><Icon name="right" size={20}/></button> : chrome && <span className="eh-back eh-back-static" aria-hidden="true"><Icon name="right" size={20}/></span>}
          <strong>{tab}</strong>
        </div>
        <div className={`eh-content eh-${page}-content`}>{children}</div>
      </div>
      {chrome?.demoFooter && <div className="eh-footnote">معاينة محلية ببيانات تجريبية، من غير اتصال بقاعدة بيانات.</div>}
    </div>
  </section>;
}

export function DotBadge({ children, tone = 'neutral', className = '' }: { children: ReactNode; tone?: 'neutral' | 'green' | 'amber' | 'ink'; className?: string }) {
  return <span className={`eh-badge eh-tone-${tone} ${className}`}><span className="eh-dot" aria-hidden="true"/>{children}</span>;
}

export function Rich({ text }: { text: AnswerText }) {
  return typeof text === 'string' ? <>{text}</> : <>{text.map((part, i) => typeof part === 'string' ? <span key={i}>{part}</span> : <bdi dir="ltr" className="eh-math" key={i}>{part.ltr}</bdi>)}</>;
}

export const numberText = (n: number) => new Intl.NumberFormat('en', { maximumFractionDigits: 12, useGrouping: false }).format(n);
export function countLabel(n: number, one: string, two: string, few: string) {
  return n === 1 ? one : n === 2 ? two : `${numberText(n)} ${n >= 3 && n <= 10 ? few : one}`;
}
