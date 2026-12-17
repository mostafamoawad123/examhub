import { useMemo, useState } from 'react';
import './student.css';
import { IconArrow, StudentShell } from './StudentShell';
import { RESULT_STATUS_LABEL, formatMinutes, percent } from './utils';
import { mockResult, mockStudent } from './mockData';
import type { QuestionResult, StudentExamResult, StudentProfile, StudentTab } from './types';

export type StudentResultsProps = {
  /** exam_results row + attempt_questions/attempt_answers for the breakdown */
  result?: StudentExamResult;
  student?: StudentProfile;
  onRetry?: (examId: string) => void;
  retryNote?: string | null;
  onBack?: () => void;
  onNavigate?: (tab: StudentTab) => void;
  onSignOut?: () => void;
};

type Filter = 'all' | 'correct' | 'wrong' | 'unanswered';

const STATUS_TONE: Record<string, string> = {
  correct: 'ehs-is-ok',
  wrong: 'ehs-is-bad',
  partial: 'ehs-is-warn',
  unanswered: 'ehs-is-muted',
  pending: 'ehs-is-warn',
};

function matches(row: QuestionResult, filter: Filter): boolean {
  if (filter === 'all') return true;
  if (filter === 'correct') return row.status === 'correct';
  if (filter === 'wrong') return row.status === 'wrong' || row.status === 'partial' || row.status === 'pending';
  return row.status === 'unanswered';
}

export function StudentResults({
  result = mockResult,
  student = mockStudent,
  onRetry,
  retryNote,
  onBack,
  onNavigate,
  onSignOut,
}: StudentResultsProps) {
  const [filter, setFilter] = useState<Filter>('all');

  const counts = useMemo(() => {
    const rows = result.questions;
    return {
      correct: rows.filter((q) => q.status === 'correct').length,
      wrong: rows.filter((q) => q.status === 'wrong' || q.status === 'partial').length,
      pending: rows.filter((q) => q.status === 'pending').length,
      unanswered: rows.filter((q) => q.status === 'unanswered').length,
    };
  }, [result]);

  const rows = result.questions.filter((row) => matches(row, filter));
  const lost = counts.wrong + counts.unanswered;
  const waiting = counts.pending;

  const filters: { key: Filter; label: string; count: number }[] = [
    { key: 'all', label: 'الكل', count: result.questions.length },
    { key: 'correct', label: 'صحيح', count: counts.correct },
    { key: 'wrong', label: waiting > 0 ? 'خطأ / بانتظار التصحيح' : 'خطأ', count: counts.wrong + waiting },
    { key: 'unanswered', label: 'بلا إجابة', count: counts.unanswered },
  ];

  const statCards = [
    {
      key: 'correct',
      label: 'الإجابات الصحيحة',
      value: String(counts.correct),
      hint: `من أصل ${result.questionCount} سؤالًا`,
      color: 'var(--eh-success)',
      warn: false,
    },
    {
      key: 'wrong',
      label: waiting > 0 ? 'خاطئة / بانتظار التصحيح' : 'الإجابات الخاطئة',
      value: String(lost + waiting),
      hint: waiting > 0 ? `${waiting} سؤال مستني درجة المعلم` : lost > 0 ? 'راجع الأسئلة' : 'مفيش ولا غلطة',
      color: 'var(--eh-danger)',
      warn: lost > 0,
    },
    {
      key: 'time',
      label: 'وقت الحل',
      value: formatMinutes(result.timeTakenSeconds),
      hint:
        result.timeTakenSeconds && result.durationMinutes * 60 > result.timeTakenSeconds
          ? 'أقل من الوقت المحدد'
          : `الوقت المحدد ${result.durationMinutes} دقيقة`,
      color: 'var(--eh-blue)',
      warn: false,
    },
    {
      key: 'rank',
      label: 'ترتيبك',
      value: result.rank ? String(result.rank) : '—',
      hint: result.classSize ? `من أصل ${result.classSize} طالبًا` : 'داخل الفصل',
      color: 'var(--eh-warning)',
      warn: false,
    },
  ];

  return (
    <StudentShell
      student={student}
      activeTab="results"
      onNavigate={onNavigate}
      onSignOut={onSignOut}
      greetingTitle="نتائجي"
      greetingSubtitle="راجع درجاتك وتطور مستواك"
      title="نتائجي"
      subtitle="راجع درجاتك وتطور مستواك"
    >
      <section className="ehs-card ehs-result-head" aria-label="ملخص النتيجة">
        <div className="ehs-result-head-top">
          <div className="ehs-result-head-text">
            <b>{result.examTitle}</b>
            <span>
              {[result.subjectName, `${result.questionCount} سؤالًا`, `${result.durationMinutes} دقيقة`]
                .filter(Boolean)
                .join(' • ')}
            </span>
          </div>

          <span className={`ehs-pill ${result.passed ? 'ehs-pill-ok' : 'ehs-pill-bad'}`}>
            {gradeLabel(result.percentage)}
          </span>

          <div className="ehs-result-score">
            <span
              className={`ehs-result-pct${result.passed || waiting > 0 ? '' : ' is-bad'}`}
              style={{ color: result.passed || waiting > 0 ? 'var(--eh-success)' : undefined }}
            >
              {waiting > 0 ? 'قيد التصحيح' : percent(result.percentage)}
            </span>
            <span className="ehs-result-score-meta">
              <b>{result.score} من {result.outOf} درجة</b>
              الدرجة النهائية
            </span>
          </div>

        </div>

        {result.pendingManual ? (
          <div className="ehs-result-pending">
            <span className="ehs-pill ehs-pill-warn">{result.pendingManual} سؤال بانتظار تصحيح المعلم</span>
          </div>
        ) : null}

        <div className="ehs-result-actions">
          {onRetry ? (
            <button type="button" className="ehs-btn ehs-btn-sm" onClick={() => onRetry(result.examId)}>
              إعادة المحاولة
            </button>
          ) : null}
          {onBack ? (
            <button type="button" className="ehs-btn ehs-btn-sm ehs-btn-outline" onClick={onBack}>
              <IconArrow size={15} dir="end" />
              رجوع للامتحانات
            </button>
          ) : null}
        </div>

        {retryNote ? (
          <div className="ehs-result-pending" role="status">
            <span className="ehs-pill ehs-pill-warn">{retryNote}</span>
          </div>
        ) : null}
      </section>

      <section className="ehs-stats" aria-label="تفاصيل سريعة">
        {statCards.map((card) => (
          <div key={card.key} className="ehs-card ehs-stat">
            <span className="ehs-stat-bar" style={{ background: card.color }} aria-hidden="true" />
            <div className="ehs-stat-body">
              <div className="ehs-stat-label">{card.label}</div>
              <div className="ehs-stat-value">{card.value}</div>
              <div className={`ehs-stat-hint${card.warn ? ' is-warn' : ''}`}>{card.hint}</div>
            </div>
          </div>
        ))}
      </section>

      <section className="ehs-card ehs-card-pad" aria-label="تفاصيل النتائج">
        <div className="ehs-card-head">
          <h2>تفاصيل النتائج</h2>
          <span className="ehs-spacer" />
          <div className="ehs-filters" role="group" aria-label="تصفية الأسئلة">
            {filters.map((item) => (
              <button
                key={item.key}
                type="button"
                className="ehs-filter"
                aria-pressed={filter === item.key}
                onClick={() => setFilter(item.key)}
              >
                {item.label}
                <span className="ehs-filter-count">{item.count}</span>
              </button>
            ))}
          </div>
        </div>

        {rows.length === 0 ? (
          <div className="ehs-empty">مفيش أسئلة في القسم ده.</div>
        ) : (
          <div className="ehs-qdetail">
            <div className="ehs-qdetail-row ehs-qdetail-head" aria-hidden="true">
              <span>السؤال</span>
              <span className="ehs-qdetail-marks">الدرجة الكلية</span>
              <span className="ehs-qdetail-marks">درجتك</span>
              <span className="ehs-qdetail-status">الحالة</span>
            </div>
            {rows.map((row) => (
              <div key={row.id} className="ehs-qdetail-row">
                <div className="ehs-qdetail-main">
                  <div className="ehs-qdetail-text">{row.text}</div>
                  {row.yourAnswer || row.correctAnswer ? (
                    <div className="ehs-qdetail-answer">
                      <span>إجابتك: <b>{row.yourAnswer || '—'}</b></span>
                      {row.status !== 'correct' && row.correctAnswer ? (
                        <span>الصح: <b>{row.correctAnswer}</b></span>
                      ) : null}
                    </div>
                  ) : null}
                  <div className="ehs-qdetail-meta">
                    <span className={STATUS_TONE[row.status] ?? ''}>{RESULT_STATUS_LABEL[row.status] ?? row.status}</span>
                    <span className="ehs-muted">درجتك {row.awardedMarks} من {row.maxMarks}</span>
                  </div>
                </div>
                <span className="ehs-qdetail-marks ehs-only-wide">{row.maxMarks}</span>
                <span className="ehs-qdetail-marks ehs-only-wide">{row.awardedMarks}</span>
                <span className={`ehs-qdetail-status ehs-only-wide ${STATUS_TONE[row.status] ?? ''}`}>
                  {RESULT_STATUS_LABEL[row.status] ?? row.status}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>
    </StudentShell>
  );
}

export default StudentResults;

/** Sensible Arabic label for a score, independent of pass_marks (which can be set above the exam total). */
export function gradeLabel(pct: number | null | undefined): string {
  const p = Number(pct ?? 0);
  if (!Number.isFinite(p)) return 'بدون درجة';
  if (p >= 85) return 'ممتاز';
  if (p >= 75) return 'جيد جدًا';
  if (p >= 65) return 'جيد';
  if (p >= 50) return 'مقبول';
  return 'محتاج مراجعة';
}
