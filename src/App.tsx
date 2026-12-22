import React, { Suspense, useCallback, useEffect, useRef, useState } from 'react';
import defaultStoreJson from './shared/defaultStore.json';
import type { AppState } from './types/app';
import { fetchAppState, subscribeStoreSync } from './services/storeClient';
import {
  DashboardErrorBoundary,
  lazyWithRetry,
} from './components/dashboard/DashboardErrorBoundary';

const ReferralFlow = lazyWithRetry(() =>
  import('./pages/ReferralFlow').then((m) => ({ default: m.ReferralFlow }))
);

const DashboardPage = lazyWithRetry(() =>
  import('./pages/DashboardPage').then((m) => ({ default: m.DashboardPage }))
);

function isDashboardHash(hash: string): boolean {
  const normalized = hash.trim().toLowerCase();
  return normalized === '#/dsb' || normalized.startsWith('#/dsb/') || normalized.startsWith('#/dsb?');
}

const RouteLoadingFallback: React.FC<{ isDashboard: boolean }> = ({ isDashboard }) => {
  if (isDashboard) {
    return (
      <div className="min-h-[100dvh] w-full flex flex-col items-center justify-center bg-[#0C0B10] text-[#F5F2EB] px-4">
        <div className="flex flex-col items-center gap-3.5">
          <div className="relative h-16 w-16 flex items-center justify-center">
            <span className="absolute inset-0 rounded-full border-2 border-[#D4AF37]/25" />
            <span className="absolute inset-0 rounded-full border-2 border-transparent border-t-[#E9CA7A] animate-spin" />
            <div className="h-12 w-12 rounded-full bg-[#090909] p-0.5 border border-[#D4A437]/85 shadow-[0_8px_20px_rgba(212,164,55,0.28)] overflow-hidden">
              <img
                src="/logo.jpg"
                alt="QR Caliente"
                className="h-full w-full rounded-full object-cover"
              />
            </div>
          </div>
          <div className="text-center space-y-0.5">
            <p className="font-brand-caliente brand-caliente-text brand-caliente-text-molten text-lg sm:text-xl font-extrabold tracking-[0.03em]">
              QR Caliente
            </p>
            <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-[#E2C275]/85">
              Cargando panel...
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-[100dvh] w-full flex flex-col items-center justify-center bg-[#FAF3E8] text-[#22150E] px-4">
      <div className="flex flex-col items-center gap-3.5">
        <div className="relative h-16 w-16 flex items-center justify-center">
          <span className="absolute inset-0 rounded-full border-2 border-[#C88A2B]/25" />
          <span className="absolute inset-0 rounded-full border-2 border-transparent border-t-[#B84A27] animate-spin" />
          <div className="h-12 w-12 rounded-full bg-[#090909] p-0.5 border border-[#D4A437]/85 shadow-[0_6px_16px_rgba(184,74,39,0.2)] overflow-hidden">
            <img
              src="/logo.jpg"
              alt="QR Caliente"
              className="h-full w-full rounded-full object-cover"
            />
          </div>
        </div>
        <p className="font-brand-caliente brand-caliente-text text-base sm:text-lg font-extrabold tracking-[0.03em]">
          QR Caliente
        </p>
      </div>
    </div>
  );
};

export const App: React.FC = () => {
  const [hash, setHash] = useState<string>(() => window.location.hash);
  const [appState, setAppState] = useState<AppState>(() => defaultStoreJson as AppState);
  const [syncMode, setSyncMode] = useState<'api' | 'local'>('local');

  const isDashboard = isDashboardHash(hash);

  // Revision counter & serialized signature prevent stale polls from overwriting
  // recent mutations (e.g. toggling "llamada") or triggering no-op re-renders.
  const stateRevisionRef = useRef(0);
  const lastSerializedRef = useRef<string>(JSON.stringify(defaultStoreJson));
  const syncPausedRef = useRef<boolean>(false);

  const applyState = useCallback((next: AppState, fromMutation = true) => {
    if (fromMutation) {
      stateRevisionRef.current += 1;
    }
    const serialized = JSON.stringify(next);
    if (serialized === lastSerializedRef.current) {
      return;
    }
    lastSerializedRef.current = serialized;
    setAppState(next);
  }, []);

  const handleStateChangeFromChild = useCallback(
    (next: AppState) => {
      applyState(next, true);
    },
    [applyState]
  );

  const handleSyncPauseChange = useCallback((paused: boolean) => {
    syncPausedRef.current = paused;
    if (paused) {
      // Invalidate any poll currently in flight so it cannot clobber UI/mutations.
      stateRevisionRef.current += 1;
    }
  }, []);

  useEffect(() => {
    const onHashChange = () => setHash(window.location.hash);
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  useEffect(() => {
    let active = true;
    let inFlight = false;
    let lastFetchAt = 0;

    const load = async (force = false) => {
      if (!active || inFlight) return;
      if (typeof navigator !== 'undefined' && navigator.onLine === false) return;
      if (!force && (document.visibilityState === 'hidden' || syncPausedRef.current)) {
        return;
      }
      inFlight = true;
      const revBefore = stateRevisionRef.current;
      try {
        const res = await fetchAppState();
        lastFetchAt = Date.now();
        if (!active) return;
        setSyncMode((prev) => (prev === res.mode ? prev : res.mode));
        if (res.unchanged) return;
        if (revBefore !== stateRevisionRef.current || (!force && syncPausedRef.current)) {
          return;
        }
        applyState(res.state, false);
      } catch {
        // Fallback already handled inside fetchAppState
      } finally {
        inFlight = false;
      }
    };

    void load(true);

    const unsubscribe = subscribeStoreSync((synced) => {
      if (!active || syncPausedRef.current) return;
      applyState(synced, false);
    });

    const minRefocusCooldownMs = isDashboard ? 2500 : 60000;
    const onVisibilityChange = () => {
      if (
        document.visibilityState === 'visible' &&
        Date.now() - lastFetchAt >= minRefocusCooldownMs
      ) {
        void load(false);
      }
    };
    const onWindowFocus = () => {
      if (
        document.visibilityState === 'visible' &&
        Date.now() - lastFetchAt >= minRefocusCooldownMs
      ) {
        void load(false);
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);
    window.addEventListener('focus', onWindowFocus);

    // Dashboard polls every 12s ONLY while tab is visible (with ETag/304 = 0 bytes when unchanged).
    // Public QR capture form loads once on mount — ZERO continuous background polling.
    const timer = isDashboard
      ? window.setInterval(() => {
          void load(false);
        }, 12000)
      : null;

    return () => {
      active = false;
      unsubscribe();
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('focus', onWindowFocus);
      if (timer !== null) {
        window.clearInterval(timer);
      }
    };
  }, [isDashboard, applyState]);

  return (
    <DashboardErrorBoundary
      resetKey={isDashboard ? 'dsb' : 'public'}
      surfaceTheme={isDashboard ? 'obsidian-marble' : 'porcelain'}
      fullPage
    >
      <Suspense fallback={<RouteLoadingFallback isDashboard={isDashboard} />}>
        {isDashboard ? (
          <DashboardPage
            appState={appState}
            syncMode={syncMode}
            onStateChange={handleStateChangeFromChild}
            onSyncPauseChange={handleSyncPauseChange}
          />
        ) : (
          <ReferralFlow appState={appState} onStateChange={handleStateChangeFromChild} />
        )}
      </Suspense>
    </DashboardErrorBoundary>
  );
};

export default App;
