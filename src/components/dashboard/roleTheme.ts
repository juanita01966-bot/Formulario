import type { ProcessControls, UserRole } from '../../types/app';

export interface RoleThemeConfig {
  role: UserRole;
  label: string;
  codename: string;
  primary: string;
  mid: string;
  bright: string;
  light: string;
  brass?: string;
  accentMetallic: string;
  headerStrip: string;
  heroGradient: string;
  progressGradient: string;
  gradient: string;
  activePillClass: string;
  primaryBtnClass?: string;
  activePillBg: string;
  activePillBorder: string;
  activePillShadow: string;
  badgeClass: string;
  badgeBg: string;
  chipBg: string;
  chipBorder: string;
  chipText: string;
  ringClass: string;
  spotlightRgba: string;
  spotlightBorderRgba: string;
  borderTint: string;
  borderTintClass: string;
  textAccent: string;
  textAccentColor: string;
  textAccentDarkColor: string;
  softBgClass: string;
  backdropWash: string;
  orbPrimary: string;
  orbSecondary: string;
  orbTertiary: string;
  ringStroke: string;
  glowRgba: string;
  isCustomAccent?: boolean;
  isRainbow?: boolean;
  customHex?: string | null;
  rankTextColor?: string;
  rankTextColorDark?: string;
  rankGlowColor?: string;
}

export type RoleTheme = RoleThemeConfig;

export interface AiManagerColorSwatch {
  id: string;
  name: string;
  hex: string;
  subtitle: string;
}

export const DEFAULT_AI_MANAGER_ACCENT_HEX = '#C8962E';
export const AI_MANAGER_RAINBOW_VALUE = 'rainbow';

export const AI_MANAGER_COLOR_SWATCHES: AiManagerColorSwatch[] = [
  { id: 'oro-imperial', name: 'Oro Imperial', hex: '#C8962E', subtitle: '24K Predeterminado' },
  { id: 'carmesi-fuego', name: 'Carmesí Fuego', hex: '#C81E2B', subtitle: 'Rubí Caliente' },
  { id: 'esmeralda-real', name: 'Esmeralda Real', hex: '#15803D', subtitle: 'Jade Soberano' },
  { id: 'zafiro-electrico', name: 'Zafiro Eléctrico', hex: '#2563EB', subtitle: 'Azul Cobalto' },
  { id: 'amatista-real', name: 'Amatista Real', hex: '#7C3AED', subtitle: 'Púrpura Noble' },
  { id: 'cian-cibernetico', name: 'Cian Cibernético', hex: '#0891B2', subtitle: 'Turquesa Láser' },
  { id: 'rosa-rubi', name: 'Rosa Rubí', hex: '#BE185D', subtitle: 'Fucsia Imperial' },
  { id: 'platino-acero', name: 'Platino Acero', hex: '#64748B', subtitle: 'Titanio Puro' },
];

export const ROLE_THEMES: Record<UserRole, RoleThemeConfig> = {
  ai_manager: {
    role: 'ai_manager',
    label: 'AI Manager',
    codename: 'Control Supremo',
    primary: '#9A6B16',
    mid: '#C8962E',
    bright: '#E8BD55',
    brass: '#F5D67B',
    light: '#FDF6E2',
    accentMetallic: '#F7DC88',
    headerStrip: 'linear-gradient(90deg, #3D2806 0%, #8A5E11 32%, #D4A437 68%, #F7DC88 100%)',
    heroGradient: 'linear-gradient(135deg, #241705 0%, #5C3E0B 46%, #A67619 82%, #D9A93B 100%)',
    progressGradient: 'linear-gradient(90deg, #5A3B08 0%, #B3801D 58%, #F5D67B 100%)',
    gradient: 'linear-gradient(90deg, #5A3B08 0%, #9E6F16 52%, #C8962E 100%)',
    activePillClass:
      'bg-gradient-to-r from-[#5A3B08] via-[#9E6F16] to-[#C8962E] text-white shadow-[0_6px_20px_-4px_rgba(184,134,30,0.58),inset_0_1px_0_rgba(255,244,200,0.45)] border border-[#F5D67B]/55',
    primaryBtnClass:
      'bg-gradient-to-r from-[#5A3B08] via-[#9E6F16] to-[#C8962E] text-white shadow-[0_6px_20px_-4px_rgba(184,134,30,0.58),inset_0_1px_0_rgba(255,244,200,0.45)] border border-[#F5D67B]/55',
    activePillBg: 'linear-gradient(90deg, #5A3B08 0%, #9E6F16 52%, #C8962E 100%)',
    activePillBorder: 'rgba(245, 214, 123, 0.55)',
    activePillShadow:
      '0 6px 20px -4px rgba(184, 134, 30, 0.58), inset 0 1px 0 rgba(255, 244, 200, 0.45)',
    badgeClass:
      'bg-[#C8962E]/14 text-[#8A5610] border border-[#C8962E]/35 shadow-[inset_0_1px_0_rgba(255,248,220,0.65)]',
    badgeBg: 'rgba(200, 150, 46, 0.14)',
    chipBg: 'rgba(200, 150, 46, 0.14)',
    chipBorder: 'rgba(200, 150, 46, 0.35)',
    chipText: '#8A5610',
    ringClass: 'ring-1 ring-[#C8962E]/45 border-[#D4A437]/50',
    spotlightRgba: 'rgba(200, 150, 46, 0.13)',
    spotlightBorderRgba: 'rgba(212, 164, 55, 0.42)',
    borderTint: 'rgba(184, 134, 30, 0.28)',
    borderTintClass: 'border-[#C8962E]/30',
    textAccent: 'text-[#8A5610]',
    textAccentColor: '#8A5610',
    textAccentDarkColor: '#F7DC88',
    softBgClass: 'bg-[#FDF6E2]/70',
    backdropWash:
      'radial-gradient(ellipse 85% 65% at 15% 12%, rgba(200, 150, 46, 0.17) 0%, transparent 58%), radial-gradient(ellipse 75% 60% at 86% 82%, rgba(154, 107, 22, 0.13) 0%, transparent 60%), radial-gradient(ellipse 55% 45% at 72% 16%, rgba(245, 214, 123, 0.20) 0%, transparent 55%), linear-gradient(155deg, #FEFCF6 0%, #FAF3E3 48%, #F4E9CF 100%)',
    orbPrimary: 'rgba(200, 150, 46, 0.20)',
    orbSecondary: 'rgba(154, 107, 22, 0.16)',
    orbTertiary: 'rgba(245, 214, 123, 0.22)',
    ringStroke: 'rgba(184, 134, 30, 0.26)',
    glowRgba: 'rgba(184, 134, 30, 0.28)',
    isCustomAccent: false,
    isRainbow: false,
    customHex: null,
    rankTextColor: '#8A5610',
    rankTextColorDark: '#F7DC88',
    rankGlowColor: 'rgba(200, 150, 46, 0.42)',
  },
  lider: {
    role: 'lider',
    label: 'Propietario',
    codename: 'Dirección Estratégica',
    primary: '#5B21B6',
    mid: '#7C3AED',
    bright: '#8B5CF6',
    brass: '#DDD6FE',
    light: '#F3E8FF',
    accentMetallic: '#C4B5FD',
    headerStrip: 'linear-gradient(90deg, #2E1065 0%, #5B21B6 36%, #7C3AED 72%, #C4B5FD 100%)',
    heroGradient: 'linear-gradient(135deg, #1E0A47 0%, #4C1D95 50%, #6D28D9 88%, #7C3AED 100%)',
    progressGradient: 'linear-gradient(90deg, #4C1D95 0%, #7C3AED 62%, #C4B5FD 100%)',
    gradient: 'linear-gradient(90deg, #3B0764 0%, #5B21B6 50%, #7C3AED 100%)',
    activePillClass:
      'bg-gradient-to-r from-[#3B0764] via-[#5B21B6] to-[#7C3AED] text-white shadow-[0_6px_20px_-4px_rgba(109,40,217,0.52),inset_0_1px_0_rgba(237,233,254,0.38)] border border-[#C4B5FD]/45',
    primaryBtnClass:
      'bg-gradient-to-r from-[#3B0764] via-[#5B21B6] to-[#7C3AED] text-white shadow-[0_6px_20px_-4px_rgba(109,40,217,0.52),inset_0_1px_0_rgba(237,233,254,0.38)] border border-[#C4B5FD]/45',
    activePillBg: 'linear-gradient(90deg, #3B0764 0%, #5B21B6 50%, #7C3AED 100%)',
    activePillBorder: 'rgba(196, 181, 253, 0.45)',
    activePillShadow:
      '0 6px 20px -4px rgba(109, 40, 217, 0.52), inset 0 1px 0 rgba(237, 233, 254, 0.38)',
    badgeClass:
      'bg-[#7C3AED]/12 text-[#5B21B6] border border-[#7C3AED]/30 shadow-[inset_0_1px_0_rgba(245,243,255,0.72)]',
    badgeBg: 'rgba(124, 58, 237, 0.12)',
    chipBg: 'rgba(124, 58, 237, 0.12)',
    chipBorder: 'rgba(124, 58, 237, 0.30)',
    chipText: '#5B21B6',
    ringClass: 'ring-1 ring-[#7C3AED]/45 border-[#8B5CF6]/50',
    spotlightRgba: 'rgba(124, 58, 237, 0.12)',
    spotlightBorderRgba: 'rgba(139, 92, 246, 0.36)',
    borderTint: 'rgba(109, 40, 217, 0.24)',
    borderTintClass: 'border-[#7C3AED]/26',
    textAccent: 'text-[#6D28D9]',
    textAccentColor: '#6D28D9',
    textAccentDarkColor: '#C4B5FD',
    softBgClass: 'bg-[#EDE9FE]/70',
    backdropWash:
      'radial-gradient(ellipse 85% 65% at 15% 12%, rgba(124, 58, 237, 0.15) 0%, transparent 58%), radial-gradient(ellipse 75% 60% at 86% 82%, rgba(91, 33, 182, 0.12) 0%, transparent 60%), radial-gradient(ellipse 55% 45% at 72% 16%, rgba(196, 181, 253, 0.20) 0%, transparent 55%), linear-gradient(155deg, #FCFAFF 0%, #F5F0FF 48%, #EDE5FD 100%)',
    orbPrimary: 'rgba(124, 58, 237, 0.18)',
    orbSecondary: 'rgba(91, 33, 182, 0.14)',
    orbTertiary: 'rgba(196, 181, 253, 0.20)',
    ringStroke: 'rgba(109, 40, 217, 0.22)',
    glowRgba: 'rgba(91, 33, 182, 0.26)',
  },
  admin: {
    role: 'admin',
    label: 'Distribuidor',
    codename: 'Comando Central',
    primary: '#8B0018',
    mid: '#A31629',
    bright: '#C4283D',
    light: '#FBECEE',
    accentMetallic: '#D4AF37',
    headerStrip: 'linear-gradient(90deg, #4A040E 0%, #7C0A1B 38%, #A31629 74%, #C8A24A 100%)',
    heroGradient: 'linear-gradient(135deg, #2B060D 0%, #630A18 52%, #8A1527 100%)',
    progressGradient: 'linear-gradient(90deg, #6E0A19 0%, #9E1B2E 62%, #C8A24A 100%)',
    gradient: 'linear-gradient(90deg, #6E0A19 0%, #8B0D20 50%, #A1182C 100%)',
    activePillClass:
      'bg-gradient-to-r from-[#6E0A19] via-[#8B0D20] to-[#A1182C] text-white shadow-[0_6px_18px_-4px_rgba(110,10,25,0.48),inset_0_1px_0_rgba(255,255,255,0.22)] border border-[#E2C275]/30',
    primaryBtnClass:
      'bg-gradient-to-r from-[#6E0A19] via-[#8B0D20] to-[#A1182C] text-white shadow-[0_6px_18px_-4px_rgba(110,10,25,0.48),inset_0_1px_0_rgba(255,255,255,0.22)] border border-[#E2C275]/30',
    activePillBg: 'linear-gradient(90deg, #6E0A19 0%, #8B0D20 50%, #A1182C 100%)',
    activePillBorder: 'rgba(226, 194, 117, 0.30)',
    activePillShadow:
      '0 6px 18px -4px rgba(110, 10, 25, 0.48), inset 0 1px 0 rgba(255, 255, 255, 0.22)',
    badgeClass:
      'bg-[#8B0018]/10 text-[#8B0018] border border-[#8B0018]/22 shadow-[inset_0_1px_0_rgba(255,255,255,0.65)]',
    badgeBg: 'rgba(139, 0, 24, 0.10)',
    chipBg: 'rgba(139, 0, 24, 0.10)',
    chipBorder: 'rgba(139, 0, 24, 0.22)',
    chipText: '#8B0018',
    ringClass: 'ring-1 ring-[#A31629]/40 border-[#A31629]/45',
    spotlightRgba: 'rgba(159, 28, 52, 0.10)',
    spotlightBorderRgba: 'rgba(139, 0, 24, 0.28)',
    borderTint: 'rgba(139, 0, 24, 0.20)',
    borderTintClass: 'border-[#8B0018]/20',
    textAccent: 'text-[#8B0018]',
    textAccentColor: '#8B0018',
    textAccentDarkColor: '#F3B4BC',
    softBgClass: 'bg-[#FEE2E2]/55',
    backdropWash:
      'radial-gradient(ellipse 85% 65% at 15% 12%, rgba(159, 28, 52, 0.13) 0%, transparent 58%), radial-gradient(ellipse 75% 60% at 88% 82%, rgba(212, 175, 55, 0.11) 0%, transparent 60%), linear-gradient(155deg, #FDFBF9 0%, #F8F0F0 48%, #F3E6E7 100%)',
    orbPrimary: 'rgba(159, 28, 52, 0.16)',
    orbSecondary: 'rgba(139, 0, 24, 0.13)',
    orbTertiary: 'rgba(212, 175, 55, 0.12)',
    ringStroke: 'rgba(139, 0, 24, 0.19)',
    glowRgba: 'rgba(110, 10, 25, 0.22)',
  },
  telemarketing: {
    role: 'telemarketing',
    label: 'Telemarketing',
    codename: 'Centro de Contacto',
    primary: '#0B4F6C',
    mid: '#0E7490',
    bright: '#168BA8',
    light: '#E3F4F8',
    accentMetallic: '#7CC0DB',
    headerStrip: 'linear-gradient(90deg, #062838 0%, #0B4F6C 42%, #0E7490 78%, #7CC0DB 100%)',
    heroGradient: 'linear-gradient(135deg, #052230 0%, #0A4660 52%, #0E6A85 100%)',
    progressGradient: 'linear-gradient(90deg, #0B4F6C 0%, #0E7490 60%, #4D9DB8 100%)',
    gradient: 'linear-gradient(90deg, #083B52 0%, #0B5675 50%, #0E7490 100%)',
    activePillClass:
      'bg-gradient-to-r from-[#083B52] via-[#0B5675] to-[#0E7490] text-white shadow-[0_6px_18px_-4px_rgba(11,79,108,0.45),inset_0_1px_0_rgba(255,255,255,0.22)] border border-[#9CC7E0]/35',
    primaryBtnClass:
      'bg-gradient-to-r from-[#083B52] via-[#0B5675] to-[#0E7490] text-white shadow-[0_6px_18px_-4px_rgba(11,79,108,0.45),inset_0_1px_0_rgba(255,255,255,0.22)] border border-[#9CC7E0]/35',
    activePillBg: 'linear-gradient(90deg, #083B52 0%, #0B5675 50%, #0E7490 100%)',
    activePillBorder: 'rgba(156, 199, 224, 0.35)',
    activePillShadow:
      '0 6px 18px -4px rgba(11, 79, 108, 0.45), inset 0 1px 0 rgba(255, 255, 255, 0.22)',
    badgeClass:
      'bg-[#0891B2]/12 text-[#0B4F6C] border border-[#0891B2]/26 shadow-[inset_0_1px_0_rgba(255,255,255,0.65)]',
    badgeBg: 'rgba(8, 145, 178, 0.12)',
    chipBg: 'rgba(8, 145, 178, 0.12)',
    chipBorder: 'rgba(8, 145, 178, 0.26)',
    chipText: '#0B4F6C',
    ringClass: 'ring-1 ring-[#0E7490]/40 border-[#0E7490]/45',
    spotlightRgba: 'rgba(14, 116, 144, 0.10)',
    spotlightBorderRgba: 'rgba(11, 79, 108, 0.30)',
    borderTint: 'rgba(14, 116, 144, 0.22)',
    borderTintClass: 'border-[#0891B2]/22',
    textAccent: 'text-[#0B4F6C]',
    textAccentColor: '#0B4F6C',
    textAccentDarkColor: '#7CC0DB',
    softBgClass: 'bg-[#CFFAFE]/55',
    backdropWash:
      'radial-gradient(ellipse 85% 65% at 18% 12%, rgba(14, 116, 144, 0.13) 0%, transparent 58%), radial-gradient(ellipse 75% 60% at 85% 84%, rgba(11, 79, 108, 0.12) 0%, transparent 60%), linear-gradient(155deg, #F9FCFD 0%, #EEF6F9 48%, #E4F0F5 100%)',
    orbPrimary: 'rgba(14, 116, 144, 0.16)',
    orbSecondary: 'rgba(11, 79, 108, 0.14)',
    orbTertiary: 'rgba(124, 192, 219, 0.13)',
    ringStroke: 'rgba(14, 116, 144, 0.20)',
    glowRgba: 'rgba(11, 79, 108, 0.22)',
  },
  vendedor: {
    role: 'vendedor',
    label: 'Vendedor',
    codename: 'Vanguardia Comercial',
    primary: '#2B3A24',
    mid: '#3F5432',
    bright: '#526836',
    brass: '#C8A85B',
    light: '#E9F0E2',
    accentMetallic: '#C8A85B',
    headerStrip: 'linear-gradient(90deg, #1B2516 0%, #2B3A24 40%, #485E36 74%, #C8A85B 100%)',
    heroGradient: 'linear-gradient(135deg, #172013 0%, #263520 50%, #3A4E2F 100%)',
    progressGradient: 'linear-gradient(90deg, #2B3A24 0%, #4A5F36 66%, #C8A85B 100%)',
    gradient: 'linear-gradient(90deg, #23301D 0%, #34472A 50%, #465C34 100%)',
    activePillClass:
      'bg-gradient-to-r from-[#23301D] via-[#34472A] to-[#465C34] text-white shadow-[0_6px_18px_-4px_rgba(35,48,29,0.48),inset_0_1px_0_rgba(243,226,179,0.22)] border border-[#C8A85B]/40',
    primaryBtnClass:
      'bg-gradient-to-r from-[#23301D] via-[#34472A] to-[#465C34] text-white shadow-[0_6px_18px_-4px_rgba(35,48,29,0.48),inset_0_1px_0_rgba(243,226,179,0.22)] border border-[#C8A85B]/40',
    activePillBg: 'linear-gradient(90deg, #23301D 0%, #34472A 50%, #465C34 100%)',
    activePillBorder: 'rgba(200, 168, 91, 0.40)',
    activePillShadow:
      '0 6px 18px -4px rgba(35, 48, 29, 0.48), inset 0 1px 0 rgba(243, 226, 179, 0.22)',
    badgeClass:
      'bg-[#2B3A24]/10 text-[#2B3A24] border border-[#3F5432]/26 shadow-[inset_0_1px_0_rgba(255,255,255,0.65)]',
    badgeBg: 'rgba(43, 58, 36, 0.10)',
    chipBg: 'rgba(43, 58, 36, 0.10)',
    chipBorder: 'rgba(63, 84, 50, 0.26)',
    chipText: '#2B3A24',
    ringClass: 'ring-1 ring-[#485E36]/40 border-[#C8A85B]/50',
    spotlightRgba: 'rgba(74, 95, 54, 0.11)',
    spotlightBorderRgba: 'rgba(200, 168, 91, 0.36)',
    borderTint: 'rgba(63, 84, 50, 0.22)',
    borderTintClass: 'border-[#3F5432]/22',
    textAccent: 'text-[#2B3A24]',
    textAccentColor: '#2B3A24',
    textAccentDarkColor: '#C8A85B',
    softBgClass: 'bg-[#E6EEDB]/65',
    backdropWash:
      'radial-gradient(ellipse 85% 65% at 16% 12%, rgba(74, 95, 54, 0.13) 0%, transparent 58%), radial-gradient(ellipse 70% 58% at 86% 82%, rgba(43, 58, 36, 0.12) 0%, transparent 60%), radial-gradient(ellipse 55% 45% at 72% 18%, rgba(200, 168, 91, 0.12) 0%, transparent 55%), linear-gradient(155deg, #FAFBF8 0%, #F1F5EC 48%, #E7EEE0 100%)',
    orbPrimary: 'rgba(74, 95, 54, 0.16)',
    orbSecondary: 'rgba(43, 58, 36, 0.14)',
    orbTertiary: 'rgba(200, 168, 91, 0.15)',
    ringStroke: 'rgba(63, 84, 50, 0.20)',
    glowRgba: 'rgba(43, 58, 36, 0.22)',
  },
};

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

export function isValidHexColor(hex?: string | null): hex is string {
  return typeof hex === 'string' && /^#[0-9A-Fa-f]{6}$/.test(hex.trim());
}

export function isRainbowAccent(value?: string | null): boolean {
  return typeof value === 'string' && value.trim().toLowerCase() === AI_MANAGER_RAINBOW_VALUE;
}

export function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const clean = hex.replace('#', '').trim();
  const num = parseInt(clean, 16);
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255,
  };
}

function relativeLuminance(r: number, g: number, b: number): number {
  const toLinear = (c: number) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
}

function contrastRatio(lumA: number, lumB: number): number {
  const lighter = Math.max(lumA, lumB);
  const darker = Math.min(lumA, lumB);
  return (lighter + 0.05) / (darker + 0.05);
}

function rgbToHex(r: number, g: number, b: number): string {
  const toHex = (c: number) => clamp(Math.round(c), 0, 255).toString(16).padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`.toUpperCase();
}

function rgbToHsl(r: number, g: number, b: number): { h: number; s: number; l: number } {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const delta = max - min;
  let h = 0;
  let s = 0;
  const l = (max + min) / 2;

  if (delta !== 0) {
    s = delta / (1 - Math.abs(2 * l - 1));
    if (max === rn) {
      h = 60 * (((gn - bn) / delta) % 6);
    } else if (max === gn) {
      h = 60 * ((bn - rn) / delta + 2);
    } else {
      h = 60 * ((rn - gn) / delta + 4);
    }
  }
  if (h < 0) h += 360;
  return { h, s: s * 100, l: l * 100 };
}

function hslToRgb(h: number, s: number, l: number): { r: number; g: number; b: number } {
  const sn = clamp(s, 0, 100) / 100;
  const ln = clamp(l, 0, 100) / 100;
  const c = (1 - Math.abs(2 * ln - 1)) * sn;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = ln - c / 2;

  let r1 = 0;
  let g1 = 0;
  let b1 = 0;
  if (h < 60) {
    r1 = c;
    g1 = x;
  } else if (h < 120) {
    r1 = x;
    g1 = c;
  } else if (h < 180) {
    g1 = c;
    b1 = x;
  } else if (h < 240) {
    g1 = x;
    b1 = c;
  } else if (h < 300) {
    r1 = x;
    b1 = c;
  } else {
    r1 = c;
    b1 = x;
  }
  return {
    r: Math.round((r1 + m) * 255),
    g: Math.round((g1 + m) * 255),
    b: Math.round((b1 + m) * 255),
  };
}

function hslToHex(h: number, s: number, l: number): string {
  const { r, g, b } = hslToRgb(h, s, l);
  return rgbToHex(r, g, b);
}

function rgbaStr(rgb: { r: number; g: number; b: number }, alpha: number): string {
  return `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${alpha})`;
}

export function getRoleTheme(role?: UserRole | null): RoleThemeConfig {
  if (role && role in ROLE_THEMES) {
    return ROLE_THEMES[role];
  }
  return ROLE_THEMES.admin;
}

/**
 * Resolves the active custom accent color ('#RRGGBB' | 'rainbow' | null) for ANY role.
 * Checks `processControls.roleAccentColors[role]` first; for `ai_manager` falls back
 * to `processControls.aiManagerAccentColor` for full backward compatibility.
 */
export function resolveRoleAccentColor(
  role?: UserRole | null,
  processControls?: ProcessControls | null
): string | null {
  if (!role || !processControls) return null;
  const map = processControls.roleAccentColors;
  const candidate =
    map && Object.prototype.hasOwnProperty.call(map, role)
      ? map[role]
      : role === 'ai_manager'
        ? (processControls.aiManagerAccentColor ?? null)
        : null;
  if (!candidate || typeof candidate !== 'string') return null;
  const trimmed = candidate.trim();
  if (!trimmed) return null;
  if (isRainbowAccent(trimmed)) return AI_MANAGER_RAINBOW_VALUE;
  if (isValidHexColor(trimmed)) return trimmed.toUpperCase();
  return null;
}

export type RoleAccentMode = 'default' | 'custom' | 'rainbow';

export function getRoleAccentMode(
  role?: UserRole | null,
  customAccentColor?: string | null
): RoleAccentMode {
  const theme = getEffectiveRoleTheme(role, customAccentColor);
  if (theme.isRainbow) return 'rainbow';
  if (theme.isCustomAccent) return 'custom';
  return 'default';
}

/**
 * Computes the effective dashboard role theme for ALL 5 ROLES
 * (`ai_manager`, `lider`, `admin`, `vendedor`, `telemarketing`).
 * - When `customAccentColor` is empty/invalid, returns `getRoleTheme(role)` unchanged.
 * - When `customAccentColor` is `'rainbow'`, returns a cohesive iridescent Rainbow theme
 *   wired to `.dsb-role-btn-primary` / `.dsb-role-badge-soft` CSS variable classes.
 * - When `customAccentColor` is a valid `#RRGGBB` hex, derives a cohesive, WCAG-calibrated
 *   luxury palette for every tint, glow, rank tag, button/pill gradient, and text accent.
 */
export function getEffectiveRoleTheme(
  role?: UserRole | null,
  customAccentColor?: string | null
): RoleTheme {
  const base = getRoleTheme(role);

  if (isRainbowAccent(customAccentColor)) {
    return {
      ...base,
      primary: '#7C3AED',
      mid: '#EC4899',
      bright: '#38BDF8',
      brass: '#F7E06E',
      light: '#FDF4FF',
      accentMetallic: '#E879F9',
      headerStrip:
        'linear-gradient(90deg, #FF5F6D 0%, #FFC371 16%, #F7E06E 32%, #4ADE80 48%, #38BDF8 64%, #818CF8 80%, #E879F9 100%)',
      heroGradient:
        'linear-gradient(135deg, #5B1246 0%, #7C2D12 24%, #0E5A5A 52%, #1D4ED8 76%, #6D28D9 100%)',
      progressGradient:
        'linear-gradient(90deg, #FF5F6D 0%, #F7E06E 30%, #4ADE80 55%, #38BDF8 78%, #E879F9 100%)',
      gradient:
        'linear-gradient(115deg, #BE123C 0%, #D97706 20%, #0D9488 42%, #2563EB 64%, #7C3AED 82%, #C026D3 100%)',
      activePillClass: 'dsb-role-btn-primary text-white',
      primaryBtnClass: 'dsb-role-btn-primary text-white',
      activePillBg:
        'linear-gradient(115deg, #BE123C 0%, #D97706 20%, #0D9488 42%, #2563EB 64%, #7C3AED 82%, #C026D3 100%)',
      activePillBorder: 'rgba(255, 255, 255, 0.45)',
      activePillShadow:
        '0 6px 22px -4px rgba(139, 92, 246, 0.52), 0 0 16px -3px rgba(56, 189, 248, 0.32), inset 0 1px 0 rgba(255, 255, 255, 0.42)',
      badgeClass: 'dsb-role-badge-soft',
      badgeBg: 'rgba(139, 92, 246, 0.14)',
      chipBg: 'rgba(139, 92, 246, 0.14)',
      chipBorder: 'rgba(232, 121, 249, 0.42)',
      chipText: '#6D28D9',
      ringClass: 'ring-1 ring-fuchsia-400/45 border-violet-400/50',
      spotlightRgba: 'rgba(139, 92, 246, 0.14)',
      spotlightBorderRgba: 'rgba(232, 121, 249, 0.46)',
      borderTint: 'rgba(139, 92, 246, 0.32)',
      borderTintClass: 'border-violet-400/35',
      textAccent: 'dsb-ai-rainbow-text',
      textAccentColor: '#7C3AED',
      textAccentDarkColor: '#F0ABFC',
      softBgClass: 'bg-fuchsia-50/70',
      rankTextColor: '#7C3AED',
      rankTextColorDark: '#F0ABFC',
      rankGlowColor: 'rgba(168, 85, 247, 0.48)',
      backdropWash:
        'radial-gradient(ellipse 85% 65% at 15% 12%, rgba(255, 95, 109, 0.13) 0%, transparent 56%), radial-gradient(ellipse 75% 60% at 86% 82%, rgba(56, 189, 248, 0.14) 0%, transparent 58%), radial-gradient(ellipse 58% 48% at 72% 16%, rgba(168, 85, 247, 0.15) 0%, transparent 56%), linear-gradient(155deg, #FEFCFF 0%, #FAF5FF 48%, #F2F7FF 100%)',
      orbPrimary: 'rgba(232, 121, 249, 0.20)',
      orbSecondary: 'rgba(56, 189, 248, 0.18)',
      orbTertiary: 'rgba(251, 191, 36, 0.18)',
      ringStroke: 'rgba(139, 92, 246, 0.30)',
      glowRgba: 'rgba(168, 85, 247, 0.30)',
      isCustomAccent: true,
      isRainbow: true,
      customHex: AI_MANAGER_RAINBOW_VALUE,
    };
  }

  if (!isValidHexColor(customAccentColor)) {
    return base;
  }

  const normalizedHex = customAccentColor.trim().toUpperCase();
  if (role === 'ai_manager' && normalizedHex === DEFAULT_AI_MANAGER_ACCENT_HEX) {
    return base;
  }

  const baseRgb = hexToRgb(normalizedHex);
  const { h, s, l } = rgbToHsl(baseRgb.r, baseRgb.g, baseRgb.b);

  // Calibrate saturation & luminance bands so even very bright or very dark user picks stay luxurious and accessible
  const satRich = s < 14 ? clamp(s, 4, 16) : clamp(s, 36, 88);
  const satSoft = s < 14 ? clamp(s, 4, 14) : clamp(s * 0.72, 22, 68);
  const satRank = s < 14 ? clamp(s, 6, 18) : clamp(s, 48, 92);

  const deepHex = hslToHex(h, clamp(satRich + 4, 6, 90), clamp(l * 0.34, 11, 20));
  const darkMidHex = hslToHex(h, satRich, clamp(l * 0.68, 24, 36));
  // Ensure primary button/pill endpoint keeps strong contrast for white foreground text
  const midHex = hslToHex(h, satRich, clamp(l, 32, 46));
  const brightHex = hslToHex(h, clamp(satRich + 4, 8, 92), clamp(l + 14, 52, 66));
  const metallicHex = hslToHex(h, clamp(satRich + 2, 10, 88), clamp(l + 28, 76, 86));
  const lightHex = hslToHex(h, satSoft, 95);
  const washMidHex = hslToHex(h, clamp(satSoft * 0.55, 4, 36), 96);
  const washEndHex = hslToHex(h, clamp(satSoft * 0.62, 6, 42), 92);

  // WCAG-calibrated rank tag color for light porcelain (#FAF7F2, lum ~0.93): darken until >= 4.6:1 contrast
  let rankLightL = clamp(l, 22, 44);
  let rankLightRgb = hslToRgb(h, satRank, rankLightL);
  while (contrastRatio(0.92, relativeLuminance(rankLightRgb.r, rankLightRgb.g, rankLightRgb.b)) < 4.6 && rankLightL > 14) {
    rankLightL -= 2;
    rankLightRgb = hslToRgb(h, satRank, rankLightL);
  }
  const rankTextColor = rgbToHex(rankLightRgb.r, rankLightRgb.g, rankLightRgb.b);

  // Luminous high-contrast rank tag color for dark obsidian-marble & royal-blue (lum ~0.025): brighten until >= 6.5:1
  let rankDarkL = clamp(Math.max(l + 22, 68), 66, 84);
  let rankDarkRgb = hslToRgb(h, clamp(satRank, 12, 92), rankDarkL);
  while (contrastRatio(0.03, relativeLuminance(rankDarkRgb.r, rankDarkRgb.g, rankDarkRgb.b)) < 6.5 && rankDarkL < 90) {
    rankDarkL += 2;
    rankDarkRgb = hslToRgb(h, clamp(satRank, 12, 92), rankDarkL);
  }
  const rankTextColorDark = rgbToHex(rankDarkRgb.r, rankDarkRgb.g, rankDarkRgb.b);

  const primaryRgb = hexToRgb(darkMidHex);
  const midRgb = hexToRgb(midHex);
  const brightRgb = hexToRgb(brightHex);
  const metallicRgb = hexToRgb(metallicHex);

  const headerStrip = `linear-gradient(90deg, ${deepHex} 0%, ${darkMidHex} 34%, ${midHex} 68%, ${metallicHex} 100%)`;
  const heroGradient = `linear-gradient(135deg, ${deepHex} 0%, ${darkMidHex} 48%, ${midHex} 84%, ${brightHex} 100%)`;
  const progressGradient = `linear-gradient(90deg, ${deepHex} 0%, ${midHex} 58%, ${metallicHex} 100%)`;
  const activePillBg = `linear-gradient(90deg, ${deepHex} 0%, ${darkMidHex} 50%, ${midHex} 100%)`;
  const activePillBorder = rgbaStr(metallicRgb, 0.55);
  const activePillShadow = `0 6px 20px -4px ${rgbaStr(midRgb, 0.55)}, inset 0 1px 0 ${rgbaStr(metallicRgb, 0.42)}`;

  return {
    ...base,
    primary: darkMidHex,
    mid: midHex,
    bright: brightHex,
    brass: metallicHex,
    light: lightHex,
    accentMetallic: metallicHex,
    headerStrip,
    heroGradient,
    progressGradient,
    gradient: activePillBg,
    activePillClass: 'dsb-role-btn-primary text-white',
    primaryBtnClass: 'dsb-role-btn-primary text-white',
    activePillBg,
    activePillBorder,
    activePillShadow,
    badgeClass: 'dsb-role-badge-soft',
    badgeBg: rgbaStr(midRgb, 0.14),
    chipBg: rgbaStr(midRgb, 0.14),
    chipBorder: rgbaStr(midRgb, 0.36),
    chipText: rankTextColor,
    spotlightRgba: rgbaStr(midRgb, 0.13),
    spotlightBorderRgba: rgbaStr(brightRgb, 0.42),
    borderTint: rgbaStr(primaryRgb, 0.30),
    textAccentColor: rankTextColor,
    textAccentDarkColor: rankTextColorDark,
    rankTextColor,
    rankTextColorDark,
    rankGlowColor: rgbaStr(brightRgb, 0.46),
    backdropWash: `radial-gradient(ellipse 85% 65% at 15% 12%, ${rgbaStr(midRgb, 0.17)} 0%, transparent 58%), radial-gradient(ellipse 75% 60% at 86% 82%, ${rgbaStr(primaryRgb, 0.13)} 0%, transparent 60%), radial-gradient(ellipse 55% 45% at 72% 16%, ${rgbaStr(metallicRgb, 0.20)} 0%, transparent 55%), linear-gradient(155deg, #FEFCF8 0%, ${washMidHex} 48%, ${washEndHex} 100%)`,
    orbPrimary: rgbaStr(midRgb, 0.20),
    orbSecondary: rgbaStr(primaryRgb, 0.16),
    orbTertiary: rgbaStr(metallicRgb, 0.22),
    ringStroke: rgbaStr(primaryRgb, 0.26),
    glowRgba: rgbaStr(midRgb, 0.28),
    isCustomAccent: true,
    isRainbow: false,
    customHex: normalizedHex,
  };
}

/**
 * Returns the complete set of CSS custom properties to bind onto `.dsb-theme-root`
 * (or any preview container) so `.dsb-role-btn-primary`, `.dsb-role-btn-secondary`,
 * `.dsb-role-strip`, and `.dsb-role-badge-soft` reflect the exact active role color
 * across porcelain, obsidian-marble, and royal-blue surfaces.
 */
export function getRoleAccentCssVars(
  role?: UserRole | null,
  customAccentColor?: string | null
): Record<string, string> {
  const theme = getEffectiveRoleTheme(role, customAccentColor);
  const midRgb = hexToRgb(theme.mid);
  const softHover = theme.isRainbow
    ? 'rgba(139, 92, 246, 0.22)'
    : rgbaStr(midRgb, 0.23);

  return {
    '--dsb-accent-primary': theme.mid,
    '--dsb-accent-dark': theme.primary,
    '--dsb-accent-bright': theme.bright,
    '--dsb-accent-soft': theme.chipBg,
    '--dsb-accent-soft-hover': softHover,
    '--dsb-accent-border': theme.chipBorder,
    '--dsb-accent-glow': theme.rankGlowColor || theme.glowRgba,
    '--dsb-accent-gradient': theme.activePillBg || theme.gradient,
    '--dsb-accent-strip': theme.headerStrip,
    '--dsb-accent-text-light': theme.rankTextColor || theme.textAccentColor,
    '--dsb-accent-text-dark': theme.rankTextColorDark || theme.textAccentDarkColor,
  };
}
