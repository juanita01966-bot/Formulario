import React, { useCallback, useEffect, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import {
  Briefcase,
  Calendar,
  Check,
  ChevronRight,
  Flame,
  Package,
  PauseCircle,
  ReceiptText,
  RotateCcw,
  TrendingUp,
  Users,
} from 'lucide-react';
import type { Lead, UserRole } from '../../types/app';
import { getRoleTheme } from './roleTheme';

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
  | 'pending_verify';

interface KpiGridProps {
  leads: Lead[];
  defaultTicketAmount?: number;
  activeFilter: KpiFilterKey;
  onSelectFilter: (filter: KpiFilterKey) => void;
  onOpenMasterReset?: () => void;
  resetSuccessMessage?: string | null;
  title?: string;
  userRole?: UserRole;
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
}) => {
  const theme = getRoleTheme(userRole);
  const prefersReducedMotion = useReducedMotion();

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
  const priority1Leads = activePipelineLeads.filter(
    (l) => (l.priorityLevel ?? l.qualification?.priorityLevel ?? null) === 1
  ).length;
  const priority2Leads = activePipelineLeads.filter(
    (l) => (l.priorityLevel ?? l.qualification?.priorityLevel ?? null) === 2
  ).length;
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

  const orderAmounts = ordenesLeads
    .map((l) => l.orderAmount)
    .filter((amt): amt is number => typeof amt === 'number' && Number.isFinite(amt) && amt > 0);
  const totalVolume = orderAmounts.reduce((acc, cur) => acc + cur, 0);
  const avgTicket =
    orderAmounts.length > 0 ? Math.round(totalVolume / orderAmounts.length) : 0;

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
            className={`inline-flex min-h-[32px] sm:min-h-[40px] items-center justify-center gap-1.5 sm:gap-2 rounded-full dsb-glass-subtle border px-2.5 sm:px-3.5 py-1 sm:py-1.5 text-[11px] sm:text-xs font-bold shadow-sm hover:bg-white/85 transition-all cursor-pointer shrink-0 ${theme.textAccent}`}
            style={{ borderColor: theme.borderTint }}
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

      {/* Executive Ticket Promedio + Live Funnel Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-12 gap-2 sm:gap-3.5">
        <motion.div
          data-preserve-surface="true"
          initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: prefersReducedMotion ? 0 : 0.16, duration: 0.35 }}
          className="lg:col-span-7 relative overflow-hidden flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 sm:gap-3 rounded-[16px] sm:rounded-[22px] p-2.5 sm:px-4 sm:py-3.5 text-[#F5F2EB] border"
          style={{
            background: theme.heroGradient,
            borderColor: isVendedor ? 'rgba(200, 168, 91, 0.42)' : 'rgba(226, 194, 117, 0.28)',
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
          <div className="relative z-10 flex items-center gap-1.5 sm:gap-3 min-w-0">
            <span
              className="flex h-7 w-7 sm:h-10 sm:w-10 shrink-0 items-center justify-center rounded-lg sm:rounded-xl bg-white/[0.09] backdrop-blur-md border"
              style={{
                borderColor: isVendedor ? 'rgba(200, 168, 91, 0.44)' : 'rgba(226, 194, 117, 0.30)',
                color: heroHighlightColor,
              }}
            >
              <ReceiptText className="h-3.5 w-3.5 sm:h-4.5 sm:w-4.5" />
            </span>
            <div className="min-w-0">
              <p className="text-[10.5px] sm:text-sm font-semibold text-[#F5F2EB] tracking-wide leading-tight truncate">
                Ticket promedio
              </p>
              <p className={`hidden sm:block text-xs leading-snug break-words ${heroSubColor}`}>
                {orderAmounts.length > 0
                  ? `${orderAmounts.length} ${orderAmounts.length === 1 ? 'orden con monto' : 'órdenes con monto'} · Total $${totalVolume.toLocaleString('en-US')}`
                  : ordenesCount > 0
                    ? `${ordenesCount} ${ordenesCount === 1 ? 'orden sin monto registrado' : 'órdenes sin monto registrado'}`
                    : 'Sin órdenes cerradas aún'}
              </p>
            </div>
          </div>
          <div
            className="relative z-10 shrink-0 text-lg sm:text-[26px] font-extrabold sm:font-bold tracking-tight leading-none tabular-nums"
            style={{ color: heroHighlightColor }}
          >
            <AnimatedNumber value={avgTicket} prefix="$" />
          </div>
        </motion.div>

        {/* Priority 1 Hot Prospects Spotlight Card */}
        <motion.div
          onPointerMove={handleCardPointerMove}
          onPointerLeave={handleCardPointerLeave}
          initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: prefersReducedMotion ? 0 : 0.2, duration: 0.35 }}
          whileHover={prefersReducedMotion ? undefined : { y: -2, scale: 1.005 }}
          className="group relative overflow-hidden lg:col-span-5 flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 sm:gap-3 rounded-[16px] sm:rounded-[22px] dsb-glass border p-2.5 sm:px-4 sm:py-3.5 text-left transition-all hover:border-orange-300/60"
          style={{
            ['--spot-color' as string]: theme.spotlightRgba,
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
          <div className="relative z-10 flex items-center gap-1.5 sm:gap-3 min-w-0">
            <span
              data-dsb-icon-tile="orange"
              className="flex h-7 w-7 sm:h-10 sm:w-10 shrink-0 items-center justify-center rounded-lg sm:rounded-xl bg-gradient-to-br from-orange-100/90 to-amber-100/90 text-orange-700 border border-orange-200/80 shadow-xs group-hover:scale-105 transition-transform"
            >
              <Flame className="h-3.5 w-3.5 sm:h-4.5 sm:w-4.5" />
            </span>
            <div className="min-w-0">
              <p className="text-[10.5px] sm:text-sm font-bold text-slate-900 leading-tight truncate">
                <span className="sm:hidden">Prioridad 1</span>
                <span className="hidden sm:inline">Prospectos Prioridad 1 (Calientes)</span>
              </p>
              <p className="hidden sm:block text-xs text-slate-600 leading-snug break-words">
                {priority1Pct}% del total
                {priority2Leads > 0
                  ? ` · ${priority2Leads} en Prioridad 2`
                  : ' · Seguimiento prioritario'}
              </p>
            </div>
          </div>
          <div className="relative z-10 flex items-baseline justify-between gap-1.5 w-full sm:w-auto sm:block sm:text-right shrink-0">
            <span className="text-lg sm:text-2xl font-extrabold sm:font-bold text-orange-700 leading-none tabular-nums">
              <AnimatedNumber value={priority1Leads} />
            </span>
            <span className="text-[9px] sm:block sm:text-[10px] font-semibold uppercase tracking-wider text-orange-700 tabular-nums">
              {priority1Pct}% calientes
            </span>
          </div>
        </motion.div>
      </div>
    </section>
  );
};
