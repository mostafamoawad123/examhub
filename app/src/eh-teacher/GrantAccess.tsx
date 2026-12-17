import { useRef, useState } from 'react';
import type { GrantAccessProps } from './types';
import { countLabel, DotBadge, Frame, Icon, numberText } from './ui';

export function GrantAccess({ student, publishedExams, access, onGrant, chrome, onBack }: GrantAccessProps) {
  return <GrantAccessScreen key={student.id} {...{student, publishedExams, access, onGrant, chrome, onBack}}/>;
}

function GrantAccessScreen({ student, publishedExams, access, onGrant, chrome, onBack }: GrantAccessProps) {
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);
  const inFlight = useRef(false);
  const granted = access === 'granted';
  const unknown = access === 'unknown';
  const count = countLabel(publishedExams.length, 'امتحان', 'امتحانين', 'امتحانات');
  const availability = granted ? 'متاح' : 'مقفول';
  const tone = granted ? 'green' : 'neutral';

  async function grant() {
    if (inFlight.current || granted) return;
    inFlight.current = true;
    setSaving(true);
    setFailed(false);
    try { await onGrant(student.id); }
    catch { setFailed(true); }
    finally { inFlight.current = false; setSaving(false); }
  }

  return <Frame page="grant" chrome={chrome} onBack={onBack}>
    <header className="eh-intro eh-grant-intro">
      <h1>إذن دخول الامتحانات</h1>
      <p>{student.name} · {student.gradeLabel} · سجّلت {student.registeredLabel}</p>
    </header>
    <div className="eh-access-grid">
      <div className="eh-card eh-access-profile">
        <div className="eh-student">
          <span className="eh-avatar" aria-hidden="true">{student.initials}</span>
          <div>
            <h2>{student.name}</h2>
            <p className="eh-mobile-grade">{student.gradeLabel}</p>
            <p className="eh-email"><bdi dir="ltr">{student.email}</bdi></p>
          </div>
        </div>
        <dl className="eh-student-meta">
          <div><dt>الصف الدراسي</dt><dd>{student.gradeLabel}</dd></div>
          <div><dt>تاريخ التسجيل</dt><dd>{student.registeredLabel}</dd></div>
          <div><dt>الامتحانات المنشورة</dt><dd>{count}</dd></div>
        </dl>
        <div className="eh-access-status"><p>حالة الإذن</p><DotBadge tone={unknown ? 'neutral' : tone}>{unknown ? 'الحالة مش متاحة دلوقتي' : granted ? 'مسموح له' : 'من غير إذن'}</DotBadge></div>
        <section className="eh-access-scope">
          <h2>السماح بدخول الامتحانات</h2>
          <p>بيغطي الامتحانات المنشورة دلوقتي — أي امتحان جديد تنشره محتاج إذن جديد</p>
        </section>
        <div className="eh-access-action">
          <div aria-live="polite" aria-atomic="true">{granted && <p className="eh-action-confirm"><Icon name="check"/>تم منح إذن الدخول</p>}</div>
          {!granted && <button type="button" className="eh-grant-button" onClick={grant} disabled={saving || publishedExams.length === 0}>{saving ? 'جاري إعطاء الإذن…' : 'إعطاء إذن دخول الامتحانات'}</button>}
          {failed && !granted && <p role="alert" className="eh-action-error">ما قدرناش ندي الإذن. جرّب تاني.</p>}
        </div>
      </div>
      <section className={`eh-card eh-exams${granted ? ' eh-exams-granted' : ''}`}>
        <h2>الامتحانات المنشورة</h2>
        <p className="eh-exams-hint">الإذن بيفتح الامتحانات دي للطالب</p>
        {granted && <div className="eh-granted-banner"><Icon name="check" size={16}/>
          <span>الإذن مفعّل{publishedExams.length > 0 && <> · {count}<span className="eh-banner-desktop"> منشورة</span> بقت متاحة</>}</span>
        </div>}
        {publishedExams.length ? <ul className="eh-exam-list">{publishedExams.map(exam => <li key={exam.id}>
          <span className={`eh-exam-icon eh-tone-${tone}`}><Icon name="clipboard" size={19}/></span>
          <div className="eh-exam-text"><h3>{exam.title}</h3><p>{exam.subject}{exam.studentCount !== undefined && <> · {numberText(exam.studentCount)} طالب</>}</p></div>
          <DotBadge tone={tone}>{availability}</DotBadge>
        </li>)}</ul> : <p className="eh-empty">مفيش امتحانات منشورة دلوقتي.</p>}
      </section>
      <section className="eh-card eh-access-guide">
        <h2>إيه اللي بيتغير<span className="eh-guide-desktop"> بين الحالتين</span></h2>
        <div className="eh-guide-desktop">
          <div><DotBadge>قبل الإذن</DotBadge><p>حالة الطالب «من غير إذن»، والامتحانات المنشورة كلها «مقفول»، والزرار الأساسي بيدّي الإذن.</p></div>
          <div><DotBadge tone="green">بعد الإذن</DotBadge><p>حالة الطالب بتبقى «مسموح له»، والامتحانات بتتحول لـ«متاح»، وبيظهر تأكيد إن الإذن اتمنح.</p></div>
        </div>
        <div className="eh-guide-mobile"><p>قبل: من غير إذن، والامتحانات مقفولة.</p><p>بعد: مسموح له، والامتحانات متاحة.</p></div>
      </section>
    </div>
  </Frame>;
}
