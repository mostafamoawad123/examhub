/** Optional shell date and account are labels only. The host owns navigation. */
export interface TeacherChrome {
  teacher: { name: string; initials: string; subjectLabel: string };
  dateLabel?: string;
  demoFooter?: boolean;
}

export interface ScreenOptions {
  /** Omit when the host already provides its own desktop navigation. */
  chrome?: TeacherChrome;
  onBack?: () => void;
}

export interface AccessStudent {
  id: string;
  name: string;
  initials: string;
  gradeLabel: string;
  email: string;
  registeredLabel: string;
}

export interface PublishedExam {
  id: string;
  title: string;
  subject: string;
  /** Only pass this if the host has a verified count with the relevant meaning. */
  studentCount?: number;
}

export interface GrantAccessProps extends ScreenOptions {
  student: AccessStudent;
  publishedExams: readonly PublishedExam[];
  /** Controlled; update only after the host confirms success. */
  access: 'locked' | 'granted' | 'unknown';
  onGrant: (studentId: string) => void | Promise<void>;
}

/** LTR parts are isolated; use LRM around an Arabic variable within an equation if needed. */
export type TextPart = string | { ltr: string };
export type AnswerText = string | readonly TextPart[];

export interface ResultQuestion {
  id: string;
  typeLabel: string;
  prompt: AnswerText;
  studentAnswer: AnswerText | null;
  modelAnswer?: AnswerText | null;
  maxPoints: number;
  grading: { status: 'pending' } | { status: 'graded'; awardedPoints: number };
}

export interface ResultDetailProps extends ScreenOptions {
  examTitle: string;
  student: { name: string; gradeLabel?: string };
  submittedLabel: string;
  /** Optional abbreviated timestamp for the compact header. */
  shortSubmittedLabel?: string;
  durationMinutes?: number;
  /** Already ordered to match the exam attempt. Include unanswered questions too. */
  questions: readonly ResultQuestion[];
}
