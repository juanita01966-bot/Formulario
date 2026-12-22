import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useReducedMotion } from 'framer-motion';
import type { UserRole } from '../../types/app';
import { getRoleTheme, isRainbowAccent } from './roleTheme';
import type { DashboardSurfaceTheme } from './surfaceTheme';

function useIsMobileViewport(): boolean {
  const [isMobile, setIsMobile] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.matchMedia('(max-width: 767px)').matches : false
  );

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mq = window.matchMedia('(max-width: 767px)');
    const update = () => setIsMobile(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);

  return isMobile;
}

export interface DashboardBackdropProps {
  role?: UserRole | 'gateway';
  stage?: string;
  surfaceTheme?: DashboardSurfaceTheme;
  customAccentColor?: string | null;
  aiManagerAccentColor?: string | null;
}

type RgbTuple = [number, number, number];

interface AiCustomAccent {
  hex: string;
  mid: RgbTuple;
  bright: RgbTuple;
  deep: RgbTuple;
  hexBright: string;
  hexDeep: string;
}

const DEFAULT_AI_MANAGER_ACCENT_HEX = '#C8962E';
const HEX_COLOR_RE = /^#[0-9A-Fa-f]{6}$/;

function clampChannel(value: number): number {
  return Math.max(0, Math.min(255, Math.round(value)));
}

function mixRgb(a: RgbTuple, b: RgbTuple, t: number): RgbTuple {
  return [
    clampChannel(a[0] + (b[0] - a[0]) * t),
    clampChannel(a[1] + (b[1] - a[1]) * t),
    clampChannel(a[2] + (b[2] - a[2]) * t),
  ];
}

function rgbToHex([r, g, b]: RgbTuple): string {
  const toHex = (n: number) => clampChannel(n).toString(16).padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`.toUpperCase();
}

function rgba([r, g, b]: RgbTuple, alpha: number): string {
  return `rgba(${r}, ${g}, ${b}, ${Math.max(0, Math.min(1, alpha)).toFixed(3)})`;
}

function writeHslToRgbTuple(target: RgbTuple, hueDeg: number, satPct: number, lightPct: number): void {
  const h = ((hueDeg % 360) + 360) % 360;
  const s = Math.max(0, Math.min(100, satPct)) / 100;
  const l = Math.max(0, Math.min(100, lightPct)) / 100;
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = l - c / 2;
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
  target[0] = clampChannel((r1 + m) * 255);
  target[1] = clampChannel((g1 + m) * 255);
  target[2] = clampChannel((b1 + m) * 255);
}

function resolveCustomAiAccent(
  role: UserRole | 'gateway',
  accentHex?: string | null
): AiCustomAccent | null {
  if (role === 'gateway' || typeof accentHex !== 'string') return null;
  const normalized = accentHex.trim().toUpperCase();
  if (!HEX_COLOR_RE.test(normalized)) {
    return null;
  }
  if (role === 'ai_manager' && normalized === DEFAULT_AI_MANAGER_ACCENT_HEX) {
    return null;
  }

  const r = parseInt(normalized.slice(1, 3), 16);
  const g = parseInt(normalized.slice(3, 5), 16);
  const b = parseInt(normalized.slice(5, 7), 16);
  const mid: RgbTuple = [r, g, b];
  const luminance = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;

  // Lift darker accents for dark obsidian/sapphire legibility; deepen light accents for porcelain clarity
  const bright = mixRgb(mid, [255, 248, 232], luminance < 0.45 ? 0.44 : 0.26);
  const deep = mixRgb(mid, [24, 18, 16], luminance > 0.62 ? 0.44 : 0.22);

  return {
    hex: normalized,
    mid,
    bright,
    deep,
    hexBright: rgbToHex(bright),
    hexDeep: rgbToHex(deep),
  };
}

type ParticleKind = 'spark' | 'bokeh' | 'qr-shard';

interface EmberParticle {
  kind: ParticleKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  pushVx: number;
  pushVy: number;
  size: number;
  depth: number;
  alpha: number;
  maxAlpha: number;
  phase: number;
  freq: number;
  sway: number;
  rot: number;
  vRot: number;
  hueBucket: 0 | 1 | 2; // 0 = imperial gold, 1 = crimson flame, 2 = molten amber / custom accent
  life: number;
  maxLife: number;
}

interface BurstSpark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  maxLife: number;
  hueBucket: 0 | 1 | 2;
  alpha: number;
}

interface EnergyRipple {
  x: number;
  y: number;
  age: number;
  maxAge: number;
  maxRadius: number;
}

interface FlameTongue {
  xNorm: number;
  baseWidth: number;
  baseHeight: number;
  phase: number;
  freqA: number;
  freqB: number;
  lean: number;
  boost: number;
  hasInnerCore: boolean;
}

interface HeatRipple {
  xNorm: number;
  width: number;
  yProgress: number;
  speed: number;
  phase: number;
  alpha: number;
}

interface MoneyStack {
  x: number;
  y: number;
  baseVx: number;
  baseVy: number;
  ox: number;
  oy: number;
  ovx: number;
  ovy: number;
  depth: number;
  rot: number;
  vRot: number;
  rotBoost: number;
  tiltPhase: number;
  tiltSpeed: number;
  tiltBoost: number;
  glintPhase: number;
  glintFlash: number;
  swayPhase: number;
  swayFreq: number;
  swayAmp: number;
  strapVariant: 0 | 1 | 2; // 0 = gold, 1 = crimson, 2 = custom accent / gold
}

interface CircuitNodeSpec {
  svgX: number;
  svgY: number;
  stubX: number;
  stubY: number;
  isCrimson: boolean;
  phase: number;
  energy: number;
  surge: number;
}

interface EmberPalette {
  gold: RgbTuple;
  crimson: RgbTuple;
  amber: RgbTuple;
  core: RgbTuple;
  accent: RgbTuple;
  cursorHalo: RgbTuple;
  flameBase: RgbTuple;
  flameMid: RgbTuple;
  flameTip: RgbTuple;
  circuitGlow: RgbTuple;
  circuitSecondaryGlow: RgbTuple;
  additive: boolean;
  isLight: boolean;
  alphaScale: number;
  hasCustomAccent: boolean;
  isRainbow: boolean;
}

const CIRCUIT_NODE_COORDS: ReadonlyArray<{
  svgX: number;
  svgY: number;
  stubX: number;
  stubY: number;
  isCrimson: boolean;
}> = [
  // Top-Left cluster
  { svgX: 394, svgY: 135, stubX: 325, stubY: 135, isCrimson: false },
  { svgX: 219, svgY: 231, stubX: 132, stubY: 231, isCrimson: false },
  { svgX: 251, svgY: 81, stubX: 210, stubY: 122, isCrimson: false },
  { svgX: 165, svgY: 175, stubX: 110, stubY: 120, isCrimson: false },
  // Top-Right cluster
  { svgX: 1034, svgY: 155, stubX: 1096, stubY: 155, isCrimson: true },
  { svgX: 1210, svgY: 130, stubX: 1312, stubY: 130, isCrimson: false },
  { svgX: 1216, svgY: 265, stubX: 1305, stubY: 265, isCrimson: true },
  { svgX: 1264, svgY: 194, stubX: 1318, stubY: 140, isCrimson: false },
  // Bottom-Left cluster
  { svgX: 422, svgY: 741, stubX: 352, stubY: 741, isCrimson: true },
  { svgX: 254, svgY: 760, stubX: 148, stubY: 760, isCrimson: true },
  { svgX: 182, svgY: 697, stubX: 124, stubY: 755, isCrimson: false },
  // Bottom-Right cluster
  { svgX: 1010, svgY: 756, stubX: 1082, stubY: 756, isCrimson: false },
  { svgX: 1194, svgY: 762, stubX: 1295, stubY: 762, isCrimson: false },
  { svgX: 1242, svgY: 642, stubX: 1318, stubY: 642, isCrimson: true },
];

const MOBILE_CIRCUIT_NODE_INDICES = [0, 1, 4, 6, 8, 9, 11, 13];

function getEmberPalette(
  surfaceTheme: DashboardSurfaceTheme,
  role: UserRole | 'gateway',
  customAiAccent: AiCustomAccent | null,
  isRainbowAi = false
): EmberPalette {
  const isLight = surfaceTheme === 'porcelain';

  if (isRainbowAi && role !== 'gateway') {
    if (surfaceTheme === 'obsidian-marble') {
      return {
        gold: [247, 212, 114],
        crimson: [232, 72, 128],
        amber: [56, 189, 248],
        core: [255, 250, 240],
        accent: [232, 121, 249],
        cursorHalo: [168, 85, 247],
        flameBase: [214, 36, 56],
        flameMid: [245, 158, 11],
        flameTip: [129, 140, 248],
        circuitGlow: [56, 189, 248],
        circuitSecondaryGlow: [232, 121, 249],
        additive: true,
        isLight: false,
        alphaScale: 1,
        hasCustomAccent: true,
        isRainbow: true,
      };
    }

    if (surfaceTheme === 'royal-blue') {
      return {
        gold: [248, 216, 124],
        crimson: [236, 72, 153],
        amber: [56, 189, 248],
        core: [255, 250, 242],
        accent: [232, 121, 249],
        cursorHalo: [56, 189, 248],
        flameBase: [214, 42, 68],
        flameMid: [245, 158, 11],
        flameTip: [167, 139, 250],
        circuitGlow: [56, 189, 248],
        circuitSecondaryGlow: [244, 114, 182],
        additive: true,
        isLight: false,
        alphaScale: 0.94,
        hasCustomAccent: true,
        isRainbow: true,
      };
    }

    return {
      gold: [192, 128, 30],
      crimson: [196, 36, 86],
      amber: [124, 58, 237],
      core: [255, 242, 204],
      accent: [124, 58, 237],
      cursorHalo: [37, 99, 235],
      flameBase: [198, 36, 62],
      flameMid: [216, 118, 20],
      flameTip: [14, 116, 144],
      circuitGlow: [124, 58, 237],
      circuitSecondaryGlow: [8, 145, 178],
      additive: false,
      isLight: true,
      alphaScale: 0.74,
      hasCustomAccent: true,
      isRainbow: true,
    };
  }

  if (customAiAccent && role !== 'gateway') {
    if (surfaceTheme === 'obsidian-marble') {
      return {
        gold: [247, 212, 114],
        crimson: [224, 44, 52],
        amber: customAiAccent.bright,
        core: [255, 249, 228],
        accent: customAiAccent.bright,
        cursorHalo: customAiAccent.bright,
        flameBase: [214, 36, 41],
        flameMid: [245, 158, 11],
        flameTip: [255, 241, 184],
        circuitGlow: customAiAccent.bright,
        circuitSecondaryGlow: [247, 212, 114],
        additive: true,
        isLight: false,
        alphaScale: 1,
        hasCustomAccent: true,
        isRainbow: false,
      };
    }

    if (surfaceTheme === 'royal-blue') {
      return {
        gold: [248, 216, 124],
        crimson: [232, 56, 66],
        amber: customAiAccent.bright,
        core: [255, 249, 232],
        accent: customAiAccent.bright,
        cursorHalo: customAiAccent.bright,
        flameBase: [214, 42, 48],
        flameMid: [245, 158, 11],
        flameTip: [255, 241, 184],
        circuitGlow: customAiAccent.bright,
        circuitSecondaryGlow: [248, 216, 124],
        additive: true,
        isLight: false,
        alphaScale: 0.94,
        hasCustomAccent: true,
        isRainbow: false,
      };
    }

    return {
      gold: [192, 128, 30],
      crimson: [196, 30, 38],
      amber: customAiAccent.deep,
      core: [255, 236, 178],
      accent: customAiAccent.deep,
      cursorHalo: customAiAccent.mid,
      flameBase: [198, 36, 40],
      flameMid: [216, 118, 20],
      flameTip: [240, 178, 56],
      circuitGlow: customAiAccent.deep,
      circuitSecondaryGlow: [192, 128, 30],
      additive: false,
      isLight: true,
      alphaScale: 0.74,
      hasCustomAccent: true,
      isRainbow: false,
    };
  }

  if (surfaceTheme === 'obsidian-marble') {
    if (role === 'lider') {
      return {
        gold: [247, 212, 114],
        crimson: [224, 48, 62],
        amber: [192, 132, 252],
        core: [255, 248, 224],
        accent: [192, 132, 252],
        cursorHalo: [245, 184, 82],
        flameBase: [214, 36, 41],
        flameMid: [245, 158, 11],
        flameTip: [255, 241, 184],
        circuitGlow: [247, 212, 114],
        circuitSecondaryGlow: [192, 132, 252],
        additive: true,
        isLight: false,
        alphaScale: 1,
        hasCustomAccent: false,
        isRainbow: false,
      };
    }
    if (role === 'telemarketing') {
      return {
        gold: [247, 212, 114],
        crimson: [232, 62, 54],
        amber: [245, 158, 42],
        core: [255, 246, 216],
        accent: [56, 189, 248],
        cursorHalo: [245, 172, 68],
        flameBase: [214, 36, 41],
        flameMid: [245, 158, 11],
        flameTip: [255, 241, 184],
        circuitGlow: [247, 212, 114],
        circuitSecondaryGlow: [226, 44, 52],
        additive: true,
        isLight: false,
        alphaScale: 0.92,
        hasCustomAccent: false,
        isRainbow: false,
      };
    }
    return {
      gold: [247, 212, 114],
      crimson: [226, 38, 46],
      amber: [245, 158, 11],
      core: [255, 247, 214],
      accent: [247, 212, 114],
      cursorHalo: [245, 168, 56],
      flameBase: [214, 36, 41],
      flameMid: [245, 158, 11],
      flameTip: [255, 241, 184],
      circuitGlow: [247, 212, 114],
      circuitSecondaryGlow: [226, 40, 48],
      additive: true,
      isLight: false,
      alphaScale: 1,
      hasCustomAccent: false,
      isRainbow: false,
    };
  }

  if (surfaceTheme === 'royal-blue') {
    return {
      gold: [248, 216, 124],
      crimson: [236, 64, 72],
      amber: [245, 158, 11],
      core: [255, 248, 222],
      accent: [248, 216, 124],
      cursorHalo: [248, 198, 92],
      flameBase: [214, 36, 41],
      flameMid: [245, 158, 11],
      flameTip: [255, 241, 184],
      circuitGlow: [248, 216, 124],
      circuitSecondaryGlow: [236, 64, 72],
      additive: true,
      isLight: false,
      alphaScale: 0.94,
      hasCustomAccent: false,
      isRainbow: false,
    };
  }

  // Porcelain (light luxury surface) — calibrated rich tones for crisp readability without glare
  return {
    gold: [194, 130, 30],
    crimson: [196, 30, 38],
    amber: [208, 98, 22],
    core: [255, 232, 168],
    accent: [194, 130, 30],
    cursorHalo: [212, 132, 34],
    flameBase: [198, 34, 40],
    flameMid: [216, 116, 20],
    flameTip: [240, 176, 52],
    circuitGlow: [188, 124, 28],
    circuitSecondaryGlow: [196, 30, 38],
    additive: false,
    isLight,
    alphaScale: 0.72,
    hasCustomAccent: false,
    isRainbow: false,
  };
}

function pickParticleColor(palette: EmberPalette, bucket: 0 | 1 | 2): RgbTuple {
  if (bucket === 0) return palette.gold;
  if (bucket === 1) return palette.crimson;
  return palette.amber;
}

function spawnParticle(w: number, h: number, scatterY: boolean): EmberParticle {
  const roll = Math.random();
  const kind: ParticleKind = roll < 0.56 ? 'spark' : roll < 0.8 ? 'bokeh' : 'qr-shard';
  const depth = 0.35 + Math.random() * 0.65;

  const x = Math.random() * w;
  const y = scatterY ? Math.random() * h : h + 12 + Math.random() * 56;

  const bucketRoll = Math.random();
  const hueBucket: 0 | 1 | 2 = bucketRoll < 0.42 ? 0 : bucketRoll < 0.74 ? 1 : 2;

  const baseSpeed =
    kind === 'spark'
      ? (18 + Math.random() * 34) * depth
      : kind === 'qr-shard'
        ? (12 + Math.random() * 20) * depth
        : (8 + Math.random() * 14) * depth;

  const size =
    kind === 'spark'
      ? (1.3 + Math.random() * 2.1) * depth
      : kind === 'qr-shard'
        ? (3.2 + Math.random() * 4.4) * depth
        : (8 + Math.random() * 15) * depth;

  const maxAlpha =
    kind === 'spark'
      ? (0.45 + Math.random() * 0.44) * depth
      : kind === 'qr-shard'
        ? (0.28 + Math.random() * 0.33) * depth
        : (0.09 + Math.random() * 0.13) * depth;

  const maxLife = 8 + Math.random() * 14;

  return {
    kind,
    x,
    y,
    vx: (Math.random() - 0.5) * 10 * depth,
    vy: -baseSpeed,
    pushVx: 0,
    pushVy: 0,
    size,
    depth,
    alpha: 0,
    maxAlpha,
    phase: Math.random() * Math.PI * 2,
    freq: 0.45 + Math.random() * 0.9,
    sway: (10 + Math.random() * 22) * depth,
    rot: Math.random() * Math.PI * 2,
    vRot: (Math.random() - 0.5) * 0.9,
    hueBucket,
    life: scatterY ? Math.random() * maxLife : 0,
    maxLife,
  };
}

function createFlameTongues(isMobile: boolean): FlameTongue[] {
  const count = isMobile ? 6 : 12;
  const tongues: FlameTongue[] = [];
  for (let i = 0; i < count; i += 1) {
    const t = (i + 0.5) / count;
    // Slightly taller flames on outer flanks, softer in the lower center for card readability
    const edgeWeight = Math.abs(t - 0.5) * 2; // 0 at center, 1 at edges
    const heightScale = 0.62 + edgeWeight * 0.56;
    const baseHeight = (isMobile ? 48 : 88) * heightScale * (0.84 + ((i * 37) % 10) * 0.036);
    const baseWidth = (isMobile ? 68 : 112) * (0.85 + ((i * 23) % 7) * 0.045);

    tongues.push({
      xNorm: Math.min(0.97, Math.max(0.03, t + (((i * 19) % 5) - 2) * 0.012)),
      baseWidth,
      baseHeight,
      phase: (i * 1.37) % (Math.PI * 2),
      freqA: 1.05 + (i % 4) * 0.24,
      freqB: 2.15 + (i % 3) * 0.35,
      lean: 0,
      boost: 0,
      hasInnerCore: i % 2 === 0 || edgeWeight > 0.45,
    });
  }
  return tongues;
}

function createHeatRipples(isMobile: boolean): HeatRipple[] {
  const count = isMobile ? 2 : 3;
  const ripples: HeatRipple[] = [];
  for (let i = 0; i < count; i += 1) {
    ripples.push({
      xNorm: 0.2 + (i / Math.max(1, count - 1)) * 0.6,
      width: isMobile ? 120 : 210 + (i % 2) * 55,
      yProgress: i / count,
      speed: 0.14 + (i % 3) * 0.03,
      phase: i * 2.1,
      alpha: isMobile ? 0.14 : 0.18,
    });
  }
  return ripples;
}

function createMoneyStacks(
  w: number,
  h: number,
  isMobile: boolean,
  prefersReducedMotion: boolean
): MoneyStack[] {
  // Curated framing anchors biased toward left/right flanks & corners so center stays uncluttered
  const desktopSlots: ReadonlyArray<[number, number, number]> = [
    [0.07, 0.22, 0.92],
    [0.92, 0.24, 0.88],
    [0.09, 0.64, 0.78],
    [0.91, 0.68, 0.96],
    [0.18, 0.84, 0.66],
    [0.82, 0.86, 0.72],
    [0.24, 0.14, 0.54],
    [0.76, 0.16, 0.58],
    [0.04, 0.44, 0.62],
  ];

  const mobileSlots: ReadonlyArray<[number, number, number]> = [
    [0.11, 0.20, 0.76],
    [0.89, 0.28, 0.72],
    [0.12, 0.76, 0.82],
    [0.88, 0.80, 0.68],
  ];

  const reducedSlots = desktopSlots.slice(0, isMobile ? 3 : 5);
  const slots = prefersReducedMotion ? reducedSlots : isMobile ? mobileSlots : desktopSlots;

  return slots.map(([nx, ny, depth], idx) => ({
    x: nx * w,
    y: ny * h,
    baseVx: (idx % 2 === 0 ? 1 : -1) * (2.6 + (idx % 3) * 1.4) * depth,
    baseVy: -(5.2 + (idx % 4) * 2.4) * depth,
    ox: 0,
    oy: 0,
    ovx: 0,
    ovy: 0,
    depth,
    rot: ((idx * 0.63) % 1.1) - 0.55,
    vRot: (idx % 2 === 0 ? 1 : -1) * (0.11 + (idx % 3) * 0.045),
    rotBoost: 0,
    tiltPhase: idx * 1.15,
    tiltSpeed: 0.75 + (idx % 3) * 0.22,
    tiltBoost: 0,
    glintPhase: idx * 1.85,
    glintFlash: 0,
    swayPhase: idx * 0.95,
    swayFreq: 0.42 + (idx % 4) * 0.11,
    swayAmp: (9 + (idx % 3) * 5) * depth,
    strapVariant: (idx % 3) as 0 | 1 | 2,
  }));
}

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  const radius = Math.min(r, w * 0.5, h * 0.5);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function drawMoneyStack(
  ctx: CanvasRenderingContext2D,
  stack: MoneyStack,
  elapsed: number,
  pal: EmberPalette
): void {
  const scale = 0.72 + stack.depth * 0.44;
  const billW = 46 * scale;
  const billH = 23 * scale;
  const thickness = 6.2 * scale;
  const layerCount = 4;

  // 2.5D gentle perspective wobble (never flips flat to 0)
  const tiltWave = Math.sin(elapsed * stack.tiltSpeed + stack.tiltPhase);
  const scaleY = 0.84 + 0.16 * Math.cos(tiltWave * 0.65 + stack.tiltBoost);
  const skewX = Math.sin(elapsed * (stack.tiltSpeed * 0.7) + stack.tiltPhase) * 0.08;

  const baseAlpha = pal.isLight
    ? (0.20 + stack.depth * 0.18)
    : (0.24 + stack.depth * 0.22);
  const alpha = Math.min(0.56, baseAlpha + stack.glintFlash * 0.14);

  ctx.save();
  ctx.globalCompositeOperation = 'source-over';
  ctx.globalAlpha = alpha;
  ctx.translate(stack.x + stack.ox, stack.y + stack.oy);
  ctx.rotate(stack.rot + stack.rotBoost);
  ctx.transform(1, 0, skewX, scaleY, 0, 0);

  const halfW = billW * 0.5;
  const halfH = billH * 0.5;
  const cornerR = 3.2 * scale;

  // 1. Soft luxury ambient shadow beneath bundle
  ctx.fillStyle = pal.isLight ? 'rgba(20, 32, 24, 0.22)' : 'rgba(0, 0, 0, 0.42)';
  drawRoundedRectPath(
    ctx,
    -halfW + 2.2 * scale,
    -halfH + thickness + 2.4 * scale,
    billW,
    billH,
    cornerR
  );
  ctx.fill();

  // 2. Layered bill edge thickness (true stacked "fajo" volume)
  for (let i = layerCount; i >= 1; i -= 1) {
    const dy = (i / layerCount) * thickness;
    const dx = (i / layerCount) * (1.4 * scale);
    drawRoundedRectPath(ctx, -halfW + dx, -halfH + dy, billW, billH, cornerR);
    ctx.fillStyle =
      i % 2 === 0
        ? pal.isLight
          ? '#0E422D'
          : '#0A3523'
        : pal.isLight
          ? '#185E42'
          : '#145339';
    ctx.fill();

    ctx.strokeStyle =
      i % 2 === 0
        ? 'rgba(209, 250, 229, 0.42)'
        : 'rgba(110, 231, 183, 0.24)';
    ctx.lineWidth = Math.max(0.55, 0.7 * scale);
    ctx.stroke();
  }

  // 3. Top emerald luxury bill face
  const faceGrad = ctx.createLinearGradient(-halfW, -halfH, halfW, halfH);
  if (pal.isLight) {
    faceGrad.addColorStop(0, '#0F4D34');
    faceGrad.addColorStop(0.48, '#1E7652');
    faceGrad.addColorStop(1, '#0C3B28');
  } else {
    faceGrad.addColorStop(0, '#125A3D');
    faceGrad.addColorStop(0.46, '#238C62');
    faceGrad.addColorStop(1, '#0D402C');
  }
  drawRoundedRectPath(ctx, -halfW, -halfH, billW, billH, cornerR);
  ctx.fillStyle = faceGrad;
  ctx.fill();

  // Fine pale mint/gold outer bevel highlight
  ctx.strokeStyle = pal.isLight
    ? 'rgba(236, 253, 245, 0.56)'
    : 'rgba(167, 243, 208, 0.52)';
  ctx.lineWidth = Math.max(0.7, 0.9 * scale);
  ctx.stroke();

  // Inner engraved banknote border
  const inset = 2.6 * scale;
  drawRoundedRectPath(
    ctx,
    -halfW + inset,
    -halfH + inset,
    billW - inset * 2,
    billH - inset * 2,
    1.6 * scale
  );
  ctx.strokeStyle = 'rgba(220, 252, 231, 0.34)';
  ctx.lineWidth = Math.max(0.55, 0.7 * scale);
  ctx.stroke();

  // Subtle corner guilloché ornaments on bill corners
  const dotInsetX = halfW - 5.2 * scale;
  const dotInsetY = halfH - 4.6 * scale;
  const dotR = 1.15 * scale;
  ctx.fillStyle = 'rgba(236, 253, 245, 0.42)';
  ctx.beginPath();
  ctx.arc(-dotInsetX, -dotInsetY, dotR, 0, Math.PI * 2);
  ctx.arc(dotInsetX, -dotInsetY, dotR, 0, Math.PI * 2);
  ctx.arc(-dotInsetX, dotInsetY, dotR, 0, Math.PI * 2);
  ctx.arc(dotInsetX, dotInsetY, dotR, 0, Math.PI * 2);
  ctx.fill();

  // 4. Center metallic currency strap band ("faja") wrapping over bill thickness
  const bandW = billW * 0.25;
  const bandHalf = bandW * 0.5;
  const strapGrad = ctx.createLinearGradient(-bandHalf, -halfH, bandHalf, halfH + thickness);

  if (stack.strapVariant === 2 && pal.hasCustomAccent) {
    const brightEdge = mixRgb(pal.accent, [255, 252, 240], 0.42);
    const darkEdge = mixRgb(pal.accent, [24, 16, 14], 0.35);
    strapGrad.addColorStop(0, rgba(brightEdge, 0.95));
    strapGrad.addColorStop(0.5, rgba(pal.accent, 0.98));
    strapGrad.addColorStop(1, rgba(darkEdge, 0.96));
  } else if (stack.strapVariant === 1) {
    // Royal crimson metallic strap
    strapGrad.addColorStop(0, '#FCA5A5');
    strapGrad.addColorStop(0.32, '#DC2626');
    strapGrad.addColorStop(0.72, '#991B1B');
    strapGrad.addColorStop(1, '#D97706');
  } else {
    // Imperial gold metallic strap
    strapGrad.addColorStop(0, '#FFF1B8');
    strapGrad.addColorStop(0.38, '#EAB949');
    strapGrad.addColorStop(0.76, '#A87418');
    strapGrad.addColorStop(1, '#F7D472');
  }

  // Strap over top face
  ctx.fillStyle = strapGrad;
  ctx.fillRect(-bandHalf, -halfH - 0.3, bandW, billH + 0.6);

  // Strap folded cleanly down over the bottom stacked thickness edge
  ctx.beginPath();
  ctx.moveTo(-bandHalf, halfH);
  ctx.lineTo(bandHalf, halfH);
  ctx.lineTo(bandHalf + 1.4 * scale, halfH + thickness);
  ctx.lineTo(-bandHalf + 1.4 * scale, halfH + thickness);
  ctx.closePath();
  ctx.fill();

  // Crisp strap edge pinstripe
  ctx.strokeStyle = 'rgba(255, 248, 224, 0.62)';
  ctx.lineWidth = Math.max(0.5, 0.65 * scale);
  ctx.beginPath();
  ctx.moveTo(-bandHalf, -halfH);
  ctx.lineTo(-bandHalf, halfH);
  ctx.moveTo(bandHalf, -halfH);
  ctx.lineTo(bandHalf, halfH);
  ctx.stroke();

  // 5. Crisp embossed "$" crest centered on strap
  const fontSize = Math.max(8, Math.round(10.5 * scale));
  ctx.font = `700 ${fontSize}px Georgia, "Times New Roman", serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle =
    stack.strapVariant === 1
      ? 'rgba(255, 244, 214, 0.92)'
      : 'rgba(36, 22, 6, 0.86)';
  ctx.fillText('$', 0, 0.4 * scale);

  // 6. Soft periodic diagonal specular glint sweeping across the bundle
  const glintCycle = ((elapsed * 0.24 + stack.glintPhase) % 1);
  if (glintCycle < 0.34 || stack.glintFlash > 0.04) {
    const progress = stack.glintFlash > 0.04 ? 0.5 : glintCycle / 0.34;
    const gx = -halfW - billW * 0.25 + progress * (billW * 1.5);
    const glintAlpha = Math.max(
      Math.sin(progress * Math.PI) * 0.32,
      stack.glintFlash * 0.42
    );

    ctx.save();
    drawRoundedRectPath(ctx, -halfW, -halfH, billW, billH, cornerR);
    ctx.clip();
    const glintGrad = ctx.createLinearGradient(gx - 8 * scale, -halfH, gx + 8 * scale, halfH);
    glintGrad.addColorStop(0, 'rgba(255, 252, 232, 0)');
    glintGrad.addColorStop(0.5, `rgba(255, 250, 224, ${glintAlpha.toFixed(3)})`);
    glintGrad.addColorStop(1, 'rgba(255, 252, 232, 0)');
    ctx.fillStyle = glintGrad;
    ctx.fillRect(-halfW, -halfH, billW, billH);
    ctx.restore();
  }

  ctx.restore();
}

function drawLivingFlames(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  elapsed: number,
  tongues: FlameTongue[],
  heatRipples: HeatRipple[],
  pal: EmberPalette,
  isMobile: boolean
): void {
  ctx.save();
  ctx.globalCompositeOperation = pal.additive ? 'lighter' : 'source-over';

  // 1. Molten hearth base ribbon along bottom border
  const ribbonHeight = isMobile ? 34 : 52;
  const ribbonGrad = ctx.createLinearGradient(0, height - ribbonHeight, 0, height + 6);
  const baseAlpha = pal.isLight ? 0.16 : 0.26;
  const midAlpha = pal.isLight ? 0.09 : 0.14;
  ribbonGrad.addColorStop(0, rgba(pal.flameMid, 0));
  ribbonGrad.addColorStop(0.45, rgba(pal.flameBase, midAlpha));
  ribbonGrad.addColorStop(1, rgba(pal.flameBase, baseAlpha));

  ctx.fillStyle = ribbonGrad;
  ctx.beginPath();
  ctx.moveTo(-20, height + 10);
  ctx.lineTo(-20, height - ribbonHeight * 0.48);
  const segs = isMobile ? 6 : 10;
  for (let s = 0; s <= segs; s += 1) {
    const sx = (s / segs) * (width + 40) - 20;
    const wave =
      Math.sin(elapsed * 1.4 + s * 0.9) * (isMobile ? 6 : 10) +
      Math.cos(elapsed * 2.1 + s * 1.4) * (isMobile ? 3 : 5);
    const edgeLift = Math.abs(s / segs - 0.5) * 2 * (isMobile ? 10 : 18);
    const sy = height - ribbonHeight * 0.45 - edgeLift + wave;
    if (s === 0) {
      ctx.lineTo(sx, sy);
    } else {
      const prevX = ((s - 1) / segs) * (width + 40) - 20;
      const midX = (prevX + sx) * 0.5;
      ctx.quadraticCurveTo(prevX, sy + 4, midX, sy);
    }
  }
  ctx.lineTo(width + 20, height + 10);
  ctx.closePath();
  ctx.fill();

  // 2. Layered sculpted Bézier flame tongues
  for (let i = 0; i < tongues.length; i += 1) {
    const f = tongues[i];
    const baseX = f.xNorm * width;
    const breath =
      1 +
      0.14 * Math.sin(elapsed * f.freqA + f.phase) +
      0.07 * Math.sin(elapsed * f.freqB + f.phase * 1.6);
    const flameH = f.baseHeight * breath * (1 + f.boost * 0.22);
    const halfW = f.baseWidth * 0.5 * (0.94 + 0.08 * Math.cos(elapsed * f.freqA + f.phase));

    const ambientSway =
      Math.sin(elapsed * f.freqA + f.phase) * (isMobile ? 8 : 14) +
      Math.sin(elapsed * f.freqB + f.phase * 1.9) * (isMobile ? 4 : 7);
    const tipOffset = ambientSway + f.lean;
    const tipX = baseX + tipOffset;
    const tipY = height - flameH;

    // Outer crimson -> molten amber tongue (with optional AI accent kiss at tip)
    const outerGrad = ctx.createLinearGradient(baseX, height + 4, tipX, tipY);
    const outerBaseAlpha = pal.isLight ? 0.17 : 0.24;
    const outerMidAlpha = pal.isLight ? 0.12 : 0.18;
    const outerTipColor = pal.hasCustomAccent && i % 3 === 1 ? pal.accent : pal.flameTip;

    outerGrad.addColorStop(0, rgba(pal.flameBase, outerBaseAlpha));
    outerGrad.addColorStop(0.46, rgba(pal.flameMid, outerMidAlpha));
    outerGrad.addColorStop(0.84, rgba(outerTipColor, pal.isLight ? 0.07 : 0.10));
    outerGrad.addColorStop(1, rgba(outerTipColor, 0));

    ctx.fillStyle = outerGrad;
    ctx.beginPath();
    ctx.moveTo(baseX - halfW, height + 8);
    ctx.bezierCurveTo(
      baseX - halfW * 0.88 + tipOffset * 0.18,
      height - flameH * 0.36,
      tipX - halfW * 0.26,
      height - flameH * 0.76,
      tipX,
      tipY
    );
    ctx.bezierCurveTo(
      tipX + halfW * 0.26,
      height - flameH * 0.74,
      baseX + halfW * 0.88 + tipOffset * 0.22,
      height - flameH * 0.34,
      baseX + halfW,
      height + 8
    );
    ctx.closePath();
    ctx.fill();

    // Inner luminous molten-gold core tongue
    if (f.hasInnerCore) {
      const innerH = flameH * 0.64;
      const innerHalfW = halfW * 0.48;
      const innerTipX = baseX + tipOffset * 0.72;
      const innerTipY = height - innerH;

      const coreGrad = ctx.createLinearGradient(baseX, height + 2, innerTipX, innerTipY);
      coreGrad.addColorStop(0, rgba(pal.flameMid, pal.isLight ? 0.15 : 0.22));
      coreGrad.addColorStop(0.52, rgba(pal.flameTip, pal.isLight ? 0.13 : 0.24));
      coreGrad.addColorStop(1, rgba(pal.flameTip, 0));

      ctx.fillStyle = coreGrad;
      ctx.beginPath();
      ctx.moveTo(baseX - innerHalfW, height + 6);
      ctx.bezierCurveTo(
        baseX - innerHalfW * 0.75 + tipOffset * 0.12,
        height - innerH * 0.38,
        innerTipX - innerHalfW * 0.22,
        height - innerH * 0.76,
        innerTipX,
        innerTipY
      );
      ctx.bezierCurveTo(
        innerTipX + innerHalfW * 0.22,
        height - innerH * 0.74,
        baseX + innerHalfW * 0.75 + tipOffset * 0.15,
        height - innerH * 0.36,
        baseX + innerHalfW,
        height + 6
      );
      ctx.closePath();
      ctx.fill();
    }
  }

  // 3. Delicate rising heat shimmer ripples above the hearth
  const maxHeatRise = isMobile ? 96 : 156;
  for (let i = 0; i < heatRipples.length; i += 1) {
    const r = heatRipples[i];
    const p = r.yProgress;
    const fade = Math.sin(p * Math.PI);
    const rippleAlpha = r.alpha * fade * (pal.isLight ? 0.62 : 0.82);
    if (rippleAlpha <= 0.008) continue;

    const cx = r.xNorm * width + Math.sin(elapsed * 0.9 + r.phase) * 18;
    const cy = height - 18 - p * maxHeatRise;
    const rw = r.width * (0.82 + p * 0.32);

    const grad = ctx.createLinearGradient(cx - rw * 0.5, cy, cx + rw * 0.5, cy);
    const waveColor = pal.hasCustomAccent && i === 1 ? pal.accent : pal.flameMid;
    grad.addColorStop(0, rgba(waveColor, 0));
    grad.addColorStop(0.5, rgba(waveColor, rippleAlpha));
    grad.addColorStop(1, rgba(waveColor, 0));

    ctx.strokeStyle = grad;
    ctx.lineWidth = isMobile ? 1.1 : 1.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx - rw * 0.5, cy);
    ctx.quadraticCurveTo(
      cx,
      cy - 7 - Math.sin(elapsed * 2.2 + r.phase) * 4,
      cx + rw * 0.5,
      cy
    );
    ctx.stroke();
  }

  ctx.restore();
}

function drawCircuitNodePulses(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  elapsed: number,
  nodes: CircuitNodeSpec[],
  pal: EmberPalette
): void {
  // Exact match to SVG viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice"
  const scale = Math.max(width / 1440, height / 900);
  const offsetX = (width - 1440 * scale) * 0.5;
  const offsetY = (height - 900 * scale) * 0.5;

  ctx.save();
  ctx.globalCompositeOperation = pal.additive ? 'lighter' : 'source-over';

  for (let i = 0; i < nodes.length; i += 1) {
    const n = nodes[i];
    const x = n.svgX * scale + offsetX;
    const y = n.svgY * scale + offsetY;
    if (x < -40 || x > width + 40 || y < -40 || y > height + 40) continue;

    const ambient = 0.24 + 0.16 * Math.sin(elapsed * 1.9 + n.phase);
    const intensity = Math.min(1, ambient + n.energy * 0.78 + n.surge * 0.9);
    if (intensity <= 0.08) continue;

    const rgb =
      n.isCrimson && (!pal.hasCustomAccent || pal.isRainbow)
        ? pal.circuitSecondaryGlow
        : pal.circuitGlow;

    // Illuminate connected 45-degree stub trace when cursor is nearby or surged
    if (n.energy > 0.06 || n.surge > 0.06) {
      const sx = n.stubX * scale + offsetX;
      const sy = n.stubY * scale + offsetY;
      const traceStrength = Math.min(1, n.energy + n.surge);
      const traceGrad = ctx.createLinearGradient(x, y, sx, sy);
      traceGrad.addColorStop(0, rgba(rgb, traceStrength * (pal.isLight ? 0.56 : 0.78)));
      traceGrad.addColorStop(1, rgba(rgb, 0));

      ctx.strokeStyle = traceGrad;
      ctx.lineWidth = (1.6 + traceStrength * 1.1) * Math.min(1.2, scale);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(sx, sy);
      ctx.stroke();
    }

    // Glowing node halo
    const radius = (8 + intensity * 16) * Math.min(1.15, scale);
    const grad = ctx.createRadialGradient(x, y, 0, x, y, radius);
    grad.addColorStop(0, rgba(pal.core, intensity * (pal.isLight ? 0.45 : 0.72)));
    grad.addColorStop(0.35, rgba(rgb, intensity * (pal.isLight ? 0.34 : 0.52)));
    grad.addColorStop(1, rgba(rgb, 0));

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();

    // Crisp illuminated node center ring when pointer approaches
    if (n.energy > 0.12 || n.surge > 0.12) {
      const ringR = (4.2 + (n.energy + n.surge) * 4.5) * Math.min(1.15, scale);
      ctx.strokeStyle = rgba(rgb, Math.min(0.85, (n.energy + n.surge) * (pal.isLight ? 0.55 : 0.75)));
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.arc(x, y, ringR, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  ctx.restore();
}

const CalienteEmberCanvas: React.FC<{
  surfaceTheme: DashboardSurfaceTheme;
  role: UserRole | 'gateway';
  isMobileViewport: boolean;
  prefersReducedMotion: boolean;
  customAiAccent: AiCustomAccent | null;
  isRainbowAi: boolean;
}> = ({
  surfaceTheme,
  role,
  isMobileViewport,
  prefersReducedMotion,
  customAiAccent,
  isRainbowAi,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const paletteRef = useRef<EmberPalette>(
    getEmberPalette(surfaceTheme, role, customAiAccent, isRainbowAi)
  );
  const staticRedrawRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    paletteRef.current = getEmberPalette(surfaceTheme, role, customAiAccent, isRainbowAi);
    if (prefersReducedMotion && staticRedrawRef.current) {
      staticRedrawRef.current();
    }
  }, [surfaceTheme, role, customAiAccent, isRainbowAi, prefersReducedMotion]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = isMobileViewport ? 1 : Math.min(window.devicePixelRatio || 1, 1.5);
    const targetCount = prefersReducedMotion ? 14 : isMobileViewport ? 16 : 44;
    const maxBurstSparks = isMobileViewport ? 24 : 56;
    const maxRipples = isMobileViewport ? 4 : 6;

    const moneyStacks = createMoneyStacks(width, height, isMobileViewport, prefersReducedMotion);

    const resize = () => {
      const prevW = width;
      const prevH = height;
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = isMobileViewport ? 1 : Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (prevW > 0 && prevH > 0 && (prevW !== width || prevH !== height)) {
        const rx = width / prevW;
        const ry = height / prevH;
        for (let i = 0; i < moneyStacks.length; i += 1) {
          moneyStacks[i].x *= rx;
          moneyStacks[i].y *= ry;
        }
      }
    };
    resize();

    const particles: EmberParticle[] = [];
    for (let i = 0; i < targetCount; i += 1) {
      particles.push(spawnParticle(width, height, true));
    }

    const tongues = createFlameTongues(isMobileViewport);
    const heatRipples = createHeatRipples(isMobileViewport);

    const activeNodeCoords = isMobileViewport
      ? MOBILE_CIRCUIT_NODE_INDICES.map((idx) => CIRCUIT_NODE_COORDS[idx])
      : CIRCUIT_NODE_COORDS;

    const circuitNodes: CircuitNodeSpec[] = activeNodeCoords.map((spec, idx) => ({
      ...spec,
      phase: idx * 0.85,
      energy: 0,
      surge: 0,
    }));

    const burstSparks: BurstSpark[] = [];
    const ripples: EnergyRipple[] = [];

    const pointer = {
      targetX: width * 0.5,
      targetY: height * 0.5,
      x: width * 0.5,
      y: height * 0.5,
      vx: 0,
      vy: 0,
      speed: 0,
      activeAlpha: 0,
      lastMoveTs: 0,
      lastTrailSpawnTs: 0,
      isInside: false,
    };

    const spawnBurstSpark = (
      x: number,
      y: number,
      vx: number,
      vy: number,
      size: number,
      maxLife: number,
      hueBucket: 0 | 1 | 2
    ) => {
      if (burstSparks.length >= maxBurstSparks) {
        burstSparks.shift();
      }
      burstSparks.push({
        x,
        y,
        vx,
        vy,
        size,
        life: 0,
        maxLife,
        hueBucket,
        alpha: 1,
      });
    };

    const rainbowPrimary: RgbTuple = [232, 121, 249];
    const rainbowSecondary: RgbTuple = [56, 189, 248];
    const rainbowFlameTip: RgbTuple = [250, 204, 21];
    const rainbowPal: EmberPalette = {
      ...paletteRef.current,
      amber: rainbowPrimary,
      accent: rainbowPrimary,
      cursorHalo: rainbowPrimary,
      flameTip: rainbowFlameTip,
      circuitGlow: rainbowPrimary,
      circuitSecondaryGlow: rainbowSecondary,
    };

    const drawFrame = (dt: number, elapsed: number) => {
      const basePal = paletteRef.current;
      let pal = basePal;
      if (basePal.isRainbow) {
        const huePrimary = (elapsed * 24) % 360;
        const hueSecondary = (huePrimary + 95) % 360;
        const hueTip = (huePrimary + 185) % 360;
        const sat = basePal.isLight ? 72 : 86;
        const lightMain = basePal.isLight ? 44 : 66;
        const lightTip = basePal.isLight ? 48 : 74;
        writeHslToRgbTuple(rainbowPrimary, huePrimary, sat, lightMain);
        writeHslToRgbTuple(rainbowSecondary, hueSecondary, sat, lightMain);
        writeHslToRgbTuple(rainbowFlameTip, hueTip, sat, lightTip);
        rainbowPal.gold = basePal.gold;
        rainbowPal.crimson = basePal.crimson;
        rainbowPal.core = basePal.core;
        rainbowPal.flameBase = basePal.flameBase;
        rainbowPal.flameMid = basePal.flameMid;
        rainbowPal.additive = basePal.additive;
        rainbowPal.isLight = basePal.isLight;
        rainbowPal.alphaScale = basePal.alphaScale;
        rainbowPal.hasCustomAccent = true;
        rainbowPal.isRainbow = true;
        pal = rainbowPal;
      }
      ctx.clearRect(0, 0, width, height);

      // Smooth pointer lerping & idle decay
      if (dt > 0) {
        const lerpFactor = 1 - Math.exp(-12 * dt);
        const prevX = pointer.x;
        const prevY = pointer.y;
        pointer.x += (pointer.targetX - pointer.x) * lerpFactor;
        pointer.y += (pointer.targetY - pointer.y) * lerpFactor;
        pointer.vx = (pointer.x - prevX) / dt;
        pointer.vy = (pointer.y - prevY) / dt;
        pointer.speed = Math.hypot(pointer.vx, pointer.vy);

        const idleSeconds = (performance.now() - pointer.lastMoveTs) / 1000;
        const targetAlpha = pointer.isInside && idleSeconds < 2.6 ? 1 : 0;
        pointer.activeAlpha += (targetAlpha - pointer.activeAlpha) * (1 - Math.exp(-5.5 * dt));

        // Update circuit node proximity energy & click surge
        const svgScale = Math.max(width / 1440, height / 900);
        const svgOffX = (width - 1440 * svgScale) * 0.5;
        const svgOffY = (height - 900 * svgScale) * 0.5;
        const nodeRadius = 225;
        const nodeSpring = 1 - Math.exp(-8 * dt);

        for (let i = 0; i < circuitNodes.length; i += 1) {
          const n = circuitNodes[i];
          const nx = n.svgX * svgScale + svgOffX;
          const ny = n.svgY * svgScale + svgOffY;
          let targetEnergy = 0;
          if (pointer.activeAlpha > 0.04) {
            const dist = Math.hypot(pointer.x - nx, pointer.y - ny);
            if (dist < nodeRadius) {
              const t = 1 - dist / nodeRadius;
              targetEnergy = t * t * pointer.activeAlpha;
            }
          }
          n.energy += (targetEnergy - n.energy) * nodeSpring;
          n.surge *= Math.exp(-3.4 * dt);
        }

        // Update flame tongue pointer airflow lean & warmth boost
        const flameSpring = 1 - Math.exp(-5.5 * dt);
        for (let i = 0; i < tongues.length; i += 1) {
          const f = tongues[i];
          const baseX = f.xNorm * width;
          let targetLean = 0;
          let targetBoost = 0;
          if (pointer.activeAlpha > 0.05) {
            const dx = pointer.x - baseX;
            const dy = height - pointer.y;
            const distX = Math.abs(dx);
            const verticalFactor = Math.max(0.22, 1 - dy / Math.max(height * 0.85, 320));
            if (distX < 280) {
              const proximity = (1 - distX / 280) * verticalFactor * pointer.activeAlpha;
              const airflow = Math.max(-36, Math.min(36, pointer.vx * 0.055));
              targetLean = airflow * proximity + Math.sign(dx) * 8 * proximity;
              targetBoost = proximity;
            }
          }
          f.lean += (targetLean - f.lean) * flameSpring;
          f.boost += (targetBoost - f.boost) * flameSpring;
        }

        // Advance rising heat ripples
        for (let i = 0; i < heatRipples.length; i += 1) {
          heatRipples[i].yProgress = (heatRipples[i].yProgress + heatRipples[i].speed * dt) % 1;
        }
      }

      // Layer 1: Interactive 45-degree circuit node pulses
      drawCircuitNodePulses(ctx, width, height, elapsed, circuitNodes, pal);

      // Layer 2: Living fire & stylized flames along bottom hearth border
      drawLivingFlames(ctx, width, height, elapsed, tongues, heatRipples, pal, isMobileViewport);

      // Layer 3: Warm interactive pointer thermal/accent halo (subtle, non-obstructive)
      if (!prefersReducedMotion && !isMobileViewport && pointer.activeAlpha > 0.015) {
        ctx.save();
        ctx.globalCompositeOperation = pal.additive ? 'lighter' : 'source-over';
        const haloR = 128 + Math.min(34, pointer.speed * 0.035);
        const haloAlpha = (pal.isLight ? 0.075 : 0.125) * pointer.activeAlpha;
        const haloGrad = ctx.createRadialGradient(
          pointer.x,
          pointer.y,
          0,
          pointer.x,
          pointer.y,
          haloR
        );
        haloGrad.addColorStop(0, rgba(pal.cursorHalo, haloAlpha));
        haloGrad.addColorStop(0.42, rgba(pal.hasCustomAccent ? pal.accent : pal.crimson, haloAlpha * 0.45));
        haloGrad.addColorStop(1, rgba(pal.cursorHalo, 0));
        ctx.fillStyle = haloGrad;
        ctx.beginPath();
        ctx.arc(pointer.x, pointer.y, haloR, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Layer 4: Floating Luxury Money Stacks ("fajos de dinero") with 2.5D parallax & pointer spring physics
      const stackRepelRadius = 175;
      for (let i = 0; i < moneyStacks.length; i += 1) {
        const s = moneyStacks[i];
        if (dt > 0) {
          const swayX = Math.sin(elapsed * s.swayFreq + s.swayPhase) * s.swayAmp;
          s.x += (s.baseVx + swayX * 0.35) * dt;
          s.y += s.baseVy * dt;
          s.rot += s.vRot * dt;

          // Wrap smoothly around viewport margins
          const pad = 64;
          if (s.y < -pad) {
            s.y = height + pad;
          } else if (s.y > height + pad) {
            s.y = -pad;
          }
          if (s.x < -pad) {
            s.x = width + pad;
          } else if (s.x > width + pad) {
            s.x = -pad;
          }

          // Smooth pointer repulsion + tangential swirl + tilt boost
          if (pointer.activeAlpha > 0.04) {
            const sx = s.x + s.ox;
            const sy = s.y + s.oy;
            const dx = sx - pointer.x;
            const dy = sy - pointer.y;
            const dist = Math.hypot(dx, dy);
            if (dist > 1 && dist < stackRepelRadius) {
              const norm = 1 - dist / stackRepelRadius;
              const strength = norm * norm * (150 + Math.min(180, pointer.speed * 0.16)) * pointer.activeAlpha;
              const invDist = 1 / dist;
              const ux = dx * invDist;
              const uy = dy * invDist;
              // Radial push + subtle clockwise swirl
              s.ovx += (ux * strength - uy * strength * 0.28) * dt;
              s.ovy += (uy * strength + ux * strength * 0.28) * dt;
              s.rotBoost += (ux * 0.45 - uy * 0.25) * norm * dt * 2.2;
              s.tiltBoost = Math.min(0.65, s.tiltBoost + norm * dt * 2.8);
              s.glintFlash = Math.min(1, s.glintFlash + norm * dt * 2.4);
            }
          }

          // Spring back to equilibrium (damped harmonic oscillator)
          const stiffness = 6.2;
          const damping = Math.exp(-4.4 * dt);
          s.ovx += -s.ox * stiffness * dt;
          s.ovy += -s.oy * stiffness * dt;
          s.ovx *= damping;
          s.ovy *= damping;
          s.ox += s.ovx * dt;
          s.oy += s.ovy * dt;
          s.rotBoost *= Math.exp(-3.5 * dt);
          s.tiltBoost *= Math.exp(-3.2 * dt);
          s.glintFlash *= Math.exp(-2.8 * dt);
        }

        drawMoneyStack(ctx, s, elapsed, pal);
      }

      // Layer 5: Rising Crimson-Gold/Accent Embers, Bokeh & Metallic QR Shards
      ctx.save();
      ctx.globalCompositeOperation = pal.additive ? 'lighter' : 'source-over';
      const particleRepelRadius = 148;

      for (let i = 0; i < particles.length; i += 1) {
        const p = particles[i];

        if (dt > 0) {
          p.life += dt;

          // Interactive pointer swirl & gentle push on nearby particles
          if (pointer.activeAlpha > 0.04) {
            const dx = p.x - pointer.x;
            const dy = p.y - pointer.y;
            const dist = Math.hypot(dx, dy);
            if (dist > 1 && dist < particleRepelRadius) {
              const norm = 1 - dist / particleRepelRadius;
              const force = norm * norm * (165 + Math.min(220, pointer.speed * 0.22)) * p.depth * pointer.activeAlpha;
              const invDist = 1 / dist;
              const ux = dx * invDist;
              const uy = dy * invDist;
              p.pushVx += (ux * force - uy * force * 0.35) * dt;
              p.pushVy += (uy * force + ux * force * 0.35) * dt;
            }
          }

          const pushDamp = Math.exp(-3.6 * dt);
          p.pushVx *= pushDamp;
          p.pushVy *= pushDamp;

          const wave = Math.sin(elapsed * p.freq + p.phase) * p.sway;
          p.x += (p.vx + wave * 0.45 + p.pushVx) * dt;
          p.y += (p.vy + p.pushVy) * dt;
          p.rot += p.vRot * dt;

          const lifeRatio = p.life / p.maxLife;
          const fadeIn = Math.min(1, p.life / 1.4);
          const fadeOut = lifeRatio > 0.72 ? Math.max(0, 1 - (lifeRatio - 0.72) / 0.28) : 1;
          const topFade = p.y < height * 0.14 ? Math.max(0, p.y / (height * 0.14)) : 1;
          const twinkle = 0.78 + 0.22 * Math.sin(elapsed * (p.freq * 2.6) + p.phase);
          p.alpha = p.maxAlpha * fadeIn * fadeOut * topFade * twinkle * pal.alphaScale;

          if (p.y < -36 || p.life >= p.maxLife || p.x < -64 || p.x > width + 64) {
            particles[i] = spawnParticle(width, height, false);
            continue;
          }
        } else {
          p.alpha = p.maxAlpha * 0.75 * pal.alphaScale;
        }

        if (p.alpha <= 0.006) continue;

        const [r, g, b] = pickParticleColor(pal, p.hueBucket);

        if (p.kind === 'bokeh') {
          const grad = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.size);
          grad.addColorStop(0, `rgba(${r}, ${g}, ${b}, ${(p.alpha * 0.95).toFixed(3)})`);
          grad.addColorStop(0.45, `rgba(${r}, ${g}, ${b}, ${(p.alpha * 0.38).toFixed(3)})`);
          grad.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fill();
        } else if (p.kind === 'qr-shard') {
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);
          const half = p.size * 0.5;

          ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${(p.alpha * 0.42).toFixed(3)})`;
          ctx.fillRect(-half, -half, p.size, p.size);

          ctx.strokeStyle = `rgba(${r}, ${g}, ${b}, ${(p.alpha * 0.95).toFixed(3)})`;
          ctx.lineWidth = Math.max(0.75, 1.05 * p.depth);
          ctx.strokeRect(-half, -half, p.size, p.size);

          if (p.size > 4.2) {
            const inner = p.size * 0.34;
            const [cr, cg, cb] = pal.core;
            ctx.fillStyle = `rgba(${cr}, ${cg}, ${cb}, ${(p.alpha * 0.75).toFixed(3)})`;
            ctx.fillRect(-inner * 0.5, -inner * 0.5, inner, inner);
          }
          ctx.restore();
        } else {
          const waveX = Math.sin(elapsed * p.freq + p.phase) * p.sway * 0.45 + p.vx + p.pushVx;
          const totalVy = p.vy + p.pushVy;
          const angle = Math.atan2(totalVy, waveX);
          const tailLen = Math.min(20, Math.max(5, Math.hypot(waveX, totalVy) * 0.24));

          const tx = p.x - Math.cos(angle) * tailLen;
          const ty = p.y - Math.sin(angle) * tailLen;

          const grad = ctx.createLinearGradient(p.x, p.y, tx, ty);
          const [cr, cg, cb] = pal.core;
          grad.addColorStop(0, `rgba(${cr}, ${cg}, ${cb}, ${Math.min(1, p.alpha * 1.15).toFixed(3)})`);
          grad.addColorStop(0.32, `rgba(${r}, ${g}, ${b}, ${p.alpha.toFixed(3)})`);
          grad.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);

          ctx.strokeStyle = grad;
          ctx.lineWidth = p.size;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(tx, ty);
          ctx.stroke();

          const headR = p.size * 2.2;
          const headGrad = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, headR);
          headGrad.addColorStop(0, `rgba(${r}, ${g}, ${b}, ${(p.alpha * 0.55).toFixed(3)})`);
          headGrad.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);
          ctx.fillStyle = headGrad;
          ctx.beginPath();
          ctx.arc(p.x, p.y, headR, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Layer 6: Interactive Click/Tap Expanding Energy Ripple Rings
      for (let i = ripples.length - 1; i >= 0; i -= 1) {
        const rp = ripples[i];
        if (dt > 0) {
          rp.age += dt;
        }
        if (rp.age >= rp.maxAge) {
          ripples.splice(i, 1);
          continue;
        }
        const t = rp.age / rp.maxAge;
        const easeOut = 1 - Math.pow(1 - t, 3);
        const radius = 8 + easeOut * rp.maxRadius;
        const fade = Math.pow(1 - t, 1.65) * (pal.isLight ? 0.42 : 0.62);

        const ringColor = pal.hasCustomAccent ? pal.accent : pal.gold;
        ctx.strokeStyle = rgba(ringColor, fade);
        ctx.lineWidth = Math.max(0.8, 2.0 * (1 - t * 0.65));
        ctx.beginPath();
        ctx.arc(rp.x, rp.y, radius, 0, Math.PI * 2);
        ctx.stroke();

        // Delicate inner harmonic ring
        if (radius > 18) {
          ctx.strokeStyle = rgba(
            pal.isRainbow ? pal.circuitSecondaryGlow : pal.crimson,
            fade * 0.56
          );
          ctx.lineWidth = Math.max(0.6, 1.1 * (1 - t * 0.7));
          ctx.beginPath();
          ctx.arc(rp.x, rp.y, radius * 0.72, 0, Math.PI * 2);
          ctx.stroke();
        }
      }

      // Layer 7: Interactive Pointer Trail & Click/Tap Radial Fiery Burst Sparks
      for (let i = burstSparks.length - 1; i >= 0; i -= 1) {
        const sp = burstSparks[i];
        if (dt > 0) {
          sp.life += dt;
          if (sp.life >= sp.maxLife) {
            burstSparks.splice(i, 1);
            continue;
          }
          const drag = Math.exp(-3.1 * dt);
          sp.vx *= drag;
          sp.vy = sp.vy * drag - 42 * dt; // subtle thermal buoyancy
          sp.x += sp.vx * dt;
          sp.y += sp.vy * dt;
        }

        const t = sp.life / sp.maxLife;
        const alpha = Math.pow(1 - t, 1.45) * (pal.isLight ? 0.72 : 0.94);
        if (alpha <= 0.01) continue;

        const [r, g, b] = pickParticleColor(pal, sp.hueBucket);
        const [cr, cg, cb] = pal.core;
        const speed = Math.hypot(sp.vx, sp.vy);
        const angle = Math.atan2(sp.vy, sp.vx);
        const tailLen = Math.min(22, Math.max(4, speed * 0.095));
        const tx = sp.x - Math.cos(angle) * tailLen;
        const ty = sp.y - Math.sin(angle) * tailLen;

        const grad = ctx.createLinearGradient(sp.x, sp.y, tx, ty);
        grad.addColorStop(0, `rgba(${cr}, ${cg}, ${cb}, ${Math.min(1, alpha * 1.1).toFixed(3)})`);
        grad.addColorStop(0.35, `rgba(${r}, ${g}, ${b}, ${alpha.toFixed(3)})`);
        grad.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);

        ctx.strokeStyle = grad;
        ctx.lineWidth = Math.max(0.8, sp.size * (1 - t * 0.45));
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(sp.x, sp.y);
        ctx.lineTo(tx, ty);
        ctx.stroke();
      }

      ctx.restore();
    };

    if (prefersReducedMotion) {
      const renderStatic = () => drawFrame(0, 1.2);
      staticRedrawRef.current = renderStatic;
      renderStatic();
      const handleStaticResize = () => {
        resize();
        renderStatic();
      };
      window.addEventListener('resize', handleStaticResize, { passive: true });
      return () => {
        staticRedrawRef.current = null;
        window.removeEventListener('resize', handleStaticResize);
      };
    }

    staticRedrawRef.current = null;

    const handlePointerMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      const now = performance.now();
      const dx = e.clientX - pointer.targetX;
      const dy = e.clientY - pointer.targetY;
      pointer.targetX = e.clientX;
      pointer.targetY = e.clientY;
      pointer.isInside = true;
      pointer.lastMoveTs = now;

      // Occasional delicate trailing ember when moving cursor briskly
      const moveDist = Math.hypot(dx, dy);
      if (!isMobileViewport && moveDist > 12 && now - pointer.lastTrailSpawnTs > 56) {
        pointer.lastTrailSpawnTs = now;
        const bucket: 0 | 1 | 2 = paletteRef.current.hasCustomAccent
          ? Math.random() < 0.55
            ? 2
            : 0
          : Math.random() < 0.5
            ? 0
            : 1;
        spawnBurstSpark(
          e.clientX + (Math.random() - 0.5) * 8,
          e.clientY + (Math.random() - 0.5) * 8,
          dx * 1.4 + (Math.random() - 0.5) * 32,
          dy * 1.4 - 22 + (Math.random() - 0.5) * 28,
          1.2 + Math.random() * 1.2,
          0.42 + Math.random() * 0.34,
          bucket
        );
      }
    };

    const handlePointerDown = (e: PointerEvent) => {
      const x = e.clientX;
      const y = e.clientY;
      const now = performance.now();

      if (e.pointerType !== 'touch') {
        pointer.targetX = x;
        pointer.targetY = y;
        pointer.isInside = true;
        pointer.lastMoveTs = now;
      }

      // 1. Delicate expanding energy ripple ring
      if (ripples.length >= maxRipples) {
        ripples.shift();
      }
      ripples.push({
        x,
        y,
        age: 0,
        maxAge: 0.72,
        maxRadius: isMobileViewport ? 78 : 104,
      });

      // 2. Refined radial burst of 10-14 fiery golden/accent sparks
      const burstCount = isMobileViewport ? 10 : 12;
      const hasCustom = paletteRef.current.hasCustomAccent;
      for (let i = 0; i < burstCount; i += 1) {
        const baseAngle = (i / burstCount) * Math.PI * 2;
        const angle = baseAngle + (Math.random() - 0.5) * 0.34;
        const speed = (isMobileViewport ? 72 : 95) + Math.random() * (isMobileViewport ? 88 : 125);
        const bucket: 0 | 1 | 2 = hasCustom
          ? i % 2 === 0
            ? 2
            : i % 3 === 0
              ? 1
              : 0
          : (i % 3) as 0 | 1 | 2;
        spawnBurstSpark(
          x,
          y,
          Math.cos(angle) * speed,
          Math.sin(angle) * speed - 14,
          1.4 + Math.random() * 1.5,
          0.55 + Math.random() * 0.38,
          bucket
        );
      }

      // 3. Gentle radial nudge & golden glint flash on nearby money stacks
      for (let i = 0; i < moneyStacks.length; i += 1) {
        const s = moneyStacks[i];
        const dx = s.x + s.ox - x;
        const dy = s.y + s.oy - y;
        const dist = Math.hypot(dx, dy);
        if (dist > 1 && dist < 240) {
          const factor = (1 - dist / 240) * 90;
          s.ovx += (dx / dist) * factor;
          s.ovy += (dy / dist) * factor;
          s.tiltBoost = Math.min(0.75, s.tiltBoost + 0.35);
          s.glintFlash = 1;
        }
      }

      // 4. Surge nearby electronic circuit nodes
      const svgScale = Math.max(width / 1440, height / 900);
      const svgOffX = (width - 1440 * svgScale) * 0.5;
      const svgOffY = (height - 900 * svgScale) * 0.5;
      for (let i = 0; i < circuitNodes.length; i += 1) {
        const n = circuitNodes[i];
        const nx = n.svgX * svgScale + svgOffX;
        const ny = n.svgY * svgScale + svgOffY;
        const dist = Math.hypot(nx - x, ny - y);
        if (dist < 340) {
          n.surge = Math.min(1, n.surge + (1 - dist / 340) * 0.95);
        }
      }
    };

    const handlePointerLeave = () => {
      pointer.isInside = false;
    };

    let rafId = 0;
    let lastDrawTs = 0;
    let elapsed = 0;
    let paused = document.visibilityState === 'hidden';

    const tick = (now: number) => {
      if (paused) return;
      // Throttle mobile canvas draws to ~30fps to save GPU/battery while preserving 60fps on desktop
      if (isMobileViewport && lastDrawTs > 0 && now - lastDrawTs < 32) {
        rafId = window.requestAnimationFrame(tick);
        return;
      }
      const dt =
        lastDrawTs > 0 ? Math.min(0.06, Math.max(0.001, (now - lastDrawTs) / 1000)) : 0.016;
      lastDrawTs = now;
      elapsed += dt;
      drawFrame(dt, elapsed);
      rafId = window.requestAnimationFrame(tick);
    };

    const handleVisibility = () => {
      paused = document.visibilityState === 'hidden';
      if (!paused) {
        lastDrawTs = 0;
        rafId = window.requestAnimationFrame(tick);
      } else if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };

    window.addEventListener('resize', resize, { passive: true });
    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    window.addEventListener('pointerdown', handlePointerDown, { passive: true });
    window.addEventListener('pointerleave', handlePointerLeave, { passive: true });
    window.addEventListener('blur', handlePointerLeave, { passive: true });
    document.addEventListener('visibilitychange', handleVisibility);

    if (!paused) {
      rafId = window.requestAnimationFrame(tick);
    }

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('pointerleave', handlePointerLeave);
      window.removeEventListener('blur', handlePointerLeave);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [isMobileViewport, prefersReducedMotion]);

  return (
    <canvas
      ref={canvasRef}
      className="pointer-events-none absolute inset-0 h-full w-full"
      style={{ willChange: 'transform' }}
      aria-hidden="true"
    />
  );
};

const GATEWAY_PALETTE = {
  backdropWash:
    'radial-gradient(ellipse 85% 65% at 18% 14%, rgba(168, 22, 30, 0.14) 0%, transparent 56%), radial-gradient(ellipse 75% 60% at 84% 84%, rgba(212, 164, 55, 0.20) 0%, transparent 58%), linear-gradient(155deg, #FAF6F0 0%, #F4ECE4 50%, #EFE4DA 100%)',
  orbPrimary: 'rgba(185, 28, 34, 0.15)',
  orbSecondary: 'rgba(212, 164, 55, 0.22)',
  orbTertiary: 'rgba(220, 96, 30, 0.12)',
  ringStroke: 'rgba(196, 136, 38, 0.28)',
  accentCrimson: 'rgba(202, 30, 38, 0.42)',
  glowRgba: 'rgba(202, 30, 38, 0.16)',
  dotColor: 'rgba(89, 65, 51, 0.11)',
};

const ROLE_DARK_AURAS: Record<
  UserRole | 'gateway',
  {
    orbPrimary: string;
    orbSecondary: string;
    orbTertiary: string;
    washTint: string;
  }
> = {
  gateway: {
    orbPrimary: 'rgba(204, 28, 36, 0.22)',
    orbSecondary: 'rgba(244, 202, 115, 0.17)',
    orbTertiary: 'rgba(232, 96, 30, 0.14)',
    washTint: 'rgba(180, 22, 30, 0.15)',
  },
  ai_manager: {
    orbPrimary: 'rgba(240, 196, 86, 0.28)',
    orbSecondary: 'rgba(210, 34, 42, 0.20)',
    orbTertiary: 'rgba(247, 220, 136, 0.18)',
    washTint: 'rgba(200, 150, 46, 0.19)',
  },
  lider: {
    orbPrimary: 'rgba(124, 58, 237, 0.25)',
    orbSecondary: 'rgba(220, 46, 56, 0.16)',
    orbTertiary: 'rgba(244, 202, 115, 0.16)',
    washTint: 'rgba(124, 58, 237, 0.17)',
  },
  admin: {
    orbPrimary: 'rgba(204, 30, 38, 0.24)',
    orbSecondary: 'rgba(244, 202, 115, 0.16)',
    orbTertiary: 'rgba(148, 16, 24, 0.19)',
    washTint: 'rgba(185, 28, 28, 0.15)',
  },
  telemarketing: {
    orbPrimary: 'rgba(6, 182, 212, 0.20)',
    orbSecondary: 'rgba(244, 202, 115, 0.14)',
    orbTertiary: 'rgba(214, 40, 46, 0.12)',
    washTint: 'rgba(8, 145, 178, 0.14)',
  },
  vendedor: {
    orbPrimary: 'rgba(85, 107, 47, 0.22)',
    orbSecondary: 'rgba(224, 168, 68, 0.17)',
    orbTertiary: 'rgba(196, 38, 42, 0.12)',
    washTint: 'rgba(85, 107, 47, 0.14)',
  },
};

export const DashboardBackdrop: React.FC<DashboardBackdropProps> = ({
  role = 'gateway',
  stage,
  surfaceTheme = 'porcelain',
  customAccentColor,
  aiManagerAccentColor = null,
}) => {
  const prefersReducedMotion = Boolean(useReducedMotion());
  const isMobileViewport = useIsMobileViewport();
  const shouldReduceAmbientMotion = prefersReducedMotion || isMobileViewport;

  const isGateway = role === 'gateway';
  const isAiManager = role === 'ai_manager';
  const isLider = role === 'lider';
  const isVault = stage === 'filter2_pin';
  const isObsidian = surfaceTheme === 'obsidian-marble';
  const isRoyalBlue = surfaceTheme === 'royal-blue';
  const isDarkSurface = isObsidian || isRoyalBlue;

  const resolvedAccent = customAccentColor !== undefined ? customAccentColor : aiManagerAccentColor;
  const isRainbowAi = !isGateway && isRainbowAccent(resolvedAccent);

  const customAiAccent = useMemo(
    () => (isRainbowAi ? null : resolveCustomAiAccent(role, resolvedAccent)),
    [role, resolvedAccent, isRainbowAi]
  );

  const theme = isGateway ? null : getRoleTheme(role);
  const darkAura = ROLE_DARK_AURAS[role] ?? ROLE_DARK_AURAS.gateway;

  const palette = isRainbowAi
    ? isObsidian
      ? {
          backdropWash:
            'radial-gradient(ellipse 84% 64% at 15% 14%, rgba(232, 121, 249, 0.20) 0%, transparent 56%), radial-gradient(ellipse 76% 60% at 85% 84%, rgba(56, 189, 248, 0.19) 0%, transparent 58%), radial-gradient(ellipse 56% 46% at 72% 18%, rgba(250, 204, 21, 0.14) 0%, transparent 54%), linear-gradient(155deg, #09080C 0%, #13101A 48%, #09080D 100%)',
          orbPrimary: 'rgba(232, 121, 249, 0.24)',
          orbSecondary: 'rgba(56, 189, 248, 0.22)',
          orbTertiary: 'rgba(74, 222, 128, 0.16)',
          ringStroke: 'rgba(192, 132, 252, 0.46)',
          accentCrimson: 'rgba(56, 189, 248, 0.56)',
          glowRgba: 'rgba(168, 85, 247, 0.36)',
          dotColor: 'rgba(192, 132, 252, 0.11)',
        }
      : isRoyalBlue
        ? {
            backdropWash:
              'radial-gradient(ellipse 82% 62% at 18% 12%, rgba(232, 121, 249, 0.20) 0%, transparent 58%), radial-gradient(ellipse 74% 58% at 84% 86%, rgba(74, 222, 128, 0.16) 0%, transparent 58%), radial-gradient(ellipse 58% 48% at 76% 18%, rgba(56, 189, 248, 0.22) 0%, transparent 56%), linear-gradient(155deg, #040B24 0%, #0A1D56 38%, #132A7A 72%, #071135 100%)',
            orbPrimary: 'rgba(232, 121, 249, 0.24)',
            orbSecondary: 'rgba(56, 189, 248, 0.22)',
            orbTertiary: 'rgba(250, 204, 21, 0.16)',
            ringStroke: 'rgba(196, 181, 253, 0.46)',
            accentCrimson: 'rgba(56, 189, 248, 0.56)',
            glowRgba: 'rgba(168, 85, 247, 0.34)',
            dotColor: 'rgba(196, 181, 253, 0.11)',
          }
        : {
            backdropWash:
              'radial-gradient(ellipse 85% 65% at 15% 12%, rgba(255, 95, 109, 0.13) 0%, transparent 56%), radial-gradient(ellipse 75% 60% at 86% 82%, rgba(56, 189, 248, 0.14) 0%, transparent 58%), radial-gradient(ellipse 58% 48% at 72% 16%, rgba(168, 85, 247, 0.15) 0%, transparent 56%), linear-gradient(155deg, #FEFCFF 0%, #FAF5FF 48%, #F2F7FF 100%)',
            orbPrimary: 'rgba(232, 121, 249, 0.19)',
            orbSecondary: 'rgba(56, 189, 248, 0.18)',
            orbTertiary: 'rgba(251, 191, 36, 0.18)',
            ringStroke: 'rgba(124, 58, 237, 0.30)',
            accentCrimson: 'rgba(14, 165, 233, 0.44)',
            glowRgba: 'rgba(168, 85, 247, 0.26)',
            dotColor: 'rgba(124, 58, 237, 0.10)',
          }
    : customAiAccent
    ? isObsidian
      ? {
          backdropWash: `radial-gradient(ellipse 84% 64% at 16% 14%, ${rgba(customAiAccent.bright, 0.24)} 0%, transparent 56%), radial-gradient(ellipse 74% 58% at 84% 84%, ${rgba(customAiAccent.mid, 0.18)} 0%, transparent 58%), radial-gradient(ellipse 52% 44% at 72% 18%, rgba(214, 36, 41, 0.12) 0%, transparent 54%), linear-gradient(155deg, #09080A 0%, #131116 48%, #09080A 100%)`,
          orbPrimary: rgba(customAiAccent.bright, 0.28),
          orbSecondary: rgba(customAiAccent.mid, 0.22),
          orbTertiary: rgba(customAiAccent.bright, 0.18),
          ringStroke: rgba(customAiAccent.bright, 0.48),
          accentCrimson: rgba(customAiAccent.mid, 0.62),
          glowRgba: rgba(customAiAccent.bright, 0.36),
          dotColor: rgba(customAiAccent.bright, 0.11),
        }
      : isRoyalBlue
        ? {
            backdropWash: `radial-gradient(ellipse 82% 62% at 18% 12%, ${rgba(customAiAccent.bright, 0.24)} 0%, transparent 58%), radial-gradient(ellipse 72% 58% at 84% 86%, rgba(244, 202, 115, 0.15) 0%, transparent 58%), radial-gradient(ellipse 58% 48% at 76% 18%, ${rgba(customAiAccent.mid, 0.20)} 0%, transparent 56%), linear-gradient(155deg, #040B24 0%, #0A1D56 38%, #102C7A 72%, #061133 100%)`,
            orbPrimary: rgba(customAiAccent.bright, 0.26),
            orbSecondary: rgba(customAiAccent.mid, 0.22),
            orbTertiary: 'rgba(244, 202, 115, 0.16)',
            ringStroke: rgba(customAiAccent.bright, 0.46),
            accentCrimson: rgba(customAiAccent.mid, 0.58),
            glowRgba: rgba(customAiAccent.bright, 0.34),
            dotColor: rgba(customAiAccent.bright, 0.11),
          }
        : {
            backdropWash: `radial-gradient(ellipse 85% 65% at 15% 12%, ${rgba(customAiAccent.mid, 0.16)} 0%, transparent 58%), radial-gradient(ellipse 75% 60% at 86% 82%, ${rgba(customAiAccent.deep, 0.12)} 0%, transparent 60%), radial-gradient(ellipse 55% 45% at 72% 16%, ${rgba(customAiAccent.bright, 0.20)} 0%, transparent 55%), linear-gradient(155deg, #FEFCF8 0%, #F8F3EC 48%, #F2EAE0 100%)`,
            orbPrimary: rgba(customAiAccent.mid, 0.19),
            orbSecondary: rgba(customAiAccent.deep, 0.15),
            orbTertiary: rgba(customAiAccent.bright, 0.22),
            ringStroke: rgba(customAiAccent.deep, 0.30),
            accentCrimson: rgba(customAiAccent.mid, 0.44),
            glowRgba: rgba(customAiAccent.mid, 0.26),
            dotColor: rgba(customAiAccent.deep, 0.10),
          }
    : isObsidian
      ? {
          backdropWash: isAiManager
            ? 'radial-gradient(ellipse 82% 62% at 16% 14%, rgba(232, 189, 85, 0.22) 0%, transparent 56%), radial-gradient(ellipse 74% 58% at 84% 84%, rgba(204, 30, 38, 0.17) 0%, transparent 58%), linear-gradient(155deg, #090807 0%, #14100C 48%, #0A0808 100%)'
            : isLider
              ? 'radial-gradient(ellipse 82% 62% at 16% 14%, rgba(124, 58, 237, 0.22) 0%, transparent 56%), radial-gradient(ellipse 74% 58% at 84% 84%, rgba(204, 34, 42, 0.14) 0%, transparent 58%), linear-gradient(155deg, #09070F 0%, #140F21 48%, #0B0812 100%)'
              : `radial-gradient(ellipse 80% 60% at 16% 14%, ${darkAura.washTint} 0%, transparent 56%), radial-gradient(ellipse 70% 55% at 84% 84%, rgba(244, 202, 115, 0.12) 0%, transparent 58%), linear-gradient(155deg, #080708 0%, #120F11 48%, #09080A 100%)`,
          orbPrimary: darkAura.orbPrimary,
          orbSecondary: darkAura.orbSecondary,
          orbTertiary: darkAura.orbTertiary,
          ringStroke: isAiManager
            ? 'rgba(245, 214, 123, 0.48)'
            : isLider
              ? 'rgba(196, 181, 253, 0.40)'
              : 'rgba(244, 202, 115, 0.36)',
          accentCrimson: 'rgba(226, 40, 48, 0.58)',
          glowRgba: isAiManager
            ? 'rgba(232, 189, 85, 0.36)'
            : isLider
              ? 'rgba(139, 92, 246, 0.30)'
              : 'rgba(226, 40, 48, 0.26)',
          dotColor: isAiManager
            ? 'rgba(245, 214, 123, 0.11)'
            : isLider
              ? 'rgba(196, 181, 253, 0.10)'
              : 'rgba(244, 202, 115, 0.09)',
        }
      : isRoyalBlue
        ? {
            backdropWash: `radial-gradient(ellipse 82% 62% at 18% 12%, rgba(59, 130, 246, 0.22) 0%, transparent 58%), radial-gradient(ellipse 72% 58% at 84% 86%, rgba(244, 202, 115, 0.16) 0%, transparent 58%), radial-gradient(ellipse 55% 45% at 74% 18%, ${darkAura.washTint} 0%, transparent 55%), linear-gradient(155deg, #040B24 0%, #0A1D56 38%, #102C7A 72%, #061133 100%)`,
            orbPrimary: isAiManager ? 'rgba(232, 189, 85, 0.24)' : 'rgba(37, 99, 235, 0.26)',
            orbSecondary: darkAura.orbPrimary,
            orbTertiary: 'rgba(244, 202, 115, 0.18)',
            ringStroke: isAiManager ? 'rgba(245, 214, 123, 0.44)' : 'rgba(244, 202, 115, 0.34)',
            accentCrimson: 'rgba(236, 56, 66, 0.52)',
            glowRgba: isAiManager ? 'rgba(232, 189, 85, 0.32)' : 'rgba(96, 165, 250, 0.28)',
            dotColor: isAiManager ? 'rgba(245, 214, 123, 0.11)' : 'rgba(147, 197, 253, 0.10)',
          }
        : theme
          ? {
              backdropWash: theme.backdropWash,
              orbPrimary: theme.orbPrimary,
              orbSecondary: theme.orbSecondary,
              orbTertiary: theme.orbTertiary,
              ringStroke: theme.ringStroke,
              accentCrimson: 'rgba(196, 30, 38, 0.38)',
              glowRgba: theme.glowRgba,
              dotColor: `${theme.primary}1A`,
            }
          : GATEWAY_PALETTE;

  const watermarkOpacity = isDarkSurface ? 0.34 : isGateway || isVault ? 0.34 : 0.24;

  const watermarkFilter = isMobileViewport
    ? isObsidian
      ? 'brightness(1.06) contrast(1.08)'
      : isRoyalBlue
        ? 'brightness(1.08) contrast(1.08)'
        : 'contrast(1.05) saturate(1.06)'
    : isRainbowAi
      ? isDarkSurface
        ? 'drop-shadow(0 14px 36px rgba(232, 121, 249, 0.34)) drop-shadow(0 0 24px rgba(56, 189, 248, 0.30)) brightness(1.08) contrast(1.08)'
        : 'drop-shadow(0 12px 30px rgba(139, 92, 246, 0.26)) contrast(1.06) saturate(1.06)'
      : customAiAccent
        ? isDarkSurface
          ? `drop-shadow(0 14px 36px ${rgba(customAiAccent.mid, 0.38)}) drop-shadow(0 0 24px ${rgba(customAiAccent.bright, 0.30)}) brightness(1.08) contrast(1.08)`
          : `drop-shadow(0 12px 30px ${rgba(customAiAccent.mid, 0.28)}) contrast(1.06) saturate(1.06)`
        : isObsidian
          ? 'drop-shadow(0 14px 36px rgba(226, 40, 48, 0.34)) drop-shadow(0 0 24px rgba(244, 202, 115, 0.28)) brightness(1.08) contrast(1.08)'
          : isRoyalBlue
            ? 'drop-shadow(0 14px 36px rgba(244, 202, 115, 0.34)) drop-shadow(0 0 24px rgba(226, 40, 48, 0.22)) brightness(1.1) contrast(1.08)'
            : `drop-shadow(0 12px 30px ${palette.glowRgba}) contrast(1.06) saturate(1.06)`;

  const haloBackground = isRainbowAi
    ? isDarkSurface
      ? 'radial-gradient(circle, rgba(232, 121, 249, 0.22) 0%, rgba(56, 189, 248, 0.16) 44%, transparent 74%)'
      : 'radial-gradient(circle, rgba(255, 250, 255, 0.84) 0%, rgba(168, 85, 247, 0.20) 46%, transparent 74%)'
    : customAiAccent
      ? isDarkSurface
        ? `radial-gradient(circle, ${rgba(customAiAccent.bright, 0.24)} 0%, ${rgba(customAiAccent.mid, 0.16)} 42%, transparent 74%)`
        : `radial-gradient(circle, rgba(255, 250, 240, 0.82) 0%, ${rgba(customAiAccent.mid, 0.22)} 46%, transparent 74%)`
      : isObsidian
        ? 'radial-gradient(circle, rgba(226, 40, 48, 0.24) 0%, rgba(244, 202, 115, 0.16) 40%, transparent 72%)'
        : isRoyalBlue
          ? 'radial-gradient(circle, rgba(244, 202, 115, 0.22) 0%, rgba(226, 40, 48, 0.14) 42%, transparent 74%)'
          : `radial-gradient(circle, rgba(255,250,240,0.8) 0%, ${palette.glowRgba} 46%, transparent 74%)`;

  const hearthGlowBackground = isRainbowAi
    ? isDarkSurface
      ? 'radial-gradient(ellipse 78% 44% at 50% 106%, rgba(232, 121, 249, 0.20) 0%, rgba(56, 189, 248, 0.16) 38%, transparent 74%)'
      : 'radial-gradient(ellipse 76% 36% at 50% 106%, rgba(168, 85, 247, 0.10) 0%, rgba(56, 189, 248, 0.10) 40%, transparent 74%)'
    : customAiAccent
      ? isDarkSurface
        ? `radial-gradient(ellipse 78% 44% at 50% 106%, rgba(214, 34, 42, 0.22) 0%, ${rgba(customAiAccent.mid, 0.18)} 38%, transparent 74%)`
        : `radial-gradient(ellipse 76% 36% at 50% 106%, rgba(202, 34, 40, 0.09) 0%, ${rgba(customAiAccent.mid, 0.12)} 40%, transparent 74%)`
      : isObsidian
        ? 'radial-gradient(ellipse 76% 42% at 50% 106%, rgba(214, 34, 42, 0.24) 0%, rgba(240, 168, 52, 0.14) 36%, transparent 74%)'
        : isRoyalBlue
          ? 'radial-gradient(ellipse 76% 42% at 50% 106%, rgba(214, 42, 52, 0.20) 0%, rgba(244, 202, 115, 0.13) 38%, transparent 74%)'
          : 'radial-gradient(ellipse 76% 36% at 50% 106%, rgba(202, 34, 40, 0.10) 0%, rgba(212, 164, 55, 0.11) 40%, transparent 74%)';

  const vignetteBackground = isObsidian
    ? 'radial-gradient(circle at 50% 48%, transparent 42%, rgba(0, 0, 0, 0.56) 100%)'
    : isRoyalBlue
      ? 'radial-gradient(circle at 50% 48%, transparent 42%, rgba(2, 6, 23, 0.54) 100%)'
      : 'radial-gradient(circle at 50% 48%, transparent 46%, rgba(255, 255, 255, 0.22) 100%)';

  const circuitBaseStroke = isRainbowAi
    ? isDarkSurface
      ? 'rgba(192, 132, 252, 0.20)'
      : 'rgba(124, 58, 237, 0.18)'
    : customAiAccent
      ? isDarkSurface
        ? rgba(customAiAccent.bright, 0.19)
        : rgba(customAiAccent.deep, 0.18)
      : isDarkSurface
        ? 'rgba(244, 202, 115, 0.14)'
        : 'rgba(184, 126, 36, 0.15)';

  const circuitCrimsonStroke = isRainbowAi
    ? isDarkSurface
      ? 'rgba(56, 189, 248, 0.28)'
      : 'rgba(14, 165, 233, 0.20)'
    : customAiAccent
      ? isDarkSurface
        ? rgba(customAiAccent.mid, 0.28)
        : rgba(customAiAccent.mid, 0.20)
      : isDarkSurface
        ? 'rgba(226, 40, 48, 0.22)'
        : 'rgba(194, 28, 36, 0.16)';

  const pulsePrimaryStart = isRainbowAi
    ? '#F7E06E'
    : customAiAccent
      ? customAiAccent.hexBright
      : '#FFF2B8';
  const pulsePrimaryMid = isRainbowAi
    ? '#38BDF8'
    : customAiAccent
      ? customAiAccent.hex
      : '#F5CF6B';
  const pulseSecondaryMid = isRainbowAi
    ? '#E879F9'
    : customAiAccent
      ? customAiAccent.hexBright
      : '#E12D39';

  const marbleAccentStop = isRainbowAi
    ? '#E879F9'
    : customAiAccent
      ? customAiAccent.hexBright
      : '#F4CA73';
  const marbleSecondaryStop = isRainbowAi
    ? '#38BDF8'
    : customAiAccent
      ? customAiAccent.hex
      : '#E12D39';

  return (
    <div
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden select-none"
      style={{
        transform: 'translateZ(0)',
        WebkitBackfaceVisibility: 'hidden',
        backfaceVisibility: 'hidden',
        contain: 'layout style paint',
      }}
      aria-hidden="true"
    >
      {/* 1. Surface & role-tinted atmospheric wash */}
      <div
        className="absolute inset-0 transition-all duration-700"
        style={{
          background: palette.backdropWash,
          backgroundAttachment: 'scroll',
        }}
      />

      {/* 2. Nero Marquina luxury black marble champagne-gold & crimson-ember veining */}
      {isObsidian && (
        <svg
          className="absolute inset-0 h-full w-full opacity-85 transition-opacity duration-700"
          viewBox="0 0 1440 900"
          preserveAspectRatio="none"
          fill="none"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="dsb-marble-gold-a" x1="0%" y1="100%" x2="100%" y2="0%">
              <stop offset="0%" stopColor={marbleAccentStop} stopOpacity="0" />
              <stop offset="28%" stopColor={marbleAccentStop} stopOpacity="0.24" />
              <stop offset="56%" stopColor={marbleSecondaryStop} stopOpacity="0.16" />
              <stop offset="82%" stopColor={marbleAccentStop} stopOpacity="0.22" />
              <stop offset="100%" stopColor={marbleAccentStop} stopOpacity="0" />
            </linearGradient>
            <linearGradient id="dsb-marble-ivory" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0" />
              <stop offset="35%" stopColor="#F8F4EC" stopOpacity="0.13" />
              <stop offset="68%" stopColor={marbleAccentStop} stopOpacity="0.16" />
              <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
            </linearGradient>
            {!isMobileViewport && (
              <filter id="dsb-marble-glow" x="-10%" y="-10%" width="120%" height="120%">
                <feGaussianBlur stdDeviation="4" />
              </filter>
            )}
          </defs>
          <path
            d="M-60 760 C 180 650, 340 540, 560 470 C 780 400, 960 280, 1220 150 C 1320 100, 1410 55, 1500 10"
            stroke="url(#dsb-marble-gold-a)"
            strokeWidth={isMobileViewport ? 4 : 7}
            strokeOpacity={isMobileViewport ? 0.35 : 0.9}
            strokeLinecap="round"
            filter={isMobileViewport ? undefined : 'url(#dsb-marble-glow)'}
          />
          <path
            d="M160 940 C 370 790, 590 700, 810 560 C 1020 425, 1190 365, 1480 240"
            stroke="url(#dsb-marble-ivory)"
            strokeWidth={isMobileViewport ? 3 : 5}
            strokeOpacity={isMobileViewport ? 0.32 : 0.85}
            strokeLinecap="round"
            filter={isMobileViewport ? undefined : 'url(#dsb-marble-glow)'}
          />
          <path
            d="M-60 760 C 180 650, 340 540, 560 470 C 780 400, 960 280, 1220 150 C 1320 100, 1410 55, 1500 10"
            stroke="url(#dsb-marble-gold-a)"
            strokeWidth="1.4"
            strokeLinecap="round"
          />
          <path
            d="M160 940 C 370 790, 590 700, 810 560 C 1020 425, 1190 365, 1480 240"
            stroke="url(#dsb-marble-ivory)"
            strokeWidth="1.15"
            strokeLinecap="round"
          />
          <path
            d="M-40 310 C 160 240, 320 205, 510 120 C 660 52, 790 24, 940 -30"
            stroke="url(#dsb-marble-gold-a)"
            strokeWidth="1.05"
            strokeLinecap="round"
          />
        </svg>
      )}

      {/* 2b. Imperial Royal Blue / Sapphire crystal facet & gold shimmer */}
      {isRoyalBlue && (
        <svg
          className="absolute inset-0 h-full w-full opacity-90 transition-opacity duration-700"
          viewBox="0 0 1440 900"
          preserveAspectRatio="none"
          fill="none"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="dsb-sapphire-facet" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor={customAiAccent ? customAiAccent.hexBright : '#93C5FD'} stopOpacity="0.16" />
              <stop offset="48%" stopColor="#1A44A8" stopOpacity="0.06" />
              <stop offset="100%" stopColor={marbleAccentStop} stopOpacity="0.14" />
            </linearGradient>
            <linearGradient id="dsb-sapphire-vein" x1="0%" y1="100%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#93C5FD" stopOpacity="0" />
              <stop offset="32%" stopColor={customAiAccent ? customAiAccent.hexBright : '#93C5FD'} stopOpacity="0.24" />
              <stop offset="64%" stopColor={marbleAccentStop} stopOpacity="0.22" />
              <stop offset="100%" stopColor="#93C5FD" stopOpacity="0" />
            </linearGradient>
          </defs>
          <polygon points="0,0 520,0 240,420 0,280" fill="url(#dsb-sapphire-facet)" opacity="0.45" />
          <polygon points="1440,900 940,900 1210,480 1440,620" fill="url(#dsb-sapphire-facet)" opacity="0.4" />
          <path
            d="M-40 720 C 220 590, 440 500, 720 420 C 980 345, 1210 210, 1490 60"
            stroke="url(#dsb-sapphire-vein)"
            strokeWidth="1.4"
            strokeLinecap="round"
          />
          <path
            d="M120 930 C 400 770, 680 650, 960 510 C 1170 405, 1320 330, 1500 230"
            stroke="url(#dsb-sapphire-vein)"
            strokeWidth="1.1"
            strokeLinecap="round"
          />
        </svg>
      )}

      {/* 3. Subtle architectural micro-grid */}
      <div
        className="absolute inset-0 opacity-60"
        style={{
          backgroundImage: `radial-gradient(${palette.dotColor} 1px, transparent 1px)`,
          backgroundSize: '30px 30px',
          backgroundAttachment: 'scroll',
        }}
      />

      {/* 4. Imperial Golden Circuitry & Energy Pulses (Direct DNA of QR Caliente logo.jpg) */}
      <svg
        className="absolute inset-0 h-full w-full transition-opacity duration-700"
        viewBox="0 0 1440 900"
        preserveAspectRatio="xMidYMid slice"
        fill="none"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="qrc-pulse-gold" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={pulsePrimaryStart} stopOpacity="0" />
            <stop offset="45%" stopColor={pulsePrimaryMid} stopOpacity="0.95" />
            <stop offset="75%" stopColor={pulseSecondaryMid} stopOpacity="0.85" />
            <stop offset="100%" stopColor={pulseSecondaryMid} stopOpacity="0" />
          </linearGradient>
          <linearGradient id="qrc-pulse-crimson" x1="100%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor={pulseSecondaryMid} stopOpacity="0" />
            <stop offset="42%" stopColor={pulseSecondaryMid} stopOpacity="0.9" />
            <stop offset="72%" stopColor={pulsePrimaryMid} stopOpacity="0.9" />
            <stop offset="100%" stopColor={pulsePrimaryStart} stopOpacity="0" />
          </linearGradient>
        </defs>

        {/* Top-Left 45-degree circuit cluster */}
        <g stroke={circuitBaseStroke} strokeWidth="1.15" strokeLinecap="round" strokeLinejoin="round">
          <path d="M-10 120 H110 L165 175 H285 L325 135 H390" />
          <path d="M-10 175 H76 L132 231 H215" />
          <path d="M60 -10 V64 L118 122 H210 L248 84" />
          <circle cx="394" cy="135" r="3.5" fill={circuitBaseStroke} />
          <circle cx="219" cy="231" r="3" />
          <circle cx="251" cy="81" r="3" />
        </g>
        <path
          d="M-10 120 H110 L165 175 H285 L325 135 H390"
          stroke="url(#qrc-pulse-gold)"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeDasharray="68 252"
          className={shouldReduceAmbientMotion ? 'opacity-25' : 'dsb-circuit-pulse'}
        />

        {/* Top-Right 45-degree circuit cluster */}
        <g stroke={circuitBaseStroke} strokeWidth="1.15" strokeLinecap="round" strokeLinejoin="round">
          <path d="M1450 140 H1318 L1264 194 H1135 L1096 155 H1038" />
          <path d="M1370 -10 V72 L1312 130 H1214" />
          <path d="M1450 215 H1355 L1305 265 H1220" stroke={circuitCrimsonStroke} />
          <circle cx="1034" cy="155" r="3.5" fill={circuitCrimsonStroke} />
          <circle cx="1210" cy="130" r="3" />
          <circle cx="1216" cy="265" r="3" stroke={circuitCrimsonStroke} />
        </g>
        <path
          d="M1450 140 H1318 L1264 194 H1135 L1096 155 H1038"
          stroke="url(#qrc-pulse-crimson)"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeDasharray="64 256"
          className={shouldReduceAmbientMotion ? 'opacity-25' : 'dsb-circuit-pulse-alt'}
        />

        {/* Bottom-Left 45-degree circuit cluster */}
        <g stroke={circuitBaseStroke} strokeWidth="1.15" strokeLinecap="round" strokeLinejoin="round">
          <path d="M-10 755 H124 L182 697 H308 L352 741 H418" />
          <path d="M90 910 V818 L148 760 H250" stroke={circuitCrimsonStroke} />
          <circle cx="422" cy="741" r="3.5" fill={circuitCrimsonStroke} />
          <circle cx="254" cy="760" r="3" stroke={circuitCrimsonStroke} />
        </g>
        <path
          d="M-10 755 H124 L182 697 H308 L352 741 H418"
          stroke="url(#qrc-pulse-crimson)"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeDasharray="60 260"
          className={shouldReduceAmbientMotion ? 'opacity-25' : 'dsb-circuit-pulse-alt'}
        />

        {/* Bottom-Right 45-degree circuit cluster */}
        <g stroke={circuitBaseStroke} strokeWidth="1.15" strokeLinecap="round" strokeLinejoin="round">
          <path d="M1450 770 H1312 L1254 712 H1126 L1082 756 H1014" />
          <path d="M1355 910 V822 L1295 762 H1198" />
          <path d="M1450 688 H1364 L1318 642 H1246" stroke={circuitCrimsonStroke} />
          <circle cx="1010" cy="756" r="3.5" fill={circuitBaseStroke} />
          <circle cx="1194" cy="762" r="3" />
          <circle cx="1242" cy="642" r="3" stroke={circuitCrimsonStroke} />
        </g>
        <path
          d="M1450 770 H1312 L1254 712 H1126 L1082 756 H1014"
          stroke="url(#qrc-pulse-gold)"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeDasharray="72 248"
          className={shouldReduceAmbientMotion ? 'opacity-25' : 'dsb-circuit-pulse'}
        />

        {/* Subtle geometric QR finder brackets in far corners (desktop) */}
        {!isMobileViewport && (
          <g opacity={isDarkSurface ? 0.16 : 0.12}>
            <g transform="translate(36 36)">
              <rect x="0" y="0" width="28" height="28" rx="3" stroke={palette.ringStroke} strokeWidth="1.5" />
              <rect x="8" y="8" width="12" height="12" rx="1.5" fill={palette.accentCrimson} />
            </g>
            <g transform="translate(1376 836)">
              <rect x="0" y="0" width="28" height="28" rx="3" stroke={palette.ringStroke} strokeWidth="1.5" />
              <rect x="8" y="8" width="12" height="12" rx="1.5" fill={palette.accentCrimson} />
            </g>
          </g>
        )}
      </svg>

      {/* 5. Atmospheric drifting light orbs */}
      {shouldReduceAmbientMotion ? (
        <>
          <div
            className="absolute -top-24 -left-24 h-[320px] w-[320px] rounded-full"
            style={{
              background: `radial-gradient(circle, ${palette.orbPrimary} 0%, transparent 68%)`,
            }}
          />
          <div
            className="absolute -bottom-24 -right-24 h-[340px] w-[340px] rounded-full"
            style={{
              background: `radial-gradient(circle, ${palette.orbSecondary} 0%, transparent 68%)`,
            }}
          />
        </>
      ) : (
        <>
          <div
            className="dsb-float-aura absolute -top-28 -left-24 h-[520px] w-[520px] rounded-full blur-3xl transition-colors duration-700"
            style={{
              background: `radial-gradient(circle, ${palette.orbPrimary} 0%, transparent 70%)`,
            }}
          />
          <div
            className="dsb-float-aura-delayed absolute -bottom-32 -right-24 h-[560px] w-[560px] rounded-full blur-3xl transition-colors duration-700"
            style={{
              background: `radial-gradient(circle, ${palette.orbSecondary} 0%, transparent 70%)`,
            }}
          />
          <div
            className="dsb-float-aura absolute top-1/3 right-[10%] h-[360px] w-[360px] rounded-full blur-3xl transition-colors duration-700"
            style={{
              background: `radial-gradient(circle, ${palette.orbTertiary} 0%, transparent 72%)`,
            }}
          />
        </>
      )}

      {/* 6. Subtle bottom hearth thermal glow */}
      <div
        className={`absolute inset-x-0 bottom-0 h-[44vh] transition-all duration-700 ${
          shouldReduceAmbientMotion ? '' : 'dsb-hearth-shimmer'
        }`}
        style={{ background: hearthGlowBackground }}
      />

      {/* 7. Centered QR Caliente Astrolabe & Imperial Circuit Medallion */}
      <div className="absolute inset-0 flex items-center justify-center">
        <div className="relative flex items-center justify-center w-[min(70vw,320px)] h-[min(70vw,320px)] sm:w-[min(76vw,600px)] sm:h-[min(76vw,600px)]">
          {/* Breathing molten halo behind the emblem */}
          <div
            className={`absolute inset-[10%] rounded-full transition-all duration-700 ${
              shouldReduceAmbientMotion ? '' : 'blur-3xl dsb-ember-breathe'
            }`}
            style={{ background: haloBackground }}
          />

          {/* Outer slow-rotating Imperial Circuit Ring (echoing logo.jpg perimeter) */}
          <svg
            viewBox="0 0 600 600"
            fill="none"
            className={`${shouldReduceAmbientMotion ? '' : 'dsb-orbit-slow '}absolute inset-0 h-full w-full`}
          >
            {isRainbowAi && (
              <defs>
                <linearGradient id="dsb-astrolabe-rainbow" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#FF5F6D" stopOpacity={isDarkSurface ? '0.68' : '0.48'} />
                  <stop offset="25%" stopColor="#F7E06E" stopOpacity={isDarkSurface ? '0.64' : '0.44'} />
                  <stop offset="50%" stopColor="#4ADE80" stopOpacity={isDarkSurface ? '0.64' : '0.44'} />
                  <stop offset="75%" stopColor="#38BDF8" stopOpacity={isDarkSurface ? '0.68' : '0.48'} />
                  <stop offset="100%" stopColor="#E879F9" stopOpacity={isDarkSurface ? '0.68' : '0.48'} />
                </linearGradient>
              </defs>
            )}
            <circle
              cx="300"
              cy="300"
              r="288"
              stroke={isRainbowAi ? 'url(#dsb-astrolabe-rainbow)' : palette.ringStroke}
              strokeWidth="1.2"
            />
            <circle
              cx="300"
              cy="300"
              r="276"
              stroke={isRainbowAi ? 'url(#dsb-astrolabe-rainbow)' : palette.ringStroke}
              strokeOpacity="0.65"
              strokeWidth="1"
              strokeDasharray="34 14 8 14"
            />
            <path
              d="M 300 24 A 276 276 0 0 1 438 61"
              stroke={isRainbowAi ? 'url(#dsb-astrolabe-rainbow)' : palette.accentCrimson}
              strokeWidth="2.2"
              strokeLinecap="round"
            />
            <path
              d="M 300 576 A 276 276 0 0 1 162 539"
              stroke={isRainbowAi ? 'url(#dsb-astrolabe-rainbow)' : palette.accentCrimson}
              strokeWidth="2.2"
              strokeLinecap="round"
            />
            <path
              d="M 576 300 A 276 276 0 0 1 539 438"
              stroke={isRainbowAi ? 'url(#dsb-astrolabe-rainbow)' : palette.accentCrimson}
              strokeWidth="1.6"
              strokeLinecap="round"
            />
            <path
              d="M 24 300 A 276 276 0 0 1 61 162"
              stroke={isRainbowAi ? 'url(#dsb-astrolabe-rainbow)' : palette.accentCrimson}
              strokeWidth="1.6"
              strokeLinecap="round"
            />
            <polygon points="300,6 306,12 300,18 294,12" fill={palette.ringStroke} />
            <polygon points="300,582 306,588 300,594 294,588" fill={palette.ringStroke} />
            <polygon points="6,300 12,294 18,300 12,306" fill={palette.ringStroke} />
            <polygon points="582,300 588,294 594,300 588,306" fill={palette.ringStroke} />
            <circle cx="504" cy="96" r="3.5" fill={palette.accentCrimson} />
            <circle cx="96" cy="504" r="3.5" fill={palette.accentCrimson} />
            <circle cx="96" cy="96" r="3" stroke={palette.ringStroke} strokeWidth="1.3" />
            <circle cx="504" cy="504" r="3" stroke={palette.ringStroke} strokeWidth="1.3" />
          </svg>

          {/* Inner counter-rotating precision telemetry ring */}
          <svg
            viewBox="0 0 600 600"
            fill="none"
            className={`${shouldReduceAmbientMotion ? '' : 'dsb-orbit-reverse '}absolute inset-[11%] h-[78%] w-[78%]`}
          >
            <circle
              cx="300"
              cy="300"
              r="278"
              stroke={palette.ringStroke}
              strokeOpacity="0.82"
              strokeWidth="1.15"
              strokeDasharray="22 14 4 14"
            />
            <circle
              cx="300"
              cy="300"
              r="258"
              stroke={palette.accentCrimson}
              strokeOpacity="0.4"
              strokeWidth="0.9"
              strokeDasharray="10 26"
            />
            <circle cx="22" cy="300" r="3.5" fill={palette.accentCrimson} />
            <circle cx="578" cy="300" r="3.5" fill={palette.ringStroke} />
            <circle cx="300" cy="22" r="2.8" fill={palette.ringStroke} />
            <circle cx="300" cy="578" r="2.8" fill={palette.accentCrimson} />
          </svg>

          {/* Pulsing thermal inner ring */}
          <div
            className={`absolute inset-[20.5%] rounded-full border ${
              shouldReduceAmbientMotion ? 'opacity-45' : 'dsb-pulse-ring'
            }`}
            style={{
              borderColor: palette.accentCrimson,
              boxShadow: isDarkSurface
                ? isRainbowAi
                  ? '0 0 28px rgba(168, 85, 247, 0.28), inset 0 0 18px rgba(56, 189, 248, 0.18)'
                  : customAiAccent
                    ? `0 0 28px ${rgba(customAiAccent.mid, 0.28)}, inset 0 0 18px ${rgba(customAiAccent.bright, 0.16)}`
                    : '0 0 28px rgba(226, 40, 48, 0.22), inset 0 0 18px rgba(244, 202, 115, 0.14)'
                : 'none',
            }}
          />

          {/* QR Caliente Brand Logo Watermark + Ultra-subtle Optical QR Scan Sweep */}
          <div className="relative z-10 w-[55%] max-w-[332px] aspect-square rounded-full overflow-hidden">
            <img
              src="/logo.jpg"
              alt=""
              decoding="async"
              draggable={false}
              className="h-full w-full rounded-full object-cover transition-all duration-700"
              style={{
                opacity: watermarkOpacity,
                filter: watermarkFilter,
              }}
            />
            {!shouldReduceAmbientMotion && (
              <div
                className="dsb-scan-sweep pointer-events-none absolute inset-x-0 top-0 h-[28%]"
                style={{
                  background: isRainbowAi
                    ? isDarkSurface
                      ? 'linear-gradient(180deg, transparent 0%, rgba(56, 189, 248, 0.24) 52%, rgba(232, 121, 249, 0.30) 78%, transparent 100%)'
                      : 'linear-gradient(180deg, transparent 0%, rgba(168, 85, 247, 0.18) 55%, rgba(56, 189, 248, 0.20) 80%, transparent 100%)'
                    : customAiAccent
                      ? isDarkSurface
                        ? `linear-gradient(180deg, transparent 0%, ${rgba(customAiAccent.bright, 0.24)} 52%, ${rgba(customAiAccent.mid, 0.32)} 78%, transparent 100%)`
                        : `linear-gradient(180deg, transparent 0%, ${rgba(customAiAccent.bright, 0.18)} 55%, ${rgba(customAiAccent.mid, 0.22)} 80%, transparent 100%)`
                      : isDarkSurface
                        ? 'linear-gradient(180deg, transparent 0%, rgba(247, 212, 114, 0.22) 52%, rgba(226, 40, 48, 0.32) 78%, transparent 100%)'
                        : 'linear-gradient(180deg, transparent 0%, rgba(245, 207, 107, 0.18) 55%, rgba(202, 30, 38, 0.22) 80%, transparent 100%)',
                }}
              />
            )}
          </div>
        </div>
      </div>

      {/* 8. Interactive 60 FPS GPU Canvas: Living Flames, Luxury Money Stacks, Circuit Pulses & Embers */}
      <CalienteEmberCanvas
        surfaceTheme={surfaceTheme}
        role={role}
        isMobileViewport={isMobileViewport}
        prefersReducedMotion={prefersReducedMotion}
        customAiAccent={customAiAccent}
        isRainbowAi={isRainbowAi}
      />

      {/* 9. Subtle surface-aware edge vignette for crisp visual hierarchy */}
      <div
        className="absolute inset-0 transition-all duration-700"
        style={{ background: vignetteBackground }}
      />
    </div>
  );
};
