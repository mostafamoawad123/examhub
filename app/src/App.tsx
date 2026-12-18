import { useEffect, useState } from 'react';
import logoUrl from './assets/logo.jpg';
import { createClient } from '@supabase/supabase-js';
import { StudentSide } from './student-wired';
import { ExamBuilder } from './exam-builder';
import { gradeLabel } from './student/StudentResults';
import { QuestionBank, StudentsManagement } from './teacher-screens';
import { Landing, StudentAuth, TeacherSignIn, TeacherSetup, TeacherClaimed, ChangePassword, type SetupState } from './auth-screens';
import { GrantAccessPanel, ResultDetailPanel } from './teacher-wired';

export const supabase = createClient(
  import.meta.env.VITE_SUPABASE_URL as string,
  import.meta.env.VITE_SUPABASE_ANON_KEY as string,
);

type Me = { id: string; role: 'admin' | 'teacher' | 'student'; name: string; teacher_id: string | null };
type Stage = { id: string; name: string; stage: string | null };
type Classroom = { id: string; name: string; grade_level_id: string | null; subject_id: string | null; classroom_students: { count: number }[] };
type Student = { id: string; name: string; student_profiles: { student_code: string; classroom_id: string | null }[] };
type Subject = { id: string; name: string; grade_level_id: string | null };
type ExamRow = { id: string; title: string; status: string; duration_minutes: number; total_marks: number; starts_at: string | null; ends_at: string | null; results_release: string; exam_questions: { count: number }[]; exam_attempts: { count: number }[] };

type Door = 'none' | 'student' | 'teacher';

export default function App() {
  const [me, setMe] = useState<Me | null>(null);
  const [loading, setLoading] = useState(true);
  const [door, setDoor] = useState<Door>('none');
  const [setupToken, setSetupToken] = useState<string | null>(null);
  const [setup, setSetup] = useState<SetupState | null>(null);
  const [noProfile, setNoProfile] = useState<string | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const t = params.get('t');
    if (t) setSetupToken(t);
    supabase.rpc('setup_state').then(({ data }) => setSetup((data as SetupState) ?? null));
    supabase.auth.getSession().then(async ({ data }) => {
      if (data.session) await loadMe();
      else setLoading(false);
    });
  }, []);

  async function loadMe() {
    const { data: auth } = await supabase.auth.getUser();
    if (!auth.user) { setLoading(false); return; }
    const { data } = await supabase.from('users').select('id, role, name, teacher_id').eq('auth_id', auth.user.id).maybeSingle();
    let row = (data as Me) ?? null;

    // a student who signed up while email confirmation was on: finish the registration now
    if (!row) {
      let pending: { name?: string; gradeId?: string | null } | null = null;
      try { const raw = localStorage.getItem('ehs.pendingSignup'); pending = raw ? JSON.parse(raw) : null; } catch { pending = null; }
      if (pending?.name) {
        const { error: regErr } = await supabase.rpc('student_register', { p_name: pending.name, p_grade_level_id: pending.gradeId ?? null });
        if (!regErr) {
          try { localStorage.removeItem('ehs.pendingSignup'); } catch { /* ignore */ }
          const again = await supabase.from('users').select('id, role, name, teacher_id').eq('auth_id', auth.user.id).maybeSingle();
          row = (again.data as Me) ?? null;
        }
      }
    }

    if (row && (row.role as string) === 'admin') {
      await supabase.auth.signOut();
      setMe(null);
      setLoading(false);
      return;
    }
    setNoProfile(row ? null : (auth.user.email ?? ''));
    setMe(row);
    setLoading(false);
  }

  if (loading) return <Center>بنجهّز حسابك…</Center>;
  if (!me && noProfile !== null) {
    return (
      <Center>
        <div style={{ maxWidth: 420, textAlign: 'center', display: 'grid', gap: 12 }}>
          <div style={{ fontSize: 17, fontWeight: 800 }}>حسابك محتاج تفعيل</div>
          <div style={{ fontSize: 13.5, color: '#5b6478', lineHeight: 1.9 }}>
            دخلت بإيميل <bdi dir="ltr">{noProfile || '—'}</bdi> بس لسه مفيش حساب مربوط بيه. اطلب من معلمك يفعّله، أو اخرج وجرّب حساب تاني.
          </div>
          <button className="btn btn-ghost" onClick={() => { void supabase.auth.signOut(); setNoProfile(null); }}>خروج</button>
        </div>
      </Center>
    );
  }
  if (!me) {
    if (setupToken) return <TeacherSetup sb={supabase} token={setupToken} onDone={loadMe} onBack={() => { setSetupToken(null); window.history.replaceState({}, '', window.location.pathname); setDoor('teacher'); }} />;
    if (door === 'student') return <StudentAuth sb={supabase} onDone={loadMe} onBack={() => setDoor('none')} />;
    if (door === 'teacher') {
      if (setup && !setup.configured && !setup.has_token) return <TeacherClaimed onBack={() => setDoor('none')} />;
      return <TeacherSignIn sb={supabase} onDone={loadMe} onBack={() => setDoor('none')} />;
    }
    return <Landing onPick={setDoor} />;
  }
  if (me.role === 'teacher') return <Teacher me={me} onOut={signOut(setMe)} />;
  return <StudentSide me={me} sb={supabase} onOut={signOut(setMe)} />;
}

const signOut = (setMe: (m: Me | null) => void) => async () => {
  await supabase.auth.signOut();
  setMe(null);
};

function Center({ children }: { children: React.ReactNode }) {
  return <div style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', padding: 24 }}><div className="card" style={{ padding: 28, fontSize: 15 }}>{children}</div></div>;
}

const SHELL_CSS = `:root{--color-navy-900:#172b4d;--color-navy-800:#142b4a;--color-navy-700:#25466f;--color-blue-600:#2563eb;--color-blue-500:#8bb4ff;--color-mist:#f4f7fb;}
body{background:#f4f7fb;color:#172b4d;}
.card{border-color:#d3dfec !important;border-radius:14px !important;}
.btn-primary{background:#2563eb !important;}
/* app shell (kit 02): navy sidebar on the right, light content on the left */
.shell { display: grid; grid-template-columns: minmax(0, 1fr) 260px; min-height: 100vh; }
.shell-main { padding: 26px 28px 40px; min-width: 0; }
.side { background: #142b4a; color: #cfe0f5; padding: 20px 16px; display: flex; flex-direction: column; gap: 6px; position: sticky; top: 0; height: 100vh; }
.side-brand { display: flex; align-items: center; gap: 10px; padding: 4px 8px 18px; }
.side-brand b { color: #fff; font-size: 19px; letter-spacing: .2px; }
.side-brand span { color: #8bb4ff; font-size: 11.5px; display: block; }
.side-user { display: flex; align-items: center; gap: 10px; background: #1b3557; border-radius: 12px; padding: 10px 12px; margin-bottom: 12px; }
.side-user .dot { width: 8px; height: 8px; border-radius: 999px; background: #16a36a; }
.side-nav { display: flex; flex-direction: column; gap: 4px; }
.side-item { display: flex; align-items: center; gap: 10px; padding: 11px 12px; border-radius: 10px; color: #cfe0f5; font-size: 14px; text-decoration: none; }
.side-item.active { background: #25466f; color: #fff; font-weight: 600; }
.side-item:hover { background: #1d3a5e; }
.side-foot { margin-top: auto; }
.topbar { display: none; }
.side-close { display: none; }

@media (max-width: 900px) {
  .shell { grid-template-columns: minmax(0, 1fr); }
  .side { display: none; }
  .side.open { display: flex; position: fixed; inset: 0 0 0 auto; width: 82%; max-width: 320px; z-index: 50; height: 100vh; overflow-y: auto; box-shadow: -12px 0 32px rgba(15,28,58,.28); }
  .side-close { display: grid; place-items: center; position: absolute; inset-block-start: 12px; inset-inline-start: 12px; width: 36px; height: 36px; border-radius: 10px; border: 0; background: #1b3557; color: #fff; font-size: 22px; line-height: 1; cursor: pointer; }
  .side-close:hover { background: #25466f; }
  .side-close:focus-visible { outline: 2px solid #8bb4ff; outline-offset: 2px; }
  .shell [id] { scroll-margin-top: 74px; }
  .topbar { display: flex; align-items: center; gap: 10px; background: #142b4a; color: #fff; padding: 12px 14px; position: sticky; top: 0; z-index: 40; }
  .topbar button { background: #1b3557; color: #fff; border: 0; border-radius: 9px; width: 38px; height: 38px; font-size: 18px; }
  .shell-main { padding: 14px 12px 28px; }
  .scrim { position: fixed; inset: 0; background: rgba(11,20,38,.45); z-index: 45; }
}

@media (max-width: 640px) {
  .field, .btn, input, select, textarea { font-size: 16px !important; }
  .field, input, select { min-height: 46px; }
  .btn { min-height: 46px; }
  .label { font-size: 13px; }
}

/* question editor (kit 03) */
.qtype-row { display: flex; gap: 8px; flex-wrap: wrap; }
.qtype { flex: 1 1 120px; height: 40px; border-radius: 10px; border: 1px solid #d3dfec; background: #fff; color: #172b4d; font: inherit; font-size: 13.5px; cursor: pointer; }
.qtype.active { background: #eef4ff; border-color: #2563eb; color: #2563eb; font-weight: 700; }
.qopt-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; margin-top: 8px; }
.qopt { display: flex; align-items: center; gap: 8px; border: 1px solid #e5eaf1; border-radius: 10px; padding: 6px 8px; background: #fff; }
.qopt.is-error { border-color: #e05252; box-shadow: 0 0 0 3px #fdecec; }
.qopt-letter { width: 30px; height: 30px; border-radius: 8px; border: 1px solid #d3dfec; background: #f7f9fc; color: #5b6478; font: inherit; font-size: 12.5px; cursor: pointer; }
.qopt-remove { width: 28px; height: 28px; border-radius: 8px; border: 0; background: transparent; color: #8a90a2; font-size: 16px; cursor: pointer; }
.qopt-remove:hover { background: #fdf4f4; color: #a02b2b; }
.field.is-error { border-color: #e05252; box-shadow: 0 0 0 3px #fdecec; }
.field::placeholder, input::placeholder, textarea::placeholder { color: #5b6478 !important; opacity: 1; }
/* role doors on the landing screen */
.doors { grid-template-columns: repeat(2, minmax(0, 1fr)); }
@media (max-width: 640px) { .doors { grid-template-columns: minmax(0, 1fr); } }

@media (max-width: 640px) {
  .qopt-grid { grid-template-columns: minmax(0, 1fr); }
  .qtype { flex: 1 1 45%; }
}

.qbank-row, .student-row { display: flex; align-items: center; gap: 10px; border: 1px solid #e5eaf1; border-radius: 10px; padding: 10px 12px; flex-wrap: wrap; background: #fff; }
.student-row { display: grid; grid-template-columns: minmax(0, 1fr) auto auto auto; align-items: center; gap: 10px; }
.code-pill { font-family: ui-monospace, monospace; font-size: 12px; letter-spacing: 1px; background: #eef3fe; color: #2563eb; padding: 3px 8px; border-radius: 6px; }
@media (max-width: 640px) {
  .student-row { grid-template-columns: minmax(0, 1fr) auto; row-gap: 6px; }
  .student-row .pill { justify-self: end; }
}
`;

function Shell({ title, sub, onOut, children }: { title: string; sub: string; onOut: () => void; children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    window.addEventListener('keydown', onKey);
    return () => { document.body.style.overflow = prev; window.removeEventListener('keydown', onKey); };
  }, [open]);
  const items = [
    { label: 'الرئيسية', href: '#top' },
    { label: 'الامتحانات', href: '#exams' },
    { label: 'بنك الأسئلة', href: '#bank' },
    { label: 'الطلاب', href: '#students' },
    { label: 'الفصول', href: '#classes' },
    { label: 'النتائج والتقارير', href: '#reports' },
    { label: 'كلمة السر', href: '#password' },
  ];
  const nav = (
    <div className="side-nav">
      {items.map((it, i) => (
        <a key={it.label} className={'side-item' + (i === 0 ? ' active' : '')} href={it.href}
          onClick={(e) => {
            e.preventDefault();
            setOpen(false);
            const target = document.querySelector(it.href);
            if (target) {
              const top = target.getBoundingClientRect().top + window.scrollY - (window.innerWidth <= 900 ? 74 : 12);
              window.scrollTo({ top: Math.max(top, 0), behavior: 'smooth' });
            }
          }}>
          <span style={{ width: 6, height: 6, borderRadius: 999, background: i === 0 ? '#8bb4ff' : '#3f5f8a' }} />
          {it.label}
        </a>
      ))}
    </div>
  );
  return (
    <div className="shell" id="top">
      <style>{SHELL_CSS}</style>
      <div>
        <div className="topbar">
          <button onClick={() => setOpen(true)} aria-label="القائمة">☰</button>
          <div style={{ fontWeight: 700 }}>سنتر التميز</div>
          <div style={{ fontSize: 12, opacity: 0.75, marginInlineStart: 4 }}>{title}</div>
          <button style={{ marginInlineStart: 'auto', width: 'auto', padding: '0 12px' }} onClick={onOut}>خروج</button>
        </div>
        <main className="shell-main">{children}</main>
      </div>
      {open && <div className="scrim" onClick={() => setOpen(false)} />}
      <aside className={'side' + (open ? ' open' : '')}>
        <button type="button" className="side-close" aria-label="إغلاق القائمة" onClick={() => setOpen(false)}>×</button>
        <div className="side-brand">
          <span style={{ width: 36, height: 36, borderRadius: '50%', overflow: 'hidden', background: '#fff', display: 'block', flex: '0 0 auto' }}>
            <img src={logoUrl} alt="" width={36} height={36} style={{ display: 'block', width: '100%', height: '100%', objectFit: 'cover' }} />
          </span>
          <div>
            <b>سنتر التميز</b>
            <span>منصة الامتحانات الذكية</span>
          </div>
        </div>
        <div className="side-user">
          <div style={{ width: 32, height: 32, borderRadius: 999, background: '#2f5580', display: 'grid', placeItems: 'center', color: '#cfe0f5', fontWeight: 700, fontSize: 13 }}>
            {sub.trim().charAt(0) || '؟'}
          </div>
          <div style={{ minWidth: 0 }}>
            <div style={{ color: '#fff', fontSize: 13.5, fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{sub}</div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 11.5, color: '#9fc0e6' }}>
              <span className="dot" /> متصل الآن
            </div>
          </div>
        </div>
        {nav}
        <div className="side-foot">
          <button className="side-item" style={{ width: '100%', background: 'transparent', border: 0, cursor: 'pointer' }} onClick={onOut}>خروج</button>
        </div>
      </aside>
    </div>
  );
}


function Teacher({ me, onOut }: { me: Me; onOut: () => void }) {
  const [stages, setStages] = useState<Stage[]>([]);
  const [classes, setClasses] = useState<Classroom[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [panel, setPanel] = useState<{ kind: 'grant' | 'result'; id: string } | null>(null);
  const [name, setName] = useState('');
  const [stageId, setStageId] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [newCode, setNewCode] = useState<{ name: string; code: string } | null>(null);
  const [exams, setExams] = useState<ExamRow[]>([]);
  const [avg, setAvg] = useState<Record<string, { n: number; sum: number }>>({});
  const [grants, setGrants] = useState<Record<string, number>>({});
  const [grantsKnown, setGrantsKnown] = useState(true);
  const [heldCount, setHeldCount] = useState<Record<string, number>>({});
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [subName, setSubName] = useState('');
  const [classSubjectId, setClassSubjectId] = useState('');
  const [editClass, setEditClass] = useState<{ id: string; name: string } | null>(null);
  const [confirmClass, setConfirmClass] = useState<string | null>(null);
  const [confirmExam, setConfirmExam] = useState<string | null>(null);
  const [examNote, setExamNote] = useState<{ text: string; ok: boolean } | null>(null);
  const [pubFor, setPubFor] = useState<string | null>(null);
  const [pubGrant, setPubGrant] = useState(true);
  const [confirmGrantClass, setConfirmGrantClass] = useState<string | null>(null);
  const [bulk, setBulk] = useState<{ name: string; code: string }[] | null>(null);
  const [dataVersion, setDataVersion] = useState(0);

  useEffect(() => { void refresh(); }, []);

  async function refresh() {
    const [s, c, users, profs, ex, res, sb] = await Promise.all([
      supabase.from('grade_levels').select('id, name, stage').order('sort_order'),
      supabase.from('classrooms').select('id, name, grade_level_id, subject_id, classroom_students(count)').order('created_at', { ascending: false }),
      supabase.from('users').select('id, name').eq('role', 'student').order('created_at', { ascending: false }),
      supabase.from('student_profiles').select('user_id, student_code, classroom_id'),
      supabase.from('exams').select('id, title, status, duration_minutes, total_marks, starts_at, ends_at, results_release, exam_questions(count), exam_attempts(count)').eq('teacher_id', me.id).order('created_at', { ascending: false }),
      supabase.from('exam_results').select('exam_id, percentage, is_visible').eq('teacher_id', me.id),
      supabase.from('subjects').select('id, name, grade_level_id').order('name'),
    ]);
    const examIds = ((ex.data as { id: string }[]) ?? []).map((r) => r.id);
    const gmap: Record<string, number> = {};
    let grantsOk = true;
    if (examIds.length > 0) {
      const { data: ga, error: gaErr } = await supabase.from('exam_access').select('exam_id').in('exam_id', examIds);
      if (gaErr) grantsOk = false;
      else for (const row of (ga as { exam_id: string }[]) ?? []) gmap[row.exam_id] = (gmap[row.exam_id] ?? 0) + 1;
    }
    setGrants(gmap);
    setGrantsKnown(grantsOk);
    setSubjects((sb.data as Subject[]) ?? []);
    setExams((ex.data as unknown as ExamRow[]) ?? []);
    const agg: Record<string, { n: number; sum: number }> = {};
    const held: Record<string, number> = {};
    for (const r of (res.data as { exam_id: string; percentage: number | null; is_visible: boolean | null }[]) ?? []) {
      const cur = agg[r.exam_id] ?? { n: 0, sum: 0 };
      agg[r.exam_id] = { n: cur.n + 1, sum: cur.sum + Number(r.percentage ?? 0) };
      if (r.is_visible !== true) held[r.exam_id] = (held[r.exam_id] ?? 0) + 1;
    }
    setAvg(agg);
    setHeldCount(held);
    setStages((s.data as Stage[]) ?? []);
    setClasses((c.data as Classroom[]) ?? []);
    const pmap = new Map<string, { student_code: string; classroom_id: string | null }>();
    for (const p of (profs.data as { user_id: string; student_code: string; classroom_id: string | null }[]) ?? []) {
      pmap.set(p.user_id, { student_code: p.student_code, classroom_id: p.classroom_id });
    }
    setStudents(((users.data as { id: string; name: string }[]) ?? []).map((u) => ({ ...u, student_profiles: pmap.get(u.id) ? [pmap.get(u.id)!] : [] })));
    if (!stageId && s.data?.[0]) setStageId(s.data[0].id);
  }

  async function createClass(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) { setError('اكتب اسم الفصل الأول.'); return; }
    setBusy(true); setError('');
    const { error } = await supabase.rpc('teacher_create_classroom', {
      p_name: name.trim(), p_subject_id: classSubjectId || null, p_grade_level_id: stageId || null, p_academic_year: '2026/2027',
    });
    if (error) setError('الفصل ماتعملش. جرّب تاني.');
    else { setName(''); await refresh(); }
    setBusy(false);
  }

  async function renameClass(id: string, next: string) {
    const clean = next.trim();
    if (!clean) { setError('اسم الفصل مينفعش يبقى فاضي.'); return; }
    setError('');
    const { error: upErr } = await supabase.from('classrooms').update({ name: clean }).eq('id', id).eq('teacher_id', me.id);
    if (upErr) { setError('الاسم ماتغيرش. جرّب تاني.'); return; }
    setEditClass(null); await refresh();
  }

  async function removeClass(id: string) {
    setError('');
    const { error: linkErr } = await supabase.from('classroom_students').delete().eq('classroom_id', id);
    if (linkErr) { setError('الفصل ماحذفش: فيه طلاب مرتبطين بيه.'); return; }
    const { error: delErr } = await supabase.from('classrooms').delete().eq('id', id).eq('teacher_id', me.id);
    if (delErr) { setError('الفصل ماحذفش. جرّب تاني.'); return; }
    setConfirmClass(null); await refresh();
  }

  async function publishExam(id: string) {
    setExamNote(null);
    const { error: pErr } = await supabase.from('exams').update({ status: 'published' }).eq('id', id).eq('teacher_id', me.id);
    if (pErr) { setExamNote({ text: 'الامتحان ماتنشرش. جرّب تاني.', ok: false }); setPubFor(null); await refresh(); return; }
    if (!pubGrant) {
      setExamNote({ text: 'الامتحان اتنشر. لسه محتاج تدّي إذن من صفحة الطالب أو «إذن للكل» من الفصل.', ok: true });
      setPubFor(null); await refresh(); return;
    }
    const { data, error } = await supabase.rpc('teacher_grant_exam_all', { p_exam_id: id });
    if (error) {
      setExamNote({ text: 'الامتحان اتنشر، بس الإذن ماحصلش. جرّب «إذن للكل» من الفصل.', ok: false });
    } else {
      const n = Number((data as { students?: number } | null)?.students ?? 0);
      setExamNote({ text: `الامتحان اتنشر، والإذن اتوزّع على ${n} طالب.`, ok: true });
    }
    setPubFor(null);
    await refresh();
  }

  async function setRelease(id: string, mode: 'immediate' | 'after_review') {
    setExamNote(null);
    const { data, error } = await supabase.rpc('teacher_set_results_release', { p_exam_id: id, p_mode: mode });
    if (error) { setExamNote({ text: 'إعداد النتايج ماتغيرش. جرّب تاني.', ok: false }); return; }
    const released = Number((data as { released?: number } | null)?.released ?? 0);
    setExamNote(mode === 'immediate'
      ? { text: released > 0 ? `النتايج بقت تظهر فورًا، واتفتح ${released} نتيجة قديمة.` : 'النتايج بقت تظهر فورًا للطالب بعد التسليم.', ok: true }
      : { text: 'النتايج اتقفلت: مش هتظهر للطالب غير لما تفتحها.', ok: true });
    await refresh();
  }

  async function releaseResults(id: string) {
    setExamNote(null);
    const { data, error } = await supabase.rpc('teacher_release_results', { p_exam_id: id });
    if (error) { setExamNote({ text: 'النتايج ماتفتحتش. جرّب تاني.', ok: false }); return; }
    const n = Number((data as { released?: number } | null)?.released ?? 0);
    setExamNote({ text: n > 0 ? `النتايج اتفتحت لـ ${n} طالب.` : 'مفيش نتايج مستنية تفتح.', ok: n > 0 });
    await refresh();
  }

  async function grantClass(id: string) {
    setError(''); setExamNote(null);
    const { data, error } = await supabase.rpc('teacher_grant_class', { p_classroom_id: id });
    setConfirmGrantClass(null);
    if (error) { setError('الإذن ماحصلش. جرّب تاني.'); return; }
    const o = (data ?? {}) as { students?: number; exams?: number };
    setExamNote({ text: `الإذن اتوزّع على ${o.students ?? 0} طالب في ${o.exams ?? 0} امتحان.`, ok: true });
    await refresh();
  }

  async function hideExam(id: string) {
    setExamNote(null);
    const { error } = await supabase.from('exams').update({ status: 'draft' }).eq('id', id).eq('teacher_id', me.id);
    setExamNote(error ? { text: 'الامتحان ماختفاش. جرّب تاني.', ok: false } : { text: 'الامتحان اتخفي عن الطلاب، وتسليماتهم زي ما هي.', ok: true });
    setConfirmExam(null); await refresh();
  }

  async function removeExam(id: string) {
    setExamNote(null);
    const subs = exams.find((x) => x.id === id)?.exam_attempts?.[0]?.count ?? 0;
    if (subs > 0) {
      setExamNote({ text: `الامتحان ده فيه ${subs} تسليم من الطلاب، فمش بيتحذف عشان تسليماتهم متضيعش. تقدر تخفيه عنهم بدل الحذف.`, ok: false });
      setConfirmExam(null);
      return;
    }
    const { error: qErr } = await supabase.from('exam_questions').delete().eq('exam_id', id);
    if (qErr) { setExamNote({ text: 'الامتحان ماحذفش: فيه أسئلة أو تسليمات مرتبطة بيه.', ok: false }); setConfirmExam(null); return; }
    const { error: eErr } = await supabase.from('exams').delete().eq('id', id).eq('teacher_id', me.id);
    setExamNote(eErr ? { text: 'الامتحان ماحذفش: فيه تسليمات من الطلاب.', ok: false } : { text: 'الامتحان اتحذف.', ok: true });
    setConfirmExam(null); await refresh();
  }

  async function removeStudent(id: string): Promise<string> {
    // One security-definer call: the whole delete runs in a single transaction
    // server-side, so it either removes the student completely or changes nothing.
    const { error } = await supabase.rpc('delete_student', { p_student_id: id });
    if (error) {
      const msg = error.message || '';
      if (msg.includes('student_not_yours')) return 'الطالب ده مش من طلابك، فمش هينفع تحذفه.';
      if (msg.includes('not a teacher')) return 'مش مسموح: الحساب ده مش حساب معلم.';
      return 'الطالب ماتحذفش: ' + msg;
    }
    await refresh();
    setDataVersion((v) => v + 1);
    return 'الطالب اتحذف هو ونتائجه.';
  }

  async function addStudent(classroomId: string, studentName: string, gradeLevelId: string | null) {
    setError('');
    const { data, error } = await supabase.rpc('teacher_create_student', {
      p_name: studentName, p_classroom_id: classroomId, p_grade_level_id: gradeLevelId, p_phone: null,
    });
    if (error) { setError('الطالب ماتضافش. جرّب تاني.'); return; }
    const row = Array.isArray(data) ? data[0] : data;
    setNewCode({ name: studentName, code: row?.student_code ?? '' });
    await refresh();
  }

  async function addMany(classroomId: string, names: string[], gradeLevelId: string | null) {
    setError(''); setNewCode(null); setBulk(null);
    const made: { name: string; code: string }[] = [];
    for (const n of names) {
      const { data, error: addErr } = await supabase.rpc('teacher_create_student', {
        p_name: n, p_classroom_id: classroomId, p_grade_level_id: gradeLevelId, p_phone: null,
      });
      if (addErr) continue;
      const row = Array.isArray(data) ? data[0] : data;
      made.push({ name: n, code: row?.student_code ?? '' });
    }
    setBulk(made);
    if (made.length < names.length) setError(`اتضاف ${made.length} من ${names.length}. الباقي ماحصلش، جرّب تاني.`);
    await refresh();
  }

  const stageName = (id: string | null) => stages.find((s) => s.id === id)?.name ?? '—';

  if (panel) {
    return (
      <div style={{ minHeight: '100vh', background: '#f4f7fb', padding: '16px 14px 40px' }}>
        <div style={{ maxWidth: 1180, margin: '0 auto' }}>
          <button className="btn btn-ghost" style={{ marginBottom: 12 }} onClick={() => setPanel(null)}>→ رجوع للوحة</button>
          {panel.kind === 'grant'
            ? <GrantAccessPanel sb={supabase} teacherId={me.id} studentId={panel.id} onBack={() => setPanel(null)} />
            : <ResultDetailPanel sb={supabase} attemptId={panel.id} onBack={() => setPanel(null)} />}
        </div>
      </div>
    );
  }

  return (
    <Shell title="لوحة المعلم" sub={me.name} onOut={onOut}>
      <div style={{ marginBottom: 16 }}>
        <h1 style={{ margin: 0, fontSize: 22, fontWeight: 700 }}>لوحة تحكم المعلم</h1>
        <div style={{ fontSize: 13, color: '#718096', marginTop: 4 }}>تابع طلابك وامتحاناتك من مكان واحد</div>
      </div>
      <ShareLink />

      <div className="stats-grid">
        <Stat label="الفصول" value={classes.length} />
        <Stat label="الطلاب" value={students.length} />
        <Stat label="الامتحانات" value={exams.length} />
        <Stat label="الصفوف المتاحة" value={stages.length} />
      </div>

      <div id="classes" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 16 }}>
        <section className="card" style={{ padding: 18 }}>
          <h2 style={{ margin: '0 0 12px', fontSize: 16 }}>فصل جديد</h2>
          <form onSubmit={createClass} style={{ display: 'grid', gap: 12 }}>
            <div>
              <label className="label">اسم الفصل</label>
              <input className="field" value={name} onChange={(e) => setName(e.target.value)} placeholder="مثال: مجموعة السبت" />
            </div>
            <div>
              <label className="label">الصف الدراسي</label>
              <select className="field" value={stageId} onChange={(e) => setStageId(e.target.value)}>
                {stages.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </div>
            <div>
              <label className="label">المادة</label>
              <select className="field" value={classSubjectId} onChange={(e) => setClassSubjectId(e.target.value)}>
                <option value="">— بدون —</option>
                {subjects.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
              </select>
            </div>
            {error && <div style={{ color: '#c02b2b', fontSize: 13 }}>{error}</div>}
            <button className="btn btn-primary" disabled={busy}>{busy ? 'بيتحفظ…' : 'إنشاء الفصل'}</button>
          </form>
        </section>

        <section className="card" style={{ padding: 18 }}>
          <h2 style={{ margin: '0 0 12px', fontSize: 16 }}>الفصول</h2>
          {classes.length === 0 ? (
            <div style={{ color: '#8a90a2', fontSize: 14, padding: '18px 0' }}>مفيش فصول لسه. اعمل أول فصل من الشمال.</div>
          ) : (
            <div style={{ display: 'grid', gap: 10 }}>
              {classes.map((c) => (
                <div key={c.id} style={{ border: '1px solid #eef1f6', borderRadius: 12, padding: 12 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <div style={{ fontWeight: 600 }}>{c.name}</div>
                    <span className="pill" style={{ background: '#eef3fe', color: '#2f6fed' }}>{stageName(c.grade_level_id)}</span>
                    <span style={{ marginInlineStart: 'auto', fontSize: 12.5, color: '#8a90a2' }}>{students.filter((x) => x.student_profiles?.[0]?.classroom_id === c.id).length} طالب</span>
                  </div>
                  {editClass?.id === c.id ? (
                    <div style={{ display: 'flex', gap: 8, marginTop: 8, flexWrap: 'wrap' }}>
                      <input className="field" style={{ flex: '1 1 160px' }} value={editClass.name}
                        aria-label="اسم الفصل الجديد"
                        onChange={(e) => setEditClass({ id: c.id, name: e.target.value })} />
                      <button type="button" className="btn btn-primary" style={{ height: 38 }} onClick={() => void renameClass(c.id, editClass.name)}>حفظ الاسم</button>
                      <button type="button" className="btn btn-ghost" style={{ height: 38 }} onClick={() => setEditClass(null)}>إلغاء</button>
                    </div>
                  ) : confirmClass === c.id ? (
                    <div style={{ display: 'flex', gap: 8, marginTop: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                      <span style={{ fontSize: 12.5, color: '#a02b2b' }}>حذف الفصل؟ الطلاب هيفضلوا في حسابك من غير فصل.</span>
                      <button type="button" className="btn btn-ghost" style={{ height: 34, color: '#a02b2b' }} onClick={() => void removeClass(c.id)}>احذف</button>
                      <button type="button" className="btn btn-ghost" style={{ height: 34 }} onClick={() => setConfirmClass(null)}>إلغاء</button>
                    </div>
                  ) : (
                    <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
                      <button type="button" className="btn btn-ghost" style={{ height: 34 }} onClick={() => setEditClass({ id: c.id, name: c.name })}>تعديل الاسم</button>
                      <button type="button" className="btn btn-ghost" style={{ height: 34 }} onClick={() => setConfirmClass(c.id)}>حذف الفصل</button>
                    </div>
                  )}
                  <AddStudent onAdd={(n) => addStudent(c.id, n, c.grade_level_id)} />
                  <AddMany onAdd={(names) => void addMany(c.id, names, c.grade_level_id)} />
                  {confirmGrantClass === c.id ? (
                    <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap', marginTop: 8 }}>
                      <span style={{ fontSize: 12.5, color: '#25466f' }}>الإذن هيتوزّع على كل طلاب الفصل في كل الامتحانات المنشورة. متأكد؟</span>
                      <button type="button" className="btn btn-primary" style={{ height: 34 }} onClick={() => void grantClass(c.id)}>وزّع الإذن</button>
                      <button type="button" className="btn btn-ghost" style={{ height: 34 }} onClick={() => setConfirmGrantClass(null)}>إلغاء</button>
                    </div>
                  ) : (
                    <button type="button" className="btn btn-ghost" style={{ height: 34, marginTop: 8 }} onClick={() => setConfirmGrantClass(c.id)}>إذن للكل</button>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {newCode && (
        <div className="card" style={{ marginTop: 16, padding: 16, borderColor: '#b9e0cd', background: '#f2fbf6' }}>
          <div style={{ fontSize: 14 }}>الطالب <b>{newCode.name}</b> اتضاف. كود دخوله: <b dir="ltr" style={{ letterSpacing: 2 }}>{newCode.code}</b></div>
        </div>
      )}

      {bulk && bulk.length > 0 && (
        <div className="card" style={{ marginTop: 16, padding: 16, borderColor: '#b9e0cd', background: '#f2fbf6' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <div style={{ fontSize: 14, fontWeight: 700 }}>اتضاف {bulk.length} طالب. الأكواد:</div>
            <button type="button" className="btn btn-ghost" style={{ height: 30, fontSize: 12.5 }}
              onClick={() => { void navigator.clipboard.writeText(bulk.map((r) => r.name + ' — ' + r.code).join('\n')); }}>انسخ الكل</button>
            <button type="button" className="btn btn-ghost" style={{ height: 30, fontSize: 12.5 }} onClick={() => setBulk(null)}>إخفاء</button>
          </div>
          <div style={{ marginTop: 10, display: 'grid', gap: 6, maxHeight: 260, overflowY: 'auto' }}>
            {bulk.map((r, i) => (
              <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 13.5 }}>
                <span style={{ minWidth: 0 }}>{r.name}</span>
                <b dir="ltr" className="code-pill" style={{ marginInlineStart: 'auto' }}>{r.code}</b>
              </div>
            ))}
          </div>
        </div>
      )}

      <StudentsManagement sb={supabase} students={students} classes={classes} teacherId={me.id}
        onGrantAccess={(sid) => setPanel({ kind: 'grant', id: sid })}
        onOpenResult={(aid) => setPanel({ kind: 'result', id: aid })}
        onRemoveStudent={removeStudent} />

      <QuestionBank sb={supabase} teacherId={me.id} stages={stages} />

      <section className="card" style={{ marginTop: 16, padding: 18 }}>
        <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, marginBottom: 12 }}>
          <h2 style={{ margin: 0, fontSize: 16 }}>المواد</h2>
          <span style={{ fontSize: 12.5, color: '#8a90a2' }}>المادة بتتربط بالفصل والامتحان</span>
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'end' }}>
          <div style={{ flex: '1 1 220px' }}>
            <label className="label">اسم المادة</label>
            <input className="field" value={subName} onChange={(e) => setSubName(e.target.value)} placeholder="مثال: رياضيات" />
          </div>
          <button type="button" className="btn btn-primary" style={{ height: 44, padding: '0 18px' }} disabled={!subName.trim()}
            onClick={async () => {
              const nm = subName.trim();
              if (!nm) return;
              const { error } = await supabase.rpc('teacher_create_subject', { p_name: nm, p_grade_level_id: stageId || null, p_code: null });
              if (error) setError('المادة ماتضافتش. جرّب تاني.');
              else { setSubName(''); await refresh(); }
            }}>
            إضافة مادة
          </button>
        </div>
        {subjects.length === 0 ? (
          <div style={{ color: '#8a90a2', fontSize: 14, padding: '12px 0 0' }}>مفيش مواد لسه. ضيف أول مادة.</div>
        ) : (
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 12 }}>
            {subjects.map((x) => (
              <span key={x.id} className="pill" style={{ background: '#eef3fe', color: '#2f6fed', padding: '6px 12px' }}>{x.name}</span>
            ))}
          </div>
        )}
      </section>

      <ExamBuilder sb={supabase} stages={stages} classes={classes} subjects={subjects} onCreated={refresh} />

      <section id="exams" className="card" style={{ marginTop: 16, padding: 18 }}>
        <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, marginBottom: 12 }}>
          <h2 style={{ margin: 0, fontSize: 16 }}>الامتحانات</h2>
          <span style={{ fontSize: 12.5, color: '#8a90a2' }}>بتنزل للطالب أول ما الحالة تبقى منشور</span>
        </div>
        {exams.length === 0 ? (
          <div style={{ color: '#8a90a2', fontSize: 14, padding: '10px 0' }}>لسه مفيش امتحانات.</div>
        ) : (
          <div style={{ display: 'grid', gap: 10 }}>
            {exams.map((x) => {
              const a = avg[x.id];
              return (
                <div key={x.id} style={{ border: '1px solid #eef1f6', borderRadius: 12, padding: 12, display: 'grid', gap: 10 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                  <div style={{ fontWeight: 600 }}>{x.title}</div>
                  <span className="pill" style={{ background: x.status === 'published' || x.status === 'active' ? '#e9f7ef' : '#f2f4f8', color: x.status === 'published' || x.status === 'active' ? '#1f8a55' : '#5b6478' }}>{statusAr(x.status)}</span>
                  <span style={{ fontSize: 12.5, color: '#8a90a2' }}>{x.exam_questions?.[0]?.count ?? 0} سؤال · {x.duration_minutes} دقيقة · {Number(x.total_marks)} درجة</span>
                  {(() => {
                    const granted = grants[x.id] ?? 0;
                    const missing = Math.max(students.length - granted, 0);
                    if (students.length === 0) return null;
                    if (!grantsKnown) return (
                      <span className="pill" style={{ background: '#f2f4f8', color: '#5b6478' }}>العدد مش متاح</span>
                    );
                    return missing > 0 ? (
                      <span className="pill" style={{ background: '#fef3c7', color: '#b45309' }}>إذن {granted} من {students.length} — {missing} طالب من غير إذن</span>
                    ) : (
                      <span className="pill" style={{ background: '#e9f7ef', color: '#1f8a55' }}>كل الطلاب عندهم إذن</span>
                    );
                  })()}
                  <span style={{ marginInlineStart: 'auto', fontSize: 12.5, color: '#5b6478' }}>
                    {x.exam_attempts?.[0]?.count ?? 0} تسليم{a ? ` · متوسط ${Math.round(a.sum / Math.max(a.n, 1))}%` : ''}
                  </span>
                  {confirmExam === x.id ? (
                    (x.exam_attempts?.[0]?.count ?? 0) > 0 ? (
                      <span style={{ display: 'flex', gap: 6, alignItems: 'center', flexWrap: 'wrap' }}>
                        <span style={{ fontSize: 12.5, color: '#b45309' }}>الامتحان فيه {x.exam_attempts?.[0]?.count ?? 0} تسليم — الحذف هيضيع تسليمات الطلاب. تخفيه عنهم بدل كده؟</span>
                        <button type="button" className="btn btn-ghost" style={{ height: 32, color: '#b45309' }} onClick={() => void hideExam(x.id)}>اخفيه عن الطلاب</button>
                        <button type="button" className="btn btn-ghost" style={{ height: 32 }} onClick={() => setConfirmExam(null)}>إلغاء</button>
                      </span>
                    ) : (
                      <span style={{ display: 'flex', gap: 6, alignItems: 'center', flexWrap: 'wrap' }}>
                        <span style={{ fontSize: 12.5, color: '#a02b2b' }}>حذف الامتحان؟</span>
                        <button type="button" className="btn btn-ghost" style={{ height: 32, color: '#a02b2b' }} onClick={() => void removeExam(x.id)}>احذف</button>
                        <button type="button" className="btn btn-ghost" style={{ height: 32 }} onClick={() => setConfirmExam(null)}>إلغاء</button>
                      </span>
                    )
                  ) : (
                    <span style={{ display: 'flex', gap: 6 }}>
                      {x.status !== 'published' && x.status !== 'active' && (
                        <button type="button" className="btn btn-primary" style={{ height: 32 }} onClick={() => { setExamNote(null); setPubFor(x.id); setPubGrant(true); }}>نشر</button>
                      )}
                      <button type="button" className="btn btn-ghost" style={{ height: 32 }} onClick={() => setConfirmExam(x.id)}>حذف</button>
                    </span>
                  )}
                  {pubFor === x.id && (
                    <span style={{ flexBasis: '100%', display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap', background: '#f7faff', border: '1px solid #dbe7fb', borderRadius: 10, padding: '8px 10px' }}>
                      <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, color: '#25466f', cursor: 'pointer' }}>
                        <input type="checkbox" checked={pubGrant} onChange={(e) => setPubGrant(e.target.checked)} />
                        امنح الإذن لكل الطلاب
                      </label>
                      <span style={{ fontSize: 12, color: '#5b6478' }}>من غير الإذن الطالب مش هيشوف الامتحان.</span>
                      <span style={{ display: 'flex', gap: 6, marginInlineStart: 'auto' }}>
                        <button type="button" className="btn btn-primary" style={{ height: 32 }} onClick={() => void publishExam(x.id)}>انشر</button>
                        <button type="button" className="btn btn-ghost" style={{ height: 32 }} onClick={() => setPubFor(null)}>إلغاء</button>
                      </span>
                    </span>
                  )}
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', borderTop: '1px dashed #e8eef6', paddingTop: 8 }}>
                    <span style={{ fontSize: 12.5, color: '#5b6478' }}>النتايج:</span>
                    <button type="button" onClick={() => void setRelease(x.id, 'immediate')}
                      className="pill" style={{ cursor: 'pointer', border: '1px solid ' + (x.results_release === 'immediate' ? '#9ed3b7' : '#d3dfec'), background: x.results_release === 'immediate' ? '#e9f7ef' : '#fff', color: x.results_release === 'immediate' ? '#1f8a55' : '#5b6478', padding: '5px 10px' }}>
                      تظهر فورًا
                    </button>
                    <button type="button" onClick={() => void setRelease(x.id, 'after_review')}
                      className="pill" style={{ cursor: 'pointer', border: '1px solid ' + (x.results_release !== 'immediate' ? '#f0cf8a' : '#d3dfec'), background: x.results_release !== 'immediate' ? '#fef7e6' : '#fff', color: x.results_release !== 'immediate' ? '#b45309' : '#5b6478', padding: '5px 10px' }}>
                      تظهر لما أفتحها
                    </button>
                    {x.results_release !== 'immediate' && (() => {
                      const waiting = heldCount[x.id] ?? 0;
                      return (
                        <>
                          <button type="button" className="btn btn-primary" style={{ height: 30, fontSize: 12.5 }} disabled={waiting === 0} onClick={() => void releaseResults(x.id)}>
                            افتح النتايج{waiting > 0 ? ` (${waiting})` : ''}
                          </button>
                          {waiting > 0 ? (
                            <span style={{ fontSize: 12, color: '#b45309' }}>{waiting} نتيجة مستنية تفتح — الطلاب مش شايفينها لسه.</span>
                          ) : (
                            <span style={{ fontSize: 12, color: '#1f8a55' }}>كل النتايج اللي اتسلّمت مفتوحة.</span>
                          )}
                        </>
                      );
                    })()}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {examNote && <div style={{ fontSize: 12.5, color: examNote.ok ? '#1f8a55' : '#a02b2b', marginTop: 8 }}>{examNote.text}</div>}

      <Grading key={'grading-' + dataVersion} me={me} exams={exams} />

      <Reports key={'reports-' + dataVersion} exams={exams} />

      <section id="password" className="card" style={{ marginTop: 16, padding: 18 }}>
        <h2 style={{ margin: '0 0 4px', fontSize: 16 }}>كلمة السر</h2>
        <div style={{ fontSize: 12.5, color: '#718096', marginBottom: 14 }}>تغييرها من هنا شغّال من غير إيميل — محتاج كلمة السر الحالية بس.</div>
        <ChangePassword sb={supabase} />
      </section>
    </Shell>
  );
}


type PendingRow = { answerId: string; attemptId: string; text: string; marks: number; question: string; student: string; exam: string };

function Grading({ me, exams }: { me: Me; exams: ExamRow[] }) {
  const [rows, setRows] = useState<PendingRow[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [draft, setDraft] = useState<Record<string, { marks: string; comment: string }>>({});
  const [savingId, setSavingId] = useState('');
  const [note, setNote] = useState('');

  useEffect(() => { void load(); }, [exams.length]);

  async function load() {
    const examIds = exams.map((e) => e.id);
    if (examIds.length === 0) { setRows([]); setLoaded(true); return; }
    const { data: at } = await supabase.from('exam_attempts')
      .select('id, student_id, exam_id')
      .in('exam_id', examIds).eq('teacher_id', me.id).not('submitted_at', 'is', null)
      .order('submitted_at', { ascending: false }).limit(200);
    const attempts = (at as { id: string; student_id: string; exam_id: string }[]) ?? [];
    if (attempts.length === 0) { setRows([]); setLoaded(true); return; }
    const aMap = new Map(attempts.map((a) => [a.id, a]));
    const { data: ans } = await supabase.from('attempt_answers')
      .select('id, attempt_id, answer, attempt_question_id')
      .is('awarded_marks', null).in('attempt_id', attempts.map((a) => a.id));
    const answers = (ans as { id: string; attempt_id: string; answer: unknown; attempt_question_id: string }[]) ?? [];
    const essays = answers.filter((a) => {
      const v = a.answer as { text?: string } | null;
      return !!v && typeof v.text === 'string' && v.text.trim().length > 0;
    });
    if (essays.length === 0) { setRows([]); setLoaded(true); return; }
    const { data: aq } = await supabase.from('attempt_questions')
      .select('id, marks, text_snapshot').in('id', essays.map((a) => a.attempt_question_id));
    const qMap = new Map(((aq as { id: string; marks: number; text_snapshot: string }[]) ?? []).map((q) => [q.id, q]));
    const { data: us } = await supabase.from('users')
      .select('id, name').in('id', [...new Set(attempts.map((a) => a.student_id))]);
    const uMap = new Map(((us as { id: string; name: string }[]) ?? []).map((u) => [u.id, u.name]));
    setRows(essays.map((a) => {
      const att = aMap.get(a.attempt_id);
      const q = qMap.get(a.attempt_question_id);
      return {
        answerId: a.id,
        attemptId: a.attempt_id,
        text: (a.answer as { text: string }).text,
        marks: Number(q?.marks ?? 0),
        question: q?.text_snapshot ?? '',
        student: att ? uMap.get(att.student_id) ?? 'طالب' : 'طالب',
        exam: att ? exams.find((e) => e.id === att.exam_id)?.title ?? '' : '',
      };
    }));
    setLoaded(true);
  }

  async function save(r: PendingRow) {
    const d = draft[r.answerId] ?? { marks: String(r.marks), comment: '' };
    const marks = Number(d.marks);
    if (!d.marks.trim() || Number.isNaN(marks) || marks < 0 || marks > r.marks) {
      setNote(`الدرجة لازم تكون رقم من 0 لـ ${r.marks}.`);
      return;
    }
    setSavingId(r.answerId); setNote('');
    const { data, error } = await supabase.rpc('teacher_grade_answer', {
      p_answer_id: r.answerId, p_marks: marks, p_comment: d.comment.trim() || null,
    });
    if (error) setNote('الدرجة ماتحفظتش. جرّب تاني.');
    else {
      const pend = Number((data as { pending?: number } | null)?.pending ?? 0);
      setNote(pend > 0 ? `اتحفظت. فاضل ${pend} إجابة مقالية تانية.` : 'اتحفظت. درجة الطالب اتحسبت وظهرتله في نتيجته.');
      setRows((cur) => cur.filter((x) => x.answerId !== r.answerId));
    }
    setSavingId('');
  }

  return (
    <section className="card" style={{ marginTop: 16, padding: 18 }}>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, marginBottom: 12, flexWrap: 'wrap' }}>
        <h2 style={{ margin: 0, fontSize: 16 }}>تصحيح المقالي</h2>
        <span style={{ fontSize: 12.5, color: '#8a90a2' }}>إجابات الطلاب اللي مستنية درجتك</span>
        {rows.length > 0 && (
          <span className="pill" style={{ marginInlineStart: 'auto', background: '#fef3e2', color: '#a8630c' }}>{rows.length} مستنية</span>
        )}
      </div>
      {!loaded ? (
        <div style={{ color: '#8a90a2', fontSize: 14, padding: '10px 0' }}>بيتحمّل…</div>
      ) : rows.length === 0 ? (
        <div style={{ color: '#8a90a2', fontSize: 14, padding: '10px 0' }}>مفيش إجابات مقالية مستنية التصحيح. أي مقال بيسلّمه طالب هيظهر هنا.</div>
      ) : (
        <div style={{ display: 'grid', gap: 12 }}>
          {rows.map((r) => {
            const d = draft[r.answerId] ?? { marks: String(r.marks), comment: '' };
            return (
              <div key={r.answerId} style={{ border: '1px solid #eef1f6', borderRadius: 12, padding: 14, display: 'grid', gap: 10 }}>
                <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                  <div style={{ fontWeight: 600, fontSize: 14 }}>{r.student}</div>
                  <span style={{ fontSize: 12.5, color: '#8a90a2' }}>{r.exam}</span>
                  <span className="pill" style={{ marginInlineStart: 'auto', background: '#eef3fe', color: '#2f6fed' }}>{r.marks} درجة</span>
                </div>
                {r.question && <div style={{ fontSize: 13.5, color: '#3b4356' }}>{r.question}</div>}
                <div style={{ background: '#f7f9fc', border: '1px solid #eef1f6', borderRadius: 10, padding: '10px 12px', fontSize: 13.5, lineHeight: 1.9, whiteSpace: 'pre-wrap' }}>
                  {r.text}
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 110px) minmax(0, 1fr) auto', gap: 10, alignItems: 'end' }}>
                  <div>
                    <label className="label">الدرجة</label>
                    <input className="field" dir="ltr" inputMode="decimal" value={d.marks}
                      onChange={(e) => setDraft((cur) => ({ ...cur, [r.answerId]: { ...d, marks: e.target.value } }))} />
                  </div>
                  <div>
                    <label className="label">تعليق للطالب (اختياري)</label>
                    <input className="field" value={d.comment}
                      onChange={(e) => setDraft((cur) => ({ ...cur, [r.answerId]: { ...d, comment: e.target.value } }))}
                      placeholder="مثال: محتاج تفصّل أكتر في الخطوات" />
                  </div>
                  <button type="button" className="btn btn-primary" style={{ height: 44, padding: '0 18px' }}
                    disabled={savingId === r.answerId} onClick={() => void save(r)}>
                    {savingId === r.answerId ? 'بيتحفظ…' : 'حفظ الدرجة'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
      {note && <div style={{ marginTop: 10, fontSize: 13, color: note.startsWith('اتحفظت') ? '#1f8a55' : '#c02b2b' }}>{note}</div>}
    </section>
  );
}


type RepStudent = { student: string; code: string | null; classroom: string | null; marks: number | null; total: number | null; percentage: number | null; passed: boolean | null; submitted_at: string | null };
type RepQ = { sort: number; text: string; type: string; marks: number; answered: number; correct: number; avg_awarded: number };
type Rep = { exam: { id: string; title: string; total_marks: number }; students: RepStudent[]; questions: RepQ[]; attempts: number };

function Reports({ exams }: { exams: ExamRow[] }) {
  const [examId, setExamId] = useState('');
  const [rep, setRep] = useState<Rep | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  useEffect(() => {
    if (examId) return;
    const withSubs = exams.find((x) => (x.exam_attempts?.[0]?.count ?? 0) > 0);
    const first = withSubs ?? exams[0];
    if (first) setExamId(first.id);
  }, [exams.length]);
  useEffect(() => { void load(); }, [examId]);

  async function load() {
    if (!examId) { setRep(null); return; }
    setBusy(true); setErr('');
    const { data, error } = await supabase.rpc('teacher_exam_report', { p_exam_id: examId });
    if (error) setErr('التقرير مفتحش. جرّب تاني.');
    else setRep(data as unknown as Rep);
    setBusy(false);
  }

  function csv() {
    if (!rep) return;
    const head = ['الطالب', 'الكود', 'الفصل', 'الدرجة', 'من', 'النسبة', 'ناجح'];
    const rows = rep.students.map((s) => [s.student, s.code ?? '', s.classroom ?? '', String(s.marks ?? 0), String(s.total ?? 0), String(s.percentage ?? 0), s.passed ? 'نعم' : 'لا']);
    const text = '\ufeff' + [head, ...rows].map((r) => r.map((v) => '"' + String(v).replace(/"/g, '""') + '"').join(',')).join('\r\n');
    const url = URL.createObjectURL(new Blob([text], { type: 'text/csv;charset=utf-8;' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = 'examhub-' + rep.exam.title + '.csv';
    a.click();
    URL.revokeObjectURL(url);
  }

  const students = rep?.students ?? [];
  const n = students.length;
  const avgPct = n ? Math.round(students.reduce((t, s) => t + Number(s.percentage ?? 0), 0) / n) : 0;
  const passRate = n ? Math.round((students.filter((s) => s.passed).length / n) * 100) : 0;

  const byClass = new Map<string, { n: number; sum: number; pass: number }>();
  for (const s of students) {
    const k = s.classroom ?? 'من غير فصل';
    const cur = byClass.get(k) ?? { n: 0, sum: 0, pass: 0 };
    byClass.set(k, { n: cur.n + 1, sum: cur.sum + Number(s.percentage ?? 0), pass: cur.pass + (s.passed ? 1 : 0) });
  }

  return (
    <section id="reports" className="card" style={{ marginTop: 16, padding: 18 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12, flexWrap: 'wrap' }}>
        <h2 style={{ margin: 0, fontSize: 16 }}>التقارير</h2>
        <span style={{ fontSize: 12.5, color: '#8a90a2' }}>نتائج الامتحان طالب طالب</span>
        <select className="field" style={{ marginInlineStart: 'auto', maxWidth: 260 }} value={examId} onChange={(e) => setExamId(e.target.value)}>
          {exams.map((x) => <option key={x.id} value={x.id}>{x.title}</option>)}
        </select>
        <button type="button" className="btn" style={{ background: '#eef3fe', color: '#2f6fed', height: 40, padding: '0 14px' }} disabled={!rep || n === 0} onClick={csv}>
          تنزيل CSV
        </button>
      </div>

      {err && <div style={{ color: '#c02b2b', fontSize: 13 }}>{err}</div>}
      {busy ? (
        <div style={{ color: '#8a90a2', fontSize: 14, padding: '10px 0' }}>بيتحمّل…</div>
      ) : !rep || n === 0 ? (
        <div style={{ color: '#8a90a2', fontSize: 14, padding: '10px 0' }}>{exams.length === 0 ? 'لسه مفيش امتحانات. اعمل امتحان الأول ونتايج الطلاب هتظهر هنا.' : 'مفيش تسليمات على الامتحان ده لسه.'}</div>
      ) : (
        <div style={{ display: 'grid', gap: 16 }}>
          <div className="stats-grid stats-grid-sm">
            <Stat label="تسليمات" value={n} />
            <Stat label="متوسط النسبة" value={avgPct} />
            <Stat label="نسبة النجاح" value={passRate} />
            <Stat label="أسئلة" value={rep.questions.length} />
          </div>

          <div style={{ overflowX: 'auto' }}>
            <div className="table-scroll">
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13.5 }}>
              <thead>
                <tr style={{ color: '#5b6478', textAlign: 'right' }}>
                  <th style={{ padding: '8px 10px', borderBottom: '1px solid #eef1f6' }}>الطالب</th>
                  <th style={{ padding: '8px 10px', borderBottom: '1px solid #eef1f6' }}>الكود</th>
                  <th style={{ padding: '8px 10px', borderBottom: '1px solid #eef1f6' }}>الفصل</th>
                  <th style={{ padding: '8px 10px', borderBottom: '1px solid #eef1f6' }}>الدرجة</th>
                  <th style={{ padding: '8px 10px', borderBottom: '1px solid #eef1f6' }}>النسبة</th>
                  <th style={{ padding: '8px 10px', borderBottom: '1px solid #eef1f6' }}>الحالة</th>
                </tr>
              </thead>
              <tbody>
                {students.map((s) => (
                  <tr key={(s.code ?? '') + s.student}>
                    <td style={{ padding: '9px 10px', borderBottom: '1px solid #f4f6fa', fontWeight: 600 }}>{s.student}</td>
                    <td style={{ padding: '9px 10px', borderBottom: '1px solid #f4f6fa' }}><span dir="ltr" style={{ fontFamily: 'ui-monospace, monospace', fontSize: 12, letterSpacing: 1, background: '#eef3fe', color: '#2f6fed', padding: '2px 7px', borderRadius: 6 }}>{s.code ?? '—'}</span></td>
                    <td style={{ padding: '9px 10px', borderBottom: '1px solid #f4f6fa', color: '#5b6478' }}>{s.classroom ?? '—'}</td>
                    <td style={{ padding: '9px 10px', borderBottom: '1px solid #f4f6fa' }}>{Number(s.marks ?? 0)} / {Number(s.total ?? 0)}</td>
                    <td style={{ padding: '9px 10px', borderBottom: '1px solid #f4f6fa' }}>{Math.round(Number(s.percentage ?? 0))}%</td>
                    <td style={{ padding: '9px 10px', borderBottom: '1px solid #f4f6fa' }}>
                      <span className="pill" style={{ background: Number(s.percentage ?? 0) >= 50 ? '#e9f7ef' : '#fdecec', color: Number(s.percentage ?? 0) >= 50 ? '#1f8a55' : '#c02b2b' }}>{gradeLabel(s.percentage)}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            </div>
          </div>

          {byClass.size > 0 && (
            <div>
              <h3 style={{ margin: '0 0 8px', fontSize: 14 }}>بالفصل</h3>
              <div style={{ display: 'grid', gap: 8 }}>
                {[...byClass.entries()].map(([k, v]) => (
                  <div key={k} style={{ display: 'flex', gap: 10, alignItems: 'center', border: '1px solid #eef1f6', borderRadius: 10, padding: '10px 12px', fontSize: 13.5 }}>
                    <div style={{ fontWeight: 600 }}>{k}</div>
                    <span style={{ color: '#8a90a2', fontSize: 12.5 }}>{v.n} طالب</span>
                    <span style={{ marginInlineStart: 'auto', color: '#5b6478' }}>متوسط {Math.round(v.sum / Math.max(v.n, 1))}% · نجاح {Math.round((v.pass / Math.max(v.n, 1)) * 100)}%</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div>
            <h3 style={{ margin: '0 0 8px', fontSize: 14 }}>السؤال بالسؤال</h3>
            <div style={{ display: 'grid', gap: 8 }}>
              {rep.questions.map((q) => (
                <div key={q.sort} style={{ border: '1px solid #eef1f6', borderRadius: 10, padding: '10px 12px' }}>
                  <div style={{ display: 'flex', gap: 8, alignItems: 'baseline', flexWrap: 'wrap' }}>
                    <span style={{ fontWeight: 600, fontSize: 13.5 }}>{q.sort}. {q.text}</span>
                    <span style={{ marginInlineStart: 'auto', fontSize: 12.5, color: '#5b6478' }}>{q.answered} إجابة · {q.correct} صح · متوسط {q.avg_awarded} من {q.marks}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

function statusAr(s: string) {
  return ({ draft: 'مسودة', scheduled: 'مجدول', published: 'منشور', active: 'شغال', finished: 'منتهي', archived: 'مؤرشف' } as Record<string, string>)[s] ?? s;
}

function ShareLink() {
  const url = window.location.origin + window.location.pathname;
  const [copied, setCopied] = useState(false);
  return (
    <section className="card" style={{ marginTop: 16, padding: 18 }}>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, marginBottom: 10, flexWrap: 'wrap' }}>
        <h2 style={{ margin: 0, fontSize: 16 }}>لينك الطلاب</h2>
        <span style={{ fontSize: 12.5, color: '#8a90a2' }}>ابعت اللينك ده لطلابك، بيفتح باب الطالب</span>
      </div>
      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
        <input className="field" dir="ltr" readOnly value={url} aria-label="لينك الطلاب"
          onFocus={(e) => e.currentTarget.select()} style={{ flex: '1 1 260px' }} />
        <button type="button" className="btn btn-primary" style={{ height: 42, padding: '0 18px' }}
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(url);
              setCopied(true);
              window.setTimeout(() => setCopied(false), 2000);
            } catch { setCopied(false); }
          }}>
          {copied ? 'اتنسخ' : 'نسخ اللينك'}
        </button>
      </div>
    </section>
  );
}

function AddStudent({ onAdd }: { onAdd: (name: string) => void }) {
  const [value, setValue] = useState('');
  return (
    <form
      onSubmit={(e) => { e.preventDefault(); if (value.trim()) { onAdd(value.trim()); setValue(''); } }}
      style={{ display: 'flex', gap: 8, marginTop: 10 }}
    >
      <input className="field" style={{ height: 36 }} placeholder="اسم الطالب" value={value} onChange={(e) => setValue(e.target.value)} />
      <button className="btn btn-ghost" style={{ height: 36 }}>إضافة</button>
    </form>
  );
}

function AddMany({ onAdd }: { onAdd: (names: string[]) => void }) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState('');
  const names = text.split('\n').map((x) => x.trim()).filter(Boolean);
  const unique = Array.from(new Set(names));
  if (!open) {
    return <button type="button" className="btn btn-ghost" style={{ height: 34, marginTop: 8 }} onClick={() => setOpen(true)}>إضافة دفعة</button>;
  }
  return (
    <div style={{ marginTop: 8, display: 'grid', gap: 8 }}>
      <textarea className="field" style={{ minHeight: 100, paddingTop: 10 }} value={text} onChange={(e) => setText(e.target.value)}
        placeholder={'اسم في كل سطر\nمثال:\nأحمد محمد\nسارة علي'} aria-label="أسماء الطلاب، اسم في كل سطر" />
      <div style={{ fontSize: 12.5, color: '#5b6478' }}>
        {unique.length === 0
          ? 'الصق الأسماء، اسم في كل سطر.'
          : `هيتضاف ${unique.length} طالب${names.length !== unique.length ? ' (بعد شيل المكرر)' : ''}، وكل واحد هياخد كود.`}
      </div>
      <div style={{ display: 'flex', gap: 8 }}>
        <button type="button" className="btn btn-primary" style={{ height: 36 }} disabled={unique.length === 0}
          onClick={() => { onAdd(unique); setText(''); setOpen(false); }}>ضيف {unique.length || ''}</button>
        <button type="button" className="btn btn-ghost" style={{ height: 36 }} onClick={() => { setOpen(false); setText(''); }}>إلغاء</button>
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="card stat-card" style={{ padding: 16 }}>
      <div className="stat-label" style={{ fontSize: 12.5, color: '#8a90a2' }}>{label}</div>
      <div className="stat-value" style={{ fontSize: 26, fontWeight: 700, marginTop: 4 }}>{value}</div>
    </div>
  );
}

