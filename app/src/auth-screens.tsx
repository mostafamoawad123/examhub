import { useEffect, useState } from 'react';
import type { SupabaseClient } from '@supabase/supabase-js';

type Props = { sb: SupabaseClient; onDone: () => void; onBack: () => void };

export type SetupState = { configured: boolean; has_token: boolean; teacher_exists: boolean };

const NAVY = '#142b4a';
const BLUE = '#2563eb';
const MUTED = '#5b6478';

function Brand({ small, light, center }: { small?: boolean; light?: boolean; center?: boolean }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 10, justifyContent: center ? 'center' : 'flex-start' }}>
      <div style={{ width: small ? 34 : 40, height: small ? 34 : 40, borderRadius: 11, background: BLUE, display: 'grid', placeItems: 'center' }}>
        <span style={{ width: 15, height: 19, borderRadius: 3, border: '2px solid #fff', display: 'block' }} />
      </div>
      <div style={{ textAlign: 'start' }}>
        <div style={{ fontSize: small ? 18 : 21, fontWeight: 800, color: light ? '#fff' : NAVY, lineHeight: 1.1 }}>ExamHub</div>
        <div style={{ fontSize: 11.5, color: light ? '#8bb4ff' : MUTED }}>منصة امتحانات لمعلّم واحد</div>
      </div>
    </div>
  );
}

export function Landing({ onPick }: { onPick: (d: 'student' | 'teacher') => void }) {
  return (
    <div className="door-wrap">
      <aside className="door-panel">
        <Brand small light />
        <div style={{ margin: 'auto 0' }}>
          <h1 style={{ color: '#fff', fontSize: 27, lineHeight: 1.5, margin: 0, fontWeight: 800 }}>
            امتحن بسهولة، وصحّح بسرعة.
          </h1>
          <p style={{ color: '#a9c2e4', fontSize: 14.5, lineHeight: 1.9, marginTop: 12 }}>
            كل أدوات المعلم في مكان واحد، والطلاب يدخلوا من رابط واحد.
          </p>
          <ul style={{ listStyle: 'none', padding: 0, margin: '26px 0 0', display: 'grid', gap: 14 }}>
            {['أنشئ الامتحان وشاركه في دقايق', 'تصحيح تلقائي للأسئلة الموضوعية ويدوي للمقالي', 'إذن دخول لكل طالب على حدة'].map((t) => (
              <li key={t} style={{ display: 'flex', alignItems: 'center', gap: 10, color: '#cfe0f5', fontSize: 14 }}>
                <span style={{ width: 26, height: 26, borderRadius: 8, background: '#1d3a5e', display: 'grid', placeItems: 'center', color: '#8bb4ff', fontSize: 13 }}>✓</span>
                {t}
              </li>
            ))}
          </ul>
        </div>
        <div style={{ color: '#6f8cb5', fontSize: 11.5 }}>ExamHub — تصميم واجهات</div>
      </aside>

      <main className="door-main">
        <div style={{ width: '100%', maxWidth: 520 }}>
          <h2 style={{ fontSize: 24, fontWeight: 800, color: NAVY, margin: 0 }}>أهلاً بيك في ExamHub</h2>
          <p style={{ color: MUTED, fontSize: 14, marginTop: 8, marginBottom: 22 }}>اختار بابك للدخول.</p>
          <div className="doors">
            {([
              { key: 'student' as const, title: 'أنا طالب', line: 'ادخل امتحانك أو شوف نتيجتك', icon: 'ط' },
              { key: 'teacher' as const, title: 'أنا معلم', line: 'أنشئ امتحانات وتابع طلابك', icon: 'م' },
            ]).map((c) => (
              <button key={c.key} type="button" onClick={() => onPick(c.key)} className="door-card">
                <span style={{ width: 44, height: 44, borderRadius: 12, background: '#eaf1ff', color: BLUE, display: 'grid', placeItems: 'center', fontSize: 18, fontWeight: 700 }}>{c.icon}</span>
                <span style={{ fontSize: 18, fontWeight: 700, color: NAVY }}>{c.title}</span>
                <span style={{ fontSize: 13, color: MUTED }}>{c.line}</span>
                <span style={{ marginTop: 'auto', color: BLUE, fontSize: 13.5, fontWeight: 600 }}>ادخل ←</span>
              </button>
            ))}
          </div>
          <p style={{ textAlign: 'center', color: '#8a90a2', fontSize: 12.5, marginTop: 20 }}>
            الطلاب يدخلوا من الرابط اللي بيبعته المعلم.
          </p>
        </div>
      </main>
    </div>
  );
}

function BackBar({ label, onBack }: { label: string; onBack: () => void }) {
  return (
    <button type="button" onClick={onBack} style={{ background: 'none', border: 0, color: BLUE, fontSize: 14, cursor: 'pointer', padding: '4px 0', marginBottom: 14 }}>
      → {label}
    </button>
  );
}

function Field({ id, label, children, error }: { id: string; label: string; children: React.ReactNode; error?: string }) {
  return (
    <div>
      <label className="label" htmlFor={id}>{label} <span style={{ color: '#d64545' }}>*</span></label>
      {children}
      {error ? <div style={{ color: '#c02b2b', fontSize: 12.5, marginTop: 6 }}>{error}</div> : null}
    </div>
  );
}

function AuthShell({ title, sub, children, onBack }: { title: string; sub: string; children: React.ReactNode; onBack: () => void }) {
  return (
    <div style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', padding: '32px 18px' }}>
      <div style={{ width: '100%', maxWidth: 460 }}>
        <BackBar label="رجوع" onBack={onBack} />
        <Brand small center />
        <div className="card" style={{ padding: 24, marginTop: 18, display: 'grid', gap: 14 }}>
          <div>
            <div style={{ fontSize: 19, fontWeight: 800, color: NAVY }}>{title}</div>
            <div style={{ fontSize: 13.5, color: MUTED, marginTop: 6 }}>{sub}</div>
          </div>
          {children}
        </div>
      </div>
    </div>
  );
}

type Stage = { id: string; name: string };

export function StudentAuth({ sb, onDone, onBack }: Props) {
  const [mode, setMode] = useState<'login' | 'signup' | 'code'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [stageId, setStageId] = useState('');
  const [stages, setStages] = useState<Stage[]>([]);
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    sb.from('grade_levels').select('id, name').order('sort_order').then(({ data }) => setStages((data as Stage[]) ?? []));
  }, [sb]);

  async function login(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setError('');
    const { error } = await sb.auth.signInWithPassword({ email: email.trim(), password });
    if (error) { setBusy(false); setError('الإيميل أو كلمة السر مش صح.'); return; }
    await onDone(); setBusy(false);
  }

  async function signup(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setError('');
    if (!name.trim()) { setBusy(false); setError('اكتب اسمك.'); return; }
    if (!email.includes('@')) { setBusy(false); setError('اكتب إيميل صح.'); return; }
    if (password.length < 8) { setBusy(false); setError('كلمة السر لازم 8 حروف على الأقل.'); return; }
    const { data, error: signErr } = await sb.auth.signUp({ email: email.trim(), password });
    if (signErr) { setBusy(false); setError(signErr.message.includes('registered') ? 'الإيميل ده متسجل قبل كده.' : 'التسجيل ماحصلش. جرّب تاني.'); return; }
    if (!data.session) { setBusy(false); setError('التسجيل محتاج تأكيد الإيميل، وده مش متظبط. جرّب تاني بعد شوية.'); return; }
    const { error: regErr } = await sb.rpc('student_register', { p_name: name.trim(), p_grade_level_id: stageId || null });
    if (regErr) { setBusy(false); setError('التسجيل ماحصلش. جرّب تاني.'); return; }
    await onDone(); setBusy(false);
  }

  async function claim(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setError('');
    const clean = code.trim().toUpperCase();
    if (clean.length < 3) { setBusy(false); setError('اكتب الكود.'); return; }
    let { data: session } = await sb.auth.getSession();
    if (!session.session) {
      const { error: anonErr } = await sb.auth.signInAnonymously();
      if (anonErr) { setBusy(false); setError('الدخول ماحصلش. جرّب تاني.'); return; }
      ({ data: session } = await sb.auth.getSession());
    }
    const { error } = await sb.rpc('student_claim_code', { p_code: clean });
    if (error) { await sb.auth.signOut(); setBusy(false); setError('الكود مش موجود. راجع كودك مع معلمك.'); return; }
    await onDone(); setBusy(false);
  }

  return (
    <AuthShell title="دخول الطالب" sub="ادخل بحسابك، أو اعمل حساب جديد وتستنى إذن معلمك." onBack={onBack}>
      <div style={{ display: 'flex', gap: 6, background: '#eef1f6', padding: 4, borderRadius: 10 }}>
        {([['login', 'دخول'], ['signup', 'حساب جديد'], ['code', 'عندي كود']] as const).map(([k, l]) => (
          <button key={k} type="button" onClick={() => { setMode(k); setError(''); }}
            style={{ flex: 1, height: 40, borderRadius: 8, border: 0, cursor: 'pointer', fontSize: 14, background: mode === k ? '#fff' : 'transparent', color: mode === k ? NAVY : MUTED, fontWeight: mode === k ? 700 : 400 }}>
            {l}
          </button>
        ))}
      </div>

      {mode === 'login' && (
        <form onSubmit={login} style={{ display: 'grid', gap: 14 }}>
          <Field id="s-email" label="البريد الإلكتروني">
            <input id="s-email" className="field" dir="ltr" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
          </Field>
          <Field id="s-pass" label="كلمة السر">
            <input id="s-pass" className="field" dir="ltr" type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" />
          </Field>
          {error && <div style={{ color: '#c02b2b', fontSize: 13 }}>{error}</div>}
          <button className="btn btn-primary" disabled={busy}>{busy ? 'بيدخل…' : 'دخول'}</button>
        </form>
      )}

      {mode === 'signup' && (
        <form onSubmit={signup} style={{ display: 'grid', gap: 14 }}>
          <Field id="s-name" label="الاسم الكامل">
            <input id="s-name" className="field" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" />
          </Field>
          <Field id="s-mail2" label="البريد الإلكتروني">
            <input id="s-mail2" className="field" dir="ltr" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
          </Field>
          <Field id="s-stage" label="الصف الدراسي">
            <select id="s-stage" className="field" value={stageId} onChange={(e) => setStageId(e.target.value)}>
              <option value="">اختار الصف</option>
              {stages.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </Field>
          <Field id="s-pass2" label="كلمة السر">
            <input id="s-pass2" className="field" dir="ltr" type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" />
          </Field>
          {error && <div style={{ color: '#c02b2b', fontSize: 13 }}>{error}</div>}
          <button className="btn btn-primary" disabled={busy}>{busy ? 'بيسجّل…' : 'اعمل حساب'}</button>
          <div style={{ fontSize: 12.5, color: MUTED, lineHeight: 1.8 }}>بعد التسجيل، معلمك بيديك إذن الدخول للامتحانات.</div>
        </form>
      )}

      {mode === 'code' && (
        <form onSubmit={claim} style={{ display: 'grid', gap: 14 }}>
          <Field id="s-code" label="كود الطالب">
            <input id="s-code" className="field" dir="ltr" value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="مثال: TEST01" autoCapitalize="characters" />
          </Field>
          {error && <div style={{ color: '#c02b2b', fontSize: 13 }}>{error}</div>}
          <button className="btn btn-primary" disabled={busy}>{busy ? 'بيدخل…' : 'دخول'}</button>
        </form>
      )}
    </AuthShell>
  );
}

export function TeacherSignIn({ sb, onDone, onBack }: Props) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setError('');
    const { error } = await sb.auth.signInWithPassword({ email: email.trim(), password });
    if (error) { setBusy(false); setError('الإيميل أو كلمة السر مش صح.'); return; }
    await onDone(); setBusy(false);
  }

  return (
    <AuthShell title="دخول المعلم" sub="دي مساحة المعلم. الطلاب بيدخلوا من باب الطالب." onBack={onBack}>
      <form onSubmit={submit} style={{ display: 'grid', gap: 14 }}>
        <Field id="t-email" label="البريد الإلكتروني">
          <input id="t-email" className="field" dir="ltr" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
        </Field>
        <Field id="t-pass" label="كلمة السر">
          <input id="t-pass" className="field" dir="ltr" type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" />
        </Field>
        {error && <div style={{ color: '#c02b2b', fontSize: 13 }}>{error}</div>}
        <button className="btn btn-primary" disabled={busy}>{busy ? 'بيدخل…' : 'دخول'}</button>
      </form>
    </AuthShell>
  );
}

export function TeacherSetup({ sb, token, onDone, onBack }: Props & { token: string }) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setError('');
    if (!name.trim()) { setBusy(false); setError('اكتب اسمك.'); return; }
    if (!email.includes('@')) { setBusy(false); setError('اكتب إيميل صح.'); return; }
    if (password.length < 8) { setBusy(false); setError('كلمة السر لازم 8 حروف على الأقل.'); return; }
    const { data, error: signErr } = await sb.auth.signUp({ email: email.trim(), password });
    if (signErr) { setBusy(false); setError('التسجيل ماحصلش. جرّب تاني.'); return; }
    if (!data.session) { setBusy(false); setError('التسجيل محتاج تأكيد الإيميل، وده مش متظبط.'); return; }
    const { error: claimErr } = await sb.rpc('teacher_claim', { p_token: token, p_name: name.trim() });
    if (claimErr) {
      await sb.auth.signOut();
      setBusy(false);
      setError(claimErr.message.includes('already_claimed') ? 'اللينك ده اتستخدم قبل كده.' : 'لينك الإعداد مش صح.');
      return;
    }
    await onDone(); setBusy(false);
  }

  return (
    <AuthShell title="إعداد حساب المعلم" sub="ده اللينك اللي بيفتح حساب المعلم مرة واحدة. بعد كده بيتقفل." onBack={onBack}>
      <form onSubmit={submit} style={{ display: 'grid', gap: 14 }}>
        <Field id="t-name" label="اسمك">
          <input id="t-name" className="field" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" />
        </Field>
        <Field id="t-mail" label="البريد الإلكتروني">
          <input id="t-mail" className="field" dir="ltr" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
        </Field>
        <Field id="t-pass2" label="كلمة السر">
          <input id="t-pass2" className="field" dir="ltr" type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" />
        </Field>
        {error && <div style={{ color: '#c02b2b', fontSize: 13 }}>{error}</div>}
        <button className="btn btn-primary" disabled={busy}>{busy ? 'بيفعّل…' : 'فعّل حساب المعلم'}</button>
      </form>
    </AuthShell>
  );
}

export function TeacherClaimed({ onBack }: { onBack: () => void }) {
  return (
    <AuthShell title="حساب المعلم متفعّل" sub="الحساب اتحجز خلاص، ومش ممكن حد تاني يفتح حساب معلم." onBack={onBack}>
      <div style={{ fontSize: 13.5, color: MUTED, lineHeight: 1.9 }}>
        لو انت صاحب الحساب، ادخل من صفحة دخول المعلم. لو محتاج تفعيل حساب جديد، تواصل مع اللي بعتلك اللينك.
      </div>
      <button className="btn btn-primary" onClick={onBack}>رجوع لدخول المعلم</button>
    </AuthShell>
  );
}

export function StudentWaiting({ onOut }: { onOut: () => void }) {
  return (
    <div style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', padding: '32px 18px' }}>
      <div className="card" style={{ padding: 26, maxWidth: 460, textAlign: 'center' }}>
        <div style={{ width: 52, height: 52, borderRadius: 14, background: '#eef4ff', color: BLUE, display: 'grid', placeItems: 'center', margin: '0 auto 14px', fontSize: 22 }}>⏳</div>
        <div style={{ fontSize: 19, fontWeight: 800, color: NAVY }}>حسابك جاهز، مستني إذن المعلم</div>
        <div style={{ fontSize: 14, color: MUTED, lineHeight: 1.9, marginTop: 10 }}>
          معلمك لازم يسمح لك تدخل الامتحان. أول ما يديك الإذن، الامتحان هيظهر هنا.
        </div>
        <button className="btn btn-ghost" style={{ marginTop: 18 }} onClick={onOut}>خروج</button>
      </div>
    </div>
  );
}
