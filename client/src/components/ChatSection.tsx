import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { api } from '../api';
import type { ChatMessage, ChatSender, Trainee } from '../types';

interface Props {
  role: ChatSender;
  traineeId?: string;
  initialMessages?: ChatMessage[];
  onTraineeUpdated?: (trainee: Trainee) => void;
}

function sameMessages(a: ChatMessage[], b: ChatMessage[]): boolean {
  if (a.length !== b.length) return false;
  if (a.length === 0) return true;
  return a[a.length - 1].id === b[b.length - 1].id;
}

function hasUnseenCoachMessages(messages: ChatMessage[]): boolean {
  return messages.some((message) => message.sender === 'trainee' && !message.seenAt);
}

export function ChatSection({
  role,
  traineeId,
  initialMessages = [],
  onTraineeUpdated,
}: Props) {
  const [messages, setMessages] = useState<ChatMessage[]>(initialMessages);
  const [loading, setLoading] = useState(initialMessages.length === 0);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [hasNew, setHasNew] = useState(
    () => role === 'coach' && hasUnseenCoachMessages(initialMessages),
  );
  const listRef = useRef<HTMLDivElement>(null);
  const markingRef = useRef(false);

  const load = useCallback(
    async (quiet = false) => {
      try {
        const next =
          role === 'trainee'
            ? await api.listMyMessages()
            : await api.listMessages(traineeId ?? '');
        if (markingRef.current) return;
        setMessages((prev) => (sameMessages(prev, next) ? prev : next));
        if (role === 'coach') setHasNew(hasUnseenCoachMessages(next));
        if (!quiet) setError('');
      } catch (caught) {
        if (!quiet) {
          setError(caught instanceof Error ? caught.message : 'Could not load messages');
        }
      } finally {
        if (!quiet) setLoading(false);
      }
    },
    [role, traineeId],
  );

  useEffect(() => {
    void load();
    const timer = window.setInterval(() => void load(true), 4000);
    return () => window.clearInterval(timer);
  }, [load]);

  useEffect(() => {
    const node = listRef.current;
    if (node) node.scrollTop = node.scrollHeight;
  }, [messages.length]);

  const markSeen = useCallback(() => {
    if (role !== 'coach' || !traineeId || !hasNew || markingRef.current) return;

    markingRef.current = true;
    setHasNew(false);
    const now = new Date().toISOString();
    setMessages((prev) =>
      prev.map((message) =>
        message.sender === 'trainee' && !message.seenAt
          ? { ...message, seenAt: now }
          : message,
      ),
    );

    api
      .markMessagesSeen(traineeId)
      .then((updated) => onTraineeUpdated?.(updated))
      .catch(() => {})
      .finally(() => {
        markingRef.current = false;
      });
  }, [role, traineeId, hasNew, onTraineeUpdated]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = text.trim();
    if (!trimmed || sending) return;

    setSending(true);
    setError('');

    try {
      const message =
        role === 'trainee'
          ? await api.sendMyMessage(trimmed)
          : await api.sendMessage(traineeId ?? '', trimmed);
      setMessages((prev) =>
        prev.some((entry) => entry.id === message.id) ? prev : [...prev, message],
      );
      setText('');
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not send message');
    } finally {
      setSending(false);
    }
  }

  return (
    <section className="chat" aria-labelledby="chat-heading">
      <h3 id="chat-heading">
        Chat
        {role === 'coach' && hasNew && (
          <span
            className="notification-dot"
            aria-label="New message from trainee"
            title="New message from trainee"
          />
        )}
      </h3>

      <div
        className="chat-messages"
        ref={listRef}
        onMouseDown={markSeen}
        onTouchStart={markSeen}
      >
        {loading ? (
          <p className="chat-empty">Loading…</p>
        ) : messages.length === 0 ? (
          <p className="chat-empty">No messages yet.</p>
        ) : (
          <ul className="chat-list">
            {messages.map((message) => (
              <li
                key={message.id}
                className={
                  message.sender === role ? 'chat-message own' : 'chat-message other'
                }
              >
                <span className="chat-bubble">{message.text}</span>
                <span className="chat-time">
                  {new Date(message.createdAt).toLocaleTimeString([], {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>

      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}

      <form className="chat-form" onSubmit={handleSubmit}>
        <input
          value={text}
          onChange={(event) => {
            setText(event.target.value);
            if (error) setError('');
          }}
          onFocus={markSeen}
          placeholder="Write a message"
          aria-label="Message"
          maxLength={1000}
          autoComplete="off"
          disabled={sending}
        />
        <button type="submit" disabled={sending || !text.trim()}>
          {sending ? 'Sending…' : 'Send'}
        </button>
      </form>
    </section>
  );
}
