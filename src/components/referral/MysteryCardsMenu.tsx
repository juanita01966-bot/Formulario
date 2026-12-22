import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import { animate, motion, useMotionValue, useReducedMotion, useTransform } from 'framer-motion';
import { Sparkles } from 'lucide-react';
import type { GiftItem, GiftThemeId } from '../../types/app';
import { resolveBoxPalette } from '../../shared/giftThemes';
import { GiftIllustration } from '../gifts/GiftIllustration';

interface MysteryCardsMenuProps {
  leadName: string;
  activeGifts: GiftItem[];
  giftTheme?: GiftThemeId;
  customBoxColor?: string;
  randomizeGifts?: boolean;
  onSelectGift: (gift: GiftItem, cardIndex: number) => void;
}

const FALLBACK_MYSTERY_GIFT: GiftItem = {
  id: 'mystery-company-assigned',
  name: 'Regalo Sorpresa Royal Prestige',
  subtitle: 'Asignado por la empresa',
  tag: 'Sorpresa',
  stockLabel: 'Disponible',
  visualKey: 'cutlery',
  accentColor: '#C88A2B',
  active: true,
  probability: 100,
};

function cryptoRandomInt(max: number): number {
  if (max <= 1) return 0;
  const cryptoObj = typeof window !== 'undefined' ? window.crypto : globalThis.crypto;
  if (cryptoObj && typeof cryptoObj.getRandomValues === 'function') {
    const range = 0x100000000;
    const limit = range - (range % max);
    const buf = new Uint32Array(1);
    let value = 0;
    do {
      cryptoObj.getRandomValues(buf);
      value = buf[0];
    } while (value >= limit);
    return value % max;
  }
  return Math.floor(Math.random() * max);
}

function cryptoRandomUnit(): number {
  const cryptoObj = typeof window !== 'undefined' ? window.crypto : globalThis.crypto;
  if (cryptoObj && typeof cryptoObj.getRandomValues === 'function') {
    const buf = new Uint32Array(2);
    cryptoObj.getRandomValues(buf);
    const high = buf[0] >>> 5;
    const low = buf[1] >>> 6;
    return (high * 67108864 + low) / 9007199254740992;
  }
  return Math.random();
}

function getGiftWeight(gift: GiftItem): number {
  const raw: unknown = gift.probability;
  if (raw === undefined || raw === null || (typeof raw === 'string' && raw.trim() === '')) {
    return 10;
  }
  const num = Number(raw);
  return Number.isFinite(num) ? Math.max(0, num) : 10;
}

function pickBackendFallbackGift(items: readonly GiftItem[], randomize: boolean): GiftItem {
  if (items.length === 0) return FALLBACK_MYSTERY_GIFT;
  const activePool = items.filter((g) => g.active);
  const pool = activePool.length > 0 ? activePool : items;

  if (!randomize) return pool[0];

  const positiveEntries: Array<{ item: GiftItem; weight: number }> = [];
  let totalWeight = 0;

  for (let i = 0; i < pool.length; i++) {
    const w = getGiftWeight(pool[i]);
    if (w > 0) {
      positiveEntries.push({ item: pool[i], weight: w });
      totalWeight += w;
    }
  }

  if (positiveEntries.length === 0 || totalWeight <= 0) {
    return pool[cryptoRandomInt(pool.length)];
  }

  const threshold = cryptoRandomUnit() * totalWeight;
  let cumulative = 0;
  for (let i = 0; i < positiveEntries.length; i++) {
    cumulative += positiveEntries[i].weight;
    if (threshold < cumulative) {
      return positiveEntries[i].item;
    }
  }
  return positiveEntries[positiveEntries.length - 1].item;
}

const SPARKLE_BURST_VECTORS = [
  { x: -64, y: -74, size: 7, delay: 0.16 },
  { x: 68, y: -78, size: 6, delay: 0.18 },
  { x: -86, y: -38, size: 5, delay: 0.22 },
  { x: 84, y: -42, size: 6, delay: 0.2 },
  { x: -34, y: -96, size: 5, delay: 0.24 },
  { x: 38, y: -98, size: 7, delay: 0.21 },
  { x: 0, y: -108, size: 6, delay: 0.19 },
  { x: -52, y: -18, size: 4, delay: 0.26 },
  { x: 54, y: -20, size: 4, delay: 0.25 },
];

interface LuxuryMysteryBoxStageProps {
  giftTheme?: GiftThemeId;
  customBoxColor?: string;
  isOpening: boolean;
  onOpen: () => void;
}

const LuxuryMysteryBoxStage: React.FC<LuxuryMysteryBoxStageProps> = ({
  giftTheme,
  customBoxColor,
  isOpening,
  onOpen,
}) => {
  const rawId = useId();
  const uid = rawId.replace(/:/g, '');
  const prefersReduced = Boolean(useReducedMotion());
  const palette = resolveBoxPalette(giftTheme, customBoxColor, 0);

  const goldRibId = `heroGoldRib-${uid}`;
  const goldShadeId = `heroGoldShade-${uid}`;
  const bowFillId = `heroBowFill-${uid}`;
  const boxFrontId = `heroBoxFront-${uid}`;
  const boxSideId = `heroBoxSide-${uid}`;
  const boxLidId = `heroBoxLid-${uid}`;
  const boxRimId = `heroBoxRim-${uid}`;
  const qMedalId = `heroQMedal-${uid}`;
  const qFoilId = `heroQFoil-${uid}`;

  const lift = useMotionValue(0);
  const boxY = useTransform(lift, [0, 1], [0, -9]);
  const shadowScaleX = useTransform(lift, [0, 1], [1, 0.78]);
  const shadowOpacity = useTransform(lift, [0, 1], [0.72, 0.36]);

  useEffect(() => {
    if (prefersReduced || isOpening) {
      lift.set(0);
      return;
    }
    const controls = animate(lift, [0, 1, 0], {
      duration: 2.9,
      repeat: Infinity,
      ease: 'easeInOut',
    });
    return () => controls.stop();
  }, [isOpening, lift, prefersReduced]);

  return (
    <div
      className="relative mt-5 sm:mt-6 overflow-hidden rounded-[22px] sm:rounded-[26px] border border-[#C88A2B]/60 border-t-[#FDE68A]/70 px-4 py-6 sm:px-7 sm:py-8 text-center shadow-[0_24px_54px_-16px_rgba(24,11,5,0.78),inset_0_2px_28px_rgba(0,0,0,0.68)]"
      style={{
        background:
          'radial-gradient(ellipse at 50% 0%, #442214 0%, #221008 48%, #120703 100%)',
      }}
    >
      {/* Subtle architectural stage halo */}
      <svg
        aria-hidden="true"
        viewBox="0 0 560 320"
        className="pointer-events-none absolute inset-0 h-full w-full opacity-30"
        preserveAspectRatio="none"
      >
        <circle cx="280" cy="148" r="108" stroke="#F4CA73" strokeOpacity="0.26" strokeWidth="1" fill="none" />
        <circle cx="280" cy="148" r="154" stroke="#C88A2B" strokeOpacity="0.16" strokeDasharray="4 6" strokeWidth="0.9" fill="none" />
        <line x1="0" y1="224" x2="560" y2="224" stroke="#F4CA73" strokeOpacity="0.15" strokeWidth="1" />
      </svg>

      {/* Top warm spotlight cone */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 -top-6 -translate-x-1/2 h-36 w-4/5 blur-2xl opacity-60"
        style={{
          background:
            'radial-gradient(ellipse at top, rgba(254, 240, 138, 0.52), rgba(200, 138, 43, 0.16) 55%, transparent 78%)',
        }}
      />

      {/* Interactive Luxury Mystery Box Focal Stage */}
      <div className="relative z-10 flex flex-col items-center">
        <button
          type="button"
          onClick={onOpen}
          disabled={isOpening}
          aria-label="Abrir mi caja sorpresa"
          className="group relative flex h-[176px] w-[196px] sm:h-[204px] sm:w-[228px] flex-col items-center justify-end focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FEF08A]/85 rounded-3xl cursor-pointer disabled:cursor-default"
        >
          {/* Ambient radial aura behind box */}
          <motion.div
            aria-hidden="true"
            animate={
              isOpening
                ? { scale: [1, 1.75, 1.55], opacity: [0.55, 1, 0.9] }
                : { scale: 1, opacity: 0.55 }
            }
            transition={{ duration: 0.95, ease: [0.22, 1, 0.36, 1] }}
            className="pointer-events-none absolute left-1/2 top-[48%] -translate-x-1/2 -translate-y-1/2 h-36 w-36 sm:h-44 sm:w-44 rounded-full blur-2xl will-change-transform"
            style={{
              background: `radial-gradient(circle, rgba(254,240,138,0.8) 0%, ${palette.glow} 42%, transparent 76%)`,
            }}
          />

          {/* Vertical golden light shaft erupting from open box */}
          {isOpening && !prefersReduced && (
            <motion.div
              aria-hidden="true"
              initial={{ opacity: 0, scaleY: 0.15, scaleX: 0.5 }}
              animate={{ opacity: [0, 0.95, 0.78], scaleY: [0.15, 1.25, 1.35], scaleX: [0.5, 1.2, 1.35] }}
              transition={{ duration: 0.85, delay: 0.12, ease: [0.22, 1, 0.36, 1] }}
              style={{ transformOrigin: 'bottom center' }}
              className="pointer-events-none absolute bottom-14 left-1/2 -translate-x-1/2 h-40 w-32 sm:h-44 sm:w-36 rounded-t-full bg-gradient-to-t from-[#FEF08A]/90 via-[#F4CA73]/45 to-transparent blur-md will-change-transform"
            />
          )}

          {/* Subtle gold sparkles bursting when opening */}
          {isOpening && !prefersReduced && (
            <div aria-hidden="true" className="pointer-events-none absolute left-1/2 top-[46%] z-30">
              {SPARKLE_BURST_VECTORS.map((spark, idx) => (
                <motion.svg
                  key={idx}
                  viewBox="0 0 16 16"
                  width={spark.size * 2}
                  height={spark.size * 2}
                  initial={{ x: 0, y: 0, scale: 0, opacity: 0, rotate: 0 }}
                  animate={{
                    x: spark.x,
                    y: spark.y,
                    scale: [0, 1.25, 0.4],
                    opacity: [0, 1, 0],
                    rotate: [0, 65],
                  }}
                  transition={{
                    duration: 0.85,
                    delay: spark.delay,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                  className="absolute -left-2 -top-2 will-change-transform"
                >
                  <path
                    d="M8 0 L9.7 6.3 L16 8 L9.7 9.7 L8 16 L6.3 9.7 L0 8 L6.3 6.3 Z"
                    fill={idx % 2 === 0 ? '#FFFBEB' : '#FDE047'}
                  />
                </motion.svg>
              ))}
            </div>
          )}

          {/* Glowing Luxury "?" Medallion Rising Out of the Open Box */}
          {isOpening && (
            <motion.div
              aria-hidden="true"
              initial={prefersReduced ? { opacity: 0, y: -14 } : { opacity: 0, y: 20, scale: 0.45 }}
              animate={
                prefersReduced
                  ? { opacity: 1, y: -18 }
                  : { opacity: [0, 1, 1], y: [20, -40, -34], scale: [0.45, 1.12, 1.04] }
              }
              transition={{ duration: 0.82, delay: prefersReduced ? 0 : 0.18, ease: [0.22, 1, 0.36, 1] }}
              className="pointer-events-none absolute left-1/2 top-[24%] -translate-x-1/2 z-30 h-20 w-20 sm:h-24 sm:w-24 will-change-transform"
            >
              <svg viewBox="0 0 100 100" className="h-full w-full drop-shadow-[0_0_24px_rgba(254,240,138,0.85)]">
                <defs>
                  <radialGradient id={qMedalId} cx="42%" cy="32%" r="68%">
                    <stop offset="0%" stopColor="#6D1D1A" />
                    <stop offset="55%" stopColor="#3B0D0F" />
                    <stop offset="100%" stopColor="#1B0607" />
                  </radialGradient>
                  <linearGradient id={qFoilId} x1="20%" y1="10%" x2="80%" y2="90%">
                    <stop offset="0%" stopColor="#FFFBEB" />
                    <stop offset="38%" stopColor="#FEF08A" />
                    <stop offset="72%" stopColor="#E5AE4E" />
                    <stop offset="100%" stopColor="#9A6315" />
                  </linearGradient>
                </defs>
                <circle cx="50" cy="50" r="46" fill={`url(#${qMedalId})`} stroke={`url(#${qFoilId})`} strokeWidth="3.5" />
                <circle cx="50" cy="50" r="39" fill="none" stroke="#FEF08A" strokeOpacity="0.45" strokeWidth="1" strokeDasharray="3 3" />
                <text
                  x="50"
                  y="66"
                  textAnchor="middle"
                  fill={`url(#${qFoilId})`}
                  fontFamily="Fraunces, Georgia, serif"
                  fontWeight="700"
                  fontSize="52"
                >
                  ?
                </text>
              </svg>
            </motion.div>
          )}

          {/* Levitating 3D Isometric Mystery Box with Animated Hinged Lid */}
          <motion.div
            style={{ y: isOpening ? 0 : boxY }}
            animate={
              isOpening && !prefersReduced
                ? { scale: [1, 1.07, 0.98], y: [0, -6, 6] }
                : { scale: 1 }
            }
            transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
            className="relative z-20 h-[142px] w-[148px] sm:h-[164px] sm:w-[170px] will-change-transform"
          >
            <svg
              viewBox="0 0 130 124"
              className="h-full w-full overflow-visible transition-transform duration-300 group-hover:scale-[1.04]"
              fill="none"
              aria-hidden="true"
            >
              <defs>
                <linearGradient id={goldRibId} x1="20" y1="18" x2="110" y2="112" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor={palette.ribbonStart} />
                  <stop offset="32%" stopColor="#FFFBEB" />
                  <stop offset="56%" stopColor={palette.ribbonMid} />
                  <stop offset="85%" stopColor={palette.ribbonEnd} />
                  <stop offset="100%" stopColor={palette.ribbonMid} />
                </linearGradient>
                <linearGradient id={goldShadeId} x1="65" y1="44" x2="108" y2="106" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor={palette.ribbonMid} />
                  <stop offset="55%" stopColor={palette.ribbonEnd} />
                  <stop offset="100%" stopColor="#5A3409" />
                </linearGradient>
                <linearGradient id={bowFillId} x1="36" y1="22" x2="94" y2="48" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#FFFBEB" />
                  <stop offset="38%" stopColor={palette.ribbonStart} />
                  <stop offset="76%" stopColor={palette.ribbonMid} />
                  <stop offset="100%" stopColor={palette.ribbonEnd} />
                </linearGradient>
                <linearGradient id={boxFrontId} x1="23" y1="54" x2="65" y2="114" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor={palette.lid} />
                  <stop offset="28%" stopColor={palette.front} />
                  <stop offset="100%" stopColor={palette.side} />
                </linearGradient>
                <linearGradient id={boxSideId} x1="65" y1="54" x2="107" y2="112" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor={palette.front} />
                  <stop offset="45%" stopColor={palette.side} />
                  <stop offset="100%" stopColor={palette.side} />
                </linearGradient>
                <linearGradient id={boxLidId} x1="18" y1="26" x2="112" y2="66" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.24" />
                  <stop offset="100%" stopColor={palette.lid} stopOpacity="0" />
                </linearGradient>
                <linearGradient id={boxRimId} x1="18" y1="45" x2="65" y2="78" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor={palette.lid} />
                  <stop offset="100%" stopColor={palette.front} />
                </linearGradient>
              </defs>

              {/* Glowing interior top cavity visible when lid lifts */}
              <motion.polygon
                points="65,37 107,56 65,76 23,56"
                fill="#FEF08A"
                initial={{ opacity: 0 }}
                animate={{ opacity: isOpening ? 0.95 : 0 }}
                transition={{ duration: 0.35 }}
              />

              {/* Box Base Faces */}
              <polygon
                points="23,56 65,76 65,112 23,92"
                fill={`url(#${boxFrontId})`}
                stroke={palette.ribbonStart}
                strokeOpacity="0.42"
                strokeWidth="0.9"
              />
              <polygon
                points="65,76 107,56 107,92 65,112"
                fill={`url(#${boxSideId})`}
                stroke={palette.ribbonMid}
                strokeOpacity="0.32"
                strokeWidth="0.9"
              />

              {/* Vertical Gold Ribbons */}
              <polygon points="39.5,64 49.5,68.8 49.5,104.8 39.5,100" fill={`url(#${goldRibId})`} />
              <line x1="41.2" y1="65" x2="41.2" y2="100.8" stroke="#FFFBEB" strokeOpacity="0.6" strokeWidth="0.9" />
              <polygon points="80.5,68.8 90.5,64 90.5,100 80.5,104.8" fill={`url(#${goldShadeId})`} />
              <line x1="82" y1="68.3" x2="82" y2="104" stroke={palette.ribbonStart} strokeOpacity="0.45" strokeWidth="0.8" />

              {/* Subtle under-lid shadow */}
              <polygon points="23,56 65,76 65,80.5 23,60.5" fill="#000000" fillOpacity={isOpening ? 0.08 : 0.28} />
              <polygon points="65,76 107,56 107,60.5 65,80.5" fill="#000000" fillOpacity={isOpening ? 0.1 : 0.34} />

              {/* Crisp center edge highlight */}
              <line x1="65" y1="67" x2="65" y2="112" stroke="#FEF08A" strokeOpacity="0.42" strokeWidth="0.9" />

              {/* Glowing Golden "?" Seal Emblem on Front Corner (when closed) */}
              {!isOpening && (
                <g>
                  <circle cx="65" cy="91" r="11.5" fill="#2A0D0C" stroke="#FEF08A" strokeWidth="1.5" />
                  <circle cx="65" cy="91" r="8.8" fill="none" stroke="#E5AE4E" strokeOpacity="0.5" strokeWidth="0.7" strokeDasharray="2 2" />
                  <text
                    x="65"
                    y="95.8"
                    textAnchor="middle"
                    fill="#FEF08A"
                    fontFamily="Fraunces, Georgia, serif"
                    fontWeight="700"
                    fontSize="14.5"
                  >
                    ?
                  </text>
                </g>
              )}

              {/* Animated Overhanging Lid + Sculpted Bow */}
              <motion.g
                initial={false}
                animate={
                  isOpening
                    ? {
                        y: prefersReduced ? -24 : -54,
                        x: prefersReduced ? 0 : -6,
                        rotate: prefersReduced ? 0 : -14,
                        opacity: 0,
                      }
                    : { y: 0, x: 0, rotate: 0, opacity: 1 }
                }
                transition={{ duration: 0.62, ease: [0.22, 1, 0.36, 1] }}
                style={{ transformOrigin: '65px 44px' }}
              >
                <polygon
                  points="17,44 65,67 65,78 17,55"
                  fill={`url(#${boxRimId})`}
                  stroke={palette.ribbonStart}
                  strokeOpacity="0.58"
                  strokeWidth="0.9"
                />
                <polygon
                  points="65,67 113,44 113,55 65,78"
                  fill={palette.side}
                  stroke={palette.ribbonMid}
                  strokeOpacity="0.45"
                  strokeWidth="0.9"
                />
                <polygon
                  points="65,23 113,44 65,67 17,44"
                  fill={palette.lid}
                  stroke="#FEF08A"
                  strokeOpacity="0.7"
                  strokeWidth="1.05"
                />
                <polygon points="65,23 113,44 65,67 17,44" fill={`url(#${boxLidId})`} />

                <polygon points="41,33.5 51,29.2 92,48.8 82,53.2" fill={`url(#${goldRibId})`} />
                <polygon points="89,33.5 79,29.2 38,48.8 48,53.2" fill={`url(#${goldRibId})`} />
                <polygon points="38,54 48,58.8 48,69.8 38,65" fill={`url(#${goldRibId})`} />
                <polygon points="82,58.8 92,54 92,65 82,69.8" fill={`url(#${goldShadeId})`} />

                <path d="M62 43 C54 48, 46 53, 41 56 L47 58 C53 54, 59 49, 64 44 Z" fill={`url(#${goldShadeId})`} />
                <path d="M68 43 C76 48, 84 53, 89 56 L83 58 C77 54, 71 49, 66 44 Z" fill={`url(#${goldShadeId})`} />
                <path
                  d="M65 42 C51 24, 31 28, 39 41 C44 49, 57 46, 65 42 Z"
                  fill={`url(#${bowFillId})`}
                  stroke="#FFFBEB"
                  strokeOpacity="0.75"
                  strokeWidth="0.9"
                />
                <path
                  d="M65 42 C79 24, 99 28, 91 41 C86 49, 73 46, 65 42 Z"
                  fill={`url(#${bowFillId})`}
                  stroke="#FFFBEB"
                  strokeOpacity="0.75"
                  strokeWidth="0.9"
                />
                <path d="M44 38 C49 34, 57 38, 62 41" stroke={palette.ribbonEnd} strokeOpacity="0.6" strokeWidth="1.2" strokeLinecap="round" />
                <path d="M86 38 C81 34, 73 38, 68 41" stroke={palette.ribbonEnd} strokeOpacity="0.6" strokeWidth="1.2" strokeLinecap="round" />
                <ellipse cx="65" cy="41.5" rx="6" ry="5" fill={`url(#${bowFillId})`} stroke="#92400E" strokeWidth="0.9" />
                <ellipse cx="63.5" cy="39.8" rx="2.4" ry="1.4" fill="#FFFFFF" fillOpacity="0.75" />
              </motion.g>
            </svg>
          </motion.div>

          {/* Ground Contact Shadow */}
          <motion.div
            aria-hidden="true"
            style={{ scaleX: shadowScaleX, opacity: shadowOpacity }}
            className="relative z-0 -mt-2 h-3.5 w-28 sm:w-32 rounded-full bg-gradient-to-r from-transparent via-black/90 to-transparent blur-[4px] will-change-transform"
          />
        </button>

        {/* Primary CTA Button */}
        <motion.button
          type="button"
          onClick={onOpen}
          disabled={isOpening}
          whileHover={prefersReduced || isOpening ? undefined : { scale: 1.025, y: -1 }}
          whileTap={prefersReduced || isOpening ? undefined : { scale: 0.975 }}
          className="mt-4 inline-flex min-h-[50px] w-full max-w-[300px] items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#F4CA73] via-[#E5AE4E] to-[#C88A2B] px-6 py-3 text-sm sm:text-[15px] font-bold text-[#1E110A] shadow-[0_14px_30px_-8px_rgba(229,174,78,0.62)] hover:brightness-105 transition-all cursor-pointer disabled:opacity-80 disabled:cursor-default"
        >
          <Sparkles className="h-4 w-4 shrink-0" />
          <span>{isOpening ? 'Abriendo tu caja sorpresa...' : 'Abrir mi caja sorpresa'}</span>
        </motion.button>

        <p className="mt-2.5 max-w-sm text-[11.5px] sm:text-xs text-[#DECAB4]/85 leading-relaxed">
          Al abrirla confirmarás tu participación. La empresa decide qué regalo asignar y un asesor se encargará de entregártelo.
        </p>
      </div>
    </div>
  );
};

export const MysteryCardsMenu: React.FC<MysteryCardsMenuProps> = ({
  leadName,
  activeGifts,
  giftTheme,
  customBoxColor,
  randomizeGifts = true,
  onSelectGift,
}) => {
  const prefersReduced = Boolean(useReducedMotion());
  const [isOpening, setIsOpening] = useState(false);
  const timerRef = useRef<number | null>(null);
  const firstName = leadName.trim().split(/\s+/)[0] || 'Invitado';

  const showcaseGifts = useMemo(() => {
    const seen = new Set<string>();
    const unique: GiftItem[] = [];
    for (const gift of activeGifts) {
      if (!gift || seen.has(gift.id)) continue;
      seen.add(gift.id);
      unique.push(gift);
    }
    return unique;
  }, [activeGifts]);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  const handleOpenMysteryBox = () => {
    if (isOpening) return;
    setIsOpening(true);
    const backendGiftRecord = pickBackendFallbackGift(showcaseGifts, randomizeGifts);
    const delayMs = prefersReduced ? 240 : 1120;
    timerRef.current = window.setTimeout(() => {
      onSelectGift(backendGiftRecord, 0);
    }, delayMs);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.96 }}
      transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
      className="w-full max-w-[720px] mx-auto"
    >
      <div className="relative overflow-hidden rounded-[26px] sm:rounded-[34px] bg-[#FFFDF9]/88 backdrop-blur-xl border border-[#DFC9AB]/85 autumn-card-shadow px-3.5 py-5 sm:px-8 sm:py-8">
        <div className="absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r from-[#B84A27] via-[#E5AE4E] to-[#4B644A]" />

        {/* Section A — Visual Showcase of ALL Possible Gifts (View-Only, NOT selectable) */}
        <div className="text-center max-w-xl mx-auto mb-4 sm:mb-6 px-1">
          <h2 className="font-serif text-[21px] sm:text-3xl font-semibold text-[#22150E] leading-tight">
            {firstName}, <span className="gold-foil-text">posibles regalos de tu participación</span>
          </h2>
          <p className="mt-2 text-xs sm:text-sm text-[#5C4332] leading-relaxed">
            Al registrarte participas con la probabilidad de ganar uno de estos obsequios Royal Prestige.
            No es un premio asegurado; la empresa decide qué regalo asignar y un asesor te atenderá para coordinar su entrega.
          </p>
        </div>

        {showcaseGifts.length > 0 && (
          <div
            aria-label="Catálogo de posibles regalos de participación"
            className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 sm:gap-3.5"
          >
            {showcaseGifts.map((gift) => (
              <article
                key={gift.id}
                className="relative flex flex-col items-center justify-between overflow-hidden rounded-[18px] sm:rounded-[22px] border border-[#C88A2B]/38 bg-gradient-to-b from-[#2A150B] via-[#1C0E07] to-[#120804] px-2.5 pt-3 pb-3 sm:px-3.5 sm:pt-4 sm:pb-3.5 text-center shadow-[0_12px_26px_-12px_rgba(24,11,5,0.68),inset_0_1px_0_rgba(254,240,138,0.18)] select-none"
              >
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute left-1/2 top-4 -translate-x-1/2 h-20 w-24 rounded-full blur-xl opacity-55"
                  style={{
                    background: `radial-gradient(circle, rgba(254, 240, 138, 0.35) 0%, ${gift.accentColor || '#C88A2B'}28 52%, transparent 78%)`,
                  }}
                />
                <div className="relative z-10 flex h-[86px] sm:h-[100px] w-full items-center justify-center">
                  <GiftIllustration
                    visualKey={gift.visualKey}
                    customImageUrl={gift.customImageUrl}
                    accentColor={gift.accentColor || '#C88A2B'}
                    size={84}
                    className="!w-[78px] !h-[78px] sm:!w-[92px] sm:!h-[92px]"
                    variant="clean"
                    alt={gift.name}
                  />
                </div>
                <p className="relative z-10 mt-2 text-[11.5px] sm:text-xs font-semibold text-[#FFF7E2] leading-snug line-clamp-2">
                  {gift.name}
                </p>
              </article>
            ))}
          </div>
        )}

        {/* Section B — Interactive Luxury Mystery Box Opening Ending with "?" */}
        <LuxuryMysteryBoxStage
          giftTheme={giftTheme}
          customBoxColor={customBoxColor}
          isOpening={isOpening}
          onOpen={handleOpenMysteryBox}
        />
      </div>
    </motion.div>
  );
};
