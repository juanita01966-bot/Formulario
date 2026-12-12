import React from 'react';
import {
  CalendarCheck2,
  ChefHat,
  Clock,
  CreditCard,
  Globe,
  Heart,
  MoonStar,
  Package,
  PauseCircle,
  Scale,
  Sparkles,
  Star,
  StickyNote,
  Sun,
  Sunrise,
  Ticket,
  UserCheck,
} from 'lucide-react';
import type {
  Lead,
  LeadQualification,
  ReposoHistoryEntry,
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

export interface ProspectQualificationBadgesProps {
  lead: Lead;
  compact?: boolean;
  showAppointment?: boolean;
  hideReposoNote?: boolean;
}

const LEGACY_MANUAL_NOTE_BOILERPLATE =
  'registrado manualmente desde dashboard operativo.';

function formatReposoDateTime(iso?: string | null): string {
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

function getValidUsCreditScore(q?: LeadQualification | null): number | null {
  if (!q || typeof q.usCreditScore !== 'number' || !Number.isFinite(q.usCreditScore)) {
    return null;
  }
  const rounded = Math.round(q.usCreditScore);
  if (rounded < 300 || rounded > 850) return null;
  return rounded;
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

function getSlotAccentClass(slot?: TimeSlot | null): string {
  if (slot === 'manana') {
    return 'bg-amber-50 border-amber-200 text-amber-900';
  }
  if (slot === 'tarde') {
    return 'bg-orange-50 border-orange-200 text-orange-900';
  }
  if (slot === 'noche') {
    return 'bg-sky-50 border-sky-200 text-sky-900';
  }
  return 'bg-[#FAF3E8] border-[#EAD9C2] text-[#4E382B]';
}

function getUsCreditBadge(lead: Lead): {
  label: string;
  title: string;
  className: string;
  preserveSurface?: boolean;
} | null {
  const q = lead.qualification;
  if (!q) return null;

  const creditScore = getValidUsCreditScore(q);
  const scorePart = creditScore !== null ? ` · ${creditScore} pts` : '';
  const inferredStatus: 'yes' | 'building' | 'no' | null =
    q.usCreditEstablished ??
    (creditScore !== null
      ? creditScore >= 680
        ? 'yes'
        : creditScore >= 580
          ? 'building'
          : 'no'
      : null);
  const rawLabel = (q.usCreditLabel || '').trim();

  if (inferredStatus === 'yes') {
    return {
      label: `Buen Crédito${scorePart} · Alto potencial (VIP)`,
      title: `${rawLabel || 'Buen crédito establecido en EE. UU. · Alto potencial (VIP)'}${scorePart}`,
      className:
        'border-amber-300/75 bg-gradient-to-r from-emerald-700 via-emerald-600 to-amber-500 font-bold text-white shadow-[0_4px_12px_-4px_rgba(5,150,105,0.45)]',
      preserveSurface: true,
    };
  }
  if (inferredStatus === 'building') {
    return {
      label: `Construyendo crédito${scorePart} · Potencial medio`,
      title: `${rawLabel || 'Construyendo crédito en EE. UU. · Potencial medio'}${scorePart}`,
      className: 'border-amber-300/85 bg-amber-50 font-bold text-amber-950',
    };
  }
  if (inferredStatus === 'no') {
    return {
      label: `Sin historial de crédito${scorePart} · Básico`,
      title: `${rawLabel || 'Sin historial de crédito en EE. UU. · Básico'}${scorePart}`,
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
}

function getCleanClientNote(notes?: string | null): string | null {
  const trimmed = (notes || '').trim();
  if (!trimmed) return null;
  if (trimmed.toLowerCase() === LEGACY_MANUAL_NOTE_BOILERPLATE) {
    return null;
  }
  return trimmed;
}

export const ProspectQualificationBadges: React.FC<ProspectQualificationBadgesProps> = ({
  lead,
  compact = false,
  showAppointment = true,
  hideReposoNote = false,
}) => {
  const q = lead.qualification ?? null;

  const isEventLead =
    lead.leadSourceType === 'event' || Boolean((lead.eventName || '').trim());
  const eventLabel = (lead.eventName || '').trim() || 'Evento';

  const hasAppointment = Boolean(showAppointment && (lead.appointmentDate || '').trim());
  const AppointmentSlotIcon = getSlotIcon(lead.appointmentSlot);
  const appointmentTimeFormatted = formatAppointmentTime(
    lead.appointmentTime || q?.appointmentTime
  );
  const isScheduledInHot = Boolean(lead.scheduledInHot || q?.scheduledInHot);

  // New optional qualification fields
  const whoCooksLabel = formatHouseholdRole(q?.whoCooks);
  const preferredSlotLabel = formatTimeSlot(q?.preferredTimeSlot, !compact);
  const PreferredSlotIcon = getSlotIcon(q?.preferredTimeSlot);
  const decisionMakerLabel = formatHouseholdRole(q?.decisionMaker);
  const goldenArticles = getGoldenTicketArticles(q);
  const hasGoldenTicketInfo =
    typeof q?.usesGoldenTicket === 'boolean' || goldenArticles.length > 0;
  const usesGoldenTicket =
    typeof q?.usesGoldenTicket === 'boolean'
      ? q.usesGoldenTicket
      : goldenArticles.length > 0;

  // Old web qualification fields
  const usCredit = getUsCreditBadge(lead);
  const hasIsClient = typeof q?.isClient === 'boolean';
  const hasKnowsBrand = typeof q?.knowsBrand === 'boolean';
  const hasProductRating =
    typeof q?.productRating === 'number' && Number.isFinite(q.productRating) && q.productRating > 0;
  const desiredProduct = (q?.desiredProduct || '').trim();
  const desiredProductKey = desiredProduct ? resolveRoyalProductKey(desiredProduct) : null;
  const healthyEatingInterest = (q?.healthyEatingInterest || '').trim();
  const hasCedeGoldenTicket = typeof q?.cedeGoldenTicket === 'boolean';

  // Reposo reason & history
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
  const reposoAtFormatted = formatReposoDateTime(latestReposoEntry?.at || lead.calledAt);

  // Legacy fallback summary fields only if no structured web/new fields were captured
  const hasSecondaryQual = Boolean(
    whoCooksLabel ||
      preferredSlotLabel ||
      decisionMakerLabel ||
      hasGoldenTicketInfo ||
      hasIsClient ||
      hasKnowsBrand ||
      hasProductRating ||
      desiredProduct ||
      healthyEatingInterest ||
      hasCedeGoldenTicket
  );
  const hasStructuredQual = Boolean(hasSecondaryQual || usCredit);
  const legacySummaries =
    !hasStructuredQual && q
      ? [q.creditProfile, q.housingStatus, q.investmentPriority]
          .map((item) => (item || '').trim())
          .filter(Boolean)
      : [];

  const cleanNote = getCleanClientNote(lead.notes);

  const pillPadding = compact ? 'px-2 py-0.5 text-[10.5px]' : 'px-2.5 py-1 text-[11px]';
  const iconClass = compact ? 'h-3 w-3 shrink-0' : 'h-3.5 w-3.5 shrink-0';

  return (
    <div className={`min-w-0 max-w-full ${compact ? 'space-y-1.5' : 'space-y-2'}`}>
      {/* Primary Context Row: Source Pill + Credit / Potential Pill + Scheduled Appointment Pill */}
      <div className="flex flex-wrap items-center gap-1.5 min-w-0">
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
            <span>Prospecto General</span>
          </span>
        )}

        {usCredit && (
          <span
            title={usCredit.title}
            data-preserve-surface={usCredit.preserveSurface ? 'true' : undefined}
            className={`inline-flex max-w-full min-w-0 items-center gap-1.5 rounded-full border leading-snug ${usCredit.className} ${pillPadding}`}
          >
            <CreditCard className={iconClass} />
            <span className="min-w-0 break-words">{usCredit.label}</span>
          </span>
        )}

        {hasAppointment && (
          <span
            className={`inline-flex max-w-full min-w-0 flex-wrap items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 font-bold text-emerald-900 ${pillPadding}`}
          >
            <CalendarCheck2 className={`${iconClass} text-emerald-700`} />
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
                <span aria-hidden="true" className="opacity-55">·</span>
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
      </div>

      {/* Qualification Details: New Operational Fields + Legacy Web Quiz Fields */}
      {(hasSecondaryQual || legacySummaries.length > 0) && (
        <div className="flex flex-wrap items-center gap-1.5 min-w-0">
          {/* New Qualification Fields */}
          {whoCooksLabel && (
            <span
              className={`inline-flex max-w-full min-w-0 items-center gap-1 rounded-lg border border-[#EAD9C2] bg-[#FAF3E8] font-semibold text-[#4E382B] leading-snug ${pillPadding}`}
            >
              <ChefHat className={`${iconClass} text-[#9E4725]`} />
              <span className="min-w-0 break-words">
                Cocina: <strong>{whoCooksLabel}</strong>
              </span>
            </span>
          )}

          {preferredSlotLabel && (
            <span
              className={`inline-flex max-w-full min-w-0 items-center gap-1 rounded-lg border font-semibold leading-snug ${getSlotAccentClass(
                q?.preferredTimeSlot
              )} ${pillPadding}`}
            >
              {PreferredSlotIcon && <PreferredSlotIcon className={iconClass} />}
              <span className="min-w-0 break-words">
                Horario: <strong>{preferredSlotLabel}</strong>
              </span>
            </span>
          )}

          {decisionMakerLabel && (
            <span
              className={`inline-flex max-w-full min-w-0 items-center gap-1 rounded-lg border border-[#EAD9C2] bg-[#FAF3E8] font-semibold text-[#4E382B] leading-snug ${pillPadding}`}
            >
              <Scale className={`${iconClass} text-[#9E4725]`} />
              <span className="min-w-0 break-words">
                Decisiones: <strong>{decisionMakerLabel}</strong>
              </span>
            </span>
          )}

          {hasGoldenTicketInfo &&
            (usesGoldenTicket && goldenArticles.length > 0 ? (
              goldenArticles.map((article, idx) => {
                const productKey = resolveRoyalProductKey(article);
                return (
                  <span
                    key={`golden-article-${idx}-${article}`}
                    className={`inline-flex max-w-full min-w-0 items-center gap-1.5 rounded-lg border border-amber-300/80 bg-amber-50 font-semibold text-amber-950 leading-snug ${pillPadding}`}
                  >
                    {productKey ? (
                      <RoyalProductIcon productKey={productKey} className="h-4 w-4 shrink-0" />
                    ) : (
                      <Ticket className={iconClass} />
                    )}
                    <span className="min-w-0 break-words">
                      {goldenArticles.length > 1 ? (
                        <>
                          Boleto Dorado <strong>#{idx + 1}</strong> · {article}
                        </>
                      ) : (
                        <>
                          Boleto Dorado: <strong>Sí</strong> · {article}
                        </>
                      )}
                    </span>
                  </span>
                );
              })
            ) : (
              <span
                className={`inline-flex max-w-full min-w-0 items-center gap-1.5 rounded-lg border font-semibold leading-snug ${
                  usesGoldenTicket
                    ? 'border-amber-300/80 bg-amber-50 text-amber-950'
                    : 'border-stone-200 bg-stone-100 text-stone-700'
                } ${pillPadding}`}
              >
                <Ticket className={iconClass} />
                <span className="min-w-0 break-words">
                  Boleto Dorado: <strong>{usesGoldenTicket ? 'Sí' : 'No'}</strong>
                </span>
              </span>
            ))}

          {/* Old Web Qualification Fields */}
          {hasIsClient && (
            <span
              className={`inline-flex max-w-full min-w-0 items-center gap-1 rounded-lg border font-semibold leading-snug ${
                q?.isClient
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                  : 'bg-amber-50 border-amber-200 text-amber-900'
              } ${pillPadding}`}
            >
              <UserCheck className={iconClass} />
              <span>{q?.isClient ? 'Es cliente' : 'No es cliente'}</span>
            </span>
          )}

          {hasKnowsBrand && (
            <span
              className={`inline-flex max-w-full min-w-0 items-center gap-1 rounded-lg border border-sky-200 bg-sky-50 font-semibold text-sky-900 leading-snug ${pillPadding}`}
            >
              <Sparkles className={iconClass} />
              <span>{q?.knowsBrand ? 'Conoce Royal Prestige' : 'No conocía la marca'}</span>
            </span>
          )}

          {hasProductRating && (
            <span
              className={`inline-flex max-w-full min-w-0 items-center gap-1 rounded-lg border border-amber-200 bg-amber-50 font-semibold text-amber-900 tabular-nums leading-snug ${pillPadding}`}
            >
              <Star className={`${iconClass} fill-current`} />
              <span>Calificación: {q?.productRating}/5</span>
            </span>
          )}

          {desiredProduct && (
            <span
              className={`inline-flex max-w-full min-w-0 items-center gap-1.5 rounded-lg border border-[#EAD9C2] bg-[#FAF3E8] font-medium text-[#4E382B] leading-snug ${pillPadding}`}
            >
              {desiredProductKey ? (
                <RoyalProductIcon productKey={desiredProductKey} className="h-4 w-4 shrink-0" />
              ) : (
                <Package className={`${iconClass} text-[#9E4725]`} />
              )}
              <span className="min-w-0 break-words">Interés: {desiredProduct}</span>
            </span>
          )}

          {healthyEatingInterest && (
            <span
              className={`inline-flex max-w-full min-w-0 items-center gap-1 rounded-lg border border-emerald-200/80 bg-emerald-50/80 font-medium text-emerald-900 leading-snug ${pillPadding}`}
            >
              <Heart className={iconClass} />
              <span className="min-w-0 break-words">{healthyEatingInterest}</span>
            </span>
          )}

          {hasCedeGoldenTicket && (
            <span
              className={`inline-flex max-w-full min-w-0 items-center gap-1 rounded-lg border border-amber-200 bg-amber-50 font-semibold text-amber-900 leading-snug ${pillPadding}`}
            >
              <Ticket className={iconClass} />
              <span>
                {q?.cedeGoldenTicket ? 'Cede Boleto Dorado (QR)' : 'Usa Boleto Dorado directo'}
              </span>
            </span>
          )}

          {legacySummaries.map((summary, index) => (
            <span
              key={`legacy-qual-${index}`}
              className={`max-w-full min-w-0 break-words leading-snug rounded-lg border border-[#EAD9C2] bg-[#FAF3E8] font-medium text-[#4E382B] ${pillPadding}`}
            >
              {summary}
            </span>
          ))}
        </div>
      )}

      {/* Reposo Reason Callout Block */}
      {!hideReposoNote && reposoReason && (
        <div
          className={`flex items-start gap-2 rounded-xl border border-orange-300/85 bg-orange-50/85 text-orange-950 min-w-0 max-w-full ${
            compact ? 'px-2.5 py-1.5 text-[11px]' : 'px-3 py-2 text-xs'
          }`}
        >
          <PauseCircle
            className={`${compact ? 'h-3.5 w-3.5 mt-0.5' : 'h-4 w-4 mt-0.5'} shrink-0 text-orange-600`}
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

      {/* Client Note Callout Block */}
      {cleanNote && (
        <div
          className={`flex items-start gap-2 rounded-xl border border-[#E6D5BF] bg-[#FAF3E8]/75 text-[#4E382B] min-w-0 max-w-full ${
            compact ? 'px-2.5 py-1.5 text-[11px]' : 'px-3 py-2 text-xs'
          }`}
        >
          <StickyNote
            className={`${compact ? 'h-3.5 w-3.5 mt-0.5' : 'h-4 w-4 mt-0.5'} shrink-0 text-[#B84A27]`}
          />
          <p
            title={cleanNote}
            className={`min-w-0 flex-1 break-words leading-relaxed italic ${
              compact ? 'line-clamp-2' : 'whitespace-pre-wrap'
            }`}
          >
            “{cleanNote}”
          </p>
        </div>
      )}
    </div>
  );
};
