import { useCallback, useEffect, useRef, useState } from 'react';
import { useDismiss } from '../lib/useDismiss';
import { getSession, onAuthChange, signOut } from '../lib/auth';
import { signInWithGoogle } from '../lib/api';
import { offerLocalImport } from '../lib/studies';

const CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined;
const GSI_SRC = 'https://accounts.google.com/gsi/client';

interface GoogleIdentity {
  accounts: {
    id: {
      initialize: (config: { client_id: string; callback: (response: { credential: string }) => void }) => void;
      renderButton: (parent: HTMLElement, options: Record<string, unknown>) => void;
      disableAutoSelect: () => void;
    };
  };
}

declare global {
  interface Window {
    google?: GoogleIdentity;
  }
}

let gsiLoading: Promise<GoogleIdentity> | null = null;

function loadGoogleIdentity(): Promise<GoogleIdentity> {
  if (window.google) return Promise.resolve(window.google);
  gsiLoading ??= new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = GSI_SRC;
    script.async = true;
    script.onload = () => (window.google ? resolve(window.google) : reject(new Error('Google sign-in did not load.')));
    script.onerror = () => {
      gsiLoading = null;
      reject(new Error("Couldn't load Google sign-in."));
    };
    document.head.appendChild(script);
  });
  return gsiLoading;
}

export default function AccountMenu() {
  const [open, setOpen] = useState(false);
  const [session, setSessionState] = useState(getSession);
  const [error, setError] = useState<string | null>(null);
  const buttonRef = useRef<HTMLDivElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const close = useCallback(() => setOpen(false), []);
  useDismiss(open, close, rootRef);

  useEffect(() => onAuthChange(() => setSessionState(getSession())), []);

  // Google renders its own button; draw it whenever the signed-out panel is open.
  useEffect(() => {
    if (!CLIENT_ID || !open || session) return;
    let cancelled = false;
    loadGoogleIdentity()
      .then((google) => {
        if (cancelled || !buttonRef.current) return;
        google.accounts.id.initialize({
          client_id: CLIENT_ID,
          callback: async ({ credential }) => {
            try {
              await signInWithGoogle(credential);
              setError(null);
              setOpen(false);
              await offerLocalImport();
            } catch (err) {
              setError(err instanceof Error ? err.message : 'Sign-in failed.');
            }
          },
        });
        google.accounts.id.renderButton(buttonRef.current, { theme: 'outline', size: 'large', text: 'signin_with', width: 240 });
      })
      .catch((err) => !cancelled && setError(err instanceof Error ? err.message : 'Sign-in failed.'));
    return () => {
      cancelled = true;
    };
  }, [open, session]);

  // Nothing to show until a Google client id is configured.
  if (!CLIENT_ID) return null;

  const handleSignOut = () => {
    window.google?.accounts.id.disableAutoSelect();
    signOut();
    setOpen(false);
  };

  const label = session ? (session.user.name?.split(' ')[0] ?? 'Account') : 'Sign in';

  return (
    <div className="relative" ref={rootRef}>
      <button
        onClick={() => setOpen((o) => !o)}
        className={`flex items-center gap-1.5 rounded-full py-2 text-xs font-medium transition-colors ${session?.user.picture ? 'pl-1.5 pr-3' : 'px-3'} ${
          session
            ? 'bg-maroon-700 text-white dark:bg-gold-500 dark:text-maroon-900'
            : 'bg-maroon-700/10 text-maroon-700 hover:bg-maroon-700/20 dark:bg-gray-50/10 dark:text-gray-50 dark:hover:bg-gray-50/20'
        }`}
        aria-expanded={open}
        aria-label="Account"
      >
        {session?.user.picture && (
          <img src={session.user.picture} alt="" referrerPolicy="no-referrer" className="h-5 w-5 rounded-full" />
        )}
        {label}
      </button>

      {open && (
        <div className="absolute right-0 top-full z-50 mt-2 w-[min(20rem,calc(100vw-2rem))] rounded-lg border border-gray-100 bg-white p-4 shadow-lg dark:border-maroon-700 dark:bg-gray-800">
          {session ? (
            <>
              <p className="text-sm font-semibold text-gray-800 dark:text-gray-100">{session.user.name ?? 'Signed in'}</p>
              {session.user.email && <p className="text-xs text-gray-600 dark:text-gray-300">{session.user.email}</p>}
              <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">Your saved studies follow you across devices.</p>
              <button onClick={handleSignOut} className="mt-3 text-sm font-medium text-maroon-700 hover:underline dark:text-gold-500">
                Sign out
              </button>
            </>
          ) : (
            <>
              <p className="text-sm font-semibold text-gray-800 dark:text-gray-100">Sign in to save studies</p>
              <p className="mt-1 text-xs text-gray-600 dark:text-gray-300">
                Optional. Everything else works without an account; signing in only keeps your saved studies across devices.
              </p>
              <div ref={buttonRef} className="mt-3 min-h-[44px]" />
              {error && <p className="mt-2 text-xs text-red-500">{error}</p>}
            </>
          )}
        </div>
      )}
    </div>
  );
}
