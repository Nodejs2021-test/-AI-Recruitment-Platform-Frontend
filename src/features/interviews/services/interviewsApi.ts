import { apiSlice } from '@/services/api.js';
import { ENDPOINTS } from '@/services/endpoints.js';

export const interviewsApi = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    getInterviewSlots: builder.query<any[], void>({
      query: () => ENDPOINTS.interviews.slots,
      providesTags: ['Slots'],
    }),
    getScheduledInterviews: builder.query<any[], void>({
      query: () => ENDPOINTS.interviews.scheduled,
      providesTags: ['Scheduled'],
    }),
    getReminderLogs: builder.query<any[], number>({
      query: (id) => ENDPOINTS.interviews.reminders(id),
      providesTags: ['ReminderLogs'],
    }),
    getDashboardMetrics: builder.query<any, void>({
      query: () => ENDPOINTS.interviews.dashboardMetrics,
      providesTags: ['Metrics'],
    }),
    getApplicantSlots: builder.query<any[], number>({
      query: (candidateId) => ENDPOINTS.interviews.applicantSlots(candidateId),
      providesTags: ['ApplicantSlots'],
    }),
    submitSlots: builder.mutation<any, { date: string; timeSlot: string; timeZone: string }[]>({
      query: (slots) => ({
        url: ENDPOINTS.interviews.slots,
        method: 'POST',
        body: { slots },
      }),
      invalidatesTags: ['Slots'],
    }),
    sendReminder: builder.mutation<any, { id: number; date?: string; timeSlot?: string; interviewRound: string; interviewMode: string; meetingLink?: string; venue?: string; additionalInstructions: string; customMessage: string }>({
      query: ({ id, ...body }) => ({
        url: ENDPOINTS.interviews.reminder(id),
        method: 'POST',
        body,
      }),
      invalidatesTags: ['ReminderLogs', 'Scheduled'],
    }),
    bookInterview: builder.mutation<any, { applicationId: number; slotId: number; interviewerName: string; interviewerEmail: string; meetingLink: string }>({
      query: (data) => ({
        url: ENDPOINTS.interviews.schedule,
        method: 'POST',
        body: data,
      }),
      invalidatesTags: ['ApplicantSlots', 'Scheduled', 'Metrics', 'ApplicantDetails', 'Slots'],
    }),
    respondToInterviewRequest: builder.mutation<any, { id: number; decision: 'ACCEPT' | 'REJECT'; notes?: string }>({
      query: ({ id, ...body }) => ({ url: ENDPOINTS.interviews.approval(id), method: 'POST', body }),
      invalidatesTags: ['Scheduled', 'Slots', 'ApplicantSlots', 'Metrics', 'ApplicantDetails'],
    }),
    suggestInterviewAlternative: builder.mutation<any, { id: number; date: string; timeSlot: string; timeZone: string; notes?: string }>({
      query: ({ id, ...body }) => ({ url: ENDPOINTS.interviews.alternative(id), method: 'POST', body }),
      invalidatesTags: ['Scheduled', 'ApplicantSlots'],
    }),
    acceptInterviewAlternative: builder.mutation<any, number>({
      query: (id) => ({ url: ENDPOINTS.interviews.acceptAlternative(id), method: 'POST' }),
      invalidatesTags: ['Scheduled', 'Slots', 'ApplicantSlots', 'Metrics', 'ApplicantDetails'],
    }),
    confirmInterview: builder.mutation<any, number>({
      query: (id) => ({ url: ENDPOINTS.interviews.confirm(id), method: 'POST' }),
      invalidatesTags: ['Scheduled', 'Metrics', 'Applicants', 'ApplicantDetails'],
    }),
    cancelInterview: builder.mutation<any, number>({
      query: (id) => ({ url: ENDPOINTS.interviews.cancel(id), method: 'POST' }),
      invalidatesTags: ['Scheduled', 'Slots', 'ApplicantSlots', 'Metrics', 'ApplicantDetails'],
    }),
    retryInterviewEvaluation: builder.mutation<any, number>({
      query: (id) => ({ url: ENDPOINTS.interviews.evaluation(id), method: 'POST' }),
      invalidatesTags: ['Scheduled', 'ApplicantDetails'],
    }),
    getAuditLogs: builder.query<any[], void>({
      query: () => ENDPOINTS.interviews.auditLogs,
      providesTags: ['AuditLogs'],
    }),
  }),
  overrideExisting: false,
});

export const {
  useGetInterviewSlotsQuery,
  useGetScheduledInterviewsQuery,
  useGetReminderLogsQuery,
  useGetDashboardMetricsQuery,
  useGetApplicantSlotsQuery,
  useSubmitSlotsMutation,
  useSendReminderMutation,
  useBookInterviewMutation,
  useRespondToInterviewRequestMutation,
  useSuggestInterviewAlternativeMutation,
  useAcceptInterviewAlternativeMutation,
  useConfirmInterviewMutation,
  useCancelInterviewMutation,
  useRetryInterviewEvaluationMutation,
  useGetAuditLogsQuery,
} = interviewsApi;
