import type { AiMessage } from '@productos/shared';
import { refreshAccessToken } from '@/lib/api-client';
import { getAccessToken } from '@/lib/auth-storage';

/**
 * THE single model-call swap point for the whole assistant UI.
 *
 * Streams the assistant reply from the NestJS `POST /assistant/chat` SSE endpoint,
 * calling `onToken(chunk)` for each `data: {"type":"delta"}` event and returning the
 * full assembled text. The signature is unchanged from the mock, so no UI changes.
 *
 * Uses `fetch` (not the axios client) because we need a streaming response body plus a
 * POST with the Bearer header — but it reuses the api-client's refresh on a 401.
 */
export interface SendMessageArgs {
  conversationId: string;
  content: string;
  /** Prior messages — kept for signature compatibility; the server rebuilds history from the DB. */
  history: AiMessage[];
  /** Called for each streamed chunk as it arrives. */
  onToken: (chunk: string) => void;
  /** Abort an in-flight stream (e.g. on unmount). */
  signal?: AbortSignal;
  /** What the user is currently viewing (page/project) — grounds the reply. */
  context?: string;
}

const baseURL = import.meta.env.VITE_API_URL ?? 'http://localhost:3000';

export async function sendMessage({
  conversationId,
  content,
  onToken,
  signal,
  context,
}: SendMessageArgs): Promise<string> {
  let res = await postChat(conversationId, content, getAccessToken(), signal, context);

  // Access token expired mid-session → refresh once and retry (mirrors the axios flow).
  if (res.status === 401) {
    try {
      const token = await refreshAccessToken();
      res = await postChat(conversationId, content, token, signal, context);
    } catch {
      throw new Error('Your session has expired. Please sign in again.');
    }
  }

  if (!res.ok || !res.body) {
    throw new Error(await errorMessage(res));
  }

  return consumeSse(res.body, onToken);
}

function postChat(
  conversationId: string,
  content: string,
  token: string | null,
  signal?: AbortSignal,
  context?: string,
): Promise<Response> {
  return fetch(`${baseURL}/assistant/chat`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify({ conversationId, content, ...(context ? { context } : {}) }),
    signal,
  });
}

/** Parse the SSE byte stream, dispatching `delta` chunks and returning the final text. */
async function consumeSse(
  body: ReadableStream<Uint8Array>,
  onToken: (chunk: string) => void,
): Promise<string> {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  let assembled = '';

  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });

    let boundary: number;
    while ((boundary = buffer.indexOf('\n\n')) !== -1) {
      const frame = buffer.slice(0, boundary);
      buffer = buffer.slice(boundary + 2);

      const dataLine = frame.split('\n').find((l) => l.startsWith('data:'));
      if (!dataLine) continue;
      const payload = dataLine.slice(5).trim();
      if (!payload) continue;

      const event = JSON.parse(payload) as
        | { type: 'meta'; conversationId: string }
        | { type: 'delta'; text: string }
        | { type: 'done'; content?: string }
        | { type: 'error'; message: string };

      if (event.type === 'delta') {
        assembled += event.text;
        onToken(event.text);
      } else if (event.type === 'done') {
        if (event.content) assembled = event.content;
      } else if (event.type === 'error') {
        throw new Error(event.message);
      }
    }
  }

  return assembled;
}

async function errorMessage(res: Response): Promise<string> {
  try {
    const data = (await res.json()) as { message?: string | string[] };
    const m = data.message;
    if (Array.isArray(m)) return m[0] ?? 'The assistant request failed.';
    if (typeof m === 'string') return m;
  } catch {
    /* non-JSON body */
  }
  return 'The assistant request failed.';
}
