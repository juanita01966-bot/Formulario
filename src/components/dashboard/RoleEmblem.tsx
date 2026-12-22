import React, { useId } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import type { UserRole } from '../../types/app';
import {
  getEffectiveRoleTheme,
  hexToRgb,
  isRainbowAccent,
} from './roleTheme';

function mixHexColor(hexA: string, hexB: string, t: number): string {
  const a = hexToRgb(hexA);
  const b = hexToRgb(hexB);
  const r = Math.max(0, Math.min(255, Math.round(a.r + (b.r - a.r) * t)));
  const g = Math.max(0, Math.min(255, Math.round(a.g + (b.g - a.g) * t)));
  const bl = Math.max(0, Math.min(255, Math.round(a.b + (b.b - a.b) * t)));
  return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${bl.toString(16).padStart(2, '0')}`.toUpperCase();
}

export interface RoleSymbolSvgProps {
  role: UserRole;
  className?: string;
  animated?: boolean;
  customAccentColor?: string | null;
}

export const RoleSymbolSvg: React.FC<RoleSymbolSvgProps> = ({
  role,
  className = 'w-6 h-6',
  animated = true,
  customAccentColor = null,
}) => {
  const uid = useId().replace(/:/g, '');
  const prefersReducedMotion = useReducedMotion();
  const allowMotion = animated && !prefersReducedMotion;

  const isRainbow = isRainbowAccent(customAccentColor);
  const effectiveTheme = getEffectiveRoleTheme(role, customAccentColor);
  const isCustomHex = !isRainbow && Boolean(effectiveTheme.isCustomAccent && effectiveTheme.customHex);
  const svgClassName = isRainbow ? `${className} dsb-ai-rainbow-emblem` : className;
  const svgStyle: React.CSSProperties | undefined = isCustomHex
    ? { filter: `drop-shadow(0 3px 9px ${effectiveTheme.rankGlowColor || effectiveTheme.glowRgba})` }
    : undefined;

  // 1. AI MANAGER — Imperial 24K Gold (or Custom Accent / Rainbow Iridescent): Sovereign AI Crown + Neural Diamond-Star Prism
  if (role === 'ai_manager') {
    const medallionGrad = `dsb-aimgr-medallion-${uid}`;
    const goldBevelGrad = `dsb-aimgr-bevel-${uid}`;
    const goldBrightGrad = `dsb-aimgr-bright-${uid}`;
    const goldDeepGrad = `dsb-aimgr-deep-${uid}`;
    const sheenGrad = `dsb-aimgr-sheen-${uid}`;
    const haloGrad = `dsb-aimgr-halo-${uid}`;

    const medStop0 = isRainbow
      ? '#4A1D72'
      : isCustomHex
        ? mixHexColor(effectiveTheme.mid, '#0E0A12', 0.38)
        : '#6D480B';
    const medStop1 = isRainbow
      ? '#1B1945'
      : isCustomHex
        ? mixHexColor(effectiveTheme.primary, '#09070D', 0.62)
        : '#352105';
    const medStop2 = isRainbow
      ? '#0A0817'
      : isCustomHex
        ? mixHexColor(effectiveTheme.primary, '#040308', 0.85)
        : '#140B01';

    const bevel0 = isRainbow ? '#FF5F6D' : isCustomHex ? '#FFFFFF' : '#FFF9DC';
    const bevel1 = isRainbow ? '#F7E06E' : isCustomHex ? effectiveTheme.accentMetallic : '#F5D67B';
    const bevel2 = isRainbow ? '#38BDF8' : isCustomHex ? effectiveTheme.mid : '#C8962E';
    const bevel3 = isRainbow ? '#E879F9' : isCustomHex ? effectiveTheme.primary : '#7A510E';

    const bright0 = isRainbow ? '#FFFDF7' : isCustomHex ? '#FFFFFF' : '#FFFDF2';
    const bright1 = isRainbow ? '#FDE047' : isCustomHex ? effectiveTheme.accentMetallic : '#F7DC88';
    const bright2 = isRainbow ? '#38BDF8' : isCustomHex ? effectiveTheme.bright : '#D4A437';

    const deep0 = isRainbow ? '#4ADE80' : isCustomHex ? effectiveTheme.bright : '#E8BD55';
    const deep1 = isRainbow ? '#818CF8' : isCustomHex ? effectiveTheme.mid : '#B8821D';
    const deep2 = isRainbow ? '#C026D3' : isCustomHex ? effectiveTheme.primary : '#7A510E';

    const sheen0 = isRainbow ? '#FFFFFF' : isCustomHex ? effectiveTheme.light : '#FFF9E6';
    const sheen1 = isRainbow ? '#E879F9' : isCustomHex ? effectiveTheme.accentMetallic : '#F5D67B';
    const halo0 = isRainbow ? '#38BDF8' : isCustomHex ? effectiveTheme.accentMetallic : '#F5D67B';
    const halo1 = isRainbow ? '#E879F9' : isCustomHex ? effectiveTheme.mid : '#C8962E';

    const hairlineColor = isRainbow ? '#F0ABFC' : isCustomHex ? effectiveTheme.accentMetallic : '#F7DC88';
    const facetColor = isRainbow ? '#67E8F9' : isCustomHex ? effectiveTheme.accentMetallic : '#F5D67B';
    const crownStroke = isRainbow ? '#1E0A3C' : isCustomHex ? medStop2 : '#4A2F06';
    const prismRightColor = isRainbow ? '#6D28D9' : isCustomHex ? effectiveTheme.primary : '#9A6B16';
    const nodeLight = isRainbow ? '#FFFFFF' : isCustomHex ? '#FFFFFF' : '#FFF9DC';
    const nodeTip = isRainbow ? '#FDE047' : isCustomHex ? effectiveTheme.accentMetallic : '#F5D67B';

    return (
      <svg
        viewBox="0 0 40 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={svgClassName}
        style={svgStyle}
        aria-hidden="true"
      >
        <defs>
          <radialGradient id={medallionGrad} cx="36%" cy="24%" r="76%">
            <stop offset="0%" stopColor={medStop0} />
            <stop offset="52%" stopColor={medStop1} />
            <stop offset="100%" stopColor={medStop2} />
          </radialGradient>
          <linearGradient id={goldBevelGrad} x1="3" y1="2" x2="37" y2="38" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor={bevel0} />
            <stop offset="34%" stopColor={bevel1} />
            <stop offset="70%" stopColor={bevel2} />
            <stop offset="100%" stopColor={bevel3} />
          </linearGradient>
          <linearGradient id={goldBrightGrad} x1="12" y1="6" x2="26" y2="31" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor={bright0} />
            <stop offset="45%" stopColor={bright1} />
            <stop offset="100%" stopColor={bright2} />
          </linearGradient>
          <linearGradient id={goldDeepGrad} x1="18" y1="12" x2="29" y2="33" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor={deep0} />
            <stop offset="55%" stopColor={deep1} />
            <stop offset="100%" stopColor={deep2} />
          </linearGradient>
          <linearGradient id={sheenGrad} x1="6" y1="3" x2="29" y2="23" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor={sheen0} stopOpacity="0.42" />
            <stop offset="100%" stopColor={sheen1} stopOpacity="0" />
          </linearGradient>
          <radialGradient id={haloGrad} cx="50%" cy="56%" r="44%">
            <stop offset="0%" stopColor={halo0} stopOpacity="0.46" />
            <stop offset="65%" stopColor={halo1} stopOpacity="0.16" />
            <stop offset="100%" stopColor={halo1} stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Imperial Octagonal Jewel Medallion */}
        <path
          d="M20 2L32.6 7.4L38 20L32.6 32.6L20 38L7.4 32.6L2 20L7.4 7.4L20 2Z"
          fill={`url(#${medallionGrad})`}
          stroke={`url(#${goldBevelGrad})`}
          strokeWidth="1.75"
          strokeLinejoin="round"
        />
        {/* Inner double-bevel hairline */}
        <path
          d="M20 4.6L30.8 9.2L35.4 20L30.8 30.8L20 35.4L9.2 30.8L4.6 20L9.2 9.2L20 4.6Z"
          fill="none"
          stroke={hairlineColor}
          strokeOpacity="0.32"
          strokeWidth="0.7"
          strokeLinejoin="round"
        />
        {/* Specular top-left bevel sheen */}
        <path
          d="M20 3.6L31.4 8.5L35.6 18.4L6.2 26.2L3.8 20L8.6 8.5L20 3.6Z"
          fill={`url(#${sheenGrad})`}
        />
        {/* Radiant inner halo glow */}
        <circle cx="20" cy="23.5" r="12.5" fill={`url(#${haloGrad})`} />
        {/* Diagonal radiant prism facets */}
        <path
          d="M12.4 16.4L15.6 19.6M27.6 16.4L24.4 19.6M12.4 31.2L15.6 28M27.6 31.2L24.4 28"
          stroke={facetColor}
          strokeOpacity="0.44"
          strokeWidth="0.85"
          strokeLinecap="round"
        />
        {/* Orbital neural halo ring */}
        <circle
          cx="20"
          cy="22.8"
          r="12.8"
          stroke={facetColor}
          strokeOpacity="0.36"
          strokeWidth="0.8"
          strokeDasharray="2.4 2.8"
          className={allowMotion ? 'dsb-orbit-slow' : undefined}
          style={{ transformOrigin: '20px 22.8px' }}
        />

        {/* Sovereign Imperial Crown (Top Crest, 2-tone sculpted jewel metal) */}
        <path
          d="M13 15.2L11.8 9.6L16.2 12.2L20 7.4V15.2H13Z"
          fill={`url(#${goldBrightGrad})`}
          stroke={crownStroke}
          strokeOpacity="0.45"
          strokeWidth="0.5"
          strokeLinejoin="round"
        />
        <path
          d="M20 7.4L23.8 12.2L28.2 9.6L27 15.2H20V7.4Z"
          fill={`url(#${goldDeepGrad})`}
          stroke={crownStroke}
          strokeOpacity="0.45"
          strokeWidth="0.5"
          strokeLinejoin="round"
        />
        <rect x="13.2" y="14.9" width="13.6" height="1.5" rx="0.75" fill={`url(#${goldBevelGrad})`} />
        <circle cx="20" cy="6.2" r="1.25" fill="#FFFDF2" />
        <circle cx="11.7" cy="8.6" r="0.95" fill={hairlineColor} />
        <circle cx="28.3" cy="8.6" r="0.95" fill={nodeTip} />

        {/* Faceted 4-Point Neural Diamond-Star Prism */}
        <path d="M20 16.8L17.9 21.8L12.6 24L20 24V16.8Z" fill="#FFFDF2" />
        <path d="M20 16.8L22.1 21.8L27.4 24L20 24V16.8Z" fill={`url(#${goldBrightGrad})`} />
        <path d="M12.6 24L17.9 26.2L20 31.2V24H12.6Z" fill={`url(#${goldDeepGrad})`} />
        <path d="M27.4 24L22.1 26.2L20 31.2V24H27.4Z" fill={prismRightColor} />
        <path
          d="M20 16.8L22.1 21.8L27.4 24L22.1 26.2L20 31.2L17.9 26.2L12.6 24L17.9 21.8L20 16.8Z"
          fill="none"
          stroke={nodeLight}
          strokeOpacity="0.78"
          strokeWidth="0.55"
          strokeLinejoin="round"
        />

        {/* Neural Constellation Filaments & Nodes */}
        <path
          d="M9.8 24H12.8M27.2 24H30.2M20 31.2V33.6"
          stroke={hairlineColor}
          strokeOpacity="0.88"
          strokeWidth="1.05"
          strokeLinecap="round"
        />
        <circle cx="9.2" cy="24" r="1.15" fill={nodeLight} />
        <circle cx="30.8" cy="24" r="1.15" fill={nodeLight} />
        <circle cx="20" cy="34.2" r="1.15" fill={nodeTip} />
        {/* Pulsing Neural Star Core */}
        <circle
          cx="20"
          cy="24"
          r="1.75"
          fill="#FFFFFF"
          className={allowMotion ? 'dsb-pulse-ring' : undefined}
          style={{ transformOrigin: '20px 24px' }}
        />
      </svg>
    );
  }

  // 2. LÍDER — Royal Events Violet (or Custom Accent / Rainbow): Regal Royal Crown-Diamond Crest with twin laurel wings & faceted gem core
  if (role === 'lider') {
    const bgGrad = `dsb-lider-bg-${uid}`;
    const rimGrad = `dsb-lider-rim-${uid}`;
    const silverGrad = `dsb-lider-silver-${uid}`;
    const gemTopLeft = `dsb-lider-gemtl-${uid}`;
    const gemTopRight = `dsb-lider-gemtr-${uid}`;
    const gemBottom = `dsb-lider-gemb-${uid}`;
    const sheenGrad = `dsb-lider-sheen-${uid}`;

    const bg0 = isRainbow ? '#4A1D72' : isCustomHex ? effectiveTheme.mid : '#7C3AED';
    const bg1 = isRainbow ? '#1B1945' : isCustomHex ? effectiveTheme.primary : '#4C1D95';
    const bg2 = isRainbow ? '#0A0817' : isCustomHex ? mixHexColor(effectiveTheme.primary, '#040308', 0.72) : '#1E0A47';

    const rim0 = isRainbow ? '#FF5F6D' : '#FFFFFF';
    const rim1 = isRainbow ? '#F7E06E' : isCustomHex ? effectiveTheme.light : '#DDD6FE';
    const rim2 = isRainbow ? '#38BDF8' : isCustomHex ? effectiveTheme.bright : '#A78BFA';
    const rim3 = isRainbow ? '#E879F9' : isCustomHex ? effectiveTheme.primary : '#5B21B6';

    const sil1 = isRainbow ? '#FDE047' : isCustomHex ? effectiveTheme.light : '#EDE9FE';
    const sil2 = isRainbow ? '#38BDF8' : isCustomHex ? effectiveTheme.accentMetallic : '#C4B5FD';

    const gtl1 = isRainbow ? '#FDE047' : isCustomHex ? effectiveTheme.light : '#DDD6FE';
    const gtl2 = isRainbow ? '#38BDF8' : isCustomHex ? effectiveTheme.bright : '#A78BFA';
    const gtr0 = isRainbow ? '#4ADE80' : isCustomHex ? effectiveTheme.accentMetallic : '#C4B5FD';
    const gtr1 = isRainbow ? '#818CF8' : isCustomHex ? effectiveTheme.mid : '#7C3AED';
    const gb0 = isRainbow ? '#E879F9' : isCustomHex ? effectiveTheme.bright : '#8B5CF6';
    const gb1 = isRainbow ? '#4C1D95' : isCustomHex ? bg2 : '#3B0764';
    const gemLeftBottom = isRainbow ? '#2563EB' : isCustomHex ? effectiveTheme.mid : '#7C3AED';

    return (
      <svg
        viewBox="0 0 40 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={svgClassName}
        style={svgStyle}
        aria-hidden="true"
      >
        <defs>
          <radialGradient id={bgGrad} cx="35%" cy="22%" r="78%">
            <stop offset="0%" stopColor={bg0} />
            <stop offset="50%" stopColor={bg1} />
            <stop offset="100%" stopColor={bg2} />
          </radialGradient>
          <linearGradient id={rimGrad} x1="4" y1="2" x2="36" y2="38" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor={rim0} />
            <stop offset="32%" stopColor={rim1} />
            <stop offset="68%" stopColor={rim2} />
            <stop offset="100%" stopColor={rim3} />
          </linearGradient>
          <linearGradient id={silverGrad} x1="10" y1="6" x2="30" y2="34" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="48%" stopColor={sil1} />
            <stop offset="100%" stopColor={sil2} />
          </linearGradient>
          <linearGradient id={gemTopLeft} x1="14" y1="16" x2="20" y2="24" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="55%" stopColor={gtl1} />
            <stop offset="100%" stopColor={gtl2} />
          </linearGradient>
          <linearGradient id={gemTopRight} x1="20" y1="16" x2="27" y2="24" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor={gtr0} />
            <stop offset="100%" stopColor={gtr1} />
          </linearGradient>
          <linearGradient id={gemBottom} x1="14" y1="23" x2="26" y2="32" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor={gb0} />
            <stop offset="100%" stopColor={gb1} />
          </linearGradient>
          <linearGradient id={sheenGrad} x1="6" y1="4" x2="28" y2="22" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.38" />
            <stop offset="100%" stopColor={sil2} stopOpacity="0" />
          </linearGradient>
        </defs>

        {/* Regal Diamond-Crest Medallion */}
        <path
          d="M20 2.2L34.4 10.6C36.3 15.6 36.4 22.8 34 28.4L20 37.8L6 28.4C3.6 22.8 3.7 15.6 5.6 10.6L20 2.2Z"
          fill={`url(#${bgGrad})`}
          stroke={`url(#${rimGrad})`}
          strokeWidth="1.65"
          strokeLinejoin="round"
        />
        {/* Inner royal filigree contour */}
        <path
          d="M20 4.8L32.1 11.9C33.6 16.1 33.7 22.2 31.8 27L20 35L8.2 27C6.3 22.2 6.4 16.1 7.9 11.9L20 4.8Z"
          fill="none"
          stroke={rim1}
          strokeOpacity="0.3"
          strokeWidth="0.75"
          strokeLinejoin="round"
        />
        {/* Diagonal crystal sheen */}
        <path
          d="M20 3.6L33.2 11.3C34.2 14.1 34.6 16.6 34.6 18.6L6.6 25.4C5.4 21.1 5.4 15.6 6.8 11.3L20 3.6Z"
          fill={`url(#${sheenGrad})`}
        />

        {/* Twin Sculpted Silver-Lavender Laurel Wings */}
        {/* Left laurel wing */}
        <path
          d="M15.8 32.2C11.4 30.2 8.4 25.8 8.3 20.6C10.1 21.8 11.4 23.6 12 25.6C10.2 24.4 9.2 22.4 9 20.2C11 21 12.6 22.6 13.4 24.8M11.6 27.6C10.6 27.2 9.4 26.2 8.7 24.8C10.6 25.6 12.4 27.2 13.6 29.4"
          stroke={`url(#${silverGrad})`}
          strokeWidth="1.45"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M9.6 17.8C11 19 11.8 20.6 12 22.2"
          stroke={sil1}
          strokeWidth="1.2"
          strokeLinecap="round"
        />
        {/* Right laurel wing */}
        <path
          d="M24.2 32.2C28.6 30.2 31.6 25.8 31.7 20.6C29.9 21.8 28.6 23.6 28 25.6C29.8 24.4 30.8 22.4 31 20.2C29 21 27.4 22.6 26.6 24.8M28.4 27.6C29.4 27.2 30.6 26.2 31.3 24.8C29.4 25.6 27.6 27.2 26.4 29.4"
          stroke={`url(#${silverGrad})`}
          strokeWidth="1.45"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M30.4 17.8C29 19 28.2 20.6 28 22.2"
          stroke={sil1}
          strokeWidth="1.2"
          strokeLinecap="round"
        />

        {/* Regal 3-Peak Royal Crown */}
        <path
          d="M13.6 14.5L12.4 9.5L16.5 11.9L20 7.5L23.5 11.9L27.6 9.5L26.4 14.5H13.6Z"
          fill={`url(#${silverGrad})`}
          stroke={bg2}
          strokeOpacity="0.45"
          strokeWidth="0.55"
          strokeLinejoin="round"
        />
        <circle cx="20" cy="6.4" r="1.2" fill="#FFFFFF" />
        <circle cx="12.3" cy="8.5" r="0.9" fill={sil1} />
        <circle cx="27.7" cy="8.5" r="0.9" fill={sil1} />

        {/* Faceted Diamond Gem Core */}
        <polygon points="20,16 13.6,22.8 20,22.8" fill={`url(#${gemTopLeft})`} />
        <polygon points="20,16 26.4,22.8 20,22.8" fill={`url(#${gemTopRight})`} />
        <polygon points="13.6,22.8 20,31.4 20,22.8" fill={gemLeftBottom} />
        <polygon points="26.4,22.8 20,31.4 20,22.8" fill={`url(#${gemBottom})`} />
        {/* Inner crown table facet */}
        <polygon
          points="20,18.7 23.1,22.8 20,27.2 16.9,22.8"
          fill={sil1}
          fillOpacity="0.32"
          stroke="#F5F3FF"
          strokeOpacity="0.72"
          strokeWidth="0.6"
        />
        {/* Outer gem edge highlight */}
        <polygon
          points="20,16 26.4,22.8 20,31.4 13.6,22.8"
          fill="none"
          stroke="#F5F3FF"
          strokeOpacity="0.88"
          strokeWidth="0.75"
          strokeLinejoin="round"
        />
        {/* Radiant jewel sparkle glint */}
        <path
          d="M17.2 18.8V21M16.1 19.9H18.3"
          stroke="#FFFFFF"
          strokeWidth="1.05"
          strokeLinecap="round"
          className={allowMotion ? 'dsb-pulse-ring' : undefined}
          style={{ transformOrigin: '17.2px 19.9px' }}
        />
      </svg>
    );
  }

  // 3. DISTRIBUIDOR (admin) — Royal Crimson + Brushed Gold (or Custom Accent / Rainbow): Faceted Heraldic Shield with distribution-globe/key seal
  if (role === 'admin') {
    const shieldLeftGrad = `dsb-admin-left-${uid}`;
    const shieldRightGrad = `dsb-admin-right-${uid}`;
    const goldRimGrad = `dsb-admin-goldrim-${uid}`;
    const goldSealGrad = `dsb-admin-goldseal-${uid}`;
    const sheenGrad = `dsb-admin-sheen-${uid}`;

    const sl0 = isRainbow ? '#EC4899' : isCustomHex ? effectiveTheme.bright : '#DC2626';
    const sl1 = isRainbow ? '#7C3AED' : isCustomHex ? effectiveTheme.mid : '#9B0A20';
    const sl2 = isRainbow ? '#1E1B4B' : isCustomHex ? mixHexColor(effectiveTheme.primary, '#07050A', 0.55) : '#5C0512';

    const sr0 = isRainbow ? '#2563EB' : isCustomHex ? effectiveTheme.mid : '#A31629';
    const sr1 = isRainbow ? '#4338CA' : isCustomHex ? effectiveTheme.primary : '#7A0617';
    const sr2 = isRainbow ? '#0F172A' : isCustomHex ? mixHexColor(effectiveTheme.primary, '#040308', 0.78) : '#3B030B';

    const rim0 = isRainbow ? '#FF5F6D' : isCustomHex ? '#FFFFFF' : '#FFF8DF';
    const rim1 = isRainbow ? '#F7E06E' : isCustomHex ? effectiveTheme.accentMetallic : '#F5D67B';
    const rim2 = isRainbow ? '#38BDF8' : isCustomHex ? effectiveTheme.bright : '#C8962E';
    const rim3 = isRainbow ? '#E879F9' : isCustomHex ? effectiveTheme.primary : '#7C4F0F';

    const seal1 = isRainbow ? '#FDE047' : isCustomHex ? effectiveTheme.light : '#FDE68A';
    const seal2 = isRainbow ? '#38BDF8' : isCustomHex ? effectiveTheme.accentMetallic : '#CA8A04';

    return (
      <svg
        viewBox="0 0 40 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={svgClassName}
        style={svgStyle}
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={shieldLeftGrad} x1="6" y1="3" x2="20" y2="36" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor={sl0} />
            <stop offset="55%" stopColor={sl1} />
            <stop offset="100%" stopColor={sl2} />
          </linearGradient>
          <linearGradient id={shieldRightGrad} x1="20" y1="3" x2="34" y2="36" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor={sr0} />
            <stop offset="52%" stopColor={sr1} />
            <stop offset="100%" stopColor={sr2} />
          </linearGradient>
          <linearGradient id={goldRimGrad} x1="5" y1="3" x2="35" y2="37" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor={rim0} />
            <stop offset="35%" stopColor={rim1} />
            <stop offset="72%" stopColor={rim2} />
            <stop offset="100%" stopColor={rim3} />
          </linearGradient>
          <linearGradient id={goldSealGrad} x1="12" y1="10" x2="28" y2="32" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FFFBEB" />
            <stop offset="46%" stopColor={seal1} />
            <stop offset="100%" stopColor={seal2} />
          </linearGradient>
          <linearGradient id={sheenGrad} x1="7" y1="4" x2="26" y2="21" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.34" />
            <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
          </linearGradient>
        </defs>

        {/* Faceted Heraldic Shield — Left bright half + Right deep half */}
        <path
          d="M20 2.6L6 8V18.8C6 27.6 11.9 34.5 20 37.5V2.6Z"
          fill={`url(#${shieldLeftGrad})`}
        />
        <path
          d="M20 2.6L34 8V18.8C34 27.6 28.1 34.5 20 37.5V2.6Z"
          fill={`url(#${shieldRightGrad})`}
        />
        {/* Metallic Shield Rim */}
        <path
          d="M20 2.6L34 8V18.8C34 27.6 28.1 34.5 20 37.5C11.9 34.5 6 27.6 6 18.8V8L20 2.6Z"
          fill="none"
          stroke={`url(#${goldRimGrad})`}
          strokeWidth="1.65"
          strokeLinejoin="round"
        />
        {/* Inner filigree bevel */}
        <path
          d="M20 5.4L31.4 9.8V18.7C31.4 26 26.5 31.8 20 34.4C13.5 31.8 8.6 26 8.6 18.7V9.8L20 5.4Z"
          fill="none"
          stroke={seal1}
          strokeOpacity="0.28"
          strokeWidth="0.75"
        />
        {/* Top metallic sheen */}
        <path
          d="M20 3.8L32.6 8.7V15.5L8.4 23.6C7.6 22 7.2 20.4 7.2 18.7V8.7L20 3.8Z"
          fill={`url(#${sheenGrad})`}
        />

        {/* Distribution Globe Seal (Upper Center) */}
        <circle
          cx="20"
          cy="17"
          r="6.6"
          fill={sl2}
          fillOpacity="0.45"
          stroke={`url(#${goldSealGrad})`}
          strokeWidth="1.55"
        />
        {/* Globe meridian & latitude network arcs */}
        <ellipse
          cx="20"
          cy="17"
          rx="3.2"
          ry="6.4"
          stroke={`url(#${goldSealGrad})`}
          strokeWidth="1.05"
        />
        <path
          d="M13.6 17H26.4M14.7 13.7C16.4 14.5 18.2 14.9 20 14.9C21.8 14.9 23.6 14.5 25.3 13.7M14.7 20.3C16.4 19.5 18.2 19.1 20 19.1C21.8 19.1 23.6 19.5 25.3 20.3"
          stroke={`url(#${goldSealGrad})`}
          strokeOpacity="0.92"
          strokeWidth="0.95"
          strokeLinecap="round"
        />
        {/* Sovereign Key Shaft & Heraldic Key Bits descending from the Globe */}
        <path
          d="M20 23.6V31.8M20 27.6H23.8M20 30.2H22.8"
          stroke={`url(#${goldSealGrad})`}
          strokeWidth="1.85"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* Key collar diamond */}
        <polygon points="20,22.4 22.1,24.2 20,26 17.9,24.2" fill={`url(#${goldSealGrad})`} />
        {/* Center hub gem */}
        <circle cx="20" cy="17" r="1.7" fill="#FFFBEB" />
        <circle cx="20" cy="17" r="0.85" fill={sl1} />
      </svg>
    );
  }

  // 4. TELEMARKETING — Sapphire Cyan (or Custom Accent / Rainbow): Sculpted Executive Headset + Radiant Signal Wave Crest
  if (role === 'telemarketing') {
    const oceanGrad = `dsb-tmk-ocean-${uid}`;
    const rimGrad = `dsb-tmk-rim-${uid}`;
    const iceGrad = `dsb-tmk-ice-${uid}`;
    const sheenGrad = `dsb-tmk-sheen-${uid}`;

    const oc0 = isRainbow ? '#2563EB' : isCustomHex ? effectiveTheme.bright : '#0EA5C6';
    const oc1 = isRainbow ? '#6D28D9' : isCustomHex ? effectiveTheme.primary : '#0B4F6C';
    const oc2 = isRainbow ? '#0F172A' : isCustomHex ? mixHexColor(effectiveTheme.primary, '#040308', 0.76) : '#041F2E';

    const rim0 = isRainbow ? '#FF5F6D' : isCustomHex ? '#FFFFFF' : '#ECFEFF';
    const rim1 = isRainbow ? '#F7E06E' : isCustomHex ? effectiveTheme.accentMetallic : '#7CC0DB';
    const rim2 = isRainbow ? '#38BDF8' : isCustomHex ? effectiveTheme.mid : '#0E7490';
    const rim3 = isRainbow ? '#E879F9' : isCustomHex ? effectiveTheme.primary : '#06374D';

    const ice1 = isRainbow ? '#FDE047' : isCustomHex ? effectiveTheme.light : '#CFFAFE';
    const ice2 = isRainbow ? '#67E8F9' : isCustomHex ? effectiveTheme.accentMetallic : '#67E8F9';
    const accentInner = isRainbow ? '#7C3AED' : isCustomHex ? effectiveTheme.mid : '#0E7490';

    return (
      <svg
        viewBox="0 0 40 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={svgClassName}
        style={svgStyle}
        aria-hidden="true"
      >
        <defs>
          <radialGradient id={oceanGrad} cx="35%" cy="25%" r="76%">
            <stop offset="0%" stopColor={oc0} />
            <stop offset="54%" stopColor={oc1} />
            <stop offset="100%" stopColor={oc2} />
          </radialGradient>
          <linearGradient id={rimGrad} x1="4" y1="3" x2="36" y2="37" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor={rim0} />
            <stop offset="38%" stopColor={rim1} />
            <stop offset="76%" stopColor={rim2} />
            <stop offset="100%" stopColor={rim3} />
          </linearGradient>
          <linearGradient id={iceGrad} x1="10" y1="8" x2="30" y2="32" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="48%" stopColor={ice1} />
            <stop offset="100%" stopColor={ice2} />
          </linearGradient>
          <linearGradient id={sheenGrad} x1="8" y1="4" x2="26" y2="21" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.34" />
            <stop offset="100%" stopColor={ice2} stopOpacity="0" />
          </linearGradient>
        </defs>

        {/* Crystalline Circular Medallion */}
        <circle
          cx="20"
          cy="20"
          r="17.2"
          fill={`url(#${oceanGrad})`}
          stroke={`url(#${rimGrad})`}
          strokeWidth="1.6"
        />
        {/* Inner faceted crystal ring */}
        <circle
          cx="20"
          cy="20"
          r="14.5"
          stroke={ice2}
          strokeOpacity="0.28"
          strokeWidth="0.75"
          strokeDasharray="3 2.6"
          className={allowMotion ? 'dsb-orbit-slow' : undefined}
          style={{ transformOrigin: '20px 20px' }}
        />
        {/* Upper glass sheen */}
        <path
          d="M6.2 15.6C8.1 9.2 13.5 4.8 20 4.8C26.5 4.8 31.9 9.2 33.8 15.6C25.2 18.8 14.8 18.8 6.2 15.6Z"
          fill={`url(#${sheenGrad})`}
        />

        {/* Sculpted Executive Headset Band */}
        <path
          d="M11 20V18.8C11 13.5 15 9.4 20 9.4C25 9.4 29 13.5 29 18.8V20"
          stroke={`url(#${iceGrad})`}
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        {/* Left & Right Faceted Ear-Cups */}
        <rect
          x="8.2"
          y="17.8"
          width="4.2"
          height="7.6"
          rx="2.1"
          fill={`url(#${iceGrad})`}
          stroke={oc2}
          strokeOpacity="0.45"
          strokeWidth="0.55"
        />
        <rect
          x="27.6"
          y="17.8"
          width="4.2"
          height="7.6"
          rx="2.1"
          fill={`url(#${iceGrad})`}
          stroke={oc2}
          strokeOpacity="0.45"
          strokeWidth="0.55"
        />
        {/* Ear-cup inner cushion accent */}
        <path
          d="M10.3 19.6V23.6M29.7 19.6V23.6"
          stroke={accentInner}
          strokeWidth="1"
          strokeLinecap="round"
        />
        {/* Curved Executive Boom Mic + Voice Capsule */}
        <path
          d="M28.8 24.8C28.1 28.4 25.4 30.6 21.8 30.8"
          stroke={`url(#${iceGrad})`}
          strokeWidth="1.75"
          strokeLinecap="round"
        />
        <rect
          x="17.6"
          y="29.4"
          width="4.8"
          height="2.7"
          rx="1.35"
          fill="#FFFFFF"
          stroke={accentInner}
          strokeWidth="0.5"
        />

        {/* Radiant Acoustic Signal Wave Crest */}
        <rect x="15.1" y="18.2" width="2" height="5.6" rx="1" fill={ice2} />
        <rect x="19" y="14.6" width="2" height="11.2" rx="1" fill="#FFFFFF" />
        <rect x="22.9" y="18.2" width="2" height="5.6" rx="1" fill={ice2} />
        {/* Pulsing crystal signal aura */}
        <circle
          cx="20"
          cy="20.2"
          r="5.6"
          stroke={ice2}
          strokeOpacity="0.45"
          strokeWidth="0.8"
          className={allowMotion ? 'dsb-pulse-ring' : undefined}
          style={{ transformOrigin: '20px 20.2px' }}
        />
      </svg>
    );
  }

  // 5. VENDEDOR — Forest/Olive Emerald + Brushed Brass (or Custom Accent / Rainbow): Commercial Vanguard Faceted Compass-Gem / Rising Spearhead
  const oliveGrad = `dsb-vnd-olive-${uid}`;
  const brassRimGrad = `dsb-vnd-brassrim-${uid}`;
  const brassBrightGrad = `dsb-vnd-brassbright-${uid}`;
  const brassDeepGrad = `dsb-vnd-brassdeep-${uid}`;
  const sheenGrad = `dsb-vnd-sheen-${uid}`;

  const ov0 = isRainbow ? '#0D9488' : isCustomHex ? effectiveTheme.mid : '#5C773B';
  const ov1 = isRainbow ? '#4338CA' : isCustomHex ? effectiveTheme.primary : '#344829';
  const ov2 = isRainbow ? '#0F172A' : isCustomHex ? mixHexColor(effectiveTheme.primary, '#040308', 0.78) : '#162012';

  const br0 = isRainbow ? '#FF5F6D' : isCustomHex ? '#FFFFFF' : '#FFF7D6';
  const br1 = isRainbow ? '#F7E06E' : isCustomHex ? effectiveTheme.accentMetallic : '#DFC070';
  const br2 = isRainbow ? '#38BDF8' : isCustomHex ? effectiveTheme.bright : '#B89342';
  const br3 = isRainbow ? '#E879F9' : isCustomHex ? effectiveTheme.primary : '#6D541E';

  const bb1 = isRainbow ? '#FDE047' : isCustomHex ? effectiveTheme.light : '#F0D890';
  const bb2 = isRainbow ? '#38BDF8' : isCustomHex ? effectiveTheme.accentMetallic : '#C8A85B';

  const bd0 = isRainbow ? '#4ADE80' : isCustomHex ? effectiveTheme.bright : '#D6B564';
  const bd1 = isRainbow ? '#818CF8' : isCustomHex ? effectiveTheme.mid : '#A68538';
  const bd2 = isRainbow ? '#C026D3' : isCustomHex ? effectiveTheme.primary : '#735920';

  return (
    <svg
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={svgClassName}
      style={svgStyle}
      aria-hidden="true"
    >
      <defs>
        <radialGradient id={oliveGrad} cx="35%" cy="22%" r="78%">
          <stop offset="0%" stopColor={ov0} />
          <stop offset="52%" stopColor={ov1} />
          <stop offset="100%" stopColor={ov2} />
        </radialGradient>
        <linearGradient id={brassRimGrad} x1="5" y1="3" x2="35" y2="37" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={br0} />
          <stop offset="36%" stopColor={br1} />
          <stop offset="72%" stopColor={br2} />
          <stop offset="100%" stopColor={br3} />
        </linearGradient>
        <linearGradient id={brassBrightGrad} x1="12" y1="7" x2="22" y2="27" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFBEB" />
          <stop offset="50%" stopColor={bb1} />
          <stop offset="100%" stopColor={bb2} />
        </linearGradient>
        <linearGradient id={brassDeepGrad} x1="20" y1="7" x2="29" y2="28" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={bd0} />
          <stop offset="60%" stopColor={bd1} />
          <stop offset="100%" stopColor={bd2} />
        </linearGradient>
        <linearGradient id={sheenGrad} x1="7" y1="4" x2="26" y2="21" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#F5F7EC" stopOpacity="0.28" />
          <stop offset="100%" stopColor={bb2} stopOpacity="0" />
        </linearGradient>
      </defs>

      {/* Vanguard Hexagonal Crest */}
      <path
        d="M20 2.4L34.2 10.2V26.8L20 37.6L5.8 26.8V10.2L20 2.4Z"
        fill={`url(#${oliveGrad})`}
        stroke={`url(#${brassRimGrad})`}
        strokeWidth="1.65"
        strokeLinejoin="round"
      />
      {/* Inner faceted trim */}
      <path
        d="M20 5.3L31.6 11.7V25.3L20 34.4L8.4 25.3V11.7L20 5.3Z"
        fill="none"
        stroke={bb1}
        strokeOpacity="0.24"
        strokeWidth="0.75"
        strokeLinejoin="round"
      />
      {/* Specular diagonal sheen */}
      <path
        d="M20 3.7L32.8 10.7V17.4L7.2 24.4V10.7L20 3.7Z"
        fill={`url(#${sheenGrad})`}
      />

      {/* Twin Laurel Sprigs flanking the Vanguard Spearhead */}
      <path
        d="M15.4 31.8C11.4 29.4 9.2 25.6 9.4 20.8M11.6 25.4L9.2 23.6M13.2 28.4L10.4 27.1"
        stroke={`url(#${brassBrightGrad})`}
        strokeOpacity="0.88"
        strokeWidth="1.3"
        strokeLinecap="round"
      />
      <path
        d="M24.6 31.8C28.6 29.4 30.8 25.6 30.6 20.8M28.4 25.4L30.8 23.6M26.8 28.4L29.6 27.1"
        stroke={`url(#${brassBrightGrad})`}
        strokeOpacity="0.88"
        strokeWidth="1.3"
        strokeLinecap="round"
      />

      {/* Rising Faceted Vanguard Spearhead / Compass-Gem */}
      <polygon points="20,7.6 12.6,23 20,20.2" fill={`url(#${brassBrightGrad})`} />
      <polygon points="20,7.6 27.4,23 20,20.2" fill={`url(#${brassDeepGrad})`} />
      <polygon points="12.6,23 20,25.6 20,20.2" fill={bd1} />
      <polygon points="27.4,23 20,25.6 20,20.2" fill={bd2} />
      <path
        d="M20 7.6L27.4 23L20 25.6L12.6 23L20 7.6Z"
        fill="none"
        stroke={br0}
        strokeOpacity="0.72"
        strokeWidth="0.6"
        strokeLinejoin="round"
      />
      {/* Embedded Compass-Gem Core */}
      <polygon
        points="20,14.8 22.1,18.2 20,21.2 17.9,18.2"
        fill={ov1}
        stroke={br0}
        strokeWidth="0.75"
      />
      <circle cx="20" cy="18" r="0.95" fill={bb1} />

      {/* Rising Commercial Momentum Chevron */}
      <path
        d="M14.2 26.8L20 31.2L25.8 26.8"
        stroke={`url(#${brassBrightGrad})`}
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
};

export interface RoleEmblemBadgeProps {
  role: UserRole;
  tag?: string | null;
  avatarUrl?: string | null;
  displayName?: string | null;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  showCodename?: boolean;
  customAccentColor?: string | null;
  isDarkSurface?: boolean;
  className?: string;
}

const SIZE_CLASSES: Record<
  NonNullable<RoleEmblemBadgeProps['size']>,
  {
    wrapper: string;
    symbol: string;
    avatar: string;
    miniSymbol: string;
    label: string;
    roleLabel: string;
    sub: string;
    subRole: string;
    tag: string;
  }
> = {
  sm: {
    wrapper: 'gap-1.5',
    symbol: 'h-6 w-6 sm:h-7 sm:w-7',
    avatar: 'w-7 h-7 sm:w-8 sm:h-8',
    miniSymbol: 'w-4 h-4',
    label: 'text-xs sm:text-sm',
    roleLabel: 'text-[17px] sm:text-[19px]',
    sub: 'text-[10px] sm:text-[10.5px]',
    subRole: 'text-[15px] sm:text-[16px]',
    tag: 'text-[9px] sm:text-[10px] px-1.5 py-0.5',
  },
  md: {
    wrapper: 'gap-2 py-0.5',
    symbol: 'h-7 w-7 sm:h-8 sm:w-8',
    avatar: 'w-9 h-9',
    miniSymbol: 'w-4 h-4',
    label: 'text-sm',
    roleLabel: 'text-[20px] sm:text-[22px]',
    sub: 'text-[11px]',
    subRole: 'text-[16px] sm:text-[17px]',
    tag: 'text-[10px] px-2 py-0.5',
  },
  lg: {
    wrapper: 'gap-2.5 py-0.5',
    symbol: 'h-9 w-9 sm:h-10 sm:w-10',
    avatar: 'w-11 h-11',
    miniSymbol: 'w-5 h-5',
    label: 'text-sm sm:text-base',
    roleLabel: 'text-[24px] sm:text-[28px]',
    sub: 'text-xs',
    subRole: 'text-[18px]',
    tag: 'text-[11px] px-2.5 py-0.5',
  },
  xl: {
    wrapper: 'gap-3 py-1',
    symbol: 'h-10 w-10 sm:h-12 sm:w-12',
    avatar: 'w-12 h-12',
    miniSymbol: 'w-5 h-5',
    label: 'text-base sm:text-lg',
    roleLabel: 'text-[28px] sm:text-[34px] lg:text-[38px]',
    sub: 'text-xs sm:text-sm',
    subRole: 'text-[20px]',
    tag: 'text-[11px] px-2.5 py-0.5',
  },
};

export const RoleEmblemBadge: React.FC<RoleEmblemBadgeProps> = ({
  role,
  tag,
  avatarUrl,
  displayName,
  size = 'md',
  showCodename = false,
  customAccentColor = null,
  isDarkSurface = false,
  className = '',
}) => {
  const effectiveAccent = customAccentColor;
  const theme = getEffectiveRoleTheme(role, effectiveAccent);
  const s = SIZE_CLASSES[size];
  const prefersReducedMotion = useReducedMotion();

  const cleanTag = tag?.trim() || null;
  const cleanName = displayName?.trim() || null;

  const isRoleRainbow = Boolean(theme.isRainbow);
  const isRoleCustomHex = Boolean(theme.isCustomAccent && !theme.isRainbow);
  const isCustomLabelRole = role === 'ai_manager' || role === 'lider';

  const customLabelColorClass = isRoleRainbow
    ? 'dsb-ai-rainbow-text'
    : isRoleCustomHex
      ? ''
      : role === 'ai_manager'
        ? 'text-[#8A5610]'
        : role === 'lider'
          ? 'text-[#6D28D9]'
          : '';

  const customTagClass =
    isRoleRainbow || isRoleCustomHex
      ? ''
      : role === 'ai_manager'
        ? 'bg-[#C8962E]/15 border-[#C8962E]/40 text-[#8A5610]'
        : role === 'lider'
          ? 'bg-[#7C3AED]/14 border-[#7C3AED]/38 text-[#6D28D9]'
          : '';

  const roleCustomLabelStyle: React.CSSProperties | undefined = isRoleCustomHex
    ? {
        color: isDarkSurface
          ? theme.rankTextColorDark || theme.textAccentDarkColor
          : theme.rankTextColor || theme.textAccentColor,
        textShadow: isDarkSurface
          ? `0 2px 10px rgba(0, 0, 0, 0.74), 0 0 16px ${theme.rankGlowColor || theme.glowRgba}`
          : undefined,
      }
    : undefined;

  const roleCustomTagStyle: React.CSSProperties | undefined =
    isRoleCustomHex || isRoleRainbow
      ? {
          backgroundColor: theme.chipBg,
          borderColor: theme.chipBorder,
          color: isDarkSurface
            ? theme.rankTextColorDark || theme.textAccentDarkColor
            : theme.rankTextColor || theme.textAccentColor,
        }
      : undefined;

  return (
    <motion.div
      initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.96 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
      data-dsb-role-badge={role}
      className={`inline-flex items-center ${s.wrapper} ${className}`}
    >
      {/* Avatar with free mini emblem overlay OR standalone free-floating role crest */}
      {avatarUrl ? (
        <div className="relative shrink-0">
          <img
            src={avatarUrl}
            alt={cleanName || theme.label}
            className={`${s.avatar} rounded-full object-cover ring-2 ring-offset-1 ring-offset-white/80`}
            style={{ boxShadow: `0 0 0 2px ${theme.mid}` }}
          />
          <span
            className="absolute -bottom-1 -right-1 drop-shadow-[0_2px_4px_rgba(0,0,0,0.35)]"
            aria-hidden="true"
          >
            <RoleSymbolSvg
              role={role}
              customAccentColor={effectiveAccent}
              className={s.miniSymbol}
              animated={false}
            />
          </span>
        </div>
      ) : (
        <div className="relative shrink-0 flex items-center justify-center">
          <RoleSymbolSvg
            role={role}
            customAccentColor={effectiveAccent}
            className={`${s.symbol} drop-shadow-[0_3px_8px_rgba(0,0,0,0.26)]`}
          />
        </div>
      )}

      {/* Text block */}
      <div className="min-w-0 flex flex-col leading-tight">
        <div className="flex items-center gap-2 flex-wrap">
          <span
            data-dsb-role-label={role}
            data-preserve-surface={isRoleCustomHex || isRoleRainbow ? 'true' : undefined}
            className={`${
              cleanName
                ? `truncate font-bold tracking-tight ${s.label}`
                : `whitespace-nowrap font-role-fraktur leading-[1.12] ${s.roleLabel}`
            } ${customLabelColorClass}`}
            style={
              isRoleRainbow
                ? undefined
                : isRoleCustomHex
                  ? roleCustomLabelStyle
                  : isCustomLabelRole
                    ? undefined
                    : { color: theme.primary }
            }
          >
            {cleanName || theme.label}
          </span>
          {cleanTag && (
            <span
              data-dsb-role-tag={role}
              data-preserve-surface={isRoleCustomHex || isRoleRainbow ? 'true' : undefined}
              className={`font-mono font-semibold uppercase tracking-wider rounded-md border ${s.tag} ${customTagClass}`}
              style={
                isRoleCustomHex || isRoleRainbow
                  ? roleCustomTagStyle
                  : isCustomLabelRole
                    ? undefined
                    : {
                        backgroundColor: `${theme.primary}14`,
                        borderColor: `${theme.primary}30`,
                        color: theme.primary,
                      }
              }
            >
              {cleanTag}
            </span>
          )}
        </div>
        {(cleanName || showCodename) && (
          <span className={`font-medium text-slate-600 truncate ${s.sub}`}>
            {cleanName && showCodename ? (
              <>
                <span
                  data-dsb-role-label={role}
                  data-preserve-surface={isRoleCustomHex || isRoleRainbow ? 'true' : undefined}
                  className={`font-role-fraktur ${s.subRole} ${customLabelColorClass}`}
                  style={isRoleCustomHex ? roleCustomLabelStyle : undefined}
                >
                  {theme.label}
                </span>
                {' · '}
                {theme.codename}
              </>
            ) : cleanName ? (
              <span
                data-dsb-role-label={role}
                data-preserve-surface={isRoleCustomHex || isRoleRainbow ? 'true' : undefined}
                className={`font-role-fraktur ${s.subRole} ${customLabelColorClass}`}
                style={isRoleCustomHex ? roleCustomLabelStyle : undefined}
              >
                {theme.label}
              </span>
            ) : (
              theme.codename
            )}
          </span>
        )}
      </div>
    </motion.div>
  );
};
