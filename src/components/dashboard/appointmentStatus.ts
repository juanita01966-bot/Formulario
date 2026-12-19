import type { AppointmentLifecycleStatus, CallOutcome, Lead } from '../../types/app';

const YMD_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Returns today's calendar date as 'YYYY-MM-DD' in America/Bogota timezone,
 * with a safe fallback to local calendar 'YYYY-MM-DD'.
 */
export function getTodayYmd(now: Date = new Date()): string {
  const date = now instanceof Date && !Number.isNaN(now.getTime()) ? now : new Date();
  try {
    const formatted = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'America/Bogota',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(date);
    if (YMD_PATTERN.test(formatted)) {
      return formatted;
    }
  } catch {
    // Fallback to local YYYY-MM-DD below
  }
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getLeadNotInterestedReason(lead: Lead): string {
  const raw = lead.notInterestedReason ?? lead.qualification?.notInterestedReason ?? '';
  return typeof raw === 'string' ? raw.trim() : '';
}

export function getAppointmentLifecycleStatus(
  lead: Lead,
  todayYmd?: string
): AppointmentLifecycleStatus {
  const outcome: CallOutcome = lead.callOutcome ?? (lead.called ? 'scheduled' : 'pending');
  if (outcome === 'not_interested') return 'not_interested';
  if (outcome === 'not_scheduled') return 'reposo';
  if (outcome === 'pending') return 'unscheduled';

  // outcome === 'scheduled'
  const rawDate = typeof lead.appointmentDate === 'string' ? lead.appointmentDate.trim() : '';
  if (!YMD_PATTERN.test(rawDate)) {
    return 'scheduled';
  }

  const resolvedToday =
    typeof todayYmd === 'string' && YMD_PATTERN.test(todayYmd.trim())
      ? todayYmd.trim()
      : getTodayYmd();

  if (rawDate === resolvedToday) {
    return 'today';
  }

  const hasDemo =
    Boolean(lead.hasDemo) || lead.category === 'demo' || lead.category === 'ambas';
  const hasOrder =
    Boolean(lead.hasOrder) || lead.category === 'orden' || lead.category === 'ambas';

  if (rawDate < resolvedToday && !hasDemo && !hasOrder) {
    return 'expired';
  }

  return 'scheduled';
}

export function isAppointmentExpiredForVendedor(lead: Lead, todayYmd?: string): boolean {
  return getAppointmentLifecycleStatus(lead, todayYmd) === 'expired';
}

export interface AppointmentStatusMeta {
  status: AppointmentLifecycleStatus;
  label: string;
  shortLabel: string;
  description: string;
  pillClassName: string;
  dotClassName: string;
  preserveSurface?: boolean;
}

const APPOINTMENT_STATUS_META_MAP: Record<AppointmentLifecycleStatus, AppointmentStatusMeta> = {
  unscheduled: {
    status: 'unscheduled',
    label: 'Sin agendar',
    shortLabel: 'Sin agendar',
    description: 'Pendiente de contacto o agendamiento por Telemarketing.',
    pillClassName: 'border-slate-300 bg-slate-100 text-slate-700',
    dotClassName: 'bg-slate-400',
    preserveSurface: false,
  },
  scheduled: {
    status: 'scheduled',
    label: 'Agendada',
    shortLabel: 'Agendada',
    description: 'Cita programada y confirmada en calendario.',
    pillClassName: 'border-sky-300/80 bg-sky-50 text-sky-800',
    dotClassName: 'bg-sky-500',
    preserveSurface: false,
  },
  today: {
    status: 'today',
    label: 'Cita del día',
    shortLabel: 'Hoy',
    description: 'Cita programada para hoy — prioridad de ejecución.',
    pillClassName:
      'border-amber-300/85 bg-gradient-to-r from-emerald-600 via-teal-600 to-amber-500 text-white shadow-xs',
    dotClassName: 'bg-amber-200 animate-pulse',
    preserveSurface: true,
  },
  expired: {
    status: 'expired',
    label: 'Cita caducada',
    shortLabel: 'Caducada',
    description: 'La fecha de la cita ya pasó sin demostración ni orden registrada.',
    pillClassName: 'border-rose-300/80 bg-rose-50/90 text-rose-800',
    dotClassName: 'bg-rose-500',
    preserveSurface: false,
  },
  reposo: {
    status: 'reposo',
    label: 'En Reposo',
    shortLabel: 'Reposo',
    description: 'Ya se llamó; continúa en seguimiento por Telemarketing.',
    pillClassName: 'border-orange-300/85 bg-orange-50/90 text-orange-800',
    dotClassName: 'bg-orange-500',
    preserveSurface: false,
  },
  not_interested: {
    status: 'not_interested',
    label: 'No interesado',
    shortLabel: 'No interesado',
    description: 'El prospecto indicó no estar interesado; pendiente de decisión administrativa.',
    pillClassName: 'border-rose-300/80 bg-rose-100/80 text-rose-900',
    dotClassName: 'bg-rose-600',
    preserveSurface: false,
  },
};

export function getAppointmentStatusMeta(
  status: AppointmentLifecycleStatus
): AppointmentStatusMeta {
  return APPOINTMENT_STATUS_META_MAP[status];
}
