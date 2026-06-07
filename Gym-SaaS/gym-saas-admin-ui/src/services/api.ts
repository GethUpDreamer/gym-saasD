import axios from 'axios';
import { getAccessToken } from '../auth/auth-storage';

const envUrl = import.meta.env.VITE_API_URL as string | undefined;
const baseURL =
  envUrl && envUrl.trim() !== '' ? envUrl.trim() : 'http://localhost:3000';

export const api = axios.create({
  baseURL,
  timeout: 15000,
});

api.interceptors.request.use((config) => {
  const token = getAccessToken();
  if (token) {
    config.headers = config.headers ?? {};
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export function getApiErrorMessage(err: unknown, fallback: string): string {
  if (err && typeof err === 'object' && 'response' in err) {
    const res = (err as { response?: { data?: { message?: unknown } } }).response;
    const msg = res?.data?.message;
    if (typeof msg === 'string') return msg;
    if (Array.isArray(msg)) return msg.join(', ');
  }
  if (err instanceof Error && err.message) return err.message;
  return fallback;
}
