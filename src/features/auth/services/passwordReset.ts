import axios from 'axios';
import { ENDPOINTS } from '@/services/endpoints.js';

// These calls run without a session, so they do not go through the shared API client.
export const requestPasswordReset = (email: string) => axios.post(ENDPOINTS.auth.forgotPassword, { email });

export const resetPassword = (token: string, newPassword: string) =>
  axios.put(ENDPOINTS.auth.changePassword, { newPassword }, { headers: { Authorization: `Bearer ${token}` } });

/** The reset link carries the token in the hash or in the query. */
export function getResetToken(): string | null {
  const query = new URLSearchParams(window.location.search);
  return new URLSearchParams(window.location.hash.slice(1)).get('access_token') || query.get('token') || query.get('access_token');
}
