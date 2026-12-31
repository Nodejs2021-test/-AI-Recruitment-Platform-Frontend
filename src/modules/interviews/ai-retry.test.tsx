import { Provider } from 'react-redux';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import { store } from '@/store/index.js';
import { installFakeServer } from '@/test/fake-server.js';
import { TestReportDetails } from '@/modules/assessment/test-report-details.component.js';
import { InterviewReminderModal } from './interview-reminder-modal.component.js';

afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

const openInterview = (evaluationReport: any) => render(
  <Provider store={store}>
    <InterviewReminderModal
      isDetailsModalOpen onOpenChange={() => {}} selectedInterview={{ id: 30, status: 'COMPLETED', evaluationReport }}
      reminderForm={{}} setReminderForm={() => {}} onSendReminder={() => {}} isSendingReminder={false} reminderLogs={[]}
    />
  </Provider>
);

test('a failed interview evaluation is stated and can be requested again', async () => {
  const requests = installFakeServer(() => ({ status: 200, data: {} }));
  openInterview({ evaluationStatus: 'FAILED', recommendation: 'Needs Manual Review' });
  expect(screen.getByText(/isn't available yet/)).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
  await waitFor(() => expect(requests.map((r) => r.path)).toEqual(['/interviews/30/evaluation']));
});

test('a finished evaluation is shown as before', () => {
  openInterview({ technicalKnowledge: 'Solid', recommendation: 'Hire' });
  expect(screen.getByText('Solid')).toBeTruthy();
  expect(screen.queryByRole('button', { name: 'Try again' })).toBeNull();
});

const report = { aiSkillAnalysis: { available: false, strengths: [], areasForImprovement: [] }, skillResults: [{ skill: 'SQL', correct: 1, total: 2, rating: 5, candidateRating: 8 }] };
const openSkills = () => fireEvent.mouseDown(screen.getByRole('tab', { name: 'Skill Results' }), { button: 0 });

test('a report without AI analysis shows results and only lets HR ask for it again', () => {
  const retry = vi.fn();
  const { rerender } = render(<TestReportDetails report={report} onRetryAnalysis={retry} />);
  openSkills();
  expect(screen.getByText('1 of 2 correct')).toBeTruthy();
  expect(screen.getByText(/AI analysis isn't available yet/)).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
  expect(retry).toHaveBeenCalled();
  rerender(<TestReportDetails report={report} />);
  expect(screen.queryByRole('button', { name: 'Try again' })).toBeNull();
});
