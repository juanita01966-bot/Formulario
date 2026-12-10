import React, { useMemo, useState } from 'react';
import { Check, Sparkles, Wand2 } from 'lucide-react';

export type AvatarBackgroundId =
  | 'obsidiana-oro'
  | 'borgona-real'
  | 'esmeralda'
  | 'grafito'
  | 'marfil-calido'
  | 'zafiro-noche';

export type AvatarSkinToneId =
  | 'porcelana'
  | 'marfil'
  | 'trigueno'
  | 'canela'
  | 'bronce'
  | 'ebano';

export type AvatarHairStyleId =
  | 'corto-ejecutivo'
  | 'ondulado'
  | 'largo'
  | 'recogido'
  | 'moderno'
  | 'rapado';

export type AvatarHairColorId =
  | 'negro'
  | 'castano'
  | 'dorado'
  | 'cobrizo'
  | 'plateado'
  | 'chocolate';

export type AvatarAccessoryId =
  | 'traje-ejecutivo'
  | 'blazer-elegante'
  | 'gafas-modernas'
  | 'corona-royal'
  | 'ninguno';

export type AvatarExpressionId = 'sonrisa-calida' | 'confianza' | 'sereno';

export interface AvatarConfig {
  background: AvatarBackgroundId;
  skinTone: AvatarSkinToneId;
  hairStyle: AvatarHairStyleId;
  hairColor: AvatarHairColorId;
  accessory: AvatarAccessoryId;
  expression: AvatarExpressionId;
}

export interface AvatarPreset {
  id: string;
  name: string;
  tagline: string;
  config: AvatarConfig;
}

export const AVATAR_PRESETS: AvatarPreset[] = [
  {
    id: 'ejecutivo-royal',
    name: 'Ejecutivo Royal',
    tagline: 'Porte directivo',
    config: {
      background: 'obsidiana-oro',
      skinTone: 'trigueno',
      hairStyle: 'corto-ejecutivo',
      hairColor: 'negro',
      accessory: 'traje-ejecutivo',
      expression: 'confianza',
    },
  },
  {
    id: 'elegancia-clasica',
    name: 'Elegancia Clásica',
    tagline: 'Distinción atemporal',
    config: {
      background: 'borgona-real',
      skinTone: 'marfil',
      hairStyle: 'recogido',
      hairColor: 'chocolate',
      accessory: 'blazer-elegante',
      expression: 'sonrisa-calida',
    },
  },
  {
    id: 'dorado-imperial',
    name: 'Dorado Imperial',
    tagline: 'Sello supremo',
    config: {
      background: 'obsidiana-oro',
      skinTone: 'canela',
      hairStyle: 'ondulado',
      hairColor: 'dorado',
      accessory: 'corona-royal',
      expression: 'confianza',
    },
  },
  {
    id: 'urbano-moderno',
    name: 'Urbano Moderno',
    tagline: 'Estilo vanguardista',
    config: {
      background: 'zafiro-noche',
      skinTone: 'bronce',
      hairStyle: 'moderno',
      hairColor: 'negro',
      accessory: 'gafas-modernas',
      expression: 'sonrisa-calida',
    },
  },
  {
    id: 'minimalista-pro',
    name: 'Minimalista Pro',
    tagline: 'Sobrio y limpio',
    config: {
      background: 'grafito',
      skinTone: 'porcelana',
      hairStyle: 'rapado',
      hairColor: 'plateado',
      accessory: 'ninguno',
      expression: 'sereno',
    },
  },
  {
    id: 'creativo',
    name: 'Creativo',
    tagline: 'Carisma cálido',
    config: {
      background: 'esmeralda',
      skinTone: 'trigueno',
      hairStyle: 'largo',
      hairColor: 'cobrizo',
      accessory: 'blazer-elegante',
      expression: 'sonrisa-calida',
    },
  },
];

interface BackgroundSpec {
  id: AvatarBackgroundId;
  label: string;
  stopA: string;
  stopB: string;
  glow: string;
  ring: string;
  swatch: string;
}

const BACKGROUNDS: BackgroundSpec[] = [
  {
    id: 'obsidiana-oro',
    label: 'Obsidiana Oro',
    stopA: '#2B2113',
    stopB: '#0D0B0E',
    glow: '#E8BD55',
    ring: '#F4CA73',
    swatch: 'linear-gradient(135deg, #0E0D11 0%, #3A2A10 55%, #E8BD55 100%)',
  },
  {
    id: 'borgona-real',
    label: 'Borgoña Real',
    stopA: '#8B152B',
    stopB: '#330610',
    glow: '#F2B880',
    ring: '#E8C27A',
    swatch: 'linear-gradient(135deg, #3D0712 0%, #8B152B 65%, #C93A52 100%)',
  },
  {
    id: 'esmeralda',
    label: 'Esmeralda',
    stopA: '#135E4B',
    stopB: '#072720',
    glow: '#7CE0C3',
    ring: '#D8B76A',
    swatch: 'linear-gradient(135deg, #072720 0%, #135E4B 65%, #278C72 100%)',
  },
  {
    id: 'grafito',
    label: 'Grafito',
    stopA: '#434652',
    stopB: '#181A20',
    glow: '#C5CBD8',
    ring: '#D4B678',
    swatch: 'linear-gradient(135deg, #181A20 0%, #3E424E 65%, #6B7080 100%)',
  },
  {
    id: 'marfil-calido',
    label: 'Marfil Cálido',
    stopA: '#F7EFE2',
    stopB: '#DCC7A9',
    glow: '#FFFDF8',
    ring: '#B88428',
    swatch: 'linear-gradient(135deg, #FAF4EA 0%, #E7D4BA 65%, #C8A575 100%)',
  },
  {
    id: 'zafiro-noche',
    label: 'Zafiro Noche',
    stopA: '#1B3E78',
    stopB: '#091530',
    glow: '#87B5F8',
    ring: '#E2C074',
    swatch: 'linear-gradient(135deg, #091530 0%, #1B3E78 65%, #3465B2 100%)',
  },
];

interface SkinToneSpec {
  id: AvatarSkinToneId;
  label: string;
  base: string;
  shadow: string;
  blush: string;
}

const SKIN_TONES: SkinToneSpec[] = [
  { id: 'porcelana', label: 'Porcelana', base: '#F7DEC8', shadow: '#DFB796', blush: '#E99B8C' },
  { id: 'marfil', label: 'Cálido Claro', base: '#EBC29F', shadow: '#CF9A72', blush: '#DE8E79' },
  { id: 'trigueno', label: 'Trigueño', base: '#D69E73', shadow: '#B57B50', blush: '#C97862' },
  { id: 'canela', label: 'Canela', base: '#B5774D', shadow: '#915732', blush: '#A85D49' },
  { id: 'bronce', label: 'Bronce', base: '#8B5434', shadow: '#693B20', blush: '#874534' },
  { id: 'ebano', label: 'Ébano', base: '#5E3824', shadow: '#412314', blush: '#683526' },
];

interface HairStyleSpec {
  id: AvatarHairStyleId;
  label: string;
}

const HAIR_STYLES: HairStyleSpec[] = [
  { id: 'corto-ejecutivo', label: 'Corto Ejecutivo' },
  { id: 'ondulado', label: 'Ondulado' },
  { id: 'largo', label: 'Largo' },
  { id: 'recogido', label: 'Recogido' },
  { id: 'moderno', label: 'Moderno' },
  { id: 'rapado', label: 'Rapado' },
];

interface HairColorSpec {
  id: AvatarHairColorId;
  label: string;
  base: string;
  highlight: string;
  dark: string;
}

const HAIR_COLORS: HairColorSpec[] = [
  { id: 'negro', label: 'Negro', base: '#1B181C', highlight: '#3B3640', dark: '#0E0C10' },
  { id: 'castano', label: 'Castaño', base: '#553523', highlight: '#7D533A', dark: '#382115' },
  { id: 'dorado', label: 'Dorado', base: '#C79848', highlight: '#E8C57B', dark: '#946B28' },
  { id: 'cobrizo', label: 'Cobrizo', base: '#943E24', highlight: '#C25E3E', dark: '#662614' },
  { id: 'plateado', label: 'Plateado', base: '#9BA3AE', highlight: '#CDD4DF', dark: '#6C737E' },
  { id: 'chocolate', label: 'Chocolate', base: '#341E15', highlight: '#593728', dark: '#20110B' },
];

interface AccessorySpec {
  id: AvatarAccessoryId;
  label: string;
}

const ACCESSORIES: AccessorySpec[] = [
  { id: 'traje-ejecutivo', label: 'Traje Ejecutivo' },
  { id: 'blazer-elegante', label: 'Blazer Elegante' },
  { id: 'gafas-modernas', label: 'Gafas Modernas' },
  { id: 'corona-royal', label: 'Corona Royal' },
  { id: 'ninguno', label: 'Sin accesorio' },
];

interface ExpressionSpec {
  id: AvatarExpressionId;
  label: string;
}

const EXPRESSIONS: ExpressionSpec[] = [
  { id: 'sonrisa-calida', label: 'Sonrisa cálida' },
  { id: 'confianza', label: 'Confianza' },
  { id: 'sereno', label: 'Sereno' },
];

const BG_MAP = new Map(BACKGROUNDS.map((item) => [item.id, item]));
const SKIN_MAP = new Map(SKIN_TONES.map((item) => [item.id, item]));
const HAIR_COLOR_MAP = new Map(HAIR_COLORS.map((item) => [item.id, item]));

function encodeSvgToBase64(svg: string): string {
  if (typeof window !== 'undefined' && typeof window.btoa === 'function') {
    const bytes = new TextEncoder().encode(svg);
    let binary = '';
    for (let i = 0; i < bytes.length; i += 1) {
      binary += String.fromCharCode(bytes[i]);
    }
    return window.btoa(binary);
  }
  // Fallback for non-DOM environments
  return btoa(unescape(encodeURIComponent(svg)));
}

function renderBackHair(style: AvatarHairStyleId, hair: HairColorSpec): string {
  switch (style) {
    case 'largo':
      return `<path d="M68 112 C62 152 62 198 72 232 L184 232 C194 198 194 152 188 112 C184 72 162 50 128 50 C94 50 72 72 68 112 Z" fill="${hair.dark}"/><path d="M74 116 C70 154 72 194 82 224 L174 224 C184 194 186 154 182 116 Z" fill="${hair.base}"/>`;
    case 'ondulado':
      return `<path d="M70 108 C58 134 62 168 74 194 C80 206 88 214 96 216 L160 216 C168 214 176 206 182 194 C194 168 198 134 186 108 C180 70 158 50 128 50 C98 50 76 70 70 108 Z" fill="${hair.dark}"/><path d="M76 112 C66 138 72 168 84 192 L172 192 C184 168 190 138 180 112 Z" fill="${hair.base}"/>`;
    case 'recogido':
      return `<circle cx="128" cy="54" r="24" fill="${hair.dark}"/><circle cx="128" cy="52" r="20" fill="${hair.base}"/><path d="M114 44 C122 36 136 36 144 44" stroke="${hair.highlight}" stroke-width="3" stroke-linecap="round" fill="none"/><path d="M108 66 Q128 74 148 66" stroke="#E8BD55" stroke-width="3.5" stroke-linecap="round" fill="none"/>`;
    default:
      return '';
  }
}

function renderFrontHair(style: AvatarHairStyleId, hair: HairColorSpec): string {
  switch (style) {
    case 'corto-ejecutivo':
      return `<path d="M78 112 C76 80 94 56 128 56 C162 56 180 80 178 112 C175 94 164 84 148 80 C134 77 112 78 96 86 C86 91 81 100 78 112 Z" fill="${hair.base}"/><path d="M92 78 C110 66 138 64 160 74" stroke="${hair.highlight}" stroke-width="4" stroke-linecap="round" fill="none" opacity="0.7"/>`;
    case 'ondulado':
      return `<path d="M76 116 C74 78 95 54 128 54 C161 54 182 78 180 116 C174 96 164 86 150 83 C136 80 120 82 106 88 C92 94 82 102 76 116 Z" fill="${hair.base}"/><path d="M84 96 C98 76 122 66 154 74" stroke="${hair.highlight}" stroke-width="4.5" stroke-linecap="round" fill="none" opacity="0.65"/>`;
    case 'largo':
      return `<path d="M76 118 C75 76 96 54 128 54 C160 54 181 76 180 118 C172 94 156 80 128 78 C100 80 84 94 76 118 Z" fill="${hair.base}"/><path d="M128 56 L128 78" stroke="${hair.dark}" stroke-width="2" opacity="0.45"/><path d="M90 86 C102 72 114 66 124 66" stroke="${hair.highlight}" stroke-width="3.5" stroke-linecap="round" fill="none" opacity="0.65"/>`;
    case 'recogido':
      return `<path d="M79 112 C79 78 98 58 128 58 C158 58 177 78 177 112 C169 92 152 82 128 82 C104 82 87 92 79 112 Z" fill="${hair.base}"/><path d="M96 76 C114 66 142 66 160 76" stroke="${hair.highlight}" stroke-width="3.5" stroke-linecap="round" fill="none" opacity="0.65"/>`;
    case 'moderno':
      return `<path d="M79 112 C77 82 88 54 124 50 C158 46 184 68 180 108 C174 88 160 78 140 77 C120 76 106 86 92 92 C85 95 81 102 79 112 Z" fill="${hair.base}"/><path d="M98 66 C118 54 146 54 166 68" stroke="${hair.highlight}" stroke-width="5" stroke-linecap="round" fill="none" opacity="0.72"/>`;
    case 'rapado':
      return `<path d="M82 108 C82 78 100 60 128 60 C156 60 174 78 174 108 C166 90 150 82 128 82 C106 82 90 90 82 108 Z" fill="${hair.base}" opacity="0.58"/>`;
  }
}

function renderAttire(accessory: AvatarAccessoryId): string {
  switch (accessory) {
    case 'traje-ejecutivo':
      return `
        <path d="M46 256 C50 206 80 186 128 186 C176 186 206 206 210 256 Z" fill="#181920"/>
        <path d="M104 188 L128 232 L152 188 Z" fill="#FAF6EE"/>
        <path d="M122 196 L134 196 L137 238 L128 250 L119 238 Z" fill="#C88A2B"/>
        <path d="M121 194 L135 194 L132 203 L124 203 Z" fill="#F4CA73"/>
        <path d="M104 188 L88 214 L106 220 L122 252" fill="#252732" stroke="#363948" stroke-width="1.5"/>
        <path d="M152 188 L168 214 L150 220 L134 252" fill="#252732" stroke="#363948" stroke-width="1.5"/>
      `;
    case 'blazer-elegante':
      return `
        <path d="M48 256 C52 208 82 188 128 188 C174 188 204 208 208 256 Z" fill="#2D1922"/>
        <path d="M104 189 C112 204 120 218 128 228 C136 218 144 204 152 189 Z" fill="#F8EFE4"/>
        <path d="M102 189 L88 220 L105 224 L120 256" fill="#442332" stroke="#6B3A4E" stroke-width="1.4"/>
        <path d="M154 189 L168 220 L151 224 L136 256" fill="#442332" stroke="#6B3A4E" stroke-width="1.4"/>
        <circle cx="128" cy="214" r="4.5" fill="#F4CA73" stroke="#9C6B19" stroke-width="1.2"/>
      `;
    case 'corona-royal':
      return `
        <path d="M46 256 C50 206 80 186 128 186 C176 186 206 206 210 256 Z" fill="#24170D"/>
        <path d="M104 188 L128 226 L152 188 Z" fill="#FDF6E2"/>
        <path d="M102 188 L88 218 L128 242 L168 218 L154 188" fill="none" stroke="#E8BD55" stroke-width="3" stroke-linejoin="round"/>
      `;
    case 'gafas-modernas':
      return `
        <path d="M48 256 C52 208 82 188 128 188 C174 188 204 208 208 256 Z" fill="#1F2937"/>
        <path d="M105 188 L128 218 L151 188 Z" fill="#F3F4F6"/>
        <path d="M105 188 L95 212 L128 224 L161 212 L151 188" fill="none" stroke="#4B5563" stroke-width="2"/>
      `;
    case 'ninguno':
    default:
      return `
        <path d="M50 256 C54 210 84 190 128 190 C172 190 202 210 206 256 Z" fill="#2A2628"/>
        <path d="M104 189 C110 202 146 202 152 189" fill="none" stroke="#453F43" stroke-width="4" stroke-linecap="round"/>
      `;
  }
}

function renderExpression(expression: AvatarExpressionId, hair: HairColorSpec): string {
  const browColor = hair.id === 'dorado' ? '#7E5E2A' : hair.dark;
  switch (expression) {
    case 'confianza':
      return `
        <path d="M96 112 Q107 106 118 111" stroke="${browColor}" stroke-width="3.2" stroke-linecap="round" fill="none"/>
        <path d="M138 110 Q149 105 160 111" stroke="${browColor}" stroke-width="3.2" stroke-linecap="round" fill="none"/>
        <ellipse cx="107" cy="124" rx="5.2" ry="5.5" fill="#1D1614"/>
        <ellipse cx="149" cy="124" rx="5.2" ry="5.5" fill="#1D1614"/>
        <circle cx="109" cy="122" r="1.8" fill="#FFFFFF"/>
        <circle cx="151" cy="122" r="1.8" fill="#FFFFFF"/>
        <path d="M116 151 Q130 158 143 148" stroke="#6B3426" stroke-width="3.2" stroke-linecap="round" fill="none"/>
      `;
    case 'sereno':
      return `
        <path d="M96 113 Q107 110 118 113" stroke="${browColor}" stroke-width="2.8" stroke-linecap="round" fill="none"/>
        <path d="M138 113 Q149 110 160 113" stroke="${browColor}" stroke-width="2.8" stroke-linecap="round" fill="none"/>
        <ellipse cx="107" cy="125" rx="4.8" ry="4.5" fill="#1D1614"/>
        <ellipse cx="149" cy="125" rx="4.8" ry="4.5" fill="#1D1614"/>
        <circle cx="108.6" cy="123.5" r="1.5" fill="#FFFFFF"/>
        <circle cx="150.6" cy="123.5" r="1.5" fill="#FFFFFF"/>
        <path d="M118 151 Q128 154 138 151" stroke="#6B3426" stroke-width="2.8" stroke-linecap="round" fill="none"/>
      `;
    case 'sonrisa-calida':
    default:
      return `
        <path d="M96 111 Q107 106 118 111" stroke="${browColor}" stroke-width="3" stroke-linecap="round" fill="none"/>
        <path d="M138 111 Q149 106 160 111" stroke="${browColor}" stroke-width="3" stroke-linecap="round" fill="none"/>
        <ellipse cx="107" cy="124" rx="5.2" ry="5.6" fill="#1D1614"/>
        <ellipse cx="149" cy="124" rx="5.2" ry="5.6" fill="#1D1614"/>
        <circle cx="109" cy="122" r="1.9" fill="#FFFFFF"/>
        <circle cx="151" cy="122" r="1.9" fill="#FFFFFF"/>
        <path d="M113 148 Q128 161 143 148" stroke="#6B3426" stroke-width="3.2" stroke-linecap="round" fill="none"/>
        <path d="M117 150 Q128 157 139 150" fill="#FFF8F0" opacity="0.85"/>
      `;
  }
}

function renderAccessoryOverlay(accessory: AvatarAccessoryId): string {
  if (accessory === 'gafas-modernas') {
    return `
      <g>
        <rect x="88" y="114" width="35" height="22" rx="9" fill="#FFFFFF" fill-opacity="0.14" stroke="#E5B95C" stroke-width="3"/>
        <rect x="133" y="114" width="35" height="22" rx="9" fill="#FFFFFF" fill-opacity="0.14" stroke="#E5B95C" stroke-width="3"/>
        <path d="M123 123 Q128 120 133 123" stroke="#E5B95C" stroke-width="2.8" fill="none"/>
        <line x1="80" y1="122" x2="88" y2="122" stroke="#E5B95C" stroke-width="2.5"/>
        <line x1="168" y1="122" x2="176" y2="122" stroke="#E5B95C" stroke-width="2.5"/>
      </g>
    `;
  }
  if (accessory === 'corona-royal') {
    return `
      <g>
        <path d="M96 66 L102 41 L117 54 L128 34 L139 54 L154 41 L160 66 Z" fill="#F4CA73" stroke="#9E6E16" stroke-width="2.2" stroke-linejoin="round"/>
        <rect x="96" y="64" width="64" height="8" rx="3" fill="#D4A034" stroke="#8C5F10" stroke-width="1.6"/>
        <circle cx="128" cy="33" r="3.4" fill="#FFF4D2" stroke="#9E6E16" stroke-width="1.2"/>
        <circle cx="102" cy="40" r="2.6" fill="#FFF4D2" stroke="#9E6E16" stroke-width="1.1"/>
        <circle cx="154" cy="40" r="2.6" fill="#FFF4D2" stroke="#9E6E16" stroke-width="1.1"/>
        <circle cx="128" cy="68" r="2.2" fill="#9E1B2E"/>
      </g>
    `;
  }
  return '';
}

/**
 * Generates a compact, deterministic, XSS-free `data:image/svg+xml;base64,...` avatar URL.
 * All geometry and color tokens are resolved from internal allowlists (no raw user text).
 */
export function buildAvatarSvgDataUrl(config: AvatarConfig): string {
  const bg = BG_MAP.get(config.background) ?? BACKGROUNDS[0];
  const skin = SKIN_MAP.get(config.skinTone) ?? SKIN_TONES[2];
  const hair = HAIR_COLOR_MAP.get(config.hairColor) ?? HAIR_COLORS[0];

  const svg = [
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256" width="256" height="256">',
    '<defs>',
    `<radialGradient id="bg" cx="50%" cy="32%" r="72%">`,
    `<stop offset="0%" stop-color="${bg.stopA}"/>`,
    `<stop offset="100%" stop-color="${bg.stopB}"/>`,
    '</radialGradient>',
    `<radialGradient id="halo" cx="50%" cy="40%" r="48%">`,
    `<stop offset="0%" stop-color="${bg.glow}" stop-opacity="0.28"/>`,
    `<stop offset="100%" stop-color="${bg.glow}" stop-opacity="0"/>`,
    '</radialGradient>',
    '<clipPath id="circleClip"><circle cx="128" cy="128" r="126"/></clipPath>',
    '</defs>',
    '<g clip-path="url(#circleClip)">',
    '<rect width="256" height="256" fill="url(#bg)"/>',
    '<circle cx="128" cy="112" r="98" fill="url(#halo)"/>',
    renderBackHair(config.hairStyle, hair),
    renderAttire(config.accessory),
    // Neck + soft chin shadow
    `<rect x="111" y="160" width="34" height="38" rx="14" fill="${skin.base}"/>`,
    `<path d="M111 168 Q128 182 145 168 L145 178 Q128 190 111 178 Z" fill="${skin.shadow}" opacity="0.55"/>`,
    // Ears
    `<ellipse cx="81" cy="128" rx="8.5" ry="12" fill="${skin.base}"/>`,
    `<ellipse cx="175" cy="128" rx="8.5" ry="12" fill="${skin.base}"/>`,
    `<ellipse cx="82" cy="128" rx="4" ry="6.5" fill="${skin.shadow}" opacity="0.45"/>`,
    `<ellipse cx="174" cy="128" rx="4" ry="6.5" fill="${skin.shadow}" opacity="0.45"/>`,
    // Head
    `<rect x="84" y="72" width="88" height="104" rx="44" fill="${skin.base}"/>`,
    // Subtle cheek warmth
    `<ellipse cx="98" cy="138" rx="9" ry="5.5" fill="${skin.blush}" opacity="0.28"/>`,
    `<ellipse cx="158" cy="138" rx="9" ry="5.5" fill="${skin.blush}" opacity="0.28"/>`,
    // Subtle nose
    `<path d="M128 124 L125 137 Q128 140 132 137" stroke="${skin.shadow}" stroke-width="2.2" stroke-linecap="round" fill="none"/>`,
    renderExpression(config.expression, hair),
    renderFrontHair(config.hairStyle, hair),
    renderAccessoryOverlay(config.accessory),
    '</g>',
    `<circle cx="128" cy="128" r="124" fill="none" stroke="${bg.ring}" stroke-width="4" stroke-opacity="0.55"/>`,
    '</svg>',
  ].join('');

  return `data:image/svg+xml;base64,${encodeSvgToBase64(svg)}`;
}

export interface AvatarStudioBuilderProps {
  onApply: (avatarDataUrl: string) => void | Promise<void>;
  initialPresetIndex?: number;
  applyLabel?: string;
  applying?: boolean;
  compact?: boolean;
}

export const AvatarStudioBuilder: React.FC<AvatarStudioBuilderProps> = ({
  onApply,
  initialPresetIndex = 0,
  applyLabel = 'Usar este avatar',
  applying = false,
  compact = false,
}) => {
  const safeInitialIndex =
    initialPresetIndex >= 0 && initialPresetIndex < AVATAR_PRESETS.length
      ? initialPresetIndex
      : 0;

  const [config, setConfig] = useState<AvatarConfig>(() => ({
    ...AVATAR_PRESETS[safeInitialIndex].config,
  }));
  const [activePresetId, setActivePresetId] = useState<string | null>(
    AVATAR_PRESETS[safeInitialIndex].id
  );
  const [submitting, setSubmitting] = useState(false);

  const previewUrl = useMemo(() => buildAvatarSvgDataUrl(config), [config]);

  const presetPreviews = useMemo(
    () =>
      AVATAR_PRESETS.map((preset) => ({
        preset,
        url: buildAvatarSvgDataUrl(preset.config),
      })),
    []
  );

  const updateTrait = <K extends keyof AvatarConfig>(key: K, value: AvatarConfig[K]) => {
    setActivePresetId(null);
    setConfig((prev) => ({ ...prev, [key]: value }));
  };

  const handleSelectPreset = (preset: AvatarPreset) => {
    setActivePresetId(preset.id);
    setConfig({ ...preset.config });
  };

  const handleApplyClick = async () => {
    if (applying || submitting) return;
    setSubmitting(true);
    try {
      await onApply(previewUrl);
    } finally {
      setSubmitting(false);
    }
  };

  const isBusy = applying || submitting;

  return (
    <div className={compact ? 'space-y-4' : 'space-y-5'}>
      {/* Live preview + quick apply bar */}
      <div className="flex flex-col sm:flex-row items-center gap-4 rounded-2xl border border-[#E6D5BF] bg-[#FAF4EA]/80 p-3.5 sm:p-4">
        <div
          data-preserve-surface="true"
          className="relative shrink-0 rounded-full p-1 bg-gradient-to-tr from-[#9E6F16] via-[#F4CA73] to-[#C88A2B] shadow-[0_12px_28px_-8px_rgba(184,134,30,0.45)]"
        >
          <img
            src={previewUrl}
            alt="Vista previa del avatar personalizado"
            className={`${compact ? 'h-20 w-20' : 'h-24 w-24 sm:h-28 sm:w-28'} rounded-full object-cover block`}
          />
        </div>

        <div className="flex-1 min-w-0 text-center sm:text-left space-y-2">
          <div>
            <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-[0.14em] text-[#9A6B16]">
              <Sparkles className="h-3 w-3 shrink-0" />
              Estudio de Avatar Royal
            </span>
            <p className="text-xs text-[#6B5040] mt-0.5 leading-snug">
              Elige un estilo predefinido o personaliza fondo, piel, cabello, accesorio y expresión.
            </p>
          </div>

          <button
            type="button"
            disabled={isBusy}
            onClick={handleApplyClick}
            data-preserve-surface="true"
            className="inline-flex min-h-[42px] w-full sm:w-auto items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#A6731A] via-[#E8BD55] to-[#B88324] px-5 py-2 text-xs font-extrabold text-[#1A0E08] shadow-[0_8px_20px_-6px_rgba(184,134,30,0.55)] hover:brightness-105 active:scale-[0.99] transition-all cursor-pointer disabled:opacity-60"
          >
            <Wand2 className="h-3.5 w-3.5 shrink-0" />
            {isBusy ? 'Aplicando avatar...' : applyLabel}
          </button>
        </div>
      </div>

      {/* 6 Predefined Styles */}
      <div className="space-y-2">
        <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#6B5040]">
          Estilos rápidos
        </p>
        <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
          {presetPreviews.map(({ preset, url }) => {
            const isSelected = activePresetId === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                disabled={isBusy}
                onClick={() => handleSelectPreset(preset)}
                className={`group flex flex-col items-center gap-1.5 rounded-2xl border p-2 text-center transition-all cursor-pointer disabled:opacity-60 ${
                  isSelected
                    ? 'border-[#C88A2B] bg-[#FFF8E7] ring-2 ring-[#C88A2B]/35 shadow-sm'
                    : 'border-[#E6D5BF] bg-white/80 hover:border-[#C88A2B]/60'
                }`}
              >
                <img
                  src={url}
                  alt={preset.name}
                  className="h-11 w-11 rounded-full object-cover shadow-xs group-hover:scale-105 transition-transform"
                />
                <span className="text-[10.5px] font-bold leading-tight text-[#2C1B12] line-clamp-2">
                  {preset.name}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Editable Traits */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        {/* Fondo */}
        <div className="rounded-2xl border border-[#E6D5BF] bg-white/75 p-3 space-y-2">
          <span className="text-[11px] font-bold uppercase tracking-[0.11em] text-[#6B5040] block">
            Fondo
          </span>
          <div className="grid grid-cols-3 gap-1.5">
            {BACKGROUNDS.map((bg) => {
              const selected = config.background === bg.id;
              return (
                <button
                  key={bg.id}
                  type="button"
                  disabled={isBusy}
                  onClick={() => updateTrait('background', bg.id)}
                  className={`flex items-center gap-1.5 rounded-xl border px-2 py-1.5 text-left transition-all cursor-pointer ${
                    selected
                      ? 'border-[#C88A2B] bg-[#FFF8E7] ring-1 ring-[#C88A2B]/40'
                      : 'border-[#E6D5BF] bg-white/80 hover:border-[#C88A2B]/50'
                  }`}
                >
                  <span
                    data-preserve-surface="true"
                    className="h-4 w-4 shrink-0 rounded-full border border-black/15 shadow-inner"
                    style={{ background: bg.swatch }}
                  />
                  <span className="text-[10.5px] font-semibold text-[#2C1B12] truncate">
                    {bg.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Tono de piel */}
        <div className="rounded-2xl border border-[#E6D5BF] bg-white/75 p-3 space-y-2">
          <span className="text-[11px] font-bold uppercase tracking-[0.11em] text-[#6B5040] block">
            Tono de piel
          </span>
          <div className="flex flex-wrap items-center gap-2 pt-0.5">
            {SKIN_TONES.map((tone) => {
              const selected = config.skinTone === tone.id;
              return (
                <button
                  key={tone.id}
                  type="button"
                  disabled={isBusy}
                  title={tone.label}
                  aria-label={`Tono de piel ${tone.label}`}
                  onClick={() => updateTrait('skinTone', tone.id)}
                  data-preserve-surface="true"
                  className={`relative flex h-9 w-9 items-center justify-center rounded-full border-2 transition-transform cursor-pointer ${
                    selected
                      ? 'border-[#C88A2B] scale-110 shadow-[0_0_0_3px_rgba(200,138,43,0.3)]'
                      : 'border-black/15 hover:scale-105'
                  }`}
                  style={{ backgroundColor: tone.base }}
                >
                  {selected && <Check className="h-4 w-4 text-[#1A0E08] drop-shadow-xs" />}
                </button>
              );
            })}
          </div>
        </div>

        {/* Cabello */}
        <div className="rounded-2xl border border-[#E6D5BF] bg-white/75 p-3 space-y-2">
          <span className="text-[11px] font-bold uppercase tracking-[0.11em] text-[#6B5040] block">
            Cabello
          </span>
          <div className="flex flex-wrap gap-1.5">
            {HAIR_STYLES.map((style) => {
              const selected = config.hairStyle === style.id;
              return (
                <button
                  key={style.id}
                  type="button"
                  disabled={isBusy}
                  onClick={() => updateTrait('hairStyle', style.id)}
                  className={`rounded-xl border px-2.5 py-1.5 text-[11px] font-semibold transition-all cursor-pointer ${
                    selected
                      ? 'border-[#C88A2B] bg-[#FFF8E7] text-[#5A3B08] ring-1 ring-[#C88A2B]/40'
                      : 'border-[#E6D5BF] bg-white/80 text-[#4E382B] hover:border-[#C88A2B]/50'
                  }`}
                >
                  {style.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Color de cabello */}
        <div className="rounded-2xl border border-[#E6D5BF] bg-white/75 p-3 space-y-2">
          <span className="text-[11px] font-bold uppercase tracking-[0.11em] text-[#6B5040] block">
            Color de cabello
          </span>
          <div className="flex flex-wrap items-center gap-2 pt-0.5">
            {HAIR_COLORS.map((color) => {
              const selected = config.hairColor === color.id;
              return (
                <button
                  key={color.id}
                  type="button"
                  disabled={isBusy}
                  title={color.label}
                  aria-label={`Color de cabello ${color.label}`}
                  onClick={() => updateTrait('hairColor', color.id)}
                  data-preserve-surface="true"
                  className={`relative flex h-9 w-9 items-center justify-center rounded-full border-2 transition-transform cursor-pointer ${
                    selected
                      ? 'border-[#C88A2B] scale-110 shadow-[0_0_0_3px_rgba(200,138,43,0.3)]'
                      : 'border-black/20 hover:scale-105'
                  }`}
                  style={{
                    background: `linear-gradient(135deg, ${color.highlight} 0%, ${color.base} 60%, ${color.dark} 100%)`,
                  }}
                >
                  {selected && (
                    <Check
                      className={`h-4 w-4 ${
                        color.id === 'dorado' || color.id === 'plateado'
                          ? 'text-[#1A0E08]'
                          : 'text-white'
                      }`}
                    />
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Estilo / Accesorio */}
        <div className="rounded-2xl border border-[#E6D5BF] bg-white/75 p-3 space-y-2">
          <span className="text-[11px] font-bold uppercase tracking-[0.11em] text-[#6B5040] block">
            Estilo y accesorio
          </span>
          <div className="flex flex-wrap gap-1.5">
            {ACCESSORIES.map((acc) => {
              const selected = config.accessory === acc.id;
              return (
                <button
                  key={acc.id}
                  type="button"
                  disabled={isBusy}
                  onClick={() => updateTrait('accessory', acc.id)}
                  className={`rounded-xl border px-2.5 py-1.5 text-[11px] font-semibold transition-all cursor-pointer ${
                    selected
                      ? 'border-[#C88A2B] bg-[#FFF8E7] text-[#5A3B08] ring-1 ring-[#C88A2B]/40'
                      : 'border-[#E6D5BF] bg-white/80 text-[#4E382B] hover:border-[#C88A2B]/50'
                  }`}
                >
                  {acc.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Expresión */}
        <div className="rounded-2xl border border-[#E6D5BF] bg-white/75 p-3 space-y-2">
          <span className="text-[11px] font-bold uppercase tracking-[0.11em] text-[#6B5040] block">
            Expresión
          </span>
          <div className="flex flex-wrap gap-1.5">
            {EXPRESSIONS.map((expr) => {
              const selected = config.expression === expr.id;
              return (
                <button
                  key={expr.id}
                  type="button"
                  disabled={isBusy}
                  onClick={() => updateTrait('expression', expr.id)}
                  className={`rounded-xl border px-3 py-1.5 text-[11px] font-semibold transition-all cursor-pointer ${
                    selected
                      ? 'border-[#C88A2B] bg-[#FFF8E7] text-[#5A3B08] ring-1 ring-[#C88A2B]/40'
                      : 'border-[#E6D5BF] bg-white/80 text-[#4E382B] hover:border-[#C88A2B]/50'
                  }`}
                >
                  {expr.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
