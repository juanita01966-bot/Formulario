import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Gift,
  Maximize2,
  PackageCheck,
  Sparkles,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type { GiftItem, GiftVisualKey, Lead, SelectedGiftSummary } from '../../types/app';
import { GiftIllustration, resolveGiftUsageTip } from '../gifts/GiftIllustration';

const DEFAULT_GIFT_ACCENT = '#C88A2B';

export function resolveLeadDisplayGifts(lead: Lead, catalogGifts: GiftItem[] = []): GiftItem[] {
  const byId = new Map<string, GiftItem>();
  const byName = new Map<string, GiftItem>();
  for (const g of catalogGifts) {
    if (g.id) byId.set(g.id, g);
    if (g.name) byName.set(g.name.trim().toLowerCase(), g);
  }

  const rawSelected =
    Array.isArray(lead.selectedGifts) && lead.selectedGifts.length > 0
      ? lead.selectedGifts
      : Array.isArray(lead.qualification?.selectedGifts) &&
          lead.qualification.selectedGifts.length > 0
        ? lead.qualification.selectedGifts
        : [];

  const resolved: GiftItem[] = [];
  const seen = new Set<string>();

  if (rawSelected.length > 0) {
    for (const item of rawSelected) {
      if (!item || !item.id || seen.has(item.id)) continue;
      seen.add(item.id);
      const match =
        byId.get(item.id) ||
        (item.name ? byName.get(item.name.trim().toLowerCase()) : undefined);
      if (match) {
        resolved.push({
          ...match,
          customImageUrl: match.customImageUrl || item.customImageUrl || undefined,
          subtitle: match.subtitle || item.subtitle || '',
        });
      } else {
        resolved.push({
          id: item.id,
          name: item.name,
          subtitle: item.subtitle || 'Obsequio exclusivo Royal Prestige',
          tag: 'Obsequio',
          visualKey: (item.visualKey || 'cutlery') as GiftVisualKey,
          customImageUrl: item.customImageUrl || undefined,
          accentColor: DEFAULT_GIFT_ACCENT,
          active: true,
          stockLabel: 'Disponible',
        });
      }
    }
    return resolved;
  }

  // Backward-compatible fallback for legacy single-gift leads
  const legacyMatch =
    (lead.giftId ? byId.get(lead.giftId) : undefined) ||
    (lead.giftName ? byName.get(lead.giftName.trim().toLowerCase()) : undefined);

  if (legacyMatch) {
    return [legacyMatch];
  }

  if (lead.giftName && lead.giftName.trim()) {
    return [
      {
        id: lead.giftId || `legacy-${lead.id}`,
        name: lead.giftName.trim(),
        subtitle: 'Obsequio exclusivo Royal Prestige',
        tag: 'Obsequio',
        visualKey: (lead.giftVisualKey || 'cutlery') as GiftVisualKey,
        accentColor: DEFAULT_GIFT_ACCENT,
        active: true,
        stockLabel: 'Disponible',
      },
    ];
  }

  return [];
}

export function getLeadGiftIds(lead: Lead): string[] {
  const rawSelected =
    Array.isArray(lead.selectedGifts) && lead.selectedGifts.length > 0
      ? lead.selectedGifts
      : Array.isArray(lead.qualification?.selectedGifts) &&
          lead.qualification.selectedGifts.length > 0
        ? lead.qualification.selectedGifts
        : [];

  if (rawSelected.length > 0) {
    return Array.from(
      new Set(
        rawSelected
          .map((item) => (typeof item?.id === 'string' ? item.id.trim() : ''))
          .filter(Boolean)
      )
    );
  }
  return lead.giftId && lead.giftId.trim() ? [lead.giftId.trim()] : [];
}

export function toSelectedGiftSummaries(
  giftIds: string[],
  catalogGifts: GiftItem[]
): SelectedGiftSummary[] {
  const byId = new Map(catalogGifts.map((g) => [g.id, g]));
  const seen = new Set<string>();
  const out: SelectedGiftSummary[] = [];
  for (const rawId of giftIds) {
    const id = rawId.trim();
    if (!id || seen.has(id)) continue;
    const g = byId.get(id);
    if (!g) continue;
    seen.add(id);
    out.push({
      id: g.id,
      name: g.name,
      visualKey: g.visualKey,
      subtitle: g.subtitle,
      customImageUrl: g.customImageUrl ?? null,
    });
    if (out.length >= 10) break;
  }
  return out;
}

export function formatLeadGiftNames(lead: Lead, catalogGifts: GiftItem[] = []): string {
  const displayGifts = resolveLeadDisplayGifts(lead, catalogGifts);
  if (displayGifts.length > 0) {
    return displayGifts.map((g) => g.name).join(' + ');
  }
  return (lead.giftName || '').trim();
}

// ============================================================================
// GiftLightboxModal — Full-Screen Luxury Presentation & Zoom Theater
// ============================================================================

export interface GiftLightboxModalProps {
  open: boolean;
  gifts: GiftItem[];
  initialGiftId?: string | null;
  selectedIds?: string[];
  onToggleSelect?: (giftId: string) => void;
  onClose: () => void;
  title?: string;
}

export const GiftLightboxModal: React.FC<GiftLightboxModalProps> = ({
  open,
  gifts,
  initialGiftId,
  selectedIds = [],
  onToggleSelect,
  onClose,
  title = 'Presentación de Obsequios',
}) => {
  const [activeIndex, setActiveIndex] = useState(0);
  const [zoomed, setZoomed] = useState(false);
  const [imgErrors, setImgErrors] = useState<Record<string, boolean>>({});
  const touchStartXRef = useRef<number | null>(null);
  const touchStartYRef = useRef<number | null>(null);
  const stageScrollRef = useRef<HTMLDivElement | null>(null);
  const thumbsStripRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const idx = initialGiftId ? gifts.findIndex((g) => g.id === initialGiftId) : 0;
    setActiveIndex(idx >= 0 ? idx : 0);
    setZoomed(false);
  }, [open, initialGiftId, gifts]);

  useEffect(() => {
    setZoomed(false);
    if (stageScrollRef.current) {
      stageScrollRef.current.scrollTo({ top: 0, left: 0 });
    }
  }, [activeIndex]);

  const safeIndex = gifts.length > 0 ? Math.min(Math.max(0, activeIndex), gifts.length - 1) : 0;
  const currentGift = gifts[safeIndex] || null;
  const hasMultiple = gifts.length > 1;

  const goPrev = useCallback(() => {
    if (gifts.length <= 1) return;
    setActiveIndex((prev) => (prev - 1 + gifts.length) % gifts.length);
  }, [gifts.length]);

  const goNext = useCallback(() => {
    if (gifts.length <= 1) return;
    setActiveIndex((prev) => (prev + 1) % gifts.length);
  }, [gifts.length]);

  // Capture-phase keyboard handler so Escape closes ONLY the lightbox (never parent modals)
  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();
        onClose();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        e.stopPropagation();
        goPrev();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        e.stopPropagation();
        goNext();
      }
    };
    window.addEventListener('keydown', handleKeyDown, true);
    return () => window.removeEventListener('keydown', handleKeyDown, true);
  }, [open, onClose, goPrev, goNext]);

  // Center active thumbnail in strip
  useEffect(() => {
    if (!open || !thumbsStripRef.current) return;
    const activeBtn = thumbsStripRef.current.querySelector<HTMLElement>(
      `[data-thumb-index="${safeIndex}"]`
    );
    if (activeBtn && typeof activeBtn.scrollIntoView === 'function') {
      activeBtn.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
    }
  }, [open, safeIndex]);

  // Center scroll container when toggling zoom ON
  const handleToggleZoom = useCallback(() => {
    setZoomed((prev) => {
      const next = !prev;
      if (next) {
        window.requestAnimationFrame(() => {
          const el = stageScrollRef.current;
          if (!el) return;
          el.scrollTo({
            left: Math.max(0, (el.scrollWidth - el.clientWidth) / 2),
            top: Math.max(0, (el.scrollHeight - el.clientHeight) / 2),
            behavior: 'smooth',
          });
        });
      }
      return next;
    });
  }, []);

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (zoomed || gifts.length <= 1 || e.touches.length !== 1) return;
    touchStartXRef.current = e.touches[0].clientX;
    touchStartYRef.current = e.touches[0].clientY;
  };

  const handleTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    if (zoomed || gifts.length <= 1 || touchStartXRef.current === null || touchStartYRef.current === null) {
      touchStartXRef.current = null;
      touchStartYRef.current = null;
      return;
    }
    const endX = e.changedTouches[0]?.clientX ?? touchStartXRef.current;
    const endY = e.changedTouches[0]?.clientY ?? touchStartYRef.current;
    const dx = endX - touchStartXRef.current;
    const dy = endY - touchStartYRef.current;
    touchStartXRef.current = null;
    touchStartYRef.current = null;
    if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.25) {
      if (dx < 0) goNext();
      else goPrev();
    }
  };

  const portalTarget =
    typeof document !== 'undefined'
      ? (document.querySelector('.dsb-theme-root') ?? document.body)
      : null;

  if (!portalTarget) return null;

  const isSelected = currentGift ? selectedIds.includes(currentGift.id) : false;
  const selectedOrderIndex = currentGift ? selectedIds.indexOf(currentGift.id) : -1;
  const accent = currentGift?.accentColor || DEFAULT_GIFT_ACCENT;
  const showCustomImage = Boolean(
    currentGift?.customImageUrl && !imgErrors[currentGift.id]
  );
  const usageTip = currentGift ? resolveGiftUsageTip(currentGift) : '';

  return createPortal(
    <AnimatePresence>
      {open && currentGift && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label={`Presentación de regalo: ${currentGift.name}`}
          data-preserve-surface="true"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          onClick={onClose}
          className="fixed inset-0 z-[130] flex flex-col bg-black/88 backdrop-blur-md text-white overflow-hidden"
        >
          {/* Top Studio Header Bar */}
          <div
            onClick={(e) => e.stopPropagation()}
            className="flex items-center justify-between gap-2 px-3 sm:px-6 py-2.5 sm:py-3.5 border-b border-white/12 bg-black/50 shrink-0 min-w-0"
          >
            <div className="flex items-center gap-2 sm:gap-3 min-w-0">
              <span className="flex h-8 w-8 sm:h-9 sm:w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#C88A2B] via-[#E5AE4E] to-[#8C4A19] text-[#1A0E06] shadow-md">
                <Sparkles className="h-4 w-4 sm:h-4.5 sm:w-4.5" />
              </span>
              <div className="min-w-0">
                <p className="text-[10px] sm:text-[11px] font-bold uppercase tracking-[0.14em] text-[#F4D084] truncate">
                  {title}
                </p>
                <div className="flex items-center gap-2 text-[11px] sm:text-xs text-stone-300 tabular-nums">
                  <span>
                    {safeIndex + 1} / {gifts.length}
                  </span>
                  {onToggleSelect && (
                    <span className="inline-flex items-center gap-1 rounded-full border border-[#E5AE4E]/45 bg-[#C88A2B]/20 px-2 py-0.5 text-[10px] font-bold text-[#FDE68A]">
                      {selectedIds.length === 0
                        ? '0 seleccionados'
                        : selectedIds.length === 1
                          ? '1 regalo seleccionado'
                          : `${selectedIds.length} regalos seleccionados`}
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              <button
                type="button"
                onClick={handleToggleZoom}
                aria-pressed={zoomed}
                aria-label={zoomed ? 'Alejar vista (1x)' : 'Acercar vista (1.65x)'}
                className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-bold transition-all cursor-pointer ${
                  zoomed
                    ? 'border-[#F4D084] bg-[#C88A2B] text-[#1B1007] shadow-[0_0_20px_-4px_rgba(229,174,78,0.65)]'
                    : 'border-white/20 bg-white/10 hover:bg-white/18 text-white'
                }`}
              >
                {zoomed ? (
                  <>
                    <ZoomOut className="h-4 w-4 shrink-0" />
                    <span className="hidden min-[390px]:inline">1.65×</span>
                  </>
                ) : (
                  <>
                    <ZoomIn className="h-4 w-4 shrink-0" />
                    <span className="hidden min-[390px]:inline">Zoom</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={onClose}
                aria-label="Cerrar presentación"
                className="inline-flex h-[38px] w-[38px] sm:h-10 sm:w-10 items-center justify-center rounded-full border border-white/20 bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
          </div>

          {/* Main Scrollable Content Area (Stage + Luxury Metadata) */}
          <div
            onClick={(e) => e.stopPropagation()}
            className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-3 sm:px-6 py-3 sm:py-5"
          >
            <div className="mx-auto max-w-5xl grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-6 items-center">
              {/* HUGE Crystal-Clear Visual Presentation Stage */}
              <div className="lg:col-span-7 relative min-w-0">
                <div
                  className="relative overflow-hidden rounded-[22px] sm:rounded-[28px] border border-white/15 shadow-[0_28px_70px_-20px_rgba(0,0,0,0.85)]"
                  style={{
                    background: `radial-gradient(85% 75% at 50% 42%, ${accent}38 0%, rgba(28, 22, 18, 0.92) 56%, rgba(10, 9, 12, 0.98) 100%)`,
                  }}
                >
                  {/* Prev / Next Navigation Arrows */}
                  {hasMultiple && !zoomed && (
                    <>
                      <button
                        type="button"
                        onClick={goPrev}
                        aria-label="Regalo anterior"
                        className="absolute left-2 sm:left-3 top-1/2 -translate-y-1/2 z-20 inline-flex h-10 w-10 sm:h-11 sm:w-11 items-center justify-center rounded-full border border-white/25 bg-black/55 hover:bg-black/80 text-white backdrop-blur-md shadow-lg active:scale-95 transition-all cursor-pointer"
                      >
                        <ChevronLeft className="h-5 w-5 sm:h-6 sm:w-6" />
                      </button>
                      <button
                        type="button"
                        onClick={goNext}
                        aria-label="Siguiente regalo"
                        className="absolute right-2 sm:right-3 top-1/2 -translate-y-1/2 z-20 inline-flex h-10 w-10 sm:h-11 sm:w-11 items-center justify-center rounded-full border border-white/25 bg-black/55 hover:bg-black/80 text-white backdrop-blur-md shadow-lg active:scale-95 transition-all cursor-pointer"
                      >
                        <ChevronRight className="h-5 w-5 sm:h-6 sm:w-6" />
                      </button>
                    </>
                  )}

                  {/* Selected Order Badge Overlay */}
                  {isSelected && onToggleSelect && (
                    <span className="absolute top-3 left-3 z-20 inline-flex items-center gap-1 rounded-full border border-[#FDE68A]/70 bg-gradient-to-r from-[#8B0018] via-[#B45309] to-[#C88A2B] px-2.5 py-1 text-[11px] font-bold text-white shadow-lg">
                      <Check className="h-3.5 w-3.5 shrink-0" />
                      <span>
                        Asignado #{selectedOrderIndex + 1}
                      </span>
                    </span>
                  )}

                  {/* Zoomable & Scrollable Pan Viewport */}
                  <div
                    ref={stageScrollRef}
                    onTouchStart={handleTouchStart}
                    onTouchEnd={handleTouchEnd}
                    className={`relative h-[270px] sm:h-[380px] lg:h-[440px] w-full ${
                      zoomed ? 'overflow-auto cursor-zoom-out' : 'overflow-hidden cursor-zoom-in'
                    }`}
                  >
                    <div
                      role="button"
                      tabIndex={0}
                      onClick={handleToggleZoom}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          handleToggleZoom();
                        }
                      }}
                      aria-label={
                        zoomed
                          ? 'Toca para volver a tamaño normal'
                          : 'Toca para acercar el regalo a 1.65x'
                      }
                      className="flex items-center justify-center transition-all duration-300 ease-out select-none"
                      style={{
                        width: zoomed ? '165%' : '100%',
                        height: zoomed ? '165%' : '100%',
                        minWidth: '100%',
                        minHeight: '100%',
                      }}
                    >
                      <motion.div
                        key={currentGift.id}
                        initial={{ opacity: 0, scale: 0.94 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                        className="flex h-full w-full items-center justify-center p-5 sm:p-8"
                      >
                        {showCustomImage ? (
                          <img
                            src={currentGift.customImageUrl}
                            alt={currentGift.name}
                            referrerPolicy="no-referrer"
                            draggable={false}
                            onError={() =>
                              setImgErrors((prev) => ({ ...prev, [currentGift.id]: true }))
                            }
                            className="max-h-full max-w-full object-contain bg-transparent select-none drop-shadow-[0_24px_38px_rgba(0,0,0,0.72)] transition-transform duration-300"
                          />
                        ) : (
                          <GiftIllustration
                            visualKey={currentGift.visualKey}
                            accentColor={accent}
                            size={zoomed ? 320 : 230}
                            alt={currentGift.name}
                          />
                        )}
                      </motion.div>
                    </div>
                  </div>

                  {/* Subtle Floating Zoom Hint */}
                  <div className="pointer-events-none absolute bottom-2.5 inset-x-3 flex justify-center z-10">
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-black/65 backdrop-blur-md px-3 py-1 text-[10.5px] font-semibold text-stone-200">
                      {zoomed ? (
                        <>
                          <ZoomOut className="h-3 w-3 text-[#F4D084]" />
                          <span>Zoom 1.65× · Desliza para recorrer o toca para alejar</span>
                        </>
                      ) : (
                        <>
                          <ZoomIn className="h-3 w-3 text-[#F4D084]" />
                          <span>Toca la imagen para acercar (1.65×)</span>
                        </>
                      )}
                    </span>
                  </div>
                </div>
              </div>

              {/* Luxury Metadata & Action Panel */}
              <div className="lg:col-span-5 space-y-3.5 sm:space-y-4 min-w-0">
                <div className="flex flex-wrap items-center gap-1.5">
                  {currentGift.tag && (
                    <span className="inline-flex items-center gap-1 rounded-full border border-[#E5AE4E]/45 bg-[#C88A2B]/18 px-2.5 py-0.5 text-[11px] font-bold text-[#FDE68A]">
                      <Sparkles className="h-3 w-3 shrink-0" />
                      <span>{currentGift.tag}</span>
                    </span>
                  )}
                  {currentGift.stockLabel && (
                    <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/40 bg-emerald-500/18 px-2.5 py-0.5 text-[11px] font-bold text-emerald-200">
                      <PackageCheck className="h-3 w-3 shrink-0" />
                      <span>{currentGift.stockLabel}</span>
                    </span>
                  )}
                  {currentGift.active === false && (
                    <span className="inline-flex items-center rounded-full border border-[#F4D084]/50 bg-[#C88A2B]/22 px-2.5 py-0.5 text-[10.5px] font-bold text-[#FDE68A]">
                      Exhibición · Catálogo
                    </span>
                  )}
                </div>

                <div className="space-y-1.5">
                  <h2 className="font-serif text-xl sm:text-2xl lg:text-[26px] font-bold text-white leading-tight break-words">
                    {currentGift.name}
                  </h2>
                  {currentGift.subtitle && (
                    <p className="text-xs sm:text-sm text-stone-300 leading-relaxed break-words">
                      {currentGift.subtitle}
                    </p>
                  )}
                </div>

                {/* Usage Tip Card ("Tip para mostrar al cliente") */}
                {usageTip && (
                  <div className="rounded-2xl border border-[#E5AE4E]/30 bg-white/[0.06] p-3.5 space-y-1">
                    <span className="inline-flex items-center gap-1.5 text-[10.5px] font-bold uppercase tracking-[0.12em] text-[#F4D084]">
                      <Gift className="h-3.5 w-3.5 shrink-0" />
                      <span>Tip para mostrar al cliente</span>
                    </span>
                    <p className="text-xs sm:text-[13px] text-stone-200 leading-relaxed break-words">
                      {usageTip}
                    </p>
                  </div>
                )}

                {/* Prominent Assign / Remove CTA (Picker Mode) */}
                {onToggleSelect && (
                  <div className="pt-1 space-y-2">
                    <button
                      type="button"
                      onClick={() => onToggleSelect(currentGift.id)}
                      className={`w-full min-h-[48px] inline-flex items-center justify-center gap-2 rounded-2xl border px-4 py-3 text-sm font-bold transition-all active:scale-[0.985] cursor-pointer shadow-lg ${
                        isSelected
                          ? 'border-emerald-300/65 bg-gradient-to-r from-emerald-700 via-emerald-600 to-teal-600 text-white hover:brightness-110'
                          : 'border-[#F5D67B]/70 bg-gradient-to-r from-[#8B0018] via-[#B83B1D] to-[#C88A2B] text-white hover:brightness-110'
                      }`}
                    >
                      {isSelected ? (
                        <>
                          <Check className="h-4.5 w-4.5 shrink-0" />
                          <span>✓ Asignado · Quitar</span>
                        </>
                      ) : (
                        <>
                          <Gift className="h-4.5 w-4.5 shrink-0" />
                          <span>Asignar este regalo</span>
                        </>
                      )}
                    </button>

                    <div className="flex items-center justify-between gap-2 text-[11px] text-stone-300 px-1">
                      <span>
                        {selectedIds.length === 0
                          ? 'Puedes asignar uno o varios regalos.'
                          : selectedIds.length === 1
                            ? '1 regalo asignado · Puedes sumar más.'
                            : `${selectedIds.length} regalos asignados a este prospecto.`}
                      </span>
                      <button
                        type="button"
                        onClick={onClose}
                        className="font-bold text-[#F4D084] hover:underline shrink-0 cursor-pointer"
                      >
                        Listo
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Bottom Interactive Thumbnail Strip */}
          {hasMultiple && (
            <div
              onClick={(e) => e.stopPropagation()}
              className="border-t border-white/12 bg-black/65 px-3 sm:px-6 py-2.5 shrink-0"
            >
              <div
                ref={thumbsStripRef}
                className="mx-auto max-w-5xl flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5"
              >
                {gifts.map((g, idx) => {
                  const isCurrent = idx === safeIndex;
                  const gSelectedIdx = selectedIds.indexOf(g.id);
                  const gSelected = gSelectedIdx >= 0;
                  const thumbCustomOk = Boolean(g.customImageUrl && !imgErrors[g.id]);
                  return (
                    <button
                      key={g.id}
                      type="button"
                      data-thumb-index={idx}
                      onClick={() => setActiveIndex(idx)}
                      aria-label={`Ver ${g.name}`}
                      aria-current={isCurrent ? 'true' : undefined}
                      className={`relative flex items-center gap-2 shrink-0 rounded-xl border px-2 py-1.5 text-left transition-all cursor-pointer max-w-[175px] ${
                        isCurrent
                          ? 'border-[#F4D084] bg-white/16 shadow-[0_0_16px_-4px_rgba(244,208,132,0.55)]'
                          : 'border-white/14 bg-white/[0.05] hover:bg-white/10 opacity-80 hover:opacity-100'
                      }`}
                    >
                      <div className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-black/45 p-1 overflow-hidden">
                        {thumbCustomOk ? (
                          <img
                            src={g.customImageUrl}
                            alt={g.name}
                            referrerPolicy="no-referrer"
                            draggable={false}
                            onError={() =>
                              setImgErrors((prev) => ({ ...prev, [g.id]: true }))
                            }
                            className="h-full w-full object-contain bg-transparent select-none"
                          />
                        ) : (
                          <GiftIllustration
                            visualKey={g.visualKey}
                            accentColor={g.accentColor || DEFAULT_GIFT_ACCENT}
                            size={30}
                            alt={g.name}
                          />
                        )}
                      </div>
                      <span className="text-[11px] font-semibold text-white line-clamp-2 leading-tight min-w-0">
                        {g.name}
                      </span>
                      {gSelected && onToggleSelect && (
                        <span className="absolute -top-1.5 -right-1.5 inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-gradient-to-r from-[#8B0018] to-[#C88A2B] border border-[#FDE68A]/80 px-1 text-[9.5px] font-extrabold text-white shadow">
                          #{gSelectedIdx + 1}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </motion.div>
      )}
    </AnimatePresence>,
    portalTarget
  );
};

// ============================================================================
// InteractiveGiftShowcasePicker — Multi-Select Visual Grid + Full-Screen Mode
// ============================================================================

export interface InteractiveGiftShowcasePickerProps {
  gifts: GiftItem[];
  selectedIds?: string[];
  selectedGiftIds?: string[];
  onChange?: (nextIds: string[]) => void;
  disabled?: boolean;
  readOnly?: boolean;
  label?: string;
  maxGifts?: number;
}

export const InteractiveGiftShowcasePicker: React.FC<InteractiveGiftShowcasePickerProps> = ({
  gifts,
  selectedIds,
  selectedGiftIds,
  onChange,
  disabled = false,
  readOnly = false,
  label,
  maxGifts = 10,
}) => {
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [lightboxGiftId, setLightboxGiftId] = useState<string | null>(null);
  const [imgErrors, setImgErrors] = useState<Record<string, boolean>>({});

  const effectiveSelectedIds = useMemo(
    () => (readOnly ? [] : (selectedIds ?? selectedGiftIds ?? [])),
    [readOnly, selectedIds, selectedGiftIds]
  );

  // In readOnly showcase mode, show ALL gifts (active first, then disabled, preserving catalog order in each group);
  // in picker mode, keep active gifts plus any currently selected inactive gift visible
  const visibleGifts = useMemo(() => {
    if (readOnly) {
      const activeGifts: GiftItem[] = [];
      const disabledGifts: GiftItem[] = [];
      for (const g of gifts) {
        if (g.active) activeGifts.push(g);
        else disabledGifts.push(g);
      }
      return [...activeGifts, ...disabledGifts];
    }
    const selectedSet = new Set(effectiveSelectedIds);
    return gifts.filter((g) => g.active || selectedSet.has(g.id));
  }, [gifts, effectiveSelectedIds, readOnly]);

  const handleToggleGift = useCallback(
    (giftId: string) => {
      if (disabled || readOnly || !onChange) return;
      if (effectiveSelectedIds.includes(giftId)) {
        onChange(effectiveSelectedIds.filter((id) => id !== giftId));
      } else {
        if (effectiveSelectedIds.length >= maxGifts) return;
        onChange([...effectiveSelectedIds, giftId]);
      }
    },
    [disabled, readOnly, effectiveSelectedIds, onChange, maxGifts]
  );

  const openPresentation = (giftId?: string | null) => {
    if (visibleGifts.length === 0) return;
    const targetId =
      giftId ||
      (!readOnly
        ? effectiveSelectedIds.find((id) => visibleGifts.some((g) => g.id === id))
        : undefined) ||
      visibleGifts[0]?.id ||
      null;
    setLightboxGiftId(targetId);
    setLightboxOpen(true);
  };

  const resolvedLabel = label ?? (readOnly ? 'Regalos disponibles' : 'Regalos asignados');

  const countLabel =
    effectiveSelectedIds.length === 0
      ? 'Sin regalo seleccionado'
      : effectiveSelectedIds.length === 1
        ? '1 regalo seleccionado'
        : `${effectiveSelectedIds.length} regalos seleccionados`;

  return (
    <div className="space-y-2.5 min-w-0 max-w-full">
      {/* Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 min-w-0">
        {readOnly ? (
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#22150E]">
                <Gift className="h-3.5 w-3.5 shrink-0 text-[#B84A27]" />
                <span>{resolvedLabel}</span>
              </span>
              {visibleGifts.length > 0 && (
                <span className="inline-flex items-center rounded-full border border-[#DFCBB3] bg-white/80 px-2 py-0.5 text-[10.5px] font-bold text-[#6E5341] tabular-nums">
                  {visibleGifts.length} {visibleGifts.length === 1 ? 'regalo' : 'regalos'}
                </span>
              )}
            </div>
            <p className="text-[11px] text-[#6E5341] mt-0.5 leading-snug">
              Toca cualquiera para ampliar y mostrar al cliente
            </p>
          </div>
        ) : (
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#22150E]">
                <Gift className="h-3.5 w-3.5 shrink-0 text-[#B84A27]" />
                <span>{resolvedLabel}</span>
              </span>
              <span
                data-preserve-surface={effectiveSelectedIds.length > 0 ? 'true' : undefined}
                className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10.5px] font-bold tabular-nums ${
                  effectiveSelectedIds.length > 0
                    ? 'border-[#E5AE4E]/80 bg-gradient-to-r from-[#8B0018] via-[#B45309] to-[#C88A2B] text-white shadow-2xs'
                    : 'border-[#DFCBB3] bg-white/80 text-[#6E5341]'
                }`}
              >
                {countLabel}
              </span>
            </div>
            <p className="text-[11px] text-[#6E5341] mt-0.5 leading-snug">
              Toca uno o varios regalos para asignarlos · Usa{' '}
              <span className="font-semibold">Ampliar</span> para mostrarlo al cliente.
            </p>
          </div>
        )}

        <div className="flex items-center gap-1.5 shrink-0">
          {!readOnly && effectiveSelectedIds.length > 0 && !disabled && onChange && (
            <button
              type="button"
              onClick={() => onChange([])}
              className="min-h-[34px] rounded-full border border-[#DFCBB3] bg-white/85 hover:bg-[#FAF3E8] px-2.5 py-1 text-[11px] font-semibold text-[#6E5341] transition-colors cursor-pointer"
            >
              Limpiar
            </button>
          )}
          {visibleGifts.length > 0 && (
            <button
              type="button"
              disabled={disabled}
              data-preserve-surface="true"
              onClick={() => openPresentation()}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-[#F5D67B]/75 bg-gradient-to-r from-[#8B0018] via-[#B83B1D] to-[#C88A2B] px-3 py-1.5 text-[11.5px] font-bold text-white shadow-[0_6px_16px_-6px_rgba(139,0,24,0.55)] hover:brightness-105 active:scale-[0.98] transition-all cursor-pointer disabled:opacity-50"
            >
              <Maximize2 className="h-3.5 w-3.5 shrink-0" />
              <span>Presentar en grande</span>
            </button>
          )}
        </div>
      </div>

      {/* Visual Responsive Gift Card Grid */}
      {visibleGifts.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#DFCBB3] bg-[#FAF3E8]/60 px-3 py-5 text-center text-xs text-[#6E5341]">
          {readOnly
            ? 'No hay regalos registrados en el catálogo en este momento.'
            : 'No hay regalos activos en el catálogo en este momento.'}
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 sm:gap-2.5 min-w-0">
          {visibleGifts.map((gift) => {
            const selectedIdx = readOnly ? -1 : effectiveSelectedIds.indexOf(gift.id);
            const isSelected = !readOnly && selectedIdx >= 0;
            const customOk = Boolean(gift.customImageUrl && !imgErrors[gift.id]);
            const accent = gift.accentColor || DEFAULT_GIFT_ACCENT;
            const handleCardActivate = () => {
              if (disabled) return;
              if (readOnly) {
                openPresentation(gift.id);
              } else {
                handleToggleGift(gift.id);
              }
            };

            return (
              <div
                key={gift.id}
                role="button"
                tabIndex={disabled ? -1 : 0}
                aria-pressed={readOnly ? undefined : isSelected}
                aria-label={readOnly ? `Ampliar ${gift.name}` : undefined}
                aria-disabled={disabled}
                onClick={handleCardActivate}
                onKeyDown={(e) => {
                  if (disabled) return;
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    handleCardActivate();
                  }
                }}
                className={`group relative flex flex-col min-w-0 rounded-2xl border p-2 sm:p-2.5 text-left transition-all select-none ${
                  disabled ? 'opacity-60 cursor-not-allowed' : 'cursor-pointer active:scale-[0.985]'
                } ${
                  isSelected
                    ? 'border-[#C88A2B] ring-2 ring-[#C88A2B]/80 bg-[#FEF7E8] shadow-[0_10px_24px_-12px_rgba(200,138,43,0.45)]'
                    : 'border-[#E6D5BF] bg-white/85 hover:border-[#C88A2B]/70'
                }`}
              >
                {/* Visual Preview Box */}
                <div
                  data-preserve-surface="true"
                  className="relative flex h-24 sm:h-28 w-full items-center justify-center rounded-xl overflow-hidden mb-2 border border-white/15"
                  style={{
                    background: `radial-gradient(85% 80% at 50% 42%, ${accent}38 0%, #241710 68%, #140C08 100%)`,
                  }}
                >
                  {/* Selection Order Pill (Top-Left, interactive picker mode only) */}
                  {!readOnly &&
                    (isSelected ? (
                      <span className="absolute top-1.5 left-1.5 z-10 inline-flex items-center gap-0.5 rounded-full border border-[#FDE68A]/80 bg-gradient-to-r from-[#8B0018] via-[#B45309] to-[#C88A2B] px-1.5 py-0.5 text-[10px] font-extrabold text-white shadow-md tabular-nums">
                        <Check className="h-2.5 w-2.5 shrink-0" />
                        <span>#{selectedIdx + 1}</span>
                      </span>
                    ) : (
                      <span className="absolute top-1.5 left-1.5 z-10 inline-flex h-5 w-5 items-center justify-center rounded-full border border-white/30 bg-black/45 text-white/70 group-hover:border-[#F4D084] transition-colors">
                        <span className="h-2 w-2 rounded-full bg-white/25 group-hover:bg-[#F4D084]/75" />
                      </span>
                    ))}

                  {/* Dedicated Ampliar (Enlarge) Icon Button (Top-Right — stops propagation!) */}
                  <button
                    type="button"
                    disabled={disabled}
                    onClick={(e) => {
                      e.stopPropagation();
                      openPresentation(gift.id);
                    }}
                    aria-label={`Ampliar ${gift.name}`}
                    title="Ampliar para mostrar al cliente"
                    className="absolute top-1.5 right-1.5 z-10 inline-flex h-7 w-7 items-center justify-center rounded-full border border-white/30 bg-black/60 hover:bg-[#C88A2B] hover:border-[#FDE68A] hover:text-[#1B1007] text-white backdrop-blur-sm shadow transition-all cursor-pointer"
                  >
                    <Maximize2 className="h-3.5 w-3.5" />
                  </button>

                  {/* Artwork: Real Product Photo or Crisp SVG Illustration */}
                  {customOk ? (
                    <img
                      src={gift.customImageUrl}
                      alt={gift.name}
                      referrerPolicy="no-referrer"
                      draggable={false}
                      onError={() =>
                        setImgErrors((prev) => ({ ...prev, [gift.id]: true }))
                      }
                      className="h-full w-full object-contain bg-transparent select-none p-2 drop-shadow-[0_10px_18px_rgba(0,0,0,0.6)] transition-transform duration-300 group-hover:scale-105"
                    />
                  ) : (
                    <GiftIllustration
                      visualKey={gift.visualKey}
                      accentColor={accent}
                      size={74}
                      alt={gift.name}
                    />
                  )}

                  {gift.active === false && (
                    <span className="absolute bottom-1.5 left-1.5 z-10 inline-flex items-center rounded-full bg-black/75 border border-[#F4D084]/55 px-2 py-0.5 text-[9.5px] font-bold tracking-wide text-[#FDE68A] backdrop-blur-sm shadow-sm">
                      {readOnly ? 'Exhibición' : 'Inactivo'}
                    </span>
                  )}
                </div>

                {/* Gift Name & Subtitle */}
                <div className="min-w-0 flex-1 space-y-0.5">
                  <p className="text-[11.5px] sm:text-xs font-bold text-[#22150E] leading-snug line-clamp-2 break-words">
                    {gift.name}
                  </p>
                  {gift.subtitle && (
                    <p className="text-[10px] text-[#6E5341] line-clamp-1 break-words">
                      {gift.subtitle}
                    </p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Full-Screen Presentation & Zoom Lightbox */}
      <GiftLightboxModal
        open={lightboxOpen}
        gifts={visibleGifts}
        initialGiftId={lightboxGiftId}
        selectedIds={readOnly ? [] : effectiveSelectedIds}
        onToggleSelect={readOnly || disabled || !onChange ? undefined : handleToggleGift}
        onClose={() => setLightboxOpen(false)}
        title={readOnly ? 'Presentación de Obsequios' : 'Catálogo Interactivo de Obsequios'}
      />
    </div>
  );
};

// ============================================================================
// AssignedGiftsChipList — Sleek Click-to-Enlarge Chips for Prospect Cards
// ============================================================================

export interface AssignedGiftsChipListProps {
  lead: Lead;
  catalogGifts?: GiftItem[];
  compact?: boolean;
  onOpenGift?: (gifts: GiftItem[], initialGiftId: string) => void;
  className?: string;
}

export const AssignedGiftsChipList: React.FC<AssignedGiftsChipListProps> = ({
  lead,
  catalogGifts = [],
  compact = false,
  onOpenGift,
  className = '',
}) => {
  const [localLightboxGiftId, setLocalLightboxGiftId] = useState<string | null>(null);
  const [imgErrors, setImgErrors] = useState<Record<string, boolean>>({});

  const displayGifts = useMemo(
    () => resolveLeadDisplayGifts(lead, catalogGifts),
    [lead, catalogGifts]
  );

  if (displayGifts.length === 0) return null;

  const handleOpen = (e: React.MouseEvent, giftId: string) => {
    e.stopPropagation();
    if (onOpenGift) {
      onOpenGift(displayGifts, giftId);
    } else {
      setLocalLightboxGiftId(giftId);
    }
  };

  return (
    <>
      <div className={`flex flex-wrap items-center gap-1.5 min-w-0 max-w-full ${className}`}>
        {displayGifts.map((gift, idx) => {
          const customOk = Boolean(gift.customImageUrl && !imgErrors[gift.id]);
          return (
            <button
              key={`${lead.id}-gift-${gift.id}-${idx}`}
              type="button"
              onClick={(e) => handleOpen(e, gift.id)}
              title={`Ampliar regalo: ${gift.name}`}
              aria-label={`Ampliar regalo ${gift.name}`}
              className={`group inline-flex max-w-full min-w-0 items-center gap-1.5 rounded-xl border border-[#DFCBB3] bg-[#FAF3E8]/85 hover:border-[#C88A2B] hover:bg-[#F3E4CE] text-[#4E382B] transition-all cursor-pointer active:scale-[0.98] ${
                compact ? 'px-2 py-0.5 text-[10.5px]' : 'px-2.5 py-1 text-[11px] sm:text-xs'
              }`}
            >
              <span
                data-preserve-surface="true"
                className={`flex shrink-0 items-center justify-center rounded-md overflow-hidden border border-white/15 bg-[#1D120C] ${
                  compact ? 'h-4 w-4 p-0.5' : 'h-5 w-5 p-0.5'
                }`}
              >
                {customOk ? (
                  <img
                    src={gift.customImageUrl}
                    alt=""
                    referrerPolicy="no-referrer"
                    draggable={false}
                    onError={() => setImgErrors((prev) => ({ ...prev, [gift.id]: true }))}
                    className="h-full w-full object-contain"
                  />
                ) : (
                  <GiftIllustration
                    visualKey={gift.visualKey}
                    accentColor={gift.accentColor || DEFAULT_GIFT_ACCENT}
                    size={compact ? 14 : 16}
                  />
                )}
              </span>

              <span className="min-w-0 font-semibold text-[#22150E] truncate max-w-[175px] sm:max-w-[230px]">
                {displayGifts.length > 1 ? `#${idx + 1} ` : ''}
                {gift.name}
              </span>

              <span className="inline-flex shrink-0 items-center gap-0.5 text-[10px] font-bold text-[#9E4725] group-hover:text-[#8B0018]">
                <Maximize2 className={compact ? 'h-2.5 w-2.5' : 'h-3 w-3'} />
                {!compact && <span className="hidden sm:inline">Ampliar</span>}
              </span>
            </button>
          );
        })}
      </div>

      {!onOpenGift && (
        <GiftLightboxModal
          open={Boolean(localLightboxGiftId)}
          gifts={displayGifts}
          initialGiftId={localLightboxGiftId}
          onClose={() => setLocalLightboxGiftId(null)}
          title={`Obsequio${displayGifts.length > 1 ? 's' : ''} de ${lead.name}`}
        />
      )}
    </>
  );
};
