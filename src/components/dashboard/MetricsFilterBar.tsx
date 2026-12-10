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
import { CustomAppointmentCalendar } from './CustomAppointmentCalendar';
import { getRoleTheme } from './roleTheme';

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
  appointmentSlotFilter?: TimeSlot | null;
  onAppointmentSlotFilterChange?: (slot: TimeSlot | null) => void;
  totalLeadsCount?: number;
  filteredLeadsCount?: number;
  onClearFilters?: () => void;
  userRole?: UserRole;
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
  appointmentSlotFilter = null,
  onAppointmentSlotFilterChange,
  totalLeadsCount,
  filteredLeadsCount,
  onClearFilters,
  userRole = 'admin',
}) => {
  const [calendarOpen, setCalendarOpen] = useState(false);

  const theme = getRoleTheme(userRole);
  const prefersReducedMotion = useReducedMotion();
  const isVendedor = userRole === 'vendedor';
  const isAiManager = userRole === 'ai_manager';
  const normalizedDirectTag = (vendedorDirectTag || '').trim().toUpperCase();

  const leaderAccounts = useMemo(() => {
    const src = allAccounts ?? accounts;
    return src
      .filter((acc) => acc.role === 'admin')
      .sort((a, b) => a.displayName.localeCompare(b.displayName, 'es'));
  }, [allAccounts, accounts]);

  // Compute appointment counts per date from scoped scheduled leads for calendar glow indicators
  const { appointmentCountsByDate, totalScheduledWithDate } = useMemo(() => {
    const counts: Record<string, number> = {};
    let total = 0;
    for (const lead of leads) {
      if (!lead.appointmentDate) continue;
      if (lead.callOutcome === 'not_scheduled') continue;
      const key = lead.appointmentDate.slice(0, 10);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(key)) continue;
      counts[key] = (counts[key] || 0) + 1;
      total += 1;
    }
    return { appointmentCountsByDate: counts, totalScheduledWithDate: total };
  }, [leads]);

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
        const prefix = ref.emoji?.trim() ? `${ref.emoji.trim()} ` : '✨ ';
        const ownerCtx =
          !isVendedor && (ref.ownerVendedorName || ref.ownerVendedorTag)
            ? ` · de ${ref.ownerVendedorName || ref.ownerVendedorTag}`
            : '';
        embajadorByTag.set(tag, {
          value: `tag:${tag}`,
          label: `${prefix}${ref.name} (${tag})${ownerCtx}${ref.active ? '' : ' · Inactivo'}`,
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

  const hasCalendarFilter = Boolean(appointmentDateFilter) || Boolean(appointmentSlotFilter);
  const hasActiveFilter =
    datePreset !== 'all' ||
    (showAmbassadorFilter && ambassadorFilter !== 'all') ||
    sourceFilter !== 'all' ||
    (isAiManager && leaderFilter !== 'all') ||
    hasCalendarFilter;

  const pillTransition = prefersReducedMotion
    ? { duration: 0.01 }
    : { type: 'spring' as const, stiffness: 400, damping: 30 };

  const showCalendarToggle = Boolean(onAppointmentDateFilterChange);

  return (
    <section
      aria-label="Filtros globales de métricas"
      className="rounded-[18px] sm:rounded-[20px] dsb-glass px-3 sm:px-4 py-2.5 sm:py-3 space-y-2.5 min-w-0 max-w-full overflow-hidden"
      style={{ borderColor: theme.borderTint }}
    >
      {/* Row 1: Date Presets + Calendar Toggle + Reset */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2 sm:gap-2.5 min-w-0">
        <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-1.5 sm:gap-2 min-w-0 w-full lg:w-auto">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-700 shrink-0">
            <CalendarDays className={`h-3.5 w-3.5 sm:h-4 sm:w-4 ${theme.textAccent}`} />
            Período:
          </span>
          <div className="flex items-center gap-1 overflow-x-auto overscroll-x-contain w-full sm:w-auto max-w-full sm:flex-wrap rounded-full bg-white/45 backdrop-blur-md p-1 border border-white/75 [-webkit-overflow-scrolling:touch] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {DATE_PRESETS.map((preset) => {
              const active = datePreset === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => onDatePresetChange(preset.id)}
                  className={`relative shrink-0 whitespace-nowrap min-h-[32px] sm:min-h-[30px] rounded-full px-2.5 sm:px-3 py-1 text-[11.5px] sm:text-xs font-semibold transition-colors cursor-pointer ${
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
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {showCalendarToggle && (
            <button
              type="button"
              onClick={() => setCalendarOpen((prev) => !prev)}
              aria-expanded={calendarOpen}
              data-preserve-surface={hasCalendarFilter ? 'true' : undefined}
              className={`inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-bold transition-all cursor-pointer shadow-2xs ${
                hasCalendarFilter
                  ? theme.activePillClass
                  : 'bg-white/75 backdrop-blur-md text-slate-800 hover:bg-white/95'
              }`}
              style={!hasCalendarFilter ? { borderColor: theme.borderTint } : undefined}
            >
              <Calendar className="h-3.5 w-3.5 shrink-0" />
              <span>Calendario de Citas</span>
              {totalScheduledWithDate > 0 && !hasCalendarFilter && (
                <span className={`rounded-full px-1.5 py-0.25 text-[10px] font-bold tabular-nums ${theme.badgeClass}`}>
                  {totalScheduledWithDate}
                </span>
              )}
              {hasCalendarFilter && (
                <span className="rounded-full bg-white/25 px-1.5 py-0.25 text-[10px] font-bold">
                  Activo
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
              className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-full border bg-white/70 backdrop-blur-md px-3 py-1.5 text-xs font-semibold hover:bg-white/95 transition-colors cursor-pointer shadow-2xs ${theme.textAccent}`}
              style={{ borderColor: theme.borderTint }}
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Limpiar
            </button>
          )}
        </div>
      </div>

      {/* Row 2: AI Manager Líder Filter + Vendedor/Canal Filter + Origen/Evento Filter */}
      {(isAiManager || showAmbassadorFilter || onSourceFilterChange) && (
        <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-2 sm:gap-3 pt-2 border-t border-slate-200/60 min-w-0">
          {/* AI Manager Leader Filter */}
          {isAiManager && onLeaderFilterChange && leaderAccounts.length > 0 && (
            <div className="flex items-center gap-2 min-w-0 w-full sm:w-auto">
              <Crown className={`h-4 w-4 shrink-0 ${theme.textAccent}`} />
              <label
                htmlFor="global-leader-filter"
                className="text-xs font-bold text-slate-700 whitespace-nowrap shrink-0 flex items-center gap-1"
              >
                <span className="font-role-fraktur text-sm font-normal">Líder</span>:
              </label>
              <select
                id="global-leader-filter"
                value={leaderFilter}
                onChange={(e) => onLeaderFilterChange(e.target.value)}
                className="w-full sm:w-auto flex-1 sm:flex-none min-w-0 min-h-[38px] max-w-full sm:max-w-[230px] rounded-xl border bg-white/70 backdrop-blur-md px-2.5 sm:px-3 py-1.5 text-base sm:text-xs font-semibold text-slate-900 focus:bg-white/95 focus:outline-none transition-colors shadow-2xs"
                style={{ borderColor: theme.borderTint }}
              >
                <option value="all">Todos los Líderes ({leaderAccounts.length})</option>
                {leaderAccounts.map((acc) => (
                  <option key={acc.id} value={acc.id}>
                    {acc.displayName} ({acc.username}){acc.active ? '' : ' · Inactivo'}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Vendedor / Canal Filter */}
          {showAmbassadorFilter && onAmbassadorFilterChange && (
            <div className="flex items-center gap-2 min-w-0 w-full sm:w-auto">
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
              <select
                id="global-ambassador-filter"
                value={ambassadorFilter}
                onChange={(e) => onAmbassadorFilterChange(e.target.value)}
                className="w-full sm:w-auto flex-1 sm:flex-none min-w-0 min-h-[38px] max-w-full sm:max-w-[240px] rounded-xl border bg-white/70 backdrop-blur-md px-2.5 sm:px-3 py-1.5 text-base sm:text-xs font-semibold text-slate-900 focus:bg-white/95 focus:outline-none transition-colors shadow-2xs"
                style={{ borderColor: theme.borderTint }}
              >
                {isVendedor ? (
                  <>
                    <option value="all">Todos mis canales</option>
                    <option value="direct">
                      Mi canal directo{normalizedDirectTag ? ` (${normalizedDirectTag})` : ''}
                    </option>
                    {embajadorOptions.length > 0 && (
                      <optgroup label="Mis Embajadores">
                        {embajadorOptions.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </optgroup>
                    )}
                  </>
                ) : (
                  <>
                    <option value="all">Todos los vendedores</option>
                    <option value="organic">Orgánico / Sin QR</option>
                    {embajadorOptions.length > 0 ? (
                      <>
                        {vendedorOptions.length > 0 && (
                          <optgroup label="Vendedores (incluye sus Embajadores)">
                            {vendedorOptions.map((opt) => (
                              <option key={opt.value} value={opt.value}>
                                {opt.label}
                              </option>
                            ))}
                          </optgroup>
                        )}
                        <optgroup label="Embajadores">
                          {embajadorOptions.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                              {opt.label}
                            </option>
                          ))}
                        </optgroup>
                      </>
                    ) : (
                      vendedorOptions.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))
                    )}
                  </>
                )}
              </select>
            </div>
          )}

          {/* Origen / Evento Filter */}
          {onSourceFilterChange && (
            <div className="flex items-center gap-2 min-w-0 w-full sm:w-auto">
              <Sparkles className={`h-4 w-4 shrink-0 ${theme.textAccent}`} />
              <label
                htmlFor="global-source-filter"
                className="text-xs font-bold text-slate-700 whitespace-nowrap shrink-0"
              >
                Origen:
              </label>
              <select
                id="global-source-filter"
                value={sourceFilter}
                onChange={(e) => onSourceFilterChange(e.target.value)}
                className="w-full sm:w-auto flex-1 sm:flex-none min-w-0 min-h-[38px] max-w-full sm:max-w-[230px] rounded-xl border bg-white/70 backdrop-blur-md px-2.5 sm:px-3 py-1.5 text-base sm:text-xs font-semibold text-slate-900 focus:bg-white/95 focus:outline-none transition-colors shadow-2xs"
                style={{ borderColor: theme.borderTint }}
              >
                <option value="all">Todos (General + Eventos)</option>
                <option value="general">Prospecto General</option>
                {events.length > 0 && (
                  <optgroup label="Eventos">
                    {events.map((ev) => (
                      <option key={ev.id} value={`event:${ev.id}`}>
                        🎪 {ev.name}
                        {ev.active ? '' : ' (Inactivo)'}
                      </option>
                    ))}
                  </optgroup>
                )}
              </select>
            </div>
          )}
        </div>
      )}

      {/* Expandable Custom Appointment Calendar Filter */}
      <AnimatePresence initial={false}>
        {calendarOpen && showCalendarToggle && onAppointmentDateFilterChange && (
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
              selectedDate={appointmentDateFilter}
              onSelectDate={onAppointmentDateFilterChange}
              selectedSlot={appointmentSlotFilter}
              onSelectSlot={onAppointmentSlotFilterChange}
              appointmentCountsByDate={appointmentCountsByDate}
              title="Filtrar citas agendadas por fecha y franja"
            />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Custom Date Range Inputs + Active Calendar Chips + Result Summary */}
      {(datePreset === 'custom' || (hasActiveFilter && totalLeadsCount !== undefined)) && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pt-2.5 border-t border-slate-200/75 min-w-0">
          {datePreset === 'custom' ? (
            <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2 text-xs w-full sm:w-auto min-w-0">
              <label className="flex flex-col sm:inline-flex sm:flex-row sm:items-center gap-1 sm:gap-1.5 font-semibold text-slate-700 min-w-0">
                <span>Desde:</span>
                <input
                  type="date"
                  value={dateFrom}
                  onChange={(e) => onDateFromChange(e.target.value)}
                  className="w-full sm:w-auto min-w-0 min-h-[40px] sm:min-h-[38px] rounded-xl border bg-white/70 backdrop-blur-md px-2 sm:px-2.5 py-1 text-base sm:text-xs font-semibold text-slate-900 focus:bg-white/95 focus:outline-none transition-colors shadow-2xs"
                  style={{ borderColor: theme.borderTint }}
                />
              </label>
              <label className="flex flex-col sm:inline-flex sm:flex-row sm:items-center gap-1 sm:gap-1.5 font-semibold text-slate-700 min-w-0">
                <span>Hasta:</span>
                <input
                  type="date"
                  value={dateTo}
                  onChange={(e) => onDateToChange(e.target.value)}
                  className="w-full sm:w-auto min-w-0 min-h-[40px] sm:min-h-[38px] rounded-xl border bg-white/70 backdrop-blur-md px-2 sm:px-2.5 py-1 text-base sm:text-xs font-semibold text-slate-900 focus:bg-white/95 focus:outline-none transition-colors shadow-2xs"
                  style={{ borderColor: theme.borderTint }}
                />
              </label>
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-600 min-w-0">
              <Filter className={`h-3.5 w-3.5 shrink-0 ${theme.textAccent}`} />
              {appointmentDateFilter && (
                <span
                  data-preserve-surface="true"
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${theme.activePillClass}`}
                >
                  <Calendar className="h-3 w-3 shrink-0" />
                  <span>Cita: {formatAppointmentDate(appointmentDateFilter)}</span>
                  {onAppointmentDateFilterChange && (
                    <button
                      type="button"
                      onClick={() => onAppointmentDateFilterChange(null)}
                      aria-label="Quitar filtro de fecha de cita"
                      className="ml-0.5 hover:opacity-80 cursor-pointer"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  )}
                </span>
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
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-bold tabular-nums self-start sm:self-auto shrink-0 ${theme.badgeClass}`}
            >
              Mostrando {filteredLeadsCount} de {totalLeadsCount} prospectos
            </span>
          )}
        </div>
      )}
    </section>
  );
};
