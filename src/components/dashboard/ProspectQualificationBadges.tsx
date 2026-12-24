import React from 'react';
import {
  Briefcase,
  CalendarCheck2,
  ChefHat,
  Clock,
  CreditCard,
  Droplets,
  Flag,
  Flame,
  Globe,
  Heart,
  MapPin,
  MoonStar,
  Package,
  PauseCircle,
  PenLine,
  PhoneCall,
  QrCode,
  Scale,
  Sparkles,
  Star,
  StickyNote,
  Sun,
  Sunrise,
  Ticket,
  UserCheck,
  XCircle,
} from 'lucide-react';
import type {
  Lead,
  LeadPriorityLevel,
  LeadQualification,
  ReposoHistoryEntry,
  TelemarketingRating,
  TimeSlot,
} from '../../types/app';
import {
  formatAppointmentDate,
  formatAppointmentTime,
  formatHouseholdRole,
  formatTimeSlot,
} from '../../shared/qualificationCatalog';
import { RoyalProductIcon, resolveRoyalProductKey } from '../shared/RoyalProductIcon';
import { FireVipIcon } from '../shared/RoyalUiIcons';
import {
  getAppointmentLifecycleStatus,
  getAppointmentStatusMeta,
  getLeadNotInterestedReason,
} from './appointmentStatus';

export interface ProspectQualificationBadgesProps {
  lead: Lead;
  compact?: boolean;
  showAppointment?: boolean;
  hideReposoNote?: boolean;
  hideNotInterestedNote?: boolean;
}

const LEGACY_MANUAL_NOTE_BOILERPLATES = new Set([
  'registrado manualmente desde qr ciprian.',
  'registrado manualmente desde qr caliente.',
]);

function formatShortDateTime(iso?: string | null): string {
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

function getGoldenTicketArticles(q?: LeadQualification | null): string[] {
  if (!q) return [];
  if (Array.isArray(q.goldenTicketArticles) && q.goldenTicketArticles.length > 0) {
    const cleaned = q.goldenTicketArticles
      .map((item) => (typeof item === 'string' ? item.trim() : ''))
      .filter(Boolean);
    if (cleaned.length > 0) {
      return Array.from(new Set(cleaned)).slice(0, 2);
    }
  }
  const single = (q.goldenTicketArticle || '').trim();
  if (!single) return [];
  if (single.includes(' + ')) {
    const parts = single
      .split(' + ')
      .map((part) => part.trim())
      .filter(Boolean);
    if (parts.length > 0) {
      return Array.from(new Set(parts)).slice(0, 2);
    }
  }
  return [single];
}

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

function getSlotIcon(slot?: TimeSlot | null): React.ComponentType<{ className?: string }> | null {
  if (slot === 'manana') return Sunrise;
  if (slot === 'tarde') return Sun;
  if (slot === 'noche') return MoonStar;
  return null;
}

const TELEMARKETING_RATING_LABELS: Record<TelemarketingRating, string> = {
  1: 'Muy frío',
  2: 'Tibio',
  3: 'Buen potencial',
  4: 'Muy calificado',
  5: 'Caliente / VIP',
};

function formatWhoCooksLabel(val?: string | null): string {
  if (!val) return '';
  const clean = String(val).trim().toLowerCase();
  if (clean === 'usted') return 'Usted';
  if (clean === 'pareja') return 'Su esposo/a';
  if (clean === 'ambos') return 'Ambos';
  return formatHouseholdRole(val);
}

function formatHouseholdWorkLabel(val?: string | null): string {
  if (!val) return '';
  const clean = String(val).trim().toLowerCase();
  if (clean === 'ambos') return 'Trabajan los dos';
  if (clean === 'uno_solo') return 'Trabaja uno solo';
  return '';
}

function formatWaterSourceLabel(val?: string | null): string {
  if (!val) return '';
  const clean = String(val).trim().toLowerCase();
  if (clean === 'compran') return 'Compran agua';
  if (clean === 'llave') return 'Llave / grifo / sink / plumilla';
  return '';
}

function resolveTelemarketingRating(lead: Lead): TelemarketingRating | null {
  const raw: unknown = lead.telemarketingRating ?? lead.qualification?.telemarketingRating ?? null;
  const num =
    typeof raw === 'number'
      ? raw
      : typeof raw === 'string' && raw.trim()
        ? Number(raw.trim())
        : NaN;
  if (Number.isInteger(num) && num >= 1 && num <= 5) {
    return num as TelemarketingRating;
  }
  return null;
}

function resolvePriorityLevel(lead: Lead): LeadPriorityLevel | null {
  const hasDemo = Boolean(lead.hasDemo) || lead.category === 'demo' || lead.category === 'ambas';
  const hasOrder = Boolean(lead.hasOrder) || lead.category === 'orden' || lead.category === 'ambas';
  if (hasDemo || hasOrder) return null;
  const raw = lead.priorityLevel ?? lead.qualification?.priorityLevel ?? null;
  if (raw === 1 || String(raw) === '1') return 1;
  if (raw === 2 || String(raw) === '2') return 2;
  return null;
}

function resolveCaptureChannel(lead: Lead): 'qr' | 'web' | 'manual' | null {
  const explicit = lead.captureChannel ?? lead.qualification?.captureChannel ?? null;
  if (explicit === 'qr' || explicit === 'web' || explicit === 'manual') {
    return explicit;
  }
  const lowerNote = (lead.notes || '').trim().toLowerCase();
  if (LEGACY_MANUAL_NOTE_BOILERPLATES.has(lowerNote)) {
    return 'manual';
  }
  if ((lead.referralCode || '').trim()) {
    return 'qr';
  }
  return null;
}

function getCleanClientNote(notes?: string | null): string | null {
  const trimmed = (notes || '').trim();
  if (!trimmed) return null;
  if (LEGACY_MANUAL_NOTE_BOILERPLATES.has(trimmed.toLowerCase())) {
    return null;
  }
  return trimmed;
}

interface QualRowItem {
  key: string;
  label: string;
  value: string;
  icon: React.ReactNode;
  fullWidth?: boolean;
}

export const ProspectQualificationBadges: React.FC<ProspectQualificationBadgesProps> = ({
  lead,
  compact = false,
  showAppointment = true,
  hideReposoNote = false,
  hideNotInterestedNote = false,
}) => {
  const q = lead.qualification ?? null;

  // 1. Header Status & Channel signals
  const priorityLevel = resolvePriorityLevel(lead);
  const tmRating = resolveTelemarketingRating(lead);
  const tmRatingLabel = tmRating ? TELEMARKETING_RATING_LABELS[tmRating] : null;
  const tmRatedBy = (lead.telemarketingRatedBy || q?.telemarketingRatedBy || '').trim();
  const tmRatedAtFormatted = formatShortDateTime(
    lead.telemarketingRatedAt || q?.telemarketingRatedAt
  );
  const captureChannel = resolveCaptureChannel(lead);

  const isEventLead =
    lead.leadSourceType === 'event' || Boolean((lead.eventName || '').trim());
  const eventLabel = (lead.eventName || '').trim() || 'Evento';

  const lifecycleStatus = getAppointmentLifecycleStatus(lead);
  const lifecycleMeta = getAppointmentStatusMeta(lifecycleStatus);

  const hasAppointment = Boolean(showAppointment && (lead.appointmentDate || '').trim());
  const AppointmentSlotIcon = getSlotIcon(lead.appointmentSlot);
  const appointmentTimeFormatted = formatAppointmentTime(
    lead.appointmentTime || q?.appointmentTime
  );
  const isScheduledInHot = Boolean(lead.scheduledInHot || q?.scheduledInHot);

  const hasGpsCoords = Boolean(
    q?.addressCoords &&
      typeof q.addressCoords.lat === 'number' &&
      typeof q.addressCoords.lng === 'number' &&
      Number.isFinite(q.addressCoords.lat) &&
      Number.isFinite(q.addressCoords.lng)
  );

  const usCreditBadge = (() => {
    if (!q) return null;
    const rawScore =
      typeof q.usCreditScore === 'number' &&
      Number.isFinite(q.usCreditScore) &&
      q.usCreditScore >= 300 &&
      q.usCreditScore <= 850
        ? Math.round(q.usCreditScore)
        : null;
    const scorePart = rawScore !== null ? ` · ${rawScore} pts` : '';
    const inferredStatus: 'yes' | 'building' | 'no' | null =
      q.usCreditEstablished ??
      (rawScore !== null
        ? rawScore >= 680
          ? 'yes'
          : rawScore >= 580
            ? 'building'
            : 'no'
        : null);
    const rawLabel = (q.usCreditLabel || '').trim();
    if (inferredStatus === 'yes') {
      return {
        label: `Crédito EE. UU.: Establecido${scorePart}`,
        title: `${rawLabel || 'Crédito establecido en EE. UU.'}${scorePart}`,
        className:
          'border-amber-300/75 bg-gradient-to-r from-emerald-700 via-emerald-600 to-amber-500 font-bold text-white shadow-[0_4px_12px_-4px_rgba(5,150,105,0.45)]',
        preserveSurface: true,
      };
    }
    if (inferredStatus === 'building') {
      return {
        label: `Crédito EE. UU.: En construcción${scorePart}`,
        title: `${rawLabel || 'Construyendo crédito en EE. UU.'}${scorePart}`,
        className: 'border-amber-300/85 bg-amber-50 font-bold text-amber-950',
      };
    }
    if (inferredStatus === 'no') {
      return {
        label: `Crédito EE. UU.: Sin historial${scorePart}`,
        title: `${rawLabel || 'Sin historial de crédito en EE. UU.'}${scorePart}`,
        className: 'border-slate-300 bg-slate-100 font-semibold text-slate-700',
      };
    }
    if (rawLabel) {
      return {
        label: `${rawLabel}${scorePart}`,
        title: `${rawLabel}${scorePart}`,
        className: 'border-[#EAD9C2] bg-[#FAF3E8] font-semibold text-[#4E382B]',
      };
    }
    return null;
  })();

  // 2. Structured Qualification Grid items
  const whoCooksLabel = formatWhoCooksLabel(q?.whoCooks);
  const householdWorkLabel = formatHouseholdWorkLabel(q?.householdWorkStatus);
  const waterSourceLabel = formatWaterSourceLabel(q?.waterSource);
  const preferredSlotLabel = formatTimeSlot(q?.preferredTimeSlot, !compact);
  const PreferredSlotIcon = getSlotIcon(q?.preferredTimeSlot);
  const decisionMakerLabel = formatWhoCooksLabel(q?.decisionMaker);
  const goldenArticles = getGoldenTicketArticles(q);
  const hasGoldenTicketInfo =
    typeof q?.usesGoldenTicket === 'boolean' || goldenArticles.length > 0;
  const usesGoldenTicket =
    typeof q?.usesGoldenTicket === 'boolean'
      ? q.usesGoldenTicket
      : goldenArticles.length > 0;

  const hasIsClient = typeof q?.isClient === 'boolean';
  const hasKnowsBrand = typeof q?.knowsBrand === 'boolean';
  const hasProductRating =
    typeof q?.productRating === 'number' &&
    Number.isFinite(q.productRating) &&
    q.productRating > 0;
  const desiredProduct = (q?.desiredProduct || '').trim();
  const desiredProductKey = desiredProduct ? resolveRoyalProductKey(desiredProduct) : null;
  const healthyEatingInterest = (q?.healthyEatingInterest || '').trim();
  const hasCedeGoldenTicket = typeof q?.cedeGoldenTicket === 'boolean';

  const gridIconClass = 'h-3.5 w-3.5 shrink-0 mt-[2px]';
  const qualRows: QualRowItem[] = [];

  if (whoCooksLabel) {
    qualRows.push({
      key: 'whoCooks',
      label: 'Cocina',
      value: whoCooksLabel,
      icon: <ChefHat className={`${gridIconClass} text-[#9E4725]`} />,
    });
  }

  if (householdWorkLabel) {
    qualRows.push({
      key: 'householdWorkStatus',
      label: 'Trabajo en casa',
      value: householdWorkLabel,
      icon: <Briefcase className={`${gridIconClass} text-[#9E4725]`} />,
    });
  }

  if (waterSourceLabel) {
    qualRows.push({
      key: 'waterSource',
      label: 'Consumo de agua',
      value: waterSourceLabel,
      icon: <Droplets className={`${gridIconClass} text-[#0891B2]`} />,
    });
  }

  if (preferredSlotLabel) {
    const SlotGlyph = PreferredSlotIcon || Clock;
    qualRows.push({
      key: 'preferredSlot',
      label: 'Horario pref.',
      value: preferredSlotLabel,
      icon: <SlotGlyph className={`${gridIconClass} text-amber-700`} />,
    });
  }

  if (decisionMakerLabel) {
    qualRows.push({
      key: 'decisionMaker',
      label: 'Decisiones',
      value: decisionMakerLabel,
      icon: <Scale className={`${gridIconClass} text-[#9E4725]`} />,
    });
  }

  if (hasIsClient || hasKnowsBrand) {
    const parts: string[] = [];
    if (hasIsClient) parts.push(q?.isClient ? 'Es cliente' : 'No es cliente');
    if (hasKnowsBrand) {
      parts.push(q?.knowsBrand ? 'Conoce Royal Prestige' : 'No conocía la marca');
    }
    qualRows.push({
      key: 'brandClient',
      label: 'Marca / Cliente',
      value: parts.join(' · '),
      icon: <UserCheck className={`${gridIconClass} text-emerald-700`} />,
    });
  }

  if (hasProductRating) {
    qualRows.push({
      key: 'rating',
      label: 'Valoración',
      value: `${q?.productRating}/5`,
      icon: <Star className={`${gridIconClass} text-amber-700 fill-current`} />,
    });
  }

  if (healthyEatingInterest) {
    qualRows.push({
      key: 'healthyEating',
      label: 'Alimentación saludable',
      value: healthyEatingInterest,
      icon: <Heart className={`${gridIconClass} text-emerald-700`} />,
    });
  }

  if (desiredProduct) {
    qualRows.push({
      key: 'desiredProduct',
      label: 'Producto de interés',
      value: desiredProduct,
      icon: desiredProductKey ? (
        <RoyalProductIcon productKey={desiredProductKey} className="h-4 w-4 shrink-0 mt-[1px]" />
      ) : (
        <Package className={`${gridIconClass} text-[#9E4725]`} />
      ),
    });
  }

  if (hasCedeGoldenTicket && !hasGoldenTicketInfo) {
    qualRows.push({
      key: 'cedeGolden',
      label: 'Boleto Dorado',
      value: q?.cedeGoldenTicket ? 'Cede Boleto Dorado (QR)' : 'Usa Boleto Dorado directo',
      icon: <Ticket className={`${gridIconClass} text-amber-700`} />,
    });
  }

  const hasStructuredQual = Boolean(qualRows.length > 0 || hasGoldenTicketInfo || usCreditBadge);
  const legacySummaries =
    !hasStructuredQual && q
      ? [q.creditProfile, q.housingStatus, q.investmentPriority]
          .map((item) => (item || '').trim())
          .filter(Boolean)
      : [];

  // 3. Notes Block (Telemarketing Observation + Client Note + Reposo Reason)
  const telemarketingNote = (lead.telemarketingNote || q?.telemarketingNote || '').trim();
  const telemarketingNoteBy = (lead.telemarketingNoteBy || q?.telemarketingNoteBy || '').trim();
  const telemarketingNoteAtFormatted = formatShortDateTime(
    lead.telemarketingNoteAt || q?.telemarketingNoteAt
  );

  const cleanClientNote = getCleanClientNote(lead.notes);

  const reposoHistory = getReposoHistory(lead);
  const latestReposoEntry =
    reposoHistory.length > 0 ? reposoHistory[reposoHistory.length - 1] : null;
  const reposoReason = (
    lead.reposoReason ||
    q?.reposoReason ||
    latestReposoEntry?.reason ||
    ''
  ).trim();
  const reposoBy = (latestReposoEntry?.by || lead.calledBy || '').trim();
  const reposoAtFormatted = formatShortDateTime(latestReposoEntry?.at || lead.calledAt);

  const showReposoBlock = Boolean(!hideReposoNote && reposoReason);
  const notInterestedReason = getLeadNotInterestedReason(lead);
  const notInterestedBy = (lead.notInterestedBy || q?.notInterestedBy || '').trim();
  const notInterestedAtFormatted = formatShortDateTime(
    lead.notInterestedAt || q?.notInterestedAt
  );
  const showNotInterestedBlock = Boolean(
    !hideNotInterestedNote && lead.callOutcome === 'not_interested' && notInterestedReason
  );
  const hasAnyNotes = Boolean(
    telemarketingNote || cleanClientNote || showReposoBlock || showNotInterestedBlock
  );
  const hasQualGrid = Boolean(
    qualRows.length > 0 || hasGoldenTicketInfo || legacySummaries.length > 0
  );

  const pillPadding = compact ? 'px-2 py-0.5 text-[10.5px]' : 'px-2.5 py-1 text-[11px]';
  const iconClass = compact ? 'h-3 w-3 shrink-0' : 'h-3.5 w-3.5 shrink-0';

  return (
    <div className={`min-w-0 max-w-full ${compact ? 'space-y-1.5' : 'space-y-2.5'}`}>
      {/* SECTION 1: Cabecera de Estado y Canal */}
      <div className="flex flex-wrap items-center gap-1.5 min-w-0">
        {priorityLevel === 1 && (
          <span
            data-preserve-surface="true"
            title="Prioridad Alta asignada por Telemarketing (Caliente / Muy interesado)"
            className={`inline-flex max-w-full min-w-0 items-center gap-1 rounded-full border border-amber-300/80 bg-gradient-to-r from-[#8B0018] via-[#C2410C] to-[#D97706] font-bold text-white shadow-[0_4px_12px_-4px_rgba(185,28,28,0.48)] ${pillPadding}`}
          >
            <Flame className={iconClass} />
            <span>Nivel 1 · Alta</span>
          </span>
        )}

        {priorityLevel === 2 && (
          <span
            data-preserve-surface="true"
            title="Prioridad Estándar asignada por Telemarketing (Seguimiento normal)"
            className={`inline-flex max-w-full min-w-0 items-center gap-1 rounded-full border border-sky-300/75 bg-gradient-to-r from-[#0369A1] via-[#0891B2] to-[#0D9488] font-bold text-white shadow-[0_4px_12px_-4px_rgba(8,145,178,0.42)] ${pillPadding}`}
          >
            <Flag className={iconClass} />
            <span>Nivel 2 · Estándar</span>
          </span>
        )}

        {tmRating && tmRatingLabel && (
          <span
            data-preserve-surface="true"
            title={`Calificación de Telemarketing: ${tmRating}/5 · ${tmRatingLabel}${
              tmRatedBy ? ` · por ${tmRatedBy}` : ''
            }${tmRatedAtFormatted ? ` · ${tmRatedAtFormatted}` : ''}`}
            className={`inline-flex max-w-full min-w-0 items-center gap-1 rounded-full border border-[#F5D67B]/85 bg-gradient-to-r from-[#854D0E] via-[#B45309] to-[#D97706] font-bold text-white shadow-[0_4px_14px_-4px_rgba(180,83,9,0.55)] ${pillPadding}`}
          >
            <Star className={`${iconClass} fill-[#FDE68A] text-[#FDE68A]`} />
            <span className="min-w-0 break-words tabular-nums">
              {tmRating}/5 · {tmRatingLabel}
              {!compact && tmRatedBy ? (
                <span className="font-medium text-amber-100/90"> · {tmRatedBy}</span>
              ) : null}
            </span>
          </span>
        )}

        {captureChannel === 'qr' && (
          <span
            title="Registrado mediante enlace o código QR"
            className={`inline-flex max-w-full min-w-0 items-center gap-1 rounded-full border border-amber-300/80 bg-amber-50 font-bold text-amber-900 ${pillPadding}`}
          >
            <QrCode className={iconClass} />
            <span>Por QR</span>
          </span>
        )}

        {captureChannel === 'manual' && (
          <span
            title="Registrado manualmente desde el panel operativo"
            className={`inline-flex max-w-full min-w-0 items-center gap-1 rounded-full border border-slate-300/80 bg-slate-100 font-semibold text-slate-700 ${pillPadding}`}
          >
            <PenLine className={iconClass} />
            <span>Manual</span>
          </span>
        )}

        {captureChannel === 'web' && (
          <span
            title="Registrado desde el formulario web directo"
            className={`inline-flex max-w-full min-w-0 items-center gap-1 rounded-full border border-sky-200 bg-sky-50 font-semibold text-sky-800 ${pillPadding}`}
          >
            <Globe className={iconClass} />
            <span>Web</span>
          </span>
        )}

        {isEventLead ? (
          <span
            data-preserve-surface="true"
            className={`inline-flex max-w-full min-w-0 items-center gap-1.5 rounded-full border border-[#F5D67B]/60 bg-gradient-to-r from-[#7C2D12] via-[#B45309] to-[#D97706] font-bold text-white shadow-[0_4px_12px_-4px_rgba(180,83,9,0.5)] ${pillPadding}`}
          >
            <Sparkles className={iconClass} />
            <span className="min-w-0 break-words">Evento: {eventLabel}</span>
          </span>
        ) : (
          <span
            className={`inline-flex max-w-full min-w-0 items-center gap-1 rounded-full border border-slate-200/85 bg-white/70 font-semibold text-slate-600 ${pillPadding}`}
          >
            <Globe className={`${iconClass} opacity-75`} />
            <span>General</span>
          </span>
        )}

        {showAppointment && (
          <span
            data-preserve-surface={lifecycleMeta.preserveSurface ? 'true' : undefined}
            title={lifecycleMeta.description}
            className={`inline-flex max-w-full min-w-0 items-center gap-1.5 rounded-full border font-bold ${lifecycleMeta.pillClassName} ${pillPadding}`}
          >
            <span
              aria-hidden="true"
              className={`h-2 w-2 rounded-full shrink-0 ${lifecycleMeta.dotClassName}`}
            />
            <span className="min-w-0 break-words">{lifecycleMeta.label}</span>
          </span>
        )}

        {usCreditBadge && (
          <span
            title={usCreditBadge.title}
            data-preserve-surface={usCreditBadge.preserveSurface ? 'true' : undefined}
            className={`inline-flex max-w-full min-w-0 items-center gap-1.5 rounded-full border leading-snug ${usCreditBadge.className} ${pillPadding}`}
          >
            <CreditCard className={iconClass} />
            <span className="min-w-0 break-words">{usCreditBadge.label}</span>
          </span>
        )}

        {hasAppointment && (
          <span
            className={`inline-flex max-w-full min-w-0 flex-wrap items-center gap-1.5 rounded-full border font-bold ${
              lifecycleStatus === 'expired'
                ? 'border-rose-300/80 bg-rose-50 text-rose-900'
                : 'border-emerald-200 bg-emerald-50 text-emerald-900'
            } ${pillPadding}`}
          >
            <CalendarCheck2
              className={`${iconClass} ${
                lifecycleStatus === 'expired' ? 'text-rose-700' : 'text-emerald-700'
              }`}
            />
            <span className="min-w-0 break-words">
              Cita: {formatAppointmentDate(lead.appointmentDate)}
            </span>
            {lead.appointmentSlot && (
              <span
                data-preserve-surface="true"
                className={`inline-flex items-center gap-1 rounded-full px-1.5 py-[1px] text-[10px] font-bold text-white ${
                  lead.appointmentSlot === 'manana'
                    ? 'bg-amber-600'
                    : lead.appointmentSlot === 'tarde'
                      ? 'bg-orange-600'
                      : 'bg-indigo-600'
                }`}
              >
                {AppointmentSlotIcon && <AppointmentSlotIcon className="h-2.5 w-2.5 shrink-0" />}
                <span>{formatTimeSlot(lead.appointmentSlot, !compact)}</span>
              </span>
            )}
            {appointmentTimeFormatted && (
              <span className="inline-flex items-center gap-1 font-mono tabular-nums font-bold text-current">
                <span aria-hidden="true" className="opacity-55">
                  ·
                </span>
                <Clock className="h-2.5 w-2.5 shrink-0 opacity-80" />
                <span>{appointmentTimeFormatted}</span>
              </span>
            )}
          </span>
        )}

        {showAppointment && isScheduledInHot && (
          <span
            data-preserve-surface="true"
            title="Cita agendada en caliente al registrar el prospecto"
            className={`inline-flex max-w-full min-w-0 items-center gap-1 rounded-full border border-orange-300/80 bg-gradient-to-r from-[#9A3412] via-[#C2410C] to-[#EA580C] font-bold text-white shadow-[0_4px_12px_-4px_rgba(234,88,12,0.52)] ${pillPadding}`}
          >
            <FireVipIcon className={iconClass} />
            <span>En caliente</span>
          </span>
        )}

        {hasGpsCoords && (
          <span
            title="Ubicación con coordenadas GPS exactas guardadas"
            className={`inline-flex max-w-full min-w-0 items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 font-bold text-emerald-800 ${pillPadding}`}
          >
            <MapPin className={iconClass} />
            <span>GPS</span>
          </span>
        )}
      </div>

      {/* SECTION 2: Ficha de Cualificación (Structured 2-column responsive grid) */}
      {hasQualGrid && (
        <div
          className={`rounded-xl border border-[#E6D5BF] bg-[#FAF3E8]/60 min-w-0 max-w-full ${
            compact ? 'p-2 space-y-1.5' : 'p-2.5 sm:p-3 space-y-2'
          }`}
        >
          {!compact && (
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#7B6253]">
                Ficha de Cualificación
              </span>
            </div>
          )}

          {(qualRows.length > 0 || hasGoldenTicketInfo) && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 min-w-0">
              {qualRows.map((item) => (
                <div
                  key={item.key}
                  className={`flex items-start gap-2 rounded-lg border border-[#EAD9C2] bg-white/75 min-w-0 max-w-full ${
                    compact ? 'px-2 py-1 text-[11px]' : 'px-2.5 py-1.5 text-xs'
                  } ${item.fullWidth ? 'sm:col-span-2' : ''}`}
                >
                  {item.icon}
                  <p className="min-w-0 flex-1 leading-snug break-words text-[#4E382B]">
                    <span className="font-medium text-[#6E5341]">{item.label}: </span>
                    <strong className="font-bold text-[#1F1714]">{item.value}</strong>
                  </p>
                </div>
              ))}

              {hasGoldenTicketInfo && (
                <div
                  className={`sm:col-span-2 flex items-start gap-2 rounded-lg border min-w-0 max-w-full ${
                    usesGoldenTicket
                      ? 'border-amber-300/80 bg-amber-50/85'
                      : 'border-stone-200 bg-stone-50/85'
                  } ${compact ? 'px-2 py-1.5 text-[11px]' : 'px-2.5 py-2 text-xs'}`}
                >
                  <Ticket
                    className={`${gridIconClass} ${
                      usesGoldenTicket ? 'text-amber-700' : 'text-stone-500'
                    }`}
                  />
                  <div className="min-w-0 flex-1 space-y-1">
                    <p className="min-w-0 leading-snug break-words text-[#4E382B]">
                      <span className="font-medium text-[#6E5341]">Boleto Dorado: </span>
                      <strong className="font-bold text-[#1F1714]">
                        {usesGoldenTicket ? 'Sí' : 'No'}
                      </strong>
                      {hasCedeGoldenTicket && (
                        <span className="text-[#6E5341]">
                          {' '}
                          · {q?.cedeGoldenTicket ? 'Cede por QR' : 'Uso directo'}
                        </span>
                      )}
                    </p>

                    {usesGoldenTicket && goldenArticles.length > 0 && (
                      <div className="flex flex-wrap items-center gap-1.5">
                        {goldenArticles.map((article, idx) => {
                          const productKey = resolveRoyalProductKey(article);
                          return (
                            <span
                              key={`golden-article-${idx}-${article}`}
                              className="inline-flex max-w-full min-w-0 items-center gap-1.5 rounded-md border border-amber-300/80 bg-white/85 px-2 py-0.5 text-[10.5px] font-semibold text-amber-950 leading-snug"
                            >
                              {productKey ? (
                                <RoyalProductIcon
                                  productKey={productKey}
                                  className="h-3.5 w-3.5 shrink-0"
                                />
                              ) : (
                                <Sparkles className="h-3 w-3 shrink-0 text-amber-700" />
                              )}
                              <span className="min-w-0 break-words">
                                {goldenArticles.length > 1 ? `#${idx + 1} · ` : ''}
                                {article}
                              </span>
                            </span>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {legacySummaries.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 min-w-0">
              {legacySummaries.map((summary, index) => (
                <div
                  key={`legacy-qual-${index}`}
                  className={`rounded-lg border border-[#EAD9C2] bg-white/75 min-w-0 max-w-full break-words leading-snug font-medium text-[#4E382B] ${
                    compact ? 'px-2 py-1 text-[11px]' : 'px-2.5 py-1.5 text-xs'
                  }`}
                >
                  {summary}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* SECTION 3: Bloque de Notas (Telemarketing + Cliente + Reposo) */}
      {hasAnyNotes && (
        <div className={`min-w-0 max-w-full ${compact ? 'space-y-1.5' : 'space-y-2'}`}>
          {/* Telemarketing Observation Callout (Cyan-accented, visible across all roles) */}
          {telemarketingNote && (
            <div
              className={`flex items-start gap-2 rounded-xl border border-cyan-300/85 bg-cyan-50/85 text-cyan-950 min-w-0 max-w-full ${
                compact ? 'px-2.5 py-1.5 text-[11px]' : 'px-3 py-2 text-xs'
              }`}
            >
              <PhoneCall
                className={`${
                  compact ? 'h-3.5 w-3.5 mt-0.5' : 'h-4 w-4 mt-0.5'
                } shrink-0 text-[#0891B2]`}
              />
              <div className="min-w-0 flex-1 space-y-0.5">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                  <span className="font-bold uppercase tracking-wide text-[10px] text-cyan-800">
                    Nota de Telemarketing
                  </span>
                  {(telemarketingNoteBy || telemarketingNoteAtFormatted) && (
                    <span className="text-[10.5px] font-medium text-cyan-700">
                      {telemarketingNoteBy ? `por ${telemarketingNoteBy}` : ''}
                      {telemarketingNoteBy && telemarketingNoteAtFormatted ? ' · ' : ''}
                      {telemarketingNoteAtFormatted}
                    </span>
                  )}
                </div>
                <p
                  title={telemarketingNote}
                  className={`min-w-0 break-words leading-relaxed font-medium text-cyan-950 ${
                    compact ? 'line-clamp-2' : 'whitespace-pre-wrap'
                  }`}
                >
                  “{telemarketingNote}”
                </p>
              </div>
            </div>
          )}

          {/* Client Note Callout */}
          {cleanClientNote && (
            <div
              className={`flex items-start gap-2 rounded-xl border border-[#E6D5BF] bg-[#FAF3E8]/75 text-[#4E382B] min-w-0 max-w-full ${
                compact ? 'px-2.5 py-1.5 text-[11px]' : 'px-3 py-2 text-xs'
              }`}
            >
              <StickyNote
                className={`${
                  compact ? 'h-3.5 w-3.5 mt-0.5' : 'h-4 w-4 mt-0.5'
                } shrink-0 text-[#B84A27]`}
              />
              <div className="min-w-0 flex-1 space-y-0.5">
                {!compact && (
                  <span className="block font-bold uppercase tracking-wide text-[10px] text-[#7B6253]">
                    Nota del cliente
                  </span>
                )}
                <p
                  title={cleanClientNote}
                  className={`min-w-0 break-words leading-relaxed italic ${
                    compact ? 'line-clamp-2' : 'whitespace-pre-wrap'
                  }`}
                >
                  “{cleanClientNote}”
                </p>
              </div>
            </div>
          )}

          {/* Reposo Reason & History Callout */}
          {showReposoBlock && (
            <div
              className={`flex items-start gap-2 rounded-xl border border-orange-300/85 bg-orange-50/85 text-orange-950 min-w-0 max-w-full ${
                compact ? 'px-2.5 py-1.5 text-[11px]' : 'px-3 py-2 text-xs'
              }`}
            >
              <PauseCircle
                className={`${
                  compact ? 'h-3.5 w-3.5 mt-0.5' : 'h-4 w-4 mt-0.5'
                } shrink-0 text-orange-600`}
              />
              <div className="min-w-0 flex-1 space-y-0.5">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                  <span className="font-bold uppercase tracking-wide text-[10px] text-orange-800">
                    Motivo de Reposo
                  </span>
                  {(reposoBy || reposoAtFormatted) && (
                    <span className="text-[10.5px] font-medium text-orange-700">
                      {reposoBy ? `por ${reposoBy}` : ''}
                      {reposoBy && reposoAtFormatted ? ' · ' : ''}
                      {reposoAtFormatted}
                    </span>
                  )}
                  {reposoHistory.length > 1 && (
                    <span
                      data-preserve-surface="true"
                      className="inline-flex items-center rounded-full bg-orange-500/90 px-1.5 py-[1px] text-[9.5px] font-bold text-white tabular-nums"
                    >
                      {reposoHistory.length} intentos
                    </span>
                  )}
                </div>
                <p
                  title={reposoReason}
                  className={`min-w-0 break-words leading-relaxed font-medium ${
                    compact ? 'line-clamp-2' : 'whitespace-pre-wrap'
                  }`}
                >
                  “{reposoReason}”
                </p>
              </div>
            </div>
          )}

          {/* Not Interested Reason Callout */}
          {showNotInterestedBlock && (
            <div
              className={`flex items-start gap-2 rounded-xl border border-rose-300/80 bg-rose-50/85 text-rose-950 min-w-0 max-w-full ${
                compact ? 'px-2.5 py-1.5 text-[11px]' : 'px-3 py-2 text-xs'
              }`}
            >
              <XCircle
                className={`${
                  compact ? 'h-3.5 w-3.5 mt-0.5' : 'h-4 w-4 mt-0.5'
                } shrink-0 text-rose-600`}
              />
              <div className="min-w-0 flex-1 space-y-0.5">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                  <span className="font-bold uppercase tracking-wide text-[10px] text-rose-800">
                    Motivo (No interesado)
                  </span>
                  {(notInterestedBy || notInterestedAtFormatted) && (
                    <span className="text-[10.5px] font-medium text-rose-700">
                      {notInterestedBy ? `por ${notInterestedBy}` : ''}
                      {notInterestedBy && notInterestedAtFormatted ? ' · ' : ''}
                      {notInterestedAtFormatted}
                    </span>
                  )}
                </div>
                <p
                  title={notInterestedReason}
                  className={`min-w-0 break-words leading-relaxed font-medium text-rose-950 ${
                    compact ? 'line-clamp-2' : 'whitespace-pre-wrap'
                  }`}
                >
                  “{notInterestedReason}”
                </p>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
