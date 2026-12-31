import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';
import type { BaseQueryFn, FetchArgs, FetchBaseQueryError } from '@reduxjs/toolkit/query/react';
import { API_URL } from './endpoints.js';
import { canRefreshFor, getAccessToken, refreshAccessToken } from './session.js';

const rawBaseQuery = fetchBaseQuery({
  baseUrl: API_URL,
  prepareHeaders: (headers) => {
    const token = getAccessToken();
    if (token) headers.set('Authorization', `Bearer ${token}`);
    return headers;
  },
});

const baseQueryWithReauth: BaseQueryFn<
  string | FetchArgs,
  unknown,
  FetchBaseQueryError
> = async (args, api, extraOptions) => {
  const token = getAccessToken();
  const result = await rawBaseQuery(args, api, extraOptions);
  const url = typeof args === 'string' ? args : args.url;

  if (result.error?.status === 401 && token && canRefreshFor(url) && (await refreshAccessToken(token))) {
    return rawBaseQuery(args, api, extraOptions);
  }
  return result;
};

/** Each feature adds its own endpoints with injectEndpoints. */
export const apiSlice = createApi({
  reducerPath: 'api',
  baseQuery: baseQueryWithReauth,
  tagTypes: [
    'Applications', 'Profile', 'Slots', 'Scheduled', 'ReminderLogs', 'Metrics', 'Applicants', 'Jobs', 'AuditLogs',
    'ApplicantDetails', 'ApplicantSlots', 'TestReport',
  ],
  endpoints: () => ({}),
});
