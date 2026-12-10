import React, { useId } from 'react';

export type RoyalProductKey = 'extractor' | 'ollas' | 'purificador' | 'licuadora';

export interface RoyalProductItem {
  key: RoyalProductKey;
  value: string;
  label: string;
  shortLabel: string;
  description: string;
  emoji: string;
  accentColor: string;
}

export const ROYAL_PRESTIGE_PRODUCTS: RoyalProductItem[] = [
  {
    key: 'extractor',
    value: 'Extractor de jugo (jugo, helado y smoothie)',
    label: 'Extractor de jugo (jugo, helado y smoothie)',
    shortLabel: 'Extractor de jugo',
    description: 'Jugo, helado y smoothie',
    emoji: '🍊',
    accentColor: '#EA580C',
  },
  {
    key: 'ollas',
    value: 'Set de ollas de acero inoxidable',
    label: 'Set de ollas de acero inoxidable',
    shortLabel: 'Set de ollas',
    description: 'Acero inoxidable quirúrgico',
    emoji: '🍲',
    accentColor: '#B45309',
  },
  {
    key: 'purificador',
    value: 'Purificador de agua',
    label: 'Purificador de agua',
    shortLabel: 'Purificador de agua',
    description: 'Filtración profunda y agua pura',
    emoji: '💧',
    accentColor: '#0284C7',
  },
  {
    key: 'licuadora',
    value: 'La licuadora (muele, tritura y licúa en 6 velocidades)',
    label: 'La licuadora (muele, tritura y licúa en 6 velocidades)',
    shortLabel: 'La licuadora',
    description: 'Muele, tritura y licúa · 6 velocidades',
    emoji: '🥤',
    accentColor: '#BE123C',
  },
];

function normalizeProductText(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

/**
 * Resolves any exact product key, current catalog label, or legacy quiz/catalog text
 * (e.g. "Ollas con la tecnología de cocinar sin agua y sin aceite", "Extractor de jugos...",
 * "Filtro 3500...", "La licuadora con la tecnología...") to one of the 4 canonical keys.
 */
export function resolveRoyalProductKey(text?: string | null): RoyalProductKey | null {
  if (!text) return null;
  const normalized = normalizeProductText(String(text));
  if (!normalized) return null;

  // Direct key or exact value match
  for (const item of ROYAL_PRESTIGE_PRODUCTS) {
    if (
      normalized === item.key ||
      normalized === normalizeProductText(item.value) ||
      normalized === normalizeProductText(item.shortLabel)
    ) {
      return item.key;
    }
  }

  // Check cookware ("ollas") BEFORE "agua" so legacy
  // "Ollas con la tecnología de cocinar sin agua y sin aceite" resolves to "ollas".
  if (
    normalized.includes('olla') ||
    normalized.includes('acero') ||
    normalized.includes('acedo') ||
    normalized.includes('sin agua') ||
    normalized.includes('sarten') ||
    normalized.includes('nobel') ||
    normalized.includes('cookware')
  ) {
    return 'ollas';
  }

  if (
    normalized.includes('extractor') ||
    normalized.includes('jugo') ||
    normalized.includes('smoothie') ||
    normalized.includes('helado') ||
    normalized.includes('juicer')
  ) {
    return 'extractor';
  }

  if (
    normalized.includes('licuadora') ||
    normalized.includes('blender') ||
    normalized.includes('tritura') ||
    normalized.includes('muele') ||
    normalized.includes('licua') ||
    normalized.includes('velocidades')
  ) {
    return 'licuadora';
  }

  if (
    normalized.includes('purificador') ||
    normalized.includes('filtro') ||
    normalized.includes('agua') ||
    normalized.includes('water')
  ) {
    return 'purificador';
  }

  return null;
}

export interface RoyalProductIconProps {
  productKey: RoyalProductKey;
  className?: string;
}

export const RoyalProductIcon: React.FC<RoyalProductIconProps> = ({
  productKey,
  className = 'h-8 w-8 shrink-0',
}) => {
  const uid = useId().replace(/:/g, '');

  if (productKey === 'extractor') {
    return (
      <svg
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={className}
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={`${uid}-body`} x1="10" y1="36" x2="38" y2="58" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#4B5563" />
            <stop offset="35%" stopColor="#1F2937" />
            <stop offset="72%" stopColor="#374151" />
            <stop offset="100%" stopColor="#111827" />
          </linearGradient>
          <linearGradient id={`${uid}-chute`} x1="15" y1="7" x2="29" y2="21" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#94A3B8" />
            <stop offset="48%" stopColor="#334155" />
            <stop offset="100%" stopColor="#1E293B" />
          </linearGradient>
          <linearGradient id={`${uid}-chamber`} x1="11" y1="20" x2="36" y2="39" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FEF08A" />
            <stop offset="42%" stopColor="#FB923C" />
            <stop offset="100%" stopColor="#EA580C" />
          </linearGradient>
          <linearGradient id={`${uid}-gold`} x1="10" y1="38" x2="38" y2="42" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#B45309" />
            <stop offset="45%" stopColor="#FDE68A" />
            <stop offset="100%" stopColor="#D97706" />
          </linearGradient>
          <linearGradient id={`${uid}-juice`} x1="42" y1="37" x2="57" y2="56" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FDBA74" />
            <stop offset="45%" stopColor="#F97316" />
            <stop offset="100%" stopColor="#C2410C" />
          </linearGradient>
          <linearGradient id={`${uid}-glass`} x1="40" y1="33" x2="58" y2="58" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.92" />
            <stop offset="100%" stopColor="#CBD5E1" stopOpacity="0.55" />
          </linearGradient>
        </defs>

        {/* Soft ground shadow */}
        <ellipse cx="32" cy="59" rx="24" ry="3.2" fill="#1C1917" fillOpacity="0.16" />

        {/* Feed chute & tamper cap */}
        <path
          d="M17.5 8.5C17.5 7.4 18.4 6.5 19.5 6.5H26.5C27.6 6.5 28.5 7.4 28.5 8.5V19H17.5V8.5Z"
          fill={`url(#${uid}-chute)`}
          stroke="#1E293B"
          strokeWidth="1.2"
        />
        <rect x="20" y="9" width="2.2" height="7.5" rx="1.1" fill="#F8FAFC" fillOpacity="0.45" />
        {/* Top citrus slice peeking into chute */}
        <path d="M19 6.5C19.6 4.2 21.8 3 24 3.5C25.8 3.9 27 5 27.3 6.5H19Z" fill="#FB923C" />

        {/* Translucent extraction chamber filled with golden-orange juice */}
        <rect
          x="11.5"
          y="19"
          width="24"
          height="19.5"
          rx="5"
          fill={`url(#${uid}-chamber)`}
          stroke="#C2410C"
          strokeWidth="1.3"
        />
        {/* Internal slow-press spiral auger ridges */}
        <path
          d="M17 22.5L29.5 25.5M17 27.5L29.5 30.5M18 32.5L28.5 35"
          stroke="#FFF7ED"
          strokeWidth="2.1"
          strokeLinecap="round"
          strokeOpacity="0.72"
        />
        {/* Specular highlight on chamber */}
        <rect x="14" y="21.2" width="2.8" height="14.5" rx="1.4" fill="#FFFFFF" fillOpacity="0.58" />

        {/* Spout & pouring juice stream */}
        <path
          d="M35.5 28.5H42.2C43.6 28.5 44.6 29.6 44.6 31V32.5H40.6V31.4H35.5V28.5Z"
          fill="#334155"
          stroke="#1E293B"
          strokeWidth="1"
        />
        <path
          d="M42.6 32.5C42.6 35.8 43.2 38.2 44.8 40.4"
          stroke="#F97316"
          strokeWidth="2.8"
          strokeLinecap="round"
        />
        <path
          d="M42.3 32.8C42.3 35.3 42.8 37.2 44 39.2"
          stroke="#FEF08A"
          strokeWidth="1"
          strokeLinecap="round"
        />

        {/* Gold accent ring between drum and motor base */}
        <rect x="10.5" y="38.2" width="26" height="3.2" rx="1.6" fill={`url(#${uid}-gold)`} />

        {/* Sleek metallic motor base */}
        <path
          d="M11 41.4H36L37.5 55.2C37.7 56.8 36.4 58 34.8 58H12.2C10.6 58 9.3 56.8 9.5 55.2L11 41.4Z"
          fill={`url(#${uid}-body)`}
          stroke="#111827"
          strokeWidth="1.2"
        />
        {/* Vertical metallic reflection & brushed control button */}
        <path d="M14.2 43.5L13.3 55.5" stroke="#9CA3AF" strokeWidth="2.2" strokeLinecap="round" strokeOpacity="0.45" />
        <circle cx="23.5" cy="49.5" r="3.4" fill="#111827" stroke="#E5AE4E" strokeWidth="1.3" />
        <circle cx="23.5" cy="49.5" r="1.3" fill="#FDE047" />

        {/* Fresh smoothie / juice glass */}
        <path
          d="M40.5 37.5H56.5L54.6 55.6C54.4 57 53.3 58 51.9 58H45.1C43.7 58 42.6 57 42.4 55.6L40.5 37.5Z"
          fill={`url(#${uid}-glass)`}
          stroke="#94A3B8"
          strokeWidth="1.3"
        />
        <path
          d="M42 41.2H55L53.5 55.1C53.4 56 52.7 56.6 51.8 56.6H45.2C44.3 56.6 43.6 56 43.5 55.1L42 41.2Z"
          fill={`url(#${uid}-juice)`}
        />
        {/* Creamy smoothie foam rim */}
        <ellipse cx="48.5" cy="41.2" rx="6.5" ry="1.9" fill="#FFEDD5" />
        {/* Glass reflection */}
        <path d="M44.2 42.8L45.1 54.4" stroke="#FFFFFF" strokeWidth="1.8" strokeLinecap="round" strokeOpacity="0.7" />
        {/* Fresh mint leaf garnish */}
        <path
          d="M52.4 37.2C53 33.4 56.2 31.6 59 32.4C58.6 35.6 55.8 37.8 52.4 37.2Z"
          fill="#16A34A"
          stroke="#14532D"
          strokeWidth="0.9"
        />
        <path d="M52.8 36.8L57 33.8" stroke="#BBF7D0" strokeWidth="0.9" strokeLinecap="round" />
      </svg>
    );
  }

  if (productKey === 'ollas') {
    return (
      <svg
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={className}
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={`${uid}-steel`} x1="11" y1="30" x2="53" y2="30" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#64748B" />
            <stop offset="22%" stopColor="#E2E8F0" />
            <stop offset="40%" stopColor="#FFFFFF" />
            <stop offset="62%" stopColor="#CBD5E1" />
            <stop offset="84%" stopColor="#94A3B8" />
            <stop offset="100%" stopColor="#475569" />
          </linearGradient>
          <linearGradient id={`${uid}-lid`} x1="12" y1="22" x2="52" y2="22" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#94A3B8" />
            <stop offset="30%" stopColor="#F8FAFC" />
            <stop offset="55%" stopColor="#E2E8F0" />
            <stop offset="85%" stopColor="#94A3B8" />
            <stop offset="100%" stopColor="#475569" />
          </linearGradient>
          <linearGradient id={`${uid}-gold`} x1="20" y1="10" x2="44" y2="28" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#B45309" />
            <stop offset="45%" stopColor="#FEF08A" />
            <stop offset="78%" stopColor="#D97706" />
            <stop offset="100%" stopColor="#92400E" />
          </linearGradient>
          <linearGradient id={`${uid}-rim`} x1="10" y1="28" x2="54" y2="28" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#92400E" />
            <stop offset="32%" stopColor="#FDE68A" />
            <stop offset="65%" stopColor="#C88A2B" />
            <stop offset="100%" stopColor="#78350F" />
          </linearGradient>
        </defs>

        {/* Ground shadow */}
        <ellipse cx="32" cy="56.5" rx="22" ry="3.4" fill="#1C1917" fillOpacity="0.16" />

        {/* Ergonomic left & right stainless steel handles */}
        <path
          d="M12.5 32.5H8C6 32.5 4.8 34 5.2 36C5.6 38 7.1 39.2 9 39.2H13"
          stroke="#475569"
          strokeWidth="3.4"
          strokeLinecap="round"
        />
        <path
          d="M12 32.5H8.2C6.8 32.5 6 33.6 6.3 35"
          stroke="#F8FAFC"
          strokeWidth="1.2"
          strokeLinecap="round"
        />
        <path
          d="M51.5 32.5H56C58 32.5 59.2 34 58.8 36C58.4 38 56.9 39.2 55 39.2H51"
          stroke="#475569"
          strokeWidth="3.4"
          strokeLinecap="round"
        />
        <path
          d="M52 32.5H55.8C57.2 32.5 58 33.6 57.7 35"
          stroke="#F8FAFC"
          strokeWidth="1.2"
          strokeLinecap="round"
        />

        {/* Luxury surgical stainless steel pot belly */}
        <path
          d="M12 29.5H52V45.5C52 51.3 47.3 55.5 41.5 55.5H22.5C16.7 55.5 12 51.3 12 45.5V29.5Z"
          fill={`url(#${uid}-steel)`}
          stroke="#475569"
          strokeWidth="1.4"
        />
        {/* Subtle mirror-finish bottom bevel */}
        <path
          d="M15.5 48.5C18.5 51.8 22.8 53 32 53C41.2 53 45.5 51.8 48.5 48.5"
          stroke="#FFFFFF"
          strokeWidth="1.3"
          strokeLinecap="round"
          strokeOpacity="0.65"
        />
        {/* Crisp vertical metallic shine band */}
        <rect x="21" y="32" width="5.2" height="19.5" rx="2.6" fill="#FFFFFF" fillOpacity="0.52" />
        {/* Royal Prestige signature medallion on pot front */}
        <ellipse cx="32" cy="42" rx="4.2" ry="2.4" fill={`url(#${uid}-gold)`} stroke="#78350F" strokeWidth="0.8" />

        {/* Gold rim accent collar */}
        <rect x="10.2" y="26.8" width="43.6" height="3.6" rx="1.8" fill={`url(#${uid}-rim)`} stroke="#78350F" strokeWidth="0.9" />

        {/* Domed stainless steel lid */}
        <path
          d="M13 26.8C14.8 18.6 22.4 14.8 32 14.8C41.6 14.8 49.2 18.6 51 26.8H13Z"
          fill={`url(#${uid}-lid)`}
          stroke="#475569"
          strokeWidth="1.3"
        />
        {/* Lid specular curve */}
        <path
          d="M19.5 23.8C21.5 19.6 25.5 17.6 30.2 17.2"
          stroke="#FFFFFF"
          strokeWidth="2.1"
          strokeLinecap="round"
          strokeOpacity="0.85"
        />

        {/* Sculpted champagne-gold lid arch handle / thermo-knob */}
        <path
          d="M25.5 15.3C25.8 11.4 28.4 9.5 32 9.5C35.6 9.5 38.2 11.4 38.5 15.3"
          stroke={`url(#${uid}-gold)`}
          strokeWidth="3.4"
          strokeLinecap="round"
        />
        <circle cx="32" cy="14.5" r="3" fill={`url(#${uid}-gold)`} stroke="#78350F" strokeWidth="1" />
        <circle cx="31.2" cy="13.7" r="0.9" fill="#FFFBEB" />

        {/* Crisp metallic 4-point sparkle glint */}
        <path
          d="M49.5 12L50.8 15.2L54 16.5L50.8 17.8L49.5 21L48.2 17.8L45 16.5L48.2 15.2L49.5 12Z"
          fill="#FEF08A"
          stroke="#D97706"
          strokeWidth="0.7"
        />
      </svg>
    );
  }

  if (productKey === 'purificador') {
    return (
      <svg
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={className}
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={`${uid}-tower`} x1="11" y1="34" x2="35" y2="34" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#64748B" />
            <stop offset="28%" stopColor="#F8FAFC" />
            <stop offset="56%" stopColor="#E2E8F0" />
            <stop offset="86%" stopColor="#94A3B8" />
            <stop offset="100%" stopColor="#334155" />
          </linearGradient>
          <linearGradient id={`${uid}-cap`} x1="12" y1="12" x2="34" y2="20" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#334155" />
            <stop offset="50%" stopColor="#1E293B" />
            <stop offset="100%" stopColor="#0F172A" />
          </linearGradient>
          <linearGradient id={`${uid}-spout`} x1="25" y1="11" x2="50" y2="24" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#CBD5E1" />
            <stop offset="48%" stopColor="#FFFFFF" />
            <stop offset="100%" stopColor="#64748B" />
          </linearGradient>
          <radialGradient id={`${uid}-drop`} cx="45%" cy="32%" r="68%">
            <stop offset="0%" stopColor="#E0F2FE" />
            <stop offset="35%" stopColor="#38BDF8" />
            <stop offset="78%" stopColor="#0284C7" />
            <stop offset="100%" stopColor="#075985" />
          </radialGradient>
        </defs>

        {/* Ground shadow */}
        <ellipse cx="23.5" cy="58.2" rx="15" ry="2.8" fill="#0F172A" fillOpacity="0.16" />

        {/* Curved chrome swan-neck dispensing faucet */}
        <path
          d="M27.5 16.5V13.8C27.5 9.8 30.8 7 35 7H39.5C44.5 7 48.2 10.6 48.2 15.5V21.5"
          stroke="#475569"
          strokeWidth="5"
          strokeLinecap="round"
        />
        <path
          d="M27.5 16.5V13.8C27.5 9.8 30.8 7 35 7H39.5C44.5 7 48.2 10.6 48.2 15.5V21.5"
          stroke={`url(#${uid}-spout)`}
          strokeWidth="2.6"
          strokeLinecap="round"
        />
        {/* Spout aerator tip */}
        <rect x="45.6" y="20.5" width="5.2" height="3" rx="1.2" fill="#334155" />

        {/* Sleek metallic countertop filter cylinder */}
        <rect
          x="11.5"
          y="16.5"
          width="23.5"
          height="36.5"
          rx="6"
          fill={`url(#${uid}-tower)`}
          stroke="#475569"
          strokeWidth="1.4"
        />
        {/* Dark satin top cap */}
        <path
          d="M11.5 21.5C11.5 18.5 14 16.5 17 16.5H29.5C32.5 16.5 35 18.5 35 21.5V23H11.5V21.5Z"
          fill={`url(#${uid}-cap)`}
        />
        {/* Luminous sapphire purity LED ring */}
        <rect x="11.8" y="23.2" width="22.9" height="2.8" fill="#0EA5E9" />
        <rect x="15.5" y="23.8" width="9" height="1.4" rx="0.7" fill="#E0F2FE" />

        {/* Brushed highlight strip & subtle purity gauge */}
        <rect x="15.8" y="28.5" width="3.5" height="21" rx="1.75" fill="#FFFFFF" fillOpacity="0.65" />
        <circle cx="25.5" cy="36" r="3.4" fill="#0F172A" stroke="#38BDF8" strokeWidth="1.2" />
        <circle cx="25.5" cy="36" r="1.4" fill="#38BDF8" />

        {/* Weighted dark pedestal base */}
        <path
          d="M9.5 52.8H37C37.8 52.8 38.4 53.5 38.4 54.3V55.8C38.4 56.9 37.5 57.8 36.4 57.8H10.1C9 57.8 8.1 56.9 8.1 55.8V54.3C8.1 53.5 8.7 52.8 9.5 52.8Z"
          fill="#1E293B"
          stroke="#0F172A"
          strokeWidth="1.1"
        />

        {/* Luminous crystal-blue pure water droplet */}
        <path
          d="M48.2 26.8C48.2 26.8 57.5 38 57.5 44.3C57.5 49.5 53.3 53.5 48.2 53.5C43.1 53.5 38.9 49.5 38.9 44.3C38.9 38 48.2 26.8 48.2 26.8Z"
          fill={`url(#${uid}-drop)`}
          stroke="#0369A1"
          strokeWidth="1.3"
        />
        {/* Glassy highlight inside droplet */}
        <path
          d="M45 38.8C43.5 41.3 43.1 44.1 44.2 46.6"
          stroke="#FFFFFF"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeOpacity="0.88"
        />
        <circle cx="46.2" cy="35.3" r="1.1" fill="#FFFFFF" fillOpacity="0.9" />

        {/* Subtle pure water ripple arc underneath droplet */}
        <path
          d="M41.5 56.4C43.4 57.5 45.7 58.1 48.2 58.1C50.7 58.1 53 57.5 54.9 56.4"
          stroke="#38BDF8"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
      </svg>
    );
  }

  // productKey === 'licuadora'
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`${uid}-pitcher`} x1="15" y1="14" x2="47" y2="39" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.92" />
          <stop offset="55%" stopColor="#F1F5F9" stopOpacity="0.78" />
          <stop offset="100%" stopColor="#CBD5E1" stopOpacity="0.72" />
        </linearGradient>
        <linearGradient id={`${uid}-vortex`} x1="18" y1="19" x2="44" y2="38" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FB7185" />
          <stop offset="48%" stopColor="#E11D48" />
          <stop offset="100%" stopColor="#9F1239" />
        </linearGradient>
        <linearGradient id={`${uid}-base`} x1="15" y1="42" x2="49" y2="58" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#475569" />
          <stop offset="38%" stopColor="#1E293B" />
          <stop offset="72%" stopColor="#334155" />
          <stop offset="100%" stopColor="#0F172A" />
        </linearGradient>
        <linearGradient id={`${uid}-gold`} x1="15" y1="39" x2="49" y2="43" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#B45309" />
          <stop offset="48%" stopColor="#FDE68A" />
          <stop offset="100%" stopColor="#D97706" />
        </linearGradient>
      </defs>

      {/* Soft ground shadow */}
      <ellipse cx="31" cy="59" rx="20" ry="3" fill="#0F172A" fillOpacity="0.16" />

      {/* Ergonomic pitcher handle */}
      <path
        d="M45.5 16.5H50.8C53.2 16.5 54.8 18.4 54.4 20.8L52.8 30.8C52.4 33 50.6 34.5 48.4 34.5H43.5"
        stroke="#475569"
        strokeWidth="3.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M46.5 16.5H50.4C51.9 16.5 52.8 17.7 52.5 19.3"
        stroke="#E2E8F0"
        strokeWidth="1.2"
        strokeLinecap="round"
      />

      {/* Heavy-duty crystal pitcher */}
      <path
        d="M13.5 13H47.5L43.2 39.2H18.8L13.5 13Z"
        fill={`url(#${uid}-pitcher)`}
        stroke="#475569"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />

      {/* Dynamic berry-smoothie vortex swirl inside pitcher */}
      <path
        d="M17 21.5C21.2 19.3 26.8 23.6 32 21.4C37 19.3 41.2 21.8 44.5 20.8L42.2 38H19.8L17 21.5Z"
        fill={`url(#${uid}-vortex)`}
      />
      {/* Swirling vortex highlight ribbons */}
      <path
        d="M21 25.2C25 23.2 35.2 23.4 40.2 26.2"
        stroke="#FFE4E6"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeOpacity="0.82"
      />
      <path
        d="M22.5 30.5C27 28.8 34.5 29.2 38.6 31.4"
        stroke="#FDE68A"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeOpacity="0.75"
      />
      {/* Stainless pulverizing blades at bottom */}
      <path
        d="M25 36.2L31 33.4L37 36.2"
        stroke="#F8FAFC"
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Graduation marks & glass reflection */}
      <path d="M18.8 17.2H21.6M19.5 21.2H22.2M20.3 25.2H22.8" stroke="#64748B" strokeWidth="1.1" strokeLinecap="round" />
      <path d="M17.2 15.8L20.5 35.6" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" strokeOpacity="0.62" />

      {/* Fitted dark lid + center cap */}
      <path
        d="M12.5 11.5C12.5 10.1 13.6 9 15 9H46C47.4 9 48.5 10.1 48.5 11.5V13.5H12.5V11.5Z"
        fill="#1E293B"
        stroke="#0F172A"
        strokeWidth="1.2"
      />
      <rect x="25.5" y="5.8" width="10" height="3.6" rx="1.6" fill="#475569" stroke="#1E293B" strokeWidth="1.1" />

      {/* Champagne-gold collar ring */}
      <rect x="17.2" y="39" width="27.6" height="3.2" rx="1.6" fill={`url(#${uid}-gold)`} />

      {/* High-power sculpted 6-speed motor base */}
      <path
        d="M17.5 42.2H44.5L47.5 55.2C47.9 56.8 46.7 58.2 45 58.2H17C15.3 58.2 14.1 56.8 14.5 55.2L17.5 42.2Z"
        fill={`url(#${uid}-base)`}
        stroke="#0F172A"
        strokeWidth="1.3"
      />

      {/* 6-speed precision control panel (central metallic dial + 6 glowing speed LEDs) */}
      <circle cx="31" cy="50.8" r="4.2" fill="#0F172A" stroke="#E5AE4E" strokeWidth="1.4" />
      <path d="M31 50.8L33.2 48.8" stroke="#FEF08A" strokeWidth="1.5" strokeLinecap="round" />

      {/* 3 speed dots on left, 3 speed dots on right = 6 speeds */}
      <circle cx="20.6" cy="47.4" r="1.15" fill="#FDE047" />
      <circle cx="19.6" cy="50.8" r="1.15" fill="#FBBF24" />
      <circle cx="20.6" cy="54.2" r="1.15" fill="#F59E0B" />

      <circle cx="41.4" cy="47.4" r="1.15" fill="#FB923C" />
      <circle cx="42.4" cy="50.8" r="1.15" fill="#F43F5E" />
      <circle cx="41.4" cy="54.2" r="1.15" fill="#E11D48" />
    </svg>
  );
};
