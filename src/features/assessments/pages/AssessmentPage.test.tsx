import { Provider } from 'react-redux';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { store } from '@/store/index.js';
import { apiSlice } from '@/services/api.js';
import { installFakeServer } from '@/test/fakeServer.js';
import { AssessmentPage } from '@/features/assessments/pages/AssessmentPage.js';

const question = (id: number) => ({ id, questionText: `Question ${id}`, options: ['Yes', 'No'], skill: 'SQL', difficulty: 'Easy' });
const skillResults = [
  { skill: 'SQL', correct: 1, total: 2, rating: 5, candidateRating: 8 },
  { skill: 'Docker', correct: null, total: 0, rating: null, candidateRating: 3 },
];
let startError: { status: number; data: any } | null;
let saveStatus: number;
let submitStatus: number;

const setup = (startTime = new Date().toISOString()) => {
  const requests = installFakeServer(({ path }) => {
    if (path === '/assessments/start') {
      if (startError) return startError;
      return { status: 200, data: { assessmentId: 9, startTime, durationMinutes: 15, totalQuestions: 2, questions: [1, 2].map(question), savedAnswers: [] } };
    }
    if (path === '/assessments/save-answer') return { status: saveStatus, data: {} };
    return { status: submitStatus, data: submitStatus === 200 ? { skillResults } : { error: 'Not ready' } };
  });
  render(
    <Provider store={store}>
      <MemoryRouter initialEntries={['/assessment/5']}>
        <Routes><Route path="/assessment/:id" element={<AssessmentPage />} /></Routes>
      </MemoryRouter>
    </Provider>
  );
  return requests;
};

beforeEach(() => { startError = null; saveStatus = 200; submitStatus = 200; store.dispatch(apiSlice.util.resetApiState()); });
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

test('questions are grouped by skill and the last one can be submitted', async () => {
  setup();
  expect(await screen.findByText('SQL · Question 1 of 2')).toBeTruthy();
  fireEvent.click(screen.getByRole('radio', { name: 'Yes' }));
  fireEvent.click(screen.getByRole('button', { name: /confirm & next/i }));
  expect(screen.getByText('Question 2')).toBeTruthy();
  fireEvent.click(screen.getByRole('radio', { name: 'Yes' }));
  fireEvent.click(screen.getByRole('button', { name: /submit assessment/i }));
  expect(await screen.findByText('1 of 2 correct')).toBeTruthy();
  expect(screen.getByRole('img', { name: '4 of 5 stars' })).toBeTruthy();
  expect(screen.getByText('Not tested')).toBeTruthy();
});

test('when the AI fails no test or timer starts, and the candidate can try again', async () => {
  startError = { status: 503, data: { error: 'The AI usage limit has been reached. Please try again later.', code: 'AI_QUOTA_EXCEEDED' } };
  const requests = setup();
  expect(screen.getByText('Preparing your assessment')).toBeTruthy();
  expect(await screen.findByText('The AI usage limit has been reached. Please try again later.')).toBeTruthy();
  expect(screen.getByText(/no attempt was used/i)).toBeTruthy();
  expect(screen.queryByText(/^\d\d:\d\d$/)).toBeNull();
  startError = null;
  fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
  expect(await screen.findByText('Question 1')).toBeTruthy();
  expect(requests.filter((r) => r.path === '/assessments/start')).toHaveLength(2);
});

test('a connection failure is explained without technical details', async () => {
  startError = { status: 500, data: null };
  setup();
  expect(await screen.findByText(/could not be loaded\. Check your connection/)).toBeTruthy();
  expect(screen.queryByText(/no attempt was used/i)).toBeNull();
});

test('an unsaved answer is reported and can be saved again', async () => {
  saveStatus = 500;
  setup();
  fireEvent.click(await screen.findByRole('radio', { name: 'No' }));
  expect(await screen.findByText('1 answer is not saved yet.')).toBeTruthy();
  saveStatus = 200;
  fireEvent.click(screen.getByRole('button', { name: 'Save again' }));
  await waitFor(() => expect(screen.queryByText('1 answer is not saved yet.')).toBeNull());
});

test('when time is up a failed submission can be repeated', async () => {
  submitStatus = 500;
  setup(new Date(Date.now() - 16 * 60_000).toISOString());
  const again = await screen.findByRole('button', { name: 'Submit again' }, { timeout: 3000 });
  await waitFor(() => expect((again as HTMLButtonElement).disabled).toBe(false));
  submitStatus = 200;
  fireEvent.click(again);
  expect(await screen.findByText('Test Completed Successfully')).toBeTruthy();
});
