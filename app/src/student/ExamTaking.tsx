import { useEffect, useMemo, useRef, useState } from 'react';
import './student.css';
import { IconArrow, IconCheck, IconClock, StudentShell } from './StudentShell';
import { QUESTION_TYPE_LABEL, answerIsEmpty, formatCountdown } from './utils';
import { mockSession, mockStudent } from './mockData';
import type { AnswerMap, AnswerValue, ExamSession, StudentProfile, StudentQuestion, StudentTab } from './types';

export type SaveState = 'idle' | 'saving' | 'saved';

export type ExamTakingProps = {
  /** attempt_questions for the attempt + exam_attempts.expires_at */
  session?: ExamSession;
  student?: StudentProfile;
  /** Controlled answers, keyed by attempt_question id. Optional: the screen keeps its own copy. */
  answers?: AnswerMap;
  /** Called on every answer change; wire it to rpc save_answers_bulk. */
  onAnswer?: (questionId: string, value: AnswerValue) => void;
  /** Called after the student confirms, or when the timer hits zero. */
  onSubmit?: (answers: AnswerMap) => void | Promise<void | boolean>;
  onExit?: () => void;
  onNavigate?: (tab: StudentTab) => void;
  onSignOut?: () => void;
  /** Autosave indicator driven by the parent. */
  saveState?: SaveState;
  /** Resume point, e.g. the last question the student had open. */
  initialIndex?: number;
  submitting?: boolean;
  errorMessage?: string | null;
};

function QuestionBody({
  question,
  value,
  onChange,
}: {
  question: StudentQuestion;
  value?: AnswerValue;
  onChange: (next: AnswerValue) => void;
}) {
  const isChoice = question.type === 'mcq' || question.type === 'true_false' || question.type === 'multi_answer';

  if (isChoice) {
    const multi = question.type === 'multi_answer';
    const pickedIds = multi ? value?.option_ids ?? [] : [];
    return (
      <div className="ehs-options" role={multi ? 'group' : 'radiogroup'} aria-label="الاختيارات">
        {(question.options ?? []).map((option) => {
          const picked = multi ? pickedIds.includes(option.id) : value?.option_id === option.id;
          return (
            <button
              key={option.id}
              type="button"
              role={multi ? 'checkbox' : 'radio'}
              aria-checked={picked}
              className="ehs-option"
              onClick={() => {
                if (multi) {
                  const next = picked ? pickedIds.filter((id) => id !== option.id) : [...pickedIds, option.id];
                  onChange({ option_ids: next });
                } else {
                  onChange({ option_id: option.id });
                }
              }}
            >
              <span className={`ehs-mark${multi ? ' is-square' : ''}`} data-on={picked} aria-hidden="true">
                {picked ? <IconCheck size={13} /> : null}
              </span>
              <span>{option.text}</span>
            </button>
          );
        })}
      </div>
    );
  }

  const long = question.type === 'essay';
  return (
    <div>
      <textarea
        className="ehs-answer-text"
        style={{ minHeight: long ? 150 : 56 }}
        placeholder={long ? 'اكتب إجابتك بالتفصيل…' : 'اكتب إجابتك…'}
        value={value?.text ?? ''}
        onChange={(event) => onChange({ text: event.target.value })}
        aria-label="إجابة السؤال"
      />
    </div>
  );
}

export function ExamTaking({
  session = mockSession,
  student = mockStudent,
  answers,
  onAnswer,
  onSubmit,
  onExit,
  onNavigate,
  onSignOut,
  saveState = 'idle',
  initialIndex = 0,
  submitting = false,
  errorMessage = null,
}: ExamTakingProps) {
  const questions = session.questions;
  const total = questions.length;

  const [localAnswers, setLocalAnswers] = useState<AnswerMap>(answers ?? {});
  const [index, setIndex] = useState(() => Math.min(Math.max(0, initialIndex), Math.max(0, questions.length - 1)));
  const [left, setLeft] = useState(() => session.secondsLeft ?? (session.durationMinutes ?? 0) * 60);
  const [confirming, setConfirming] = useState(false);
  const submittedRef = useRef(false);

  useEffect(() => {
    if (answers) setLocalAnswers(answers);
  }, [answers]);

  useEffect(() => {
    const id = window.setInterval(() => {
      setLeft((value) => (value <= 1 ? 0 : value - 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  const answeredCount = useMemo(
    () => questions.filter((q) => !answerIsEmpty(localAnswers[q.id])).length,
    [questions, localAnswers],
  );

  const finish = async (auto: boolean) => {
    if (submittedRef.current) return;
    submittedRef.current = true;
    setConfirming(false);
    try {
      const ok = await onSubmit?.(localAnswers);
      // a failed submit must stay retryable
      if (ok === false) submittedRef.current = false;
    } catch {
      submittedRef.current = false;
    }
    void auto;
  };

  useEffect(() => {
    if (left === 0 && total > 0) void finish(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [left, total]);

  const setAnswer = (questionId: string, next: AnswerValue) => {
    setLocalAnswers((prev) => ({ ...prev, [questionId]: next }));
    onAnswer?.(questionId, next);
  };

  const question = questions[index];
  const lowTime = left <= 60;
  const unanswered = total - answeredCount;

  const goPrev = () => setIndex((i) => Math.max(0, i - 1));
  const goNext = () => setIndex((i) => Math.min(total - 1, i + 1));

  if (!question) {
    return (
      <StudentShell student={student} activeTab="exams" onNavigate={onNavigate} onSignOut={onSignOut}>
        <div className="ehs-card ehs-card-pad ehs-empty">بنجهّز الأسئلة…</div>
      </StudentShell>
    );
  }

  return (
    <StudentShell
      student={student}
      activeTab="exams"
      onNavigate={onNavigate}
      onSignOut={onSignOut}
      greetingTitle="أداء الامتحان"
      greetingSubtitle={`${session.examTitle}${session.subjectName ? ` • ${session.subjectName}` : ''}`}
      title="أداء الامتحان"
      subtitle={`${session.examTitle}${session.subjectName ? ` • ${session.subjectName}` : ''}`}
    >
      <section className="ehs-card ehs-exam-bar">
        <div className="ehs-exam-bar-main">
          <b>{session.examTitle}</b>
          <span>
            السؤال {index + 1} من {total} • اتجاوب {answeredCount}
          </span>
        </div>
        <div className={`ehs-timer${lowTime ? ' is-low' : ''}`} role="timer" aria-live="off">
          <IconClock size={18} />
          <span dir="ltr">{formatCountdown(left)}</span>
        </div>
        {onExit ? (
          <button type="button" className="ehs-btn ehs-btn-sm ehs-btn-outline" onClick={onExit}>
            رجوع
          </button>
        ) : null}
      </section>

      {errorMessage ? <div className="ehs-note is-bad" role="alert">{errorMessage}</div> : null}

      <div className="ehs-exam-grid">
        <aside className="ehs-card ehs-palette" aria-label="قائمة الأسئلة">
          <h3>قائمة الأسئلة</h3>
          <div className="ehs-palette-grid">
            {questions.map((item, i) => {
              const state = i === index ? 'current' : answerIsEmpty(localAnswers[item.id]) ? 'blank' : 'answered';
              return (
                <button
                  key={item.id}
                  type="button"
                  className="ehs-qbtn"
                  data-state={state}
                  aria-current={i === index ? 'true' : undefined}
                  aria-label={`السؤال ${i + 1}${state === 'answered' ? ' - متجاوب' : ''}`}
                  onClick={() => setIndex(i)}
                >
                  {i + 1}
                </button>
              );
            })}
          </div>
          <div className="ehs-palette-legend">
            <span><i style={{ background: 'var(--eh-success-soft)' }} />متجاوب</span>
            <span><i style={{ background: 'var(--eh-blue)' }} />السؤال الحالي</span>
            <span><i style={{ background: '#f3f5f8' }} />لسه</span>
          </div>
          <div className="ehs-palette-foot">
            <button
              type="button"
              className="ehs-btn ehs-btn-outline"
              onClick={() => setConfirming(true)}
              disabled={submitting}
            >
              {submitting ? 'بيسلّم…' : 'تسليم الامتحان'}
            </button>
            <span className="ehs-tiny ehs-muted">التسليم نهائي، مش هتقدر تعدل بعده.</span>
          </div>
        </aside>

        <section className="ehs-card ehs-question">
          <div className="ehs-question-top">
            <span className="ehs-pill">{QUESTION_TYPE_LABEL[question.type] ?? 'سؤال'}</span>
            <span className="ehs-small ehs-muted">{question.marks} درجة</span>
            <span className="ehs-spacer" />
            <span className={`ehs-save-note${saveState === 'saving' ? ' is-saving' : ''}`}>
              {saveState === 'saving' ? 'بيتحفظ…' : saveState === 'saved' ? <><IconCheck size={14} /> اتحفظ</> : null}
            </span>
          </div>

          <h2 className="ehs-question-text">{question.text}</h2>

          <QuestionBody
            question={question}
            value={localAnswers[question.id]}
            onChange={(next) => setAnswer(question.id, next)}
          />

          <div className="ehs-question-actions">
            <span className="ehs-save-note">
              <IconCheck size={14} /> يتم حفظ إجاباتك تلقائيًا
            </span>
            <span className="ehs-spacer" />
            <button type="button" className="ehs-btn ehs-btn-ghost" onClick={goPrev} disabled={index === 0}>
              <IconArrow size={16} dir="end" />
              السؤال السابق
            </button>
            <button
              type="button"
              className="ehs-btn"
              onClick={goNext}
              disabled={index >= total - 1}
            >
              السؤال التالي
              <IconArrow size={16} dir="start" />
            </button>
          </div>
        </section>
      </div>

      <div className="ehs-mobile-bar">
        <button type="button" className="ehs-btn ehs-btn-ghost" onClick={goPrev} disabled={index === 0}>
          السابق
        </button>
        <button type="button" className="ehs-btn" onClick={goNext} disabled={index >= total - 1}>
          التالي
        </button>
        <button
          type="button"
          className="ehs-btn ehs-btn-submit"
          onClick={() => setConfirming(true)}
          disabled={submitting}
        >
          {submitting ? 'بيسلّم…' : 'تسليم'}
        </button>
      </div>

      {confirming ? (
        <div className="ehs-scrim" role="presentation" onClick={() => setConfirming(false)}>
          <div
            className="ehs-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="ehs-submit-title"
            onClick={(event) => event.stopPropagation()}
          >
            <h2 id="ehs-submit-title">تسليم الامتحان؟</h2>
            <p>
              {unanswered > 0
                ? `فاضل ${unanswered} سؤال من غير إجابة. بعد التسليم مش هتقدر تعدل.`
                : 'جاوبت كل الأسئلة. بعد التسليم مش هتقدر تعدل.'}
            </p>
            <div className="ehs-dialog-actions">
              <button type="button" className="ehs-btn ehs-btn-ghost" onClick={() => setConfirming(false)}>
                لسه بفكر
              </button>
              <button
                type="button"
                className="ehs-btn ehs-btn-danger"
                onClick={() => finish(false)}
                disabled={submitting}
              >
                {submitting ? 'بيسلّم…' : 'تسليم نهائي'}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </StudentShell>
  );
}

export default ExamTaking;
