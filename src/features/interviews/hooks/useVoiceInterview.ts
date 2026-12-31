import { useEffect, useRef, useState } from 'react';
import { toast } from 'react-toastify';
import { useSpeechRecognition } from '@/features/interviews/hooks/useSpeechRecognition.js';
import { getSessionStatus, requestNextQuestion, startSession, submitSession, type QuestionAnswer } from '@/features/interviews/services/interviewSession.js';
import { detectAnswerMode, speak, type AnswerMode } from '@/features/interviews/utils/speech.js';
import { getApiErrorMessage, isAiError } from '@/utils/helpers.js';

const SILENCE_MS = 3000; // after this pause the answer is about to be sent
const COUNTDOWN_SECONDS = 3;
const MIN_ANSWER_LENGTH = 5; // shorter text is not sent on its own
const ENDED_STATUSES = ['COMPLETED', 'NOT_ATTENDED', 'CANCELLED'];

/** Runs the interview: asks the questions out loud, collects the answers and hands them in. */
export function useVoiceInterview(applicationId: number, onFinished: () => void) {
  const [phase, setPhase] = useState<'checking' | 'ended' | 'lobby' | 'running' | 'finished'>(applicationId ? 'checking' : 'lobby');
  const [endedStatus, setEndedStatus] = useState('');
  const [canResume, setCanResume] = useState(false);
  const [startError, setStartError] = useState<{ message: string; isBlocked: boolean } | null>(null);
  const [isStarting, setIsStarting] = useState(false);

  const [questions, setQuestions] = useState<string[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<QuestionAnswer[]>([]);
  const [answer, setAnswerText] = useState('');
  const [mode, setModeState] = useState<AnswerMode>('voice');
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [isPaused, setIsPaused] = useState(false);
  // Answers the server already has, while the AI could not deliver the next question.
  const [held, setHeld] = useState<{ answers: QuestionAnswer[]; message: string } | null>(null);
  // Set once the interviewer has finished, until the answers have been handed in.
  const [answersToSubmit, setAnswersToSubmit] = useState<QuestionAnswer[] | null>(null);

  // Read inside speech callbacks, which outlive the render that created them.
  const answerRef = useRef('');
  const modeRef = useRef<AnswerMode>('voice');
  const isOverRef = useRef(false);
  const sendRef = useRef<() => void>(() => {});

  const setAnswer = (text: string) => {
    answerRef.current = text;
    setAnswerText(text);
  };
  const setMode = (next: AnswerMode) => {
    modeRef.current = next;
    setModeState(next);
  };

  const microphone = useSpeechRecognition({
    getText: () => answerRef.current,
    onText: setAnswer,
    shouldContinue: () => modeRef.current === 'voice' && !window.speechSynthesis?.speaking,
  });

  // Browsers fill the voice list after it is first asked for.
  useEffect(() => {
    window.speechSynthesis?.getVoices();
    return () => window.speechSynthesis?.cancel();
  }, []);

  useEffect(() => {
    if (!applicationId) return;
    getSessionStatus(applicationId)
      .then((status) => {
        if (status && ENDED_STATUSES.includes(status)) {
          setEndedStatus(status);
          setPhase('ended');
          return;
        }
        // The candidate continues from the start screen, so the camera and microphone work again.
        setCanResume(status === 'IN_PROGRESS');
        setPhase('lobby');
      })
      .catch((error) => {
        if (error.response?.status === 403) setStartError({ message: getApiErrorMessage(error, 'Access denied. The interview is not active.'), isBlocked: true });
        setPhase('lobby');
      });
  }, [applicationId]);

  const say = (lines: (string | undefined)[]) => {
    const spoken = lines.filter((line): line is string => Boolean(line?.trim()));
    if (!window.speechSynthesis || spoken.length === 0) return;
    setIsSpeaking(true);
    microphone.stop();
    speak(spoken, () => {
      setIsSpeaking(false);
      if (!isOverRef.current && modeRef.current === 'voice') microphone.start();
    });
  };

  const submit = async (finalAnswers: QuestionAnswer[]) => {
    setAnswersToSubmit(finalAnswers);
    setIsSubmitting(true);
    try {
      await submitSession(applicationId, finalAnswers);
      setAnswersToSubmit(null);
      setPhase('finished');
      onFinished();
      toast.success('Interview completed. Your answers were submitted.');
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Your interview could not be submitted. Please try again.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  /** Sends the answers so far and moves on to the next question or to the end. */
  const advance = async (allAnswers: QuestionAnswer[], asked: string[]) => {
    setIsSubmitting(true);
    try {
      const { acknowledgement, nextQuestion, isFinished } = await requestNextQuestion(applicationId, allAnswers);
      if (isFinished) {
        isOverRef.current = true;
        say([
          acknowledgement || 'Got it, thanks for sharing that.',
          nextQuestion || "That's everything from my side. Thanks a lot for your time today.",
        ]);
        await submit(allAnswers);
        return;
      }
      setQuestions([...asked, nextQuestion]);
      setCurrentIndex(asked.length);
      setMode(detectAnswerMode(nextQuestion));
      say([acknowledgement || 'Got it, thanks.', nextQuestion]);
    } finally {
      setIsSubmitting(false);
    }
  };

  /** The answers are saved on the server, so only the next question has to be requested again. */
  const hold = (savedAnswers: QuestionAnswer[], error: unknown) => {
    const message = getApiErrorMessage(error, 'The next question could not be loaded. Check your connection and try again.');
    setHeld({ answers: savedAnswers, message });
    toast.error(message);
  };

  const advanceOrHold = async (savedAnswers: QuestionAnswer[], asked: string[]) => {
    try {
      await advance(savedAnswers, asked);
      setHeld(null);
    } catch (error) {
      hold(savedAnswers, error);
    }
  };

  const start = async () => {
    setIsStarting(true);
    try {
      const session = await startSession(applicationId);
      if (session.questions.length === 0) throw new Error('No questions');
      setQuestions(session.questions);
      setAnswers(session.answers);
      setPhase('running');

      const index = session.answers.length;
      if (index >= session.questions.length) {
        // The last answer was saved, but its follow-up question never arrived.
        setCurrentIndex(session.questions.length - 1);
        await advanceOrHold(session.answers, session.questions);
        return;
      }
      setCurrentIndex(index);
      setMode(detectAnswerMode(session.questions[index]));
      say([session.questions[index]]);
    } catch (error: any) {
      const message = getApiErrorMessage(error, 'Your interview questions could not be loaded. Please try again in a moment.');
      setStartError({ message, isBlocked: error.response?.status === 403 });
      toast.error(message);
    } finally {
      setIsStarting(false);
    }
  };

  const send = async () => {
    const text = answer.trim();
    if (!text || isSubmitting || answersToSubmit || held) return;

    window.speechSynthesis?.cancel();
    microphone.stop();
    setCountdown(null);
    setIsPaused(false);

    const updated = [...answers, { questionText: questions[currentIndex], answerText: text, mode }];
    setAnswers(updated);
    setAnswer('');
    try {
      await advance(updated, questions);
    } catch (error) {
      if (isAiError(error)) {
        hold(updated, error);
        return;
      }
      toast.error(getApiErrorMessage(error, 'Your answer was not sent. Check your connection, then send it again.'));
      // Keep the answer, and wait for the candidate instead of resending in a loop.
      setAnswers(answers);
      setAnswer(text);
      setIsPaused(true);
    }
  };
  useEffect(() => { sendRef.current = send; });

  // A pause in speaking or typing starts the countdown, and any change restarts it.
  useEffect(() => {
    setCountdown(null);
    if (phase !== 'running' || isSubmitting || isSpeaking || isPaused || answersToSubmit || held) return;
    if (answer.trim().length < MIN_ANSWER_LENGTH) return;
    const timer = setTimeout(() => setCountdown(COUNTDOWN_SECONDS), SILENCE_MS);
    return () => clearTimeout(timer);
  }, [answer, phase, isSubmitting, isSpeaking, isPaused, answersToSubmit, held]);

  useEffect(() => {
    if (countdown === null) return;
    if (countdown <= 0) {
      setCountdown(null);
      sendRef.current();
      return;
    }
    const timer = setTimeout(() => setCountdown((value) => (value === null ? null : value - 1)), 1000);
    return () => clearTimeout(timer);
  }, [countdown]);

  return {
    phase, endedStatus, canResume, startError, isStarting, start,
    question: questions[currentIndex], questionNumber: currentIndex + 1,
    answer, setAnswer, mode, isSpeaking, isSubmitting, countdown, isPaused,
    isListening: microphone.isListening, startListening: microphone.start, stopListening: microphone.stop,
    changeMode: (next: AnswerMode) => {
      setMode(next);
      if (next === 'voice') microphone.start();
      else microphone.stop();
    },
    repeatQuestion: () => say([questions[currentIndex]]),
    pause: () => {
      setCountdown(null);
      setIsPaused(true);
      if (mode === 'voice') microphone.start();
    },
    resume: () => setIsPaused(false),
    send: () => void send(),
    heldMessage: held?.message,
    retryNextQuestion: () => { if (held) void advanceOrHold(held.answers, questions); },
    needsSubmit: Boolean(answersToSubmit),
    retrySubmit: () => { if (answersToSubmit) void submit(answersToSubmit); },
  };
}

export type VoiceInterview = ReturnType<typeof useVoiceInterview>;
