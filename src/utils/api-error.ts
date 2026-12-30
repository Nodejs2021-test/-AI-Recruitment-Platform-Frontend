const readBody = (error: any) => error?.data ?? error?.response?.data;

/** The server's own explanation, or the fallback. Works for RTK Query and axios errors. */
export const getApiErrorMessage = (error: any, fallback: string): string => {
  const message = readBody(error)?.error;
  return typeof message === 'string' && message ? message : fallback;
};

/** True when the AI provider failed, as opposed to the connection or the request itself. */
export const isAiError = (error: any): boolean => String(readBody(error)?.code ?? '').startsWith('AI_');
