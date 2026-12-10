import type { GiftItem, HouseholdRoleOption, TimeSlot } from '../types/app';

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
}

export const GOLDEN_TICKET_ARTICLES: readonly GoldenTicketArticleOption[] = [
  // 4 Booklet prizes
  {
    value: 'Juego de cuchillos de 5 piezas ($1,299)',
    label: 'Juego de cuchillos de 5 piezas ($1,299)',
    group: 'Boleto Dorado',
  },
  {
    value: 'Filtro 3500 ($1,999)',
    label: 'Filtro 3500 ($1,999)',
    group: 'Boleto Dorado',
  },
  {
    value: 'Sartén de 10 pulgadas ($899)',
    label: 'Sartén de 10 pulgadas ($899)',
    group: 'Boleto Dorado',
  },
  {
    value: 'Nobel de 14 pulgadas ($1,599)',
    label: 'Nobel de 14 pulgadas ($1,599)',
    group: 'Boleto Dorado',
  },
  // 4 Royal Prestige lines
  {
    value: 'Ollas sin agua ni aceite',
    label: 'Ollas sin agua ni aceite',
    group: 'Líneas Royal Prestige',
  },
  {
    value: 'Extractor de jugos',
    label: 'Extractor de jugos',
    group: 'Líneas Royal Prestige',
  },
  {
    value: 'Licuadora Power Blender',
    label: 'Licuadora Power Blender',
    group: 'Líneas Royal Prestige',
  },
  {
    value: 'Purificador de agua',
    label: 'Purificador de agua',
    group: 'Líneas Royal Prestige',
  },
] as const;

export function buildGoldenTicketArticleOptions(
  gifts?: GiftItem[] | null
): GoldenTicketArticleOption[] {
  const result: GoldenTicketArticleOption[] = [...GOLDEN_TICKET_ARTICLES];
  const seen = new Set(result.map((item) => item.value.trim().toLowerCase()));

  if (Array.isArray(gifts)) {
    for (const gift of gifts) {
      if (!gift || !gift.active) continue;
      const cleanName = String(gift.name || '').trim();
      if (!cleanName) continue;
      const key = cleanName.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      result.push({
        value: cleanName,
        label: cleanName,
        group: 'Obsequios del Catálogo',
      });
    }
  }

  result.push({
    value: 'Otro artículo',
    label: 'Otro artículo',
    group: 'Personalizado',
  });

  return result;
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
