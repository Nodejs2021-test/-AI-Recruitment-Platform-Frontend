import { Provider } from 'react-redux';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import { store } from '@/store/index.js';
import { installFakeServer } from '@/test/fakeServer.js';
import { AuthProvider } from '@/features/auth/components/AuthProvider.js';
import { CandidateTestsPage } from '@/features/assessments/pages/CandidateTestsPage.js';
import { CandidateDashboardPage } from '@/features/candidates/pages/CandidateDashboardPage.js';

afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

test('the menu stays complete on My Tests and opens the Resume Optimizer', async () => {
  installFakeServer(({ path }) => {
    if (path === '/candidates/applications') return { status: 200, data: [{ id: 1, status: 'SHORTLISTED', job: { title: 'Engineer', requiredSkills: [] } }] };
    if (path === '/jobs') return { status: 200, data: [] };
    return { status: 200, data: {} };
  });
  render(
    <Provider store={store}>
      <MemoryRouter initialEntries={['/candidate-dashboard']}>
        <AuthProvider>
          <Routes>
            <Route path="/candidate-dashboard" element={<CandidateDashboardPage />} />
            <Route path="/candidate/tests" element={<CandidateTestsPage />} />
          </Routes>
        </AuthProvider>
      </MemoryRouter>
    </Provider>,
  );
  const menu = () => within(screen.getByRole('navigation', { name: 'Main' }));
  const labels = () => menu().getAllByRole('button').map((item) => item.getAttribute('aria-label'));

  await menu().findByRole('button', { name: 'Availability' });
  const before = labels();
  fireEvent.click(menu().getByRole('button', { name: 'My Tests' }));
  expect(await screen.findByText('My Assessment History')).toBeTruthy();
  expect(labels()).toEqual(before);
  expect(before).toContain('Resume Optimizer');

  fireEvent.click(menu().getByRole('button', { name: 'Resume Optimizer' }));
  expect(await screen.findByLabelText('Job posting')).toBeTruthy();
  expect(menu().getByRole('button', { name: 'Resume Optimizer' }).getAttribute('aria-current')).toBe('page');
});
