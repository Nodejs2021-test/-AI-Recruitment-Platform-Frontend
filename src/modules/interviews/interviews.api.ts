import { apiSlice } from '@/services/api/baseApi.js';

export const interviewsApi = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    getInterviewSlots: builder.query<any[], void>({
      query: () => '/interviews/slots',
      providesTags: ['Slots'],
    }),
    getScheduledInterviews: builder.query<any[], void>({
      query: () => '/interviews/scheduled',
      providesTags: ['Scheduled'],
    }),
    getReminderLogs: builder.query<any[], number>({
      query: (id) => `/interviews/${id}/reminders`,
      providesTags: ['ReminderLogs'],
    }),
    getDashboardMetrics: builder.query<any, void>({
      query: () => '/interviews/dashboard-metrics',
      providesTags: ['Metrics'],
    }),
    getApplicantSlots: builder.query<any[], number>({
      query: (candidateId) => `/interviews/applicant/${candidateId}/slots`,
      providesTags: ['ApplicantSlots'],
    }),
    submitSlots: builder.mutation<any, { date: string; timeSlot: string; timeZone: string }[]>({
      query: (slots) => ({
        url: '/interviews/slots',
        method: 'POST',
        body: { slots },
      }),
      invalidatesTags: ['Slots'],
    }),
    sendReminder: builder.mutation<any, { id: number; date?: string; timeSlot?: string; interviewRound: string; interviewMode: string; meetingLink?: string; venue?: string; additionalInstructions: string; customMessage: string }>({
      query: ({ id, ...body }) => ({
        url: `/interviews/${id}/reminder`,
        method: 'POST',
        body,
      }),
      invalidatesTags: ['ReminderLogs', 'Scheduled'],
    }),
    bookInterview: builder.mutation<any, { applicationId: number; slotId: number; interviewerName: string; interviewerEmail: string; meetingLink: string }>({
      query: (data) => ({
        url: '/interviews/schedule',
        method: 'POST',
        body: data,
      }),
      invalidatesTags: ['ApplicantSlots', 'Scheduled', 'Metrics', 'ApplicantDetails', 'Slots'],
    }),
    respondToInterviewRequest: builder.mutation<any, { id: number; decision: 'ACCEPT' | 'REJECT'; notes?: string }>({
      query: ({ id, ...body }) => ({ url: `/interviews/${id}/approval`, method: 'POST', body }),
      invalidatesTags: ['Scheduled', 'Slots', 'ApplicantSlots', 'Metrics', 'ApplicantDetails'],
    }),
    suggestInterviewAlternative: builder.mutation<any, { id: number; date: string; timeSlot: string; timeZone: string; notes?: string }>({
      query: ({ id, ...body }) => ({ url: `/interviews/${id}/alternative`, method: 'POST', body }),
      invalidatesTags: ['Scheduled', 'ApplicantSlots'],
    }),
    acceptInterviewAlternative: builder.mutation<any, number>({
      query: (id) => ({ url: `/interviews/${id}/accept-alternative`, method: 'POST' }),
      invalidatesTags: ['Scheduled', 'Slots', 'ApplicantSlots', 'Metrics', 'ApplicantDetails'],
    }),
    confirmInterview: builder.mutation<any, number>({
      query: (id) => ({ url: `/interviews/${id}/confirm`, method: 'POST' }),
      invalidatesTags: ['Scheduled', 'Metrics', 'Applicants', 'ApplicantDetails'],
    }),
    cancelInterview: builder.mutation<any, number>({
      query: (id) => ({ url: `/interviews/${id}/cancel`, method: 'POST' }),
      invalidatesTags: ['Scheduled', 'Slots', 'ApplicantSlots', 'Metrics', 'ApplicantDetails'],
    }),
    retryInterviewEvaluation: builder.mutation<any, number>({
      query: (id) => ({ url: `/interviews/${id}/evaluation`, method: 'POST' }),
      invalidatesTags: ['Scheduled', 'ApplicantDetails'],
    }),
    getAuditLogs: builder.query<any[], void>({
      query: () => '/interviews/audit-logs',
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
