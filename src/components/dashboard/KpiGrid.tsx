import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  Briefcase,
  Calendar,
  Check,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Flame,
  Package,
  PauseCircle,
  ReceiptText,
  RotateCcw,
  Target,
  TrendingUp,
  Users,
} from 'lucide-react';
import type { Lead, UserRole } from '../../types/app';
import { getTodayYmd } from './appointmentStatus';
import { getEffectiveRoleTheme } from './roleTheme';

export type KpiFilterKey =
  | 'all'
  | 'vip'
  | 'client'
  | 'non_client'
  | 'pending'
  | 'called'
  | 'scheduled'
  | 'today_cita'
  | 'expired_cita'
  | 'reposo'
  | 'not_interested'
  | 'cita'
  | 'demo'
  | 'orden'
  | 'ambas'
  | 'pending_verify'
  | 'priority_1'
  | 'priority_2';

interface KpiGridProps {
  leads: Lead[];
  defaultTicketAmount?: number;
  activeFilter: KpiFilterKey;
  onSelectFilter: (filter: KpiFilterKey) => void;
  onOpenMasterReset?: () => void;
  resetSuccessMessage?: string | null;
  title?: string;
  userRole?: UserRole;
  customAccentColor?: string | null;
}

const SPANISH_MONTHS_LONG = [
  'Enero',
  'Febrero',
  'Marzo',
  'Abril',
  'Mayo',
  'Junio',
  'Julio',
  'Agosto',
  'Septiembre',
  'Octubre',
  'Noviembre',
  'Diciembre',
] as const;

const SPANISH_MONTHS_SHORT = [
  'Ene',
  'Feb',
  'Mar',
  'Abr',
  'May',
  'Jun',
  'Jul',
  'Ago',
  'Sep',
  'Oct',
  'Nov',
  'Dic',
] as const;

function toBogotaYearMonth(raw?: string | null): string | null {
  if (!raw || typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  // Pure YYYY-MM-DD calendar date (e.g. appointmentDate)
  const ymdMatch = /^(\d{4})-(\d{2})-\d{2}$/.exec(trimmed);
  if (ymdMatch) {
    return `${ymdMatch[1]}-${ymdMatch[2]}`;
  }
  const date = new Date(trimmed);
  if (Number.isNaN(date.getTime())) {
    const prefixMatch = /^(\d{4})-(\d{2})/.exec(trimmed);
    return prefixMatch ? `${prefixMatch[1]}-${prefixMatch[2]}` : null;
  }
  return getTodayYmd(date).slice(0, 7);
}

function formatYearMonthSpanish(ym: string): string {
  const match = /^(\d{4})-(\d{2})$/.exec(ym);
  if (!match) return ym;
  const year = match[1];
  const monthIdx = Number(match[2]) - 1;
  const monthName = SPANISH_MONTHS_LONG[monthIdx] ?? match[2];
  return `${monthName} ${year}`;
}

function formatMonthShortSpanish(ym: string): string {
  const match = /^(\d{4})-(\d{2})$/.exec(ym);
  if (!match) return ym;
  const monthIdx = Number(match[2]) - 1;
  return SPANISH_MONTHS_SHORT[monthIdx] ?? match[2];
}

interface MonthlyFinanceRow {
  monthKey: string;
  label: string;
  ordersCount: number;
  ordersWithAmountCount: number;
  demosCount: number;
  volume: number;
  avgTicket: number;
}

function AnimatedNumber({ value, prefix = '' }: { value: number; prefix?: string }) {
  const prefersReducedMotion = useReducedMotion();
  const [display, setDisplay] = useState(value);

  useEffect(() => {
    if (prefersReducedMotion) {
      setDisplay(value);
      return;
    }

    const startVal = display;
    const diff = value - startVal;
    if (diff === 0) return;

    const start = performance.now();
    const duration = 450;
    let rafId = 0;

    const step = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      setDisplay(Math.round(startVal + diff * eased));
      if (t < 1) {
        rafId = requestAnimationFrame(step);
      }
    };
    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [value, prefersReducedMotion]);

  return (
    <span className="tabular-nums">
      {prefix}
      {display.toLocaleString('en-US')}
    </span>
  );
}

export const KpiGrid: React.FC<KpiGridProps> = ({
  leads,
  activeFilter,
  onSelectFilter,
  onOpenMasterReset,
  resetSuccessMessage,
  title = 'Scoreboard de Métricas',
  userRole = 'admin',
  customAccentColor = null,
}) => {
  const theme = getEffectiveRoleTheme(userRole, customAccentColor);
  const prefersReducedMotion = useReducedMotion();
  const [monthlyOpen, setMonthlyOpen] = useState(false);

  const handleCardPointerMove = useCallback((event: React.PointerEvent<HTMLElement>) => {
    if (event.pointerType === 'touch') return;
    const el = event.currentTarget;
    const rect = el.getBoundingClientRect();
    el.style.setProperty('--spot-x', `${(event.clientX - rect.left).toFixed(1)}px`);
    el.style.setProperty('--spot-y', `${(event.clientY - rect.top).toFixed(1)}px`);
    el.style.setProperty('--spot-opacity', '1');
  }, []);

  const handleCardPointerLeave = useCallback((event: React.PointerEvent<HTMLElement>) => {
    event.currentTarget.style.setProperty('--spot-opacity', '0');
  }, []);

  const activePipelineLeads = leads.filter((l) => l.callOutcome !== 'not_interested');
  const totalLeads = activePipelineLeads.length;
  const calledLeads = activePipelineLeads.filter((l) => l.called).length;
  const pendingLeads = activePipelineLeads.filter(
    (l) =>
      (l.callOutcome ?? (l.called ? 'scheduled' : 'pending')) === 'pending' &&
      l.category === 'none'
  ).length;
  const getEffectivePriority = (l: Lead): 1 | 2 | null => {
    const hasDemo = Boolean(l.hasDemo) || l.category === 'demo' || l.category === 'ambas';
    const hasOrder = Boolean(l.hasOrder) || l.category === 'orden' || l.category === 'ambas';
    if (hasDemo || hasOrder) return null;
    const raw = l.priorityLevel ?? l.qualification?.priorityLevel ?? null;
    if (raw === 1 || String(raw) === '1') return 1;
    if (raw === 2 || String(raw) === '2') return 2;
    return null;
  };
  const priority1Leads = activePipelineLeads.filter((l) => getEffectivePriority(l) === 1).length;
  const priority2Leads = activePipelineLeads.filter((l) => getEffectivePriority(l) === 2).length;
  const citasCount = activePipelineLeads.filter((l) => {
    const hasDemo = Boolean(l.hasDemo) || l.category === 'demo' || l.category === 'ambas';
    const hasOrder = Boolean(l.hasOrder) || l.category === 'orden' || l.category === 'ambas';
    return (
      !hasDemo &&
      !hasOrder &&
      (l.category === 'cita' ||
        (l.callOutcome === 'scheduled' && Boolean((l.appointmentDate || '').trim())))
    );
  }).length;
  const demosCount = leads.filter(
    (l) => Boolean(l.hasDemo) || l.category === 'demo' || l.category === 'ambas'
  ).length;
  const reposoCount = activePipelineLeads.filter((l) => l.callOutcome === 'not_scheduled').length;
  const ordenesLeads = leads.filter(
    (l) => Boolean(l.hasOrder) || l.category === 'orden' || l.category === 'ambas'
  );
  const ordenesCount = ordenesLeads.length;
  const pendingVerifyCount = ordenesLeads.filter(
    (l) => l.orderVerificationStatus === 'pending'
  ).length;

  const pct = (part: number, whole: number) => (whole > 0 ? Math.min(100, Math.round((part / whole) * 100)) : 0);

  const prospectosPct = pct(calledLeads, totalLeads);
  const citasPct = pct(citasCount, totalLeads);
  const demosPct = pct(demosCount, totalLeads);
  const ordenesPct = pct(ordenesCount, totalLeads);
  const reposoPct = pct(reposoCount, totalLeads);
  const priority1Pct = pct(priority1Leads, totalLeads);
  const priority2Pct = pct(priority2Leads, totalLeads);

  const orderAmounts = ordenesLeads
    .map((l) => l.orderAmount)
    .filter((amt): amt is number => typeof amt === 'number' && Number.isFinite(amt) && amt > 0);
  const totalVolume = orderAmounts.reduce((acc, cur) => acc + cur, 0);
  const avgTicket =
    orderAmounts.length > 0 ? Math.round(totalVolume / orderAmounts.length) : 0;

  const currentMonthKey = useMemo(() => getTodayYmd().slice(0, 7), []);
  const currentMonthShortLabel = useMemo(
    () => formatMonthShortSpanish(currentMonthKey),
    [currentMonthKey]
  );

  const { monthlyBreakdown, currentMonthSummary, maxMonthVolume } = useMemo(() => {
    const map = new Map<
      string,
      { ordersCount: number; ordersWithAmountCount: number; demosCount: number; volume: number }
    >();

    const ensureBucket = (ym: string) => {
      let bucket = map.get(ym);
      if (!bucket) {
        bucket = { ordersCount: 0, ordersWithAmountCount: 0, demosCount: 0, volume: 0 };
        map.set(ym, bucket);
      }
      return bucket;
    };

    for (const lead of ordenesLeads) {
      const ym =
        toBogotaYearMonth(lead.orderVerifiedAt) ??
        toBogotaYearMonth(lead.sellerConfirmedAt) ??
        toBogotaYearMonth(lead.appointmentDate) ??
        toBogotaYearMonth(lead.createdAt) ??
        currentMonthKey;
      const bucket = ensureBucket(ym);
      bucket.ordersCount += 1;
      if (typeof lead.orderAmount === 'number' && Number.isFinite(lead.orderAmount) && lead.orderAmount > 0) {
        bucket.ordersWithAmountCount += 1;
        bucket.volume += lead.orderAmount;
      }
    }

    for (const lead of leads) {
      const isDemo = Boolean(lead.hasDemo) || lead.category === 'demo' || lead.category === 'ambas';
      if (!isDemo) continue;
      const ym =
        toBogotaYearMonth(lead.sellerConfirmedAt) ??
        toBogotaYearMonth(lead.appointmentDate) ??
        toBogotaYearMonth(lead.createdAt) ??
        currentMonthKey;
      const bucket = ensureBucket(ym);
      bucket.demosCount += 1;
    }

    const rows: MonthlyFinanceRow[] = Array.from(map.entries())
      .sort(([a], [b]) => b.localeCompare(a))
      .map(([monthKey, data]) => ({
        monthKey,
        label: formatYearMonthSpanish(monthKey),
        ordersCount: data.ordersCount,
        ordersWithAmountCount: data.ordersWithAmountCount,
        demosCount: data.demosCount,
        volume: data.volume,
        avgTicket:
          data.ordersWithAmountCount > 0
            ? Math.round(data.volume / data.ordersWithAmountCount)
            : 0,
      }));

    const curr = map.get(currentMonthKey);
    const maxVol = rows.reduce((max, row) => Math.max(max, row.volume), 0);

    return {
      monthlyBreakdown: rows,
      currentMonthSummary: {
        volume: curr?.volume ?? 0,
        ordersCount: curr?.ordersCount ?? 0,
        demosCount: curr?.demosCount ?? 0,
      },
      maxMonthVolume: Math.max(1, maxVol),
    };
  }, [ordenesLeads, leads, currentMonthKey]);

  const cards = [
    {
      key: 'all' as KpiFilterKey,
      tileTone: 'amber' as const,
      title: 'Prospectos',
      count: totalLeads,
      percent: prospectosPct,
      sublabel:
        pendingLeads > 0
          ? `${pendingLeads} nuevos · ${calledLeads} llamados`
          : `${calledLeads} llamados`,
      icon: Users,
      topBar: 'from-[#B88B32]/85 via-[#E2C275] to-[#9A7426]/80',
      iconBg: 'bg-gradient-to-br from-amber-100/85 to-amber-200/70 text-[#8A5610]',
      barColor: 'from-[#D4AF37] to-[#A87D24]',
      glowBg: 'from-[#D4AF37]/12 to-transparent',
    },
    {
      key: 'cita' as KpiFilterKey,
      tileTone: 'rose' as const,
      title: 'Citas',
      count: citasCount,
      percent: citasPct,
      sublabel: 'del total',
      icon: Calendar,
      topBar: 'from-[#8E2334]/85 via-[#C45C6C] to-[#6E1826]/80',
      iconBg: 'bg-gradient-to-br from-rose-100/85 to-rose-200/70 text-[#941B2F]',
      barColor: 'from-[#C45C6C] to-[#8E2334]',
      glowBg: 'from-[#B23A4E]/12 to-transparent',
    },
    {
      key: 'demo' as KpiFilterKey,
      tileTone: 'sky' as const,
      title: 'Demos',
      count: demosCount,
      percent: demosPct,
      sublabel: 'en muestra',
      icon: Briefcase,
      topBar: 'from-[#1F5F7A]/85 via-[#68A6C4] to-[#16465C]/80',
      iconBg: 'bg-gradient-to-br from-sky-100/85 to-cyan-200/70 text-[#0B4F6C]',
      barColor: 'from-[#68A6C4] to-[#236582]',
      glowBg: 'from-[#4A8FB0]/12 to-transparent',
    },
    {
      key: 'orden' as KpiFilterKey,
      tileTone: 'emerald' as const,
      title: 'Órdenes',
      count: ordenesCount,
      percent: ordenesPct,
      sublabel: pendingVerifyCount > 0 ? `${pendingVerifyCount} por verificar` : 'cerradas',
      icon: Package,
      topBar: 'from-[#246950]/85 via-[#68AB8E] to-[#1B523E]/80',
      iconBg: 'bg-gradient-to-br from-emerald-100/85 to-emerald-200/70 text-[#1F5C42]',
      barColor: 'from-[#68AB8E] to-[#266D53]',
      glowBg: 'from-[#3D8C6E]/12 to-transparent',
    },
    {
      key: 'reposo' as KpiFilterKey,
      tileTone: 'orange' as const,
      title: 'En Reposo',
      count: reposoCount,
      percent: reposoPct,
      sublabel: 'en seguimiento',
      icon: PauseCircle,
      topBar: 'from-orange-600/90 via-orange-400 to-amber-600/85',
      iconBg: 'bg-gradient-to-br from-orange-100/90 to-orange-200/80 text-orange-800',
      barColor: 'from-orange-400 to-orange-600',
      glowBg: 'from-orange-500/15 to-transparent',
    },
  ];

  const isVendedor = userRole === 'vendedor';
  const heroHighlightColor = isVendedor ? '#EAD7A2' : '#E9CE8A';
  const heroSubColor = isVendedor ? 'text-[#E3EBDC]/82' : 'text-[#F5F2EB]/78';

  return (
    <section aria-label="Indicadores de desempeño QR Caliente" className="space-y-2 sm:space-y-3">
      {/* Scoreboard Header + Admin Master Reset Trigger */}
      <div className="flex items-center justify-between gap-2 min-w-0">
        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 min-w-0">
          <h2 className="font-serif text-sm sm:text-lg font-bold text-slate-900 truncate">{title}</h2>
          {resetSuccessMessage && (
            <span className="inline-flex items-center gap-1 rounded-full border border-emerald-300/80 bg-emerald-50/85 backdrop-blur-md px-2.5 sm:px-3 py-0.5 text-[11px] sm:text-xs font-semibold text-emerald-800 shadow-xs">
              <Check className="h-3 w-3 sm:h-3.5 sm:w-3.5 shrink-0 text-emerald-600" />
              <span className="truncate">{resetSuccessMessage}</span>
            </span>
          )}
        </div>

        {onOpenMasterReset && (
          <button
            type="button"
            onClick={onOpenMasterReset}
            data-preserve-surface={theme.isCustomAccent || theme.isRainbow ? 'true' : undefined}
            className={`inline-flex min-h-[32px] sm:min-h-[40px] items-center justify-center gap-1.5 sm:gap-2 rounded-full border px-2.5 sm:px-3.5 py-1 sm:py-1.5 text-[11px] sm:text-xs font-bold shadow-sm transition-all cursor-pointer shrink-0 ${
              theme.isCustomAccent || theme.isRainbow
                ? 'dsb-role-btn-secondary'
                : `dsb-glass-subtle hover:bg-white/85 ${theme.textAccent}`
            }`}
            style={theme.isCustomAccent || theme.isRainbow ? undefined : { borderColor: theme.borderTint }}
            title="Restablecer clientes a 0"
          >
            <RotateCcw className="h-3 w-3 sm:h-3.5 sm:w-3.5 shrink-0" />
            <span className="sm:hidden leading-tight whitespace-nowrap">Reset a 0</span>
            <span className="hidden sm:inline leading-tight whitespace-nowrap">Restablecer clientes a 0</span>
          </button>
        )}
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2 sm:gap-3.5">
        {cards.map((card, idx) => {
          const Icon = card.icon;
          const isSelected = activeFilter === card.key;
          const isWideMobileRow = idx === 4;
          return (
            <motion.button
              key={card.key}
              type="button"
              onClick={() => onSelectFilter(isSelected && card.key !== 'all' ? 'all' : card.key)}
              onPointerMove={handleCardPointerMove}
              onPointerLeave={handleCardPointerLeave}
              initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: prefersReducedMotion ? 0 : idx * 0.04, duration: 0.3 }}
              whileHover={prefersReducedMotion ? undefined : { y: -2, scale: 1.01 }}
              whileTap={prefersReducedMotion ? undefined : { scale: 0.985 }}
              className={`group relative flex h-full overflow-hidden rounded-[16px] sm:rounded-[22px] dsb-glass p-2.5 sm:p-4 text-left border transition-all cursor-pointer ${
                isWideMobileRow
                  ? 'col-span-2 sm:col-span-1 flex-row items-center justify-between gap-2.5 sm:flex-col sm:items-stretch sm:justify-between'
                  : 'flex-col justify-between'
              } ${isSelected ? theme.ringClass : 'hover:border-white/95'}`}
              style={{
                ['--spot-color' as string]: theme.spotlightRgba,
                borderColor: isSelected ? theme.mid : undefined,
                boxShadow: isSelected
                  ? `0 14px 28px -14px ${theme.glowRgba}, inset 0 1px 0 rgba(255,255,255,0.28)`
                  : undefined,
              }}
            >
              {/* Role-tinted pointer radial spotlight */}
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 z-0 transition-opacity duration-300"
                style={{
                  opacity: 'var(--spot-opacity, 0)',
                  background:
                    'radial-gradient(280px circle at var(--spot-x, 50%) var(--spot-y, 50%), var(--spot-color), transparent 70%)',
                }}
              />
              {/* Restrained metallic hairline top strip */}
              <div className={`absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r opacity-85 ${card.topBar}`} />
              <div
                className={`pointer-events-none hidden sm:block absolute -right-8 -top-8 h-24 w-24 rounded-full bg-gradient-to-br ${card.glowBg} blur-2xl opacity-35 group-hover:opacity-65 transition-opacity`}
              />

              <div
                className={`relative z-10 min-w-0 ${
                  isWideMobileRow ? 'flex-1 flex items-center justify-between gap-2 sm:block sm:w-full' : 'w-full'
                }`}
              >
                <div className="flex items-center justify-between gap-1 sm:gap-2 min-w-0">
                  <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
                    <span
                      data-dsb-icon-tile={card.tileTone}
                      className={`flex h-7 w-7 sm:h-10 sm:w-10 shrink-0 items-center justify-center rounded-lg sm:rounded-xl shadow-xs group-hover:scale-105 transition-transform ${card.iconBg}`}
                    >
                      <Icon className="h-3.5 w-3.5 sm:h-4.5 sm:w-4.5" />
                    </span>
                    <span className="text-[10.5px] sm:text-xs font-semibold text-slate-700 leading-tight truncate">
                      {card.title}
                    </span>
                  </div>
                  {isSelected ? (
                    <span
                      data-preserve-surface={theme.isCustomAccent || theme.isRainbow ? 'true' : undefined}
                      className={`sm:hidden shrink-0 rounded-full px-1.5 py-0.5 text-[9px] font-extrabold uppercase tracking-wide ${theme.badgeClass}`}
                    >
                      Activo
                    </span>
                  ) : null}
                  <ChevronRight className="hidden sm:block h-3.5 w-3.5 shrink-0 text-slate-400 group-hover:text-slate-700 group-hover:translate-x-0.5 transition-all" />
                </div>

                <div
                  className={`${
                    isWideMobileRow
                      ? 'flex items-baseline gap-1.5 sm:mt-2.5 sm:justify-between shrink-0'
                      : 'mt-1.5 sm:mt-2.5 flex items-baseline justify-between gap-1 sm:gap-1.5'
                  }`}
                >
                  <div className="text-lg sm:text-2xl font-extrabold tracking-tight leading-none text-slate-900 tabular-nums">
                    <AnimatedNumber value={card.count} />
                  </div>
                  <span
                    data-preserve-surface={theme.isCustomAccent || theme.isRainbow ? 'true' : undefined}
                    className={`inline-flex shrink-0 items-center gap-0.5 rounded-full px-1.5 sm:px-2 py-0.5 text-[9.5px] sm:text-[10px] font-bold tabular-nums border ${theme.badgeClass}`}
                  >
                    <TrendingUp className="h-2.5 w-2.5 sm:h-3 sm:w-3" />
                    {card.percent}%
                  </span>
                </div>
              </div>

              <div className={`relative z-10 w-full ${isWideMobileRow ? 'hidden sm:block sm:mt-2.5' : 'mt-1.5 sm:mt-2.5'}`}>
                <div className="h-1 sm:h-1.5 w-full overflow-hidden rounded-full bg-slate-900/10">
                  <motion.div
                    className={`relative h-full rounded-full bg-gradient-to-r ${card.barColor}`}
                    initial={{ width: 0 }}
                    animate={{ width: `${Math.min(100, Math.max(card.count > 0 ? 6 : 0, card.percent))}%` }}
                    transition={{ duration: prefersReducedMotion ? 0.01 : 0.65, ease: [0.22, 1, 0.36, 1] }}
                  >
                    <span className="hidden sm:block absolute inset-0 bg-gradient-to-r from-transparent via-white/25 to-transparent animate-shimmer" />
                  </motion.div>
                </div>
                <div className="hidden sm:flex mt-1.5 flex-wrap items-center justify-between gap-x-1.5 gap-y-0.5 text-[10.5px] leading-snug text-slate-600">
                  <span className="font-medium break-words min-w-0">{card.sublabel}</span>
                  <span className={`text-[10px] font-semibold shrink-0 ml-auto ${theme.textAccent}`}>
                    {isSelected ? 'Activo' : 'Filtrar'}
                  </span>
                </div>
              </div>
            </motion.button>
          );
        })}
      </div>

      {/* Executive Financial Volume + Monthly Breakdown & Interactive Priority 1 / 2 Strip */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-2 sm:gap-3.5">
        <motion.div
          data-preserve-surface="true"
          initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: prefersReducedMotion ? 0 : 0.16, duration: 0.35 }}
          className="lg:col-span-7 relative overflow-hidden flex flex-col justify-between gap-2 sm:gap-2.5 rounded-[16px] sm:rounded-[22px] p-3 sm:px-4 sm:py-3.5 text-[#F5F2EB] border min-w-0"
          style={{
            background: theme.heroGradient,
            borderColor:
              theme.isCustomAccent || theme.isRainbow
                ? theme.activePillBorder
                : isVendedor
                  ? 'rgba(200, 168, 91, 0.42)'
                  : 'rgba(226, 194, 117, 0.28)',
            boxShadow: `0 18px 38px -16px ${theme.glowRgba}, inset 0 1px 0 rgba(233, 206, 138, 0.24)`,
          }}
        >
          {/* Specular champagne glass sheen overlay */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#E9CE8A]/60 to-transparent"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none hidden sm:block absolute -left-12 -top-16 h-40 w-48 rounded-full bg-white/[0.06] blur-2xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none hidden sm:block absolute -right-10 -bottom-10 h-32 w-32 rounded-full blur-2xl"
            style={{ backgroundColor: isVendedor ? 'rgba(200, 168, 91, 0.20)' : 'rgba(226, 194, 117, 0.13)' }}
          />

          {/* Top Bar: Title + Collapsible "Por mes" Toggle */}
          <div className="relative z-10 flex items-center justify-between gap-2 min-w-0">
            <div className="flex items-center gap-2 min-w-0">
              <span
                className="flex h-7 w-7 sm:h-8 sm:w-8 shrink-0 items-center justify-center rounded-lg sm:rounded-xl bg-white/[0.09] backdrop-blur-md border"
                style={{
                  borderColor: isVendedor ? 'rgba(200, 168, 91, 0.44)' : 'rgba(226, 194, 117, 0.30)',
                  color: heroHighlightColor,
                }}
              >
                <ReceiptText className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
              </span>
              <div className="min-w-0">
                <p className="text-xs sm:text-sm font-bold text-[#F5F2EB] tracking-wide leading-tight truncate">
                  Volumen Financiero
                </p>
                <p className={`text-[10px] sm:text-[11px] leading-tight truncate ${heroSubColor}`}>
                  {orderAmounts.length > 0
                    ? `${ordenesCount} ${ordenesCount === 1 ? 'orden cerrada' : 'órdenes cerradas'}`
                    : ordenesCount > 0
                      ? `${ordenesCount} ${ordenesCount === 1 ? 'orden sin monto' : 'órdenes sin monto'}`
                      : 'Sin órdenes cerradas aún'}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setMonthlyOpen((prev) => !prev)}
              aria-expanded={monthlyOpen}
              className="inline-flex min-h-[28px] sm:min-h-[30px] shrink-0 items-center gap-1 rounded-full border border-white/25 bg-white/[0.10] px-2.5 py-1 text-[11px] font-bold text-[#F5F2EB] hover:bg-white/[0.18] transition-colors cursor-pointer"
            >
              <span>Por mes</span>
              {monthlyBreakdown.length > 0 && (
                <span className="rounded-full bg-white/15 px-1.5 py-[1px] font-mono text-[9.5px] tabular-nums">
                  {monthlyBreakdown.length}
                </span>
              )}
              {monthlyOpen ? (
                <ChevronUp className="h-3.5 w-3.5 shrink-0" />
              ) : (
                <ChevronDown className="h-3.5 w-3.5 shrink-0" />
              )}
            </button>
          </div>

          {/* 3-Column Always-Visible Financial Strip (360px Mobile + Desktop Safe) */}
          <div className="relative z-10 grid grid-cols-3 gap-1.5 sm:gap-2.5 min-w-0">
            {/* 1. Volumen Total */}
            <div className="min-w-0 rounded-xl border border-white/15 bg-black/20 px-2 py-1.5 sm:px-3 sm:py-2">
              <p className={`text-[9.5px] sm:text-[10.5px] font-bold uppercase tracking-wider truncate ${heroSubColor}`}>
                Volumen Total
              </p>
              <div
                className="mt-0.5 text-sm min-[400px]:text-base sm:text-xl font-extrabold tracking-tight leading-tight tabular-nums truncate"
                style={{ color: heroHighlightColor }}
              >
                <AnimatedNumber value={totalVolume} prefix="$" />
              </div>
              <p className={`mt-0.5 text-[9.5px] sm:text-[10.5px] leading-tight truncate ${heroSubColor}`}>
                {ordenesCount} {ordenesCount === 1 ? 'orden' : 'órdenes'}
              </p>
            </div>

            {/* 2. Ticket Promedio */}
            <div className="min-w-0 rounded-xl border border-white/12 bg-white/[0.06] px-2 py-1.5 sm:px-3 sm:py-2">
              <p className={`text-[9.5px] sm:text-[10.5px] font-bold uppercase tracking-wider truncate ${heroSubColor}`}>
                <span className="sm:hidden">Ticket Prom.</span>
                <span className="hidden sm:inline">Ticket Promedio</span>
              </p>
              <div className="mt-0.5 text-sm min-[400px]:text-base sm:text-xl font-extrabold tracking-tight leading-tight text-[#FFFDF7] tabular-nums truncate">
                <AnimatedNumber value={avgTicket} prefix="$" />
              </div>
              <p className={`mt-0.5 text-[9.5px] sm:text-[10.5px] leading-tight truncate ${heroSubColor}`}>
                {orderAmounts.length > 0 ? `${orderAmounts.length} c/monto` : 'Sin monto'}
              </p>
            </div>

            {/* 3. Mes Actual */}
            <div className="min-w-0 rounded-xl border border-emerald-300/20 bg-emerald-500/[0.10] px-2 py-1.5 sm:px-3 sm:py-2">
              <p className={`text-[9.5px] sm:text-[10.5px] font-bold uppercase tracking-wider truncate ${heroSubColor}`}>
                Mes actual
              </p>
              <div className="mt-0.5 text-sm min-[400px]:text-base sm:text-xl font-extrabold tracking-tight leading-tight text-emerald-200 tabular-nums truncate">
                <AnimatedNumber value={currentMonthSummary.volume} prefix="$" />
              </div>
              <p className={`mt-0.5 text-[9.5px] sm:text-[10.5px] leading-tight truncate ${heroSubColor}`}>
                {currentMonthShortLabel} · {currentMonthSummary.ordersCount}{' '}
                {currentMonthSummary.ordersCount === 1 ? 'ord.' : 'órd.'}
              </p>
            </div>
          </div>

          {/* Collapsible Inline Desglose Mensual */}
          <AnimatePresence initial={false}>
            {monthlyOpen && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: prefersReducedMotion ? 0.01 : 0.24, ease: [0.22, 1, 0.36, 1] }}
                className="relative z-10 overflow-hidden"
              >
                <div className="mt-0.5 pt-2.5 border-t border-white/15 space-y-2">
                  <div className="flex items-center justify-between gap-2 text-[10.5px] font-bold uppercase tracking-[0.1em] text-[#E9CE8A]/90">
                    <span>Desglose Mensual</span>
                    <span className="font-mono font-semibold text-[#F5F2EB]/65">
                      {monthlyBreakdown.length}{' '}
                      {monthlyBreakdown.length === 1 ? 'mes' : 'meses'}
                    </span>
                  </div>

                  {monthlyBreakdown.length === 0 ? (
                    <p className={`text-xs py-1 ${heroSubColor}`}>
                      Aún no hay órdenes ni demos registradas para agrupar por mes.
                    </p>
                  ) : (
                    <div className="max-h-[240px] overflow-y-auto pr-0.5 space-y-2">
                      {monthlyBreakdown.map((row) => {
                        const isCurrentMonth = row.monthKey === currentMonthKey;
                        const barWidthPct =
                          row.volume > 0
                            ? Math.min(100, Math.max(8, Math.round((row.volume / maxMonthVolume) * 100)))
                            : 0;
                        return (
                          <div
                            key={row.monthKey}
                            className="rounded-xl border border-white/12 bg-black/20 px-2.5 py-2 space-y-1.5"
                          >
                            <div className="flex items-center justify-between gap-2 min-w-0">
                              <div className="flex items-center gap-1.5 min-w-0">
                                <span className="text-xs font-bold text-[#FFFDF7] truncate">
                                  {row.label}
                                </span>
                                {isCurrentMonth && (
                                  <span className="shrink-0 rounded-full bg-emerald-400/20 border border-emerald-300/35 px-1.5 py-[1px] text-[9px] font-extrabold uppercase tracking-wider text-emerald-200">
                                    Actual
                                  </span>
                                )}
                              </div>
                              <span
                                className="shrink-0 font-mono text-xs sm:text-sm font-extrabold tabular-nums"
                                style={{ color: heroHighlightColor }}
                              >
                                ${row.volume.toLocaleString('en-US')}
                              </span>
                            </div>

                            <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 text-[10.5px] text-[#F5F2EB]/80 tabular-nums">
                              <span>
                                {row.ordersCount}{' '}
                                {row.ordersCount === 1 ? 'orden' : 'órdenes'}
                                {row.demosCount > 0
                                  ? ` · ${row.demosCount} ${row.demosCount === 1 ? 'demo' : 'demos'}`
                                  : ''}
                              </span>
                              <span>
                                Ticket prom.{' '}
                                <strong className="text-[#FFFDF7]">
                                  ${row.avgTicket.toLocaleString('en-US')}
                                </strong>
                              </span>
                            </div>

                            <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                              <div
                                className="h-full rounded-full bg-gradient-to-r from-[#E2C275] via-[#68AB8E] to-[#34D399] transition-all duration-300"
                                style={{ width: `${barWidthPct}%` }}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>

        {/* Interactive Priority 1 & Priority 2 Filter Card */}
        <motion.div
          onPointerMove={handleCardPointerMove}
          onPointerLeave={handleCardPointerLeave}
          initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: prefersReducedMotion ? 0 : 0.2, duration: 0.35 }}
          className="relative overflow-hidden lg:col-span-5 flex flex-col justify-between gap-2 rounded-[16px] sm:rounded-[22px] dsb-glass border p-2.5 sm:px-3.5 sm:py-3.5 text-left min-w-0"
          style={{
            ['--spot-color' as string]: theme.spotlightRgba,
            borderColor:
              activeFilter === 'priority_1'
                ? 'rgba(234, 88, 12, 0.55)'
                : activeFilter === 'priority_2'
                  ? 'rgba(2, 132, 199, 0.55)'
                  : undefined,
          }}
        >
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-0 transition-opacity duration-300"
            style={{
              opacity: 'var(--spot-opacity, 0)',
              background:
                'radial-gradient(300px circle at var(--spot-x, 50%) var(--spot-y, 50%), var(--spot-color), transparent 70%)',
            }}
          />

          <div className="relative z-10 flex items-center justify-between gap-2 min-w-0">
            <span className="text-[11px] sm:text-xs font-bold uppercase tracking-[0.09em] text-slate-600 truncate">
              Prioridad de Prospectos
            </span>
            {activeFilter === 'priority_1' || activeFilter === 'priority_2' ? (
              <button
                type="button"
                onClick={() => onSelectFilter('all')}
                className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold cursor-pointer transition-opacity hover:opacity-80 ${theme.badgeClass}`}
              >
                <RotateCcw className="h-2.5 w-2.5" />
                Ver todos
              </button>
            ) : (
              <span className="text-[10px] font-semibold text-slate-500 shrink-0">
                Toca para filtrar
              </span>
            )}
          </div>

          <div className="relative z-10 grid grid-cols-2 gap-2 flex-1 min-w-0">
            {/* Button 1: Prioridad 1 (Calientes) */}
            <button
              type="button"
              onClick={() =>
                onSelectFilter(activeFilter === 'priority_1' ? 'all' : 'priority_1')
              }
              aria-pressed={activeFilter === 'priority_1'}
              data-preserve-surface={activeFilter === 'priority_1' ? 'true' : undefined}
              className={`group/p1 relative flex flex-col justify-between gap-1.5 rounded-xl sm:rounded-2xl border p-2.5 sm:p-3 text-left transition-all cursor-pointer active:scale-[0.98] min-w-0 ${
                activeFilter === 'priority_1'
                  ? 'bg-gradient-to-br from-[#9A3412] via-[#C2410C] to-[#D97706] text-white border-[#FDBA74]/85 ring-2 ring-amber-400/75 shadow-[0_10px_22px_-8px_rgba(234,88,12,0.58)]'
                  : 'bg-white/60 border-orange-200/80 hover:bg-white/90 hover:border-orange-300/90 text-slate-900 shadow-2xs'
              }`}
            >
              <div className="flex items-center justify-between gap-1.5 min-w-0">
                <span
                  data-dsb-icon-tile={activeFilter === 'priority_1' ? undefined : 'orange'}
                  className={`flex h-7 w-7 sm:h-8 sm:w-8 shrink-0 items-center justify-center rounded-lg border transition-transform group-hover/p1:scale-105 ${
                    activeFilter === 'priority_1'
                      ? 'bg-white/20 text-white border-white/35'
                      : 'bg-gradient-to-br from-orange-100/90 to-amber-100/90 text-orange-700 border-orange-200/80'
                  }`}
                >
                  <Flame className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                </span>
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[9.5px] font-extrabold tabular-nums shrink-0 ${
                    activeFilter === 'priority_1'
                      ? 'bg-white/20 text-white border border-white/35'
                      : 'bg-orange-100/90 text-orange-800 border border-orange-200/80'
                  }`}
                >
                  {priority1Pct}%
                </span>
              </div>

              <div className="min-w-0">
                <div className="flex items-baseline justify-between gap-1">
                  <span
                    className={`text-lg sm:text-2xl font-extrabold leading-none tabular-nums ${
                      activeFilter === 'priority_1' ? 'text-white' : 'text-orange-700'
                    }`}
                  >
                    <AnimatedNumber value={priority1Leads} />
                  </span>
                  {activeFilter === 'priority_1' && (
                    <span className="text-[9px] font-extrabold uppercase tracking-wider text-amber-100">
                      Activo
                    </span>
                  )}
                </div>
                <p
                  className={`mt-1 text-[11px] sm:text-xs font-bold leading-tight truncate ${
                    activeFilter === 'priority_1' ? 'text-white' : 'text-slate-900'
                  }`}
                >
                  Prioridad 1
                </p>
                <p
                  className={`text-[10px] font-semibold leading-tight truncate ${
                    activeFilter === 'priority_1' ? 'text-amber-100/90' : 'text-slate-600'
                  }`}
                >
                  Calientes
                </p>
              </div>
            </button>

            {/* Button 2: Prioridad 2 (Estándar) */}
            <button
              type="button"
              onClick={() =>
                onSelectFilter(activeFilter === 'priority_2' ? 'all' : 'priority_2')
              }
              aria-pressed={activeFilter === 'priority_2'}
              data-preserve-surface={activeFilter === 'priority_2' ? 'true' : undefined}
              className={`group/p2 relative flex flex-col justify-between gap-1.5 rounded-xl sm:rounded-2xl border p-2.5 sm:p-3 text-left transition-all cursor-pointer active:scale-[0.98] min-w-0 ${
                activeFilter === 'priority_2'
                  ? 'bg-gradient-to-br from-[#075985] via-[#0284C7] to-[#0891B2] text-white border-[#7DD3FC]/85 ring-2 ring-sky-400/75 shadow-[0_10px_22px_-8px_rgba(2,132,199,0.58)]'
                  : 'bg-white/60 border-sky-200/80 hover:bg-white/90 hover:border-sky-300/90 text-slate-900 shadow-2xs'
              }`}
            >
              <div className="flex items-center justify-between gap-1.5 min-w-0">
                <span
                  data-dsb-icon-tile={activeFilter === 'priority_2' ? undefined : 'sky'}
                  className={`flex h-7 w-7 sm:h-8 sm:w-8 shrink-0 items-center justify-center rounded-lg border transition-transform group-hover/p2:scale-105 ${
                    activeFilter === 'priority_2'
                      ? 'bg-white/20 text-white border-white/35'
                      : 'bg-gradient-to-br from-sky-100/90 to-cyan-100/90 text-sky-700 border-sky-200/80'
                  }`}
                >
                  <Target className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                </span>
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[9.5px] font-extrabold tabular-nums shrink-0 ${
                    activeFilter === 'priority_2'
                      ? 'bg-white/20 text-white border border-white/35'
                      : 'bg-sky-100/90 text-sky-800 border border-sky-200/80'
                  }`}
                >
                  {priority2Pct}%
                </span>
              </div>

              <div className="min-w-0">
                <div className="flex items-baseline justify-between gap-1">
                  <span
                    className={`text-lg sm:text-2xl font-extrabold leading-none tabular-nums ${
                      activeFilter === 'priority_2' ? 'text-white' : 'text-sky-700'
                    }`}
                  >
                    <AnimatedNumber value={priority2Leads} />
                  </span>
                  {activeFilter === 'priority_2' && (
                    <span className="text-[9px] font-extrabold uppercase tracking-wider text-sky-100">
                      Activo
                    </span>
                  )}
                </div>
                <p
                  className={`mt-1 text-[11px] sm:text-xs font-bold leading-tight truncate ${
                    activeFilter === 'priority_2' ? 'text-white' : 'text-slate-900'
                  }`}
                >
                  Prioridad 2
                </p>
                <p
                  className={`text-[10px] font-semibold leading-tight truncate ${
                    activeFilter === 'priority_2' ? 'text-sky-100/90' : 'text-slate-600'
                  }`}
                >
                  Estándar
                </p>
              </div>
            </button>
          </div>
        </motion.div>
      </div>
    </section>
  );
};
