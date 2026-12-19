import { FormEvent, useCallback, useEffect, useRef, useState } from 'react';
import { useDismiss } from '../lib/useDismiss';
import {
  fetchProviders, getLLMSettings, onLLMSettingsChange, setLLMSettings, validateSettings,
  type LLMSettings, type ProviderInfo,
} from '../lib/api';

const CUSTOM = 'custom';
const fieldClass =
  'w-full rounded-lg border border-gray-300 bg-gray-50 p-2 text-sm text-gray-800 focus:outline-none focus:ring-2 focus:ring-maroon-700 dark:border-gray-600 dark:bg-gray-900 dark:text-gray-100 dark:focus:ring-gold-500';

export default function ApiKeySettings() {
  const [open, setOpen] = useState(false);
  const [saved, setSaved] = useState<LLMSettings | null>(getLLMSettings);
  const [providers, setProviders] = useState<ProviderInfo[]>([]);
  const [provider, setProvider] = useState(saved?.provider ?? 'groq');
  const [key, setKey] = useState('');
  const [model, setModel] = useState('');
  const [baseUrl, setBaseUrl] = useState('');
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const close = useCallback(() => setOpen(false), []);
  useDismiss(open, close, rootRef);

  useEffect(() => onLLMSettingsChange(() => setSaved(getLLMSettings())), []);
  useEffect(() => {
    if (open && providers.length === 0) fetchProviders().then(setProviders).catch(() => setError("Couldn't reach the server."));
  }, [open, providers.length]);

  const isCustom = provider === CUSTOM;
  const info = providers.find((p) => p.id === provider);
  const savedLabel = saved ? providers.find((p) => p.id === saved.provider)?.label ?? (saved.provider === CUSTOM ? 'custom provider' : saved.provider) : '';

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    const settings: LLMSettings = {
      provider,
      key: key.trim(),
      model: model.trim() || undefined,
      baseUrl: isCustom ? baseUrl.trim() : undefined,
    };
    if (!settings.key) return;
    setChecking(true);
    setError(null);
    try {
      // Test the candidate without storing it first, so a typo never replaces working settings.
      await validateSettings(settings);
      setLLMSettings(settings);
      setKey('');
      setOpen(false);
    } catch (err) {
      setError(err instanceof TypeError ? "Couldn't reach the server." : err instanceof Error ? err.message : 'Could not verify the key.');
    } finally {
      setChecking(false);
    }
  };

  const handleRemove = () => {
    setLLMSettings(null);
    setError(null);
  };

  return (
    <div className="relative" ref={rootRef}>
      <button
        onClick={() => setOpen((o) => !o)}
        className={`flex items-center gap-1.5 rounded-full px-3 py-2 text-xs font-medium transition-colors ${
          saved
            ? 'bg-maroon-700 text-white dark:bg-gold-500 dark:text-maroon-900'
            : 'bg-maroon-700/10 text-maroon-700 hover:bg-maroon-700/20 dark:bg-gray-50/10 dark:text-gray-50 dark:hover:bg-gray-50/20'
        }`}
        aria-expanded={open}
        aria-label="API key settings"
      >
        <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="7.5" cy="15.5" r="4.5" />
          <path d="M10.7 12.3 21 2M16 7l3 3M14 9l2 2" />
        </svg>
        {saved ? 'Your key' : 'API key'}
      </button>

      {open && (
        <div className="absolute right-0 top-full z-50 mt-2 w-[min(20rem,calc(100vw-2rem))] rounded-lg border border-gray-100 bg-white p-4 shadow-lg dark:border-maroon-700 dark:bg-gray-800">
          <p className="text-sm font-semibold text-gray-800 dark:text-gray-100">
            {saved ? `Using your ${savedLabel} key` : 'Use your own API key'}
          </p>
          <p className="mt-1 text-xs text-gray-600 dark:text-gray-300">
            {saved
              ? 'Your requests use your key, with no daily limit from us.'
              : 'Free use has a daily limit. Add a key from any provider below to lift it. Several have free plans.'}
          </p>

          {saved ? (
            <div className="mt-3 flex items-center justify-between gap-2">
              <code className="truncate text-xs text-gray-600 dark:text-gray-300">
                {saved.model ? `${saved.model} · ` : ''}…{saved.key.slice(-4)}
              </code>
              <button onClick={handleRemove} className="text-sm font-medium text-maroon-700 hover:underline dark:text-gold-500">
                Remove
              </button>
            </div>
          ) : (
            <form onSubmit={handleSave} className="mt-3 space-y-2">
              <select
                value={provider}
                onChange={(e) => {
                  setProvider(e.target.value);
                  setModel('');
                  setError(null);
                }}
                aria-label="Provider"
                className={fieldClass}
              >
                {providers.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.label}{p.freeTier ? ' (free plan)' : ''}
                  </option>
                ))}
                <option value={CUSTOM}>Other (OpenAI-compatible)</option>
              </select>
              <input
                type="password"
                autoComplete="off"
                value={key}
                onChange={(e) => setKey(e.target.value)}
                placeholder={info?.keyHint || 'API key'}
                aria-label="API key"
                className={fieldClass}
              />
              {isCustom && (
                <input
                  value={baseUrl}
                  onChange={(e) => setBaseUrl(e.target.value)}
                  placeholder="https://api.example.com/v1"
                  aria-label="Base URL"
                  className={fieldClass}
                />
              )}
              {(isCustom || showAdvanced) ? (
                <input
                  value={model}
                  onChange={(e) => setModel(e.target.value)}
                  placeholder={info ? 'Model (chosen automatically)' : 'Model name'}
                  aria-label="Model"
                  className={fieldClass}
                />
              ) : (
                <button type="button" onClick={() => setShowAdvanced(true)} className="text-xs text-gray-500 underline dark:text-gray-400">
                  Choose a different model
                </button>
              )}
              {error && <p className="text-xs text-red-500">{error}</p>}
              <button
                type="submit"
                disabled={!key.trim() || checking}
                className="w-full rounded-lg bg-maroon-700 py-2 text-sm font-semibold text-white transition-colors hover:bg-maroon-800 disabled:opacity-50 dark:bg-gold-500 dark:text-maroon-900 dark:hover:bg-gold-700"
              >
                {checking ? 'Checking…' : 'Verify & save'}
              </button>
            </form>
          )}

          <p className="mt-3 text-xs text-gray-500 dark:text-gray-400">
            {!saved && info && (
              <>
                Get a key at{' '}
                <a href={info.keyUrl} target="_blank" rel="noreferrer" className="underline">
                  {new URL(info.keyUrl).host}
                </a>
                .{' '}
              </>
            )}
            It's kept in this browser and sent to our server only to make your requests — never stored there.
          </p>
        </div>
      )}
    </div>
  );
}
