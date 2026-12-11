import React, { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Calendar, ChevronDown, X } from 'lucide-react';
import { formatAppointmentDate } from '../../shared/qualificationCatalog';
import { CustomAppointmentCalendar } from './CustomAppointmentCalendar';

export interface DsbDatePickerProps {
  value: string; // 'YYYY-MM-DD' or ''
  onChange: (value: string) => void;
  placeholder?: string;
  ariaLabel?: string;
  disabled?: boolean;
  clearable?: boolean;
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

const POPOVER_WIDTH = 348;
const VIEWPORT_MARGIN = 8;
const GAP = 8;

export const DsbDatePicker: React.FC<DsbDatePickerProps> = ({
  value,
  onChange,
  placeholder = 'Seleccionar fecha',
  ariaLabel,
  disabled = false,
  clearable = false,
  size = 'md',
  className = '',
}) => {
  const dialogId = useId();
  const [open, setOpen] = useState(false);
  const [popoverPos, setPopoverPos] = useState<PopoverCoords | null>(null);
  const [portalTarget, setPortalTarget] = useState<HTMLElement | null>(null);

  const triggerWrapRef = useRef<HTMLDivElement | null>(null);
  const buttonRef = useRef<HTMLButtonElement | null>(null);
  const popoverRef = useRef<HTMLDivElement | null>(null);
  const prefersReducedMotion = useReducedMotion();

  const formattedValue = value ? formatAppointmentDate(value) : '';

  const updatePosition = useCallback(() => {
    const anchor = triggerWrapRef.current || buttonRef.current;
    if (!anchor || typeof window === 'undefined') return;

    const rect = anchor.getBoundingClientRect();
    const vv = window.visualViewport;
    const vw = vv?.width ?? window.innerWidth;
    const vh = vv?.height ?? window.innerHeight;
    const vvOffsetLeft = vv?.offsetLeft ?? 0;
    const vvOffsetTop = vv?.offsetTop ?? 0;

    const width = Math.min(POPOVER_WIDTH, Math.max(240, vw - VIEWPORT_MARGIN * 2));
    const estimatedHeight = popoverRef.current?.offsetHeight || 420;

    const spaceBelow = vvOffsetTop + vh - rect.bottom - GAP;
    const spaceAbove = rect.top - vvOffsetTop - GAP;

    const placement: 'bottom' | 'top' =
      spaceBelow >= estimatedHeight || spaceBelow >= spaceAbove ? 'bottom' : 'top';

    const availableHeight = placement === 'bottom' ? spaceBelow : spaceAbove;
    const maxViewportHeight = Math.max(160, vh - VIEWPORT_MARGIN * 2);
    const maxHeight = Math.min(
      maxViewportHeight,
      Math.max(
        Math.min(estimatedHeight, maxViewportHeight),
        Math.max(160, Math.min(480, availableHeight - 12))
      )
    );

    let left = rect.left;
    if (left + width > vvOffsetLeft + vw - VIEWPORT_MARGIN) {
      left = rect.right - width;
    }
    left = Math.max(
      vvOffsetLeft + VIEWPORT_MARGIN,
      Math.min(left, vvOffsetLeft + vw - width - VIEWPORT_MARGIN)
    );

    const renderedHeight = Math.min(estimatedHeight, maxHeight);
    const idealTop =
      placement === 'bottom' ? rect.bottom + GAP : rect.top - renderedHeight - GAP;
    const maxTop = vvOffsetTop + vh - renderedHeight - VIEWPORT_MARGIN;
    const top = Math.max(vvOffsetTop + VIEWPORT_MARGIN, Math.min(idealTop, maxTop));

    setPopoverPos({ top, left, width, maxHeight, placement });
  }, []);

  useLayoutEffect(() => {
    if (!open) return;
    const anchor = triggerWrapRef.current || buttonRef.current;
    if (anchor && typeof document !== 'undefined') {
      const themeRoot = (anchor.closest('.dsb-theme-root') ?? document.querySelector('.dsb-theme-root')) as HTMLElement | null;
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
      if (triggerWrapRef.current?.contains(target)) return;
      if (popoverRef.current?.contains(target)) return;
      setOpen(false);
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        setOpen(false);
        requestAnimationFrame(() => {
          buttonRef.current?.focus({ preventScroll: true });
        });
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
    if (disabled && open) {
      setOpen(false);
    }
  }, [disabled, open]);

  const sizeClasses =
    size === 'sm'
      ? 'min-h-[36px] rounded-xl px-3 py-1.5 text-xs gap-2'
      : 'min-h-[42px] rounded-xl px-3.5 py-2 text-sm gap-2';

  const iconSizeClasses = size === 'sm' ? 'h-3.5 w-3.5' : 'h-4 w-4';

  const motionTransition = prefersReducedMotion
    ? { duration: 0.01 }
    : { type: 'spring' as const, stiffness: 460, damping: 32, mass: 0.75 };

  const popoverNode = (
    <AnimatePresence>
      {open && popoverPos && (
        <motion.div
          ref={popoverRef}
          id={dialogId}
          role="dialog"
          aria-label={ariaLabel || 'Selector de fecha'}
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
          className="z-[9999] dsb-glass-strong rounded-[22px] sm:rounded-[24px] overflow-y-auto overscroll-contain shadow-2xl border border-[#E6D5BF]/90 p-1.5"
        >
          {/* Subtle top gold glint */}
          <div
            aria-hidden="true"
            className="pointer-events-none mx-3 mb-1 h-px bg-gradient-to-r from-transparent via-[#D4AF37]/80 to-transparent"
          />

          <CustomAppointmentCalendar
            mode="filter"
            compact
            selectedDate={value || null}
            onSelectDate={(d) => {
              onChange(d ?? '');
              if (d) setOpen(false);
            }}
          />
        </motion.div>
      )}
    </AnimatePresence>
  );

  const showClear = Boolean(clearable && value && !disabled);

  return (
    <div ref={triggerWrapRef} className={`relative w-full ${className}`}>
      <button
        ref={buttonRef}
        type="button"
        disabled={disabled}
        data-dsb-disabled-control={disabled ? 'true' : undefined}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={open ? dialogId : undefined}
        aria-label={ariaLabel || placeholder}
        onClick={(e) => {
          e.stopPropagation();
          if (!disabled) setOpen((prev) => !prev);
        }}
        className={`flex w-full items-center justify-between border text-left font-medium transition-all outline-none ${sizeClasses} ${
          showClear ? 'pr-8' : ''
        } ${
          disabled
            ? 'border-stone-200 bg-stone-100 text-stone-400 cursor-not-allowed'
            : open
              ? 'border-[#C88A2B] bg-white/95 text-[#22150E] ring-2 ring-[#C88A2B]/20 shadow-xs cursor-pointer'
              : 'border-[#DFCBB3] bg-white/85 text-[#22150E] hover:bg-white hover:border-[#C8A85B]/80 shadow-2xs cursor-pointer'
        }`}
      >
        <span className="flex min-w-0 items-center gap-2">
          <Calendar
            className={`${iconSizeClasses} shrink-0 ${
              value && !disabled ? 'text-[#9A6315]' : 'text-slate-400'
            }`}
          />
          <span
            className={`truncate ${
              formattedValue ? 'font-semibold' : 'text-slate-400 font-normal'
            }`}
          >
            {formattedValue || placeholder}
          </span>
        </span>

        {!showClear && (
          <ChevronDown
            className={`h-4 w-4 shrink-0 text-slate-400 transition-transform duration-200 ${
              open ? 'rotate-180 text-[#9A6315]' : ''
            }`}
          />
        )}
      </button>

      {showClear && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onChange('');
          }}
          aria-label="Limpiar fecha"
          title="Limpiar fecha"
          className="absolute right-1.5 top-1/2 -translate-y-1/2 inline-flex h-6 w-6 items-center justify-center rounded-lg text-slate-400 hover:bg-stone-100 hover:text-[#22150E] transition-colors cursor-pointer"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      )}

      {portalTarget ? createPortal(popoverNode, portalTarget) : null}
    </div>
  );
};
