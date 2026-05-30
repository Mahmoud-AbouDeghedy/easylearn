// The single axios instance the whole app uses to talk to the gateway.
import axios from 'axios';

const baseURL = import.meta.env.VITE_API_URL ?? 'http://localhost:4000/api';

export const TOKEN_KEY = 'easylearn_token';

export const api = axios.create({ baseURL });

// --- Request interceptor: attach the JWT to every request --------------------
api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// --- Response interceptor: if the token is rejected, log out -----------------
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error?.response?.status === 401) {
      localStorage.removeItem(TOKEN_KEY);
      // Avoid redirect loops if we're already on the login page.
      if (!window.location.pathname.startsWith('/login')) {
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  },
);

// Turn an axios error into a human-friendly message. Our API returns either a
// string message or an array of validation messages.
export function errorMessage(err: unknown): string {
  const anyErr = err as any;
  const message = anyErr?.response?.data?.message;
  if (Array.isArray(message)) return message.join(', ');
  if (typeof message === 'string') return message;
  return anyErr?.message ?? 'Something went wrong. Please try again.';
}
