import type { ResultDetailProps, ResultQuestion } from './types';
import { countLabel, DotBadge, Frame, numberText, Rich } from './ui';

function QuestionCard({ question, index }: { question: ResultQuestion; index: number }) {
  const { grading, maxPoints } = question;
  const tone = grading.status === 'pending' ? 'amber' : grading.awardedPoints === maxPoints ? 'green' : grading.awardedPoints === 0 ? 'red' : 'amber';
  return <article className="eh-card eh-question">
    <header className="eh-question-head">
      <h2>السؤال {numberText(index + 1)}</h2>
      <DotBadge tone="ink">{question.typeLabel}</DotBadge>
      <div className={`eh-question-score eh-tone-${tone}`} data-grading={grading.status}>
        {grading.status === 'graded' ? <bdi dir="ltr" aria-label={`${numberText(grading.awardedPoints)} من ${numberText(maxPoints)}`}>{numberText(grading.awardedPoints)} / {numberText(maxPoints)}</bdi> : <><span>بانتظار التصحيح</span><span className="eh-question-max">· الحد الأقصى {numberText(maxPoints)}</span></>}
      </div>
    </header>
    <p className="eh-question-prompt"><Rich text={question.prompt}/></p>
    <dl className="eh-answer-grid">
      <div>
        <dt>إجابة الطالب</dt>
        <dd className={`eh-answer eh-tone-${tone}`}><span className="eh-answer-inline" aria-hidden="true">إجابة الطالب: </span>{question.studentAnswer !== null ? <Rich text={question.studentAnswer}/> : 'من غير إجابة'}</dd>
      </div>
      {question.modelAnswer != null && <div>
        <dt>الإجابة الصحيحة</dt>
        <dd className="eh-answer eh-answer-model"><span className="eh-answer-inline" aria-hidden="true">الصحيحة: </span><Rich text={question.modelAnswer}/></dd>
      </div>}
    </dl>
  </article>;
}

export function ResultDetail({ examTitle, student, submittedLabel, shortSubmittedLabel, durationMinutes, questions, chrome, onBack }: ResultDetailProps) {
  const totals = questions.reduce((acc, q) => {
    acc.total += q.maxPoints;
    if (q.grading.status === 'pending') acc.pending += 1;
    else { acc.graded += q.maxPoints; acc.earned += q.grading.awardedPoints; }
    return acc;
  }, { total: 0, pending: 0, graded: 0, earned: 0 });
  const pending = totals.pending > 0;
  const percent = totals.graded > 0 ? Math.round(totals.earned / totals.graded * 100) : null;
  const count = countLabel(questions.length, 'سؤال', 'سؤالين', 'أسئلة');
  const duration = durationMinutes === undefined ? null : `${numberText(durationMinutes)} دقيقة`;
  const gradeLabel = pending ? 'الدرجة المؤقتة' : 'الدرجة النهائية';
  const percentageLabel = pending ? 'نسبة المصحّح' : 'النسبة';
  const gradingLabel = pending ? 'بانتظار التصحيح' : 'اكتمل التصحيح';
  return <Frame page="result" chrome={chrome} onBack={onBack}>
    <header className="eh-intro eh-result-intro">
      <h1>{examTitle}</h1>
      <p className="eh-result-full-subtitle">{student.name}{student.gradeLabel && <> · {student.gradeLabel}</>} · سلّمت {submittedLabel}</p>
      <p className="eh-result-short-subtitle">{student.name} · سلّمت {shortSubmittedLabel ?? submittedLabel}</p>
    </header>
    <section className="eh-card eh-summary" aria-label="ملخّص النتيجة">
      <dl className="eh-summary-metrics">
        <div className="eh-metric eh-main-score">
          <dt>{gradeLabel}</dt><dd>{percent !== null ? <><bdi className="eh-score-big">{numberText(totals.earned)}</bdi><span>من {numberText(totals.graded)}</span></> : <strong className="eh-no-score">غير متاحة</strong>}</dd>
        </div>
        <div className="eh-metric eh-percent">
          <dt>{percentageLabel}</dt><dd>{percent === null ? 'غير متاحة' : <bdi dir="ltr">{percent}%</bdi>}</dd>
        </div>
        <div className="eh-metric eh-summary-count"><dt>الأسئلة</dt><dd>{count}</dd></div>
        <div className="eh-metric eh-summary-time"><dt>الوقت</dt><dd>{duration ?? 'غير متاح'}</dd></div>
        <div className="eh-metric eh-summary-grading"><dt>التصحيح</dt><dd><DotBadge tone={pending ? 'amber' : 'green'}>{gradingLabel}</DotBadge></dd></div>
      </dl>
      <div className="eh-grade-progress">
        <div className="eh-progress-label"><span>{pending ? 'الدرجة في الأسئلة المصحّحة' : 'التقدّم في الدرجة'}</span><span>{pending ? `الامتحان من ${numberText(totals.total)}` : `${numberText(totals.earned)} من ${numberText(totals.total)}`}</span></div>
        {percent === null ? <div className="eh-progress" aria-hidden="true"/> : <div className="eh-progress" role="meter" aria-label={percentageLabel} aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent}><div style={{ inlineSize: `${Math.min(100, Math.max(0, percent))}%` }}/></div>}
      </div>
      <p className="eh-summary-mobile">{count}{duration && <> · {duration}</>}{pending ? <> · الامتحان من {numberText(totals.total)}</> : <> · {gradingLabel}</>}</p>
    </section>
    {questions.length ? <section className="eh-question-list" aria-label="تفاصيل الأسئلة">{questions.map((question, index) => <QuestionCard question={question} index={index} key={question.id}/>)}</section> : <p className="eh-empty">مفيش أسئلة في المحاولة دي.</p>}
  </Frame>;
}
