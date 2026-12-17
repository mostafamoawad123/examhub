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
type Screen = 'home' | 'exam' | 'results';

type RawExam = {
  id: string; title: string; status: string; duration_minutes: number; total_marks: number;
  starts_at: string | null; ends_at: string | null;
  exam_questions: { count: number }[] | null;
  subjects: { name: string } | { name: string }[] | null;
};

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
  const [saveState, setSaveState] = useState<SaveState>('idle');
  const [submitting, setSubmitting] = useState(false);
  const [answers, setAnswers] = useState<AnswerMap>({});
  const revision = useRef<Record<string, number>>({});
  const [loading, setLoading] = useState(true);
  const [accessCount, setAccessCount] = useState<number | null>(null);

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
    setLoading(false);
  }

  async function start(examId: string) {
    setStartingId(examId); setNotice(null);
    const { data, error } = await sb.rpc('start_attempt', { p_exam_id: examId });
    if (error) {
      setStartingId(null);
      setNotice(error.message.includes('no attempts') ? 'خلّصت عدد المحاولات المسموح.' : 'الامتحان مش متاح دلوقتي.');
      return;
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

  async function submit() {
    if (!session?.attemptId) return;
    setSubmitting(true);
    const { data, error } = await sb.rpc('submit_attempt', { p_attempt_id: session.attemptId });
    setSubmitting(false);
    if (error) { setNotice('التسليم ماحصلش. جرّب تاني.'); return; }
    const summary = (data ?? {}) as { score?: number; out_of?: number; percentage?: number; passed?: boolean; pending_manual?: number };
    await openResults(session.examId, session, summary);
  }

  async function openResults(examId: string, liveSession?: ExamSession, summary?: { score?: number; out_of?: number; percentage?: number; passed?: boolean; pending_manual?: number }) {
    const exam = exams.find((e) => e.id === examId);
    const { data: att } = await sb.from('exam_attempts')
      .select('id, started_at, submitted_at, total_marks, obtained_marks, percentage, passed')
      .eq('student_id', me.id).eq('exam_id', examId).not('submitted_at', 'is', null)
      .order('submitted_at', { ascending: false }).limit(1).maybeSingle();
    const attemptId = att?.id ?? liveSession?.attemptId ?? null;
    let questions: QuestionResult[] = [];
    if (attemptId) {
      const { data: aqs } = await sb.from('attempt_questions')
        .select('id, sort_order, type, text_snapshot, marks').eq('attempt_id', attemptId).order('sort_order');
      const { data: ans } = await sb.from('attempt_answers')
        .select('attempt_question_id, answer, is_correct, awarded_marks').eq('attempt_id', attemptId);
      const byQ = new Map<string, { answer: unknown; is_correct: boolean | null; awarded_marks: number | null }>();
      for (const a of (ans as unknown as { attempt_question_id: string; answer: unknown; is_correct: boolean | null; awarded_marks: number | null }[]) ?? []) {
        byQ.set(a.attempt_question_id, a);
      }
      questions = ((aqs as unknown as { id: string; sort_order: number; type: string; text_snapshot: string; marks: number }[]) ?? []).map((q) => {
        const a = byQ.get(q.id);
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
          yourAnswer: hasText ? val?.text ?? null : null,
          correctAnswer: null,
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

  const home = () => { setScreen('home'); setSession(null); void load(); };

  const goTab = (tab: StudentTab) => {
    if (tab === 'results') {
      const first = recent[0];
      if (first) { void openResults(first.examId); return; }
      setNotice('لسه مفيش نتيجة متاحة.');
    }
    home();
  };

  if (screen === 'exam' && session) {
    return (
      <ExamTaking
        session={session}
        student={student}
        answers={answers}
        saveState={saveState}
        submitting={submitting}
        onAnswer={(qid, value) => void answer(qid, value)}
        onSubmit={() => void submit()}
        onExit={() => { setScreen('home'); setSession(null); void load(); }}
        onNavigate={goTab}
        onSignOut={onOut}
      />
    );
  }

  if (!loading && accessCount === 0 && exams.length === 0 && recent.length === 0) {
    return <StudentWaiting onOut={onOut} />;
  }

  if (screen === 'results' && result) {
    return (
      <StudentResults
        result={result}
        student={student}
        onRetry={(examId) => void start(examId)}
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
      onStartExam={(examId) => void start(examId)}
      onOpenResults={() => { const first = recent[0]; if (first) void openResults(first.examId); }}
      onNavigate={goTab}
      onSignOut={onOut}
    />
  );
}
