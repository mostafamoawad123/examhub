/** Shared types for the student side of ExamHub (screens 06, 07, 08 of the UI kit). */

export type StudentTab = 'home' | 'exams' | 'results' | 'schedule' | 'materials';

export type StudentProfile = {
  id: string;
  name: string;
  /** Six-character login code from student_profiles.student_code. */
  studentCode: string;
  /** grade_levels.name, e.g. "الصف الثاني الإعدادي". */
  stageName?: string | null;
  /** classrooms.name. */
  classroomName?: string | null;
};

export type StudentExamStatus = 'available' | 'upcoming' | 'closed';

export type StudentExam = {
  id: string;
  title: string;
  subjectName?: string | null;
  questionCount: number;
  durationMinutes: number;
  totalMarks?: number | null;
  startsAt?: string | null;
  endsAt?: string | null;
  status: StudentExamStatus;
  /** attempts the student has already used, when the API reports it. */
  attemptsUsed?: number | null;
  attemptsAllowed?: number | null;
};

export type StudentStats = {
  availableExams: number;
  completedExams: number;
  averagePercentage: number | null;
  classRank: number | null;
  classSize: number | null;
};

export type StudentResultSummary = {
  examId: string;
  examTitle: string;
  subjectName?: string | null;
  percentage: number;
  passed: boolean;
  submittedAt?: string | null;
};

export type QuestionOption = { id: string; text: string };

export type QuestionType =
  | 'mcq'
  | 'multi_answer'
  | 'true_false'
  | 'essay'
  | 'short_answer'
  | 'fill_blank';

export type StudentQuestion = {
  id: string;
  order: number;
  type: QuestionType;
  text: string;
  options?: QuestionOption[];
  marks: number;
};

/** Shape stored in attempt_answers.answer. */
export type AnswerValue = {
  option_id?: string;
  option_ids?: string[];
  text?: string;
};

export type AnswerMap = Record<string, AnswerValue>;

export type ExamSession = {
  attemptId?: string | null;
  examId: string;
  examTitle: string;
  subjectName?: string | null;
  questions: StudentQuestion[];
  /** Seconds left, taken from exam_attempts.expires_at. Falls back to durationMinutes. */
  secondsLeft?: number | null;
  durationMinutes?: number | null;
};

export type QuestionResultStatus = 'correct' | 'wrong' | 'partial' | 'unanswered' | 'pending';

export type QuestionResult = {
  id: string;
  order: number;
  text: string;
  awardedMarks: number;
  maxMarks: number;
  status: QuestionResultStatus;
  yourAnswer?: string | null;
  correctAnswer?: string | null;
};

export type StudentExamResult = {
  attemptId?: string | null;
  examId: string;
  examTitle: string;
  subjectName?: string | null;
  questionCount: number;
  durationMinutes: number;
  percentage: number;
  score: number;
  outOf: number;
  passed: boolean;
  /** Essay answers still waiting for the teacher. */
  pendingManual?: number | null;
  timeTakenSeconds?: number | null;
  rank?: number | null;
  classSize?: number | null;
  questions: QuestionResult[];
};
