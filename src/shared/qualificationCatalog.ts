import type { GiftItem, HouseholdRoleOption, TimeSlot } from '../types/app';
import {
  ROYAL_PRESTIGE_PRODUCTS,
  type RoyalProductKey,
} from '../components/shared/RoyalProductIcon';

export interface HouseholdRoleOptionItem {
  value: HouseholdRoleOption;
  label: string;
}

export const HOUSEHOLD_ROLE_OPTIONS: readonly HouseholdRoleOptionItem[] = [
  { value: 'usted', label: 'Usted' },
  { value: 'pareja', label: 'Pareja' },
  { value: 'ambos', label: 'Ambos' },
] as const;

export interface TimeSlotOptionItem {
  value: TimeSlot;
  label: string;
  range: string;
  iconKey: 'sunrise' | 'sun' | 'moon';
}

export const TIME_SLOT_OPTIONS: readonly TimeSlotOptionItem[] = [
  { value: 'manana', label: 'Mañana', range: '8:00 AM – 12:00 PM', iconKey: 'sunrise' },
  { value: 'tarde', label: 'Tarde', range: '12:00 PM – 5:00 PM', iconKey: 'sun' },
  { value: 'noche', label: 'Noche', range: '5:00 PM – 9:00 PM', iconKey: 'moon' },
] as const;

export const TIME_SLOT_HOURS: Record<TimeSlot, Array<{ value: string; label: string }>> = {
  manana: [
    { value: '08:00', label: '8:00 AM' },
    { value: '08:30', label: '8:30 AM' },
    { value: '09:00', label: '9:00 AM' },
    { value: '09:30', label: '9:30 AM' },
    { value: '10:00', label: '10:00 AM' },
    { value: '10:30', label: '10:30 AM' },
    { value: '11:00', label: '11:00 AM' },
    { value: '11:30', label: '11:30 AM' },
  ],
  tarde: [
    { value: '12:00', label: '12:00 PM' },
    { value: '12:30', label: '12:30 PM' },
    { value: '13:00', label: '1:00 PM' },
    { value: '13:30', label: '1:30 PM' },
    { value: '14:00', label: '2:00 PM' },
    { value: '14:30', label: '2:30 PM' },
    { value: '15:00', label: '3:00 PM' },
    { value: '15:30', label: '3:30 PM' },
    { value: '16:00', label: '4:00 PM' },
    { value: '16:30', label: '4:30 PM' },
  ],
  noche: [
    { value: '17:00', label: '5:00 PM' },
    { value: '17:30', label: '5:30 PM' },
    { value: '18:00', label: '6:00 PM' },
    { value: '18:30', label: '6:30 PM' },
    { value: '19:00', label: '7:00 PM' },
    { value: '19:30', label: '7:30 PM' },
    { value: '20:00', label: '8:00 PM' },
    { value: '20:30', label: '8:30 PM' },
    { value: '21:00', label: '9:00 PM' },
  ],
};

export interface GoldenTicketArticleOption {
  value: string;
  label: string;
  group: 'Boleto Dorado' | 'Líneas Royal Prestige' | 'Obsequios del Catálogo' | 'Personalizado';
  productKey?: RoyalProductKey;
  emoji?: string;
  shortLabel?: string;
  description?: string;
}

export const GOLDEN_TICKET_ARTICLES: readonly GoldenTicketArticleOption[] =
  ROYAL_PRESTIGE_PRODUCTS.map((product) => ({
    value: product.value,
    label: `${product.emoji} ${product.label}`,
    group: 'Líneas Royal Prestige' as const,
    productKey: product.key,
    emoji: product.emoji,
    shortLabel: product.shortLabel,
    description: product.description,
  }));

export function buildGoldenTicketArticleOptions(
  _gifts?: GiftItem[] | null
): GoldenTicketArticleOption[] {
  return [...GOLDEN_TICKET_ARTICLES];
}

export function formatHouseholdRole(val?: string | null): string {
  if (!val) return '';
  const clean = String(val).trim().toLowerCase();
  const found = HOUSEHOLD_ROLE_OPTIONS.find((opt) => opt.value === clean);
  if (found) return found.label;
  return String(val).trim();
}

export function getTimeSlotOption(val?: string | null): TimeSlotOptionItem | null {
  if (!val) return null;
  const clean = String(val).trim().toLowerCase();
  return TIME_SLOT_OPTIONS.find((opt) => opt.value === clean) || null;
}

export function formatTimeSlot(val?: string | null, includeRange = false): string {
  if (!val) return '';
  const found = getTimeSlotOption(val);
  if (!found) return String(val).trim();
  return includeRange ? `${found.label} · ${found.range}` : found.label;
}

const SPANISH_WEEKDAYS_SHORT = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'] as const;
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

export function formatAppointmentDate(dateStr?: string | null): string {
  if (!dateStr) return '';
  const trimmed = String(dateStr).trim();
  const isoMatch = /^(\d{4})-(\d{2})-(\d{2})/.exec(trimmed);
  let dateObj: Date;
  if (isoMatch) {
    const year = Number(isoMatch[1]);
    const monthIndex = Number(isoMatch[2]) - 1;
    const day = Number(isoMatch[3]);
    dateObj = new Date(year, monthIndex, day);
    if (
      Number.isNaN(dateObj.getTime()) ||
      dateObj.getFullYear() !== year ||
      dateObj.getMonth() !== monthIndex ||
      dateObj.getDate() !== day
    ) {
      return trimmed;
    }
  } else {
    dateObj = new Date(trimmed);
    if (Number.isNaN(dateObj.getTime())) {
      return trimmed;
    }
  }

  const weekday = SPANISH_WEEKDAYS_SHORT[dateObj.getDay()];
  const dayNum = dateObj.getDate();
  const monthName = SPANISH_MONTHS_SHORT[dateObj.getMonth()];
  const fullYear = dateObj.getFullYear();
  return `${weekday} ${dayNum} ${monthName} ${fullYear}`;
}

const APPOINTMENT_TIME_REGEX = /^([01]\d|2[0-3]):([0-5]\d)$/;

export function formatAppointmentTime(time?: string | null): string {
  if (!time) return '';
  const trimmed = String(time).trim();
  const match = APPOINTMENT_TIME_REGEX.exec(trimmed);
  if (!match) return '';
  const hour24 = Number(match[1]);
  const minute = match[2];
  const period = hour24 >= 12 ? 'PM' : 'AM';
  const hour12 = hour24 % 12 === 0 ? 12 : hour24 % 12;
  return `${hour12}:${minute} ${period}`;
}

export function inferTimeSlotFromTime(time?: string | null): TimeSlot | null {
  if (!time) return null;
  const trimmed = String(time).trim();
  const match = APPOINTMENT_TIME_REGEX.exec(trimmed);
  if (!match) return null;
  const hour24 = Number(match[1]);
  if (hour24 < 12) return 'manana';
  if (hour24 <= 16) return 'tarde';
  return 'noche';
}
