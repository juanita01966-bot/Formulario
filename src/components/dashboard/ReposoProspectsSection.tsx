import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertTriangle,
  CalendarCheck2,
  Check,
  ChevronDown,
  Clock,
  Flag,
  Flame,
  History,
  MapPin,
  MessageCircle,
  PauseCircle,
  Phone,
  QrCode,
  RotateCcw,
  Star,
  UserCheck,
  UserX,
  X,
} from 'lucide-react';
import type {
  GiftItem,
  Lead,
  ReferralPartner,
  ReposoHistoryEntry,
  TelemarketingRating,
  TimeSlot,
  UserAccount,
  UserRole,
} from '../../types/app';
import type { UpdateLeadPayload } from '../../services/storeClient';
import {
  formatAppointmentDate,
  formatAppointmentTime,
  formatTimeSlot,
} from '../../shared/qualificationCatalog';
import { AmbassadorAvatar } from '../shared/AmbassadorAvatar';
import { CustomAppointmentCalendar } from './CustomAppointmentCalendar';
import {
  AssignedGiftsChipList,
  GiftLightboxModal,
  formatLeadGiftNames,
} from './InteractiveGiftShowcasePicker';
import { LocationNavMenu } from './LocationNavMenu';
import { ProspectQualificationBadges } from './ProspectQualificationBadges';
import { getRoleTheme } from './roleTheme';

interface ReposoProspectsSectionProps {
  leads: Lead[];
  gifts?: GiftItem[];
  referrers?: ReferralPartner[];
  accounts?: UserAccount[];
  userRole: UserRole;
  onUpdateLead?: (id: string, updates: UpdateLeadPayload) => Promise<void>;
  onBusyChange?: (busy: boolean) => void;
}

function formatDateTime(iso?: string | null): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return new Intl.DateTimeFormat('es-ES', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  }).format(d);
}

const TELEMARKETING_RATING_LABELS: Record<TelemarketingRating, string> = {
  1: 'Muy frío',
  2: 'Tibio',
  3: 'Buen potencial',
  4: 'Muy calificado',
  5: 'Caliente / VIP',
};

const NOT_INTERESTED_QUICK_CHIPS = [
  'No le interesa por ahora',
  'Pidió no ser contactado',
  'Ya tiene sistema similar',
  'No desea demostración',
] as const;

function resolveLeadTmRating(lead: Lead): TelemarketingRating | null {
  const raw: unknown = lead.telemarketingRating ?? lead.qualification?.telemarketingRating ?? null;
  const num = typeof raw === 'number' ? raw : typeof raw === 'string' && raw.trim() ? Number(raw.trim()) : NaN;
  return Number.isInteger(num) && num >= 1 && num <= 5 ? (num as TelemarketingRating) : null;
}

function getReposoHistoryEntries(lead: Lead): ReposoHistoryEntry[] {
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

export const ReposoProspectsSection: React.FC<ReposoProspectsSectionProps> = ({
  leads,
  gifts = [],
  referrers = [],
  accounts = [],
  userRole,
  onUpdateLead,
  onBusyChange,
}) => {
  const [expanded, setExpanded] = useState<boolean>(false);
  const [expandedHistoryIds, setExpandedHistoryIds] = useState<Record<string, boolean>>({});
  const [busyId, setBusyId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [giftLightbox, setGiftLightbox] = useState<{
    gifts: GiftItem[];
    initialGiftId: string;
    title: string;
  } | null>(null);

  // Schedule modal for Distribuidor / AI Manager promoting from Reposo to Agendado
  const [scheduleLead, setScheduleLead] = useState<Lead | null>(null);
  const [scheduleDate, setScheduleDate] = useState<string | null>(null);
  const [scheduleSlot, setScheduleSlot] = useState<TimeSlot | null>(null);
  const [scheduleTime, setScheduleTime] = useState<string | null>(null);
  const [scheduleError, setScheduleError] = useState<string | null>(null);

  // "No interesado" reason modal for Distribuidor / Propietario / AI Manager
  const [notInterestedLead, setNotInterestedLead] = useState<Lead | null>(null);
  const [notInterestedReason, setNotInterestedReason] = useState('');
  const [notInterestedError, setNotInterestedError] = useState<string | null>(null);

  useEffect(() => {
    onBusyChange?.(
      Boolean(busyId) ||
        Boolean(scheduleLead) ||
        Boolean(notInterestedLead) ||
        Boolean(giftLightbox)
    );
    return () => onBusyChange?.(false);
  }, [busyId, scheduleLead, notInterestedLead, giftLightbox, onBusyChange]);

  useEffect(() => {
    if (!notInterestedLead) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !busyId) {
        setNotInterestedError(null);
        setNotInterestedReason('');
        setNotInterestedLead(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [notInterestedLead, busyId]);

  const roleTheme = getRoleTheme(userRole);

  const reposoLeads = useMemo(
    () => leads.filter((l) => l.callOutcome === 'not_scheduled'),
    [leads]
  );

  const sellerLookup = useMemo(() => {
    type SellerEntry = {
      name: string;
      code: string;
      avatarUrl: string | null;
      emoji: string | null;
      isEmbajador: boolean;
      linkedOwner: {
        kind: 'vendedor' | 'lider' | 'admin';
        roleLabel: 'Vendedor' | 'Propietario' | 'Distribuidor';
        name: string;
        tag: string | null;
      } | null;
    };
    const byId = new Map<string, SellerEntry>();
    const byCode = new Map<string, SellerEntry>();

    for (const acc of accounts) {
      if (acc.role !== 'vendedor') continue;
      const code = acc.tag.trim().toUpperCase();
      const entry: SellerEntry = {
        name: acc.displayName,
        code,
        avatarUrl: acc.avatarUrl ?? null,
        emoji: null,
        isEmbajador: false,
        linkedOwner: null,
      };
      if (acc.referrerId) byId.set(acc.referrerId, entry);
      if (code) byCode.set(code, entry);
    }
    for (const ref of referrers) {
      const code = ref.code.trim().toUpperCase();
      const isEmbajador = ref.partnerType === 'embajador';
      let linkedOwner: SellerEntry['linkedOwner'] = null;
      if (isEmbajador) {
        const ownerVendedorAcc = ref.ownerVendedorAccountId
          ? accounts.find((a) => a.role === 'vendedor' && a.id === ref.ownerVendedorAccountId)
          : undefined;
        if (ownerVendedorAcc) {
          linkedOwner = {
            kind: 'vendedor',
            roleLabel: 'Vendedor',
            name: ownerVendedorAcc.displayName,
            tag: ownerVendedorAcc.tag || null,
          };
        } else if (ref.ownerVendedorName || ref.ownerVendedorTag) {
          linkedOwner = {
            kind: 'vendedor',
            roleLabel: 'Vendedor',
            name: ref.ownerVendedorName || ref.ownerVendedorTag || '',
            tag: ref.ownerVendedorTag || null,
          };
        } else {
          const leaderAcc = ref.leaderAccountId
            ? accounts.find(
                (a) => (a.role === 'lider' || a.role === 'admin') && a.id === ref.leaderAccountId
              )
            : undefined;
          const leaderKind: 'lider' | 'admin' =
            leaderAcc?.role === 'lider' || ref.leaderRole === 'lider' ? 'lider' : 'admin';
          linkedOwner = {
            kind: leaderKind,
            roleLabel: leaderKind === 'lider' ? 'Propietario' : 'Distribuidor',
            name:
              leaderAcc?.displayName ||
              ref.leaderName ||
              (leaderKind === 'lider' ? 'Propietario directo' : 'Distribuidor directo'),
            tag: leaderAcc?.tag || null,
          };
        }
      }
      const entry: SellerEntry = {
        name: ref.name,
        code,
        avatarUrl: ref.avatarUrl ?? null,
        emoji: ref.emoji ?? null,
        isEmbajador,
        linkedOwner,
      };
      const existingById = byId.get(ref.id);
      if (existingById && !isEmbajador) {
        if (!existingById.avatarUrl && ref.avatarUrl) existingById.avatarUrl = ref.avatarUrl;
      } else {
        byId.set(ref.id, entry);
      }
      if (code) {
        const existingByCode = byCode.get(code);
        if (existingByCode && !isEmbajador) {
          if (!existingByCode.avatarUrl && ref.avatarUrl) existingByCode.avatarUrl = ref.avatarUrl;
        } else {
          byCode.set(code, entry);
        }
      }
    }
    return { byId, byCode };
  }, [accounts, referrers]);

  const resolveSeller = (lead: Lead) => {
    const code = (lead.referralCode || '').trim().toUpperCase();
    const matched =
      (lead.referrerId ? sellerLookup.byId.get(lead.referrerId) : undefined) ||
      (code ? sellerLookup.byCode.get(code) : undefined);
    if (matched) return matched;
    if (lead.referrerName || code) {
      return {
        name: lead.referrerName || code,
        code,
        avatarUrl: null,
        emoji: null,
        isEmbajador: false,
        linkedOwner: null,
      };
    }
    return null;
  };

  const handleTransitionPending = async (lead: Lead) => {
    if (!onUpdateLead || busyId) return;
    setErrorMsg(null);
    setBusyId(lead.id);
    try {
      await onUpdateLead(lead.id, { callOutcome: 'pending' });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'No se pudo actualizar el estado del prospecto.');
    } finally {
      setBusyId(null);
    }
  };

  const openScheduleModal = (lead: Lead) => {
    setScheduleError(null);
    setScheduleDate(lead.appointmentDate ?? null);
    setScheduleSlot(lead.appointmentSlot ?? lead.qualification?.preferredTimeSlot ?? null);
    setScheduleTime(lead.appointmentTime ?? lead.qualification?.appointmentTime ?? null);
    setScheduleLead(lead);
  };

  const handleConfirmSchedule = async () => {
    if (!onUpdateLead || !scheduleLead || busyId) return;
    if (!scheduleDate || !scheduleSlot) {
      setScheduleError('Selecciona el día y la franja horaria de la cita.');
      return;
    }
    setScheduleError(null);
    setBusyId(scheduleLead.id);
    try {
      await onUpdateLead(scheduleLead.id, {
        callOutcome: 'scheduled',
        appointmentDate: scheduleDate,
        appointmentSlot: scheduleSlot,
        appointmentTime: scheduleTime || null,
      });
      setScheduleLead(null);
      setScheduleTime(null);
    } catch (err) {
      setScheduleError(
        err instanceof Error ? err.message : 'No se pudo agendar la cita del prospecto.'
      );
    } finally {
      setBusyId(null);
    }
  };

  const openNotInterestedModal = (lead: Lead) => {
    if (busyId) return;
    setErrorMsg(null);
    setNotInterestedError(null);
    setNotInterestedReason('');
    setNotInterestedLead(lead);
  };

  const closeNotInterestedModal = () => {
    if (busyId) return;
    setNotInterestedError(null);
    setNotInterestedReason('');
    setNotInterestedLead(null);
  };

  const handleConfirmNotInterested = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!onUpdateLead || !notInterestedLead || busyId) return;
    const trimmed = notInterestedReason.trim();
    if (trimmed.length < 3) {
      setNotInterestedError('Escribe un motivo de al menos 3 caracteres.');
      return;
    }
    setNotInterestedError(null);
    setBusyId(notInterestedLead.id);
    try {
      await onUpdateLead(notInterestedLead.id, {
        callOutcome: 'not_interested',
        notInterestedReason: trimmed,
      });
      setNotInterestedLead(null);
      setNotInterestedReason('');
    } catch (err) {
      setNotInterestedError(
        err instanceof Error ? err.message : 'No se pudo marcar el prospecto como No interesado.'
      );
    } finally {
      setBusyId(null);
    }
  };

  const isLeaderLike = userRole === 'admin' || userRole === 'lider' || userRole === 'ai_manager';

  return (
    <>
      <section
        aria-label="Prospectos en reposo (Ya se llamó · Seguimiento)"
        className="dsb-glass rounded-[16px] sm:rounded-[20px] overflow-hidden border border-orange-500/70 shadow-[0_12px_28px_-18px_rgba(234,88,12,0.22)]"
        style={{
          boxShadow: `0 12px 28px -18px ${roleTheme.glowRgba}, inset 0 1px 0 rgba(251,146,60,0.28)`,
        }}
      >
        <button
          type="button"
          aria-expanded={expanded}
          data-dsb-banner="amber"
          onClick={() => setExpanded((prev) => !prev)}
          className="w-full min-h-[42px] sm:min-h-[48px] px-3 sm:px-5 py-2 sm:py-3 flex items-center justify-between gap-2 sm:gap-2.5 bg-gradient-to-r from-orange-100/80 via-orange-50/55 to-amber-50/40 text-left cursor-pointer hover:bg-white/60 transition-colors"
        >
          <div className="flex items-center gap-2 sm:gap-2.5 min-w-0 flex-1">
            <div
              data-preserve-surface="true"
              className="flex h-7 w-7 sm:h-8 sm:w-8 shrink-0 items-center justify-center rounded-lg sm:rounded-xl bg-gradient-to-br from-orange-500 to-amber-600 border border-orange-300/60 text-white shadow-xs"
            >
              <PauseCircle className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            </div>
            <div className="flex flex-wrap items-center gap-x-1.5 sm:gap-x-2 gap-y-0.5 min-w-0">
              <h2 className="font-serif text-[13.5px] sm:text-base font-bold text-[#1F1714] leading-snug">
                En Reposo
              </h2>
              <span
                data-preserve-surface="true"
                className="inline-flex items-center rounded-full bg-orange-500/90 border border-orange-300/60 px-2 sm:px-2.5 py-0.5 text-[10.5px] sm:text-[11px] font-bold text-white tabular-nums shadow-2xs"
              >
                {reposoLeads.length} {reposoLeads.length === 1 ? 'prospecto' : 'prospectos'}
              </span>
              <span className="hidden md:inline text-xs text-[#6B5447] truncate">
                {isLeaderLike
                  ? '· Ya se llamó, siguen en seguimiento de Telemarketing (clic para reactivar o agendar)'
                  : '· En seguimiento por Telemarketing (solo lectura)'}
              </span>
            </div>
          </div>

          <div
            className={`inline-flex min-h-[28px] sm:min-h-[34px] items-center justify-center gap-1 sm:gap-1.5 rounded-full border border-white/65 bg-white/65 px-2.5 sm:px-3 py-0.5 sm:py-1 text-[11px] sm:text-xs font-bold shrink-0 shadow-2xs ${roleTheme.textAccent}`}
          >
            <span className="sm:hidden">{expanded ? 'Ocultar' : 'Ver'}</span>
            <span className="hidden sm:inline">{expanded ? 'Ocultar lista' : 'Ver lista'}</span>
            <ChevronDown
              className={`h-3.5 w-3.5 shrink-0 transition-transform duration-200 ${expanded ? 'rotate-180' : ''}`}
            />
          </div>
        </button>

        <AnimatePresence initial={false}>
          {expanded && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
              className="overflow-hidden border-t border-orange-400/35"
            >
              <div className="p-2.5 sm:p-5 space-y-2 sm:space-y-3">
                {errorMsg && (
                  <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50/90 px-3 py-2 sm:px-3.5 sm:py-2.5 text-xs font-semibold text-rose-800">
                    <AlertTriangle className="h-4 w-4 shrink-0 text-rose-600 mt-0.5" />
                    <span className="min-w-0 break-words">{errorMsg}</span>
                  </div>
                )}

                {reposoLeads.length === 0 ? (
                  <div className="dsb-glass-subtle rounded-2xl border border-dashed border-orange-400/60 py-5 sm:py-8 px-3 sm:px-4 text-center">
                    <p className="font-serif text-sm sm:text-base font-semibold text-[#4B362A]">
                      No hay prospectos en reposo en este período
                    </p>
                    <p className="mt-1 text-xs text-[#7B6253]">
                      Los contactos que Telemarketing marque como “Ya llamó · Reposo” aparecerán aquí automáticamente.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-2 sm:space-y-2.5">
                    {reposoLeads.map((lead) => {
                      const seller = resolveSeller(lead);
                      const cleanTel = (lead.phone || '').replace(/[^\d+]/g, '');
                      const giftNamesLabel = formatLeadGiftNames(lead, gifts);
                      const whatsappUrl = cleanTel
                        ? `https://wa.me/${cleanTel.replace(/^\+/, '')}?text=${encodeURIComponent(
                            `Hola ${lead.name}, te saludamos de Royal Prestige / Show de Cocina para dar seguimiento a tu obsequio "${giftNamesLabel || 'regalo especial'}" (Orden ${lead.claimCode}).`
                          )}`
                        : undefined;
                      const isBusy = busyId === lead.id;
                      const reposoHistory = getReposoHistoryEntries(lead);
                      const latestReposoEntry =
                        reposoHistory.length > 0
                          ? reposoHistory[reposoHistory.length - 1]
                          : null;
                      const reposoReason = (
                        lead.reposoReason ||
                        lead.qualification?.reposoReason ||
                        latestReposoEntry?.reason ||
                        ''
                      ).trim();
                      const reposoBy = (latestReposoEntry?.by || lead.calledBy || '').trim();
                      const reposoAt = latestReposoEntry?.at || lead.calledAt;
                      const historyOpen = Boolean(expandedHistoryIds[lead.id]);

                      return (
                        <motion.div
                          key={lead.id}
                          layout
                          initial={{ opacity: 0, y: 6 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -6 }}
                          transition={{ duration: 0.2 }}
                          className="relative overflow-hidden dsb-glass-subtle min-w-0 max-w-full rounded-[16px] sm:rounded-2xl border-2 border-orange-500/70 p-2.5 sm:p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-2 sm:gap-3 transition-colors"
                        >
                          {/* Subtle warm orange wash that works in all 3 DSB themes */}
                          <span
                            aria-hidden="true"
                            data-preserve-surface="true"
                            className="pointer-events-none absolute inset-0 bg-gradient-to-r from-orange-500/12 via-orange-400/6 to-transparent"
                          />

                          <div className="relative z-10 min-w-0 flex-1 space-y-1.5 sm:space-y-2">
                            <div className="flex flex-wrap items-center gap-1 sm:gap-2 min-w-0">
                              <h3 className="text-[13.5px] sm:text-[15px] font-bold text-[#1F1714] min-w-0 max-w-full break-words">
                                {lead.name}
                              </h3>
                              <span className="max-w-full break-words rounded-md bg-white/80 border border-orange-300/70 px-1.5 sm:px-2 py-0.5 font-mono text-[10px] sm:text-[10.5px] font-bold text-[#8C4A19]">
                                Orden {lead.claimCode}
                              </span>
                              <span
                                data-preserve-surface="true"
                                className="inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-orange-500 to-amber-600 border border-orange-300/60 px-2 sm:px-2.5 py-0.5 text-[10px] font-bold text-white shadow-2xs"
                              >
                                <PauseCircle className="h-3 w-3 shrink-0" />
                                En Reposo · Ya se llamó
                              </span>
                              {!(
                                Boolean(lead.hasDemo) ||
                                Boolean(lead.hasOrder) ||
                                lead.category === 'demo' ||
                                lead.category === 'orden' ||
                                lead.category === 'ambas'
                              ) &&
                                (lead.priorityLevel ?? lead.qualification?.priorityLevel) === 1 && (
                                <span
                                  data-preserve-surface="true"
                                  className="inline-flex items-center gap-1 rounded-full border border-amber-300/80 bg-gradient-to-r from-[#8B0018] via-[#C2410C] to-[#D97706] px-2 py-0.5 text-[10px] font-bold text-white shadow-2xs"
                                >
                                  <Flame className="h-3 w-3 shrink-0" />
                                  Nivel 1 · Alta
                                </span>
                              )}
                              {!(
                                Boolean(lead.hasDemo) ||
                                Boolean(lead.hasOrder) ||
                                lead.category === 'demo' ||
                                lead.category === 'orden' ||
                                lead.category === 'ambas'
                              ) &&
                                (lead.priorityLevel ?? lead.qualification?.priorityLevel) === 2 && (
                                <span
                                  data-preserve-surface="true"
                                  className="inline-flex items-center gap-1 rounded-full border border-sky-300/75 bg-gradient-to-r from-[#0369A1] via-[#0891B2] to-[#0D9488] px-2 py-0.5 text-[10px] font-bold text-white shadow-2xs"
                                >
                                  <Flag className="h-3 w-3 shrink-0" />
                                  Nivel 2 · Estándar
                                </span>
                              )}
                              {seller ? (
                                <>
                                  <span
                                    className={`inline-flex max-w-full min-w-0 items-center gap-1.5 rounded-full border pl-1 pr-2.5 py-0.5 text-[10.5px] font-bold ${
                                      seller.isEmbajador
                                        ? 'border-[#C8A85B]/75 bg-[#FFF4DC] text-[#6B3F0E]'
                                        : 'border-[#3F5432]/30 bg-[#E6EEDB]/80 text-[#2B3A24]'
                                    }`}
                                  >
                                    {seller.avatarUrl || seller.emoji ? (
                                      <AmbassadorAvatar
                                        name={seller.name}
                                        avatarUrl={seller.avatarUrl}
                                        emoji={seller.emoji}
                                        size="xs"
                                        ring="none"
                                      />
                                    ) : (
                                      <QrCode className="h-3 w-3 shrink-0 text-[#3F5432] ml-1" />
                                    )}
                                    <span className="min-w-0 break-words">
                                      {seller.isEmbajador ? 'Embajador: ' : 'Vendedor: '}
                                      {seller.name}
                                      {seller.code ? ` · ${seller.code}` : ''}
                                    </span>
                                  </span>
                                  {seller.isEmbajador && seller.linkedOwner && (
                                    <span
                                      className={`inline-flex max-w-full min-w-0 items-center gap-1 rounded-full border px-2.5 py-0.5 text-[10.5px] font-bold ${
                                        seller.linkedOwner.kind === 'vendedor'
                                          ? 'border-[#3F5432]/35 bg-[#E6EEDB]/80 text-[#2B3A24]'
                                          : seller.linkedOwner.kind === 'lider'
                                            ? 'border-violet-400/50 bg-violet-500/12 text-[#6D28D9]'
                                            : 'border-[#8B0018]/30 bg-[#FEE2E2]/70 text-[#8B0018]'
                                      }`}
                                    >
                                      <span className="opacity-70 shrink-0">Vinculado a</span>
                                      <span className="min-w-0 break-words">
                                        {seller.linkedOwner.roleLabel}: {seller.linkedOwner.name}
                                        {seller.linkedOwner.tag
                                          ? ` (${seller.linkedOwner.tag})`
                                          : ''}
                                      </span>
                                    </span>
                                  )}
                                </>
                              ) : (
                                <span className="rounded-full border border-stone-200/80 bg-white/70 px-2 py-0.5 text-[10px] font-semibold text-stone-600">
                                  Orgánico
                                </span>
                              )}
                            </div>

                            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#594336] min-w-0">
                              <span className="font-mono font-semibold break-all">{lead.phone}</span>
                              {lead.calledBy && (
                                <span className="inline-flex min-w-0 max-w-full items-center gap-1">
                                  <UserCheck className="h-3 w-3 shrink-0 text-[#0891B2]" />
                                  <span className="min-w-0 break-words">
                                    Llamado por: <strong className="text-[#1F1714]">{lead.calledBy}</strong>
                                  </span>
                                </span>
                              )}
                              <span className="inline-flex items-center gap-1">
                                <Clock className="h-3 w-3 shrink-0 text-[#8A7162]" />
                                {formatDateTime(lead.calledAt || lead.createdAt)}
                              </span>
                            </div>

                            {lead.address && (
                              <p className="flex items-start gap-1.5 w-full min-w-0 text-xs text-[#594336]">
                                <MapPin className="h-3.5 w-3.5 shrink-0 text-orange-600 mt-0.5" />
                                <span className="min-w-0 break-words">{lead.address}</span>
                              </p>
                            )}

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

                            {reposoReason && (
                              <div className="rounded-xl border border-orange-300/85 bg-orange-50/85 px-2.5 sm:px-3 py-1.5 sm:py-2 text-xs text-orange-950 space-y-1 sm:space-y-1.5 min-w-0 max-w-full">
                                <div className="flex flex-wrap items-center justify-between gap-1.5">
                                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 min-w-0">
                                    <span className="inline-flex items-center gap-1 text-[10.5px] font-bold uppercase tracking-wide text-orange-800">
                                      <PauseCircle className="h-3.5 w-3.5 shrink-0 text-orange-600" />
                                      Motivo de Reposo
                                    </span>
                                    {(reposoBy || reposoAt) && (
                                      <span className="text-[11px] font-medium text-orange-700">
                                        {reposoBy ? `por ${reposoBy}` : ''}
                                        {reposoBy && reposoAt ? ' · ' : ''}
                                        {reposoAt ? formatDateTime(reposoAt) : ''}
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
                                      className="inline-flex items-center gap-1 rounded-full border border-orange-300/80 bg-white/80 px-2 py-0.5 text-[10.5px] font-bold text-orange-800 hover:bg-orange-100 transition-colors cursor-pointer shrink-0"
                                    >
                                      <History className="h-3 w-3 shrink-0" />
                                      <span>
                                        {historyOpen
                                          ? 'Ocultar historial'
                                          : `Historial (${reposoHistory.length})`}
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
                                            key={`${lead.id}-rh-${hIdx}-${entry.at}`}
                                            className="rounded-lg border border-orange-200/80 bg-white/70 px-2.5 py-1.5 text-[11px] space-y-0.5"
                                          >
                                            <div className="flex flex-wrap items-center justify-between gap-1 text-[10px] font-semibold text-orange-700">
                                              <span>
                                                Intento #{reposoHistory.length - hIdx}
                                                {entry.by ? ` · ${entry.by}` : ''}
                                              </span>
                                              <span>{formatDateTime(entry.at)}</span>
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

                            <ProspectQualificationBadges
                              lead={lead}
                              compact
                              showAppointment={false}
                              hideReposoNote
                            />

                            {/* Quick contact actions: Llamar, WhatsApp, Ubicación */}
                            <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-stretch sm:items-center gap-1.5 sm:gap-2 pt-0.5 sm:pt-1">
                              <a
                                href={cleanTel ? `tel:${cleanTel}` : undefined}
                                className={`inline-flex min-h-[36px] sm:min-h-[38px] items-center justify-center gap-1.5 rounded-lg border border-orange-300/75 bg-orange-50 px-2.5 py-1 text-[11.5px] sm:text-xs font-semibold text-orange-950 hover:bg-orange-100 transition-colors ${
                                  whatsappUrl ? '' : 'col-span-2 sm:col-span-1'
                                }`}
                              >
                                <Phone className="h-3.5 w-3.5 shrink-0 text-orange-600" />
                                <span>Llamar</span>
                              </a>
                              {whatsappUrl && (
                                <a
                                  href={whatsappUrl}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="inline-flex min-h-[36px] sm:min-h-[38px] items-center justify-center gap-1.5 rounded-lg border border-emerald-300/80 bg-emerald-50/85 px-2.5 py-1 text-[11.5px] sm:text-xs font-semibold text-emerald-800 hover:bg-emerald-100 transition-colors"
                                >
                                  <MessageCircle className="h-3.5 w-3.5 shrink-0" />
                                  <span>WhatsApp</span>
                                </a>
                              )}
                              <LocationNavMenu
                                address={lead.address}
                                coords={lead.qualification?.addressCoords}
                                size="sm"
                                className="col-span-2 sm:col-span-1 min-h-[36px] sm:min-h-[38px] w-full sm:w-auto [&>button]:w-full sm:[&>button]:w-auto [&>button]:min-h-[36px] sm:[&>button]:min-h-[38px]"
                              />
                            </div>
                          </div>

                          {isLeaderLike && onUpdateLead && (
                            <div className="relative z-10 grid grid-cols-2 sm:flex sm:flex-wrap lg:flex-nowrap items-stretch sm:items-center gap-1.5 sm:gap-2 w-full lg:w-auto shrink-0 pt-2 lg:pt-0 border-t lg:border-t-0 border-orange-400/35">
                              <button
                                type="button"
                                disabled={Boolean(busyId)}
                                onClick={() => handleTransitionPending(lead)}
                                title="Reactivar a Pendiente"
                                className="inline-flex min-h-[36px] sm:min-h-[38px] w-full sm:w-auto items-center justify-center gap-1.5 rounded-xl border border-[#8B0018]/25 bg-white/85 px-2.5 sm:px-3.5 py-1.5 text-[11.5px] sm:text-xs font-bold text-[#8B0018] text-center leading-tight hover:bg-[#FEE2E2]/70 transition-colors cursor-pointer touch-manipulation disabled:opacity-50"
                              >
                                <RotateCcw className="h-3.5 w-3.5 shrink-0 text-[#B91C1C]" />
                                <span className="sm:hidden">{isBusy ? 'Actualizando...' : 'Reactivar'}</span>
                                <span className="hidden sm:inline">{isBusy ? 'Actualizando...' : 'Reactivar a Pendiente'}</span>
                              </button>
                              <button
                                type="button"
                                disabled={Boolean(busyId)}
                                data-preserve-surface="true"
                                onClick={() => openScheduleModal(lead)}
                                className="inline-flex min-h-[36px] sm:min-h-[38px] w-full sm:w-auto items-center justify-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 px-2.5 sm:px-3.5 py-1.5 text-[11.5px] sm:text-xs font-bold text-white text-center leading-tight shadow-xs transition-colors cursor-pointer touch-manipulation disabled:opacity-50"
                              >
                                <CalendarCheck2 className="h-3.5 w-3.5 shrink-0" />
                                <span>{isBusy ? 'Actualizando...' : 'Agendar Cita'}</span>
                              </button>
                              <button
                                type="button"
                                disabled={Boolean(busyId)}
                                onClick={() => openNotInterestedModal(lead)}
                                title="Marcar prospecto como No interesado"
                                aria-label={`Marcar a ${lead.name} como No interesado`}
                                className="col-span-2 sm:col-span-1 inline-flex min-h-[36px] sm:min-h-[38px] w-full sm:w-auto items-center justify-center gap-1.5 rounded-xl border border-rose-300/80 bg-rose-50 px-2.5 sm:px-3 py-1.5 text-[11.5px] sm:text-xs font-bold text-rose-700 text-center leading-tight hover:bg-rose-100 transition-colors cursor-pointer touch-manipulation disabled:opacity-50"
                              >
                                <UserX className="h-3.5 w-3.5 shrink-0" />
                                <span>No interesado</span>
                              </button>
                            </div>
                          )}
                        </motion.div>
                      );
                    })}
                  </div>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </section>

      {/* Schedule Modal when Distribuidor / AI Manager promotes a Reposo lead to Scheduled */}
      <AnimatePresence>
        {scheduleLead && (
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="reposo-schedule-title"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#1c1009]/65 backdrop-blur-sm p-3 sm:p-4 overflow-y-auto overscroll-contain"
            onClick={() => !busyId && setScheduleLead(null)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96 }}
              onClick={(e) => e.stopPropagation()}
              className="dsb-glass-strong w-full max-w-[calc(100vw-1.5rem)] sm:max-w-lg max-h-[90dvh] overflow-y-auto overscroll-contain rounded-[24px] border p-4 sm:p-6 shadow-2xl space-y-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-600 block">
                    Pasar de Reposo a Cita Agendada
                  </span>
                  <h3
                    id="reposo-schedule-title"
                    className="font-serif text-lg font-bold text-[#1F1714] leading-snug truncate"
                  >
                    Agendar cita · {scheduleLead.name}
                  </h3>
                  {(() => {
                    const modalRating = resolveLeadTmRating(scheduleLead);
                    if (!modalRating) return null;
                    const ratedBy = (
                      scheduleLead.telemarketingRatedBy ||
                      scheduleLead.qualification?.telemarketingRatedBy ||
                      ''
                    ).trim();
                    return (
                      <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                        <span
                          data-preserve-surface="true"
                          title={`Calificación de Telemarketing: ${modalRating}/5 · ${TELEMARKETING_RATING_LABELS[modalRating]}${ratedBy ? ` · por ${ratedBy}` : ''}`}
                          className="inline-flex max-w-full min-w-0 items-center gap-1 rounded-full border border-[#F5D67B]/85 bg-gradient-to-r from-[#854D0E] via-[#B45309] to-[#D97706] px-2.5 py-0.5 text-[10.5px] font-bold text-white shadow-2xs"
                        >
                          <Star className="h-3 w-3 shrink-0 fill-[#FDE68A] text-[#FDE68A]" />
                          <span className="tabular-nums">
                            {modalRating}/5 · {TELEMARKETING_RATING_LABELS[modalRating]}
                            {ratedBy ? ` · ${ratedBy}` : ''}
                          </span>
                        </span>
                      </div>
                    );
                  })()}
                </div>
                <button
                  type="button"
                  disabled={Boolean(busyId)}
                  onClick={() => setScheduleLead(null)}
                  aria-label="Cerrar calendario"
                  className="flex min-h-[38px] min-w-[38px] sm:min-h-[42px] sm:min-w-[42px] shrink-0 items-center justify-center rounded-full text-slate-500 hover:bg-slate-200/70 transition-colors cursor-pointer"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <CustomAppointmentCalendar
                mode="schedule"
                userRole={userRole}
                selectedDate={scheduleDate}
                onSelectDate={(d) => {
                  setScheduleDate(d);
                  setScheduleError(null);
                }}
                selectedSlot={scheduleSlot}
                onSelectSlot={(s) => {
                  setScheduleSlot(s);
                  setScheduleError(null);
                }}
                selectedTime={scheduleTime}
                onSelectTime={(t) => {
                  setScheduleTime(t);
                  setScheduleError(null);
                }}
                preferredSlot={scheduleLead.qualification?.preferredTimeSlot ?? null}
                title="Selecciona día, franja y hora de la cita"
              />

              {scheduleDate && scheduleSlot && (
                <div className="rounded-xl border border-emerald-400/40 bg-emerald-500/10 px-3.5 py-2.5 text-xs font-semibold text-emerald-900">
                  Cita seleccionada: <strong>{formatAppointmentDate(scheduleDate)}</strong> ·{' '}
                  <strong>{formatTimeSlot(scheduleSlot)}</strong>
                  {scheduleTime ? (
                    <>
                      {' '}
                      · <strong>{formatAppointmentTime(scheduleTime)}</strong>
                    </>
                  ) : null}
                </div>
              )}

              {scheduleError && (
                <div className="flex items-start gap-2 rounded-xl border border-rose-300 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-800">
                  <AlertTriangle className="h-4 w-4 shrink-0 text-rose-600 mt-0.5" />
                  <span>{scheduleError}</span>
                </div>
              )}

              <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2 pt-1">
                <button
                  type="button"
                  disabled={Boolean(busyId)}
                  onClick={() => setScheduleLead(null)}
                  className="min-h-[38px] sm:min-h-[42px] w-full sm:w-auto rounded-full border border-slate-300/80 bg-white/70 hover:bg-white/95 text-slate-700 px-4 py-2 text-xs font-semibold transition-colors cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  disabled={Boolean(busyId) || !scheduleDate || !scheduleSlot}
                  data-preserve-surface="true"
                  onClick={handleConfirmSchedule}
                  className="min-h-[38px] sm:min-h-[42px] w-full sm:w-auto inline-flex items-center justify-center gap-1.5 rounded-full bg-emerald-600 hover:bg-emerald-700 px-5 py-2 text-xs font-bold text-white shadow cursor-pointer disabled:opacity-50"
                >
                  <Check className="h-4 w-4" />
                  <span>{busyId ? 'Agendando...' : 'Confirmar y Agendar Cita'}</span>
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Portaled "No interesado" Reason Modal */}
      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {notInterestedLead && (
              <motion.div
                role="dialog"
                aria-modal="true"
                aria-labelledby="reposo-not-interested-title"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="fixed inset-0 z-[9560] flex items-center justify-center bg-[#1c1009]/70 backdrop-blur-xs p-3 sm:p-4 overflow-y-auto overscroll-contain"
                onClick={closeNotInterestedModal}
              >
                <motion.form
                  initial={{ opacity: 0, scale: 0.94, y: 12 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.96, y: 8 }}
                  onClick={(e) => e.stopPropagation()}
                  onSubmit={handleConfirmNotInterested}
                  className="dsb-glass-strong relative w-full max-w-[calc(100vw-1.5rem)] sm:max-w-lg max-h-[90dvh] overflow-y-auto overscroll-contain rounded-[22px] sm:rounded-[26px] border border-rose-400/55 p-4 sm:p-6 shadow-2xl space-y-4"
                >
                  <div
                    aria-hidden="true"
                    data-preserve-surface="true"
                    className="pointer-events-none -mx-4 -mt-4 sm:-mx-6 sm:-mt-6 mb-1 h-1.5 bg-gradient-to-r from-rose-600 via-red-500 to-rose-700"
                  />

                  <div className="flex items-start justify-between gap-2.5 sm:gap-3">
                    <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
                      <span
                        data-preserve-surface="true"
                        className="flex h-10 w-10 sm:h-11 sm:w-11 shrink-0 items-center justify-center rounded-xl sm:rounded-2xl bg-gradient-to-br from-rose-600 to-red-700 text-white shadow-sm"
                      >
                        <UserX className="h-5 w-5" />
                      </span>
                      <div className="min-w-0">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-rose-700 block">
                          Descarte desde Reposo
                        </span>
                        <h3
                          id="reposo-not-interested-title"
                          className="font-serif text-base sm:text-xl font-bold text-[#1F1714] leading-snug"
                        >
                          Marcar como No interesado
                        </h3>
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={Boolean(busyId)}
                      onClick={closeNotInterestedModal}
                      aria-label="Cerrar ventana"
                      className="flex min-h-[38px] min-w-[38px] sm:min-h-[42px] sm:min-w-[42px] shrink-0 items-center justify-center rounded-full text-slate-500 hover:bg-rose-50 transition-colors cursor-pointer disabled:opacity-50"
                    >
                      <X className="h-5 w-5" />
                    </button>
                  </div>

                  <div className="rounded-2xl border border-rose-300/75 bg-rose-50/80 px-3.5 py-2.5 text-xs space-y-1">
                    <div className="flex items-start justify-between gap-2">
                      <span className="shrink-0 text-rose-800">Prospecto:</span>
                      <strong className="text-[#1F1714] text-right min-w-0 break-words">
                        {notInterestedLead.name}
                      </strong>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="shrink-0 text-rose-800">Teléfono:</span>
                      <span className="font-mono font-bold text-[#1F1714]">
                        {notInterestedLead.phone || 'Sin teléfono'}
                      </span>
                    </div>
                    {notInterestedLead.claimCode && (
                      <div className="flex items-center justify-between gap-2">
                        <span className="shrink-0 text-rose-800">Orden:</span>
                        <span className="font-mono font-bold text-rose-800">
                          {notInterestedLead.claimCode}
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <span className="block text-[11px] font-bold text-[#594133]">
                      Motivos rápidos (1 toque):
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {NOT_INTERESTED_QUICK_CHIPS.map((chip) => {
                        const selected = notInterestedReason.trim() === chip;
                        return (
                          <button
                            key={chip}
                            type="button"
                            disabled={Boolean(busyId)}
                            data-preserve-surface={selected ? 'true' : undefined}
                            onClick={() => {
                              setNotInterestedReason(chip);
                              setNotInterestedError(null);
                            }}
                            className={`min-h-[32px] rounded-full border px-3 py-1 text-[11.5px] font-semibold transition-all cursor-pointer touch-manipulation disabled:opacity-50 ${
                              selected
                                ? 'border-rose-500 bg-rose-600 text-white shadow-2xs'
                                : 'border-rose-300/80 bg-white/85 text-rose-800 hover:bg-rose-50'
                            }`}
                          >
                            {chip}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <label
                        htmlFor="reposo-not-interested-reason"
                        className="text-xs font-bold text-[#1F1714]"
                      >
                        Motivo obligatorio *
                      </label>
                      <span className="text-[10.5px] font-semibold text-[#7B5D4A] tabular-nums">
                        {notInterestedReason.trim().length}/500
                      </span>
                    </div>
                    <textarea
                      id="reposo-not-interested-reason"
                      rows={3}
                      maxLength={500}
                      disabled={Boolean(busyId)}
                      value={notInterestedReason}
                      onChange={(e) => {
                        setNotInterestedReason(e.target.value);
                        if (notInterestedError) setNotInterestedError(null);
                      }}
                      placeholder="Explica brevemente por qué el prospecto no está interesado (mínimo 3 caracteres)..."
                      className="w-full rounded-xl border border-rose-300/80 bg-white/90 px-3.5 py-2 text-base sm:text-xs text-[#1F1714] placeholder:text-[#8A7162] focus:border-rose-500 focus:bg-white focus:outline-none resize-none transition-colors"
                    />
                  </div>

                  {notInterestedError && (
                    <div
                      role="alert"
                      className="flex items-start gap-2 rounded-xl border border-rose-300 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-800"
                    >
                      <AlertTriangle className="h-4 w-4 shrink-0 text-rose-600 mt-0.5" />
                      <span className="min-w-0 break-words">{notInterestedError}</span>
                    </div>
                  )}

                  <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2 pt-1">
                    <button
                      type="button"
                      disabled={Boolean(busyId)}
                      onClick={closeNotInterestedModal}
                      className="min-h-[42px] w-full sm:w-auto rounded-full border border-slate-300/80 bg-white/75 hover:bg-white text-slate-700 px-4 py-2 text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50"
                    >
                      Cancelar
                    </button>
                    <button
                      type="submit"
                      disabled={Boolean(busyId) || notInterestedReason.trim().length < 3}
                      data-preserve-surface="true"
                      className="min-h-[42px] w-full sm:w-auto inline-flex items-center justify-center gap-1.5 rounded-full bg-gradient-to-r from-rose-600 to-red-700 hover:brightness-110 px-5 py-2 text-xs font-bold text-white shadow-md transition-all cursor-pointer touch-manipulation disabled:opacity-50"
                    >
                      <UserX className="h-4 w-4 shrink-0" />
                      <span>
                        {busyId === notInterestedLead.id
                          ? 'Guardando...'
                          : 'Confirmar No interesado'}
                      </span>
                    </button>
                  </div>
                </motion.form>
              </motion.div>
            )}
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
