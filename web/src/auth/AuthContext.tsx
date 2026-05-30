/**
 * AuthContext - holds "who is logged in" for the whole app.
 *
 * It stores the JWT in localStorage and the decoded user in React state. On a
 * page refresh it calls /auth/me to restore the session from the saved token.
 * Components read it with the useAuth() hook.
 */
import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { api, TOKEN_KEY } from '../lib/api';
import { AuthResponse, User, UserRole } from '../types';

interface RegisterInput {
  email: string;
  password: string;
  name: string;
  role: UserRole;
}

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (input: RegisterInput) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  // Restore session on first load.
  useEffect(() => {
    const token = localStorage.getItem(TOKEN_KEY);
    if (!token) {
      setLoading(false);
      return;
    }
    api
      .get<User>('/auth/me')
      .then((res) => setUser(res.data))
      .catch(() => localStorage.removeItem(TOKEN_KEY))
      .finally(() => setLoading(false));
  }, []);

  function applyAuth(data: AuthResponse) {
    localStorage.setItem(TOKEN_KEY, data.accessToken);
    setUser(data.user);
  }

  async function login(email: string, password: string) {
    const res = await api.post<AuthResponse>('/auth/login', { email, password });
    applyAuth(res.data);
  }

  async function register(input: RegisterInput) {
    const res = await api.post<AuthResponse>('/auth/register', input);
    applyAuth(res.data);
  }

  function logout() {
    localStorage.removeItem(TOKEN_KEY);
    setUser(null);
    window.location.href = '/login';
  }

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside <AuthProvider>');
  }
  return ctx;
}
