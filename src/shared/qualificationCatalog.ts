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
