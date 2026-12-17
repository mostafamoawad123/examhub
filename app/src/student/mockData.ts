/**
 * Mock data so the three student screens render with no Supabase connection.
 * Every component takes the same shapes as props, so wiring is a straight swap:
 * replace these exports with the query results listed in README.md.
 */
import type {
  ExamSession,
  QuestionResult,
  StudentExam,
  StudentExamResult,
  StudentProfile,
  StudentResultSummary,
  StudentStats,
} from './types';

export const mockStudent: StudentProfile = {
  id: 'stu-1',
  name: 'محمد أحمد',
  studentCode: 'K7M2QX',
  stageName: 'الصف الثاني الإعدادي',
  classroomName: 'مجموعة الأحد - رياضيات',
};

export const mockStats: StudentStats = {
  availableExams: 3,
  completedExams: 12,
  averagePercentage: 86,
  classRank: 4,
  classSize: 32,
};

export const mockExams: StudentExam[] = [
  {
    id: 'exam-1',
    title: 'اختبار الوحدة الأولى',
    subjectName: 'رياضيات',
    questionCount: 20,
    durationMinutes: 30,
    totalMarks: 20,
    status: 'available',
    attemptsUsed: 0,
    attemptsAllowed: 2,
  },
  {
    id: 'exam-2',
    title: 'امتحان منتصف الفصل',
    subjectName: 'علوم',
    questionCount: 25,
    durationMinutes: 45,
    totalMarks: 25,
    status: 'upcoming',
    startsAt: '2026-12-18T09:00:00+02:00',
    attemptsAllowed: 1,
  },
  {
    id: 'exam-3',
    title: 'اختبار القراءة',
    subjectName: 'لغة عربية',
    questionCount: 15,
    durationMinutes: 20,
    totalMarks: 15,
    status: 'available',
    attemptsAllowed: 1,
  },
];

export const mockRecentResults: StudentResultSummary[] = [
  { examId: 'r-1', examTitle: 'اختبار الجبر', subjectName: 'رياضيات', percentage: 92, passed: true },
  { examId: 'r-2', examTitle: 'امتحان العلوم', subjectName: 'علوم', percentage: 85, passed: true },
  { examId: 'r-3', examTitle: 'اختبار القراءة', subjectName: 'لغة عربية', percentage: 78, passed: true },
];

const mcq = (id: string, order: number, text: string, options: string[], marks = 1) => ({
  id,
  order,
  type: 'mcq' as const,
  text,
  marks,
  options: options.map((t, i) => ({ id: `${id}-o${i + 1}`, text: t })),
});

export const mockSession: ExamSession = {
  attemptId: 'attempt-1',
  examId: 'exam-1',
  examTitle: 'اختبار الوحدة الأولى',
  subjectName: 'رياضيات',
  secondsLeft: 28 * 60 + 45,
  durationMinutes: 30,
  questions: [
    mcq('q1', 1, 'ما ناتج 8 × 7 ؟', ['54', '56', '64', '48']),
    mcq('q2', 2, 'ما هو العدد الأولي الأكبر من 20 وأصغر من 30 ؟', ['21', '23', '27', '29']),
    mcq('q3', 3, 'ما ناتج 12 ÷ 3 + 4 ؟', ['4', '6', '8', '10']),
    mcq('q4', 4, 'ما ناتج ضرب 8 × 7 ؟', ['54', '56', '64', '48']),
    mcq('q5', 5, 'ما هو المحيط لمربع طول ضلعه 5 سم ؟', ['10 سم', '15 سم', '20 سم', '25 سم']),
    mcq('q6', 6, 'أكمل: 7 × 9 = ؟', ['56', '63', '72', '81']),
    mcq('q7', 7, 'ما ناتج 100 − 37 ؟', ['63', '67', '73', '77']),
    mcq('q8', 8, 'ما الكسر الذي يساوي 0.5 ؟', ['1/4', '1/2', '2/3', '3/4']),
    {
      id: 'q9',
      order: 9,
      type: 'multi_answer',
      text: 'اختر كل الأعداد الزوجية من القائمة:',
      marks: 2,
      options: [
        { id: 'q9-o1', text: '12' },
        { id: 'q9-o2', text: '17' },
        { id: 'q9-o3', text: '24' },
        { id: 'q9-o4', text: '35' },
      ],
    },
    {
      id: 'q10',
      order: 10,
      type: 'true_false',
      text: 'مجموع زوايا المثلث 180 درجة.',
      marks: 1,
      options: [
        { id: 'q10-o1', text: 'صح' },
        { id: 'q10-o2', text: 'خطأ' },
      ],
    },
    {
      id: 'q11',
      order: 11,
      type: 'short_answer',
      text: 'اكتب ناتج 15 + 27 في صندوق الإجابة.',
      marks: 1,
    },
    {
      id: 'q12',
      order: 12,
      type: 'essay',
      text: 'اشرح خطوات حل المعادلة 2س + 6 = 14.',
      marks: 5,
    },
    mcq('q13', 13, 'ما ناتج 6² ؟', ['12', '24', '36', '66']),
    mcq('q14', 14, 'ما هو المضاعف المشترك الأصغر لـ 4 و 6 ؟', ['8', '10', '12', '24']),
    mcq('q15', 15, 'ما ناتج 45 + 55 ؟', ['90', '95', '100', '110']),
    mcq('q16', 16, 'ما هو نصف 96 ؟', ['42', '46', '48', '52']),
    mcq('q17', 17, 'ما ناتج 9 × 11 ؟', ['88', '99', '101', '111']),
    mcq('q18', 18, 'ما هو الجذر التربيعي لـ 81 ؟', ['7', '8', '9', '11']),
    mcq('q19', 19, 'ما ناتج 3 × (4 + 5) ؟', ['17', '24', '27', '32']),
    mcq('q20', 20, 'كم دقيقة في ساعة وربع ؟', ['60', '65', '75', '90']),
  ],
};

const RESULT_TEXTS = [
  'ما ناتج 8 × 7 ؟',
  'احسب مساحة المربع',
  'حل المعادلة التالية: 2س + 6 = 14',
  'اختر الإجابة الصحيحة',
  'ما هو العدد الأولي الأكبر من 20 وأصغر من 30 ؟',
  'اكتب ناتج 15 + 27',
  'ما الكسر الذي يساوي 0.5 ؟',
  'ما ناتج 100 − 37 ؟',
  'ما ناتج 12 ÷ 3 + 4 ؟',
  'مجموع زوايا المثلث 180 درجة.',
  'ما ناتج 6² ؟',
  'ما هو المضاعف المشترك الأصغر لـ 4 و 6 ؟',
  'ما ناتج 45 + 55 ؟',
  'ما هو نصف 96 ؟',
  'ما ناتج 9 × 11 ؟',
  'ما هو الجذر التربيعي لـ 81 ؟',
  'ما ناتج 3 × (4 + 5) ؟',
  'كم دقيقة في ساعة وربع ؟',
  'ما محيط مربع طول ضلعه 5 سم ؟',
  'أكمل: 7 × 9 = ؟',
];

const WRONG_ORDERS = [3, 9];

const CORRECT_ANSWERS = [
  '56', '20 سم', 'س = 4', '12', '29', '42', '1/2', '63', '8', 'صح',
  '36', '12', '100', '48', '99', '9', '27', '75', '20 سم', '63',
];

const GIVEN_ANSWERS = CORRECT_ANSWERS.map((correct, i) => {
  if (i === 2) return 'س = 5';
  if (i === 8) return '7';
  return correct;
});

const resultQuestions: QuestionResult[] = RESULT_TEXTS.map((text, i) => {
  const order = i + 1;
  const wrong = WRONG_ORDERS.includes(order);
  return {
    id: `rq${order}`,
    order,
    text,
    awardedMarks: wrong ? 0 : 1,
    maxMarks: 1,
    status: wrong ? 'wrong' : 'correct',
    yourAnswer: GIVEN_ANSWERS[i],
    correctAnswer: CORRECT_ANSWERS[i],
  };
});

export const mockResult: StudentExamResult = {
  attemptId: 'attempt-1',
  examId: 'exam-1',
  examTitle: 'نتيجة اختبار الوحدة الأولى',
  subjectName: 'رياضيات',
  questionCount: 20,
  durationMinutes: 30,
  percentage: 90,
  score: 18,
  outOf: 20,
  passed: true,
  pendingManual: 0,
  timeTakenSeconds: 24 * 60,
  rank: 3,
  classSize: 32,
  questions: resultQuestions,
};
