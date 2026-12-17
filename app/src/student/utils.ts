/** Small formatting helpers shared by the student screens. */

export function formatCountdown(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mm = String(Math.floor(safe / 60)).padStart(2, '0');
  const ss = String(safe % 60).padStart(2, '0');
  return `${mm}:${ss}`;
}

export function formatDate(iso?: string | null): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString('ar-EG', { day: 'numeric', month: 'long' });
}

export function formatMinutes(totalSeconds?: number | null): string {
  if (!totalSeconds || totalSeconds <= 0) return '—';
  const m = Math.round(totalSeconds / 60);
  return `${m} دقيقة`;
}

export function percent(value?: number | null): string {
  if (value === null || value === undefined || Number.isNaN(value)) return '—';
  return `${Math.round(value)}%`;
}

export function initial(name: string): string {
  const trimmed = (name ?? '').trim();
  return trimmed ? trimmed[0] : '؟';
}

export function answerIsEmpty(value?: { option_id?: string; option_ids?: string[]; text?: string } | null): boolean {
  if (!value) return true;
  if (value.option_id) return false;
  if (value.option_ids && value.option_ids.length > 0) return false;
  if (value.text && value.text.trim().length > 0) return false;
  return true;
}

export const QUESTION_TYPE_LABEL: Record<string, string> = {
  mcq: 'اختيار من متعدد',
  multi_answer: 'اختيار متعدد الإجابات',
  true_false: 'صح أو خطأ',
  essay: 'سؤال مقالي',
  short_answer: 'إجابة قصيرة',
  fill_blank: 'أكمل الفراغ',
};

export const RESULT_STATUS_LABEL: Record<string, string> = {
  correct: 'صحيح',
  wrong: 'خطأ',
  partial: 'جزئي',
  unanswered: 'بدون إجابة',
  pending: 'بانتظار التصحيح',
};
