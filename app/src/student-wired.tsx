import { useEffect, useRef, useState } from 'react';
import type { SupabaseClient } from '@supabase/supabase-js';
import { StudentHome, ExamTaking, StudentResults } from './student';
import { StudentWaiting } from './auth-screens';
import type {
  AnswerMap,
  AnswerValue,
  ExamSession,
  QuestionResult,
  StudentExam,
  StudentExamResult,
  StudentProfile,
  StudentQuestion,
  StudentResultSummary,
  StudentTab,
} from './student/types';
import type { SaveState } from './student/ExamTaking';

type Me = { id: string; role: 'admin' | 'teacher' | 'student'; name: string; teacher_id: string | null };
type Screen = 'home' | 'exam' | 'results' | 'held';

type RawExam = {
  id: string; title: string; status: string; duration_minutes: number; total_marks: number;
  starts_at: string | null; ends_at: string | null;
  exam_questions: { count: number }[] | null;
  subjects: { name: string } | { name: string }[] | null;
};

const ACTIVE_KEY = 'ehs.activeAttempt';
type Opt = { id: string; text: string };

/** The answer the student gave, as readable text (choices included). */
function answerText(value: AnswerValue | null | undefined, opts: Opt[]): string | null {
  if (!value) return null;
  if (typeof value.text === 'string' && value.text.trim()) return value.text.trim();
  if (Array.isArray(value.option_ids) && value.option_ids.length) {
    const picked = value.option_ids.map((id) => opts.find((o) => o.id === id)?.text ?? '').filter(Boolean);
    return picked.length ? picked.join('، ') : null;
  }
  if (value.option_id) return opts.find((o) => o.id === value.option_id)?.text ?? null;
  return null;
}

/** The model answer stored on the question, as readable text. */
function modelText(key: unknown, opts: Opt[]): string | null {
  if (key == null) return null;
  if (typeof key === 'boolean') return key ? 'صح' : 'خطأ';
  if (typeof key === 'string') return opts.find((o) => o.id === key)?.text ?? key;
  if (typeof key === 'object') {
    const o = key as { text?: string; value?: string; accepted?: string[]; option_ids?: string[]; option_id?: string; correct?: unknown; correct_options?: string[]; answer_key?: { option_ids?: string[]; option_id?: string; value?: unknown } };
    if (o.correct !== undefined && o.text === undefined && o.value === undefined && !o.accepted && !o.option_id && !o.option_ids) return modelText(o.correct, opts);
    if (o.text) return o.text;
    if (Array.isArray(o.accepted) && o.accepted.length) return o.accepted.join('، ');
    if (o.value) return o.value;
    if (Array.isArray(o.option_ids) && o.option_ids.length) {
      const picked = o.option_ids.map((id) => opts.find((x) => x.id === id)?.text ?? '').filter(Boolean);
      return picked.length ? picked.join('، ') : null;
    }
    if (o.option_id) return opts.find((x) => x.id === o.option_id)?.text ?? null;
    // shape returned by student_attempt_result: { answer_key: {...}, correct_options: [optionId] }
    if (Array.isArray(o.correct_options) && o.correct_options.length) {
      const picked = o.correct_options.map((id) => opts.find((x) => x.id === id)?.text ?? '').filter(Boolean);
      return picked.length ? picked.join('، ') : null;
    }
    if (o.answer_key) {
      const ak = o.answer_key;
      if (Array.isArray(ak.option_ids) && ak.option_ids.length) {
        const picked = ak.option_ids.map((id) => opts.find((x) => x.id === id)?.text ?? '').filter(Boolean);
        if (picked.length) return picked.join('، ');
      }
      if (ak.option_id) return opts.find((x) => x.id === ak.option_id)?.text ?? null;
    }
  }
  return null;
}

/**
 * Correct answers for a submitted attempt, taken from the server-side result
 * endpoint that is authorized for the signed-in student's own attempt.
 *
 * Nothing here reads a key table from the browser: when the project has no such
 * endpoint the screen simply shows no correct answer, and when it appears the
 * same code starts using it. Expected contract:
 *
 *   student_attempt_result(p_attempt_id uuid) returns jsonb
 *   { questions: [{ attempt_question_id uuid, correct_answer jsonb }] }
 */
let publishedResultEndpoint: boolean | null = null;

async function publishedAnswerKeys(sb: SupabaseClient, attemptId: string): Promise<Map<string, unknown>> {
  const keys = new Map<string, unknown>();
  if (publishedResultEndpoint === false) return keys;
  const { data, error } = await sb.rpc('student_attempt_result', { p_attempt_id: attemptId });
  if (error) {
    if ((error as { code?: string }).code === 'PGRST202') publishedResultEndpoint = false;
    return keys;
  }
  publishedResultEndpoint = true;
  const payload = data as { questions?: unknown[] } | unknown[] | null;
  const list: unknown[] = Array.isArray(payload)
    ? payload
    : payload && Array.isArray((payload as { questions?: unknown[] }).questions)
      ? ((payload as { questions: unknown[] }).questions)
      : [];
  for (const row of list as { attempt_question_id?: string; id?: string; correct_answer?: unknown; correct?: unknown; answer_key?: unknown }[]) {
    const id = row?.attempt_question_id ?? row?.id;
    const value = row?.correct_answer ?? row?.correct ?? row?.answer_key;
    if (id && value !== undefined && value !== null) keys.set(id, value);
  }
  return keys;
}

const subjectOf = (row: RawExam): string | null => {
  const s = row.subjects;
  if (!s) return null;
  return Array.isArray(s) ? s[0]?.name ?? null : s.name ?? null;
};

export function StudentSide({ me, sb, onOut }: { me: Me; sb: SupabaseClient; onOut: () => void }) {
  const [student, setStudent] = useState<StudentProfile>({ id: me.id, name: me.name, studentCode: '' });
  const [exams, setExams] = useState<StudentExam[]>([]);
  const [recent, setRecent] = useState<StudentResultSummary[]>([]);
  const [screen, setScreen] = useState<Screen>('home');
  const [session, setSession] = useState<ExamSession | null>(null);
  const [result, setResult] = useState<StudentExamResult | null>(null);
  const [startingId, setStartingId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [retryNote, setRetryNote] = useState<string | null>(null);
  const [saveState, setSaveState] = useState<SaveState>('idle');
  const [submitting, setSubmitting] = useState(false);
  const [answers, setAnswers] = useState<AnswerMap>({});
  const revision = useRef<Record<string, number>>({});
  const [loading, setLoading] = useState(true);
  const [accessCount, setAccessCount] = useState<number | null>(null);
  const [resume, setResume] = useState<{ attemptId: string; examId: string } | null>(null);
  const [held, setHeld] = useState<{ examTitle: string } | null>(null);

  useEffect(() => { void load(); }, [me.id]);

  async function load() {
    setLoading(true);
    const { data: prof } = await sb.from('student_profiles')
      .select('student_code, grade_level_id, classroom_id').eq('user_id', me.id).maybeSingle();
    let stageName: string | null = null;
    let classroomName: string | null = null;
    if (prof?.grade_level_id) {
      const { data: g } = await sb.from('grade_levels').select('name').eq('id', prof.grade_level_id).maybeSingle();
      stageName = g?.name ?? null;
    }
    if (prof?.classroom_id) {
      const { data: c } = await sb.from('classrooms').select('name').eq('id', prof.classroom_id).maybeSingle();
      classroomName = c?.name ?? null;
    }
    setStudent({ id: me.id, name: me.name, studentCode: prof?.student_code ?? '', stageName, classroomName });

    const { data: acc } = await sb.from('exam_access').select('exam_id').eq('student_id', me.id);
    const granted = new Set(((acc as { exam_id: string }[]) ?? []).map((r) => r.exam_id));
    setAccessCount(granted.size);
    const { data: ex } = await sb.from('exams')
      .select('id, title, status, duration_minutes, total_marks, starts_at, ends_at, exam_questions(count), subjects(name)')
      .in('status', ['published', 'active']).order('created_at', { ascending: false });
    const now = Date.now();
    const mapped: StudentExam[] = ((ex as unknown as RawExam[]) ?? []).filter((row) => granted.has(row.id)).map((row) => {
      const starts = row.starts_at ? new Date(row.starts_at).getTime() : null;
      const ends = row.ends_at ? new Date(row.ends_at).getTime() : null;
      const status: StudentExam['status'] = starts && now < starts ? 'upcoming' : ends && now > ends ? 'closed' : 'available';
      return {
        id: row.id,
        title: row.title,
        subjectName: subjectOf(row),
        questionCount: row.exam_questions?.[0]?.count ?? 0,
        durationMinutes: row.duration_minutes,
        totalMarks: row.total_marks,
        startsAt: row.starts_at,
        endsAt: row.ends_at,
        status,
      };
    });
    setExams(mapped);

    const { data: res } = await sb.from('exam_results')
      .select('exam_id, percentage, passed, exams(title)')
      .eq('student_id', me.id).order('released_at', { ascending: false }).limit(5);
    const summaries: StudentResultSummary[] = ((res as unknown as { exam_id: string; percentage: number | null; passed: boolean | null; exams: { title: string } | { title: string }[] | null }[]) ?? [])
      .map((r) => {
        const t = r.exams;
        const title = Array.isArray(t) ? t[0]?.title : t?.title;
        return {
          examId: r.exam_id,
          examTitle: title ?? mapped.find((m) => m.id === r.exam_id)?.title ?? 'امتحان',
          subjectName: mapped.find((m) => m.id === r.exam_id)?.subjectName ?? null,
          percentage: Number(r.percentage ?? 0),
          passed: !!r.passed,
        };
      });
    setRecent(summaries);

    // an attempt that was started but not submitted: offer to continue it after a reload
    let open: { attemptId: string; examId: string } | null = null;
    try {
      const raw = localStorage.getItem(ACTIVE_KEY);
      const saved = raw ? (JSON.parse(raw) as { attemptId?: string; examId?: string }) : null;
      if (saved?.attemptId) {
        const { data: att } = await sb.from('exam_attempts')
          .select('id, exam_id, submitted_at, expires_at').eq('id', saved.attemptId).maybeSingle();
        const a = att as { id: string; exam_id: string; submitted_at: string | null; expires_at: string | null } | null;
        if (a && !a.submitted_at && (!a.expires_at || new Date(a.expires_at).getTime() > Date.now())) {
          open = { attemptId: a.id, examId: a.exam_id };
        } else {
          localStorage.removeItem(ACTIVE_KEY);
        }
      }
    } catch { open = null; }
    setResume(open);

    setLoading(false);
  }

  async function start(examId: string): Promise<string | null> {
    setStartingId(examId); setNotice(null);
    const { data, error } = await sb.rpc('start_attempt', { p_exam_id: examId });
    if (error) {
      setStartingId(null);
      const msg = error.message.includes('no attempts') ? 'خلّصت عدد المحاولات المسموح. كلّم معلمك لو محتاج محاولة كمان.' : 'الامتحان مش متاح دلوقتي.';
      setNotice(msg);
      return msg;
    }
    const attemptId = String(data);
    const exam = exams.find((e) => e.id === examId);
    const { data: att } = await sb.from('exam_attempts').select('expires_at').eq('id', attemptId).maybeSingle();
    const { data: qs } = await sb.from('attempt_questions')
      .select('id, sort_order, type, text_snapshot, options_snapshot, marks')
      .eq('attempt_id', attemptId).order('sort_order');
    const questions: StudentQuestion[] = ((qs as unknown as { id: string; sort_order: number; type: string; text_snapshot: string; options_snapshot: { id: string; text: string }[] | null; marks: number }[]) ?? [])
      .map((q) => ({
        id: q.id,
        order: q.sort_order,
        type: q.type as StudentQuestion['type'],
        text: q.text_snapshot,
        options: q.options_snapshot ?? [],
        marks: Number(q.marks),
      }));
    try { localStorage.setItem(ACTIVE_KEY, JSON.stringify({ attemptId, examId })); } catch { /* ignore */ }
    const expires = att?.expires_at ? new Date(att.expires_at).getTime() : Date.now() + (exam?.durationMinutes ?? 45) * 60000;
    revision.current = {};
    setAnswers({});
    setSession({
      attemptId,
      examId,
      examTitle: exam?.title ?? 'امتحان',
      subjectName: exam?.subjectName ?? null,
      questions,
      secondsLeft: Math.max(0, Math.floor((expires - Date.now()) / 1000)),
      durationMinutes: exam?.durationMinutes ?? 45,
    });
    setScreen('exam');
    setStartingId(null);
    return null;
  }

  async function answer(questionId: string, value: AnswerValue) {
    if (!session?.attemptId) return;
    setAnswers((cur) => ({ ...cur, [questionId]: value }));
    revision.current[questionId] = (revision.current[questionId] ?? 0) + 1;
    setSaveState('saving');
    const { error } = await sb.rpc('save_answers_bulk', {
      p_attempt_id: session.attemptId,
      p_answers: [{ attempt_question_id: questionId, answer: value, revision: revision.current[questionId] }],
    });
    setSaveState(error ? 'idle' : 'saved');
  }

  async function submit(): Promise<boolean> {
    if (!session?.attemptId) return false;
    setSubmitting(true);
    const { data, error } = await sb.rpc('submit_attempt', { p_attempt_id: session.attemptId });
    setSubmitting(false);
    if (error) { setNotice('التسليم ماحصلش. جرّب تاني — إجاباتك محفوظة.'); return false; }
    setNotice(null);
    try { localStorage.removeItem(ACTIVE_KEY); } catch { /* ignore */ }
    const summary = (data ?? {}) as { score?: number; out_of?: number; percentage?: number; passed?: boolean; pending_manual?: number };
    // the teacher may hold results: exam_results is only readable once it is released
    if (!(await resultsReleased(session.attemptId))) {
      setHeld({ examTitle: session.examTitle });
      setScreen('held');
      return true;
    }
    await openResults(session.examId, session, summary);
    return true;
  }

  async function resumeAttempt() {
    if (!resume) return;
    setStartingId(resume.examId); setNotice(null);
    const { data: att } = await sb.from('exam_attempts')
      .select('id, exam_id, expires_at').eq('id', resume.attemptId).maybeSingle();
    const a = att as { id: string; exam_id: string; expires_at: string | null } | null;
    if (!a) { setResume(null); setStartingId(null); try { localStorage.removeItem(ACTIVE_KEY); } catch { /* ignore */ } setNotice('الامتحان ده مش متاح دلوقتي.'); return; }
    const exam = exams.find((e) => e.id === a.exam_id);
    const { data: qs } = await sb.from('attempt_questions')
      .select('id, sort_order, type, text_snapshot, options_snapshot, marks')
      .eq('attempt_id', a.id).order('sort_order');
    const questions: StudentQuestion[] = ((qs as unknown as { id: string; sort_order: number; type: string; text_snapshot: string; options_snapshot: { id: string; text: string }[] | null; marks: number }[]) ?? [])
      .map((q) => ({
        id: q.id,
        order: q.sort_order,
        type: q.type as StudentQuestion['type'],
        text: q.text_snapshot,
        options: q.options_snapshot ?? [],
        marks: Number(q.marks),
      }));
    const { data: saved } = await sb.from('attempt_answers')
      .select('attempt_question_id, answer').eq('attempt_id', a.id);
    const restored: AnswerMap = {};
    for (const row of (saved as { attempt_question_id: string; answer: AnswerValue | null }[]) ?? []) {
      if (row.answer) restored[row.attempt_question_id] = row.answer;
    }
    const expires = a.expires_at ? new Date(a.expires_at).getTime() : Date.now() + (exam?.durationMinutes ?? 45) * 60000;
    revision.current = {};
    setAnswers(restored);
    setSession({
      attemptId: a.id,
      examId: a.exam_id,
      examTitle: exam?.title ?? 'امتحان',
      subjectName: exam?.subjectName ?? null,
      questions,
      secondsLeft: Math.max(0, Math.floor((expires - Date.now()) / 1000)),
      durationMinutes: exam?.durationMinutes ?? 45,
    });
    setScreen('exam');
    setStartingId(null);
  }

  async function openResults(examId: string, liveSession?: ExamSession, summary?: { score?: number; out_of?: number; percentage?: number; passed?: boolean; pending_manual?: number }) {
    const exam = exams.find((e) => e.id === examId);
    const { data: att } = await sb.from('exam_attempts')
      .select('id, started_at, submitted_at, total_marks, obtained_marks, percentage, passed')
      .eq('student_id', me.id).eq('exam_id', examId).not('submitted_at', 'is', null)
      .order('submitted_at', { ascending: false }).limit(1).maybeSingle();
    const attemptId = att?.id ?? liveSession?.attemptId ?? null;
    if (attemptId && !(await resultsReleased(attemptId))) {
      setHeld({ examTitle: exam?.title ?? liveSession?.examTitle ?? 'امتحان' });
      setScreen('held');
      return;
    }
    let questions: QuestionResult[] = [];
    if (attemptId) {
      const { data: aqs } = await sb.from('attempt_questions')
        .select('id, sort_order, type, text_snapshot, options_snapshot, marks, question_id').eq('attempt_id', attemptId).order('sort_order');
      const { data: ans } = await sb.from('attempt_answers')
        .select('attempt_question_id, answer, is_correct, awarded_marks').eq('attempt_id', attemptId);
      const byQ = new Map<string, { answer: unknown; is_correct: boolean | null; awarded_marks: number | null }>();
      for (const a of (ans as unknown as { attempt_question_id: string; answer: unknown; is_correct: boolean | null; awarded_marks: number | null }[]) ?? []) {
        byQ.set(a.attempt_question_id, a);
      }
      const rows = (aqs as unknown as { id: string; sort_order: number; type: string; text_snapshot: string; options_snapshot: { id: string; text: string }[] | null; marks: number; question_id: string | null }[]) ?? [];
      const keyMap = await publishedAnswerKeys(sb, attemptId);
      questions = rows.map((q) => {
        const a = byQ.get(q.id);
        const opts = q.options_snapshot ?? [];
        const val = (a?.answer ?? null) as AnswerValue | null;
        const hasText = !!val && typeof val.text === 'string' && val.text.trim().length > 0;
        const hasChoice = !!val && (!!val.option_id || (Array.isArray(val.option_ids) && val.option_ids.length > 0));
        const awarded = a?.awarded_marks === null || a?.awarded_marks === undefined ? null : Number(a.awarded_marks);
        const max = Number(q.marks);
        let status: QuestionResult['status'] = 'unanswered';
        if (!hasText && !hasChoice) status = 'unanswered';
        else if (a?.is_correct) status = 'correct';
        else if (awarded === null) status = 'pending';
        else if (awarded > 0) status = 'partial';
        else status = 'wrong';
        return {
          id: q.id,
          order: q.sort_order,
          text: q.text_snapshot,
          awardedMarks: awarded ?? 0,
          maxMarks: max,
          status,
          yourAnswer: answerText(val, opts),
          correctAnswer: modelText(keyMap.get(q.id), opts),
        };
      });
    }
    const score = summary?.score ?? Number(att?.obtained_marks ?? 0);
    const outOf = summary?.out_of ?? Number(att?.total_marks ?? exam?.totalMarks ?? 0);
    const percentage = summary?.percentage ?? Number(att?.percentage ?? 0);
    const startedAt = att?.started_at ? new Date(att.started_at).getTime() : null;
    const submittedAt = att?.submitted_at ? new Date(att.submitted_at).getTime() : null;
    setResult({
      attemptId,
      examId,
      examTitle: exam?.title ?? liveSession?.examTitle ?? 'امتحان',
      subjectName: exam?.subjectName ?? liveSession?.subjectName ?? null,
      questionCount: questions.length,
      durationMinutes: exam?.durationMinutes ?? liveSession?.durationMinutes ?? 0,
      percentage,
      score,
      outOf,
      passed: summary?.passed ?? !!att?.passed,
      pendingManual: summary?.pending_manual ?? questions.filter((q) => q.status === 'pending').length,
      timeTakenSeconds: startedAt && submittedAt ? Math.max(0, Math.round((submittedAt - startedAt) / 1000)) : null,
      rank: null,
      classSize: null,
      questions,
    });
    setScreen('results');
  }

  /** true when the teacher has released this attempt's result (exam_results is RLS-gated on is_visible). */
  async function resultsReleased(attemptId: string): Promise<boolean> {
    const { data } = await sb.from('exam_results').select('id').eq('attempt_id', attemptId).maybeSingle();
    return !!data;
  }

  const home = () => { setScreen('home'); setSession(null); setRetryNote(null); setHeld(null); void load(); };

  const goTab = (tab: StudentTab) => {
    if (tab === 'results') {
      const first = recent[0];
      if (first) { void openResults(first.examId); return; }
      setNotice('لسه مفيش نتيجة متاحة.');
      home();
      return;
    }
    home();
    if (tab === 'exams') {
      window.setTimeout(() => document.getElementById('exams')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60);
    }
  };

  if (screen === 'exam' && session) {
    return (
      <ExamTaking
        session={session}
        student={student}
        answers={answers}
        saveState={saveState}
        submitting={submitting}
        errorMessage={notice}
        onAnswer={(qid, value) => void answer(qid, value)}
        onSubmit={() => submit()}
        onExit={() => { setScreen('home'); setSession(null); void load(); }}
        onNavigate={goTab}
        onSignOut={onOut}
      />
    );
  }

  if (!loading && accessCount === 0 && exams.length === 0 && recent.length === 0) {
    return <StudentWaiting onOut={onOut} />;
  }

  if (screen === 'held' && held) {
    return (
      <div style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', padding: '28px 16px', background: '#f4f7fb' }}>
        <div className="card" style={{ padding: 26, maxWidth: 460, textAlign: 'center', display: 'grid', gap: 14, background: '#fff' }}>
          <div style={{ width: 52, height: 52, borderRadius: 14, background: '#fff8ea', color: '#b45309', display: 'grid', placeItems: 'center', margin: '0 auto', fontSize: 24 }}>⏳</div>
          <div style={{ fontSize: 19, fontWeight: 800, color: '#142b4a' }}>النتيجة لسه مش متاحة</div>
          <div style={{ fontSize: 14, color: '#5b6478', lineHeight: 1.9 }}>
            تسليم <b>{held.examTitle}</b> وصل. معلمك هيفتح النتايج لما يخلّص تصحيحها، وهتلاقيها هنا بعدها.
          </div>
          <button className="btn btn-primary" onClick={home}>رجوع للرئيسية</button>
        </div>
      </div>
    );
  }

  if (screen === 'results' && result) {
    return (
      <StudentResults
        result={result}
        student={student}
        onRetry={async (examId) => { const msg = await start(examId); setRetryNote(msg); }}
        retryNote={retryNote}
        onBack={home}
        onNavigate={goTab}
        onSignOut={onOut}
      />
    );
  }

  return (
    <StudentHome
      student={student}
      exams={loading ? [] : exams}
      recentResults={recent}
      stats={{
        availableExams: exams.filter((e) => e.status === 'available').length,
        completedExams: recent.length,
        averagePercentage: recent.length ? recent.reduce((t, r) => t + r.percentage, 0) / recent.length : null,
        classRank: null,
        classSize: null,
      }}
      startingExamId={startingId}
      notice={notice}
      resumeExamTitle={resume ? exams.find((e) => e.id === resume.examId)?.title ?? 'امتحان' : null}
      onResume={resume ? () => void resumeAttempt() : undefined}
      onStartExam={(examId) => void start(examId)}
      onOpenResults={() => { const first = recent[0]; if (first) void openResults(first.examId); }}
      onNavigate={goTab}
      onSignOut={onOut}
    />
  );
}
