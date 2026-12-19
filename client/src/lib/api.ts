import { getSession, setSession } from './auth';

export const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:8000';
const KEY_STORAGE = 'philocontext.groq-key';
const KEY_EVENT = 'philocontext:key-changed';

export function getUserKey(): string | null {
  try {
    return localStorage.getItem(KEY_STORAGE);
  } catch {
    return null;
  }
}

export function setUserKey(key: string | null): void {
  try {
    if (key) localStorage.setItem(KEY_STORAGE, key);
    else localStorage.removeItem(KEY_STORAGE);
  } catch {
    // storage unavailable (private mode) — the key just won't persist
  }
  window.dispatchEvent(new Event(KEY_EVENT));
}

export function onUserKeyChange(listener: () => void): () => void {
  window.addEventListener(KEY_EVENT, listener);
  return () => window.removeEventListener(KEY_EVENT, listener);
}

/** fetch against the API, attaching the user's own Groq key when they've set one. */
export function apiFetch(path: string, init: RequestInit = {}): Promise<Response> {
  const key = getUserKey();
  const headers = new Headers(init.headers);
  if (key) headers.set('X-Groq-Key', key);
  const session = getSession();
  if (session) headers.set('Authorization', `Bearer ${session.token}`);
  return fetch(`${API_URL}${path}`, { ...init, headers });
}

/** Message from a failed response, preferring the server's own explanation. */
export async function errorMessage(response: Response, fallback: string): Promise<string> {
  try {
    const data = await response.json();
    return data.error || fallback;
  } catch {
    return fallback;
  }
}

/** Checks a candidate key against the server without storing it. Throws with a user-facing message. */
export async function validateKey(key: string): Promise<void> {
  const response = await fetch(`${API_URL}/api/validate-key`, {
    method: 'POST',
    headers: { 'X-Groq-Key': key },
  });
  if (!response.ok) throw new Error(await errorMessage(response, 'Could not verify the key.'));
}

/** Trades a Google credential for our own session. Throws with a user-facing message. */
export async function signInWithGoogle(credential: string): Promise<void> {
  const response = await fetch(`${API_URL}/api/auth/google`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ credential }),
  });
  if (!response.ok) throw new Error(await errorMessage(response, 'Sign-in failed.'));
  setSession(await response.json());
}
