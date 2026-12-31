import { configureStore } from '@reduxjs/toolkit';
import axios from 'axios';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { installFakeServer, type FakeHandler } from '@/test/fakeServer.js';

const user = { id: 1, role: 'CANDIDATE', fullName: 'Cand One' };
const load = async (handler: FakeHandler) => {
  vi.resetModules();
  const requests = installFakeServer(handler);
  axios.interceptors.request.clear();
  axios.interceptors.response.clear();
  // The authClient copies the adapter when it is created, so the server comes first.
  const { default: freshAxios } = await import('axios');
  freshAxios.defaults.adapter = axios.defaults.adapter;
  const session = await import('@/services/session.js');
  const { apiSlice } = await import('@/services/api.js');
  const api = apiSlice.injectEndpoints({ endpoints: (b) => ({ read: b.query<any, string>({ query: (path) => path }) }) });
  const store = configureStore({ reducer: { api: apiSlice.reducer }, middleware: (m) => m().concat(apiSlice.middleware) });
  const read = (path: string) => store.dispatch(api.endpoints.read.initiate(path));
  return { requests, session, read, axios: freshAxios };
};

/** Accepts only token "new". Refreshing "r1" gives it out. */
const expiredServer = (refresh: () => { status: number; data?: any }): FakeHandler => async ({ path, token }) => {
  await new Promise((resolve) => setTimeout(resolve, 5));
  if (path === '/auth/refresh') return refresh();
  return token === 'new' ? { status: 200, data: { path } } : { status: 401, data: { error: 'Invalid or expired token' } };
};
const refreshed = () => ({ status: 200, data: { accessToken: 'new', refreshToken: 'r2' } });

beforeEach(() => {
  localStorage.clear();
  localStorage.setItem('access_token', 'old');
  localStorage.setItem('refresh_token', 'r1');
  localStorage.setItem('user_data', JSON.stringify(user));
});
afterEach(() => vi.unstubAllGlobals());

test('parallel requests share one refresh and all succeed', async () => {
  const { requests, read, axios } = await load(expiredServer(refreshed));
  const [a, b, c] = await Promise.all([read('/a'), read('/b'), axios.get('/c')]);
  expect([a.data.path, b.data.path, c.data.path]).toEqual(['/a', '/b', '/c']);
  expect(requests.filter((r) => r.path === '/auth/refresh')).toHaveLength(1);
  expect(localStorage.getItem('refresh_token')).toBe('r2');
});

test('a rejected refresh signs the user out without looping', async () => {
  const { requests, session, read } = await load(expiredServer(() => ({ status: 401 })));
  const listener = vi.fn();
  session.subscribeToSession(listener);
  expect((await read('/a')).isError).toBe(true);
  expect(session.getStoredUser()).toBeNull();
  expect(listener).toHaveBeenCalled();
  expect(requests).toHaveLength(2);
});

test('an outage while refreshing keeps the user signed in', async () => {
  const { session, read } = await load(expiredServer(() => ({ status: 503 })));
  expect((await read('/a')).isError).toBe(true);
  expect(session.getStoredUser()).toEqual(user);
});

test('a forbidden page does not refresh or sign out', async () => {
  const { requests, session, read } = await load(() => ({ status: 403 }));
  await read('/a');
  expect(requests).toHaveLength(1);
  expect(session.getStoredUser()).toEqual(user);
});

test('logout clears everything at once, even when the server never answers', async () => {
  const { requests, session } = await load(() => new Promise(() => {}));
  session.endSession();
  expect(localStorage).toHaveLength(0);
  await vi.waitFor(() => expect(requests).toMatchObject([{ path: '/auth/logout', token: 'old' }]));
});

test('logout during a refresh is not undone by its result', async () => {
  const { session, read } = await load(expiredServer(refreshed));
  const pending = read('/a');
  await new Promise((resolve) => setTimeout(resolve, 8));
  session.endSession();
  await pending;
  expect(localStorage).toHaveLength(0);
});

test('logging out in another tab is noticed here', async () => {
  const { session } = await load(() => ({ status: 200 }));
  const seen: unknown[] = [];
  session.subscribeToSession(() => seen.push(session.getStoredUser()));
  localStorage.clear();
  window.dispatchEvent(new StorageEvent('storage', { key: 'access_token' }));
  expect(seen).toEqual([null]);
});

test('a wrong password does not start a refresh', async () => {
  const { requests, axios } = await load(() => ({ status: 401 }));
  await expect(axios.post('/auth/login', {})).rejects.toThrow();
  expect(requests).toHaveLength(1);
});
