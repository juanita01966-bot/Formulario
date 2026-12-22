import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  Check,
  Edit3,
  Gift,
  ImagePlus,
  Link2,
  Maximize2,
  Percent,
  Plus,
  RotateCcw,
  Scale,
  Shuffle,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import type {
  GiftItem,
  GiftThemeId,
  GiftVisualKey,
  ShowcaseStyleId,
  UserRole,
} from '../../types/app';
import {
  GIFT_VISUAL_OPTIONS,
  GiftIllustration,
  OFFICIAL_ROYAL_PNG_GALLERY,
  resolveGiftUsageTip,
} from '../gifts/GiftIllustration';
import type { UpsertGiftPayload } from '../../services/storeClient';
import { GiftLightboxModal } from './InteractiveGiftShowcasePicker';
import { SecretKeyModal } from './SecretKeyModal';
import { getEffectiveRoleTheme } from './roleTheme';

const CATALOG_ORDER_STORAGE_KEY = 'cipriano_gifts_catalog_order_v1';

/**
 * Normalizes Google Drive share URLs into direct embeddable thumbnail URLs
 * so <img> elements can render them without Drive viewer HTML wrappers.
 */
function normalizeImageUrl(raw: string): { url: string; isDrive: boolean } {
  const trimmed = raw.trim();
  if (!trimmed) return { url: '', isDrive: false };

  const driveFileMatch = trimmed.match(/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/);
  if (driveFileMatch?.[1]) {
    return {
      url: `https://drive.google.com/thumbnail?id=${driveFileMatch[1]}&sz=w800`,
      isDrive: true,
    };
  }

  const driveOpenMatch = trimmed.match(
    /drive\.google\.com\/(?:open|uc)\?(?:[^#]*&)?id=([a-zA-Z0-9_-]+)/
  );
  if (driveOpenMatch?.[1]) {
    return {
      url: `https://drive.google.com/thumbnail?id=${driveOpenMatch[1]}&sz=w800`,
      isDrive: true,
    };
  }

  return {
    url: trimmed,
    isDrive: trimmed.includes('drive.google.com/thumbnail?id='),
  };
}

/**
 * Resizes and compresses a desktop-uploaded image file to a lightweight data URL
 * (max 640x640) so it persists cleanly in JSON/localStorage.
 */
async function compressImageFile(file: File): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Selecciona un archivo de imagen válido (PNG, JPG, WebP, SVG).');
  }
  const maxDim = 640;
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('No se pudo leer el archivo seleccionado.'));
    reader.readAsDataURL(file);
  });

  if (file.type === 'image/svg+xml' || file.size <= 120 * 1024) {
    return dataUrl;
  }

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('No se pudo procesar la imagen seleccionada.'));
    el.src = dataUrl;
  });

  const scale = Math.min(1, maxDim / Math.max(img.width || 1, img.height || 1));
  const width = Math.max(1, Math.round(img.width * scale));
  const height = Math.max(1, Math.round(img.height * scale));

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return dataUrl;

  ctx.drawImage(img, 0, 0, width, height);
  const webp = canvas.toDataURL('image/webp', 0.85);
  return webp.startsWith('data:image/webp') ? webp : canvas.toDataURL('image/jpeg', 0.85);
}

type GiftWithProbability = GiftItem & { probability?: number };
type UpsertGiftWithProbability = UpsertGiftPayload & { probability?: number };

function sanitizeProbabilityValue(raw: unknown, fallback = 10): number {
  const num = typeof raw === 'number' ? raw : Number(raw);
  if (!Number.isFinite(num) || num < 0) return fallback;
  return Math.round(num * 100) / 100;
}

function getGiftProbability(gift: GiftItem): number {
  const raw = (gift as GiftWithProbability).probability;
  return typeof raw === 'number' && Number.isFinite(raw) && raw >= 0
    ? Math.round(raw * 100) / 100
    : 10;
}

function parseWeightInput(raw: string): number {
  const trimmed = raw.trim();
  if (!trimmed) return 0;
  const num = Number(trimmed);
  if (!Number.isFinite(num) || num < 0) return 0;
  return Math.round(num * 100) / 100;
}

function formatWeightNumber(value: number): string {
  const clean = Math.round(value * 100) / 100;
  return Number.isInteger(clean) ? String(clean) : String(Number(clean.toFixed(2)));
}

function formatProbabilityPercent(pct: number): string {
  if (!Number.isFinite(pct) || pct <= 0) return '0%';
  if (pct >= 99.95) return '100%';
  return `${pct.toFixed(1)}%`;
}

function readStoredOrder(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(CATALOG_ORDER_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((id): id is string => typeof id === 'string') : [];
  } catch {
    return [];
  }
}

function saveStoredOrder(ids: string[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(CATALOG_ORDER_STORAGE_KEY, JSON.stringify(ids));
  } catch {
    // Ignore storage quota errors
  }
}

export interface GiftsEditorProps {
  gifts: GiftItem[];
  giftTheme?: GiftThemeId;
  customBoxColor?: string;
  showcaseStyle?: ShowcaseStyleId;
  randomizeGifts?: boolean;
  userRole?: UserRole;
  customAccentColor?: string | null;
  onUpdateGiftTheme?: (
    giftTheme: GiftThemeId,
    customBoxColor: string | undefined,
    masterPassword: string
  ) => Promise<void>;
  onUpdateTheme?: (...args: unknown[]) => Promise<void> | void;
  onUpdateShowcaseSettings?: (
    updates: {
      showcaseStyle?: ShowcaseStyleId;
      randomizeGifts?: boolean;
    },
    masterPassword: string
  ) => Promise<void>;
  onCreateGift: (payload: UpsertGiftWithProbability, masterPassword: string) => Promise<void>;
  onUpdateGift: (
    id: string,
    updates: Partial<UpsertGiftWithProbability>,
    masterPassword: string
  ) => Promise<void>;
  onSaveGiftProbabilities?: (
    updates: Array<{ id: string; probability: number }>,
    masterPassword: string
  ) => Promise<void>;
  onDeleteGift: (id: string, masterPassword: string) => Promise<void>;
  onResetGifts: (masterPassword: string) => Promise<void>;
  onBusyChange?: (busy: boolean) => void;
}

const ACCENT_PRESETS = [
  { color: '#C88A2B', name: 'Ámbar Dorado' },
  { color: '#B84A27', name: 'Terracota' },
  { color: '#8C3B20', name: 'Castaño Otoño' },
  { color: '#4B644A', name: 'Salvia Bosque' },
  { color: '#A66328', name: 'Bambú Tostado' },
  { color: '#261810', name: 'Nogal Oscuro' },
];

const EXTRA_OFFICIAL_ROYAL_PNG_GALLERY: Array<{
  id: string;
  label: string;
  url: string;
  visualKey: GiftVisualKey;
  accentColor: string;
}> = [
  {
    id: 'gift-whistling-kettle',
    label: 'Tetera Silbadora',
    url: '/sin%20fondo/royal-tetera-silbadora.png',
    visualKey: 'kettle',
    accentColor: '#B8862D',
  },
  {
    id: 'gift-gourmet-skillet',
    label: 'Sartén Gourmet con Tapa',
    url: '/sin%20fondo/royal-sarten-gourmet.png',
    visualKey: 'skillet',
    accentColor: '#9E3316',
  },
  {
    id: 'gift-kitchen-shears',
    label: 'Tijeras Precision Series',
    url: '/sin%20fondo/royal-tijeras-cocina.png',
    visualKey: 'knife',
    accentColor: '#475569',
  },
  {
    id: 'gift-steel-colander',
    label: 'Colador de Acero Inoxidable',
    url: '/sin%20fondo/royal-colador-acero.png',
    visualKey: 'bowls',
    accentColor: '#64748B',
  },
];

const OFFICIAL_PNG_GALLERY_ITEMS = [
  ...OFFICIAL_ROYAL_PNG_GALLERY,
  ...EXTRA_OFFICIAL_ROYAL_PNG_GALLERY.filter(
    (extra) =>
      !OFFICIAL_ROYAL_PNG_GALLERY.some((base) => base.id === extra.id || base.url === extra.url)
  ),
];

const EMPTY_DRAFT: UpsertGiftWithProbability = {
  name: '',
  subtitle: '',
  usageTip: '',
  tag: 'Edición Oficial',
  visualKey: 'skillet',
  customImageUrl: '',
  accentColor: '#C88A2B',
  active: true,
  stockLabel: 'Disponible',
  probability: 11.1,
};

interface GiftCatalogCardProps {
  gift: GiftItem;
  weight: number;
  effectivePercent: number;
  confirmDeleteId: string | null;
  onToggleActive: (gift: GiftItem) => void;
  onPreview: (gift: GiftItem) => void;
  onEdit: (gift: GiftItem) => void;
  onRequestDelete: (id: string) => void;
  onConfirmDelete: (id: string) => void;
  onCancelDelete: () => void;
}

const GiftCatalogCard: React.FC<GiftCatalogCardProps> = ({
  gift,
  weight,
  effectivePercent,
  confirmDeleteId,
  onToggleActive,
  onPreview,
  onEdit,
  onRequestDelete,
  onConfirmDelete,
  onCancelDelete,
}) => {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [gift.customImageUrl]);

  const accent = gift.accentColor || '#C88A2B';
  const usageTip = resolveGiftUsageTip(gift);
  const showCustomImage = Boolean(gift.customImageUrl && !imgFailed);

  return (
    <motion.article
      layout="position"
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.96 }}
      transition={{ duration: 0.2 }}
      data-dsb-card={!gift.active ? 'locked' : 'default'}
      className={`dsb-mobile-card-item group/card relative rounded-2xl border p-3 sm:p-3.5 flex flex-col justify-between transition-all duration-200 ${
        gift.active
          ? 'dsb-glass-subtle bg-white/80 border-[#E6D5BF] hover:border-[#C88A2B]/60 hover:shadow-md'
          : 'border-stone-200/80 bg-stone-50/70 opacity-80'
      }`}
    >
      <div className="space-y-2.5">
        {/* Clean Frameless Studio Photo / Illustration Frame (NO 3D box, NO pedestal) */}
        <div
          data-preserve-surface="true"
          className={`relative h-32 sm:h-36 w-full overflow-hidden rounded-xl border transition-all ${
            gift.active
              ? 'border-white/15'
              : 'border-stone-500/25 grayscale-[0.45] opacity-80'
          }`}
          style={{
            background: gift.active
              ? `radial-gradient(85% 75% at 50% 42%, ${accent}34 0%, rgba(28, 22, 18, 0.92) 60%, rgba(12, 10, 12, 0.98) 100%)`
              : 'radial-gradient(circle at 50% 45%, #3F3A36, #1C1917 78%)',
          }}
        >
          {/* Clickable Preview Surface */}
          <button
            type="button"
            onClick={() => onPreview(gift)}
            aria-label={`Ampliar presentación de ${gift.name}`}
            className="flex h-full w-full items-center justify-center p-3.5 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E5AE4E]"
          >
            {showCustomImage ? (
              <img
                src={gift.customImageUrl}
                alt={gift.name}
                loading="lazy"
                referrerPolicy="no-referrer"
                draggable={false}
                onError={() => setImgFailed(true)}
                className="max-h-full max-w-full object-contain bg-transparent select-none drop-shadow-[0_12px_20px_rgba(0,0,0,0.62)] transition-transform duration-200 group-hover/card:scale-[1.04]"
              />
            ) : (
              <div className="transition-transform duration-200 group-hover/card:scale-[1.04]">
                <GiftIllustration
                  visualKey={gift.visualKey}
                  accentColor={accent}
                  size={86}
                  variant="clean"
                  alt={gift.name}
                />
              </div>
            )}
          </button>

          {/* Top-left Probability % Chip */}
          <span
            className={`pointer-events-none absolute top-2 left-2 inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10.5px] font-bold tabular-nums backdrop-blur-md ${
              !gift.active
                ? 'border-stone-500/40 bg-stone-900/80 text-stone-300'
                : weight === 0
                  ? 'border-rose-400/45 bg-rose-950/85 text-rose-200'
                  : 'border-[#E5AE4E]/50 bg-black/65 text-[#FDE68A]'
            }`}
            title={
              gift.active
                ? `Peso: ${formatWeightNumber(weight)}% · Efectiva: ${formatProbabilityPercent(effectivePercent)}`
                : 'Regalo oculto (0%)'
            }
          >
            <Percent className="h-2.5 w-2.5 shrink-0" />
            {!gift.active
              ? '0%'
              : `${formatWeightNumber(weight)}%`}
          </span>

          {/* Top-right Active/Hidden Switch */}
          <button
            type="button"
            role="switch"
            aria-checked={gift.active}
            aria-label={gift.active ? `Ocultar ${gift.name}` : `Activar ${gift.name}`}
            onClick={(e) => {
              e.stopPropagation();
              onToggleActive(gift);
            }}
            className={`absolute top-2 right-2 inline-flex min-h-[28px] items-center gap-1.5 rounded-full border px-2 py-0.5 text-[10.5px] font-bold backdrop-blur-md transition-colors cursor-pointer ${
              gift.active
                ? 'border-emerald-400/45 bg-emerald-950/85 text-emerald-200 hover:bg-emerald-900/90'
                : 'border-stone-500/45 bg-stone-900/90 text-stone-300 hover:bg-stone-800'
            }`}
          >
            <span
              className={`relative inline-flex h-3.5 w-6 shrink-0 items-center rounded-full transition-colors ${
                gift.active ? 'bg-emerald-500' : 'bg-stone-600'
              }`}
            >
              <span
                className={`inline-block h-2.5 w-2.5 rounded-full bg-white shadow transition-transform ${
                  gift.active ? 'translate-x-3' : 'translate-x-0.5'
                }`}
              />
            </span>
            <span>{gift.active ? 'Activo' : 'Oculto'}</span>
          </button>
        </div>

        {/* Gift Copy & Badges */}
        <div className="space-y-1.5 min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-1.5">
            <div className="flex items-center gap-1.5 min-w-0">
              <span
                data-preserve-surface="true"
                className="h-2.5 w-2.5 rounded-full shrink-0 ring-1 ring-black/10"
                style={{ backgroundColor: accent }}
              />
              <span className="text-[10.5px] font-bold uppercase tracking-wider text-[#8C4A19] truncate">
                {gift.tag || 'Catálogo Oficial'}
              </span>
            </div>

            {gift.stockLabel && (
              <span className="inline-flex shrink-0 items-center rounded-full border border-[#E6D5BF] bg-[#FAF3E8] px-2 py-0.5 text-[10px] font-semibold text-[#594133] truncate max-w-[130px]">
                {gift.stockLabel}
              </span>
            )}
          </div>

          <h3 className="font-serif text-[15px] sm:text-base font-bold text-[#22150E] leading-snug line-clamp-1">
            {gift.name}
          </h3>

          <p className="text-xs text-[#6E5341] leading-relaxed line-clamp-2 min-h-[2rem]">
            {gift.subtitle || 'Obsequio exclusivo del catálogo Royal Prestige.'}
          </p>

          {/* Compact Usage Tip */}
          <div className="rounded-xl border border-[#EAD9C2] bg-[#FAF4EA] px-2.5 py-1.5">
            <p className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-[#9A5B1F]">
              <Sparkles className="h-2.5 w-2.5 shrink-0" />
              Tip cliente
            </p>
            <p className="mt-0.5 text-[11px] leading-snug text-[#594133] line-clamp-2">
              {usageTip}
            </p>
          </div>
        </div>
      </div>

      {/* Compact Action Footer */}
      <div className="mt-3 pt-2.5 border-t border-[#EFE3D2] flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => onPreview(gift)}
          data-preserve-surface="true"
          className="dsb-role-btn-secondary inline-flex min-h-[38px] sm:min-h-[34px] flex-1 items-center justify-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer"
          title="Ampliar presentación"
        >
          <Maximize2 className="h-3.5 w-3.5 shrink-0" />
          <span>Ampliar</span>
        </button>

        <button
          type="button"
          onClick={() => onEdit(gift)}
          className="inline-flex min-h-[38px] sm:min-h-[34px] flex-1 items-center justify-center gap-1.5 rounded-xl border border-[#E6D5BF] bg-[#FAF3E8] px-2.5 py-1.5 text-xs font-semibold text-[#22150E] hover:bg-[#F3E4CE] transition-colors cursor-pointer"
          title="Editar regalo"
        >
          <Edit3 className="h-3.5 w-3.5 text-[#B84A27] shrink-0" />
          <span>Editar</span>
        </button>

        {confirmDeleteId === gift.id ? (
          <div className="inline-flex min-h-[38px] sm:min-h-[34px] shrink-0 items-center gap-2 rounded-xl bg-red-50 border border-red-200 px-2.5 py-1 text-xs">
            <button
              type="button"
              onClick={() => onConfirmDelete(gift.id)}
              className="font-bold text-red-700 hover:underline cursor-pointer"
            >
              Sí
            </button>
            <button
              type="button"
              onClick={onCancelDelete}
              className="font-medium text-[#6E5341] hover:underline cursor-pointer"
            >
              No
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => onRequestDelete(gift.id)}
            className="inline-flex min-h-[38px] min-w-[38px] sm:min-h-[34px] sm:min-w-[34px] shrink-0 items-center justify-center rounded-xl border border-transparent text-[#8B6F5B] hover:border-red-200 hover:bg-red-50 hover:text-red-600 transition-colors cursor-pointer"
            title="Eliminar regalo"
            aria-label={`Eliminar ${gift.name}`}
          >
            <Trash2 className="h-4 w-4" />
          </button>
        )}
      </div>
    </motion.article>
  );
};

export const GiftsEditor: React.FC<GiftsEditorProps> = ({
  gifts,
  giftTheme: _giftTheme,
  customBoxColor: _customBoxColor,
  showcaseStyle: _showcaseStyle,
  randomizeGifts = true,
  userRole = 'admin',
  customAccentColor = null,
  onUpdateGiftTheme: _onUpdateGiftTheme,
  onUpdateTheme,
  onUpdateShowcaseSettings,
  onCreateGift,
  onUpdateGift,
  onSaveGiftProbabilities,
  onDeleteGift,
  onResetGifts,
  onBusyChange,
}) => {
  const isAiManager = userRole === 'ai_manager';
  const orgRoleLabel = userRole === 'lider' ? 'Propietario' : 'Distribuidor';
  const adminTheme = getEffectiveRoleTheme(userRole, customAccentColor);

  const [activeSubTab, setActiveSubTab] = useState<'catalog' | 'distribution'>('catalog');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingGiftId, setEditingGiftId] = useState<string | null>(null);
  const [draft, setDraft] = useState<UpsertGiftWithProbability>(EMPTY_DRAFT);
  const [modalWeightInput, setModalWeightInput] = useState('11.1');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [savingSettings, setSavingSettings] = useState(false);
  const [savingProbabilities, setSavingProbabilities] = useState(false);
  const [probsSavedNotice, setProbsSavedNotice] = useState(false);
  const [driveDetected, setDriveDetected] = useState(false);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [lightboxGiftId, setLightboxGiftId] = useState<string | null>(null);
  const [orderedIds, setOrderedIds] = useState<string[]>(() => readStoredOrder());
  const [probDrafts, setProbDrafts] = useState<Record<string, string>>({});
  const [pendingSecretAction, setPendingSecretAction] = useState<{
    title: string;
    description: string;
    confirmLabel: string;
    run: (masterPassword: string) => Promise<void>;
    onCancel?: () => void;
  } | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Synchronize stored display order whenever gifts are added or removed
  useEffect(() => {
    const incomingIds = gifts.map((g) => g.id);
    setOrderedIds((prev) => {
      const validSet = new Set(incomingIds);
      const kept = prev.filter((id) => validSet.has(id));
      const missing = incomingIds.filter((id) => !kept.includes(id));
      const next = [...kept, ...missing];
      if (next.length === prev.length && next.every((id, idx) => id === prev[idx])) {
        return prev;
      }
      return next;
    });
  }, [gifts]);

  const orderedGifts = useMemo(() => {
    const byId = new Map(gifts.map((g) => [g.id, g]));
    const result: GiftItem[] = [];
    const seen = new Set<string>();
    for (const id of orderedIds) {
      const item = byId.get(id);
      if (item && !seen.has(id)) {
        result.push(item);
        seen.add(id);
      }
    }
    for (const g of gifts) {
      if (!seen.has(g.id)) {
        result.push(g);
        seen.add(g.id);
      }
    }
    return result;
  }, [gifts, orderedIds]);

  const isCustomOrdered = useMemo(() => {
    if (orderedGifts.length !== gifts.length) return false;
    return orderedGifts.some((g, idx) => gifts[idx]?.id !== g.id);
  }, [orderedGifts, gifts]);

  // Keep probability drafts synced with server gift probabilities
  useEffect(() => {
    setProbDrafts(() => {
      const next: Record<string, string> = {};
      for (const g of gifts) {
        next[g.id] = formatWeightNumber(getGiftProbability(g));
      }
      return next;
    });
  }, [gifts]);

  useEffect(() => {
    onBusyChange?.(
      modalOpen ||
        lightboxOpen ||
        savingSettings ||
        savingProbabilities ||
        Boolean(pendingSecretAction)
    );
    return () => onBusyChange?.(false);
  }, [modalOpen, lightboxOpen, savingSettings, savingProbabilities, pendingSecretAction, onBusyChange]);

  // Escape key closes Add/Edit modal when no nested modal is open
  useEffect(() => {
    if (!modalOpen || pendingSecretAction || lightboxOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setModalOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [modalOpen, pendingSecretAction, lightboxOpen]);

  const requestSecretAuth = (
    title: string,
    description: string,
    confirmLabel: string,
    run: (masterPassword: string) => Promise<void>,
    onCancel?: () => void,
    allowInstantForAi = true
  ) => {
    setErrorMsg(null);
    if (isAiManager && allowInstantForAi) {
      void run('').catch((err) => {
        setErrorMsg(err instanceof Error ? err.message : 'No se pudo completar el cambio.');
        onCancel?.();
      });
      return;
    }
    setPendingSecretAction({ title, description, confirmLabel, run, onCancel });
  };

  const activeCount = useMemo(() => orderedGifts.filter((g) => g.active).length, [orderedGifts]);

  const totalActiveWeight = useMemo(() => {
    let sum = 0;
    for (const gift of orderedGifts) {
      if (gift.active) {
        sum += getGiftProbability(gift);
      }
    }
    return Math.round(sum * 100) / 100;
  }, [orderedGifts]);

  const isSavedSumExact = activeCount > 0 && Math.abs(totalActiveWeight - 100) <= 0.15;

  // Draft probability metrics for Sub-tab 2
  const draftActiveWeightSum = useMemo(() => {
    let sum = 0;
    for (const gift of orderedGifts) {
      if (gift.active) {
        const raw = probDrafts[gift.id] ?? formatWeightNumber(getGiftProbability(gift));
        sum += parseWeightInput(raw);
      }
    }
    return Math.round(sum * 100) / 100;
  }, [orderedGifts, probDrafts]);

  const isDraftSumExact = activeCount > 0 && Math.abs(draftActiveWeightSum - 100) <= 0.15;

  const hasUnsavedProbs = useMemo(() => {
    return orderedGifts.some((gift) => {
      const current = getGiftProbability(gift);
      const raw = probDrafts[gift.id];
      if (raw === undefined) return false;
      return Math.abs(parseWeightInput(raw) - current) > 0.009;
    });
  }, [orderedGifts, probDrafts]);

  const openLightboxForGift = (gift?: GiftItem) => {
    if (orderedGifts.length === 0) return;
    const fallbackGift = orderedGifts.find((g) => g.active) || orderedGifts[0];
    setLightboxGiftId(gift?.id || fallbackGift?.id || null);
    setLightboxOpen(true);
  };

  const openCreateModal = () => {
    setEditingGiftId(null);
    const suggestedProb =
      activeCount > 0 ? Math.round((100 / (activeCount + 1)) * 10) / 10 : 100;
    setDraft({ ...EMPTY_DRAFT, probability: suggestedProb });
    setModalWeightInput(formatWeightNumber(suggestedProb));
    setErrorMsg(null);
    setDriveDetected(false);
    setModalOpen(true);
  };

  const openEditModal = (gift: GiftItem) => {
    const effectiveWeight = getGiftProbability(gift);
    setEditingGiftId(gift.id);
    setDraft({
      name: gift.name,
      subtitle: gift.subtitle,
      usageTip: gift.usageTip || '',
      tag: gift.tag,
      visualKey: gift.visualKey,
      customImageUrl: gift.customImageUrl || '',
      accentColor: gift.accentColor,
      active: gift.active,
      stockLabel: gift.stockLabel,
      probability: effectiveWeight,
    });
    setModalWeightInput(formatWeightNumber(effectiveWeight));
    setErrorMsg(null);
    setDriveDetected(Boolean(gift.customImageUrl?.includes('drive.google.com')));
    setModalOpen(true);
  };

  const handleSaveModal = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (draft.name.trim().length < 2) {
      setErrorMsg('Escribe el nombre del regalo.');
      return;
    }

    const sanitizedPayload: UpsertGiftWithProbability = {
      ...draft,
      probability: sanitizeProbabilityValue(modalWeightInput, draft.probability ?? 10),
    };

    const currentEditingId = editingGiftId;
    requestSecretAuth(
      currentEditingId ? 'Guardar cambios del regalo' : 'Agregar nuevo regalo',
      `Ingresa tu contraseña de ${orgRoleLabel} para ${currentEditingId ? 'actualizar' : 'agregar'} "${sanitizedPayload.name.trim()}" en el catálogo.`,
      currentEditingId ? 'Autorizar y guardar' : 'Autorizar y crear',
      async (masterPassword) => {
        if (currentEditingId) {
          await onUpdateGift(currentEditingId, sanitizedPayload, masterPassword);
        } else {
          await onCreateGift(sanitizedPayload, masterPassword);
        }
        setModalOpen(false);
      }
    );
  };

  const handleToggleActive = (gift: GiftItem) => {
    requestSecretAuth(
      gift.active ? 'Ocultar regalo del catálogo' : 'Activar regalo en el catálogo',
      `Ingresa tu contraseña de ${orgRoleLabel} para ${gift.active ? 'ocultar' : 'activar'} "${gift.name}".`,
      'Autorizar cambio',
      async (masterPassword) => {
        await onUpdateGift(gift.id, { active: !gift.active }, masterPassword);
      }
    );
  };

  const handleDelete = (id: string) => {
    const targetGift = gifts.find((g) => g.id === id);
    requestSecretAuth(
      'Eliminar regalo del catálogo',
      isAiManager
        ? `Confirma para eliminar "${targetGift?.name || 'este regalo'}" del catálogo (AI Manager · Sin contraseña).`
        : `Ingresa tu contraseña de ${orgRoleLabel} para eliminar "${targetGift?.name || 'este regalo'}".`,
      'Autorizar y eliminar',
      async (masterPassword) => {
        await onDeleteGift(id, masterPassword);
        setConfirmDeleteId(null);
      },
      undefined,
      false
    );
  };

  const handleToggleRandomize = () => {
    if (savingSettings) return;
    if (!onUpdateShowcaseSettings && !onUpdateTheme) return;

    const nextRandomize = !randomizeGifts;
    requestSecretAuth(
      'Actualizar orden en el formulario',
      `Ingresa tu contraseña de ${orgRoleLabel} para ${nextRandomize ? 'activar el orden aleatorio' : 'usar orden fijo'} de los regalos en el formulario público.`,
      'Autorizar cambio',
      async (masterPassword) => {
        setSavingSettings(true);
        try {
          if (onUpdateShowcaseSettings) {
            await onUpdateShowcaseSettings({ randomizeGifts: nextRandomize }, masterPassword);
          } else if (onUpdateTheme) {
            await onUpdateTheme({ randomizeGifts: nextRandomize }, masterPassword);
          }
        } finally {
          setSavingSettings(false);
        }
      }
    );
  };

  const handleEqualizeProbabilities = () => {
    const activeGifts = orderedGifts.filter((g) => g.active);
    if (activeGifts.length === 0) return;

    const baseShare = Math.floor((1000 / activeGifts.length)) / 10; // 1 decimal floor
    const nextDrafts: Record<string, string> = {};
    let allocated = 0;

    orderedGifts.forEach((gift) => {
      if (!gift.active) {
        nextDrafts[gift.id] = '0';
      }
    });

    activeGifts.forEach((gift, idx) => {
      if (idx === activeGifts.length - 1) {
        const remainder = Math.max(0, Math.round((100 - allocated) * 10) / 10);
        nextDrafts[gift.id] = formatWeightNumber(remainder);
      } else {
        allocated = Math.round((allocated + baseShare) * 10) / 10;
        nextDrafts[gift.id] = formatWeightNumber(baseShare);
      }
    });

    setProbDrafts(nextDrafts);
    setProbsSavedNotice(false);
  };

  const handleDiscardProbDrafts = () => {
    const reset: Record<string, string> = {};
    for (const g of gifts) {
      reset[g.id] = formatWeightNumber(getGiftProbability(g));
    }
    setProbDrafts(reset);
    setProbsSavedNotice(false);
  };

  const handleSaveAllProbabilities = () => {
    if (savingProbabilities || !hasUnsavedProbs) return;

    const updates = orderedGifts.map((gift) => ({
      id: gift.id,
      probability: parseWeightInput(
        probDrafts[gift.id] ?? formatWeightNumber(getGiftProbability(gift))
      ),
    }));

    requestSecretAuth(
      'Guardar distribución de probabilidades',
      `Ingresa tu contraseña de ${orgRoleLabel} para actualizar las probabilidades de los ${updates.length} regalos del catálogo.`,
      'Autorizar y guardar',
      async (masterPassword) => {
        setSavingProbabilities(true);
        try {
          if (onSaveGiftProbabilities) {
            await onSaveGiftProbabilities(updates, masterPassword);
          } else {
            for (const entry of updates) {
              const current = gifts.find((g) => g.id === entry.id);
              if (current && Math.abs(getGiftProbability(current) - entry.probability) > 0.009) {
                await onUpdateGift(entry.id, { probability: entry.probability }, masterPassword);
              }
            }
          }
          setProbsSavedNotice(true);
          window.setTimeout(() => setProbsSavedNotice(false), 2600);
        } finally {
          setSavingProbabilities(false);
        }
      }
    );
  };

  const handleMoveGift = (giftId: string, direction: -1 | 1) => {
    setOrderedIds((prev) => {
      const currentIds = orderedGifts.map((g) => g.id);
      const index = currentIds.indexOf(giftId);
      const targetIndex = index + direction;
      if (index < 0 || targetIndex < 0 || targetIndex >= currentIds.length) {
        return prev;
      }
      const next = [...currentIds];
      const [moved] = next.splice(index, 1);
      next.splice(targetIndex, 0, moved);
      saveStoredOrder(next);
      return next;
    });
  };

  const handleResetDisplayOrder = () => {
    const defaultOrder = gifts.map((g) => g.id);
    setOrderedIds(defaultOrder);
    saveStoredOrder(defaultOrder);
  };

  // Live preview % inside Create / Edit Modal
  const modalWeightNumber = parseWeightInput(modalWeightInput);
  const otherActiveWeightSum = gifts.reduce((sum, g) => {
    if (editingGiftId && g.id === editingGiftId) return sum;
    if (!g.active) return sum;
    return sum + getGiftProbability(g);
  }, 0);
  const modalTotalActiveWeight = otherActiveWeightSum + (draft.active ? modalWeightNumber : 0);
  const modalEffectivePercent =
    draft.active && modalTotalActiveWeight > 0
      ? (modalWeightNumber / modalTotalActiveWeight) * 100
      : 0;

  return (
    <section className="space-y-4">
      <div className="relative overflow-hidden dsb-glass rounded-[22px] sm:rounded-[26px] p-3.5 sm:p-5">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-1 dsb-role-strip"
        />

        {/* Compact Header Bar */}
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-3">
          <div className="min-w-0 space-y-2">
            <div>
              <h2 className="font-serif text-lg sm:text-xl font-bold text-[#22150E] leading-tight">
                Catálogo de Regalos
              </h2>
              <p className="mt-0.5 text-xs text-[#594133] leading-relaxed">
                Obsequios oficiales exhibidos a prospectos y disponibles en el flujo público de participación.
              </p>
            </div>

            {/* Compact Summary Stat Pills */}
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="inline-flex items-center gap-1 rounded-full border border-[#E6D5BF] bg-[#FAF3E8] px-2.5 py-0.5 text-[11px] font-semibold text-[#4E382B] tabular-nums">
                <Gift className="h-3 w-3 text-[#B84A27] shrink-0" />
                <span>Total: {gifts.length}</span>
              </span>

              <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 tabular-nums">
                <Check className="h-3 w-3 shrink-0" />
                <span>
                  {activeCount} {activeCount === 1 ? 'activo' : 'activos'}
                </span>
              </span>

              <span
                className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-bold tabular-nums ${
                  activeCount === 0
                    ? 'border-stone-200 bg-stone-100 text-stone-600'
                    : isSavedSumExact
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                      : 'border-amber-300 bg-amber-50 text-amber-800'
                }`}
                title={
                  isSavedSumExact
                    ? 'La suma de probabilidades de regalos activos equivale a 100%.'
                    : 'La suma de probabilidades activas no equivale a 100%. Puedes equilibrarla en la pestaña Probabilidades y Orden.'
                }
              >
                {activeCount > 0 && !isSavedSumExact ? (
                  <AlertTriangle className="h-3 w-3 shrink-0" />
                ) : (
                  <Percent className="h-3 w-3 shrink-0" />
                )}
                <span>
                  Suma: {formatWeightNumber(totalActiveWeight)}%
                  {activeCount > 0 && !isSavedSumExact ? ' · Ajustar a 100%' : ''}
                </span>
              </span>
            </div>
          </div>

          {/* Primary & Secondary Header CTAs */}
          <div className="flex flex-wrap items-center gap-2 w-full lg:w-auto shrink-0">
            <button
              type="button"
              onClick={openCreateModal}
              data-preserve-surface="true"
              className="dsb-role-btn-primary inline-flex min-h-[40px] flex-1 sm:flex-none items-center justify-center gap-1.5 rounded-full border px-4 py-1.5 text-xs font-semibold text-white shadow-md hover:brightness-110 active:scale-[0.985] transition-all cursor-pointer"
            >
              <Plus className="h-4 w-4 shrink-0" />
              <span>Agregar regalo</span>
            </button>

            <button
              type="button"
              disabled={orderedGifts.length === 0}
              onClick={() => openLightboxForGift()}
              data-preserve-surface="true"
              className="dsb-role-btn-secondary inline-flex min-h-[40px] flex-1 sm:flex-none items-center justify-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50"
            >
              <Maximize2 className="h-3.5 w-3.5 shrink-0" />
              <span>Previsualizar en grande</span>
            </button>

            {confirmReset ? (
              <div className="inline-flex min-h-[40px] w-full sm:w-auto flex-wrap items-center justify-center gap-2 rounded-2xl sm:rounded-full bg-amber-50 border border-amber-300 px-3 py-1.5 text-xs">
                <button
                  type="button"
                  onClick={() => {
                    requestSecretAuth(
                      'Restaurar catálogo base',
                      isAiManager
                        ? 'Confirma para restaurar el catálogo oficial de regalos Royal Prestige (AI Manager · Sin contraseña).'
                        : `Ingresa tu contraseña de ${orgRoleLabel} para restaurar el catálogo oficial de regalos Royal Prestige.`,
                      'Autorizar y restaurar',
                      async (masterPassword) => {
                        await onResetGifts(masterPassword);
                        setConfirmReset(false);
                      },
                      undefined,
                      false
                    );
                  }}
                  className="font-bold text-[#8C3318] hover:underline cursor-pointer"
                >
                  Confirmar restaurar
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="text-[#6E5341] hover:underline cursor-pointer"
                >
                  Cancelar
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-full border border-[#DFCBB3] bg-[#FAF3E8] px-3 py-1.5 text-xs font-semibold text-[#594133] hover:bg-[#F3E4CE] transition-colors cursor-pointer"
                title="Restaurar catálogo oficial predeterminado"
              >
                <RotateCcw className="h-3.5 w-3.5 shrink-0" />
                <span className="hidden sm:inline">Restaurar base</span>
                <span className="sm:hidden">Base</span>
              </button>
            )}
          </div>
        </div>

        {/* 2 Clean Sub-Tabs: Catálogo (N) | Probabilidades y Orden */}
        <div
          role="tablist"
          aria-label="Vistas del catálogo de regalos"
          className="mt-3.5 dsb-glass-subtle grid grid-cols-2 sm:inline-flex gap-1 w-full sm:w-auto rounded-2xl p-1 border"
          style={{ borderColor: adminTheme.borderTint }}
        >
          {(
            [
              {
                id: 'catalog',
                label: `Catálogo (${gifts.length})`,
                mobileLabel: `Catálogo (${gifts.length})`,
                icon: Gift,
              },
              {
                id: 'distribution',
                label: 'Probabilidades y Orden',
                mobileLabel: 'Prob. y Orden',
                icon: SlidersHorizontal,
              },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const active = activeSubTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                data-preserve-surface={active ? 'true' : undefined}
                onClick={() => setActiveSubTab(tab.id)}
                className={`inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-xl px-3 sm:px-4 py-1.5 text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
                  active ? 'dsb-role-btn-primary border text-white' : 'text-[#594133] hover:bg-white/70'
                }`}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" />
                <span className="sm:hidden">{tab.mobileLabel}</span>
                <span className="hidden sm:inline">{tab.label}</span>
              </button>
            );
          })}
        </div>

        {errorMsg && (
          <div className="mt-3.5 rounded-xl bg-red-50/90 border border-red-200 px-3.5 py-2.5 text-xs font-semibold text-red-700 flex items-center justify-between gap-2">
            <span>{errorMsg}</span>
            <button
              type="button"
              onClick={() => setErrorMsg(null)}
              aria-label="Cerrar error"
              className="shrink-0 p-1 text-red-700 hover:opacity-80 cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        {/* Sub-tab 1: Catálogo (N) */}
        {activeSubTab === 'catalog' && (
          <div className="mt-4">
            {orderedGifts.length === 0 ? (
              <div className="dsb-glass-subtle rounded-2xl border border-[#E6D5BF] p-8 text-center space-y-3">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FAF0E0] text-[#8C4A19]">
                  <Gift className="h-6 w-6" />
                </div>
                <div className="space-y-1">
                  <p className="font-serif text-base font-bold text-[#22150E]">
                    Aún no hay regalos en el catálogo
                  </p>
                  <p className="text-xs text-[#6E5341]">
                    Agrega tu primer obsequio oficial o restaura el catálogo base.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={openCreateModal}
                  data-preserve-surface="true"
                  className="dsb-role-btn-primary inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-full border px-4 py-1.5 text-xs font-semibold text-white shadow cursor-pointer"
                >
                  <Plus className="h-4 w-4" />
                  <span>Agregar primer regalo</span>
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                <AnimatePresence initial={false}>
                  {orderedGifts.map((gift) => {
                    const weight = getGiftProbability(gift);
                    const effectivePercent =
                      gift.active && totalActiveWeight > 0
                        ? (weight / totalActiveWeight) * 100
                        : 0;
                    return (
                      <GiftCatalogCard
                        key={gift.id}
                        gift={gift}
                        weight={weight}
                        effectivePercent={effectivePercent}
                        confirmDeleteId={confirmDeleteId}
                        onToggleActive={handleToggleActive}
                        onPreview={openLightboxForGift}
                        onEdit={openEditModal}
                        onRequestDelete={(id) => setConfirmDeleteId(id)}
                        onConfirmDelete={handleDelete}
                        onCancelDelete={() => setConfirmDeleteId(null)}
                      />
                    );
                  })}
                </AnimatePresence>
              </div>
            )}
          </div>
        )}

        {/* Sub-tab 2: Probabilidades y Orden */}
        {activeSubTab === 'distribution' && (
          <div className="mt-4 space-y-3.5">
            {/* Public Form Random Order Toggle */}
            <div className="dsb-glass-subtle flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-[#E6D5BF] p-3.5 sm:px-4 sm:py-3.5">
              <div className="flex items-center gap-2.5 min-w-0">
                <span
                  data-preserve-surface={randomizeGifts ? 'true' : undefined}
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                    randomizeGifts
                      ? 'bg-emerald-600 text-white'
                      : 'bg-stone-200 text-stone-700'
                  }`}
                >
                  <Shuffle className="h-4 w-4" />
                </span>
                <div className="min-w-0">
                  <p className="text-xs sm:text-sm font-bold text-[#22150E] leading-tight">
                    Orden aleatorio en el formulario
                  </p>
                  <p className="text-[11px] text-[#6E5341] leading-snug mt-0.5">
                    {randomizeGifts
                      ? 'Activo · El flujo público presenta los regalos en orden aleatorio.'
                      : 'Desactivado · El flujo público respeta el orden fijo definido abajo.'}
                  </p>
                </div>
              </div>

              <button
                type="button"
                role="switch"
                aria-checked={randomizeGifts}
                disabled={savingSettings || (!onUpdateShowcaseSettings && !onUpdateTheme)}
                onClick={handleToggleRandomize}
                data-preserve-surface={randomizeGifts ? 'true' : undefined}
                className={`inline-flex min-h-[40px] sm:min-h-[34px] w-full sm:w-auto shrink-0 items-center justify-center gap-2 rounded-xl sm:rounded-full border px-4 py-1.5 text-xs font-bold uppercase tracking-wider transition-all cursor-pointer disabled:opacity-60 ${
                  randomizeGifts
                    ? 'border-emerald-400/50 bg-emerald-600 text-white shadow-sm hover:bg-emerald-700'
                    : 'border-[#DFCBB3] bg-white text-[#4E382B] hover:bg-[#FAF3E8]'
                }`}
              >
                {randomizeGifts ? 'Activo · Aleatorio' : 'Inactivo · Fijo'}
              </button>
            </div>

            {/* Live Total Bar & Probability Controls Header */}
            <div className="dsb-glass-subtle rounded-2xl border border-[#E6D5BF] p-3.5 sm:p-4 space-y-3.5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-sm font-bold text-[#22150E]">
                      Distribución de probabilidades y orden
                    </h3>
                    <span
                      className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-bold tabular-nums ${
                        activeCount === 0
                          ? 'border-stone-200 bg-stone-100 text-stone-600'
                          : isDraftSumExact
                            ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                            : 'border-amber-300 bg-amber-50 text-amber-800'
                      }`}
                    >
                      {activeCount > 0 && !isDraftSumExact ? (
                        <AlertTriangle className="h-3 w-3 shrink-0" />
                      ) : (
                        <Check className="h-3 w-3 shrink-0" />
                      )}
                      Total activo: {formatWeightNumber(draftActiveWeightSum)}%
                    </span>
                    {probsSavedNotice && (
                      <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-bold text-emerald-700">
                        <Check className="h-3 w-3" />
                        Guardado
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-[#6E5341] mt-0.5">
                    Ajusta el porcentaje de cada regalo activo y ordena su posición con las flechas.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    disabled={activeCount === 0}
                    onClick={handleEqualizeProbabilities}
                    data-preserve-surface="true"
                    className="dsb-role-btn-secondary inline-flex min-h-[38px] sm:min-h-[34px] flex-1 sm:flex-none items-center justify-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer disabled:opacity-50"
                  >
                    <Scale className="h-3.5 w-3.5 shrink-0" />
                    <span>Equilibrar en partes iguales</span>
                  </button>

                  {isCustomOrdered && (
                    <button
                      type="button"
                      onClick={handleResetDisplayOrder}
                      className="inline-flex min-h-[38px] sm:min-h-[34px] items-center justify-center gap-1 rounded-xl border border-[#DFCBB3] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#594133] hover:bg-[#FAF3E8] transition-colors cursor-pointer"
                    >
                      <RotateCcw className="h-3 w-3 shrink-0" />
                      <span>Orden inicial</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Live Total Progress Bar */}
              <div className="space-y-1">
                <div className="h-2 w-full overflow-hidden rounded-full bg-slate-900/10">
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{
                      width: `${Math.min(100, Math.max(0, draftActiveWeightSum))}%`,
                      background: isDraftSumExact
                        ? 'linear-gradient(90deg, #15803d, #10b981)'
                        : draftActiveWeightSum > 100.15
                          ? 'linear-gradient(90deg, #b91c1c, #ef4444)'
                          : adminTheme.progressGradient,
                    }}
                  />
                </div>
                {activeCount > 0 && !isDraftSumExact && (
                  <p className="text-[11px] font-medium text-amber-800">
                    {draftActiveWeightSum < 100
                      ? `Faltan ${formatWeightNumber(100 - draftActiveWeightSum)}% para completar 100% entre los regalos activos.`
                      : `Excede por ${formatWeightNumber(draftActiveWeightSum - 100)}% el total ideal de 100%.`}
                  </p>
                )}
              </div>

              {/* Per-Gift Sliders + Inputs + Ordering Arrows */}
              <div className="space-y-2">
                {orderedGifts.map((gift, idx) => {
                  const rawDraft =
                    probDrafts[gift.id] ?? formatWeightNumber(getGiftProbability(gift));
                  const numericVal = parseWeightInput(rawDraft);
                  const effectivePct =
                    gift.active && draftActiveWeightSum > 0
                      ? (numericVal / draftActiveWeightSum) * 100
                      : 0;
                  const sliderMax = Math.max(100, Math.ceil(numericVal / 25) * 25);

                  return (
                    <div
                      key={gift.id}
                      data-dsb-card={!gift.active ? 'locked' : 'default'}
                      className={`dsb-mobile-card-item rounded-xl border p-2.5 sm:p-3 transition-colors ${
                        gift.active
                          ? 'border-[#E6D5BF] bg-white/80'
                          : 'border-stone-200/80 bg-stone-50/70 opacity-75'
                      }`}
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
                        {/* Order Arrows + Thumbnail + Title */}
                        <div className="flex items-center gap-2 min-w-0 flex-1">
                          <div className="flex flex-col gap-0.5 shrink-0">
                            <button
                              type="button"
                              disabled={idx === 0}
                              onClick={() => handleMoveGift(gift.id, -1)}
                              aria-label={`Subir ${gift.name}`}
                              title="Subir posición"
                              className="inline-flex h-6 w-6 items-center justify-center rounded-md border border-[#DFCBB3] bg-[#FAF3E8] text-[#594133] hover:bg-[#F3E4CE] disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed"
                            >
                              <ArrowUp className="h-3 w-3" />
                            </button>
                            <button
                              type="button"
                              disabled={idx === orderedGifts.length - 1}
                              onClick={() => handleMoveGift(gift.id, 1)}
                              aria-label={`Bajar ${gift.name}`}
                              title="Bajar posición"
                              className="inline-flex h-6 w-6 items-center justify-center rounded-md border border-[#DFCBB3] bg-[#FAF3E8] text-[#594133] hover:bg-[#F3E4CE] disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed"
                            >
                              <ArrowDown className="h-3 w-3" />
                            </button>
                          </div>

                          <span className="text-[11px] font-mono font-bold text-[#7D6353] w-5 text-center shrink-0 tabular-nums">
                            #{idx + 1}
                          </span>

                          <div
                            data-preserve-surface="true"
                            className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-white/15 p-1"
                            style={{
                              background: `radial-gradient(circle at 50% 45%, ${gift.accentColor || '#C88A2B'}30, #1A1410 85%)`,
                            }}
                          >
                            {gift.customImageUrl ? (
                              <img
                                src={gift.customImageUrl}
                                alt={gift.name}
                                loading="lazy"
                                referrerPolicy="no-referrer"
                                draggable={false}
                                className="max-h-full max-w-full object-contain bg-transparent select-none"
                              />
                            ) : (
                              <GiftIllustration
                                visualKey={gift.visualKey}
                                accentColor={gift.accentColor}
                                size={28}
                                variant="clean"
                              />
                            )}
                          </div>

                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5 min-w-0">
                              <p
                                className={`text-xs sm:text-sm font-bold truncate ${
                                  gift.active
                                    ? 'text-[#22150E]'
                                    : 'text-stone-500 line-through'
                                }`}
                              >
                                {gift.name}
                              </p>
                              {!gift.active && (
                                <span className="shrink-0 rounded-full border border-stone-200 bg-stone-100 px-1.5 py-0.5 text-[9.5px] font-bold text-stone-500">
                                  Oculto
                                </span>
                              )}
                            </div>
                            <p className="text-[10.5px] text-[#7D6353] tabular-nums">
                              {gift.active
                                ? `Probabilidad efectiva: ${formatProbabilityPercent(effectivePct)}`
                                : 'No participa mientras esté oculto'}
                            </p>
                          </div>
                        </div>

                        {/* Per-Gift Slider & Numeric % Input */}
                        <div className="flex items-center gap-2.5 sm:w-[240px] shrink-0">
                          <input
                            type="range"
                            data-preserve-surface="true"
                            disabled={!gift.active}
                            min={0}
                            max={sliderMax}
                            step={0.5}
                            aria-label={`Probabilidad de ${gift.name}`}
                            value={Math.min(sliderMax, numericVal)}
                            onChange={(e) => {
                              const nextVal = formatWeightNumber(Number(e.target.value));
                              setProbDrafts((prev) => ({ ...prev, [gift.id]: nextVal }));
                              setProbsSavedNotice(false);
                            }}
                            className="flex-1 h-2 rounded-lg appearance-none cursor-pointer bg-[#E6D5BF] accent-[#B84A27] disabled:opacity-40"
                          />
                          <div className="relative w-20 shrink-0">
                            <input
                              type="number"
                              disabled={!gift.active}
                              min={0}
                              step="0.1"
                              aria-label={`Porcentaje numérico de ${gift.name}`}
                              value={rawDraft}
                              onChange={(e) => {
                                setProbDrafts((prev) => ({
                                  ...prev,
                                  [gift.id]: e.target.value,
                                }));
                                setProbsSavedNotice(false);
                              }}
                              className="w-full min-h-[38px] sm:min-h-[34px] rounded-xl border border-[#DFCBB3] bg-white pl-2 pr-6 py-1 text-right font-mono text-base sm:text-xs font-bold text-[#22150E] tabular-nums focus:border-[#B84A27] focus:outline-none disabled:opacity-45"
                            />
                            <span className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-[11px] font-bold text-[#7D6353]">
                              %
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Save / Discard Footer when Probabilities Changed */}
              <div className="pt-2 border-t border-[#EFE3D2] flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-2">
                <p className="text-[11px] text-[#7D6353]">
                  {hasUnsavedProbs
                    ? 'Tienes cambios pendientes en las probabilidades.'
                    : 'Las probabilidades están sincronizadas con el catálogo activo.'}
                </p>

                <div className="flex items-center gap-2 w-full sm:w-auto">
                  {hasUnsavedProbs && (
                    <button
                      type="button"
                      disabled={savingProbabilities}
                      onClick={handleDiscardProbDrafts}
                      className="min-h-[40px] sm:min-h-[36px] flex-1 sm:flex-none rounded-full border border-[#DFCBB3] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#594133] hover:bg-[#FAF3E8] transition-colors cursor-pointer disabled:opacity-50"
                    >
                      Descartar
                    </button>
                  )}

                  <button
                    type="button"
                    disabled={!hasUnsavedProbs || savingProbabilities}
                    onClick={handleSaveAllProbabilities}
                    data-preserve-surface={hasUnsavedProbs ? 'true' : undefined}
                    data-dsb-disabled-control={!hasUnsavedProbs ? 'true' : undefined}
                    className={`inline-flex min-h-[40px] sm:min-h-[36px] flex-1 sm:flex-none items-center justify-center gap-1.5 rounded-full border px-4 py-1.5 text-xs font-semibold transition-all cursor-pointer disabled:cursor-not-allowed ${
                      hasUnsavedProbs
                        ? 'dsb-role-btn-primary text-white shadow-md hover:brightness-110'
                        : 'border-[#E6D5BF] bg-stone-100 text-stone-500 opacity-70'
                    }`}
                  >
                    <Check className="h-3.5 w-3.5 shrink-0" />
                    <span>
                      {savingProbabilities ? 'Guardando...' : 'Guardar probabilidades'}
                    </span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Add / Edit Gift Modal */}
      <AnimatePresence>
        {modalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-xs sm:backdrop-blur-sm p-2.5 sm:p-4 overflow-y-auto"
            onClick={() => setModalOpen(false)}
          >
            <motion.form
              initial={{ opacity: 0, scale: 0.95, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96 }}
              onClick={(e) => e.stopPropagation()}
              onSubmit={handleSaveModal}
              className="dsb-glass-strong dsb-modal-scroll w-full max-w-xl max-h-[92dvh] overflow-y-auto rounded-[22px] sm:rounded-3xl border border-[#E6D5BF] p-4 sm:p-6 shadow-2xl space-y-4"
            >
              <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#EFE3D2]">
                <h3 className="font-serif text-lg sm:text-xl font-bold text-[#22150E]">
                  {editingGiftId ? 'Editar regalo' : 'Agregar regalo al catálogo'}
                </h3>
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  aria-label="Cerrar modal"
                  className="flex min-h-[40px] min-w-[40px] shrink-0 items-center justify-center rounded-full p-1 text-[#7B5D4A] hover:bg-[#FAF3E8] cursor-pointer"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              {/* Clean Live Studio Preview Strip (NO 3D box, NO pedestal) */}
              <div className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4 rounded-2xl border border-[#DFCBB3] bg-[#FAF3E8]/70 p-3">
                <div
                  data-preserve-surface="true"
                  className="relative flex h-24 sm:h-24 w-full sm:w-24 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-white/15 p-2.5"
                  style={{
                    background: `radial-gradient(85% 75% at 50% 42%, ${draft.accentColor || '#C88A2B'}38 0%, rgba(28, 22, 18, 0.92) 60%, rgba(12, 10, 12, 0.98) 100%)`,
                  }}
                >
                  <GiftIllustration
                    visualKey={draft.visualKey}
                    customImageUrl={draft.customImageUrl}
                    accentColor={draft.accentColor}
                    size={64}
                    variant="clean"
                  />
                </div>

                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-[10.5px] font-bold uppercase tracking-wider text-[#8C4A19]">
                      {draft.tag || 'Edición Oficial'}
                    </span>
                    {draft.stockLabel && (
                      <span className="rounded-full border border-[#E6D5BF] bg-white px-2 py-0.5 text-[10px] font-semibold text-[#594133]">
                        {draft.stockLabel}
                      </span>
                    )}
                  </div>
                  <p className="font-serif text-base font-bold text-[#22150E] truncate">
                    {draft.name || 'Vista previa del regalo'}
                  </p>
                  <p className="text-xs text-[#6E5341] line-clamp-2">
                    {draft.subtitle || 'Descripción visible en el catálogo y vista ampliada.'}
                  </p>
                  <p className="pt-0.5 text-[11px] text-[#8C4A19] line-clamp-2">
                    <span className="font-bold">Tip cliente:</span>{' '}
                    {draft.usageTip?.trim() ||
                      resolveGiftUsageTip({
                        name: draft.name,
                        visualKey: draft.visualKey,
                        usageTip: draft.usageTip,
                      })}
                  </p>
                </div>
              </div>

              {/* Name & Tag */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#594133] mb-1">
                    Nombre del regalo *
                  </label>
                  <input
                    type="text"
                    required
                    value={draft.name}
                    onChange={(e) => setDraft((prev) => ({ ...prev, name: e.target.value }))}
                    placeholder="Ej. Sartén Gourmet 10 pulgadas"
                    className="w-full min-h-[44px] rounded-xl border border-[#DFCBB3] bg-[#FCF8F2] px-3.5 py-2 text-base sm:text-sm focus:bg-white focus:border-[#B84A27] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#594133] mb-1">
                    Etiqueta
                  </label>
                  <input
                    type="text"
                    value={draft.tag}
                    onChange={(e) => setDraft((prev) => ({ ...prev, tag: e.target.value }))}
                    placeholder="Ej. Favorito del Chef"
                    className="w-full min-h-[44px] rounded-xl border border-[#DFCBB3] bg-[#FCF8F2] px-3.5 py-2 text-base sm:text-sm focus:bg-white focus:border-[#B84A27] focus:outline-none"
                  />
                </div>
              </div>

              {/* Subtitle */}
              <div>
                <label className="block text-xs font-semibold text-[#594133] mb-1">
                  Subtítulo / Descripción
                </label>
                <textarea
                  rows={2}
                  value={draft.subtitle}
                  onChange={(e) => setDraft((prev) => ({ ...prev, subtitle: e.target.value }))}
                  placeholder="Describe brevemente el obsequio..."
                  className="w-full rounded-xl border border-[#DFCBB3] bg-[#FCF8F2] px-3.5 py-2 text-base sm:text-sm focus:bg-white focus:border-[#B84A27] focus:outline-none"
                />
              </div>

              {/* Usage Tip */}
              <div>
                <label className="block text-xs font-semibold text-[#594133] mb-1">
                  Tip para mostrar al cliente
                </label>
                <textarea
                  rows={2}
                  value={draft.usageTip || ''}
                  onChange={(e) => setDraft((prev) => ({ ...prev, usageTip: e.target.value }))}
                  placeholder="Ej. Úsalo para sellar carnes y saltear vegetales conservando sus jugos y sabor natural."
                  className="w-full rounded-xl border border-[#DFCBB3] bg-[#FCF8F2] px-3.5 py-2 text-base sm:text-sm focus:bg-white focus:border-[#B84A27] focus:outline-none"
                />
              </div>

              {/* Availability & Active */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-end">
                <div>
                  <label className="block text-xs font-semibold text-[#594133] mb-1">
                    Disponibilidad / Stock
                  </label>
                  <input
                    type="text"
                    value={draft.stockLabel}
                    onChange={(e) => setDraft((prev) => ({ ...prev, stockLabel: e.target.value }))}
                    placeholder="Ej. Disponible · Edición Limitada"
                    className="w-full min-h-[44px] rounded-xl border border-[#DFCBB3] bg-[#FCF8F2] px-3.5 py-2 text-base sm:text-sm focus:bg-white focus:border-[#B84A27] focus:outline-none"
                  />
                </div>

                <label className="inline-flex min-h-[44px] items-center justify-between gap-2.5 rounded-xl bg-[#FAF3E8] border border-[#E6D5BF] px-3.5 py-2 cursor-pointer">
                  <span className="text-xs font-semibold text-[#22150E]">
                    Activo en el catálogo
                  </span>
                  <input
                    type="checkbox"
                    checked={draft.active}
                    onChange={(e) => setDraft((prev) => ({ ...prev, active: e.target.checked }))}
                    className="h-4 w-4 accent-[#3D6B52]"
                  />
                </label>
              </div>

              {/* Probability Control */}
              <div className="rounded-2xl border border-[#E6D5BF] bg-[#FAF4EA] p-3.5 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label
                    htmlFor="modal-gift-probability"
                    className="text-xs font-bold text-[#4E382B] flex items-center gap-1.5"
                  >
                    <Percent className="w-3.5 h-3.5 text-[#B84A27]" />
                    Probabilidad (%)
                  </label>
                  <span className="rounded-full border border-[#E6C99E] bg-white px-2.5 py-0.5 text-[11px] font-bold text-[#8C4A19] tabular-nums">
                    {draft.active
                      ? `Efectiva: ${formatProbabilityPercent(modalEffectivePercent)}`
                      : 'Oculto · 0%'}
                  </span>
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 sm:gap-3">
                  <input
                    type="range"
                    data-preserve-surface="true"
                    min={0}
                    max={Math.max(100, Math.ceil(modalWeightNumber / 25) * 25)}
                    step={0.5}
                    aria-label="Deslizador de probabilidad del regalo"
                    value={Math.min(
                      Math.max(100, Math.ceil(modalWeightNumber / 25) * 25),
                      modalWeightNumber
                    )}
                    onChange={(e) => {
                      const clean = Math.round(Number(e.target.value) * 10) / 10;
                      setModalWeightInput(formatWeightNumber(clean));
                      setDraft((prev) => ({ ...prev, probability: clean }));
                    }}
                    className="w-full sm:flex-1 h-2 rounded-lg appearance-none cursor-pointer bg-[#E6D5BF] accent-[#B84A27]"
                  />
                  <div className="flex items-center justify-between sm:justify-end gap-2">
                    <span className="text-[11px] font-semibold text-[#6E5341]">Valor %:</span>
                    <input
                      id="modal-gift-probability"
                      type="number"
                      min={0}
                      step="0.1"
                      value={modalWeightInput}
                      onChange={(e) => {
                        setModalWeightInput(e.target.value);
                        setDraft((prev) => ({
                          ...prev,
                          probability: parseWeightInput(e.target.value),
                        }));
                      }}
                      className="w-24 min-h-[44px] sm:min-h-[36px] rounded-xl border border-[#DFCBB3] bg-white px-2.5 py-1.5 text-right font-mono text-base sm:text-xs font-bold text-[#22150E] tabular-nums focus:border-[#B84A27] focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              {/* Photo Upload / URL / Official PNG Gallery */}
              <div className="rounded-2xl border border-[#E6D5BF] bg-[#FCF8F2] p-3.5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="text-xs font-bold text-[#4E382B] flex items-center gap-1.5">
                    <ImagePlus className="w-3.5 h-3.5 text-[#B84A27]" />
                    Foto del regalo (Galería oficial, archivo o URL)
                  </label>
                  {draft.customImageUrl ? (
                    <button
                      type="button"
                      onClick={() => {
                        setDraft((prev) => ({ ...prev, customImageUrl: '' }));
                        setDriveDetected(false);
                      }}
                      className="min-h-[32px] text-[11px] font-semibold text-rose-700 hover:underline cursor-pointer"
                    >
                      Quitar foto
                    </button>
                  ) : null}
                </div>

                <div>
                  <p className="text-[11px] font-semibold text-[#6E5341] mb-1.5">
                    Galería oficial sin fondo
                  </p>
                  <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
                    {OFFICIAL_PNG_GALLERY_ITEMS.map((item) => {
                      const isSelected = draft.customImageUrl === item.url;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => {
                            setDriveDetected(false);
                            setDraft((prev) => ({
                              ...prev,
                              customImageUrl: item.url,
                              visualKey: item.visualKey,
                              accentColor: item.accentColor,
                            }));
                          }}
                          className={`group/png flex min-h-[70px] flex-col items-center gap-1 rounded-xl border p-1.5 text-center transition-all cursor-pointer ${
                            isSelected
                              ? 'border-[#C88A2B] bg-amber-50/80 ring-2 ring-[#C88A2B]/30 shadow-sm'
                              : 'border-[#E6D5BF] bg-white hover:bg-[#FAF3E8]'
                          }`}
                        >
                          <div
                            data-preserve-surface="true"
                            className="relative flex h-12 w-full items-center justify-center rounded-lg overflow-hidden p-1"
                            style={{
                              background: `radial-gradient(circle at 50% 45%, ${item.accentColor}34, #181310 85%)`,
                            }}
                          >
                            <img
                              src={item.url}
                              alt={item.label}
                              loading="lazy"
                              referrerPolicy="no-referrer"
                              draggable={false}
                              className="max-h-full max-w-full object-contain bg-transparent select-none drop-shadow-[0_6px_10px_rgba(0,0,0,0.6)] transition-transform duration-200 group-hover/png:scale-110"
                            />
                            {isSelected && (
                              <span
                                data-preserve-surface="true"
                                className="absolute top-1 right-1 flex h-3.5 w-3.5 items-center justify-center rounded-full bg-[#E5AE4E] text-[#1E110A]"
                              >
                                <Check className="h-2.5 w-2.5" />
                              </span>
                            )}
                          </div>
                          <span className="text-[9.5px] font-semibold text-[#4E382B] leading-tight line-clamp-2">
                            {item.label}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-[auto_1fr] gap-2.5 items-center pt-1">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      e.target.value = '';
                      if (!file) return;
                      setErrorMsg(null);
                      setUploadingImage(true);
                      try {
                        const dataUrl = await compressImageFile(file);
                        setDraft((prev) => ({ ...prev, customImageUrl: dataUrl }));
                        setDriveDetected(false);
                      } catch (err) {
                        setErrorMsg(
                          err instanceof Error ? err.message : 'No se pudo cargar la imagen.'
                        );
                      } finally {
                        setUploadingImage(false);
                      }
                    }}
                  />
                  <button
                    type="button"
                    disabled={uploadingImage}
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex min-h-[44px] sm:min-h-[38px] items-center justify-center gap-2 rounded-xl border border-[#DFCBB3] bg-white px-3.5 py-2 text-xs font-semibold text-[#4E382B] hover:bg-[#F5E9D6] transition-colors cursor-pointer disabled:opacity-60"
                  >
                    <Upload className="w-3.5 h-3.5 text-[#B84A27]" />
                    {uploadingImage ? 'Procesando...' : 'Subir archivo'}
                  </button>

                  <div className="relative min-w-0">
                    <Link2 className="w-3.5 h-3.5 text-[#8A6D5B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      value={
                        draft.customImageUrl?.startsWith('data:') ? '' : draft.customImageUrl || ''
                      }
                      onChange={(e) => {
                        const { url, isDrive } = normalizeImageUrl(e.target.value);
                        setDriveDetected(isDrive);
                        setDraft((prev) => ({ ...prev, customImageUrl: url }));
                      }}
                      placeholder="Pega enlace de Google Drive o URL directa (https://...)"
                      className="w-full min-h-[44px] sm:min-h-[38px] rounded-xl border border-[#DFCBB3] bg-white pl-8 pr-3 py-2 text-base sm:text-xs focus:border-[#B84A27] focus:outline-none"
                    />
                  </div>
                </div>

                {draft.customImageUrl?.startsWith('data:') ? (
                  <p className="text-[11px] font-medium text-emerald-700">
                    Foto local cargada y optimizada correctamente.
                  </p>
                ) : driveDetected ? (
                  <p className="text-[11px] font-medium text-amber-800">
                    Enlace de Google Drive convertido a vista directa (asegúrate de compartirlo como “Cualquier persona con el enlace”).
                  </p>
                ) : (
                  <p className="text-[11px] text-[#7D6353]">
                    Elige un producto de la galería oficial, sube una imagen PNG/JPG o pega una URL directa.
                  </p>
                )}
              </div>

              {/* Built-in Illustration Selector */}
              <div>
                <label className="block text-xs font-semibold text-[#594133] mb-2">
                  Ilustración integrada (cuando no hay foto personalizada)
                </label>
                <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
                  {GIFT_VISUAL_OPTIONS.map((opt) => {
                    const selected = draft.visualKey === opt.key;
                    return (
                      <button
                        key={opt.key}
                        type="button"
                        onClick={() =>
                          setDraft((prev) => ({
                            ...prev,
                            visualKey: opt.key as GiftVisualKey,
                            accentColor: opt.defaultColor,
                          }))
                        }
                        className={`flex min-h-[60px] flex-col items-center gap-1 rounded-xl border p-2 text-center transition-all cursor-pointer ${
                          selected
                            ? 'border-[#B84A27] bg-amber-50/70 ring-2 ring-[#B84A27]/20'
                            : 'border-[#E6D5BF] bg-white hover:bg-[#FAF3E8]'
                        }`}
                      >
                        <GiftIllustration
                          visualKey={opt.key}
                          accentColor={opt.defaultColor}
                          size={32}
                        />
                        <span className="text-[10px] font-semibold text-[#4E382B] leading-tight">
                          {opt.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Subtle Accent Color Picker */}
              <div>
                <label className="block text-xs font-semibold text-[#594133] mb-1.5">
                  Color de acento de la tarjeta
                </label>
                <div className="flex flex-wrap items-center gap-2">
                  {ACCENT_PRESETS.map((preset) => (
                    <button
                      key={preset.color}
                      type="button"
                      data-preserve-surface="true"
                      onClick={() => setDraft((prev) => ({ ...prev, accentColor: preset.color }))}
                      title={preset.name}
                      className="flex h-8 w-8 sm:h-7 sm:w-7 items-center justify-center rounded-full border-2 border-white shadow cursor-pointer"
                      style={{
                        backgroundColor: preset.color,
                        outline:
                          draft.accentColor === preset.color
                            ? `2px solid ${preset.color}`
                            : 'none',
                      }}
                    >
                      {draft.accentColor === preset.color && (
                        <Check className="h-3.5 w-3.5 text-white" />
                      )}
                    </button>
                  ))}
                  <label
                    className="inline-flex min-h-[34px] items-center gap-1.5 rounded-full border border-[#DFCBB3] bg-[#FCF8F2] px-2.5 py-1 text-[11px] font-semibold text-[#4E382B] cursor-pointer hover:bg-white"
                    title="Color personalizado"
                  >
                    <input
                      type="color"
                      data-preserve-surface="true"
                      value={draft.accentColor || '#C88A2B'}
                      onChange={(e) =>
                        setDraft((prev) => ({ ...prev, accentColor: e.target.value }))
                      }
                      className="h-4 w-4 cursor-pointer border-0 bg-transparent p-0"
                    />
                    <span>Libre</span>
                  </label>
                </div>
              </div>

              {errorMsg && <p className="text-xs font-semibold text-red-600">{errorMsg}</p>}

              <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2 pt-3 border-t border-[#EFE3D2]">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="min-h-[44px] w-full sm:w-auto rounded-full px-4 py-2 text-xs font-semibold text-[#6E5341] hover:bg-[#FAF3E8] cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  data-preserve-surface="true"
                  className="dsb-role-btn-primary min-h-[44px] w-full sm:w-auto rounded-full border px-5 py-2.5 text-xs font-semibold text-white hover:brightness-110 cursor-pointer"
                >
                  {editingGiftId ? 'Guardar cambios' : 'Agregar regalo'}
                </button>
              </div>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Enlarged Full-Screen Presentation Lightbox */}
      <GiftLightboxModal
        open={lightboxOpen}
        gifts={orderedGifts}
        initialGiftId={lightboxGiftId}
        onClose={() => setLightboxOpen(false)}
        title="Catálogo de Regalos · Vista Ampliada"
      />

      {/* Authorization Modal */}
      <SecretKeyModal
        open={Boolean(pendingSecretAction)}
        userRole={userRole}
        bypassPassword={isAiManager}
        title={pendingSecretAction?.title || 'Autorizar cambio'}
        description={pendingSecretAction?.description}
        confirmLabel={pendingSecretAction?.confirmLabel}
        onClose={() => {
          pendingSecretAction?.onCancel?.();
          setPendingSecretAction(null);
        }}
        onAuthorize={async (masterPassword) => {
          if (!pendingSecretAction) return;
          await pendingSecretAction.run(masterPassword);
        }}
      />
    </section>
  );
};
