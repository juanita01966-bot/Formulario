import React, { lazy, type ComponentType, type LazyExoticComponent } from 'react';
import { AlertTriangle, RefreshCw, RotateCcw } from 'lucide-react';
import type { DashboardSurfaceTheme } from './surfaceTheme';

const CHUNK_RELOAD_GUARD_KEY = 'dsb_chunk_reload_at';
const CHUNK_RELOAD_COOLDOWN_MS = 15_000;

function isChunkLoadError(error: unknown): boolean {
  if (!error) return false;
  const message =
    error instanceof Error
      ? `${error.name} ${error.message}`
      : typeof error === 'string'
        ? error
        : String(error);
  const lower = message.toLowerCase();
  return (
    lower.includes('failed to fetch dynamically imported module') ||
    lower.includes('importing a module script failed') ||
    lower.includes('chunkloaderror') ||
    lower.includes('loading chunk') ||
    lower.includes('loading css chunk') ||
    lower.includes('error loading dynamically imported module') ||
    lower.includes('unable to preload css')
  );
}

function canTriggerGuardedReload(): boolean {
  try {
    if (typeof window === 'undefined' || typeof sessionStorage === 'undefined') {
      return false;
    }
    const raw = sessionStorage.getItem(CHUNK_RELOAD_GUARD_KEY);
    const lastReloadAt = raw ? Number(raw) : 0;
    const now = Date.now();
    if (
      Number.isFinite(lastReloadAt) &&
      lastReloadAt > 0 &&
      now - lastReloadAt < CHUNK_RELOAD_COOLDOWN_MS
    ) {
      return false;
    }
    sessionStorage.setItem(CHUNK_RELOAD_GUARD_KEY, String(now));
    return true;
  } catch {
    return false;
  }
}

/**
 * Wraps React.lazy with a clean single retry and a sessionStorage-guarded
 * full reload when Vite lazy chunks become stale after a new deployment.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function lazyWithRetry<T extends ComponentType<any>>(
  factory: () => Promise<{ default: T }>
): LazyExoticComponent<T> {
  return lazy(async () => {
    try {
      return await factory();
    } catch (firstError) {
      await new Promise((resolve) => setTimeout(resolve, 250));
      try {
        return await factory();
      } catch (retryError) {
        if (isChunkLoadError(retryError) || isChunkLoadError(firstError)) {
          if (canTriggerGuardedReload()) {
            window.location.reload();
            return new Promise<never>(() => {
              // Keep Suspense fallback visible while the browser reloads cleanly.
            });
          }
        }
        throw retryError;
      }
    }
  });
}

export interface DashboardErrorBoundaryProps {
  children: React.ReactNode;
  resetKey?: string | number;
  surfaceTheme?: DashboardSurfaceTheme;
  fullPage?: boolean;
  title?: string;
}

interface DashboardErrorBoundaryState {
  hasError: boolean;
  errorMessage: string | null;
}

export class DashboardErrorBoundary extends React.Component<
  DashboardErrorBoundaryProps,
  DashboardErrorBoundaryState
> {
  constructor(props: DashboardErrorBoundaryProps) {
    super(props);
    this.state = {
      hasError: false,
      errorMessage: null,
    };
  }

  static getDerivedStateFromError(error: unknown): DashboardErrorBoundaryState {
    const message =
      error instanceof Error
        ? error.message
        : typeof error === 'string'
          ? error
          : 'Error inesperado al renderizar la vista.';
    return {
      hasError: true,
      errorMessage: message,
    };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error('[DashboardErrorBoundary] Uncaught render error:', error, info.componentStack);
  }

  componentDidUpdate(prevProps: DashboardErrorBoundaryProps): void {
    if (this.state.hasError && prevProps.resetKey !== this.props.resetKey) {
      this.setState({ hasError: false, errorMessage: null });
    }
  }

  private handleRetry = (): void => {
    this.setState({ hasError: false, errorMessage: null });
  };

  private handleReload = (): void => {
    if (typeof window !== 'undefined') {
      window.location.reload();
    }
  };

  render(): React.ReactNode {
    if (!this.state.hasError) {
      return this.props.children;
    }

    const { surfaceTheme = 'porcelain', fullPage = false, title } = this.props;
    const isDark = surfaceTheme === 'obsidian-marble' || surfaceTheme === 'royal-blue';

    const containerClass = fullPage
      ? `min-h-[100dvh] w-full flex items-center justify-center px-4 py-10 ${
          isDark ? 'bg-[#0C0B10] text-[#F5F2EB]' : 'bg-[#FAF3E8] text-[#22150E]'
        }`
      : 'w-full py-6 sm:py-10 flex items-center justify-center';

    const cardClass = isDark
      ? 'w-full max-w-md rounded-3xl border border-[#E2C275]/28 bg-[#14121B]/92 backdrop-blur-xl p-6 sm:p-7 text-center shadow-[0_24px_60px_-20px_rgba(0,0,0,0.75)]'
      : 'w-full max-w-md rounded-3xl border border-[#22150E]/12 bg-[#FFFDF9]/95 backdrop-blur-xl p-6 sm:p-7 text-center shadow-[0_20px_48px_-18px_rgba(34,21,14,0.16)]';

    const iconWrapClass = isDark
      ? 'mx-auto flex h-13 w-13 items-center justify-center rounded-2xl border border-[#E2C275]/35 bg-[#D4AF37]/14 text-[#F0D794]'
      : 'mx-auto flex h-13 w-13 items-center justify-center rounded-2xl border border-[#B84A27]/20 bg-[#B84A27]/10 text-[#9B2C1B]';

    const headingClass = isDark
      ? 'mt-4 font-serif text-lg sm:text-xl font-bold text-[#F7F3EA]'
      : 'mt-4 font-serif text-lg sm:text-xl font-bold text-[#22150E]';

    const bodyClass = isDark
      ? 'mt-2 text-xs sm:text-sm leading-relaxed text-[#CFC8BC]'
      : 'mt-2 text-xs sm:text-sm leading-relaxed text-[#5C453B]';

    const retryBtnClass = isDark
      ? 'inline-flex min-h-[42px] items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#C89B3C] via-[#E6C677] to-[#C89B3C] px-4 py-2 text-xs sm:text-sm font-bold text-[#17120A] shadow-[0_10px_24px_-8px_rgba(212,175,55,0.55)] hover:brightness-105 transition-all cursor-pointer'
      : 'inline-flex min-h-[42px] items-center justify-center gap-2 rounded-full bg-[#8B0018] px-4 py-2 text-xs sm:text-sm font-bold text-[#FFFDF9] shadow-[0_10px_24px_-10px_rgba(139,0,24,0.45)] hover:bg-[#A3001D] transition-all cursor-pointer';

    const reloadBtnClass = isDark
      ? 'inline-flex min-h-[42px] items-center justify-center gap-2 rounded-full border border-white/15 bg-white/[0.06] px-4 py-2 text-xs sm:text-sm font-semibold text-[#F5F2EB] hover:bg-white/[0.12] transition-colors cursor-pointer'
      : 'inline-flex min-h-[42px] items-center justify-center gap-2 rounded-full border border-[#22150E]/15 bg-[#22150E]/[0.04] px-4 py-2 text-xs sm:text-sm font-semibold text-[#22150E] hover:bg-[#22150E]/[0.08] transition-colors cursor-pointer';

    return (
      <div className={containerClass} role="alert" data-preserve-surface="true">
        <div className={cardClass}>
          <div className={iconWrapClass}>
            <AlertTriangle className="h-6 w-6" />
          </div>

          <h2 className={headingClass}>
            {title || 'Esta vista necesita recargarse'}
          </h2>

          <p className={bodyClass}>
            Ocurrió una interrupción temporal al cargar esta sección (por ejemplo, tras una
            actualización reciente). Tus datos están a salvo.
          </p>

          <div className="mt-5 flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-2.5">
            <button type="button" onClick={this.handleRetry} className={retryBtnClass}>
              <RotateCcw className="h-4 w-4 shrink-0" />
              <span>Reintentar vista</span>
            </button>
            <button type="button" onClick={this.handleReload} className={reloadBtnClass}>
              <RefreshCw className="h-4 w-4 shrink-0" />
              <span>Recargar panel</span>
            </button>
          </div>
        </div>
      </div>
    );
  }
}
