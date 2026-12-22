import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  Calendar,
  CalendarDays,
  ChevronDown,
  Crown,
  Filter,
  MoonStar,
  RotateCcw,
  Sparkles,
  Sun,
  Sunrise,
  Users,
  X,
} from 'lucide-react';
import type {
  EventItem,
  Lead,
  ReferralPartner,
  TimeSlot,
  UserAccount,
  UserRole,
} from '../../types/app';
import { formatAppointmentDate, formatTimeSlot } from '../../shared/qualificationCatalog';
import { AmbassadorAvatar } from '../shared/AmbassadorAvatar';
import { AmbassadorEmblemIcon, EventTentIcon } from '../shared/RoyalUiIcons';
import { CustomAppointmentCalendar } from './CustomAppointmentCalendar';
import { DsbDatePicker } from './DsbDatePicker';
import { DsbSelect, type DsbSelectOption } from './DsbSelect';
import { getTodayYmd } from './appointmentStatus';
import { getEffectiveRoleTheme } from './roleTheme';

export type DatePreset = 'all' | 'today' | '7d' | '30d' | 'month' | 'custom';

export interface AmbassadorOption {
  value: string; // 'tag:<TAG>'
  label: string;
  name: string;
  tag: string;
  avatarUrl?: string | null;
  emoji?: string | null;
  partnerType?: 'vendedor' | 'embajador';
  ownerVendedorName?: string | null;
  ownerVendedorTag?: string | null;
  active?: boolean;
}

interface MetricsFilterBarProps {
  datePreset: DatePreset;
  dateFrom: string;
  dateTo: string;
  onDatePresetChange: (preset: DatePreset) => void;
  onDateFromChange: (value: string) => void;
  onDateToChange: (value: string) => void;
  showAmbassadorFilter?: boolean;
  ambassadorFilter?: string; // 'all' | 'organic' | 'direct' | 'tag:<TAG>'
  onAmbassadorFilterChange?: (value: string) => void;
  vendedorDirectTag?: string;
  accounts?: UserAccount[];
  allAccounts?: UserAccount[];
  referrers?: ReferralPartner[];
  leads?: Lead[];
  events?: EventItem[];
  sourceFilter?: string; // 'all' | 'general' | 'event:<id>'
  onSourceFilterChange?: (value: string) => void;
  leaderFilter?: string; // 'all' | '<leaderAccountId>'
  onLeaderFilterChange?: (value: string) => void;
  appointmentDateFilter?: string | null;
  onAppointmentDateFilterChange?: (date: string | null) => void;
  appointmentDatesFilter?: string[];
  onAppointmentDatesFilterChange?: (dates: string[]) => void;
  activeAppointmentCountsByDate?: Record<string, number>;
  expiredAppointmentCountsByDate?: Record<string, number>;
  appointmentSlotFilter?: TimeSlot | null;
  onAppointmentSlotFilterChange?: (slot: TimeSlot | null) => void;
  totalLeadsCount?: number;
  filteredLeadsCount?: number;
  onClearFilters?: () => void;
  userRole?: UserRole;
  customAccentColor?: string | null;
}

const DATE_PRESETS: Array<{ id: DatePreset; label: string }> = [
  { id: 'all', label: 'Todo' },
  { id: 'today', label: 'Hoy' },
  { id: '7d', label: '7 días' },
  { id: '30d', label: '30 días' },
  { id: 'month', label: 'Este mes' },
  { id: 'custom', label: 'Personalizado' },
];

export function resolveDateBounds(
  preset: DatePreset,
  customFrom: string,
  customTo: string
): { startMs: number | null; endMs: number | null } {
  if (preset === 'all') return { startMs: null, endMs: null };

  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
  const endOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);

  if (preset === 'today') {
    return { startMs: startOfToday.getTime(), endMs: endOfToday.getTime() };
  }
  if (preset === '7d') {
    const start = new Date(startOfToday);
    start.setDate(start.getDate() - 6);
    return { startMs: start.getTime(), endMs: endOfToday.getTime() };
  }
  if (preset === '30d') {
    const start = new Date(startOfToday);
    start.setDate(start.getDate() - 29);
    return { startMs: start.getTime(), endMs: endOfToday.getTime() };
  }
  if (preset === 'month') {
    const start = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0);
    return { startMs: start.getTime(), endMs: endOfToday.getTime() };
  }

  // custom
  let startMs: number | null = null;
  let endMs: number | null = null;
  if (customFrom) {
    const d = new Date(`${customFrom}T00:00:00`);
    if (!Number.isNaN(d.getTime())) startMs = d.getTime();
  }
  if (customTo) {
    const d = new Date(`${customTo}T23:59:59.999`);
    if (!Number.isNaN(d.getTime())) endMs = d.getTime();
  }
  return { startMs, endMs };
}

export function isTimestampInRange(
  iso: string | null | undefined,
  bounds: { startMs: number | null; endMs: number | null }
): boolean {
  if (bounds.startMs === null && bounds.endMs === null) return true;
  if (!iso) return false;
  const t = new Date(iso).getTime();
  if (Number.isNaN(t)) return false;
  if (bounds.startMs !== null && t < bounds.startMs) return false;
  if (bounds.endMs !== null && t > bounds.endMs) return false;
  return true;
}

function SlotMiniIcon({ slot }: { slot: TimeSlot }) {
  if (slot === 'manana') return <Sunrise className="h-3 w-3 shrink-0" />;
  if (slot === 'tarde') return <Sun className="h-3 w-3 shrink-0" />;
  return <MoonStar className="h-3 w-3 shrink-0" />;
}

export const MetricsFilterBar: React.FC<MetricsFilterBarProps> = ({
  datePreset,
  dateFrom,
  dateTo,
  onDatePresetChange,
  onDateFromChange,
  onDateToChange,
  showAmbassadorFilter = true,
  ambassadorFilter = 'all',
  onAmbassadorFilterChange,
  vendedorDirectTag,
  accounts = [],
  allAccounts,
  referrers = [],
  leads = [],
  events = [],
  sourceFilter = 'all',
  onSourceFilterChange,
  leaderFilter = 'all',
  onLeaderFilterChange,
  appointmentDateFilter = null,
  onAppointmentDateFilterChange,
  appointmentDatesFilter,
  onAppointmentDatesFilterChange,
  activeAppointmentCountsByDate,
  expiredAppointmentCountsByDate,
  appointmentSlotFilter = null,
  onAppointmentSlotFilterChange,
  totalLeadsCount,
  filteredLeadsCount,
  onClearFilters,
  userRole = 'admin',
  customAccentColor = null,
}) => {
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [mobileExpanded, setMobileExpanded] = useState(false);

  const theme = getEffectiveRoleTheme(userRole, customAccentColor);
  const prefersReducedMotion = useReducedMotion();
  const isVendedor = userRole === 'vendedor';
  const isAiManager = userRole === 'ai_manager';
  const isLider = userRole === 'lider';
  const normalizedDirectTag = (vendedorDirectTag || '').trim().toUpperCase();
  const todayYmd = useMemo(() => getTodayYmd(), []);

  const selectedAppointmentDates = useMemo(() => {
    if (Array.isArray(appointmentDatesFilter)) {
      return Array.from(
        new Set(
          appointmentDatesFilter.filter(
            (d) => typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d)
          )
        )
      ).sort();
    }
    return appointmentDateFilter && /^\d{4}-\d{2}-\d{2}$/.test(appointmentDateFilter)
      ? [appointmentDateFilter]
      : [];
  }, [appointmentDatesFilter, appointmentDateFilter]);

  const leaderAccounts = useMemo(() => {
    const src = allAccounts ?? accounts;
    return src
      .filter((acc) => acc.role === 'lider' || acc.role === 'admin')
      .sort((a, b) => {
        if (a.role !== b.role) return a.role === 'lider' ? -1 : 1;
        return a.displayName.localeCompare(b.displayName, 'es');
      });
  }, [allAccounts, accounts]);

  // Separate active (>= todayYmd) vs past/expired (< todayYmd) counts, excluding not_interested and reposo
  const {
    resolvedActiveCounts,
    resolvedExpiredCounts,
    totalActiveScheduledWithDate,
  } = useMemo(() => {
    if (activeAppointmentCountsByDate && expiredAppointmentCountsByDate) {
      let activeTotal = 0;
      for (const [k, count] of Object.entries(activeAppointmentCountsByDate)) {
        if (k >= todayYmd && count > 0) activeTotal += count;
      }
      return {
        resolvedActiveCounts: activeAppointmentCountsByDate,
        resolvedExpiredCounts: expiredAppointmentCountsByDate,
        totalActiveScheduledWithDate: activeTotal,
      };
    }

    const activeCounts: Record<string, number> = {};
    const expiredCounts: Record<string, number> = {};
    let activeTotal = 0;
    for (const lead of leads) {
      if (!lead.appointmentDate) continue;
      if (lead.callOutcome === 'not_scheduled' || lead.callOutcome === 'not_interested') continue;
      const key = lead.appointmentDate.slice(0, 10);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(key)) continue;
      if (key >= todayYmd) {
        activeCounts[key] = (activeCounts[key] || 0) + 1;
        activeTotal += 1;
      } else {
        expiredCounts[key] = (expiredCounts[key] || 0) + 1;
      }
    }
    return {
      resolvedActiveCounts: activeCounts,
      resolvedExpiredCounts: expiredCounts,
      totalActiveScheduledWithDate: activeTotal,
    };
  }, [leads, activeAppointmentCountsByDate, expiredAppointmentCountsByDate, todayYmd]);

  // Build deduplicated lists of vendedor and embajador options
  const { vendedorOptions, embajadorOptions, allAmbassadorOptions } = useMemo(() => {
    const vendedorByTag = new Map<string, AmbassadorOption>();
    const embajadorByTag = new Map<string, AmbassadorOption>();
    const embCountByOwnerId = new Map<string, number>();
    const embCountByOwnerTag = new Map<string, number>();

    for (const ref of referrers) {
      if (ref.partnerType !== 'embajador') continue;
      if (ref.ownerVendedorAccountId) {
        embCountByOwnerId.set(
          ref.ownerVendedorAccountId,
          (embCountByOwnerId.get(ref.ownerVendedorAccountId) || 0) + 1
        );
      }
      const oTag = (ref.ownerVendedorTag || '').trim().toUpperCase();
      if (oTag) {
        embCountByOwnerTag.set(oTag, (embCountByOwnerTag.get(oTag) || 0) + 1);
      }
    }

    if (!isVendedor) {
      for (const acc of accounts) {
        if (acc.role !== 'vendedor') continue;
        const tag = acc.tag.trim().toUpperCase();
        if (!tag) continue;
        const embCount =
          embCountByOwnerId.get(acc.id) || embCountByOwnerTag.get(tag) || 0;
        vendedorByTag.set(tag, {
          value: `tag:${tag}`,
          label: `${acc.displayName} (${tag})${embCount > 0 ? ` · +${embCount} emb.` : ''}${acc.active ? '' : ' · Inactivo'}`,
          name: acc.displayName,
          tag,
          avatarUrl: acc.avatarUrl ?? null,
          partnerType: 'vendedor',
          active: acc.active,
        });
      }
    }

    for (const ref of referrers) {
      const tag = ref.code.trim().toUpperCase();
      if (!tag) continue;

      if (ref.partnerType === 'embajador') {
        const ownerCtx =
          !isVendedor && (ref.ownerVendedorName || ref.ownerVendedorTag)
            ? ` · de ${ref.ownerVendedorName || ref.ownerVendedorTag}`
            : '';
        embajadorByTag.set(tag, {
          value: `tag:${tag}`,
          label: `${ref.name} (${tag})${ownerCtx}${ref.active ? '' : ' · Inactivo'}`,
          name: ref.name,
          tag,
          avatarUrl: ref.avatarUrl ?? null,
          emoji: ref.emoji ?? null,
          partnerType: 'embajador',
          ownerVendedorName: ref.ownerVendedorName ?? null,
          ownerVendedorTag: ref.ownerVendedorTag ?? null,
          active: ref.active,
        });
        continue;
      }

      if (isVendedor) continue;

      const existing = vendedorByTag.get(tag);
      if (existing) {
        if (!existing.avatarUrl && ref.avatarUrl) {
          existing.avatarUrl = ref.avatarUrl;
        }
        if (!existing.emoji && ref.emoji) {
          existing.emoji = ref.emoji;
        }
        continue;
      }
      const embCount =
        (ref.accountId ? embCountByOwnerId.get(ref.accountId) : 0) ||
        embCountByOwnerTag.get(tag) ||
        0;
      vendedorByTag.set(tag, {
        value: `tag:${tag}`,
        label: `${ref.name} (${tag})${embCount > 0 ? ` · +${embCount} emb.` : ''}${ref.active ? '' : ' · Inactivo'}`,
        name: ref.name,
        tag,
        avatarUrl: ref.avatarUrl ?? null,
        emoji: ref.emoji ?? null,
        partnerType: 'vendedor',
        active: ref.active,
      });
    }

    const vList = Array.from(vendedorByTag.values()).sort((a, b) =>
      a.name.localeCompare(b.name, 'es')
    );
    const eList = Array.from(embajadorByTag.values()).sort((a, b) =>
      a.name.localeCompare(b.name, 'es')
    );

    return {
      vendedorOptions: vList,
      embajadorOptions: eList,
      allAmbassadorOptions: [...vList, ...eList],
    };
  }, [accounts, referrers, isVendedor]);

  const selectedAmbassadorOption = useMemo(
    () =>
      ambassadorFilter.startsWith('tag:')
        ? allAmbassadorOptions.find((opt) => opt.value === ambassadorFilter) || null
        : null,
    [ambassadorFilter, allAmbassadorOptions]
  );

  const showLeaderFilter =
    Boolean(onLeaderFilterChange) && leaderAccounts.length > 0 && (isAiManager || isLider);

  const leaderSelectOptions = useMemo<DsbSelectOption[]>(
    () => [
      {
        value: 'all',
        label: isLider
          ? `Mi equipo y Distribuidores (${leaderAccounts.length})`
          : `Todos los Propietarios y Dist. (${leaderAccounts.length})`,
      },
      ...leaderAccounts.map((acc) => ({
        value: acc.id,
        label: `[${acc.role === 'lider' ? 'Propietario' : 'Distribuidor'}] ${acc.displayName} (${acc.username})${acc.active ? '' : ' · Inactivo'}`,
      })),
    ],
    [leaderAccounts, isLider]
  );

  const ambassadorSelectOptions = useMemo<DsbSelectOption[]>(() => {
    if (isVendedor) {
      return [
        { value: 'all', label: 'Todos mis canales' },
        {
          value: 'direct',
          label: `Mi canal directo${normalizedDirectTag ? ` (${normalizedDirectTag})` : ''}`,
        },
        ...embajadorOptions.map((opt) => ({
          value: opt.value,
          label: opt.label,
          icon: <AmbassadorEmblemIcon value={opt.emoji} className="h-4 w-4" />,
          group: 'Mis Embajadores',
        })),
      ];
    }
    const base: DsbSelectOption[] = [
      { value: 'all', label: 'Todos los vendedores' },
      { value: 'organic', label: 'Orgánico / Sin QR' },
    ];
    if (embajadorOptions.length > 0) {
      return [
        ...base,
        ...vendedorOptions.map((opt) => ({
          value: opt.value,
          label: opt.label,
          group: 'Vendedores (incluye sus Embajadores)',
        })),
        ...embajadorOptions.map((opt) => ({
          value: opt.value,
          label: opt.label,
          icon: <AmbassadorEmblemIcon value={opt.emoji} className="h-4 w-4" />,
          group: 'Embajadores',
        })),
      ];
    }
    return [
      ...base,
      ...vendedorOptions.map((opt) => ({
        value: opt.value,
        label: opt.label,
      })),
    ];
  }, [isVendedor, normalizedDirectTag, vendedorOptions, embajadorOptions]);

  const sourceSelectOptions = useMemo<DsbSelectOption[]>(
    () => [
      { value: 'all', label: 'Todos (General + Eventos)' },
      { value: 'general', label: 'Prospecto General' },
      ...events.map((ev) => ({
        value: `event:${ev.id}`,
        label: `${ev.name}${ev.active ? '' : ' (Inactivo)'}`,
        icon: <EventTentIcon className="h-4 w-4" />,
        group: 'Eventos',
      })),
    ],
    [events]
  );

  const hasCalendarFilter =
    selectedAppointmentDates.length > 0 || Boolean(appointmentSlotFilter);
  const activeFilterCount =
    (datePreset !== 'all' ? 1 : 0) +
    (showAmbassadorFilter && ambassadorFilter !== 'all' ? 1 : 0) +
    (sourceFilter !== 'all' ? 1 : 0) +
    (showLeaderFilter && leaderFilter !== 'all' ? 1 : 0) +
    (selectedAppointmentDates.length > 0 ? 1 : 0) +
    (appointmentSlotFilter ? 1 : 0);
  const hasActiveFilter = activeFilterCount > 0;

  const pillTransition = prefersReducedMotion
    ? { duration: 0.01 }
    : { type: 'spring' as const, stiffness: 400, damping: 30 };

  const showCalendarToggle = Boolean(
    onAppointmentDatesFilterChange || onAppointmentDateFilterChange
  );

  const handleClearAppointmentDates = () => {
    if (onAppointmentDatesFilterChange) {
      onAppointmentDatesFilterChange([]);
      return;
    }
    onAppointmentDateFilterChange?.(null);
  };

  const handleRemoveSingleAppointmentDate = (dateToRemove: string) => {
    if (onAppointmentDatesFilterChange) {
      onAppointmentDatesFilterChange(
        selectedAppointmentDates.filter((d) => d !== dateToRemove)
      );
      return;
    }
    onAppointmentDateFilterChange?.(null);
  };

  return (
    <section
      aria-label="Filtros globales de métricas"
      className="rounded-[16px] sm:rounded-[20px] dsb-glass sm:px-4 sm:py-3 min-w-0 max-w-full overflow-hidden"
      style={{ borderColor: theme.borderTint }}
    >
      {/* Mobile (< 640px) Collapsed-by-Default Compact 1-Line Summary Bar */}
      <div className="sm:hidden flex items-center justify-between gap-1.5 px-3 py-2 min-h-[42px] min-w-0">
        <button
          type="button"
          onClick={() => setMobileExpanded((prev) => !prev)}
          aria-expanded={mobileExpanded}
          aria-controls="dsb-metrics-filter-body"
          className="flex flex-1 min-w-0 items-center gap-1.5 text-left cursor-pointer focus:outline-none"
        >
          <Filter className={`h-3.5 w-3.5 shrink-0 ${theme.textAccent}`} />
          <span className="text-xs font-bold text-slate-800 whitespace-nowrap">Filtros</span>
          {activeFilterCount > 0 && (
            <span
              data-preserve-surface="true"
              className={`inline-flex h-[18px] min-w-[18px] shrink-0 items-center justify-center rounded-full px-1.5 text-[10px] font-extrabold tabular-nums leading-none ${theme.activePillClass}`}
            >
              {activeFilterCount}
            </span>
          )}
          {totalLeadsCount !== undefined && filteredLeadsCount !== undefined && (
            <span
              className={`inline-flex shrink-0 items-center rounded-full px-2 py-0.5 text-[10.5px] font-bold tabular-nums leading-none ${theme.badgeClass}`}
            >
              {filteredLeadsCount} / {totalLeadsCount}
            </span>
          )}
        </button>

        <div className="flex items-center gap-1.5 shrink-0">
          {hasActiveFilter && onClearFilters && (
            <button
              type="button"
              onClick={onClearFilters}
              className={`inline-flex min-h-[28px] items-center gap-1 rounded-full border bg-white/75 px-2 py-0.5 text-[11px] font-semibold hover:bg-white/95 transition-colors cursor-pointer shadow-2xs ${theme.textAccent}`}
              style={{ borderColor: theme.borderTint }}
            >
              <RotateCcw className="h-3 w-3 shrink-0" />
              <span>Limpiar</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setMobileExpanded((prev) => !prev)}
            aria-expanded={mobileExpanded}
            aria-controls="dsb-metrics-filter-body"
            aria-label={mobileExpanded ? 'Ocultar filtros' : 'Expandir filtros'}
            className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-slate-200/75 bg-white/70 text-slate-700 hover:bg-white/95 transition-colors cursor-pointer"
          >
            <ChevronDown
              className={`h-3.5 w-3.5 transition-transform duration-200 ${mobileExpanded ? 'rotate-180' : ''}`}
            />
          </button>
        </div>
      </div>

      {/* Expandable Filter Controls (Collapsible on < 640px, ALWAYS expanded on sm+) */}
      <div
        id="dsb-metrics-filter-body"
        className={`grid transition-[grid-template-rows,opacity] duration-200 ease-out sm:block ${
          mobileExpanded
            ? 'grid-rows-[1fr] opacity-100'
            : 'grid-rows-[0fr] opacity-0 pointer-events-none sm:pointer-events-auto sm:opacity-100'
        }`}
      >
        <div className="overflow-hidden sm:overflow-visible">
          <div className="border-t border-slate-200/75 sm:border-t-0 p-2.5 sm:p-0 space-y-2 sm:space-y-2.5 min-w-0">
            {/* Row 1: Date Presets + Calendar Toggle + Reset */}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2 sm:gap-2.5 min-w-0">
              <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-1.5 sm:gap-2 min-w-0 w-full lg:w-auto">
                <span className="inline-flex items-center gap-1.5 text-[11px] sm:text-xs font-bold text-slate-700 shrink-0">
                  <CalendarDays className={`h-3.5 w-3.5 sm:h-4 sm:w-4 ${theme.textAccent}`} />
                  Período:
                </span>
                <div className="flex items-center gap-1 overflow-x-auto overscroll-x-contain w-full sm:w-auto max-w-full sm:flex-wrap rounded-full bg-white/45 backdrop-blur-md p-0.5 sm:p-1 border border-white/75 [-webkit-overflow-scrolling:touch] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                  {DATE_PRESETS.map((preset) => {
                    const active = datePreset === preset.id;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => onDatePresetChange(preset.id)}
                        className={`relative shrink-0 whitespace-nowrap min-h-[28px] sm:min-h-[30px] rounded-full px-2.5 sm:px-3 py-1 text-[11px] sm:text-xs font-semibold transition-colors cursor-pointer ${
                          active ? 'text-white' : 'text-slate-700 hover:text-slate-950'
                        }`}
                      >
                        {active && (
                          <motion.span
                            layoutId="dsb-date-preset-pill"
                            transition={pillTransition}
                            data-preserve-surface="true"
                            className={`absolute inset-0 rounded-full ${theme.activePillClass}`}
                          />
                        )}
                        <span className="relative z-10">{preset.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Right: Calendario de Citas Toggle + Clear */}
              <div className="flex flex-wrap items-center gap-2 w-full lg:w-auto lg:justify-end min-w-0 shrink-0">
                {showCalendarToggle && (
                  <button
                    type="button"
                    onClick={() => setCalendarOpen((prev) => !prev)}
                    aria-expanded={calendarOpen}
                    data-preserve-surface={hasCalendarFilter ? 'true' : undefined}
                    className={`inline-flex min-h-[34px] sm:min-h-[38px] max-w-full min-w-0 items-center justify-center gap-1.5 rounded-full border px-3 sm:px-3.5 py-1 sm:py-1.5 text-[11.5px] sm:text-xs font-bold transition-all cursor-pointer shadow-2xs ${
                      hasCalendarFilter
                        ? theme.activePillClass
                        : 'bg-white/75 backdrop-blur-md text-slate-800 hover:bg-white/95'
                    }`}
                    style={!hasCalendarFilter ? { borderColor: theme.borderTint } : undefined}
                  >
                    <Calendar className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">Calendario de Citas</span>
                    {totalActiveScheduledWithDate > 0 && !hasCalendarFilter && (
                      <span className={`shrink-0 rounded-full px-1.5 py-0.25 text-[10px] font-bold tabular-nums ${theme.badgeClass}`}>
                        {totalActiveScheduledWithDate}
                      </span>
                    )}
                    {hasCalendarFilter && (
                      <span className="shrink-0 rounded-full bg-white/25 px-1.5 py-0.25 text-[10px] font-bold tabular-nums">
                        {selectedAppointmentDates.length > 1
                          ? `${selectedAppointmentDates.length} días`
                          : 'Activo'}
                      </span>
                    )}
                    <ChevronDown
                      className={`h-3.5 w-3.5 shrink-0 transition-transform duration-200 ${calendarOpen ? 'rotate-180' : ''}`}
                    />
                  </button>
                )}

                {hasActiveFilter && onClearFilters && (
                  <button
                    type="button"
                    onClick={onClearFilters}
                    className={`hidden sm:inline-flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-full border bg-white/70 backdrop-blur-md px-3 py-1.5 text-xs font-semibold hover:bg-white/95 transition-colors cursor-pointer shadow-2xs ${theme.textAccent}`}
                    style={{ borderColor: theme.borderTint }}
                  >
                    <RotateCcw className="h-3.5 w-3.5 shrink-0" />
                    <span>Limpiar</span>
                  </button>
                )}
              </div>
            </div>

            {/* Row 2: Org/Distribuidor Filter + Vendedor/Canal Filter + Origen/Evento Filter */}
            {(showLeaderFilter || showAmbassadorFilter || onSourceFilterChange) && (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:flex xl:flex-wrap xl:items-center gap-2 sm:gap-2.5 xl:gap-3 pt-2 border-t border-slate-200/75 min-w-0">
                {/* Propietario / Distribuidor Filter */}
                {showLeaderFilter && onLeaderFilterChange && (
                  <div className="flex items-center gap-2 min-w-0 w-full xl:w-auto">
                    <Crown className={`h-4 w-4 shrink-0 ${theme.textAccent}`} />
                    <label
                      htmlFor="global-leader-filter"
                      className="text-xs font-bold text-slate-700 whitespace-nowrap shrink-0 flex items-center gap-1"
                    >
                      <span className="font-role-fraktur text-sm font-normal">Propietario</span>
                      <span className="text-[10.5px] opacity-65">/</span>
                      <span className="font-role-fraktur text-sm font-normal">Dist.</span>:
                    </label>
                    <DsbSelect
                      id="global-leader-filter"
                      value={leaderFilter}
                      onChange={onLeaderFilterChange}
                      options={leaderSelectOptions}
                      ariaLabel="Filtrar por Propietario o Distribuidor"
                      searchable={leaderAccounts.length > 5}
                      size="sm"
                      className="flex-1 min-w-0 xl:flex-none xl:w-[240px]"
                    />
                  </div>
                )}

                {/* Vendedor / Canal Filter */}
                {showAmbassadorFilter && onAmbassadorFilterChange && (
                  <div className="flex items-center gap-2 min-w-0 w-full xl:w-auto">
                    {selectedAmbassadorOption ? (
                      <AmbassadorAvatar
                        name={selectedAmbassadorOption.name}
                        avatarUrl={selectedAmbassadorOption.avatarUrl}
                        emoji={selectedAmbassadorOption.emoji}
                        size="xs"
                        ring="gold"
                      />
                    ) : (
                      <Users className={`h-4 w-4 shrink-0 ${theme.textAccent}`} />
                    )}
                    <label
                      htmlFor="global-ambassador-filter"
                      className="text-xs font-bold text-slate-700 whitespace-nowrap shrink-0"
                    >
                      {isVendedor ? 'Canal:' : 'Vendedor:'}
                    </label>
                    <DsbSelect
                      id="global-ambassador-filter"
                      value={ambassadorFilter}
                      onChange={onAmbassadorFilterChange}
                      options={ambassadorSelectOptions}
                      ariaLabel={isVendedor ? 'Filtrar por canal' : 'Filtrar por vendedor o embajador'}
                      searchable={allAmbassadorOptions.length > 6}
                      size="sm"
                      className="flex-1 min-w-0 xl:flex-none xl:w-[230px]"
                    />
                  </div>
                )}

                {/* Origen / Evento Filter */}
                {onSourceFilterChange && (
                  <div className="flex items-center gap-2 min-w-0 w-full xl:w-auto">
                    <Sparkles className={`h-4 w-4 shrink-0 ${theme.textAccent}`} />
                    <label
                      htmlFor="global-source-filter"
                      className="text-xs font-bold text-slate-700 whitespace-nowrap shrink-0"
                    >
                      Origen:
                    </label>
                    <DsbSelect
                      id="global-source-filter"
                      value={sourceFilter}
                      onChange={onSourceFilterChange}
                      options={sourceSelectOptions}
                      ariaLabel="Filtrar por origen o evento"
                      searchable={events.length > 5}
                      size="sm"
                      className="flex-1 min-w-0 xl:flex-none xl:w-[220px]"
                    />
                  </div>
                )}
              </div>
            )}

            {/* Expandable Custom Appointment Calendar Filter */}
            <AnimatePresence initial={false}>
              {calendarOpen && showCalendarToggle && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
                  className="overflow-hidden pt-2 border-t border-slate-200/70"
                >
                  <CustomAppointmentCalendar
                    mode="filter"
                    userRole={userRole}
                    customAccentColor={customAccentColor}
                    selectedDate={selectedAppointmentDates[0] ?? null}
                    onSelectDate={(date) => {
                      if (!onAppointmentDatesFilterChange) {
                        onAppointmentDateFilterChange?.(date);
                      }
                    }}
                    selectedDates={selectedAppointmentDates}
                    onSelectDates={onAppointmentDatesFilterChange}
                    selectedSlot={appointmentSlotFilter}
                    onSelectSlot={onAppointmentSlotFilterChange}
                    appointmentCountsByDate={resolvedActiveCounts}
                    expiredCountsByDate={resolvedExpiredCounts}
                    title="Filtrar citas agendadas por fecha y franja"
                  />
                </motion.div>
              )}
            </AnimatePresence>

            {/* Custom Date Range Inputs + Active Calendar Chips + Result Summary */}
            {(datePreset === 'custom' || (hasActiveFilter && totalLeadsCount !== undefined)) && (
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2 sm:gap-2.5 pt-2 sm:pt-2.5 border-t border-slate-200/75 min-w-0">
                {datePreset === 'custom' ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:flex lg:flex-wrap items-center gap-2 text-xs w-full lg:w-auto min-w-0">
                    <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-1.5 font-semibold text-slate-700 min-w-0">
                      <span className="shrink-0">Desde:</span>
                      <DsbDatePicker
                        value={dateFrom}
                        onChange={onDateFromChange}
                        placeholder="Fecha inicio"
                        ariaLabel="Fecha desde"
                        clearable
                        size="sm"
                        className="w-full sm:flex-1 lg:w-[172px] lg:flex-none min-w-0"
                      />
                    </div>
                    <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-1.5 font-semibold text-slate-700 min-w-0">
                      <span className="shrink-0">Hasta:</span>
                      <DsbDatePicker
                        value={dateTo}
                        onChange={onDateToChange}
                        placeholder="Fecha fin"
                        ariaLabel="Fecha hasta"
                        clearable
                        size="sm"
                        className="w-full sm:flex-1 lg:w-[172px] lg:flex-none min-w-0"
                      />
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-600 min-w-0">
                    <Filter className={`h-3.5 w-3.5 shrink-0 ${theme.textAccent}`} />
                    {selectedAppointmentDates.length === 1 && (
                      <span
                        data-preserve-surface="true"
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${theme.activePillClass}`}
                      >
                        <Calendar className="h-3 w-3 shrink-0" />
                        <span>Cita: {formatAppointmentDate(selectedAppointmentDates[0])}</span>
                        {showCalendarToggle && (
                          <button
                            type="button"
                            onClick={handleClearAppointmentDates}
                            aria-label="Quitar filtro de fecha de cita"
                            className="ml-0.5 hover:opacity-80 cursor-pointer"
                          >
                            <X className="h-3 w-3" />
                          </button>
                        )}
                      </span>
                    )}
                    {selectedAppointmentDates.length > 1 && (
                      <>
                        {selectedAppointmentDates.slice(0, 3).map((d) => (
                          <span
                            key={d}
                            data-preserve-surface="true"
                            className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-bold ${theme.activePillClass}`}
                          >
                            <Calendar className="h-2.5 w-2.5 shrink-0" />
                            <span>{formatAppointmentDate(d)}</span>
                            {showCalendarToggle && (
                              <button
                                type="button"
                                onClick={() => handleRemoveSingleAppointmentDate(d)}
                                aria-label={`Quitar fecha ${formatAppointmentDate(d)}`}
                                className="ml-0.5 hover:opacity-80 cursor-pointer"
                              >
                                <X className="h-3 w-3" />
                              </button>
                            )}
                          </span>
                        ))}
                        {selectedAppointmentDates.length > 3 && (
                          <span
                            className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-bold tabular-nums ${theme.badgeClass}`}
                          >
                            +{selectedAppointmentDates.length - 3} días
                            {showCalendarToggle && (
                              <button
                                type="button"
                                onClick={handleClearAppointmentDates}
                                aria-label="Quitar todas las fechas seleccionadas"
                                className="ml-0.5 hover:opacity-80 cursor-pointer"
                              >
                                <X className="h-3 w-3" />
                              </button>
                            )}
                          </span>
                        )}
                      </>
                    )}
                    {appointmentSlotFilter && (
                      <span
                        data-preserve-surface="true"
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${theme.activePillClass}`}
                      >
                        <SlotMiniIcon slot={appointmentSlotFilter} />
                        <span>{formatTimeSlot(appointmentSlotFilter)}</span>
                        {onAppointmentSlotFilterChange && (
                          <button
                            type="button"
                            onClick={() => onAppointmentSlotFilterChange(null)}
                            aria-label="Quitar filtro de franja horaria"
                            className="ml-0.5 hover:opacity-80 cursor-pointer"
                          >
                            <X className="h-3 w-3" />
                          </button>
                        )}
                      </span>
                    )}
                    {!hasCalendarFilter && (
                      <span className="truncate sm:whitespace-normal">
                        Filtro activo aplicado a KPIs, Reposo y Prospectos.
                      </span>
                    )}
                  </div>
                )}

                {totalLeadsCount !== undefined && filteredLeadsCount !== undefined && (
                  <span
                    className={`hidden sm:inline-flex max-w-full truncate items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-bold tabular-nums self-start lg:self-auto shrink-0 ${theme.badgeClass}`}
                  >
                    Mostrando {filteredLeadsCount} de {totalLeadsCount} prospectos
                  </span>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
