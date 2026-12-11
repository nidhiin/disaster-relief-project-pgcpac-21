import { RadioIcon, SendIcon, UsersIcon, ZapIcon } from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { toast } from 'sonner';
import { ROLES, type ChatMessagePayload, type NotificationPayload } from '@repo/shared';
import { Badge } from '@repo/ui/components/badge';
import { Button } from '@repo/ui/components/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@repo/ui/components/card';
import { Field, FieldGroup, FieldLabel } from '@repo/ui/components/field';
import { Input } from '@repo/ui/components/input';
import { ScrollArea } from '@repo/ui/components/scroll-area';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@repo/ui/components/select';
import { PageHeader } from '@/components/page-header';
import { useAuth } from '@/contexts/auth-context';
import { useSocket } from '@/contexts/socket-context';
import { useDocumentTitle } from '@/hooks/use-document-title';

const timeFormat = new Intl.DateTimeFormat(undefined, { timeStyle: 'medium' });

/** DEMO: authenticated Socket.IO with typed events from @repo/shared. */
export function RealtimeExamplePage() {
  useDocumentTitle('Real-time example');
  const { socket, status } = useSocket();
  const { user, hasRole } = useAuth();
  const [online, setOnline] = useState<number | null>(null);
  const [latency, setLatency] = useState<number | null>(null);
  const [messages, setMessages] = useState<ChatMessagePayload[]>([]);
  const [notifications, setNotifications] = useState<NotificationPayload[]>([]);
  const [text, setText] = useState('');
  const [broadcast, setBroadcast] = useState({
    title: '',
    message: '',
    level: 'info' as NotificationPayload['level'],
  });
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!socket) return;
    const onPresence = ({ online: count }: { online: number }) => setOnline(count);
    const onChat = (m: ChatMessagePayload) => setMessages((prev) => [...prev.slice(-49), m]);
    const onNotification = (n: NotificationPayload) =>
      setNotifications((prev) => [n, ...prev].slice(0, 10));
    socket.on('presence:count', onPresence);
    socket.on('chat:message', onChat);
    socket.on('notification:new', onNotification);
    return () => {
      socket.off('presence:count', onPresence);
      socket.off('chat:message', onChat);
      socket.off('notification:new', onNotification);
    };
  }, [socket]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ block: 'nearest' });
  }, [messages]);

  const connected = status === 'connected' && socket;

  async function ping() {
    if (!socket) return;
    const sentAt = Date.now();
    try {
      await socket.timeout(5000).emitWithAck('ping', { sentAt });
      setLatency(Date.now() - sentAt);
    } catch {
      toast.error('Ping timed out');
    }
  }

  async function sendMessage(event: FormEvent) {
    event.preventDefault();
    if (!socket || !text.trim()) return;
    const result = await socket.timeout(5000).emitWithAck('chat:send', { text });
    if (result.ok) setText('');
    else toast.error(result.error);
  }

  async function sendBroadcast(event: FormEvent) {
    event.preventDefault();
    if (!socket) return;
    const result = await socket.timeout(5000).emitWithAck('notification:broadcast', broadcast);
    if (result.ok) setBroadcast((b) => ({ ...b, title: '', message: '' }));
    else toast.error(result.error);
  }

  return (
    <>
      <PageHeader
        title="Real-time"
        description="Socket.IO with JWT authentication, typed events, reconnection and token-expiry handling."
      />
      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardHeader>
            <CardDescription className="flex items-center gap-2">
              <RadioIcon className="size-4" aria-hidden="true" /> Connection
            </CardDescription>
            <CardTitle>
              <Badge variant={status === 'connected' ? 'secondary' : 'outline'}>{status}</Badge>
            </CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader>
            <CardDescription className="flex items-center gap-2">
              <UsersIcon className="size-4" aria-hidden="true" /> Connected clients
            </CardDescription>
            <CardTitle className="text-2xl tabular-nums">{online ?? '–'}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader>
            <CardDescription className="flex items-center gap-2">
              <ZapIcon className="size-4" aria-hidden="true" /> Round trip
            </CardDescription>
            <CardTitle className="flex items-center gap-3 text-2xl tabular-nums">
              {latency === null ? '–' : `${latency} ms`}
              <Button size="sm" variant="outline" onClick={ping} disabled={!connected}>
                Ping
              </Button>
            </CardTitle>
          </CardHeader>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Chat</CardTitle>
            <CardDescription>
              Open this page in two windows (or log in as another user) to see messages arrive.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ScrollArea className="h-64 rounded-md border p-3">
              <ul aria-live="polite" className="space-y-2">
                {messages.length === 0 ? (
                  <li className="text-sm text-muted-foreground">No messages yet.</li>
                ) : null}
                {messages.map((m) => (
                  <li key={m.id} className="text-sm">
                    <span className="font-medium">
                      {m.author.id === user?.id ? 'You' : m.author.name}
                    </span>{' '}
                    <span className="text-xs text-muted-foreground">
                      {timeFormat.format(new Date(m.createdAt))}
                    </span>
                    <p>{m.text}</p>
                  </li>
                ))}
              </ul>
              <div ref={bottomRef} />
            </ScrollArea>
          </CardContent>
          <CardFooter>
            <form onSubmit={sendMessage} className="flex w-full gap-2">
              <Input
                aria-label="Message"
                placeholder="Say hello…"
                value={text}
                maxLength={500}
                onChange={(e) => setText(e.target.value)}
                disabled={!connected}
              />
              <Button type="submit" disabled={!connected || !text.trim()} aria-label="Send message">
                <SendIcon />
              </Button>
            </form>
          </CardFooter>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Notifications</CardTitle>
            <CardDescription>
              Broadcasting is an <Badge variant="outline">ADMIN</Badge> event. The server rejects it
              for other roles, even if the form is shown.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <form onSubmit={sendBroadcast}>
              <FieldGroup>
                <div className="grid gap-3 sm:grid-cols-[1fr_8rem]">
                  <Field>
                    <FieldLabel htmlFor="nt-title">Title</FieldLabel>
                    <Input
                      id="nt-title"
                      value={broadcast.title}
                      onChange={(e) => setBroadcast((b) => ({ ...b, title: e.target.value }))}
                    />
                  </Field>
                  <Field>
                    <FieldLabel htmlFor="nt-level">Level</FieldLabel>
                    <Select
                      value={broadcast.level}
                      onValueChange={(level) =>
                        setBroadcast((b) => ({
                          ...b,
                          level: level as NotificationPayload['level'],
                        }))
                      }
                    >
                      <SelectTrigger id="nt-level">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {(['info', 'success', 'warning', 'error'] as const).map((level) => (
                          <SelectItem key={level} value={level} className="capitalize">
                            {level}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </Field>
                </div>
                <Field>
                  <FieldLabel htmlFor="nt-message">Message</FieldLabel>
                  <Input
                    id="nt-message"
                    value={broadcast.message}
                    onChange={(e) => setBroadcast((b) => ({ ...b, message: e.target.value }))}
                  />
                </Field>
                <Button
                  type="submit"
                  disabled={!connected || !broadcast.title || !broadcast.message}
                >
                  Broadcast to everyone {hasRole(ROLES.ADMIN) ? null : '(will be rejected)'}
                </Button>
              </FieldGroup>
            </form>
            <ul className="space-y-2" aria-live="polite">
              {notifications.length === 0 ? (
                <li className="text-sm text-muted-foreground">No notifications yet.</li>
              ) : null}
              {notifications.map((n) => (
                <li key={n.id} className="rounded-md border p-3 text-sm">
                  <div className="flex items-center gap-2">
                    <Badge variant="outline" className="capitalize">
                      {n.level}
                    </Badge>
                    <span className="font-medium">{n.title}</span>
                    <span className="ml-auto text-xs text-muted-foreground">
                      {timeFormat.format(new Date(n.createdAt))}
                    </span>
                  </div>
                  <p className="mt-1 text-muted-foreground">{n.message}</p>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      </div>
    </>
  );
}
