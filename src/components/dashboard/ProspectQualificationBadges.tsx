import React from 'react';
import {
  CalendarCheck2,
  ChefHat,
  CreditCard,
  Globe,
  Heart,
  MoonStar,
  Package,
  Scale,
  Sparkles,
  Star,
  StickyNote,
  Sun,
  Sunrise,
  Ticket,
  UserCheck,
} from 'lucide-react';
import type { Lead, TimeSlot } from '../../types/app';
import {
  formatAppointmentDate,
  formatHouseholdRole,
  formatTimeSlot,
} from '../../shared/qualificationCatalog';
import { RoyalProductIcon, resolveRoyalProductKey } from '../shared/RoyalProductIcon';

export interface ProspectQualificationBadgesProps {
  lead: Lead;
  compact?: boolean;
  showAppointment?: boolean;
}

const LEGACY_MANUAL_NOTE_BOILERPLATE =
  'registrado manualmente desde dashboard operativo.';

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

  const status = q.usCreditEstablished;
  const rawLabel = (q.usCreditLabel || '').trim();

  if (status === 'yes') {
    return {
      label: 'Buen Crédito · Alto potencial (VIP)',
      title: rawLabel || 'Buen crédito establecido en EE. UU. · Alto potencial (VIP)',
      className:
        'border-amber-300/75 bg-gradient-to-r from-emerald-700 via-emerald-600 to-amber-500 font-bold text-white shadow-[0_4px_12px_-4px_rgba(5,150,105,0.45)]',
      preserveSurface: true,
    };
  }
  if (status === 'building') {
    return {
      label: 'Construyendo crédito · Potencial medio',
      title: rawLabel || 'Construyendo crédito en EE. UU. · Potencial medio',
      className: 'border-amber-300/85 bg-amber-50 font-bold text-amber-950',
    };
  }
  if (status === 'no') {
    return {
      label: 'Sin historial de crédito · Básico',
      title: rawLabel || 'Sin historial de crédito en EE. UU. · Básico',
      className: 'border-slate-300 bg-slate-100 font-semibold text-slate-700',
    };
  }
  if (rawLabel) {
    return {
      label: rawLabel,
      title: rawLabel,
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
}) => {
  const q = lead.qualification ?? null;

  const isEventLead =
    lead.leadSourceType === 'event' || Boolean((lead.eventName || '').trim());
  const eventLabel = (lead.eventName || '').trim() || 'Evento';

  const hasAppointment = Boolean(showAppointment && (lead.appointmentDate || '').trim());
  const AppointmentSlotIcon = getSlotIcon(lead.appointmentSlot);

  // New optional qualification fields
  const whoCooksLabel = formatHouseholdRole(q?.whoCooks);
  const preferredSlotLabel = formatTimeSlot(q?.preferredTimeSlot, !compact);
  const PreferredSlotIcon = getSlotIcon(q?.preferredTimeSlot);
  const decisionMakerLabel = formatHouseholdRole(q?.decisionMaker);
  const goldenArticle = (q?.goldenTicketArticle || '').trim();
  const hasGoldenTicketInfo =
    typeof q?.usesGoldenTicket === 'boolean' || goldenArticle.length > 0;
  const usesGoldenTicket =
    typeof q?.usesGoldenTicket === 'boolean'
      ? q.usesGoldenTicket
      : goldenArticle.length > 0;

  // Old web qualification fields
  const usCredit = getUsCreditBadge(lead);
  const hasIsClient = typeof q?.isClient === 'boolean';
  const hasKnowsBrand = typeof q?.knowsBrand === 'boolean';
  const hasProductRating =
    typeof q?.productRating === 'number' && Number.isFinite(q.productRating) && q.productRating > 0;
  const desiredProduct = (q?.desiredProduct || '').trim();
  const goldenArticleProductKey = goldenArticle ? resolveRoyalProductKey(goldenArticle) : null;
  const desiredProductKey = desiredProduct ? resolveRoyalProductKey(desiredProduct) : null;
  const healthyEatingInterest = (q?.healthyEatingInterest || '').trim();
  const hasCedeGoldenTicket = typeof q?.cedeGoldenTicket === 'boolean';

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
            className={`inline-flex max-w-full min-w-0 items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 font-bold text-emerald-900 ${pillPadding}`}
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

          {hasGoldenTicketInfo && (
            <span
              className={`inline-flex max-w-full min-w-0 items-center gap-1.5 rounded-lg border font-semibold leading-snug ${
                usesGoldenTicket
                  ? 'border-amber-300/80 bg-amber-50 text-amber-950'
                  : 'border-stone-200 bg-stone-100 text-stone-700'
              } ${pillPadding}`}
            >
              {usesGoldenTicket && goldenArticleProductKey ? (
                <RoyalProductIcon productKey={goldenArticleProductKey} className="h-4 w-4 shrink-0" />
              ) : (
                <Ticket className={iconClass} />
              )}
              <span className="min-w-0 break-words">
                Boleto Dorado: <strong>{usesGoldenTicket ? 'Sí' : 'No'}</strong>
                {usesGoldenTicket && goldenArticle ? ` · ${goldenArticle}` : ''}
              </span>
            </span>
          )}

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
