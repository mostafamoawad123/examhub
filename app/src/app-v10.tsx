import { useEffect, useState } from 'react';
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  import.meta.env.VITE_SUPABASE_URL as string,
  import.meta.env.VITE_SUPABASE_ANON_KEY as string,
);

type Me = { id: string; role: 'admin' | 'teacher' | 'student'; name: string; teacher_id: string | null };
type Stage = { id: string; name: string; stage: string | null };
type Classroom = { id: string; name: string; grade_level_id: string | null; subject_id: string | null; classroom_students: { count: number }[] };
type Student = { id: string; name: string; student_profiles: { student_code: string; classroom_id: string | null }[] };
type Subject = { id: string; name: string; grade_level_id: string | null };
type ExamRow = { id: string; title: string; status: string; duration_minutes: number; total_marks: number; starts_at: string | null; ends_at: string | null; exam_questions: { count: number }[]; exam_attempts: { count: number }[] };
type ExamLite = { id: string; title: string; description: string | null; duration_minutes: number; total_marks: number; starts_at: string | null; ends_at: string | null };
type AttemptQ = { id: string; sort_order: number; type: string; text_snapshot: string; options_snapshot: { id: string; text: string }[]; marks: number };

export default function App() {
  const [me, setMe] = useState<Me | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    supabase.auth.getSession().then(async ({ data }) => {
      if (data.session) await loadMe();
      else setLoading(false);
    });
  }, []);

  async function loadMe() {
    const { data: auth } = await supabase.auth.getUser();
    if (!auth.user) { setLoading(false); return; }
    const { data } = await supabase.from('users').select('id, role, name, teacher_id').eq('auth_id', auth.user.id).maybeSingle();
    setMe((data as Me) ?? null);
    setLoading(false);
  }

  if (loading) return <Center>بنجهّز حسابك…</Center>;
  if (!me) return <Login onDone={loadMe} />;
  if (me.role === 'teacher') return <Teacher me={me} onOut={signOut(setMe)} />;
  if (me.role === 'admin') return <Admin me={me} onOut={signOut(setMe)} />;
  return <Student me={me} onOut={signOut(setMe)} />;
}

const signOut = (setMe: (m: Me | null) => void) => async () => {
  await supabase.auth.signOut();
  setMe(null);
};

function Center({ children }: { children: React.ReactNode }) {
  return <div style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', padding: 24 }}><div className="card" style={{ padding: 28, fontSize: 15 }}>{children}</div></div>;
}

function Login({ onDone }: { onDone: () => void }) {
  const [mode, setMode] = useState<'staff' | 'student'>('staff');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submitStaff(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setError('');
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) { setError('الإيميل أو الباسورد مش صح.'); setBusy(false); return; }
    await onDone();
    setBusy(false);
  }

  async function submitStudent(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setError('');
    const clean = code.trim().toUpperCase();
    if (clean.length < 3) { setBusy(false); setError('اكتب كود الطالب.'); return; }

    let { data: session } = await supabase.auth.getSession();
    if (!session.session) {
      const { error: anonErr } = await supabase.auth.signInAnonymously();
      if (anonErr) { setBusy(false); setError('الدخول ماحصلش. جرّب تاني.'); return; }
      ({ data: session } = await supabase.auth.getSession());
    }

    const { error } = await supabase.rpc('student_claim_code', { p_code: clean });
    if (error) {
      await supabase.auth.signOut();
      setBusy(false);
      setError(error.message.includes('not found') ? 'الكود مش موجود. راجع كودك مع المعلم.' : 'الدخول ماحصلش. جرّب تاني.');
      return;
    }
    await onDone();
    setBusy(false);
  }

  return (
    <div style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', padding: 24 }}>
      <div style={{ width: '100%', maxWidth: 400 }}>
        <div style={{ textAlign: 'center', marginBottom: 22 }}>
          <div style={{ fontSize: 30, fontWeight: 700, color: 'var(--color-navy-900)' }}>ExamHub</div>
          <div style={{ color: '#5b6478', marginTop: 6, fontSize: 14 }}>منصة الامتحانات الإلكترونية</div>
        </div>

        <div style={{ display: 'flex', gap: 6, background: '#eef1f6', padding: 4, borderRadius: 10, marginBottom: 12 }}>
          {(['staff', 'student'] as const).map((m) => (
            <button key={m} type="button" onClick={() => { setMode(m); setError(''); }}
              style={{ flex: 1, height: 36, borderRadius: 8, border: 'none', cursor: 'pointer', fontSize: 13.5,
                background: mode === m ? '#fff' : 'transparent', color: mode === m ? 'var(--color-navy-900)' : '#5b6478',
                fontWeight: mode === m ? 600 : 400, boxShadow: mode === m ? '0 1px 2px rgba(16,24,40,.08)' : 'none' }}>
              {m === 'staff' ? 'معلم / مدير' : 'طالب'}
            </button>
          ))}
        </div>

        {mode === 'staff' ? (
          <form onSubmit={submitStaff} className="card" style={{ padding: 24, display: 'grid', gap: 14 }}>
            <div>
              <label className="label">الإيميل</label>
              <input className="field" dir="ltr" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
            </div>
            <div>
              <label className="label">الباسورد</label>
              <input className="field" dir="ltr" type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" />
            </div>
            {error && <div style={{ color: '#c02b2b', fontSize: 13 }}>{error}</div>}
            <button className="btn btn-primary" disabled={busy}>{busy ? 'بيدخل…' : 'دخول'}</button>
          </form>
        ) : (
          <form onSubmit={submitStudent} className="card" style={{ padding: 24, display: 'grid', gap: 14 }}>
            <div>
              <label className="label">كود الطالب</label>
              <input className="field" dir="ltr" value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="A8A0D1" autoCapitalize="characters" />
            </div>
            {error && <div style={{ color: '#c02b2b', fontSize: 13 }}>{error}</div>}
            <button className="btn btn-primary" disabled={busy}>{busy ? 'بيدخل…' : 'دخول'}</button>
            <div style={{ fontSize: 12, color: '#8a90a2', textAlign: 'center' }}>الكود بيجي من معلمك. مفيش إيميل ولا باسورد.</div>
          </form>
        )}

        <div style={{ textAlign: 'center', color: '#8a90a2', fontSize: 12.5, marginTop: 14 }}>
          {mode === 'staff' ? 'المعلم والمدير بالإيميل. الطالب بكوده.' : 'الكود من معلمك. مفيش إيميل مطلوب.'}
        </div>
      </div>
    </div>
  );
}

const SHELL_CSS = '\n:root{--color-navy-900:#172b4d;--color-navy-800:#142b4a;--color-navy-700:#25466f;--color-blue-600:#2563eb;--color-blue-500:#8bb4ff;--color-mist:#f4f7fb;}\nbody{background:#f4f7fb;color:#172b4d;}\n.card{border-color:#d3dfec !important;border-radius:14px !important;}\n.btn-primary{background:#2563eb !important;}\n/* app shell (kit 02): navy sidebar on the right, light content on the left */\n.shell { display: grid; grid-template-columns: minmax(0, 1fr) 260px; min-height: 100vh; }\n.shell-main { padding: 26px 28px 40px; min-width: 0; }\n.side { background: #142b4a; color: #cfe0f5; padding: 20px 16px; display: flex; flex-direction: column; gap: 6px; position: sticky; top: 0; height: 100vh; }\n.side-brand { display: flex; align-items: center; gap: 10px; padding: 4px 8px 18px; }\n.side-brand b { color: #fff; font-size: 19px; letter-spacing: .2px; }\n.side-brand span { color: #8bb4ff; font-size: 11.5px; display: block; }\n.side-user { display: flex; align-items: center; gap: 10px; background: #1b3557; border-radius: 12px; padding: 10px 12px; margin-bottom: 12px; }\n.side-user .dot { width: 8px; height: 8px; border-radius: 999px; background: #16a36a; }\n.side-nav { display: flex; flex-direction: column; gap: 4px; }\n.side-item { display: flex; align-items: center; gap: 10px; padding: 11px 12px; border-radius: 10px; color: #cfe0f5; font-size: 14px; text-decoration: none; }\n.side-item.active { background: #25466f; color: #fff; font-weight: 600; }\n.side-item:hover { background: #1d3a5e; }\n.side-foot { margin-top: auto; }\n.topbar { display: none; }\n\n.class-head { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.class-count { margin-inline-start: auto; }
.exam-row { border: 1px solid #d3dfec; border-radius: 12px; padding: 14px; display: flex; gap: 12px; align-items: center; flex-wrap: wrap; }
.exam-row .btn { margin-inline-start: auto; }
@media (max-width: 640px) {
  .class-head { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 6px 8px; }
  .class-head .class-name { grid-column: 1 / -1; line-height: 1.5; }
  .class-head .pill { justify-self: start; height: auto; padding: 4px 10px; white-space: normal; text-align: center; }
  .class-head .class-count { justify-self: end; align-self: center; margin: 0; }
  .exam-row .btn { width: 100%; margin: 6px 0 0; }
}
@media (max-width: 900px) {\n  .shell { grid-template-columns: minmax(0, 1fr); }\n  .side { display: none; }\n  .side.open { display: flex; position: fixed; inset: 0 0 0 auto; width: 82%; max-width: 320px; z-index: 50; height: 100vh; box-shadow: -12px 0 32px rgba(15,28,58,.28); }\n  .topbar { display: flex; align-items: center; gap: 10px; background: #142b4a; color: #fff; padding: 12px 14px; position: sticky; top: 0; z-index: 40; }\n  .topbar button { background: #1b3557; color: #fff; border: 0; border-radius: 9px; width: 38px; height: 38px; font-size: 18px; }\n  .shell-main { padding: 14px 12px 28px; }\n  .scrim { position: fixed; inset: 0; background: rgba(11,20,38,.45); z-index: 45; }\n}\n';

function Shell({ title, sub, onOut, children }: { title: string; sub: string; onOut: () => void; children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const items = [
    { label: 'الرئيسية', href: '#top' },
    { label: 'الامتحانات', href: '#exams' },
    { label: 'بنك الأسئلة', href: '#bank' },
    { label: 'الطلاب', href: '#students' },
    { label: 'الفصول', href: '#classes' },
    { label: 'النتائج والتقارير', href: '#reports' },
  ];
  const nav = (
    <div className="side-nav">
      {items.map((it, i) => (
        <a key={it.label} className={'side-item' + (i === 0 ? ' active' : '')} href={it.href} onClick={() => setOpen(false)}>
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
          <div style={{ fontWeight: 700 }}>ExamHub</div>
          <div style={{ fontSize: 12, opacity: 0.75, marginInlineStart: 4 }}>{title}</div>
          <button style={{ marginInlineStart: 'auto', width: 'auto', padding: '0 12px' }} onClick={onOut}>خروج</button>
        </div>
        <main className="shell-main">{children}</main>
      </div>
      {open && <div className="scrim" onClick={() => setOpen(false)} />}
      <aside className={'side' + (open ? ' open' : '')}>
        <div className="side-brand">
          <div style={{ width: 34, height: 34, borderRadius: 10, background: '#2563eb', display: 'grid', placeItems: 'center', color: '#fff', fontWeight: 800 }}>E</div>
          <div>
            <b>ExamHub</b>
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
  const [name, setName] = useState('');
  const [stageId, setStageId] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [newCode, setNewCode] = useState<{ name: string; code: string } | null>(null);
  const [exams, setExams] = useState<ExamRow[]>([]);
  const [avg, setAvg] = useState<Record<string, { n: number; sum: number }>>({});
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [subName, setSubName] = useState('');
  const [classSubjectId, setClassSubjectId] = useState('');

  useEffect(() => { void refresh(); }, []);

  async function refresh() {
    const [s, c, users, profs, ex, res, sb] = await Promise.all([
      supabase.from('grade_levels').select('id, name, stage').order('sort_order'),
      supabase.from('classrooms').select('id, name, grade_level_id, subject_id, classroom_students(count)').order('created_at', { ascending: false }),
      supabase.from('users').select('id, name').eq('role', 'student').order('created_at', { ascending: false }),
      supabase.from('student_profiles').select('user_id, student_code, classroom_id'),
      supabase.from('exams').select('id, title, status, duration_minutes, total_marks, starts_at, ends_at, exam_questions(count), exam_attempts(count)').eq('teacher_id', me.id).order('created_at', { ascending: false }),
      supabase.from('exam_results').select('exam_id, percentage').eq('teacher_id', me.id),
      supabase.from('subjects').select('id, name, grade_level_id').order('name'),
    ]);
    setSubjects((sb.data as Subject[]) ?? []);
    setExams((ex.data as unknown as ExamRow[]) ?? []);
    const agg: Record<string, { n: number; sum: number }> = {};
    for (const r of (res.data as { exam_id: string; percentage: number | null }[]) ?? []) {
      const cur = agg[r.exam_id] ?? { n: 0, sum: 0 };
      agg[r.exam_id] = { n: cur.n + 1, sum: cur.sum + Number(r.percentage ?? 0) };
    }
    setAvg(agg);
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
    if (!name.trim()) return;
    setBusy(true); setError('');
    const { error } = await supabase.rpc('teacher_create_classroom', {
      p_name: name.trim(), p_subject_id: classSubjectId || null, p_grade_level_id: stageId || null, p_academic_year: '2026/2027',
    });
    if (error) setError('الفصل ماتعملش. جرّب تاني.');
    else { setName(''); await refresh(); }
    setBusy(false);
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

  const stageName = (id: string | null) => stages.find((s) => s.id === id)?.name ?? '—';

  return (
    <Shell title="لوحة المعلم" sub={me.name} onOut={onOut}>
      <div style={{ marginBottom: 16 }}>
        <h1 style={{ margin: 0, fontSize: 22, fontWeight: 700 }}>لوحة تحكم المعلم</h1>
        <div style={{ fontSize: 13, color: '#718096', marginTop: 4 }}>تابع طلابك وامتحاناتك من مكان واحد</div>
      </div>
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
                  <AddStudent onAdd={(n) => addStudent(c.id, n, c.grade_level_id)} />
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

      <section id="students" className="card" style={{ marginTop: 16, padding: 18 }}>
        <h2 style={{ margin: '0 0 12px', fontSize: 16 }}>الطلاب</h2>
        {students.length === 0 ? (
          <div style={{ color: '#8a90a2', fontSize: 14, padding: '10px 0' }}>لسه مفيش طلاب.</div>
        ) : (
          <div style={{ display: 'grid', gap: 8 }}>
            {students.map((s) => {
              const prof = s.student_profiles?.[0];
              return (
                <div key={s.id} style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', padding: '11px 12px', border: '1px solid #eef1f6', borderRadius: 10 }}>
                  <div style={{ fontWeight: 600, fontSize: 14 }}>{s.name}</div>
                  <span dir="ltr" style={{ fontFamily: 'ui-monospace, monospace', fontSize: 12.5, letterSpacing: 1, background: '#eef3fe', color: '#2f6fed', padding: '3px 8px', borderRadius: 6 }}>
                    {prof?.student_code ?? '—'}
                  </span>
                  <span style={{ fontSize: 12.5, color: '#8a90a2', marginInlineStart: 'auto' }}>
                    {classes.find((c) => c.id === prof?.classroom_id)?.name ?? 'من غير فصل'}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </section>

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

      <ExamBuilder stages={stages} classes={classes} subjects={subjects} onCreated={refresh} />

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
                <div key={x.id} style={{ border: '1px solid #eef1f6', borderRadius: 12, padding: 12, display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                  <div style={{ fontWeight: 600 }}>{x.title}</div>
                  <span className="pill" style={{ background: x.status === 'published' || x.status === 'active' ? '#e9f7ef' : '#f2f4f8', color: x.status === 'published' || x.status === 'active' ? '#1f8a55' : '#5b6478' }}>{statusAr(x.status)}</span>
                  <span style={{ fontSize: 12.5, color: '#8a90a2' }}>{x.exam_questions?.[0]?.count ?? 0} سؤال · {x.duration_minutes} دقيقة · {Number(x.total_marks)} درجة</span>
                  <span style={{ marginInlineStart: 'auto', fontSize: 12.5, color: '#5b6478' }}>
                    {x.exam_attempts?.[0]?.count ?? 0} تسليم{a ? ` · متوسط ${Math.round(a.sum / Math.max(a.n, 1))}%` : ''}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </section>

      <Grading me={me} exams={exams} />

      <Reports exams={exams} />
    </Shell>
  );
}


type BuilderQ = { text: string; type: string; marks: string; options: string[]; correct: number; accepted: string };

const newQuestion = (): BuilderQ => ({ text: '', type: 'mcq', marks: '1', options: ['', '', '', ''], correct: 0, accepted: '' });

function ExamBuilder({ stages, classes, subjects, onCreated }: { stages: Stage[]; classes: Classroom[]; subjects: Subject[]; onCreated: () => Promise<void> }) {
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [stageId, setStageId] = useState('');
  const [roomId, setRoomId] = useState('');
  const [subjectId, setSubjectId] = useState('');
  const [startsAt, setStartsAt] = useState('');
  const [endsAt, setEndsAt] = useState('');
  const [attempts, setAttempts] = useState('1');
  const [duration, setDuration] = useState('45');
  const [pass, setPass] = useState('3');
  const [publish, setPublish] = useState(true);
  const [qs, setQs] = useState<BuilderQ[]>([newQuestion()]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [okMsg, setOkMsg] = useState('');

  const setQ = (i: number, patch: Partial<BuilderQ>) => setQs((cur) => cur.map((q, k) => (k === i ? { ...q, ...patch } : q)));

  async function save() {
    setError(''); setOkMsg('');
    if (!title.trim()) { setError('اكتب عنوان الامتحان.'); return; }
    const valid = qs.filter((q) => q.text.trim());
    if (!valid.length) { setError('ضيف سؤال واحد على الأقل.'); return; }
    for (const q of valid) {
      if (q.type === 'mcq' && q.options.filter((o) => o.trim()).length < 2) { setError('سؤال الاختيار محتاج اختيارين على الأقل.'); return; }
    }
    setBusy(true);
    const payload = valid.map((q) => {
      const base: Record<string, unknown> = { text: q.text.trim(), type: q.type, marks: Number(q.marks) || 1 };
      if (q.type === 'true_false') base.options = [{ text: 'صح', correct: q.correct === 0, order: 1 }, { text: 'خطأ', correct: q.correct === 1, order: 2 }];
      else if (q.type === 'mcq') base.options = q.options.map((t, i) => ({ text: t.trim(), correct: i === q.correct, order: i + 1 })).filter((o) => o.text);
      else if (q.type === 'fill_blank' || q.type === 'short_answer') base.accepted = q.accepted.split(',').map((x) => x.trim()).filter(Boolean);
      return base;
    });
    const { error } = await supabase.rpc('teacher_create_exam', {
      p_title: title.trim(), p_grade_level_id: stageId || null, p_classroom_id: roomId || null,
      p_duration: Number(duration) || 45, p_pass: Number(pass) || 0, p_questions: payload, p_publish: publish,
      p_subject_id: subjectId || null,
      p_starts_at: startsAt ? new Date(startsAt).toISOString() : null,
      p_ends_at: endsAt ? new Date(endsAt).toISOString() : null,
      p_max_attempts: Math.max(1, Number(attempts) || 1),
    });
    setBusy(false);
    if (error) { setError('الامتحان ماتعملش: ' + error.message); return; }
    setOkMsg(publish ? 'الامتحان اتنشر وظهر للطلاب.' : 'الامتحان اتحفظ كمسودة.');
    setTitle(''); setQs([newQuestion()]);
    await onCreated();
  }

  if (!open) {
    return (
      <section className="card" style={{ marginTop: 16, padding: 18, display: 'flex', alignItems: 'center', gap: 12 }}>
        <div>
          <div style={{ fontWeight: 600 }}>امتحان جديد</div>
          <div style={{ fontSize: 12.5, color: '#8a90a2', marginTop: 2 }}>اكتب الأسئلة والاختيارات وانشر — كله من هنا</div>
        </div>
        <button className="btn btn-primary" style={{ marginInlineStart: 'auto', height: 38 }} onClick={() => setOpen(true)}>ابدأ بناء امتحان</button>
      </section>
    );
  }

  return (
    <section className="card" style={{ marginTop: 16, padding: 18 }}>
      <div style={{ display: 'flex', alignItems: 'center', marginBottom: 14 }}>
        <h2 style={{ margin: 0, fontSize: 16 }}>امتحان جديد</h2>
        <button className="btn btn-ghost" style={{ marginInlineStart: 'auto', height: 32 }} onClick={() => setOpen(false)}>إغلاق</button>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12 }}>
        <div>
          <label className="label">عنوان الامتحان</label>
          <input className="field" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="مثال: اختبار الوحدة الثانية" />
        </div>
        <div>
          <label className="label">الصف</label>
          <select className="field" value={stageId} onChange={(e) => setStageId(e.target.value)}>
            <option value="">— بدون —</option>
            {stages.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
          </select>
        </div>
        <div>
          <label className="label">الفصل</label>
          <select className="field" value={roomId} onChange={(e) => setRoomId(e.target.value)}>
            <option value="">— بدون —</option>
            {classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>
        <div>
          <label className="label">المدة (دقيقة)</label>
          <input className="field" dir="ltr" value={duration} onChange={(e) => setDuration(e.target.value)} />
        </div>
        <div>
          <label className="label">درجة النجاح</label>
          <input className="field" dir="ltr" value={pass} onChange={(e) => setPass(e.target.value)} />
        </div>
        <div>
          <label className="label">المادة</label>
          <select className="field" value={subjectId} onChange={(e) => setSubjectId(e.target.value)}>
            <option value="">— بدون —</option>
            {subjects.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
          </select>
        </div>
        <div>
          <label className="label">يبدأ في</label>
          <input className="field" dir="ltr" type="datetime-local" value={startsAt} onChange={(e) => setStartsAt(e.target.value)} />
        </div>
        <div>
          <label className="label">ينتهي في</label>
          <input className="field" dir="ltr" type="datetime-local" value={endsAt} onChange={(e) => setEndsAt(e.target.value)} />
        </div>
        <div>
          <label className="label">عدد المحاولات</label>
          <input className="field" dir="ltr" value={attempts} onChange={(e) => setAttempts(e.target.value)} />
        </div>
      </div>
      <div style={{ fontSize: 12, color: '#8a90a2', marginTop: 8 }}>لو سبت البداية والنهاية فاضيين، الامتحان بيفضل مفتوح. عدد المحاولات بيحدد الطالب يقدر يدخل كام مرة.</div>

      <div style={{ display: 'grid', gap: 12, marginTop: 16 }}>
        {qs.map((q, i) => (
          <div key={i} style={{ border: '1px solid #eef1f6', borderRadius: 12, padding: 14 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
              <span className="pill" style={{ background: '#eef3fe', color: '#2f6fed' }}>سؤال {i + 1}</span>
              <select className="field" style={{ height: 34, width: 150 }} value={q.type} onChange={(e) => setQ(i, { type: e.target.value, correct: 0 })}>
                <option value="mcq">اختيار من متعدد</option>
                <option value="true_false">صح / خطأ</option>
                <option value="fill_blank">أكمل</option>
                <option value="short_answer">إجابة قصيرة</option>
                <option value="essay">مقالي</option>
              </select>
              <input className="field" style={{ height: 34, width: 90 }} dir="ltr" value={q.marks} onChange={(e) => setQ(i, { marks: e.target.value })} />
              <span style={{ fontSize: 12.5, color: '#8a90a2' }}>درجة</span>
              {qs.length > 1 && (
                <button className="btn btn-ghost" style={{ marginInlineStart: 'auto', height: 32 }} onClick={() => setQs((c) => c.filter((_, k) => k !== i))}>حذف</button>
              )}
            </div>

            <textarea className="field" style={{ minHeight: 64, paddingTop: 8 }} placeholder="نص السؤال" value={q.text} onChange={(e) => setQ(i, { text: e.target.value })} />

            {q.type === 'mcq' && (
              <div style={{ display: 'grid', gap: 6, marginTop: 8 }}>
                {q.options.map((o, oi) => (
                  <div key={oi} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <input type="radio" name={'correct-' + i} checked={q.correct === oi} onChange={() => setQ(i, { correct: oi })} />
                    <input className="field" style={{ height: 34 }} placeholder={'اختيار ' + (oi + 1)} value={o} onChange={(e) => setQ(i, { options: q.options.map((x, k) => (k === oi ? e.target.value : x)) })} />
                  </div>
                ))}
                <div style={{ fontSize: 12, color: '#8a90a2' }}>علّم الدايرة على الاختيار الصح.</div>
              </div>
            )}

            {q.type === 'true_false' && (
              <div style={{ display: 'flex', gap: 16, marginTop: 8 }}>
                <label style={{ display: 'flex', gap: 6, alignItems: 'center', fontSize: 14 }}><input type="radio" name={'tf-' + i} checked={q.correct === 0} onChange={() => setQ(i, { correct: 0 })} /> صح</label>
                <label style={{ display: 'flex', gap: 6, alignItems: 'center', fontSize: 14 }}><input type="radio" name={'tf-' + i} checked={q.correct === 1} onChange={() => setQ(i, { correct: 1 })} /> خطأ</label>
              </div>
            )}

            {(q.type === 'fill_blank' || q.type === 'short_answer') && (
              <div style={{ marginTop: 8 }}>
                <label className="label">الإجابات المقبولة (افصل بينها بفاصلة)</label>
                <input className="field" value={q.accepted} onChange={(e) => setQ(i, { accepted: e.target.value })} placeholder="12x^3, 12x³" />
              </div>
            )}
          </div>
        ))}
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginTop: 14 }}>
        <button className="btn btn-ghost" onClick={() => setQs((c) => [...c, newQuestion()])}>+ سؤال</button>
        <label style={{ display: 'flex', gap: 6, alignItems: 'center', fontSize: 14 }}>
          <input type="checkbox" checked={publish} onChange={(e) => setPublish(e.target.checked)} /> انشر فورًا للطلاب
        </label>
        <button className="btn btn-primary" style={{ marginInlineStart: 'auto' }} onClick={() => void save()} disabled={busy}>
          {busy ? 'بيتحفظ…' : publish ? 'إنشاء ونشر' : 'حفظ كمسودة'}
        </button>
      </div>
      {error && <div style={{ color: '#c02b2b', fontSize: 13, marginTop: 10 }}>{error}</div>}
      {okMsg && <div style={{ color: '#1f8a55', fontSize: 13, marginTop: 10 }}>{okMsg}</div>}
    </section>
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
    <section className="card" style={{ marginTop: 16, padding: 18 }}>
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
        <div style={{ color: '#8a90a2', fontSize: 14, padding: '10px 0' }}>مفيش تسليمات على الامتحان ده لسه.</div>
      ) : (
        <div style={{ display: 'grid', gap: 16 }}>
          <div className="stats-grid stats-grid-sm">
            <Stat label="تسليمات" value={n} />
            <Stat label="متوسط النسبة" value={avgPct} />
            <Stat label="نسبة النجاح" value={passRate} />
            <Stat label="أسئلة" value={rep.questions.length} />
          </div>

          <div style={{ overflowX: 'auto' }}>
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
                      <span className="pill" style={{ background: s.passed ? '#e9f7ef' : '#fdecec', color: s.passed ? '#1f8a55' : '#c02b2b' }}>{s.passed ? 'ناجح' : 'محتاج مراجعة'}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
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

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="card stat-card" style={{ padding: 16 }}>
      <div className="stat-label" style={{ fontSize: 12.5, color: '#8a90a2' }}>{label}</div>
      <div className="stat-value" style={{ fontSize: 26, fontWeight: 700, marginTop: 4 }}>{value}</div>
    </div>
  );
}

function Admin({ me, onOut }: { me: Me; onOut: () => void }) {
  const [teachers, setTeachers] = useState<{ id: string; name: string; email: string | null; status: string }[]>([]);
  const [students, setStudents] = useState(0);
  useEffect(() => {
    supabase.from('users').select('id, name, email, status').eq('role', 'teacher').then(({ data }) => setTeachers(data ?? []));
    supabase.from('users').select('id', { count: 'exact', head: true }).eq('role', 'student').then(({ count }) => setStudents(count ?? 0));
  }, []);
  return (
    <Shell title="لوحة المدير" sub={me.name} onOut={onOut}>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 14, marginBottom: 18 }}>
        <Stat label="المعلمون" value={teachers.length} />
        <Stat label="الطلاب" value={students} />
      </div>
      <section className="card" style={{ padding: 18 }}>
        <h2 style={{ margin: '0 0 12px', fontSize: 16 }}>المعلمون</h2>
        {teachers.length === 0 ? <div style={{ color: '#8a90a2', fontSize: 14 }}>مفيش معلمين لسه.</div> : (
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 14 }}>
            <tbody>
              {teachers.map((t) => (
                <tr key={t.id} style={{ borderTop: '1px solid #eef1f6' }}>
                  <td style={{ padding: '9px 0' }}>{t.name}</td>
                  <td dir="ltr" style={{ color: '#5b6478' }}>{t.email}</td>
                  <td style={{ textAlign: 'end' }}><span className="pill" style={{ background: '#eef3fe', color: '#2f6fed' }}>{t.status}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </Shell>
  );
}

function Student({ me, onOut }: { me: Me; onOut: () => void }) {
  const [profile, setProfile] = useState<{ student_code: string; grade_level_id: string | null; classroom_id: string | null } | null>(null);
  const [stage, setStage] = useState('');
  const [room, setRoom] = useState('');
  const [exams, setExams] = useState<ExamLite[]>([]);
  const [attemptId, setAttemptId] = useState<string | null>(null);
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState('');

  useEffect(() => {
    supabase.from('student_profiles').select('student_code, grade_level_id, classroom_id').eq('user_id', me.id).maybeSingle().then(async ({ data }) => {
      setProfile(data ?? null);
      if (data?.grade_level_id) {
        const { data: g } = await supabase.from('grade_levels').select('name').eq('id', data.grade_level_id).maybeSingle();
        setStage(g?.name ?? '');
      }
      if (data?.classroom_id) {
        const { data: c } = await supabase.from('classrooms').select('name').eq('id', data.classroom_id).maybeSingle();
        setRoom(c?.name ?? '');
      }
    });
    void loadExams();
  }, [me.id]);

  async function loadExams() {
    const { data } = await supabase.from('exams')
      .select('id, title, description, duration_minutes, total_marks, starts_at, ends_at')
      .in('status', ['published', 'active']).order('created_at', { ascending: false });
    setExams((data as ExamLite[]) ?? []);
  }

  async function start(exam: ExamLite) {
    setBusy(exam.id); setNotice('');
    const { data, error } = await supabase.rpc('start_attempt', { p_exam_id: exam.id });
    setBusy('');
    if (error) { setNotice(error.message.includes('no attempts') ? 'خلّصت عدد المحاولات المسموح.' : 'الامتحان مش متاح دلوقتي.'); return; }
    setAttemptId(String(data));
  }

  if (attemptId) return <Runner attemptId={attemptId} onFinish={() => { setAttemptId(null); void loadExams(); }} />;

  return (
    <Shell title="منصة الطالب" sub={me.name} onOut={onOut}>
      <div style={{ marginBottom: 16 }}>
        <h1 style={{ margin: 0, fontSize: 22, fontWeight: 700 }}>أهلًا {me.name}</h1>
        <div style={{ fontSize: 13, color: '#718096', marginTop: 4 }}>{stage || 'من غير صف'} · {room || 'من غير فصل'}</div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12, marginBottom: 16 }}>
        <div className="card" style={{ padding: 16 }}>
          <div style={{ fontSize: 12, color: '#718096' }}>امتحانات متاحة</div>
          <div style={{ fontSize: 24, fontWeight: 700, marginTop: 4 }}>{exams.length}</div>
        </div>
        <div className="card" style={{ padding: 16 }}>
          <div style={{ fontSize: 12, color: '#718096' }}>كود الدخول</div>
          <div dir="ltr" style={{ fontSize: 18, fontWeight: 700, marginTop: 6, fontFamily: 'ui-monospace, monospace', letterSpacing: 2, color: '#2563eb' }}>{profile?.student_code ?? '—'}</div>
        </div>
      </div>

      {notice && <div className="card" style={{ marginTop: 14, padding: 14, borderColor: '#f0d3d3', background: '#fdf4f4', color: '#a02b2b', fontSize: 14 }}>{notice}</div>}

      <section className="card" style={{ marginTop: 14, padding: 18 }}>
        <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, marginBottom: 12, flexWrap: 'wrap' }}>
          <h2 style={{ margin: 0, fontSize: 16 }}>امتحاناتي</h2>
          <span style={{ fontSize: 12.5, color: '#718096' }}>ابدأ الامتحان قبل انتهاء النافذة</span>
        </div>
        {exams.length === 0 ? (
          <div style={{ color: '#718096', fontSize: 14, padding: '10px 0' }}>مفيش امتحانات متاحة دلوقتي. هتظهر هنا أول ما المعلم ينشرها.</div>
        ) : (
          <div style={{ display: 'grid', gap: 10 }}>
            {exams.map((x) => (
              <div key={x.id} className="exam-row">
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontWeight: 600 }}>{x.title}</div>
                  <div style={{ fontSize: 12.5, color: '#718096', marginTop: 4 }}>
                    {x.duration_minutes} دقيقة · {Number(x.total_marks)} درجة
                    {x.ends_at ? ' · يقفل ' + new Date(x.ends_at).toLocaleDateString('ar-EG') : ''}
                  </div>
                </div>
                <button className="btn btn-primary" style={{ height: 38, padding: '0 20px' }} onClick={() => void start(x)} disabled={busy === x.id}>
                  {busy === x.id ? 'بيفتح…' : 'ابدأ'}
                </button>
              </div>
            ))}
          </div>
        )}
      </section>
    </Shell>
  );
}

function Runner({ attemptId, onFinish }: { attemptId: string; onFinish: () => void }) {
  const [qs, setQs] = useState<AttemptQ[]>([]);
  const [answers, setAnswers] = useState<Record<string, { option_id?: string; option_ids?: string[]; text?: string }>>({});
  const [idx, setIdx] = useState(0);
  const [left, setLeft] = useState(0);
  const [rev, setRev] = useState(1);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ score: number; out_of: number; percentage: number; passed: boolean; pending_manual?: number } | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    void (async () => {
      const { data: att } = await supabase.from('exam_attempts').select('expires_at').eq('id', attemptId).maybeSingle();
      if (att?.expires_at) setLeft(Math.max(0, Math.floor((new Date(att.expires_at).getTime() - Date.now()) / 1000)));
      const { data } = await supabase.from('attempt_questions')
        .select('id, sort_order, type, text_snapshot, options_snapshot, marks').eq('attempt_id', attemptId).order('sort_order');
      setQs((data as AttemptQ[]) ?? []);
    })();
  }, [attemptId]);

  useEffect(() => {
    if (!qs.length) return;
    const t = setInterval(() => setLeft((v) => (v <= 1 ? 0 : v - 1)), 1000);
    return () => clearInterval(t);
  }, [qs.length]);

  const submit = async () => {
    setBusy(true); setError('');
    const { data, error } = await supabase.rpc('submit_attempt', { p_attempt_id: attemptId });
    setBusy(false);
    if (error) { setError('التسليم ماحصلش. جرّب تاني.'); return; }
    setResult(data as typeof result);
  };

  useEffect(() => {
    if (qs.length && left === 0 && !result && !busy) void submit();
  }, [left, qs.length]);

  const save = async (qid: string, value: { option_id?: string; option_ids?: string[]; text?: string }) => {
    const next = { ...answers, [qid]: value };
    setAnswers(next);
    const r = rev + 1; setRev(r);
    await supabase.rpc('save_answers_bulk', { p_attempt_id: attemptId, p_answers: [{ attempt_question_id: qid, answer: value, revision: r }] });
  };

  if (result) {
    return (
      <Shell title="نتيجة الامتحان" sub="" onOut={onFinish}>
        <div className="card" style={{ padding: 24, textAlign: 'center' }}>
          <div style={{ fontSize: 13, color: '#8a90a2' }}>نتيجتك</div>
          <div style={{ fontSize: 44, fontWeight: 700, margin: '6px 0' }}>{Number(result.percentage).toFixed(0)}%</div>
          <div style={{ color: '#5b6478' }}>{Number(result.score)} من {Number(result.out_of)} درجة</div>
          <div style={{ marginTop: 12 }}>
            <span className="pill" style={{ background: result.passed ? '#e9f7ef' : '#fdf0f0', color: result.passed ? '#1f8a55' : '#a02b2b', fontSize: 13 }}>{result.passed ? 'ناجح' : 'محتاج مراجعة'}</span>
          </div>
          {!!result.pending_manual && <div style={{ marginTop: 12, fontSize: 13, color: '#8a90a2' }}>{result.pending_manual} سؤال مقالي مستني تصحيح المعلم.</div>}
          <button className="btn btn-ghost" style={{ marginTop: 18 }} onClick={onFinish}>رجوع</button>
        </div>
      </Shell>
    );
  }

  const q = qs[idx];
  const mm = String(Math.floor(left / 60)).padStart(2, '0');
  const ss = String(left % 60).padStart(2, '0');

  return (
    <Shell title="امتحان جاري" sub={`${mm}:${ss}`} onOut={onFinish}>
      {!q ? <div className="card" style={{ padding: 20, color: '#8a90a2' }}>بنجهّز الأسئلة…</div> : (
        <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1fr) 200px', gap: 16 }}>
          <section className="card" style={{ padding: 20 }}>
            <div style={{ fontSize: 12.5, color: '#8a90a2' }}>سؤال {idx + 1} من {qs.length} · {Number(q.marks)} درجة</div>
            <div style={{ fontSize: 17, fontWeight: 600, margin: '10px 0 16px', lineHeight: 1.7 }}>{q.text_snapshot}</div>
            {q.type === 'essay' || q.type === 'fill_blank' || q.type === 'short_answer' ? (
              <textarea className="field" style={{ minHeight: q.type === 'essay' ? 140 : 46, paddingTop: 10 }}
                value={answers[q.id]?.text ?? ''} onChange={(e) => void save(q.id, { text: e.target.value })} />
            ) : (
              <div style={{ display: 'grid', gap: 8 }}>
                {(q.options_snapshot ?? []).map((o) => {
                  const picked = q.type === 'multi_answer' ? (answers[q.id]?.option_ids ?? []).includes(o.id) : answers[q.id]?.option_id === o.id;
                  return (
                    <button key={o.id} type="button" onClick={() => {
                      if (q.type === 'multi_answer') {
                        const cur = answers[q.id]?.option_ids ?? [];
                        void save(q.id, { option_ids: picked ? cur.filter((x) => x !== o.id) : [...cur, o.id] });
                      } else void save(q.id, { option_id: o.id });
                    }}
                      style={{ textAlign: 'start', padding: '11px 14px', borderRadius: 10, cursor: 'pointer', fontSize: 15,
                        border: picked ? '1.5px solid var(--color-navy-700)' : '1px solid #e6eaf2',
                        background: picked ? '#eef3fe' : '#fff', color: picked ? 'var(--color-navy-900)' : '#3c4356' }}>
                      {o.text}
                    </button>
                  );
                })}
              </div>
            )}
            {error && <div style={{ color: '#c02b2b', fontSize: 13, marginTop: 10 }}>{error}</div>}
            <div style={{ display: 'flex', gap: 8, marginTop: 18 }}>
              <button className="btn btn-ghost" disabled={idx === 0} onClick={() => setIdx((i) => i - 1)}>السابق</button>
              <button className="btn btn-ghost" disabled={idx >= qs.length - 1} onClick={() => setIdx((i) => i + 1)}>التالي</button>
              <button className="btn btn-primary" style={{ marginInlineStart: 'auto' }} disabled={busy} onClick={() => void submit()}>{busy ? 'بيسلّم…' : 'تسليم'}</button>
            </div>
          </section>
          <aside className="card" style={{ padding: 14, alignSelf: 'start' }}>
            <div style={{ fontSize: 12.5, color: '#8a90a2', marginBottom: 8 }}>الأسئلة</div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 6 }}>
              {qs.map((x, i) => (
                <button key={x.id} onClick={() => setIdx(i)} style={{ height: 30, borderRadius: 8, cursor: 'pointer', fontSize: 12.5,
                  border: i === idx ? '1.5px solid var(--color-navy-700)' : '1px solid #e6eaf2',
                  background: answers[x.id] ? '#eef3fe' : '#fff', color: '#3c4356' }}>{i + 1}</button>
              ))}
            </div>
          </aside>
        </div>
      )}
    </Shell>
  );
}
