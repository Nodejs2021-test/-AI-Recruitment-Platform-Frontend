import axios, { type AxiosError, type InternalAxiosRequestConfig } from 'axios';
import { API_URL, ENDPOINTS } from '@/services/endpoints.js';

const ACCESS_TOKEN = 'access_token';
const REFRESH_TOKEN = 'refresh_token';
const USER_DATA = 'user_data';

type Listener = () => void;
const listeners = new Set<Listener>();
const notify = () => listeners.forEach((listener) => listener());

export const getAccessToken = () => localStorage.getItem(ACCESS_TOKEN);

export const getStoredUser = () => {
  const stored = localStorage.getItem(USER_DATA);
  if (!stored || !getAccessToken()) return null;
  try {
    return JSON.parse(stored);
  } catch {
    clearSession();
    return null;
  }
};

export const saveSession = (session: { accessToken: string; refreshToken: string; user: object }) => {
  localStorage.setItem(ACCESS_TOKEN, session.accessToken);
  localStorage.setItem(REFRESH_TOKEN, session.refreshToken);
  localStorage.setItem(USER_DATA, JSON.stringify(session.user));
  notify();
};

export const saveStoredUser = (user: object) => {
  localStorage.setItem(USER_DATA, JSON.stringify(user));
  notify();
};

export function clearSession() {
  [ACCESS_TOKEN, REFRESH_TOKEN, USER_DATA].forEach((key) => localStorage.removeItem(key));
  notify();
}

/** Runs the listener when the session changes in this tab or in another one. */
export const subscribeToSession = (listener: Listener) => {
  const onStorage = (event: StorageEvent) => {
    if (event.key === null || event.key === USER_DATA || event.key === ACCESS_TOKEN) listener();
  };
  listeners.add(listener);
  window.addEventListener('storage', onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener('storage', onStorage);
  };
};

// A plain client, so a failed refresh never triggers another refresh.
const authClient = axios.create({ baseURL: API_URL });

const requestNewToken = async (rejectedToken: string | null): Promise<string | null> => {
  // Another request or tab may already have replaced the rejected token.
  const current = getAccessToken();
  if (current && current !== rejectedToken) return current;

  const refreshToken = localStorage.getItem(REFRESH_TOKEN);
  if (!refreshToken) {
    if (current) clearSession();
    return null;
  }

  // Signing out or in while the refresh is running must win over its result.
  const isStillCurrent = () => localStorage.getItem(REFRESH_TOKEN) === refreshToken;
  try {
    const { data } = await authClient.post(ENDPOINTS.auth.refresh, { refreshToken });
    if (!isStillCurrent()) return null;
    localStorage.setItem(ACCESS_TOKEN, data.accessToken);
    if (data.refreshToken) localStorage.setItem(REFRESH_TOKEN, data.refreshToken);
    return data.accessToken;
  } catch (error) {
    // Only a rejected refresh token ends the session. An outage does not.
    const status = (error as AxiosError).response?.status;
    if ((status === 400 || status === 401) && isStillCurrent()) clearSession();
    return null;
  }
};

let refreshing: Promise<string | null> | null = null;

/** Returns a usable access token, sharing one refresh between all requests and tabs. */
export const refreshAccessToken = (rejectedToken: string | null) => {
  if (!refreshing) {
    const run = () => requestNewToken(rejectedToken);
    refreshing = Promise.resolve(navigator.locks ? navigator.locks.request('session-refresh', run) : run())
      .finally(() => { refreshing = null; });
  }
  return refreshing;
};

/** Signing in, registering and signing out answer 401 for their own reasons. */
export const canRefreshFor = (url = '') =>
  ![ENDPOINTS.auth.login, ENDPOINTS.auth.register, ENDPOINTS.auth.refresh, ENDPOINTS.auth.logout, ENDPOINTS.auth.forgotPassword].some((path) => url.includes(path));

/** Ends the session here at once. The server is told in the background. */
export const endSession = () => {
  const token = getAccessToken();
  clearSession();
  if (token) {
    authClient
      .post(ENDPOINTS.auth.logout, null, { headers: { Authorization: `Bearer ${token}` } })
      .catch(() => undefined);
  }
};

type RetriableRequest = InternalAxiosRequestConfig & { sessionToken?: string | null; retried?: boolean };

axios.defaults.baseURL = API_URL;

axios.interceptors.request.use((config: RetriableRequest) => {
  if (!config.headers.has('Authorization')) {
    config.sessionToken = getAccessToken();
    if (config.sessionToken) config.headers.set('Authorization', `Bearer ${config.sessionToken}`);
  }
  return config;
});

axios.interceptors.response.use(undefined, async (error: AxiosError) => {
  const request = error.config as RetriableRequest | undefined;
  if (error.response?.status === 401 && request?.sessionToken && !request.retried && canRefreshFor(request.url)) {
    const token = await refreshAccessToken(request.sessionToken);
    if (token) {
      request.retried = true;
      request.headers.delete('Authorization');
      return axios(request);
    }
  }
  return Promise.reject(error);
});
