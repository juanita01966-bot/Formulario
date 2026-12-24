import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Briefcase,
  Calendar,
  CalendarCheck2,
  Check,
  ChefHat,
  ChevronDown,
  ClipboardList,
  Clock,
  Droplets,
  Flag,
  Flame,
  History,
  MapPin,
  MessageCircle,
  MessageSquarePlus,
  MoonStar,
  PauseCircle,
  Phone,
  PhoneCall,
  QrCode,
  Search,
  Star,
  StickyNote,
  Sun,
  Sunrise,
  UserX,
  X,
} from 'lucide-react';
import type {
  CallOutcome,
  GiftItem,
  HouseholdRoleOption,
  HouseholdWorkStatus,
  Lead,
  LeadPriorityLevel,
  ReferralPartner,
  ReposoHistoryEntry,
  TelemarketingRating,
  TimeSlot,
  WaterSourceOption,
} from '../../types/app';
import type { UpdateLeadPayload } from '../../services/storeClient';
import {
  formatAppointmentDate,
  formatAppointmentTime,
  formatTimeSlot,
  getTimeSlotOption,
} from '../../shared/qualificationCatalog';
import { AmbassadorAvatar } from '../shared/AmbassadorAvatar';
import { CustomAppointmentCalendar } from './CustomAppointmentCalendar';
import { GlassSpotlightCard } from './GlassSpotlightCard';
import {
  AssignedGiftsChipList,
  GiftLightboxModal,
  formatLeadGiftNames,
} from './InteractiveGiftShowcasePicker';
import { LocationNavMenu } from './LocationNavMenu';
import { ProspectQualificationBadges } from './ProspectQualificationBadges';
import { RoleEmblemBadge, RoleSymbolSvg } from './RoleEmblem';
import { getRoleTheme } from './roleTheme';

interface TelemarketingProspectsViewProps {
  leads: Lead[];
  gifts?: GiftItem[];
  referrers?: ReferralPartner[];
  operatorName?: string;
  onUpdateLead: (id: string, updates: UpdateLeadPayload) => Promise<void>;
  onBusyChange?: (busy: boolean) => void;
}

type QueueFilter = 'all' | 'pending' | 'reposo';

const REPOSO_QUICK_CHIPS = [
  'No contestó',
  'Pidió llamar otro día',
  'Buzón de voz',
  'Ocupado en este momento',
] as const;

const NOT_INTERESTED_QUICK_CHIPS = [
  'No le interesa por ahora',
  'Pidió no ser contactado',
  'Ya tiene sistema similar',
  'No desea demostración',
] as const;

type ReposoModalMode = 'not_scheduled' | 'not_interested';

const TELEMARKETING_RATING_VALUES: readonly TelemarketingRating[] = [1, 2, 3, 4, 5] as const;

const TELEMARKETING_RATING_LABELS: Record<TelemarketingRating, string> = {
  1: 'Muy frío',
  2: 'Tibio',
  3: 'Buen potencial',
  4: 'Muy calificado',
  5: 'Caliente / VIP',
};

const TM_WHO_COOKS_OPTIONS: ReadonlyArray<{ value: HouseholdRoleOption; label: string }> = [
  { value: 'usted', label: 'Usted' },
  { value: 'pareja', label: 'Su esposo/a' },
  { value: 'ambos', label: 'Ambos' },
];

const TM_HOUSEHOLD_WORK_OPTIONS: ReadonlyArray<{ value: HouseholdWorkStatus; label: string }> = [
  { value: 'ambos', label: 'Trabajan los dos' },
  { value: 'uno_solo', label: 'Trabaja uno solo' },
];

const TM_WATER_SOURCE_OPTIONS: ReadonlyArray<{ value: WaterSourceOption; label: string }> = [
  { value: 'compran', label: 'Compran agua' },
  { value: 'llave', label: 'De la llave / grifo / sink / plumilla' },
];

function resolveLeadTmRating(lead: Lead): TelemarketingRating | null {
  const raw: unknown = lead.telemarketingRating ?? lead.qualification?.telemarketingRating ?? null;
  const num =
    typeof raw === 'number'
      ? raw
      : typeof raw === 'string' && raw.trim()
        ? Number(raw.trim())
        : NaN;
  return Number.isInteger(num) && num >= 1 && num <= 5 ? (num as TelemarketingRating) : null;
}

function resolveLeadWhoCooks(lead: Lead): HouseholdRoleOption | null {
  const val = lead.qualification?.whoCooks;
  return val === 'usted' || val === 'pareja' || val === 'ambos' ? val : null;
}

function resolveLeadHouseholdWork(lead: Lead): HouseholdWorkStatus | null {
  const val = lead.qualification?.householdWorkStatus;
  return val === 'ambos' || val === 'uno_solo' ? val : null;
}

function resolveLeadWaterSource(lead: Lead): WaterSourceOption | null {
  const val = lead.qualification?.waterSource;
  return val === 'compran' || val === 'llave' ? val : null;
}

interface TelemarketingRatingAndQualSectionProps {
  rating: TelemarketingRating | null;
  onChangeRating: (next: TelemarketingRating | null) => void;
  whoCooks: HouseholdRoleOption | null;
  onChangeWhoCooks: (next: HouseholdRoleOption | null) => void;
  householdWorkStatus: HouseholdWorkStatus | null;
  onChangeHouseholdWorkStatus: (next: HouseholdWorkStatus | null) => void;
  waterSource: WaterSourceOption | null;
  onChangeWaterSource: (next: WaterSourceOption | null) => void;
  qualDrawerOpen: boolean;
  onToggleQualDrawer: () => void;
  disabled?: boolean;
  compact?: boolean;
}

const TelemarketingRatingAndQualSection: React.FC<TelemarketingRatingAndQualSectionProps> = ({
  rating,
  onChangeRating,
  whoCooks,
  onChangeWhoCooks,
  householdWorkStatus,
  onChangeHouseholdWorkStatus,
  waterSource,
  onChangeWaterSource,
  qualDrawerOpen,
  onToggleQualDrawer,
  disabled = false,
  compact = false,
}) => {
  const filledQualCount =
    (whoCooks ? 1 : 0) + (householdWorkStatus ? 1 : 0) + (waterSource ? 1 : 0);

  return (
    <div
      className={`rounded-2xl border border-amber-300/80 bg-amber-50/75 min-w-0 max-w-full ${
        compact ? 'p-2.5 space-y-2' : 'p-3 space-y-2.5'
      }`}
    >
      {/* Header + Selected Spanish Rating Label */}
      <div className="flex flex-wrap items-center justify-between gap-1.5 min-w-0">
        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-950">
          <Star className="h-3.5 w-3.5 shrink-0 fill-amber-500 text-amber-600" />
          <span>Calificar prospecto (Opcional)</span>
        </span>
        {rating ? (
          <span
            data-preserve-surface="true"
            className="inline-flex max-w-full min-w-0 items-center gap-1 rounded-full border border-[#F5D67B]/85 bg-gradient-to-r from-[#854D0E] via-[#B45309] to-[#D97706] px-2.5 py-0.5 text-[10.5px] font-bold text-white shadow-2xs tabular-nums"
          >
            <span>
              {rating} ★ · {TELEMARKETING_RATING_LABELS[rating]}
            </span>
          </span>
        ) : (
          <span className="text-[10.5px] font-medium text-amber-800">
            Sin calificar (opcional)
          </span>
        )}
      </div>

      {/* 1 ★ to 5 ★ Star Selector + "Sin calificar" button */}
      <div
        role="group"
        aria-label="Calificar prospecto de 1 a 5 estrellas (opcional)"
        className="flex flex-wrap items-center gap-1.5"
      >
        {TELEMARKETING_RATING_VALUES.map((starVal) => {
          const isFilled = rating !== null && starVal <= rating;
          const isExact = rating === starVal;
          return (
            <button
              key={starVal}
              type="button"
              disabled={disabled}
              aria-pressed={isExact}
              aria-label={`${starVal} ${starVal === 1 ? 'estrella' : 'estrellas'} · ${TELEMARKETING_RATING_LABELS[starVal]}`}
              title={`${starVal} ★ · ${TELEMARKETING_RATING_LABELS[starVal]}${
                isExact ? ' (clic para limpiar)' : ''
              }`}
              onClick={() => onChangeRating(isExact ? null : starVal)}
              data-preserve-surface={isFilled ? 'true' : undefined}
              className={`inline-flex min-h-[38px] min-w-[38px] sm:min-h-[36px] sm:min-w-[36px] items-center justify-center gap-0.5 rounded-xl border px-2 text-xs font-bold transition-all cursor-pointer disabled:opacity-50 ${
                isFilled
                  ? 'border-[#F5D67B]/85 bg-gradient-to-br from-[#B45309] via-[#D97706] to-[#F59E0B] text-white shadow-xs'
                  : 'border-amber-300/80 bg-white/85 text-amber-800 hover:bg-amber-100'
              }`}
            >
              <Star
                className={`h-4 w-4 shrink-0 ${
                  isFilled ? 'fill-[#FEF08A] text-[#FEF08A]' : 'text-amber-500/75'
                }`}
              />
              <span className="text-[11px] tabular-nums">{starVal}</span>
            </button>
          );
        })}

        {rating !== null && (
          <button
            type="button"
            disabled={disabled}
            onClick={() => onChangeRating(null)}
            className="min-h-[34px] rounded-full border border-amber-300/80 bg-white/80 hover:bg-amber-100 px-2.5 py-1 text-[11px] font-semibold text-amber-900 transition-colors cursor-pointer disabled:opacity-50"
          >
            Sin calificar
          </button>
        )}
      </div>

      {/* Collapsible Optional Quick-Qualification Drawer */}
      <div className="pt-1 border-t border-amber-300/55">
        <button
          type="button"
          disabled={disabled}
          aria-expanded={qualDrawerOpen}
          onClick={onToggleQualDrawer}
          className="w-full min-h-[34px] flex items-center justify-between gap-2 rounded-xl px-2 py-1 text-left text-[11.5px] font-bold text-[#0B4F6C] hover:bg-white/60 transition-colors cursor-pointer disabled:opacity-50"
        >
          <span className="inline-flex items-center gap-1.5 min-w-0">
            <ClipboardList className="h-3.5 w-3.5 shrink-0 text-[#0891B2]" />
            <span className="min-w-0 break-words">
              Completar preguntas de cualificación (Opcional)
            </span>
          </span>
          <span className="inline-flex items-center gap-1.5 shrink-0">
            {filledQualCount > 0 && (
              <span
                data-preserve-surface="true"
                className="inline-flex items-center rounded-full bg-[#0891B2] px-1.5 py-0.5 text-[10px] font-bold text-white tabular-nums"
              >
                {filledQualCount}/3
              </span>
            )}
            <ChevronDown
              className={`h-3.5 w-3.5 shrink-0 text-[#0891B2] transition-transform duration-200 ${
                qualDrawerOpen ? 'rotate-180' : ''
              }`}
            />
          </span>
        </button>

        <AnimatePresence initial={false}>
          {qualDrawerOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="overflow-hidden"
            >
              <div className="pt-2 space-y-2.5 min-w-0">
                {/* 1. ¿Quién cocina en su casa? */}
                <div className="space-y-1">
                  <span className="flex items-center gap-1.5 text-[11px] font-semibold text-[#594133] leading-snug">
                    <ChefHat className="h-3.5 w-3.5 shrink-0 text-[#9E4725]" />
                    <span>¿Quién cocina en su casa: usted, su esposo/a o ambos?</span>
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {TM_WHO_COOKS_OPTIONS.map((opt) => {
                      const active = whoCooks === opt.value;
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          disabled={disabled}
                          aria-pressed={active}
                          onClick={() => onChangeWhoCooks(active ? null : opt.value)}
                          data-preserve-surface={active ? 'true' : undefined}
                          className={`min-h-[32px] rounded-full border px-3 py-1 text-[11.5px] font-semibold transition-all cursor-pointer disabled:opacity-50 ${
                            active
                              ? 'border-cyan-400 bg-gradient-to-r from-[#0B4F6C] to-[#0891B2] text-white shadow-2xs'
                              : 'border-[#DFCBB3] bg-white/90 text-[#594133] hover:bg-[#FAF3E8]'
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* 2. ¿Trabaja uno solo o los dos? */}
                <div className="space-y-1">
                  <span className="flex items-center gap-1.5 text-[11px] font-semibold text-[#594133] leading-snug">
                    <Briefcase className="h-3.5 w-3.5 shrink-0 text-[#9E4725]" />
                    <span>¿Trabaja uno solo o los dos?</span>
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {TM_HOUSEHOLD_WORK_OPTIONS.map((opt) => {
                      const active = householdWorkStatus === opt.value;
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          disabled={disabled}
                          aria-pressed={active}
                          onClick={() =>
                            onChangeHouseholdWorkStatus(active ? null : opt.value)
                          }
                          data-preserve-surface={active ? 'true' : undefined}
                          className={`min-h-[32px] rounded-full border px-3 py-1 text-[11.5px] font-semibold transition-all cursor-pointer disabled:opacity-50 ${
                            active
                              ? 'border-cyan-400 bg-gradient-to-r from-[#0B4F6C] to-[#0891B2] text-white shadow-2xs'
                              : 'border-[#DFCBB3] bg-white/90 text-[#594133] hover:bg-[#FAF3E8]'
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* 3. ¿Compran agua o la beben de la llave, grifo, sink o plumilla? */}
                <div className="space-y-1">
                  <span className="flex items-center gap-1.5 text-[11px] font-semibold text-[#594133] leading-snug">
                    <Droplets className="h-3.5 w-3.5 shrink-0 text-[#0891B2]" />
                    <span>¿Compran agua o la beben de la llave, grifo, sink o plumilla?</span>
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {TM_WATER_SOURCE_OPTIONS.map((opt) => {
                      const active = waterSource === opt.value;
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          disabled={disabled}
                          aria-pressed={active}
                          onClick={() => onChangeWaterSource(active ? null : opt.value)}
                          data-preserve-surface={active ? 'true' : undefined}
                          className={`min-h-[32px] max-w-full rounded-full border px-3 py-1 text-[11.5px] font-semibold text-left leading-snug transition-all cursor-pointer disabled:opacity-50 ${
                            active
                              ? 'border-cyan-400 bg-gradient-to-r from-[#0B4F6C] to-[#0891B2] text-white shadow-2xs'
                              : 'border-[#DFCBB3] bg-white/90 text-[#594133] hover:bg-[#FAF3E8]'
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};

function getReposoHistory(lead: Lead): ReposoHistoryEntry[] {
  const fromLead = Array.isArray(lead.reposoHistory) ? lead.reposoHistory : [];
  const fromQual = Array.isArray(lead.qualification?.reposoHistory)
    ? lead.qualification.reposoHistory
    : [];
  const raw = fromLead.length > 0 ? fromLead : fromQual;
  return raw.filter(
    (entry): entry is ReposoHistoryEntry =>
      Boolean(entry && typeof entry.reason === 'string' && entry.reason.trim())
  );
}

function getLatestReposoReason(lead: Lead, history?: ReposoHistoryEntry[]): string {
  const direct = (lead.reposoReason || lead.qualification?.reposoReason || '').trim();
  if (direct) return direct;
  const entries = history ?? getReposoHistory(lead);
  return (entries.length > 0 ? entries[entries.length - 1]?.reason || '' : '').trim();
}

function buildTelemarketingContactLinks(
  lead: Lead,
  catalogGifts: GiftItem[] = []
): { cleanTel: string; whatsappUrl?: string } {
  const cleanTel = (lead.phone || '').replace(/[^\d+]/g, '');
  const giftLabel = formatLeadGiftNames(lead, catalogGifts) || lead.giftName || 'regalo especial';
  const whatsappUrl = cleanTel
    ? `https://wa.me/${cleanTel.replace(/^\+/, '')}?text=${encodeURIComponent(
        `Hola ${lead.name}, te saludamos del equipo de Royal Prestige / Show de Cocina para coordinar tu obsequio "${giftLabel}" (Orden ${lead.claimCode}).`
      )}`
    : undefined;
  return { cleanTel, whatsappUrl };
}

function formatDate(iso?: string | null): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return new Intl.DateTimeFormat('es-ES', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  }).format(d);
}

function SlotIcon({ slot, className = 'h-4 w-4 shrink-0' }: { slot: TimeSlot; className?: string }) {
  if (slot === 'manana') return <Sunrise className={className} />;
  if (slot === 'tarde') return <Sun className={className} />;
  return <MoonStar className={className} />;
}

export const TelemarketingProspectsView: React.FC<TelemarketingProspectsViewProps> = ({
  leads,
  gifts = [],
  referrers = [],
  operatorName,
  onUpdateLead,
  onBusyChange,
}) => {
  const [search, setSearch] = useState('');
  const [queueFilter, setQueueFilter] = useState<QueueFilter>('all');
  const [giftLightbox, setGiftLightbox] = useState<{
    gifts: GiftItem[];
    initialGiftId: string;
    title: string;
  } | null>(null);

  // 2-step Agendar Cita modal state
  const [scheduleModal, setScheduleModal] = useState<{
    lead: Lead;
    step: 'pick' | 'confirm';
  } | null>(null);
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [selectedSlot, setSelectedSlot] = useState<TimeSlot | null>(null);
  const [selectedTime, setSelectedTime] = useState<string | null>(null);
  const [selectedPriority, setSelectedPriority] = useState<LeadPriorityLevel | null>(null);
  const [scheduleTmNote, setScheduleTmNote] = useState('');
  const [scheduleRating, setScheduleRating] = useState<TelemarketingRating | null>(null);
  const [scheduleWhoCooks, setScheduleWhoCooks] = useState<HouseholdRoleOption | null>(null);
  const [scheduleHouseholdWork, setScheduleHouseholdWork] = useState<HouseholdWorkStatus | null>(null);
  const [scheduleWaterSource, setScheduleWaterSource] = useState<WaterSourceOption | null>(null);
  const [scheduleQualDrawerOpen, setScheduleQualDrawerOpen] = useState(false);

  // Mandatory Reposo / Cliente No Interesado modal state
  const [reposoModal, setReposoModal] = useState<Lead | null>(null);
  const [reposoModalMode, setReposoModalMode] = useState<ReposoModalMode>('not_scheduled');
  const [reposoReasonDraft, setReposoReasonDraft] = useState('');
  const [notInterestedReasonDraft, setNotInterestedReasonDraft] = useState('');
  const [reposoTmNoteDraft, setReposoTmNoteDraft] = useState('');
  const [reposoRatingDraft, setReposoRatingDraft] = useState<TelemarketingRating | null>(null);
  const [reposoWhoCooksDraft, setReposoWhoCooksDraft] = useState<HouseholdRoleOption | null>(null);
  const [reposoHouseholdWorkDraft, setReposoHouseholdWorkDraft] =
    useState<HouseholdWorkStatus | null>(null);
  const [reposoWaterSourceDraft, setReposoWaterSourceDraft] = useState<WaterSourceOption | null>(
    null
  );
  const [reposoQualDrawerOpen, setReposoQualDrawerOpen] = useState(false);
  const [reposoModalError, setReposoModalError] = useState<string | null>(null);
  const [expandedHistoryIds, setExpandedHistoryIds] = useState<Record<string, boolean>>({});

  // Inline Telemarketing Note ("Nota TM") state per queue card
  const [openNoteLeadId, setOpenNoteLeadId] = useState<string | null>(null);
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});
  const [savingNoteId, setSavingNoteId] = useState<string | null>(null);
  const [noteErrorByLead, setNoteErrorByLead] = useState<Record<string, string | null>>({});

  // Quick Inline Rating & Qualification state per queue card (always optional, never changes callOutcome)
  const [openRatingLeadId, setOpenRatingLeadId] = useState<string | null>(null);
  const [inlineRatingDraft, setInlineRatingDraft] = useState<TelemarketingRating | null>(null);
  const [inlineWhoCooksDraft, setInlineWhoCooksDraft] = useState<HouseholdRoleOption | null>(null);
  const [inlineHouseholdWorkDraft, setInlineHouseholdWorkDraft] =
    useState<HouseholdWorkStatus | null>(null);
  const [inlineWaterSourceDraft, setInlineWaterSourceDraft] = useState<WaterSourceOption | null>(
    null
  );
  const [inlineQualDrawerOpen, setInlineQualDrawerOpen] = useState(false);
  const [savingRatingId, setSavingRatingId] = useState<string | null>(null);
  const [ratingErrorByLead, setRatingErrorByLead] = useState<Record<string, string | null>>({});

  const [submittingId, setSubmittingId] = useState<string | null>(null);
  const [modalError, setModalError] = useState<string | null>(null);
  const [feedbackBanner, setFeedbackBanner] = useState<{
    type: 'success' | 'reposo' | 'not_interested' | 'error';
    text: string;
  } | null>(null);

  useEffect(() => {
    onBusyChange?.(
      Boolean(scheduleModal) ||
        Boolean(reposoModal) ||
        Boolean(giftLightbox) ||
        Boolean(submittingId) ||
        Boolean(openNoteLeadId) ||
        Boolean(savingNoteId) ||
        Boolean(openRatingLeadId) ||
        Boolean(savingRatingId)
    );
    return () => onBusyChange?.(false);
  }, [
    scheduleModal,
    reposoModal,
    giftLightbox,
    submittingId,
    openNoteLeadId,
    savingNoteId,
    openRatingLeadId,
    savingRatingId,
    onBusyChange,
  ]);

  useEffect(() => {
    if (!reposoModal) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !submittingId) {
        setReposoModal(null);
        setReposoModalMode('not_scheduled');
        setReposoReasonDraft('');
        setNotInterestedReasonDraft('');
        setReposoTmNoteDraft('');
        setReposoRatingDraft(null);
        setReposoWhoCooksDraft(null);
        setReposoHouseholdWorkDraft(null);
        setReposoWaterSourceDraft(null);
        setReposoQualDrawerOpen(false);
        setReposoModalError(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [reposoModal, submittingId]);

  const cyanTheme = getRoleTheme('telemarketing');

  const referrerLookup = useMemo(() => {
    const byId = new Map<string, ReferralPartner>();
    const byCode = new Map<string, ReferralPartner>();
    for (const r of referrers) {
      byId.set(r.id, r);
      byCode.set(r.code.trim().toUpperCase(), r);
    }
    return { byId, byCode };
  }, [referrers]);

  const resolveAttribution = (
    lead: Lead
  ): {
    sellerName: string | null;
    code: string | null;
    avatarUrl: string | null;
    emoji: string | null;
    isEmbajador: boolean;
    linkedOwner: {
      kind: 'vendedor' | 'lider' | 'admin';
      roleLabel: 'Vendedor' | 'Propietario' | 'Distribuidor';
      name: string;
      tag: string | null;
    } | null;
  } => {
    const code = (lead.referralCode || '').trim().toUpperCase();
    const partner =
      (lead.referrerId ? referrerLookup.byId.get(lead.referrerId) : undefined) ||
      (code ? referrerLookup.byCode.get(code) : undefined);
    const sellerName = partner?.name || lead.referrerName || null;
    const finalCode = code || partner?.code || null;
    const isEmbajador = partner?.partnerType === 'embajador';
    let linkedOwner: {
      kind: 'vendedor' | 'lider' | 'admin';
      roleLabel: 'Vendedor' | 'Propietario' | 'Distribuidor';
      name: string;
      tag: string | null;
    } | null = null;
    if (isEmbajador && partner) {
      if (partner.ownerVendedorName || partner.ownerVendedorTag) {
        linkedOwner = {
          kind: 'vendedor',
          roleLabel: 'Vendedor',
          name: partner.ownerVendedorName || partner.ownerVendedorTag || '',
          tag: partner.ownerVendedorTag || null,
        };
      } else {
        const leaderKind: 'lider' | 'admin' = partner.leaderRole === 'lider' ? 'lider' : 'admin';
        linkedOwner = {
          kind: leaderKind,
          roleLabel: leaderKind === 'lider' ? 'Propietario' : 'Distribuidor',
          name:
            partner.leaderName ||
            (leaderKind === 'lider' ? 'Propietario directo' : 'Distribuidor directo'),
          tag: null,
        };
      }
    }
    return {
      sellerName,
      code: finalCode,
      avatarUrl: partner?.avatarUrl ?? null,
      emoji: partner?.emoji ?? null,
      isEmbajador,
      linkedOwner,
    };
  };

  // Queue displays BOTH pending (Por llamar) AND not_scheduled (En Reposo) leads
  const queueLeads = useMemo(() => {
    return leads.filter((lead) => {
      const outcome: CallOutcome = lead.callOutcome ?? (lead.called ? 'scheduled' : 'pending');
      return outcome === 'pending' || outcome === 'not_scheduled';
    });
  }, [leads]);

  const pendingCount = useMemo(
    () =>
      queueLeads.filter((l) => (l.callOutcome ?? (l.called ? 'scheduled' : 'pending')) === 'pending')
        .length,
    [queueLeads]
  );

  const reposoCount = useMemo(
    () =>
      queueLeads.filter(
        (l) => (l.callOutcome ?? (l.called ? 'scheduled' : 'pending')) === 'not_scheduled'
      ).length,
    [queueLeads]
  );

  const filteredLeads = useMemo(() => {
    const q = search.trim().toLowerCase();
    const rawCode = q.replace(/^#/, '');
    return queueLeads.filter((lead) => {
      const outcome: CallOutcome = lead.callOutcome ?? (lead.called ? 'scheduled' : 'pending');
      if (queueFilter === 'pending' && outcome !== 'pending') return false;
      if (queueFilter === 'reposo' && outcome !== 'not_scheduled') return false;
      if (!q) return true;
      const name = (lead.name || '').toLowerCase();
      const phone = (lead.phone || '').toLowerCase();
      const address = (lead.address || '').toLowerCase();
      const claimCode = (lead.claimCode || '').toLowerCase();
      const eventName = (lead.eventName || '').toLowerCase();
      const reposoReasonText = getLatestReposoReason(lead).toLowerCase();
      const tmNoteText = (lead.telemarketingNote || lead.qualification?.telemarketingNote || '').toLowerCase();
      const giftText = formatLeadGiftNames(lead, gifts).toLowerCase();
      const attr = resolveAttribution(lead);
      const sellerStr = `${attr.sellerName || ''} ${attr.code || ''}`.toLowerCase();
      return (
        name.includes(q) ||
        phone.includes(q) ||
        address.includes(q) ||
        eventName.includes(q) ||
        giftText.includes(q) ||
        reposoReasonText.includes(q) ||
        tmNoteText.includes(q) ||
        sellerStr.includes(q) ||
        (claimCode
          ? claimCode.includes(rawCode) || claimCode.replace(/^otn-/, '').includes(rawCode)
          : false)
      );
    });
  }, [queueLeads, queueFilter, search, referrerLookup, gifts]);

  const handleToggleInlineNote = (lead: Lead) => {
    if (savingNoteId) return;
    setNoteErrorByLead((prev) => ({ ...prev, [lead.id]: null }));
    if (openNoteLeadId === lead.id) {
      setOpenNoteLeadId(null);
      return;
    }
    const existing = (lead.telemarketingNote || lead.qualification?.telemarketingNote || '').trim();
    setOpenRatingLeadId(null);
    setNoteDrafts((prev) => ({ ...prev, [lead.id]: existing }));
    setOpenNoteLeadId(lead.id);
  };

  const handleSaveInlineNote = async (lead: Lead, overrideValue?: string) => {
    if (savingNoteId || submittingId) return;
    const rawDraft = overrideValue !== undefined ? overrideValue : (noteDrafts[lead.id] ?? '');
    const trimmed = rawDraft.trim().slice(0, 800);
    setSavingNoteId(lead.id);
    setNoteErrorByLead((prev) => ({ ...prev, [lead.id]: null }));
    setFeedbackBanner(null);
    try {
      await onUpdateLead(lead.id, { telemarketingNote: trimmed });
      setOpenNoteLeadId(null);
      setNoteDrafts((prev) => ({ ...prev, [lead.id]: trimmed }));
      setFeedbackBanner({
        type: 'success',
        text: trimmed
          ? `Nota de Telemarketing guardada para "${lead.name}". Ya es visible para todo el equipo.`
          : `Nota de Telemarketing eliminada para "${lead.name}".`,
      });
    } catch (err) {
      setNoteErrorByLead((prev) => ({
        ...prev,
        [lead.id]:
          err instanceof Error ? err.message : 'No se pudo guardar la nota de Telemarketing.',
      }));
    } finally {
      setSavingNoteId(null);
    }
  };

  const handleToggleInlineRating = (lead: Lead) => {
    if (savingRatingId) return;
    setRatingErrorByLead((prev) => ({ ...prev, [lead.id]: null }));
    if (openRatingLeadId === lead.id) {
      setOpenRatingLeadId(null);
      return;
    }
    setOpenNoteLeadId(null);
    setInlineRatingDraft(resolveLeadTmRating(lead));
    setInlineWhoCooksDraft(resolveLeadWhoCooks(lead));
    setInlineHouseholdWorkDraft(resolveLeadHouseholdWork(lead));
    setInlineWaterSourceDraft(resolveLeadWaterSource(lead));
    setInlineQualDrawerOpen(false);
    setOpenRatingLeadId(lead.id);
  };

  const handleSaveInlineRating = async (lead: Lead) => {
    if (savingRatingId || submittingId) return;
    const existingRating = resolveLeadTmRating(lead);
    const existingWhoCooks = resolveLeadWhoCooks(lead);
    const existingHouseholdWork = resolveLeadHouseholdWork(lead);
    const existingWaterSource = resolveLeadWaterSource(lead);

    const payload: UpdateLeadPayload = {
      telemarketingRating: inlineRatingDraft,
      ...(inlineWhoCooksDraft !== existingWhoCooks ? { whoCooks: inlineWhoCooksDraft } : {}),
      ...(inlineHouseholdWorkDraft !== existingHouseholdWork
        ? { householdWorkStatus: inlineHouseholdWorkDraft }
        : {}),
      ...(inlineWaterSourceDraft !== existingWaterSource
        ? { waterSource: inlineWaterSourceDraft }
        : {}),
    };

    const nothingChanged =
      inlineRatingDraft === existingRating &&
      inlineWhoCooksDraft === existingWhoCooks &&
      inlineHouseholdWorkDraft === existingHouseholdWork &&
      inlineWaterSourceDraft === existingWaterSource;

    if (nothingChanged) {
      setOpenRatingLeadId(null);
      return;
    }

    setSavingRatingId(lead.id);
    setRatingErrorByLead((prev) => ({ ...prev, [lead.id]: null }));
    setFeedbackBanner(null);
    try {
      await onUpdateLead(lead.id, payload);
      setOpenRatingLeadId(null);
      setFeedbackBanner({
        type: 'success',
        text: inlineRatingDraft
          ? `Calificación (${inlineRatingDraft} ★ · ${TELEMARKETING_RATING_LABELS[inlineRatingDraft]}) guardada para "${lead.name}".`
          : `Calificación y cualificación actualizadas para "${lead.name}".`,
      });
    } catch (err) {
      setRatingErrorByLead((prev) => ({
        ...prev,
        [lead.id]:
          err instanceof Error
            ? err.message
            : 'No se pudo guardar la calificación del prospecto.',
      }));
    } finally {
      setSavingRatingId(null);
    }
  };

  const handleOpenReposoModal = (
    lead: Lead,
    initialMode: ReposoModalMode = 'not_scheduled'
  ) => {
    if (submittingId) return;
    setFeedbackBanner(null);
    setReposoModalError(null);
    setReposoModalMode(initialMode);
    setReposoReasonDraft('');
    setNotInterestedReasonDraft('');
    setReposoTmNoteDraft((lead.telemarketingNote || lead.qualification?.telemarketingNote || '').trim());
    setReposoRatingDraft(resolveLeadTmRating(lead));
    setReposoWhoCooksDraft(resolveLeadWhoCooks(lead));
    setReposoHouseholdWorkDraft(resolveLeadHouseholdWork(lead));
    setReposoWaterSourceDraft(resolveLeadWaterSource(lead));
    setReposoQualDrawerOpen(false);
    setReposoModal(lead);
  };

  const handleCloseReposoModal = () => {
    if (submittingId) return;
    setReposoModalError(null);
    setReposoModalMode('not_scheduled');
    setReposoReasonDraft('');
    setNotInterestedReasonDraft('');
    setReposoTmNoteDraft('');
    setReposoRatingDraft(null);
    setReposoWhoCooksDraft(null);
    setReposoHouseholdWorkDraft(null);
    setReposoWaterSourceDraft(null);
    setReposoQualDrawerOpen(false);
    setReposoModal(null);
  };

  const handleApplyReposoQuickChip = (chip: string) => {
    setReposoModalError(null);
    const setter =
      reposoModalMode === 'not_interested' ? setNotInterestedReasonDraft : setReposoReasonDraft;
    setter((prev) => {
      const trimmed = prev.trim();
      if (!trimmed) return chip;
      if (trimmed.toLowerCase().includes(chip.toLowerCase())) return prev;
      return `${trimmed}. ${chip}`;
    });
  };

  const handleConfirmReposo = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!reposoModal || submittingId) return;
    const isNotInterestedMode = reposoModalMode === 'not_interested';
    const rawDraft = isNotInterestedMode ? notInterestedReasonDraft : reposoReasonDraft;
    const trimmed = rawDraft.trim();
    if (trimmed.length < 3) {
      setReposoModalError(
        isNotInterestedMode
          ? 'Escribe el motivo por el cual el cliente no está interesado (mínimo 3 caracteres).'
          : 'Escribe un motivo de reposo válido (mínimo 3 caracteres).'
      );
      return;
    }

    const targetLead = reposoModal;
    const existingTmNote = (
      targetLead.telemarketingNote ||
      targetLead.qualification?.telemarketingNote ||
      ''
    ).trim();
    const trimmedTmNote = reposoTmNoteDraft.trim().slice(0, 800);
    const existingRating = resolveLeadTmRating(targetLead);
    const existingWhoCooks = resolveLeadWhoCooks(targetLead);
    const existingHouseholdWork = resolveLeadHouseholdWork(targetLead);
    const existingWaterSource = resolveLeadWaterSource(targetLead);

    setSubmittingId(targetLead.id);
    setReposoModalError(null);
    setFeedbackBanner(null);
    try {
      await onUpdateLead(targetLead.id, {
        callOutcome: isNotInterestedMode ? 'not_interested' : 'not_scheduled',
        ...(isNotInterestedMode
          ? { notInterestedReason: trimmed }
          : { reposoReason: trimmed }),
        ...(trimmedTmNote !== existingTmNote ? { telemarketingNote: trimmedTmNote } : {}),
        ...(reposoRatingDraft !== existingRating
          ? { telemarketingRating: reposoRatingDraft }
          : {}),
        ...(reposoWhoCooksDraft !== existingWhoCooks ? { whoCooks: reposoWhoCooksDraft } : {}),
        ...(reposoHouseholdWorkDraft !== existingHouseholdWork
          ? { householdWorkStatus: reposoHouseholdWorkDraft }
          : {}),
        ...(reposoWaterSourceDraft !== existingWaterSource
          ? { waterSource: reposoWaterSourceDraft }
          : {}),
      });
      setReposoModal(null);
      setReposoModalMode('not_scheduled');
      setReposoReasonDraft('');
      setNotInterestedReasonDraft('');
      setReposoTmNoteDraft('');
      setReposoRatingDraft(null);
      setReposoWhoCooksDraft(null);
      setReposoHouseholdWorkDraft(null);
      setReposoWaterSourceDraft(null);
      setReposoQualDrawerOpen(false);
      setFeedbackBanner(
        isNotInterestedMode
          ? {
              type: 'not_interested',
              text: `"${targetLead.name}" marcado como No Interesado · Motivo: "${trimmed}". Salió de tu panel y pasó al apartado de Clientes No Interesados para decisión administrativa.`,
            }
          : {
              type: 'reposo',
              text: `"${targetLead.name}" marcado en Reposo · Motivo registrado: "${trimmed}". Permanece en naranja en tu panel para seguimiento.`,
            }
      );
    } catch (err) {
      setReposoModalError(
        err instanceof Error
          ? err.message
          : isNotInterestedMode
            ? 'No se pudo marcar el prospecto como No Interesado.'
            : 'No se pudo marcar el prospecto en Reposo.'
      );
    } finally {
      setSubmittingId(null);
    }
  };

  const handleOpenScheduleModal = (lead: Lead) => {
    setFeedbackBanner(null);
    setModalError(null);
    setSelectedDate(lead.appointmentDate ?? null);
    setSelectedSlot(lead.appointmentSlot ?? lead.qualification?.preferredTimeSlot ?? null);
    setSelectedTime(lead.appointmentTime ?? lead.qualification?.appointmentTime ?? null);
    const hasDefinedOutcome =
      Boolean(lead.hasDemo) ||
      Boolean(lead.hasOrder) ||
      lead.category === 'demo' ||
      lead.category === 'orden' ||
      lead.category === 'ambas';
    const existingPriority = hasDefinedOutcome
      ? null
      : (lead.priorityLevel ?? lead.qualification?.priorityLevel ?? null);
    setSelectedPriority(existingPriority === 1 || existingPriority === 2 ? existingPriority : null);
    setScheduleTmNote((lead.telemarketingNote || lead.qualification?.telemarketingNote || '').trim());
    setScheduleRating(resolveLeadTmRating(lead));
    setScheduleWhoCooks(resolveLeadWhoCooks(lead));
    setScheduleHouseholdWork(resolveLeadHouseholdWork(lead));
    setScheduleWaterSource(resolveLeadWaterSource(lead));
    setScheduleQualDrawerOpen(false);
    setScheduleModal({ lead, step: 'pick' });
  };

  const handleCloseScheduleModal = () => {
    if (submittingId) return;
    setModalError(null);
    setSelectedPriority(null);
    setScheduleTmNote('');
    setScheduleRating(null);
    setScheduleWhoCooks(null);
    setScheduleHouseholdWork(null);
    setScheduleWaterSource(null);
    setScheduleQualDrawerOpen(false);
    setScheduleModal(null);
  };

  const handleContinueToConfirm = () => {
    if (!selectedDate || !selectedSlot) {
      setModalError('Debes seleccionar el día y la franja horaria antes de continuar.');
      return;
    }
    if (selectedPriority !== 1 && selectedPriority !== 2) {
      setModalError(
        'Debes asignar Nivel de Prioridad 1 o 2 antes de continuar y transferir el prospecto.'
      );
      return;
    }
    setModalError(null);
    setScheduleModal((prev) => (prev ? { ...prev, step: 'confirm' } : null));
  };

  const handleConfirmSchedule = async () => {
    if (!scheduleModal || submittingId || !selectedDate || !selectedSlot) return;
    if (selectedPriority !== 1 && selectedPriority !== 2) {
      setModalError('Debes asignar Nivel de Prioridad 1 o 2 antes de agendar y transferir.');
      return;
    }
    const { lead } = scheduleModal;
    const existingTmNote = (
      lead.telemarketingNote ||
      lead.qualification?.telemarketingNote ||
      ''
    ).trim();
    const trimmedTmNote = scheduleTmNote.trim().slice(0, 800);
    const existingRating = resolveLeadTmRating(lead);
    const existingWhoCooks = resolveLeadWhoCooks(lead);
    const existingHouseholdWork = resolveLeadHouseholdWork(lead);
    const existingWaterSource = resolveLeadWaterSource(lead);

    setSubmittingId(lead.id);
    setModalError(null);
    setFeedbackBanner(null);
    try {
      await onUpdateLead(lead.id, {
        callOutcome: 'scheduled',
        appointmentDate: selectedDate,
        appointmentSlot: selectedSlot,
        appointmentTime: selectedTime || null,
        priorityLevel: selectedPriority,
        ...(trimmedTmNote !== existingTmNote ? { telemarketingNote: trimmedTmNote } : {}),
        ...(scheduleRating !== existingRating ? { telemarketingRating: scheduleRating } : {}),
        ...(scheduleWhoCooks !== existingWhoCooks ? { whoCooks: scheduleWhoCooks } : {}),
        ...(scheduleHouseholdWork !== existingHouseholdWork
          ? { householdWorkStatus: scheduleHouseholdWork }
          : {}),
        ...(scheduleWaterSource !== existingWaterSource
          ? { waterSource: scheduleWaterSource }
          : {}),
      });
      const formattedTime = formatAppointmentTime(selectedTime);
      const prioritySummary = selectedPriority === 1 ? 'Nivel 1 · Alta' : 'Nivel 2 · Estándar';
      setScheduleModal(null);
      setSelectedTime(null);
      setSelectedPriority(null);
      setScheduleTmNote('');
      setScheduleRating(null);
      setScheduleWhoCooks(null);
      setScheduleHouseholdWork(null);
      setScheduleWaterSource(null);
      setScheduleQualDrawerOpen(false);
      setFeedbackBanner({
        type: 'success',
        text: `¡Cita agendada (${prioritySummary})! "${lead.name}" (${formatAppointmentDate(selectedDate)} · ${formatTimeSlot(selectedSlot)}${formattedTime ? ` · ${formattedTime}` : ''}) salió de tu cola y ya aparece en el panel del Vendedor.`,
      });
    } catch (err) {
      setModalError(
        err instanceof Error ? err.message : 'No se pudo agendar la cita del prospecto.'
      );
    } finally {
      setSubmittingId(null);
    }
  };

  const scheduleAttr = scheduleModal ? resolveAttribution(scheduleModal.lead) : null;
  const selectedSlotMeta = selectedSlot ? getTimeSlotOption(selectedSlot) : null;

  return (
    <>
      <GlassSpotlightCard
        as="section"
        role="telemarketing"
        className="rounded-[18px] sm:rounded-[28px] border border-[#0891B2]/25 p-2.5 sm:p-6 shadow-[0_18px_42px_-18px_rgba(11,79,108,0.22)]"
      >
        {/* Top Tactical Cyan Accent Strip */}
        <div
          aria-hidden="true"
          className="pointer-events-none -mx-2.5 -mt-2.5 sm:-mx-6 sm:-mt-6 mb-2.5 sm:mb-5 h-1 sm:h-1.5"
          style={{ background: cyanTheme.headerStrip }}
        />

        {/* Tactical Cyan Glass Header Banner */}
        <div
          data-dsb-banner="cyan"
          className="relative overflow-hidden rounded-xl sm:rounded-2xl border border-[#0891B2]/25 bg-gradient-to-r from-[#0B4F6C]/10 via-white/65 to-[#06B6D4]/12 backdrop-blur-md p-2.5 sm:p-5"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-10 -top-12 h-40 w-40 rounded-full blur-2xl"
            style={{
              background: 'radial-gradient(circle, rgba(6, 182, 212, 0.30) 0%, transparent 72%)',
            }}
          />

          <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-3">
            <div className="flex items-center sm:items-start gap-2 sm:gap-3 min-w-0">
              <div className="flex h-9 w-9 sm:h-12 sm:w-12 shrink-0 items-center justify-center rounded-xl sm:rounded-2xl bg-[#0B4F6C]/10 border border-[#0891B2]/30 shadow-[0_6px_18px_-8px_rgba(6,182,212,0.45)]">
                <RoleSymbolSvg role="telemarketing" className="h-6 w-6 sm:h-9 sm:w-9" />
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                  <h2 className="font-serif text-[15px] sm:text-2xl font-bold text-[#082F40] leading-tight sm:leading-snug">
                    Cola de Llamadas ·{' '}
                    <span className="font-role-fraktur font-normal tracking-wide">
                      Telemarketing
                    </span>
                  </h2>
                  <RoleEmblemBadge
                    role="telemarketing"
                    displayName={operatorName}
                    size="sm"
                    showCodename={!operatorName}
                  />
                </div>
                <p className="hidden sm:block mt-1 text-xs sm:text-sm text-[#2A596D] leading-relaxed">
                  Llama a cada prospecto. Si aún no agenda, márcalo en{' '}
                  <strong className="text-orange-600">Reposo (naranja)</strong> para seguimiento, o
                  como <strong className="text-rose-700">No interesado</strong> para revisión
                  administrativa. Al confirmar una <strong>Cita Agendada</strong>, pasará al panel
                  del Vendedor.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 shrink-0">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/80 backdrop-blur-md border border-[#0891B2]/35 px-2.5 sm:px-3 py-1 sm:py-1.5 text-[11px] sm:text-xs font-semibold text-[#0B4F6C] shadow-2xs">
                <span className="h-2 w-2 rounded-full bg-[#06B6D4] shadow-[0_0_8px_#06B6D4]" />
                Por llamar:{' '}
                <strong className="text-xs sm:text-sm font-bold text-[#07364B] tabular-nums">
                  {pendingCount}
                </strong>
              </span>
              <span
                data-preserve-surface="true"
                className="inline-flex items-center gap-1.5 rounded-full bg-orange-500/90 border border-orange-300/60 px-2.5 sm:px-3 py-1 sm:py-1.5 text-[11px] sm:text-xs font-semibold text-white shadow-2xs"
              >
                <PauseCircle className="h-3 w-3 sm:h-3.5 sm:w-3.5 shrink-0" />
                En Reposo:{' '}
                <strong className="text-xs sm:text-sm font-bold tabular-nums">{reposoCount}</strong>
              </span>
            </div>
          </div>
        </div>

        {/* Feedback Banner */}
        <AnimatePresence>
          {feedbackBanner && (
            <motion.div
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              className={`mt-2.5 sm:mt-4 flex items-start justify-between gap-2.5 sm:gap-3 rounded-xl sm:rounded-2xl border backdrop-blur-md px-3 sm:px-4 py-2 sm:py-3 text-xs font-semibold ${
                feedbackBanner.type === 'success'
                  ? 'border-emerald-300/80 bg-emerald-50/90 text-emerald-950'
                  : feedbackBanner.type === 'reposo'
                    ? 'border-orange-300/80 bg-orange-50/90 text-orange-800'
                    : feedbackBanner.type === 'not_interested'
                      ? 'border-rose-300/80 bg-rose-50/90 text-rose-900'
                      : 'border-rose-300/80 bg-rose-50/90 text-rose-950'
              }`}
            >
              <div className="flex items-start gap-2">
                {feedbackBanner.type === 'success' ? (
                  <Check className="h-4 w-4 shrink-0 text-emerald-600 mt-0.5" />
                ) : feedbackBanner.type === 'reposo' ? (
                  <PauseCircle className="h-4 w-4 shrink-0 text-orange-600 mt-0.5" />
                ) : feedbackBanner.type === 'not_interested' ? (
                  <UserX className="h-4 w-4 shrink-0 text-rose-600 mt-0.5" />
                ) : (
                  <AlertTriangle className="h-4 w-4 shrink-0 text-rose-600 mt-0.5" />
                )}
                <span>{feedbackBanner.text}</span>
              </div>
              <button
                type="button"
                onClick={() => setFeedbackBanner(null)}
                aria-label="Cerrar mensaje"
                className="text-current opacity-70 hover:opacity-100 cursor-pointer shrink-0"
              >
                <X className="h-4 w-4" />
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Search + Quick Filter Pills (Todos | Por llamar | En Reposo) */}
        <div className="mt-2.5 sm:mt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-2.5">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 sm:left-3.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 sm:h-4 sm:w-4 text-[#0891B2]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar por nombre, teléfono, evento, vendedor o Nº de orden..."
              className="w-full min-h-[38px] sm:min-h-[44px] rounded-xl border border-[#0891B2]/28 bg-white/72 backdrop-blur-md py-1.5 sm:py-2.5 pl-9 sm:pl-10 pr-3 sm:pr-4 text-sm text-[#082F40] placeholder:text-[#5B8394] focus:border-[#0891B2] focus:bg-white/95 focus:ring-4 focus:ring-[#06B6D4]/15 focus:outline-none transition-all"
            />
          </div>

          <div
            role="group"
            aria-label="Filtrar cola de telemarketing"
            className="flex flex-nowrap sm:flex-wrap items-center gap-1.5 overflow-x-auto no-scrollbar [scrollbar-width:none] [&::-webkit-scrollbar]:hidden overscroll-x-contain max-w-full pb-0.5 sm:pb-0"
          >
            <button
              type="button"
              onClick={() => setQueueFilter('all')}
              data-preserve-surface={queueFilter === 'all' ? 'true' : undefined}
              className={`min-h-[32px] sm:min-h-[38px] shrink-0 rounded-full px-2.5 sm:px-3.5 py-1 sm:py-1.5 text-[11px] sm:text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
                queueFilter === 'all'
                  ? cyanTheme.activePillClass
                  : 'dsb-glass-subtle text-[#0B4F6C] hover:bg-white/85'
              }`}
            >
              Todos ({queueLeads.length})
            </button>
            <button
              type="button"
              onClick={() => setQueueFilter('pending')}
              data-preserve-surface={queueFilter === 'pending' ? 'true' : undefined}
              className={`min-h-[32px] sm:min-h-[38px] shrink-0 rounded-full px-2.5 sm:px-3.5 py-1 sm:py-1.5 text-[11px] sm:text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
                queueFilter === 'pending'
                  ? cyanTheme.activePillClass
                  : 'dsb-glass-subtle text-[#0B4F6C] hover:bg-white/85'
              }`}
            >
              Por llamar ({pendingCount})
            </button>
            <button
              type="button"
              onClick={() => setQueueFilter('reposo')}
              data-preserve-surface={queueFilter === 'reposo' ? 'true' : undefined}
              className={`min-h-[32px] sm:min-h-[38px] shrink-0 inline-flex items-center gap-1 sm:gap-1.5 rounded-full px-2.5 sm:px-3.5 py-1 sm:py-1.5 text-[11px] sm:text-xs font-bold whitespace-nowrap transition-all cursor-pointer border ${
                queueFilter === 'reposo'
                  ? 'bg-gradient-to-r from-orange-500 to-amber-600 text-white border-orange-300/70 shadow-sm'
                  : 'bg-orange-50/90 text-orange-700 border-orange-300/80 hover:bg-orange-100'
              }`}
            >
              <PauseCircle className="h-3 w-3 sm:h-3.5 sm:w-3.5 shrink-0" />
              <span>En Reposo ({reposoCount})</span>
            </button>
          </div>
        </div>

        {/* Leads Queue List */}
        <div className="mt-2.5 sm:mt-5 space-y-2 sm:space-y-3">
          {filteredLeads.length === 0 ? (
            <motion.div
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              className="dsb-glass-subtle rounded-2xl border border-dashed border-[#0891B2]/35 py-9 sm:py-12 text-center px-4"
            >
              <p className="font-serif text-base sm:text-lg font-semibold text-[#0B4F6C]">
                {queueLeads.length === 0
                  ? '¡Cola al día! Sin prospectos pendientes por llamar'
                  : 'Sin coincidencias para este filtro o búsqueda'}
              </p>
              <p className="mt-1 text-xs text-[#3C6C80]">
                {queueLeads.length === 0
                  ? 'Cuando ingresen nuevos registros desde QRs o registro manual aparecerán aquí automáticamente.'
                  : 'Intenta cambiar el filtro o buscar otro nombre, teléfono o número de orden.'}
              </p>
            </motion.div>
          ) : (
            <AnimatePresence mode="popLayout">
              {filteredLeads.map((lead, index) => {
                const outcome: CallOutcome =
                  lead.callOutcome ?? (lead.called ? 'scheduled' : 'pending');
                const isReposo = outcome === 'not_scheduled';
                const { cleanTel, whatsappUrl } = buildTelemarketingContactLinks(lead, gifts);
                const attr = resolveAttribution(lead);
                const isBusy = submittingId === lead.id;
                const reposoHistory = getReposoHistory(lead);
                const latestReposoEntry =
                  reposoHistory.length > 0 ? reposoHistory[reposoHistory.length - 1] : null;
                const reposoReason = getLatestReposoReason(lead, reposoHistory);
                const reposoBy = (latestReposoEntry?.by || lead.calledBy || '').trim();
                const reposoAt = latestReposoEntry?.at || lead.calledAt;
                const historyOpen = Boolean(expandedHistoryIds[lead.id]);
                const existingTmNote = (
                  lead.telemarketingNote ||
                  lead.qualification?.telemarketingNote ||
                  ''
                ).trim();
                const isNoteEditorOpen = openNoteLeadId === lead.id;
                const noteDraft = noteDrafts[lead.id] ?? existingTmNote;
                const isSavingThisNote = savingNoteId === lead.id;
                const inlineNoteError = noteErrorByLead[lead.id] || null;
                const existingTmRating = resolveLeadTmRating(lead);
                const isRatingEditorOpen = openRatingLeadId === lead.id;
                const isSavingThisRating = savingRatingId === lead.id;
                const inlineRatingError = ratingErrorByLead[lead.id] || null;

                return (
                  <motion.div
                    key={lead.id || `lead-${index}`}
                    layout
                    initial={{ opacity: 0, y: 10, scale: 0.985 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, x: 24, scale: 0.97 }}
                    transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                    className={`relative overflow-hidden dsb-glass-subtle min-w-0 max-w-full rounded-[16px] sm:rounded-2xl p-2.5 sm:p-4 transition-all space-y-2 sm:space-y-3 ${
                      isReposo
                        ? 'border-2 border-orange-500/75 shadow-[0_12px_30px_-14px_rgba(234,88,12,0.42)]'
                        : 'border border-[#0891B2]/28 hover:border-[#06B6D4]/70 hover:shadow-[0_12px_28px_-12px_rgba(6,182,212,0.34)]'
                    }`}
                  >
                    {/* Distinctive warm ORANGE tint overlay for Reposo cards (works in porcelain, obsidian-marble & royal-blue) */}
                    {isReposo && (
                      <>
                        <span
                          aria-hidden="true"
                          data-preserve-surface="true"
                          className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-orange-500 via-amber-400 to-orange-600"
                        />
                        <span
                          aria-hidden="true"
                          data-preserve-surface="true"
                          className="pointer-events-none absolute inset-0 bg-gradient-to-r from-orange-500/14 via-orange-400/8 to-amber-500/6"
                        />
                      </>
                    )}

                    {/* Top Attribution & Lead Info */}
                    <div className="relative z-10 flex flex-col lg:flex-row lg:items-start justify-between gap-2 sm:gap-3">
                      <div className="min-w-0 flex-1 space-y-1.5 sm:space-y-2">
                        <div className="flex flex-wrap items-center gap-1 sm:gap-2 min-w-0">
                          <p className="text-[13.5px] sm:text-base font-bold text-[#082F40] min-w-0 max-w-full break-words leading-snug">
                            {lead.name || 'Sin nombre'}
                          </p>
                          {lead.claimCode && (
                            <span className="max-w-full break-words rounded-md bg-[#CFFAFE]/75 border border-[#0891B2]/30 px-1.5 sm:px-2 py-0.5 font-mono text-[10px] sm:text-[10.5px] font-bold text-[#0B4F6C]">
                              Orden {lead.claimCode}
                            </span>
                          )}
                          {isReposo ? (
                            <span
                              data-preserve-surface="true"
                              className="inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-orange-500 to-amber-600 border border-orange-300/70 px-2 sm:px-2.5 py-0.5 text-[10px] sm:text-[10.5px] font-bold text-white shadow-xs"
                            >
                              <PauseCircle className="h-2.5 w-2.5 sm:h-3 sm:w-3 shrink-0" />
                              <span className="sm:hidden">En Reposo</span>
                              <span className="hidden sm:inline">En Reposo · Ya se llamó</span>
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 rounded-full border border-sky-300/70 bg-sky-50/90 px-2 sm:px-2.5 py-0.5 text-[10px] sm:text-[10.5px] font-bold text-sky-900">
                              <Clock className="h-2.5 w-2.5 sm:h-3 sm:w-3 shrink-0 text-sky-600" />
                              Por llamar
                            </span>
                          )}
                          {attr.sellerName || attr.code ? (
                            <>
                              <span
                                className={`inline-flex max-w-full min-w-0 items-center gap-1 sm:gap-1.5 rounded-full border pl-1 pr-2 sm:pr-2.5 py-0.5 text-[10px] sm:text-[11px] font-bold shadow-2xs ${
                                  attr.isEmbajador
                                    ? 'border-[#C8A85B]/75 bg-[#FFF4DC] text-[#6B3F0E]'
                                    : 'border-[#3F5432]/35 bg-[#E6EEDB]/80 text-[#2B3A24]'
                                }`}
                              >
                                {attr.avatarUrl || attr.emoji ? (
                                  <AmbassadorAvatar
                                    name={attr.sellerName || attr.code}
                                    avatarUrl={attr.avatarUrl}
                                    emoji={attr.emoji}
                                    size="xs"
                                    ring="none"
                                  />
                                ) : (
                                  <QrCode className="h-3 w-3 shrink-0 text-[#3F5432] ml-1" />
                                )}
                                <span className="min-w-0 break-words">
                                  {attr.isEmbajador ? 'Embajador: ' : 'Vendedor: '}
                                  {attr.sellerName || attr.code}
                                  {attr.sellerName && attr.code ? ` · ${attr.code}` : ''}
                                </span>
                              </span>
                              {attr.isEmbajador && attr.linkedOwner && (
                                <span
                                  className={`inline-flex max-w-full min-w-0 items-center gap-1 rounded-full border px-2 sm:px-2.5 py-0.5 text-[10px] sm:text-[10.5px] font-bold shadow-2xs ${
                                    attr.linkedOwner.kind === 'vendedor'
                                      ? 'border-[#3F5432]/35 bg-[#E6EEDB]/80 text-[#2B3A24]'
                                      : attr.linkedOwner.kind === 'lider'
                                        ? 'border-violet-400/50 bg-violet-500/12 text-[#6D28D9]'
                                        : 'border-[#8B0018]/30 bg-[#FEE2E2]/70 text-[#8B0018]'
                                  }`}
                                >
                                  <span className="opacity-70 shrink-0">Vinculado a</span>
                                  <span className="min-w-0 break-words">
                                    {attr.linkedOwner.roleLabel}: {attr.linkedOwner.name}
                                    {attr.linkedOwner.tag ? ` (${attr.linkedOwner.tag})` : ''}
                                  </span>
                                </span>
                              )}
                            </>
                          ) : (
                            <span className="inline-flex items-center gap-1 rounded-full border border-slate-200/90 bg-white/75 px-2 sm:px-2.5 py-0.5 text-[10px] sm:text-[11px] font-semibold text-slate-600">
                              Orgánico
                            </span>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-x-2.5 sm:gap-x-3 gap-y-1 sm:gap-y-1.5 text-[11px] sm:text-sm text-[#1E4455] min-w-0">
                          <span className="font-mono text-xs sm:text-sm font-bold text-[#0B4F6C] tabular-nums break-all">
                            {lead.phone || 'Sin teléfono'}
                          </span>

                          {lead.createdAt && (
                            <span className="text-[11px] sm:text-xs text-[#4C7385]">
                              {formatDate(lead.createdAt)}
                            </span>
                          )}

                          {isReposo && lead.calledAt && (
                            <span className="text-[10.5px] sm:text-[11px] font-semibold text-orange-600">
                              Última llamada: {formatDate(lead.calledAt)}
                              {lead.calledBy ? ` · ${lead.calledBy}` : ''}
                            </span>
                          )}
                        </div>

                        <AssignedGiftsChipList
                          lead={lead}
                          catalogGifts={gifts}
                          compact
                          onOpenGift={(leadGifts, initialGiftId) =>
                            setGiftLightbox({
                              gifts: leadGifts,
                              initialGiftId,
                              title: `Obsequio${leadGifts.length > 1 ? 's' : ''} de ${lead.name}`,
                            })
                          }
                        />

                        {lead.address && (
                          <p className="flex items-start gap-1.5 w-full min-w-0 text-[11px] sm:text-xs text-[#31596B]">
                            <MapPin className="h-3.5 w-3.5 shrink-0 text-[#0891B2] mt-0.5" />
                            <span className="break-words min-w-0">{lead.address}</span>
                          </p>
                        )}

                        {/* Prominent Recorded Motivo de Reposo + Expandable History on Reposo Cards */}
                        {isReposo && reposoReason && (
                          <div className="rounded-xl border border-orange-300/90 bg-orange-50/90 px-2.5 sm:px-3 py-2 sm:py-2.5 text-xs text-orange-950 space-y-1.5 min-w-0 max-w-full shadow-2xs">
                            <div className="flex flex-wrap items-center justify-between gap-1.5">
                              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 min-w-0">
                                <span className="inline-flex items-center gap-1 text-[10px] sm:text-[10.5px] font-bold uppercase tracking-wide text-orange-800">
                                  <StickyNote className="h-3.5 w-3.5 shrink-0 text-orange-600" />
                                  Motivo de Reposo
                                </span>
                                {(reposoBy || reposoAt) && (
                                  <span className="text-[10.5px] sm:text-[11px] font-medium text-orange-700">
                                    {reposoBy ? `por ${reposoBy}` : ''}
                                    {reposoBy && reposoAt ? ' · ' : ''}
                                    {reposoAt ? formatDate(reposoAt) : ''}
                                  </span>
                                )}
                              </div>
                              {reposoHistory.length > 1 && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setExpandedHistoryIds((prev) => ({
                                      ...prev,
                                      [lead.id]: !prev[lead.id],
                                    }))
                                  }
                                  className="inline-flex items-center gap-1 rounded-full border border-orange-300/80 bg-white/80 px-2.5 py-0.5 text-[10.5px] font-bold text-orange-800 hover:bg-orange-100 transition-colors cursor-pointer shrink-0"
                                >
                                  <History className="h-3 w-3 shrink-0" />
                                  <span>
                                    {historyOpen
                                      ? 'Ocultar historial'
                                      : `Ver historial (${reposoHistory.length})`}
                                  </span>
                                  <ChevronDown
                                    className={`h-3 w-3 shrink-0 transition-transform ${
                                      historyOpen ? 'rotate-180' : ''
                                    }`}
                                  />
                                </button>
                              )}
                            </div>
                            <p className="min-w-0 break-words leading-relaxed font-semibold whitespace-pre-wrap">
                              “{reposoReason}”
                            </p>

                            <AnimatePresence initial={false}>
                              {historyOpen && reposoHistory.length > 1 && (
                                <motion.div
                                  initial={{ opacity: 0, height: 0 }}
                                  animate={{ opacity: 1, height: 'auto' }}
                                  exit={{ opacity: 0, height: 0 }}
                                  className="overflow-hidden"
                                >
                                  <div className="pt-1.5 mt-1.5 border-t border-orange-300/60 space-y-1.5">
                                    {[...reposoHistory].reverse().map((entry, hIdx) => (
                                      <div
                                        key={`${lead.id}-tm-rh-${hIdx}-${entry.at}`}
                                        className="rounded-lg border border-orange-200/80 bg-white/75 px-2.5 py-1.5 text-[11px] space-y-0.5"
                                      >
                                        <div className="flex flex-wrap items-center justify-between gap-1 text-[10px] font-semibold text-orange-700">
                                          <span>
                                            Intento #{reposoHistory.length - hIdx}
                                            {entry.by ? ` · ${entry.by}` : ''}
                                          </span>
                                          <span>{formatDate(entry.at)}</span>
                                        </div>
                                        <p className="min-w-0 break-words text-orange-950 leading-snug">
                                          {entry.reason}
                                        </p>
                                      </div>
                                    ))}
                                  </div>
                                </motion.div>
                              )}
                            </AnimatePresence>
                          </div>
                        )}

                        {/* ALL old & new prospect info + Event + Qualification + Client Note */}
                        <ProspectQualificationBadges
                          lead={lead}
                          showAppointment={false}
                          hideReposoNote={isReposo && Boolean(reposoReason)}
                        />

                        {/* Sleek Inline Telemarketing Note ("Nota TM") Editor */}
                        <AnimatePresence initial={false}>
                          {isNoteEditorOpen && (
                            <motion.div
                              initial={{ opacity: 0, height: 0 }}
                              animate={{ opacity: 1, height: 'auto' }}
                              exit={{ opacity: 0, height: 0 }}
                              className="overflow-hidden"
                            >
                              <div className="rounded-xl border border-cyan-300/85 bg-cyan-50/85 p-2.5 sm:p-3 space-y-2 min-w-0 max-w-full">
                                <div className="flex flex-wrap items-center justify-between gap-1.5">
                                  <label
                                    htmlFor={`tm-inline-note-${lead.id}`}
                                    className="inline-flex items-center gap-1.5 text-[11px] font-bold text-cyan-900"
                                  >
                                    <MessageSquarePlus className="h-3.5 w-3.5 shrink-0 text-[#0891B2]" />
                                    <span>Nota de Telemarketing (opcional · cómo viste al cliente)</span>
                                  </label>
                                  <span className="text-[10px] font-semibold text-cyan-700 tabular-nums">
                                    {noteDraft.length}/800
                                  </span>
                                </div>
                                <textarea
                                  id={`tm-inline-note-${lead.id}`}
                                  rows={2}
                                  maxLength={800}
                                  disabled={isSavingThisNote}
                                  value={noteDraft}
                                  onChange={(e) => {
                                    setNoteDrafts((prev) => ({
                                      ...prev,
                                      [lead.id]: e.target.value,
                                    }));
                                    setNoteErrorByLead((prev) => ({ ...prev, [lead.id]: null }));
                                  }}
                                  placeholder="Ej. Muy interesado, preguntó por financiamiento, prefiere que lo contacten por la tarde..."
                                  className="w-full rounded-lg border border-cyan-300/85 bg-white/90 px-3 py-2 text-base sm:text-xs text-[#082F40] placeholder:text-[#5B8394] focus:border-[#0891B2] focus:bg-white focus:ring-2 focus:ring-[#06B6D4]/20 focus:outline-none resize-none"
                                />
                                {inlineNoteError && (
                                  <p className="text-[11px] font-semibold text-rose-700">
                                    {inlineNoteError}
                                  </p>
                                )}
                                <div className="flex flex-wrap items-center justify-between gap-1.5">
                                  <span className="text-[10.5px] text-cyan-800">
                                    Visible para Vendedores, Distribuidores y Propietarios.
                                  </span>
                                  <div className="flex flex-wrap items-center gap-1.5 ml-auto">
                                    {existingTmNote && (
                                      <button
                                        type="button"
                                        disabled={isSavingThisNote}
                                        onClick={() => handleSaveInlineNote(lead, '')}
                                        className="min-h-[32px] rounded-lg border border-rose-300/80 bg-rose-50 hover:bg-rose-100 px-2.5 py-1 text-[11px] font-bold text-rose-800 transition-colors cursor-pointer disabled:opacity-50"
                                      >
                                        Borrar nota
                                      </button>
                                    )}
                                    <button
                                      type="button"
                                      disabled={isSavingThisNote}
                                      onClick={() => setOpenNoteLeadId(null)}
                                      className="min-h-[32px] rounded-lg border border-slate-300/80 bg-white/80 hover:bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 transition-colors cursor-pointer disabled:opacity-50"
                                    >
                                      Cancelar
                                    </button>
                                    <button
                                      type="button"
                                      disabled={isSavingThisNote}
                                      data-preserve-surface="true"
                                      onClick={() => handleSaveInlineNote(lead)}
                                      className="inline-flex min-h-[32px] items-center gap-1 rounded-lg bg-[#0891B2] hover:bg-[#0E7490] px-3 py-1 text-[11px] font-bold text-white shadow-2xs transition-colors cursor-pointer disabled:opacity-50"
                                    >
                                      <Check className="h-3.5 w-3.5 shrink-0" />
                                      <span>{isSavingThisNote ? 'Guardando...' : 'Guardar nota'}</span>
                                    </button>
                                  </div>
                                </div>
                              </div>
                            </motion.div>
                          )}
                        </AnimatePresence>

                        {/* Quick Inline Star Rating & Qualification Panel (100% Optional) */}
                        <AnimatePresence initial={false}>
                          {isRatingEditorOpen && (
                            <motion.div
                              initial={{ opacity: 0, height: 0 }}
                              animate={{ opacity: 1, height: 'auto' }}
                              exit={{ opacity: 0, height: 0 }}
                              className="overflow-hidden"
                            >
                              <div className="space-y-2 min-w-0 max-w-full">
                                <TelemarketingRatingAndQualSection
                                  rating={inlineRatingDraft}
                                  onChangeRating={setInlineRatingDraft}
                                  whoCooks={inlineWhoCooksDraft}
                                  onChangeWhoCooks={setInlineWhoCooksDraft}
                                  householdWorkStatus={inlineHouseholdWorkDraft}
                                  onChangeHouseholdWorkStatus={setInlineHouseholdWorkDraft}
                                  waterSource={inlineWaterSourceDraft}
                                  onChangeWaterSource={setInlineWaterSourceDraft}
                                  qualDrawerOpen={inlineQualDrawerOpen}
                                  onToggleQualDrawer={() =>
                                    setInlineQualDrawerOpen((prev) => !prev)
                                  }
                                  disabled={isSavingThisRating}
                                  compact
                                />
                                {inlineRatingError && (
                                  <p className="text-[11px] font-semibold text-rose-700 px-1">
                                    {inlineRatingError}
                                  </p>
                                )}
                                <div className="flex flex-wrap items-center justify-end gap-1.5">
                                  <button
                                    type="button"
                                    disabled={isSavingThisRating}
                                    onClick={() => setOpenRatingLeadId(null)}
                                    className="min-h-[32px] rounded-lg border border-slate-300/80 bg-white/80 hover:bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 transition-colors cursor-pointer disabled:opacity-50"
                                  >
                                    Cancelar
                                  </button>
                                  <button
                                    type="button"
                                    disabled={isSavingThisRating}
                                    data-preserve-surface="true"
                                    onClick={() => handleSaveInlineRating(lead)}
                                    className="inline-flex min-h-[32px] items-center gap-1 rounded-lg bg-gradient-to-r from-[#B45309] to-[#D97706] hover:brightness-105 px-3 py-1 text-[11px] font-bold text-white shadow-2xs transition-all cursor-pointer disabled:opacity-50"
                                  >
                                    <Check className="h-3.5 w-3.5 shrink-0" />
                                    <span>
                                      {isSavingThisRating ? 'Guardando...' : 'Guardar calificación'}
                                    </span>
                                  </button>
                                </div>
                              </div>
                            </motion.div>
                          )}
                        </AnimatePresence>

                        {/* Desktop Quick Contact Bar (sm:+ preserved intact + inline Nota TM + Calificar) */}
                        <div className="hidden sm:flex flex-wrap items-center gap-2 pt-1">
                          <a
                            href={cleanTel ? `tel:${cleanTel}` : undefined}
                            className="inline-flex min-h-[36px] items-center justify-center gap-1.5 rounded-lg border border-[#0891B2]/35 bg-[#CFFAFE]/60 px-3 py-1.5 text-xs font-bold text-[#0B4F6C] hover:bg-[#CFFAFE] transition-colors"
                          >
                            <Phone className="h-3.5 w-3.5 shrink-0 text-[#0891B2]" />
                            <span>Llamar</span>
                          </a>
                          {whatsappUrl && (
                            <a
                              href={whatsappUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex min-h-[36px] items-center justify-center gap-1.5 rounded-lg border border-emerald-300/80 bg-emerald-50/90 px-3 py-1.5 text-xs font-bold text-emerald-800 hover:bg-emerald-100 transition-colors"
                            >
                              <MessageCircle className="h-3.5 w-3.5 shrink-0" />
                              <span>WhatsApp</span>
                            </a>
                          )}
                          <LocationNavMenu
                            address={lead.address}
                            coords={lead.qualification?.addressCoords}
                            size="md"
                          />
                          <button
                            type="button"
                            disabled={Boolean(savingNoteId) || Boolean(submittingId)}
                            onClick={() => handleToggleInlineNote(lead)}
                            data-preserve-surface={isNoteEditorOpen ? 'true' : undefined}
                            className={`inline-flex min-h-[36px] items-center justify-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer disabled:opacity-50 ${
                              isNoteEditorOpen
                                ? 'border-cyan-400 bg-[#0891B2] text-white shadow-2xs'
                                : 'border-cyan-300/80 bg-cyan-50/85 text-cyan-900 hover:bg-sky-100'
                            }`}
                          >
                            <MessageSquarePlus className="h-3.5 w-3.5 shrink-0" />
                            <span>{existingTmNote ? 'Editar Nota TM' : 'Nota TM'}</span>
                          </button>
                          <button
                            type="button"
                            disabled={Boolean(savingRatingId) || Boolean(submittingId)}
                            onClick={() => handleToggleInlineRating(lead)}
                            data-preserve-surface={
                              isRatingEditorOpen || existingTmRating ? 'true' : undefined
                            }
                            className={`inline-flex min-h-[36px] items-center justify-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-bold transition-all cursor-pointer disabled:opacity-50 ${
                              isRatingEditorOpen || existingTmRating
                                ? 'border-[#F5D67B]/85 bg-gradient-to-r from-[#854D0E] via-[#B45309] to-[#D97706] text-white shadow-2xs'
                                : 'border-amber-300/85 bg-amber-50/85 text-amber-950 hover:bg-amber-100'
                            }`}
                          >
                            <Star
                              className={`h-3.5 w-3.5 shrink-0 ${
                                isRatingEditorOpen || existingTmRating
                                  ? 'fill-[#FDE68A] text-[#FDE68A]'
                                  : 'text-amber-600'
                              }`}
                            />
                            <span className="tabular-nums">
                              {existingTmRating ? `${existingTmRating}/5 · Calificar` : 'Calificar'}
                            </span>
                          </button>
                        </div>
                      </div>

                      {/* Mobile Compact 2-Row Action Bar (360px-safe, zero text squeeze) */}
                      <div className="flex flex-col sm:hidden gap-1.5 w-full pt-2 border-t border-[#0891B2]/18 min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                          {cleanTel && (
                            <a
                              href={`tel:${cleanTel}`}
                              aria-label={`Llamar a ${lead.name}`}
                              title={`Llamar: ${lead.phone}`}
                              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#0891B2]/35 bg-[#CFFAFE]/60 text-[#0B4F6C] hover:bg-[#CFFAFE] active:scale-95 transition-all"
                            >
                              <Phone className="h-3.5 w-3.5 text-[#0891B2]" />
                            </a>
                          )}
                          {whatsappUrl && (
                            <a
                              href={whatsappUrl}
                              target="_blank"
                              rel="noreferrer"
                              aria-label={`WhatsApp a ${lead.name}`}
                              title="Enviar WhatsApp"
                              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-emerald-300/80 bg-emerald-50/90 text-emerald-700 hover:bg-emerald-100 active:scale-95 transition-all"
                            >
                              <MessageCircle className="h-3.5 w-3.5" />
                            </a>
                          )}
                          <LocationNavMenu
                            address={lead.address}
                            coords={lead.qualification?.addressCoords}
                            size="sm"
                            className="!h-8 !w-8 !min-h-0 !p-0 !rounded-full [&>button]:!h-8 [&>button]:!w-8 [&>button]:!min-h-0 [&>button]:!p-0 [&>button]:!rounded-full [&_span]:hidden shrink-0"
                          />
                          <button
                            type="button"
                            disabled={Boolean(savingNoteId) || Boolean(submittingId)}
                            onClick={() => handleToggleInlineNote(lead)}
                            aria-label={existingTmNote ? `Editar nota TM de ${lead.name}` : `Agregar nota TM a ${lead.name}`}
                            title={existingTmNote ? 'Editar Nota TM' : 'Agregar Nota TM'}
                            data-preserve-surface={isNoteEditorOpen ? 'true' : undefined}
                            className={`inline-flex h-8 items-center justify-center gap-1 rounded-full border px-2.5 text-[11px] font-bold active:scale-95 transition-all cursor-pointer disabled:opacity-50 ${
                              isNoteEditorOpen
                                ? 'border-cyan-400 bg-[#0891B2] text-white'
                                : existingTmNote
                                  ? 'border-cyan-400/90 bg-cyan-100 text-cyan-900'
                                  : 'border-cyan-300/80 bg-cyan-50/85 text-cyan-800 hover:bg-sky-100'
                            }`}
                          >
                            <MessageSquarePlus className="h-3.5 w-3.5 shrink-0" />
                            <span>Nota</span>
                          </button>
                          <button
                            type="button"
                            disabled={Boolean(savingRatingId) || Boolean(submittingId)}
                            onClick={() => handleToggleInlineRating(lead)}
                            aria-label={`Calificar prospecto ${lead.name} (opcional)`}
                            title="Calificar prospecto (opcional)"
                            data-preserve-surface={
                              isRatingEditorOpen || existingTmRating ? 'true' : undefined
                            }
                            className={`inline-flex h-8 items-center justify-center gap-1 rounded-full border px-2.5 text-[11px] font-bold active:scale-95 transition-all cursor-pointer disabled:opacity-50 ${
                              isRatingEditorOpen || existingTmRating
                                ? 'border-[#F5D67B]/85 bg-gradient-to-r from-[#854D0E] via-[#B45309] to-[#D97706] text-white shadow-2xs'
                                : 'border-amber-300/85 bg-amber-50/85 text-amber-950 hover:bg-amber-100'
                            }`}
                          >
                            <Star
                              className={`h-3.5 w-3.5 shrink-0 ${
                                isRatingEditorOpen || existingTmRating
                                  ? 'fill-[#FDE68A] text-[#FDE68A]'
                                  : 'text-amber-600'
                              }`}
                            />
                            <span className="tabular-nums">
                              {existingTmRating ? `${existingTmRating}/5` : 'Calificar'}
                            </span>
                          </button>
                        </div>

                        <div className="grid grid-cols-2 gap-1.5 min-w-0">
                          <button
                            type="button"
                            disabled={Boolean(submittingId)}
                            data-preserve-surface="true"
                            onClick={() => handleOpenScheduleModal(lead)}
                            className="inline-flex min-h-[36px] flex-1 min-w-0 items-center justify-center gap-1 rounded-xl bg-emerald-600 hover:bg-emerald-700 px-2 py-1 text-[11px] font-bold text-white whitespace-nowrap shadow-sm transition-all cursor-pointer disabled:opacity-50"
                          >
                            <CalendarCheck2 className="h-3.5 w-3.5 shrink-0" />
                            <span className="truncate">
                              {isBusy ? '...' : 'Agendar cita'}
                            </span>
                          </button>

                          {isReposo ? (
                            <button
                              type="button"
                              disabled={Boolean(submittingId)}
                              onClick={() => handleOpenReposoModal(lead, 'not_scheduled')}
                              title="Registrar un nuevo intento de llamada / actualizar motivo de Reposo"
                              className="inline-flex min-h-[36px] flex-1 min-w-0 items-center justify-center gap-1 rounded-xl border border-orange-300/90 bg-orange-50/90 hover:bg-orange-100 px-2 py-1 text-[11px] font-bold text-orange-800 whitespace-nowrap transition-colors cursor-pointer disabled:opacity-50"
                            >
                              <PhoneCall className="h-3.5 w-3.5 shrink-0" />
                              <span className="truncate">En reposo</span>
                            </button>
                          ) : (
                            <button
                              type="button"
                              disabled={Boolean(submittingId)}
                              data-preserve-surface="true"
                              onClick={() => handleOpenReposoModal(lead, 'not_scheduled')}
                              className="inline-flex min-h-[36px] flex-1 min-w-0 items-center justify-center gap-1 rounded-xl border border-orange-400/90 bg-gradient-to-r from-orange-500/90 to-amber-600/90 hover:brightness-105 px-2 py-1 text-[11px] font-bold text-white whitespace-nowrap shadow-xs transition-all cursor-pointer disabled:opacity-50"
                            >
                              <PauseCircle className="h-3.5 w-3.5 shrink-0" />
                              <span className="truncate">{isBusy ? '...' : 'En reposo'}</span>
                            </button>
                          )}

                          <button
                            type="button"
                            disabled={Boolean(submittingId)}
                            onClick={() => handleOpenReposoModal(lead, 'not_interested')}
                            title="Marcar cliente como no interesado y enviar al apartado de decisión administrativa"
                            className="col-span-2 inline-flex min-h-[36px] w-full min-w-0 items-center justify-center gap-1.5 rounded-xl border border-rose-300/85 bg-rose-50/90 hover:bg-rose-100 px-2.5 py-1 text-[11px] font-bold text-rose-800 whitespace-nowrap transition-colors cursor-pointer disabled:opacity-50"
                          >
                            <UserX className="h-3.5 w-3.5 shrink-0 text-rose-600" />
                            <span className="truncate">{isBusy ? '...' : 'No interesado'}</span>
                          </button>
                        </div>
                      </div>

                      {/* Desktop Three Telemarketing Disposition Buttons */}
                      <div className="hidden sm:grid sm:grid-cols-3 lg:flex lg:flex-col items-stretch gap-2 w-full lg:w-[215px] shrink-0 pt-2.5 lg:pt-0 border-t lg:border-t-0 border-[#0891B2]/18">
                        <button
                          type="button"
                          disabled={Boolean(submittingId)}
                          data-preserve-surface="true"
                          onClick={() => handleOpenScheduleModal(lead)}
                          className="inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 px-4 py-2 text-xs font-bold text-white text-center leading-snug shadow-sm transition-all cursor-pointer disabled:opacity-50"
                        >
                          <CalendarCheck2 className="h-4 w-4 shrink-0" />
                          <span>{isBusy ? 'Guardando...' : 'Agendar Cita'}</span>
                        </button>

                        {isReposo ? (
                          <button
                            type="button"
                            disabled={Boolean(submittingId)}
                            onClick={() => handleOpenReposoModal(lead, 'not_scheduled')}
                            title="Registrar un nuevo intento de llamada / actualizar motivo de Reposo"
                            className="inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-xl border border-orange-300/90 bg-orange-50/90 hover:bg-orange-100 px-3.5 py-2 text-xs font-bold text-orange-800 text-center leading-snug transition-colors cursor-pointer disabled:opacity-50"
                          >
                            <PhoneCall className="h-3.5 w-3.5 shrink-0" />
                            <span>En Reposo · Nuevo intento</span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            disabled={Boolean(submittingId)}
                            data-preserve-surface="true"
                            onClick={() => handleOpenReposoModal(lead, 'not_scheduled')}
                            className="inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-xl border border-orange-400/90 bg-gradient-to-r from-orange-500/90 to-amber-600/90 hover:brightness-105 px-4 py-2 text-xs font-bold text-white text-center leading-snug shadow-xs transition-all cursor-pointer disabled:opacity-50"
                          >
                            <PauseCircle className="h-4 w-4 shrink-0" />
                            <span>{isBusy ? 'Guardando...' : 'Ya llamó · Reposo'}</span>
                          </button>
                        )}

                        <button
                          type="button"
                          disabled={Boolean(submittingId)}
                          onClick={() => handleOpenReposoModal(lead, 'not_interested')}
                          title="Marcar cliente como no interesado y enviar al apartado de decisión administrativa"
                          className="inline-flex min-h-[42px] w-full items-center justify-center gap-1.5 rounded-xl border border-rose-300/85 bg-rose-50/90 hover:bg-rose-100 px-3.5 py-2 text-xs font-bold text-rose-800 text-center leading-snug transition-colors cursor-pointer disabled:opacity-50"
                        >
                          <UserX className="h-4 w-4 shrink-0 text-rose-600" />
                          <span>{isBusy ? 'Guardando...' : 'No interesado'}</span>
                        </button>
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          )}
        </div>
      </GlassSpotlightCard>

      {/* 2-Step "Agendar Cita" Modal (Step 1: Custom Calendar + Slot, Step 2: "¿Estás seguro?") */}
      <AnimatePresence>
        {scheduleModal && (
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="telemarketing-schedule-title"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#062331]/65 backdrop-blur-sm p-3 sm:p-4 overflow-y-auto overscroll-contain"
            onClick={handleCloseScheduleModal}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96 }}
              onClick={(e) => e.stopPropagation()}
              className="dsb-glass-strong w-full max-w-[calc(100vw-1.5rem)] sm:max-w-lg max-h-[90dvh] overflow-y-auto overscroll-contain rounded-[24px] sm:rounded-[26px] border border-[#0891B2]/35 p-4 sm:p-6 shadow-2xl space-y-4"
            >
              {/* Modal Header */}
              <div className="flex items-start justify-between gap-2.5 sm:gap-3">
                <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
                  <div
                    data-preserve-surface="true"
                    className="flex h-10 w-10 sm:h-11 sm:w-11 shrink-0 items-center justify-center rounded-xl sm:rounded-2xl bg-emerald-600 text-white shadow-sm"
                  >
                    <CalendarCheck2 className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#0891B2] block">
                      {scheduleModal.step === 'pick'
                        ? 'Paso 1 de 2 · Fecha, Franja, Prioridad y Nota'
                        : 'Paso 2 de 2 · Confirmación Final'}
                    </span>
                    <h3
                      id="telemarketing-schedule-title"
                      className="font-serif text-base sm:text-xl font-bold text-[#082F40] leading-snug"
                    >
                      {scheduleModal.step === 'pick'
                        ? `Agendar cita · ${scheduleModal.lead.name}`
                        : '¿Estás seguro de agendar esta cita?'}
                    </h3>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={Boolean(submittingId)}
                  onClick={handleCloseScheduleModal}
                  aria-label="Cerrar ventana"
                  className="flex min-h-[42px] min-w-[42px] shrink-0 items-center justify-center rounded-full text-[#3C6C80] hover:bg-[#CFFAFE]/60 cursor-pointer"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              {scheduleModal.step === 'pick' ? (
                <>
                  <CustomAppointmentCalendar
                    mode="schedule"
                    userRole="telemarketing"
                    selectedDate={selectedDate}
                    onSelectDate={(d) => {
                      setSelectedDate(d);
                      setModalError(null);
                    }}
                    selectedSlot={selectedSlot}
                    onSelectSlot={(s) => {
                      setSelectedSlot(s);
                      setModalError(null);
                    }}
                    selectedTime={selectedTime}
                    onSelectTime={(t) => {
                      setSelectedTime(t);
                      setModalError(null);
                    }}
                    preferredSlot={scheduleModal.lead.qualification?.preferredTimeSlot ?? null}
                    title="Elige el día, franja y hora de la cita"
                  />

                  {/* MANDATORY Priority Level (1 or 2) Selector */}
                  <div className="space-y-2 pt-1">
                    <div className="flex flex-wrap items-center justify-between gap-1.5">
                      <span className="text-xs font-bold text-[#082F40]">
                        Nivel de Prioridad *
                      </span>
                      <span
                        className={`text-[10.5px] font-bold ${
                          selectedPriority === 1 || selectedPriority === 2
                            ? 'text-emerald-700'
                            : 'text-rose-700'
                        }`}
                      >
                        {selectedPriority === 1
                          ? 'Nivel 1 · Prioridad Alta seleccionado'
                          : selectedPriority === 2
                            ? 'Nivel 2 · Prioridad Estándar seleccionado'
                            : 'Obligatorio antes de transferir'}
                      </span>
                    </div>

                    <div
                      role="radiogroup"
                      aria-label="Nivel de Prioridad obligatorio"
                      className="grid grid-cols-1 sm:grid-cols-2 gap-2"
                    >
                      <button
                        type="button"
                        role="radio"
                        aria-checked={selectedPriority === 1}
                        data-preserve-surface={selectedPriority === 1 ? 'true' : undefined}
                        onClick={() => {
                          setSelectedPriority(1);
                          setModalError(null);
                        }}
                        className={`flex items-start gap-2.5 rounded-2xl border p-3 text-left transition-all cursor-pointer touch-manipulation select-none active:scale-[0.99] focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-400/60 min-w-0 ${
                          selectedPriority === 1
                            ? 'border-amber-300/85 bg-gradient-to-br from-[#8B0018] via-[#B91C1C] to-[#D97706] text-white shadow-[0_8px_22px_-8px_rgba(185,28,28,0.55)] ring-2 ring-amber-400/50'
                            : 'border-[#E6D5BF] bg-white/80 hover:bg-amber-50 text-[#1F1714]'
                        }`}
                      >
                        <span
                          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border ${
                            selectedPriority === 1
                              ? 'border-white/30 bg-white/15 text-white'
                              : 'border-rose-200 bg-rose-50 text-rose-700'
                          }`}
                        >
                          <Flame className="h-4 w-4" />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block text-xs font-bold leading-snug">
                            Nivel 1
                          </span>
                          <span
                            className={`block text-[11px] leading-snug mt-0.5 ${
                              selectedPriority === 1 ? 'text-white/90' : 'text-[#594133]'
                            }`}
                          >
                            Prioridad Alta (Caliente / Muy interesado)
                          </span>
                        </span>
                      </button>

                      <button
                        type="button"
                        role="radio"
                        aria-checked={selectedPriority === 2}
                        data-preserve-surface={selectedPriority === 2 ? 'true' : undefined}
                        onClick={() => {
                          setSelectedPriority(2);
                          setModalError(null);
                        }}
                        className={`flex items-start gap-2.5 rounded-2xl border p-3 text-left transition-all cursor-pointer touch-manipulation select-none active:scale-[0.99] focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/60 min-w-0 ${
                          selectedPriority === 2
                            ? 'border-sky-300/85 bg-gradient-to-br from-[#0369A1] via-[#0891B2] to-[#0D9488] text-white shadow-[0_8px_22px_-8px_rgba(8,145,178,0.5)] ring-2 ring-cyan-400/50'
                            : 'border-[#0891B2]/35 bg-white/80 hover:bg-sky-50/75 text-[#082F40]'
                        }`}
                      >
                        <span
                          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border ${
                            selectedPriority === 2
                              ? 'border-white/30 bg-white/15 text-white'
                              : 'border-sky-200 bg-sky-50 text-sky-700'
                          }`}
                        >
                          <Flag className="h-4 w-4" />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block text-xs font-bold leading-snug">
                            Nivel 2
                          </span>
                          <span
                            className={`block text-[11px] leading-snug mt-0.5 ${
                              selectedPriority === 2 ? 'text-white/90' : 'text-[#3C6C80]'
                            }`}
                          >
                            Prioridad Estándar (Seguimiento normal)
                          </span>
                        </span>
                      </button>
                    </div>

                    {selectedPriority !== 1 && selectedPriority !== 2 && (
                      <p className="text-[11px] font-medium text-amber-800 bg-amber-50/85 border border-amber-200/80 rounded-xl px-3 py-1.5 leading-snug">
                        Selecciona <strong>Nivel 1</strong> o <strong>Nivel 2</strong> para habilitar la confirmación y transferir el prospecto.
                      </p>
                    )}
                  </div>

                  {/* Optional Telemarketing Observation Note */}
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center justify-between gap-1.5">
                      <label
                        htmlFor="telemarketing-schedule-note"
                        className="block text-xs font-bold text-[#082F40]"
                      >
                        Nota de Telemarketing (opcional · cómo viste al cliente)
                      </label>
                      <span className="text-[10px] font-semibold text-[#5B8394] tabular-nums">
                        {scheduleTmNote.length}/800
                      </span>
                    </div>
                    <textarea
                      id="telemarketing-schedule-note"
                      rows={2}
                      maxLength={800}
                      disabled={Boolean(submittingId)}
                      value={scheduleTmNote}
                      onChange={(e) => setScheduleTmNote(e.target.value)}
                      placeholder="Ej. Muy receptivo, cocina con su pareja, confirmó que estará en casa a la hora acordada..."
                      className="w-full rounded-xl border border-[#0891B2]/30 bg-white/90 px-3.5 py-2 text-base sm:text-xs text-[#082F40] placeholder:text-[#5B8394] focus:border-[#0891B2] focus:bg-white focus:ring-2 focus:ring-[#06B6D4]/20 focus:outline-none resize-none transition-all"
                    />
                  </div>

                  {/* OPTIONAL Star Rating (1-5 ★) + Collapsible Quick-Qualification Drawer */}
                  <TelemarketingRatingAndQualSection
                    rating={scheduleRating}
                    onChangeRating={setScheduleRating}
                    whoCooks={scheduleWhoCooks}
                    onChangeWhoCooks={setScheduleWhoCooks}
                    householdWorkStatus={scheduleHouseholdWork}
                    onChangeHouseholdWorkStatus={setScheduleHouseholdWork}
                    waterSource={scheduleWaterSource}
                    onChangeWaterSource={setScheduleWaterSource}
                    qualDrawerOpen={scheduleQualDrawerOpen}
                    onToggleQualDrawer={() => setScheduleQualDrawerOpen((prev) => !prev)}
                    disabled={Boolean(submittingId)}
                  />

                  {modalError && (
                    <div className="flex items-start gap-2 rounded-xl border border-rose-300 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-800">
                      <AlertTriangle className="h-4 w-4 shrink-0 text-rose-600 mt-0.5" />
                      <span>{modalError}</span>
                    </div>
                  )}

                  <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2 pt-1">
                    <button
                      type="button"
                      disabled={Boolean(submittingId)}
                      onClick={handleCloseScheduleModal}
                      className="min-h-[44px] w-full sm:w-auto rounded-full border border-[#0891B2]/30 bg-white/75 px-4 py-2 text-xs font-semibold text-[#0B4F6C] hover:bg-[#CFFAFE]/50 cursor-pointer"
                    >
                      Cancelar
                    </button>
                    <button
                      type="button"
                      disabled={
                        !selectedDate ||
                        !selectedSlot ||
                        (selectedPriority !== 1 && selectedPriority !== 2)
                      }
                      data-preserve-surface="true"
                      onClick={handleContinueToConfirm}
                      className="min-h-[44px] w-full sm:w-auto inline-flex items-center justify-center gap-1.5 rounded-full bg-emerald-600 hover:bg-emerald-700 px-5 py-2 text-xs font-bold text-white shadow cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
                    >
                      <span>Continuar a confirmación</span>
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  </div>
                </>
              ) : (
                <>
                  {/* Step 2 Summary Card */}
                  <div className="rounded-2xl border border-emerald-400/40 bg-emerald-500/8 p-4 space-y-2.5 text-xs">
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-[#3C6C80] shrink-0">Cliente:</span>
                      <strong className="text-[#082F40] text-right min-w-0 break-words">
                        {scheduleModal.lead.name}
                      </strong>
                    </div>
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-[#3C6C80] shrink-0">Teléfono:</span>
                      <span className="font-mono font-bold text-[#082F40] text-right">
                        {scheduleModal.lead.phone}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2 pt-1 border-t border-emerald-400/25">
                      <span className="text-[#3C6C80] shrink-0 inline-flex items-center gap-1">
                        <Calendar className="h-3.5 w-3.5 text-emerald-600" />
                        Día de la cita:
                      </span>
                      <strong className="text-emerald-700 text-right font-bold">
                        {formatAppointmentDate(selectedDate)}
                      </strong>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[#3C6C80] shrink-0">Franja horaria:</span>
                      {selectedSlot && (
                        <span
                          data-preserve-surface="true"
                          className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                            selectedSlot === 'manana'
                              ? 'bg-amber-500/90 text-white'
                              : selectedSlot === 'tarde'
                                ? 'bg-orange-500/90 text-white'
                                : 'bg-indigo-600/90 text-white'
                          }`}
                        >
                          <SlotIcon slot={selectedSlot} className="h-3.5 w-3.5 shrink-0" />
                          <span>
                            {selectedSlotMeta
                              ? `${selectedSlotMeta.label} (${selectedSlotMeta.range})`
                              : formatTimeSlot(selectedSlot)}
                          </span>
                        </span>
                      )}
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[#3C6C80] shrink-0 inline-flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5 text-emerald-600" />
                        Hora específica:
                      </span>
                      {selectedTime ? (
                        <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/50 bg-emerald-500/15 px-2.5 py-0.5 font-mono text-[11px] font-bold text-emerald-800 tabular-nums">
                          <Clock className="h-3 w-3 shrink-0 text-emerald-600" />
                          <span>{formatAppointmentTime(selectedTime)}</span>
                        </span>
                      ) : (
                        <span className="text-[11px] font-medium text-[#5B8394]">
                          Sin hora exacta (franja abierta)
                        </span>
                      )}
                    </div>
                    <div className="flex items-center justify-between gap-2 pt-1 border-t border-emerald-400/25">
                      <span className="text-[#3C6C80] shrink-0">Nivel de Prioridad:</span>
                      {selectedPriority === 1 ? (
                        <span
                          data-preserve-surface="true"
                          className="inline-flex items-center gap-1 rounded-full border border-amber-300/80 bg-gradient-to-r from-[#8B0018] via-[#C2410C] to-[#D97706] px-2.5 py-0.5 text-[11px] font-bold text-white shadow-2xs"
                        >
                          <Flame className="h-3.5 w-3.5 shrink-0" />
                          <span>Nivel 1 · Prioridad Alta</span>
                        </span>
                      ) : selectedPriority === 2 ? (
                        <span
                          data-preserve-surface="true"
                          className="inline-flex items-center gap-1 rounded-full border border-sky-300/80 bg-gradient-to-r from-[#0369A1] via-[#0891B2] to-[#0D9488] px-2.5 py-0.5 text-[11px] font-bold text-white shadow-2xs"
                        >
                          <Flag className="h-3.5 w-3.5 shrink-0" />
                          <span>Nivel 2 · Estándar</span>
                        </span>
                      ) : null}
                    </div>
                    {scheduleRating && (
                      <div className="flex items-center justify-between gap-2 pt-1 border-t border-emerald-400/25">
                        <span className="text-[#3C6C80] shrink-0">Calificación TM:</span>
                        <span
                          data-preserve-surface="true"
                          className="inline-flex items-center gap-1 rounded-full border border-[#F5D67B]/85 bg-gradient-to-r from-[#854D0E] via-[#B45309] to-[#D97706] px-2.5 py-0.5 text-[11px] font-bold text-white shadow-2xs tabular-nums"
                        >
                          <Star className="h-3.5 w-3.5 shrink-0 fill-[#FDE68A] text-[#FDE68A]" />
                          <span>
                            {scheduleRating}/5 · {TELEMARKETING_RATING_LABELS[scheduleRating]}
                          </span>
                        </span>
                      </div>
                    )}
                    {(scheduleWhoCooks || scheduleHouseholdWork || scheduleWaterSource) && (
                      <div className="pt-1 border-t border-emerald-400/25 space-y-1">
                        <span className="block text-[#3C6C80] font-semibold">
                          Cualificación registrada:
                        </span>
                        <div className="flex flex-wrap gap-1.5">
                          {scheduleWhoCooks && (
                            <span className="inline-flex items-center gap-1 rounded-md border border-[#EAD9C2] bg-white/85 px-2 py-0.5 text-[11px] font-semibold text-[#4E382B]">
                              <ChefHat className="h-3 w-3 shrink-0 text-[#9E4725]" />
                              <span>
                                Cocina:{' '}
                                {TM_WHO_COOKS_OPTIONS.find((o) => o.value === scheduleWhoCooks)
                                  ?.label ?? scheduleWhoCooks}
                              </span>
                            </span>
                          )}
                          {scheduleHouseholdWork && (
                            <span className="inline-flex items-center gap-1 rounded-md border border-[#EAD9C2] bg-white/85 px-2 py-0.5 text-[11px] font-semibold text-[#4E382B]">
                              <Briefcase className="h-3 w-3 shrink-0 text-[#9E4725]" />
                              <span>
                                {TM_HOUSEHOLD_WORK_OPTIONS.find(
                                  (o) => o.value === scheduleHouseholdWork
                                )?.label ?? scheduleHouseholdWork}
                              </span>
                            </span>
                          )}
                          {scheduleWaterSource && (
                            <span className="inline-flex items-center gap-1 rounded-md border border-[#EAD9C2] bg-white/85 px-2 py-0.5 text-[11px] font-semibold text-[#4E382B]">
                              <Droplets className="h-3 w-3 shrink-0 text-[#0891B2]" />
                              <span>
                                {scheduleWaterSource === 'compran'
                                  ? 'Compran agua'
                                  : 'Llave / grifo / sink / plumilla'}
                              </span>
                            </span>
                          )}
                        </div>
                      </div>
                    )}
                    {scheduleTmNote.trim() && (
                      <div className="pt-1 border-t border-emerald-400/25 space-y-1">
                        <span className="block text-[#3C6C80] font-semibold">
                          Nota de Telemarketing:
                        </span>
                        <p className="rounded-lg border border-cyan-300/80 bg-cyan-50/85 px-2.5 py-1.5 text-[11.5px] font-medium text-cyan-950 break-words whitespace-pre-wrap leading-relaxed">
                          “{scheduleTmNote.trim()}”
                        </p>
                      </div>
                    )}
                    <div className="flex items-start justify-between gap-2 pt-1 border-t border-emerald-400/25">
                      <span className="text-[#3C6C80] shrink-0">Vendedor destino:</span>
                      <strong className="text-[#082F40] text-right min-w-0 break-words">
                        {scheduleAttr?.sellerName || scheduleAttr?.code || 'Equipo Directo'}
                        {scheduleAttr?.sellerName && scheduleAttr?.code
                          ? ` (${scheduleAttr.code})`
                          : ''}
                      </strong>
                    </div>
                  </div>

                  <p className="text-xs text-[#2A596D] leading-relaxed">
                    Al confirmar, este prospecto <strong>desaparecerá de tu panel de Telemarketing</strong>{' '}
                    y aparecerá inmediatamente en el panel del Vendedor con la fecha y franja
                    seleccionadas.
                  </p>

                  {modalError && (
                    <div className="flex items-start gap-2 rounded-xl border border-rose-300 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-800">
                      <AlertTriangle className="h-4 w-4 shrink-0 text-rose-600 mt-0.5" />
                      <span>{modalError}</span>
                    </div>
                  )}

                  <div className="flex flex-col-reverse sm:flex-row sm:justify-between gap-2 pt-1">
                    <button
                      type="button"
                      disabled={Boolean(submittingId)}
                      onClick={() =>
                        setScheduleModal((prev) => (prev ? { ...prev, step: 'pick' } : null))
                      }
                      className="min-h-[44px] w-full sm:w-auto inline-flex items-center justify-center gap-1.5 rounded-full border border-[#0891B2]/30 bg-white/75 px-4 py-2 text-xs font-semibold text-[#0B4F6C] hover:bg-[#CFFAFE]/50 cursor-pointer"
                    >
                      <ArrowLeft className="h-3.5 w-3.5" />
                      <span>Cambiar fecha / horario</span>
                    </button>
                    <button
                      type="button"
                      disabled={
                        Boolean(submittingId) ||
                        (selectedPriority !== 1 && selectedPriority !== 2)
                      }
                      data-preserve-surface="true"
                      onClick={handleConfirmSchedule}
                      className="min-h-[44px] w-full sm:w-auto inline-flex items-center justify-center gap-1.5 rounded-full bg-emerald-600 hover:bg-emerald-700 px-5 py-2 text-xs font-bold text-white shadow cursor-pointer disabled:opacity-60"
                    >
                      <Check className="h-4 w-4" />
                      <span>{submittingId ? 'Agendando...' : 'Sí, agendar cita'}</span>
                    </button>
                  </div>
                </>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Mandatory "Reposo / Cliente no interesado" Modal (portaled to .dsb-theme-root) */}
      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {reposoModal && (() => {
              const isNotInterestedMode = reposoModalMode === 'not_interested';
              const activeReasonDraft = isNotInterestedMode
                ? notInterestedReasonDraft
                : reposoReasonDraft;
              const activeQuickChips = isNotInterestedMode
                ? NOT_INTERESTED_QUICK_CHIPS
                : REPOSO_QUICK_CHIPS;
              return (
              <motion.div
                role="dialog"
                aria-modal="true"
                aria-labelledby="telemarketing-reposo-title"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="fixed inset-0 z-[9500] flex items-center justify-center bg-black/55 backdrop-blur-sm p-3 sm:p-4 overflow-y-auto overscroll-contain"
                onClick={handleCloseReposoModal}
              >
                <motion.form
                  initial={{ opacity: 0, scale: 0.94, y: 12 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.96, y: 8 }}
                  transition={{ type: 'spring', stiffness: 360, damping: 30 }}
                  onClick={(e) => e.stopPropagation()}
                  onSubmit={handleConfirmReposo}
                  className={`dsb-glass-strong relative w-full max-w-[calc(100vw-1.5rem)] sm:max-w-lg max-h-[90dvh] overflow-y-auto overscroll-contain rounded-[24px] sm:rounded-[26px] border p-4 sm:p-6 shadow-2xl space-y-4 ${
                    isNotInterestedMode ? 'border-rose-400/60' : 'border-orange-400/55'
                  }`}
                >
                  {/* Top dynamic accent strip */}
                  <div
                    aria-hidden="true"
                    data-preserve-surface="true"
                    className={`pointer-events-none -mx-4 -mt-4 sm:-mx-6 sm:-mt-6 mb-1 h-1.5 ${
                      isNotInterestedMode
                        ? 'bg-gradient-to-r from-rose-600 via-red-500 to-rose-700'
                        : 'bg-gradient-to-r from-orange-500 via-amber-400 to-orange-600'
                    }`}
                  />

                  {/* Modal Header */}
                  <div className="flex items-start justify-between gap-2.5 sm:gap-3">
                    <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
                      <div
                        data-preserve-surface="true"
                        className={`flex h-10 w-10 sm:h-11 sm:w-11 shrink-0 items-center justify-center rounded-xl sm:rounded-2xl text-white shadow-sm ${
                          isNotInterestedMode
                            ? 'bg-gradient-to-br from-rose-600 to-red-700'
                            : 'bg-gradient-to-br from-orange-500 to-amber-600'
                        }`}
                      >
                        {isNotInterestedMode ? (
                          <UserX className="h-5 w-5" />
                        ) : (
                          <PauseCircle className="h-5 w-5" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <span
                          className={`text-[10px] font-bold uppercase tracking-wider block ${
                            isNotInterestedMode ? 'text-rose-700' : 'text-orange-600'
                          }`}
                        >
                          {isNotInterestedMode
                            ? 'Descarte de Telemarketing · Revisión Administrativa'
                            : 'Nota Obligatoria · Seguimiento Telemarketing'}
                        </span>
                        <h3
                          id="telemarketing-reposo-title"
                          className="font-serif text-base sm:text-xl font-bold text-[#1F1714] leading-snug"
                        >
                          {isNotInterestedMode ? 'Cliente no interesado' : 'Colocar en Reposo'}
                        </h3>
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={Boolean(submittingId)}
                      onClick={handleCloseReposoModal}
                      aria-label="Cerrar ventana"
                      className={`flex min-h-[42px] min-w-[42px] shrink-0 items-center justify-center rounded-full text-slate-500 cursor-pointer ${
                        isNotInterestedMode ? 'hover:bg-rose-50' : 'hover:bg-orange-50'
                      }`}
                    >
                      <X className="h-5 w-5" />
                    </button>
                  </div>

                  {/* 2-Option Segmented Switch: Dejar en Reposo vs Cliente no interesado */}
                  <div
                    role="tablist"
                    aria-label="Tipo de resultado de llamada"
                    data-dsb-segmented="active"
                    className="grid grid-cols-2 gap-1.5 rounded-2xl border border-slate-200 bg-slate-100 p-1"
                  >
                    <button
                      type="button"
                      role="tab"
                      aria-selected={!isNotInterestedMode}
                      disabled={Boolean(submittingId)}
                      data-preserve-surface={!isNotInterestedMode ? 'true' : undefined}
                      onClick={() => {
                        setReposoModalMode('not_scheduled');
                        setReposoModalError(null);
                      }}
                      className={`inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-xl px-2.5 py-1.5 text-[11.5px] sm:text-xs font-bold transition-all cursor-pointer disabled:opacity-50 ${
                        !isNotInterestedMode
                          ? 'bg-gradient-to-r from-orange-500 to-amber-600 text-white shadow-xs'
                          : 'text-slate-700 hover:bg-white/80'
                      }`}
                    >
                      <PauseCircle className="h-3.5 w-3.5 shrink-0" />
                      <span className="truncate">Dejar en Reposo</span>
                    </button>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={isNotInterestedMode}
                      disabled={Boolean(submittingId)}
                      data-preserve-surface={isNotInterestedMode ? 'true' : undefined}
                      onClick={() => {
                        setReposoModalMode('not_interested');
                        setReposoModalError(null);
                      }}
                      className={`inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-xl px-2.5 py-1.5 text-[11.5px] sm:text-xs font-bold transition-all cursor-pointer disabled:opacity-50 ${
                        isNotInterestedMode
                          ? 'bg-gradient-to-r from-rose-600 to-red-700 text-white shadow-xs'
                          : 'text-slate-700 hover:bg-white/80'
                      }`}
                    >
                      <UserX className="h-3.5 w-3.5 shrink-0" />
                      <span className="truncate">Cliente no interesado</span>
                    </button>
                  </div>

                  {/* Prospect Summary */}
                  <div
                    className={`rounded-2xl border px-3.5 py-2.5 text-xs space-y-1 ${
                      isNotInterestedMode
                        ? 'border-rose-300/70 bg-rose-50/80'
                        : 'border-orange-300/65 bg-orange-50/75'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span
                        className={`shrink-0 ${
                          isNotInterestedMode ? 'text-rose-800' : 'text-orange-800'
                        }`}
                      >
                        Prospecto:
                      </span>
                      <strong className="text-[#1F1714] text-right min-w-0 break-words">
                        {reposoModal.name}
                      </strong>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`shrink-0 ${
                          isNotInterestedMode ? 'text-rose-800' : 'text-orange-800'
                        }`}
                      >
                        Teléfono:
                      </span>
                      <span className="font-mono font-bold text-[#1F1714]">
                        {reposoModal.phone || 'Sin teléfono'}
                      </span>
                    </div>
                    {reposoModal.claimCode && (
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`shrink-0 ${
                            isNotInterestedMode ? 'text-rose-800' : 'text-orange-800'
                          }`}
                        >
                          Orden:
                        </span>
                        <span
                          className={`font-mono font-bold ${
                            isNotInterestedMode ? 'text-rose-800' : 'text-orange-800'
                          }`}
                        >
                          {reposoModal.claimCode}
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Clear Notice when marking Cliente no interesado */}
                  {isNotInterestedMode && (
                    <div className="flex items-start gap-2 rounded-xl border border-rose-300/80 bg-rose-50/90 px-3 py-2.5 text-[11.5px] font-semibold text-rose-900 leading-relaxed">
                      <AlertTriangle className="h-4 w-4 shrink-0 text-rose-600 mt-0.5" />
                      <span>
                        Este prospecto saldrá de tu panel y pasará al apartado de{' '}
                        <strong>No Interesados</strong> para que Distribuidor, Propietario o AI
                        Manager decidan qué hacer con él.
                      </span>
                    </div>
                  )}

                  {/* Quick Helper Chips for Mobile Speed */}
                  <div className="space-y-1.5">
                    <span className="block text-[11px] font-bold text-[#594133]">
                      Respuestas rápidas (toca para agregar):
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {activeQuickChips.map((chip) => {
                        const alreadyIncluded = activeReasonDraft
                          .toLowerCase()
                          .includes(chip.toLowerCase());
                        return (
                          <button
                            key={chip}
                            type="button"
                            disabled={Boolean(submittingId)}
                            onClick={() => handleApplyReposoQuickChip(chip)}
                            data-preserve-surface={alreadyIncluded ? 'true' : undefined}
                            className={`min-h-[34px] rounded-full border px-3 py-1 text-xs font-semibold transition-all cursor-pointer ${
                              alreadyIncluded
                                ? isNotInterestedMode
                                  ? 'border-rose-400 bg-gradient-to-r from-rose-600 to-red-700 text-white shadow-2xs'
                                  : 'border-orange-400 bg-gradient-to-r from-orange-500 to-amber-600 text-white shadow-2xs'
                                : isNotInterestedMode
                                  ? 'border-rose-300/80 bg-rose-50/85 text-rose-900 hover:bg-rose-100'
                                  : 'border-orange-300/80 bg-orange-50/85 text-orange-900 hover:bg-orange-100'
                            }`}
                          >
                            + {chip}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Mandatory Textarea */}
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center justify-between gap-1.5">
                      <label
                        htmlFor="telemarketing-reposo-reason"
                        className="block text-xs font-bold text-[#1F1714]"
                      >
                        {isNotInterestedMode ? 'Motivo de No Interesado *' : 'Motivo de Reposo *'}
                      </label>
                      <span
                        className={`text-[10.5px] font-semibold tabular-nums ${
                          activeReasonDraft.trim().length >= 3
                            ? 'text-emerald-700'
                            : isNotInterestedMode
                              ? 'text-rose-700'
                              : 'text-orange-700'
                        }`}
                      >
                        {activeReasonDraft.trim().length >= 3
                          ? `${activeReasonDraft.trim().length} caracteres · Listo`
                          : `Mínimo 3 caracteres (${activeReasonDraft.trim().length}/3)`}
                      </span>
                    </div>
                    <textarea
                      id="telemarketing-reposo-reason"
                      rows={3}
                      autoFocus
                      required
                      maxLength={500}
                      disabled={Boolean(submittingId)}
                      value={activeReasonDraft}
                      onChange={(e) => {
                        if (isNotInterestedMode) {
                          setNotInterestedReasonDraft(e.target.value);
                        } else {
                          setReposoReasonDraft(e.target.value);
                        }
                        setReposoModalError(null);
                      }}
                      placeholder={
                        isNotInterestedMode
                          ? 'Ej. Indicó que no desea demostración y pidió no volver a ser contactado...'
                          : 'Ej. No contestó tras 2 intentos, pidió llamar el viernes en la tarde...'
                      }
                      className={`w-full rounded-xl border bg-white/90 px-3.5 py-2.5 text-base sm:text-sm text-[#1F1714] placeholder:text-[#8A7162] focus:bg-white focus:ring-4 focus:outline-none resize-none transition-all ${
                        isNotInterestedMode
                          ? 'border-rose-300/85 focus:border-rose-500 focus:ring-rose-400/20'
                          : 'border-orange-300/85 focus:border-orange-500 focus:ring-orange-400/20'
                      }`}
                    />
                    <p className="text-[11px] text-[#6E5341] leading-relaxed">
                      {isNotInterestedMode
                        ? 'Este motivo quedará visible en el apartado de Clientes No Interesados para que Distribuidor, Propietario o AI Manager decidan si reactivar, agendar o eliminar.'
                        : 'Este motivo quedará guardado en la tarjeta del prospecto y en el historial operativo para que todo el equipo sepa qué ocurrió en la llamada.'}
                    </p>
                  </div>

                  {/* Clearly Separate Optional Telemarketing Note */}
                  <div className="rounded-2xl border border-cyan-300/80 bg-cyan-50/80 p-3 space-y-1.5">
                    <div className="flex flex-wrap items-center justify-between gap-1.5">
                      <label
                        htmlFor="telemarketing-reposo-tm-note"
                        className="inline-flex items-center gap-1.5 text-xs font-bold text-cyan-900"
                      >
                        <MessageSquarePlus className="h-3.5 w-3.5 shrink-0 text-[#0891B2]" />
                        <span>Nota de Telemarketing (opcional · cómo viste al cliente)</span>
                      </label>
                      <span className="text-[10px] font-semibold text-cyan-700 tabular-nums">
                        {reposoTmNoteDraft.length}/800
                      </span>
                    </div>
                    <textarea
                      id="telemarketing-reposo-tm-note"
                      rows={2}
                      maxLength={800}
                      disabled={Boolean(submittingId)}
                      value={reposoTmNoteDraft}
                      onChange={(e) => setReposoTmNoteDraft(e.target.value)}
                      placeholder={
                        isNotInterestedMode
                          ? 'Opcional · Ej. Fue amable pero dijo que ya cuenta con ollas de acero quirúrgico...'
                          : 'Opcional · Ej. Se escuchó interesado pero iba manejando, conviene llamar después de las 5pm...'
                      }
                      className="w-full rounded-xl border border-cyan-300/85 bg-white/90 px-3 py-2 text-base sm:text-xs text-[#082F40] placeholder:text-[#5B8394] focus:border-[#0891B2] focus:bg-white focus:ring-2 focus:ring-[#06B6D4]/20 focus:outline-none resize-none transition-all"
                    />
                    <p className="text-[10.5px] text-cyan-800 leading-snug">
                      {isNotInterestedMode
                        ? 'Opcional · quedará visible como nota de Telemarketing en la ficha del prospecto.'
                        : 'Independiente del Motivo de Reposo · quedará visible como nota de Telemarketing en la ficha del prospecto.'}
                    </p>
                  </div>

                  {/* Optional Star Rating + Quick-Qualification Drawer */}
                  <TelemarketingRatingAndQualSection
                    rating={reposoRatingDraft}
                    onChangeRating={setReposoRatingDraft}
                    whoCooks={reposoWhoCooksDraft}
                    onChangeWhoCooks={setReposoWhoCooksDraft}
                    householdWorkStatus={reposoHouseholdWorkDraft}
                    onChangeHouseholdWorkStatus={setReposoHouseholdWorkDraft}
                    waterSource={reposoWaterSourceDraft}
                    onChangeWaterSource={setReposoWaterSourceDraft}
                    qualDrawerOpen={reposoQualDrawerOpen}
                    onToggleQualDrawer={() => setReposoQualDrawerOpen((prev) => !prev)}
                    disabled={Boolean(submittingId)}
                    compact
                  />

                  {reposoModalError && (
                    <div className="flex items-start gap-2 rounded-xl border border-rose-300 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-800">
                      <AlertTriangle className="h-4 w-4 shrink-0 text-rose-600 mt-0.5" />
                      <span className="min-w-0 break-words">{reposoModalError}</span>
                    </div>
                  )}

                  <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2 pt-1">
                    <button
                      type="button"
                      disabled={Boolean(submittingId)}
                      onClick={handleCloseReposoModal}
                      className="min-h-[44px] w-full sm:w-auto rounded-full border border-slate-300/80 bg-white/80 px-4 py-2 text-xs font-semibold text-[#594133] hover:bg-stone-100 cursor-pointer"
                    >
                      Cancelar
                    </button>
                    <button
                      type="submit"
                      disabled={Boolean(submittingId) || activeReasonDraft.trim().length < 3}
                      data-preserve-surface="true"
                      className={`min-h-[44px] w-full sm:w-auto inline-flex items-center justify-center gap-1.5 rounded-full hover:brightness-105 px-5 py-2 text-xs font-bold text-white shadow cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed transition-all ${
                        isNotInterestedMode
                          ? 'bg-gradient-to-r from-rose-600 to-red-700'
                          : 'bg-gradient-to-r from-orange-500 to-amber-600'
                      }`}
                    >
                      {isNotInterestedMode ? (
                        <UserX className="h-4 w-4 shrink-0" />
                      ) : (
                        <PauseCircle className="h-4 w-4 shrink-0" />
                      )}
                      <span>
                        {submittingId === reposoModal.id
                          ? 'Guardando...'
                          : isNotInterestedMode
                            ? 'Confirmar No Interesado'
                            : 'Confirmar Reposo'}
                      </span>
                    </button>
                  </div>
                </motion.form>
              </motion.div>
              );
            })()}
          </AnimatePresence>,
          document.querySelector('.dsb-theme-root') ?? document.body
        )}

      <GiftLightboxModal
        open={Boolean(giftLightbox)}
        gifts={giftLightbox?.gifts ?? []}
        initialGiftId={giftLightbox?.initialGiftId ?? null}
        title={giftLightbox?.title}
        onClose={() => setGiftLightbox(null)}
      />
    </>
  );
};
