import { useEffect, useState } from 'react';
import type { SupabaseClient } from '@supabase/supabase-js';
import { GrantAccess } from './eh-teacher/GrantAccess';
import { ResultDetail } from './eh-teacher/ResultDetail';
import type { AccessStudent, PublishedExam, ResultQuestion, AnswerText } from './eh-teacher/types';
import './eh-teacher/teacher.css';

const TYPE_AR: Record<string, string> = {
  mcq: 'اختيار من متعدد', multi_answer: 'متعدد الإجابات', true_false: 'صح أو خطأ',
  fill_blank: 'أكمل الفراغ', short_answer: 'إجابة قصيرة', essay: 'مقالي',
};

function initials(name: string) {
  const parts = name.trim().split(/\s+/).slice(0, 2);
  return parts.map((p) => p[0] ?? '').join('');
}

function arDate(iso: string | null) {
  if (!iso) return '—';
  const d = new Date(iso);
  return new Intl.DateTimeFormat('ar-EG', { day: 'numeric', month: 'long', year: 'numeric' }).format(d);
}

export function GrantAccessPanel({ sb, teacherId, studentId, onBack }: {
  sb: SupabaseClient; teacherId: string; studentId: string; onBack: () => void;
}) {
  const [student, setStudent] = useState<AccessStudent | null>(null);
  const [exams, setExams] = useState<PublishedExam[]>([]);
  const [access, setAccess] = useState<'locked' | 'granted' | 'unknown'>('locked');
  const [note, setNote] = useState('');

  useEffect(() => { void load(); }, [studentId]);

  async function load() {
    const { data: u } = await sb.from('users').select('id, name, email, created_at').eq('id', studentId).maybeSingle();
    const row = u as { id: string; name: string; email: string | null; created_at: string } | null;
    const { data: prof } = await sb.from('student_profiles').select('grade_level_id, student_code').eq('user_id', studentId).maybeSingle();
    const p = prof as { grade_level_id: string | null; student_code: string | null } | null;
    let gradeLabel = 'من غير صف';
    if (p?.grade_level_id) {
      const { data: g } = await sb.from('grade_levels').select('name').eq('id', p.grade_level_id).maybeSingle();
      gradeLabel = (g as { name: string } | null)?.name ?? gradeLabel;
    }
    const { data: ex } = await sb.from('exams').select('id, title, subjects(name)')
      .eq('teacher_id', teacherId).in('status', ['published', 'active']).order('created_at', { ascending: false });
    const list = ((ex as unknown as { id: string; title: string; subjects: { name: string } | null }[]) ?? [])
      .map((e) => ({ id: e.id, title: e.title, subject: e.subjects?.name ?? 'من غير مادة' }));
    const { data: acc, error: accErr } = await sb.from('exam_access').select('exam_id').eq('student_id', studentId);
    const granted = new Set(((acc as { exam_id: string }[]) ?? []).map((r) => r.exam_id));
    const all = list.length > 0 && list.every((e) => granted.has(e.id));
    setStudent({
      id: studentId,
      name: row?.name ?? 'طالب',
      initials: initials(row?.name ?? 'ط'),
      gradeLabel,
      email: row?.email ?? '—',
      registeredLabel: arDate(row?.created_at ?? null),
    });
    setExams(list);
    setAccess(accErr ? 'unknown' : all ? 'granted' : 'locked');
  }

  async function grant(id: string) {
    setNote('');
    if (exams.length === 0) { setNote('مفيش امتحانات منشورة تدّيها إذن دلوقتي. انشر امتحان الأول.'); return; }
    for (const e of exams) {
      const { error } = await sb.rpc('grant_exam_access', { p_exam_id: e.id, p_student_id: id });
      if (error) { setNote('الإذن ماحصلش. جرّب تاني.'); throw error; }
    }
    await load();
  }

  if (!student) return <div className="card" style={{ padding: 20, color: '#718096' }}>بنجهّز بيانات الطالب…</div>;

  return (
    <div className="examhub-teacher" style={{ padding: 0, background: 'transparent' }}>
      <GrantAccess
        student={student}
        publishedExams={exams}
        access={access}
        onGrant={grant}
        onBack={onBack}
      />
      {note && <div style={{ color: '#a02b2b', fontSize: 13, padding: '8px 4px' }}>{note}</div>}
    </div>
  );
}

type AQ = { id: string; question_id: string | null; sort_order: number; type: string; text_snapshot: string; options_snapshot: { id: string; text: string }[] | null; marks: number };
type AA = { attempt_question_id: string; answer: unknown; is_correct: boolean | null; awarded_marks: number | null };

function answerText(q: AQ, raw: unknown): AnswerText | null {
  if (raw == null) return null;
  const opts = q.options_snapshot ?? [];
  if (typeof raw === 'object') {
    const o = raw as { option_id?: string; option_ids?: string[]; text?: string };
    if (o.text) return o.text;
    if (o.option_ids?.length) return o.option_ids.map((id) => opts.find((x) => x.id === id)?.text ?? '').filter(Boolean).join('، ');
    if (o.option_id) return opts.find((x) => x.id === o.option_id)?.text ?? null;
    return null;
  }
  if (typeof raw === 'string') return raw;
  return null;
}

function keyText(q: AQ, key: unknown): AnswerText | null {
  if (key == null) return null;
  const opts = q.options_snapshot ?? [];
  if (typeof key === 'object') {
    const o = key as { option_id?: string; option_ids?: string[]; text?: string; value?: string };
    if (o.text) return o.text;
    if (o.value) return o.value;
    if (o.option_ids?.length) return o.option_ids.map((id) => opts.find((x) => x.id === id)?.text ?? '').filter(Boolean).join('، ');
    if (o.option_id) return opts.find((x) => x.id === o.option_id)?.text ?? null;
    return null;
  }
  if (typeof key === 'string') {
    const hit = opts.find((x) => x.id === key);
    return hit ? hit.text : key;
  }
  if (typeof key === 'boolean') return key ? 'صح' : 'خطأ';
  return null;
}

export function ResultDetailPanel({ sb, attemptId, onBack }: { sb: SupabaseClient; attemptId: string; onBack: () => void }) {
  const [state, setState] = useState<{
    examTitle: string; studentName: string; gradeLabel?: string; submittedLabel: string;
    durationMinutes?: number; questions: ResultQuestion[];
  } | null>(null);
  const [note, setNote] = useState('');

  useEffect(() => { void load(); }, [attemptId]);

  async function load() {
    const { data: att } = await sb.from('exam_attempts')
      .select('id, exam_id, student_id, submitted_at, started_at, exams(title, duration_minutes)')
      .eq('id', attemptId).maybeSingle();
    const a = att as { exam_id: string; student_id: string; submitted_at: string | null; started_at: string; exams: { title: string; duration_minutes: number } | null } | null;
    if (!a) { setNote('المحاولة مش موجودة.'); return; }
    const { data: u } = await sb.from('users').select('name').eq('id', a.student_id).maybeSingle();
    const { data: prof } = await sb.from('student_profiles').select('grade_level_id').eq('user_id', a.student_id).maybeSingle();
    let gradeLabel: string | undefined;
    const gid = (prof as { grade_level_id: string | null } | null)?.grade_level_id;
    if (gid) {
      const { data: g } = await sb.from('grade_levels').select('name').eq('id', gid).maybeSingle();
      gradeLabel = (g as { name: string } | null)?.name;
    }
    const { data: aq } = await sb.from('attempt_questions')
      .select('id, question_id, sort_order, type, text_snapshot, options_snapshot, marks')
      .eq('attempt_id', attemptId).order('sort_order', { ascending: true });
    const qs = (aq as AQ[]) ?? [];
    const { data: aa } = await sb.from('attempt_answers')
      .select('attempt_question_id, answer, is_correct, awarded_marks').eq('attempt_id', attemptId);
    const ansMap = new Map(((aa as AA[]) ?? []).map((x) => [x.attempt_question_id, x]));
    const qids = qs.map((q) => q.question_id).filter((x): x is string => !!x);
    const keyMap = new Map<string, unknown>();
    if (qids.length) {
      const { data: keys } = await sb.from('questions').select('id, answer_key').in('id', qids);
      for (const k of ((keys as { id: string; answer_key: unknown }[]) ?? [])) keyMap.set(k.id, k.answer_key);
    }
    const submitted = a.submitted_at ? new Date(a.submitted_at) : null;
    const minutes = submitted ? Math.max(1, Math.round((submitted.getTime() - new Date(a.started_at).getTime()) / 60000)) : undefined;
    setState({
      examTitle: a.exams?.title ?? 'امتحان',
      studentName: (u as { name: string } | null)?.name ?? 'طالب',
      gradeLabel,
      submittedLabel: submitted ? new Intl.DateTimeFormat('ar-EG', { dateStyle: 'full', timeStyle: 'short' }).format(submitted) : '—',
      durationMinutes: minutes,
      questions: qs.map((q) => {
        const ans = ansMap.get(q.id);
        const pending = ans?.awarded_marks == null;
        return {
          id: q.id,
          typeLabel: TYPE_AR[q.type] ?? q.type,
          prompt: q.text_snapshot,
          studentAnswer: answerText(q, ans?.answer ?? null),
          modelAnswer: q.question_id ? keyText(q, keyMap.get(q.question_id)) : null,
          maxPoints: Number(q.marks ?? 0),
          grading: pending ? { status: 'pending' } : { status: 'graded', awardedPoints: Number(ans!.awarded_marks) },
        } as ResultQuestion;
      }),
    });
  }

  if (note) return <div className="card" style={{ padding: 20, color: '#a02b2b' }}>{note}</div>;
  if (!state) return <div className="card" style={{ padding: 20, color: '#718096' }}>بنجهّز النتيجة…</div>;

  return (
    <div className="examhub-teacher" style={{ padding: 0, background: 'transparent' }}>
      <ResultDetail
        examTitle={state.examTitle}
        student={{ name: state.studentName, gradeLabel: state.gradeLabel }}
        submittedLabel={state.submittedLabel}
        durationMinutes={state.durationMinutes}
        questions={state.questions}
        onBack={onBack}
      />
    </div>
  );
}
