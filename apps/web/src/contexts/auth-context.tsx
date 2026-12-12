import {
  createContext,
  use,
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import type { Role, UserDto } from '@repo/shared';
import type { LoginInput, RegisterInput } from '@repo/validation';
import { authApi } from '@/services/auth.service';
import { onSessionChange, refreshAccessToken } from '@/services/http';

export type AuthStatus = 'loading' | 'authenticated' | 'unauthenticated';

export interface AuthContextValue {
  status: AuthStatus;
  user: UserDto | null;
  login: (input: LoginInput) => Promise<UserDto>;
  register: (input: RegisterInput) => Promise<UserDto>;
  logout: () => Promise<void>;
  /** Replace the cached user (e.g. after editing the profile). */
  setUser: (user: UserDto) => void;
  hasRole: (...roles: Role[]) => boolean;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUserState] = useState<UserDto | null>(null);
  const [status, setStatus] = useState<AuthStatus>('loading');

  const applyUser = useCallback((next: UserDto | null) => {
    setUserState(next);
    setStatus(next ? 'authenticated' : 'unauthenticated');
  }, []);

  // Keep state in sync with background refreshes (and failures) done by the HTTP client.
  useEffect(() => onSessionChange((session) => applyUser(session?.user ?? null)), [applyUser]);

  // Restore the session on page load using the HttpOnly refresh cookie.
  useEffect(() => {
    void refreshAccessToken();
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      status,
      user,
      async login(input) {
        const session = await authApi.login(input);
        applyUser(session.user);
        return session.user;
      },
      async register(input) {
        const session = await authApi.register(input);
        applyUser(session.user);
        return session.user;
      },
      async logout() {
        try {
          await authApi.logout();
        } finally {
          applyUser(null);
        }
      },
      setUser: (next) => applyUser(next),
      hasRole: (...roles) => !!user && user.roles.some((held) => roles.includes(held)),
    }),
    [status, user, applyUser],
  );

  return <AuthContext value={value}>{children}</AuthContext>;
}

export function useAuth(): AuthContextValue {
  const context = use(AuthContext);
  if (!context) throw new Error('useAuth must be used inside <AuthProvider>');
  return context;
}
