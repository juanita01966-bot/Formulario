import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertTriangle,
  CalendarCheck2,
  Check,
  CheckSquare,
  ChevronDown,
  Clock,
  Eye,
  EyeOff,
  Flag,
  Flame,
  KeyRound,
  MapPin,
  MessageCircle,
  PauseCircle,
  Phone,
  QrCode,
  RotateCcw,
  Search,
  Square,
  Star,
  Trash2,
  UserCheck,
  UserX,
  X,
} from 'lucide-react';
import type {
  GiftItem,
  Lead,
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
import { CustomAppointmentCalendar } from './CustomAppointmentCalendar';
import {
  AssignedGiftsChipList,
  GiftLightboxModal,
  formatLeadGiftNames,
} from './InteractiveGiftShowcasePicker';
import { LocationNavMenu } from './LocationNavMenu';
import { ProspectQualificationBadges } from './ProspectQualificationBadges';
import { getAppointmentStatusMeta, getLeadNotInterestedReason } from './appointmentStatus';
import { getRoleTheme } from './roleTheme';

export interface NotInterestedProspectsSectionProps {
  leads: Lead[];
  gifts?: GiftItem[];
  userRole: UserRole;
  currentUser?: { userId?: string; username?: string; displayName?: string; role: UserRole };
  allAccounts?: UserAccount[];
  onUpdateLead: (leadId: string, updates: UpdateLeadPayload) => Promise<void>;
  onDeleteLead: (leadId: string, adminPassword?: string) => Promise<void>;
  onNotify?: (type: 'success' | 'error' | 'info', message: string) => void;
  disabled?: boolean;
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

export const NotInterestedProspectsSection: React.FC<NotInterestedProspectsSectionProps> = ({
  leads,
  gifts = [],
  userRole,
  currentUser,
  allAccounts = [],
  onUpdateLead,
  onDeleteLead,
  onNotify,
  disabled = false,
}) => {
  const canManage = userRole === 'admin' || userRole === 'lider' || userRole === 'ai_manager';
  const isAiManager = userRole === 'ai_manager';

  const [expanded, setExpanded] = useState<boolean>(false);
  const [search, setSearch] = useState<string>('');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState<boolean>(false);
  const [deleteProgress, setDeleteProgress] = useState<{ done: number; total: number } | null>(
    null
  );
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [giftLightbox, setGiftLightbox] = useState<{
    gifts: GiftItem[];
    initialGiftId: string;
    title: string;
  } | null>(null);

  // Schedule modal (Agendar cita)
  const [scheduleLead, setScheduleLead] = useState<Lead | null>(null);
  const [scheduleDate, setScheduleDate] = useState<string | null>(null);
  const [scheduleSlot, setScheduleSlot] = useState<TimeSlot | null>(null);
  const [scheduleTime, setScheduleTime] = useState<string | null>(null);
  const [scheduleError, setScheduleError] = useState<string | null>(null);

  // Delete modal (single or bulk)
  const [deleteTargetLeads, setDeleteTargetLeads] = useState<Lead[] | null>(null);
  const [deletePassword, setDeletePassword] = useState<string>('');
  const [showDeletePassword, setShowDeletePassword] = useState<boolean>(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const roleTheme = getRoleTheme(userRole);
  const notInterestedMeta = getAppointmentStatusMeta('not_interested');

  const notInterestedLeads = useMemo(
    () => leads.filter((l) => l.callOutcome === 'not_interested'),
    [leads]
  );

  // Prune selection when leads change
  useEffect(() => {
    const validSet = new Set(notInterestedLeads.map((l) => l.id));
    setSelectedIds((prev) => {
      const next = prev.filter((id) => validSet.has(id));
      return next.length === prev.length ? prev : next;
    });
  }, [notInterestedLeads]);

  // Escape key closes open modals cleanly
  useEffect(() => {
    if (!scheduleLead && !deleteTargetLeads) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (scheduleLead && !busyId) {
        setScheduleLead(null);
        setScheduleError(null);
      } else if (deleteTargetLeads && !isDeleting) {
        setDeleteTargetLeads(null);
        setDeletePassword('');
        setShowDeletePassword(false);
        setDeleteError(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [scheduleLead, deleteTargetLeads, busyId, isDeleting]);

  const sellerByCodeOrId = useMemo(() => {
    const byReferrerId = new Map<string, { name: string; tag: string }>();
    const byCode = new Map<string, { name: string; tag: string }>();
    for (const acc of allAccounts) {
      const code = (acc.tag || '').trim().toUpperCase();
      if (acc.referrerId) {
        byReferrerId.set(acc.referrerId, { name: acc.displayName, tag: code });
      }
      if (code) {
        byCode.set(code, { name: acc.displayName, tag: code });
      }
    }
    return { byReferrerId, byCode };
  }, [allAccounts]);

  const resolveSellerLabel = (lead: Lead): string | null => {
    const code = (lead.referralCode || '').trim().toUpperCase();
    const matched =
      (lead.referrerId ? sellerByCodeOrId.byReferrerId.get(lead.referrerId) : undefined) ||
      (code ? sellerByCodeOrId.byCode.get(code) : undefined);
    const name = matched?.name || lead.referrerName || '';
    const finalCode = code || matched?.tag || '';
    if (!name && !finalCode) return null;
    if (name && finalCode) return `${name} · ${finalCode}`;
    return name || finalCode;
  };

  const filteredLeads = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return notInterestedLeads;
    const rawCode = q.replace(/^#/, '');
    return notInterestedLeads.filter((lead) => {
      const name = (lead.name || '').toLowerCase();
      const phone = (lead.phone || '').toLowerCase();
      const address = (lead.address || '').toLowerCase();
      const claimCode = (lead.claimCode || '').toLowerCase();
      const reason = getLeadNotInterestedReason(lead).toLowerCase();
      const by = (
        lead.notInterestedBy ||
        lead.qualification?.notInterestedBy ||
        lead.calledBy ||
        ''
      ).toLowerCase();
      const sellerLabel = (resolveSellerLabel(lead) || '').toLowerCase();
      const giftText = formatLeadGiftNames(lead, gifts).toLowerCase();
      return (
        name.includes(q) ||
        phone.includes(q) ||
        address.includes(q) ||
        reason.includes(q) ||
        by.includes(q) ||
        sellerLabel.includes(q) ||
        giftText.includes(q) ||
        (claimCode
          ? claimCode.includes(rawCode) || claimCode.replace(/^otn-/, '').includes(rawCode)
          : false)
      );
    });
  }, [notInterestedLeads, search, gifts, sellerByCodeOrId]);

  if (!canManage) {
    return null;
  }

  const selectedSet = new Set(selectedIds);
  const filteredIds = filteredLeads.map((l) => l.id);
  const allFilteredSelected =
    filteredIds.length > 0 && filteredIds.every((id) => selectedSet.has(id));
  const anyBusy = disabled || Boolean(busyId) || isDeleting;

  const handleToggleSelectLead = (leadId: string) => {
    setSelectedIds((prev) =>
      prev.includes(leadId) ? prev.filter((id) => id !== leadId) : [...prev, leadId]
    );
  };

  const handleToggleSelectAll = () => {
    if (allFilteredSelected) {
      const removeSet = new Set(filteredIds);
      setSelectedIds((prev) => prev.filter((id) => !removeSet.has(id)));
    } else {
      setSelectedIds((prev) => Array.from(new Set([...prev, ...filteredIds])));
    }
  };

  const handleReturnToTelemarketing = async (lead: Lead) => {
    if (anyBusy) return;
    setErrorMsg(null);
    setBusyId(lead.id);
    try {
      await onUpdateLead(lead.id, { callOutcome: 'pending' });
      onNotify?.('success', `"${lead.name}" devuelto a la cola de Telemarketing.`);
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'No se pudo devolver el prospecto a Telemarketing.';
      setErrorMsg(msg);
      onNotify?.('error', msg);
    } finally {
      setBusyId(null);
    }
  };

  const handleMoveToReposo = async (lead: Lead) => {
    if (anyBusy) return;
    setErrorMsg(null);
    setBusyId(lead.id);
    const existingReason =
      getLeadNotInterestedReason(lead) ||
      (lead.reposoReason || lead.qualification?.reposoReason || '').trim() ||
      'Movido a reposo desde No Interesados';
    try {
      await onUpdateLead(lead.id, {
        callOutcome: 'not_scheduled',
        reposoReason: existingReason,
      });
      onNotify?.('info', `"${lead.name}" movido a En Reposo para seguimiento de Telemarketing.`);
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'No se pudo mover el prospecto a En Reposo.';
      setErrorMsg(msg);
      onNotify?.('error', msg);
    } finally {
      setBusyId(null);
    }
  };

  const handleOpenScheduleModal = (lead: Lead) => {
    if (anyBusy) return;
    setScheduleError(null);
    setScheduleDate(lead.appointmentDate ?? null);
    setScheduleSlot(lead.appointmentSlot ?? lead.qualification?.preferredTimeSlot ?? null);
    setScheduleTime(lead.appointmentTime ?? lead.qualification?.appointmentTime ?? null);
    setScheduleLead(lead);
  };

  const handleConfirmSchedule = async () => {
    if (!scheduleLead || anyBusy) return;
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
      const leadName = scheduleLead.name;
      setScheduleLead(null);
      setScheduleTime(null);
      onNotify?.(
        'success',
        `Cita agendada para "${leadName}" (${formatAppointmentDate(scheduleDate)} · ${formatTimeSlot(scheduleSlot)}).`
      );
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'No se pudo agendar la cita del prospecto.';
      setScheduleError(msg);
    } finally {
      setBusyId(null);
    }
  };

  const handleOpenDeleteModal = (targets: Lead[]) => {
    if (anyBusy || targets.length === 0) return;
    setDeleteError(null);
    setDeletePassword('');
    setShowDeletePassword(false);
    setDeleteProgress(null);
    setDeleteTargetLeads(targets);
  };

  const handleCloseDeleteModal = () => {
    if (isDeleting) return;
    setDeleteTargetLeads(null);
    setDeletePassword('');
    setShowDeletePassword(false);
    setDeleteError(null);
    setDeleteProgress(null);
  };

  const handleConfirmDelete = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!deleteTargetLeads || deleteTargetLeads.length === 0 || isDeleting) return;
    const trimmedPassword = deletePassword.trim();
    if (!isAiManager && !trimmedPassword) {
      setDeleteError('Ingresa tu contraseña o la contraseña de AI Manager para confirmar.');
      return;
    }

    setDeleteError(null);
    setIsDeleting(true);
    const total = deleteTargetLeads.length;
    setDeleteProgress({ done: 0, total });

    let deletedCount = 0;
    const deletedIds: string[] = [];

    try {
      for (const target of deleteTargetLeads) {
        await onDeleteLead(target.id, isAiManager ? undefined : trimmedPassword);
        deletedCount += 1;
        deletedIds.push(target.id);
        setDeleteProgress({ done: deletedCount, total });
      }
      const deletedSet = new Set(deletedIds);
      setSelectedIds((prev) => prev.filter((id) => !deletedSet.has(id)));
      const singleName = total === 1 ? deleteTargetLeads[0]?.name : null;
      setDeleteTargetLeads(null);
      setDeletePassword('');
      setShowDeletePassword(false);
      setDeleteProgress(null);
      onNotify?.(
        'success',
        singleName
          ? `"${singleName}" eliminado definitivamente.`
          : `${deletedCount} clientes no interesados eliminados definitivamente.`
      );
    } catch (err) {
      if (deletedIds.length > 0) {
        const deletedSet = new Set(deletedIds);
        setSelectedIds((prev) => prev.filter((id) => !deletedSet.has(id)));
        setDeleteTargetLeads((prev) => (prev ? prev.filter((l) => !deletedSet.has(l.id)) : null));
      }
      const msg =
        err instanceof Error
          ? err.message
          : 'No se pudo completar la eliminación. Verifica la contraseña e intenta de nuevo.';
      setDeleteError(
        deletedCount > 0
          ? `Se eliminaron ${deletedCount} de ${total}, pero ocurrió un error: ${msg}`
          : msg
      );
    } finally {
      setIsDeleting(false);
    }
  };

  const selectedLeadsToDelete = notInterestedLeads.filter((l) => selectedSet.has(l.id));
  const actorRoleLabel =
    currentUser?.role === 'lider'
      ? 'Propietario'
      : currentUser?.role === 'admin'
        ? 'Distribuidor'
        : 'AI Manager';

  return (
    <>
      <section
        aria-label="Clientes No Interesados (Decisión Administrativa)"
        className="dsb-glass rounded-[16px] sm:rounded-[20px] overflow-hidden border border-rose-400/65 shadow-[0_12px_28px_-18px_rgba(190,18,60,0.22)]"
        style={{
          boxShadow: `0 12px 28px -18px ${roleTheme.glowRgba}, inset 0 1px 0 rgba(244,63,94,0.22)`,
        }}
      >
        {/* Collapsible Header Bar */}
        <button
          type="button"
          aria-expanded={expanded}
          onClick={() => setExpanded((prev) => !prev)}
          className="w-full min-h-[42px] sm:min-h-[48px] px-3 sm:px-5 py-2 sm:py-3 flex items-center justify-between gap-2 sm:gap-2.5 bg-gradient-to-r from-rose-50/85 via-white/75 to-rose-50/60 text-left cursor-pointer hover:bg-rose-50 transition-colors"
        >
          <div className="flex items-center gap-2 sm:gap-2.5 min-w-0 flex-1">
            <div
              data-preserve-surface="true"
              className="flex h-7 w-7 sm:h-8 sm:w-8 shrink-0 items-center justify-center rounded-lg sm:rounded-xl bg-gradient-to-br from-rose-600 to-red-700 border border-rose-300/60 text-white shadow-xs"
            >
              <UserX className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            </div>
            <div className="flex flex-wrap items-center gap-x-1.5 sm:gap-x-2 gap-y-0.5 min-w-0">
              <h2 className="font-serif text-[13.5px] sm:text-base font-bold text-[#1F1714] leading-snug">
                Clientes No Interesados
              </h2>
              <span
                data-preserve-surface="true"
                className={`inline-flex items-center rounded-full border px-2 sm:px-2.5 py-0.5 text-[10.5px] sm:text-[11px] font-bold text-white tabular-nums shadow-2xs ${
                  notInterestedLeads.length > 0
                    ? 'bg-rose-600 border-rose-300/60'
                    : 'bg-slate-600 border-slate-400/50'
                }`}
              >
                {notInterestedLeads.length}{' '}
                {notInterestedLeads.length === 1 ? 'cliente' : 'clientes'}
              </span>
              <span className="hidden md:inline text-xs text-[#6B5447] truncate">
                · Descartados por Telemarketing (decidir si devolver, mover a reposo, agendar o
                eliminar)
              </span>
            </div>
          </div>

          <div
            className={`inline-flex min-h-[28px] sm:min-h-[34px] items-center justify-center gap-1 sm:gap-1.5 rounded-full border border-white/65 bg-white/65 px-2.5 sm:px-3 py-0.5 sm:py-1 text-[11px] sm:text-xs font-bold shrink-0 shadow-2xs ${roleTheme.textAccent}`}
          >
            <span className="sm:hidden">{expanded ? 'Ocultar' : 'Ver'}</span>
            <span className="hidden sm:inline">{expanded ? 'Ocultar lista' : 'Ver lista'}</span>
            <ChevronDown
              className={`h-3.5 w-3.5 shrink-0 transition-transform duration-200 ${
                expanded ? 'rotate-180' : ''
              }`}
            />
          </div>
        </button>

        {/* Expandable Body */}
        <AnimatePresence initial={false}>
          {expanded && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
              className="overflow-hidden border-t border-rose-400/35"
            >
              <div className="p-2.5 sm:p-5 space-y-2.5 sm:space-y-3.5">
                {errorMsg && (
                  <div className="flex items-start justify-between gap-2 rounded-xl border border-rose-300 bg-rose-50/90 px-3 py-2 sm:px-3.5 sm:py-2.5 text-xs font-semibold text-rose-800">
                    <div className="flex items-start gap-2 min-w-0">
                      <AlertTriangle className="h-4 w-4 shrink-0 text-rose-600 mt-0.5" />
                      <span className="min-w-0 break-words">{errorMsg}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setErrorMsg(null)}
                      aria-label="Cerrar error"
                      className="text-rose-700 hover:opacity-80 cursor-pointer shrink-0"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                )}

                {notInterestedLeads.length === 0 ? (
                  <div className="dsb-glass-subtle rounded-2xl border border-dashed border-rose-400/55 py-5 sm:py-8 px-3 sm:px-4 text-center">
                    <p className="font-serif text-sm sm:text-base font-semibold text-[#4B362A]">
                      No hay clientes marcados como No Interesados
                    </p>
                    <p className="mt-1 text-xs text-[#7B6253]">
                      Cuando Telemarketing marque a un prospecto como “Cliente no interesado”,
                      aparecerá aquí para que puedas reactivarlo, agendarlo o eliminarlo.
                    </p>
                  </div>
                ) : (
                  <>
                    {/* Search + Bulk Select Controls */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div className="relative flex-1 max-w-md">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 sm:h-4 sm:w-4 text-rose-600" />
                        <input
                          type="text"
                          value={search}
                          onChange={(e) => setSearch(e.target.value)}
                          placeholder="Buscar por nombre, teléfono, motivo o Nº de orden..."
                          className="w-full min-h-[38px] sm:min-h-[42px] rounded-xl border border-rose-300/75 bg-white/85 py-1.5 sm:py-2 pl-9 pr-3 text-sm text-[#1F1714] placeholder:text-[#8A7162] focus:border-rose-500 focus:bg-white focus:ring-2 focus:ring-rose-400/20 focus:outline-none transition-all"
                        />
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                        <button
                          type="button"
                          disabled={anyBusy || filteredLeads.length === 0}
                          onClick={handleToggleSelectAll}
                          className="inline-flex min-h-[36px] sm:min-h-[40px] items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white/85 hover:bg-stone-100 px-3 py-1.5 text-xs font-bold text-slate-700 transition-colors cursor-pointer disabled:opacity-50"
                        >
                          {allFilteredSelected ? (
                            <CheckSquare className="h-3.5 w-3.5 shrink-0 text-rose-600" />
                          ) : (
                            <Square className="h-3.5 w-3.5 shrink-0 text-slate-500" />
                          )}
                          <span>
                            {allFilteredSelected ? 'Deseleccionar todos' : 'Seleccionar todos'}
                          </span>
                        </button>

                        {selectedLeadsToDelete.length > 0 && (
                          <button
                            type="button"
                            disabled={anyBusy}
                            data-preserve-surface="true"
                            onClick={() => handleOpenDeleteModal(selectedLeadsToDelete)}
                            className="inline-flex min-h-[36px] sm:min-h-[40px] items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-rose-600 to-red-700 hover:brightness-105 px-3.5 py-1.5 text-xs font-bold text-white shadow-xs transition-all cursor-pointer disabled:opacity-50"
                          >
                            <Trash2 className="h-3.5 w-3.5 shrink-0" />
                            <span>
                              Eliminar seleccionados ({selectedLeadsToDelete.length})
                            </span>
                          </button>
                        )}
                      </div>
                    </div>

                    {filteredLeads.length === 0 ? (
                      <div className="dsb-glass-subtle rounded-2xl border border-dashed border-rose-300/60 py-6 px-4 text-center">
                        <p className="text-sm font-semibold text-[#4B362A]">
                          Sin coincidencias para “{search.trim()}”
                        </p>
                      </div>
                    ) : (
                      <div className="space-y-2 sm:space-y-2.5">
                        {filteredLeads.map((lead) => {
                          const isSelected = selectedSet.has(lead.id);
                          const isBusy = busyId === lead.id;
                          const reason = getLeadNotInterestedReason(lead);
                          const reasonBy = (
                            lead.notInterestedBy ||
                            lead.qualification?.notInterestedBy ||
                            lead.calledBy ||
                            ''
                          ).trim();
                          const reasonAt =
                            lead.notInterestedAt ||
                            lead.qualification?.notInterestedAt ||
                            lead.calledAt;
                          const sellerLabel = resolveSellerLabel(lead);
                          const cleanTel = (lead.phone || '').replace(/[^\d+]/g, '');
                          const giftNamesLabel = formatLeadGiftNames(lead, gifts);
                          const whatsappUrl = cleanTel
                            ? `https://wa.me/${cleanTel.replace(/^\+/, '')}?text=${encodeURIComponent(
                                `Hola ${lead.name}, te saludamos de Royal Prestige / Show de Cocina respecto a tu registro${giftNamesLabel ? ` y obsequio "${giftNamesLabel}"` : ''} (Orden ${lead.claimCode}).`
                              )}`
                            : undefined;

                          return (
                            <motion.div
                              key={lead.id}
                              layout
                              initial={{ opacity: 0, y: 6 }}
                              animate={{ opacity: 1, y: 0 }}
                              exit={{ opacity: 0, y: -6 }}
                              transition={{ duration: 0.2 }}
                              className={`relative overflow-hidden dsb-glass-subtle min-w-0 max-w-full rounded-[16px] sm:rounded-2xl border-2 p-2.5 sm:p-4 flex flex-col gap-2.5 sm:gap-3 transition-colors ${
                                isSelected
                                  ? 'border-rose-500 shadow-[0_10px_26px_-14px_rgba(225,29,72,0.38)]'
                                  : 'border-rose-400/55'
                              }`}
                            >
                              {/* Subtle rose accent wash compatible across all 3 DSB themes */}
                              <span
                                aria-hidden="true"
                                data-preserve-surface="true"
                                className="pointer-events-none absolute inset-0 bg-gradient-to-r from-rose-500/10 via-rose-400/5 to-transparent"
                              />

                              <div className="relative z-10 flex items-start gap-2.5 min-w-0">
                                {/* Bulk Select Checkbox */}
                                <button
                                  type="button"
                                  role="checkbox"
                                  aria-checked={isSelected}
                                  aria-label={`Seleccionar a ${lead.name}`}
                                  disabled={anyBusy}
                                  onClick={() => handleToggleSelectLead(lead.id)}
                                  data-preserve-surface={isSelected ? 'true' : undefined}
                                  className={`mt-0.5 flex h-7 w-7 sm:h-6 sm:w-6 shrink-0 items-center justify-center rounded-lg border transition-all cursor-pointer disabled:opacity-50 ${
                                    isSelected
                                      ? 'border-rose-500 bg-rose-600 text-white shadow-2xs'
                                      : 'border-rose-300/85 bg-white/85 text-transparent hover:border-rose-500'
                                  }`}
                                >
                                  <Check className="h-3.5 w-3.5 stroke-[3]" />
                                </button>

                                <div className="min-w-0 flex-1 space-y-1.5 sm:space-y-2">
                                  {/* Title + Pills */}
                                  <div className="flex flex-wrap items-center gap-1 sm:gap-2 min-w-0">
                                    <h3 className="text-[13.5px] sm:text-[15px] font-bold text-[#1F1714] min-w-0 max-w-full break-words">
                                      {lead.name}
                                    </h3>
                                    {lead.claimCode && (
                                      <span className="max-w-full break-words rounded-md bg-white/80 border border-rose-300/70 px-1.5 sm:px-2 py-0.5 font-mono text-[10px] sm:text-[10.5px] font-bold text-rose-900">
                                        Orden {lead.claimCode}
                                      </span>
                                    )}
                                    <span
                                      data-preserve-surface={
                                        notInterestedMeta.preserveSurface ? 'true' : undefined
                                      }
                                      className={`inline-flex items-center gap-1 rounded-full border px-2 sm:px-2.5 py-0.5 text-[10px] font-bold ${notInterestedMeta.pillClassName}`}
                                    >
                                      <span
                                        className={`h-1.5 w-1.5 rounded-full shrink-0 ${notInterestedMeta.dotClassName}`}
                                      />
                                      {notInterestedMeta.label}
                                    </span>
                                    {!(
                                      Boolean(lead.hasDemo) ||
                                      Boolean(lead.hasOrder) ||
                                      lead.category === 'demo' ||
                                      lead.category === 'orden' ||
                                      lead.category === 'ambas'
                                    ) &&
                                      (lead.priorityLevel ?? lead.qualification?.priorityLevel) ===
                                        1 && (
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
                                      (lead.priorityLevel ?? lead.qualification?.priorityLevel) ===
                                        2 && (
                                      <span
                                        data-preserve-surface="true"
                                        className="inline-flex items-center gap-1 rounded-full border border-sky-300/75 bg-gradient-to-r from-[#0369A1] via-[#0891B2] to-[#0D9488] px-2 py-0.5 text-[10px] font-bold text-white shadow-2xs"
                                      >
                                        <Flag className="h-3 w-3 shrink-0" />
                                        Nivel 2 · Estándar
                                      </span>
                                    )}
                                    {sellerLabel && (
                                      <span className="inline-flex max-w-full min-w-0 items-center gap-1 rounded-full border border-[#3F5432]/30 bg-[#E6EEDB]/80 px-2 py-0.5 text-[10.5px] font-bold text-[#2B3A24]">
                                        <QrCode className="h-3 w-3 shrink-0 text-[#3F5432]" />
                                        <span className="min-w-0 break-words">{sellerLabel}</span>
                                      </span>
                                    )}
                                  </div>

                                  {/* Phone & Metadata */}
                                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#594336] min-w-0">
                                    <span className="font-mono font-semibold break-all">
                                      {lead.phone}
                                    </span>
                                    {reasonBy && (
                                      <span className="inline-flex min-w-0 max-w-full items-center gap-1">
                                        <UserCheck className="h-3 w-3 shrink-0 text-rose-600" />
                                        <span className="min-w-0 break-words">
                                          Marcado por:{' '}
                                          <strong className="text-[#1F1714]">{reasonBy}</strong>
                                        </span>
                                      </span>
                                    )}
                                    <span className="inline-flex items-center gap-1">
                                      <Clock className="h-3 w-3 shrink-0 text-[#8A7162]" />
                                      {formatDateTime(reasonAt || lead.createdAt)}
                                    </span>
                                  </div>

                                  {lead.address && (
                                    <p className="flex items-start gap-1.5 w-full min-w-0 text-xs text-[#594336]">
                                      <MapPin className="h-3.5 w-3.5 shrink-0 text-rose-600 mt-0.5" />
                                      <span className="min-w-0 break-words">{lead.address}</span>
                                    </p>
                                  )}

                                  {/* Highlighted Motivo de No Interesado */}
                                  <div className="rounded-xl border border-rose-300/85 bg-rose-50/90 px-2.5 sm:px-3 py-2 text-xs text-rose-950 space-y-1 min-w-0 max-w-full">
                                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                                      <span className="inline-flex items-center gap-1 text-[10.5px] font-bold uppercase tracking-wide text-rose-800">
                                        <UserX className="h-3.5 w-3.5 shrink-0 text-rose-600" />
                                        Motivo de No Interesado
                                      </span>
                                      {(reasonBy || reasonAt) && (
                                        <span className="text-[11px] font-medium text-rose-700">
                                          {reasonBy ? `por ${reasonBy}` : ''}
                                          {reasonBy && reasonAt ? ' · ' : ''}
                                          {reasonAt ? formatDateTime(reasonAt) : ''}
                                        </span>
                                      )}
                                    </div>
                                    <p className="min-w-0 break-words leading-relaxed font-semibold whitespace-pre-wrap">
                                      {reason ? `“${reason}”` : 'Sin motivo especificado.'}
                                    </p>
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

                                  <ProspectQualificationBadges
                                    lead={lead}
                                    compact
                                    showAppointment={false}
                                    hideNotInterestedNote
                                  />

                                  {/* Quick Contact Row */}
                                  <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-stretch sm:items-center gap-1.5 sm:gap-2 pt-0.5">
                                    <a
                                      href={cleanTel ? `tel:${cleanTel}` : undefined}
                                      className={`inline-flex min-h-[36px] items-center justify-center gap-1.5 rounded-lg border border-rose-300/75 bg-rose-50 px-2.5 py-1 text-[11.5px] sm:text-xs font-semibold text-rose-900 hover:bg-rose-100 transition-colors ${
                                        whatsappUrl ? '' : 'col-span-2 sm:col-span-1'
                                      }`}
                                    >
                                      <Phone className="h-3.5 w-3.5 shrink-0 text-rose-600" />
                                      <span>Llamar</span>
                                    </a>
                                    {whatsappUrl && (
                                      <a
                                        href={whatsappUrl}
                                        target="_blank"
                                        rel="noreferrer"
                                        className="inline-flex min-h-[36px] items-center justify-center gap-1.5 rounded-lg border border-emerald-300/80 bg-emerald-50/85 px-2.5 py-1 text-[11.5px] sm:text-xs font-semibold text-emerald-800 hover:bg-emerald-100 transition-colors"
                                      >
                                        <MessageCircle className="h-3.5 w-3.5 shrink-0" />
                                        <span>WhatsApp</span>
                                      </a>
                                    )}
                                    <LocationNavMenu
                                      address={lead.address}
                                      coords={lead.qualification?.addressCoords}
                                      size="sm"
                                      className="col-span-2 sm:col-span-1 min-h-[36px] w-full sm:w-auto [&>button]:w-full sm:[&>button]:w-auto [&>button]:min-h-[36px]"
                                    />
                                  </div>
                                </div>
                              </div>

                              {/* 4 Clear Decision Buttons */}
                              <div className="relative z-10 grid grid-cols-2 lg:grid-cols-4 gap-1.5 sm:gap-2 pt-2 border-t border-rose-400/30">
                                <button
                                  type="button"
                                  disabled={anyBusy}
                                  onClick={() => handleReturnToTelemarketing(lead)}
                                  className="inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-xl border border-sky-300/80 bg-sky-50/85 hover:bg-sky-100 px-2.5 py-1.5 text-[11px] sm:text-xs font-bold text-sky-800 text-center leading-tight transition-colors cursor-pointer disabled:opacity-50"
                                >
                                  <RotateCcw className="h-3.5 w-3.5 shrink-0" />
                                  <span className="truncate">
                                    {isBusy ? 'Actualizando...' : 'Devolver a TM'}
                                  </span>
                                </button>

                                <button
                                  type="button"
                                  disabled={anyBusy}
                                  onClick={() => handleMoveToReposo(lead)}
                                  className="inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-xl border border-orange-300/85 bg-orange-50/90 hover:bg-orange-100 px-2.5 py-1.5 text-[11px] sm:text-xs font-bold text-orange-800 text-center leading-tight transition-colors cursor-pointer disabled:opacity-50"
                                >
                                  <PauseCircle className="h-3.5 w-3.5 shrink-0" />
                                  <span className="truncate">
                                    {isBusy ? 'Actualizando...' : 'Mover a Reposo'}
                                  </span>
                                </button>

                                <button
                                  type="button"
                                  disabled={anyBusy}
                                  data-preserve-surface="true"
                                  onClick={() => handleOpenScheduleModal(lead)}
                                  className="inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 px-2.5 py-1.5 text-[11px] sm:text-xs font-bold text-white text-center leading-tight shadow-2xs transition-colors cursor-pointer disabled:opacity-50"
                                >
                                  <CalendarCheck2 className="h-3.5 w-3.5 shrink-0" />
                                  <span className="truncate">
                                    {isBusy ? 'Actualizando...' : 'Agendar cita'}
                                  </span>
                                </button>

                                <button
                                  type="button"
                                  disabled={anyBusy}
                                  onClick={() => handleOpenDeleteModal([lead])}
                                  className="inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-xl border border-rose-300/85 bg-rose-50/90 hover:bg-rose-100 px-2.5 py-1.5 text-[11px] sm:text-xs font-bold text-rose-800 text-center leading-tight transition-colors cursor-pointer disabled:opacity-50"
                                >
                                  <Trash2 className="h-3.5 w-3.5 shrink-0 text-rose-600" />
                                  <span className="truncate">Eliminar</span>
                                </button>
                              </div>
                            </motion.div>
                          );
                        })}
                      </div>
                    )}
                  </>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </section>

      {/* Portaled Schedule Modal (Agendar cita from No Interesados) */}
      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {scheduleLead && (
              <motion.div
                role="dialog"
                aria-modal="true"
                aria-labelledby="not-interested-schedule-title"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="fixed inset-0 z-[9500] flex items-center justify-center bg-[#1c1009]/65 backdrop-blur-sm p-3 sm:p-4 overflow-y-auto overscroll-contain"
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
                        Reactivar de No Interesados a Cita Agendada
                      </span>
                      <h3
                        id="not-interested-schedule-title"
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
                    <div className="rounded-xl border border-emerald-400/40 bg-emerald-50/85 px-3.5 py-2.5 text-xs font-semibold text-emerald-900">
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
                      className="min-h-[40px] sm:min-h-[42px] w-full sm:w-auto rounded-full border border-slate-300/80 bg-white/80 hover:bg-stone-100 text-slate-700 px-4 py-2 text-xs font-semibold transition-colors cursor-pointer"
                    >
                      Cancelar
                    </button>
                    <button
                      type="button"
                      disabled={Boolean(busyId) || !scheduleDate || !scheduleSlot}
                      data-preserve-surface="true"
                      onClick={handleConfirmSchedule}
                      className="min-h-[40px] sm:min-h-[42px] w-full sm:w-auto inline-flex items-center justify-center gap-1.5 rounded-full bg-emerald-600 hover:bg-emerald-700 px-5 py-2 text-xs font-bold text-white shadow cursor-pointer disabled:opacity-50"
                    >
                      <Check className="h-4 w-4" />
                      <span>{busyId ? 'Agendando...' : 'Confirmar y Agendar Cita'}</span>
                    </button>
                  </div>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>,
          document.querySelector('.dsb-theme-root') ?? document.body
        )}

      {/* Portaled Delete Confirmation / Password Modal (Single or Bulk) */}
      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {deleteTargetLeads && deleteTargetLeads.length > 0 && (
              <motion.div
                role="dialog"
                aria-modal="true"
                aria-labelledby="not-interested-delete-title"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="fixed inset-0 z-[9600] flex items-center justify-center bg-black/60 backdrop-blur-sm p-3 sm:p-4 overflow-y-auto overscroll-contain"
                onClick={handleCloseDeleteModal}
              >
                <motion.form
                  initial={{ opacity: 0, scale: 0.94, y: 12 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.96, y: 8 }}
                  onClick={(e) => e.stopPropagation()}
                  onSubmit={handleConfirmDelete}
                  className="dsb-glass-strong relative w-full max-w-[calc(100vw-1.5rem)] sm:max-w-md max-h-[90dvh] overflow-y-auto overscroll-contain rounded-[24px] border border-rose-400/60 p-4 sm:p-6 shadow-2xl space-y-4"
                >
                  <div
                    aria-hidden="true"
                    data-preserve-surface="true"
                    className="pointer-events-none -mx-4 -mt-4 sm:-mx-6 sm:-mt-6 mb-1 h-1.5 bg-gradient-to-r from-rose-600 via-red-500 to-rose-700"
                  />

                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div
                        data-preserve-surface="true"
                        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-rose-600 to-red-700 text-white shadow-sm"
                      >
                        <Trash2 className="h-5 w-5" />
                      </div>
                      <div className="min-w-0">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-rose-700 block">
                          Acción irreversible · {actorRoleLabel}
                        </span>
                        <h3
                          id="not-interested-delete-title"
                          className="font-serif text-base sm:text-lg font-bold text-[#1F1714] leading-snug"
                        >
                          {deleteTargetLeads.length === 1
                            ? 'Eliminar cliente no interesado'
                            : `Eliminar ${deleteTargetLeads.length} clientes seleccionados`}
                        </h3>
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={isDeleting}
                      onClick={handleCloseDeleteModal}
                      aria-label="Cerrar confirmación"
                      className="flex min-h-[38px] min-w-[38px] shrink-0 items-center justify-center rounded-full text-slate-500 hover:bg-rose-50 cursor-pointer"
                    >
                      <X className="h-5 w-5" />
                    </button>
                  </div>

                  <div className="rounded-xl border border-rose-300/75 bg-rose-50/85 p-3 text-xs text-rose-900 space-y-1.5">
                    {deleteTargetLeads.length === 1 ? (
                      <p className="leading-relaxed">
                        ¿Seguro que deseas eliminar definitivamente a{' '}
                        <strong className="text-rose-950">{deleteTargetLeads[0].name}</strong> (
                        <span className="font-mono">{deleteTargetLeads[0].phone}</span>)? Esta
                        acción no se puede deshacer.
                      </p>
                    ) : (
                      <>
                        <p className="leading-relaxed font-semibold">
                          Se eliminarán definitivamente {deleteTargetLeads.length} prospectos de la
                          base de datos:
                        </p>
                        <ul className="max-h-28 overflow-y-auto space-y-0.5 pl-4 list-disc text-[11px]">
                          {deleteTargetLeads.slice(0, 12).map((lead) => (
                            <li key={lead.id} className="truncate">
                              <strong>{lead.name}</strong> · {lead.phone}
                            </li>
                          ))}
                          {deleteTargetLeads.length > 12 && (
                            <li className="italic">
                              y {deleteTargetLeads.length - 12} más...
                            </li>
                          )}
                        </ul>
                      </>
                    )}
                  </div>

                  {!isAiManager && (
                    <div className="space-y-1.5">
                      <label
                        htmlFor="not-interested-delete-password"
                        className="inline-flex items-center gap-1.5 text-xs font-bold text-[#1F1714]"
                      >
                        <KeyRound className="h-3.5 w-3.5 text-rose-600" />
                        <span>Contraseña de autorización ({actorRoleLabel} o AI Manager)</span>
                      </label>
                      <div className="relative">
                        <input
                          id="not-interested-delete-password"
                          type={showDeletePassword ? 'text' : 'password'}
                          autoFocus
                          autoComplete="current-password"
                          disabled={isDeleting}
                          value={deletePassword}
                          onChange={(e) => {
                            setDeletePassword(e.target.value);
                            setDeleteError(null);
                          }}
                          placeholder="Ingresa tu contraseña..."
                          className="w-full min-h-[42px] rounded-xl border border-rose-300/85 bg-white/90 pl-3.5 pr-10 py-2 text-base sm:text-sm text-[#1F1714] placeholder:text-[#8A7162] focus:border-rose-500 focus:bg-white focus:ring-2 focus:ring-rose-400/20 focus:outline-none"
                        />
                        <button
                          type="button"
                          tabIndex={-1}
                          onClick={() => setShowDeletePassword((prev) => !prev)}
                          aria-label={
                            showDeletePassword ? 'Ocultar contraseña' : 'Mostrar contraseña'
                          }
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-500 hover:text-slate-700 cursor-pointer"
                        >
                          {showDeletePassword ? (
                            <EyeOff className="h-4 w-4" />
                          ) : (
                            <Eye className="h-4 w-4" />
                          )}
                        </button>
                      </div>
                    </div>
                  )}

                  {isDeleting && deleteProgress && deleteProgress.total > 1 && (
                    <div className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 tabular-nums">
                      Eliminando {deleteProgress.done} de {deleteProgress.total}...
                    </div>
                  )}

                  {deleteError && (
                    <div className="flex items-start gap-2 rounded-xl border border-rose-300 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-800">
                      <AlertTriangle className="h-4 w-4 shrink-0 text-rose-600 mt-0.5" />
                      <span className="min-w-0 break-words">{deleteError}</span>
                    </div>
                  )}

                  <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2 pt-1">
                    <button
                      type="button"
                      disabled={isDeleting}
                      onClick={handleCloseDeleteModal}
                      className="min-h-[42px] w-full sm:w-auto rounded-full border border-slate-300/80 bg-white/80 hover:bg-stone-100 px-4 py-2 text-xs font-semibold text-slate-700 cursor-pointer disabled:opacity-50"
                    >
                      Cancelar
                    </button>
                    <button
                      type="submit"
                      disabled={isDeleting || (!isAiManager && !deletePassword.trim())}
                      data-preserve-surface="true"
                      className="min-h-[42px] w-full sm:w-auto inline-flex items-center justify-center gap-1.5 rounded-full bg-gradient-to-r from-rose-600 to-red-700 hover:brightness-105 px-5 py-2 text-xs font-bold text-white shadow cursor-pointer disabled:opacity-50"
                    >
                      <Trash2 className="h-4 w-4 shrink-0" />
                      <span>
                        {isDeleting
                          ? 'Eliminando...'
                          : deleteTargetLeads.length === 1
                            ? 'Sí, eliminar'
                            : `Eliminar (${deleteTargetLeads.length})`}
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
