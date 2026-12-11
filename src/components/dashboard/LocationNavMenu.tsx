import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  Check,
  Copy,
  ExternalLink,
  MapPin,
  Navigation,
  Route,
  X,
} from 'lucide-react';

export interface LocationNavMenuProps {
  address?: string | null;
  coords?: { lat: number; lng: number } | null;
  size?: 'sm' | 'md';
  className?: string;
}

interface PopoverCoords {
  top: number;
  left: number;
  width: number;
  maxHeight: number;
  placement: 'bottom' | 'top';
}

const POPOVER_WIDTH = 280;
const VIEWPORT_MARGIN = 8;
const GAP = 8;

export const LocationNavMenu: React.FC<LocationNavMenuProps> = ({
  address,
  coords,
  size = 'sm',
  className = '',
}) => {
  const trimmed = (address ?? '').trim();
  const hasAddress = trimmed.length > 0;
  const hasCoords = Boolean(
    coords &&
      typeof coords.lat === 'number' &&
      typeof coords.lng === 'number' &&
      Number.isFinite(coords.lat) &&
      Number.isFinite(coords.lng)
  );
  const hasLocation = hasAddress || hasCoords;

  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [popoverPos, setPopoverPos] = useState<PopoverCoords | null>(null);
  const [portalTarget, setPortalTarget] = useState<HTMLElement | null>(null);

  const buttonRef = useRef<HTMLButtonElement | null>(null);
  const popoverRef = useRef<HTMLDivElement | null>(null);
  const prefersReducedMotion = useReducedMotion();

  const updatePosition = useCallback(() => {
    const btn = buttonRef.current;
    if (!btn || typeof window === 'undefined') return;

    const rect = btn.getBoundingClientRect();
    const vv = window.visualViewport;
    const vw = vv?.width ?? window.innerWidth;
    const vh = vv?.height ?? window.innerHeight;
    const vvOffsetLeft = vv?.offsetLeft ?? 0;
    const vvOffsetTop = vv?.offsetTop ?? 0;

    const width = Math.min(POPOVER_WIDTH, Math.max(180, vw - VIEWPORT_MARGIN * 2));
    const estimatedHeight = popoverRef.current?.offsetHeight || 226;

    // Prefer opening below the trigger; flip above if insufficient room below
    const spaceBelow = vvOffsetTop + vh - rect.bottom - GAP;
    const spaceAbove = rect.top - vvOffsetTop - GAP;
    const placement: 'bottom' | 'top' =
      spaceBelow >= estimatedHeight || spaceBelow >= spaceAbove ? 'bottom' : 'top';

    const availableHeight = placement === 'bottom' ? spaceBelow : spaceAbove;
    const maxViewportHeight = Math.max(160, vh - VIEWPORT_MARGIN * 2);
    const maxHeight = Math.min(
      maxViewportHeight,
      Math.max(160, Math.min(320, availableHeight - 12))
    );

    const renderedHeight = Math.min(estimatedHeight, maxHeight);
    const idealTop =
      placement === 'bottom' ? rect.bottom + GAP : rect.top - renderedHeight - GAP;
    const maxTop = vvOffsetTop + vh - renderedHeight - VIEWPORT_MARGIN;
    const top = Math.max(vvOffsetTop + VIEWPORT_MARGIN, Math.min(idealTop, maxTop));

    // Align left edge with trigger, clamped safely inside visual viewport
    let left = rect.left;
    if (left + width > vvOffsetLeft + vw - VIEWPORT_MARGIN) {
      left = rect.right - width;
    }
    left = Math.max(
      vvOffsetLeft + VIEWPORT_MARGIN,
      Math.min(left, vvOffsetLeft + vw - width - VIEWPORT_MARGIN)
    );

    setPopoverPos({ top, left, width, maxHeight, placement });
  }, []);

  useLayoutEffect(() => {
    if (!open) return;
    const btn = buttonRef.current;
    if (btn && typeof document !== 'undefined') {
      const themeRoot = (btn.closest('.dsb-theme-root') ?? document.querySelector('.dsb-theme-root')) as HTMLElement | null;
      setPortalTarget(themeRoot || document.body);
    }
    updatePosition();
  }, [open, updatePosition]);

  // Re-measure once popover mounts so height-based clamping is exact
  useEffect(() => {
    if (!open) return;
    const raf = requestAnimationFrame(updatePosition);
    return () => cancelAnimationFrame(raf);
  }, [open, updatePosition]);

  useEffect(() => {
    if (!open) return;

    const handlePointerDown = (event: MouseEvent | TouchEvent) => {
      const target = event.target as Node | null;
      if (!target) return;
      if (buttonRef.current?.contains(target)) return;
      if (popoverRef.current?.contains(target)) return;
      setOpen(false);
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.stopPropagation();
        setOpen(false);
        buttonRef.current?.focus();
      }
    };

    let rafId = 0;
    const handleReposition = () => {
      if (rafId) cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(updatePosition);
    };

    const vv = window.visualViewport;
    document.addEventListener('mousedown', handlePointerDown, true);
    document.addEventListener('touchstart', handlePointerDown, true);
    document.addEventListener('keydown', handleKeyDown, true);
    window.addEventListener('resize', handleReposition, { passive: true });
    window.addEventListener('scroll', handleReposition, { passive: true, capture: true });
    vv?.addEventListener('resize', handleReposition);
    vv?.addEventListener('scroll', handleReposition);

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      document.removeEventListener('mousedown', handlePointerDown, true);
      document.removeEventListener('touchstart', handlePointerDown, true);
      document.removeEventListener('keydown', handleKeyDown, true);
      window.removeEventListener('resize', handleReposition);
      window.removeEventListener('scroll', handleReposition, true);
      vv?.removeEventListener('resize', handleReposition);
      vv?.removeEventListener('scroll', handleReposition);
    };
  }, [open, updatePosition]);

  useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => setCopied(false), 1800);
    return () => window.clearTimeout(timer);
  }, [copied]);

  const sizeClasses =
    size === 'md'
      ? 'min-h-[42px] sm:min-h-[36px] rounded-xl px-3 py-2 sm:py-1.5 text-xs gap-1.5'
      : 'min-h-[40px] sm:min-h-[32px] rounded-xl sm:rounded-lg px-2.5 py-1.5 sm:py-1 text-xs sm:text-[11px] gap-1.5';

  const iconSizeClasses =
    size === 'md' ? 'h-4 w-4 sm:h-3.5 sm:w-3.5' : 'h-3.5 w-3.5 sm:h-3 sm:w-3';

  if (!hasLocation) {
    return (
      <button
        type="button"
        disabled
        data-dsb-disabled-control="true"
        title="Sin dirección registrada"
        aria-label="Sin dirección registrada"
        className={`inline-flex items-center justify-center border border-stone-200 bg-stone-100 font-semibold text-stone-400 cursor-not-allowed transition-colors ${sizeClasses} ${className}`}
      >
        <MapPin className={`${iconSizeClasses} shrink-0 opacity-75`} />
        <span>Ubicación</span>
      </button>
    );
  }

  const coordsText = hasCoords
    ? `${coords!.lat.toFixed(5)}, ${coords!.lng.toFixed(5)}`
    : '';
  const displayLocation = hasAddress ? trimmed : coordsText;
  const encoded = encodeURIComponent(trimmed);
  const googleMapsUrl = hasCoords
    ? `https://www.google.com/maps/dir/?api=1&destination=${coords!.lat},${coords!.lng}&travelmode=driving`
    : `https://www.google.com/maps/dir/?api=1&destination=${encoded}&travelmode=driving`;
  const wazeUrl = hasCoords
    ? `https://waze.com/ul?ll=${coords!.lat},${coords!.lng}&navigate=yes`
    : `https://waze.com/ul?q=${encoded}&navigate=yes`;

  const handleCopyAddress = async () => {
    try {
      await navigator.clipboard.writeText(displayLocation);
      setCopied(true);
    } catch {
      // Clipboard may be unavailable in restricted contexts
    }
  };

  const motionTransition = prefersReducedMotion
    ? { duration: 0.01 }
    : { type: 'spring' as const, stiffness: 460, damping: 32, mass: 0.75 };

  const popoverNode = (
    <AnimatePresence>
      {open && popoverPos && (
        <motion.div
          ref={popoverRef}
          role="dialog"
          aria-label="Opciones de navegación"
          initial={{
            opacity: 0,
            scale: 0.96,
            y: popoverPos.placement === 'bottom' ? -6 : 6,
          }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{
            opacity: 0,
            scale: 0.96,
            y: popoverPos.placement === 'bottom' ? -4 : 4,
          }}
          transition={motionTransition}
          style={{
            position: 'fixed',
            top: popoverPos.top,
            left: popoverPos.left,
            width: popoverPos.width,
            maxHeight: popoverPos.maxHeight,
            zIndex: 9999,
          }}
          className="dsb-glass-strong rounded-2xl p-3 overflow-y-auto overscroll-contain shadow-2xl border border-sky-200/70"
        >
          {/* Header */}
          <div className="flex items-start justify-between gap-2 pb-2.5 border-b border-slate-200/70">
            <div className="flex items-start gap-2 min-w-0">
              <span
                data-preserve-surface="true"
                className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-[#0B4F6C] to-[#0E7490] text-white shadow-xs"
              >
                <MapPin className="h-3.5 w-3.5" />
              </span>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-1.5">
                  <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-slate-500">
                    Cómo llegar
                  </p>
                  {hasCoords && (
                    <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-1.5 py-[1px] text-[9.5px] font-bold text-emerald-700">
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                      Pin GPS exacto
                    </span>
                  )}
                </div>
                <p
                  className="mt-0.5 text-xs font-semibold text-slate-900 leading-snug line-clamp-2 break-words"
                  title={displayLocation}
                >
                  {displayLocation}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-0.5 shrink-0">
              <button
                type="button"
                onClick={handleCopyAddress}
                title={copied ? 'Dirección copiada' : 'Copiar dirección'}
                aria-label="Copiar dirección"
                className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-slate-500 hover:bg-white/70 hover:text-slate-900 transition-colors cursor-pointer"
              >
                {copied ? (
                  <Check className="h-3.5 w-3.5 text-emerald-600" />
                ) : (
                  <Copy className="h-3.5 w-3.5" />
                )}
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Cerrar menú de ubicación"
                className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-slate-500 hover:bg-white/70 hover:text-slate-900 transition-colors cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {/* Direct Turn-by-Turn Navigation Links */}
          <div className="mt-2.5 space-y-2">
            <a
              href={googleMapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => setOpen(false)}
              className="group flex min-h-[44px] w-full items-center justify-between gap-2.5 rounded-xl border border-emerald-200/80 bg-emerald-50/80 px-3 py-2 text-left transition-all hover:bg-emerald-100 hover:-translate-y-0.5 motion-reduce:hover:translate-y-0"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <span
                  data-preserve-surface="true"
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-[#16A34A] via-[#059669] to-[#0D9488] text-white shadow-xs"
                >
                  <Route className="h-4 w-4" />
                </span>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-emerald-950 leading-tight">
                    Google Maps
                  </p>
                  <p className="text-[11px] font-medium text-emerald-800/85 leading-tight mt-0.5">
                    Iniciar ruta en auto
                  </p>
                </div>
              </div>
              <ExternalLink className="h-3.5 w-3.5 shrink-0 text-emerald-700 opacity-75 group-hover:opacity-100 transition-opacity" />
            </a>

            <a
              href={wazeUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => setOpen(false)}
              className="group flex min-h-[44px] w-full items-center justify-between gap-2.5 rounded-xl border border-sky-200/80 bg-sky-50/85 px-3 py-2 text-left transition-all hover:bg-sky-100 hover:-translate-y-0.5 motion-reduce:hover:translate-y-0"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <span
                  data-preserve-surface="true"
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-[#0284C7] via-[#0EA5E9] to-[#22D3EE] text-white shadow-xs"
                >
                  <Navigation className="h-4 w-4" />
                </span>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-sky-950 leading-tight">
                    Waze
                  </p>
                  <p className="text-[11px] font-medium text-sky-800/85 leading-tight mt-0.5">
                    Iniciar ruta GPS
                  </p>
                </div>
              </div>
              <ExternalLink className="h-3.5 w-3.5 shrink-0 text-sky-700 opacity-75 group-hover:opacity-100 transition-opacity" />
            </a>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );

  return (
    <div className={`relative inline-flex ${className}`}>
      <button
        ref={buttonRef}
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={(e) => {
          e.stopPropagation();
          setOpen((prev) => !prev);
        }}
        title={`Cómo llegar a: ${displayLocation}`}
        className={`inline-flex items-center justify-center border font-semibold transition-colors cursor-pointer ${sizeClasses} ${
          open
            ? 'border-sky-400 bg-sky-100 text-sky-900 shadow-xs'
            : 'border-sky-200 bg-sky-50 text-sky-800 hover:bg-sky-100'
        }`}
      >
        <Navigation className={`${iconSizeClasses} shrink-0`} />
        <span>Cómo llegar</span>
      </button>

      {portalTarget ? createPortal(popoverNode, portalTarget) : null}
    </div>
  );
};
