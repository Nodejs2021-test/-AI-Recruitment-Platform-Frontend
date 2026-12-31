import axios, { type InternalAxiosRequestConfig } from 'axios';
import { vi } from 'vitest';

export interface FakeRequest { method: string; path: string; token: string | null; body: any }
export type FakeHandler = (request: FakeRequest) => { status: number; data?: any } | Promise<{ status: number; data?: any }>;

/** Answers both axios and fetch requests from one handler and records them. */
export const installFakeServer = (handler: FakeHandler) => {
  const requests: FakeRequest[] = [];
  const answer = async (request: FakeRequest) => {
    requests.push(request);
    return handler(request);
  };
  const toPath = (url: string) => new URL(url).pathname.replace('/api', '');
  const toToken = (header?: string | null) => header?.replace('Bearer ', '') ?? null;
  const toBody = (body: any) => (typeof body === 'string' ? JSON.parse(body) : body);

  axios.defaults.adapter = async (config: InternalAxiosRequestConfig) => {
    const { status, data } = await answer({
      method: config.method!.toUpperCase(),
      path: toPath(axios.getUri(config)),
      token: toToken(config.headers.get('Authorization') as string | null),
      body: toBody(config.data),
    });
    const response = { status, data, statusText: '', headers: {}, config };
    if (status >= 400) throw new axios.AxiosError('failed', undefined, config, null, response);
    return response;
  };

  vi.stubGlobal('fetch', async (input: Request) => {
    const text = await input.text();
    const { status, data } = await answer({
      method: input.method, path: toPath(input.url), token: toToken(input.headers.get('Authorization')), body: text ? toBody(text) : undefined,
    });
    return new Response(JSON.stringify(data ?? null), { status, headers: { 'Content-Type': 'application/json' } });
  });
  return requests;
};
