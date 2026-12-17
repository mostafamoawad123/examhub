import { useRef, useState } from 'react';
import type { SupabaseClient } from '@supabase/supabase-js';

type Stage = { id: string; name: string };
type Classroom = { id: string; name: string };
type Subject = { id: string; name: string };

type QB = {
  id: string;
  text: string;
  type: string;
  marks: string;
  options: { text: string; correct: boolean }[];
  accepted: string;
};

const TYPES: { key: string; label: string; hint: string; placeholder: string }[] = [
  { key: 'mcq', label: 'اختيار واحد', hint: 'اختيارين على الأقل + إجابة صحيحة واحدة', placeholder: 'مثال: حل المعادلة 2س² + 7س = 3 وحدد جذريها من الاختيارات.' },
  { key: 'multi_answer', label: 'متعدد الإجابات', hint: 'علّم كل الإجابات الصحيحة', placeholder: 'مثال: أي من الأعداد التالية عدد أولي؟ اختر كل الإجابات الصحيحة.' },
  { key: 'true_false', label: 'صح / خطأ', hint: 'اختار الإجابة الصحيحة', placeholder: 'مثال: نهاية الدالة الثابتة عند أي نقطة تساوي الثابت نفسه.' },
  { key: 'fill_blank', label: 'أكمل الفراغ', hint: 'حط مكان الفراغ شرطتين سفليتين ____', placeholder: 'اكتب نص السؤال، وحط مكان الفراغ شرطتين سفليتين ____.' },
  { key: 'short_answer', label: 'إجابة قصيرة', hint: 'الإجابة كلمة أو جملة قصيرة', placeholder: 'اكتب نص السؤال اللي إجابته كلمة أو جملة قصيرة.' },
  { key: 'essay', label: 'مقالي', hint: 'تصحيح يدوي، مفيش تصحيح تلقائي', placeholder: 'اشرح خطوات الحل مع مثال محلول.' },
];

const LETTERS = ['أ', 'ب', 'ج', 'د', 'هـ', 'و'];
const uid = () => Math.random().toString(36).slice(2, 9);

const blank = (type = 'mcq'): QB => ({
  id: uid(),
  text: '',
  type,
  marks: '1',
  options: [{ text: '', correct: true }, { text: '', correct: false }, { text: '', correct: false }, { text: '', correct: false }],
  accepted: '',
});

const isChoice = (t: string) => t === 'mcq' || t === 'true_false' || t === 'multi_answer';
const isText = (t: string) => t === 'fill_blank' || t === 'short_answer';

export function ExamBuilder({ sb, stages, classes, subjects, onCreated }: {
  sb: SupabaseClient; stages: Stage[]; classes: Classroom[]; subjects: Subject[]; onCreated: () => Promise<void>;
}) {
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [stageId, setStageId] = useState('');
  const [roomId, setRoomId] = useState('');
  const [subjectId, setSubjectId] = useState('');
  const [duration, setDuration] = useState('45');
  const [pass, setPass] = useState('3');
  const [startsAt, setStartsAt] = useState('');
  const [endsAt, setEndsAt] = useState('');
  const [attempts, setAttempts] = useState('1');
  const [qs, setQs] = useState<QB[]>([]);
  const [draft, setDraft] = useState<QB>(blank());
  const [editing, setEditing] = useState<string | null>(null);
  const [errors, setErrors] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [okMsg, setOkMsg] = useState('');
  const [grantAll, setGrantAll] = useState(true);
  const textRef = useRef<HTMLTextAreaElement | null>(null);
  const optRefs = useRef<(HTMLInputElement | null)[]>([]);

  const typeMeta = TYPES.find((t) => t.key === draft.type) ?? TYPES[0];

  function setType(type: string) {
    setDraft((d) => ({
      ...d,
      type,
      options: type === 'true_false'
        ? [{ text: 'صح', correct: true }, { text: 'خطأ', correct: false }]
        : isChoice(type)
          ? (d.options.length >= 2 ? d.options : blank(type).options)
          : d.options,
    }));
    setErrors([]);
  }

  function setOption(i: number, patch: Partial<{ text: string; correct: boolean }>) {
    setDraft((d) => ({ ...d, options: d.options.map((o, k) => (k === i ? { ...o, ...patch } : o)) }));
  }

  function markCorrect(i: number) {
    setDraft((d) => ({
      ...d,
      options: d.options.map((o, k) => {
        if (d.type === 'multi_answer') return k === i ? { ...o, correct: !o.correct } : o;
        return { ...o, correct: k === i };
      }),
    }));
  }

  function removeOption(i: number) {
    setDraft((d) => (d.options.length <= 2 ? d : { ...d, options: d.options.filter((_, k) => k !== i) }));
  }

  function addOption() {
    setDraft((d) => (d.options.length >= 6 ? d : { ...d, options: [...d.options, { text: '', correct: false }] }));
  }

  function validate(showText = true): string[] {
    const errs: string[] = [];
    if (showText && !draft.text.trim()) errs.push('نص السؤال مطلوب قبل الحفظ.');
    if (isChoice(draft.type)) {
      const filled = draft.options.filter((o) => o.text.trim());
      if (filled.length < 2) errs.push('لازم اختيارين على الأقل.');
      if (!draft.options.some((o) => o.correct && o.text.trim())) {
        errs.push(draft.type === 'multi_answer' ? 'علّم إجابة صحيحة واحدة على الأقل.' : 'واحد من الاختيارات لازم يكون صحيح.');
      }
    }
    if (isText(draft.type) && draft.type === 'fill_blank' && draft.text.trim() && !draft.text.includes('__')) {
      errs.push('حط مكان الفراغ شرطتين سفليتين ____ في نص السؤال.');
    }
    return errs;
  }

  function focusFirstProblem() {
    if (!draft.text.trim()) { textRef.current?.focus(); return; }
    const idx = draft.options.findIndex((o) => !o.text.trim());
    if (idx >= 0) { optRefs.current[idx]?.focus(); return; }
    const noCorrect = isChoice(draft.type) && !draft.options.some((o) => o.correct && o.text.trim());
    if (noCorrect) { optRefs.current[0]?.focus(); }
  }

  function saveQuestion() {
    const errs = validate();
    setErrors(errs);
    if (errs.length) { focusFirstProblem(); return; }
    const clean: QB = {
      ...draft,
      text: draft.text.trim(),
      marks: draft.marks.trim(),
      options: draft.options.filter((o) => o.text.trim()).map((o) => ({ text: o.text.trim(), correct: o.correct })),
      accepted: draft.accepted.trim(),
    };
    setQs((cur) => (editing ? cur.map((q) => (q.id === editing ? clean : q)) : [...cur, clean]));
    setDraft(blank());
    setEditing(null);
    setErrors([]);
  }

  function editQuestion(q: QB) {
    setDraft({ ...q, options: q.options.length ? q.options : blank(q.type).options });
    setEditing(q.id);
    setErrors([]);
  }

  async function publishExam(asDraft: boolean) {
    setError(''); setOkMsg('');
    if (!title.trim()) { setError('اكتب عنوان الامتحان.'); return; }
    const pending = draft.text.trim() || draft.options.some((o) => o.text.trim());
    const all = pending ? [...qs, draft] : qs;
    if (!all.length) { setError('ضيف سؤال واحد على الأقل.'); return; }
    if (pending) {
      const errs = validate();
      if (errs.length) { setErrors(errs); focusFirstProblem(); setError('في سؤال ناقص، كمل بياناته الأول.'); return; }
    }
    setBusy(true);
    const payload = all.map((q) => {
      const base: Record<string, unknown> = { text: q.text.trim(), type: q.type, marks: Number(q.marks) || 1 };
      if (isChoice(q.type)) base.options = q.options.map((o, i) => ({ text: o.text.trim(), correct: o.correct, order: i + 1 })).filter((o) => o.text);
      else if (isText(q.type)) base.accepted = q.accepted.split(',').map((x) => x.trim()).filter(Boolean);
      return base;
    });
    const { data: createdId, error: err } = await sb.rpc('teacher_create_exam', {
      p_title: title.trim(),
      p_grade_level_id: stageId || null,
      p_classroom_id: roomId || null,
      p_duration: Number(duration) || 45,
      p_pass: Number(pass) || 0,
      p_questions: payload,
      p_publish: !asDraft,
      p_subject_id: subjectId || null,
      p_starts_at: startsAt ? new Date(startsAt).toISOString() : null,
      p_ends_at: endsAt ? new Date(endsAt).toISOString() : null,
      p_max_attempts: Math.max(1, Number(attempts) || 1),
    });
    setBusy(false);
    if (err) { setError('الامتحان ماتعملش: ' + err.message); return; }
    let msg = asDraft ? 'الامتحان اتحفظ كمسودة.' : 'الامتحان اتنشر.';
    if (!asDraft && grantAll && createdId) {
      const { data: g, error: gErr } = await sb.rpc('teacher_grant_exam_all', { p_exam_id: createdId as string });
      const n = Number((g as { students?: number } | null)?.students ?? 0);
      msg += gErr ? ' بس الإذن ماحصلش — ادّيه من «إذن للكل» في الفصل.' : ` والإذن اتوزّع على ${n} طالب.`;
    } else if (!asDraft) {
      msg += ' لسه محتاج تدّي إذن الدخول للطلاب وإلا مش هيشوفوه.';
    }
    setOkMsg(msg);
    setTitle(''); setQs([]); setDraft(blank());
    await onCreated();
  }

  if (!open) {
    return (
      <section className="card" style={{ marginTop: 16, padding: 18, display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
        <div>
          <div style={{ fontWeight: 600 }}>امتحان جديد</div>
          <div style={{ fontSize: 12.5, color: '#718096', marginTop: 2 }}>اكتب الأسئلة والاختيارات وانشر — كله من هنا</div>
        </div>
        <button className="btn btn-primary" style={{ marginInlineStart: 'auto', height: 40 }} onClick={() => setOpen(true)}>ابدأ بناء امتحان</button>
      </section>
    );
  }

  return (
    <section className="card" style={{ marginTop: 16, padding: 18 }}>
      <div style={{ display: 'flex', alignItems: 'center', marginBottom: 14, gap: 10 }}>
        <h2 style={{ margin: 0, fontSize: 17 }}>إنشاء امتحان جديد</h2>
        <span style={{ fontSize: 12.5, color: '#718096' }}>أدخل بيانات الامتحان ثم أضف الأسئلة</span>
        <button className="btn btn-ghost" style={{ marginInlineStart: 'auto', height: 34 }} onClick={() => setOpen(false)}>إغلاق</button>
      </div>

      <h3 style={{ margin: '0 0 10px', fontSize: 14, color: '#172b4d' }}>بيانات الامتحان</h3>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12 }}>
        <div>
          <label className="label" htmlFor="ex-title">اسم الامتحان *</label>
          <input id="ex-title" className="field" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="مثال: اختبار الوحدة الأولى" />
        </div>
        <div>
          <label className="label" htmlFor="ex-subject">المادة الدراسية</label>
          <select id="ex-subject" className="field" value={subjectId} onChange={(e) => setSubjectId(e.target.value)}>
            <option value="">اختر المادة</option>
            {subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="ex-stage">الصف الدراسي</label>
          <select id="ex-stage" className="field" value={stageId} onChange={(e) => setStageId(e.target.value)}>
            <option value="">— بدون —</option>
            {stages.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="ex-room">الفصل</label>
          <select id="ex-room" className="field" value={roomId} onChange={(e) => setRoomId(e.target.value)}>
            <option value="">— بدون —</option>
            {classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="ex-duration">مدة الامتحان (دقيقة)</label>
          <input id="ex-duration" className="field" dir="ltr" inputMode="numeric" value={duration} onChange={(e) => setDuration(e.target.value)} />
        </div>
        <div>
          <label className="label" htmlFor="ex-pass">درجة النجاح</label>
          <input id="ex-pass" className="field" dir="ltr" inputMode="decimal" value={pass} onChange={(e) => setPass(e.target.value)} />
        </div>
        <div>
          <label className="label" htmlFor="ex-start">تاريخ البداية</label>
          <input id="ex-start" className="field" dir="ltr" type="datetime-local" value={startsAt} onChange={(e) => setStartsAt(e.target.value)} />
        </div>
        <div>
          <label className="label" htmlFor="ex-end">تاريخ النهاية</label>
          <input id="ex-end" className="field" dir="ltr" type="datetime-local" value={endsAt} onChange={(e) => setEndsAt(e.target.value)} />
        </div>
        <div>
          <label className="label" htmlFor="ex-attempts">عدد المحاولات</label>
          <input id="ex-attempts" className="field" dir="ltr" inputMode="numeric" value={attempts} onChange={(e) => setAttempts(e.target.value)} />
        </div>
      </div>
      <div style={{ fontSize: 12, color: '#718096', marginTop: 8 }}>لو سبت البداية والنهاية فاضيين، الامتحان بيفضل مفتوح. عدد المحاولات بيحدد الطالب يقدر يدخل كام مرة.</div>

      <div style={{ marginTop: 20, borderTop: '1px solid #e5eaf1', paddingTop: 16 }}>
        <h3 style={{ margin: '0 0 10px', fontSize: 14 }}>محرر السؤال</h3>

        <div className="qtype-row">
          {TYPES.map((t) => (
            <button key={t.key} type="button" className={'qtype' + (draft.type === t.key ? ' active' : '')} onClick={() => setType(t.key)}>
              {t.label}
            </button>
          ))}
        </div>
        <div style={{ fontSize: 12, color: '#718096', margin: '8px 0 12px' }}>{typeMeta.hint}</div>

        <label className="label" htmlFor="q-text">نص السؤال *</label>
        <textarea
          id="q-text"
          ref={textRef}
          className={'field' + (errors.length && !draft.text.trim() ? ' is-error' : '')}
          style={{ minHeight: 84, paddingTop: 10 }}
          placeholder={typeMeta.placeholder}
          value={draft.text}
          onChange={(e) => setDraft((d) => ({ ...d, text: e.target.value }))}
        />

        {isChoice(draft.type) && (
          <div style={{ marginTop: 12 }}>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, flexWrap: 'wrap' }}>
              <label className="label" style={{ margin: 0 }}>الاختيارات</label>
              <span style={{ fontSize: 12, color: '#2563eb' }}>{draft.type === 'multi_answer' ? 'علّم كل الإجابات الصحيحة' : 'اختيارين على الأقل + إجابة صحيحة واحدة'}</span>
            </div>
            <div className="qopt-grid">
              {draft.options.map((o, i) => (
                <div key={i} className={'qopt' + (errors.length && !o.text.trim() ? ' is-error' : '')}>
                  <button type="button" className="qopt-letter" onClick={() => markCorrect(i)} aria-label={'تعليم ' + LETTERS[i]}>{LETTERS[i]}</button>
                  <input
                    ref={(el) => { optRefs.current[i] = el; }}
                    className="field"
                    style={{ height: 40 }}
                    placeholder={'اكتب الاختيار ' + LETTERS[i]}
                    value={o.text}
                    onChange={(e) => setOption(i, { text: e.target.value })}
                  />
                  <input
                    type={draft.type === 'multi_answer' ? 'checkbox' : 'radio'}
                    name="qopt-correct"
                    checked={o.correct}
                    onChange={() => markCorrect(i)}
                    aria-label={'الإجابة الصحيحة ' + LETTERS[i]}
                  />
                  <button type="button" className="qopt-remove" onClick={() => removeOption(i)} aria-label="حذف الاختيار">×</button>
                </div>
              ))}
            </div>
            <div style={{ display: 'flex', gap: 10, alignItems: 'center', marginTop: 8, flexWrap: 'wrap' }}>
              <button type="button" className="btn btn-ghost" style={{ height: 34 }} onClick={addOption}>+ اختيار</button>
              <span style={{ fontSize: 12, color: '#718096' }}>الاختيار الفاضي بيتشال عند الحفظ.</span>
            </div>
          </div>
        )}

        {isText(draft.type) && (
          <div style={{ marginTop: 12 }}>
            <label className="label" htmlFor="q-accepted">الإجابات المقبولة</label>
            <input id="q-accepted" className="field" value={draft.accepted} onChange={(e) => setDraft((d) => ({ ...d, accepted: e.target.value }))} placeholder="مثال: 4, ٤" />
            <div style={{ fontSize: 12, color: '#718096', marginTop: 6 }}>بتتقسم على الفواصل، والفراغ الزيادة بيتشال عند الحفظ. الحد الأدنى لعدد الإجابات: مش محدد.</div>
          </div>
        )}

        {draft.type === 'essay' && (
          <div style={{ marginTop: 12, background: '#fbfcfe', border: '1px solid #e5eaf1', borderRadius: 10, padding: '10px 12px', fontSize: 12.5, color: '#5b6478' }}>
            تصحيح يدوي، مفيش تصحيح تلقائي. مفيش نموذج إجابة، والمعلم هو اللي بيحدد الدرجة بعد التسليم.
          </div>
        )}

        <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 140px) minmax(0, 1fr)', gap: 12, alignItems: 'start', marginTop: 12 }}>
          <div>
            <label className="label" htmlFor="q-marks">الدرجة</label>
            <input id="q-marks" className="field" dir="ltr" inputMode="decimal" value={draft.marks} onChange={(e) => setDraft((d) => ({ ...d, marks: e.target.value }))} />
          </div>
          <div style={{ fontSize: 12, color: '#718096', alignSelf: 'end', paddingBottom: 10 }}>
            مش مطلوبة: لو سبتها فاضية أو كتبت حاجة مش رقم، بتتسجل 1.
          </div>
        </div>

        {errors.length > 0 && (
          <div style={{ marginTop: 12, background: '#fdf4f4', border: '1px solid #f0d3d3', borderRadius: 10, padding: '10px 12px' }}>
            {errors.map((e) => (
              <div key={e} style={{ fontSize: 12.5, color: '#a02b2b', display: 'flex', gap: 6, alignItems: 'center' }}>
                <span>⚠</span>{e}
              </div>
            ))}
          </div>
        )}

        <div style={{ display: 'flex', gap: 10, marginTop: 14, flexWrap: 'wrap' }}>
          <button type="button" className="btn btn-primary" style={{ height: 42 }} onClick={saveQuestion}>{editing ? 'حفظ التعديل' : 'حفظ السؤال'}</button>
          <button type="button" className="btn btn-ghost" style={{ height: 42 }} onClick={() => { setDraft(blank()); setEditing(null); setErrors([]); }}>إلغاء</button>
        </div>
      </div>

      <div style={{ marginTop: 18, background: '#fbfcfe', border: '1px solid #d3dfec', borderRadius: 12, padding: 16 }}>
        <div style={{ display: 'flex', alignItems: 'baseline', gap: 8 }}>
          <h3 style={{ margin: 0, fontSize: 14 }}>زي ما الطالب هيشوفها</h3>
          <span style={{ fontSize: 11.5, color: '#718096' }}>معاينة للتوضيح فقط</span>
        </div>
        <div style={{ marginTop: 10, fontSize: 14, fontWeight: 600 }}>{draft.text.trim() || 'معاينة السؤال بتظهر هنا أول ما تكتب النص.'}</div>
        {isChoice(draft.type) && draft.options.some((o) => o.text.trim()) && (
          <div style={{ display: 'grid', gap: 8, marginTop: 10 }}>
            {draft.options.filter((o) => o.text.trim()).map((o, i) => (
              <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 8, border: '1px solid #e5eaf1', borderRadius: 10, padding: '10px 12px', background: '#fff' }}>
                <span style={{ width: 22, height: 22, borderRadius: 999, border: '1.5px solid #c9d6e8', display: 'grid', placeItems: 'center', fontSize: 11, color: '#718096' }}>{LETTERS[i]}</span>
                <span style={{ fontSize: 13.5 }}>{o.text}</span>
              </div>
            ))}
          </div>
        )}
        {isText(draft.type) && (
          <div style={{ marginTop: 10 }}>
            <div style={{ border: '1px solid #e5eaf1', borderRadius: 10, padding: '10px 12px', color: '#a0a8b8', fontSize: 13, background: '#fff' }}>اكتب إجابتك</div>
          </div>
        )}
        {draft.type === 'essay' && (
          <div style={{ marginTop: 10, border: '1px solid #e5eaf1', borderRadius: 10, padding: '18px 12px', color: '#a0a8b8', fontSize: 13, background: '#fff' }}>مساحة إجابة الطالب</div>
        )}
      </div>

      <div style={{ marginTop: 18 }}>
        <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, marginBottom: 8 }}>
          <h3 style={{ margin: 0, fontSize: 14 }}>أسئلة الامتحان</h3>
          <span style={{ fontSize: 12.5, color: '#718096' }}>{qs.length} سؤال</span>
        </div>
        {qs.length === 0 ? (
          <div style={{ fontSize: 13, color: '#718096', padding: '8px 0' }}>لسه مفيش أسئلة. اكتب السؤال الأول واحفظه.</div>
        ) : (
          <div style={{ display: 'grid', gap: 8 }}>
            {qs.map((q, i) => (
              <div key={q.id} style={{ display: 'flex', alignItems: 'center', gap: 10, border: '1px solid #e5eaf1', borderRadius: 10, padding: '10px 12px', flexWrap: 'wrap' }}>
                <span className="pill" style={{ background: '#eef3fe', color: '#2563eb' }}>{i + 1}</span>
                <span style={{ fontSize: 13.5, fontWeight: 600, minWidth: 0 }}>{q.text}</span>
                <span style={{ fontSize: 12, color: '#718096' }}>{(TYPES.find((t) => t.key === q.type) ?? TYPES[0]).label} · {Number(q.marks) || 1} درجة</span>
                <button type="button" className="btn btn-ghost" style={{ height: 30, marginInlineStart: 'auto' }} onClick={() => editQuestion(q)}>تعديل</button>
                <button type="button" className="btn btn-ghost" style={{ height: 30 }} onClick={() => setQs((cur) => cur.filter((x) => x.id !== q.id))}>حذف</button>
              </div>
            ))}
          </div>
        )}
      </div>

      {error && <div style={{ marginTop: 12, fontSize: 13, color: '#a02b2b' }}>{error}</div>}
      {okMsg && <div style={{ marginTop: 12, fontSize: 13, color: '#1f8a55' }}>{okMsg}</div>}

      <div style={{ display: 'flex', gap: 10, marginTop: 16, flexWrap: 'wrap', alignItems: 'center' }}>
        <button type="button" className="btn btn-primary" style={{ height: 44, padding: '0 20px' }} disabled={busy} onClick={() => void publishExam(false)}>
          {busy ? 'بيتحفظ…' : 'حفظ ونشر الامتحان'}
        </button>
        <button type="button" className="btn btn-ghost" style={{ height: 44, padding: '0 20px' }} disabled={busy} onClick={() => void publishExam(true)}>
          حفظ كمسودة
        </button>
        <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, color: '#25466f', cursor: 'pointer' }}>
          <input type="checkbox" checked={grantAll} onChange={(e) => setGrantAll(e.target.checked)} />
          امنح الإذن لكل الطلاب
        </label>
      </div>

      <div style={{ marginTop: 14, display: 'flex', gap: 14, flexWrap: 'wrap', fontSize: 11.5, color: '#718096' }}>
        <span><b style={{ color: '#a02b2b' }}>*</b> حقل مطلوب</span>
        <span><b style={{ color: '#2563eb' }}>•</b> قاعدة موجودة في الكود النهاردة</span>
        <span><b style={{ color: '#f59e0b' }}>•</b> اقتراح تصميم مش في الكود</span>
      </div>
    </section>
  );
}
