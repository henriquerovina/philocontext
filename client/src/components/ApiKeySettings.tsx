import { FormEvent, useCallback, useEffect, useRef, useState } from 'react';
import { useDismiss } from '../lib/useDismiss';
import { getUserKey, onUserKeyChange, setUserKey, validateKey } from '../lib/api';

export default function ApiKeySettings() {
  const [open, setOpen] = useState(false);
  const [savedKey, setSavedKey] = useState<string | null>(getUserKey);
  const [input, setInput] = useState('');
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const close = useCallback(() => setOpen(false), []);
  useDismiss(open, close, rootRef);

  useEffect(() => onUserKeyChange(() => setSavedKey(getUserKey())), []);

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    const key = input.trim();
    if (!key) return;
    setChecking(true);
    setError(null);
    try {
      // Test the candidate key without storing it first, so a typo never replaces a working key.
      await validateKey(key);
      setUserKey(key);
      setInput('');
      setOpen(false);
    } catch (err) {
      setError(err instanceof TypeError ? "Couldn't reach the server." : err instanceof Error ? err.message : 'Could not verify the key.');
    } finally {
      setChecking(false);
    }
  };

  const handleRemove = () => {
    setUserKey(null);
    setError(null);
  };

  return (
    <div className="relative" ref={rootRef}>
      <button
        onClick={() => setOpen((o) => !o)}
        className={`flex items-center gap-1.5 rounded-full px-3 py-2 text-xs font-medium transition-colors ${
          savedKey
            ? 'bg-maroon-700 text-white dark:bg-gold-500 dark:text-maroon-900'
            : 'bg-maroon-700/10 text-maroon-700 hover:bg-maroon-700/20 dark:bg-gray-50/10 dark:text-gray-50 dark:hover:bg-gray-50/20'
        }`}
        aria-expanded={open}
        aria-label="Groq API key settings"
      >
        <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="7.5" cy="15.5" r="4.5" />
          <path d="M10.7 12.3 21 2M16 7l3 3M14 9l2 2" />
        </svg>
        {savedKey ? 'Your key' : 'API key'}
      </button>

      {open && (
        <div className="absolute right-0 top-full z-50 mt-2 w-[min(20rem,calc(100vw-2rem))] rounded-lg border border-gray-100 bg-white p-4 shadow-lg dark:border-maroon-700 dark:bg-gray-800">
          <p className="text-sm font-semibold text-gray-800 dark:text-gray-100">
            {savedKey ? 'Using your Groq key' : 'Use your own Groq key'}
          </p>
          <p className="mt-1 text-xs text-gray-600 dark:text-gray-300">
            {savedKey
              ? 'Your requests use your key, with no daily limit from us.'
              : 'Free use has a daily limit. Add your own key to lift it.'}
          </p>

          {savedKey ? (
            <div className="mt-3 flex items-center justify-between gap-2">
              <code className="truncate text-xs text-gray-600 dark:text-gray-300">…{savedKey.slice(-4)}</code>
              <button
                onClick={handleRemove}
                className="text-sm font-medium text-maroon-700 hover:underline dark:text-gold-500"
              >
                Remove
              </button>
            </div>
          ) : (
            <form onSubmit={handleSave} className="mt-3 space-y-2">
              <input
                type="password"
                autoComplete="off"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="gsk_…"
                aria-label="Groq API key"
                className="w-full rounded-lg border border-gray-300 bg-gray-50 p-2 text-sm text-gray-800 focus:outline-none focus:ring-2 focus:ring-maroon-700 dark:border-gray-600 dark:bg-gray-900 dark:text-gray-100 dark:focus:ring-gold-500"
              />
              {error && <p className="text-xs text-red-500">{error}</p>}
              <button
                type="submit"
                disabled={!input.trim() || checking}
                className="w-full rounded-lg bg-maroon-700 py-2 text-sm font-semibold text-white transition-colors hover:bg-maroon-800 disabled:opacity-50 dark:bg-gold-500 dark:text-maroon-900 dark:hover:bg-gold-700"
              >
                {checking ? 'Checking…' : 'Verify & save'}
              </button>
            </form>
          )}

          <p className="mt-3 text-xs text-gray-500 dark:text-gray-400">
            Get a free key at{' '}
            <a href="https://console.groq.com/keys" target="_blank" rel="noreferrer" className="underline">
              console.groq.com/keys
            </a>
            . It's kept in this browser and sent to our server only to make your requests — never stored there.
          </p>
        </div>
      )}
    </div>
  );
}
