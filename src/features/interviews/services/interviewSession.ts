import axios from 'axios';
import { ENDPOINTS } from '@/services/endpoints.js';
import { getTimeGreeting, type AnswerMode } from '@/features/interviews/utils/speech.js';

export interface QuestionAnswer {
  questionText: string;
  answerText: string;
  mode: AnswerMode;
}

export async function getSessionStatus(applicationId: number): Promise<string | undefined> {
  const { data } = await axios.get(ENDPOINTS.interviews.session(applicationId), { params: { start: false } });
  return data?.status;
}

/** Starts the interview, or continues it with the answers given so far. */
export async function startSession(applicationId: number): Promise<{ questions: string[]; answers: QuestionAnswer[] }> {
  const { data } = await axios.get(ENDPOINTS.interviews.session(applicationId), { params: { greeting: getTimeGreeting(), start: true } });
  return { questions: data?.technicalQuestions || [], answers: data?.answers || [] };
}

export async function requestNextQuestion(applicationId: number, answers: QuestionAnswer[]): Promise<{ acknowledgement?: string; nextQuestion: string; isFinished: boolean }> {
  const { data } = await axios.post(ENDPOINTS.interviews.nextQuestion, { applicationId, answers, timeGreeting: getTimeGreeting() });
  return data;
}

/** Hands in the interview and asks for its evaluation. */
export async function submitSession(applicationId: number, answers: QuestionAnswer[]) {
  await axios.post(ENDPOINTS.interviews.submitSession, { applicationId, answers }).catch((error) => {
    // Not found means an earlier attempt already completed the interview.
    if (error.response?.status !== 404) throw error;
  });
  await axios.post(ENDPOINTS.interviews.evaluate(applicationId), {});
}
