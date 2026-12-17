import './student.css';
import { StudentShell } from './StudentShell';
import { formatDate, percent } from './utils';
import { mockExams, mockRecentResults, mockStats, mockStudent } from './mockData';
import type {
  StudentExam,
  StudentProfile,
  StudentResultSummary,
  StudentStats,
  StudentTab,
} from './types';

export type StudentHomeProps = {
  /** student_profiles + users.name + grade_levels.name + classrooms.name */
  student?: StudentProfile;
  /** exams where status in ('published','active') + exam_questions count */
  exams?: StudentExam[];
  /** exam_results for this student, newest first */
  recentResults?: StudentResultSummary[];
  /** Optional: pass it when you compute the numbers server-side, otherwise derived from exams/results. */
  stats?: StudentStats;
  onStartExam?: (examId: string) => void;
  onOpenResults?: () => void;
  onNavigate?: (tab: StudentTab) => void;
  onSignOut?: () => void;
  /** Exam id currently being opened, so the button can show a busy state. */
  startingExamId?: string | null;
  notice?: string | null;
  /** Title of an attempt the student started but did not submit. */
  resumeExamTitle?: string | null;
  onResume?: () => void;
};

function statusPill(exam: StudentExam): { label: string; tone: string } {
  if (exam.status === 'available') return { label: 'متاح الآن', tone: 'ehs-pill' };
  if (exam.status === 'upcoming') {
    const day = formatDate(exam.startsAt);
    return { label: day ? `يبدأ ${day}` : 'يبدأ قريبًا', tone: 'ehs-pill' };
  }
  return { label: 'مقفول', tone: 'ehs-pill ehs-pill-muted' };
}

function scoreTone(value: number): string {
  if (value >= 85) return 'ehs-is-ok';
  if (value >= 70) return 'ehs-is-warn';
  return 'ehs-is-bad';
}

export function StudentHome({
  student = mockStudent,
  exams = mockExams,
  recentResults = mockRecentResults,
  stats,
  onStartExam,
  onOpenResults,
  onNavigate,
  onSignOut,
  startingExamId = null,
  notice = null,
  resumeExamTitle = null,
  onResume,
}: StudentHomeProps) {
  const availableCount = exams.filter((e) => e.status === 'available').length;
  const derived: StudentStats = stats ?? {
    availableExams: availableCount,
    completedExams: recentResults.length,
    averagePercentage: recentResults.length
      ? recentResults.reduce((sum, r) => sum + r.percentage, 0) / recentResults.length
      : null,
    classRank: mockStats.classRank,
    classSize: mockStats.classSize,
  };

  const statCards = [
    {
      key: 'available',
      label: 'امتحانات متاحة',
      value: String(derived.availableExams),
      hint: derived.availableExams > 0 ? 'ابدأ الاستعداد الآن' : 'مفيش امتحان مفتوح دلوقتي',
      color: 'var(--eh-blue)',
      hintTone: derived.availableExams > 0 ? '' : ' is-muted',
    },
    {
      key: 'done',
      label: 'امتحانات مكتملة',
      value: String(derived.completedExams),
      hint: derived.completedExams > 0 ? 'أحسنت، استمر!' : 'لسه مفيش امتحان خلصته',
      color: 'var(--eh-success)',
      hintTone: derived.completedExams > 0 ? '' : ' is-muted',
    },
    {
      key: 'avg',
      label: 'متوسط درجاتك',
      value: percent(derived.averagePercentage),
      hint: derived.averagePercentage === null ? 'هيظهر بعد أول نتيجة' : 'متوسط كل نتائجك',
      color: 'var(--eh-warning)',
      hintTone: derived.averagePercentage === null ? ' is-muted' : '',
    },
    {
      key: 'rank',
      label: 'ترتيبك بالفصل',
      value: derived.classRank ? String(derived.classRank) : '—',
      hint: derived.classSize ? `من أصل ${derived.classSize} طالبًا` : 'هيظهر بعد أول نتيجة',
      color: 'var(--eh-blue)',
      hintTone: derived.classSize ? '' : ' is-muted',
    },
  ];

  return (
    <StudentShell
      student={student}
      activeTab="home"
      onNavigate={onNavigate}
      onSignOut={onSignOut}
      title={`مرحبًا ${student.name}`}
      subtitle="تابع امتحاناتك ونتائجك الدراسية"
    >
      <section className="ehs-hero" aria-label="ترحيب">
        <div className="ehs-hero-text">
          <b>أهلاً بك في سنتر التميز</b>
          <span>استعد لامتحاناتك القادمة وتابع تقدمك خطوة بخطوة.</span>
        </div>
        <div className="ehs-hero-side">
          {student.stageName ? <span className="ehs-hero-tag">{student.stageName}</span> : null}
          <span className="ehs-hero-code">
            كود الدخول <b dir="ltr">{student.studentCode}</b>
          </span>
        </div>
      </section>

      {notice ? <div className="ehs-note is-bad" role="status">{notice}</div> : null}

      <section className="ehs-stats" aria-label="ملخص سريع">
        {statCards.map((card) => (
          <div key={card.key} className="ehs-card ehs-stat">
            <span className="ehs-stat-bar" style={{ background: card.color }} aria-hidden="true" />
            <div className="ehs-stat-body">
              <div className="ehs-stat-label">{card.label}</div>
              <div className="ehs-stat-value">{card.value}</div>
              <div className={`ehs-stat-hint${card.hintTone}`}>{card.hint}</div>
            </div>
          </div>
        ))}
      </section>

      {resumeExamTitle && onResume ? (
        <section className="ehs-card ehs-card-pad" aria-label="امتحان مفتوح" style={{ marginBottom: 14, borderColor: 'var(--eh-blue)' }}>
          <div className="ehs-card-head">
            <h2>عندك امتحان مفتوح</h2>
            <span className="ehs-spacer" />
            <button type="button" className="ehs-btn ehs-btn-sm" onClick={onResume}>كمّل الامتحان</button>
          </div>
          <div className="ehs-small ehs-muted">
            {resumeExamTitle} — بدأته ولسه ماسلّمتش. إجاباتك محفوظة، ارجع كمّل من حيث ما وقفت.
          </div>
        </section>
      ) : null}

      <div className="ehs-split">
        <section id="exams" className="ehs-card ehs-card-pad" aria-label="الامتحانات المتاحة">
          <div className="ehs-card-head">
            <h2>الامتحانات المتاحة</h2>
            <span className="ehs-spacer" />
            <span className="ehs-small ehs-muted">{availableCount} جاهز للبدء</span>
          </div>

          {exams.length === 0 ? (
            <div className="ehs-empty">مفيش امتحانات متاحة دلوقتي. هتظهر هنا أول ما المعلم ينشرها.</div>
          ) : (
            <div className="ehs-exam-list">
              {exams.map((exam) => {
                const pill = statusPill(exam);
                const canStart = exam.status === 'available' && Boolean(onStartExam);
                return (
                  <div key={exam.id} className="ehs-exam-row">
                    <div className="ehs-exam-row-main">
                      <b>{exam.title}</b>
                      <div className="ehs-exam-row-meta">
                        {[
                          exam.subjectName,
                          `${exam.questionCount} سؤالًا`,
                          `${exam.durationMinutes} دقيقة`,
                          exam.endsAt ? `يقفل ${formatDate(exam.endsAt)}` : null,
                        ]
                          .filter(Boolean)
                          .join(' • ')}
                      </div>
                    </div>
                    <div className="ehs-exam-row-side">
                      <span className={pill.tone}>{pill.label}</span>
                      {canStart ? (
                        <button
                          type="button"
                          className="ehs-btn ehs-btn-sm"
                          onClick={() => onStartExam?.(exam.id)}
                          disabled={startingExamId === exam.id}
                        >
                          {startingExamId === exam.id ? 'بيفتح…' : 'ابدأ'}
                        </button>
                      ) : null}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <section className="ehs-card ehs-card-pad" aria-label="آخر النتائج">
          <div className="ehs-card-head">
            <h2>آخر النتائج</h2>
            {onOpenResults ? (
              <button
                type="button"
                className="ehs-spacer ehs-small"
                style={{ border: 0, background: 'none', color: 'var(--eh-blue)', fontWeight: 700, padding: 0 }}
                onClick={onOpenResults}
              >
                عرض الكل
              </button>
            ) : null}
          </div>

          {recentResults.length === 0 ? (
            <div className="ehs-empty">لسه مفيش نتائج. أول امتحان تخلصه هتلاقي درجته هنا.</div>
          ) : (
            <div className="ehs-table">
              <div className="ehs-tr ehs-th" aria-hidden="true">
                <span>الامتحان</span>
                <span className="ehs-td-score">الدرجة</span>
                <span className="ehs-td-status">الحالة</span>
              </div>
              {recentResults.map((row) => (
                <div key={row.examId} className="ehs-tr">
                  <span className="ehs-td-title">{row.examTitle}</span>
                  <span className={`ehs-td-score ${scoreTone(row.percentage)}`}>{percent(row.percentage)}</span>
                  <span className={`ehs-td-status ${row.passed ? 'ehs-is-ok' : 'ehs-is-bad'}`}>
                    {row.passed ? 'ناجح' : 'مراجعة'}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </StudentShell>
  );
}

export default StudentHome;
