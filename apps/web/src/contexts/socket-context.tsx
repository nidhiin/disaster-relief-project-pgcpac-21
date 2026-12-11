import { createContext, use, useEffect, useRef, useState, type ReactNode } from 'react';
import { toast } from 'sonner';
import { createSocket, type AppSocket } from '@/services/socket';
import { useAuth } from './auth-context';

export type SocketStatus = 'disconnected' | 'connecting' | 'connected';

interface SocketContextValue {
  socket: AppSocket | null;
  status: SocketStatus;
}

const SocketContext = createContext<SocketContextValue>({ socket: null, status: 'disconnected' });

/**
 * Opens ONE authenticated Socket.IO connection while the user is logged in
 * and shows server notifications as toasts.
 */
export function SocketProvider({ children }: { children: ReactNode }) {
  const { user, status: authStatus } = useAuth();
  const [socket, setSocket] = useState<AppSocket | null>(null);
  const [status, setStatus] = useState<SocketStatus>('disconnected');
  // Read at (re)connect time so a renamed user is reflected without reconnecting now.
  const nameRef = useRef(user?.name ?? '');
  useEffect(() => {
    nameRef.current = user?.name ?? '';
  }, [user?.name]);

  const userId = user?.id;
  useEffect(() => {
    if (authStatus !== 'authenticated' || !userId) return;

    const instance = createSocket(() => nameRef.current);
    const onConnect = () => setStatus('connected');
    const onDisconnect = () => setStatus('disconnected');
    instance.on('connect', onConnect);
    instance.on('disconnect', onDisconnect);
    instance.io.on('reconnect_attempt', () => setStatus('connecting'));
    instance.on('notification:new', (n) => {
      const show =
        n.level === 'error'
          ? toast.error
          : n.level === 'success'
            ? toast.success
            : n.level === 'warning'
              ? toast.warning
              : toast.info;
      show(n.title, { description: n.message });
    });

    setSocket(instance);
    setStatus('connecting');
    instance.connect();

    return () => {
      instance.removeAllListeners();
      instance.disconnect();
      setSocket(null);
      setStatus('disconnected');
    };
  }, [authStatus, userId]);

  return <SocketContext value={{ socket, status }}>{children}</SocketContext>;
}

export function useSocket(): SocketContextValue {
  return use(SocketContext);
}
