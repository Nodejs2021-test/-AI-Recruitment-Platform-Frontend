import { apiSlice } from '@/services/api.js';
import { ENDPOINTS } from '@/services/endpoints.js';
import type { Job, JobFormValues } from '@/features/jobs/types/job.js';

type SaveJob = Omit<JobFormValues, 'requiredSkills'> & { requiredSkills: string[] };

export const jobsApi = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    getJobs: builder.query<Job[], Record<string, unknown>>({
      query: (params) => ({
        url: ENDPOINTS.jobs.list,
        params,
      }),
      providesTags: ['Jobs'],
    }),
    updateJob: builder.mutation<any, SaveJob & { id: number }>({
      query: ({ id, ...body }) => ({
        url: ENDPOINTS.jobs.byId(id),
        method: 'PUT',
        body,
      }),
      invalidatesTags: ['Jobs'],
    }),
    createJob: builder.mutation<any, SaveJob>({
      query: (data) => ({
        url: ENDPOINTS.jobs.list,
        method: 'POST',
        body: data,
      }),
      invalidatesTags: ['Jobs', 'Metrics'],
    }),
    deleteJob: builder.mutation<any, number>({
      query: (id) => ({
        url: ENDPOINTS.jobs.byId(id),
        method: 'DELETE',
      }),
      invalidatesTags: ['Jobs', 'Metrics'],
    }),
    parseJd: builder.mutation<any, FormData>({
      query: (formData) => ({
        url: ENDPOINTS.jobs.parseJd,
        method: 'POST',
        body: formData,
      }),
    }),
  }),
  overrideExisting: false,
});

export const {
  useGetJobsQuery,
  useUpdateJobMutation,
  useCreateJobMutation,
  useDeleteJobMutation,
  useParseJdMutation,
} = jobsApi;
