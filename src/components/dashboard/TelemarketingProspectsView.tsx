import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Calendar,
  CalendarCheck2,
  Check,
  ChevronDown,
  Clock,
  Gift,
  History,
  MapPin,
  MessageCircle,
  MoonStar,
  PauseCircle,
  Phone,
  PhoneCall,
  QrCode,
  Search,
  StickyNote,
  Sun,
  Sunrise,
  X,
} from 'lucide-react';
import type {
  CallOutcome,
  Lead,
  ReferralPartner,
  ReposoHistoryEntry,
  TimeSlot,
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
import { LocationNavMenu } from './LocationNavMenu';
import { ProspectQualificationBadges } from './ProspectQualificationBadges';
import { RoleEmblemBadge, RoleSymbolSvg } from './RoleEmblem';
import { getRoleTheme } from './roleTheme';

interface TelemarketingProspectsViewProps {
  leads: Lead[];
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

function buildTelemarketingContactLinks(lead: Lead): { cleanTel: string; whatsappUrl?: string } {
  const cleanTel = (lead.phone || '').replace(/[^\d+]/g, '');
  const whatsappUrl = cleanTel
    ? `https://wa.me/${cleanTel.replace(/^\+/, '')}?text=${encodeURIComponent(
        `Hola ${lead.name}, te saludamos del equipo de Royal Prestige / Show de Cocina para coordinar tu obsequio "${lead.giftName || 'regalo especial'}" (Orden ${lead.claimCode}).`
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
  referrers = [],
  operatorName,
  onUpdateLead,
  onBusyChange,
}) => {
  const [search, setSearch] = useState('');
  const [queueFilter, setQueueFilter] = useState<QueueFilter>('all');

  // 2-step Agendar Cita modal state
  const [scheduleModal, setScheduleModal] = useState<{
    lead: Lead;
    step: 'pick' | 'confirm';
  } | null>(null);
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [selectedSlot, setSelectedSlot] = useState<TimeSlot | null>(null);
  const [selectedTime, setSelectedTime] = useState<string | null>(null);

  // Mandatory Reposo Reason modal state
  const [reposoModal, setReposoModal] = useState<Lead | null>(null);
  const [reposoReasonDraft, setReposoReasonDraft] = useState('');
  const [reposoModalError, setReposoModalError] = useState<string | null>(null);
  const [expandedHistoryIds, setExpandedHistoryIds] = useState<Record<string, boolean>>({});

  const [submittingId, setSubmittingId] = useState<string | null>(null);
  const [modalError, setModalError] = useState<string | null>(null);
  const [feedbackBanner, setFeedbackBanner] = useState<{
    type: 'success' | 'reposo' | 'error';
    text: string;
  } | null>(null);

  useEffect(() => {
    onBusyChange?.(Boolean(scheduleModal) || Boolean(reposoModal) || Boolean(submittingId));
    return () => onBusyChange?.(false);
  }, [scheduleModal, reposoModal, submittingId, onBusyChange]);

  useEffect(() => {
    if (!reposoModal) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !submittingId) {
        setReposoModal(null);
        setReposoReasonDraft('');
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
      const attr = resolveAttribution(lead);
      const sellerStr = `${attr.sellerName || ''} ${attr.code || ''}`.toLowerCase();
      return (
        name.includes(q) ||
        phone.includes(q) ||
        address.includes(q) ||
        eventName.includes(q) ||
        reposoReasonText.includes(q) ||
        sellerStr.includes(q) ||
        (claimCode
          ? claimCode.includes(rawCode) || claimCode.replace(/^otn-/, '').includes(rawCode)
          : false)
      );
    });
  }, [queueLeads, queueFilter, search, referrerLookup]);

  const handleOpenReposoModal = (lead: Lead) => {
    if (submittingId) return;
    setFeedbackBanner(null);
    setReposoModalError(null);
    setReposoReasonDraft('');
    setReposoModal(lead);
  };

  const handleCloseReposoModal = () => {
    if (submittingId) return;
    setReposoModalError(null);
    setReposoReasonDraft('');
    setReposoModal(null);
  };

  const handleApplyReposoQuickChip = (chip: string) => {
    setReposoModalError(null);
    setReposoReasonDraft((prev) => {
      const trimmed = prev.trim();
      if (!trimmed) return chip;
      if (trimmed.toLowerCase().includes(chip.toLowerCase())) return prev;
      return `${trimmed}. ${chip}`;
    });
  };

  const handleConfirmReposo = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!reposoModal || submittingId) return;
    const trimmed = reposoReasonDraft.trim();
    if (trimmed.length < 3) {
      setReposoModalError('Escribe un motivo de reposo válido (mínimo 3 caracteres).');
      return;
    }

    const targetLead = reposoModal;
    setSubmittingId(targetLead.id);
    setReposoModalError(null);
    setFeedbackBanner(null);
    try {
      await onUpdateLead(targetLead.id, {
        callOutcome: 'not_scheduled',
        reposoReason: trimmed,
      });
      setReposoModal(null);
      setReposoReasonDraft('');
      setFeedbackBanner({
        type: 'reposo',
        text: `"${targetLead.name}" marcado en Reposo · Motivo registrado: "${trimmed}". Permanece en naranja en tu panel para seguimiento.`,
      });
    } catch (err) {
      setReposoModalError(
        err instanceof Error
          ? err.message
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
    setScheduleModal({ lead, step: 'pick' });
  };

  const handleCloseScheduleModal = () => {
    if (submittingId) return;
    setModalError(null);
    setScheduleModal(null);
  };

  const handleContinueToConfirm = () => {
    if (!selectedDate || !selectedSlot) {
      setModalError('Debes seleccionar el día y la franja horaria antes de continuar.');
      return;
    }
    setModalError(null);
    setScheduleModal((prev) => (prev ? { ...prev, step: 'confirm' } : null));
  };

  const handleConfirmSchedule = async () => {
    if (!scheduleModal || submittingId || !selectedDate || !selectedSlot) return;
    const { lead } = scheduleModal;
    setSubmittingId(lead.id);
    setModalError(null);
    setFeedbackBanner(null);
    try {
      await onUpdateLead(lead.id, {
        callOutcome: 'scheduled',
        appointmentDate: selectedDate,
        appointmentSlot: selectedSlot,
        appointmentTime: selectedTime || null,
      });
      const formattedTime = formatAppointmentTime(selectedTime);
      setScheduleModal(null);
      setSelectedTime(null);
      setFeedbackBanner({
        type: 'success',
        text: `¡Cita agendada! "${lead.name}" (${formatAppointmentDate(selectedDate)} · ${formatTimeSlot(selectedSlot)}${formattedTime ? ` · ${formattedTime}` : ''}) salió de tu cola y ya aparece en el panel del Vendedor.`,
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
                  <strong className="text-orange-600">Reposo (naranja)</strong> y permanecerá aquí
                  para seguimiento. Al confirmar una <strong>Cita Agendada</strong>, pasará al panel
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
                    : 'border-rose-300/80 bg-rose-50/90 text-rose-950'
              }`}
            >
              <div className="flex items-start gap-2">
                {feedbackBanner.type === 'success' ? (
                  <Check className="h-4 w-4 shrink-0 text-emerald-600 mt-0.5" />
                ) : feedbackBanner.type === 'reposo' ? (
                  <PauseCircle className="h-4 w-4 shrink-0 text-orange-600 mt-0.5" />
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
                const { cleanTel, whatsappUrl } = buildTelemarketingContactLinks(lead);
                const attr = resolveAttribution(lead);
                const isBusy = submittingId === lead.id;
                const reposoHistory = getReposoHistory(lead);
                const latestReposoEntry =
                  reposoHistory.length > 0 ? reposoHistory[reposoHistory.length - 1] : null;
                const reposoReason = getLatestReposoReason(lead, reposoHistory);
                const reposoBy = (latestReposoEntry?.by || lead.calledBy || '').trim();
                const reposoAt = latestReposoEntry?.at || lead.calledAt;
                const historyOpen = Boolean(expandedHistoryIds[lead.id]);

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

                          {lead.giftName && (
                            <span className="inline-flex min-w-0 max-w-full items-center gap-1 text-[11px] sm:text-xs font-semibold text-[#0B4F6C]">
                              <Gift className="h-3 w-3 sm:h-3.5 sm:w-3.5 shrink-0 text-[#0891B2]" />
                              <span className="min-w-0 break-words">{lead.giftName}</span>
                            </span>
                          )}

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

                        {/* Desktop Quick Contact Bar (sm:+ preserved intact) */}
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
                        </div>
                      </div>

                      {/* Mobile 1-Row Thumb-Reachable Action Bar: Llamar + WhatsApp + Mapa + Agendar cita + En reposo */}
                      <div className="flex sm:hidden items-center gap-1.5 w-full pt-2 border-t border-[#0891B2]/18 min-w-0">
                        <div className="flex items-center gap-1 shrink-0">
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
                        </div>

                        <div className="flex flex-1 items-center gap-1.5 min-w-0">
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
                              onClick={() => handleOpenReposoModal(lead)}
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
                              onClick={() => handleOpenReposoModal(lead)}
                              className="inline-flex min-h-[36px] flex-1 min-w-0 items-center justify-center gap-1 rounded-xl border border-orange-400/90 bg-gradient-to-r from-orange-500/90 to-amber-600/90 hover:brightness-105 px-2 py-1 text-[11px] font-bold text-white whitespace-nowrap shadow-xs transition-all cursor-pointer disabled:opacity-50"
                            >
                              <PauseCircle className="h-3.5 w-3.5 shrink-0" />
                              <span className="truncate">{isBusy ? '...' : 'En reposo'}</span>
                            </button>
                          )}
                        </div>
                      </div>

                      {/* Desktop Two Telemarketing Disposition Buttons (sm:+ preserved intact) */}
                      <div className="hidden sm:grid sm:grid-cols-2 lg:flex lg:flex-col items-stretch gap-2 w-full lg:w-[215px] shrink-0 pt-2.5 lg:pt-0 border-t lg:border-t-0 border-[#0891B2]/18">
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
                            onClick={() => handleOpenReposoModal(lead)}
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
                            onClick={() => handleOpenReposoModal(lead)}
                            className="inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-xl border border-orange-400/90 bg-gradient-to-r from-orange-500/90 to-amber-600/90 hover:brightness-105 px-4 py-2 text-xs font-bold text-white text-center leading-snug shadow-xs transition-all cursor-pointer disabled:opacity-50"
                          >
                            <PauseCircle className="h-4 w-4 shrink-0" />
                            <span>{isBusy ? 'Guardando...' : 'Ya llamó · Reposo'}</span>
                          </button>
                        )}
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
                        ? 'Paso 1 de 2 · Fecha, Franja y Hora'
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
                      disabled={!selectedDate || !selectedSlot}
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
                      disabled={Boolean(submittingId)}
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

      {/* Mandatory "Motivo de Reposo" Modal (portaled to .dsb-theme-root) */}
      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {reposoModal && (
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
                  className="dsb-glass-strong relative w-full max-w-[calc(100vw-1.5rem)] sm:max-w-lg max-h-[90dvh] overflow-y-auto overscroll-contain rounded-[24px] sm:rounded-[26px] border border-orange-400/55 p-4 sm:p-6 shadow-2xl space-y-4"
                >
                  {/* Top orange accent strip */}
                  <div
                    aria-hidden="true"
                    data-preserve-surface="true"
                    className="pointer-events-none -mx-4 -mt-4 sm:-mx-6 sm:-mt-6 mb-1 h-1.5 bg-gradient-to-r from-orange-500 via-amber-400 to-orange-600"
                  />

                  {/* Modal Header */}
                  <div className="flex items-start justify-between gap-2.5 sm:gap-3">
                    <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
                      <div
                        data-preserve-surface="true"
                        className="flex h-10 w-10 sm:h-11 sm:w-11 shrink-0 items-center justify-center rounded-xl sm:rounded-2xl bg-gradient-to-br from-orange-500 to-amber-600 text-white shadow-sm"
                      >
                        <PauseCircle className="h-5 w-5" />
                      </div>
                      <div className="min-w-0">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-orange-600 block">
                          Nota Obligatoria · Seguimiento Telemarketing
                        </span>
                        <h3
                          id="telemarketing-reposo-title"
                          className="font-serif text-base sm:text-xl font-bold text-[#1F1714] leading-snug"
                        >
                          Colocar en Reposo
                        </h3>
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={Boolean(submittingId)}
                      onClick={handleCloseReposoModal}
                      aria-label="Cerrar ventana"
                      className="flex min-h-[42px] min-w-[42px] shrink-0 items-center justify-center rounded-full text-slate-500 hover:bg-orange-50 cursor-pointer"
                    >
                      <X className="h-5 w-5" />
                    </button>
                  </div>

                  {/* Prospect Summary */}
                  <div className="rounded-2xl border border-orange-300/65 bg-orange-50/75 px-3.5 py-2.5 text-xs space-y-1">
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-orange-800 shrink-0">Prospecto:</span>
                      <strong className="text-[#1F1714] text-right min-w-0 break-words">
                        {reposoModal.name}
                      </strong>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-orange-800 shrink-0">Teléfono:</span>
                      <span className="font-mono font-bold text-[#1F1714]">
                        {reposoModal.phone || 'Sin teléfono'}
                      </span>
                    </div>
                    {reposoModal.claimCode && (
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-orange-800 shrink-0">Orden:</span>
                        <span className="font-mono font-bold text-orange-800">
                          {reposoModal.claimCode}
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Quick Helper Chips for Mobile Speed */}
                  <div className="space-y-1.5">
                    <span className="block text-[11px] font-bold text-[#594133]">
                      Respuestas rápidas (toca para agregar):
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {REPOSO_QUICK_CHIPS.map((chip) => {
                        const alreadyIncluded = reposoReasonDraft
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
                                ? 'border-orange-400 bg-gradient-to-r from-orange-500 to-amber-600 text-white shadow-2xs'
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
                        Motivo de Reposo *
                      </label>
                      <span
                        className={`text-[10.5px] font-semibold tabular-nums ${
                          reposoReasonDraft.trim().length >= 3
                            ? 'text-emerald-700'
                            : 'text-orange-700'
                        }`}
                      >
                        {reposoReasonDraft.trim().length >= 3
                          ? `${reposoReasonDraft.trim().length} caracteres · Listo`
                          : `Mínimo 3 caracteres (${reposoReasonDraft.trim().length}/3)`}
                      </span>
                    </div>
                    <textarea
                      id="telemarketing-reposo-reason"
                      rows={3}
                      autoFocus
                      required
                      maxLength={500}
                      disabled={Boolean(submittingId)}
                      value={reposoReasonDraft}
                      onChange={(e) => {
                        setReposoReasonDraft(e.target.value);
                        setReposoModalError(null);
                      }}
                      placeholder="Ej. No contestó tras 2 intentos, pidió llamar el viernes en la tarde..."
                      className="w-full rounded-xl border border-orange-300/85 bg-white/90 px-3.5 py-2.5 text-base sm:text-sm text-[#1F1714] placeholder:text-[#8A7162] focus:border-orange-500 focus:bg-white focus:ring-4 focus:ring-orange-400/20 focus:outline-none resize-none transition-all"
                    />
                    <p className="text-[11px] text-[#6E5341] leading-relaxed">
                      Este motivo quedará guardado en la tarjeta del prospecto y en el historial
                      operativo para que todo el equipo sepa qué ocurrió en la llamada.
                    </p>
                  </div>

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
                      disabled={Boolean(submittingId) || reposoReasonDraft.trim().length < 3}
                      data-preserve-surface="true"
                      className="min-h-[44px] w-full sm:w-auto inline-flex items-center justify-center gap-1.5 rounded-full bg-gradient-to-r from-orange-500 to-amber-600 hover:brightness-105 px-5 py-2 text-xs font-bold text-white shadow cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed transition-all"
                    >
                      <PauseCircle className="h-4 w-4 shrink-0" />
                      <span>
                        {submittingId === reposoModal.id
                          ? 'Guardando...'
                          : 'Confirmar Reposo'}
                      </span>
                    </button>
                  </div>
                </motion.form>
              </motion.div>
            )}
          </AnimatePresence>,
          document.querySelector('.dsb-theme-root') ?? document.body
        )}
    </>
  );
};
