import { useEffect, useState } from 'react';
import type { SupabaseClient } from '@supabase/supabase-js';
import logoUrl from './assets/logo.jpg';

type Props = { sb: SupabaseClient; onDone: () => void; onBack: () => void };

export type SetupState = { configured: boolean; has_token: boolean; teacher_exists: boolean };

const NAVY = '#142b4a';
const BLUE = '#2563eb';
const MUTED = '#5b6478';

function Brand({ small, light, center, stacked }: { small?: boolean; light?: boolean; center?: boolean; stacked?: boolean }) {
  const size = stacked ? 78 : small ? 36 : 42;
  if (stacked) {
    return (
      <div style={{ display: 'grid', justifyItems: 'center', gap: 10, textAlign: 'center' }}>
        <span style={{ width: size, height: size, borderRadius: '50%', overflow: 'hidden', background: '#fff', display: 'block', boxShadow: '0 8px 22px rgba(10, 24, 45, .20)' }}>
          <img src={logoUrl} alt="سنتر التميز التعليمي" width={size} height={size} style={{ display: 'block', width: '100%', height: '100%', objectFit: 'cover' }} />
        </span>
        <div>
          <div style={{ fontSize: 22, fontWeight: 800, color: light ? '#fff' : NAVY, lineHeight: 1.2 }}>سنتر التميز</div>
          <div style={{ fontSize: 12.5, color: light ? '#8bb4ff' : MUTED, marginTop: 4 }}>منصة امتحانات لمعلّم واحد</div>
        </div>
      </div>
    );
  }
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 10, justifyContent: center ? 'center' : 'flex-start' }}>
      <span style={{ width: small ? 36 : 42, height: small ? 36 : 42, borderRadius: '50%', overflow: 'hidden', background: '#fff', display: 'block', boxShadow: '0 2px 8px rgba(10, 24, 45, .18)' }}>
        <img src={logoUrl} alt="" width={small ? 36 : 42} height={small ? 36 : 42} style={{ display: 'block', width: '100%', height: '100%', objectFit: 'cover' }} />
      </span>
      <div style={{ textAlign: 'start' }}>
        <div style={{ fontSize: small ? 18 : 21, fontWeight: 800, color: light ? '#fff' : NAVY, lineHeight: 1.1 }}>سنتر التميز</div>
        <div style={{ fontSize: 11.5, color: light ? '#8bb4ff' : MUTED }}>منصة امتحانات لمعلّم واحد</div>
      </div>
    </div>
  );
}

export function Landing({ onPick }: { onPick: (d: 'student' | 'teacher') => void }) {
  return (
    <div className="landing-shell">
      <header className="landing-logo">
        <div className="landing-logo-frame">
          <img src={logoUrl} alt="سنتر التميز التعليمي — مع مستر علي" width={128} height={128} />
        </div>
      </header>
      <div className="door-wrap">
      <aside className="door-panel">
        <Brand small light />
        <div style={{ margin: 'auto 0' }}>
          <h1 style={{ color: '#fff', fontSize: 'clamp(27px, 2.1vw, 40px)', lineHeight: 1.5, margin: 0, fontWeight: 800 }}>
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
      </aside>

      <main className="door-main">
        <div style={{ width: '100%', maxWidth: 720 }}>
          <h2 style={{ fontSize: 'clamp(24px, 1.7vw, 32px)', fontWeight: 800, color: NAVY, margin: 0 }}>أهلاً بيك في سنتر التميز</h2>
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
    </div>
  );
}

function BackBar({ label, onBack, light }: { label: string; onBack: () => void; light?: boolean }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'flex-start', marginBottom: 12 }}>
      <button type="button" onClick={onBack} className={light ? 'back-pill back-pill-light' : 'back-pill'}>
        <span aria-hidden="true" style={{ fontSize: 15, lineHeight: 1 }}>→</span>
        {label}
      </button>
    </div>
  );
}

function Field({ id, label, children, error, required = true }: { id: string; label: string; children: React.ReactNode; error?: string; required?: boolean }) {
  return (
    <div>
      <label className="label" htmlFor={id}>{label} {required ? <span style={{ color: '#d64545' }}>*</span> : null}</label>
      {children}
      {error ? <div style={{ color: '#c02b2b', fontSize: 12.5, marginTop: 6 }}>{error}</div> : null}
    </div>
  );
}

function AuthShell({ title, sub, children, onBack, tone }: { title: string; sub: string; children: React.ReactNode; onBack: () => void; tone?: 'student' }) {
  const light = tone === 'student';
  return (
    <div className={light ? 'door-student' : undefined} style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', padding: '22px 18px' }}>
      <div style={{ width: '100%', maxWidth: 460 }}>
        <BackBar label="رجوع" onBack={onBack} light={light} />
        <Brand stacked center light={light} />
        <div className="card" style={{ padding: 24, marginTop: 16, display: 'grid', gap: 14 }}>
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

/**
 * Password recovery without a mail server: the form that used to sit here sent a
 * Supabase reset email into nothing. It is replaced by what actually works, and
 * by an honest statement that email is not set up on this site.
 */
function ResetForm({ onBack }: { onBack: () => void }) {
  return (
    <div style={{ display: 'grid', gap: 14 }}>
      <div style={{ background: '#fff8ea', border: '1px solid #f0d9a8', borderRadius: 10, padding: '12px 14px', fontSize: 13.5, color: '#8a5a00', lineHeight: 1.95 }}>
        تغيير كلمة السر بالإيميل <b>مش مفعّل</b> على الموقع ده، لأن مفيش خدمة إيميل متوصّلة. أي طلب يتعمل من هنا مش هيوصلك.
      </div>
      <div style={{ fontSize: 13.5, color: MUTED, lineHeight: 1.95 }}>
        <b style={{ color: NAVY }}>لو انت داخل على حسابك من جهازك:</b> افتح «كلمة السر» من القائمة الجانبية وغيّرها من هناك. ده شغال من غير إيميل.
      </div>
      <div style={{ fontSize: 13.5, color: MUTED, lineHeight: 1.95 }}>
        <b style={{ color: NAVY }}>لو مش قادر تدخل خالص:</b> كلّم مسؤول المنصة وهو يغيّرها لك من لوحة الإدارة.
      </div>
      <button type="button" className="btn btn-primary" onClick={onBack}>رجوع للدخول</button>
    </div>
  );
}

/**
 * Change password while signed in. Works with no mail server: the current
 * password is re-checked against Supabase Auth first, then the new one is set.
 */
export function ChangePassword({ sb }: { sb: SupabaseClient }) {
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [again, setAgain] = useState('');
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    void sb.auth.getUser().then(({ data }) => setEmail(data.user?.email ?? ''));
  }, [sb]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(''); setNote('');
    if (!current) { setError('اكتب كلمة السر الحالية.'); return; }
    if (next.length < 8) { setError('كلمة السر الجديدة لازم 8 حروف على الأقل.'); return; }
    if (next !== again) { setError('كلمة السر الجديدة وتأكيدها مش زي بعض.'); return; }
    if (next === current) { setError('كلمة السر الجديدة لازم تكون مختلفة عن الحالية.'); return; }
    if (!email) { setError('مش قادر أقرا إيميل حسابك. اعمل تحديث للصفحة وجرّب تاني.'); return; }
    setBusy(true);
    const { error: reErr } = await sb.auth.signInWithPassword({ email, password: current });
    if (reErr) { setBusy(false); setError('كلمة السر الحالية مش صح.'); return; }
    const { error: upErr } = await sb.auth.updateUser({ password: next });
    setBusy(false);
    if (upErr) { setError('كلمة السر ماتغيرتش: ' + upErr.message); return; }
    setCurrent(''); setNext(''); setAgain('');
    setNote('كلمة السر اتغيرت. استخدم الجديدة في الدخول من المرة الجاية.');
  }

  return (
    <form noValidate onSubmit={submit} style={{ display: 'grid', gap: 12, maxWidth: 460 }}>
      <Field id="p-cur" label="كلمة السر الحالية">
        <input id="p-cur" className="field" dir="ltr" type="password" value={current} onChange={(e) => setCurrent(e.target.value)} autoComplete="current-password" />
      </Field>
      <Field id="p-new" label="كلمة السر الجديدة">
        <input id="p-new" className="field" dir="ltr" type="password" value={next} onChange={(e) => setNext(e.target.value)} autoComplete="new-password" />
      </Field>
      <Field id="p-again" label="تأكيد كلمة السر الجديدة">
        <input id="p-again" className="field" dir="ltr" type="password" value={again} onChange={(e) => setAgain(e.target.value)} autoComplete="new-password" />
      </Field>
      {error && <div style={{ color: '#c02b2b', fontSize: 13 }}>{error}</div>}
      {note && (
        <div style={{ background: '#f2fbf6', border: '1px solid #b9e0cd', borderRadius: 10, padding: '10px 12px', fontSize: 13, color: '#1f8a55', lineHeight: 1.9 }}>{note}</div>
      )}
      <button className="btn btn-primary" style={{ justifySelf: 'start', padding: '0 20px' }} disabled={busy}>{busy ? 'بيتغير…' : 'غيّر كلمة السر'}</button>
    </form>
  );
}

type Stage = { id: string; name: string };

export function StudentAuth({ sb, onDone, onBack }: Props) {
  const [mode, setMode] = useState<'login' | 'signup' | 'code' | 'reset'>('code');
  const [confirmTo, setConfirmTo] = useState<string | null>(null);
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
    if (!email.includes('@') || !email.includes('.')) { setBusy(false); setError('اكتب إيميل صح، زي name@example.com.'); return; }
    if (!password) { setBusy(false); setError('اكتب كلمة السر.'); return; }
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
    if (signErr) {
      setBusy(false);
      const m = signErr.message.toLowerCase();
      setError(
        m.includes('registered') || m.includes('already')
          ? 'الإيميل ده متسجل قبل كده.'
          : m.includes('rate limit')
            ? 'إرسال إيميلات التأكيد واقف دلوقتي. جرّب بعد شوية أو كلّم معلمك.'
            : 'التسجيل ماحصلش. جرّب تاني.',
      );
      return;
    }
    // keep the signup details so the account can be finished after the student confirms the email
    try { localStorage.setItem('ehs.pendingSignup', JSON.stringify({ name: name.trim(), gradeId: stageId || null })); } catch { /* storage full or blocked */ }
    if (!data.session) { setBusy(false); setConfirmTo(email.trim()); return; }
    const { error: regErr } = await sb.rpc('student_register', { p_name: name.trim(), p_grade_level_id: stageId || null });
    if (regErr) { setBusy(false); setError('التسجيل ماحصلش. جرّب تاني.'); return; }
    try { localStorage.removeItem('ehs.pendingSignup'); } catch { /* ignore */ }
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

  if (confirmTo) {
    return (
      <AuthShell title="فعّل حسابك" sub="خطوة واحدة فاضلة قبل ما تدخل" onBack={onBack}>
        <div style={{ fontSize: 13.5, color: MUTED, lineHeight: 1.9 }}>
          بعتنالك لينك تأكيد على <bdi dir="ltr">{confirmTo}</bdi>. افتح اللينك من الإيميل، وبعدها ادخل بحسابك وهتلاقي حسابك جاهز.
        </div>
        <div style={{ fontSize: 12.5, color: MUTED, lineHeight: 1.8 }}>
          مش لاقي الإيميل؟ بص في السبام، أو استنى شوية وجرّب تاني.
        </div>
        <button className="btn btn-primary" onClick={() => { setConfirmTo(null); setMode('login'); setPassword(''); }}>رجعت — دخول</button>
      </AuthShell>
    );
  }

  if (mode === 'reset') {
    return (
      <AuthShell title="نسيت الكود أو كلمة السر" sub="الطلاب بيدخلوا بالكود، والموقع مش بيبعت إيميلات." onBack={onBack}>
        <div style={{ display: 'grid', gap: 14 }}>
          <div style={{ background: '#fff8ea', border: '1px solid #f0d9a8', borderRadius: 10, padding: '12px 14px', fontSize: 13.5, color: '#8a5a00', lineHeight: 1.95 }}>
            مفيش استرجاع تلقائي هنا، لأن الموقع مش بيبعت إيميلات دلوقتي.
          </div>
          <div style={{ fontSize: 13.5, color: MUTED, lineHeight: 1.95 }}>
            لو الكود ضاع منك: اطلبه من معلمك، هو شايفه في قايمة الطلاب عنده.
          </div>
          <button type="button" className="btn btn-primary" onClick={onBack}>رجوع</button>
        </div>
      </AuthShell>
    );
  }

  return (
    <AuthShell title="دخول الطالب" sub="اكتب الكود اللي معلمك بيديهولك." onBack={onBack} tone="student">
      {mode === 'login' && (
        <form noValidate onSubmit={login} style={{ display: 'grid', gap: 14 }}>
          <Field id="s-email" label="البريد الإلكتروني">
            <input id="s-email" className="field" dir="ltr" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
          </Field>
          <Field id="s-pass" label="كلمة السر">
            <input id="s-pass" className="field" dir="ltr" type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" />
          </Field>
          {error && <div style={{ color: '#c02b2b', fontSize: 13 }}>{error}</div>}
          <button className="btn btn-primary" disabled={busy}>{busy ? 'بيدخل…' : 'دخول'}</button>
          <button type="button" onClick={() => { setError(''); setMode('reset'); }}
            style={{ background: 'none', border: 0, color: BLUE, fontSize: 13, cursor: 'pointer', padding: 0 }}>
            نسيت كلمة السر؟
          </button>
        </form>
      )}

      {mode === 'signup' && (
        <form noValidate onSubmit={signup} style={{ display: 'grid', gap: 14 }}>
          <Field id="s-name" label="الاسم الكامل">
            <input id="s-name" className="field" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" />
          </Field>
          <Field id="s-mail2" label="البريد الإلكتروني">
            <input id="s-mail2" className="field" dir="ltr" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
          </Field>
          <Field id="s-stage" label="الصف الدراسي" required={stages.length > 0}>
            <select id="s-stage" className="field" value={stageId} onChange={(e) => setStageId(e.target.value)} disabled={stages.length === 0}>
              <option value="">{stages.length ? 'اختار الصف' : 'مش متاح دلوقتي'}</option>
              {stages.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
            {stages.length === 0 ? (
              <div style={{ fontSize: 12, color: MUTED, marginTop: 6, lineHeight: 1.8 }}>
                قائمة الصفوف مش متاحة دلوقتي. تقدر تسجل وتحدد صفك مع معلمك بعدين.
              </div>
            ) : null}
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
        <form noValidate onSubmit={claim} style={{ display: 'grid', gap: 14 }}>
          <Field id="s-code" label="كود الطالب">
            <input id="s-code" className="field code-field" dir="ltr" value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="مثال: AA7E57" autoCapitalize="characters" />
          </Field>
          <div style={{ fontSize: 12.5, color: MUTED, lineHeight: 1.8 }}>مفيش كود؟ اطلبه من معلمك، هو اللي بيعملهولك.</div>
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
  const [reset, setReset] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setError('');
    if (!email.includes('@') || !email.includes('.')) { setBusy(false); setError('اكتب إيميل صح، زي name@example.com.'); return; }
    const { error } = await sb.auth.signInWithPassword({ email: email.trim(), password });
    if (error) { setBusy(false); setError('الإيميل أو كلمة السر مش صح.'); return; }
    await onDone(); setBusy(false);
  }

  if (reset) {
    return (
      <AuthShell title="نسيت كلمة السر" sub="الإيميل مش مفعّل على الموقع ده — والبديل مكتوب تحت." onBack={onBack}>
        <ResetForm onBack={() => setReset(false)} />
      </AuthShell>
    );
  }

  return (
    <AuthShell title="دخول المعلم" sub="دي مساحة المعلم. الطلاب بيدخلوا من باب الطالب." onBack={onBack}>
      <form noValidate onSubmit={submit} style={{ display: 'grid', gap: 14 }}>
        <Field id="t-email" label="البريد الإلكتروني">
          <input id="t-email" className="field" dir="ltr" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
        </Field>
        <Field id="t-pass" label="كلمة السر">
          <input id="t-pass" className="field" dir="ltr" type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" />
        </Field>
        {error && <div style={{ color: '#c02b2b', fontSize: 13 }}>{error}</div>}
        <button className="btn btn-primary" disabled={busy}>{busy ? 'بيدخل…' : 'دخول'}</button>
        <button type="button" onClick={() => { setError(''); setReset(true); }}
          style={{ background: 'none', border: 0, color: BLUE, fontSize: 13, cursor: 'pointer', padding: 0 }}>
          نسيت كلمة السر؟
        </button>
      </form>
    </AuthShell>
  );
}

export function TeacherSetup({ sb, token, onDone, onBack }: Props & { token: string }) {
  const [mode, setMode] = useState<'create' | 'signin'>('create');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);

  /** The setup link is spent only here, and only when the claim succeeds. */
  async function claim(): Promise<boolean> {
    const { error: claimErr } = await sb.rpc('teacher_claim', { p_token: token, p_name: name.trim() });
    if (claimErr) {
      // the session and the link both stay as they are, so a second try is possible
      setError(claimErr.message.includes('already_claimed') ? 'اللينك ده اتستخدم قبل كده.' : 'لينك الإعداد مش صح.');
      return false;
    }
    return true;
  }

  function valid(): boolean {
    if (!name.trim()) { setError('اكتب اسمك.'); return false; }
    if (!email.includes('@')) { setError('اكتب إيميل صح.'); return false; }
    if (password.length < 8) { setError('كلمة السر لازم 8 حروف على الأقل.'); return false; }
    return true;
  }

  function toSignIn(message: string) {
    setMode('signin');
    setPassword('');
    setNote('');
    setError(message);
  }

  async function create(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setError(''); setNote('');
    if (!valid()) { setBusy(false); return; }
    const { data, error: signErr } = await sb.auth.signUp({ email: email.trim(), password });
    if (signErr) {
      setBusy(false);
      const m = signErr.message.toLowerCase();
      if (m.includes('registered') || m.includes('already')) {
        toSignIn('الإيميل ده عنده حساب بالفعل. ادخل بكلمة السر بتاعته وهنكمّل تفعيل حساب المعلم.');
        return;
      }
      setError('التسجيل ماحصلش. جرّب تاني.');
      return;
    }
    if (!data.session) {
      // confirmation is on: the link stays valid, and the account finishes on the next sign-in
      setBusy(false);
      setNote('بعتنالك لينك تأكيد على ' + email.trim() + '. افتح اللينك وبعدها ادخل من هنا بكلمة السر، وهنكمّل التفعيل.');
      setMode('signin');
      setPassword('');
      return;
    }
    const ok = await claim();
    setBusy(false);
    if (ok) await onDone();
  }

  async function signin(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setError(''); setNote('');
    if (!valid()) { setBusy(false); return; }
    if (!email.includes('@') || !email.includes('.')) { setBusy(false); setError('اكتب إيميل صح، زي name@example.com.'); return; }
    if (!password) { setBusy(false); setError('اكتب كلمة السر.'); return; }
    const { error: signErr } = await sb.auth.signInWithPassword({ email: email.trim(), password });
    if (signErr) {
      setBusy(false);
      setError('الإيميل أو كلمة السر مش صح.');
      return;
    }
    // signed in with an account that already existed: finish activation with the same single-use link
    const ok = await claim();
    setBusy(false);
    if (ok) await onDone();
  }

  const creating = mode === 'create';

  return (
    <AuthShell
      title={creating ? 'إعداد حساب المعلم' : 'تفعيل حساب المعلم'}
      sub={creating ? 'ده اللينك اللي بيفتح حساب المعلم مرة واحدة. بعد كده بيتقفل.' : 'ادخل بالحساب اللي عنده الإيميل ده، وهنكمّل التفعيل باللينك.'}
      onBack={onBack}
    >
      <form noValidate onSubmit={creating ? create : signin} style={{ display: 'grid', gap: 14 }}>
        <Field id="t-name" label="اسمك">
          <input id="t-name" className="field" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" />
        </Field>
        <Field id="t-mail" label="البريد الإلكتروني">
          <input id="t-mail" className="field" dir="ltr" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
        </Field>
        <Field id="t-pass2" label="كلمة السر">
          <input id="t-pass2" className="field" dir="ltr" type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete={creating ? 'new-password' : 'current-password'} />
        </Field>
        {note && (
          <div style={{ background: '#f2fbf6', border: '1px solid #b9e0cd', borderRadius: 10, padding: '10px 12px', fontSize: 13, color: '#1f8a55', lineHeight: 1.9 }}>
            {note}
          </div>
        )}
        {error && <div style={{ color: '#c02b2b', fontSize: 13 }}>{error}</div>}
        <button className="btn btn-primary" disabled={busy}>
          {busy ? 'بيفعّل…' : creating ? 'فعّل حساب المعلم' : 'ادخل وكمّل التفعيل'}
        </button>
        <button type="button" onClick={() => { setError(''); setNote(''); setMode(creating ? 'signin' : 'create'); setPassword(''); }}
          style={{ background: 'none', border: 0, color: BLUE, fontSize: 13, cursor: 'pointer', padding: 0 }}>
          {creating ? 'الإيميل ده عنده حساب بالفعل؟ ادخل بيه' : 'مفيش حساب بالإيميل ده؟ اعمله من هنا'}
        </button>
        <div style={{ fontSize: 12, color: MUTED, lineHeight: 1.8 }}>
          اللينك بيتستخدم مرة واحدة، وبيتحرق وقت التفعيل بس. الدخول لوحده مش بيحرقه.
        </div>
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
