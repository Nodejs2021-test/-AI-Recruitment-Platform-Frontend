import { apiSlice } from '@/services/api.js';
import { ENDPOINTS } from '@/services/endpoints.js';

export const assessmentApi = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    startAssessment: builder.mutation<any, number>({
      query: (applicationId) => ({
        url: ENDPOINTS.assessments.start,
        method: 'POST',
        body: { applicationId },
      }),
    }),
    saveAnswer: builder.mutation<any, { assessmentId: number; questionId: number; selectedOption: string; timeSpent?: number }>({
      query: (data) => ({
        url: ENDPOINTS.assessments.saveAnswer,
        method: 'POST',
        body: data,
      }),
    }),
    submitAssessment: builder.mutation<any, { assessmentId: number }>({
      query: (data) => ({
        url: ENDPOINTS.assessments.submit,
        method: 'POST',
        body: data,
      }),
      invalidatesTags: ['Applications'],
    }),
    getCandidateTests: builder.query<{ tests: any[] }, void>({
      query: () => ENDPOINTS.assessments.candidateTests,
      providesTags: ['Applications'],
    }),
    getTestReport: builder.query<any, number>({
      query: (applicationId) => ENDPOINTS.assessments.report(applicationId),
      providesTags: ['TestReport'],
    }),
    retryReportAnalysis: builder.mutation<any, number>({
      query: (applicationId) => ({ url: ENDPOINTS.assessments.reportAnalysis(applicationId), method: 'POST' }),
      invalidatesTags: ['TestReport'],
    }),
    getAdminTests: builder.query<{ tests: any[] }, Record<string, string>>({
      query: (params) => ({
        url: ENDPOINTS.assessments.adminTests,
        params,
      }),
    }),
  }),
  overrideExisting: false,
});

export const {
  useStartAssessmentMutation,
  useSaveAnswerMutation,
  useSubmitAssessmentMutation,
  useGetCandidateTestsQuery,
  useGetTestReportQuery,
  useRetryReportAnalysisMutation,
  useGetAdminTestsQuery,
} = assessmentApi;

