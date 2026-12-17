import type { ReactNode } from 'react';
import './student.css';
import { initial } from './utils';
import type { StudentProfile, StudentTab } from './types';

type NavItem = { key: StudentTab; label: string; enabled: boolean };

const DEFAULT_NAV: NavItem[] = [
  { key: 'home', label: 'الرئيسية', enabled: true },
  { key: 'exams', label: 'الامتحانات', enabled: true },
  { key: 'results', label: 'نتائجي', enabled: true },
  { key: 'schedule', label: 'جدول الامتحانات', enabled: false },
  { key: 'materials', label: 'المذكرات', enabled: false },
];

export type StudentShellProps = {
  student: StudentProfile;
  activeTab?: StudentTab;
  /** Tabs with no handler render disabled, so the nav never dead-ends. */
  onNavigate?: (tab: StudentTab) => void;
  onSignOut?: () => void;
  /** Shown on the phone instead of the top-bar greeting. */
  title?: string;
  subtitle?: string;
  greetingTitle?: string;
  greetingSubtitle?: string;
  children: ReactNode;
};

export function StudentShell({
  student,
  activeTab = 'home',
  onNavigate,
  onSignOut,
  title,
  subtitle,
  greetingTitle,
  greetingSubtitle,
  children,
}: StudentShellProps) {
  return (
    <div className="ehs-root">
      <header className="ehs-topbar">
        <div className="ehs-topbar-inner">
          <div className="ehs-brand">
            <b>ExamHub</b>
            <span>بوابة الطالب</span>
          </div>
          <div className="ehs-greeting">
            <b>{greetingTitle ?? `مرحبًا ${student.name}`}</b>
            <span>{greetingSubtitle ?? 'تابع امتحاناتك ونتائجك الدراسية'}</span>
          </div>
          <div className="ehs-user">
            <span className="ehs-avatar" aria-hidden="true">{initial(student.name)}</span>
            <span className="ehs-user-name">{student.name}</span>
            {onSignOut ? (
              <button type="button" className="ehs-out" onClick={onSignOut}>خروج</button>
            ) : null}
          </div>
        </div>
      </header>

      <nav className="ehs-nav" aria-label="أقسام بوابة الطالب">
        <div className="ehs-nav-inner">
          {DEFAULT_NAV.map((item) => {
            const usable = item.enabled && (item.key === activeTab || Boolean(onNavigate));
            return (
              <button
                key={item.key}
                type="button"
                className="ehs-nav-item"
                aria-current={item.key === activeTab ? 'page' : undefined}
                disabled={!usable}
                onClick={() => onNavigate?.(item.key)}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </nav>

      <main className="ehs-page">
        {(title || subtitle) && (
          <div className="ehs-page-title">
            {title ? <b>{title}</b> : null}
            {subtitle ? <span>{subtitle}</span> : null}
          </div>
        )}
        {children}
      </main>
    </div>
  );
}

export function IconClock({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </svg>
  );
}

export function IconCheck({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M4 12.5 9.5 18 20 6.5" />
    </svg>
  );
}

export function IconArrow({ size = 16, dir = 'start' }: { size?: number; dir?: 'start' | 'end' }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ transform: dir === 'end' ? 'scaleX(-1)' : undefined }}>
      <path d="M19 12H5" />
      <path d="m11 18-6-6 6-6" />
    </svg>
  );
}
