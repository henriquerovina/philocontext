import { getSession, setSession } from './auth';

export const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:8000';
const SETTINGS_STORAGE = 'philocontext.llm';
const LEGACY_GROQ_KEY = 'philocontext.groq-key';
const SETTINGS_EVENT = 'philocontext:llm-changed';

/** A person's own LLM provider settings. Lives in this browser only. */
export interface LLMSettings {
  provider: string;
  key: string;
  model?: string;
  baseUrl?: string;
}

export interface ProviderInfo {
  id: string;
  label: string;
  defaultModel: string;
  keyUrl: string;
  keyHint: string;
  freeTier: boolean;
}

export function getLLMSettings(): LLMSettings | null {
  try {
    const raw = localStorage.getItem(SETTINGS_STORAGE);
    if (raw) return JSON.parse(raw) as LLMSettings;
    // Keys saved before multi-provider support were Groq keys.
    const legacy = localStorage.getItem(LEGACY_GROQ_KEY);
    return legacy ? { provider: 'groq', key: legacy } : null;
  } catch {
    return null;
  }
}

export function setLLMSettings(settings: LLMSettings | null): void {
  try {
    localStorage.removeItem(LEGACY_GROQ_KEY);
    if (settings) localStorage.setItem(SETTINGS_STORAGE, JSON.stringify(settings));
    else localStorage.removeItem(SETTINGS_STORAGE);
  } catch {
    // storage unavailable (private mode) — the key just won't persist
  }
  window.dispatchEvent(new Event(SETTINGS_EVENT));
}

export function onLLMSettingsChange(listener: () => void): () => void {
  window.addEventListener(SETTINGS_EVENT, listener);
  return () => window.removeEventListener(SETTINGS_EVENT, listener);
}

function llmHeaders(settings: LLMSettings): Record<string, string> {
  const headers: Record<string, string> = { 'X-LLM-Provider': settings.provider, 'X-LLM-Key': settings.key };
  if (settings.model) headers['X-LLM-Model'] = settings.model;
  if (settings.baseUrl) headers['X-LLM-Base-URL'] = settings.baseUrl;
  return headers;
}

/** fetch against the API, attaching the user's own provider settings when they've set them. */
export function apiFetch(path: string, init: RequestInit = {}): Promise<Response> {
  const settings = getLLMSettings();
  const headers = new Headers(init.headers);
  if (settings) for (const [name, value] of Object.entries(llmHeaders(settings))) headers.set(name, value);
  const session = getSession();
  if (session) headers.set('Authorization', `Bearer ${session.token}`);
  return fetch(`${API_URL}${path}`, { ...init, headers });
}

let providersLoading: Promise<ProviderInfo[]> | null = null;

/** The providers the server supports (single source of truth for labels and default models). */
export function fetchProviders(): Promise<ProviderInfo[]> {
  providersLoading ??= fetch(`${API_URL}/api/providers`)
    .then((r) => (r.ok ? r.json() : Promise.reject(new Error('Could not load providers.'))))
    .then((data) => data.providers as ProviderInfo[])
    .catch((err) => {
      providersLoading = null;
      throw err;
    });
  return providersLoading;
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

/** Checks candidate settings against the server without storing them. Throws with a user-facing message. */
export async function validateSettings(settings: LLMSettings): Promise<void> {
  const response = await fetch(`${API_URL}/api/validate-key`, { method: 'POST', headers: llmHeaders(settings) });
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
