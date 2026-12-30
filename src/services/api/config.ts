const getBackendUrl = () => {
  const envUrl = import.meta.env.VITE_BACKEND_URL || import.meta.env.VITE_API_URL;
  if (envUrl) return envUrl.replace(/\/+$/, '').replace(/\/api$/, '');
  if (['localhost', '127.0.0.1'].includes(window.location.hostname)) return 'http://localhost:8001';
  return 'https://ai-recruitment-platform-lq78.onrender.com';
};

export const API_URL = `${getBackendUrl()}/api`;
