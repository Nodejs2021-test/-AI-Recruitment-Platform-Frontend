import { Provider } from 'react-redux';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { store } from '@/store/index.js';
import { apiSlice } from '@/services/api/baseApi.js';
import { installFakeServer } from '@/test/fake-server.js';
import { AssessmentPage } from './assessment.page.js';

const question = (id: number) => ({ id, questionText: `Question ${id}`, options: ['Yes', 'No'], skill: 'SQL', difficulty: 'Easy' });
let ready: number;
let saveStatus: number;
let submitStatus: number;

const setup = (startTime = new Date().toISOString()) => {
  const requests = installFakeServer(({ path }) => {
    if (path === '/assessments/start') {
      return { status: 200, data: { assessmentId: 9, startTime, durationMinutes: 15, totalQuestions: 2, questions: [question(1)], savedAnswers: [] } };
    }
    if (path === '/assessments/9/questions') return { status: 200, data: { questions: [1, 2].slice(0, ready).map(question) } };
    if (path === '/assessments/save-answer') return { status: saveStatus, data: {} };
    return { status: submitStatus, data: { error: 'Not ready' } };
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

beforeEach(() => { ready = 1; saveStatus = 200; submitStatus = 200; store.dispatch(apiSlice.util.resetApiState()); });
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

test('the test cannot be submitted before every question has arrived', async () => {
  setup();
  fireEvent.click(await screen.findByRole('radio', { name: 'Yes' }));
  expect(screen.queryByRole('button', { name: /submit assessment/i })).toBeNull();
  ready = 2;
  const next = await screen.findByRole('button', { name: /confirm & next/i }, { timeout: 3000 });
  fireEvent.click(next);
  expect(await screen.findByText('Question 2')).toBeTruthy();
  expect(screen.getByRole('button', { name: /submit assessment/i })).toBeTruthy();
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
