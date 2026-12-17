import { useEffect, useMemo, useState } from 'react';
import type { SupabaseClient } from '@supabase/supabase-js';

type QRow = { id: string; text: string; type: string; marks: number; difficulty: string | null; grade_level_id: string | null; created_at: string };
type SRow = { id: string; name: string; student_profiles: { student_code: string; classroom_id: string | null }[] };
type ResultRow = { student_id: string; percentage: number | null };

const TYPE_AR: Record<string, string> = {
  mcq: 'اختيار من متعدد', multi_answer: 'متعدد الإجابات', true_false: 'صح أو خطأ',
  fill_blank: 'أكمل الفراغ', short_answer: 'إجابة قصيرة', essay: 'مقالي',
};
const DIFF_AR: Record<string, string> = { easy: 'سهل', medium: 'متوسط', hard: 'صعب' };

export function QuestionBank({ sb, teacherId, stages }: { sb: SupabaseClient; teacherId: string; stages: { id: string; name: string }[] }) {
  const [rows, setRows] = useState<QRow[]>([]);
  const [q, setQ] = useState('');
  const [type, setType] = useState('');
  const [loading, setLoading] = useState(true);
  const [note, setNote] = useState('');
  const [confirmId, setConfirmId] = useState<string | null>(null);

  useEffect(() => { void load(); }, [teacherId]);

  async function load() {
    setLoading(true);
    const { data, error } = await sb.from('questions')
      .select('id, text, type, marks, difficulty, grade_level_id, created_at')
      .eq('teacher_id', teacherId).order('created_at', { ascending: false }).limit(200);
    if (error) setNote('بنك الأسئلة مفتحش. جرّب تاني.');
    setRows((data as QRow[]) ?? []);
    setLoading(false);
  }

  async function remove(id: string) {
    const { error } = await sb.from('questions').delete().eq('id', id);
    if (error) { setNote('السؤال ماحذفش، ممكن يكون مستخدم في امتحان.'); return; }
    setNote('السؤال اتحذف.');
    await load();
  }

  const shown = useMemo(() => rows.filter((r) => {
    if (type && r.type !== type) return false;
    if (q.trim() && !r.text.toLowerCase().includes(q.trim().toLowerCase())) return false;
    return true;
  }), [rows, q, type]);

  const stageName = (id: string | null) => stages.find((s) => s.id === id)?.name ?? '—';

  return (
    <section id="bank" className="card" style={{ marginTop: 16, padding: 18 }}>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, flexWrap: 'wrap', marginBottom: 12 }}>
        <h2 style={{ margin: 0, fontSize: 16 }}>بنك الأسئلة</h2>
        <span style={{ fontSize: 12.5, color: '#718096' }}>كل الأسئلة اللي كتبتها، جاهزة لإعادة الاستخدام</span>
        <span className="pill" style={{ marginInlineStart: 'auto', background: '#eef3fe', color: '#2563eb' }}>{rows.length} سؤال</span>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 180px)', gap: 10, marginBottom: 12 }}>
        <input className="field" placeholder="ابحث عن سؤال..." value={q} onChange={(e) => setQ(e.target.value)} aria-label="بحث في بنك الأسئلة" />
        <select className="field" value={type} onChange={(e) => setType(e.target.value)} aria-label="نوع السؤال">
          <option value="">كل الأنواع</option>
          {Object.entries(TYPE_AR).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
      </div>

      {loading ? (
        <div style={{ color: '#718096', fontSize: 14, padding: '10px 0' }}>بيتحمّل…</div>
      ) : shown.length === 0 ? (
        <div style={{ color: '#718096', fontSize: 14, padding: '10px 0' }}>
          {rows.length === 0 ? 'لسه مفيش أسئلة محفوظة. أي سؤال بتحفظه في امتحان بيظهر هنا.' : 'مفيش سؤال مطابق للبحث.'}
        </div>
      ) : (
        <div style={{ display: 'grid', gap: 8 }}>
          {shown.map((r) => (
            <div key={r.id} className="qbank-row">
              <div style={{ minWidth: 0, flex: '1 1 260px' }}>
                <div style={{ fontSize: 13.5, fontWeight: 600 }}>{r.text}</div>
                <div style={{ fontSize: 12, color: '#718096', marginTop: 3 }}>{stageName(r.grade_level_id)} · {Number(r.marks)} درجة</div>
              </div>
              <span className="pill" style={{ background: '#eef3fe', color: '#2563eb' }}>{TYPE_AR[r.type] ?? r.type}</span>
              <span className="pill" style={{ background: '#f2f4f8', color: '#5b6478' }}>{DIFF_AR[r.difficulty ?? 'medium'] ?? 'متوسط'}</span>
              {confirmId === r.id ? (
                <>
                  <span style={{ fontSize: 12, color: '#a02b2b' }}>متأكد؟</span>
                  <button type="button" className="btn btn-ghost" style={{ height: 32, color: '#a02b2b' }}
                    onClick={() => { setConfirmId(null); void remove(r.id); }}>احذف</button>
                  <button type="button" className="btn btn-ghost" style={{ height: 32 }} onClick={() => setConfirmId(null)}>إلغاء</button>
                </>
              ) : (
                <button type="button" className="btn btn-ghost" style={{ height: 32 }} onClick={() => setConfirmId(r.id)}>حذف</button>
              )}
            </div>
          ))}
        </div>
      )}
      {note && <div style={{ marginTop: 10, fontSize: 12.5, color: note.startsWith('السؤال اتحذف') ? '#1f8a55' : '#a02b2b' }}>{note}</div>}
    </section>
  );
}

export function StudentsManagement({ sb, students, classes, teacherId, onGrantAccess, onOpenResult, onRemoveStudent }: {
  sb: SupabaseClient; students: SRow[]; classes: { id: string; name: string }[]; teacherId: string;
  onGrantAccess?: (studentId: string) => void; onOpenResult?: (attemptId: string) => void;
  onRemoveStudent?: (studentId: string) => Promise<string>;
}) {
  const [q, setQ] = useState('');
  const [confirmDel, setConfirmDel] = useState<string | null>(null);
  const [note, setNote] = useState('');
  const [last, setLast] = useState<Record<string, number>>({});
  const [latest, setLatest] = useState<Record<string, string>>({});

  useEffect(() => {
    sb.from('exam_attempts').select('id, student_id, submitted_at')
      .eq('teacher_id', teacherId).not('submitted_at', 'is', null)
      .order('submitted_at', { ascending: false })
      .then(({ data }) => {
        const m: Record<string, string> = {};
        for (const r of (data as { id: string; student_id: string }[]) ?? []) if (!m[r.student_id]) m[r.student_id] = r.id;
        setLatest(m);
      });
  }, [teacherId, students.length]);

  useEffect(() => {
    sb.from('exam_results').select('student_id, percentage').eq('teacher_id', teacherId)
      .then(({ data }) => {
        const m: Record<string, number> = {};
        for (const r of (data as ResultRow[]) ?? []) {
          const cur = m[r.student_id];
          const p = Number(r.percentage ?? 0);
          m[r.student_id] = cur === undefined ? p : Math.max(cur, p);
        }
        setLast(m);
      });
  }, [teacherId, students.length]);

  const shown = students.filter((s) => {
    const code = s.student_profiles?.[0]?.student_code ?? '';
    const t = q.trim().toLowerCase();
    if (!t) return true;
    return s.name.toLowerCase().includes(t) || code.toLowerCase().includes(t);
  });

  return (
    <section id="students" className="card" style={{ marginTop: 16, padding: 18 }}>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, flexWrap: 'wrap', marginBottom: 12 }}>
        <h2 style={{ margin: 0, fontSize: 16 }}>إدارة الطلاب</h2>
        <span style={{ fontSize: 12.5, color: '#718096' }}>أضف الطلاب ونظّمهم داخل الفصول</span>
        <span className="pill" style={{ marginInlineStart: 'auto', background: '#eef3fe', color: '#2563eb' }}>{students.length} طالب</span>
      </div>
      <input className="field" placeholder="ابحث باسم الطالب أو الكود" value={q} onChange={(e) => setQ(e.target.value)} aria-label="بحث في الطلاب" style={{ marginBottom: 12 }} />
      {shown.length === 0 ? (
        <div style={{ color: '#718096', fontSize: 14, padding: '10px 0' }}>{students.length === 0 ? 'لسه مفيش طلاب. ضيف طالب من الفصول.' : 'مفيش طالب مطابق للبحث.'}</div>
      ) : (
        <div style={{ display: 'grid', gap: 8 }}>
          {shown.map((s) => {
            const prof = s.student_profiles?.[0];
            const pct = last[s.id];
            return (
              <div key={s.id} className="student-row">
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontWeight: 600, fontSize: 14 }}>{s.name}</div>
                  <div style={{ fontSize: 12, color: '#718096' }}>{classes.find((c) => c.id === prof?.classroom_id)?.name ?? 'من غير فصل'}</div>
                </div>
                <span dir="ltr" className="code-pill">{prof?.student_code ?? '—'}</span>
                <span style={{ fontSize: 12.5, color: '#5b6478' }}>{pct === undefined ? 'آخر نتيجة: —' : 'آخر نتيجة: ' + Math.round(pct) + '%'}</span>
                <div style={{ display: 'flex', gap: 6 }}>
                  {latest[s.id] && onOpenResult && (
                    <button type="button" className="btn btn-ghost" style={{ height: 32, fontSize: 12.5 }} onClick={() => onOpenResult(latest[s.id])}>النتيجة</button>
                  )}
                  {onGrantAccess && (
                    <button type="button" className="btn btn-primary" style={{ height: 32, fontSize: 12.5 }} onClick={() => onGrantAccess(s.id)}>إذن الدخول</button>
                  )}
                  {onRemoveStudent && confirmDel !== s.id && (
                    <button type="button" className="btn btn-ghost" style={{ height: 32, fontSize: 12.5, color: '#a02b2b' }} onClick={() => { setNote(''); setConfirmDel(s.id); }}>حذف</button>
                  )}
                </div>
                {onRemoveStudent && confirmDel === s.id && (
                  <div style={{ flexBasis: '100%', display: 'flex', gap: 6, alignItems: 'center', flexWrap: 'wrap', marginTop: 6 }}>
                    <span style={{ fontSize: 12.5, color: '#a02b2b' }}>هيتحذف الطالب ومعاه كل نتائجه وتسليماته. متأكد؟</span>
                    <button type="button" className="btn btn-ghost" style={{ height: 30, fontSize: 12.5, color: '#a02b2b' }}
                      onClick={async () => { const m = await onRemoveStudent(s.id); setNote(m); setConfirmDel(null); }}>احذف الطالب</button>
                    <button type="button" className="btn btn-ghost" style={{ height: 30, fontSize: 12.5 }} onClick={() => setConfirmDel(null)}>إلغاء</button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
      {note && <div style={{ marginTop: 10, fontSize: 12.5, color: note.startsWith('الطالب اتحذف') ? '#1f8a55' : '#a02b2b' }}>{note}</div>}
    </section>
  );
}
