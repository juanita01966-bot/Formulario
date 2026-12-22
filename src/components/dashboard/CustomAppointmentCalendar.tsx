import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  MoonStar,
  RotateCcw,
  Sparkles,
  Sun,
  Sunrise,
  X,
} from 'lucide-react';
import type { TimeSlot, UserRole } from '../../types/app';
import {
  TIME_SLOT_HOURS,
  TIME_SLOT_OPTIONS,
  formatAppointmentDate,
  formatAppointmentTime,
  formatTimeSlot,
  inferTimeSlotFromTime,
} from '../../shared/qualificationCatalog';
import { DsbSelect, type DsbSelectOption } from './DsbSelect';
import { GlassSpotlightCard } from './GlassSpotlightCard';
import { getTodayYmd } from './appointmentStatus';
import { getEffectiveRoleTheme } from './roleTheme';

export interface CustomAppointmentCalendarProps {
  mode: 'schedule' | 'filter';
  userRole?: UserRole;
  customAccentColor?: string | null;
  selectedDate: string | null; // 'YYYY-MM-DD'
  onSelectDate: (date: string | null) => void;
  selectedDates?: string[];
  onSelectDates?: (dates: string[]) => void;
  selectedSlot?: TimeSlot | null;
  onSelectSlot?: (slot: TimeSlot | null) => void;
  selectedTime?: string | null; // 'HH:MM' 24h
  onSelectTime?: (time: string | null) => void;
  preferredSlot?: TimeSlot | null;
  appointmentCountsByDate?: Record<string, number>;
  expiredCountsByDate?: Record<string, number>;
  compact?: boolean;
  title?: string;
}

const HOUR_12_OPTIONS: DsbSelectOption[] = Array.from({ length: 12 }, (_, idx) => {
  const value = String(idx + 1);
  return { value, label: value };
});

const BASE_MINUTE_OPTIONS: DsbSelectOption[] = [
  { value: '00', label: ':00' },
  { value: '15', label: ':15' },
  { value: '30', label: ':30' },
  { value: '45', label: ':45' },
];

const PERIOD_OPTIONS: DsbSelectOption[] = [
  { value: 'AM', label: 'AM' },
  { value: 'PM', label: 'PM' },
];

function parseTime24To12(
  time?: string | null
): { hour12: string; minute: string; period: 'AM' | 'PM' } | null {
  if (!time) return null;
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(time.trim());
  if (!match) return null;
  const hour24 = Number(match[1]);
  const minute = match[2];
  const period: 'AM' | 'PM' = hour24 >= 12 ? 'PM' : 'AM';
  const hour12 = String(hour24 % 12 === 0 ? 12 : hour24 % 12);
  return { hour12, minute, period };
}

function composeTime12To24(hour12Str: string, minuteStr: string, period: 'AM' | 'PM'): string {
  const parsedHour = Number(hour12Str);
  const safeHour12 = Number.isFinite(parsedHour) && parsedHour >= 1 && parsedHour <= 12 ? parsedHour : 12;
  const hour24 =
    period === 'AM'
      ? safeHour12 === 12
        ? 0
        : safeHour12
      : safeHour12 === 12
        ? 12
        : safeHour12 + 12;
  const safeMinute = /^[0-5]\d$/.test(minuteStr) ? minuteStr : '00';
  return `${pad2(hour24)}:${safeMinute}`;
}

const SPANISH_MONTHS = [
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

const WEEKDAYS_MON_FIRST = ['L', 'M', 'X', 'J', 'V', 'S', 'D'] as const;
const WEEKDAYS_FULL = [
  'Lunes',
  'Martes',
  'Miércoles',
  'Jueves',
  'Viernes',
  'Sábado',
  'Domingo',
] as const;

const SPANISH_MONTHS_SHORT = [
  'ene',
  'feb',
  'mar',
  'abr',
  'may',
  'jun',
  'jul',
  'ago',
  'sep',
  'oct',
  'nov',
  'dic',
] as const;

function pad2(n: number): string {
  return n < 10 ? `0${n}` : String(n);
}

function toDateKey(year: number, monthIndex: number, day: number): string {
  return `${year}-${pad2(monthIndex + 1)}-${pad2(day)}`;
}

function addDaysToDateKey(baseDateKey: string, daysOffset: number): string {
  const parsed = parseDateKey(baseDateKey);
  if (!parsed) return baseDateKey;
  const d = new Date(parsed.year, parsed.month, parsed.day + daysOffset);
  return toDateKey(d.getFullYear(), d.getMonth(), d.getDate());
}

function formatShortChipDate(dateKey: string, todayKey: string): string {
  const parsed = parseDateKey(dateKey);
  if (!parsed) return dateKey;
  const short = `${parsed.day} ${SPANISH_MONTHS_SHORT[parsed.month]}`;
  return dateKey === todayKey ? `Hoy · ${short}` : short;
}

function parseDateKey(dateStr?: string | null): { year: number; month: number; day: number } | null {
  if (!dateStr) return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(dateStr.trim());
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  const check = new Date(year, month, day);
  if (
    Number.isNaN(check.getTime()) ||
    check.getFullYear() !== year ||
    check.getMonth() !== month ||
    check.getDate() !== day
  ) {
    return null;
  }
  return { year, month, day };
}

interface CalendarCell {
  dateKey: string;
  day: number;
  inCurrentMonth: boolean;
  isToday: boolean;
}

function buildMonthGrid(year: number, monthIndex: number, todayKey: string): CalendarCell[] {
  const firstOfMonth = new Date(year, monthIndex, 1);
  // Convert JS Sun=0..Sat=6 into Mon=0..Sun=6
  const startOffset = (firstOfMonth.getDay() + 6) % 7;
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  const prevMonthDate = new Date(year, monthIndex, 0);
  const prevYear = prevMonthDate.getFullYear();
  const prevMonth = prevMonthDate.getMonth();
  const daysInPrevMonth = prevMonthDate.getDate();

  const nextMonthDate = new Date(year, monthIndex + 1, 1);
  const nextYear = nextMonthDate.getFullYear();
  const nextMonth = nextMonthDate.getMonth();

  const cells: CalendarCell[] = [];

  for (let i = startOffset - 1; i >= 0; i--) {
    const day = daysInPrevMonth - i;
    const dateKey = toDateKey(prevYear, prevMonth, day);
    cells.push({
      dateKey,
      day,
      inCurrentMonth: false,
      isToday: dateKey === todayKey,
    });
  }

  for (let day = 1; day <= daysInMonth; day++) {
    const dateKey = toDateKey(year, monthIndex, day);
    cells.push({
      dateKey,
      day,
      inCurrentMonth: true,
      isToday: dateKey === todayKey,
    });
  }

  const totalCells = cells.length <= 35 ? 35 : 42;
  let nextDay = 1;
  while (cells.length < totalCells) {
    const dateKey = toDateKey(nextYear, nextMonth, nextDay);
    cells.push({
      dateKey,
      day: nextDay,
      inCurrentMonth: false,
      isToday: dateKey === todayKey,
    });
    nextDay += 1;
  }

  return cells;
}

interface SlotVisualSpec {
  icon: React.ComponentType<{ className?: string }>;
  selectedCardClass: string;
  iconWellClass: string;
  filterActiveClass: string;
  dotColor: string;
}

const SLOT_VISUALS: Record<TimeSlot, SlotVisualSpec> = {
  manana: {
    icon: Sunrise,
    selectedCardClass:
      'bg-gradient-to-r from-[#8C4A0B] via-[#B86A14] to-[#D99126] text-white border-[#F5D67B]/70 shadow-[0_10px_24px_-8px_rgba(217,145,38,0.60),inset_0_1px_0_rgba(255,248,220,0.45)]',
    iconWellClass:
      'bg-gradient-to-br from-[#B45309] via-[#D97706] to-[#F59E0B] text-white shadow-[0_4px_12px_-3px_rgba(217,119,6,0.45)]',
    filterActiveClass:
      'bg-gradient-to-r from-[#92400E] via-[#B45309] to-[#D97706] text-white border-[#F5D67B]/60 shadow-[0_6px_16px_-4px_rgba(217,119,6,0.50)]',
    dotColor: '#F59E0B',
  },
  tarde: {
    icon: Sun,
    selectedCardClass:
      'bg-gradient-to-r from-[#8F2D14] via-[#C2410C] to-[#EA580C] text-white border-[#FDBA74]/65 shadow-[0_10px_24px_-8px_rgba(234,88,12,0.58),inset_0_1px_0_rgba(255,237,213,0.40)]',
    iconWellClass:
      'bg-gradient-to-br from-[#C2410C] via-[#EA580C] to-[#FB923C] text-white shadow-[0_4px_12px_-3px_rgba(234,88,12,0.45)]',
    filterActiveClass:
      'bg-gradient-to-r from-[#9A3412] via-[#C2410C] to-[#EA580C] text-white border-[#FDBA74]/60 shadow-[0_6px_16px_-4px_rgba(234,88,12,0.48)]',
    dotColor: '#FB923C',
  },
  noche: {
    icon: MoonStar,
    selectedCardClass:
      'bg-gradient-to-r from-[#28246E] via-[#4338CA] to-[#6366F1] text-white border-[#C7D2FE]/60 shadow-[0_10px_24px_-8px_rgba(79,70,229,0.58),inset_0_1px_0_rgba(224,231,255,0.38)]',
    iconWellClass:
      'bg-gradient-to-br from-[#312E81] via-[#4338CA] to-[#6366F1] text-white shadow-[0_4px_12px_-3px_rgba(79,70,229,0.45)]',
    filterActiveClass:
      'bg-gradient-to-r from-[#312E81] via-[#4338CA] to-[#6366F1] text-white border-[#C7D2FE]/55 shadow-[0_6px_16px_-4px_rgba(79,70,229,0.50)]',
    dotColor: '#818CF8',
  },
};

export const CustomAppointmentCalendar: React.FC<CustomAppointmentCalendarProps> = ({
  mode,
  userRole = 'admin',
  customAccentColor = null,
  selectedDate,
  onSelectDate,
  selectedDates,
  onSelectDates,
  selectedSlot = null,
  onSelectSlot,
  selectedTime = null,
  onSelectTime,
  preferredSlot = null,
  appointmentCountsByDate,
  expiredCountsByDate,
  compact = false,
  title,
}) => {
  const theme = getEffectiveRoleTheme(userRole, customAccentColor);
  const prefersReducedMotion = useReducedMotion();
  const todayKey = useMemo(() => getTodayYmd(), []);
  const tomorrowKey = useMemo(() => addDaysToDateKey(todayKey, 1), [todayKey]);

  const isMultiSelectMode = mode === 'filter' && typeof onSelectDates === 'function';

  const effectiveSelectedDates = useMemo(() => {
    if (mode !== 'filter') {
      return selectedDate && /^\d{4}-\d{2}-\d{2}$/.test(selectedDate) ? [selectedDate] : [];
    }
    if (Array.isArray(selectedDates)) {
      return Array.from(
        new Set(selectedDates.filter((d) => typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d)))
      ).sort();
    }
    return selectedDate && /^\d{4}-\d{2}-\d{2}$/.test(selectedDate) ? [selectedDate] : [];
  }, [mode, selectedDates, selectedDate]);

  const selectedDateSet = useMemo(
    () => new Set(effectiveSelectedDates),
    [effectiveSelectedDates]
  );

  const parsedSelectedTime = useMemo(() => parseTime24To12(selectedTime), [selectedTime]);
  const selectedTimeFormatted = useMemo(
    () => formatAppointmentTime(selectedTime),
    [selectedTime]
  );

  const minuteOptions = useMemo<DsbSelectOption[]>(() => {
    const currentMinute = parsedSelectedTime?.minute;
    if (!currentMinute || BASE_MINUTE_OPTIONS.some((opt) => opt.value === currentMinute)) {
      return BASE_MINUTE_OPTIONS;
    }
    return [
      ...BASE_MINUTE_OPTIONS,
      { value: currentMinute, label: `:${currentMinute}` },
    ].sort((a, b) => Number(a.value) - Number(b.value));
  }, [parsedSelectedTime?.minute]);

  const applyTimeSelection = (nextTime: string | null) => {
    onSelectTime?.(nextTime);
    if (nextTime) {
      const inferred = inferTimeSlotFromTime(nextTime);
      if (inferred && inferred !== selectedSlot) {
        onSelectSlot?.(inferred);
      }
    }
  };

  const handleTimeChipClick = (timeValue: string) => {
    if (selectedTime === timeValue) {
      onSelectTime?.(null);
      return;
    }
    applyTimeSelection(timeValue);
  };

  const handleCustomHourChange = (nextHour: string) => {
    const fallbackPeriod: 'AM' | 'PM' =
      parsedSelectedTime?.period ??
      (selectedSlot === 'manana'
        ? 'AM'
        : selectedSlot === 'tarde' || selectedSlot === 'noche'
          ? 'PM'
          : Number(nextHour) >= 8 && Number(nextHour) <= 11
            ? 'AM'
            : 'PM');
    const nextMinute = parsedSelectedTime?.minute ?? '00';
    applyTimeSelection(composeTime12To24(nextHour, nextMinute, fallbackPeriod));
  };

  const handleCustomMinuteChange = (nextMinute: string) => {
    const fallbackPeriod: 'AM' | 'PM' =
      parsedSelectedTime?.period ?? (selectedSlot === 'manana' ? 'AM' : 'PM');
    const fallbackHour =
      parsedSelectedTime?.hour12 ??
      (selectedSlot === 'manana' ? '9' : selectedSlot === 'noche' ? '6' : '2');
    applyTimeSelection(composeTime12To24(fallbackHour, nextMinute, fallbackPeriod));
  };

  const handleCustomPeriodChange = (nextPeriodRaw: string) => {
    const nextPeriod: 'AM' | 'PM' = nextPeriodRaw === 'AM' ? 'AM' : 'PM';
    const fallbackHour =
      parsedSelectedTime?.hour12 ??
      (nextPeriod === 'AM' ? '9' : selectedSlot === 'noche' ? '6' : '2');
    const nextMinute = parsedSelectedTime?.minute ?? '00';
    applyTimeSelection(composeTime12To24(fallbackHour, nextMinute, nextPeriod));
  };

  const initialParsed =
    parseDateKey(effectiveSelectedDates[0] ?? selectedDate) ?? parseDateKey(todayKey)!;
  const [viewYear, setViewYear] = useState<number>(initialParsed.year);
  const [viewMonth, setViewMonth] = useState<number>(initialParsed.month);
  const [monthDirection, setMonthDirection] = useState<number>(1);

  // Keep visible month synced if selectedDate is updated externally in single-date mode
  useEffect(() => {
    if (isMultiSelectMode) return;
    const parsed = parseDateKey(selectedDate);
    if (!parsed) return;
    setViewYear((prevY) => {
      if (prevY !== parsed.year) {
        setMonthDirection(parsed.year > prevY ? 1 : -1);
      }
      return parsed.year;
    });
    setViewMonth((prevM) => {
      if (prevM !== parsed.month) {
        setMonthDirection(parsed.month > prevM ? 1 : -1);
      }
      return parsed.month;
    });
  }, [selectedDate, isMultiSelectMode]);

  const monthKey = `${viewYear}-${pad2(viewMonth + 1)}`;

  const cells = useMemo(
    () => buildMonthGrid(viewYear, viewMonth, todayKey),
    [viewYear, viewMonth, todayKey]
  );

  // Separate active (>= todayKey) vs past/expired (< todayKey) totals for the visible month
  const { monthActiveAppointments, monthExpiredAppointments } = useMemo(() => {
    const prefix = `${monthKey}-`;
    let activeSum = 0;
    let expiredSum = 0;
    const expiredSeen = new Set<string>();

    if (appointmentCountsByDate) {
      for (const [k, count] of Object.entries(appointmentCountsByDate)) {
        if (!k.startsWith(prefix) || count <= 0) continue;
        if (k >= todayKey) {
          activeSum += count;
        } else if (!expiredCountsByDate || !(k in expiredCountsByDate)) {
          expiredSum += count;
          expiredSeen.add(k);
        }
      }
    }

    if (expiredCountsByDate) {
      for (const [k, count] of Object.entries(expiredCountsByDate)) {
        if (!k.startsWith(prefix) || count <= 0) continue;
        if (k < todayKey && !expiredSeen.has(k)) {
          expiredSum += count;
          expiredSeen.add(k);
        }
      }
    }

    return {
      monthActiveAppointments: activeSum,
      monthExpiredAppointments: expiredSum,
    };
  }, [appointmentCountsByDate, expiredCountsByDate, monthKey, todayKey]);

  const getCountForDate = (dateKey: string): { active: number; expired: number } => {
    const isPast = dateKey < todayKey;
    const rawActive = appointmentCountsByDate?.[dateKey] ?? 0;
    const rawExpired = expiredCountsByDate?.[dateKey] ?? 0;
    if (isPast) {
      return {
        active: 0,
        expired: rawExpired > 0 ? rawExpired : rawActive,
      };
    }
    return {
      active: rawActive,
      expired: 0,
    };
  };

  const selectedTotalAppointments = useMemo(() => {
    let total = 0;
    for (const dateKey of effectiveSelectedDates) {
      const { active, expired } = getCountForDate(dateKey);
      total += active + expired;
    }
    return total;
  }, [effectiveSelectedDates, appointmentCountsByDate, expiredCountsByDate, todayKey]);

  const jumpToMonthOf = (dateKey: string) => {
    const parsed = parseDateKey(dateKey);
    if (!parsed) return;
    const currentOrder = viewYear * 12 + viewMonth;
    const targetOrder = parsed.year * 12 + parsed.month;
    if (targetOrder !== currentOrder) {
      setMonthDirection(targetOrder > currentOrder ? 1 : -1);
      setViewYear(parsed.year);
      setViewMonth(parsed.month);
    }
  };

  const handlePrevMonth = () => {
    setMonthDirection(-1);
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    setMonthDirection(1);
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const applyFilterDates = (nextDates: string[]) => {
    const clean = Array.from(
      new Set(nextDates.filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d)))
    ).sort();
    if (onSelectDates) {
      onSelectDates(clean);
    } else {
      onSelectDate(clean[0] ?? null);
    }
  };

  const handleGoToday = () => {
    jumpToMonthOf(todayKey);
    if (isMultiSelectMode) {
      applyFilterDates([todayKey]);
      return;
    }
    onSelectDate(todayKey);
  };

  const handleQuickNextDays = (daysCount: number) => {
    jumpToMonthOf(todayKey);
    const range: string[] = [];
    for (let i = 0; i < daysCount; i += 1) {
      range.push(addDaysToDateKey(todayKey, i));
    }
    applyFilterDates(range);
  };

  const handleClearSelection = () => {
    if (isMultiSelectMode) {
      onSelectDates?.([]);
      return;
    }
    onSelectDate(null);
  };

  const handleRemoveSelectedDate = (dateKey: string) => {
    if (isMultiSelectMode) {
      applyFilterDates(effectiveSelectedDates.filter((d) => d !== dateKey));
      return;
    }
    onSelectDate(null);
  };

  const handleQuickTomorrow = () => {
    jumpToMonthOf(tomorrowKey);
    onSelectDate(tomorrowKey);
  };

  const handleDayClick = (cell: CalendarCell) => {
    if (!cell.inCurrentMonth) {
      jumpToMonthOf(cell.dateKey);
    }
    if (isMultiSelectMode) {
      const nextDates = selectedDateSet.has(cell.dateKey)
        ? effectiveSelectedDates.filter((d) => d !== cell.dateKey)
        : [...effectiveSelectedDates, cell.dateKey];
      applyFilterDates(nextDates);
      return;
    }
    if (mode === 'filter' && selectedDate === cell.dateKey) {
      onSelectDate(null);
      return;
    }
    onSelectDate(cell.dateKey);
  };

  const next3Range = useMemo(
    () => [todayKey, addDaysToDateKey(todayKey, 1), addDaysToDateKey(todayKey, 2)],
    [todayKey]
  );
  const next7Range = useMemo(
    () => Array.from({ length: 7 }, (_, i) => addDaysToDateKey(todayKey, i)),
    [todayKey]
  );

  const isExactTodayPreset =
    mode === 'filter' &&
    effectiveSelectedDates.length === 1 &&
    effectiveSelectedDates[0] === todayKey;
  const isExactNext3Preset =
    isMultiSelectMode &&
    effectiveSelectedDates.length === 3 &&
    next3Range.every((d, idx) => effectiveSelectedDates[idx] === d);
  const isExactNext7Preset =
    isMultiSelectMode &&
    effectiveSelectedDates.length === 7 &&
    next7Range.every((d, idx) => effectiveSelectedDates[idx] === d);

  const resolvedTitle =
    title ?? (mode === 'schedule' ? 'Programar Cita' : 'Calendario de Citas');

  const monthMotionVariants = prefersReducedMotion
    ? {
        enter: { opacity: 0 },
        center: { opacity: 1 },
        exit: { opacity: 0 },
      }
    : {
        enter: (dir: number) => ({
          opacity: 0,
          x: dir > 0 ? 18 : -18,
        }),
        center: {
          opacity: 1,
          x: 0,
        },
        exit: (dir: number) => ({
          opacity: 0,
          x: dir > 0 ? -18 : 18,
        }),
      };

  const monthTransition = prefersReducedMotion
    ? { duration: 0.01 }
    : { type: 'spring' as const, stiffness: 380, damping: 32, mass: 0.78 };

  const visibleChips = effectiveSelectedDates.slice(0, 8);
  const hiddenChipsCount = Math.max(0, effectiveSelectedDates.length - visibleChips.length);

  return (
    <GlassSpotlightCard
      as="section"
      role={userRole}
      variant="strong"
      className={`rounded-[20px] sm:rounded-[26px] ${
        compact ? 'p-2.5 sm:p-4' : 'p-3 sm:p-5'
      } min-w-0 max-w-full overflow-x-hidden`}
      style={{ borderColor: theme.borderTint }}
    >
      {/* Top Role Metallic Hairline */}
      <div
        aria-hidden="true"
        className={`pointer-events-none ${
          compact
            ? '-mx-2.5 -mt-2.5 sm:-mx-4 sm:-mt-4 mb-2.5 sm:mb-3'
            : '-mx-3 -mt-3 sm:-mx-5 sm:-mt-5 mb-3 sm:mb-4'
        } h-1 dsb-role-strip`}
      />

      {/* Calendar Title & Quick Controls */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0 flex-1">
          <span
            data-preserve-surface="true"
            className={`flex shrink-0 items-center justify-center rounded-xl ${
              compact ? 'h-8 w-8' : 'h-9 w-9'
            } ${theme.activePillClass}`}
          >
            <CalendarDays className={compact ? 'h-4 w-4' : 'h-4.5 w-4.5'} />
          </span>
          <div className="min-w-0">
            <h3
              className={`font-serif font-bold text-slate-900 leading-tight truncate ${
                compact ? 'text-sm sm:text-base' : 'text-base sm:text-lg'
              }`}
            >
              {resolvedTitle}
            </h3>
            <p className="text-[11px] font-medium text-slate-500 leading-tight mt-0.5 truncate">
              {mode === 'filter' ? (
                effectiveSelectedDates.length > 0 ? (
                  <>
                    <span className="font-semibold text-slate-700">
                      {effectiveSelectedDates.length === 1
                        ? formatAppointmentDate(effectiveSelectedDates[0])
                        : `${effectiveSelectedDates.length} días seleccionados`}
                    </span>
                    {selectedSlot ? ` · ${formatTimeSlot(selectedSlot)}` : ''}
                    {appointmentCountsByDate || expiredCountsByDate
                      ? ` (${selectedTotalAppointments} ${
                          selectedTotalAppointments === 1 ? 'cita' : 'citas'
                        })`
                      : ''}
                  </>
                ) : monthActiveAppointments > 0 && monthExpiredAppointments > 0 ? (
                  `${monthActiveAppointments} vigentes · ${monthExpiredAppointments} pasadas en ${SPANISH_MONTHS[viewMonth]}`
                ) : monthActiveAppointments > 0 ? (
                  `${monthActiveAppointments} ${
                    monthActiveAppointments === 1 ? 'cita vigente' : 'citas vigentes'
                  } en ${SPANISH_MONTHS[viewMonth]}`
                ) : monthExpiredAppointments > 0 ? (
                  `0 vigentes · ${monthExpiredAppointments} pasadas en ${SPANISH_MONTHS[viewMonth]}`
                ) : (
                  'Selecciona uno o varios días para filtrar la agenda'
                )
              ) : selectedDate ? (
                <>
                  <span className="font-semibold text-slate-700">
                    {formatAppointmentDate(selectedDate)}
                  </span>
                  {selectedSlot ? ` · ${formatTimeSlot(selectedSlot)}` : ''}
                  {selectedTimeFormatted ? ` · ${selectedTimeFormatted}` : ''}
                </>
              ) : (
                'Elige el día y la franja horaria de la cita'
              )}
            </p>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="flex flex-wrap items-center gap-1 sm:gap-1.5 shrink-0">
          <button
            type="button"
            onClick={handleGoToday}
            aria-pressed={isExactTodayPreset}
            data-preserve-surface={isExactTodayPreset ? 'true' : undefined}
            className={`inline-flex min-h-[30px] sm:min-h-[32px] items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-bold transition-colors cursor-pointer shadow-2xs ${
              isExactTodayPreset
                ? theme.activePillClass
                : 'bg-white/70 text-slate-800 hover:bg-white/95'
            }`}
            style={!isExactTodayPreset ? { borderColor: theme.borderTint } : undefined}
          >
            Hoy
          </button>

          {mode === 'filter' && isMultiSelectMode && (
            <>
              <button
                type="button"
                onClick={() => handleQuickNextDays(3)}
                aria-pressed={isExactNext3Preset}
                data-preserve-surface={isExactNext3Preset ? 'true' : undefined}
                className={`inline-flex min-h-[30px] sm:min-h-[32px] items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-bold transition-colors cursor-pointer shadow-2xs ${
                  isExactNext3Preset
                    ? theme.activePillClass
                    : 'bg-white/65 text-slate-700 hover:bg-white/95'
                }`}
                style={!isExactNext3Preset ? { borderColor: theme.borderTint } : undefined}
              >
                Próx. 3 días
              </button>
              <button
                type="button"
                onClick={() => handleQuickNextDays(7)}
                aria-pressed={isExactNext7Preset}
                data-preserve-surface={isExactNext7Preset ? 'true' : undefined}
                className={`inline-flex min-h-[30px] sm:min-h-[32px] items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-bold transition-colors cursor-pointer shadow-2xs ${
                  isExactNext7Preset
                    ? theme.activePillClass
                    : 'bg-white/65 text-slate-700 hover:bg-white/95'
                }`}
                style={!isExactNext7Preset ? { borderColor: theme.borderTint } : undefined}
              >
                Próx. 7 días
              </button>
            </>
          )}

          {mode === 'schedule' && (
            <button
              type="button"
              onClick={handleQuickTomorrow}
              className="inline-flex min-h-[32px] items-center gap-1 rounded-full border bg-white/60 px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-white/95 transition-colors cursor-pointer"
              style={{ borderColor: theme.borderTint }}
            >
              Mañana
            </button>
          )}

          {mode === 'filter' && effectiveSelectedDates.length > 0 && (
            <button
              type="button"
              onClick={handleClearSelection}
              className={`inline-flex min-h-[30px] sm:min-h-[32px] items-center gap-1 rounded-full border bg-white/75 px-2.5 py-1 text-[11px] font-bold hover:bg-white/95 transition-colors cursor-pointer shadow-2xs ${theme.textAccent}`}
              style={{ borderColor: theme.borderTint }}
            >
              <RotateCcw className="h-3 w-3 shrink-0" />
              Limpiar
            </button>
          )}
        </div>
      </div>

      {/* Multi-Day Filter Active Removable Chips */}
      {mode === 'filter' && effectiveSelectedDates.length > 0 && (
        <div
          className="mt-2 flex flex-wrap items-center gap-1.5 rounded-xl border bg-white/45 px-2 py-1.5 min-w-0"
          style={{ borderColor: theme.borderTint }}
        >
          <span
            className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-extrabold tabular-nums ${theme.badgeClass}`}
          >
            {effectiveSelectedDates.length}{' '}
            {effectiveSelectedDates.length === 1 ? 'día' : 'días'} · {selectedTotalAppointments}{' '}
            {selectedTotalAppointments === 1 ? 'cita' : 'citas'}
          </span>
          {visibleChips.map((dateKey) => {
            const isPastChip = dateKey < todayKey;
            const { active, expired } = getCountForDate(dateKey);
            const chipCount = active + expired;
            return (
              <span
                key={dateKey}
                data-preserve-surface="true"
                className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10.5px] font-bold leading-none ${
                  isPastChip
                    ? 'bg-gradient-to-r from-slate-600 to-zinc-700 text-slate-100 border border-slate-400/60'
                    : theme.activePillClass
                }`}
              >
                <span className="whitespace-nowrap">{formatShortChipDate(dateKey, todayKey)}</span>
                {chipCount > 0 && (
                  <span className="rounded-full bg-white/20 px-1 py-[1px] font-mono text-[9px] tabular-nums">
                    {chipCount}
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => handleRemoveSelectedDate(dateKey)}
                  aria-label={`Quitar ${formatAppointmentDate(dateKey)}`}
                  className="ml-0.5 inline-flex items-center justify-center rounded-full hover:bg-white/20 p-0.5 transition-colors cursor-pointer"
                >
                  <X className="h-2.5 w-2.5" />
                </button>
              </span>
            );
          })}
          {hiddenChipsCount > 0 && (
            <span className="inline-flex items-center rounded-full border border-slate-200/80 bg-white/65 px-2 py-0.5 text-[10px] font-bold text-slate-700 tabular-nums">
              +{hiddenChipsCount} más
            </span>
          )}
        </div>
      )}

      {/* Month / Year Navigation Bar */}
      <div
        className={`flex items-center justify-between gap-2 rounded-2xl border bg-white/55 px-2 py-1.5 ${
          compact ? 'mt-2.5 sm:mt-3' : 'mt-3 sm:mt-3.5'
        }`}
        style={{ borderColor: theme.borderTint }}
      >
        <button
          type="button"
          onClick={handlePrevMonth}
          aria-label="Mes anterior"
          className="inline-flex h-8 w-8 sm:h-9 sm:w-9 shrink-0 items-center justify-center rounded-xl text-slate-700 hover:bg-white/80 hover:text-slate-950 transition-colors cursor-pointer"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>

        <div className="flex items-baseline justify-center gap-1.5 text-center select-none min-w-0">
          <span
            className={`font-serif font-bold text-slate-900 tracking-tight truncate ${
              compact ? 'text-sm sm:text-base' : 'text-base sm:text-lg'
            }`}
          >
            {SPANISH_MONTHS[viewMonth]}
          </span>
          <span className="font-mono text-xs sm:text-sm font-semibold text-slate-500 tabular-nums shrink-0">
            {viewYear}
          </span>
        </div>

        <button
          type="button"
          onClick={handleNextMonth}
          aria-label="Mes siguiente"
          className="inline-flex h-8 w-8 sm:h-9 sm:w-9 shrink-0 items-center justify-center rounded-xl text-slate-700 hover:bg-white/80 hover:text-slate-950 transition-colors cursor-pointer"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>

      {/* Weekday Header Row (Mon-Sun: L M X J V S D) */}
      <div className={`grid grid-cols-7 gap-1 sm:gap-1.5 ${compact ? 'mt-2.5' : 'mt-3'}`}>
        {WEEKDAYS_MON_FIRST.map((dayLetter, idx) => (
          <div
            key={dayLetter}
            title={WEEKDAYS_FULL[idx]}
            className="min-w-0 py-1 text-center text-[10.5px] font-bold uppercase tracking-[0.14em] text-slate-500 select-none"
          >
            {dayLetter}
          </div>
        ))}
      </div>

      {/* Animated Month Grid */}
      <div className="relative mt-1 overflow-hidden p-0.5 -m-0.5">
        <AnimatePresence mode="wait" initial={false} custom={monthDirection}>
          <motion.div
            key={monthKey}
            custom={monthDirection}
            variants={monthMotionVariants}
            initial="enter"
            animate="center"
            exit="exit"
            transition={monthTransition}
            className="grid grid-cols-7 gap-1 sm:gap-1.5"
          >
            {cells.map((cell) => {
              const isSelected =
                mode === 'filter'
                  ? selectedDateSet.has(cell.dateKey)
                  : selectedDate === cell.dateKey;
              const isPastDay = cell.dateKey < todayKey;
              const { active: activeCount, expired: pastCount } = getCountForDate(cell.dateKey);
              const hasActiveAppointments = mode === 'filter' && !isPastDay && activeCount > 0;
              const hasPastAppointments = mode === 'filter' && isPastDay && pastCount > 0;

              const cellClassName = hasPastAppointments
                ? isSelected
                  ? 'bg-gradient-to-br from-slate-600 via-slate-700 to-zinc-800 border border-slate-300/85 text-white ring-2 ring-slate-400/80 shadow-sm scale-[1.02]'
                  : `bg-gradient-to-br from-slate-300/90 via-zinc-300/80 to-slate-400/80 border border-slate-400/75 text-slate-700 hover:from-slate-300 hover:to-slate-400/90 shadow-[inset_0_1px_0_rgba(255,255,255,0.65)] ${
                      cell.inCurrentMonth ? '' : 'opacity-70'
                    }`
                : isSelected
                  ? `${theme.activePillClass} scale-[1.02]`
                  : cell.inCurrentMonth
                    ? cell.isToday
                      ? 'bg-white/80 text-slate-950 font-bold ring-1 ring-inset shadow-2xs hover:bg-white/95'
                      : isPastDay && mode === 'filter'
                        ? 'bg-white/40 text-slate-500 opacity-75 hover:opacity-100 hover:bg-white/75 hover:text-slate-800 border border-transparent'
                        : 'bg-white/45 text-slate-800 hover:bg-white/85 hover:text-slate-950 border border-transparent'
                    : 'text-slate-400 opacity-55 hover:opacity-85 hover:bg-white/40';

              return (
                <button
                  key={cell.dateKey}
                  type="button"
                  onClick={() => handleDayClick(cell)}
                  aria-pressed={isSelected}
                  aria-label={`${formatAppointmentDate(cell.dateKey)}${
                    hasActiveAppointments
                      ? `, ${activeCount} ${activeCount === 1 ? 'cita vigente' : 'citas vigentes'}`
                      : hasPastAppointments
                        ? `, ${pastCount} ${pastCount === 1 ? 'cita pasada' : 'citas pasadas'}`
                        : ''
                  }`}
                  data-preserve-surface={isSelected || hasPastAppointments ? 'true' : undefined}
                  data-dsb-past-day={hasPastAppointments && !isSelected ? 'true' : undefined}
                  className={`group relative overflow-hidden flex min-w-0 w-full flex-col items-center justify-center gap-0.5 rounded-xl transition-all cursor-pointer select-none ${
                    compact
                      ? 'min-h-[38px] sm:min-h-[42px] py-1 px-0.5'
                      : 'min-h-[40px] sm:min-h-[46px] py-1 sm:py-1.5 px-0.5'
                  } ${cellClassName}`}
                  style={
                    !isSelected && !hasPastAppointments && cell.isToday && cell.inCurrentMonth
                      ? {
                          borderColor: theme.spotlightBorderRgba,
                          boxShadow: `inset 0 0 0 1px ${theme.spotlightBorderRgba}`,
                        }
                      : undefined
                  }
                >
                  {/* Crisp Diagonal Red Slash Overlay for Past Days with Appointments */}
                  {hasPastAppointments && (
                    <svg
                      aria-hidden="true"
                      viewBox="0 0 40 40"
                      preserveAspectRatio="none"
                      className="pointer-events-none absolute inset-0 z-20 h-full w-full"
                    >
                      <line
                        x1="5"
                        y1="35"
                        x2="35"
                        y2="5"
                        stroke={isSelected ? '#EF4444' : '#DC2626'}
                        strokeWidth="2.15"
                        strokeLinecap="round"
                        strokeOpacity={isSelected ? '0.92' : '0.88'}
                      />
                    </svg>
                  )}

                  <span
                    className={`relative z-10 font-mono tabular-nums leading-none ${
                      compact ? 'text-xs' : 'text-xs sm:text-[13px]'
                    } ${
                      isSelected
                        ? 'font-bold text-white'
                        : hasPastAppointments
                          ? 'font-bold'
                          : cell.isToday
                            ? 'font-extrabold'
                            : 'font-semibold'
                    }`}
                  >
                    {cell.day}
                  </span>

                  {/* Today micro-indicator when unselected and no appointment count */}
                  {cell.isToday && !isSelected && !hasActiveAppointments && (
                    <span
                      aria-hidden="true"
                      className="relative z-10 h-1 w-1 rounded-full shrink-0"
                      style={{ backgroundColor: theme.bright }}
                    />
                  )}

                  {/* Filter Mode (Today & Future): Glowing Amber Indicator Dot + Count Badge */}
                  {hasActiveAppointments && (
                    <span className="relative z-10 inline-flex max-w-full items-center justify-center leading-none">
                      <span
                        data-preserve-surface="true"
                        className={`inline-flex max-w-full items-center justify-center gap-0.5 rounded-full px-1 sm:px-1.5 py-[1px] font-mono text-[8.5px] sm:text-[9px] font-bold tabular-nums leading-none ${
                          isSelected
                            ? 'bg-white/25 text-white border border-white/40'
                            : 'bg-amber-500/90 text-white shadow-[0_0_8px_rgba(245,158,11,0.55)]'
                        }`}
                      >
                        <span
                          aria-hidden="true"
                          className={`hidden sm:inline-block h-1 w-1 rounded-full shrink-0 ${
                            isSelected ? 'bg-white' : 'bg-amber-100'
                          }`}
                        />
                        <span className="truncate">{activeCount > 99 ? '99+' : activeCount}</span>
                      </span>
                    </span>
                  )}

                  {/* Filter Mode (Past Days): Muted Metallic-Gray Count Badge (never orange) */}
                  {hasPastAppointments && (
                    <span className="relative z-10 inline-flex max-w-full items-center justify-center leading-none">
                      <span
                        data-preserve-surface="true"
                        className={`inline-flex max-w-full items-center justify-center rounded-full px-1 sm:px-1.5 py-[1px] font-mono text-[8.5px] sm:text-[9px] font-bold tabular-nums leading-none ${
                          isSelected
                            ? 'bg-white/20 text-slate-100 border border-white/35'
                            : 'bg-slate-600/85 text-slate-100 border border-slate-500/70'
                        }`}
                      >
                        <span className="truncate">{pastCount > 99 ? '99+' : pastCount}</span>
                      </span>
                    </span>
                  )}
                </button>
              );
            })}
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Filter Mode Legend (Active Amber vs Past Metallic Gray + Red Slash) */}
      {mode === 'filter' && (monthActiveAppointments > 0 || monthExpiredAppointments > 0) && (
        <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[10px] font-semibold text-slate-500">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="inline-flex items-center gap-1">
              <span
                data-preserve-surface="true"
                className="inline-block h-2.5 w-2.5 rounded-full bg-amber-500 shadow-[0_0_6px_rgba(245,158,11,0.5)]"
              />
              <span>Vigentes ({monthActiveAppointments})</span>
            </span>
            {monthExpiredAppointments > 0 && (
              <span className="inline-flex items-center gap-1">
                <span
                  data-preserve-surface="true"
                  className="relative inline-block h-2.5 w-2.5 overflow-hidden rounded-[3px] bg-gradient-to-br from-slate-300 to-slate-400 border border-slate-500/75"
                >
                  <svg viewBox="0 0 12 12" className="h-full w-full">
                    <line x1="1.5" y1="10.5" x2="10.5" y2="1.5" stroke="#DC2626" strokeWidth="1.8" />
                  </svg>
                </span>
                <span>Pasadas ({monthExpiredAppointments})</span>
              </span>
            )}
          </div>
          {isMultiSelectMode && (
            <span className="text-[10px] text-slate-400">
              Toca varios días para combinar
            </span>
          )}
        </div>
      )}

      {/* MODE = FILTER: Crisp Franja Horaria Filter Row */}
      {mode === 'filter' && (
        <div
          className={`border-t border-slate-200/70 ${
            compact ? 'mt-3 pt-2.5' : 'mt-4 pt-3.5'
          } space-y-2`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.11em] text-slate-500">
              <Clock className={`h-3.5 w-3.5 ${theme.textAccent}`} />
              Franja horaria
            </span>
            {selectedSlot && onSelectSlot && (
              <button
                type="button"
                onClick={() => onSelectSlot(null)}
                className="text-[11px] font-semibold text-slate-500 hover:text-slate-900 transition-colors cursor-pointer"
              >
                Ver todas
              </button>
            )}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
            <button
              type="button"
              onClick={() => onSelectSlot?.(null)}
              aria-pressed={!selectedSlot}
              data-preserve-surface={!selectedSlot ? 'true' : undefined}
              className={`inline-flex min-h-[36px] min-w-0 items-center justify-center gap-1.5 rounded-xl border px-2 sm:px-2.5 py-1.5 text-xs font-bold transition-all cursor-pointer ${
                !selectedSlot
                  ? `${theme.activePillClass}`
                  : 'bg-white/60 text-slate-700 hover:bg-white/90 hover:text-slate-950 border-white/70'
              }`}
            >
              <span className="truncate">Todas</span>
            </button>

            {TIME_SLOT_OPTIONS.map((slot) => {
              const visual = SLOT_VISUALS[slot.value];
              const SlotIcon = visual.icon;
              const isSelected = selectedSlot === slot.value;
              return (
                <button
                  key={slot.value}
                  type="button"
                  onClick={() => onSelectSlot?.(isSelected ? null : slot.value)}
                  aria-pressed={isSelected}
                  data-preserve-surface={isSelected ? 'true' : undefined}
                  className={`inline-flex min-h-[36px] min-w-0 items-center justify-center gap-1.5 rounded-xl border px-2 sm:px-2.5 py-1.5 text-xs font-bold transition-all cursor-pointer ${
                    isSelected
                      ? visual.filterActiveClass
                      : 'bg-white/60 text-slate-700 hover:bg-white/90 hover:text-slate-950 border-white/70'
                  }`}
                >
                  <SlotIcon
                    className={`h-3.5 w-3.5 shrink-0 ${
                      isSelected ? 'text-white' : ''
                    }`}
                  />
                  <span className="truncate">{slot.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* MODE = SCHEDULE: Prominent Franja Horaria Selector Cards */}
      {mode === 'schedule' && (
        <div
          className={`border-t border-slate-200/70 ${
            compact ? 'mt-3 pt-3' : 'mt-4 pt-4'
          } space-y-2.5`}
        >
          <div className="flex flex-wrap items-center justify-between gap-1.5">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-800">
              <Clock className={`h-3.5 w-3.5 shrink-0 ${theme.textAccent}`} />
              Franja horaria de la cita
            </span>
            {preferredSlot && (
              <span className="inline-flex items-center gap-1 rounded-full border border-amber-300/70 bg-amber-50 px-2 py-0.5 text-[10.5px] font-bold text-amber-900">
                <Sparkles className="h-3 w-3 shrink-0" />
                Prefiere: {formatTimeSlot(preferredSlot)}
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 gap-2">
            {TIME_SLOT_OPTIONS.map((slot) => {
              const visual = SLOT_VISUALS[slot.value];
              const SlotIcon = visual.icon;
              const isSelected = selectedSlot === slot.value;
              const isPreferred = preferredSlot === slot.value;

              return (
                <button
                  key={slot.value}
                  type="button"
                  onClick={() => {
                    onSelectSlot?.(slot.value);
                    if (selectedTime) {
                      const currentSlot = inferTimeSlotFromTime(selectedTime);
                      if (currentSlot && currentSlot !== slot.value) {
                        onSelectTime?.(null);
                      }
                    }
                  }}
                  aria-pressed={isSelected}
                  data-preserve-surface={isSelected ? 'true' : undefined}
                  className={`group relative flex w-full min-w-0 items-center justify-between gap-2.5 sm:gap-3 rounded-2xl border text-left transition-all cursor-pointer ${
                    compact ? 'px-2.5 sm:px-3 py-2.5' : 'px-3 sm:px-3.5 py-2.5 sm:py-3'
                  } ${
                    isSelected
                      ? `${visual.selectedCardClass} scale-[1.01]`
                      : 'bg-white/65 hover:bg-white/90 border-white/80 hover:-translate-y-0.5 motion-reduce:hover:translate-y-0 shadow-2xs'
                  }`}
                  style={!isSelected ? { borderColor: theme.borderTint } : undefined}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      data-preserve-surface="true"
                      className={`flex shrink-0 items-center justify-center rounded-xl transition-transform group-hover:scale-105 ${
                        compact ? 'h-9 w-9' : 'h-10 w-10'
                      } ${
                        isSelected
                          ? 'bg-white/20 text-white border border-white/35'
                          : visual.iconWellClass
                      }`}
                    >
                      <SlotIcon className={compact ? 'h-4.5 w-4.5' : 'h-5 w-5'} />
                    </span>

                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className={`font-bold leading-tight ${
                            compact ? 'text-xs sm:text-sm' : 'text-sm'
                          } ${isSelected ? 'text-white' : 'text-slate-900'}`}
                        >
                          {slot.label}
                        </span>
                        <span
                          className={`font-mono text-[11px] font-semibold tabular-nums ${
                            isSelected ? 'text-white/90' : 'text-slate-500'
                          }`}
                        >
                          · {slot.range}
                        </span>
                      </div>

                      {isPreferred && (
                        <div className="mt-1">
                          <span
                            data-preserve-surface={isSelected ? 'true' : undefined}
                            className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold leading-none ${
                              isSelected
                                ? 'bg-white/20 text-white border border-white/35'
                                : 'bg-amber-50 text-amber-900 border border-amber-300/80'
                            }`}
                          >
                            <Sparkles className="h-2.5 w-2.5 shrink-0" />
                            Preferida por el cliente
                          </span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Selection Indicator */}
                  <span
                    data-preserve-surface={isSelected ? 'true' : undefined}
                    className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition-all ${
                      isSelected
                        ? 'bg-white text-slate-900 border-white shadow-xs'
                        : 'border-slate-300 bg-white/50'
                    }`}
                  >
                    {isSelected && <Check className="h-3 w-3 stroke-[3]" />}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Optional Specific Appointment Time Picker (Chips + Custom DSB Selectors) */}
          <div
            className={`rounded-2xl dsb-glass-subtle border ${
              compact ? 'p-2.5 sm:p-3 space-y-2.5' : 'p-3 sm:p-3.5 space-y-3'
            }`}
            style={{ borderColor: theme.borderTint }}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 min-w-0">
                <Clock className={`h-3.5 w-3.5 shrink-0 ${theme.textAccent}`} />
                <span className="text-xs font-bold text-slate-800 leading-tight">
                  Hora específica{' '}
                  <span className="font-medium text-slate-500">(opcional)</span>
                </span>
                {selectedTimeFormatted && (
                  <span
                    data-preserve-surface="true"
                    className={`inline-flex items-center rounded-full px-2 py-0.5 font-mono text-[10.5px] font-bold tabular-nums ${
                      selectedSlot ? SLOT_VISUALS[selectedSlot].filterActiveClass : theme.activePillClass
                    }`}
                  >
                    {selectedTimeFormatted}
                  </span>
                )}
              </div>

              <button
                type="button"
                onClick={() => onSelectTime?.(null)}
                aria-pressed={!selectedTime}
                data-preserve-surface={!selectedTime ? 'true' : undefined}
                className={`inline-flex min-h-[28px] items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-bold transition-all cursor-pointer ${
                  !selectedTime
                    ? `${theme.activePillClass}`
                    : 'bg-white/70 text-slate-700 hover:bg-white/95 hover:text-slate-950 border-white/80 shadow-2xs'
                }`}
              >
                {selectedTime && <X className="h-3 w-3 shrink-0" />}
                <span>Sin hora exacta</span>
              </button>
            </div>

            {/* 30-Minute Quick Time Chips */}
            {selectedSlot ? (
              <div className="grid grid-cols-3 sm:flex sm:flex-wrap gap-1.5">
                {TIME_SLOT_HOURS[selectedSlot].map((item) => {
                  const isChipSelected = selectedTime === item.value;
                  const slotVisual = SLOT_VISUALS[selectedSlot];
                  return (
                    <button
                      key={item.value}
                      type="button"
                      onClick={() => handleTimeChipClick(item.value)}
                      aria-pressed={isChipSelected}
                      data-preserve-surface={isChipSelected ? 'true' : undefined}
                      className={`inline-flex min-h-[34px] sm:min-h-[32px] min-w-0 items-center justify-center rounded-xl border px-1.5 sm:px-2.5 py-1 font-mono text-[11px] font-bold tabular-nums whitespace-nowrap transition-all cursor-pointer ${
                        isChipSelected
                          ? `${slotVisual.filterActiveClass} scale-[1.02]`
                          : 'bg-white/65 text-slate-700 hover:bg-white/95 hover:text-slate-950 border-white/80'
                      }`}
                    >
                      {item.label}
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="space-y-2">
                {TIME_SLOT_OPTIONS.map((slot) => {
                  const slotVisual = SLOT_VISUALS[slot.value];
                  const SlotIcon = slotVisual.icon;
                  return (
                    <div key={`hour-group-${slot.value}`} className="space-y-1">
                      <div className="flex items-center gap-1.5 text-[10.5px] font-bold uppercase tracking-[0.11em] text-slate-500">
                        <SlotIcon className="h-3 w-3 shrink-0" />
                        <span>{slot.label}</span>
                      </div>
                      <div className="grid grid-cols-3 sm:flex sm:flex-wrap gap-1.5">
                        {TIME_SLOT_HOURS[slot.value].map((item) => {
                          const isChipSelected = selectedTime === item.value;
                          return (
                            <button
                              key={item.value}
                              type="button"
                              onClick={() => handleTimeChipClick(item.value)}
                              aria-pressed={isChipSelected}
                              data-preserve-surface={isChipSelected ? 'true' : undefined}
                              className={`inline-flex min-h-[32px] sm:min-h-[30px] min-w-0 items-center justify-center rounded-xl border px-1.5 sm:px-2 py-1 font-mono text-[11px] font-bold tabular-nums whitespace-nowrap transition-all cursor-pointer ${
                                isChipSelected
                                  ? `${slotVisual.filterActiveClass} scale-[1.02]`
                                  : 'bg-white/65 text-slate-700 hover:bg-white/95 hover:text-slate-950 border-white/80'
                              }`}
                            >
                              {item.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Exact Custom Time Selectors (DsbSelect: Hour 1-12, Minute 00/15/30/45, AM/PM) */}
            <div className="pt-2 border-t border-slate-200/60 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10.5px] font-bold uppercase tracking-[0.1em] text-slate-500">
                  Ajuste fino (ej. 2:15 PM · 7:45 PM)
                </span>
              </div>
              <div className="grid grid-cols-3 gap-1.5 min-w-0">
                <DsbSelect
                  size="sm"
                  searchable={false}
                  ariaLabel="Hora de la cita"
                  placeholder="Hora"
                  value={parsedSelectedTime?.hour12 ?? ''}
                  onChange={handleCustomHourChange}
                  options={HOUR_12_OPTIONS}
                  className="min-w-0"
                  buttonClassName="px-2 sm:px-3 gap-1 sm:gap-2"
                />
                <DsbSelect
                  size="sm"
                  searchable={false}
                  ariaLabel="Minutos de la cita"
                  placeholder="Min"
                  value={parsedSelectedTime?.minute ?? ''}
                  onChange={handleCustomMinuteChange}
                  options={minuteOptions}
                  className="min-w-0"
                  buttonClassName="px-2 sm:px-3 gap-1 sm:gap-2"
                />
                <DsbSelect
                  size="sm"
                  searchable={false}
                  ariaLabel="Periodo AM o PM"
                  placeholder="AM/PM"
                  value={parsedSelectedTime?.period ?? ''}
                  onChange={handleCustomPeriodChange}
                  options={PERIOD_OPTIONS}
                  className="min-w-0"
                  buttonClassName="px-2 sm:px-3 gap-1 sm:gap-2"
                />
              </div>
            </div>
          </div>
        </div>
      )}
    </GlassSpotlightCard>
  );
};
