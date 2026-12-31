import { apiSlice } from '@/services/api.js';
import { ENDPOINTS } from '@/services/endpoints.js';

export interface CvAnalysis {
  status: 'COMPLETED' | 'FAILED';
  message: string | null;
  skills: { name: string; rating: number }[];
}

export const candidatesApi = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    getCandidateApplications: builder.query<any[], void>({
      query: () => ENDPOINTS.candidates.applications,
      providesTags: ['Applications'],
    }),
    getCandidateProfile: builder.query<any, void>({
      query: () => ENDPOINTS.candidates.profile,
      providesTags: ['Profile'],
    }),
    getApplicants: builder.query<any[], void>({
      query: () => ENDPOINTS.candidates.applicants,
      providesTags: ['Applicants'],
    }),
    getApplicantDetails: builder.query<any, number>({
      query: (id) => ENDPOINTS.candidates.applicant(id),
      providesTags: ['ApplicantDetails'],
    }),
    getRejectionFeedback: builder.query<{ feedback: string }, number>({
      query: (id) => ENDPOINTS.candidates.rejectionFeedback(id),
    }),
    rateSkills: builder.mutation<any, { applicationId: number; ratings: any[] }>({
      query: (data) => ({
        url: ENDPOINTS.candidates.rateSkills,
        method: 'POST',
        body: data,
      }),
      invalidatesTags: ['Applications', 'Profile'],
    }),
    updateProfile: builder.mutation<any, { fullName: string; phoneNumber: string }>({
      query: (data) => ({
        url: ENDPOINTS.candidates.profile,
        method: 'PUT',
        body: data,
      }),
      invalidatesTags: ['Profile'],
    }),
    applyJob: builder.mutation<any, { jobId: number }>({
      query: (data) => ({
        url: ENDPOINTS.candidates.apply,
        method: 'POST',
        body: data,
      }),
      invalidatesTags: ['Applications', 'Applicants', 'Metrics'],
    }),
    updateCv: builder.mutation<any, FormData>({
      query: (formData) => ({
        url: ENDPOINTS.candidates.updateCv,
        method: 'POST',
        body: formData,
      }),
      invalidatesTags: ['Profile', 'Applications'],
    }),
    analyzeCv: builder.mutation<any, { applicationId?: number }>({
      query: (data) => ({
        url: ENDPOINTS.candidates.analyzeCv,
        method: 'POST',
        body: data,
      }),
      invalidatesTags: ['Profile', 'Applications'],
    }),
    upgradeCandidate: builder.mutation<any, void>({
      query: () => ({
        url: ENDPOINTS.candidates.upgrade,
        method: 'POST',
      }),
      invalidatesTags: ['Profile'],
    }),
    addNote: builder.mutation<any, { id: number; note: string }>({
      query: ({ id, note }) => ({
        url: ENDPOINTS.candidates.applicantNotes(id),
        method: 'POST',
        body: { note },
      }),
      invalidatesTags: ['ApplicantDetails'],
    }),
    updateStatus: builder.mutation<any, { id: number; status: string; notes?: string }>({
      query: ({ id, ...body }) => ({
        url: ENDPOINTS.candidates.applicantStatus(id),
        method: 'PUT',
        body,
      }),
      invalidatesTags: ['Applicants', 'Scheduled', 'Metrics', 'ApplicantDetails'],
    }),
    matchResume: builder.mutation<any, FormData>({
      query: (formData) => ({
        url: ENDPOINTS.candidates.matchResume,
        method: 'POST',
        body: formData,
      }),
    }),
    optimizeResume: builder.mutation<any, { jobDescription: string; originalResumeText: string }>({
      query: (data) => ({
        url: ENDPOINTS.candidates.optimizeResume,
        method: 'POST',
        body: data,
      }),
    }),
    deleteAccount: builder.mutation<any, void>({
      query: () => ({
        url: ENDPOINTS.candidates.profile,
        method: 'DELETE',
      }),
    }),
  }),
  overrideExisting: false,
});

export const {
  useGetCandidateApplicationsQuery,
  useGetCandidateProfileQuery,
  useGetApplicantsQuery,
  useGetApplicantDetailsQuery,
  useLazyGetRejectionFeedbackQuery,
  useRateSkillsMutation,
  useUpdateProfileMutation,
  useApplyJobMutation,
  useUpdateCvMutation,
  useAnalyzeCvMutation,
  useUpgradeCandidateMutation,
  useAddNoteMutation,
  useUpdateStatusMutation,
  useMatchResumeMutation,
  useOptimizeResumeMutation,
  useDeleteAccountMutation,
} = candidatesApi;
