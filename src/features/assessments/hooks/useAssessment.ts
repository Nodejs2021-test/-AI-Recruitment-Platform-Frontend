import { useCallback, useEffect, useRef, useState } from 'react';
import { toast } from 'react-toastify';
import { useSaveAnswerMutation, useStartAssessmentMutation, useSubmitAssessmentMutation } from '@/features/assessments/services/assessmentsApi.js';
import type { SkillResult } from '@/features/assessments/components/SkillResults.js';
import { getApiErrorMessage, isAiError } from '@/utils/helpers.js';

interface Question {
  id: number;
  questionText: string;
  options: string[];
  skill: string;
  difficulty: string;
  isLogical?: boolean;
  timeLimitSeconds?: number;
  requiresWhiteboard?: boolean;
}

/** Loads the test of an application, saves each answer, keeps the time and hands the test in. */
export function useAssessment(applicationId: number | null) {
  const [assessmentId, setAssessmentId] = useState<number | null>(null);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [currentIndex, setCurrentIndex] = useState(0);
  const [startTime, setStartTime] = useState<string | null>(null);

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [finished, setFinished] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [generationFailed, setGenerationFailed] = useState(false);
  const [skillResults, setSkillResults] = useState<SkillResult[]>([]);

  const [totalQuestions, setTotalQuestions] = useState(0);
  // Answers that have not reached the server yet
  const [unsavedAnswers, setUnsavedAnswers] = useState<Record<number, string>>({});
  const [retrying, setRetrying] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const latestAnswersRef = useRef<Record<number, string>>({});

  const [durationMinutes, setDurationMinutes] = useState<number>(15);
  const [timeLeft, setTimeLeft] = useState<number>(15 * 60);

  const [logicalTimer, setLogicalTimer] = useState<number>(120);

  const finishedRef = useRef(false);
  const submittingRef = useRef(false);

  const [startAssessment] = useStartAssessmentMutation();
  const [saveAnswer] = useSaveAnswerMutation();
  const [submitAssessment] = useSubmitAssessmentMutation();

  const hasFetchedRef = useRef(false);

  // Starts the test, or continues it. The server answers only when the questions are ready.
  const loadExam = useCallback(async () => {
    if (!applicationId) {
      setErrorMsg('No application ID provided');
      setLoading(false);
      return;
    }
    toast.dismiss(); // earlier messages would cover the first question on a phone
    setErrorMsg('');
    setLoading(true);
    try {
      const data = await startAssessment(applicationId).unwrap();
      setQuestions(data.questions || []);
      setStartTime(data.startTime);
      setAssessmentId(data.assessmentId);
      setTotalQuestions(data.totalQuestions ?? (data.questions || []).length);
      if (data.durationMinutes) {
        setDurationMinutes(data.durationMinutes);
        setTimeLeft(data.durationMinutes * 60);
      }

      const saved: Record<number, string> = {};
      (data.savedAnswers || []).forEach((answer: any) => { saved[answer.questionId] = answer.selectedOption; });
      // Answers given here win over saved ones: a newer choice may still be on its way.
      latestAnswersRef.current = { ...saved, ...latestAnswersRef.current };
      setAnswers(latestAnswersRef.current);
      toast.success('Your assessment is ready. The timer is running.');
    } catch (err) {
      const message = getApiErrorMessage(err, 'Your assessment could not be loaded. Check your connection and try again.');
      setErrorMsg(message);
      setGenerationFailed(isAiError(err));
      toast.error(message);
    } finally {
      setLoading(false);
    }
  }, [applicationId, startAssessment]);

  useEffect(() => {
    if (hasFetchedRef.current) return;
    hasFetchedRef.current = true;
    void loadExam();
  }, [loadExam]);

  const autoSubmitRef = useRef<() => void>(() => {});
  useEffect(() => { autoSubmitRef.current = handleAutoSubmit; });

  // Overall Exam Timer
  useEffect(() => {
    if (loading || finished || !startTime) return;

    const startMs = new Date(startTime).getTime();
    const timerInterval = setInterval(() => {
      const elapsedSecs = Math.floor((Date.now() - startMs) / 1000);
      const remaining = durationMinutes * 60 - elapsedSecs;

      if (remaining <= 0) {
        setTimeLeft(0);
        clearInterval(timerInterval);
        autoSubmitRef.current();
      } else {
        setTimeLeft(remaining);
      }
    }, 1000);

    return () => clearInterval(timerInterval);
  }, [loading, finished, startTime, durationMinutes]);

  // Dedicated Logical Question Timer. Only a different question restarts it, not newly loaded ones.
  const currentQuestionId = questions[currentIndex]?.id;
  useEffect(() => {
    const currentQ = questions.find((question) => question.id === currentQuestionId);
    if (!currentQ || !(currentQ.isLogical || currentQ.requiresWhiteboard)) return;

    setLogicalTimer(currentQ.timeLimitSeconds || 120);
    const interval = setInterval(() => {
      setLogicalTimer(prev => {
        if (prev <= 1) {
          clearInterval(interval);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentQuestionId]);

  const persistAnswer = async (questionId: number, option: string) => {
    try {
      await saveAnswer({ assessmentId: assessmentId!, questionId, selectedOption: option, timeSpent: 0 }).unwrap();
      // A newer choice for the same question still has to be saved.
      if (latestAnswersRef.current[questionId] === option) {
        setUnsavedAnswers(({ [questionId]: _saved, ...rest }) => rest);
      }
      return true;
    } catch {
      setUnsavedAnswers((prev) => ({ ...prev, [questionId]: latestAnswersRef.current[questionId] }));
      return false;
    }
  };

  const retryUnsavedAnswers = async () => {
    setRetrying(true);
    const results = await Promise.all(
      Object.entries(unsavedAnswers).map(([questionId, option]) => persistAnswer(Number(questionId), option))
    );
    setRetrying(false);
    return results.every(Boolean);
  };

  const handleSelectOption = (option: string) => {
    const question = questions[currentIndex];
    if (!question || submitting) return;
    latestAnswersRef.current = { ...latestAnswersRef.current, [question.id]: option };
    setAnswers(latestAnswersRef.current);
    void persistAnswer(question.id, option);
  };

  const handleAutoSubmit = () => {
    toast.info('The assessment time is up. Submitting your answers.');
    submitExam(true);
  };

  const submitExam = async (force = false) => {
    if (finishedRef.current || submittingRef.current) return;

    if (!force) {
      const unanswered = totalQuestions - Object.keys(answers).length;
      if (unanswered > 0 && !window.confirm(`You have ${unanswered} unanswered questions. Are you sure you want to submit?`)) return;
    }

    submittingRef.current = true;
    setSubmitting(true);
    setSubmitError('');
    try {
      const allSaved = await retryUnsavedAnswers();
      if (!allSaved && !force) {
        setSubmitError('Some answers are not saved yet. Check your connection, then submit again.');
        return;
      }
      const result = await submitAssessment({ assessmentId: assessmentId! }).unwrap();
      setSkillResults(result?.skillResults ?? []);
      finishedRef.current = true;
      setFinished(true);
      toast.success('Assessment submitted successfully.');
    } catch (err: any) {
      // Stay on the test, so a failed submission can be repeated.
      setSubmitError(err.data?.error || 'Your assessment could not be submitted. Check your connection, then submit again.');
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  };

  const currentQuestion = questions[currentIndex];
  return {
    loading, finished, errorMsg, generationFailed, reload: () => void loadExam(),
    currentQuestion, currentIndex, setCurrentIndex, totalQuestions,
    isLastLoaded: currentIndex === questions.length - 1,
    allLoaded: questions.length >= totalQuestions,
    isLogicalQuestion: Boolean(currentQuestion?.isLogical || currentQuestion?.requiresWhiteboard),
    selectedOption: answers[currentQuestion?.id] || '', selectOption: handleSelectOption,
    unsavedCount: Object.keys(unsavedAnswers).length, retrying, retryUnsavedAnswers,
    timeLeft, logicalTimer, submitting, submitError, submitExam, skillResults,
  };
}
