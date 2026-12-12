import React, { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Check, ChevronDown, Search, X } from 'lucide-react';

export interface DsbSelectOption {
  value: string;
  label: string;
  description?: string;
  icon?: React.ReactNode;
  group?: string;
  disabled?: boolean;
}

export interface DsbSelectProps {
  value: string;
  onChange: (value: string) => void;
  options: DsbSelectOption[];
  placeholder?: string;
  ariaLabel?: string;
  id?: string;
  disabled?: boolean;
  searchable?: boolean;
  size?: 'sm' | 'md';
  className?: string;
  buttonClassName?: string;
}

interface DropdownPosition {
  top?: number;
  bottom?: number;
  left: number;
  width: number;
  maxHeight: number;
  placement: 'bottom' | 'top';
}

interface OptionGroupBucket {
  group: string | null;
  items: Array<{ option: DsbSelectOption; flatIndex: number }>;
}

const VIEWPORT_MARGIN = 8;
const GAP = 6;
const MAX_DROPDOWN_HEIGHT = 320;
const MIN_DROPDOWN_WIDTH = 160;
const MIN_SEARCH_DROPDOWN_WIDTH = 220;

function normalizeSearchText(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

export const DsbSelect: React.FC<DsbSelectProps> = ({
  value,
  onChange,
  options,
  placeholder = 'Seleccionar...',
  ariaLabel,
  id,
  disabled = false,
  searchable,
  size = 'md',
  className = '',
  buttonClassName = '',
}) => {
  const generatedId = useId();
  const listboxId = `${id || generatedId}-listbox`;

  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState<number>(-1);
  const [dropdownPos, setDropdownPos] = useState<DropdownPosition | null>(null);
  const [portalTarget, setPortalTarget] = useState<HTMLElement | null>(null);

  const buttonRef = useRef<HTMLButtonElement | null>(null);
  const popoverRef = useRef<HTMLDivElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const optionRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const prefersReducedMotion = useReducedMotion();

  const showSearch = searchable ?? options.length >= 10;

  const selectedOption = useMemo(
    () => options.find((opt) => opt.value === value) ?? null,
    [options, value]
  );

  const filteredOptions = useMemo(() => {
    const cleanQuery = normalizeSearchText(query);
    if (!cleanQuery) return options;
    return options.filter((opt) => {
      const hay = normalizeSearchText(
        `${opt.label} ${opt.description ?? ''} ${opt.group ?? ''}`
      );
      return hay.includes(cleanQuery);
    });
  }, [options, query]);

  const groupedBuckets = useMemo<OptionGroupBucket[]>(() => {
    const buckets: OptionGroupBucket[] = [];
    const byGroup = new Map<string, OptionGroupBucket>();

    filteredOptions.forEach((option, flatIndex) => {
      const groupName = option.group?.trim() || null;
      const key = groupName ?? '__default__';
      let bucket = byGroup.get(key);
      if (!bucket) {
        bucket = { group: groupName, items: [] };
        byGroup.set(key, bucket);
        buckets.push(bucket);
      }
      bucket.items.push({ option, flatIndex });
    });

    return buckets;
  }, [filteredOptions]);

  const updatePosition = useCallback(() => {
    const btn = buttonRef.current;
    if (!btn || typeof window === 'undefined') return;

    const rect = btn.getBoundingClientRect();
    const vv = window.visualViewport;
    const vw = vv?.width ?? window.innerWidth;
    const vh = vv?.height ?? window.innerHeight;
    const vvOffsetLeft = vv?.offsetLeft ?? 0;
    const vvOffsetTop = vv?.offsetTop ?? 0;
    const layoutVh = window.innerHeight;

    const desiredWidth = Math.max(
      rect.width,
      showSearch ? MIN_SEARCH_DROPDOWN_WIDTH : MIN_DROPDOWN_WIDTH
    );
    const width = Math.min(desiredWidth, Math.max(120, vw - VIEWPORT_MARGIN * 2));

    const spaceBelow = vvOffsetTop + vh - rect.bottom - GAP;
    const spaceAbove = rect.top - vvOffsetTop - GAP;
    const estimatedHeight = Math.min(
      popoverRef.current?.offsetHeight || 260,
      MAX_DROPDOWN_HEIGHT
    );

    const placement: 'bottom' | 'top' =
      spaceBelow >= estimatedHeight || spaceBelow >= spaceAbove ? 'bottom' : 'top';

    const availableHeight = placement === 'bottom' ? spaceBelow : spaceAbove;
    const maxViewportHeight = Math.max(120, vh - VIEWPORT_MARGIN * 2);
    const maxHeight = Math.min(
      maxViewportHeight,
      Math.max(160, Math.min(MAX_DROPDOWN_HEIGHT, availableHeight - 12))
    );

    let left = rect.left;
    if (left + width > vvOffsetLeft + vw - VIEWPORT_MARGIN) {
      left = rect.right - width;
    }
    left = Math.max(
      vvOffsetLeft + VIEWPORT_MARGIN,
      Math.min(left, vvOffsetLeft + vw - width - VIEWPORT_MARGIN)
    );

    if (placement === 'bottom') {
      const clampedHeight = Math.min(estimatedHeight, maxHeight);
      const maxTop = vvOffsetTop + vh - clampedHeight - VIEWPORT_MARGIN;
      const top = Math.max(vvOffsetTop + VIEWPORT_MARGIN, Math.min(rect.bottom + GAP, maxTop));
      setDropdownPos({
        top,
        left,
        width,
        maxHeight,
        placement,
      });
    } else if (spaceAbove >= 140) {
      setDropdownPos({
        bottom: Math.max(VIEWPORT_MARGIN, layoutVh - rect.top + GAP),
        left,
        width,
        maxHeight: Math.min(maxHeight, Math.max(120, spaceAbove - 4)),
        placement,
      });
    } else {
      setDropdownPos({
        top: vvOffsetTop + VIEWPORT_MARGIN,
        left,
        width,
        maxHeight,
        placement,
      });
    }
  }, [showSearch]);

  const findNextEnabledIndex = useCallback(
    (startIndex: number, direction: 1 | -1): number => {
      const len = filteredOptions.length;
      if (len === 0) return -1;
      for (let step = 0; step < len; step++) {
        const idx = (startIndex + direction * step + len) % len;
        if (!filteredOptions[idx]?.disabled) {
          return idx;
        }
      }
      return -1;
    },
    [filteredOptions]
  );

  const closeDropdown = useCallback((restoreFocus = false) => {
    setOpen(false);
    setQuery('');
    if (restoreFocus) {
      requestAnimationFrame(() => {
        buttonRef.current?.focus({ preventScroll: true });
      });
    }
  }, []);

  const handleSelectOption = useCallback(
    (opt: DsbSelectOption) => {
      if (opt.disabled) return;
      onChange(opt.value);
      closeDropdown(true);
    },
    [onChange, closeDropdown]
  );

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

  // Initialize active index when opening or when filtered options change
  useEffect(() => {
    if (!open) return;
    const selectedIdx = filteredOptions.findIndex(
      (opt) => opt.value === value && !opt.disabled
    );
    if (selectedIdx >= 0) {
      setActiveIndex(selectedIdx);
    } else {
      setActiveIndex(findNextEnabledIndex(0, 1));
    }
  }, [open, filteredOptions, value, findNextEnabledIndex]);

  // Focus search input on open if searchable
  useEffect(() => {
    if (!open || !showSearch) return;
    const raf = requestAnimationFrame(() => {
      searchInputRef.current?.focus({ preventScroll: true });
    });
    return () => cancelAnimationFrame(raf);
  }, [open, showSearch]);

  // Scroll active option into view
  useEffect(() => {
    if (!open || activeIndex < 0) return;
    const el = optionRefs.current[activeIndex];
    if (el && typeof el.scrollIntoView === 'function') {
      el.scrollIntoView({ block: 'nearest' });
    }
  }, [open, activeIndex]);

  // Outside click, keyboard navigation, resize & scroll listeners
  useEffect(() => {
    if (!open) return;

    const handlePointerDown = (event: MouseEvent | TouchEvent) => {
      const target = event.target as Node | null;
      if (!target) return;
      if (buttonRef.current?.contains(target)) return;
      if (popoverRef.current?.contains(target)) return;
      closeDropdown(false);
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        closeDropdown(true);
        return;
      }

      if (event.key === 'ArrowDown') {
        event.preventDefault();
        setActiveIndex((prev) => findNextEnabledIndex(prev < 0 ? 0 : prev + 1, 1));
        return;
      }

      if (event.key === 'ArrowUp') {
        event.preventDefault();
        setActiveIndex((prev) =>
          findNextEnabledIndex(prev < 0 ? filteredOptions.length - 1 : prev - 1, -1)
        );
        return;
      }

      if (event.key === 'Home') {
        if (document.activeElement === searchInputRef.current) return;
        event.preventDefault();
        setActiveIndex(findNextEnabledIndex(0, 1));
        return;
      }

      if (event.key === 'End') {
        if (document.activeElement === searchInputRef.current) return;
        event.preventDefault();
        setActiveIndex(findNextEnabledIndex(filteredOptions.length - 1, -1));
        return;
      }

      if (event.key === 'Enter') {
        if (activeIndex >= 0 && filteredOptions[activeIndex]) {
          event.preventDefault();
          handleSelectOption(filteredOptions[activeIndex]);
        }
        return;
      }

      if (event.key === 'Tab') {
        closeDropdown(false);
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
  }, [open, activeIndex, filteredOptions, findNextEnabledIndex, handleSelectOption, closeDropdown, updatePosition]);

  // Close if disabled becomes true
  useEffect(() => {
    if (disabled && open) {
      closeDropdown(false);
    }
  }, [disabled, open, closeDropdown]);

  const handleTriggerKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>) => {
    if (disabled) return;
    if (
      !open &&
      (event.key === 'ArrowDown' ||
        event.key === 'ArrowUp' ||
        event.key === 'Enter' ||
        event.key === ' ')
    ) {
      event.preventDefault();
      setOpen(true);
    }
  };

  const sizeClasses =
    size === 'sm'
      ? 'min-h-[36px] rounded-xl px-2.5 sm:px-3 py-1.5 text-xs gap-1.5 sm:gap-2'
      : 'min-h-[42px] rounded-xl px-3.5 py-2 text-sm gap-2';

  const motionTransition = prefersReducedMotion
    ? { duration: 0.01 }
    : { type: 'spring' as const, stiffness: 460, damping: 32, mass: 0.75 };

  const dropdownNode = (
    <AnimatePresence>
      {open && dropdownPos && (
        <motion.div
          ref={popoverRef}
          role="listbox"
          id={listboxId}
          aria-label={ariaLabel || placeholder}
          initial={{
            opacity: 0,
            scale: 0.97,
            y: dropdownPos.placement === 'bottom' ? -6 : 6,
          }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{
            opacity: 0,
            scale: 0.97,
            y: dropdownPos.placement === 'bottom' ? -4 : 4,
          }}
          transition={motionTransition}
          style={{
            position: 'fixed',
            top: dropdownPos.top,
            bottom: dropdownPos.bottom,
            left: dropdownPos.left,
            width: dropdownPos.width,
            zIndex: 9999,
          }}
          className="z-[9999] dsb-glass-strong rounded-2xl overflow-hidden shadow-2xl border border-[#E6D5BF]/90"
        >
          {/* Subtle top gold glint */}
          <div
            aria-hidden="true"
            className="pointer-events-none h-px w-full bg-gradient-to-r from-transparent via-[#D4AF37]/80 to-transparent"
          />

          {/* Optional Search Input */}
          {showSearch && (
            <div className="p-2 border-b border-[#EFE3D2]">
              <div className="relative flex items-center">
                <Search className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-slate-400" />
                <input
                  ref={searchInputRef}
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Buscar..."
                  aria-label="Buscar opciones"
                  className="w-full rounded-xl border border-[#DFCBB3] bg-white/80 pl-8 pr-7 py-1.5 text-xs font-medium text-[#22150E] placeholder:text-slate-400 outline-none focus:border-[#C88A2B] transition-colors"
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => {
                      setQuery('');
                      searchInputRef.current?.focus({ preventScroll: true });
                    }}
                    aria-label="Limpiar búsqueda"
                    className="absolute right-1.5 inline-flex h-5 w-5 items-center justify-center rounded-md text-slate-400 hover:text-slate-700 transition-colors cursor-pointer"
                  >
                    <X className="h-3 w-3" />
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Options List */}
          <div
            className="overflow-y-auto overscroll-contain p-1.5 space-y-0.5"
            style={{
              maxHeight: showSearch
                ? Math.max(100, dropdownPos.maxHeight - 54)
                : dropdownPos.maxHeight,
            }}
          >
            {filteredOptions.length === 0 ? (
              <div className="px-3 py-5 text-center text-xs font-medium text-slate-500">
                Sin coincidencias
              </div>
            ) : (
              groupedBuckets.map((bucket, bucketIdx) => (
                <div
                  key={bucket.group ?? '__default__'}
                  className={
                    bucketIdx > 0 ? 'pt-1.5 mt-1.5 border-t border-[#EFE3D2]' : ''
                  }
                >
                  {bucket.group && (
                    <div className="px-2.5 pt-1 pb-1 text-[10px] font-bold uppercase tracking-[0.14em] text-[#8A6D5B] select-none">
                      {bucket.group}
                    </div>
                  )}
                  <div className="space-y-0.5">
                    {bucket.items.map(({ option, flatIndex }) => {
                      const isSelected = option.value === value;
                      const isActive = flatIndex === activeIndex;
                      const isDisabled = Boolean(option.disabled);

                      return (
                        <button
                          key={`${option.value}-${flatIndex}`}
                          ref={(el) => {
                            optionRefs.current[flatIndex] = el;
                          }}
                          type="button"
                          role="option"
                          aria-selected={isSelected}
                          aria-disabled={isDisabled}
                          disabled={isDisabled}
                          onMouseEnter={() => {
                            if (!isDisabled) setActiveIndex(flatIndex);
                          }}
                          onClick={(e) => {
                            e.stopPropagation();
                            handleSelectOption(option);
                          }}
                          className={`group flex w-full items-center justify-between gap-2.5 rounded-xl px-2.5 py-2 text-left transition-colors ${
                            isDisabled
                              ? 'opacity-45 cursor-not-allowed text-slate-400'
                              : isSelected
                                ? 'bg-amber-50/85 text-amber-900 border border-[#E5C17B] font-semibold cursor-pointer'
                                : isActive
                                  ? 'bg-stone-100 text-[#22150E] border border-transparent cursor-pointer'
                                  : 'text-slate-700 border border-transparent hover:bg-stone-100 hover:text-[#22150E] cursor-pointer'
                          }`}
                        >
                          {option.icon ? (
                            <span
                              aria-hidden="true"
                              className="inline-flex shrink-0 items-center justify-center"
                            >
                              {option.icon}
                            </span>
                          ) : null}

                          <div className="min-w-0 flex-1">
                            <div
                              className={`truncate leading-snug ${
                                size === 'sm' ? 'text-xs' : 'text-[13px]'
                              } ${isSelected ? 'font-bold' : 'font-medium'}`}
                            >
                              {option.label}
                            </div>
                            {option.description && (
                              <div className="mt-0.5 truncate text-[11px] font-normal text-slate-500 leading-snug">
                                {option.description}
                              </div>
                            )}
                          </div>

                          {isSelected && (
                            <Check className="h-3.5 w-3.5 shrink-0 text-[#9A6315] stroke-[2.6]" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );

  return (
    <div className={`relative w-full ${className}`}>
      <button
        ref={buttonRef}
        id={id}
        type="button"
        disabled={disabled}
        data-dsb-disabled-control={disabled ? 'true' : undefined}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listboxId : undefined}
        aria-label={ariaLabel}
        onClick={(e) => {
          e.stopPropagation();
          if (!disabled) setOpen((prev) => !prev);
        }}
        onKeyDown={handleTriggerKeyDown}
        className={`flex w-full items-center justify-between border text-left font-medium transition-all outline-none ${sizeClasses} ${
          disabled
            ? 'border-stone-200 bg-stone-100 text-stone-400 cursor-not-allowed'
            : open
              ? 'border-[#C88A2B] bg-white/95 text-[#22150E] ring-2 ring-[#C88A2B]/20 shadow-xs cursor-pointer'
              : 'border-[#DFCBB3] bg-white/85 text-[#22150E] hover:bg-white hover:border-[#C8A85B]/80 shadow-2xs cursor-pointer'
        } ${buttonClassName}`}
      >
        <span
          className={`flex min-w-0 flex-1 items-center gap-2 ${
            selectedOption ? '' : 'text-slate-400 font-normal'
          }`}
        >
          {selectedOption?.icon ? (
            <span
              aria-hidden="true"
              className="inline-flex shrink-0 items-center justify-center"
            >
              {selectedOption.icon}
            </span>
          ) : null}
          <span className="min-w-0 truncate">
            {selectedOption ? selectedOption.label : placeholder}
          </span>
        </span>

        <ChevronDown
          className={`${size === 'sm' ? 'h-3.5 w-3.5' : 'h-4 w-4'} shrink-0 text-slate-400 transition-transform duration-200 ${
            open ? 'rotate-180 text-[#9A6315]' : ''
          }`}
        />
      </button>

      {portalTarget ? createPortal(dropdownNode, portalTarget) : null}
    </div>
  );
};
