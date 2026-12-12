import React, { useId } from 'react';

export interface RoyalUiIconProps {
  className?: string;
  size?: number;
}

export interface AmbassadorEmblemPreset {
  value: string;
  label: string;
}

export const AMBASSADOR_EMBLEM_PRESETS: readonly AmbassadorEmblemPreset[] = [
  { value: '🌟', label: 'Estrella Dorada' },
  { value: '👑', label: 'Corona Real' },
  { value: '💎', label: 'Diamante' },
  { value: '🔥', label: 'Fuego VIP' },
  { value: '🏆', label: 'Trofeo' },
  { value: '🎯', label: 'Precisión' },
  { value: '💐', label: 'Ramo Floral' },
  { value: '✨', label: 'Destello' },
  { value: '🦁', label: 'León Heráldico' },
  { value: '🦅', label: 'Águila Dorada' },
  { value: '🌹', label: 'Rosa Terciopelo' },
  { value: '⚡', label: 'Impulso Máximo' },
  { value: '🎖️', label: 'Medalla de Honor' },
  { value: '🚀', label: 'Cohete' },
  { value: '💫', label: 'Estela Estelar' },
  { value: '🌿', label: 'Laurel' },
  { value: '🏅', label: 'Medallón' },
  { value: '🤝', label: 'Alianza' },
  { value: '☀️', label: 'Sol Radiante' },
  { value: '🦋', label: 'Mariposa Real' },
  { value: '🎉', label: 'Celebración' },
  { value: '💼', label: 'Portafolio' },
  { value: '❤️', label: 'Corazón Rubí' },
  { value: '🫶', label: 'Corazón Unido' },
] as const;

function getSvgProps(size?: number, className?: string) {
  if (typeof size === 'number') {
    return {
      width: size,
      height: size,
      className: className ? `inline-block shrink-0 ${className}` : 'inline-block shrink-0',
    };
  }
  return {
    className: className ? `inline-block shrink-0 ${className}` : 'inline-block h-4 w-4 shrink-0',
  };
}

/**
 * Sculpted ruby-amber-gold flame (replaces 🔥).
 */
export const FireVipIcon: React.FC<RoyalUiIconProps> = ({ className, size }) => {
  const uid = useId().replace(/:/g, '');
  const svgProps = getSvgProps(size, className);

  return (
    <svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" {...svgProps}>
      <defs>
        <linearGradient id={`${uid}-outer`} x1="16" y1="2.5" x2="16" y2="29.5" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FDE047" />
          <stop offset="32%" stopColor="#F97316" />
          <stop offset="72%" stopColor="#DC2626" />
          <stop offset="100%" stopColor="#881337" />
        </linearGradient>
        <linearGradient id={`${uid}-inner`} x1="16" y1="11" x2="16" y2="28" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFBEB" />
          <stop offset="40%" stopColor="#FDE047" />
          <stop offset="100%" stopColor="#EA580C" />
        </linearGradient>
        <radialGradient id={`${uid}-core`} cx="50%" cy="62%" r="48%">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="55%" stopColor="#FEF08A" />
          <stop offset="100%" stopColor="#F59E0B" stopOpacity="0" />
        </radialGradient>
      </defs>

      <path
        d="M17.2 2.8C17.8 7.5 14.3 9.7 13.4 13.1C11.9 11.7 11.4 9.7 11.6 7.9C7.8 10.6 5.5 14.9 5.5 19.3C5.5 25.1 10.1 29.4 16 29.4C21.9 29.4 26.5 25.1 26.5 19.2C26.5 13.1 22.8 6.9 17.2 2.8Z"
        fill={`url(#${uid}-outer)`}
        stroke="#7F1D1D"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
      <path
        d="M16.4 11.2C16.7 14.2 14.7 16 14 18C13.1 17.1 12.8 15.8 12.9 14.6C10.8 16.4 9.6 18.8 9.6 21.3C9.6 24.9 12.5 27.6 16 27.6C19.6 27.6 22.4 24.9 22.4 21.2C22.4 17.4 20.1 13.7 16.4 11.2Z"
        fill={`url(#${uid}-inner)`}
      />
      <ellipse cx="16" cy="23.2" rx="3.4" ry="4.1" fill={`url(#${uid}-core)`} />
      <path
        d="M19.8 10.5C21.6 13.2 22.7 16.1 22.7 19"
        stroke="#FEF08A"
        strokeWidth="1.1"
        strokeLinecap="round"
        strokeOpacity="0.68"
      />
    </svg>
  );
};

/**
 * Gilded championship chalice with star highlight (replaces 🏆).
 */
export const TrophyWinnerIcon: React.FC<RoyalUiIconProps> = ({ className, size }) => {
  const uid = useId().replace(/:/g, '');
  const svgProps = getSvgProps(size, className);

  return (
    <svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" {...svgProps}>
      <defs>
        <linearGradient id={`${uid}-cup`} x1="8" y1="5" x2="24" y2="21" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFBEB" />
          <stop offset="28%" stopColor="#FDE047" />
          <stop offset="65%" stopColor="#D97706" />
          <stop offset="100%" stopColor="#92400E" />
        </linearGradient>
        <linearGradient id={`${uid}-rim`} x1="7" y1="5" x2="25" y2="5" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#B45309" />
          <stop offset="35%" stopColor="#FEF08A" />
          <stop offset="68%" stopColor="#E5AE4E" />
          <stop offset="100%" stopColor="#92400E" />
        </linearGradient>
        <linearGradient id={`${uid}-base`} x1="9" y1="24" x2="23" y2="29" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#78350F" />
          <stop offset="50%" stopColor="#451A03" />
          <stop offset="100%" stopColor="#1C0A03" />
        </linearGradient>
      </defs>

      {/* Ornate handles */}
      <path
        d="M9.5 7.5H5.8C4.4 7.5 3.6 8.8 4 10.3C4.8 13.4 6.9 15.6 10.4 16"
        stroke="#C88A2B"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <path
        d="M9 7.6H6C5.1 7.6 4.7 8.4 4.9 9.5"
        stroke="#FEF08A"
        strokeWidth="0.9"
        strokeLinecap="round"
      />
      <path
        d="M22.5 7.5H26.2C27.6 7.5 28.4 8.8 28 10.3C27.2 13.4 25.1 15.6 21.6 16"
        stroke="#C88A2B"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <path
        d="M23 7.6H26C26.9 7.6 27.3 8.4 27.1 9.5"
        stroke="#FEF08A"
        strokeWidth="0.9"
        strokeLinecap="round"
      />

      {/* Stem */}
      <path
        d="M14 19.2H18V23.8H14V19.2Z"
        fill={`url(#${uid}-cup)`}
        stroke="#78350F"
        strokeWidth="1"
      />
      <rect x="12.2" y="22.8" width="7.6" height="2" rx="1" fill={`url(#${uid}-rim)`} stroke="#78350F" strokeWidth="0.9" />

      {/* Pedestal base */}
      <path
        d="M9.8 25.4C9.8 24.8 10.3 24.4 10.9 24.4H21.1C21.7 24.4 22.2 24.8 22.2 25.4L23.2 28.2C23.4 28.7 23 29.2 22.4 29.2H9.6C9 29.2 8.6 28.7 8.8 28.2L9.8 25.4Z"
        fill={`url(#${uid}-base)`}
        stroke="#B45309"
        strokeWidth="1.05"
      />
      <rect x="13" y="26.2" width="6" height="1.4" rx="0.7" fill="#FDE68A" />

      {/* Main Chalice Bowl */}
      <path
        d="M8.5 5.4H23.5V11.2C23.5 16.2 20.2 20 16 20C11.8 20 8.5 16.2 8.5 11.2V5.4Z"
        fill={`url(#${uid}-cup)`}
        stroke="#78350F"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
      {/* Top Rim Collar */}
      <rect x="7.4" y="4.1" width="17.2" height="2.6" rx="1.3" fill={`url(#${uid}-rim)`} stroke="#78350F" strokeWidth="1" />

      {/* Specular gleam & sculpted star highlight */}
      <path d="M11.1 8.2V12.8C11.1 14.3 11.8 15.6 12.8 16.6" stroke="#FFFFFF" strokeWidth="1.4" strokeLinecap="round" strokeOpacity="0.7" />
      <path
        d="M16 9.1L16.9 11.1L19.1 11.4L17.5 12.9L17.9 15.1L16 14L14.1 15.1L14.5 12.9L12.9 11.4L15.1 11.1L16 9.1Z"
        fill="#FFFBEB"
        stroke="#92400E"
        strokeWidth="0.65"
        strokeLinejoin="round"
      />
    </svg>
  );
};

/**
 * Royal crimson & gold event pavilion / gala marquee (replaces 🎪).
 */
export const EventTentIcon: React.FC<RoyalUiIconProps> = ({ className, size }) => {
  const uid = useId().replace(/:/g, '');
  const svgProps = getSvgProps(size, className);

  return (
    <svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" {...svgProps}>
      <defs>
        <linearGradient id={`${uid}-ruby`} x1="6" y1="8" x2="26" y2="27" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FB7185" />
          <stop offset="38%" stopColor="#BE123C" />
          <stop offset="100%" stopColor="#881337" />
        </linearGradient>
        <linearGradient id={`${uid}-gold`} x1="6" y1="7" x2="26" y2="28" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFBEB" />
          <stop offset="40%" stopColor="#FDE047" />
          <stop offset="100%" stopColor="#B45309" />
        </linearGradient>
        <linearGradient id={`${uid}-entry`} x1="16" y1="18" x2="16" y2="28.5" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#29120A" />
          <stop offset="100%" stopColor="#120703" />
        </linearGradient>
      </defs>

      {/* Pennant flag */}
      <path d="M16 3V8.2" stroke="#B45309" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M16.4 3.4L22.2 5.1L16.4 6.9V3.4Z" fill={`url(#${uid}-gold)`} stroke="#78350F" strokeWidth="0.85" strokeLinejoin="round" />

      {/* Pavilion Body */}
      <path
        d="M6.4 15.8H25.6L27.4 27.6C27.5 28.2 27 28.8 26.3 28.8H5.7C5 28.8 4.5 28.2 4.6 27.6L6.4 15.8Z"
        fill="#FFFDF5"
        stroke="#78350F"
        strokeWidth="1.15"
      />
      {/* Vertical gala stripes */}
      <path d="M6.4 15.8H10.5L9.4 28.8H5.6L6.4 15.8Z" fill={`url(#${uid}-ruby)`} />
      <path d="M21.5 15.8H25.6L26.4 28.8H22.6L21.5 15.8Z" fill={`url(#${uid}-ruby)`} />

      {/* Grand Arched Entrance */}
      <path
        d="M11.6 28.8V22.4C11.6 19.6 13.6 17.6 16 17.6C18.4 17.6 20.4 19.6 20.4 22.4V28.8H11.6Z"
        fill={`url(#${uid}-entry)`}
        stroke="#C88A2B"
        strokeWidth="1.1"
      />
      {/* Golden curtain tiebacks */}
      <path d="M12.2 24.2C13.6 22.4 14.3 20.4 14.6 18.2" stroke="#FDE68A" strokeWidth="1.1" strokeLinecap="round" />
      <path d="M19.8 24.2C18.4 22.4 17.7 20.4 17.4 18.2" stroke="#FDE68A" strokeWidth="1.1" strokeLinecap="round" />

      {/* Domed Canopy Roof */}
      <path
        d="M16 7.5C11.5 10.6 7.6 13.1 4.2 14.8C3.8 15 3.9 16.4 4.8 16.4H27.2C28.1 16.4 28.2 15 27.8 14.8C24.4 13.1 20.5 10.6 16 7.5Z"
        fill={`url(#${uid}-ruby)`}
        stroke="#7F1D1D"
        strokeWidth="1.15"
        strokeLinejoin="round"
      />
      {/* Champagne & Gold Canopy Panels */}
      <path d="M16 7.8L11.2 16.2H16V7.8Z" fill={`url(#${uid}-gold)`} fillOpacity="0.92" />
      <path d="M16 7.8L20.8 16.2H16V7.8Z" fill="#FFF7ED" fillOpacity="0.88" />
      {/* Scalloped gold valance trim */}
      <path
        d="M4.8 16.2H27.2"
        stroke="#FEF08A"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      {/* Finial orb */}
      <circle cx="16" cy="7.4" r="1.5" fill={`url(#${uid}-gold)`} stroke="#78350F" strokeWidth="0.8" />
    </svg>
  );
};

/**
 * Faceted champagne-gold four-point star with micro-sparks (replaces ✨).
 */
export const SparkleStarIcon: React.FC<RoyalUiIconProps> = ({ className, size }) => {
  const uid = useId().replace(/:/g, '');
  const svgProps = getSvgProps(size, className);

  return (
    <svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" {...svgProps}>
      <defs>
        <linearGradient id={`${uid}-main`} x1="5" y1="4" x2="24" y2="27" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFBEB" />
          <stop offset="35%" stopColor="#FDE047" />
          <stop offset="72%" stopColor="#E5AE4E" />
          <stop offset="100%" stopColor="#B45309" />
        </linearGradient>
        <linearGradient id={`${uid}-facet`} x1="14" y1="4" x2="14" y2="27" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.92" />
          <stop offset="100%" stopColor="#FDE68A" stopOpacity="0.2" />
        </linearGradient>
      </defs>

      {/* Primary faceted 4-point star */}
      <path
        d="M14.2 3.2L16.9 12.1L25.8 14.8L16.9 17.5L14.2 26.4L11.5 17.5L2.6 14.8L11.5 12.1L14.2 3.2Z"
        fill={`url(#${uid}-main)`}
        stroke="#92400E"
        strokeWidth="1.15"
        strokeLinejoin="round"
      />
      {/* Top-left bright facet */}
      <path
        d="M14.2 4.5L14.2 14.8L4.2 14.8L11.9 12.5L14.2 4.5Z"
        fill={`url(#${uid}-facet)`}
      />

      {/* Upper-right secondary spark */}
      <path
        d="M25 4.2L26 7.2L29 8.2L26 9.2L25 12.2L24 9.2L21 8.2L24 7.2L25 4.2Z"
        fill="#FEF08A"
        stroke="#B45309"
        strokeWidth="0.9"
        strokeLinejoin="round"
      />

      {/* Lower-right micro spark */}
      <path
        d="M24.2 21.4L25 23.8L27.4 24.6L25 25.4L24.2 27.8L23.4 25.4L21 24.6L23.4 23.8L24.2 21.4Z"
        fill="#FDE047"
        stroke="#92400E"
        strokeWidth="0.85"
        strokeLinejoin="round"
      />
    </svg>
  );
};

/**
 * Lush emerald botanical sprout (replaces 🌱).
 */
export const SeedlingPotentialIcon: React.FC<RoyalUiIconProps> = ({ className, size }) => {
  const uid = useId().replace(/:/g, '');
  const svgProps = getSvgProps(size, className);

  return (
    <svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" {...svgProps}>
      <defs>
        <linearGradient id={`${uid}-leafL`} x1="4" y1="8" x2="16" y2="19" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#A7F3D0" />
          <stop offset="45%" stopColor="#10B981" />
          <stop offset="100%" stopColor="#047857" />
        </linearGradient>
        <linearGradient id={`${uid}-leafR`} x1="16" y1="6" x2="28" y2="19" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#6EE7B7" />
          <stop offset="50%" stopColor="#059669" />
          <stop offset="100%" stopColor="#065F46" />
        </linearGradient>
        <linearGradient id={`${uid}-soil`} x1="8" y1="25" x2="24" y2="29" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#D97706" />
          <stop offset="50%" stopColor="#92400E" />
          <stop offset="100%" stopColor="#451A03" />
        </linearGradient>
      </defs>

      {/* Rich golden-bronze soil mound */}
      <path
        d="M8.5 27.8C9.8 25.2 12.6 24 16 24C19.4 24 22.2 25.2 23.5 27.8C23.8 28.4 23.3 29 22.6 29H9.4C8.7 29 8.2 28.4 8.5 27.8Z"
        fill={`url(#${uid}-soil)`}
        stroke="#78350F"
        strokeWidth="1"
      />
      <path d="M12.2 26.1C13.6 25.5 15.2 25.3 17.5 25.5" stroke="#FDE68A" strokeWidth="0.9" strokeLinecap="round" strokeOpacity="0.65" />

      {/* Central arched stem */}
      <path
        d="M16 25.2V14.2"
        stroke="#047857"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <path
        d="M15.6 24.2V15.2"
        stroke="#A7F3D0"
        strokeWidth="0.9"
        strokeLinecap="round"
        strokeOpacity="0.7"
      />

      {/* Left sculpted leaf */}
      <path
        d="M15.6 16.8C9.4 17 4.8 13.6 4.4 8.2C9.8 7.6 14.9 10.6 15.6 16.8Z"
        fill={`url(#${uid}-leafL)`}
        stroke="#064E3B"
        strokeWidth="1.15"
        strokeLinejoin="round"
      />
      <path d="M7.5 10.6C10.1 11.7 12.7 13.6 14.8 16.2" stroke="#D1FAE5" strokeWidth="1.1" strokeLinecap="round" />

      {/* Right sculpted leaf (slightly higher for natural growth) */}
      <path
        d="M16.2 15.2C16.8 9 21.8 5.2 27.6 5.8C27.2 11.8 22.4 15.4 16.2 15.2Z"
        fill={`url(#${uid}-leafR)`}
        stroke="#064E3B"
        strokeWidth="1.15"
        strokeLinejoin="round"
      />
      <path d="M24.6 8.3C21.8 9.6 19.2 11.7 16.8 14.6" stroke="#D1FAE5" strokeWidth="1.1" strokeLinecap="round" />

      {/* Morning dew highlight */}
      <circle cx="22.8" cy="7.9" r="0.9" fill="#FFFBEB" />
    </svg>
  );
};

/**
 * Faceted metallic golden lightning bolt (replaces ⚡).
 */
export const BoltMaxIcon: React.FC<RoyalUiIconProps> = ({ className, size }) => {
  const uid = useId().replace(/:/g, '');
  const svgProps = getSvgProps(size, className);

  return (
    <svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" {...svgProps}>
      <defs>
        <linearGradient id={`${uid}-bolt`} x1="8" y1="3" x2="24" y2="29" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFBEB" />
          <stop offset="30%" stopColor="#FDE047" />
          <stop offset="68%" stopColor="#E5AE4E" />
          <stop offset="100%" stopColor="#B45309" />
        </linearGradient>
        <linearGradient id={`${uid}-shine`} x1="12" y1="4" x2="18" y2="17" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.95" />
          <stop offset="100%" stopColor="#FEF08A" stopOpacity="0.1" />
        </linearGradient>
      </defs>

      <path
        d="M18.6 2.6L6.8 16.8H15.2L12.6 29.4L25.2 14.4H16.8L18.6 2.6Z"
        fill={`url(#${uid}-bolt)`}
        stroke="#78350F"
        strokeWidth="1.25"
        strokeLinejoin="round"
      />
      {/* Sculpted bevel facet */}
      <path
        d="M17.5 4.8L8.6 15.8H16L17.5 4.8Z"
        fill={`url(#${uid}-shine)`}
      />
      <path
        d="M15.8 17.5L14.2 25.8L22.8 15.5H16.5"
        stroke="#FFFBEB"
        strokeWidth="0.9"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeOpacity="0.65"
      />
    </svg>
  );
};

/**
 * Crisp emerald/gold verified checkmark seal (replaces ✓).
 */
export const CheckSealIcon: React.FC<RoyalUiIconProps> = ({ className, size }) => {
  const uid = useId().replace(/:/g, '');
  const svgProps = getSvgProps(size, className);

  return (
    <svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" {...svgProps}>
      <defs>
        <linearGradient id={`${uid}-gold`} x1="4" y1="4" x2="28" y2="28" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FEF08A" />
          <stop offset="48%" stopColor="#E5AE4E" />
          <stop offset="100%" stopColor="#92400E" />
        </linearGradient>
        <radialGradient id={`${uid}-em`} cx="38%" cy="32%" r="70%">
          <stop offset="0%" stopColor="#34D399" />
          <stop offset="55%" stopColor="#059669" />
          <stop offset="100%" stopColor="#065F46" />
        </radialGradient>
      </defs>

      {/* Gold outer medallion ring */}
      <circle
        cx="16"
        cy="16"
        r="13"
        fill={`url(#${uid}-gold)`}
        stroke="#78350F"
        strokeWidth="1.15"
      />
      {/* Emerald inner jewel disc */}
      <circle
        cx="16"
        cy="16"
        r="10.2"
        fill={`url(#${uid}-em)`}
        stroke="#FEF08A"
        strokeWidth="0.85"
      />
      {/* Crisp ivory-champagne checkmark */}
      <path
        d="M11 16.4L14.4 19.8L21.4 12.4"
        stroke="#FFFBEB"
        strokeWidth="2.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
};

/* ============================================================================
 * AMBASSADOR EMBLEM SCULPTED ICONS (24 distinct luxury emblems)
 * ============================================================================ */

const StarBurstEmblem: React.FC<RoyalUiIconProps> = ({ className, size }) => {
  const uid = useId().replace(/:/g, '');
  const svgProps = getSvgProps(size, className);
  return (
    <svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" {...svgProps}>
      <defs>
        <linearGradient id={`${uid}-g`} x1="6" y1="4" x2="26" y2="28" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFBEB" />
          <stop offset="32%" stopColor="#FDE047" />
          <stop offset="72%" stopColor="#E5AE4E" />
          <stop offset="100%" stopColor="#92400E" />
        </linearGradient>
      </defs>
      {/* Subtle radiant rays */}
      <path
        d="M16 1.8V4.2M16 27.8V30.2M2.8 11.4L5 12.2M27 12.2L29.2 11.4M6.4 25.8L8.2 24.2M25.6 25.8L23.8 24.2"
        stroke="#FDE68A"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
      {/* Faceted 5-point royal star */}
      <path
        d="M16 4.6L19.4 11.7L27.2 12.7L21.5 18.1L22.9 25.9L16 22.2L9.1 25.9L10.5 18.1L4.8 12.7L12.6 11.7L16 4.6Z"
        fill={`url(#${uid}-g)`}
        stroke="#78350F"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
      <path d="M16 6.2L16 16.5L6.8 13.3L13.1 12.4L16 6.2Z" fill="#FFFFFF" fillOpacity="0.45" />
      <circle cx="16" cy="15.8" r="1.8" fill="#FFFBEB" />
    </svg>
  );
};

const RoyalCrownEmblem: React.FC<RoyalUiIconProps> = ({ className, size }) => {
  const uid = useId().replace(/:/g, '');
  const svgProps = getSvgProps(size, className);
  return (
    <svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" {...svgProps}>
      <defs>
        <linearGradient id={`${uid}-gold`} x1="4" y1="8" x2="28" y2="25" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFBEB" />
          <stop offset="32%" stopColor="#FDE047" />
          <stop offset="70%" stopColor="#D97706" />
          <stop offset="100%" stopColor="#78350F" />
        </linearGradient>
        <linearGradient id={`${uid}-ruby`} x1="14" y1="15" x2="18" y2="21" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FDA4AF" />
          <stop offset="50%" stopColor="#E11D48" />
          <stop offset="100%" stopColor="#881337" />
        </linearGradient>
      </defs>
      <path
        d="M5.2 22.8L3.8 10.6L10.6 15.6L16 7.4L21.4 15.6L28.2 10.6L26.8 22.8H5.2Z"
        fill={`url(#${uid}-gold)`}
        stroke="#78350F"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
      {/* Base velvet & gold band */}
      <rect x="5" y="22.4" width="22" height="4.2" rx="1.6" fill="#7F1D1D" stroke="#B45309" strokeWidth="1.15" />
      <path d="M7.2 24.5H24.8" stroke="#FDE68A" strokeWidth="1" strokeLinecap="round" strokeDasharray="2 2.5" />
      {/* Crown tip orbs */}
      <circle cx="3.8" cy="9.8" r="1.7" fill="#FEF08A" stroke="#78350F" strokeWidth="0.9" />
      <circle cx="16" cy="6.6" r="2.1" fill="#FFFBEB" stroke="#92400E" strokeWidth="1" />
      <circle cx="28.2" cy="9.8" r="1.7" fill="#FEF08A" stroke="#78350F" strokeWidth="0.9" />
      {/* Center ruby jewel + side emerald/sapphire accents */}
      <path d="M16 14.5L18.2 17.6L16 20.6L13.8 17.6L16 14.5Z" fill={`url(#${uid}-ruby)`} stroke="#FFFBEB" strokeWidth="0.7" />
      <circle cx="10.2" cy="18.6" r="1.25" fill="#10B981" stroke="#FFFBEB" strokeWidth="0.55" />
      <circle cx="21.8" cy="18.6" r="1.25" fill="#38BDF8" stroke="#FFFBEB" strokeWidth="0.55" />
    </svg>
  );
};

const DiamondEmblem: React.FC<RoyalUiIconProps> = ({ className, size }) => {
  const uid = useId().replace(/:/g, '');
  const svgProps = getSvgProps(size, className);
  return (
    <svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" {...svgProps}>
      <defs>
        <linearGradient id={`${uid}-gem`} x1="5" y1="6" x2="27" y2="28" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#F0F9FF" />
          <stop offset="35%" stopColor="#7DD3FC" />
          <stop offset="72%" stopColor="#0284C7" />
          <stop offset="100%" stopColor="#1E3A8A" />
        </linearGradient>
      </defs>
      <path
        d="M8.5 5.6H23.5L28.6 12.6L16 27.6L3.4 12.6L8.5 5.6Z"
        fill={`url(#${uid}-gem)`}
        stroke="#1E3A8A"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
      {/* Crown & pavilion facets */}
      <path d="M8.5 5.6L11.5 12.6L16 5.6L20.5 12.6L23.5 5.6" fill="#FFFFFF" fillOpacity="0.48" />
      <path d="M3.8 12.6H28.2M11.5 12.6L16 27.2L20.5 12.6M11.5 12.6L16 5.6L20.5 12.6" stroke="#E0F2FE" strokeWidth="1" strokeLinejoin="round" />
      <path d="M11.5 12.6H20.5L16 27.2L11.5 12.6Z" fill="#BAE6FD" fillOpacity="0.34" />
      {/* Crisp glint */}
      <path d="M24.8 4L25.6 6.2L27.8 7L25.6 7.8L24.8 10L24 7.8L21.8 7L24 6.2L24.8 4Z" fill="#FFFBEB" />
    </svg>
  );
};

const PrecisionTargetEmblem: React.FC<RoyalUiIconProps> = ({ className, size }) => {
  const uid = useId().replace(/:/g, '');
  const svgProps = getSvgProps(size, className);
  return (
    <svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" {...svgProps}>
      <defs>
        <linearGradient id={`${uid}-ruby`} x1="4" y1="6" x2="26" y2="28" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FB7185" />
          <stop offset="55%" stopColor="#DC2626" />
          <stop offset="100%" stopColor="#881337" />
        </linearGradient>
        <linearGradient id={`${uid}-gold`} x1="16" y1="4" x2="29" y2="16" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FEF08A" />
          <stop offset="100%" stopColor="#B45309" />
        </linearGradient>
      </defs>
      <circle cx="15" cy="17" r="11.5" fill={`url(#${uid}-ruby)`} stroke="#7F1D1D" strokeWidth="1.15" />
      <circle cx="15" cy="17" r="8.2" fill="#FFFDF7" stroke="#E5AE4E" strokeWidth="0.9" />
      <circle cx="15" cy="17" r="5" fill={`url(#${uid}-ruby)`} />
      <circle cx="15" cy="17" r="2.2" fill="#FEF08A" stroke="#92400E" strokeWidth="0.7" />
      {/* Golden precision arrow */}
      <path d="M15.6 16.4L26.2 5.8" stroke="#78350F" strokeWidth="2.6" strokeLinecap="round" />
      <path d="M15.6 16.4L26.2 5.8" stroke={`url(#${uid}-gold)`} strokeWidth="1.5" strokeLinecap="round" />
      <path d="M23.2 4.4L26.8 5.2L27.6 8.8L24.8 9.2L23.8 7.2L22.8 4.4Z" fill={`url(#${uid}-gold)`} stroke="#78350F" strokeWidth="0.85" strokeLinejoin="round" />
    </svg>
  );
};

const BouquetEmblem: React.FC<RoyalUiIconProps> = ({ className, size }) => {
  const uid = useId().replace(/:/g, '');
  const svgProps = getSvgProps(size, className);
  return (
    <svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" {...svgProps}>
      <defs>
        <linearGradient id={`${uid}-wrap`} x1="10" y1="16" x2="22" y2="29" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FEF08A" />
          <stop offset="55%" stopColor="#E5AE4E" />
          <stop offset="100%" stopColor="#92400E" />
        </linearGradient>
        <linearGradient id={`${uid}-rose`} x1="8" y1="5" x2="24" y2="17" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FDA4AF" />
          <stop offset="50%" stopColor="#E11D48" />
          <stop offset="100%" stopColor="#881337" />
        </linearGradient>
      </defs>
      {/* Emerald leaves behind blooms */}
      <path d="M7 14.5C4.5 11.2 5.4 7.6 8.6 7.4C10.5 9.2 10.6 12.6 8.6 15.2" fill="#10B981" stroke="#065F46" strokeWidth="1" />
      <path d="M25 14.5C27.5 11.2 26.6 7.6 23.4 7.4C21.5 9.2 21.4 12.6 23.4 15.2" fill="#059669" stroke="#065F46" strokeWidth="1" />
      <path d="M16 4.4C18 6.5 18.2 9.4 16 11.5C13.8 9.4 14 6.5 16 4.4Z" fill="#34D399" stroke="#065F46" strokeWidth="0.9" />
      {/* Three luxury blooms */}
      <circle cx="11.2" cy="12.6" r="4.1" fill={`url(#${uid}-rose)`} stroke="#7F1D1D" strokeWidth="0.95" />
      <circle cx="20.8" cy="12.6" r="4.1" fill="#FBBF24" stroke="#92400E" strokeWidth="0.95" />
      <circle cx="16" cy="9.8" r="4.5" fill={`url(#${uid}-rose)`} stroke="#7F1D1D" strokeWidth="1" />
      <path d="M14.5 9.6C14.8 8.6 16.4 8.2 17.2 9.2C17.8 10 17 11.2 15.8 11.1" stroke="#FFE4E6" strokeWidth="0.95" strokeLinecap="round" />
      <circle cx="20.8" cy="12.4" r="1.4" fill="#FFFBEB" />
      <circle cx="11.2" cy="12.4" r="1.3" fill="#FDA4AF" />
      {/* Gold satin wrap cone */}
      <path d="M8.8 16.2H23.2L17.4 28.4C16.8 29.4 15.2 29.4 14.6 28.4L8.8 16.2Z" fill={`url(#${uid}-wrap)`} stroke="#78350F" strokeWidth="1.15" strokeLinejoin="round" />
      {/* Crimson ribbon bow */}
      <path d="M12.2 21.4H19.8" stroke="#BE123C" strokeWidth="2.4" strokeLinecap="round" />
      <circle cx="16" cy="21.4" r="1.5" fill="#FEF08A" stroke="#7F1D1D" strokeWidth="0.7" />
    </svg>
  );
};

const HeraldicLionEmblem: React.FC<RoyalUiIconProps> = ({ className, size }) => {
  const uid = useId().replace(/:/g, '');
  const svgProps = getSvgProps(size, className);
  return (
    <svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" {...svgProps}>
      <defs>
        <radialGradient id={`${uid}-mane`} cx="45%" cy="35%" r="65%">
          <stop offset="0%" stopColor="#FDE047" />
          <stop offset="55%" stopColor="#C88A2B" />
          <stop offset="100%" stopColor="#78350F" />
        </radialGradient>
        <linearGradient id={`${uid}-face`} x1="16" y1="8" x2="16" y2="25" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFBEB" />
          <stop offset="45%" stopColor="#FDE68A" />
          <stop offset="100%" stopColor="#D97706" />
        </linearGradient>
      </defs>
      {/* Sculpted imperial sunburst mane */}
      <path
        d="M16 2.8L18.8 5.6L22.8 4.6L23.8 8.4L27.8 9.6L26.6 13.6L29.2 16.8L26.2 19.6L27 23.6L23 24.4L21.4 28.2L17.6 27L16 29.4L14.4 27L10.6 28.2L9 24.4L5 23.6L5.8 19.6L2.8 16.8L5.4 13.6L4.2 9.6L8.2 8.4L9.2 4.6L13.2 5.6L16 2.8Z"
        fill={`url(#${uid}-mane)`}
        stroke="#451A03"
        strokeWidth="1.1"
        strokeLinejoin="round"
      />
      {/* Regal face */}
      <path
        d="M10.2 11.4C10.2 9.6 12.6 8.4 16 8.4C19.4 8.4 21.8 9.6 21.8 11.4V17.4C21.8 21.2 19.1 24 16 24C12.9 24 10.2 21.2 10.2 17.4V11.4Z"
        fill={`url(#${uid}-face)`}
        stroke="#78350F"
        strokeWidth="1.05"
      />
      {/* Rounded royal ears */}
      <circle cx="10.4" cy="10.2" r="2" fill="#FDE68A" stroke="#78350F" strokeWidth="0.95" />
      <circle cx="21.6" cy="10.2" r="2" fill="#FDE68A" stroke="#78350F" strokeWidth="0.95" />
      {/* Determined brow & eyes */}
      <circle cx="13.2" cy="14.6" r="1.15" fill="#261207" />
      <circle cx="18.8" cy="14.6" r="1.15" fill="#261207" />
      <circle cx="13.5" cy="14.3" r="0.35" fill="#FFFBEB" />
      <circle cx="19.1" cy="14.3" r="0.35" fill="#FFFBEB" />
      {/* Nose & muzzle */}
      <path d="M14.3 17.2H17.7L16 19.2L14.3 17.2Z" fill="#78350F" />
      <path d="M16 19.2V21M13.6 20.6C14.3 21.5 15.3 21.5 16 20.8C16.7 21.5 17.7 21.5 18.4 20.6" stroke="#78350F" strokeWidth="1.1" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
};

const GoldenEagleEmblem: React.FC<RoyalUiIconProps> = ({ className, size }) => {
  const uid = useId().replace(/:/g, '');
  const svgProps = getSvgProps(size, className);
  return (
    <svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" {...svgProps}>
      <defs>
        <linearGradient id={`${uid}-wing`} x1="4" y1="7" x2="28" y2="25" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFBEB" />
          <stop offset="35%" stopColor="#FDE047" />
          <stop offset="72%" stopColor="#C88A2B" />
          <stop offset="100%" stopColor="#78350F" />
        </linearGradient>
      </defs>
      {/* Heraldic spread wings */}
      <path
        d="M16 12.2C12.2 8.8 7.5 6.8 3.2 7.2C4.2 10.6 5.8 13.4 8.2 15.2C6.4 15.6 5.2 16.4 4.4 17.4C7 19.2 10 19.8 12.6 19.4L11.2 26.8L16 24.4L20.8 26.8L19.4 19.4C22 19.8 25 19.2 27.6 17.4C26.8 16.4 25.6 15.6 23.8 15.2C26.2 13.4 27.8 10.6 28.8 7.2C24.5 6.8 19.8 8.8 16 12.2Z"
        fill={`url(#${uid}-wing)`}
        stroke="#78350F"
        strokeWidth="1.15"
        strokeLinejoin="round"
      />
      {/* Wing feather highlights */}
      <path d="M7.2 10.4L12.8 13.8M24.8 10.4L19.2 13.8" stroke="#FFFBEB" strokeWidth="1.1" strokeLinecap="round" strokeOpacity="0.8" />
      {/* Regal white-gold eagle head */}
      <path
        d="M13.6 11.4C13.6 8.2 14.8 5.6 16.6 5.2C18.2 4.8 19.4 5.8 20.6 7.4L18.4 8.2C18.6 9.8 18.2 11.6 18.2 13.2H13.8L13.6 11.4Z"
        fill="#FFFDF7"
        stroke="#78350F"
        strokeWidth="1.05"
        strokeLinejoin="round"
      />
      <circle cx="16.4" cy="7.4" r="0.85" fill="#1C0D06" />
      {/* Shield crest on chest */}
      <path d="M13.6 15.2H18.4V18.6C18.4 20.2 17.2 21.4 16 22C14.8 21.4 13.6 20.2 13.6 18.6V15.2Z" fill="#9F1239" stroke="#FEF08A" strokeWidth="0.9" />
    </svg>
  );
};

const VelvetRoseEmblem: React.FC<RoyalUiIconProps> = ({ className, size }) => {
  const uid = useId().replace(/:/g, '');
  const svgProps = getSvgProps(size, className);
  return (
    <svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" {...svgProps}>
      <defs>
        <radialGradient id={`${uid}-petals`} cx="40%" cy="32%" r="68%">
          <stop offset="0%" stopColor="#FDA4AF" />
          <stop offset="45%" stopColor="#E11D48" />
          <stop offset="100%" stopColor="#881337" />
        </radialGradient>
      </defs>
      {/* Stem & emerald leaves */}
      <path d="M16 17.5V28.6" stroke="#047857" strokeWidth="2.3" strokeLinecap="round" />
      <path d="M15.6 23.6C11.4 23.8 8.4 21.6 8.2 18.6C11.8 18.2 14.8 20.2 15.6 23.6Z" fill="#10B981" stroke="#064E3B" strokeWidth="1" />
      <path d="M16.4 22.4C20.6 22.6 23.6 20.4 23.8 17.4C20.2 17 17.2 19 16.4 22.4Z" fill="#059669" stroke="#064E3B" strokeWidth="1" />
      {/* Rose calyx */}
      <path d="M12.4 16.4L16 19.2L19.6 16.4" stroke="#059669" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      {/* Velvet rose bloom */}
      <path
        d="M16 4.2C20.8 4.2 24.4 7.6 24.4 11.8C24.4 16 20.6 18.8 16 18.8C11.4 18.8 7.6 16 7.6 11.8C7.6 7.6 11.2 4.2 16 4.2Z"
        fill={`url(#${uid}-petals)`}
        stroke="#7F1D1D"
        strokeWidth="1.15"
      />
      {/* Sculpted spiral inner petals */}
      <path
        d="M11.6 11.6C11.6 9 13.8 7.4 16.3 7.5C18.8 7.6 20.4 9.5 20.1 11.8C19.8 14 17.6 15.4 15.4 15C13.6 14.7 12.6 13.1 13.1 11.4C13.6 10 15.2 9.4 16.6 10.1C17.6 10.6 17.8 11.9 16.9 12.6C16.1 13.1 15.1 12.7 15 11.8"
        stroke="#FFE4E6"
        strokeWidth="1.2"
        strokeLinecap="round"
      />
    </svg>
  );
};

const HonorMedalEmblem: React.FC<RoyalUiIconProps> = ({ className, size }) => {
  const uid = useId().replace(/:/g, '');
  const svgProps = getSvgProps(size, className);
  return (
    <svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" {...svgProps}>
      <defs>
        <linearGradient id={`${uid}-gold`} x1="9" y1="12" x2="23" y2="29" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFBEB" />
          <stop offset="35%" stopColor="#FDE047" />
          <stop offset="72%" stopColor="#D97706" />
          <stop offset="100%" stopColor="#92400E" />
        </linearGradient>
      </defs>
      {/* Top gilded bar */}
      <rect x="8.5" y="3.2" width="15" height="2.8" rx="1.2" fill={`url(#${uid}-gold)`} stroke="#78350F" strokeWidth="0.95" />
      {/* Royal crimson & sapphire striped ribbon */}
      <path d="M10.2 6H21.8V13.8L16 16.4L10.2 13.8V6Z" fill="#BE123C" stroke="#7F1D1D" strokeWidth="1" strokeLinejoin="round" />
      <path d="M13.6 6H18.4V15.3L16 16.4L13.6 15.3V6Z" fill="#1D4ED8" />
      <path d="M15.4 6H16.6V16L16 16.4L15.4 16V6Z" fill="#FDE68A" />
      {/* Suspended gold star medallion */}
      <circle cx="16" cy="21.8" r="7.2" fill={`url(#${uid}-gold)`} stroke="#78350F" strokeWidth="1.15" />
      <circle cx="16" cy="21.8" r="5.3" stroke="#FFFBEB" strokeWidth="0.7" strokeOpacity="0.7" />
      <path
        d="M16 17.6L17.2 20.1L19.9 20.5L17.9 22.4L18.4 25.1L16 23.8L13.6 25.1L14.1 22.4L12.1 20.5L14.8 20.1L16 17.6Z"
        fill="#FFFBEB"
        stroke="#92400E"
        strokeWidth="0.65"
        strokeLinejoin="round"
      />
    </svg>
  );
};

const RocketEmblem: React.FC<RoyalUiIconProps> = ({ className, size }) => {
  const uid = useId().replace(/:/g, '');
  const svgProps = getSvgProps(size, className);
  return (
    <svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" {...svgProps}>
      <defs>
        <linearGradient id={`${uid}-hull`} x1="12" y1="6" x2="26" y2="20" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="55%" stopColor="#E2E8F0" />
          <stop offset="100%" stopColor="#94A3B8" />
        </linearGradient>
        <linearGradient id={`${uid}-flame`} x1="11" y1="21" x2="4" y2="28" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FEF08A" />
          <stop offset="50%" stopColor="#F97316" />
          <stop offset="100%" stopColor="#DC2626" />
        </linearGradient>
      </defs>
      {/* Thruster plume */}
      <path d="M9.4 19.2C6.4 20.4 4.8 23.4 4.2 27.6C8.4 27 11.4 25.4 12.6 22.4L9.4 19.2Z" fill={`url(#${uid}-flame)`} stroke="#9A3412" strokeWidth="0.95" strokeLinejoin="round" />
      <path d="M9.8 20.6C8.1 21.4 7.1 22.8 6.6 25.2C9 24.7 10.4 23.7 11.2 22L9.8 20.6Z" fill="#FFFBEB" />
      {/* Gold side fins */}
      <path d="M12.2 13.6L6.4 14.4L9.2 19.4L13.2 17.8L12.2 13.6Z" fill="#D97706" stroke="#78350F" strokeWidth="1" strokeLinejoin="round" />
      <path d="M18.4 19.8L17.6 25.6L12.6 22.8L14.2 18.8L18.4 19.8Z" fill="#B45309" stroke="#78350F" strokeWidth="1" strokeLinejoin="round" />
      {/* Sleek fuselage */}
      <path
        d="M27.2 4.8C21.8 4.8 16.2 7.8 11.8 12.8L9.6 18.8L13.2 22.4L19.2 20.2C24.2 15.8 27.2 10.2 27.2 4.8Z"
        fill={`url(#${uid}-hull)`}
        stroke="#334155"
        strokeWidth="1.15"
        strokeLinejoin="round"
      />
      {/* Ruby nose cone */}
      <path d="M27.2 4.8C24.6 4.8 22 5.6 19.6 7L25 12.4C26.4 10 27.2 7.4 27.2 4.8Z" fill="#BE123C" stroke="#7F1D1D" strokeWidth="0.95" />
      {/* Sapphire porthole with gold bezel */}
      <circle cx="18.6" cy="13.4" r="2.7" fill="#0284C7" stroke="#E5AE4E" strokeWidth="1.25" />
      <circle cx="17.8" cy="12.6" r="0.85" fill="#E0F2FE" />
    </svg>
  );
};

const CometSwirlEmblem: React.FC<RoyalUiIconProps> = ({ className, size }) => {
  const uid = useId().replace(/:/g, '');
  const svgProps = getSvgProps(size, className);
  return (
    <svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" {...svgProps}>
      <defs>
        <linearGradient id={`${uid}-arc`} x1="4" y1="22" x2="27" y2="8" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#E5AE4E" stopOpacity="0.15" />
          <stop offset="45%" stopColor="#FDE047" />
          <stop offset="100%" stopColor="#FFFBEB" />
        </linearGradient>
        <linearGradient id={`${uid}-star`} x1="15" y1="6" x2="27" y2="18" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFBEB" />
          <stop offset="45%" stopColor="#FDE047" />
          <stop offset="100%" stopColor="#B45309" />
        </linearGradient>
      </defs>
      {/* Sweeping stardust orbit arc */}
      <path
        d="M6.4 24.4C2.6 19.6 4.6 11.4 11.6 7.4C17.4 4.1 24.2 5.2 27.4 9.6"
        stroke={`url(#${uid}-arc)`}
        strokeWidth="3.2"
        strokeLinecap="round"
      />
      <path
        d="M25.4 22.8C20.2 27.6 11.6 28.4 6.6 24.4"
        stroke="#C88A2B"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeDasharray="3 2.5"
      />
      {/* Luminous comet star */}
      <path
        d="M21 7.2L22.8 11.2L27.2 11.8L23.9 14.8L24.8 19.2L21 17L17.2 19.2L18.1 14.8L14.8 11.8L19.2 11.2L21 7.2Z"
        fill={`url(#${uid}-star)`}
        stroke="#78350F"
        strokeWidth="1.1"
        strokeLinejoin="round"
      />
      <circle cx="9.2" cy="18.6" r="1.3" fill="#FEF08A" />
      <circle cx="12.8" cy="23.2" r="0.95" fill="#FDE68A" />
    </svg>
  );
};

const LaurelLeafEmblem: React.FC<RoyalUiIconProps> = ({ className, size }) => {
  const uid = useId().replace(/:/g, '');
  const svgProps = getSvgProps(size, className);
  return (
    <svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" {...svgProps}>
      <defs>
        <linearGradient id={`${uid}-leaf`} x1="5" y1="5" x2="27" y2="27" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#A7F3D0" />
          <stop offset="48%" stopColor="#10B981" />
          <stop offset="100%" stopColor="#047857" />
        </linearGradient>
      </defs>
      {/* Sweeping gilded stem */}
      <path d="M6.4 26.8C10.8 21.8 17.6 14.2 25.4 6.8" stroke="#B45309" strokeWidth="2.1" strokeLinecap="round" />
      {/* Paired sculpted laurel leaves */}
      <path d="M25.6 6.4C26.2 9.8 24.4 12.8 21 13.4C20.4 10 22.2 7 25.6 6.4Z" fill={`url(#${uid}-leaf)`} stroke="#064E3B" strokeWidth="1" />
      <path d="M18.4 13.2C14.8 12.6 12.4 9.8 12.8 6.4C16.2 6.8 18.6 9.6 18.4 13.2Z" fill={`url(#${uid}-leaf)`} stroke="#064E3B" strokeWidth="1" />
      <path d="M17.2 15.6C20.8 15.2 23.6 17.4 23.8 20.8C20.2 21.2 17.4 19 17.2 15.6Z" fill={`url(#${uid}-leaf)`} stroke="#064E3B" strokeWidth="1" />
      <path d="M13.8 18.4C10.2 18 7.6 15.4 8 12C11.4 12.4 14 15 13.8 18.4Z" fill={`url(#${uid}-leaf)`} stroke="#064E3B" strokeWidth="1" />
      <path d="M12.6 20.8C16.2 20.4 18.8 22.6 19 26C15.4 26.4 12.8 24.2 12.6 20.8Z" fill={`url(#${uid}-leaf)`} stroke="#064E3B" strokeWidth="1" />
      {/* Gold berry accent */}
      <circle cx="15.8" cy="14.2" r="1.4" fill="#FEF08A" stroke="#92400E" strokeWidth="0.7" />
    </svg>
  );
};

const RibbonMedallionEmblem: React.FC<RoyalUiIconProps> = ({ className, size }) => {
  const uid = useId().replace(/:/g, '');
  const svgProps = getSvgProps(size, className);
  return (
    <svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" {...svgProps}>
      <defs>
        <linearGradient id={`${uid}-coin`} x1="8" y1="12" x2="24" y2="29" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFBEB" />
          <stop offset="32%" stopColor="#FDE047" />
          <stop offset="70%" stopColor="#E5AE4E" />
          <stop offset="100%" stopColor="#92400E" />
        </linearGradient>
      </defs>
      {/* V-neck royal ribbons */}
      <path d="M6.8 3.6H12.4L16.2 13.6H12L6.8 3.6Z" fill="#BE123C" stroke="#7F1D1D" strokeWidth="1" strokeLinejoin="round" />
      <path d="M25.2 3.6H19.6L15.8 13.6H20L25.2 3.6Z" fill="#1D4ED8" stroke="#1E3A8A" strokeWidth="1" strokeLinejoin="round" />
      {/* Sculpted gold victory medallion */}
      <circle cx="16" cy="20.6" r="8.2" fill={`url(#${uid}-coin)`} stroke="#78350F" strokeWidth="1.2" />
      <circle cx="16" cy="20.6" r="6" fill="none" stroke="#FFFBEB" strokeWidth="0.9" strokeDasharray="1.8 1.8" />
      {/* Embossed #1 royal star crest */}
      <path
        d="M16 16.4L17.3 19L20.1 19.4L18 21.4L18.5 24.2L16 22.9L13.5 24.2L14 21.4L11.9 19.4L14.7 19L16 16.4Z"
        fill="#FFFBEB"
        stroke="#92400E"
        strokeWidth="0.7"
        strokeLinejoin="round"
      />
    </svg>
  );
};

const GoldenHandshakeEmblem: React.FC<RoyalUiIconProps> = ({ className, size }) => {
  const uid = useId().replace(/:/g, '');
  const svgProps = getSvgProps(size, className);
  return (
    <svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" {...svgProps}>
      <defs>
        <linearGradient id={`${uid}-left`} x1="4" y1="10" x2="22" y2="24" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FEF08A" />
          <stop offset="55%" stopColor="#E5AE4E" />
          <stop offset="100%" stopColor="#B45309" />
        </linearGradient>
        <linearGradient id={`${uid}-right`} x1="12" y1="10" x2="28" y2="24" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FDE68A" />
          <stop offset="55%" stopColor="#C88A2B" />
          <stop offset="100%" stopColor="#78350F" />
        </linearGradient>
      </defs>
      {/* Left executive cuff */}
      <path d="M2.6 12.2L6.8 9.2L10.4 14.4L6.2 17.4L2.6 12.2Z" fill="#1E293B" stroke="#E5AE4E" strokeWidth="0.9" strokeLinejoin="round" />
      {/* Right executive cuff */}
      <path d="M29.4 12.2L25.2 9.2L21.6 14.4L25.8 17.4L29.4 12.2Z" fill="#7F1D1D" stroke="#FDE68A" strokeWidth="0.9" strokeLinejoin="round" />
      {/* Left hand palm */}
      <path
        d="M7.6 11.4L12.6 9.8C13.8 9.4 15.1 9.8 16 10.6L22.2 16.4C23.1 17.2 23 18.6 22.1 19.3C21.3 20 20.1 19.9 19.3 19.2L17.4 17.6"
        fill={`url(#${uid}-left)`}
        stroke="#78350F"
        strokeWidth="1.15"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Interlocking right hand & fingers */}
      <path
        d="M24.4 11.6L19.4 10C18 9.5 16.4 9.9 15.2 10.9L12.2 13.4C11.4 14.1 11.6 15.4 12.6 15.7C13.6 16 14.6 15.6 15.4 14.9L16.6 13.8L21.6 18.2C22.4 19 22.2 20.3 21.3 20.9C20.4 21.5 19.2 21.4 18.4 20.7L17.2 21.9C16.3 22.8 14.9 22.8 14 22L12.8 23C11.9 23.7 10.5 23.5 9.8 22.6L6.8 16.6"
        fill={`url(#${uid}-right)`}
        stroke="#451A03"
        strokeWidth="1.15"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Clasped finger highlights */}
      <path d="M12.2 20.4L13.8 18.8M14.6 21.4L16.2 19.8M17 20.8L18.4 19.4" stroke="#FFFBEB" strokeWidth="1.1" strokeLinecap="round" />
    </svg>
  );
};

const RadiantSunEmblem: React.FC<RoyalUiIconProps> = ({ className, size }) => {
  const uid = useId().replace(/:/g, '');
  const svgProps = getSvgProps(size, className);
  return (
    <svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" {...svgProps}>
      <defs>
        <radialGradient id={`${uid}-sun`} cx="40%" cy="35%" r="65%">
          <stop offset="0%" stopColor="#FFFBEB" />
          <stop offset="42%" stopColor="#FDE047" />
          <stop offset="82%" stopColor="#F59E0B" />
          <stop offset="100%" stopColor="#B45309" />
        </radialGradient>
      </defs>
      {/* Alternating long & short golden solar rays */}
      <path
        d="M16 2.2V6.2M16 25.8V29.8M2.2 16H6.2M25.8 16H29.8M6.2 6.2L9.1 9.1M22.9 22.9L25.8 25.8M25.8 6.2L22.9 9.1M9.1 22.9L6.2 25.8"
        stroke="#E5AE4E"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <path
        d="M16 2.6V5.6M16 26.4V29.4M2.6 16H5.6M26.4 16H29.4M6.6 6.6L8.8 8.8M23.2 23.2L25.4 25.4M25.4 6.6L23.2 8.8M8.8 23.2L6.6 25.4"
        stroke="#FEF08A"
        strokeWidth="0.95"
        strokeLinecap="round"
      />
      {/* Sculpted solar disc */}
      <circle cx="16" cy="16" r="7.4" fill={`url(#${uid}-sun)`} stroke="#92400E" strokeWidth="1.2" />
      <circle cx="13.8" cy="13.8" r="2.2" fill="#FFFFFF" fillOpacity="0.55" />
    </svg>
  );
};

const RoyalButterflyEmblem: React.FC<RoyalUiIconProps> = ({ className, size }) => {
  const uid = useId().replace(/:/g, '');
  const svgProps = getSvgProps(size, className);
  return (
    <svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" {...svgProps}>
      <defs>
        <linearGradient id={`${uid}-wing`} x1="4" y1="6" x2="28" y2="26" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#7DD3FC" />
          <stop offset="45%" stopColor="#2563EB" />
          <stop offset="100%" stopColor="#1E3A8A" />
        </linearGradient>
        <linearGradient id={`${uid}-gold`} x1="8" y1="12" x2="24" y2="25" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FEF08A" />
          <stop offset="100%" stopColor="#D97706" />
        </linearGradient>
      </defs>
      {/* Upper sapphire wings */}
      <path
        d="M15.6 14.4C12.4 7.6 6 5.2 3.8 8.6C2.2 11.2 4.6 16.4 10.6 17.6L15.6 16.2V14.4Z"
        fill={`url(#${uid}-wing)`}
        stroke="#1E3A8A"
        strokeWidth="1.1"
        strokeLinejoin="round"
      />
      <path
        d="M16.4 14.4C19.6 7.6 26 5.2 28.2 8.6C29.8 11.2 27.4 16.4 21.4 17.6L16.4 16.2V14.4Z"
        fill={`url(#${uid}-wing)`}
        stroke="#1E3A8A"
        strokeWidth="1.1"
        strokeLinejoin="round"
      />
      {/* Lower gilded-sapphire wings */}
      <path
        d="M15.4 17C10.2 17.4 6.2 20.8 7.6 24.4C8.8 27.4 13.6 26.2 15.6 20.6L15.4 17Z"
        fill={`url(#${uid}-gold)`}
        stroke="#78350F"
        strokeWidth="1.05"
        strokeLinejoin="round"
      />
      <path
        d="M16.6 17C21.8 17.4 25.8 20.8 24.4 24.4C23.2 27.4 18.4 26.2 16.4 20.6L16.6 17Z"
        fill={`url(#${uid}-gold)`}
        stroke="#78350F"
        strokeWidth="1.05"
        strokeLinejoin="round"
      />
      {/* Shimmering wing dots */}
      <circle cx="8.4" cy="11.4" r="1.4" fill="#FEF08A" />
      <circle cx="23.6" cy="11.4" r="1.4" fill="#FEF08A" />
      <circle cx="11.2" cy="22" r="1" fill="#FFFBEB" />
      <circle cx="20.8" cy="22" r="1" fill="#FFFBEB" />
      {/* Body & antennae */}
      <rect x="14.8" y="11" width="2.4" height="12.2" rx="1.2" fill="#1E1B4B" stroke="#FDE68A" strokeWidth="0.6" />
      <path d="M15.4 11C14.6 8.6 13.4 7.2 12 6.8M16.6 11C17.4 8.6 18.6 7.2 20 6.8" stroke="#E5AE4E" strokeWidth="1.1" strokeLinecap="round" />
    </svg>
  );
};

const CelebrationEmblem: React.FC<RoyalUiIconProps> = ({ className, size }) => {
  const uid = useId().replace(/:/g, '');
  const svgProps = getSvgProps(size, className);
  return (
    <svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" {...svgProps}>
      <defs>
        <linearGradient id={`${uid}-cone`} x1="5" y1="27" x2="18" y2="14" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#92400E" />
          <stop offset="50%" stopColor="#E5AE4E" />
          <stop offset="100%" stopColor="#FEF08A" />
        </linearGradient>
      </defs>
      {/* Gilded party popper cone */}
      <path
        d="M4.6 27.4L10.4 12.6L19.4 21.6L4.6 27.4Z"
        fill={`url(#${uid}-cone)`}
        stroke="#78350F"
        strokeWidth="1.15"
        strokeLinejoin="round"
      />
      <path d="M8.6 17.2L14.8 23.4M6.8 21.8L10.2 25.2" stroke="#BE123C" strokeWidth="1.5" strokeLinecap="round" />
      {/* Confetti ribbons & gems */}
      <path d="M16.4 12.2C17.8 9.2 17.4 6.6 15.6 4.8" stroke="#E11D48" strokeWidth="1.9" strokeLinecap="round" />
      <path d="M19.8 14.8C22.6 13.4 25.2 13.8 27.2 15.6" stroke="#10B981" strokeWidth="1.9" strokeLinecap="round" />
      <path d="M19.2 11.4C21.6 9.8 23.8 7.8 25.2 5.4" stroke="#FDE047" strokeWidth="1.8" strokeLinecap="round" />
      {/* Burst star & dots */}
      <path d="M24.2 8.2L25 10.2L27 11L25 11.8L24.2 13.8L23.4 11.8L21.4 11L23.4 10.2L24.2 8.2Z" fill="#FEF08A" stroke="#B45309" strokeWidth="0.65" />
      <circle cx="19.6" cy="5.6" r="1.35" fill="#38BDF8" />
      <circle cx="26.4" cy="19.2" r="1.35" fill="#FB7185" />
      <circle cx="12.2" cy="7.6" r="1.2" fill="#FDE047" />
    </svg>
  );
};

const ExecutiveBriefcaseEmblem: React.FC<RoyalUiIconProps> = ({ className, size }) => {
  const uid = useId().replace(/:/g, '');
  const svgProps = getSvgProps(size, className);
  return (
    <svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" {...svgProps}>
      <defs>
        <linearGradient id={`${uid}-leather`} x1="4" y1="10" x2="28" y2="27" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#9A5322" />
          <stop offset="48%" stopColor="#5C2D12" />
          <stop offset="100%" stopColor="#261106" />
        </linearGradient>
        <linearGradient id={`${uid}-brass`} x1="12" y1="6" x2="20" y2="19" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFBEB" />
          <stop offset="48%" stopColor="#FDE047" />
          <stop offset="100%" stopColor="#B45309" />
        </linearGradient>
      </defs>
      {/* Top sculpted handle */}
      <path d="M11.6 10.4V7.8C11.6 6.4 12.7 5.4 14.1 5.4H17.9C19.3 5.4 20.4 6.4 20.4 7.8V10.4" stroke={`url(#${uid}-brass)`} strokeWidth="2.3" strokeLinecap="round" />
      {/* Burnished leather case */}
      <rect x="4" y="10.2" width="24" height="16.8" rx="3.2" fill={`url(#${uid}-leather)`} stroke="#C88A2B" strokeWidth="1.2" />
      {/* Top flap seam */}
      <path d="M4.4 16.4H27.6" stroke="#E5AE4E" strokeWidth="1.15" />
      <path d="M6.4 12.4H25.6" stroke="#FDE68A" strokeWidth="0.7" strokeOpacity="0.45" strokeLinecap="round" />
      {/* Central gold clasp */}
      <rect x="13.4" y="14.4" width="5.2" height="4.2" rx="1.1" fill={`url(#${uid}-brass)`} stroke="#78350F" strokeWidth="0.9" />
      <circle cx="16" cy="16.5" r="0.8" fill="#451A03" />
    </svg>
  );
};

const RubyHeartEmblem: React.FC<RoyalUiIconProps> = ({ className, size }) => {
  const uid = useId().replace(/:/g, '');
  const svgProps = getSvgProps(size, className);
  return (
    <svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" {...svgProps}>
      <defs>
        <radialGradient id={`${uid}-heart`} cx="35%" cy="30%" r="72%">
          <stop offset="0%" stopColor="#FDA4AF" />
          <stop offset="38%" stopColor="#E11D48" />
          <stop offset="80%" stopColor="#9F1239" />
          <stop offset="100%" stopColor="#650B25" />
        </radialGradient>
      </defs>
      <path
        d="M16 27.6C16 27.6 4.4 20.4 4.4 12.1C4.4 8.2 7.4 5.2 11.1 5.2C13.3 5.2 15.1 6.3 16 8C16.9 6.3 18.7 5.2 20.9 5.2C24.6 5.2 27.6 8.2 27.6 12.1C27.6 20.4 16 27.6 16 27.6Z"
        fill={`url(#${uid}-heart)`}
        stroke="#7F1D1D"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
      {/* Faceted specular jewel highlight */}
      <path d="M8.6 10.6C8.8 8.8 10.4 7.7 12.2 8" stroke="#FFF1F2" strokeWidth="1.8" strokeLinecap="round" strokeOpacity="0.88" />
      <path d="M16 10.4L19.4 13.8L16 23.6L12.6 13.8L16 10.4Z" fill="#FFF1F2" fillOpacity="0.16" />
    </svg>
  );
};

const GoldenHandsHeartEmblem: React.FC<RoyalUiIconProps> = ({ className, size }) => {
  const uid = useId().replace(/:/g, '');
  const svgProps = getSvgProps(size, className);
  return (
    <svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" {...svgProps}>
      <defs>
        <linearGradient id={`${uid}-hands`} x1="4" y1="6" x2="28" y2="27" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFBEB" />
          <stop offset="35%" stopColor="#FDE047" />
          <stop offset="72%" stopColor="#D97706" />
          <stop offset="100%" stopColor="#92400E" />
        </linearGradient>
        <radialGradient id={`${uid}-core`} cx="40%" cy="35%" r="65%">
          <stop offset="0%" stopColor="#FDA4AF" />
          <stop offset="55%" stopColor="#E11D48" />
          <stop offset="100%" stopColor="#881337" />
        </radialGradient>
      </defs>
      {/* Glowing inner ruby heart */}
      <path
        d="M16 22.6C16 22.6 9.8 18.6 9.8 14.1C9.8 12.1 11.4 10.6 13.3 10.6C14.5 10.6 15.5 11.2 16 12.2C16.5 11.2 17.5 10.6 18.7 10.6C20.6 10.6 22.2 12.1 22.2 14.1C22.2 18.6 16 22.6 16 22.6Z"
        fill={`url(#${uid}-core)`}
        stroke="#7F1D1D"
        strokeWidth="0.95"
      />
      {/* Left curved golden hand */}
      <path
        d="M14.4 26.8C8.2 24.4 3.8 19.2 3.8 13.6C3.8 9.2 6.8 6.2 10.4 6.2C12.8 6.2 14.8 7.5 15.6 9.6C14 8.8 12.1 8.8 10.6 9.8C8.6 11.2 7.8 13.9 8.6 16.6C9.5 19.6 12 22.2 15.4 24.2L14.4 26.8Z"
        fill={`url(#${uid}-hands)`}
        stroke="#78350F"
        strokeWidth="1.05"
        strokeLinejoin="round"
      />
      {/* Right curved golden hand */}
      <path
        d="M17.6 26.8C23.8 24.4 28.2 19.2 28.2 13.6C28.2 9.2 25.2 6.2 21.6 6.2C19.2 6.2 17.2 7.5 16.4 9.6C18 8.8 19.9 8.8 21.4 9.8C23.4 11.2 24.2 13.9 23.4 16.6C22.5 19.6 20 22.2 16.6 24.2L17.6 26.8Z"
        fill={`url(#${uid}-hands)`}
        stroke="#78350F"
        strokeWidth="1.05"
        strokeLinejoin="round"
      />
      <circle cx="13.4" cy="13.4" r="0.95" fill="#FFF1F2" fillOpacity="0.85" />
    </svg>
  );
};

function normalizeEmblemKey(raw?: string | null): string {
  if (!raw) return '';
  return raw.trim().replace(/\uFE0F/g, '');
}

export const AmbassadorEmblemIcon: React.FC<{
  value?: string | null;
  className?: string;
  size?: number;
}> = ({ value, className, size }) => {
  const key = normalizeEmblemKey(value);

  switch (key) {
    case '🌟':
      return <StarBurstEmblem className={className} size={size} />;
    case '👑':
      return <RoyalCrownEmblem className={className} size={size} />;
    case '💎':
      return <DiamondEmblem className={className} size={size} />;
    case '🔥':
      return <FireVipIcon className={className} size={size} />;
    case '🏆':
      return <TrophyWinnerIcon className={className} size={size} />;
    case '🎯':
      return <PrecisionTargetEmblem className={className} size={size} />;
    case '💐':
      return <BouquetEmblem className={className} size={size} />;
    case '✨':
      return <SparkleStarIcon className={className} size={size} />;
    case '🦁':
      return <HeraldicLionEmblem className={className} size={size} />;
    case '🦅':
      return <GoldenEagleEmblem className={className} size={size} />;
    case '🌹':
      return <VelvetRoseEmblem className={className} size={size} />;
    case '⚡':
      return <BoltMaxIcon className={className} size={size} />;
    case '🎖':
      return <HonorMedalEmblem className={className} size={size} />;
    case '🚀':
      return <RocketEmblem className={className} size={size} />;
    case '💫':
      return <CometSwirlEmblem className={className} size={size} />;
    case '🌿':
      return <LaurelLeafEmblem className={className} size={size} />;
    case '🏅':
      return <RibbonMedallionEmblem className={className} size={size} />;
    case '🤝':
      return <GoldenHandshakeEmblem className={className} size={size} />;
    case '☀':
      return <RadiantSunEmblem className={className} size={size} />;
    case '🦋':
      return <RoyalButterflyEmblem className={className} size={size} />;
    case '🎉':
      return <CelebrationEmblem className={className} size={size} />;
    case '💼':
      return <ExecutiveBriefcaseEmblem className={className} size={size} />;
    case '❤':
      return <RubyHeartEmblem className={className} size={size} />;
    case '🫶':
      return <GoldenHandsHeartEmblem className={className} size={size} />;
    default:
      return <SparkleStarIcon className={className} size={size} />;
  }
};
