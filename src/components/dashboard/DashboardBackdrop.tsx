import React, { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from 'framer-motion';
import type { UserRole } from '../../types/app';
import { getRoleTheme } from './roleTheme';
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
}

type ParticleKind = 'spark' | 'bokeh' | 'qr-shard';

interface EmberParticle {
  kind: ParticleKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  depth: number;
  alpha: number;
  maxAlpha: number;
  phase: number;
  freq: number;
  sway: number;
  rot: number;
  vRot: number;
  hueBucket: 0 | 1 | 2; // 0 = imperial gold, 1 = crimson flame, 2 = molten amber
  life: number;
  maxLife: number;
}

interface EmberPalette {
  gold: [number, number, number];
  crimson: [number, number, number];
  amber: [number, number, number];
  core: [number, number, number];
  additive: boolean;
  alphaScale: number;
}

function getEmberPalette(
  surfaceTheme: DashboardSurfaceTheme,
  role: UserRole | 'gateway'
): EmberPalette {
  if (surfaceTheme === 'obsidian-marble') {
    if (role === 'lider') {
      return {
        gold: [247, 212, 114],
        crimson: [224, 48, 62],
        amber: [192, 132, 252],
        core: [255, 248, 224],
        additive: true,
        alphaScale: 1,
      };
    }
    if (role === 'telemarketing') {
      return {
        gold: [247, 212, 114],
        crimson: [232, 62, 54],
        amber: [245, 158, 42],
        core: [255, 246, 216],
        additive: true,
        alphaScale: 0.92,
      };
    }
    return {
      gold: [247, 212, 114],
      crimson: [226, 38, 46],
      amber: [242, 132, 34],
      core: [255, 247, 214],
      additive: true,
      alphaScale: 1,
    };
  }

  if (surfaceTheme === 'royal-blue') {
    return {
      gold: [248, 216, 124],
      crimson: [236, 64, 72],
      amber: [244, 154, 52],
      core: [255, 248, 222],
      additive: true,
      alphaScale: 0.94,
    };
  }

  // Porcelain (light luxury surface) — refined rich metallic tones for high contrast without glare
  return {
    gold: [196, 132, 32],
    crimson: [194, 28, 36],
    amber: [204, 92, 24],
    core: [255, 232, 168],
    additive: false,
    alphaScale: 0.72,
  };
}

function pickParticleColor(
  palette: EmberPalette,
  bucket: 0 | 1 | 2
): [number, number, number] {
  if (bucket === 0) return palette.gold;
  if (bucket === 1) return palette.crimson;
  return palette.amber;
}

function spawnParticle(
  w: number,
  h: number,
  scatterY: boolean
): EmberParticle {
  const roll = Math.random();
  const kind: ParticleKind = roll < 0.56 ? 'spark' : roll < 0.8 ? 'bokeh' : 'qr-shard';
  const depth = 0.35 + Math.random() * 0.65;

  // Concentrate slightly more around bottom & sides so center stays calm and readable
  const x = Math.random() * w;
  const y = scatterY ? Math.random() * h : h + 12 + Math.random() * 64;

  const bucketRoll = Math.random();
  const hueBucket: 0 | 1 | 2 = bucketRoll < 0.44 ? 0 : bucketRoll < 0.8 ? 1 : 2;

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
        : (8 + Math.random() * 16) * depth;

  const maxAlpha =
    kind === 'spark'
      ? (0.45 + Math.random() * 0.45) * depth
      : kind === 'qr-shard'
        ? (0.28 + Math.random() * 0.34) * depth
        : (0.1 + Math.random() * 0.14) * depth;

  const maxLife = 8 + Math.random() * 14;

  return {
    kind,
    x,
    y,
    vx: (Math.random() - 0.5) * 10 * depth,
    vy: -baseSpeed,
    size,
    depth,
    alpha: 0,
    maxAlpha,
    phase: Math.random() * Math.PI * 2,
    freq: 0.45 + Math.random() * 0.9,
    sway: (10 + Math.random() * 24) * depth,
    rot: Math.random() * Math.PI * 2,
    vRot: (Math.random() - 0.5) * 0.9,
    hueBucket,
    life: scatterY ? Math.random() * maxLife : 0,
    maxLife,
  };
}

const CalienteEmberCanvas: React.FC<{
  surfaceTheme: DashboardSurfaceTheme;
  role: UserRole | 'gateway';
  isMobileViewport: boolean;
  prefersReducedMotion: boolean;
}> = ({ surfaceTheme, role, isMobileViewport, prefersReducedMotion }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const paletteRef = useRef<EmberPalette>(getEmberPalette(surfaceTheme, role));

  useEffect(() => {
    paletteRef.current = getEmberPalette(surfaceTheme, role);
  }, [surfaceTheme, role]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const targetCount = prefersReducedMotion ? 16 : isMobileViewport ? 18 : 54;

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const particles: EmberParticle[] = [];
    for (let i = 0; i < targetCount; i += 1) {
      particles.push(spawnParticle(width, height, true));
    }

    const drawFrame = (dt: number, elapsed: number) => {
      const pal = paletteRef.current;
      ctx.clearRect(0, 0, width, height);
      ctx.globalCompositeOperation = pal.additive ? 'lighter' : 'source-over';

      for (let i = 0; i < particles.length; i += 1) {
        const p = particles[i];

        if (dt > 0) {
          p.life += dt;
          const wave = Math.sin(elapsed * p.freq + p.phase) * p.sway;
          const dx = (p.vx + wave * 0.45) * dt;
          const dy = p.vy * dt;
          p.x += dx;
          p.y += dy;
          p.rot += p.vRot * dt;

          // Smooth fade-in and fade-out by life & vertical position
          const lifeRatio = p.life / p.maxLife;
          const fadeIn = Math.min(1, p.life / 1.4);
          const fadeOut = lifeRatio > 0.72 ? Math.max(0, 1 - (lifeRatio - 0.72) / 0.28) : 1;
          const topFade = p.y < height * 0.14 ? Math.max(0, p.y / (height * 0.14)) : 1;
          const twinkle = 0.78 + 0.22 * Math.sin(elapsed * (p.freq * 2.6) + p.phase);
          p.alpha = p.maxAlpha * fadeIn * fadeOut * topFade * twinkle * pal.alphaScale;

          if (p.y < -36 || p.life >= p.maxLife || p.x < -60 || p.x > width + 60) {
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

          // Outer metallic frame echo of QR module
          ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${(p.alpha * 0.42).toFixed(3)})`;
          ctx.fillRect(-half, -half, p.size, p.size);

          ctx.strokeStyle = `rgba(${r}, ${g}, ${b}, ${(p.alpha * 0.95).toFixed(3)})`;
          ctx.lineWidth = Math.max(0.75, 1.05 * p.depth);
          ctx.strokeRect(-half, -half, p.size, p.size);

          // Inner incandescent pixel dot on larger shards
          if (p.size > 4.2) {
            const inner = p.size * 0.34;
            const [cr, cg, cb] = pal.core;
            ctx.fillStyle = `rgba(${cr}, ${cg}, ${cb}, ${(p.alpha * 0.75).toFixed(3)})`;
            ctx.fillRect(-inner * 0.5, -inner * 0.5, inner, inner);
          }
          ctx.restore();
        } else {
          // Aerodynamic flame ember spark with luminous velocity tail
          const waveX = Math.sin(elapsed * p.freq + p.phase) * p.sway * 0.45 + p.vx;
          const angle = Math.atan2(p.vy, waveX);
          const tailLen = Math.min(20, Math.max(5, Math.hypot(waveX, p.vy) * 0.24));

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

          // Subtle bloom around head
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
    };

    if (prefersReducedMotion) {
      drawFrame(0, 0);
      window.addEventListener('resize', resize, { passive: true });
      return () => window.removeEventListener('resize', resize);
    }

    let rafId = 0;
    let lastTs = performance.now();
    let elapsed = 0;
    let paused = document.visibilityState === 'hidden';

    const tick = (now: number) => {
      if (paused) return;
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
      lastTs = now;
      elapsed += dt;
      drawFrame(dt, elapsed);
      rafId = window.requestAnimationFrame(tick);
    };

    const handleVisibility = () => {
      paused = document.visibilityState === 'hidden';
      if (!paused) {
        lastTs = performance.now();
        rafId = window.requestAnimationFrame(tick);
      } else if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };

    window.addEventListener('resize', resize, { passive: true });
    document.addEventListener('visibilitychange', handleVisibility);
    if (!paused) {
      rafId = window.requestAnimationFrame(tick);
    }

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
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

  const theme = isGateway ? null : getRoleTheme(role);
  const darkAura = ROLE_DARK_AURAS[role] ?? ROLE_DARK_AURAS.gateway;

  const palette = isObsidian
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
    : isObsidian
      ? 'drop-shadow(0 14px 36px rgba(226, 40, 48, 0.34)) drop-shadow(0 0 24px rgba(244, 202, 115, 0.28)) brightness(1.08) contrast(1.08)'
      : isRoyalBlue
        ? 'drop-shadow(0 14px 36px rgba(244, 202, 115, 0.34)) drop-shadow(0 0 24px rgba(226, 40, 48, 0.22)) brightness(1.1) contrast(1.08)'
        : `drop-shadow(0 12px 30px ${palette.glowRgba}) contrast(1.06) saturate(1.06)`;

  const haloBackground = isObsidian
    ? 'radial-gradient(circle, rgba(226, 40, 48, 0.24) 0%, rgba(244, 202, 115, 0.16) 40%, transparent 72%)'
    : isRoyalBlue
      ? 'radial-gradient(circle, rgba(244, 202, 115, 0.22) 0%, rgba(226, 40, 48, 0.14) 42%, transparent 74%)'
      : `radial-gradient(circle, rgba(255,250,240,0.8) 0%, ${palette.glowRgba} 46%, transparent 74%)`;

  const hearthGlowBackground = isObsidian
    ? 'radial-gradient(ellipse 76% 42% at 50% 106%, rgba(214, 34, 42, 0.24) 0%, rgba(240, 168, 52, 0.14) 36%, transparent 74%)'
    : isRoyalBlue
      ? 'radial-gradient(ellipse 76% 42% at 50% 106%, rgba(214, 42, 52, 0.20) 0%, rgba(244, 202, 115, 0.13) 38%, transparent 74%)'
      : 'radial-gradient(ellipse 76% 36% at 50% 106%, rgba(202, 34, 40, 0.10) 0%, rgba(212, 164, 55, 0.11) 40%, transparent 74%)';

  const vignetteBackground = isObsidian
    ? 'radial-gradient(circle at 50% 48%, transparent 42%, rgba(0, 0, 0, 0.56) 100%)'
    : isRoyalBlue
      ? 'radial-gradient(circle at 50% 48%, transparent 42%, rgba(2, 6, 23, 0.54) 100%)'
      : 'radial-gradient(circle at 50% 48%, transparent 46%, rgba(255, 255, 255, 0.22) 100%)';

  const circuitBaseStroke = isDarkSurface ? 'rgba(244, 202, 115, 0.14)' : 'rgba(184, 126, 36, 0.15)';
  const circuitCrimsonStroke = isDarkSurface ? 'rgba(226, 40, 48, 0.22)' : 'rgba(194, 28, 36, 0.16)';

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
              <stop offset="0%" stopColor="#F4CA73" stopOpacity="0" />
              <stop offset="28%" stopColor="#F4CA73" stopOpacity="0.24" />
              <stop offset="56%" stopColor="#E12D39" stopOpacity="0.16" />
              <stop offset="82%" stopColor="#C8A85B" stopOpacity="0.22" />
              <stop offset="100%" stopColor="#F4CA73" stopOpacity="0" />
            </linearGradient>
            <linearGradient id="dsb-marble-ivory" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0" />
              <stop offset="35%" stopColor="#F8F4EC" stopOpacity="0.13" />
              <stop offset="68%" stopColor="#F4CA73" stopOpacity="0.16" />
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
              <stop offset="0%" stopColor="#93C5FD" stopOpacity="0.16" />
              <stop offset="48%" stopColor="#1A44A8" stopOpacity="0.06" />
              <stop offset="100%" stopColor="#F4CA73" stopOpacity="0.14" />
            </linearGradient>
            <linearGradient id="dsb-sapphire-vein" x1="0%" y1="100%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#93C5FD" stopOpacity="0" />
              <stop offset="32%" stopColor="#93C5FD" stopOpacity="0.24" />
              <stop offset="64%" stopColor="#F4CA73" stopOpacity="0.22" />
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
            <stop offset="0%" stopColor="#FFF2B8" stopOpacity="0" />
            <stop offset="45%" stopColor="#F5CF6B" stopOpacity="0.95" />
            <stop offset="75%" stopColor="#E12D39" stopOpacity="0.85" />
            <stop offset="100%" stopColor="#E12D39" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="qrc-pulse-crimson" x1="100%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#E12D39" stopOpacity="0" />
            <stop offset="42%" stopColor="#E12D39" stopOpacity="0.9" />
            <stop offset="72%" stopColor="#F5CF6B" stopOpacity="0.9" />
            <stop offset="100%" stopColor="#FFF2B8" stopOpacity="0" />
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
          shouldReduceAmbientMotion ? '' : 'dsb-ember-breathe'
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
            {/* Outer crisp ring */}
            <circle cx="300" cy="300" r="288" stroke={palette.ringStroke} strokeWidth="1.2" />
            {/* Segmented precision circuit track */}
            <circle
              cx="300"
              cy="300"
              r="276"
              stroke={palette.ringStroke}
              strokeOpacity="0.65"
              strokeWidth="1"
              strokeDasharray="34 14 8 14"
            />
            {/* Crimson flame accent arcs */}
            <path
              d="M 300 24 A 276 276 0 0 1 438 61"
              stroke={palette.accentCrimson}
              strokeWidth="2.2"
              strokeLinecap="round"
            />
            <path
              d="M 300 576 A 276 276 0 0 1 162 539"
              stroke={palette.accentCrimson}
              strokeWidth="2.2"
              strokeLinecap="round"
            />
            <path
              d="M 576 300 A 276 276 0 0 1 539 438"
              stroke={palette.accentCrimson}
              strokeWidth="1.6"
              strokeLinecap="round"
            />
            <path
              d="M 24 300 A 276 276 0 0 1 61 162"
              stroke={palette.accentCrimson}
              strokeWidth="1.6"
              strokeLinecap="round"
            />
            {/* Four cardinal diamonds (like logo.jpg bezel) */}
            <polygon points="300,6 306,12 300,18 294,12" fill={palette.ringStroke} />
            <polygon points="300,582 306,588 300,594 294,588" fill={palette.ringStroke} />
            <polygon points="6,300 12,294 18,300 12,306" fill={palette.ringStroke} />
            <polygon points="582,300 588,294 594,300 588,306" fill={palette.ringStroke} />
            {/* Diagonal circuit nodes */}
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
            {/* Orbital sparks */}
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
                ? '0 0 28px rgba(226, 40, 48, 0.22), inset 0 0 18px rgba(244, 202, 115, 0.14)'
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
                  background: isDarkSurface
                    ? 'linear-gradient(180deg, transparent 0%, rgba(247, 212, 114, 0.22) 52%, rgba(226, 40, 48, 0.32) 78%, transparent 100%)'
                    : 'linear-gradient(180deg, transparent 0%, rgba(245, 207, 107, 0.18) 55%, rgba(202, 30, 38, 0.22) 80%, transparent 100%)',
                }}
              />
            )}
          </div>
        </div>
      </div>

      {/* 8. High-Precision 60 FPS GPU Canvas: Rising Crimson-Gold Embers, Bokeh & Metallic QR Shards */}
      <CalienteEmberCanvas
        surfaceTheme={surfaceTheme}
        role={role}
        isMobileViewport={isMobileViewport}
        prefersReducedMotion={prefersReducedMotion}
      />

      {/* 9. Subtle surface-aware edge vignette for crisp visual hierarchy */}
      <div
        className="absolute inset-0 transition-all duration-700"
        style={{ background: vignetteBackground }}
      />
    </div>
  );
};
