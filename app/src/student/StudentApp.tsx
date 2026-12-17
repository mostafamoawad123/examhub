/**
 * Demo composition of the three student screens. Useful for previewing them with
 * mock data and as the reference for wiring: replace the mock props with query
 * results and swap the local state for the real route.
 */
import { useState } from 'react';
import './student.css';
import { StudentHome } from './StudentHome';
import { ExamTaking, type SaveState } from './ExamTaking';
import { StudentResults } from './StudentResults';
import { mockExams, mockRecentResults, mockResult, mockSession, mockStats, mockStudent } from './mockData';
import type { AnswerMap, AnswerValue, StudentTab } from './types';

type Screen = 'home' | 'exam' | 'results';

export type StudentAppProps = {
  initialScreen?: Screen;
  initialQuestionIndex?: number;
};

export function StudentApp({ initialScreen = 'home', initialQuestionIndex = 0 }: StudentAppProps) {
  const [screen, setScreen] = useState<Screen>(initialScreen);
  const [answers, setAnswers] = useState<AnswerMap>({});
  const [saveState, setSaveState] = useState<SaveState>('idle');
  const [submitting, setSubmitting] = useState(false);

  const navigate = (tab: StudentTab) => {
    if (tab === 'home' || tab === 'exams') setScreen('home');
    else if (tab === 'results') setScreen('results');
  };

  if (screen === 'exam') {
    return (
      <ExamTaking
        session={mockSession}
        student={mockStudent}
        answers={answers}
        initialIndex={initialQuestionIndex}
        saveState={saveState}
        submitting={submitting}
        onAnswer={(questionId: string, value: AnswerValue) => {
          setAnswers((prev) => ({ ...prev, [questionId]: value }));
          setSaveState('saving');
          window.setTimeout(() => setSaveState('saved'), 450);
        }}
        onSubmit={() => {
          setSubmitting(true);
          window.setTimeout(() => {
            setSubmitting(false);
            setScreen('results');
          }, 500);
        }}
        onExit={() => setScreen('home')}
        onNavigate={navigate}
      />
    );
  }

  if (screen === 'results') {
    return (
      <StudentResults
        result={mockResult}
        student={mockStudent}
        onBack={() => setScreen('home')}
        onRetry={() => setScreen('exam')}
        onNavigate={navigate}
      />
    );
  }

  return (
    <StudentHome
      student={mockStudent}
      exams={mockExams}
      recentResults={mockRecentResults}
      stats={mockStats}
      onStartExam={() => setScreen('exam')}
      onOpenResults={() => setScreen('results')}
      onNavigate={navigate}
    />
  );
}

export default StudentApp;
