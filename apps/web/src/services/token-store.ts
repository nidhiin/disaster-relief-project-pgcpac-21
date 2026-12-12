/**
 * The access token lives ONLY in memory (never localStorage), so an XSS bug
 * cannot read a persisted credential. After a reload the session is restored
 * through the HttpOnly refresh-token cookie.
 */
type Listener = (token: string | null) => void;

let accessToken: string | null = null;
const listeners = new Set<Listener>();

export const tokenStore = {
  get: () => accessToken,
  set(token: string | null) {
    accessToken = token;
    listeners.forEach((listener) => listener(token));
  },
  clear() {
    tokenStore.set(null);
  },
  subscribe(listener: Listener) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
};
