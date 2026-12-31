import { apiSlice } from '@/services/api.js';
import { ENDPOINTS } from '@/services/endpoints.js';

export const authApi = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    changePassword: builder.mutation<any, { newPassword: string }>({
      query: (data) => ({
        url: ENDPOINTS.auth.changePassword,
        method: 'PUT',
        body: data,
      }),
    }),
  }),
  overrideExisting: false,
});

export const {
  useChangePasswordMutation,
} = authApi;
