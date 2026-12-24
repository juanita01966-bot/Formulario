import express from 'express';
import cors from 'cors';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const EXTENDED_GIFTS_V1 = [
  {
    id: 'gift-whistling-kettle',
    name: 'Tetera Silbadora de Acero Inoxidable',
    subtitle:
      'Tetera Royal Prestige en acero inoxidable grado quirúrgico con acabado espejo y silbato ergonómico.',
    usageTip:
      'Hierve agua para té, café o infusiones de forma rápida y segura con su silbato avisador y asa fría al tacto.',
    tag: 'Línea Térmica · $280 USD',
    visualKey: 'kettle',
    customImageUrl: '/sin%20fondo/royal-tetera-silbadora.png',
    accentColor: '#B8862D',
    active: false,
    stockLabel: 'Disponible',
    probability: 0,
  },
  {
    id: 'gift-gourmet-skillet',
    name: 'Sartén Gourmet con Tapa de Acero',
    subtitle:
      'Sartén profesional Royal Prestige en acero inoxidable de grado quirúrgico con tapa pulida espejo.',
    usageTip:
      'Prepara carnes, vegetales y salteados sin exceso de aceite conservando el sabor y los nutrientes naturales.',
    tag: 'Cocina Saludable · $490 USD',
    visualKey: 'skillet',
    customImageUrl: '/sin%20fondo/royal-sarten-gourmet.png',
    accentColor: '#9E3316',
    active: false,
    stockLabel: 'Edición Exclusiva',
    probability: 0,
  },
  {
    id: 'gift-kitchen-shears',
    name: 'Tijeras de Cocina Precision Series',
    subtitle:
      'Tijeras culinarias forjadas en acero inoxidable de alto filo con mango ergonómico antideslizante.',
    usageTip:
      'Corta hierbas, aves, vegetales y empaques con precisión profesional y limpieza sencilla.',
    tag: 'Precision Cut · $180 USD',
    visualKey: 'knife',
    customImageUrl: '/sin%20fondo/royal-tijeras-cocina.png',
    accentColor: '#475569',
    active: false,
    stockLabel: 'Disponible',
    probability: 0,
  },
  {
    id: 'gift-steel-colander',
    name: 'Colador de Acero Inoxidable',
    subtitle:
      'Colador profesional Royal Prestige en acero inoxidable pulido con asas firmes y base estable.',
    usageTip:
      'Escurre pastas, lava frutas y verduras frescas directo en el fregadero sin deformarse ni oxidarse.',
    tag: 'Colección Acero · $220 USD',
    visualKey: 'bowls',
    customImageUrl: '/sin%20fondo/royal-colador-acero.png',
    accentColor: '#64748B',
    active: false,
    stockLabel: 'Disponible',
    probability: 0,
  },
];

const DEFAULT_GIFTS = [
  {
    id: 'gift-utensils-6',
    name: 'Juego de Utensilios de 6 Piezas',
    subtitle: 'Set de 6 utensilios profesionales Royal Prestige en acero inoxidable de grado quirúrgico.',
    usageTip: 'Úsalos para voltear, servir pastas, guisos y caldos sin rayar ni dañar tus ollas o sartenes.',
    tag: 'Colección Acero · $300 USD',
    visualKey: 'cutlery',
    customImageUrl: '/sin%20fondo/WhatsApp_Image_2026-11-17_at_7.45.48_ccc0c9bc-Photoroom.png',
    accentColor: '#C88A2B',
    active: true,
    stockLabel: 'Edición Exclusiva',
    probability: 30,
  },
  {
    id: 'gift-utensil-holder',
    name: 'Recipiente para Utensilios',
    subtitle: 'Cilindro organizador Royal Prestige en acero inoxidable cepillado con base firme (MISC SP0145).',
    usageTip: 'Mantén tus espátulas y cucharones favoritos secos, ordenados y siempre a la mano junto a la estufa.',
    tag: 'Organización · $99 USD',
    visualKey: 'pot',
    customImageUrl: '/sin%20fondo/WhatsApp_Image_2026-11-17_at_7.45.48_b86f199c-Photoroom.png',
    accentColor: '#8C6E58',
    active: true,
    stockLabel: 'Disponible',
    probability: 30,
  },
  {
    id: 'gift-bowls-3',
    name: 'Juego de 3 Tazones para Mezclar',
    subtitle: 'Set de 3 tazones herméticos en acero inoxidable con base antideslizante y tapas selladoras (PREM PR4902).',
    usageTip: 'Prepara masas, marina carnes y conserva ensaladas frescas por más días gracias a su sello hermético.',
    tag: 'Favorito del Chef · $500 USD',
    visualKey: 'bowls',
    customImageUrl: '/sin%20fondo/WhatsApp_Image_2026-11-17_at_7.45.48_17872483-Photoroom.png',
    accentColor: '#B84A27',
    active: true,
    stockLabel: 'Alta Demanda',
    probability: 30,
  },
  {
    id: 'gift-santoku-5',
    name: 'Cuchillo Santoku 5"',
    subtitle: 'Cuchillo de precisión alveolado de 5 pulgadas con acero forjado Royal Prestige (MISC SP0296).',
    usageTip: 'Sus alvéolos evitan que el alimento se pegue al rebanar verduras finas, quesos o filetes con corte limpio.',
    tag: 'Corte Maestro · $550 USD',
    visualKey: 'knife',
    customImageUrl: '/sin%20fondo/WhatsApp_Image_2026-11-17_at_7.45.49_a69260c7-Photoroom.png',
    accentColor: '#8C3B20',
    active: true,
    stockLabel: 'Edición Limitada',
    probability: 5,
  },
  {
    id: 'gift-cleaver-7',
    name: 'Hacha de Cocina de 7"',
    subtitle: 'Hacha profesional de 7 pulgadas en acero balanceado de alto desempeño Royal Prestige (MRCH CU0825).',
    usageTip: 'Aprovecha su hoja ancha para trozar carnes con firmeza y trasladar ingredientes picados de la tabla a la olla.',
    tag: 'Precision Cut · $450 USD',
    visualKey: 'knife',
    customImageUrl: '/sin%20fondo/WhatsApp_Image_2026-11-17_at_7.45.49_4eb72c8b-Photoroom.png',
    accentColor: '#5B4636',
    active: true,
    stockLabel: 'Disponible',
    probability: 3,
  },
  {
    id: 'gift-icecream-2',
    name: 'Juego de 2 Copas para Helado',
    subtitle: 'Dúo de copas térmicas de acero pulido espejo diseñadas para postres y sorbetes (MISC SP0252).',
    usageTip: 'Enfría las copas 5 minutos antes de servir para mantener helados, mousses o frutas fríos por más tiempo.',
    tag: 'Mesa Gourmet · $199 USD',
    visualKey: 'bowls',
    customImageUrl: '/sin%20fondo/WhatsApp_Image_2026-11-17_at_7.45.49_0f9b4d38-Photoroom.png',
    accentColor: '#C88A2B',
    active: true,
    stockLabel: 'Disponible',
    probability: 30,
  },
  {
    id: 'gift-mugs-2',
    name: 'Juego de 2 Tazas con Pared Doble',
    subtitle: 'Par de tazas térmicas de doble pared en acero inoxidable Royal Prestige (MISC SP0136).',
    usageTip: 'Disfruta café, té o chocolate a temperatura ideal sin quemarte las manos ni generar condensación.',
    tag: 'Experiencia Térmica · $200 USD',
    visualKey: 'kettle',
    customImageUrl: '/sin%20fondo/WhatsApp_Image_2026-11-17_at_7.45.50_c2f45d1c-Photoroom.png',
    accentColor: '#7C4327',
    active: true,
    stockLabel: 'Disponible',
    probability: 30,
  },
  {
    id: 'gift-bamboo-large',
    name: 'Tabla de Bambú Grande',
    subtitle: 'Tabla de corte artesanal en bambú orgánico prensado con canal colector de jugos (PREM PR0008).',
    usageTip: 'Corta con seguridad cuidando el filo de tus cuchillos y usa su canal lateral para recoger jugos al asar carnes.',
    tag: 'Madera Noble · $300 USD',
    visualKey: 'bamboo',
    customImageUrl: '/sin%20fondo/WhatsApp_Image_2026-11-17_at_7.45.50_ba6c52cc-Photoroom.png',
    accentColor: '#A66328',
    active: true,
    stockLabel: 'Disponible',
    probability: 5,
  },
  {
    id: 'gift-warmer-pro',
    name: 'Royal Prestige Warmer Pro',
    subtitle: 'Contenedor térmico eléctrico portátil para conservar tortillas y platillos calientes (PREM PE4000).',
    usageTip: 'Mantén tus tortillas suaves y comidas calientes en la mesa o en reuniones gracias a su batería recargable portátil.',
    tag: 'Edición Estrella · $600 USD',
    visualKey: 'thermo',
    customImageUrl: '/sin%20fondo/WhatsApp_Image_2026-11-17_at_7.45.50_621e0247-Photoroom.png',
    accentColor: '#4B644A',
    active: true,
    stockLabel: 'Edición Estrella',
    probability: 10,
  },
  ...EXTENDED_GIFTS_V1,
];

const BUNDLED_DEFAULT_STORE = {
  settings: {
    advisorName: 'Jose Miguel Ciprian',
    hostTitle: 'QR Caliente',
    brandSubtitle: 'QR Caliente · Experiencia Royal Prestige',
    defaultTicketAmount: 2792,
    requirePin: false,
    pinCode: '',
    showcaseStyle: 'luminous-gold',
    randomizeGifts: true,
    referralPrizeRule: {
      prizeName: 'Premio Embajador Royal Prestige',
      metric: 'leads',
      targetCount: 5,
      maxWinners: 3,
      pointsPerLead: 1,
      pointsPerCita: 3,
      pointsPerDemo: 5,
      pointsPerOrden: 10,
    },
    processControls: {
      publicFormEnabled: true,
      publicFormDisabledTitle: 'Experiencia en Pausa Temporal',
      publicFormDisabledMessage:
        'Estamos preparando una nueva edición del Show de Cocina Royal Prestige. Vuelve muy pronto.',
      welcomeVideoEnabled: true,
      qualificationQuizEnabled: true,
      giftRevealEnabled: true,
      clientGuardEnabled: true,
      authorizedLeaderCreatorIds: [],
      authorizedCrossDistribuidorTransferIds: [],
      rapidLeadBypassAccountIds: [],
      rapidLeadBypassDisabledAccountIds: [],
      googleCalendarLinks: {},
      aiManagerAccentColor: null,
      roleAccentColors: {},
      seededExtendedGiftsV1: false,
    },
  },
  gifts: DEFAULT_GIFTS,
  leads: [],
  qrHistory: [],
  referrers: [],
  visitLog: [],
  securityAlerts: [],
  activityLogs: [],
};

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const DATA_DIR = path.join(__dirname, 'data');
const STORE_PATH = process.env.TEST_STORE_PATH
  ? path.resolve(process.env.TEST_STORE_PATH)
  : path.join(DATA_DIR, 'store.json');
const AUTH_PATH = process.env.TEST_AUTH_PATH
  ? path.resolve(process.env.TEST_AUTH_PATH)
  : path.join(DATA_DIR, 'auth.json');
const BACKUPS_PATH = process.env.TEST_BACKUPS_PATH
  ? path.resolve(process.env.TEST_BACKUPS_PATH)
  : process.env.TEST_STORE_PATH
    ? `${path.resolve(process.env.TEST_STORE_PATH)}.backups.json`
    : path.join(DATA_DIR, 'backups.json');
const DEFAULT_STORE_PATH = path.join(ROOT_DIR, 'src', 'shared', 'defaultStore.json');
const DIST_DIR = path.join(ROOT_DIR, 'dist');
const IS_VERCEL = Boolean(process.env.VERCEL);

function loadEnvFile() {
  const envPath = path.join(ROOT_DIR, '.env');
  if (!fs.existsSync(envPath)) return;
  try {
    const raw = fs.readFileSync(envPath, 'utf8');
    for (const line of raw.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      const eqIdx = trimmed.indexOf('=');
      if (eqIdx === -1) continue;
      const key = trimmed.slice(0, eqIdx).trim();
      let val = trimmed.slice(eqIdx + 1).trim();
      if (
        (val.startsWith('"') && val.endsWith('"')) ||
        (val.startsWith("'") && val.endsWith("'"))
      ) {
        val = val.slice(1, -1);
      }
      if (key && !(key in process.env)) {
        process.env[key] = val;
      }
    }
  } catch {
    // Ignore .env parse errors if platform env vars are already configured
  }
}

loadEnvFile();

const SUPABASE_URL = (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '')
  .trim()
  .replace(/\/+$/, '');
const SUPABASE_SECRET_KEY = (
  process.env.SUPABASE_SECRET_KEY ||
  process.env.SUPABASE_SERVICE_ROLE_KEY ||
  process.env.SUPABASE_PUBLISHABLE_KEY ||
  process.env.VITE_SUPABASE_ANON_KEY ||
  ''
).trim();
const IS_TESTING = process.env.NODE_ENV === 'test' || process.execArgv.includes('--test');
const USE_SUPABASE = !IS_TESTING && Boolean(SUPABASE_URL && SUPABASE_SECRET_KEY);

const VALID_ROLES = new Set(['ai_manager', 'lider', 'admin', 'telemarketing', 'vendedor']);
const VALID_ACCENT_ROLES = ['ai_manager', 'lider', 'admin', 'vendedor', 'telemarketing'];
const VALID_ACCENT_ROLE_SET = new Set(VALID_ACCENT_ROLES);
const AUTO_LIDER_USERNAMES = new Set(['adminciprian', 'kevinykaren']);
const DEFAULT_PROCESS_CONTROLS = {
  publicFormEnabled: true,
  publicFormDisabledTitle: 'Experiencia en Pausa Temporal',
  publicFormDisabledMessage:
    'Estamos preparando una nueva edición del Show de Cocina Royal Prestige. Vuelve muy pronto.',
  welcomeVideoEnabled: true,
  qualificationQuizEnabled: true,
  giftRevealEnabled: true,
  clientGuardEnabled: true,
  authorizedLeaderCreatorIds: [],
  authorizedCrossDistribuidorTransferIds: [],
  demotedFromLiderIds: [],
  rapidLeadBypassAccountIds: [],
  rapidLeadBypassDisabledAccountIds: [],
  googleCalendarLinks: {},
  aiManagerAccentColor: null,
  roleAccentColors: {},
  seededExtendedGiftsV1: false,
};
const AI_MANAGER_ACCENT_HEX_RE = /^#[0-9A-Fa-f]{6}$/;
const VALID_CATEGORIES = new Set(['none', 'cita', 'demo', 'orden', 'ambas']);
const VALID_CALL_OUTCOMES = new Set(['pending', 'scheduled', 'not_scheduled', 'not_interested']);
const VALID_LEAD_SOURCE_TYPES = new Set(['general', 'event']);
const VALID_TIME_SLOTS = new Set(['manana', 'tarde', 'noche']);
const VALID_HOUSEHOLD_ROLES = new Set(['usted', 'pareja', 'ambos']);
const VALID_HOUSEHOLD_WORK_STATUSES = new Set(['ambos', 'uno_solo']);
const VALID_WATER_SOURCES = new Set(['compran', 'llave']);
const VALID_ORDER_VERIFICATION_STATUSES = new Set(['none', 'pending', 'verified']);
const APPOINTMENT_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const VALID_GIFT_THEMES = new Set([
  'autumn',
  'marble-gold',
  'obsidian-luxe',
  'emerald-sage',
  'ruby-velvet',
  'custom',
]);
const VALID_SHOWCASE_STYLES = new Set(['luminous-gold', 'crystal-aurora', 'royal-ember']);
const VALID_VISUAL_KEYS = new Set([
  'cutlery',
  'bowls',
  'knife',
  'thermo',
  'bamboo',
  'skillet',
  'pot',
  'blender',
  'kettle',
]);
const VALID_QR_STYLE_IDS = new Set([
  'classic-gold',
  'obsidian-dots',
  'ivory-rounded',
  'emerald-heritage',
  'ruby-atelier',
]);
const VALID_QR_DOT_SHAPES = new Set(['square', 'rounded', 'dots']);
const HEX_COLOR_RE = /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/;
const VALID_REFERRAL_METRICS = new Set(['leads', 'citas', 'demos', 'ordenes', 'points']);
const REFERRAL_CODE_RE = /^[A-Z0-9-]{2,32}$/;
const DEFAULT_REFERRAL_PRIZE_RULE = {
  prizeName: 'Premio Embajador Royal Prestige',
  metric: 'leads',
  targetCount: 5,
  maxWinners: 3,
  pointsPerLead: 1,
  pointsPerCita: 3,
  pointsPerDemo: 5,
  pointsPerOrden: 10,
};
const MAX_VISITORS_PER_REFERRER = 5000;
const referralVisitorBuckets = new Map();

const MAX_SECURITY_ALERTS = 300;
const VALID_SECURITY_ALERT_CODES = new Set([
  'duplicate_phone_attempt',
  'same_device_multi_lead',
  'velocity_ip_burst',
  'suspicious_phone_pattern',
  'qr_visit_farming',
  'vendedor_fast_close',
  'vendedor_order_burst',
  'telemarketing_rapid_reposo',
  'telemarketing_rapid_schedule',
  'rbac_unauthorized_attempt',
  'devtools_tamper_attempt',
  'auth_security_event',
  'admin_audit_event',
]);
const VALID_SECURITY_ALERT_SEVERITIES = new Set(['critical', 'high', 'medium', 'info']);
const VALID_SECURITY_ALERT_CATEGORIES = new Set([
  'qr_abuse',
  'vendedor',
  'telemarketing',
  'access',
  'audit',
]);
const VALID_SECURITY_ALERT_STATUSES = new Set(['open', 'reviewed', 'dismissed']);
const VALID_SECURITY_ACTOR_ROLES = new Set([
  'ai_manager',
  'lider',
  'admin',
  'telemarketing',
  'vendedor',
  'public',
  'system',
]);

const MAX_ACTIVITY_LOGS = 500;
const VALID_ACTIVITY_ACTIONS = new Set([
  'lead_created',
  'lead_created_manual',
  'telemarketing_called',
  'lead_status_advanced',
  'lead_status_reverted',
  'lead_updated',
  'lead_edited',
  'lead_reset',
  'lead_reassigned',
  'lead_deleted',
  'account_created',
  'account_updated',
  'account_deleted',
  'leader_creation_auth_updated',
  'password_changed',
  'qr_created',
  'qr_updated',
  'qr_deleted',
  'referrer_updated',
  'referrer_deleted',
  'embajador_created',
  'embajador_updated',
  'embajador_reassigned',
  'security_questions_updated',
  'embajador_deleted',
  'gift_changed',
  'settings_updated',
  'security_alert_updated',
  'account_sanitized',
  'master_reset',
  'process_controls_updated',
  'ai_manager_credentials_updated',
  'ai_manager_password_revealed',
  'sessions_revoked',
  'alerts_purged',
  'activity_cleared',
  'event_created',
  'event_updated',
  'event_deleted',
  'leader_reassigned',
  'order_verified',
  'rapid_lead_bypass_updated',
  'google_calendar_updated',
  'backup_created',
  'backup_deleted',
]);
const VALID_ACTIVITY_CATEGORIES = new Set([
  'leads',
  'telemarketing',
  'status',
  'accounts',
  'qr',
  'catalog',
  'security',
  'system',
]);
const VALID_ACTIVITY_TARGET_TYPES = new Set([
  'lead',
  'account',
  'qr',
  'referrer',
  'gift',
  'settings',
  'security',
  'system',
  'event',
  'backup',
]);
const CATEGORY_LABELS_ES = {
  none: 'Sin clasificar',
  cita: 'Cita',
  demo: 'Demo',
  orden: 'Orden',
  ambas: 'Demo + Orden',
};
const CALL_OUTCOME_LABELS_ES = {
  pending: 'Sin agendar',
  scheduled: 'Agendada',
  not_scheduled: 'En Reposo',
  not_interested: 'No Interesado',
};

function formatLeadCategoryLabel(cat) {
  return CATEGORY_LABELS_ES[cat] || 'Sin clasificar';
}

function formatCallOutcomeLabel(outcome) {
  return CALL_OUTCOME_LABELS_ES[outcome] || 'Sin agendar';
}

function buildActorFromSession(session, fallbackRole = 'system', fallbackName = 'Sistema') {
  if (!session || typeof session !== 'object') {
    return {
      actorRole: VALID_SECURITY_ACTOR_ROLES.has(fallbackRole) ? fallbackRole : 'system',
      actorId: null,
      actorName: fallbackName,
      actorUsername: null,
      actorTag: null,
    };
  }
  const role = VALID_SECURITY_ACTOR_ROLES.has(session.role)
    ? session.role
    : normalizeUserRole(session.role || fallbackRole);
  return {
    actorRole: role,
    actorId: typeof session.userId === 'string' && session.userId.trim() ? session.userId.trim() : null,
    actorName:
      (typeof session.displayName === 'string' && session.displayName.trim()) ||
      (typeof session.user === 'string' && session.user.trim()) ||
      (typeof session.username === 'string' && session.username.trim()) ||
      fallbackName,
    actorUsername:
      (typeof session.username === 'string' && session.username.trim()) ||
      (typeof session.user === 'string' && session.user.trim()) ||
      null,
    actorTag: typeof session.tag === 'string' && session.tag.trim() ? session.tag.trim() : null,
  };
}

const leadDeviceTracker = new Map();
const leadIpTracker = new Map();
const visitFarmingTracker = new Map();
const vendedorActivityTracker = new Map();
const teleReposoTracker = new Map();
const teleScheduleTracker = new Map();
const alertDedupBuckets = new Map();
const clientTamperRateTracker = new Map();

function resetFraudTrackers() {
  leadDeviceTracker.clear();
  leadIpTracker.clear();
  visitFarmingTracker.clear();
  vendedorActivityTracker.clear();
  teleReposoTracker.clear();
  teleScheduleTracker.clear();
  alertDedupBuckets.clear();
  clientTamperRateTracker.clear();
  attemptBuckets.clear();
}

function normalizePhoneKey(raw) {
  if (typeof raw !== 'string' && typeof raw !== 'number') return '';
  let digits = String(raw).replace(/\D/g, '');
  if (digits.length === 11 && digits.startsWith('1')) {
    digits = digits.slice(1);
  }
  return digits;
}

function hashPhoneKey(phoneKey) {
  if (!phoneKey) return '';
  return crypto.createHash('sha256').update(`phone:${phoneKey}`).digest('hex').slice(0, 20);
}

function maskPhone(raw) {
  const digits = normalizePhoneKey(raw);
  if (!digits) return null;
  if (digits.length <= 4) return `***-${digits}`;
  const last4 = digits.slice(-4);
  if (digits.length === 10) return `***-***-${last4}`;
  return `***-${last4}`;
}

function getClientIp(req) {
  if (
    IS_TESTING &&
    typeof req?.headers?.['x-test-ip'] === 'string' &&
    req.headers['x-test-ip'].trim()
  ) {
    return req.headers['x-test-ip'].trim().slice(0, 64);
  }
  const forwarded = req?.headers?.['x-forwarded-for'];
  const clientIp = typeof forwarded === 'string' ? forwarded.split(',')[0].trim() : '';
  const raw = clientIp || req?.ip || req?.socket?.remoteAddress || 'local';
  return String(raw).replace(/^::ffff:/i, '').trim() || 'local';
}

function isLoopbackIp(ip) {
  const clean = String(ip || '').trim().toLowerCase();
  return (
    !clean ||
    clean === '127.0.0.1' ||
    clean === '::1' ||
    clean === 'localhost' ||
    clean === 'local'
  );
}

function maskIp(ip) {
  if (typeof ip !== 'string' || !ip.trim()) return null;
  const clean = ip.trim().replace(/^::ffff:/i, '');
  if (clean.includes('.')) {
    const parts = clean.split('.');
    if (parts.length === 4) {
      return `${parts[0]}.${parts[1]}.***.${parts[3]}`;
    }
  }
  if (clean.includes(':')) {
    const parts = clean.split(':').filter(Boolean);
    if (parts.length >= 2) {
      return `${parts[0]}:${parts[1]}:***`;
    }
  }
  return `${clean.slice(0, 12)}***`;
}

function sanitizeVisitorId(raw) {
  if (typeof raw !== 'string') return null;
  const cleaned = raw.trim().replace(/[^\w.:-]/g, '').slice(0, 96);
  return cleaned || null;
}

const DANGEROUS_OBJECT_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
const MAX_JSON_SANITIZE_DEPTH = 16;

function stripDangerousKeys(value, depth = 0) {
  if (depth > MAX_JSON_SANITIZE_DEPTH || value === null || typeof value !== 'object') {
    return value;
  }
  if (Array.isArray(value)) {
    for (let i = 0; i < value.length; i += 1) {
      value[i] = stripDangerousKeys(value[i], depth + 1);
    }
    return value;
  }
  const clean = {};
  for (const key of Object.keys(value)) {
    if (DANGEROUS_OBJECT_KEYS.has(key)) continue;
    clean[key] = stripDangerousKeys(value[key], depth + 1);
  }
  return clean;
}

function sanitizeSecurityMetadata(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const out = {};
  let count = 0;
  for (const [k, v] of Object.entries(raw)) {
    if (count >= 32) break;
    const key = String(k || '').trim().slice(0, 64);
    if (!key || DANGEROUS_OBJECT_KEYS.has(key)) continue;
    if (v === null) {
      out[key] = null;
      count += 1;
    } else if (typeof v === 'boolean') {
      out[key] = v;
      count += 1;
    } else if (typeof v === 'number' && Number.isFinite(v)) {
      out[key] = v;
      count += 1;
    } else if (typeof v === 'string') {
      out[key] = v.trim().slice(0, 200);
      count += 1;
    }
  }
  return out;
}

function normalizeSecurityAlertRecord(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const code = VALID_SECURITY_ALERT_CODES.has(raw.code) ? raw.code : null;
  if (!code) return null;
  const severity = VALID_SECURITY_ALERT_SEVERITIES.has(raw.severity) ? raw.severity : 'medium';
  const category = VALID_SECURITY_ALERT_CATEGORIES.has(raw.category) ? raw.category : 'qr_abuse';
  const status = VALID_SECURITY_ALERT_STATUSES.has(raw.status) ? raw.status : 'open';
  const actorRole = VALID_SECURITY_ACTOR_ROLES.has(raw.actorRole) ? raw.actorRole : 'system';
  const nowIso = new Date().toISOString();

  return {
    id: typeof raw.id === 'string' && raw.id.trim() ? raw.id.trim() : generateId('sec'),
    code,
    severity,
    category,
    status,
    title:
      typeof raw.title === 'string' && raw.title.trim()
        ? raw.title.trim().slice(0, 180)
        : 'Alerta de seguridad',
    description:
      typeof raw.description === 'string' ? raw.description.trim().slice(0, 600) : '',
    actorRole,
    actorName:
      typeof raw.actorName === 'string' && raw.actorName.trim()
        ? raw.actorName.trim().slice(0, 120)
        : null,
    actorTag:
      typeof raw.actorTag === 'string' && raw.actorTag.trim()
        ? raw.actorTag.trim().slice(0, 40)
        : null,
    leadId:
      typeof raw.leadId === 'string' && raw.leadId.trim() ? raw.leadId.trim().slice(0, 120) : null,
    leadName:
      typeof raw.leadName === 'string' && raw.leadName.trim()
        ? raw.leadName.trim().slice(0, 120)
        : null,
    claimCode:
      typeof raw.claimCode === 'string' && raw.claimCode.trim()
        ? raw.claimCode.trim().slice(0, 40)
        : null,
    phoneMasked:
      typeof raw.phoneMasked === 'string' && raw.phoneMasked.trim()
        ? raw.phoneMasked.trim().slice(0, 40)
        : null,
    referralCode:
      typeof raw.referralCode === 'string' && raw.referralCode.trim()
        ? normalizeReferralCode(raw.referralCode) || raw.referralCode.trim().toUpperCase().slice(0, 32)
        : null,
    ipMasked:
      typeof raw.ipMasked === 'string' && raw.ipMasked.trim()
        ? raw.ipMasked.trim().slice(0, 64)
        : null,
    leaderAccountId:
      typeof raw.leaderAccountId === 'string' && raw.leaderAccountId.trim()
        ? raw.leaderAccountId.trim().slice(0, 120)
        : null,
    metadata: sanitizeSecurityMetadata(raw.metadata),
    reviewedBy:
      typeof raw.reviewedBy === 'string' && raw.reviewedBy.trim()
        ? raw.reviewedBy.trim().slice(0, 80)
        : null,
    reviewedAt:
      typeof raw.reviewedAt === 'string' && raw.reviewedAt.trim() ? raw.reviewedAt.trim() : null,
    reviewNote:
      typeof raw.reviewNote === 'string' && raw.reviewNote.trim()
        ? raw.reviewNote.trim().slice(0, 500)
        : null,
    createdAt:
      typeof raw.createdAt === 'string' && raw.createdAt.trim() ? raw.createdAt.trim() : nowIso,
  };
}

function normalizeActivityLogRecord(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const action = VALID_ACTIVITY_ACTIONS.has(raw.action) ? raw.action : null;
  if (!action) return null;
  const category = VALID_ACTIVITY_CATEGORIES.has(raw.category) ? raw.category : 'system';
  const actorRole = VALID_SECURITY_ACTOR_ROLES.has(raw.actorRole) ? raw.actorRole : 'system';
  const targetType = VALID_ACTIVITY_TARGET_TYPES.has(raw.targetType) ? raw.targetType : 'system';
  const nowIso = new Date().toISOString();

  return {
    id: typeof raw.id === 'string' && raw.id.trim() ? raw.id.trim() : generateId('act'),
    action,
    category,
    actorRole,
    actorId:
      typeof raw.actorId === 'string' && raw.actorId.trim()
        ? raw.actorId.trim().slice(0, 120)
        : null,
    actorName:
      typeof raw.actorName === 'string' && raw.actorName.trim()
        ? raw.actorName.trim().slice(0, 120)
        : 'Sistema',
    actorUsername:
      typeof raw.actorUsername === 'string' && raw.actorUsername.trim()
        ? raw.actorUsername.trim().slice(0, 80)
        : null,
    actorTag:
      typeof raw.actorTag === 'string' && raw.actorTag.trim()
        ? raw.actorTag.trim().slice(0, 40)
        : null,
    leaderAccountId:
      typeof raw.leaderAccountId === 'string' && raw.leaderAccountId.trim()
        ? raw.leaderAccountId.trim().slice(0, 120)
        : null,
    summary:
      typeof raw.summary === 'string' && raw.summary.trim()
        ? raw.summary.trim().slice(0, 500)
        : action,
    fromState:
      typeof raw.fromState === 'string' && raw.fromState.trim()
        ? raw.fromState.trim().slice(0, 120)
        : null,
    toState:
      typeof raw.toState === 'string' && raw.toState.trim()
        ? raw.toState.trim().slice(0, 120)
        : null,
    targetType,
    targetId:
      typeof raw.targetId === 'string' && raw.targetId.trim()
        ? raw.targetId.trim().slice(0, 120)
        : null,
    targetLabel:
      typeof raw.targetLabel === 'string' && raw.targetLabel.trim()
        ? raw.targetLabel.trim().slice(0, 180)
        : null,
    metadata: sanitizeSecurityMetadata(raw.metadata),
    createdAt:
      typeof raw.createdAt === 'string' && raw.createdAt.trim() ? raw.createdAt.trim() : nowIso,
  };
}

function detectSuspiciousPhonePattern(rawPhone, cleanName, existingLeads = []) {
  const key = normalizePhoneKey(rawPhone);
  if (key.length >= 7) {
    if (/(\d)\1{6,}/.test(key)) {
      return {
        suspicious: true,
        reason: 'repeated_digits',
        detail: 'Número con 7 o más dígitos idénticos consecutivos.',
      };
    }
    if (
      '01234567890123456789'.includes(key) ||
      '98765432109876543210'.includes(key)
    ) {
      return {
        suspicious: true,
        reason: 'sequential_digits',
        detail: 'Número telefónico con secuencia sintética consecutiva.',
      };
    }
  }

  const normalizedName =
    typeof cleanName === 'string' ? cleanName.trim().toLowerCase().replace(/\s+/g, ' ') : '';
  if (normalizedName.length >= 4 && Array.isArray(existingLeads)) {
    const matched = existingLeads.find((lead) => {
      const existingNorm = String(lead?.name || '')
        .trim()
        .toLowerCase()
        .replace(/\s+/g, ' ');
      return (
        existingNorm === normalizedName &&
        normalizePhoneKey(lead?.phone) !== key
      );
    });
    if (matched) {
      return {
        suspicious: true,
        reason: 'duplicate_name_different_phone',
        detail: `Mismo nombre completo registrado previamente con otro número (${matched.claimCode || matched.id}).`,
        matchedLeadId: matched.id,
        matchedClaimCode: matched.claimCode || null,
      };
    }
  }

  return { suspicious: false };
}

function recordSlidingWindowEntry(trackerMap, key, entry, windowMs, nowMs = Date.now()) {
  const cutoff = nowMs - windowMs;
  const existing = trackerMap.get(key) || [];
  const filtered = existing.filter((item) => (typeof item === 'number' ? item : item.ts) >= cutoff);
  filtered.push(entry);
  trackerMap.set(key, filtered);
  return filtered;
}

// Pre-computed salted scrypt digests (never stored in plaintext)
const MASTER_KEY_SALT = '92a9c2523cabb366bdb991d188c9899a';
const MASTER_KEY_HASH =
  '2ddf08eff2d15b8984c21d28d8ea42fb0776e8b103d177b8903886fec0d1da332941b7f6209da57d66bffcaf58c275ea6e49fde43bce7b92526ab0dc556a2d75';
const ADMIN_PASSWORD_CHANGE_PIN_SALT = '5d54a2a16d557f9c8bfbe13bebc84f3e';
const ADMIN_PASSWORD_CHANGE_PIN_HASH =
  '36eb66d6a0c66af25b48707c450075f32934fe044701e6f1f77cd41a6c09e00dc756370ece2c404dc756ab316538cec523294e92737efcbe8733b45b7bbd7704';

const USERNAME_RE = /^[a-zA-Z0-9._-]{3,40}$/;
const MAX_VISIT_LOG_ENTRIES = 20000;
const MAX_AVATAR_URL_LENGTH = 2048;
const MAX_AVATAR_DATA_URL_LENGTH = 550000;
const AVATAR_DATA_URL_RE = /^data:image\/(jpeg|jpg|png|webp);base64,([A-Za-z0-9+/=\r\n]+)$/i;
const AVATAR_SVG_DATA_URL_RE = /^data:image\/svg\+xml;base64,([A-Za-z0-9+/=\r\n]+)$/i;
const CONTROL_CHARS_RE = /[\u0000-\u001F\u007F]/;
const UNSAFE_SVG_PATTERNS = [
  /<script\b/i,
  /javascript\s*:/i,
  /vbscript\s*:/i,
  /\bon[a-z]+\s*=/i,
  /<foreignObject\b/i,
  /<iframe\b/i,
  /<object\b/i,
  /<embed\b/i,
  /<animate\b/i,
  /<set\b/i,
  /<use\b/i,
  /<style\b/i,
  /<link\b/i,
  /<meta\b/i,
  /expression\s*\(/i,
  /data\s*:\s*text\/html/i,
  /&#x?[0-9a-f]+;?/i,
  /\b(?:xlink:)?href\s*=\s*["']?\s*(?!#)/i,
];

function isSafeRelativeAssetPath(trimmed) {
  if (!trimmed.startsWith('/') || trimmed.startsWith('//') || trimmed.startsWith('/\\')) {
    return false;
  }
  if (CONTROL_CHARS_RE.test(trimmed) || trimmed.includes('\\')) {
    return false;
  }
  if (/(?:^|\/)\.\.(?:\/|$)/.test(trimmed)) {
    return false;
  }
  const lower = trimmed.toLowerCase();
  if (lower.includes('javascript:') || lower.includes('vbscript:') || lower.includes('data:text/html')) {
    return false;
  }
  return true;
}

function sanitizeImageUrl(
  raw,
  { allowRelative = false, emptyValue = null, fieldLabel = 'La foto de perfil' } = {}
) {
  if (raw === undefined || raw === null) {
    return { ok: true, value: emptyValue };
  }
  if (typeof raw !== 'string') {
    return {
      ok: false,
      error: `${fieldLabel} debe ser una URL válida o una imagen JPG, PNG, WebP o avatar SVG seguro.`,
    };
  }
  const trimmed = raw.trim();
  if (!trimmed) {
    return { ok: true, value: emptyValue };
  }
  if (CONTROL_CHARS_RE.test(trimmed)) {
    return {
      ok: false,
      error: `${fieldLabel} contiene caracteres de control no permitidos.`,
    };
  }

  if (/^data:/i.test(trimmed)) {
    if (trimmed.length > MAX_AVATAR_DATA_URL_LENGTH) {
      return {
        ok: false,
        error: 'La imagen de perfil es demasiado pesada. Comprímela a menos de 400 KB.',
      };
    }

    const svgMatch = trimmed.match(AVATAR_SVG_DATA_URL_RE);
    if (svgMatch) {
      const base64Body = svgMatch[1].replace(/[\r\n]+/g, '');
      if (base64Body.length < 24) {
        return {
          ok: false,
          error: 'El avatar SVG está vacío o es inválido.',
        };
      }
      let decodedSvg = '';
      try {
        const buf = Buffer.from(base64Body, 'base64');
        if (!buf.length) {
          return { ok: false, error: 'El avatar SVG está vacío o dañado.' };
        }
        decodedSvg = buf.toString('utf8').trim();
      } catch {
        return { ok: false, error: 'El avatar SVG en base64 no es válido.' };
      }

      const normalizedSvg = decodedSvg.replace(/^<\?xml[\s\S]*?\?>\s*/i, '').trim();
      if (
        !/^<svg\b[^>]*>[\s\S]+<\/svg>$/i.test(normalizedSvg) ||
        /^<svg\b[^>]*>\s*<\/svg>$/i.test(normalizedSvg)
      ) {
        return {
          ok: false,
          error: 'El avatar SVG debe contener un gráfico SVG válido y no vacío.',
        };
      }

      for (const pattern of UNSAFE_SVG_PATTERNS) {
        if (pattern.test(normalizedSvg)) {
          return {
            ok: false,
            error: 'El avatar SVG contiene contenido inseguro o no permitido.',
          };
        }
      }

      return { ok: true, value: `data:image/svg+xml;base64,${base64Body}` };
    }

    const match = trimmed.match(AVATAR_DATA_URL_RE);
    if (!match) {
      return {
        ok: false,
        error:
          'Formato de imagen no permitido. Solo se aceptan imágenes JPG, PNG, WebP o avatares SVG seguros.',
      };
    }
    const mime = match[1].toLowerCase() === 'jpg' ? 'jpeg' : match[1].toLowerCase();
    const base64Body = match[2].replace(/[\r\n]+/g, '');
    if (base64Body.length < 16) {
      return {
        ok: false,
        error: 'La imagen de perfil está vacía o dañada.',
      };
    }
    return { ok: true, value: `data:image/${mime};base64,${base64Body}` };
  }

  if (trimmed.length > MAX_AVATAR_URL_LENGTH) {
    return {
      ok: false,
      error: 'El enlace de la foto excede el máximo de 2048 caracteres.',
    };
  }

  if (allowRelative && trimmed.startsWith('/')) {
    if (!isSafeRelativeAssetPath(trimmed)) {
      return {
        ok: false,
        error: 'Ruta relativa de imagen inválida o no permitida.',
      };
    }
    return { ok: true, value: trimmed };
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return {
        ok: false,
        error: 'El enlace de la foto debe comenzar con https:// o http://.',
      };
    }
    if (!parsed.hostname || parsed.username || parsed.password) {
      return {
        ok: false,
        error: 'Ingresa un enlace de imagen válido sin credenciales incrustadas.',
      };
    }
    return { ok: true, value: trimmed };
  } catch {
    return {
      ok: false,
      error: 'URL de foto inválida. Usa un enlace https:// o sube una imagen JPG, PNG o WebP.',
    };
  }
}

function sanitizeAvatarUrl(raw) {
  return sanitizeImageUrl(raw, {
    allowRelative: false,
    emptyValue: null,
    fieldLabel: 'La foto de perfil',
  });
}

function sanitizeGiftImageUrl(raw) {
  return sanitizeImageUrl(raw, {
    allowRelative: true,
    emptyValue: undefined,
    fieldLabel: 'La imagen del regalo',
  });
}

function sanitizeEmojiInput(raw) {
  if (raw === undefined || raw === null) {
    return { ok: true, value: null };
  }
  if (typeof raw !== 'string') {
    return {
      ok: false,
      error: 'El emoji debe ser un texto válido.',
    };
  }
  const trimmed = raw.trim();
  if (!trimmed) {
    return { ok: true, value: null };
  }
  if (trimmed.length > 16) {
    return {
      ok: false,
      error: 'El emoji del embajador no puede superar 16 caracteres.',
    };
  }
  if (/[\u0000-\u001F\u007F<>"'\\&A-Za-z0-9]/.test(trimmed)) {
    return {
      ok: false,
      error: 'Solo se permiten emojis válidos (sin letras, números ni caracteres especiales).',
    };
  }
  if (!/\p{Extended_Pictographic}/u.test(trimmed)) {
    return {
      ok: false,
      error: 'Ingresa un emoji válido para el embajador.',
    };
  }
  return { ok: true, value: trimmed };
}

const MAX_AUTH_ATTEMPTS = 5;
const LOCKOUT_MS = 15 * 60 * 1000;
const attemptBuckets = new Map();

function hashSecret(secret, saltHex) {
  const salt = saltHex || crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(String(secret), salt, 64).toString('hex');
  return { salt, hash, combined: `scrypt$${salt}$${hash}` };
}

function verifySecretConstantTime(candidate, saltHex, expectedHashHex) {
  if (
    typeof candidate !== 'string' ||
    typeof saltHex !== 'string' ||
    !saltHex ||
    typeof expectedHashHex !== 'string' ||
    !/^[0-9a-fA-F]{128}$/.test(expectedHashHex)
  ) {
    return false;
  }
  try {
    const derived = crypto.scryptSync(candidate, saltHex, 64);
    const expected = Buffer.from(expectedHashHex, 'hex');
    if (derived.length !== 64 || derived.length !== expected.length) return false;
    return crypto.timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

function verifyMasterKey(candidate) {
  return verifySecretConstantTime(
    typeof candidate === 'string' ? candidate : '',
    MASTER_KEY_SALT,
    MASTER_KEY_HASH
  );
}

function verifyAdminPasswordChangePin(candidate) {
  return verifySecretConstantTime(
    typeof candidate === 'string' ? candidate.trim() : '',
    ADMIN_PASSWORD_CHANGE_PIN_SALT,
    ADMIN_PASSWORD_CHANGE_PIN_HASH
  );
}

function isElevatedAdminRole(role) {
  return role === 'admin' || role === 'lider' || role === 'ai_manager';
}

function isLiderOrAbove(role) {
  return role === 'lider' || role === 'ai_manager';
}

function isPureLiderRole(role) {
  return role === 'lider';
}

function isOrgLeaderRole(role) {
  return role === 'admin' || role === 'lider';
}

const memoryDemotedFromLiderIds = new Set();

function syncMemoryDemotedFromLiderIds(list) {
  if (!Array.isArray(list)) return;
  for (const item of list) {
    if (typeof item === 'string' && item.trim()) {
      memoryDemotedFromLiderIds.add(item.trim());
    }
  }
}

function shouldAutoPromoteToLider(username, role, accountId = null, extraDemoted = null) {
  const cleanUser = String(username || '').trim().toLowerCase();
  if (role !== 'admin' || !AUTO_LIDER_USERNAMES.has(cleanUser)) return false;
  const cleanId = typeof accountId === 'string' && accountId.trim() ? accountId.trim() : null;
  if (memoryDemotedFromLiderIds.has(cleanUser) || (cleanId && memoryDemotedFromLiderIds.has(cleanId))) {
    return false;
  }
  if (Array.isArray(extraDemoted)) {
    const set = new Set(extraDemoted.map((v) => String(v || '').trim()));
    if (set.has(cleanUser) || (cleanId && set.has(cleanId))) {
      return false;
    }
  }
  return true;
}

function getRoleDisplayLabelEs(role) {
  if (role === 'ai_manager') return 'AI Manager';
  if (role === 'lider') return 'Propietario';
  if (role === 'admin') return 'Distribuidor';
  if (role === 'vendedor') return 'Vendedor';
  if (role === 'telemarketing') return 'Telemarketing';
  return 'Sistema';
}

function normalizeUserRole(rawRole) {
  if (rawRole === 'caller') return 'telemarketing';
  if (VALID_ROLES.has(rawRole)) return rawRole;
  return 'telemarketing';
}

function getSigningSecret(auth) {
  if (process.env.AUTH_TOKEN_SECRET?.trim()) {
    return process.env.AUTH_TOKEN_SECRET.trim();
  }
  if (SUPABASE_SECRET_KEY) {
    return crypto.createHash('sha256').update(`${SUPABASE_SECRET_KEY}:dsb_hmac_v1`).digest('hex');
  }
  return auth?.tokenSecret || crypto.createHash('sha256').update(MASTER_KEY_HASH).digest('hex');
}

const VAULT_ENC_PREFIX = 'vault_v1:';

function getVaultEncryptionKey() {
  const secretSource =
    (process.env.AUTH_TOKEN_SECRET && process.env.AUTH_TOKEN_SECRET.trim()) ||
    SUPABASE_SECRET_KEY ||
    'royal-fallback-vault';
  return crypto.createHash('sha256').update(`${String(secretSource)}:ai_vault_v1`).digest();
}

function encryptVaultPassword(plain) {
  if (typeof plain !== 'string' || !plain) return null;
  const key = getVaultEncryptionKey();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const encrypted = Buffer.concat([cipher.update(plain, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${VAULT_ENC_PREFIX}${iv.toString('hex')}:${tag.toString('hex')}:${encrypted.toString('hex')}`;
}

function decryptVaultPassword(enc) {
  if (typeof enc !== 'string' || !enc.startsWith(VAULT_ENC_PREFIX)) return null;
  try {
    const parts = enc.trim().split(':');
    if (parts.length !== 4 || parts[0] !== 'vault_v1') return null;
    const [, ivHex, tagHex, cipherHex] = parts;
    if (!ivHex || !tagHex || !cipherHex) return null;
    const iv = Buffer.from(ivHex, 'hex');
    const tag = Buffer.from(tagHex, 'hex');
    const ciphertext = Buffer.from(cipherHex, 'hex');
    if (iv.length !== 12 || tag.length !== 16 || ciphertext.length === 0) return null;
    const key = getVaultEncryptionKey();
    const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv);
    decipher.setAuthTag(tag);
    const decrypted = Buffer.concat([decipher.update(ciphertext), decipher.final()]);
    return decrypted.toString('utf8');
  } catch {
    return null;
  }
}

function buildDefaultAuthRecord() {
  const aiManagerUser = {
    id: 'ai-manager-juan',
    username: 'JuanOrozco',
    displayName: 'Juan Orozco',
    role: 'ai_manager',
    tag: 'AI-MANAGER',
    active: true,
    passwordSalt: 'e88f194072404c534399cdcd8df5e8f8',
    passwordHash:
      'fce9062d41133a1197b221f33d932d145edbd660c2b3e6b8ed04d9b6a0399faf9c5796c926b7ebe83635d56341fbd981779555d762d34fdc9b140f97faccfd30',
    pinSalt: null,
    pinHash: null,
    tokenVersion: 1,
    createdAt: '2026-11-17T00:00:00.000Z',
    updatedAt: '2026-11-27T00:00:00.000Z',
  };

  const adminUser = {
    id: 'default',
    username: 'AdminCiprian',
    displayName: 'Administrador Ciprian',
    role: 'lider',
    tag: 'ADMIN-CIPRIAN',
    active: true,
    passwordSalt: '706828bc554ed47d2bfdea5e1d9bed47',
    passwordHash:
      '28d55fb76c9a7bbb365c8d0f6d46e71da9e624e6ed256c5ed154d6364cfe435a9bf1456d2c8f02ece77d24ccd5ea7a33bff6d234deb71f2cddbf1b5b27b9177d',
    pinSalt: '999139caf854017c17a2375e1dd4a773',
    pinHash:
      '637ec0698dd4b843d8ae6dd8513f95fe8a8f8e15fb013f1e4b6ec89827182a162b7b5ac924a9d0bd872856ce6e2c587336a80dffe866215d0b63fc1be3982e21',
    tokenVersion: 1,
    createdAt: '2026-11-17T00:30:00.000Z',
    updatedAt: '2026-11-24T00:00:00.000Z',
  };

  const telemarketingUser = {
    id: 'telemarketing',
    username: 'Telemarketing',
    displayName: 'Telemarketing',
    role: 'telemarketing',
    tag: 'TELEMARKETING',
    leaderAccountId: 'default',
    active: true,
    passwordSalt: '8c3924f3c05f778a4b6cfbe5f4885c3b',
    passwordHash:
      '4ccbf1f81acb767eece6110bcd5e8cfff064eb49d18617cd8414b6cda654e0823add072cbf632d82a32abadd37e0dc705ab02e2c17b2ccc05b317e00595eb73c',
    pinSalt: null,
    pinHash: null,
    tokenVersion: 1,
    createdAt: '2026-11-17T00:30:00.000Z',
    updatedAt: '2026-11-24T00:00:00.000Z',
  };

  return {
    username: adminUser.username,
    role: adminUser.role,
    passwordSalt: adminUser.passwordSalt,
    passwordHash: adminUser.passwordHash,
    pinSalt: adminUser.pinSalt,
    pinHash: adminUser.pinHash,
    tokenSecret: '930f2c9f007c19dababc724db5cf85b2f711681ab22dadb364aa0884e05ad15a',
    updatedAt: '2026-11-27T00:00:00.000Z',
    users: [aiManagerUser, adminUser, telemarketingUser],
  };
}

function normalizeAccountRecord(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const rawRole = raw.role || 'admin';
  const isLegacyCaller =
    rawRole === 'caller' ||
    String(raw.id || '').toLowerCase() === 'caller' ||
    String(raw.username || '').trim().toLowerCase() === 'caller';
  let role = normalizeUserRole(rawRole);
  const rawUsername = typeof raw.username === 'string' ? raw.username.trim() : '';
  const username = isLegacyCaller && rawUsername.toLowerCase() === 'caller' ? 'Telemarketing' : rawUsername;
  if (!username || username.toLowerCase() === 'admincripian') return null;

  // ZERO-DATA-LOSS auto-promotion ONLY for AdminCiprian and KevinyKaren (from 'admin' -> 'lider'),
  // unless explicitly demoted back to Distribuidor by AI Manager.
  if (shouldAutoPromoteToLider(username, role, typeof raw.id === 'string' ? raw.id : null, raw.__demotedFromLiderIds)) {
    role = 'lider';
  }

  const id =
    isLegacyCaller && String(raw.id || '').toLowerCase() === 'caller'
      ? 'telemarketing'
      : typeof raw.id === 'string' && raw.id.trim()
        ? raw.id.trim()
        : role === 'ai_manager'
          ? 'ai-manager-juan'
          : isOrgLeaderRole(role)
            ? 'default'
            : generateId('usr');
  const displayName =
    typeof raw.displayName === 'string' && raw.displayName.trim()
      ? raw.displayName.trim()
      : role === 'ai_manager' && username.toLowerCase().replace(/\s+/g, '') === 'juanorozco'
        ? 'Juan Orozco'
        : isOrgLeaderRole(role) && username === 'AdminCiprian'
          ? 'Administrador Ciprian'
          : username;
  const tag =
    normalizeReferralCode(raw.tag) ||
    normalizeReferralCode(username) ||
    (role === 'ai_manager' ? 'AI-MANAGER' : isOrgLeaderRole(role) ? 'ADMIN-CIPRIAN' : 'USER');
  const tokenVersion =
    Number.isInteger(Number(raw.tokenVersion)) && Number(raw.tokenVersion) >= 1
      ? Math.round(Number(raw.tokenVersion))
      : 1;
  const nowIso = new Date().toISOString();

  const avatarCheck = sanitizeAvatarUrl(raw.avatarUrl);
  const avatarUrl = avatarCheck.ok ? avatarCheck.value : null;
  const rawLeaderAccountId =
    raw.leaderAccountId !== undefined ? raw.leaderAccountId : raw.leader_account_id;
  const leaderAccountId =
    (role === 'vendedor' || role === 'telemarketing' || role === 'admin') &&
    typeof rawLeaderAccountId === 'string' &&
    rawLeaderAccountId.trim()
      ? rawLeaderAccountId.trim().slice(0, 120)
      : null;

  const rawVaultEnc =
    raw.passwordVaultEnc !== undefined ? raw.passwordVaultEnc : raw.password_vault_enc;
  const passwordVaultEnc =
    typeof rawVaultEnc === 'string' && rawVaultEnc.trim().startsWith(VAULT_ENC_PREFIX)
      ? rawVaultEnc.trim()
      : null;

  return {
    id,
    username,
    displayName,
    role,
    tag,
    avatarUrl,
    leaderAccountId,
    active: raw.active !== false,
    passwordSalt: typeof raw.passwordSalt === 'string' && raw.passwordSalt ? raw.passwordSalt : null,
    passwordHash: typeof raw.passwordHash === 'string' ? raw.passwordHash : '',
    passwordVaultEnc,
    pinSalt: isElevatedAdminRole(role) && typeof raw.pinSalt === 'string' && raw.pinSalt ? raw.pinSalt : null,
    pinHash: isElevatedAdminRole(role) && typeof raw.pinHash === 'string' && raw.pinHash ? raw.pinHash : null,
    ...(Array.isArray(raw.securityQuestions) ? { securityQuestions: raw.securityQuestions } : {}),
    tokenVersion,
    createdAt: typeof raw.createdAt === 'string' && raw.createdAt ? raw.createdAt : nowIso,
    updatedAt: typeof raw.updatedAt === 'string' && raw.updatedAt ? raw.updatedAt : nowIso,
  };
}

function getUsersList(authStore) {
  if (Array.isArray(authStore?.users) && authStore.users.length > 0) {
    return authStore.users.map(normalizeAccountRecord).filter(Boolean);
  }
  if (authStore?.username) {
    const single = normalizeAccountRecord({
      id: 'default',
      username: authStore.username,
      displayName: authStore.displayName || authStore.username,
      role: authStore.role || 'admin',
      tag: authStore.tag || 'ADMIN-CIPRIAN',
      active: true,
      passwordSalt: authStore.passwordSalt,
      passwordHash: authStore.passwordHash,
      pinSalt: authStore.pinSalt,
      pinHash: authStore.pinHash,
      tokenVersion: authStore.tokenVersion || 1,
      createdAt: authStore.createdAt,
      updatedAt: authStore.updatedAt,
    });
    return single ? [single] : [];
  }
  return [];
}

function findUserRecord(authStore, username) {
  if (!username || typeof username !== 'string') return null;
  const clean = username.trim().toLowerCase();
  // Strictly reject AdminCripian and any variant
  if (clean === 'admincripian') {
    return null;
  }
  const collapsed = clean.replace(/\s+/g, '');
  const users = getUsersList(authStore);
  const exact = users.find((u) => u.username.toLowerCase() === clean);
  if (exact) return exact;
  return (
    users.find(
      (u) =>
        u.role === 'ai_manager' &&
        u.username.toLowerCase().replace(/\s+/g, '') === collapsed
    ) || null
  );
}

function ensureAuthStore() {
  if (IS_VERCEL) {
    return {
      ...buildDefaultAuthRecord(),
      tokenSecret: getSigningSecret(null),
    };
  }

  if (!fs.existsSync(AUTH_PATH)) {
    const initialAuth = buildDefaultAuthRecord();
    writeJsonFileSafely(AUTH_PATH, initialAuth);
    return initialAuth;
  }
  try {
    const parsed = JSON.parse(fs.readFileSync(AUTH_PATH, 'utf8'));
    const storedDemotedIds = Array.isArray(parsed?.demotedFromLiderIds)
      ? parsed.demotedFromLiderIds.filter((v) => typeof v === 'string' && v.trim())
      : [];
    syncMemoryDemotedFromLiderIds(storedDemotedIds);
    const rawUsers = Array.isArray(parsed?.users) ? parsed.users : [];
    const hadLegacyCaller = rawUsers.some(
      (u) => u?.role === 'caller' || String(u?.username || '').toLowerCase() === 'caller'
    );
    const hasCripian =
      String(parsed.username || '').toLowerCase() === 'admincripian' ||
      rawUsers.some((u) => String(u?.username || '').toLowerCase() === 'admincripian');

    let users = getUsersList(parsed);
    const hasOrgLeader = users.some((u) => isOrgLeaderRole(u.role));
    const defaults = buildDefaultAuthRecord();

    if (!parsed.tokenSecret || !hasOrgLeader || hasCripian) {
      const updated = {
        ...defaults,
        tokenSecret: parsed.tokenSecret || defaults.tokenSecret,
      };
      writeJsonFileSafely(AUTH_PATH, updated);
      return updated;
    }

    let seededAiManager = false;
    const hasAiManager = users.some(
      (u) => u.role === 'ai_manager' || u.id === 'ai-manager-juan'
    );
    if (!hasAiManager) {
      const defaultAiManager = defaults.users.find((u) => u.role === 'ai_manager');
      if (defaultAiManager) {
        users = [defaultAiManager, ...users];
        seededAiManager = true;
      }
    }

    const hadAutoPromotedLider = rawUsers.some((u) =>
      shouldAutoPromoteToLider(
        u?.username,
        normalizeUserRole(u?.role || 'admin'),
        u?.id || null,
        storedDemotedIds
      )
    );
    const needsMigration =
      hadLegacyCaller ||
      seededAiManager ||
      hadAutoPromotedLider ||
      rawUsers.some((u) => !u?.id || !u?.tag || !u?.displayName || typeof u?.tokenVersion !== 'number');

    const primaryLeaderRec =
      users.find((u) => u.id === 'default') || users.find((u) => isOrgLeaderRole(u.role));
    const normalizedStore = {
      ...parsed,
      username: primaryLeaderRec.username,
      role: primaryLeaderRec.role,
      passwordSalt: primaryLeaderRec.passwordSalt,
      passwordHash: primaryLeaderRec.passwordHash,
      pinSalt: primaryLeaderRec.pinSalt,
      pinHash: primaryLeaderRec.pinHash,
      users,
    };

    if (needsMigration) {
      writeJsonFileSafely(AUTH_PATH, normalizedStore);
    }
    return normalizedStore;
  } catch {
    const reset = buildDefaultAuthRecord();
    writeJsonFileSafely(AUTH_PATH, reset);
    return reset;
  }
}

function writeJsonFileSafely(targetPath, data) {
  if (IS_VERCEL) return;
  try {
    const targetDir = path.dirname(targetPath);
    if (!fs.existsSync(targetDir)) {
      fs.mkdirSync(targetDir, { recursive: true });
    }
    const serialized = JSON.stringify(data, null, 2);
    const tempPath = `${targetPath}.tmp`;
    try {
      fs.writeFileSync(tempPath, serialized, 'utf8');
      fs.renameSync(tempPath, targetPath);
    } catch {
      // Fallback for Windows NTFS transient EPERM/EBUSY locks during atomic rename
      try {
        fs.rmSync(tempPath, { force: true });
      } catch {
        // Ignore temp cleanup failure
      }
      fs.writeFileSync(targetPath, serialized, 'utf8');
    }
  } catch {
    // Ignore write failure on read-only environments
  }
}

function writeAuthStore(authData) {
  writeJsonFileSafely(AUTH_PATH, authData);
}

function signToken(payloadObj, secret) {
  const payloadB64 = Buffer.from(JSON.stringify(payloadObj), 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', secret).update(payloadB64).digest('base64url');
  return `${payloadB64}.${sig}`;
}

const MAX_TOKEN_LENGTH = 4096;

function verifyToken(token, secret, expectedScope) {
  if (typeof token !== 'string' || token.length === 0 || token.length > MAX_TOKEN_LENGTH) {
    return null;
  }
  if (typeof secret !== 'string' || !secret) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payloadB64, sig] = parts;
  if (!payloadB64 || !sig) return null;
  const expectedSig = crypto.createHmac('sha256', secret).update(payloadB64).digest('base64url');
  const sigBuf = Buffer.from(sig, 'utf8');
  const expBuf = Buffer.from(expectedSig, 'utf8');
  if (sigBuf.length === 0 || sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }
  try {
    const data = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8'));
    if (!data || typeof data !== 'object' || Array.isArray(data)) return null;
    if (expectedScope && data.scope !== expectedScope) return null;
    if (typeof data.exp !== 'number' || !Number.isFinite(data.exp) || Date.now() > data.exp) {
      return null;
    }
    return data;
  } catch {
    return null;
  }
}

function getBucketKey(req, scope) {
  const ip = getClientIp(req);
  return `${scope}:${ip}`;
}

function shouldEnforceAuthRateLimit(req) {
  if (!IS_TESTING) return true;
  return Boolean(req?.headers?.['x-test-ip'] || req?.headers?.['x-forwarded-for']);
}

function checkRateLimit(key) {
  const now = Date.now();
  const entry = attemptBuckets.get(key) || { count: 0, lockedUntil: 0 };
  if (entry.lockedUntil > now) {
    return {
      locked: true,
      retryAfterSeconds: Math.ceil((entry.lockedUntil - now) / 1000),
      remainingAttempts: 0,
    };
  }
  if (entry.lockedUntil !== 0 && entry.lockedUntil <= now) {
    attemptBuckets.delete(key);
    return { locked: false, retryAfterSeconds: 0, remainingAttempts: MAX_AUTH_ATTEMPTS };
  }
  return {
    locked: false,
    retryAfterSeconds: 0,
    remainingAttempts: Math.max(0, MAX_AUTH_ATTEMPTS - entry.count),
  };
}

function recordFailedAttempt(key) {
  const now = Date.now();
  const entry = attemptBuckets.get(key) || { count: 0, lockedUntil: 0 };
  entry.count += 1;
  if (entry.count >= MAX_AUTH_ATTEMPTS) {
    entry.lockedUntil = now + LOCKOUT_MS;
  }
  attemptBuckets.set(key, entry);
  return {
    count: entry.count,
    locked: entry.lockedUntil > now,
    retryAfterSeconds: entry.lockedUntil > now ? Math.ceil((entry.lockedUntil - now) / 1000) : 0,
    remainingAttempts: Math.max(0, MAX_AUTH_ATTEMPTS - entry.count),
  };
}

function clearAttempts(key) {
  attemptBuckets.delete(key);
}

const DEFAULT_GIFT_PROBABILITY = 10;
const CATEGORY_RANK = { none: 0, cita: 1, demo: 2, orden: 3, ambas: 4 };

function isValidAppointmentDate(dateStr) {
  if (typeof dateStr !== 'string') return false;
  const trimmed = dateStr.trim();
  if (!APPOINTMENT_DATE_RE.test(trimmed)) return false;
  const [y, m, d] = trimmed.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return (
    !Number.isNaN(dt.getTime()) &&
    dt.getUTCFullYear() === y &&
    dt.getUTCMonth() === m - 1 &&
    dt.getUTCDate() === d
  );
}

function getBogotaTodayYmd(now = new Date()) {
  const date = now instanceof Date && !Number.isNaN(now.getTime()) ? now : new Date(now);
  const safeDate = Number.isNaN(date.getTime()) ? new Date() : date;
  try {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: 'America/Bogota',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).formatToParts(safeDate);
    const year = parts.find((p) => p.type === 'year')?.value;
    const month = parts.find((p) => p.type === 'month')?.value;
    const day = parts.find((p) => p.type === 'day')?.value;
    if (year && month && day) {
      return `${year}-${month}-${day}`;
    }
  } catch {
    // Fallback to local YYYY-MM-DD below
  }
  const y = safeDate.getFullYear();
  const m = String(safeDate.getMonth() + 1).padStart(2, '0');
  const d = String(safeDate.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getAppointmentLifecycleStatus(lead, todayYmd = getBogotaTodayYmd()) {
  if (!lead || typeof lead !== 'object') return 'unscheduled';
  const callOutcome = VALID_CALL_OUTCOMES.has(lead.callOutcome)
    ? lead.callOutcome
    : Boolean(lead.called)
      ? 'scheduled'
      : 'pending';
  if (callOutcome === 'not_interested') return 'not_interested';
  if (callOutcome === 'not_scheduled') return 'reposo';
  if (callOutcome === 'pending') return 'unscheduled';

  const rawDate = typeof lead.appointmentDate === 'string' ? lead.appointmentDate.trim() : '';
  if (!isValidAppointmentDate(rawDate)) {
    return 'scheduled';
  }
  const resolvedToday =
    typeof todayYmd === 'string' && isValidAppointmentDate(todayYmd.trim())
      ? todayYmd.trim()
      : getBogotaTodayYmd();

  if (rawDate === resolvedToday) {
    return 'today';
  }
  const hasDemo =
    Boolean(lead.hasDemo) || lead.category === 'demo' || lead.category === 'ambas';
  const hasOrder =
    Boolean(lead.hasOrder) || lead.category === 'orden' || lead.category === 'ambas';
  if (rawDate < resolvedToday) {
    return !hasDemo && !hasOrder ? 'expired' : 'scheduled';
  }
  return 'scheduled';
}

function isAppointmentExpiredForVendedor(lead, todayYmd = getBogotaTodayYmd()) {
  if (!lead || typeof lead !== 'object') return false;
  return getAppointmentLifecycleStatus(lead, todayYmd) === 'expired';
}

function normalizeEventRecord(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const name = typeof raw.name === 'string' ? raw.name.trim() : '';
  if (!name) return null;
  const rawDate = raw.eventDate !== undefined ? raw.eventDate : raw.event_date;
  const eventDate = typeof rawDate === 'string' && rawDate.trim() ? rawDate.trim().slice(0, 32) : null;
  const rawLocation = raw.location;
  const location =
    typeof rawLocation === 'string' && rawLocation.trim() ? rawLocation.trim().slice(0, 160) : null;
  const rawDesc = raw.description;
  const description =
    typeof rawDesc === 'string' && rawDesc.trim() ? rawDesc.trim().slice(0, 500) : null;
  const rawLeaderId =
    raw.leaderAccountId !== undefined ? raw.leaderAccountId : raw.leader_account_id;
  const leaderAccountId =
    typeof rawLeaderId === 'string' && rawLeaderId.trim() ? rawLeaderId.trim().slice(0, 120) : null;
  const rawLeaderName = raw.leaderName !== undefined ? raw.leaderName : raw.leader_name;
  const leaderName =
    typeof rawLeaderName === 'string' && rawLeaderName.trim()
      ? rawLeaderName.trim().slice(0, 120)
      : null;
  const rawCreatedByUserId =
    raw.createdByUserId !== undefined ? raw.createdByUserId : raw.created_by_user_id;
  const createdByUserId =
    typeof rawCreatedByUserId === 'string' && rawCreatedByUserId.trim()
      ? rawCreatedByUserId.trim().slice(0, 120)
      : null;
  const rawCreatedByName =
    raw.createdByName !== undefined ? raw.createdByName : raw.created_by_name;
  const createdByName =
    typeof rawCreatedByName === 'string' && rawCreatedByName.trim()
      ? rawCreatedByName.trim().slice(0, 120)
      : null;
  const rawCreatedAt = raw.createdAt !== undefined ? raw.createdAt : raw.created_at;
  return {
    id: typeof raw.id === 'string' && raw.id.trim() ? raw.id.trim() : generateId('evt'),
    name: name.slice(0, 140),
    eventDate,
    location,
    description,
    active: raw.active !== false,
    leaderAccountId,
    leaderName,
    createdByUserId,
    createdByName,
    createdAt: typeof rawCreatedAt === 'string' && rawCreatedAt ? rawCreatedAt : new Date().toISOString(),
  };
}

function applyNoStoreHeaders(res) {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
  res.setHeader('Pragma', 'no-cache');
  res.setHeader('Expires', '0');
}

function normalizeReferralCode(raw) {
  if (typeof raw !== 'string') return null;
  const normalized = raw
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toUpperCase()
    .replace(/\s+/g, '-')
    .replace(/[^A-Z0-9-]/g, '')
    .replace(/-+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 32)
    .replace(/-+$/g, '');
  return REFERRAL_CODE_RE.test(normalized) ? normalized : null;
}

function generateUniqueReferralCode(name, existingCodesSet, fallbackPrefix = 'EMB') {
  const baseRaw = normalizeReferralCode(name) || normalizeReferralCode(fallbackPrefix) || 'EMB';
  const base = baseRaw.slice(0, 24).replace(/-+$/g, '') || 'EMB';
  if (!existingCodesSet.has(base)) {
    existingCodesSet.add(base);
    return base;
  }
  const stem = base.slice(0, 27).replace(/-+$/g, '') || 'EMB';
  for (let i = 2; i < 10000; i += 1) {
    const suffix = String(i).padStart(2, '0');
    const candidate = `${stem}-${suffix}`.slice(0, 32);
    if (REFERRAL_CODE_RE.test(candidate) && !existingCodesSet.has(candidate)) {
      existingCodesSet.add(candidate);
      return candidate;
    }
  }
  const randomFallback = `EMB-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
  existingCodesSet.add(randomFallback);
  return randomFallback;
}

function generateUniqueEmbajadorCode(name, existingCodesSet) {
  const slug = normalizeReferralCode(name) || '';
  const prefixed = slug
    ? slug.startsWith('EMB-')
      ? slug
      : `EMB-${slug}`
    : 'EMB';
  const base = prefixed.slice(0, 26).replace(/-+$/g, '') || 'EMB';
  if (REFERRAL_CODE_RE.test(base) && !existingCodesSet.has(base)) {
    existingCodesSet.add(base);
    return base;
  }
  const stem = base.slice(0, 27).replace(/-+$/g, '') || 'EMB';
  for (let i = 2; i < 10000; i += 1) {
    const suffix = String(i).padStart(2, '0');
    const candidate = `${stem}-${suffix}`.slice(0, 32);
    if (REFERRAL_CODE_RE.test(candidate) && !existingCodesSet.has(candidate)) {
      existingCodesSet.add(candidate);
      return candidate;
    }
  }
  const randomFallback = `EMB-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
  existingCodesSet.add(randomFallback);
  return randomFallback;
}

function sanitizeNonNegativeNumber(value, fallback, { integer = false, min = 0, max = 100000 } = {}) {
  if (value === undefined || value === null || typeof value === 'boolean' || typeof value === 'object') {
    return fallback;
  }
  if (typeof value === 'string' && value.trim() === '') return fallback;
  const num = typeof value === 'number' ? value : Number(String(value).trim());
  if (!Number.isFinite(num)) return fallback;
  const clamped = Math.min(max, Math.max(min, num));
  if (integer) return Math.round(clamped);
  const rounded = Math.round(clamped * 100) / 100;
  return rounded === 0 ? 0 : rounded;
}

function sanitizeReferralPrizeRule(input, fallback = DEFAULT_REFERRAL_PRIZE_RULE) {
  const base = fallback && typeof fallback === 'object' ? { ...DEFAULT_REFERRAL_PRIZE_RULE, ...fallback } : { ...DEFAULT_REFERRAL_PRIZE_RULE };
  if (!input || typeof input !== 'object') {
    return {
      prizeName:
        typeof base.prizeName === 'string' && base.prizeName.trim()
          ? base.prizeName.trim().slice(0, 120)
          : DEFAULT_REFERRAL_PRIZE_RULE.prizeName,
      metric: VALID_REFERRAL_METRICS.has(base.metric) ? base.metric : DEFAULT_REFERRAL_PRIZE_RULE.metric,
      targetCount: sanitizeNonNegativeNumber(base.targetCount, DEFAULT_REFERRAL_PRIZE_RULE.targetCount, {
        integer: true,
        min: 1,
      }),
      maxWinners: sanitizeNonNegativeNumber(base.maxWinners, DEFAULT_REFERRAL_PRIZE_RULE.maxWinners, {
        integer: true,
        min: 0,
      }),
      pointsPerLead: sanitizeNonNegativeNumber(base.pointsPerLead, DEFAULT_REFERRAL_PRIZE_RULE.pointsPerLead),
      pointsPerCita: sanitizeNonNegativeNumber(base.pointsPerCita, DEFAULT_REFERRAL_PRIZE_RULE.pointsPerCita),
      pointsPerDemo: sanitizeNonNegativeNumber(base.pointsPerDemo, DEFAULT_REFERRAL_PRIZE_RULE.pointsPerDemo),
      pointsPerOrden: sanitizeNonNegativeNumber(base.pointsPerOrden, DEFAULT_REFERRAL_PRIZE_RULE.pointsPerOrden),
    };
  }

  return {
    prizeName:
      typeof input.prizeName === 'string' && input.prizeName.trim()
        ? input.prizeName.trim().slice(0, 120)
        : base.prizeName || DEFAULT_REFERRAL_PRIZE_RULE.prizeName,
    metric: VALID_REFERRAL_METRICS.has(input.metric)
      ? input.metric
      : VALID_REFERRAL_METRICS.has(base.metric)
        ? base.metric
        : DEFAULT_REFERRAL_PRIZE_RULE.metric,
    targetCount: sanitizeNonNegativeNumber(input.targetCount, base.targetCount ?? DEFAULT_REFERRAL_PRIZE_RULE.targetCount, {
      integer: true,
      min: 1,
    }),
    maxWinners: sanitizeNonNegativeNumber(input.maxWinners, base.maxWinners ?? DEFAULT_REFERRAL_PRIZE_RULE.maxWinners, {
      integer: true,
      min: 0,
    }),
    pointsPerLead: sanitizeNonNegativeNumber(
      input.pointsPerLead,
      base.pointsPerLead ?? DEFAULT_REFERRAL_PRIZE_RULE.pointsPerLead
    ),
    pointsPerCita: sanitizeNonNegativeNumber(
      input.pointsPerCita,
      base.pointsPerCita ?? DEFAULT_REFERRAL_PRIZE_RULE.pointsPerCita
    ),
    pointsPerDemo: sanitizeNonNegativeNumber(
      input.pointsPerDemo,
      base.pointsPerDemo ?? DEFAULT_REFERRAL_PRIZE_RULE.pointsPerDemo
    ),
    pointsPerOrden: sanitizeNonNegativeNumber(
      input.pointsPerOrden,
      base.pointsPerOrden ?? DEFAULT_REFERRAL_PRIZE_RULE.pointsPerOrden
    ),
  };
}

const MAX_PROCESS_CONTROL_IDS = 200;

function sanitizeStringIdList(inputList, fallbackList = [], maxItems = MAX_PROCESS_CONTROL_IDS) {
  const source = Array.isArray(inputList)
    ? inputList
    : Array.isArray(fallbackList)
      ? fallbackList
      : [];
  const out = [];
  const seen = new Set();
  for (const id of source) {
    if (typeof id !== 'string') continue;
    const trimmed = id.trim().slice(0, 120);
    if (!trimmed || seen.has(trimmed)) continue;
    seen.add(trimmed);
    out.push(trimmed);
    if (out.length >= maxItems) break;
  }
  return out;
}

function sanitizeGoogleCalendarLinkRecord(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const clean = stripDangerousKeys(raw);
  const calendarId =
    typeof clean.calendarId === 'string' ? clean.calendarId.trim().slice(0, 256) : '';
  if (!calendarId) return null;
  const label =
    typeof clean.label === 'string' && clean.label.trim()
      ? clean.label.trim().slice(0, 120)
      : null;
  const enabled = Boolean(clean.enabled);
  const parsedReminder = Number(clean.reminderMinutes);
  const reminderMinutes =
    Number.isFinite(parsedReminder) && parsedReminder >= 5 && parsedReminder <= 1440
      ? Math.round(parsedReminder)
      : 30;
  const linkedAt =
    typeof clean.linkedAt === 'string' && clean.linkedAt.trim()
      ? clean.linkedAt.trim().slice(0, 64)
      : null;
  const linkedBy =
    typeof clean.linkedBy === 'string' && clean.linkedBy.trim()
      ? clean.linkedBy.trim().slice(0, 120)
      : null;
  const lastSyncAt =
    typeof clean.lastSyncAt === 'string' && clean.lastSyncAt.trim()
      ? clean.lastSyncAt.trim().slice(0, 64)
      : null;
  const lastSyncStatus =
    clean.lastSyncStatus === 'ok' || clean.lastSyncStatus === 'error'
      ? clean.lastSyncStatus
      : null;
  const lastSyncError =
    typeof clean.lastSyncError === 'string' && clean.lastSyncError.trim()
      ? clean.lastSyncError.trim().slice(0, 300)
      : null;

  return {
    calendarId,
    label,
    enabled,
    reminderMinutes,
    linkedAt,
    linkedBy,
    lastSyncAt,
    lastSyncStatus,
    lastSyncError,
  };
}

function sanitizeGoogleCalendarLinks(raw, fallback = {}) {
  const source =
    raw !== undefined && raw !== null && typeof raw === 'object' && !Array.isArray(raw)
      ? stripDangerousKeys(raw)
      : fallback && typeof fallback === 'object' && !Array.isArray(fallback)
        ? stripDangerousKeys(fallback)
        : {};
  const out = {};
  for (const [rawKey, rawVal] of Object.entries(source)) {
    const key = typeof rawKey === 'string' ? rawKey.trim().slice(0, 120) : '';
    if (!key) continue;
    const sanitized = sanitizeGoogleCalendarLinkRecord(rawVal);
    if (sanitized) {
      out[key] = sanitized;
    }
  }
  return out;
}

function normalizeAiManagerAccentColor(raw) {
  if (raw === null) {
    return { ok: true, value: null };
  }
  if (typeof raw === 'string') {
    const trimmed = raw.trim();
    if (!trimmed) {
      return { ok: true, value: null };
    }
    if (trimmed.toLowerCase() === 'rainbow') {
      return { ok: true, value: 'rainbow' };
    }
    if (AI_MANAGER_ACCENT_HEX_RE.test(trimmed)) {
      return { ok: true, value: trimmed.toUpperCase() };
    }
  }
  return {
    ok: false,
    error:
      'El color exclusivo debe ser un código hexadecimal válido de 6 dígitos (ej. #C8962E) o "rainbow".',
  };
}

function validateRoleAccentColorsUpdate(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return {
      ok: false,
      error:
        'roleAccentColors debe ser un objeto válido con claves de rol (ai_manager, lider, admin, vendedor, telemarketing).',
    };
  }
  const normalized = {};
  for (const [roleKey, colorVal] of Object.entries(raw)) {
    if (!VALID_ACCENT_ROLE_SET.has(roleKey)) {
      return {
        ok: false,
        error: `Rol no válido en roleAccentColors: "${roleKey}". Roles permitidos: ${VALID_ACCENT_ROLES.join(', ')}.`,
      };
    }
    if (colorVal === undefined) continue;
    const colorCheck = normalizeAiManagerAccentColor(colorVal);
    if (!colorCheck.ok) {
      return {
        ok: false,
        error: `Color inválido para el rol "${roleKey}": ${colorCheck.error}`,
      };
    }
    normalized[roleKey] = colorCheck.value;
  }
  return { ok: true, value: normalized };
}

function sanitizeProcessControls(raw, fallback = DEFAULT_PROCESS_CONTROLS) {
  const base =
    fallback && typeof fallback === 'object' && !Array.isArray(fallback)
      ? { ...DEFAULT_PROCESS_CONTROLS, ...stripDangerousKeys(fallback) }
      : { ...DEFAULT_PROCESS_CONTROLS };
  const input =
    raw && typeof raw === 'object' && !Array.isArray(raw) ? stripDangerousKeys(raw) : {};

  const pickBool = (key) =>
    typeof input[key] === 'boolean'
      ? input[key]
      : typeof base[key] === 'boolean'
        ? base[key]
        : DEFAULT_PROCESS_CONTROLS[key];

  const pickText = (key, maxLen) => {
    if (typeof input[key] === 'string' && input[key].trim()) {
      return input[key].trim().slice(0, maxLen);
    }
    if (typeof base[key] === 'string' && base[key].trim()) {
      return base[key].trim().slice(0, maxLen);
    }
    return DEFAULT_PROCESS_CONTROLS[key];
  };

  const authorizedLeaderCreatorIds = sanitizeStringIdList(
    input.authorizedLeaderCreatorIds,
    base.authorizedLeaderCreatorIds ?? DEFAULT_PROCESS_CONTROLS.authorizedLeaderCreatorIds
  );
  const authorizedCrossDistribuidorTransferIds = sanitizeStringIdList(
    input.authorizedCrossDistribuidorTransferIds,
    base.authorizedCrossDistribuidorTransferIds ??
      DEFAULT_PROCESS_CONTROLS.authorizedCrossDistribuidorTransferIds
  );
  const demotedFromLiderIds = sanitizeStringIdList(
    input.demotedFromLiderIds,
    base.demotedFromLiderIds ?? DEFAULT_PROCESS_CONTROLS.demotedFromLiderIds
  );
  const rapidLeadBypassAccountIds = sanitizeStringIdList(
    input.rapidLeadBypassAccountIds,
    base.rapidLeadBypassAccountIds ?? DEFAULT_PROCESS_CONTROLS.rapidLeadBypassAccountIds
  );
  const rapidLeadBypassDisabledAccountIds = sanitizeStringIdList(
    input.rapidLeadBypassDisabledAccountIds,
    base.rapidLeadBypassDisabledAccountIds ??
      DEFAULT_PROCESS_CONTROLS.rapidLeadBypassDisabledAccountIds
  );
  const googleCalendarLinks = sanitizeGoogleCalendarLinks(
    input.googleCalendarLinks,
    base.googleCalendarLinks ?? DEFAULT_PROCESS_CONTROLS.googleCalendarLinks
  );
  const baseAccentCheck = normalizeAiManagerAccentColor(
    base.aiManagerAccentColor !== undefined ? base.aiManagerAccentColor : null
  );
  let aiManagerAccentColor = baseAccentCheck.ok ? baseAccentCheck.value : null;

  const roleAccentColors = {};
  if (
    base.roleAccentColors &&
    typeof base.roleAccentColors === 'object' &&
    !Array.isArray(base.roleAccentColors)
  ) {
    const cleanBaseRoleColors = stripDangerousKeys(base.roleAccentColors);
    for (const roleKey of VALID_ACCENT_ROLES) {
      if (
        Object.prototype.hasOwnProperty.call(cleanBaseRoleColors, roleKey) &&
        cleanBaseRoleColors[roleKey] !== undefined
      ) {
        const check = normalizeAiManagerAccentColor(cleanBaseRoleColors[roleKey]);
        if (check.ok && check.value !== null) {
          roleAccentColors[roleKey] = check.value;
        }
      }
    }
  }
  if (aiManagerAccentColor !== null && !roleAccentColors.ai_manager) {
    roleAccentColors.ai_manager = aiManagerAccentColor;
  } else if (aiManagerAccentColor === null && roleAccentColors.ai_manager) {
    aiManagerAccentColor = roleAccentColors.ai_manager;
  }

  if (
    Object.prototype.hasOwnProperty.call(input, 'aiManagerAccentColor') &&
    input.aiManagerAccentColor !== undefined
  ) {
    const inputAccentCheck = normalizeAiManagerAccentColor(input.aiManagerAccentColor);
    if (inputAccentCheck.ok) {
      aiManagerAccentColor = inputAccentCheck.value;
      if (inputAccentCheck.value === null) {
        delete roleAccentColors.ai_manager;
      } else {
        roleAccentColors.ai_manager = inputAccentCheck.value;
      }
    }
  }

  if (
    Object.prototype.hasOwnProperty.call(input, 'roleAccentColors') &&
    input.roleAccentColors &&
    typeof input.roleAccentColors === 'object' &&
    !Array.isArray(input.roleAccentColors)
  ) {
    const cleanInputRoleColors = stripDangerousKeys(input.roleAccentColors);
    for (const roleKey of VALID_ACCENT_ROLES) {
      if (
        Object.prototype.hasOwnProperty.call(cleanInputRoleColors, roleKey) &&
        cleanInputRoleColors[roleKey] !== undefined
      ) {
        const check = normalizeAiManagerAccentColor(cleanInputRoleColors[roleKey]);
        if (check.ok) {
          if (check.value === null) {
            delete roleAccentColors[roleKey];
          } else {
            roleAccentColors[roleKey] = check.value;
          }
          if (roleKey === 'ai_manager') {
            aiManagerAccentColor = check.value;
          }
        }
      }
    }
  }
  syncMemoryDemotedFromLiderIds(demotedFromLiderIds);

  return {
    publicFormEnabled: pickBool('publicFormEnabled'),
    publicFormDisabledTitle: pickText('publicFormDisabledTitle', 140),
    publicFormDisabledMessage: pickText('publicFormDisabledMessage', 500),
    welcomeVideoEnabled: pickBool('welcomeVideoEnabled'),
    qualificationQuizEnabled: pickBool('qualificationQuizEnabled'),
    giftRevealEnabled: pickBool('giftRevealEnabled'),
    clientGuardEnabled: pickBool('clientGuardEnabled'),
    authorizedLeaderCreatorIds,
    authorizedCrossDistribuidorTransferIds,
    demotedFromLiderIds,
    rapidLeadBypassAccountIds,
    rapidLeadBypassDisabledAccountIds,
    googleCalendarLinks,
    aiManagerAccentColor,
    roleAccentColors,
    seededExtendedGiftsV1: pickBool('seededExtendedGiftsV1'),
  };
}

function sanitizeProcessControlsForRole(processControls, sessionOrRole) {
  const session =
    sessionOrRole && typeof sessionOrRole === 'object' ? sessionOrRole : null;
  const rawRole =
    typeof sessionOrRole === 'string' ? sessionOrRole : session?.role || null;
  const role = rawRole ? normalizeUserRole(rawRole) : null;

  if (role === 'ai_manager') {
    return processControls;
  }
  const basePublic = {
    publicFormEnabled: processControls.publicFormEnabled,
    publicFormDisabledTitle: processControls.publicFormDisabledTitle,
    publicFormDisabledMessage: processControls.publicFormDisabledMessage,
    welcomeVideoEnabled: processControls.welcomeVideoEnabled,
    qualificationQuizEnabled: processControls.qualificationQuizEnabled,
    giftRevealEnabled: processControls.giftRevealEnabled,
    clientGuardEnabled: processControls.clientGuardEnabled,
  };
  const isScopedRole = Boolean(role && VALID_ACCENT_ROLE_SET.has(role));
  const ownRoleColor =
    isScopedRole &&
    processControls?.roleAccentColors &&
    typeof processControls.roleAccentColors === 'object' &&
    typeof processControls.roleAccentColors[role] === 'string' &&
    processControls.roleAccentColors[role]
      ? processControls.roleAccentColors[role]
      : null;
  const roleAccentProjection = isScopedRole
    ? { roleAccentColors: ownRoleColor ? { [role]: ownRoleColor } : {} }
    : {};

  if (session && isOrgLeaderRole(role) && session.userId) {
    const uid = String(session.userId);
    return {
      ...basePublic,
      authorizedLeaderCreatorIds: (processControls.authorizedLeaderCreatorIds || []).includes(uid)
        ? [uid]
        : [],
      authorizedCrossDistribuidorTransferIds: (
        processControls.authorizedCrossDistribuidorTransferIds || []
      ).includes(uid)
        ? [uid]
        : [],
      demotedFromLiderIds: [],
      rapidLeadBypassAccountIds: [],
      rapidLeadBypassDisabledAccountIds: [],
      googleCalendarLinks: {},
      ...roleAccentProjection,
    };
  }
  return {
    ...basePublic,
    authorizedLeaderCreatorIds: [],
    authorizedCrossDistribuidorTransferIds: [],
    demotedFromLiderIds: [],
    rapidLeadBypassAccountIds: [],
    rapidLeadBypassDisabledAccountIds: [],
    googleCalendarLinks: {},
    ...roleAccentProjection,
  };
}

function normalizeReferrerRecord(partner) {
  if (!partner || typeof partner !== 'object') return null;
  const code = normalizeReferralCode(partner.code);
  const name = typeof partner.name === 'string' ? partner.name.trim() : '';
  if (!partner.id || !code || !name) return null;

  const idStr = String(partner.id);
  const memMeta = memoryReferrerMeta.get(idStr) || null;
  const rawPartnerType =
    partner.partnerType !== undefined ? partner.partnerType : memMeta?.partnerType;
  const partnerType = rawPartnerType === 'embajador' ? 'embajador' : 'vendedor';

  const phone = typeof partner.phone === 'string' && partner.phone.trim() ? partner.phone.trim().slice(0, 40) : undefined;
  const notes = typeof partner.notes === 'string' && partner.notes.trim() ? partner.notes.trim().slice(0, 500) : undefined;
  const visitsCount = sanitizeNonNegativeNumber(partner.visitsCount, 0, { integer: true, min: 0, max: 100000000 });
  const uniqueVisitsCount = Math.min(
    visitsCount,
    sanitizeNonNegativeNumber(partner.uniqueVisitsCount, 0, { integer: true, min: 0, max: 100000000 })
  );

  const accountId =
    partnerType === 'embajador'
      ? null
      : typeof partner.accountId === 'string' && partner.accountId.trim()
        ? partner.accountId.trim()
        : null;

  const rawOwnerId =
    partner.ownerVendedorAccountId !== undefined
      ? partner.ownerVendedorAccountId
      : memMeta?.ownerVendedorAccountId;
  const ownerVendedorAccountId =
    typeof rawOwnerId === 'string' && rawOwnerId.trim() ? rawOwnerId.trim().slice(0, 120) : null;

  const rawOwnerName =
    partner.ownerVendedorName !== undefined
      ? partner.ownerVendedorName
      : memMeta?.ownerVendedorName;
  const ownerVendedorName =
    typeof rawOwnerName === 'string' && rawOwnerName.trim() ? rawOwnerName.trim().slice(0, 120) : null;

  const rawOwnerTag =
    partner.ownerVendedorTag !== undefined
      ? partner.ownerVendedorTag
      : memMeta?.ownerVendedorTag;
  const ownerVendedorTag =
    typeof rawOwnerTag === 'string' && rawOwnerTag.trim()
      ? normalizeReferralCode(rawOwnerTag) || rawOwnerTag.trim().toUpperCase().slice(0, 32)
      : null;

  const rawEmoji = partner.emoji !== undefined ? partner.emoji : memMeta?.emoji;
  const emojiCheck = sanitizeEmojiInput(rawEmoji);
  const emoji = emojiCheck.ok ? emojiCheck.value : null;

  const rawLeaderId =
    partner.leaderAccountId !== undefined
      ? partner.leaderAccountId
      : partner.leader_account_id !== undefined
        ? partner.leader_account_id
        : memMeta?.leaderAccountId;
  const leaderAccountId =
    typeof rawLeaderId === 'string' && rawLeaderId.trim() ? rawLeaderId.trim().slice(0, 120) : null;

  const rawLeaderName =
    partner.leaderName !== undefined
      ? partner.leaderName
      : partner.leader_name !== undefined
        ? partner.leader_name
        : memMeta?.leaderName;
  const leaderName =
    typeof rawLeaderName === 'string' && rawLeaderName.trim()
      ? rawLeaderName.trim().slice(0, 120)
      : null;

  const avatarCheck = sanitizeAvatarUrl(partner.avatarUrl);
  const avatarUrl = avatarCheck.ok ? avatarCheck.value : null;

  return {
    id: idStr,
    ...(accountId ? { accountId } : { accountId: null }),
    partnerType,
    ownerVendedorAccountId,
    ownerVendedorName,
    ownerVendedorTag,
    leaderAccountId,
    leaderName,
    name: name.slice(0, 120),
    code,
    emoji,
    avatarUrl,
    ...(phone ? { phone } : {}),
    ...(notes ? { notes } : {}),
    active: partner.active !== false,
    visitsCount,
    uniqueVisitsCount,
    lastVisitAt: typeof partner.lastVisitAt === 'string' && partner.lastVisitAt ? partner.lastVisitAt : null,
    qrStyleId: VALID_QR_STYLE_IDS.has(partner.qrStyleId) ? partner.qrStyleId : 'classic-gold',
    createdAt: typeof partner.createdAt === 'string' && partner.createdAt ? partner.createdAt : new Date().toISOString(),
  };
}

function normalizeVisitEvent(entry) {
  if (!entry || typeof entry !== 'object') return null;
  const referralCode = normalizeReferralCode(entry.referralCode);
  if (!referralCode) return null;
  const visitedAt =
    typeof entry.visitedAt === 'string' && entry.visitedAt
      ? entry.visitedAt
      : new Date().toISOString();
  return {
    id: typeof entry.id === 'string' && entry.id.trim() ? entry.id.trim() : generateId('visit'),
    referrerId:
      typeof entry.referrerId === 'string' && entry.referrerId.trim() ? entry.referrerId.trim() : null,
    referralCode,
    visitorId:
      typeof entry.visitorId === 'string' && entry.visitorId.trim()
        ? entry.visitorId.trim().slice(0, 128)
        : 'anon',
    visitedAt,
  };
}

function sanitizeReposoHistory(list) {
  if (!Array.isArray(list)) return [];
  return list
    .filter(
      (entry) =>
        entry &&
        typeof entry === 'object' &&
        typeof entry.reason === 'string' &&
        entry.reason.trim().length > 0
    )
    .map((entry) => ({
      reason: entry.reason.trim().slice(0, 500),
      by:
        typeof entry.by === 'string' && entry.by.trim()
          ? entry.by.trim().slice(0, 120)
          : 'Sistema',
      at:
        typeof entry.at === 'string' && entry.at.trim()
          ? entry.at.trim()
          : new Date().toISOString(),
    }))
    .slice(-50);
}

function applyReposoReasonToLead(next, current, rawReason, actorName, nowIso) {
  const cleanReason =
    typeof rawReason === 'string' && rawReason.trim() ? rawReason.trim().slice(0, 500) : '';
  if (!cleanReason) return '';
  const prevHistory = sanitizeReposoHistory(
    Array.isArray(current.reposoHistory)
      ? current.reposoHistory
      : Array.isArray(current.qualification?.reposoHistory)
        ? current.qualification.reposoHistory
        : []
  );
  const nextHistory = [
    ...prevHistory,
    {
      reason: cleanReason,
      by: typeof actorName === 'string' && actorName.trim() ? actorName.trim().slice(0, 120) : 'Sistema',
      at: nowIso,
    },
  ].slice(-50);
  const baseQual =
    next.qualification && typeof next.qualification === 'object' && !Array.isArray(next.qualification)
      ? { ...next.qualification }
      : {};
  next.qualification = {
    ...baseQual,
    reposoReason: cleanReason,
    reposoHistory: nextHistory,
  };
  next.reposoReason = cleanReason;
  next.reposoHistory = nextHistory;
  return cleanReason;
}

const APPOINTMENT_TIME_RE = /^([01]\d|2[0-3]):([0-5]\d)$/;

function sanitizeAppointmentTime(raw) {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  return APPOINTMENT_TIME_RE.test(trimmed) ? trimmed : null;
}

function formatAppointmentTimeLabel(time) {
  const clean = sanitizeAppointmentTime(time);
  if (!clean) return '';
  const [hourStr, minute] = clean.split(':');
  const hour24 = Number(hourStr);
  const period = hour24 >= 12 ? 'PM' : 'AM';
  const hour12 = hour24 % 12 === 0 ? 12 : hour24 % 12;
  return `${hour12}:${minute} ${period}`;
}

function applyAppointmentMetaToLead(next, { appointmentTime, scheduledInHot } = {}) {
  const hasTimeUpdate = appointmentTime !== undefined;
  const hasHotUpdate = scheduledInHot !== undefined;
  if (!hasTimeUpdate && !hasHotUpdate) return;

  const baseQual =
    next.qualification && typeof next.qualification === 'object' && !Array.isArray(next.qualification)
      ? { ...next.qualification }
      : null;

  const nextTime = hasTimeUpdate
    ? sanitizeAppointmentTime(appointmentTime)
    : sanitizeAppointmentTime(next.appointmentTime ?? baseQual?.appointmentTime);
  const nextHot = hasHotUpdate
    ? Boolean(scheduledInHot)
    : Boolean(next.scheduledInHot ?? baseQual?.scheduledInHot);

  if (hasTimeUpdate) {
    next.appointmentTime = nextTime;
  }
  if (hasHotUpdate) {
    next.scheduledInHot = nextHot;
  }

  if (baseQual || nextTime !== null || nextHot) {
    const updatedQual = { ...(baseQual || {}) };
    if (hasTimeUpdate) {
      updatedQual.appointmentTime = nextTime;
    }
    if (hasHotUpdate) {
      updatedQual.scheduledInHot = nextHot;
    }
    next.qualification = updatedQual;
  }
}

const VALID_US_CREDIT_ESTABLISHED = new Set(['yes', 'building', 'no']);
const VALID_CAPTURE_CHANNELS = new Set(['qr', 'web', 'manual']);
const QUALIFICATION_TEXT_FIELD_LIMITS = {
  creditProfile: 240,
  housingStatus: 240,
  investmentPriority: 240,
  tier: 40,
  healthyEatingInterest: 240,
  desiredProduct: 240,
  usCreditLabel: 160,
  telemarketingNote: 800,
  telemarketingNoteBy: 120,
  telemarketingNoteAt: 64,
  telemarketingRatedBy: 120,
  telemarketingRatedAt: 64,
  notInterestedReason: 500,
  notInterestedAt: 64,
  notInterestedBy: 120,
  googleCalendarEventId: 160,
};
const NULLABLE_QUALIFICATION_META_TEXT_KEYS = new Set([
  'telemarketingNote',
  'telemarketingNoteBy',
  'telemarketingNoteAt',
  'telemarketingRatedBy',
  'telemarketingRatedAt',
  'notInterestedReason',
  'notInterestedAt',
  'notInterestedBy',
  'googleCalendarEventId',
]);

function sanitizePriorityLevel(raw) {
  if (raw === 1 || raw === '1') return 1;
  if (raw === 2 || raw === '2') return 2;
  return null;
}

function sanitizeTelemarketingRating(raw) {
  if (raw === null || raw === undefined || raw === '' || typeof raw === 'boolean') return null;
  if (typeof raw === 'number') {
    return Number.isInteger(raw) && raw >= 1 && raw <= 5 ? raw : null;
  }
  if (typeof raw === 'string') {
    const trimmed = raw.trim();
    if (/^[1-5]$/.test(trimmed)) return Number(trimmed);
  }
  return null;
}

function parseStrictTelemarketingRating(raw) {
  if (raw === null) return { ok: true, value: null };
  if (typeof raw === 'boolean') return { ok: false, value: null };
  if (typeof raw === 'number') {
    if (Number.isInteger(raw) && raw >= 1 && raw <= 5) {
      return { ok: true, value: raw };
    }
    return { ok: false, value: null };
  }
  if (typeof raw === 'string') {
    const trimmed = raw.trim();
    if (/^[1-5]$/.test(trimmed)) {
      return { ok: true, value: Number(trimmed) };
    }
  }
  return { ok: false, value: null };
}

function parseStrictQualificationEnum(raw, validSet) {
  if (raw === null || raw === '') return { ok: true, value: null };
  if (typeof raw !== 'string') return { ok: false, value: null };
  const val = raw.trim().toLowerCase();
  if (!val) return { ok: true, value: null };
  if (!validSet.has(val)) return { ok: false, value: null };
  return { ok: true, value: val };
}

function sanitizeCaptureChannel(raw) {
  if (typeof raw !== 'string') return null;
  const val = raw.trim().toLowerCase();
  return VALID_CAPTURE_CHANNELS.has(val) ? val : null;
}

const MAX_SELECTED_GIFTS = 10;

function sanitizeSelectedGifts(rawGifts, storeGifts = []) {
  if (!Array.isArray(rawGifts) || rawGifts.length === 0) return [];
  const giftById = new Map();
  if (Array.isArray(storeGifts)) {
    for (const g of storeGifts) {
      if (g && typeof g === 'object' && typeof g.id === 'string' && g.id.trim()) {
        const key = g.id.trim();
        if (!giftById.has(key) || g.active !== false) {
          giftById.set(key, g);
        }
      }
    }
  }
  const seen = new Set();
  const result = [];
  for (const item of rawGifts) {
    if (result.length >= MAX_SELECTED_GIFTS) break;
    if (typeof item === 'string') {
      const id = item.trim().slice(0, 120);
      if (!id || seen.has(id)) continue;
      const matched = giftById.get(id);
      if (!matched) continue;
      const name =
        typeof matched.name === 'string' && matched.name.trim()
          ? matched.name.trim().slice(0, 160)
          : '';
      if (!name) continue;
      const visualKey = VALID_VISUAL_KEYS.has(matched.visualKey) ? matched.visualKey : 'cutlery';
      const subtitle =
        typeof matched.subtitle === 'string' ? matched.subtitle.trim().slice(0, 200) : '';
      const imgCheck = sanitizeGiftImageUrl(matched.customImageUrl);
      const customImageUrl = imgCheck.ok && imgCheck.value ? imgCheck.value : null;
      seen.add(id);
      result.push({ id, name, visualKey, subtitle, customImageUrl });
      continue;
    }
    if (!item || typeof item !== 'object' || Array.isArray(item)) continue;
    const id = typeof item.id === 'string' ? item.id.trim().slice(0, 120) : '';
    if (!id || seen.has(id)) continue;
    const matched = giftById.get(id) || null;
    const rawName =
      matched && typeof matched.name === 'string' && matched.name.trim()
        ? matched.name
        : typeof item.name === 'string'
          ? item.name
          : '';
    const name = rawName.trim().slice(0, 160);
    if (!name) continue;
    const visualKey =
      matched && VALID_VISUAL_KEYS.has(matched.visualKey)
        ? matched.visualKey
        : typeof item.visualKey === 'string' && VALID_VISUAL_KEYS.has(item.visualKey)
          ? item.visualKey
          : 'cutlery';
    const rawSubtitle =
      matched && typeof matched.subtitle === 'string'
        ? matched.subtitle
        : typeof item.subtitle === 'string'
          ? item.subtitle
          : '';
    const subtitle = rawSubtitle.trim().slice(0, 200);
    const rawImg = matched ? matched.customImageUrl : item.customImageUrl;
    const imgCheck = sanitizeGiftImageUrl(rawImg);
    const customImageUrl = imgCheck.ok && imgCheck.value ? imgCheck.value : null;
    seen.add(id);
    result.push({ id, name, visualKey, subtitle, customImageUrl });
  }
  return result;
}

function resolveSelectedGiftsFromPayload(
  { selectedGiftIds, selectedGifts, qualificationSelectedGifts } = {},
  storeGifts = []
) {
  const fallbackById = new Map();
  const fallbackSources = [
    ...(Array.isArray(selectedGifts) ? selectedGifts : []),
    ...(Array.isArray(qualificationSelectedGifts) ? qualificationSelectedGifts : []),
  ];
  for (const item of fallbackSources) {
    if (item && typeof item === 'object' && !Array.isArray(item) && typeof item.id === 'string') {
      const id = item.id.trim();
      if (id && !fallbackById.has(id)) {
        fallbackById.set(id, item);
      }
    }
  }

  if (Array.isArray(selectedGiftIds)) {
    const storeIds = new Set(
      Array.isArray(storeGifts)
        ? storeGifts
            .filter((g) => g && typeof g.id === 'string' && g.id.trim())
            .map((g) => g.id.trim())
        : []
    );
    const mergedInputs = selectedGiftIds.map((rawId) => {
      if (typeof rawId === 'string') {
        const trimmed = rawId.trim();
        if (storeIds.has(trimmed)) return trimmed;
        if (fallbackById.has(trimmed)) return fallbackById.get(trimmed);
        return trimmed;
      }
      return rawId;
    });
    return sanitizeSelectedGifts(mergedInputs, storeGifts);
  }

  if (Array.isArray(selectedGifts)) {
    return sanitizeSelectedGifts(selectedGifts, storeGifts);
  }

  if (Array.isArray(qualificationSelectedGifts)) {
    return sanitizeSelectedGifts(qualificationSelectedGifts, storeGifts);
  }

  return [];
}

function clearLeadPriorityLevel(lead) {
  if (!lead || typeof lead !== 'object') return;
  lead.priorityLevel = null;
  if (
    lead.qualification &&
    typeof lead.qualification === 'object' &&
    !Array.isArray(lead.qualification) &&
    Object.prototype.hasOwnProperty.call(lead.qualification, 'priorityLevel')
  ) {
    const nextQual = { ...lead.qualification };
    delete nextQual.priorityLevel;
    lead.qualification = nextQual;
  }
}

function applyLeadMetaToQualification(next, meta = {}) {
  const keys = [
    'priorityLevel',
    'telemarketingRating',
    'telemarketingRatedBy',
    'telemarketingRatedAt',
    'telemarketingNote',
    'telemarketingNoteBy',
    'telemarketingNoteAt',
    'notInterestedReason',
    'notInterestedAt',
    'notInterestedBy',
    'captureChannel',
    'googleCalendarEventId',
    'selectedGifts',
  ];
  const hasAny = keys.some((k) => Object.prototype.hasOwnProperty.call(meta, k));
  if (!hasAny) return;

  const baseQual =
    next.qualification && typeof next.qualification === 'object' && !Array.isArray(next.qualification)
      ? { ...next.qualification }
      : {};

  for (const key of keys) {
    if (!Object.prototype.hasOwnProperty.call(meta, key)) continue;
    next[key] = meta[key];
    if (key === 'priorityLevel' && meta[key] === null) {
      delete baseQual.priorityLevel;
    } else {
      baseQual[key] = meta[key];
    }
  }
  next.qualification = baseQual;
}

function sanitizeQualification(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const cleaned = {};
  const hasOwn = (k) => Object.prototype.hasOwnProperty.call(raw, k);

  for (const [key, maxLen] of Object.entries(QUALIFICATION_TEXT_FIELD_LIMITS)) {
    if (!hasOwn(key) || raw[key] === undefined) continue;
    if (raw[key] === null) {
      cleaned[key] = null;
    } else if (typeof raw[key] === 'string') {
      const trimmed = raw[key].trim().slice(0, maxLen);
      cleaned[key] = NULLABLE_QUALIFICATION_META_TEXT_KEYS.has(key)
        ? trimmed || null
        : trimmed;
    } else if (NULLABLE_QUALIFICATION_META_TEXT_KEYS.has(key)) {
      cleaned[key] = null;
    }
  }
  if (hasOwn('priorityLevel') && raw.priorityLevel !== undefined) {
    cleaned.priorityLevel = sanitizePriorityLevel(raw.priorityLevel);
  }
  if (hasOwn('telemarketingRating') && raw.telemarketingRating !== undefined) {
    cleaned.telemarketingRating = sanitizeTelemarketingRating(raw.telemarketingRating);
    if (cleaned.telemarketingRating === null) {
      if (hasOwn('telemarketingRatedBy')) cleaned.telemarketingRatedBy = null;
      if (hasOwn('telemarketingRatedAt')) cleaned.telemarketingRatedAt = null;
    }
  }
  if (hasOwn('captureChannel') && raw.captureChannel !== undefined) {
    cleaned.captureChannel = sanitizeCaptureChannel(raw.captureChannel);
  }
  if (hasOwn('score') && raw.score !== undefined) {
    if (raw.score === null) {
      cleaned.score = null;
    } else if (typeof raw.score === 'number' && Number.isFinite(raw.score)) {
      cleaned.score = Math.max(0, Math.min(1000, raw.score));
    }
  }
  if (hasOwn('knowsBrand') && raw.knowsBrand !== undefined) {
    cleaned.knowsBrand = Boolean(raw.knowsBrand);
  }
  if (hasOwn('isClient') && raw.isClient !== undefined) {
    cleaned.isClient = Boolean(raw.isClient);
  }
  if (hasOwn('productRating') && raw.productRating !== undefined) {
    if (raw.productRating === null || raw.productRating === '') {
      cleaned.productRating = null;
    } else if (typeof raw.productRating === 'number' && Number.isFinite(raw.productRating)) {
      cleaned.productRating = Math.max(0, Math.min(10, raw.productRating));
    }
  }
  if (hasOwn('usCreditEstablished') && raw.usCreditEstablished !== undefined) {
    if (raw.usCreditEstablished === null || raw.usCreditEstablished === '') {
      cleaned.usCreditEstablished = null;
    } else if (typeof raw.usCreditEstablished === 'string') {
      const val = raw.usCreditEstablished.trim().toLowerCase();
      cleaned.usCreditEstablished = VALID_US_CREDIT_ESTABLISHED.has(val) ? val : null;
    } else {
      cleaned.usCreditEstablished = null;
    }
  }
  if (hasOwn('addressCoords') && raw.addressCoords !== undefined) {
    if (raw.addressCoords === null) {
      cleaned.addressCoords = null;
    } else if (
      raw.addressCoords &&
      typeof raw.addressCoords === 'object' &&
      !Array.isArray(raw.addressCoords)
    ) {
      const lat = Number(raw.addressCoords.lat);
      const lng = Number(raw.addressCoords.lng);
      if (
        Number.isFinite(lat) &&
        Number.isFinite(lng) &&
        lat >= -90 &&
        lat <= 90 &&
        lng >= -180 &&
        lng <= 180
      ) {
        cleaned.addressCoords = { lat, lng };
      } else {
        cleaned.addressCoords = null;
      }
    } else {
      cleaned.addressCoords = null;
    }
  }
  if (hasOwn('cedeGoldenTicket') && raw.cedeGoldenTicket !== undefined) {
    cleaned.cedeGoldenTicket = Boolean(raw.cedeGoldenTicket);
  }
  if (hasOwn('usCreditScore') && raw.usCreditScore !== undefined) {
    if (
      raw.usCreditScore === null ||
      raw.usCreditScore === '' ||
      typeof raw.usCreditScore === 'boolean'
    ) {
      cleaned.usCreditScore = null;
    } else {
      const parsedScore =
        typeof raw.usCreditScore === 'number'
          ? raw.usCreditScore
          : Number(String(raw.usCreditScore).trim());
      cleaned.usCreditScore =
        Number.isInteger(parsedScore) && parsedScore >= 300 && parsedScore <= 850
          ? parsedScore
          : null;
    }
  }
  if (hasOwn('whoCooks') && raw.whoCooks !== undefined) {
    const val = typeof raw.whoCooks === 'string' ? raw.whoCooks.trim().toLowerCase() : '';
    cleaned.whoCooks = VALID_HOUSEHOLD_ROLES.has(val) ? val : null;
  }
  if (hasOwn('householdWorkStatus') && raw.householdWorkStatus !== undefined) {
    const val =
      typeof raw.householdWorkStatus === 'string'
        ? raw.householdWorkStatus.trim().toLowerCase()
        : '';
    cleaned.householdWorkStatus = VALID_HOUSEHOLD_WORK_STATUSES.has(val) ? val : null;
  }
  if (hasOwn('waterSource') && raw.waterSource !== undefined) {
    const val = typeof raw.waterSource === 'string' ? raw.waterSource.trim().toLowerCase() : '';
    cleaned.waterSource = VALID_WATER_SOURCES.has(val) ? val : null;
  }
  if (hasOwn('preferredTimeSlot') && raw.preferredTimeSlot !== undefined) {
    const val =
      typeof raw.preferredTimeSlot === 'string' ? raw.preferredTimeSlot.trim().toLowerCase() : '';
    cleaned.preferredTimeSlot = VALID_TIME_SLOTS.has(val) ? val : null;
  }
  if (hasOwn('decisionMaker') && raw.decisionMaker !== undefined) {
    const val =
      typeof raw.decisionMaker === 'string' ? raw.decisionMaker.trim().toLowerCase() : '';
    cleaned.decisionMaker = VALID_HOUSEHOLD_ROLES.has(val) ? val : null;
  }
  if (hasOwn('usesGoldenTicket') && raw.usesGoldenTicket !== undefined) {
    cleaned.usesGoldenTicket =
      typeof raw.usesGoldenTicket === 'boolean' ? raw.usesGoldenTicket : null;
  }
  if (hasOwn('goldenTicketArticle') && raw.goldenTicketArticle !== undefined) {
    cleaned.goldenTicketArticle =
      typeof raw.goldenTicketArticle === 'string' && raw.goldenTicketArticle.trim()
        ? raw.goldenTicketArticle.trim().slice(0, 160)
        : null;
  }
  if (hasOwn('goldenTicketArticles') && raw.goldenTicketArticles !== undefined) {
    if (Array.isArray(raw.goldenTicketArticles)) {
      const seen = new Set();
      const articles = [];
      for (const item of raw.goldenTicketArticles) {
        if (typeof item !== 'string') continue;
        const trimmed = item.trim().slice(0, 120);
        if (!trimmed) continue;
        const dedupeKey = trimmed.toLowerCase();
        if (seen.has(dedupeKey)) continue;
        seen.add(dedupeKey);
        articles.push(trimmed);
        if (articles.length >= 2) break;
      }
      cleaned.goldenTicketArticles = articles;
      const hasExplicitArticle =
        typeof cleaned.goldenTicketArticle === 'string' &&
        cleaned.goldenTicketArticle.trim().length > 0;
      if (!hasExplicitArticle) {
        cleaned.goldenTicketArticle = articles.length > 0 ? articles.join(' + ') : null;
      }
    } else {
      cleaned.goldenTicketArticles = null;
    }
  }
  if (hasOwn('reposoReason') && raw.reposoReason !== undefined) {
    cleaned.reposoReason =
      typeof raw.reposoReason === 'string' && raw.reposoReason.trim()
        ? raw.reposoReason.trim().slice(0, 500)
        : null;
  }
  if (hasOwn('reposoHistory') && raw.reposoHistory !== undefined) {
    cleaned.reposoHistory = sanitizeReposoHistory(raw.reposoHistory);
  }
  if (hasOwn('appointmentTime') && raw.appointmentTime !== undefined) {
    cleaned.appointmentTime = sanitizeAppointmentTime(raw.appointmentTime);
  }
  if (hasOwn('scheduledInHot') && raw.scheduledInHot !== undefined) {
    cleaned.scheduledInHot = Boolean(raw.scheduledInHot);
  }
  if (hasOwn('selectedGifts') && raw.selectedGifts !== undefined) {
    if (raw.selectedGifts === null) {
      cleaned.selectedGifts = null;
    } else if (Array.isArray(raw.selectedGifts)) {
      const sanitizedGifts = sanitizeSelectedGifts(raw.selectedGifts);
      cleaned.selectedGifts = sanitizedGifts.length > 0 ? sanitizedGifts : null;
    } else {
      cleaned.selectedGifts = null;
    }
  }
  return cleaned;
}

function recordReferralVisitor(code, visitorKey) {
  if (!code || !visitorKey) return true;
  let bucket = referralVisitorBuckets.get(code);
  if (!bucket) {
    bucket = new Set();
    referralVisitorBuckets.set(code, bucket);
  }
  if (bucket.has(visitorKey)) {
    return false;
  }
  if (bucket.size >= MAX_VISITORS_PER_REFERRER) {
    const oldest = bucket.values().next().value;
    if (oldest !== undefined) bucket.delete(oldest);
  }
  bucket.add(visitorKey);
  return true;
}

function clearReferralVisitorBucket(code) {
  if (code) referralVisitorBuckets.delete(code);
}

function renameReferralVisitorBucket(oldCode, newCode) {
  if (!oldCode || !newCode || oldCode === newCode) return;
  const existing = referralVisitorBuckets.get(oldCode);
  if (existing) {
    referralVisitorBuckets.set(newCode, existing);
    referralVisitorBuckets.delete(oldCode);
  }
}

function normalizeLeadRecord(lead) {
  if (!lead || typeof lead !== 'object') return lead;
  const category = VALID_CATEGORIES.has(lead.category) ? lead.category : 'none';
  const callOutcome = VALID_CALL_OUTCOMES.has(lead.callOutcome)
    ? lead.callOutcome
    : Boolean(lead.called)
      ? 'scheduled'
      : 'pending';
  const called = Boolean(lead.called) || callOutcome !== 'pending';
  const calledAt = called ? lead.calledAt ?? lead.scheduledAt ?? lead.createdAt ?? null : null;
  const calledBy =
    typeof lead.calledBy === 'string' && lead.calledBy.trim() ? lead.calledBy.trim() : null;
  const scheduledAt =
    callOutcome === 'scheduled' ? lead.scheduledAt ?? calledAt ?? lead.createdAt ?? null : null;

  const sellerLocked = Boolean(lead.sellerLocked);
  const sellerConfirmedAt = sellerLocked
    ? lead.sellerConfirmedAt ?? lead.promoCodeInvalidatedAt ?? null
    : null;
  const sellerConfirmedBy =
    sellerLocked && typeof lead.sellerConfirmedBy === 'string' && lead.sellerConfirmedBy.trim()
      ? lead.sellerConfirmedBy.trim()
      : null;

  const promoCodeInvalidated =
    typeof lead.promoCodeInvalidated === 'boolean'
      ? lead.promoCodeInvalidated || category !== 'none' || sellerLocked
      : category !== 'none' || sellerLocked;
  const promoCodeInvalidatedAt = promoCodeInvalidated
    ? lead.promoCodeInvalidatedAt ?? sellerConfirmedAt ?? calledAt ?? lead.createdAt ?? null
    : null;
  const referralCode =
    typeof lead.referralCode === 'string' && lead.referralCode.trim()
      ? normalizeReferralCode(lead.referralCode) || lead.referralCode.trim().toUpperCase()
      : null;
  const referrerId =
    typeof lead.referrerId === 'string' && lead.referrerId.trim() ? lead.referrerId.trim() : null;
  const referrerName =
    typeof lead.referrerName === 'string' && lead.referrerName.trim() ? lead.referrerName.trim() : null;
  const leaderAccountId =
    typeof lead.leaderAccountId === 'string' && lead.leaderAccountId.trim()
      ? lead.leaderAccountId.trim()
      : null;
  const ownerVendedorAccountId =
    typeof lead.ownerVendedorAccountId === 'string' && lead.ownerVendedorAccountId.trim()
      ? lead.ownerVendedorAccountId.trim()
      : null;
  const eventId =
    typeof lead.eventId === 'string' && lead.eventId.trim() ? lead.eventId.trim() : null;
  const eventName =
    typeof lead.eventName === 'string' && lead.eventName.trim() ? lead.eventName.trim() : null;
  const leadSourceType = VALID_LEAD_SOURCE_TYPES.has(lead.leadSourceType)
    ? lead.leadSourceType
    : eventId || eventName
      ? 'event'
      : 'general';
  const appointmentDate =
    typeof lead.appointmentDate === 'string' && lead.appointmentDate.trim()
      ? lead.appointmentDate.trim()
      : null;
  const appointmentSlot = VALID_TIME_SLOTS.has(lead.appointmentSlot) ? lead.appointmentSlot : null;
  const hasDemo =
    typeof lead.hasDemo === 'boolean'
      ? lead.hasDemo
      : category === 'demo' || category === 'ambas';
  const hasOrder =
    typeof lead.hasOrder === 'boolean'
      ? lead.hasOrder
      : category === 'orden' || category === 'ambas';
  const orderVerificationStatus = VALID_ORDER_VERIFICATION_STATUSES.has(lead.orderVerificationStatus)
    ? lead.orderVerificationStatus
    : hasOrder
      ? 'pending'
      : 'none';
  const orderVerifiedAt =
    orderVerificationStatus === 'verified' && typeof lead.orderVerifiedAt === 'string' && lead.orderVerifiedAt
      ? lead.orderVerifiedAt
      : null;
  const orderVerifiedBy =
    orderVerificationStatus === 'verified' &&
    typeof lead.orderVerifiedBy === 'string' &&
    lead.orderVerifiedBy.trim()
      ? lead.orderVerifiedBy.trim()
      : null;
  const qualification = sanitizeQualification(lead.qualification);
  const appointmentTime = sanitizeAppointmentTime(
    lead.appointmentTime ?? lead.appointment_time ?? qualification?.appointmentTime
  );
  const scheduledInHot = Boolean(
    lead.scheduledInHot ?? lead.scheduled_in_hot ?? qualification?.scheduledInHot
  );
  const rawReposoReason = lead.reposoReason ?? qualification?.reposoReason ?? null;
  const reposoReason =
    typeof rawReposoReason === 'string' && rawReposoReason.trim()
      ? rawReposoReason.trim().slice(0, 500)
      : null;
  const reposoHistory = sanitizeReposoHistory(
    Array.isArray(lead.reposoHistory)
      ? lead.reposoHistory
      : Array.isArray(qualification?.reposoHistory)
        ? qualification.reposoHistory
        : []
  );
  const priorityLevel =
    hasDemo || hasOrder
      ? null
      : sanitizePriorityLevel(
          lead.priorityLevel ?? lead.priority_level ?? qualification?.priorityLevel
        );
  const telemarketingRating = sanitizeTelemarketingRating(
    lead.telemarketingRating ?? lead.telemarketing_rating ?? qualification?.telemarketingRating
  );
  const rawTeleRatedBy =
    lead.telemarketingRatedBy ??
    lead.telemarketing_rated_by ??
    qualification?.telemarketingRatedBy ??
    null;
  const telemarketingRatedBy =
    telemarketingRating !== null && typeof rawTeleRatedBy === 'string' && rawTeleRatedBy.trim()
      ? rawTeleRatedBy.trim().slice(0, 120)
      : null;
  const rawTeleRatedAt =
    lead.telemarketingRatedAt ??
    lead.telemarketing_rated_at ??
    qualification?.telemarketingRatedAt ??
    null;
  const telemarketingRatedAt =
    telemarketingRating !== null && typeof rawTeleRatedAt === 'string' && rawTeleRatedAt.trim()
      ? rawTeleRatedAt.trim().slice(0, 64)
      : null;
  const rawTeleNote =
    lead.telemarketingNote ?? lead.telemarketing_note ?? qualification?.telemarketingNote ?? null;
  const telemarketingNote =
    typeof rawTeleNote === 'string' && rawTeleNote.trim()
      ? rawTeleNote.trim().slice(0, 800)
      : null;
  const rawTeleNoteBy =
    lead.telemarketingNoteBy ?? lead.telemarketing_note_by ?? qualification?.telemarketingNoteBy ?? null;
  const telemarketingNoteBy =
    telemarketingNote && typeof rawTeleNoteBy === 'string' && rawTeleNoteBy.trim()
      ? rawTeleNoteBy.trim().slice(0, 120)
      : null;
  const rawTeleNoteAt =
    lead.telemarketingNoteAt ?? lead.telemarketing_note_at ?? qualification?.telemarketingNoteAt ?? null;
  const telemarketingNoteAt =
    telemarketingNote && typeof rawTeleNoteAt === 'string' && rawTeleNoteAt.trim()
      ? rawTeleNoteAt.trim().slice(0, 64)
      : null;
  const rawNotInterestedReason =
    lead.notInterestedReason ??
    lead.not_interested_reason ??
    qualification?.notInterestedReason ??
    null;
  const notInterestedReason =
    typeof rawNotInterestedReason === 'string' && rawNotInterestedReason.trim()
      ? rawNotInterestedReason.trim().slice(0, 500)
      : null;
  const rawNotInterestedAt =
    lead.notInterestedAt ?? lead.not_interested_at ?? qualification?.notInterestedAt ?? null;
  const notInterestedAt =
    typeof rawNotInterestedAt === 'string' && rawNotInterestedAt.trim()
      ? rawNotInterestedAt.trim().slice(0, 64)
      : null;
  const rawNotInterestedBy =
    lead.notInterestedBy ?? lead.not_interested_by ?? qualification?.notInterestedBy ?? null;
  const notInterestedBy =
    typeof rawNotInterestedBy === 'string' && rawNotInterestedBy.trim()
      ? rawNotInterestedBy.trim().slice(0, 120)
      : null;
  const captureChannel = sanitizeCaptureChannel(
    lead.captureChannel ?? lead.capture_channel ?? qualification?.captureChannel
  );
  const rawGcalEventId =
    lead.googleCalendarEventId ??
    lead.google_calendar_event_id ??
    qualification?.googleCalendarEventId ??
    null;
  const googleCalendarEventId =
    typeof rawGcalEventId === 'string' && rawGcalEventId.trim()
      ? rawGcalEventId.trim().slice(0, 160)
      : null;
  const rawSelectedGifts = Array.isArray(lead.selectedGifts)
    ? lead.selectedGifts
    : Array.isArray(lead.selected_gifts)
      ? lead.selected_gifts
      : Array.isArray(qualification?.selectedGifts)
        ? qualification.selectedGifts
        : null;
  const sanitizedSelectedGifts = rawSelectedGifts ? sanitizeSelectedGifts(rawSelectedGifts) : [];
  const selectedGifts = sanitizedSelectedGifts.length > 0 ? sanitizedSelectedGifts : null;
  let normalizedQualification =
    selectedGifts && (!qualification || !Array.isArray(qualification.selectedGifts))
      ? { ...(qualification || {}), selectedGifts }
      : qualification;
  if (
    (notInterestedReason && !normalizedQualification?.notInterestedReason) ||
    (notInterestedAt && !normalizedQualification?.notInterestedAt) ||
    (notInterestedBy && !normalizedQualification?.notInterestedBy)
  ) {
    normalizedQualification = {
      ...(normalizedQualification || {}),
      ...(notInterestedReason ? { notInterestedReason } : {}),
      ...(notInterestedAt ? { notInterestedAt } : {}),
      ...(notInterestedBy ? { notInterestedBy } : {}),
    };
  }
  if (
    (hasDemo || hasOrder) &&
    normalizedQualification &&
    typeof normalizedQualification === 'object' &&
    Object.prototype.hasOwnProperty.call(normalizedQualification, 'priorityLevel')
  ) {
    normalizedQualification = { ...normalizedQualification };
    delete normalizedQualification.priorityLevel;
  }

  return {
    ...lead,
    called,
    calledAt,
    callOutcome,
    calledBy,
    scheduledAt,
    category,
    selectedGifts,
    qualification: normalizedQualification,
    promoCodeInvalidated,
    promoCodeInvalidatedAt,
    sellerLocked,
    sellerConfirmedAt,
    sellerConfirmedBy,
    referralCode,
    referrerId,
    referrerName,
    leaderAccountId,
    ownerVendedorAccountId,
    leadSourceType,
    eventId,
    eventName,
    appointmentDate,
    appointmentSlot,
    appointmentTime,
    scheduledInHot,
    hasDemo,
    hasOrder,
    orderVerificationStatus,
    orderVerifiedAt,
    orderVerifiedBy,
    reposoReason,
    reposoHistory,
    priorityLevel,
    telemarketingRating,
    telemarketingRatedBy,
    telemarketingRatedAt,
    telemarketingNote,
    telemarketingNoteBy,
    telemarketingNoteAt,
    notInterestedReason,
    notInterestedAt,
    notInterestedBy,
    captureChannel,
    googleCalendarEventId,
  };
}

const US_CREDIT_ESTABLISHED_LABELS = {
  yes: 'Sí, crédito establecido en EE. UU.',
  building: 'En proceso de construir crédito',
  no: 'Sin historial de crédito en EE. UU.',
};

function isLeadInNullState(lead) {
  if (!lead || typeof lead !== 'object') return false;
  return Boolean(
    (!lead.callOutcome || lead.callOutcome === 'pending') &&
      (!lead.category || lead.category === 'none') &&
      !lead.hasDemo &&
      !lead.hasOrder &&
      !lead.appointmentDate
  );
}

function verifySha256StoredHash(plain, storedHash) {
  if (typeof plain !== 'string' || typeof storedHash !== 'string' || !storedHash.startsWith('sha256$')) {
    return false;
  }
  const parts = storedHash.split('$');
  if (parts.length !== 3) return false;
  const [, salt, expectedHex] = parts;
  if (!salt || !expectedHex) return false;
  const actualHex = crypto.createHash('sha256').update(`${salt}:${plain}`, 'utf8').digest('hex');
  try {
    const actualBuf = Buffer.from(actualHex, 'hex');
    const expectedBuf = Buffer.from(expectedHex, 'hex');
    if (actualBuf.length !== expectedBuf.length || actualBuf.length === 0) return false;
    return crypto.timingSafeEqual(actualBuf, expectedBuf);
  } catch {
    return false;
  }
}

async function verifyStoredSecret(plain, storedHash, legacySalt = null) {
  if (typeof plain !== 'string' || !storedHash || typeof storedHash !== 'string') return false;
  if (storedHash.startsWith('scrypt$')) {
    const parts = storedHash.split('$');
    if (parts.length !== 3) return false;
    return verifySecretConstantTime(plain, parts[1], parts[2]);
  }
  if (storedHash.startsWith('sha256$')) {
    return verifySha256StoredHash(plain, storedHash);
  }
  if (storedHash.startsWith('$2') && USE_SUPABASE) {
    try {
      const verified = await supabaseRpc('dsb_verify_secret_hash', {
        p_plain: plain,
        p_stored_hash: storedHash,
      });
      return Boolean(verified);
    } catch {
      return false;
    }
  }
  if (legacySalt) {
    return verifySecretConstantTime(plain, legacySalt, storedHash);
  }
  return false;
}

const OVERLAY_PATH = process.env.TEST_OVERLAY_PATH
  ? path.resolve(process.env.TEST_OVERLAY_PATH)
  : path.join(DATA_DIR, 'supabase-overlay.json');
const LEGACY_ACCOUNT_META_PREFIX = 'meta_v1:';

function logServerError(context, err) {
  if (IS_TESTING) return;
  const parts = [`[API ERROR] ${context}`];
  if (err?.status) parts.push(`status=${err.status}`);
  if (err?.code) parts.push(`code=${err.code}`);
  if (err?.message) parts.push(`msg=${String(err.message).slice(0, 300)}`);
  console.error(parts.join(' | '));
}

function isUniqueViolationError(err) {
  if (!err) return false;
  const code = String(err.code || '').toUpperCase();
  const msg = String(err.message || '').toLowerCase();
  return (
    code === '23505' ||
    err.status === 409 ||
    msg.includes('duplicate key') ||
    msg.includes('unique constraint')
  );
}

function isNotNullColumnError(err, columnName) {
  if (!err) return false;
  const code = String(err.code || '').toUpperCase();
  const msg = `${err.message || ''} ${err.details || ''}`.toLowerCase();
  if (code !== '23502' && !msg.includes('not-null constraint')) return false;
  return !columnName || msg.includes(String(columnName).toLowerCase());
}

function encodeAccountLegacyMeta(account) {
  if (!account || typeof account !== 'object') return null;
  const payload = {
    d: typeof account.displayName === 'string' ? account.displayName.slice(0, 100) : '',
    t: typeof account.tag === 'string' ? account.tag.slice(0, 32) : '',
    a: account.active !== false,
    v:
      Number.isInteger(Number(account.tokenVersion)) && Number(account.tokenVersion) >= 1
        ? Math.round(Number(account.tokenVersion))
        : 1,
    c: typeof account.createdAt === 'string' && account.createdAt ? account.createdAt : undefined,
    l: typeof account.leaderAccountId === 'string' && account.leaderAccountId ? account.leaderAccountId : undefined,
    ...(account.avatarUrl !== undefined
      ? {
          av:
            typeof account.avatarUrl === 'string' && account.avatarUrl.trim()
              ? account.avatarUrl.trim()
              : null,
        }
      : {}),
    ...(typeof account.passwordVaultEnc === 'string' &&
    account.passwordVaultEnc.trim().startsWith(VAULT_ENC_PREFIX)
      ? { pv: account.passwordVaultEnc.trim() }
      : {}),
  };
  return `${LEGACY_ACCOUNT_META_PREFIX}${JSON.stringify(payload)}`;
}

function decodeAccountLegacyMeta(raw) {
  if (typeof raw !== 'string' || !raw.startsWith(LEGACY_ACCOUNT_META_PREFIX)) return null;
  try {
    const parsed = JSON.parse(raw.slice(LEGACY_ACCOUNT_META_PREFIX.length));
    if (!parsed || typeof parsed !== 'object') return null;
    return {
      displayName: typeof parsed.d === 'string' && parsed.d.trim() ? parsed.d.trim() : undefined,
      tag: typeof parsed.t === 'string' && parsed.t.trim() ? parsed.t.trim() : undefined,
      active: typeof parsed.a === 'boolean' ? parsed.a : undefined,
      tokenVersion:
        Number.isInteger(Number(parsed.v)) && Number(parsed.v) >= 1
          ? Math.round(Number(parsed.v))
          : undefined,
      createdAt: typeof parsed.c === 'string' && parsed.c ? parsed.c : undefined,
      ...(typeof parsed.l === 'string' && parsed.l.trim()
        ? { leaderAccountId: parsed.l.trim() }
        : {}),
      ...(parsed.av === null
        ? { avatarUrl: null }
        : typeof parsed.av === 'string' && parsed.av.trim()
          ? { avatarUrl: parsed.av.trim() }
          : {}),
      ...(typeof parsed.pv === 'string' && parsed.pv.trim().startsWith(VAULT_ENC_PREFIX)
        ? { passwordVaultEnc: parsed.pv.trim() }
        : {}),
    };
  } catch {
    return null;
  }
}

function mapAuthAccountRow(row) {
  if (!row || typeof row !== 'object') return null;
  const legacyMeta = decodeAccountLegacyMeta(row.pre_auth_token);
  const rawId = typeof row.id === 'string' ? row.id.trim() : '';
  const isLegacyCallerId = rawId.toLowerCase() === 'caller';
  const lookupId = isLegacyCallerId ? 'telemarketing' : rawId;
  const memMeta =
    memoryAccountMeta.get(lookupId) ||
    (rawId && rawId !== lookupId ? memoryAccountMeta.get(rawId) : null) ||
    null;

  const rawAvatar =
    row.avatar_url !== undefined
      ? row.avatar_url
      : row.avatarUrl !== undefined
        ? row.avatarUrl
        : memMeta?.avatarUrl !== undefined
          ? memMeta.avatarUrl
          : legacyMeta?.avatarUrl !== undefined
            ? legacyMeta.avatarUrl
            : memoryAccountAvatars.get(lookupId) ??
              (rawId ? memoryAccountAvatars.get(rawId) : null) ??
              null;

  const resolvedDisplayName =
    (typeof row.display_name === 'string' && row.display_name.trim()) ||
    (typeof row.displayName === 'string' && row.displayName.trim()) ||
    memMeta?.displayName ||
    legacyMeta?.displayName ||
    '';

  const resolvedTag =
    (typeof row.tag === 'string' && row.tag.trim()) ||
    memMeta?.tag ||
    legacyMeta?.tag ||
    '';

  const resolvedActive =
    typeof row.active === 'boolean'
      ? row.active
      : typeof memMeta?.active === 'boolean'
        ? memMeta.active
        : typeof legacyMeta?.active === 'boolean'
          ? legacyMeta.active
          : true;

  const resolvedTokenVersion =
    row.token_version !== undefined && row.token_version !== null
      ? row.token_version
      : memMeta?.tokenVersion ?? legacyMeta?.tokenVersion ?? 1;

  const resolvedCreatedAt =
    row.created_at || memMeta?.createdAt || legacyMeta?.createdAt || row.updated_at;

  const resolvedLeaderAccountId =
    row.leader_account_id !== undefined
      ? row.leader_account_id
      : row.leaderAccountId !== undefined
        ? row.leaderAccountId
        : memMeta?.leaderAccountId !== undefined
          ? memMeta.leaderAccountId
          : legacyMeta?.leaderAccountId ?? null;

  const resolvedPasswordVaultEnc =
    (typeof row.password_vault_enc === 'string' && row.password_vault_enc.trim().startsWith(VAULT_ENC_PREFIX)
      ? row.password_vault_enc.trim()
      : null) ||
    (typeof row.passwordVaultEnc === 'string' && row.passwordVaultEnc.trim().startsWith(VAULT_ENC_PREFIX)
      ? row.passwordVaultEnc.trim()
      : null) ||
    (typeof memMeta?.passwordVaultEnc === 'string' && memMeta.passwordVaultEnc.trim().startsWith(VAULT_ENC_PREFIX)
      ? memMeta.passwordVaultEnc.trim()
      : null) ||
    (typeof legacyMeta?.passwordVaultEnc === 'string' && legacyMeta.passwordVaultEnc.trim().startsWith(VAULT_ENC_PREFIX)
      ? legacyMeta.passwordVaultEnc.trim()
      : null) ||
    null;

  const normalized = normalizeAccountRecord({
    id: row.id,
    username: row.username,
    displayName: resolvedDisplayName,
    role: row.role || 'admin',
    tag: resolvedTag,
    avatarUrl: rawAvatar,
    leaderAccountId: resolvedLeaderAccountId,
    active: resolvedActive,
    passwordSalt: null,
    passwordHash: row.password_hash || '',
    passwordVaultEnc: resolvedPasswordVaultEnc,
    pinSalt: null,
    pinHash: row.pin_hash || null,
    ...(Array.isArray(row.security_questions) ? { securityQuestions: row.security_questions } : {}),
    tokenVersion: resolvedTokenVersion,
    createdAt: resolvedCreatedAt,
    updatedAt: row.updated_at || resolvedCreatedAt,
  });

  if (normalized && rawId && normalized.id !== rawId) {
    memoryAccountDbIds.set(normalized.id, rawId);
  }
  return normalized;
}

let dsbAuthUsesStarSelect = false;
const autoPromotedSupabaseAccountIds = new Set();

async function fetchAllAuthAccounts() {
  if (USE_SUPABASE) {
    if (!IS_TESTING && cachedSupabaseAccounts && Date.now() < cachedSupabaseAccountsExpiresAt) {
      return cachedSupabaseAccounts;
    }
    try {
      let rows;
      if (dsbAuthUsesStarSelect) {
        rows = await supabaseRest('dsb_auth?select=*');
      } else {
        try {
          rows = await supabaseRest(
            'dsb_auth?select=id,username,display_name,role,tag,avatar_url,leader_account_id,active,password_hash,password_vault_enc,pre_auth_token,pin_hash,security_questions,token_version,created_at,updated_at&order=created_at.asc'
          );
        } catch (err) {
          if (!isMissingColumnError(err)) throw err;
          dsbAuthUsesStarSelect = true;
          rows = await supabaseRest('dsb_auth?select=*');
        }
      }
      if (Array.isArray(rows) && rows.length > 0) {
        // Safe, idempotent, zero-data-loss fire-and-forget promotion ONLY for AdminCiprian & KevinyKaren
        for (const row of rows) {
          if (
            row &&
            typeof row.id === 'string' &&
            row.id.trim() &&
            shouldAutoPromoteToLider(
              row.username,
              normalizeUserRole(row.role || 'admin'),
              row.id
            ) &&
            !autoPromotedSupabaseAccountIds.has(row.id)
          ) {
            const targetRowId = row.id;
            autoPromotedSupabaseAccountIds.add(targetRowId);
            supabaseRest(`dsb_auth?id=eq.${encodeURIComponent(targetRowId)}`, {
              method: 'PATCH',
              headers: { Prefer: 'return=minimal' },
              body: JSON.stringify({ role: 'lider' }),
            }).catch(() => {
              autoPromotedSupabaseAccountIds.delete(targetRowId);
            });
          }
        }
        const mapped = rows.map(mapAuthAccountRow).filter(Boolean);
        const roleRank = (r) => (r === 'ai_manager' ? 0 : r === 'lider' ? 1 : r === 'admin' ? 2 : 3);
        mapped.sort((a, b) => {
          const diff = roleRank(a.role) - roleRank(b.role);
          if (diff !== 0) return diff;
          return String(a.createdAt || '').localeCompare(String(b.createdAt || ''));
        });
        if (!IS_TESTING) {
          cachedSupabaseAccounts = mapped;
          cachedSupabaseAccountsExpiresAt = Date.now() + SUPABASE_READ_CACHE_TTL_MS;
        }
        return mapped;
      }
    } catch (err) {
      logServerError('fetchAllAuthAccounts', err);
      // Fallback to local auth store if Supabase auth table is unreachable
    }
  }
  return getUsersList(ensureAuthStore());
}

async function findAuthAccountByUsername(username) {
  if (!username || typeof username !== 'string') return null;
  const clean = username.trim().toLowerCase();
  if (!clean || clean === 'admincripian') return null;
  const collapsed = clean.replace(/\s+/g, '');
  const accounts = await fetchAllAuthAccounts();
  const exact = accounts.find((a) => a.username.toLowerCase() === clean);
  if (exact) return exact;
  return (
    accounts.find(
      (a) =>
        a.role === 'ai_manager' &&
        a.username.toLowerCase().replace(/\s+/g, '') === collapsed
    ) || null
  );
}

async function findAuthAccountById(id) {
  if (!id || typeof id !== 'string') return null;
  const clean = id.trim();
  if (!clean) return null;
  const accounts = await fetchAllAuthAccounts();
  return accounts.find((a) => a.id === clean) || null;
}

function getAuthorizedLeaderCreatorIds(store) {
  const controls = sanitizeProcessControls(
    store?.settings?.processControls,
    DEFAULT_PROCESS_CONTROLS
  );
  return controls.authorizedLeaderCreatorIds || [];
}

function getAuthorizedCrossDistribuidorTransferIds(store) {
  const controls = sanitizeProcessControls(
    store?.settings?.processControls,
    DEFAULT_PROCESS_CONTROLS
  );
  return controls.authorizedCrossDistribuidorTransferIds || [];
}

const RAPID_LEAD_BYPASS_ALERT_CODES = new Set(['same_device_multi_lead', 'velocity_ip_burst']);
const DEFAULT_RAPID_LEAD_BYPASS_RE = /(?:^|[^a-z0-9])(kevin|karen)(?:$|[^a-z0-9])/;

function normalizeRapidLeadBypassMatchToken(value) {
  if (typeof value !== 'string') return '';
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

function isDefaultRapidLeadBypassVendedorAccount(account) {
  if (!account || typeof account !== 'object' || account.role !== 'vendedor') {
    return false;
  }
  const fields = [account.username, account.displayName, account.tag];
  for (const field of fields) {
    const norm = normalizeRapidLeadBypassMatchToken(field);
    if (!norm) continue;
    if (
      DEFAULT_RAPID_LEAD_BYPASS_RE.test(norm) ||
      norm.includes('kevin') ||
      norm.includes('karen')
    ) {
      return true;
    }
  }
  return false;
}

function isVendedorRapidLeadBypassEnabled(account, processControls = DEFAULT_PROCESS_CONTROLS) {
  if (!account || typeof account !== 'object' || account.role !== 'vendedor') {
    return false;
  }
  const disabledIds = Array.isArray(processControls?.rapidLeadBypassDisabledAccountIds)
    ? processControls.rapidLeadBypassDisabledAccountIds
    : [];
  const enabledIds = Array.isArray(processControls?.rapidLeadBypassAccountIds)
    ? processControls.rapidLeadBypassAccountIds
    : [];
  if (account.id && disabledIds.includes(account.id)) {
    return false;
  }
  if (account.id && enabledIds.includes(account.id)) {
    return true;
  }
  return isDefaultRapidLeadBypassVendedorAccount(account);
}

function resolveRapidLeadBypassVendedor({
  session = null,
  matchedVendedor = null,
  resolvedOwnerVendedorAccountId = null,
  accounts = [],
  processControls = DEFAULT_PROCESS_CONTROLS,
} = {}) {
  const accList = Array.isArray(accounts) ? accounts : [];
  const findById = (id) =>
    typeof id === 'string' && id.trim() ? accList.find((a) => a && a.id === id.trim()) || null : null;

  if (session && session.role === 'vendedor' && session.userId) {
    const sessionAcc = findById(session.userId) || {
      id: session.userId,
      role: 'vendedor',
      username: session.user || session.username || '',
      displayName: session.displayName || '',
      tag: session.tag || '',
    };
    if (isVendedorRapidLeadBypassEnabled(sessionAcc, processControls)) {
      return sessionAcc;
    }
  }
  if (matchedVendedor && isVendedorRapidLeadBypassEnabled(matchedVendedor, processControls)) {
    return matchedVendedor;
  }
  if (resolvedOwnerVendedorAccountId) {
    const ownerAcc = findById(resolvedOwnerVendedorAccountId);
    if (ownerAcc && isVendedorRapidLeadBypassEnabled(ownerAcc, processControls)) {
      return ownerAcc;
    }
  }
  return null;
}

function sanitizeAccountForClient(
  account,
  referrers = [],
  allAccounts = [],
  authorizedLeaderCreatorIds = [],
  authorizedCrossDistribuidorTransferIds = [],
  lookupIndex = null,
  options = null
) {
  let linkedRef = null;
  if (lookupIndex) {
    linkedRef =
      (account.id && lookupIndex.nonEmbajadorRefByAccountId.get(account.id)) ||
      (account.tag && lookupIndex.nonEmbajadorRefByRawCode.get(account.tag)) ||
      null;
  } else if (Array.isArray(referrers)) {
    linkedRef =
      referrers.find(
        (r) =>
          r.partnerType !== 'embajador' &&
          (r.accountId === account.id || r.code === account.tag)
      ) || null;
  }
  const effectiveLeaderId =
    account.role === 'vendedor'
      ? getEffectiveAccountLeaderId(account, allAccounts, lookupIndex)
      : account.role === 'telemarketing' || account.role === 'admin'
        ? account.leaderAccountId ?? null
        : null;
  const leaderAcc = effectiveLeaderId
    ? lookupIndex
      ? lookupIndex.accountsById.get(effectiveLeaderId) || null
      : Array.isArray(allAccounts)
        ? allAccounts.find((a) => a && a.id === effectiveLeaderId) || null
        : null
    : null;
  const canCreateLeaders = Boolean(
    account.role === 'lider' &&
      Array.isArray(authorizedLeaderCreatorIds) &&
      authorizedLeaderCreatorIds.includes(account.id)
  );
  const canTransferBetweenDistribuidores = Boolean(
    account.role === 'lider' &&
      Array.isArray(authorizedCrossDistribuidorTransferIds) &&
      authorizedCrossDistribuidorTransferIds.includes(account.id)
  );
  const includeAiManagerFields = Boolean(options && options.includeAiManagerFields === true);
  return {
    id: account.id,
    username: account.username,
    displayName: account.displayName,
    role: account.role,
    tag: account.tag,
    avatarUrl: account.avatarUrl ?? linkedRef?.avatarUrl ?? null,
    leaderAccountId: effectiveLeaderId,
    leaderName: leaderAcc ? leaderAcc.displayName || leaderAcc.username : null,
    active: Boolean(account.active),
    hasPin: Boolean(account.pinHash),
    canCreateLeaders,
    canTransferBetweenDistribuidores,
    ...(includeAiManagerFields
      ? {
          rapidLeadAlertBypass: isVendedorRapidLeadBypassEnabled(
            account,
            options.processControls || DEFAULT_PROCESS_CONTROLS
          ),
        }
      : {}),
    tokenVersion: account.tokenVersion || 1,
    referrerId: linkedRef ? linkedRef.id : null,
    createdAt: account.createdAt,
    updatedAt: account.updatedAt,
  };
}

const DSB_AUTH_META_COLUMNS = [
  'display_name',
  'tag',
  'avatar_url',
  'active',
  'token_version',
  'created_at',
  'leader_account_id',
  'password_vault_enc',
];

function dsbAuthNeedsLegacyMetaFallback(strippedCols = []) {
  const known = knownMissingColumnsByTable.get('dsb_auth');
  if (known && DSB_AUTH_META_COLUMNS.some((c) => known.has(c))) return true;
  return strippedCols.some((c) => DSB_AUTH_META_COLUMNS.includes(c));
}

function cacheAccountMetadata(account) {
  memoryAccountAvatars.set(account.id, account.avatarUrl ?? null);
  memoryAccountMeta.set(account.id, {
    displayName: account.displayName,
    tag: account.tag,
    avatarUrl: account.avatarUrl ?? null,
    leaderAccountId: account.leaderAccountId ?? null,
    active: Boolean(account.active),
    tokenVersion: account.tokenVersion || 1,
    createdAt: account.createdAt,
    ...(typeof account.passwordVaultEnc === 'string' &&
    account.passwordVaultEnc.startsWith(VAULT_ENC_PREFIX)
      ? { passwordVaultEnc: account.passwordVaultEnc }
      : {}),
  });
  saveSupabaseOverlay();
}

async function persistNewAuthAccount(account, restExecutor = supabaseRest) {
  if (USE_SUPABASE || restExecutor !== supabaseRest) {
    cacheAccountMetadata(account);
    const dbPasswordHash = account.passwordHash.includes('$')
      ? account.passwordHash
      : account.passwordSalt
        ? `scrypt$${account.passwordSalt}$${account.passwordHash}`
        : account.passwordHash;
    // Empty string '' satisfies legacy dsb_auth schemas where pin_hash is NOT NULL,
    // while normalizeAccountRecord and dsb_verify_secret_hash treat '' identically to null (no PIN).
    const dbPinHash =
      isElevatedAdminRole(account.role) && account.pinHash
        ? account.pinHash.includes('$')
          ? account.pinHash
          : account.pinSalt
            ? `scrypt$${account.pinSalt}$${account.pinHash}`
            : account.pinHash
        : '';

    const payload = {
      id: account.id,
      username: account.username,
      display_name: account.displayName,
      role: account.role,
      tag: account.tag,
      avatar_url: account.avatarUrl ?? null,
      leader_account_id: account.leaderAccountId ?? null,
      active: account.active,
      password_hash: dbPasswordHash,
      password_vault_enc: account.passwordVaultEnc ?? null,
      pin_hash: dbPinHash,
      master_hash: '',
      token_version: account.tokenVersion || 1,
      created_at: account.createdAt,
      updated_at: account.updatedAt,
    };

    const optionalCols = [
      'display_name',
      'tag',
      'avatar_url',
      'leader_account_id',
      'active',
      'password_vault_enc',
      'token_version',
      'created_at',
      'master_hash',
      'pre_auth_token',
    ];
    if (dsbAuthNeedsLegacyMetaFallback()) {
      payload.pre_auth_token = encodeAccountLegacyMeta(account);
    }

    const strippedOnWrite = [];
    await supabaseWriteWithOptionalColumns(
      'dsb_auth',
      'POST',
      { Prefer: 'return=minimal' },
      payload,
      optionalCols,
      restExecutor,
      {
        onStripped: (cols) => strippedOnWrite.push(...cols),
      }
    );

    if (!payload.pre_auth_token && dsbAuthNeedsLegacyMetaFallback(strippedOnWrite)) {
      await supabaseWriteWithOptionalColumns(
        `dsb_auth?id=eq.${encodeURIComponent(account.id)}`,
        'PATCH',
        { Prefer: 'return=minimal' },
        { pre_auth_token: encodeAccountLegacyMeta(account) },
        ['pre_auth_token'],
        restExecutor
      ).catch(() => {});
    }
    return;
  }

  const auth = ensureAuthStore();
  const users = getUsersList(auth);
  users.push(account);
  auth.users = users;
  auth.updatedAt = account.updatedAt;
  writeAuthStore(auth);
}

async function persistUpdatedAuthAccount(account, restExecutor = supabaseRest) {
  if (USE_SUPABASE || restExecutor !== supabaseRest) {
    cacheAccountMetadata(account);
    const dbId = memoryAccountDbIds.get(account.id) || account.id;
    const dbPasswordHash = account.passwordHash.includes('$')
      ? account.passwordHash
      : account.passwordSalt
        ? `scrypt$${account.passwordSalt}$${account.passwordHash}`
        : account.passwordHash;
    const dbPinHash =
      isElevatedAdminRole(account.role) && account.pinHash
        ? account.pinHash.includes('$')
          ? account.pinHash
          : account.pinSalt
            ? `scrypt$${account.pinSalt}$${account.pinHash}`
            : account.pinHash
        : '';

    const payload = {
      username: account.username,
      display_name: account.displayName,
      role: account.role,
      tag: account.tag,
      avatar_url: account.avatarUrl ?? null,
      leader_account_id: account.leaderAccountId ?? null,
      active: account.active,
      password_hash: dbPasswordHash,
      password_vault_enc: account.passwordVaultEnc ?? null,
      pin_hash: dbPinHash,
      token_version: account.tokenVersion || 1,
      updated_at: account.updatedAt,
    };

    const optionalCols = [
      'display_name',
      'tag',
      'avatar_url',
      'leader_account_id',
      'active',
      'password_vault_enc',
      'token_version',
      'pre_auth_token',
    ];
    if (dsbAuthNeedsLegacyMetaFallback()) {
      payload.pre_auth_token = encodeAccountLegacyMeta(account);
    }

    const strippedOnWrite = [];
    await supabaseWriteWithOptionalColumns(
      `dsb_auth?id=eq.${encodeURIComponent(dbId)}`,
      'PATCH',
      { Prefer: 'return=minimal' },
      payload,
      optionalCols,
      restExecutor,
      {
        onStripped: (cols) => strippedOnWrite.push(...cols),
      }
    );

    if (!payload.pre_auth_token && dsbAuthNeedsLegacyMetaFallback(strippedOnWrite)) {
      await supabaseWriteWithOptionalColumns(
        `dsb_auth?id=eq.${encodeURIComponent(dbId)}`,
        'PATCH',
        { Prefer: 'return=minimal' },
        { pre_auth_token: encodeAccountLegacyMeta(account) },
        ['pre_auth_token'],
        restExecutor
      ).catch(() => {});
    }
    return;
  }

  const auth = ensureAuthStore();
  const users = getUsersList(auth);
  const idx = users.findIndex((u) => u.id === account.id);
  if (idx !== -1) {
    users[idx] = account;
  } else {
    users.push(account);
  }
  auth.users = users;
  if (isOrgLeaderRole(account.role) && account.id === 'default') {
    auth.username = account.username;
    auth.role = account.role;
    auth.passwordSalt = account.passwordSalt;
    auth.passwordHash = account.passwordHash;
    auth.pinSalt = account.pinSalt;
    auth.pinHash = account.pinHash;
  }
  auth.updatedAt = account.updatedAt;
  writeAuthStore(auth);
}

async function persistDeletedAuthAccount(accountId, restExecutor = supabaseRest) {
  if (USE_SUPABASE || restExecutor !== supabaseRest) {
    const dbId = memoryAccountDbIds.get(accountId) || accountId;
    await restExecutor(`dsb_auth?id=eq.${encodeURIComponent(dbId)}`, { method: 'DELETE' });
    memoryAccountDbIds.delete(accountId);
    memoryAccountMeta.delete(accountId);
    memoryAccountAvatars.delete(accountId);
    saveSupabaseOverlay();
    return;
  }
  const auth = ensureAuthStore();
  auth.users = getUsersList(auth).filter((u) => u.id !== accountId);
  auth.updatedAt = new Date().toISOString();
  writeAuthStore(auth);
}

function verifyLocalAdminPassword(candidate) {
  if (typeof candidate !== 'string' || !candidate) return false;
  const auth = ensureAuthStore();
  const users = getUsersList(auth);
  const admins = users.filter((u) => isOrgLeaderRole(u.role) && u.active !== false);
  for (const admin of admins) {
    if (admin.passwordHash?.startsWith('scrypt$')) {
      const parts = admin.passwordHash.split('$');
      if (parts.length === 3 && verifySecretConstantTime(candidate, parts[1], parts[2])) return true;
    } else if (admin.passwordSalt && admin.passwordHash) {
      if (verifySecretConstantTime(candidate, admin.passwordSalt, admin.passwordHash)) return true;
    }
  }
  return false;
}

async function verifyAdminPassword(candidate) {
  if (typeof candidate !== 'string' || !candidate) return false;
  if (!IS_TESTING && USE_SUPABASE) {
    const accounts = await fetchAllAuthAccounts();
    const admins = accounts.filter(
      (a) => (isOrgLeaderRole(a.role) || a.role === 'ai_manager') && a.active !== false
    );
    for (const admin of admins) {
      if (await verifyStoredSecret(candidate, admin.passwordHash, admin.passwordSalt)) {
        return true;
      }
    }
    try {
      const verified = await supabaseRpc('dsb_verify_admin_password', { p_password: candidate });
      if (typeof verified === 'boolean') return verified;
    } catch {
      // Fall through to local check
    }
  }

  return verifyLocalAdminPassword(candidate);
}

function sanitizeGiftProbability(value, fallback = DEFAULT_GIFT_PROBABILITY) {
  if (
    value === undefined ||
    value === null ||
    typeof value === 'boolean' ||
    typeof value === 'object'
  ) {
    return fallback;
  }
  if (typeof value === 'string' && value.trim() === '') {
    return fallback;
  }
  const num = typeof value === 'number' ? value : Number(String(value).trim());
  if (!Number.isFinite(num)) {
    return fallback;
  }
  const clamped = Math.max(0, num);
  const scaled = clamped * 100;
  const rounded = Number.isFinite(scaled) ? Math.round(scaled) / 100 : clamped;
  return rounded === 0 ? 0 : rounded;
}

function normalizeGiftRecord(gift, fallbackProbability = DEFAULT_GIFT_PROBABILITY) {
  if (!gift || typeof gift !== 'object') return gift;
  const imgCheck = sanitizeGiftImageUrl(gift.customImageUrl);
  const accentColor =
    typeof gift.accentColor === 'string' && HEX_COLOR_RE.test(gift.accentColor.trim())
      ? gift.accentColor.trim()
      : '#C88A2B';
  return {
    ...gift,
    customImageUrl: imgCheck.ok ? imgCheck.value : undefined,
    accentColor,
    probability: sanitizeGiftProbability(gift.probability, fallbackProbability),
  };
}

function pickWeightedGift(gifts) {
  if (!Array.isArray(gifts) || gifts.length === 0) return null;
  const weights = gifts.map((g) => sanitizeGiftProbability(g?.probability, DEFAULT_GIFT_PROBABILITY));
  const totalWeight = weights.reduce((sum, w) => sum + w, 0);
  if (!Number.isFinite(totalWeight) || totalWeight <= 0) {
    return gifts[crypto.randomInt(gifts.length)];
  }
  const hi = crypto.randomBytes(4).readUInt32BE(0) >>> 11;
  const lo = crypto.randomBytes(4).readUInt32BE(0);
  const unit = (hi * 0x100000000 + lo) / 0x20000000000000;
  const target = unit * totalWeight;
  let cumulative = 0;
  for (let i = 0; i < gifts.length; i += 1) {
    const w = weights[i];
    if (w <= 0) continue;
    cumulative += w;
    if (target < cumulative) {
      return gifts[i];
    }
  }
  for (let i = gifts.length - 1; i >= 0; i -= 1) {
    if (weights[i] > 0) return gifts[i];
  }
  return gifts[0];
}

// Short-TTL in-memory read cache (Supabase production only; invalidated on EVERY mutation)
// Eliminates redundant per-request Supabase round-trips and concurrent poll storms
const SUPABASE_READ_CACHE_TTL_MS = 3000;
let cachedSupabaseStore = null;
let cachedSupabaseStoreExpiresAt = 0;
let cachedSupabaseAccounts = null;
let cachedSupabaseAccountsExpiresAt = 0;

function invalidateSupabaseReadCache() {
  cachedSupabaseStore = null;
  cachedSupabaseStoreExpiresAt = 0;
  cachedSupabaseAccounts = null;
  cachedSupabaseAccountsExpiresAt = 0;
}

let storeMutationQueue = Promise.resolve();
function withStoreMutationLock(fn) {
  const run = storeMutationQueue.then(async () => {
    invalidateSupabaseReadCache();
    return fn();
  });
  storeMutationQueue = run.catch(() => {});
  return run;
}

function primeSupabaseStoreCache(store) {
  if (!USE_SUPABASE || IS_TESTING || !store) return;
  cachedSupabaseStore = store;
  cachedSupabaseStoreExpiresAt = Date.now() + SUPABASE_READ_CACHE_TTL_MS;
}

function applyPostMutationLogsToStore(store, { alerts = [], activities = [] } = {}) {
  if (!store || typeof store !== 'object') return store;
  const validAlerts = (Array.isArray(alerts) ? alerts : []).filter(Boolean);
  if (validAlerts.length > 0) {
    const existing = Array.isArray(store.securityAlerts) ? store.securityAlerts : [];
    const existingIds = new Set(existing.map((a) => a && a.id).filter(Boolean));
    const fresh = validAlerts.filter((a) => a && a.id && !existingIds.has(a.id));
    if (fresh.length > 0) {
      store.securityAlerts = [...fresh, ...existing].slice(0, MAX_SECURITY_ALERTS);
    }
  }
  const validActs = (Array.isArray(activities) ? activities : []).filter(Boolean);
  if (validActs.length > 0) {
    const existing = Array.isArray(store.activityLogs) ? store.activityLogs : [];
    const existingIds = new Set(existing.map((a) => a && a.id).filter(Boolean));
    const fresh = validActs.filter((a) => a && a.id && !existingIds.has(a.id));
    if (fresh.length > 0) {
      store.activityLogs = [...fresh, ...existing].slice(0, MAX_ACTIVITY_LOGS);
    }
  }
  return store;
}

function readDefaultStore() {
  if (fs.existsSync(DEFAULT_STORE_PATH)) {
    try {
      const raw = fs.readFileSync(DEFAULT_STORE_PATH, 'utf8');
      const parsed = JSON.parse(raw);
      return {
        ...parsed,
        settings: {
          ...BUNDLED_DEFAULT_STORE.settings,
          ...(parsed.settings || {}),
          randomizeGifts:
            typeof parsed.settings?.randomizeGifts === 'boolean' ? parsed.settings.randomizeGifts : true,
          referralPrizeRule: sanitizeReferralPrizeRule(
            parsed.settings?.referralPrizeRule,
            DEFAULT_REFERRAL_PRIZE_RULE
          ),
          processControls: sanitizeProcessControls(
            parsed.settings?.processControls,
            DEFAULT_PROCESS_CONTROLS
          ),
        },
        gifts: Array.isArray(parsed.gifts)
          ? parsed.gifts.map((g) => normalizeGiftRecord(g, DEFAULT_GIFT_PROBABILITY))
          : BUNDLED_DEFAULT_STORE.gifts,
        leads: Array.isArray(parsed.leads) ? parsed.leads.map(normalizeLeadRecord) : [],
        events: Array.isArray(parsed.events)
          ? parsed.events.map(normalizeEventRecord).filter(Boolean)
          : [],
        qrHistory: Array.isArray(parsed.qrHistory) ? parsed.qrHistory : [],
        referrers: Array.isArray(parsed.referrers)
          ? parsed.referrers.map(normalizeReferrerRecord).filter(Boolean)
          : [],
        visitLog: Array.isArray(parsed.visitLog)
          ? parsed.visitLog.map(normalizeVisitEvent).filter(Boolean)
          : [],
        securityAlerts: Array.isArray(parsed.securityAlerts)
          ? parsed.securityAlerts
              .map(normalizeSecurityAlertRecord)
              .filter(Boolean)
              .slice(0, MAX_SECURITY_ALERTS)
          : [],
        activityLogs: Array.isArray(parsed.activityLogs)
          ? parsed.activityLogs
              .map(normalizeActivityLogRecord)
              .filter(Boolean)
              .slice(0, MAX_ACTIVITY_LOGS)
          : [],
      };
    } catch {
      // Fallback to bundled copy
    }
  }
  return JSON.parse(JSON.stringify(BUNDLED_DEFAULT_STORE));
}

function computeExtendedGiftsSeed(store) {
  const currentControls = sanitizeProcessControls(
    store?.settings?.processControls,
    DEFAULT_PROCESS_CONTROLS
  );
  const currentGifts = Array.isArray(store?.gifts) ? store.gifts : [];
  if (currentControls.seededExtendedGiftsV1) {
    return {
      seeded: false,
      missingGifts: [],
      nextGifts: currentGifts,
      nextProcessControls: currentControls,
    };
  }
  const existingIds = new Set(currentGifts.map((g) => g && g.id).filter(Boolean));
  const missingGifts = EXTENDED_GIFTS_V1.filter((gift) => !existingIds.has(gift.id)).map((gift) =>
    normalizeGiftRecord({ ...gift, active: false, probability: 0 }, 0)
  );
  const nextGifts = [...currentGifts, ...missingGifts];
  const nextProcessControls = sanitizeProcessControls(
    { ...currentControls, seededExtendedGiftsV1: true },
    currentControls
  );
  return {
    seeded: true,
    missingGifts,
    nextGifts,
    nextProcessControls,
  };
}

function ensureStore() {
  if (IS_VERCEL) {
    return readDefaultStore();
  }
  if (!fs.existsSync(STORE_PATH)) {
    const initial = readDefaultStore();
    initial.settings = {
      ...initial.settings,
      processControls: sanitizeProcessControls(
        {
          ...(initial.settings?.processControls || DEFAULT_PROCESS_CONTROLS),
          seededExtendedGiftsV1: true,
        },
        DEFAULT_PROCESS_CONTROLS
      ),
    };
    writeJsonFileSafely(STORE_PATH, initial);
    return initial;
  }
  try {
    const raw = fs.readFileSync(STORE_PATH, 'utf8');
    const parsed = JSON.parse(raw);
    const defaults = readDefaultStore();
    const mergedSettings = {
      ...defaults.settings,
      ...(parsed.settings || {}),
      referralPrizeRule: sanitizeReferralPrizeRule(
        parsed.settings?.referralPrizeRule,
        defaults.settings.referralPrizeRule || DEFAULT_REFERRAL_PRIZE_RULE
      ),
      processControls: sanitizeProcessControls(
        parsed.settings?.processControls,
        defaults.settings.processControls || DEFAULT_PROCESS_CONTROLS
      ),
    };
    if (typeof mergedSettings.randomizeGifts !== 'boolean') {
      mergedSettings.randomizeGifts =
        typeof defaults.settings.randomizeGifts === 'boolean' ? defaults.settings.randomizeGifts : true;
    }
    const rawGifts = Array.isArray(parsed.gifts) && parsed.gifts.length > 0 ? parsed.gifts : defaults.gifts;
    const loadedStore = {
      settings: mergedSettings,
      gifts: rawGifts.map((g) => normalizeGiftRecord(g, DEFAULT_GIFT_PROBABILITY)),
      leads: Array.isArray(parsed.leads) ? parsed.leads.map(normalizeLeadRecord) : defaults.leads,
      events: Array.isArray(parsed.events)
        ? parsed.events.map(normalizeEventRecord).filter(Boolean)
        : defaults.events || [],
      qrHistory: Array.isArray(parsed.qrHistory) ? parsed.qrHistory : defaults.qrHistory || [],
      referrers: Array.isArray(parsed.referrers)
        ? parsed.referrers.map(normalizeReferrerRecord).filter(Boolean)
        : defaults.referrers || [],
      visitLog: Array.isArray(parsed.visitLog)
        ? parsed.visitLog.map(normalizeVisitEvent).filter(Boolean)
        : defaults.visitLog || [],
      securityAlerts: Array.isArray(parsed.securityAlerts)
        ? parsed.securityAlerts
            .map(normalizeSecurityAlertRecord)
            .filter(Boolean)
            .slice(0, MAX_SECURITY_ALERTS)
        : defaults.securityAlerts || [],
      activityLogs: Array.isArray(parsed.activityLogs)
        ? parsed.activityLogs
            .map(normalizeActivityLogRecord)
            .filter(Boolean)
            .slice(0, MAX_ACTIVITY_LOGS)
        : defaults.activityLogs || [],
    };
    const seedResult = computeExtendedGiftsSeed(loadedStore);
    if (seedResult.seeded) {
      loadedStore.gifts = seedResult.nextGifts;
      loadedStore.settings = {
        ...loadedStore.settings,
        processControls: seedResult.nextProcessControls,
      };
      writeJsonFileSafely(STORE_PATH, loadedStore);
    }
    return loadedStore;
  } catch {
    const initial = readDefaultStore();
    initial.settings = {
      ...initial.settings,
      processControls: sanitizeProcessControls(
        {
          ...(initial.settings?.processControls || DEFAULT_PROCESS_CONTROLS),
          seededExtendedGiftsV1: true,
        },
        DEFAULT_PROCESS_CONTROLS
      ),
    };
    writeJsonFileSafely(STORE_PATH, initial);
    return initial;
  }
}

function writeStore(store) {
  writeJsonFileSafely(STORE_PATH, store);
}

function generateId(prefix) {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

function generateClaimCode() {
  const num = Math.floor(1000 + Math.random() * 9000);
  return `OTN-${num}`;
}

function isValidQrTargetUrl(rawUrl) {
  if (typeof rawUrl !== 'string') return false;
  const clean = rawUrl.trim();
  if (!clean || clean.length > 2048 || CONTROL_CHARS_RE.test(clean)) return false;
  if (clean.startsWith('/')) {
    return isSafeRelativeAssetPath(clean);
  }
  try {
    const parsed = new URL(clean);
    return (
      (parsed.protocol === 'http:' || parsed.protocol === 'https:') &&
      Boolean(parsed.hostname) &&
      !parsed.username &&
      !parsed.password
    );
  } catch {
    return false;
  }
}

function isMissingTableError(err, tableName) {
  if (!err) return false;
  const msg = String(err.message || '').toLowerCase();
  const code = String(err.code || '').toUpperCase();
  return (
    err.status === 404 ||
    code === '42P01' ||
    code === 'PGRST205' ||
    msg.includes('42p01') ||
    (msg.includes(tableName) &&
      (msg.includes('does not exist') || msg.includes('schema cache') || msg.includes('not found')))
  );
}

function isMissingQrTableError(err) {
  return isMissingTableError(err, 'qr_codes');
}

function isMissingReferrersTableError(err) {
  return isMissingTableError(err, 'referrers');
}

function isMissingReferralVisitsTableError(err) {
  return isMissingTableError(err, 'referral_visits');
}

function isMissingSecurityAlertsTableError(err) {
  return isMissingTableError(err, 'security_alerts');
}

function isMissingActivityLogsTableError(err) {
  return isMissingTableError(err, 'activity_logs');
}

function isMissingEventsTableError(err) {
  return isMissingTableError(err, 'events');
}

let memoryQrFallback = null;
let memoryReferrersFallback = null;
let memoryVisitLogFallback = null;
let memorySecurityAlertsFallback = null;
let securityAlertsTableMissing = false;
let memoryActivityLogsFallback = null;
let activityLogsTableMissing = false;
let memoryEventsFallback = null;
let eventsTableMissing = false;
const memoryGiftUsageTips = new Map();
const memoryGiftProbabilities = new Map();
const memoryLeadPromoStates = new Map();
const memoryLeadWorkflowStates = new Map();
const memoryAccountAvatars = new Map();
const memoryAccountMeta = new Map();
const memoryAccountDbIds = new Map();
const memoryReferrerAvatars = new Map();
const memoryReferrerAccountIds = new Map();
const memoryReferrerMeta = new Map();
const memoryQrAccountIds = new Map();
const memorySettingsFallback = {};
let memoryProcessControls = null;
const memoryAiSecurityQuestions = new Map();
const consumedAiChallengeJtis = new Map();

const AI_SECURITY_QUESTION_TYPE_LABELS = {
  personal: 'Origen / Personal',
  fecha: 'Año / Fecha Clave',
  clave: 'Palabra Secreta',
  codigo: 'Código Personal',
  gusto: 'Gusto Personal',
  custom: 'Pregunta Personalizada',
};

const DEFAULT_AI_SECURITY_QUESTIONS = [
  {
    id: 'sq-mascota',
    type: 'personal',
    typeLabel: 'Origen / Personal',
    prompt: '¿Cómo se llama tu mascota clave?',
    answerHash:
      'scrypt$69783ad91b1c0f8dfe2512c9f3b61d56$0b44a78c68cfd7e65f194230b5da76c6e8cc5c223a4169705c699ab402dbeb8b79d54880854f57009739f7b224ad760b3139c29139895054bcb97a9e78a13d0f',
  },
  {
    id: 'sq-anio',
    type: 'fecha',
    typeLabel: 'Año Clave',
    prompt: '¿Cuál es tu año clave especial?',
    answerHash:
      'scrypt$3a2e59d8ceead55e7fede7f893c693df$063c3e9149b0be8c70432dda5d80e6777b4ddb649e73434253bac08c7e9d1a3b8b3714cf72292801b464bdffa2ce0e6b7f8aa29b08dd5adbd6887be933505230',
  },
  {
    id: 'sq-palabra',
    type: 'clave',
    typeLabel: 'Palabra Secreta',
    prompt: '¿Cuál es tu palabra clave secreta?',
    answerHash:
      'scrypt$4c587e3f4b3d226eef9093e0b9476755$19d1187953d5f407eb28b8697472ce15f1d6b61b582b2dadf02086391e9990a03f833ee5ae271443b92b60afba762146dec974538481cfa86c9e56908b683de5',
  },
  {
    id: 'sq-codigo',
    type: 'codigo',
    typeLabel: 'Código Personal',
    prompt: '¿Cuál es tu código o proyecto clave?',
    answerHash:
      'scrypt$27b82cd35bb7c26c97165dfdd28e2426$599eb1902fe8084d2680cf30e3fec62bb040bc792d8dff1c9fe0e16440fd27ffc3ab0590db48d13788c61f82b4617a096b1998265ef13850df1f82d9d7754552',
  },
  {
    id: 'sq-comida',
    type: 'gusto',
    typeLabel: 'Gusto Personal',
    prompt: '¿Cuál es tu comida favorita?',
    answerHash:
      'scrypt$bae326f87ab318fcc5b63842fed978aa$a29a1bbf84ce3a436616ed30f41778c2b34b5cba8482ade3f64008017926a40987b3aada33c1496138379a53936f632788a02377e41933562f0730fb112cad45',
  },
];

function normalizeSecurityAnswer(raw) {
  return String(raw || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ');
}

function hashSecurityAnswer(plainAnswer) {
  const normalized = normalizeSecurityAnswer(plainAnswer);
  const salt = crypto.randomBytes(16).toString('hex');
  const dk = crypto.scryptSync(normalized, salt, 64).toString('hex');
  return `scrypt$${salt}$${dk}`;
}

function sanitizeStoredSecurityQuestions(raw) {
  if (!Array.isArray(raw)) return null;
  const cleaned = [];
  const seenIds = new Set();
  for (let i = 0; i < raw.length; i += 1) {
    const item = raw[i];
    if (!item || typeof item !== 'object') continue;
    const prompt = typeof item.prompt === 'string' ? item.prompt.trim().slice(0, 180) : '';
    const answerHash = typeof item.answerHash === 'string' ? item.answerHash.trim() : '';
    if (prompt.length < 4 || !answerHash) continue;
    const rawType = typeof item.type === 'string' ? item.type.trim().toLowerCase() : 'custom';
    const type = Object.prototype.hasOwnProperty.call(AI_SECURITY_QUESTION_TYPE_LABELS, rawType)
      ? rawType
      : 'custom';
    const typeLabel =
      typeof item.typeLabel === 'string' && item.typeLabel.trim()
        ? item.typeLabel.trim().slice(0, 48)
        : AI_SECURITY_QUESTION_TYPE_LABELS[type];
    let id =
      typeof item.id === 'string' && item.id.trim()
        ? item.id.trim().slice(0, 64)
        : `sq-${i + 1}`;
    while (seenIds.has(id)) {
      id = `${id}-${i + 1}`;
    }
    seenIds.add(id);
    cleaned.push({ id, type, typeLabel, prompt, answerHash });
  }
  return cleaned.length >= 1 ? cleaned : null;
}

const TEST_ONLY_AI_SECURITY_QUESTIONS = IS_TESTING
  ? [
      { id: 'sq-test-1', type: 'personal', typeLabel: 'Origen / Personal', prompt: 'Pregunta de prueba #1', answerHash: hashSecurityAnswer('resp-uno') },
      { id: 'sq-test-2', type: 'fecha', typeLabel: 'Año Clave', prompt: 'Pregunta de prueba #2', answerHash: hashSecurityAnswer('2099') },
      { id: 'sq-test-3', type: 'clave', typeLabel: 'Palabra Secreta', prompt: 'Pregunta de prueba #3', answerHash: hashSecurityAnswer('clave-tres') },
      { id: 'sq-test-4', type: 'codigo', typeLabel: 'Código Personal', prompt: 'Pregunta de prueba #4', answerHash: hashSecurityAnswer('codigo-cuatro') },
      { id: 'sq-test-5', type: 'gusto', typeLabel: 'Gusto Personal', prompt: 'Pregunta de prueba #5', answerHash: hashSecurityAnswer('gusto-cinco') },
    ]
  : null;

function getSecurityQuestionsForAccount(account) {
  const defaultPool =
    IS_TESTING && TEST_ONLY_AI_SECURITY_QUESTIONS
      ? TEST_ONLY_AI_SECURITY_QUESTIONS
      : DEFAULT_AI_SECURITY_QUESTIONS;
  if (!account) return defaultPool.map((q) => ({ ...q }));
  const fromAccount = sanitizeStoredSecurityQuestions(account.securityQuestions);
  if (fromAccount && fromAccount.length > 0) return fromAccount;
  const fromMemory = sanitizeStoredSecurityQuestions(memoryAiSecurityQuestions.get(account.id));
  if (fromMemory && fromMemory.length > 0) return fromMemory;
  return defaultPool.map((q) => ({ ...q }));
}

function sanitizeSecurityQuestionsForClient(questions) {
  return (Array.isArray(questions) ? questions : []).map((q) => ({
    id: q.id,
    type: q.type,
    typeLabel: q.typeLabel || AI_SECURITY_QUESTION_TYPE_LABELS[q.type] || 'Personalizada',
    prompt: q.prompt,
    hasAnswer: Boolean(q.answerHash),
  }));
}

function pruneConsumedChallengeJtis(nowMs = Date.now()) {
  for (const [jti, exp] of consumedAiChallengeJtis.entries()) {
    if (exp <= nowMs) consumedAiChallengeJtis.delete(jti);
  }
}
const knownMissingColumnsByTable = new Map();

function cacheReferrerMeta(partner) {
  if (!partner || !partner.id) return;
  memoryReferrerAvatars.set(partner.id, partner.avatarUrl ?? null);
  if (partner.accountId && partner.partnerType !== 'embajador') {
    memoryReferrerAccountIds.set(partner.id, partner.accountId);
  } else {
    memoryReferrerAccountIds.delete(partner.id);
  }
  memoryReferrerMeta.set(partner.id, {
    partnerType: partner.partnerType === 'embajador' ? 'embajador' : 'vendedor',
    ownerVendedorAccountId: partner.ownerVendedorAccountId ?? null,
    ownerVendedorName: partner.ownerVendedorName ?? null,
    ownerVendedorTag: partner.ownerVendedorTag ?? null,
    leaderAccountId: partner.leaderAccountId ?? null,
    leaderName: partner.leaderName ?? null,
    emoji: partner.emoji ?? null,
  });
  saveSupabaseOverlay();
}

function loadSupabaseOverlay() {
  if (!USE_SUPABASE || IS_VERCEL || IS_TESTING) return;
  if (!fs.existsSync(OVERLAY_PATH)) return;
  try {
    const raw = JSON.parse(fs.readFileSync(OVERLAY_PATH, 'utf8'));
    if (!raw || typeof raw !== 'object') return;
    if (raw.accounts && typeof raw.accounts === 'object') {
      for (const [id, meta] of Object.entries(raw.accounts)) {
        if (!id || !meta || typeof meta !== 'object') continue;
        memoryAccountMeta.set(id, meta);
        if (meta.avatarUrl !== undefined) {
          memoryAccountAvatars.set(id, meta.avatarUrl ?? null);
        }
      }
    }
    if (raw.referrers && typeof raw.referrers === 'object') {
      for (const [id, meta] of Object.entries(raw.referrers)) {
        if (!id || !meta || typeof meta !== 'object') continue;
        if (meta.accountId) memoryReferrerAccountIds.set(id, String(meta.accountId));
        if (meta.avatarUrl !== undefined) memoryReferrerAvatars.set(id, meta.avatarUrl ?? null);
        if (
          meta.partnerType !== undefined ||
          meta.ownerVendedorAccountId !== undefined ||
          meta.ownerVendedorName !== undefined ||
          meta.ownerVendedorTag !== undefined ||
          meta.leaderAccountId !== undefined ||
          meta.leaderName !== undefined ||
          meta.emoji !== undefined
        ) {
          memoryReferrerMeta.set(id, {
            partnerType: meta.partnerType === 'embajador' ? 'embajador' : 'vendedor',
            ownerVendedorAccountId: meta.ownerVendedorAccountId ?? null,
            ownerVendedorName: meta.ownerVendedorName ?? null,
            ownerVendedorTag: meta.ownerVendedorTag ?? null,
            leaderAccountId: meta.leaderAccountId ?? null,
            leaderName: meta.leaderName ?? null,
            emoji: meta.emoji ?? null,
          });
        }
      }
    }
    if (raw.qrAccountIds && typeof raw.qrAccountIds === 'object') {
      for (const [id, accId] of Object.entries(raw.qrAccountIds)) {
        if (id && accId) memoryQrAccountIds.set(id, String(accId));
      }
    }
    if (raw.leadPromo && typeof raw.leadPromo === 'object') {
      for (const [id, state] of Object.entries(raw.leadPromo)) {
        if (id && state && typeof state === 'object') memoryLeadPromoStates.set(id, state);
      }
    }
    if (raw.leadWorkflow && typeof raw.leadWorkflow === 'object') {
      for (const [id, state] of Object.entries(raw.leadWorkflow)) {
        if (id && state && typeof state === 'object') memoryLeadWorkflowStates.set(id, state);
      }
    }
    if (raw.giftProbabilities && typeof raw.giftProbabilities === 'object') {
      for (const [id, prob] of Object.entries(raw.giftProbabilities)) {
        if (id && typeof prob === 'number' && Number.isFinite(prob)) {
          memoryGiftProbabilities.set(id, prob);
        }
      }
    }
    if (raw.giftUsageTips && typeof raw.giftUsageTips === 'object') {
      for (const [id, tip] of Object.entries(raw.giftUsageTips)) {
        if (id && typeof tip === 'string') memoryGiftUsageTips.set(id, tip);
      }
    }
    if (raw.settings && typeof raw.settings === 'object') {
      Object.assign(memorySettingsFallback, raw.settings);
      if (raw.settings.processControls && typeof raw.settings.processControls === 'object') {
        memoryProcessControls = sanitizeProcessControls(raw.settings.processControls);
      }
    }
    if (raw.processControls && typeof raw.processControls === 'object') {
      memoryProcessControls = sanitizeProcessControls(raw.processControls);
      memorySettingsFallback.processControls = memoryProcessControls;
    }
    if (raw.aiSecurityQuestions && typeof raw.aiSecurityQuestions === 'object') {
      for (const [accId, list] of Object.entries(raw.aiSecurityQuestions)) {
        const cleaned = sanitizeStoredSecurityQuestions(list);
        if (accId && cleaned) {
          memoryAiSecurityQuestions.set(accId, cleaned);
        }
      }
    }
    if (Array.isArray(raw.securityAlerts)) {
      memorySecurityAlertsFallback = raw.securityAlerts
        .map(normalizeSecurityAlertRecord)
        .filter(Boolean)
        .slice(0, MAX_SECURITY_ALERTS);
    }
    if (Array.isArray(raw.activityLogs)) {
      memoryActivityLogsFallback = raw.activityLogs
        .map(normalizeActivityLogRecord)
        .filter(Boolean)
        .slice(0, MAX_ACTIVITY_LOGS);
    }
    if (Array.isArray(raw.events)) {
      memoryEventsFallback = raw.events.map(normalizeEventRecord).filter(Boolean);
    }
  } catch {
    // Ignore malformed overlay file
  }
}

function saveSupabaseOverlay() {
  if (!USE_SUPABASE || IS_VERCEL || IS_TESTING) return;
  const referrersObj = {};
  const allRefIds = new Set([
    ...memoryReferrerAccountIds.keys(),
    ...memoryReferrerAvatars.keys(),
    ...memoryReferrerMeta.keys(),
  ]);
  for (const id of allRefIds) {
    const extra = memoryReferrerMeta.get(id) || {};
    referrersObj[id] = {
      accountId: memoryReferrerAccountIds.get(id) ?? null,
      avatarUrl: memoryReferrerAvatars.has(id) ? memoryReferrerAvatars.get(id) : undefined,
      ...(extra.partnerType !== undefined ? { partnerType: extra.partnerType } : {}),
      ...(extra.ownerVendedorAccountId !== undefined
        ? { ownerVendedorAccountId: extra.ownerVendedorAccountId }
        : {}),
      ...(extra.ownerVendedorName !== undefined
        ? { ownerVendedorName: extra.ownerVendedorName }
        : {}),
      ...(extra.ownerVendedorTag !== undefined ? { ownerVendedorTag: extra.ownerVendedorTag } : {}),
      ...(extra.leaderAccountId !== undefined ? { leaderAccountId: extra.leaderAccountId } : {}),
      ...(extra.leaderName !== undefined ? { leaderName: extra.leaderName } : {}),
      ...(extra.emoji !== undefined ? { emoji: extra.emoji } : {}),
    };
  }
  const overlay = {
    accounts: Object.fromEntries(memoryAccountMeta.entries()),
    referrers: referrersObj,
    qrAccountIds: Object.fromEntries(memoryQrAccountIds.entries()),
    leadPromo: Object.fromEntries(memoryLeadPromoStates.entries()),
    leadWorkflow: Object.fromEntries(memoryLeadWorkflowStates.entries()),
    giftProbabilities: Object.fromEntries(memoryGiftProbabilities.entries()),
    giftUsageTips: Object.fromEntries(memoryGiftUsageTips.entries()),
    settings: {
      ...memorySettingsFallback,
      ...(memoryProcessControls ? { processControls: memoryProcessControls } : {}),
    },
    ...(memoryProcessControls ? { processControls: memoryProcessControls } : {}),
    aiSecurityQuestions: Object.fromEntries(memoryAiSecurityQuestions.entries()),
    securityAlerts: Array.isArray(memorySecurityAlertsFallback)
      ? memorySecurityAlertsFallback.slice(0, MAX_SECURITY_ALERTS)
      : [],
    activityLogs: Array.isArray(memoryActivityLogsFallback)
      ? memoryActivityLogsFallback.slice(0, MAX_ACTIVITY_LOGS)
      : [],
    events: Array.isArray(memoryEventsFallback) ? memoryEventsFallback : [],
    updatedAt: new Date().toISOString(),
  };
  writeJsonFileSafely(OVERLAY_PATH, overlay);
}

function escapeRegExp(str) {
  return String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function matchMissingColumnNames(err, candidateColumns = []) {
  if (!err || candidateColumns.length === 0) return [];
  const msg = `${err.message || ''} ${err.details || ''} ${err.hint || ''}`.toLowerCase();
  const exactMatches = candidateColumns.filter((col) => {
    const lc = String(col).toLowerCase();
    const quotedSingle = `'${lc}'`;
    const quotedDouble = `"${lc}"`;
    if (msg.includes(quotedSingle) || msg.includes(quotedDouble)) return true;
    return new RegExp(`(^|[^a-z0-9_])${escapeRegExp(lc)}([^a-z0-9_]|$)`).test(msg);
  });
  if (exactMatches.length > 0) return exactMatches;
  return candidateColumns.filter((col) => msg.includes(String(col).toLowerCase()));
}

function isMissingColumnError(err, columnNames = []) {
  if (!err) return false;
  const code = String(err.code || '').toUpperCase();
  const msg = `${err.message || ''} ${err.details || ''} ${err.hint || ''}`.toLowerCase();
  const looksLikeMissingCol =
    code === 'PGRST204' ||
    code === '42703' ||
    msg.includes('pgrst204') ||
    msg.includes('42703') ||
    msg.includes('schema cache') ||
    msg.includes('does not exist') ||
    msg.includes('could not find the');
  if (!looksLikeMissingCol) return false;
  if (columnNames.length === 0) return true;
  return matchMissingColumnNames(err, columnNames).length > 0;
}

async function supabaseWriteWithOptionalColumns(
  restPath,
  method,
  headers,
  payload,
  optionalColumns,
  restExecutor = supabaseRest,
  options = {}
) {
  const useTableCache = restExecutor === supabaseRest;
  const tableName = String(restPath || '').split('?')[0].trim();
  const stripRow = (row, colsToStrip) => {
    const copy = { ...row };
    for (const col of colsToStrip) {
      delete copy[col];
    }
    return copy;
  };

  const stripped = new Set();
  if (useTableCache && tableName) {
    const cachedMissing = knownMissingColumnsByTable.get(tableName);
    if (cachedMissing && cachedMissing.size > 0) {
      for (const col of optionalColumns) {
        if (cachedMissing.has(col)) stripped.add(col);
      }
    }
  }

  let currentPayload =
    stripped.size > 0
      ? Array.isArray(payload)
        ? payload.map((row) => stripRow(row, stripped))
        : stripRow(payload, stripped)
      : payload;

  if (stripped.size > 0 && typeof options?.onStripped === 'function') {
    options.onStripped([...stripped]);
  }

  for (let attempt = 0; attempt <= optionalColumns.length; attempt += 1) {
    if (
      method === 'PATCH' &&
      !Array.isArray(currentPayload) &&
      currentPayload &&
      typeof currentPayload === 'object' &&
      Object.keys(currentPayload).length === 0
    ) {
      return null;
    }

    try {
      return await restExecutor(restPath, {
        method,
        headers,
        body: JSON.stringify(currentPayload),
      });
    } catch (err) {
      const remaining = optionalColumns.filter((col) => !stripped.has(col));
      if (remaining.length === 0 || !isMissingColumnError(err, remaining)) {
        throw err;
      }
      const matched = matchMissingColumnNames(err, remaining);
      const toDrop = matched.length > 0 ? matched : remaining;
      for (const col of toDrop) {
        stripped.add(col);
      }
      if (useTableCache && tableName) {
        let cached = knownMissingColumnsByTable.get(tableName);
        if (!cached) {
          cached = new Set();
          knownMissingColumnsByTable.set(tableName, cached);
        }
        for (const col of toDrop) {
          cached.add(col);
        }
      }
      if (typeof options?.onStripped === 'function') {
        options.onStripped(toDrop);
      }
      currentPayload = Array.isArray(currentPayload)
        ? currentPayload.map((row) => stripRow(row, stripped))
        : stripRow(currentPayload, stripped);
    }
  }
  return null;
}

function getFallbackQrHistory() {
  if (Array.isArray(memoryQrFallback)) {
    return memoryQrFallback;
  }
  if (!IS_VERCEL) {
    const local = ensureStore();
    memoryQrFallback = Array.isArray(local.qrHistory) ? [...local.qrHistory] : [];
    return memoryQrFallback;
  }
  memoryQrFallback = [];
  return memoryQrFallback;
}

function addFallbackQrCode(newQr) {
  const current = getFallbackQrHistory();
  const next = [newQr, ...current];
  memoryQrFallback = next;
  if (!IS_VERCEL) {
    const local = ensureStore();
    local.qrHistory = next;
    writeStore(local);
  }
  return next;
}

function removeFallbackQrCode(id) {
  const current = getFallbackQrHistory();
  const next = current.filter((item) => item.id !== id);
  memoryQrFallback = next;
  if (!IS_VERCEL) {
    const local = ensureStore();
    local.qrHistory = next;
    writeStore(local);
  }
  return next;
}

function updateFallbackQrAccountIds(qrIds, newOwnerAccountId) {
  const idSet = qrIds instanceof Set ? qrIds : new Set(Array.isArray(qrIds) ? qrIds : []);
  if (idSet.size === 0) return;
  const normalizedOwner =
    typeof newOwnerAccountId === 'string' && newOwnerAccountId.trim()
      ? newOwnerAccountId.trim()
      : null;
  if (Array.isArray(memoryQrFallback)) {
    memoryQrFallback = memoryQrFallback.map((item) =>
      item && idSet.has(item.id) ? { ...item, accountId: normalizedOwner } : item
    );
    if (!IS_VERCEL) {
      const local = ensureStore();
      local.qrHistory = memoryQrFallback;
      writeStore(local);
    }
  }
}

async function syncEmbajadorQrsOwner(store, embajador, newOwnerAccountId, extraCodes = []) {
  if (!store || !embajador || !embajador.id) {
    return { movedQrsCount: 0, matchedQrIds: [] };
  }
  const normalizedOwner =
    typeof newOwnerAccountId === 'string' && newOwnerAccountId.trim()
      ? newOwnerAccountId.trim()
      : null;
  const targetCodes = new Set();
  const primaryCode = normalizeReferralCode(embajador.code);
  if (primaryCode) targetCodes.add(primaryCode);
  for (const code of Array.isArray(extraCodes) ? extraCodes : []) {
    const norm = normalizeReferralCode(code);
    if (norm) targetCodes.add(norm);
  }

  const currentQrs = Array.isArray(store.qrHistory) ? store.qrHistory : [];
  const matchingQrs = currentQrs.filter((qr) => {
    if (!qr || !qr.id) return false;
    if (qr.referrerId && qr.referrerId === embajador.id) return true;
    const qrCodeNorm = normalizeReferralCode(qr.referralCode);
    return Boolean(qrCodeNorm && targetCodes.has(qrCodeNorm));
  });

  if (matchingQrs.length === 0) {
    return { movedQrsCount: 0, matchedQrIds: [] };
  }

  const matchedIds = matchingQrs.map((qr) => qr.id);
  const matchedIdSet = new Set(matchedIds);

  if (USE_SUPABASE) {
    for (const qr of matchingQrs) {
      if (normalizedOwner) {
        memoryQrAccountIds.set(qr.id, normalizedOwner);
      } else {
        memoryQrAccountIds.delete(qr.id);
      }
    }
    saveSupabaseOverlay();
    updateFallbackQrAccountIds(matchedIdSet, normalizedOwner);

    for (const qr of matchingQrs) {
      try {
        await supabaseWriteWithOptionalColumns(
          `qr_codes?id=eq.${encodeURIComponent(qr.id)}`,
          'PATCH',
          { Prefer: 'return=minimal' },
          { account_id: normalizedOwner },
          ['account_id']
        );
      } catch (err) {
        if (!isMissingQrTableError(err)) throw err;
      }
    }
    return { movedQrsCount: matchingQrs.length, matchedQrIds: matchedIds };
  }

  store.qrHistory = currentQrs.map((qr) =>
    qr && matchedIdSet.has(qr.id) ? { ...qr, accountId: normalizedOwner } : qr
  );
  return { movedQrsCount: matchingQrs.length, matchedQrIds: matchedIds };
}

async function cascadeEmbajadorUpdatesToQrsAndLeads(
  store,
  { prevEmbajador, nextEmbajador, updateQrNameAndStyle = true, skipQrId = null }
) {
  if (!store || !prevEmbajador || !nextEmbajador || !nextEmbajador.id) {
    return { updatedQrsCount: 0, updatedLeadsCount: 0 };
  }
  const prevCode = normalizeReferralCode(prevEmbajador.code);
  const nextCode = normalizeReferralCode(nextEmbajador.code);
  const codeChanged = Boolean(prevCode && nextCode && prevCode !== nextCode);
  const targetCodes = new Set([prevCode, nextCode].filter(Boolean));
  const nextOwnerId = nextEmbajador.ownerVendedorAccountId ?? null;
  const nextLeaderId = nextEmbajador.leaderAccountId ?? null;

  // 1. Cascade to linked QR history entries
  const currentQrs = Array.isArray(store.qrHistory) ? store.qrHistory : [];
  const updatedQrMap = new Map();
  for (const qr of currentQrs) {
    if (!qr || !qr.id) continue;
    if (skipQrId && qr.id === skipQrId) continue;
    const qrCodeNorm = normalizeReferralCode(qr.referralCode);
    const matches =
      (qr.referrerId && qr.referrerId === prevEmbajador.id) ||
      Boolean(qrCodeNorm && targetCodes.has(qrCodeNorm));
    if (!matches) continue;

    const nextTargetUrl =
      codeChanged && qr.targetUrl
        ? enforceRefParamOnUrl(qr.targetUrl, nextEmbajador.code)
        : qr.targetUrl;
    const nextQr = {
      ...qr,
      referralCode: nextEmbajador.code,
      targetUrl: nextTargetUrl,
      ...(updateQrNameAndStyle
        ? {
            name: nextEmbajador.name,
            styleId: nextEmbajador.qrStyleId || qr.styleId || 'classic-gold',
          }
        : {}),
      leaderAccountId: nextLeaderId ?? qr.leaderAccountId ?? null,
      accountId: nextOwnerId,
    };
    updatedQrMap.set(qr.id, nextQr);
  }

  // 2. Cascade to attributed leads
  const currentLeads = Array.isArray(store.leads) ? store.leads : [];
  const updatedLeadMap = new Map();
  for (const lead of currentLeads) {
    if (!lead || !lead.id) continue;
    const leadCodeNorm = normalizeReferralCode(lead.referralCode);
    const matches =
      (lead.referrerId && lead.referrerId === prevEmbajador.id) ||
      Boolean(prevCode && leadCodeNorm === prevCode);
    if (!matches) continue;

    const nextLead = {
      ...lead,
      referralCode: nextEmbajador.code,
      referrerName: nextEmbajador.name,
      leaderAccountId: nextLeaderId ?? lead.leaderAccountId ?? null,
      ownerVendedorAccountId: nextOwnerId,
    };
    updatedLeadMap.set(lead.id, nextLead);
  }

  if (USE_SUPABASE) {
    for (const [qrId, nextQr] of updatedQrMap.entries()) {
      if (nextQr.accountId) {
        memoryQrAccountIds.set(qrId, nextQr.accountId);
      } else {
        memoryQrAccountIds.delete(qrId);
      }
      try {
        await supabaseWriteWithOptionalColumns(
          `qr_codes?id=eq.${encodeURIComponent(qrId)}`,
          'PATCH',
          { Prefer: 'return=minimal' },
          {
            name: nextQr.name,
            target_url: nextQr.targetUrl,
            style_id: nextQr.styleId,
            referral_code: nextQr.referralCode,
            account_id: nextQr.accountId ?? null,
            leader_account_id: nextQr.leaderAccountId ?? null,
          },
          ['referral_code', 'account_id', 'leader_account_id']
        );
      } catch (err) {
        if (!isMissingQrTableError(err)) throw err;
      }
    }
    if (Array.isArray(memoryQrFallback) && updatedQrMap.size > 0) {
      memoryQrFallback = memoryQrFallback.map((item) =>
        item && updatedQrMap.has(item.id) ? updatedQrMap.get(item.id) : item
      );
      if (!IS_VERCEL) {
        const local = ensureStore();
        local.qrHistory = memoryQrFallback;
        writeStore(local);
      }
    }

    for (const [leadId, nextLead] of updatedLeadMap.entries()) {
      const prevWf = memoryLeadWorkflowStates.get(leadId) || {};
      memoryLeadWorkflowStates.set(leadId, {
        ...prevWf,
        leaderAccountId: nextLead.leaderAccountId ?? null,
        ownerVendedorAccountId: nextLead.ownerVendedorAccountId ?? null,
      });
      await supabaseWriteWithOptionalColumns(
        `leads?id=eq.${encodeURIComponent(leadId)}`,
        'PATCH',
        { Prefer: 'return=minimal' },
        {
          referral_code: nextLead.referralCode,
          referrer_name: nextLead.referrerName,
          leader_account_id: nextLead.leaderAccountId ?? null,
          owner_vendedor_account_id: nextLead.ownerVendedorAccountId ?? null,
        },
        ['referral_code', 'referrer_name', 'leader_account_id', 'owner_vendedor_account_id']
      ).catch(() => {});
    }
    if (updatedQrMap.size > 0 || updatedLeadMap.size > 0) {
      saveSupabaseOverlay();
    }
    return { updatedQrsCount: updatedQrMap.size, updatedLeadsCount: updatedLeadMap.size };
  }

  if (updatedQrMap.size > 0) {
    store.qrHistory = currentQrs.map((qr) =>
      qr && updatedQrMap.has(qr.id) ? updatedQrMap.get(qr.id) : qr
    );
  }
  if (updatedLeadMap.size > 0) {
    store.leads = currentLeads.map((lead) =>
      lead && updatedLeadMap.has(lead.id) ? updatedLeadMap.get(lead.id) : lead
    );
  }
  return { updatedQrsCount: updatedQrMap.size, updatedLeadsCount: updatedLeadMap.size };
}

function getFallbackReferrers() {
  if (Array.isArray(memoryReferrersFallback)) {
    return memoryReferrersFallback;
  }
  if (!IS_VERCEL) {
    const local = ensureStore();
    memoryReferrersFallback = Array.isArray(local.referrers)
      ? local.referrers.map(normalizeReferrerRecord).filter(Boolean)
      : [];
    return memoryReferrersFallback;
  }
  memoryReferrersFallback = [];
  return memoryReferrersFallback;
}

function saveFallbackReferrers(nextReferrers) {
  const normalized = Array.isArray(nextReferrers)
    ? nextReferrers.map(normalizeReferrerRecord).filter(Boolean)
    : [];
  memoryReferrersFallback = normalized;
  if (!IS_VERCEL) {
    const local = ensureStore();
    local.referrers = normalized;
    writeStore(local);
  }
  return normalized;
}

function getFallbackVisitLog() {
  if (Array.isArray(memoryVisitLogFallback)) {
    return memoryVisitLogFallback;
  }
  if (!IS_VERCEL) {
    const local = ensureStore();
    memoryVisitLogFallback = Array.isArray(local.visitLog)
      ? local.visitLog.map(normalizeVisitEvent).filter(Boolean)
      : [];
    return memoryVisitLogFallback;
  }
  memoryVisitLogFallback = [];
  return memoryVisitLogFallback;
}

function saveFallbackVisitLog(nextVisits) {
  const normalized = Array.isArray(nextVisits)
    ? nextVisits.map(normalizeVisitEvent).filter(Boolean).slice(0, MAX_VISIT_LOG_ENTRIES)
    : [];
  memoryVisitLogFallback = normalized;
  if (!IS_VERCEL) {
    const local = ensureStore();
    local.visitLog = normalized;
    writeStore(local);
  }
  return normalized;
}

function getFallbackSecurityAlerts() {
  if (Array.isArray(memorySecurityAlertsFallback)) {
    return memorySecurityAlertsFallback;
  }
  if (!IS_VERCEL && !USE_SUPABASE) {
    const local = ensureStore();
    memorySecurityAlertsFallback = Array.isArray(local.securityAlerts)
      ? local.securityAlerts
          .map(normalizeSecurityAlertRecord)
          .filter(Boolean)
          .slice(0, MAX_SECURITY_ALERTS)
      : [];
    return memorySecurityAlertsFallback;
  }
  memorySecurityAlertsFallback = [];
  return memorySecurityAlertsFallback;
}

function saveFallbackSecurityAlerts(nextAlerts) {
  const normalized = Array.isArray(nextAlerts)
    ? nextAlerts
        .map(normalizeSecurityAlertRecord)
        .filter(Boolean)
        .slice(0, MAX_SECURITY_ALERTS)
    : [];
  memorySecurityAlertsFallback = normalized;
  if (USE_SUPABASE) {
    saveSupabaseOverlay();
  } else if (!IS_VERCEL) {
    const local = ensureStore();
    local.securityAlerts = normalized;
    writeStore(local);
  }
  return normalized;
}

function mapSecurityAlertRow(row) {
  if (!row || typeof row !== 'object') return null;
  return normalizeSecurityAlertRecord({
    id: row.id,
    code: row.code,
    severity: row.severity,
    category: row.category,
    status: row.status,
    title: row.title,
    description: row.description,
    actorRole: row.actor_role ?? row.actorRole,
    actorName: row.actor_name ?? row.actorName ?? null,
    actorTag: row.actor_tag ?? row.actorTag ?? null,
    leadId: row.lead_id ?? row.leadId ?? null,
    leadName: row.lead_name ?? row.leadName ?? null,
    claimCode: row.claim_code ?? row.claimCode ?? null,
    phoneMasked: row.phone_masked ?? row.phoneMasked ?? null,
    referralCode: row.referral_code ?? row.referralCode ?? null,
    ipMasked: row.ip_masked ?? row.ipMasked ?? null,
    leaderAccountId: row.leader_account_id ?? row.leaderAccountId ?? null,
    metadata: row.metadata ?? {},
    reviewedBy: row.reviewed_by ?? row.reviewedBy ?? null,
    reviewedAt: row.reviewed_at ?? row.reviewedAt ?? null,
    reviewNote: row.review_note ?? row.reviewNote ?? null,
    createdAt: row.created_at ?? row.createdAt,
  });
}

function toSecurityAlertDbRow(alert) {
  return {
    id: alert.id,
    code: alert.code,
    severity: alert.severity,
    category: alert.category,
    status: alert.status,
    title: alert.title,
    description: alert.description,
    actor_role: alert.actorRole || 'system',
    actor_name: alert.actorName ?? null,
    actor_tag: alert.actorTag ?? null,
    lead_id: alert.leadId ?? null,
    lead_name: alert.leadName ?? null,
    claim_code: alert.claimCode ?? null,
    phone_masked: alert.phoneMasked ?? null,
    referral_code: alert.referralCode ?? null,
    ip_masked: alert.ipMasked ?? null,
    leader_account_id: alert.leaderAccountId ?? null,
    metadata: alert.metadata || {},
    reviewed_by: alert.reviewedBy ?? null,
    reviewed_at: alert.reviewedAt ?? null,
    review_note: alert.reviewNote ?? null,
    created_at: alert.createdAt,
  };
}

async function recordSecurityAlert(input, options = {}) {
  try {
    const nowMs = Date.now();
    if (options.dedupKey && options.dedupWindowMs > 0) {
      const prevTs = alertDedupBuckets.get(options.dedupKey);
      if (typeof prevTs === 'number' && nowMs - prevTs < options.dedupWindowMs) {
        return null;
      }
      alertDedupBuckets.set(options.dedupKey, nowMs);
      if (alertDedupBuckets.size > 1000) {
        const oldestKey = alertDedupBuckets.keys().next().value;
        if (oldestKey !== undefined) alertDedupBuckets.delete(oldestKey);
      }
    }

    const alert = normalizeSecurityAlertRecord({
      ...input,
      id: generateId('sec'),
      status: 'open',
      reviewedBy: null,
      reviewedAt: null,
      reviewNote: null,
      createdAt: new Date(nowMs).toISOString(),
    });
    if (!alert) return null;

    if (USE_SUPABASE) {
      const currentFallback = getFallbackSecurityAlerts();
      saveFallbackSecurityAlerts([alert, ...currentFallback]);
      if (!securityAlertsTableMissing) {
        try {
          await supabaseWriteWithOptionalColumns(
            'security_alerts',
            'POST',
            { Prefer: 'return=minimal' },
            toSecurityAlertDbRow(alert),
            ['leader_account_id']
          );
        } catch (err) {
          if (isMissingSecurityAlertsTableError(err)) {
            securityAlertsTableMissing = true;
          } else {
            logServerError('recordSecurityAlert', err);
          }
        }
      }
      return alert;
    }

    if (options.store && typeof options.store === 'object') {
      const prev = Array.isArray(options.store.securityAlerts) ? options.store.securityAlerts : [];
      options.store.securityAlerts = [alert, ...prev].slice(0, MAX_SECURITY_ALERTS);
      writeStore(options.store);
      return alert;
    }

    const local = ensureStore();
    const prev = Array.isArray(local.securityAlerts) ? local.securityAlerts : [];
    local.securityAlerts = [alert, ...prev].slice(0, MAX_SECURITY_ALERTS);
    writeStore(local);
    return alert;
  } catch (err) {
    logServerError('recordSecurityAlert', err);
    return null;
  }
}

function getFallbackActivityLogs() {
  if (Array.isArray(memoryActivityLogsFallback)) {
    return memoryActivityLogsFallback;
  }
  if (!IS_VERCEL && !USE_SUPABASE) {
    const local = ensureStore();
    memoryActivityLogsFallback = Array.isArray(local.activityLogs)
      ? local.activityLogs
          .map(normalizeActivityLogRecord)
          .filter(Boolean)
          .slice(0, MAX_ACTIVITY_LOGS)
      : [];
    return memoryActivityLogsFallback;
  }
  memoryActivityLogsFallback = [];
  return memoryActivityLogsFallback;
}

function saveFallbackActivityLogs(nextLogs) {
  const normalized = Array.isArray(nextLogs)
    ? nextLogs
        .map(normalizeActivityLogRecord)
        .filter(Boolean)
        .slice(0, MAX_ACTIVITY_LOGS)
    : [];
  memoryActivityLogsFallback = normalized;
  if (USE_SUPABASE) {
    saveSupabaseOverlay();
  } else if (!IS_VERCEL) {
    const local = ensureStore();
    local.activityLogs = normalized;
    writeStore(local);
  }
  return normalized;
}

function getFallbackEvents() {
  if (Array.isArray(memoryEventsFallback)) {
    return memoryEventsFallback;
  }
  if (!IS_VERCEL && !USE_SUPABASE) {
    const local = ensureStore();
    memoryEventsFallback = Array.isArray(local.events)
      ? local.events.map(normalizeEventRecord).filter(Boolean)
      : [];
    return memoryEventsFallback;
  }
  memoryEventsFallback = [];
  return memoryEventsFallback;
}

function saveFallbackEvents(nextEvents) {
  const normalized = Array.isArray(nextEvents)
    ? nextEvents.map(normalizeEventRecord).filter(Boolean)
    : [];
  memoryEventsFallback = normalized;
  if (USE_SUPABASE) {
    saveSupabaseOverlay();
  } else if (!IS_VERCEL) {
    const local = ensureStore();
    local.events = normalized;
    writeStore(local);
  }
  return normalized;
}

function mapEventRow(row) {
  return normalizeEventRecord(row);
}

function toEventDbRow(event) {
  return {
    id: event.id,
    name: event.name,
    event_date: event.eventDate ?? null,
    location: event.location ?? null,
    description: event.description ?? null,
    active: event.active !== false,
    leader_account_id: event.leaderAccountId ?? null,
    leader_name: event.leaderName ?? null,
    created_by_user_id: event.createdByUserId ?? null,
    created_by_name: event.createdByName ?? null,
    created_at: event.createdAt,
  };
}

function mapActivityLogRow(row) {
  if (!row || typeof row !== 'object') return null;
  return normalizeActivityLogRecord({
    id: row.id,
    action: row.action,
    category: row.category,
    actorRole: row.actor_role ?? row.actorRole,
    actorId: row.actor_id ?? row.actorId ?? null,
    actorName: row.actor_name ?? row.actorName,
    actorUsername: row.actor_username ?? row.actorUsername ?? null,
    actorTag: row.actor_tag ?? row.actorTag ?? null,
    leaderAccountId: row.leader_account_id ?? row.leaderAccountId ?? null,
    summary: row.summary,
    fromState: row.from_state ?? row.fromState ?? null,
    toState: row.to_state ?? row.toState ?? null,
    targetType: row.target_type ?? row.targetType,
    targetId: row.target_id ?? row.targetId ?? null,
    targetLabel: row.target_label ?? row.targetLabel ?? null,
    metadata: row.metadata ?? {},
    createdAt: row.created_at ?? row.createdAt,
  });
}

function toActivityLogDbRow(entry) {
  return {
    id: entry.id,
    action: entry.action,
    category: entry.category || 'system',
    actor_role: entry.actorRole || 'system',
    actor_id: entry.actorId ?? null,
    actor_name: entry.actorName || 'Sistema',
    actor_username: entry.actorUsername ?? null,
    actor_tag: entry.actorTag ?? null,
    leader_account_id: entry.leaderAccountId ?? null,
    summary: entry.summary || entry.action,
    from_state: entry.fromState ?? null,
    to_state: entry.toState ?? null,
    target_type: entry.targetType || 'system',
    target_id: entry.targetId ?? null,
    target_label: entry.targetLabel ?? null,
    metadata: entry.metadata || {},
    created_at: entry.createdAt,
  };
}

function getActiveActivityLogs(store) {
  if (store && Array.isArray(store.activityLogs)) {
    return store.activityLogs
      .map(normalizeActivityLogRecord)
      .filter(Boolean)
      .slice(0, MAX_ACTIVITY_LOGS);
  }
  return getFallbackActivityLogs();
}

function isAiManagerHiddenLog(entry) {
  if (!entry || typeof entry !== 'object') return false;
  const role = String(entry.actorRole || entry.actor_role || '').trim().toLowerCase();
  const actorId = String(entry.actorId || entry.actor_id || '').trim().toLowerCase();
  const actorTag = String(entry.actorTag || entry.actor_tag || '').trim().toUpperCase();
  return role === 'ai_manager' || actorId === 'ai-manager-juan' || actorTag === 'AI-MANAGER';
}

function getSubordinateDistribuidorIds(propietarioId, accounts = []) {
  const ids = new Set();
  if (!propietarioId || !Array.isArray(accounts)) return ids;
  const ownerId = String(propietarioId);
  for (const acc of accounts) {
    if (
      acc &&
      acc.role === 'admin' &&
      typeof acc.leaderAccountId === 'string' &&
      acc.leaderAccountId.trim() === ownerId
    ) {
      ids.add(String(acc.id));
    }
  }
  return ids;
}

function getUnassignedDistribuidorIds(accounts = []) {
  const ids = new Set();
  if (!Array.isArray(accounts)) return ids;
  for (const acc of accounts) {
    if (
      acc &&
      acc.role === 'admin' &&
      !(typeof acc.leaderAccountId === 'string' && acc.leaderAccountId.trim())
    ) {
      ids.add(String(acc.id));
    }
  }
  return ids;
}

function filterActivityLogsForRole(logs, sessionOrRole, accounts = [], store = null, lookupIndex = null) {
  const list = Array.isArray(logs) ? logs : [];
  const isSessionObj = sessionOrRole && typeof sessionOrRole === 'object';
  const rawRole = isSessionObj ? sessionOrRole.role : sessionOrRole;
  const normalizedRole = rawRole ? normalizeUserRole(rawRole) : null;
  if (normalizedRole === 'ai_manager') {
    return list;
  }
  const nonAi = list.filter((entry) => !isAiManagerHiddenLog(entry));
  const idx =
    lookupIndex ||
    (nonAi.length > 0
      ? buildLookupIndex({
          accounts,
          referrers: store?.referrers || [],
          leads: store?.leads || [],
          events: store?.events || [],
        })
      : null);
  if (isSessionObj && normalizedRole === 'lider' && sessionOrRole.userId) {
    const propietarioId = String(sessionOrRole.userId);
    const subordinateDistIds = getSubordinateDistribuidorIds(propietarioId, accounts);
    const unassignedDistIds = getUnassignedDistribuidorIds(accounts);
    const allPropietarioIds = new Set(
      (Array.isArray(accounts) ? accounts : [])
        .filter((a) => a && a.role === 'lider')
        .map((a) => String(a.id))
    );
    return nonAi.filter((entry) => {
      const entryActorRole = String(entry.actorRole || '').trim().toLowerCase();
      const entryActorId = entry.actorId ? String(entry.actorId) : null;
      // NEVER leak actions performed by OTHER Propietarios ("no vean los cambios que hacen entre ellos")
      if (entryActorRole === 'lider' && entryActorId && entryActorId !== propietarioId) {
        return false;
      }
      const effLeaderId = getEffectiveActivityLeaderId(entry, accounts, store, idx);
      if (effLeaderId === propietarioId) return true;
      // NEVER leak entries rooted in another Propietario's org
      if (effLeaderId && allPropietarioIds.has(effLeaderId) && effLeaderId !== propietarioId) {
        return false;
      }
      // Propietario sees actions & deletions made by subordinate Distribuidores (and unassigned Distribuidores)
      if (effLeaderId && (subordinateDistIds.has(effLeaderId) || unassignedDistIds.has(effLeaderId))) {
        return true;
      }
      if (
        entryActorRole === 'admin' &&
        entryActorId &&
        (subordinateDistIds.has(entryActorId) || unassignedDistIds.has(entryActorId))
      ) {
        return true;
      }
      return false;
    });
  }
  if (isSessionObj && isOrgLeaderRole(normalizedRole) && sessionOrRole.userId) {
    const leaderId = String(sessionOrRole.userId);
    return nonAi.filter((entry) => getEffectiveActivityLeaderId(entry, accounts, store, idx) === leaderId);
  }
  return nonAi;
}

function isAiManagerHiddenSecurityAlert(alert) {
  if (!alert || typeof alert !== 'object') return false;
  const role = String(alert.actorRole || alert.actor_role || '').trim().toLowerCase();
  const actorTag = String(alert.actorTag || alert.actor_tag || '').trim().toUpperCase();
  return role === 'ai_manager' || actorTag === 'AI-MANAGER';
}

function isHiddenFromLeaderSecurityAlert(alert) {
  if (!alert || typeof alert !== 'object') return false;
  return Boolean(
    alert.metadata && typeof alert.metadata === 'object' && alert.metadata.hiddenFromLeader
  );
}

function markSecurityAlertHiddenFromLeader(alert, { nowIso, actorName, actorId, extraMetadata = null }) {
  const baseMeta =
    alert.metadata && typeof alert.metadata === 'object' && !Array.isArray(alert.metadata)
      ? alert.metadata
      : {};
  const extra =
    extraMetadata && typeof extraMetadata === 'object' && !Array.isArray(extraMetadata)
      ? extraMetadata
      : {};
  return normalizeSecurityAlertRecord({
    ...alert,
    metadata: {
      ...baseMeta,
      ...extra,
      hiddenFromLeader: true,
      hiddenFromLeaderAt: nowIso,
      hiddenFromLeaderBy: actorName,
      hiddenFromLeaderId: actorId || null,
    },
  });
}

function resolveSecurityAlertVendedorAccount(alert, accounts = [], store = null, lookupIndex = null) {
  if (!alert || typeof alert !== 'object') return null;

  const findAccountById = (id) => {
    if (!id || typeof id !== 'string') return null;
    const clean = id.trim();
    if (!clean) return null;
    if (lookupIndex?.accountsById) return lookupIndex.accountsById.get(clean) || null;
    return Array.isArray(accounts) ? accounts.find((a) => a && a.id === clean) || null : null;
  };

  const findVendedorByTag = (tag) => {
    const normTag = normalizeReferralCode(tag);
    if (!normTag) return null;
    if (lookupIndex?.vendedorByTag) return lookupIndex.vendedorByTag.get(normTag) || null;
    return Array.isArray(accounts)
      ? accounts.find((a) => a && a.role === 'vendedor' && normalizeReferralCode(a.tag) === normTag) || null
      : null;
  };

  if (alert.metadata && typeof alert.metadata === 'object' && alert.metadata.bypassVendedorId) {
    const byMetaId = findAccountById(alert.metadata.bypassVendedorId);
    if (byMetaId && byMetaId.role === 'vendedor') return byMetaId;
  }

  if (alert.leadId) {
    const lead = lookupIndex?.leadsById
      ? lookupIndex.leadsById.get(alert.leadId) || null
      : store && Array.isArray(store.leads)
        ? store.leads.find((l) => l && l.id === alert.leadId) || null
        : null;
    if (lead) {
      if (lead.ownerVendedorAccountId) {
        const ownerAcc = findAccountById(lead.ownerVendedorAccountId);
        if (ownerAcc && ownerAcc.role === 'vendedor') return ownerAcc;
      }
      if (lead.referrerId) {
        const ref = lookupIndex?.referrersById
          ? lookupIndex.referrersById.get(lead.referrerId) || null
          : store && Array.isArray(store.referrers)
            ? store.referrers.find((r) => r && r.id === lead.referrerId) || null
            : null;
        if (ref) {
          const refVendId = ref.partnerType === 'embajador' ? ref.ownerVendedorAccountId : ref.accountId;
          const refVend = findAccountById(refVendId);
          if (refVend && refVend.role === 'vendedor') return refVend;
          const byRefCode = findVendedorByTag(ref.code);
          if (byRefCode) return byRefCode;
        }
      }
      if (lead.referralCode) {
        const byLeadRef = findVendedorByTag(lead.referralCode);
        if (byLeadRef) return byLeadRef;
      }
    }
  }

  if (alert.referralCode) {
    const normCode = normalizeReferralCode(alert.referralCode);
    const ref = normCode
      ? lookupIndex?.referrersByCode
        ? lookupIndex.referrersByCode.get(normCode) || null
        : store && Array.isArray(store.referrers)
          ? store.referrers.find((r) => r && normalizeReferralCode(r.code) === normCode) || null
          : null
      : null;
    if (ref) {
      const refVendId = ref.partnerType === 'embajador' ? ref.ownerVendedorAccountId : ref.accountId;
      const refVend = findAccountById(refVendId);
      if (refVend && refVend.role === 'vendedor') return refVend;
    }
    const byAlertRef = findVendedorByTag(alert.referralCode);
    if (byAlertRef) return byAlertRef;
  }

  if (alert.actorTag) {
    const byActorTag = findVendedorByTag(alert.actorTag);
    if (byActorTag) return byActorTag;
  }

  if (alert.actorName) {
    const cleanName = String(alert.actorName).trim().toLowerCase();
    if (cleanName) {
      const acc = lookupIndex?.accountByName ? lookupIndex.accountByName.get(cleanName) || null : null;
      if (acc && acc.role === 'vendedor') return acc;
      const vendAcc = Array.isArray(accounts)
        ? accounts.find(
            (a) =>
              a &&
              a.role === 'vendedor' &&
              (String(a.username || '').trim().toLowerCase() === cleanName ||
                String(a.displayName || '').trim().toLowerCase() === cleanName)
          ) || null
        : null;
      if (vendAcc) return vendAcc;
    }
  }

  return null;
}

function isRapidLeadBypassHiddenAlert(alert, accounts = [], store = null, lookupIndex = null) {
  if (!alert || typeof alert !== 'object') return false;
  if (alert.metadata && typeof alert.metadata === 'object' && alert.metadata.rapidLeadBypass === true) {
    return true;
  }
  if (!RAPID_LEAD_BYPASS_ALERT_CODES.has(alert.code)) {
    return false;
  }
  const vendedorAcc = resolveSecurityAlertVendedorAccount(alert, accounts, store, lookupIndex);
  if (!vendedorAcc) return false;
  const processControls = store?.settings?.processControls || DEFAULT_PROCESS_CONTROLS;
  return isVendedorRapidLeadBypassEnabled(vendedorAcc, processControls);
}

function filterSecurityAlertsForRole(alerts, sessionOrRole, accounts = [], store = null, lookupIndex = null) {
  const list = Array.isArray(alerts) ? alerts : [];
  const isSessionObj = sessionOrRole && typeof sessionOrRole === 'object';
  const rawRole = isSessionObj ? sessionOrRole.role : sessionOrRole;
  const normalizedRole = rawRole ? normalizeUserRole(rawRole) : null;
  if (normalizedRole === 'ai_manager') {
    return list;
  }
  const nonAiAlerts = list.filter((alert) => !isAiManagerHiddenSecurityAlert(alert));
  const idx =
    lookupIndex ||
    (nonAiAlerts.length > 0
      ? buildLookupIndex({
          accounts,
          referrers: store?.referrers || [],
          leads: store?.leads || [],
          events: store?.events || [],
        })
      : null);
  const nonBypassedAlerts = nonAiAlerts.filter(
    (alert) => !isRapidLeadBypassHiddenAlert(alert, accounts, store, idx)
  );
  if (isSessionObj && normalizedRole === 'lider' && sessionOrRole.userId) {
    const propietarioId = String(sessionOrRole.userId);
    const subordinateDistIds = getSubordinateDistribuidorIds(propietarioId, accounts);
    return nonBypassedAlerts.filter((alert) => {
      const alertLeaderId = getEffectiveSecurityAlertLeaderId(alert, accounts, store, idx);
      if (alertLeaderId === propietarioId) {
        // Own alerts respect this Propietario's own soft-hide (still preserved forensically for AI Manager)
        return !isHiddenFromLeaderSecurityAlert(alert);
      }
      // Forensic supervision: Propietario sees ALL alerts of their subordinate Distribuidores,
      // EVEN IF the Distribuidor deleted/cleared/soft-hid them!
      // (Rapid-lead bypass alerts remain strictly hidden from Propietarios and visible only to AI Manager.)
      if (alertLeaderId && subordinateDistIds.has(alertLeaderId)) {
        return true;
      }
      return false;
    });
  }
  const visibleToLeader = nonBypassedAlerts.filter((alert) => !isHiddenFromLeaderSecurityAlert(alert));
  if (isSessionObj && isOrgLeaderRole(normalizedRole) && sessionOrRole.userId) {
    const leaderId = String(sessionOrRole.userId);
    return visibleToLeader.filter(
      (alert) => getEffectiveSecurityAlertLeaderId(alert, accounts, store, idx) === leaderId
    );
  }
  return visibleToLeader;
}

async function recordActivityLog(input, options = {}) {
  try {
    const entry = normalizeActivityLogRecord({
      ...input,
      id: generateId('act'),
      createdAt: new Date().toISOString(),
    });
    if (!entry) return null;

    if (USE_SUPABASE) {
      const currentFallback = getFallbackActivityLogs();
      saveFallbackActivityLogs([entry, ...currentFallback]);
      if (!activityLogsTableMissing) {
        try {
          await supabaseWriteWithOptionalColumns(
            'activity_logs',
            'POST',
            { Prefer: 'return=minimal' },
            toActivityLogDbRow(entry),
            ['leader_account_id']
          );
        } catch (err) {
          if (isMissingActivityLogsTableError(err)) {
            activityLogsTableMissing = true;
          } else {
            logServerError('recordActivityLog', err);
          }
        }
      }
      return entry;
    }

    if (options.store && typeof options.store === 'object') {
      const prev = Array.isArray(options.store.activityLogs) ? options.store.activityLogs : [];
      options.store.activityLogs = [entry, ...prev].slice(0, MAX_ACTIVITY_LOGS);
      writeStore(options.store);
      return entry;
    }

    const local = ensureStore();
    const prev = Array.isArray(local.activityLogs) ? local.activityLogs : [];
    local.activityLogs = [entry, ...prev].slice(0, MAX_ACTIVITY_LOGS);
    writeStore(local);
    return entry;
  } catch (err) {
    logServerError('recordActivityLog', err);
    return null;
  }
}

// ----------------------------------------------------------------------------
// Supabase REST / RPC Helpers (Server-side only — never exposed to client)
// ----------------------------------------------------------------------------

async function supabaseRest(restPath, init = {}) {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/${restPath}`, {
    ...init,
    signal: init.signal || AbortSignal.timeout(6000),
    headers: {
      apikey: SUPABASE_SECRET_KEY,
      Authorization: `Bearer ${SUPABASE_SECRET_KEY}`,
      'Content-Type': 'application/json',
      ...(init.headers || {}),
    },
  });

  const text = await res.text();
  let data = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = text;
    }
  }

  if (!res.ok) {
    const msg =
      (data && typeof data === 'object' && (data.message || data.error)) ||
      `Supabase HTTP ${res.status}`;
    const err = new Error(msg);
    err.status = res.status;
    err.code = data && typeof data === 'object' ? data.code : undefined;
    err.details = data && typeof data === 'object' ? data.details : undefined;
    err.hint = data && typeof data === 'object' ? data.hint : undefined;
    throw err;
  }

  return data;
}

async function supabaseRpc(fnName, body) {
  return supabaseRest(`rpc/${fnName}`, {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

function mapSettingsRow(row) {
  const defaults = readDefaultStore().settings;
  if (!row) return { ...defaults, pinCode: '' };
  return {
    advisorName: row.advisor_name || defaults.advisorName,
    hostTitle: row.host_title || defaults.hostTitle,
    brandSubtitle: row.brand_subtitle || defaults.brandSubtitle,
    defaultTicketAmount: Number(row.default_ticket_amount ?? defaults.defaultTicketAmount),
    requirePin: Boolean(row.require_pin),
    pinCode: '',
    giftTheme: VALID_GIFT_THEMES.has(row.gift_theme) ? row.gift_theme : 'autumn',
    customBoxColor: row.custom_box_color || '#C88A2B',
    showcaseStyle: VALID_SHOWCASE_STYLES.has(row.showcase_style)
      ? row.showcase_style
      : VALID_SHOWCASE_STYLES.has(memorySettingsFallback.showcaseStyle)
        ? memorySettingsFallback.showcaseStyle
        : defaults.showcaseStyle || 'luminous-gold',
    randomizeGifts:
      typeof row.randomize_gifts === 'boolean'
        ? row.randomize_gifts
        : typeof memorySettingsFallback.randomizeGifts === 'boolean'
          ? memorySettingsFallback.randomizeGifts
          : typeof defaults.randomizeGifts === 'boolean'
            ? defaults.randomizeGifts
            : true,
    referralPrizeRule: sanitizeReferralPrizeRule(
      row.referral_prize_rule ?? memorySettingsFallback.referralPrizeRule,
      defaults.referralPrizeRule || DEFAULT_REFERRAL_PRIZE_RULE
    ),
    processControls: sanitizeProcessControls(
      row.process_controls ?? memoryProcessControls ?? memorySettingsFallback.processControls,
      defaults.processControls || DEFAULT_PROCESS_CONTROLS
    ),
  };
}

function mapGiftRow(row) {
  const hasColumnProbability =
    row.probability !== undefined &&
    row.probability !== null &&
    !(typeof row.probability === 'string' && row.probability.trim() === '');
  const fallbackProbability = memoryGiftProbabilities.has(row.id)
    ? memoryGiftProbabilities.get(row.id)
    : DEFAULT_GIFT_PROBABILITY;

  return {
    id: row.id,
    name: row.name,
    subtitle: row.subtitle || '',
    usageTip:
      typeof row.usage_tip === 'string'
        ? row.usage_tip
        : memoryGiftUsageTips.get(row.id) ?? '',
    tag: row.tag || '',
    visualKey: VALID_VISUAL_KEYS.has(row.visual_key) ? row.visual_key : 'cutlery',
    customImageUrl: row.custom_image_url || undefined,
    accentColor: row.accent_color || '#C88A2B',
    active: Boolean(row.active),
    stockLabel: row.stock_label || 'Disponible',
    probability: hasColumnProbability
      ? sanitizeGiftProbability(row.probability, fallbackProbability)
      : fallbackProbability,
  };
}

function mapLeadRow(row) {
  const category = VALID_CATEGORIES.has(row.category) ? row.category : 'none';
  const memPromo = memoryLeadPromoStates.get(row.id);
  const memWorkflow = memoryLeadWorkflowStates.get(row.id);

  const hasColOutcome = typeof row.call_outcome === 'string' && VALID_CALL_OUTCOMES.has(row.call_outcome);
  const callOutcome = hasColOutcome
    ? row.call_outcome
    : memWorkflow?.callOutcome && VALID_CALL_OUTCOMES.has(memWorkflow.callOutcome)
      ? memWorkflow.callOutcome
      : Boolean(row.called)
        ? 'scheduled'
        : 'pending';
  const called = Boolean(row.called) || callOutcome !== 'pending';
  const calledAt = called ? row.called_at ?? memWorkflow?.calledAt ?? row.created_at ?? null : null;
  const calledBy =
    typeof row.called_by === 'string' && row.called_by.trim()
      ? row.called_by.trim()
      : memWorkflow?.calledBy ?? null;
  const scheduledAt =
    callOutcome === 'scheduled'
      ? row.scheduled_at ?? memWorkflow?.scheduledAt ?? calledAt ?? row.created_at ?? null
      : null;

  const hasColSellerLocked = typeof row.seller_locked === 'boolean';
  const sellerLocked = hasColSellerLocked
    ? row.seller_locked
    : Boolean(memWorkflow?.sellerLocked);
  const sellerConfirmedAt = sellerLocked
    ? row.seller_confirmed_at ?? memWorkflow?.sellerConfirmedAt ?? row.promo_code_invalidated_at ?? null
    : null;
  const sellerConfirmedBy = sellerLocked
    ? (typeof row.seller_confirmed_by === 'string' && row.seller_confirmed_by.trim()
        ? row.seller_confirmed_by.trim()
        : memWorkflow?.sellerConfirmedBy ?? null)
    : null;

  const hasColInvalidated = typeof row.promo_code_invalidated === 'boolean';
  const promoCodeInvalidated = hasColInvalidated
    ? row.promo_code_invalidated || category !== 'none' || sellerLocked
    : memPromo !== undefined
      ? Boolean(memPromo.promoCodeInvalidated) || category !== 'none' || sellerLocked
      : Boolean((category && category !== 'none') || sellerLocked);
  const promoCodeInvalidatedAt = promoCodeInvalidated
    ? row.promo_code_invalidated_at ??
      (memPromo ? memPromo.promoCodeInvalidatedAt : null) ??
      sellerConfirmedAt ??
      (category !== 'none' ? calledAt ?? row.created_at ?? null : null)
    : null;

  const qualification = sanitizeQualification(row.qualification);
  const appointmentTime = sanitizeAppointmentTime(
    row.appointment_time ??
      row.appointmentTime ??
      qualification?.appointmentTime ??
      memWorkflow?.appointmentTime
  );
  const scheduledInHot = Boolean(
    row.scheduled_in_hot ??
      row.scheduledInHot ??
      qualification?.scheduledInHot ??
      memWorkflow?.scheduledInHot
  );
  const rawReposoReason =
    row.reposo_reason ?? row.reposoReason ?? qualification?.reposoReason ?? null;
  const reposoReason =
    typeof rawReposoReason === 'string' && rawReposoReason.trim()
      ? rawReposoReason.trim().slice(0, 500)
      : null;
  const reposoHistory = sanitizeReposoHistory(
    Array.isArray(row.reposo_history)
      ? row.reposo_history
      : Array.isArray(row.reposoHistory)
        ? row.reposoHistory
        : Array.isArray(qualification?.reposoHistory)
          ? qualification.reposoHistory
          : []
  );
  const hasDemo =
    typeof row.has_demo === 'boolean'
      ? row.has_demo
      : typeof memWorkflow?.hasDemo === 'boolean'
        ? memWorkflow.hasDemo
        : category === 'demo' || category === 'ambas';
  const hasOrder =
    typeof row.has_order === 'boolean'
      ? row.has_order
      : typeof memWorkflow?.hasOrder === 'boolean'
        ? memWorkflow.hasOrder
        : category === 'orden' || category === 'ambas';
  const priorityLevel =
    hasDemo || hasOrder
      ? null
      : sanitizePriorityLevel(
          row.priority_level ?? row.priorityLevel ?? qualification?.priorityLevel
        );
  const telemarketingRating = sanitizeTelemarketingRating(
    row.telemarketing_rating ?? row.telemarketingRating ?? qualification?.telemarketingRating
  );
  const rawTeleRatedBy =
    row.telemarketing_rated_by ??
    row.telemarketingRatedBy ??
    qualification?.telemarketingRatedBy ??
    null;
  const telemarketingRatedBy =
    telemarketingRating !== null && typeof rawTeleRatedBy === 'string' && rawTeleRatedBy.trim()
      ? rawTeleRatedBy.trim().slice(0, 120)
      : null;
  const rawTeleRatedAt =
    row.telemarketing_rated_at ??
    row.telemarketingRatedAt ??
    qualification?.telemarketingRatedAt ??
    null;
  const telemarketingRatedAt =
    telemarketingRating !== null && typeof rawTeleRatedAt === 'string' && rawTeleRatedAt.trim()
      ? rawTeleRatedAt.trim().slice(0, 64)
      : null;
  const rawTeleNote =
    row.telemarketing_note ?? row.telemarketingNote ?? qualification?.telemarketingNote ?? null;
  const telemarketingNote =
    typeof rawTeleNote === 'string' && rawTeleNote.trim()
      ? rawTeleNote.trim().slice(0, 800)
      : null;
  const rawTeleNoteBy =
    row.telemarketing_note_by ?? row.telemarketingNoteBy ?? qualification?.telemarketingNoteBy ?? null;
  const telemarketingNoteBy =
    telemarketingNote && typeof rawTeleNoteBy === 'string' && rawTeleNoteBy.trim()
      ? rawTeleNoteBy.trim().slice(0, 120)
      : null;
  const rawTeleNoteAt =
    row.telemarketing_note_at ?? row.telemarketingNoteAt ?? qualification?.telemarketingNoteAt ?? null;
  const telemarketingNoteAt =
    telemarketingNote && typeof rawTeleNoteAt === 'string' && rawTeleNoteAt.trim()
      ? rawTeleNoteAt.trim().slice(0, 64)
      : null;
  const rawNotInterestedReason =
    row.not_interested_reason ??
    row.notInterestedReason ??
    qualification?.notInterestedReason ??
    memWorkflow?.notInterestedReason ??
    null;
  const notInterestedReason =
    typeof rawNotInterestedReason === 'string' && rawNotInterestedReason.trim()
      ? rawNotInterestedReason.trim().slice(0, 500)
      : null;
  const rawNotInterestedAt =
    row.not_interested_at ??
    row.notInterestedAt ??
    qualification?.notInterestedAt ??
    memWorkflow?.notInterestedAt ??
    null;
  const notInterestedAt =
    typeof rawNotInterestedAt === 'string' && rawNotInterestedAt.trim()
      ? rawNotInterestedAt.trim().slice(0, 64)
      : null;
  const rawNotInterestedBy =
    row.not_interested_by ??
    row.notInterestedBy ??
    qualification?.notInterestedBy ??
    memWorkflow?.notInterestedBy ??
    null;
  const notInterestedBy =
    typeof rawNotInterestedBy === 'string' && rawNotInterestedBy.trim()
      ? rawNotInterestedBy.trim().slice(0, 120)
      : null;
  const captureChannel = sanitizeCaptureChannel(
    row.capture_channel ?? row.captureChannel ?? qualification?.captureChannel
  );
  const rawGcalEventId =
    row.google_calendar_event_id ??
    row.googleCalendarEventId ??
    qualification?.googleCalendarEventId ??
    null;
  const googleCalendarEventId =
    typeof rawGcalEventId === 'string' && rawGcalEventId.trim()
      ? rawGcalEventId.trim().slice(0, 160)
      : null;
  const rawSelectedGifts = Array.isArray(row.selected_gifts)
    ? row.selected_gifts
    : Array.isArray(row.selectedGifts)
      ? row.selectedGifts
      : Array.isArray(qualification?.selectedGifts)
        ? qualification.selectedGifts
        : null;
  const sanitizedSelectedGifts = rawSelectedGifts ? sanitizeSelectedGifts(rawSelectedGifts) : [];
  const selectedGifts = sanitizedSelectedGifts.length > 0 ? sanitizedSelectedGifts : null;
  let normalizedQualification =
    selectedGifts && (!qualification || !Array.isArray(qualification.selectedGifts))
      ? { ...(qualification || {}), selectedGifts }
      : qualification;
  if (
    (notInterestedReason && !normalizedQualification?.notInterestedReason) ||
    (notInterestedAt && !normalizedQualification?.notInterestedAt) ||
    (notInterestedBy && !normalizedQualification?.notInterestedBy)
  ) {
    normalizedQualification = {
      ...(normalizedQualification || {}),
      ...(notInterestedReason ? { notInterestedReason } : {}),
      ...(notInterestedAt ? { notInterestedAt } : {}),
      ...(notInterestedBy ? { notInterestedBy } : {}),
    };
  }
  if (
    (hasDemo || hasOrder) &&
    normalizedQualification &&
    typeof normalizedQualification === 'object' &&
    Object.prototype.hasOwnProperty.call(normalizedQualification, 'priorityLevel')
  ) {
    normalizedQualification = { ...normalizedQualification };
    delete normalizedQualification.priorityLevel;
  }

  return {
    id: row.id,
    name: row.name,
    phone: row.phone,
    address: row.address || '',
    acceptedTerms: Boolean(row.accepted_terms),
    giftId: row.gift_id ?? null,
    giftName: row.gift_name ?? null,
    giftVisualKey: row.gift_visual_key ?? null,
    selectedGifts,
    claimCode: row.claim_code,
    called,
    calledAt,
    callOutcome,
    calledBy,
    scheduledAt,
    category,
    orderAmount:
      row.order_amount !== null && row.order_amount !== undefined ? Number(row.order_amount) : null,
    notes: row.notes || '',
    qualification: normalizedQualification,
    promoCodeInvalidated,
    promoCodeInvalidatedAt,
    sellerLocked,
    sellerConfirmedAt,
    sellerConfirmedBy,
    referralCode:
      typeof row.referral_code === 'string' && row.referral_code.trim()
        ? normalizeReferralCode(row.referral_code) || row.referral_code.trim().toUpperCase()
        : null,
    referrerId: typeof row.referrer_id === 'string' && row.referrer_id.trim() ? row.referrer_id.trim() : null,
    referrerName:
      typeof row.referrer_name === 'string' && row.referrer_name.trim() ? row.referrer_name.trim() : null,
    leaderAccountId:
      typeof row.leader_account_id === 'string' && row.leader_account_id.trim()
        ? row.leader_account_id.trim()
        : memWorkflow?.leaderAccountId ?? null,
    ownerVendedorAccountId:
      typeof row.owner_vendedor_account_id === 'string' && row.owner_vendedor_account_id.trim()
        ? row.owner_vendedor_account_id.trim()
        : memWorkflow?.ownerVendedorAccountId ?? null,
    leadSourceType: VALID_LEAD_SOURCE_TYPES.has(row.lead_source_type)
      ? row.lead_source_type
      : row.event_id || row.event_name || memWorkflow?.eventId
        ? 'event'
        : 'general',
    eventId:
      typeof row.event_id === 'string' && row.event_id.trim()
        ? row.event_id.trim()
        : memWorkflow?.eventId ?? null,
    eventName:
      typeof row.event_name === 'string' && row.event_name.trim()
        ? row.event_name.trim()
        : memWorkflow?.eventName ?? null,
    appointmentDate:
      typeof row.appointment_date === 'string' && row.appointment_date.trim()
        ? row.appointment_date.trim()
        : memWorkflow?.appointmentDate ?? null,
    appointmentSlot: VALID_TIME_SLOTS.has(row.appointment_slot)
      ? row.appointment_slot
      : VALID_TIME_SLOTS.has(memWorkflow?.appointmentSlot)
        ? memWorkflow.appointmentSlot
        : null,
    appointmentTime,
    scheduledInHot,
    hasDemo,
    hasOrder,
    orderVerificationStatus: VALID_ORDER_VERIFICATION_STATUSES.has(row.order_verification_status)
      ? row.order_verification_status
      : VALID_ORDER_VERIFICATION_STATUSES.has(memWorkflow?.orderVerificationStatus)
        ? memWorkflow.orderVerificationStatus
        : category === 'orden' || category === 'ambas'
          ? 'pending'
          : 'none',
    orderVerifiedAt: row.order_verified_at ?? memWorkflow?.orderVerifiedAt ?? null,
    orderVerifiedBy:
      typeof row.order_verified_by === 'string' && row.order_verified_by.trim()
        ? row.order_verified_by.trim()
        : memWorkflow?.orderVerifiedBy ?? null,
    reposoReason,
    reposoHistory,
    priorityLevel,
    telemarketingRating,
    telemarketingRatedBy,
    telemarketingRatedAt,
    telemarketingNote,
    telemarketingNoteBy,
    telemarketingNoteAt,
    notInterestedReason,
    notInterestedAt,
    notInterestedBy,
    captureChannel,
    googleCalendarEventId,
    createdAt: row.created_at,
  };
}

function mapQrRow(row) {
  return {
    id: row.id,
    name: row.name,
    targetUrl: row.target_url,
    styleId: VALID_QR_STYLE_IDS.has(row.style_id) ? row.style_id : 'classic-gold',
    dotShape: VALID_QR_DOT_SHAPES.has(row.dot_shape) ? row.dot_shape : 'rounded',
    foregroundColor:
      typeof row.foreground_color === 'string' && HEX_COLOR_RE.test(row.foreground_color.trim())
        ? row.foreground_color.trim()
        : '#22150E',
    backgroundColor:
      typeof row.background_color === 'string' && HEX_COLOR_RE.test(row.background_color.trim())
        ? row.background_color.trim()
        : '#FFFDF9',
    includeLogo: row.include_logo !== false,
    frameText: typeof row.frame_text === 'string' && row.frame_text.trim() ? row.frame_text.trim() : undefined,
    referralCode:
      typeof row.referral_code === 'string' && row.referral_code.trim()
        ? normalizeReferralCode(row.referral_code) || row.referral_code.trim().toUpperCase()
        : null,
    referrerId: typeof row.referrer_id === 'string' && row.referrer_id.trim() ? row.referrer_id.trim() : null,
    accountId:
      typeof row.account_id === 'string' && row.account_id.trim()
        ? row.account_id.trim()
        : memoryQrAccountIds.get(row.id) ?? null,
    leaderAccountId:
      typeof row.leader_account_id === 'string' && row.leader_account_id.trim()
        ? row.leader_account_id.trim()
        : null,
    createdAt: row.created_at,
  };
}

function mapReferrerRow(row) {
  if (!row || typeof row !== 'object') return null;
  const memMeta = memoryReferrerMeta.get(row.id) || null;
  const rawAvatar =
    row.avatar_url !== undefined
      ? row.avatar_url
      : row.avatarUrl !== undefined
        ? row.avatarUrl
        : memoryReferrerAvatars.get(row.id) ?? null;
  const rawAccountId =
    row.account_id !== undefined
      ? row.account_id
      : row.accountId !== undefined
        ? row.accountId
        : memoryReferrerAccountIds.get(row.id) ?? null;
  const rawPartnerType =
    row.partner_type !== undefined
      ? row.partner_type
      : row.partnerType !== undefined
        ? row.partnerType
        : memMeta?.partnerType;
  const rawOwnerId =
    row.owner_vendedor_account_id !== undefined
      ? row.owner_vendedor_account_id
      : row.ownerVendedorAccountId !== undefined
        ? row.ownerVendedorAccountId
        : memMeta?.ownerVendedorAccountId ?? null;
  const rawOwnerName =
    row.owner_vendedor_name !== undefined
      ? row.owner_vendedor_name
      : row.ownerVendedorName !== undefined
        ? row.ownerVendedorName
        : memMeta?.ownerVendedorName ?? null;
  const rawOwnerTag =
    row.owner_vendedor_tag !== undefined
      ? row.owner_vendedor_tag
      : row.ownerVendedorTag !== undefined
        ? row.ownerVendedorTag
        : memMeta?.ownerVendedorTag ?? null;
  const rawEmoji =
    row.emoji !== undefined ? row.emoji : memMeta?.emoji ?? null;
  const rawLeaderAccountId =
    row.leader_account_id !== undefined
      ? row.leader_account_id
      : row.leaderAccountId !== undefined
        ? row.leaderAccountId
        : memMeta?.leaderAccountId ?? null;
  const rawLeaderName =
    row.leader_name !== undefined
      ? row.leader_name
      : row.leaderName !== undefined
        ? row.leaderName
        : memMeta?.leaderName ?? null;

  return normalizeReferrerRecord({
    id: row.id,
    accountId: rawAccountId,
    partnerType: rawPartnerType,
    ownerVendedorAccountId: rawOwnerId,
    ownerVendedorName: rawOwnerName,
    ownerVendedorTag: rawOwnerTag,
    leaderAccountId: rawLeaderAccountId,
    leaderName: rawLeaderName,
    name: row.name,
    code: row.code,
    emoji: rawEmoji,
    avatarUrl: rawAvatar,
    phone: row.phone ?? undefined,
    notes: row.notes ?? undefined,
    active: row.active !== false,
    visitsCount: row.visits_count ?? 0,
    uniqueVisitsCount: row.unique_visits_count ?? 0,
    lastVisitAt: row.last_visit_at ?? null,
    qrStyleId: row.qr_style_id ?? 'classic-gold',
    createdAt: row.created_at,
  });
}

function mapVisitRow(row) {
  if (!row || typeof row !== 'object') return null;
  return normalizeVisitEvent({
    id: row.id,
    referrerId: row.referrer_id ?? null,
    referralCode: row.referral_code,
    visitorId: row.visitor_id ?? 'anon',
    visitedAt: row.visited_at,
  });
}

let extendedGiftsSeedInFlightPromise = null;

async function ensureExtendedGiftsSeededSupabase(store, options = {}) {
  if (!store || typeof store !== 'object') return store;
  const seedResult = computeExtendedGiftsSeed(store);
  if (!seedResult.seeded) {
    return store;
  }

  const requestFn = typeof options.requestFn === 'function' ? options.requestFn : supabaseRest;
  const isDefaultTransport = typeof options.requestFn !== 'function';

  const runSeed = async () => {
    const baseSortOrder = Array.isArray(store.gifts) ? store.gifts.length : 0;
    if (seedResult.missingGifts.length > 0) {
      const rowsToInsert = seedResult.missingGifts.map((gift, idx) => {
        const probability = sanitizeGiftProbability(gift.probability, 0);
        memoryGiftUsageTips.set(gift.id, gift.usageTip || '');
        memoryGiftProbabilities.set(gift.id, probability);
        return {
          id: gift.id,
          name: gift.name,
          subtitle: gift.subtitle,
          usage_tip: gift.usageTip || '',
          tag: gift.tag,
          visual_key: gift.visualKey,
          custom_image_url: gift.customImageUrl || null,
          accent_color: gift.accentColor,
          active: false,
          stock_label: gift.stockLabel,
          probability,
          sort_order: baseSortOrder + idx + 1,
        };
      });
      await supabaseWriteWithOptionalColumns(
        'gifts',
        'POST',
        { Prefer: 'resolution=ignore-duplicates,return=minimal' },
        rowsToInsert,
        ['usage_tip', 'probability'],
        requestFn
      );
    }

    memoryProcessControls = seedResult.nextProcessControls;
    memorySettingsFallback.processControls = seedResult.nextProcessControls;
    if (isDefaultTransport) {
      saveSupabaseOverlay();
    }
    await supabaseWriteWithOptionalColumns(
      'app_settings?id=eq.default',
      'PATCH',
      { Prefer: 'return=minimal' },
      {
        process_controls: seedResult.nextProcessControls,
        updated_at: new Date().toISOString(),
      },
      [
        'gift_theme',
        'custom_box_color',
        'showcase_style',
        'randomize_gifts',
        'referral_prize_rule',
        'process_controls',
      ],
      requestFn
    );

    store.gifts = seedResult.nextGifts;
    store.settings = {
      ...store.settings,
      processControls: seedResult.nextProcessControls,
    };
    return store;
  };

  if (!isDefaultTransport) {
    return runSeed();
  }

  if (extendedGiftsSeedInFlightPromise) {
    try {
      await extendedGiftsSeedInFlightPromise;
      store.gifts = seedResult.nextGifts;
      store.settings = {
        ...store.settings,
        processControls: seedResult.nextProcessControls,
      };
    } catch {
      // Leave store unchanged if the in-flight seed attempt failed
    }
    return store;
  }

  extendedGiftsSeedInFlightPromise = runSeed().finally(() => {
    extendedGiftsSeedInFlightPromise = null;
  });
  return extendedGiftsSeedInFlightPromise;
}

async function fetchSupabaseStore() {
  const defaults = readDefaultStore();
  let qrTableMissing = false;
  let referrersTableMissing = false;
  let visitsTableMissing = false;
  let localAlertsTableMissing = securityAlertsTableMissing;
  let localActivityTableMissing = activityLogsTableMissing;
  let localEventsTableMissing = eventsTableMissing;
  const [
    settingsRows,
    giftRows,
    leadRows,
    qrRows,
    referrerRows,
    visitRows,
    alertRows,
    activityRows,
    eventRows,
  ] = await Promise.all([
    supabaseRest('app_settings?id=eq.default&limit=1'),
    supabaseRest('gifts?order=sort_order.asc,created_at.asc'),
    supabaseRest('leads?order=created_at.desc'),
    supabaseRest('qr_codes?order=created_at.desc').catch((err) => {
      if (isMissingQrTableError(err)) {
        qrTableMissing = true;
      }
      return [];
    }),
    supabaseRest('referrers?order=created_at.desc').catch((err) => {
      if (isMissingReferrersTableError(err)) {
        referrersTableMissing = true;
      }
      return [];
    }),
    supabaseRest('referral_visits?order=visited_at.desc&limit=10000').catch((err) => {
      if (isMissingReferralVisitsTableError(err)) {
        visitsTableMissing = true;
      }
      return [];
    }),
    securityAlertsTableMissing
      ? Promise.resolve([])
      : supabaseRest(`security_alerts?order=created_at.desc&limit=${MAX_SECURITY_ALERTS}`).catch((err) => {
          if (isMissingSecurityAlertsTableError(err)) {
            securityAlertsTableMissing = true;
            localAlertsTableMissing = true;
          }
          return [];
        }),
    activityLogsTableMissing
      ? Promise.resolve([])
      : supabaseRest(`activity_logs?order=created_at.desc&limit=${MAX_ACTIVITY_LOGS}`).catch((err) => {
          if (isMissingActivityLogsTableError(err)) {
            activityLogsTableMissing = true;
            localActivityTableMissing = true;
          }
          return [];
        }),
    eventsTableMissing
      ? Promise.resolve([])
      : supabaseRest('events?order=created_at.desc').catch((err) => {
          if (isMissingEventsTableError(err)) {
            eventsTableMissing = true;
            localEventsTableMissing = true;
          }
          return [];
        }),
  ]);

  const hydratedStore = {
    settings: mapSettingsRow(Array.isArray(settingsRows) ? settingsRows[0] : null),
    gifts:
      Array.isArray(giftRows) && giftRows.length > 0
        ? giftRows.map(mapGiftRow)
        : defaults.gifts.map((g) => normalizeGiftRecord(g, DEFAULT_GIFT_PROBABILITY)),
    leads: Array.isArray(leadRows) ? leadRows.map(mapLeadRow) : [],
    events: localEventsTableMissing
      ? getFallbackEvents()
      : Array.isArray(eventRows)
        ? eventRows.map(mapEventRow).filter(Boolean)
        : [],
    qrHistory: qrTableMissing
      ? getFallbackQrHistory()
      : Array.isArray(qrRows)
        ? qrRows.map(mapQrRow)
        : [],
    referrers: referrersTableMissing
      ? getFallbackReferrers()
      : Array.isArray(referrerRows)
        ? referrerRows.map(mapReferrerRow).filter(Boolean)
        : [],
    visitLog: visitsTableMissing
      ? getFallbackVisitLog()
      : Array.isArray(visitRows)
        ? visitRows.map(mapVisitRow).filter(Boolean)
        : [],
    securityAlerts: localAlertsTableMissing
      ? getFallbackSecurityAlerts()
      : Array.isArray(alertRows)
        ? alertRows.map(mapSecurityAlertRow).filter(Boolean).slice(0, MAX_SECURITY_ALERTS)
        : [],
    activityLogs: localActivityTableMissing
      ? getFallbackActivityLogs()
      : Array.isArray(activityRows)
        ? activityRows.map(mapActivityLogRow).filter(Boolean).slice(0, MAX_ACTIVITY_LOGS)
        : [],
  };

  try {
    await ensureExtendedGiftsSeededSupabase(hydratedStore);
  } catch (err) {
    logServerError('ensureExtendedGiftsSeededSupabase', err);
  }

  return hydratedStore;
}

async function getActiveStore() {
  if (USE_SUPABASE) {
    if (!IS_TESTING && cachedSupabaseStore && Date.now() < cachedSupabaseStoreExpiresAt) {
      return cachedSupabaseStore;
    }
    const freshStore = await fetchSupabaseStore();
    if (!IS_TESTING && freshStore) {
      cachedSupabaseStore = freshStore;
      cachedSupabaseStoreExpiresAt = Date.now() + SUPABASE_READ_CACHE_TTL_MS;
    }
    return freshStore;
  }
  return ensureStore();
}

function getBearerToken(req) {
  const authHeader = req.headers.authorization || '';
  return authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
}

async function getAuthenticatedSession(req) {
  const token = getBearerToken(req);
  if (!token) return null;
  const auth = ensureAuthStore();
  const payload = verifyToken(token, getSigningSecret(auth), 'dsb_session');
  if (!payload) return null;

  const accounts = await fetchAllAuthAccounts();
  if (req && typeof req === 'object') {
    req._resolvedAuthAccounts = accounts;
  }
  const account =
    (payload.userId && accounts.find((a) => a.id === payload.userId)) ||
    (payload.user && accounts.find((a) => a.username.toLowerCase() === String(payload.user).toLowerCase())) ||
    null;

  if (!account || !account.active) {
    return null;
  }

  const tokenVer = typeof payload.tokenVersion === 'number' ? payload.tokenVersion : 1;
  if (tokenVer !== (account.tokenVersion || 1)) {
    return null;
  }

  return {
    userId: account.id,
    user: account.username,
    username: account.username,
    displayName: account.displayName,
    role: account.role,
    tag: account.tag,
    avatarUrl: account.avatarUrl ?? null,
    leaderAccountId: account.leaderAccountId ?? null,
    tokenVersion: account.tokenVersion || 1,
  };
}

async function requireDsbAuth(req, res, next) {
  try {
    const session = await getAuthenticatedSession(req);
    if (!session) {
      return res.status(401).json({
        error: 'Tu sesión expiró o fue cerrada por seguridad. Inicia sesión nuevamente.',
        code: 'SESSION_REVOKED',
      });
    }
    req.dsbSession = session;
    return next();
  } catch {
    return res.status(503).json({ error: 'No se pudo verificar la sesión actual.' });
  }
}

async function requireAdminRole(req, res, next) {
  try {
    const session = req.dsbSession || (await getAuthenticatedSession(req));
    if (!session) {
      return res.status(401).json({
        error: 'Tu sesión expiró o fue cerrada por seguridad. Inicia sesión nuevamente.',
        code: 'SESSION_REVOKED',
      });
    }
    if (!isElevatedAdminRole(session.role)) {
      await recordSecurityAlert({
        code: 'rbac_unauthorized_attempt',
        severity: 'high',
        category: 'access',
        title: 'Intento de acceso no autorizado a ruta administrativa',
        description: `${session.displayName || session.user} (${session.role}) intentó acceder a ${req.method} ${req.originalUrl || req.path} sin permisos de administrador.`,
        actorRole: session.role,
        actorName: session.displayName || session.user,
        actorTag: session.tag || null,
        ipMasked: maskIp(getClientIp(req)),
        metadata: {
          method: req.method,
          path: String(req.originalUrl || req.path || '').slice(0, 160),
          reason: 'admin_route_denied',
        },
      });
      return res.status(403).json({ error: 'Acceso denegado. Permisos administrativos requeridos.' });
    }
    req.dsbSession = session;
    return next();
  } catch {
    return res.status(503).json({ error: 'No se pudo verificar los permisos administrativos.' });
  }
}

function createRequireAiManagerRole(
  deniedMessage = 'Acceso denegado. Esta operación es exclusiva del AI Manager.'
) {
  return async function requireAiManagerRoleMiddleware(req, res, next) {
    try {
      const session = req.dsbSession || (await getAuthenticatedSession(req));
      if (!session) {
        return res.status(401).json({
          error: 'Tu sesión expiró o fue cerrada por seguridad. Inicia sesión nuevamente.',
          code: 'SESSION_REVOKED',
        });
      }
      if (session.role !== 'ai_manager') {
        await recordSecurityAlert({
          code: 'rbac_unauthorized_attempt',
          severity: 'critical',
          category: 'access',
          title: 'Intento de acceso no autorizado a ruta exclusiva de AI Manager',
          description: `${session.displayName || session.user} (${session.role}) intentó acceder a ${req.method} ${req.originalUrl || req.path} sin privilegios de AI Manager.`,
          actorRole: session.role,
          actorName: session.displayName || session.user,
          actorTag: session.tag || null,
          ipMasked: maskIp(getClientIp(req)),
          metadata: {
            method: req.method,
            path: String(req.originalUrl || req.path || '').slice(0, 160),
            reason: 'ai_manager_route_denied',
          },
        });
        return res.status(403).json({ error: deniedMessage });
      }
      req.dsbSession = session;
      return next();
    } catch {
      return res.status(503).json({ error: 'No se pudo verificar los permisos de AI Manager.' });
    }
  };
}

const requireAiManagerRole = createRequireAiManagerRole();
const requireAiManagerForAdminCreds = createRequireAiManagerRole(
  'Solo el AI Manager puede cambiar contraseñas o PINs de cuentas Administradoras.'
);

async function verifyMasterPasswordForMutation(req, res) {
  const bucketKey = getBucketKey(req, 'master');
  const enforceRateLimit = shouldEnforceAuthRateLimit(req);
  const clientIp = getClientIp(req);
  if (enforceRateLimit) {
    const status = checkRateLimit(bucketKey);
    if (status.locked) {
      await recordSecurityAlert(
        {
          code: 'auth_security_event',
          severity: 'critical',
          category: 'access',
          title: 'Llave maestra bloqueada por intentos fallidos',
          description: `Se rechazó un intento con llave maestra bloqueada en ${req.method} ${req.originalUrl || req.path} (${status.retryAfterSeconds}s restantes).`,
          actorRole: req.dsbSession?.role || 'admin',
          actorName: req.dsbSession?.displayName || req.dsbSession?.user || null,
          actorTag: req.dsbSession?.tag || null,
          ipMasked: maskIp(clientIp),
          metadata: {
            scope: 'master_key',
            locked: true,
            retryAfterSeconds: status.retryAfterSeconds,
            path: String(req.originalUrl || req.path || '').slice(0, 120),
          },
        },
        { dedupKey: `auth_lock:master:${clientIp}`, dedupWindowMs: 60 * 1000 }
      );
      res.status(429).json({
        error: `Autorización maestra bloqueada temporalmente (${status.retryAfterSeconds}s).`,
        locked: true,
        retryAfterSeconds: status.retryAfterSeconds,
      });
      return false;
    }
  }

  const candidate =
    typeof req.body?.masterPassword === 'string'
      ? req.body.masterPassword
      : typeof req.headers['x-master-password'] === 'string'
        ? req.headers['x-master-password']
        : '';

  if (!verifyMasterKey(candidate)) {
    if (!enforceRateLimit) {
      res.status(403).json({
        error: 'Llave maestra inválida o requerida para realizar esta operación.',
        remainingAttempts: 4,
      });
      return false;
    }
    const fail = recordFailedAttempt(bucketKey);
    if (fail.locked || fail.count >= 3) {
      await recordSecurityAlert({
        code: 'auth_security_event',
        severity: 'critical',
        category: 'access',
        title: fail.locked
          ? 'Bloqueo de seguridad por intentos fallidos de llave maestra'
          : `Múltiples intentos fallidos de llave maestra (${fail.count})`,
        description: fail.locked
          ? `Se superó el límite de ${MAX_AUTH_ATTEMPTS} intentos de llave maestra desde ${maskIp(clientIp) || 'IP desconocida'}. Acceso bloqueado por 15 minutos.`
          : `Se registraron ${fail.count} intentos consecutivos fallidos de llave maestra en ${req.method} ${req.originalUrl || req.path}.`,
        actorRole: req.dsbSession?.role || 'admin',
        actorName: req.dsbSession?.displayName || req.dsbSession?.user || null,
        actorTag: req.dsbSession?.tag || null,
        ipMasked: maskIp(clientIp),
        metadata: {
          scope: 'master_key',
          failedAttempts: fail.count,
          locked: Boolean(fail.locked),
          path: String(req.originalUrl || req.path || '').slice(0, 120),
        },
      });
    }
    if (!IS_TESTING) {
      await new Promise((r) => setTimeout(r, Math.min(2000, fail.count * 300)));
    }
    res.status(fail.locked ? 429 : 403).json({
      error: fail.locked
        ? 'Llave maestra inválida. Bloqueo preventivo activado por 15 minutos.'
        : `Llave maestra inválida. Intentos restantes: ${fail.remainingAttempts}.`,
      locked: fail.locked,
      retryAfterSeconds: fail.retryAfterSeconds,
      remainingAttempts: fail.remainingAttempts,
    });
    return false;
  }

  if (enforceRateLimit) clearAttempts(bucketKey);
  return true;
}

async function verifyCurrentAdminPasswordForMutation(req, res, candidateOverride) {
  if (req.dsbSession?.role === 'ai_manager') {
    return true;
  }
  const bucketKey = getBucketKey(req, 'admin_action');
  const enforceRateLimit = shouldEnforceAuthRateLimit(req);
  const clientIp = getClientIp(req);
  if (enforceRateLimit) {
    const status = checkRateLimit(bucketKey);
    if (status.locked) {
      await recordSecurityAlert(
        {
          code: 'auth_security_event',
          severity: 'critical',
          category: 'access',
          title: 'Contraseña de administrador bloqueada por intentos fallidos',
          description: `Se rechazó un intento administrativo bloqueado en ${req.method} ${req.originalUrl || req.path} (${status.retryAfterSeconds}s restantes).`,
          actorRole: req.dsbSession?.role || 'admin',
          actorName: req.dsbSession?.displayName || req.dsbSession?.user || null,
          actorTag: req.dsbSession?.tag || null,
          ipMasked: maskIp(clientIp),
          metadata: {
            scope: 'admin_action',
            locked: true,
            retryAfterSeconds: status.retryAfterSeconds,
            path: String(req.originalUrl || req.path || '').slice(0, 120),
          },
        },
        { dedupKey: `auth_lock:admin_action:${clientIp}`, dedupWindowMs: 60 * 1000 }
      );
      res.status(429).json({
        error: `Autorización administrativa bloqueada temporalmente (${status.retryAfterSeconds}s).`,
        locked: true,
        retryAfterSeconds: status.retryAfterSeconds,
        remainingAttempts: 0,
      });
      return false;
    }
  }

  let accounts;
  try {
    accounts = await fetchAllAuthAccounts();
  } catch (err) {
    logServerError('verifyCurrentAdminPasswordForMutation', err);
    res.status(503).json({
      error: 'No se pudo verificar la contraseña de administrador.',
    });
    return false;
  }

  const session = req.dsbSession;
  const sessionUsername = session?.username || session?.user || '';
  const currentAdmin =
    (session?.userId && accounts.find((a) => a.id === session.userId)) ||
    (sessionUsername &&
      accounts.find((a) => a.username.toLowerCase() === String(sessionUsername).toLowerCase())) ||
    null;

  if (!currentAdmin || !currentAdmin.active || !isOrgLeaderRole(currentAdmin.role)) {
    res.status(401).json({
      error: 'Tu sesión de administrador no es válida o fue desactivada. Vuelve a iniciar sesión.',
      locked: false,
      retryAfterSeconds: 0,
    });
    return false;
  }

  const candidate =
    candidateOverride !== undefined
      ? typeof candidateOverride === 'string'
        ? candidateOverride
        : ''
      : typeof req.body?.adminPassword === 'string' && req.body.adminPassword.length > 0
        ? req.body.adminPassword
        : typeof req.body?.masterPassword === 'string' && req.body.masterPassword.length > 0
          ? req.body.masterPassword
          : typeof req.headers['x-admin-password'] === 'string' && req.headers['x-admin-password'].length > 0
            ? req.headers['x-admin-password']
            : typeof req.headers['x-master-password'] === 'string' && req.headers['x-master-password'].length > 0
              ? req.headers['x-master-password']
              : '';

  const matches =
    candidate.length > 0 &&
    (await verifyStoredSecret(candidate, currentAdmin.passwordHash, currentAdmin.passwordSalt));

  if (!matches) {
    if (!enforceRateLimit) {
      res.status(401).json({
        error: 'Contraseña de administrador incorrecta. Ingresa la contraseña de tu cuenta actual.',
        locked: false,
        retryAfterSeconds: 0,
        remainingAttempts: 4,
      });
      return false;
    }
    const fail = recordFailedAttempt(bucketKey);
    if (fail.locked || fail.count >= 3) {
      await recordSecurityAlert({
        code: 'auth_security_event',
        severity: 'critical',
        category: 'access',
        title: fail.locked
          ? 'Bloqueo de seguridad por intentos fallidos de contraseña de administrador'
          : `Múltiples intentos fallidos de contraseña de administrador (${fail.count})`,
        description: fail.locked
          ? `Se superó el límite de ${MAX_AUTH_ATTEMPTS} intentos de contraseña administrativa para ${currentAdmin.username} desde ${maskIp(clientIp) || 'IP desconocida'}. Acceso bloqueado por 15 minutos.`
          : `Se registraron ${fail.count} intentos consecutivos fallidos de contraseña administrativa para ${currentAdmin.username} en ${req.method} ${req.originalUrl || req.path}.`,
        actorRole: currentAdmin.role,
        actorName: currentAdmin.displayName || currentAdmin.username,
        actorTag: currentAdmin.tag || null,
        ipMasked: maskIp(clientIp),
        metadata: {
          scope: 'admin_action',
          username: currentAdmin.username,
          failedAttempts: fail.count,
          locked: Boolean(fail.locked),
          path: String(req.originalUrl || req.path || '').slice(0, 120),
        },
      });
    }
    if (!IS_TESTING) {
      await new Promise((r) => setTimeout(r, Math.min(2000, fail.count * 300)));
    }
    res.status(fail.locked ? 429 : 401).json({
      error: fail.locked
        ? 'Contraseña de administrador incorrecta. Bloqueo preventivo activado por 15 minutos.'
        : `Contraseña de administrador incorrecta. Ingresa la contraseña de tu cuenta actual. Intentos restantes: ${fail.remainingAttempts}.`,
      locked: fail.locked,
      retryAfterSeconds: fail.retryAfterSeconds,
      remainingAttempts: fail.remainingAttempts,
    });
    return false;
  }

  if (enforceRateLimit) clearAttempts(bucketKey);
  return true;
}

async function verifyAnyAdminPassword(candidate) {
  if (typeof candidate !== 'string' || !candidate) return false;
  return verifyAdminPassword(candidate);
}

// ----------------------------------------------------------------------------
// Multi-Leader Isolation & Legacy Ownership Resolution Helpers
// ----------------------------------------------------------------------------

function buildLookupIndex({ accounts = [], referrers = [], leads = [], events = [] } = {}) {
  const accountsById = new Map();
  const vendedorByTag = new Map();
  const accountByTag = new Map();
  const accountByName = new Map();

  if (Array.isArray(accounts)) {
    for (const a of accounts) {
      if (!a || typeof a !== 'object') continue;
      if (a.id && !accountsById.has(a.id)) accountsById.set(a.id, a);
      const normTag = normalizeReferralCode(a.tag);
      if (normTag) {
        if (!accountByTag.has(normTag)) accountByTag.set(normTag, a);
        if (a.role === 'vendedor' && !vendedorByTag.has(normTag)) {
          vendedorByTag.set(normTag, a);
        }
      }
      const lowerUser = String(a.username || '').trim().toLowerCase();
      if (lowerUser && !accountByName.has(lowerUser)) accountByName.set(lowerUser, a);
      const lowerDisp = String(a.displayName || '').trim().toLowerCase();
      if (lowerDisp && !accountByName.has(lowerDisp)) accountByName.set(lowerDisp, a);
    }
  }

  const referrersById = new Map();
  const referrersByCode = new Map();
  const nonEmbajadorRefByAccountId = new Map();
  const nonEmbajadorRefByRawCode = new Map();
  const nonEmbajadorRefByCode = new Map();
  const embajadorById = new Map();
  const embajadorByCode = new Map();
  const embajadoresByOwnerId = new Map();

  if (Array.isArray(referrers)) {
    for (const r of referrers) {
      if (!r || typeof r !== 'object') continue;
      if (r.id && !referrersById.has(r.id)) referrersById.set(r.id, r);
      const normCode = normalizeReferralCode(r.code);
      if (normCode && !referrersByCode.has(normCode)) referrersByCode.set(normCode, r);
      if (r.partnerType === 'embajador') {
        if (r.id && !embajadorById.has(r.id)) embajadorById.set(r.id, r);
        if (normCode && !embajadorByCode.has(normCode)) embajadorByCode.set(normCode, r);
        if (r.ownerVendedorAccountId) {
          let list = embajadoresByOwnerId.get(r.ownerVendedorAccountId);
          if (!list) {
            list = [];
            embajadoresByOwnerId.set(r.ownerVendedorAccountId, list);
          }
          list.push(r);
        }
      } else {
        if (r.accountId && !nonEmbajadorRefByAccountId.has(r.accountId)) {
          nonEmbajadorRefByAccountId.set(r.accountId, r);
        }
        if (r.code && !nonEmbajadorRefByRawCode.has(r.code)) {
          nonEmbajadorRefByRawCode.set(r.code, r);
        }
        if (normCode && !nonEmbajadorRefByCode.has(normCode)) {
          nonEmbajadorRefByCode.set(normCode, r);
        }
      }
    }
  }

  const leadsById = new Map();
  if (Array.isArray(leads)) {
    for (const l of leads) {
      if (l && l.id && !leadsById.has(l.id)) leadsById.set(l.id, l);
    }
  }

  const eventsById = new Map();
  if (Array.isArray(events)) {
    for (const e of events) {
      if (e && e.id && !eventsById.has(e.id)) eventsById.set(e.id, e);
    }
  }

  return {
    accountsById,
    vendedorByTag,
    accountByTag,
    accountByName,
    referrersById,
    referrersByCode,
    nonEmbajadorRefByAccountId,
    nonEmbajadorRefByRawCode,
    nonEmbajadorRefByCode,
    embajadorById,
    embajadorByCode,
    embajadoresByOwnerId,
    leadsById,
    eventsById,
    defaultLegacyLeaderId: resolveDefaultLegacyLeaderId(accounts),
  };
}

function resolveDefaultLegacyLeaderId(accounts = [], lookupIndex = null) {
  if (lookupIndex) return lookupIndex.defaultLegacyLeaderId;
  if (!Array.isArray(accounts) || accounts.length === 0) return null;
  const activeLeaders = accounts.filter(
    (a) => a && isOrgLeaderRole(a.role) && a.active !== false
  );
  const kevin = activeLeaders.find(
    (a) => String(a.username || '').trim().toLowerCase() === 'kevinykaren'
  );
  if (kevin) return kevin.id;
  if (activeLeaders.length > 0) return activeLeaders[0].id;
  const anyLeader = accounts.find((a) => a && isOrgLeaderRole(a.role));
  return anyLeader ? anyLeader.id : null;
}

function getLeaderNameById(leaderId, accounts = [], lookupIndex = null) {
  if (!leaderId) return null;
  const leader = lookupIndex
    ? lookupIndex.accountsById.get(leaderId) || null
    : Array.isArray(accounts)
      ? accounts.find((a) => a && a.id === leaderId) || null
      : null;
  return leader ? leader.displayName || leader.username || null : null;
}

function getEffectiveAccountLeaderId(account, accounts = [], lookupIndex = null) {
  if (!account || typeof account !== 'object') return null;
  if (isOrgLeaderRole(account.role)) return account.id;
  if (account.role === 'ai_manager') return null;
  if (typeof account.leaderAccountId === 'string' && account.leaderAccountId.trim()) {
    return account.leaderAccountId.trim();
  }
  if (account.role === 'telemarketing') {
    // Explicit null means Global Telemarketing (visible/managed by AI Manager, sees all leaders)
    return null;
  }
  return resolveDefaultLegacyLeaderId(accounts, lookupIndex);
}

function getEffectiveReferrerLeaderId(referrer, accounts = [], lookupIndex = null) {
  if (!referrer || typeof referrer !== 'object') return null;
  if (typeof referrer.leaderAccountId === 'string' && referrer.leaderAccountId.trim()) {
    return referrer.leaderAccountId.trim();
  }
  const ownerId =
    referrer.partnerType === 'embajador'
      ? referrer.ownerVendedorAccountId
      : referrer.accountId;
  if (ownerId) {
    const ownerAcc = lookupIndex
      ? lookupIndex.accountsById.get(ownerId) || null
      : Array.isArray(accounts)
        ? accounts.find((a) => a && a.id === ownerId) || null
        : null;
    if (ownerAcc) return getEffectiveAccountLeaderId(ownerAcc, accounts, lookupIndex);
  }
  if (referrer.partnerType !== 'embajador' && referrer.code) {
    const normCode = normalizeReferralCode(referrer.code);
    const byTag = normCode
      ? lookupIndex
        ? lookupIndex.vendedorByTag.get(normCode) || null
        : Array.isArray(accounts)
          ? accounts.find(
              (a) => a && a.role === 'vendedor' && normalizeReferralCode(a.tag) === normCode
            ) || null
          : null
      : null;
    if (byTag) return getEffectiveAccountLeaderId(byTag, accounts, lookupIndex);
  }
  return resolveDefaultLegacyLeaderId(accounts, lookupIndex);
}

function getEffectiveLeadLeaderId(lead, accounts = [], referrers = [], lookupIndex = null) {
  if (!lead || typeof lead !== 'object') return null;
  if (typeof lead.leaderAccountId === 'string' && lead.leaderAccountId.trim()) {
    return lead.leaderAccountId.trim();
  }
  if (lead.ownerVendedorAccountId) {
    const ownerAcc = lookupIndex
      ? lookupIndex.accountsById.get(lead.ownerVendedorAccountId) || null
      : Array.isArray(accounts)
        ? accounts.find((a) => a && a.id === lead.ownerVendedorAccountId) || null
        : null;
    if (ownerAcc) return getEffectiveAccountLeaderId(ownerAcc, accounts, lookupIndex);
  }
  if (lead.referrerId || lead.referralCode) {
    const normCode = normalizeReferralCode(lead.referralCode);
    let matchedRef = null;
    if (lookupIndex) {
      matchedRef =
        (lead.referrerId && lookupIndex.referrersById.get(lead.referrerId)) ||
        (normCode && lookupIndex.referrersByCode.get(normCode)) ||
        null;
    } else if (Array.isArray(referrers)) {
      matchedRef =
        referrers.find(
          (r) =>
            r &&
            ((lead.referrerId && r.id === lead.referrerId) ||
              (normCode && normalizeReferralCode(r.code) === normCode))
        ) || null;
    }
    if (matchedRef) return getEffectiveReferrerLeaderId(matchedRef, accounts, lookupIndex);
  }
  if (lead.referralCode) {
    const normCode = normalizeReferralCode(lead.referralCode);
    const byTag = normCode
      ? lookupIndex
        ? lookupIndex.vendedorByTag.get(normCode) || null
        : Array.isArray(accounts)
          ? accounts.find(
              (a) => a && a.role === 'vendedor' && normalizeReferralCode(a.tag) === normCode
            ) || null
          : null
      : null;
    if (byTag) return getEffectiveAccountLeaderId(byTag, accounts, lookupIndex);
  }
  return resolveDefaultLegacyLeaderId(accounts, lookupIndex);
}

function getEffectiveQrLeaderId(qr, accounts = [], referrers = [], lookupIndex = null) {
  if (!qr || typeof qr !== 'object') return null;
  if (typeof qr.leaderAccountId === 'string' && qr.leaderAccountId.trim()) {
    return qr.leaderAccountId.trim();
  }
  if (qr.accountId) {
    const ownerAcc = lookupIndex
      ? lookupIndex.accountsById.get(qr.accountId) || null
      : Array.isArray(accounts)
        ? accounts.find((a) => a && a.id === qr.accountId) || null
        : null;
    if (ownerAcc) return getEffectiveAccountLeaderId(ownerAcc, accounts, lookupIndex);
  }
  if (qr.referrerId || qr.referralCode) {
    const normCode = normalizeReferralCode(qr.referralCode);
    let matchedRef = null;
    if (lookupIndex) {
      matchedRef =
        (qr.referrerId && lookupIndex.referrersById.get(qr.referrerId)) ||
        (normCode && lookupIndex.referrersByCode.get(normCode)) ||
        null;
    } else if (Array.isArray(referrers)) {
      matchedRef =
        referrers.find(
          (r) =>
            r &&
            ((qr.referrerId && r.id === qr.referrerId) ||
              (normCode && normalizeReferralCode(r.code) === normCode))
        ) || null;
    }
    if (matchedRef) return getEffectiveReferrerLeaderId(matchedRef, accounts, lookupIndex);
  }
  return resolveDefaultLegacyLeaderId(accounts, lookupIndex);
}

function getEffectiveEventLeaderId(event, accounts = [], lookupIndex = null) {
  if (!event || typeof event !== 'object') return null;
  if (typeof event.leaderAccountId === 'string' && event.leaderAccountId.trim()) {
    return event.leaderAccountId.trim();
  }
  if (event.createdByUserId) {
    const creator = lookupIndex
      ? lookupIndex.accountsById.get(event.createdByUserId) || null
      : Array.isArray(accounts)
        ? accounts.find((a) => a && a.id === event.createdByUserId) || null
        : null;
    if (creator) {
      if (isOrgLeaderRole(creator.role)) return creator.id;
      if (creator.role === 'vendedor' || creator.role === 'telemarketing') {
        return getEffectiveAccountLeaderId(creator, accounts, lookupIndex);
      }
    }
  }
  return resolveDefaultLegacyLeaderId(accounts, lookupIndex);
}

function getEffectiveActivityLeaderId(entry, accounts = [], store = null, lookupIndex = null) {
  if (!entry || typeof entry !== 'object') return null;
  if (typeof entry.leaderAccountId === 'string' && entry.leaderAccountId.trim()) {
    return entry.leaderAccountId.trim();
  }
  if (entry.actorId) {
    const actor = lookupIndex
      ? lookupIndex.accountsById.get(entry.actorId) || null
      : Array.isArray(accounts)
        ? accounts.find((a) => a && a.id === entry.actorId) || null
        : null;
    if (actor) {
      if (isOrgLeaderRole(actor.role)) return actor.id;
      if (actor.role === 'vendedor' || actor.role === 'telemarketing') {
        const lid = getEffectiveAccountLeaderId(actor, accounts, lookupIndex);
        if (lid) return lid;
      }
    }
  }
  if (entry.targetType === 'lead' && entry.targetId) {
    const lead = lookupIndex
      ? lookupIndex.leadsById.get(entry.targetId) || null
      : store && Array.isArray(store.leads)
        ? store.leads.find((l) => l && l.id === entry.targetId) || null
        : null;
    if (lead) return getEffectiveLeadLeaderId(lead, accounts, store?.referrers || [], lookupIndex);
  }
  if (entry.targetType === 'account' && entry.targetId) {
    const targetAcc = lookupIndex
      ? lookupIndex.accountsById.get(entry.targetId) || null
      : Array.isArray(accounts)
        ? accounts.find((a) => a && a.id === entry.targetId) || null
        : null;
    if (targetAcc) return getEffectiveAccountLeaderId(targetAcc, accounts, lookupIndex);
  }
  if (entry.targetType === 'referrer' && entry.targetId) {
    const ref = lookupIndex
      ? lookupIndex.referrersById.get(entry.targetId) || null
      : store && Array.isArray(store.referrers)
        ? store.referrers.find((r) => r && r.id === entry.targetId) || null
        : null;
    if (ref) return getEffectiveReferrerLeaderId(ref, accounts, lookupIndex);
  }
  if (entry.targetType === 'event' && entry.targetId) {
    const ev = lookupIndex
      ? lookupIndex.eventsById.get(entry.targetId) || null
      : store && Array.isArray(store.events)
        ? store.events.find((e) => e && e.id === entry.targetId) || null
        : null;
    if (ev) return getEffectiveEventLeaderId(ev, accounts, lookupIndex);
  }
  return resolveDefaultLegacyLeaderId(accounts, lookupIndex);
}

function getEffectiveSecurityAlertLeaderId(alert, accounts = [], store = null, lookupIndex = null) {
  if (!alert || typeof alert !== 'object') return null;
  if (typeof alert.leaderAccountId === 'string' && alert.leaderAccountId.trim()) {
    return alert.leaderAccountId.trim();
  }
  if (alert.leadId) {
    const lead = lookupIndex
      ? lookupIndex.leadsById.get(alert.leadId) || null
      : store && Array.isArray(store.leads)
        ? store.leads.find((l) => l && l.id === alert.leadId) || null
        : null;
    if (lead) return getEffectiveLeadLeaderId(lead, accounts, store?.referrers || [], lookupIndex);
  }
  if (alert.referralCode) {
    const normCode = normalizeReferralCode(alert.referralCode);
    const ref = normCode
      ? lookupIndex
        ? lookupIndex.referrersByCode.get(normCode) || null
        : store && Array.isArray(store.referrers)
          ? store.referrers.find((r) => r && normalizeReferralCode(r.code) === normCode) || null
          : null
      : null;
    if (ref) return getEffectiveReferrerLeaderId(ref, accounts, lookupIndex);
  }
  if (alert.actorTag) {
    const normTag = normalizeReferralCode(alert.actorTag);
    const acc = normTag
      ? lookupIndex
        ? lookupIndex.accountByTag.get(normTag) || null
        : Array.isArray(accounts)
          ? accounts.find((a) => a && normalizeReferralCode(a.tag) === normTag) || null
          : null
      : null;
    if (acc) {
      if (isOrgLeaderRole(acc.role)) return acc.id;
      const lid = getEffectiveAccountLeaderId(acc, accounts, lookupIndex);
      if (lid) return lid;
    }
  }
  if (alert.actorName) {
    const cleanName = String(alert.actorName).trim().toLowerCase();
    const acc = cleanName
      ? lookupIndex
        ? lookupIndex.accountByName.get(cleanName) || null
        : Array.isArray(accounts)
          ? accounts.find(
              (a) =>
                a &&
                (String(a.username || '').trim().toLowerCase() === cleanName ||
                  String(a.displayName || '').trim().toLowerCase() === cleanName)
            ) || null
          : null
      : null;
    if (acc) {
      if (isOrgLeaderRole(acc.role)) return acc.id;
      const lid = getEffectiveAccountLeaderId(acc, accounts, lookupIndex);
      if (lid) return lid;
    }
  }
  return resolveDefaultLegacyLeaderId(accounts, lookupIndex);
}

function deriveLeadCategoryFromFlags(callOutcome, hasDemo, hasOrder) {
  if (callOutcome !== 'scheduled') return 'none';
  if (hasDemo && hasOrder) return 'ambas';
  if (hasOrder) return 'orden';
  if (hasDemo) return 'demo';
  return 'cita';
}

async function verifyLeaderPasswordWithRateLimit(
  req,
  res,
  { candidatePassword, targetLeaderId, accounts = [], scope = 'admin_action', errorMessage, errorCode = 'INVALID_ADMIN_PASSWORD' }
) {
  const enforceRateLimit = shouldEnforceAuthRateLimit(req);
  const bucketKey = getBucketKey(req, scope);
  if (enforceRateLimit) {
    const status = checkRateLimit(bucketKey);
    if (status.locked) {
      res.status(429).json({
        error: `Autorización administrativa bloqueada temporalmente (${status.retryAfterSeconds}s).`,
        locked: true,
        retryAfterSeconds: status.retryAfterSeconds,
        remainingAttempts: 0,
      });
      return false;
    }
  }
  const okPass =
    typeof candidatePassword === 'string' &&
    candidatePassword.length > 0 &&
    (await verifyLeaderOrAiManagerPassword(candidatePassword, targetLeaderId, accounts));
  if (!okPass) {
    if (enforceRateLimit) {
      const fail = recordFailedAttempt(bucketKey);
      if (fail.locked) {
        res.status(429).json({
          error: 'Contraseña incorrecta. Bloqueo preventivo activado por 15 minutos.',
          locked: true,
          retryAfterSeconds: fail.retryAfterSeconds,
          remainingAttempts: 0,
          code: errorCode,
        });
        return false;
      }
      res.status(403).json({
        error: errorMessage,
        code: errorCode,
        remainingAttempts: fail.remainingAttempts,
      });
      return false;
    }
    res.status(403).json({
      error: errorMessage,
      code: errorCode,
    });
    return false;
  }
  if (enforceRateLimit) clearAttempts(bucketKey);
  return true;
}

async function verifyLeaderOrAiManagerPassword(candidate, targetLeaderId, accounts = []) {
  if (typeof candidate !== 'string' || !candidate) return false;
  const list = Array.isArray(accounts) && accounts.length > 0 ? accounts : await fetchAllAuthAccounts();
  // Verify the owning active Propietario/Distribuidor ('lider' or 'admin') login password OR ANY active 'ai_manager' account's login password.
  // NEVER accept another unrelated Propietario/Distribuidor's password.
  const allowedAccounts = list.filter((a) => {
    if (!a || a.active === false) return false;
    if (a.role === 'ai_manager') return true;
    if (isOrgLeaderRole(a.role) && targetLeaderId && String(a.id) === String(targetLeaderId)) {
      return true;
    }
    return false;
  });
  for (const acc of allowedAccounts) {
    if (await verifyStoredSecret(candidate, acc.passwordHash, acc.passwordSalt)) {
      return true;
    }
  }
  return false;
}

function accountBelongsToLeader(targetAccount, leaderId, accounts = []) {
  if (!targetAccount || !leaderId) return false;
  const leaderStr = String(leaderId);
  if (String(targetAccount.id) === leaderStr) return true;
  if (isElevatedAdminRole(targetAccount.role)) return false;
  if (targetAccount.role === 'telemarketing') {
    return (
      typeof targetAccount.leaderAccountId === 'string' &&
      targetAccount.leaderAccountId.trim() === leaderStr
    );
  }
  return getEffectiveAccountLeaderId(targetAccount, accounts) === leaderStr;
}

function isDistribuidorSupervisedByPropietario(account, propietarioId) {
  if (!account || !propietarioId) return false;
  if (account.role !== 'admin') return false;
  const propStr = String(propietarioId);
  const rawLeaderId =
    typeof account.leaderAccountId === 'string' && account.leaderAccountId.trim()
      ? account.leaderAccountId.trim()
      : null;
  return !rawLeaderId || rawLeaderId === propStr;
}

function getPropietarioEligibleDistribuidorIds(propietarioId, accounts = []) {
  if (!propietarioId || !Array.isArray(accounts)) return [];
  return accounts
    .filter(
      (a) =>
        a &&
        a.active !== false &&
        isDistribuidorSupervisedByPropietario(a, propietarioId)
    )
    .map((a) => a.id);
}

function getPropietarioEmbajadorQrEligibleOrgIds(
  propietarioId,
  accounts = [],
  authorizedCrossDistribuidorTransferIds = []
) {
  const propStr = typeof propietarioId === 'string' ? propietarioId.trim() : '';
  if (!propStr) return new Set();
  const eligible = new Set([propStr]);
  const list = Array.isArray(accounts) ? accounts : [];
  for (const acc of list) {
    if (!acc || acc.active === false || acc.role !== 'admin') continue;
    const parentLeaderId =
      typeof acc.leaderAccountId === 'string' && acc.leaderAccountId.trim()
        ? acc.leaderAccountId.trim()
        : null;
    if (parentLeaderId === propStr) {
      eligible.add(acc.id);
    }
  }
  if (
    Array.isArray(authorizedCrossDistribuidorTransferIds) &&
    authorizedCrossDistribuidorTransferIds.includes(propStr)
  ) {
    for (const distId of getPropietarioEligibleDistribuidorIds(propStr, list)) {
      eligible.add(distId);
    }
  }
  return eligible;
}

function filterVisibleAccountsForAdmin(
  accounts,
  session,
  authorizedCrossDistribuidorTransferIds = [],
  authorizedLeaderCreatorIds = []
) {
  if (!Array.isArray(accounts)) return [];
  if (session?.role === 'ai_manager') {
    return accounts.filter(Boolean);
  }
  const selfUserId = session && session.userId ? String(session.userId) : '';
  if (!selfUserId) return [];
  if (session?.role === 'lider') {
    const canManageDistribuidores =
      Array.isArray(authorizedLeaderCreatorIds) &&
      authorizedLeaderCreatorIds.includes(selfUserId);
    const canCrossDist =
      Array.isArray(authorizedCrossDistribuidorTransferIds) &&
      authorizedCrossDistribuidorTransferIds.includes(selfUserId);
    const explicitSubordinateDistIds = new Set(
      accounts
        .filter(
          (a) =>
            a &&
            a.role === 'admin' &&
            typeof a.leaderAccountId === 'string' &&
            a.leaderAccountId.trim() === selfUserId
        )
        .map((a) => a.id)
    );
    const eligibleDistribuidorIds = canCrossDist
      ? new Set(getPropietarioEligibleDistribuidorIds(selfUserId, accounts))
      : null;
    return accounts.filter((a) => {
      if (!a) return false;
      // Self + own vendedores/telemarketing
      if (accountBelongsToLeader(a, selfUserId, accounts)) return true;
      // Supervised Distribuidores are exposed ONLY when Propietario has Distribuidor creation/management OR cross-Distribuidor lead transfer enabled
      // NEVER another Propietario (role === 'lider'), NEVER ai_manager, NEVER another Propietario's Distribuidor
      if (
        (canManageDistribuidores || canCrossDist) &&
        isDistribuidorSupervisedByPropietario(a, selfUserId)
      ) {
        return true;
      }
      // When Distribuidor management is enabled, also expose vendedores of explicitly subordinate Distribuidores for Embajador/QR linking
      if (canManageDistribuidores && a.role === 'vendedor') {
        for (const subDistId of explicitSubordinateDistIds) {
          if (accountBelongsToLeader(a, subDistId, accounts)) return true;
        }
      }
      // When authorized for cross-Distribuidor transfers, also expose vendedores/telemarketing under eligible Distribuidores
      if (eligibleDistribuidorIds && (a.role === 'vendedor' || a.role === 'telemarketing')) {
        for (const distId of eligibleDistribuidorIds) {
          if (accountBelongsToLeader(a, distId, accounts)) return true;
        }
      }
      return false;
    });
  }
  return accounts.filter((a) => a && accountBelongsToLeader(a, selfUserId, accounts));
}

function getOwnedEmbajadoresForVendedor(session, allReferrers = []) {
  if (!session?.userId || !Array.isArray(allReferrers)) return [];
  return allReferrers.filter(
    (r) => r && r.partnerType === 'embajador' && r.ownerVendedorAccountId === session.userId
  );
}

function leadBelongsToVendedor(lead, session, linkedReferrer, allReferrers = [], lookupIndex = null) {
  if (!lead || !session) return false;
  const sessionTag = normalizeReferralCode(session.tag);
  const leadCode = normalizeReferralCode(lead.referralCode);

  // If lead is attributed to a specific Embajador, that Embajador's CURRENT ownerVendedorAccountId is authoritative
  if (lead.referrerId || leadCode) {
    let matchedEmbajador = null;
    if (lookupIndex) {
      matchedEmbajador =
        (lead.referrerId && lookupIndex.embajadorById.get(lead.referrerId)) ||
        (leadCode && lookupIndex.embajadorByCode.get(leadCode)) ||
        null;
    } else if (Array.isArray(allReferrers)) {
      matchedEmbajador =
        allReferrers.find(
          (r) =>
            r &&
            r.partnerType === 'embajador' &&
            ((lead.referrerId && r.id === lead.referrerId) ||
              (leadCode && r.code && normalizeReferralCode(r.code) === leadCode))
        ) || null;
    }
    if (matchedEmbajador) {
      return Boolean(session.userId && matchedEmbajador.ownerVendedorAccountId === session.userId);
    }
  }

  if (sessionTag && leadCode && leadCode === sessionTag) return true;
  if (linkedReferrer && lead.referrerId && lead.referrerId === linkedReferrer.id) return true;
  if (session.userId && lead.ownerVendedorAccountId && lead.ownerVendedorAccountId === session.userId) {
    return true;
  }
  const ownedEmbajadores = lookupIndex
    ? (session.userId && lookupIndex.embajadoresByOwnerId.get(session.userId)) || []
    : getOwnedEmbajadoresForVendedor(session, allReferrers);
  for (const emb of ownedEmbajadores) {
    if (lead.referrerId && lead.referrerId === emb.id) return true;
    if (leadCode && emb.code && leadCode === emb.code) return true;
  }
  return false;
}

function getTelemarketingScopedOrgIds(session, accounts = [], lookupIndex = null) {
  const teleLeaderId =
    typeof session?.leaderAccountId === 'string' && session.leaderAccountId.trim()
      ? session.leaderAccountId.trim()
      : null;
  if (!teleLeaderId) return null; // Global telemarketing sees all
  const teleLeaderAcc = lookupIndex
    ? lookupIndex.accountsById.get(teleLeaderId) || null
    : Array.isArray(accounts)
      ? accounts.find((a) => a && a.id === teleLeaderId) || null
      : null;
  if (teleLeaderAcc?.role === 'lider') {
    const scopedIds = new Set([teleLeaderId]);
    const allAccounts = Array.isArray(accounts) ? accounts : [];
    for (const acc of allAccounts) {
      if (!acc || acc.role !== 'admin') continue;
      const accParentLeaderId =
        typeof acc.leaderAccountId === 'string' && acc.leaderAccountId.trim()
          ? acc.leaderAccountId.trim()
          : null;
      if (accParentLeaderId !== teleLeaderId) continue;
      const hasDedicatedTele = allAccounts.some(
        (t) =>
          t &&
          t.role === 'telemarketing' &&
          t.active !== false &&
          typeof t.leaderAccountId === 'string' &&
          t.leaderAccountId.trim() === acc.id
      );
      if (!hasDedicatedTele) {
        scopedIds.add(acc.id);
      }
    }
    return scopedIds;
  }
  return new Set([teleLeaderId]);
}

// ----------------------------------------------------------------------------
// Google Calendar Integration Engine (Pure node:crypto + fetch, Zero SQL Changes)
// ----------------------------------------------------------------------------

const GOOGLE_CALENDAR_TIMEZONE = 'America/New_York';
const GOOGLE_CALENDAR_SLOT_DEFAULT_TIMES = {
  manana: '10:00',
  tarde: '14:30',
  noche: '19:00',
};
let googleCalendarTokenCache = null;

function resetGoogleCalendarTokenCache() {
  googleCalendarTokenCache = null;
}

function getGoogleCalendarFetch() {
  if (typeof globalThis.__GOOGLE_CALENDAR_FETCH_OVERRIDE__ === 'function') {
    return globalThis.__GOOGLE_CALENDAR_FETCH_OVERRIDE__;
  }
  return fetch;
}

function getGoogleCalendarServiceAccountConfig() {
  let clientEmail = '';
  let privateKey = '';

  const rawJson =
    typeof process.env.GOOGLE_SERVICE_ACCOUNT_JSON === 'string'
      ? process.env.GOOGLE_SERVICE_ACCOUNT_JSON.trim()
      : '';
  if (rawJson) {
    try {
      const parsed = JSON.parse(rawJson);
      if (parsed && typeof parsed === 'object') {
        if (typeof parsed.client_email === 'string') clientEmail = parsed.client_email.trim();
        if (typeof parsed.private_key === 'string') privateKey = parsed.private_key;
      }
    } catch {
      // Fall back to individual env vars if JSON is malformed
    }
  }

  if (!clientEmail && typeof process.env.GOOGLE_CLIENT_EMAIL === 'string') {
    clientEmail = process.env.GOOGLE_CLIENT_EMAIL.trim();
  }
  if (!privateKey && typeof process.env.GOOGLE_PRIVATE_KEY === 'string') {
    privateKey = process.env.GOOGLE_PRIVATE_KEY;
  }

  if (privateKey) {
    privateKey = privateKey.replace(/\\n/g, '\n').trim();
  }

  const configured = Boolean(clientEmail && privateKey);
  return {
    configured,
    clientEmail: clientEmail || null,
    privateKey: privateKey || null,
  };
}

function base64UrlEncodeBuffer(input) {
  const buf = Buffer.isBuffer(input) ? input : Buffer.from(String(input), 'utf8');
  return buf.toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

async function getGoogleCalendarAccessToken(config) {
  if (!config || !config.configured || !config.clientEmail || !config.privateKey) {
    throw new Error('Google Service Account no configurado.');
  }
  const cacheKey = `${config.clientEmail}:${crypto
    .createHash('sha256')
    .update(config.privateKey)
    .digest('hex')
    .slice(0, 16)}`;
  const nowMs = Date.now();
  if (
    googleCalendarTokenCache &&
    googleCalendarTokenCache.cacheKey === cacheKey &&
    googleCalendarTokenCache.expiresAtMs - 60_000 > nowMs
  ) {
    return googleCalendarTokenCache.token;
  }

  const nowSec = Math.floor(nowMs / 1000);
  const headerB64 = base64UrlEncodeBuffer(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const claimB64 = base64UrlEncodeBuffer(
    JSON.stringify({
      iss: config.clientEmail,
      scope: 'https://www.googleapis.com/auth/calendar.events',
      aud: 'https://oauth2.googleapis.com/token',
      iat: nowSec,
      exp: nowSec + 3600,
    })
  );
  const signingInput = `${headerB64}.${claimB64}`;
  const signer = crypto.createSign('RSA-SHA256');
  signer.update(signingInput);
  signer.end();
  const signature = signer.sign(config.privateKey);
  const jwt = `${signingInput}.${base64UrlEncodeBuffer(signature)}`;

  const fetchImpl = getGoogleCalendarFetch();
  const tokenRes = await fetchImpl('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion: jwt,
    }).toString(),
  });
  const tokenData = await tokenRes.json().catch(() => ({}));
  if (!tokenRes.ok || !tokenData.access_token) {
    throw new Error(
      tokenData.error_description ||
        tokenData.error ||
        `Error de autenticación Google OAuth (${tokenRes.status}).`
    );
  }
  const expiresInSec = Number(tokenData.expires_in) || 3500;
  googleCalendarTokenCache = {
    cacheKey,
    token: String(tokenData.access_token),
    expiresAtMs: nowMs + Math.max(120, expiresInSec) * 1000,
  };
  return googleCalendarTokenCache.token;
}

function resolveGoogleCalendarLinkForLeader(leaderId, processControls, accounts = []) {
  if (!leaderId || typeof leaderId !== 'string') return null;
  const links =
    processControls &&
    typeof processControls.googleCalendarLinks === 'object' &&
    processControls.googleCalendarLinks
      ? processControls.googleCalendarLinks
      : {};
  const direct = links[leaderId];
  if (direct && direct.calendarId) {
    return { linkAccountId: leaderId, link: direct };
  }
  const leaderAcc = Array.isArray(accounts)
    ? accounts.find((a) => a && a.id === leaderId) || null
    : null;
  if (
    leaderAcc &&
    leaderAcc.role === 'admin' &&
    typeof leaderAcc.leaderAccountId === 'string' &&
    leaderAcc.leaderAccountId.trim()
  ) {
    const parentId = leaderAcc.leaderAccountId.trim();
    const parentLink = links[parentId];
    if (parentLink && parentLink.calendarId) {
      return { linkAccountId: parentId, link: parentLink };
    }
  }
  return null;
}

function addMinutesToLocalDateTime(dateStr, timeStr, minutesToAdd = 60) {
  const [y, m, d] = dateStr.split('-').map(Number);
  const [hh, mm] = timeStr.split(':').map(Number);
  const baseUtc = new Date(Date.UTC(y, m - 1, d, hh, mm, 0));
  const endUtc = new Date(baseUtc.getTime() + minutesToAdd * 60 * 1000);
  const pad = (n) => String(n).padStart(2, '0');
  const startIsoLocal = `${dateStr}T${pad(hh)}:${pad(mm)}:00`;
  const endIsoLocal = `${endUtc.getUTCFullYear()}-${pad(endUtc.getUTCMonth() + 1)}-${pad(
    endUtc.getUTCDate()
  )}T${pad(endUtc.getUTCHours())}:${pad(endUtc.getUTCMinutes())}:00`;
  return { startIsoLocal, endIsoLocal };
}

function buildGoogleCalendarEventPayload(lead, link, accounts = [], referrers = []) {
  const slotKey = VALID_TIME_SLOTS.has(lead.appointmentSlot) ? lead.appointmentSlot : 'manana';
  const startTime =
    sanitizeAppointmentTime(lead.appointmentTime) ||
    GOOGLE_CALENDAR_SLOT_DEFAULT_TIMES[slotKey] ||
    '10:00';
  const { startIsoLocal, endIsoLocal } = addMinutesToLocalDateTime(
    lead.appointmentDate,
    startTime,
    60
  );

  const qual = lead.qualification && typeof lead.qualification === 'object' ? lead.qualification : {};
  const priorityLabel =
    lead.priorityLevel === 1
      ? 'Nivel 1 · Prioridad Alta (Caliente)'
      : lead.priorityLevel === 2
        ? 'Nivel 2 · Prioridad Estándar'
        : 'Sin prioridad asignada';
  const channelLabel =
    lead.captureChannel === 'qr'
      ? 'Por QR Oficial'
      : lead.captureChannel === 'manual'
        ? 'Registro Manual'
        : lead.captureChannel === 'web'
          ? 'Formulario Web'
          : lead.referralCode
            ? 'Por QR Oficial'
            : 'Formulario Web';

  const ownerVendedor = lead.ownerVendedorAccountId
    ? (Array.isArray(accounts) ? accounts : []).find((a) => a && a.id === lead.ownerVendedorAccountId) ||
      null
    : null;
  const matchedRef =
    lead.referrerId && Array.isArray(referrers)
      ? referrers.find((r) => r && r.id === lead.referrerId) || null
      : null;

  const coords = qual.addressCoords;
  const mapsQuery =
    coords && Number.isFinite(coords.lat) && Number.isFinite(coords.lng)
      ? `${coords.lat},${coords.lng}`
      : lead.address || '';
  const mapsLink = mapsQuery
    ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(mapsQuery)}`
    : '';

  const descLines = [
    `🔥 Cita Royal Prestige · QR Caliente`,
    `Prioridad: ${priorityLabel}`,
    `Cliente: ${lead.name}`,
    `Teléfono: ${lead.phone || 'No registrado'}`,
    `Dirección: ${lead.address || 'No registrada'}${mapsLink ? `\nGoogle Maps: ${mapsLink}` : ''}`,
    `Canal: ${channelLabel}`,
  ];

  if (ownerVendedor || lead.referrerName || lead.referralCode) {
    const attrParts = [];
    if (ownerVendedor) attrParts.push(`Vendedor: ${ownerVendedor.displayName || ownerVendedor.username}`);
    if (matchedRef?.partnerType === 'embajador') {
      attrParts.push(`Embajador: ${matchedRef.name} (${matchedRef.code})`);
    } else if (lead.referrerName) {
      attrParts.push(`Referido/QR: ${lead.referrerName}${lead.referralCode ? ` (${lead.referralCode})` : ''}`);
    } else if (lead.referralCode) {
      attrParts.push(`QR: ${lead.referralCode}`);
    }
    descLines.push(attrParts.join(' · '));
  }

  if (lead.leadSourceType === 'event' && lead.eventName) {
    descLines.push(`Evento: ${lead.eventName}`);
  }

  const assignedGiftsList = sanitizeSelectedGifts(
    Array.isArray(lead.selectedGifts) && lead.selectedGifts.length > 0
      ? lead.selectedGifts
      : Array.isArray(qual.selectedGifts) && qual.selectedGifts.length > 0
        ? qual.selectedGifts
        : []
  );
  const assignedGiftNames =
    assignedGiftsList.length > 0
      ? assignedGiftsList.map((g) => g.name).filter(Boolean)
      : typeof lead.giftName === 'string' && lead.giftName.trim()
        ? [lead.giftName.trim()]
        : [];
  if (assignedGiftNames.length > 0) {
    descLines.push(`Regalo(s): ${assignedGiftNames.join(', ')}`);
  }

  const qualParts = [];
  if (qual.whoCooks) qualParts.push(`Cocina: ${qual.whoCooks}`);
  if (qual.householdWorkStatus) {
    const workLabel =
      qual.householdWorkStatus === 'ambos'
        ? 'Trabajan los dos'
        : qual.householdWorkStatus === 'uno_solo'
          ? 'Trabaja uno solo'
          : qual.householdWorkStatus;
    qualParts.push(`Trabajo hogar: ${workLabel}`);
  }
  if (qual.waterSource) {
    const waterLabel =
      qual.waterSource === 'compran'
        ? 'Compran agua'
        : qual.waterSource === 'llave'
          ? 'Llave / grifo / sink / plumilla'
          : qual.waterSource;
    qualParts.push(`Agua: ${waterLabel}`);
  }
  if (qual.preferredTimeSlot) qualParts.push(`Horario pref.: ${qual.preferredTimeSlot}`);
  if (qual.decisionMaker) qualParts.push(`Decisiones: ${qual.decisionMaker}`);
  if (qual.desiredProduct) qualParts.push(`Interés: ${qual.desiredProduct}`);
  if (qual.usesGoldenTicket) {
    const articles = Array.isArray(qual.goldenTicketArticles) && qual.goldenTicketArticles.length > 0
      ? qual.goldenTicketArticles.join(' + ')
      : qual.goldenTicketArticle || 'Sí';
    qualParts.push(`Boleto Dorado: ${articles}`);
  }
  const effectiveTeleRating = sanitizeTelemarketingRating(
    lead.telemarketingRating ?? qual.telemarketingRating
  );
  if (effectiveTeleRating !== null) {
    qualParts.push(`Calificación TM: ★ ${effectiveTeleRating}/5`);
  }
  if (qualParts.length > 0) {
    descLines.push(`Cualificación: ${qualParts.join(' | ')}`);
  }

  if (lead.notes && lead.notes.trim()) {
    descLines.push(`Nota del cliente: ${lead.notes.trim()}`);
  }
  if (lead.telemarketingNote && lead.telemarketingNote.trim()) {
    descLines.push(
      `Nota de Telemarketing${lead.telemarketingNoteBy ? ` (${lead.telemarketingNoteBy})` : ''}: ${lead.telemarketingNote.trim()}`
    );
  }
  if (lead.claimCode) {
    descLines.push(`Código de reclamo: ${lead.claimCode}`);
  }

  const primaryReminder = Number(link.reminderMinutes) || 30;
  const overrides = [{ method: 'popup', minutes: primaryReminder }];
  if (primaryReminder !== 10) {
    overrides.push({ method: 'popup', minutes: 10 });
  }

  const priorityTag = lead.priorityLevel ? ` · Nivel ${lead.priorityLevel}` : '';
  return {
    summary: `Cita Royal Prestige · ${lead.name}${priorityTag}`,
    location: lead.address || undefined,
    description: descLines.join('\n'),
    start: {
      dateTime: startIsoLocal,
      timeZone: GOOGLE_CALENDAR_TIMEZONE,
    },
    end: {
      dateTime: endIsoLocal,
      timeZone: GOOGLE_CALENDAR_TIMEZONE,
    },
    reminders: {
      useDefault: false,
      overrides,
    },
  };
}

function updateStoreGoogleCalendarLinkStatus(store, linkAccountId, patch) {
  if (!store || !linkAccountId) return null;
  const currentControls = sanitizeProcessControls(
    store.settings?.processControls,
    DEFAULT_PROCESS_CONTROLS
  );
  const existing = currentControls.googleCalendarLinks?.[linkAccountId];
  if (!existing) return null;
  const updatedLink = sanitizeGoogleCalendarLinkRecord({
    ...existing,
    ...patch,
  });
  if (!updatedLink) return null;
  const nextControls = sanitizeProcessControls(
    {
      ...currentControls,
      googleCalendarLinks: {
        ...currentControls.googleCalendarLinks,
        [linkAccountId]: updatedLink,
      },
    },
    currentControls
  );
  store.settings = {
    ...store.settings,
    processControls: nextControls,
  };
  if (USE_SUPABASE) {
    memoryProcessControls = nextControls;
    memorySettingsFallback.processControls = nextControls;
  }
  return updatedLink;
}

async function syncLeadAppointmentToGoogleCalendar(lead, store, accounts = [], options = {}) {
  try {
    if (!lead || !store) return { skipped: true, reason: 'invalid_args' };
    const config = getGoogleCalendarServiceAccountConfig();
    if (!config.configured) return { skipped: true, reason: 'not_configured' };

    const controls = sanitizeProcessControls(
      store.settings?.processControls,
      DEFAULT_PROCESS_CONTROLS
    );
    const leaderId =
      options.overrideLeaderId ||
      getEffectiveLeadLeaderId(lead, accounts, store.referrers || []);
    const resolved = resolveGoogleCalendarLinkForLeader(leaderId, controls, accounts);
    if (!resolved || !resolved.link.calendarId || (!options.allowDisabled && !resolved.link.enabled)) {
      return { skipped: true, reason: 'not_linked' };
    }

    const { linkAccountId, link } = resolved;
    const nowIso = new Date().toISOString();
    const shouldDelete =
      options.forceDelete === true ||
      lead.callOutcome !== 'scheduled' ||
      !isValidAppointmentDate(lead.appointmentDate);

    const existingEventId =
      lead.googleCalendarEventId || lead.qualification?.googleCalendarEventId || null;

    if (shouldDelete) {
      if (!existingEventId) return { skipped: true, reason: 'no_event_to_delete' };
      const accessToken = await getGoogleCalendarAccessToken(config);
      const fetchImpl = getGoogleCalendarFetch();
      const delUrl = `https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(
        link.calendarId
      )}/events/${encodeURIComponent(existingEventId)}`;
      const delRes = await fetchImpl(delUrl, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      if (!delRes.ok && delRes.status !== 404 && delRes.status !== 410) {
        const errText = await delRes.text().catch(() => '');
        throw new Error(`Google Calendar DELETE error (${delRes.status}): ${errText.slice(0, 160)}`);
      }
      applyLeadMetaToQualification(lead, { googleCalendarEventId: null });
      updateStoreGoogleCalendarLinkStatus(store, linkAccountId, {
        lastSyncAt: nowIso,
        lastSyncStatus: 'ok',
        lastSyncError: null,
      });
      return { ok: true, action: 'deleted', eventId: null, linkAccountId };
    }

    const accessToken = await getGoogleCalendarAccessToken(config);
    const fetchImpl = getGoogleCalendarFetch();
    const payload = buildGoogleCalendarEventPayload(lead, link, accounts, store.referrers || []);
    const baseUrl = `https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(
      link.calendarId
    )}/events`;

    let apiRes;
    if (existingEventId) {
      apiRes = await fetchImpl(`${baseUrl}/${encodeURIComponent(existingEventId)}`, {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });
      if (apiRes.status === 404 || apiRes.status === 410) {
        apiRes = await fetchImpl(baseUrl, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${accessToken}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(payload),
        });
      }
    } else {
      apiRes = await fetchImpl(baseUrl, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });
    }

    const apiData = await apiRes.json().catch(() => ({}));
    if (!apiRes.ok) {
      const errMsg =
        apiData?.error?.message ||
        `Google Calendar API error (${apiRes.status}).`;
      throw new Error(errMsg);
    }

    const savedEventId =
      typeof apiData.id === 'string' && apiData.id.trim()
        ? apiData.id.trim().slice(0, 160)
        : existingEventId;
    if (savedEventId) {
      applyLeadMetaToQualification(lead, { googleCalendarEventId: savedEventId });
    }
    updateStoreGoogleCalendarLinkStatus(store, linkAccountId, {
      lastSyncAt: nowIso,
      lastSyncStatus: 'ok',
      lastSyncError: null,
    });
    return { ok: true, action: 'upserted', eventId: savedEventId, linkAccountId };
  } catch (err) {
    try {
      const controls = sanitizeProcessControls(
        store?.settings?.processControls,
        DEFAULT_PROCESS_CONTROLS
      );
      const leaderId =
        options.overrideLeaderId ||
        getEffectiveLeadLeaderId(lead, accounts, store?.referrers || []);
      const resolved = resolveGoogleCalendarLinkForLeader(leaderId, controls, accounts);
      if (resolved) {
        updateStoreGoogleCalendarLinkStatus(store, resolved.linkAccountId, {
          lastSyncAt: new Date().toISOString(),
          lastSyncStatus: 'error',
          lastSyncError: String(err?.message || err || 'Error de sincronización').slice(0, 300),
        });
      }
    } catch {
      // Never propagate sync errors into CRM mutations
    }
    return { ok: false, error: String(err?.message || err || 'Error de sincronización') };
  }
}

async function sendGoogleCalendarTestEvent(link, targetAccount, config) {
  const accessToken = await getGoogleCalendarAccessToken(config);
  const fetchImpl = getGoogleCalendarFetch();
  const startMs = Date.now() + 30 * 60 * 1000;
  const endMs = startMs + 30 * 60 * 1000;
  const primaryReminder = Number(link.reminderMinutes) || 30;
  const overrides = [{ method: 'popup', minutes: primaryReminder }];
  if (primaryReminder !== 10) overrides.push({ method: 'popup', minutes: 10 });

  const payload = {
    summary: `Prueba de Conexión · QR Caliente (${targetAccount.displayName || targetAccount.username})`,
    description:
      'Evento de prueba enviado desde Centro AI de QR Caliente para confirmar las notificaciones móviles de citas en Google Calendar.',
    start: {
      dateTime: new Date(startMs).toISOString(),
      timeZone: GOOGLE_CALENDAR_TIMEZONE,
    },
    end: {
      dateTime: new Date(endMs).toISOString(),
      timeZone: GOOGLE_CALENDAR_TIMEZONE,
    },
    reminders: {
      useDefault: false,
      overrides,
    },
  };

  const url = `https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(
    link.calendarId
  )}/events`;
  const apiRes = await fetchImpl(url, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  });
  const apiData = await apiRes.json().catch(() => ({}));
  if (!apiRes.ok) {
    throw new Error(apiData?.error?.message || `Google Calendar API error (${apiRes.status}).`);
  }
  return apiData;
}

function sanitizeStateForClient(store, sessionOrAuthed, roleArg, accounts = []) {
  const session =
    sessionOrAuthed && typeof sessionOrAuthed === 'object'
      ? sessionOrAuthed
      : sessionOrAuthed === true
        ? { role: roleArg || 'admin' }
        : null;
  const isAuthed = Boolean(session);
  const role = session ? normalizeUserRole(session.role || roleArg || 'admin') : null;

  const normalizedGifts = Array.isArray(store.gifts)
    ? store.gifts.map((g) => normalizeGiftRecord(g, DEFAULT_GIFT_PROBABILITY))
    : [];
  const defaultRandomize =
    typeof store.settings?.randomizeGifts === 'boolean' ? store.settings.randomizeGifts : true;
  const referralPrizeRule = sanitizeReferralPrizeRule(
    store.settings?.referralPrizeRule,
    DEFAULT_REFERRAL_PRIZE_RULE
  );
  const processControls = sanitizeProcessControls(
    store.settings?.processControls,
    DEFAULT_PROCESS_CONTROLS
  );
  const scopedProcessControls = sanitizeProcessControlsForRole(processControls, session);

  if (!isAuthed) {
    return {
      settings: {
        ...store.settings,
        randomizeGifts: defaultRandomize,
        referralPrizeRule,
        processControls: scopedProcessControls,
        pinCode: '',
      },
      gifts: normalizedGifts,
      leads: [],
      events: [],
      qrHistory: [],
      referrers: [],
      accounts: [],
      visitLog: [],
    };
  }

  const normalizedReferrers = Array.isArray(store.referrers)
    ? store.referrers.map(normalizeReferrerRecord).filter(Boolean)
    : [];
  const normalizedLeads = Array.isArray(store.leads)
    ? store.leads.map(normalizeLeadRecord)
    : [];
  const normalizedEvents = Array.isArray(store.events)
    ? store.events.map(normalizeEventRecord).filter(Boolean)
    : [];
  const normalizedVisitLog = Array.isArray(store.visitLog)
    ? store.visitLog.map(normalizeVisitEvent).filter(Boolean)
    : [];

  // Build O(1) lookup index ONCE for all referrer/lead/event/QR/account/alert/log enrichments
  const lookupIndex = buildLookupIndex({
    accounts,
    referrers: normalizedReferrers,
    leads: normalizedLeads,
    events: normalizedEvents,
  });

  // Enrich referrers with resolved leaderAccountId, leaderName, leaderRole & ownerVendedor details in O(R)
  const enrichedReferrers = normalizedReferrers.map((r) => {
    const resolvedLeaderId = getEffectiveReferrerLeaderId(r, accounts, lookupIndex);
    const leaderAcc = resolvedLeaderId ? lookupIndex.accountsById.get(resolvedLeaderId) || null : null;
    const leaderRole =
      leaderAcc && (leaderAcc.role === 'lider' || leaderAcc.role === 'admin')
        ? leaderAcc.role
        : null;
    const normOwnerTag = r.ownerVendedorTag ? normalizeReferralCode(r.ownerVendedorTag) : null;
    const ownerVendedorAcc = r.ownerVendedorAccountId
      ? lookupIndex.accountsById.get(r.ownerVendedorAccountId) || null
      : normOwnerTag
        ? lookupIndex.vendedorByTag.get(normOwnerTag) || null
        : null;
    return {
      ...r,
      ownerVendedorName: r.ownerVendedorName || ownerVendedorAcc?.displayName || null,
      ownerVendedorTag: r.ownerVendedorTag || ownerVendedorAcc?.tag || null,
      leaderAccountId: resolvedLeaderId,
      leaderName:
        r.leaderName || leaderAcc?.displayName || getLeaderNameById(resolvedLeaderId, accounts, lookupIndex),
      leaderRole,
    };
  });

  // Update referrer maps in lookupIndex with enriched referrers so downstream lookups see enriched leaderAccountId
  const enrichedIndex = buildLookupIndex({
    accounts,
    referrers: enrichedReferrers,
    leads: normalizedLeads,
    events: normalizedEvents,
  });

  if (role === 'telemarketing') {
    const teleScopedOrgIds = getTelemarketingScopedOrgIds(session, accounts, enrichedIndex);
    const queueLeads = [];
    for (const l of normalizedLeads) {
      if (l.callOutcome !== 'pending' && l.callOutcome !== 'not_scheduled') continue;
      const effectiveLeaderId = getEffectiveLeadLeaderId(l, accounts, enrichedReferrers, enrichedIndex);
      if (teleScopedOrgIds && (!effectiveLeaderId || !teleScopedOrgIds.has(effectiveLeaderId))) continue;
      queueLeads.push({
        id: l.id,
        name: l.name,
        phone: l.phone,
        address: l.address || '',
        claimCode: l.claimCode,
        referralCode: l.referralCode ?? null,
        referrerId: l.referrerId ?? null,
        referrerName: l.referrerName ?? null,
        leaderAccountId: effectiveLeaderId,
        ownerVendedorAccountId: l.ownerVendedorAccountId ?? null,
        leadSourceType: l.leadSourceType || 'general',
        eventId: l.eventId ?? null,
        eventName: l.eventName ?? null,
        appointmentDate: l.appointmentDate ?? null,
        appointmentSlot: l.appointmentSlot ?? null,
        appointmentTime: l.appointmentTime ?? null,
        scheduledInHot: Boolean(l.scheduledInHot),
        createdAt: l.createdAt,
        giftId: l.giftId ?? null,
        giftName: l.giftName ?? null,
        giftVisualKey: l.giftVisualKey ?? null,
        selectedGifts:
          Array.isArray(l.selectedGifts) && l.selectedGifts.length > 0 ? l.selectedGifts : null,
        notes: l.notes || '',
        qualification: l.qualification ?? null,
        called: l.called,
        calledAt: l.calledAt ?? null,
        calledBy: l.calledBy ?? null,
        callOutcome: l.callOutcome,
        reposoReason: l.reposoReason ?? null,
        reposoHistory: Array.isArray(l.reposoHistory) ? l.reposoHistory : [],
        priorityLevel: l.priorityLevel ?? null,
        telemarketingRating: l.telemarketingRating ?? null,
        telemarketingRatedBy: l.telemarketingRatedBy ?? null,
        telemarketingRatedAt: l.telemarketingRatedAt ?? null,
        telemarketingNote: l.telemarketingNote ?? null,
        telemarketingNoteBy: l.telemarketingNoteBy ?? null,
        telemarketingNoteAt: l.telemarketingNoteAt ?? null,
        notInterestedReason: l.notInterestedReason ?? null,
        notInterestedAt: l.notInterestedAt ?? null,
        notInterestedBy: l.notInterestedBy ?? null,
        captureChannel: l.captureChannel ?? null,
      });
    }
    const scopedReferrers = teleScopedOrgIds
      ? enrichedReferrers.filter((r) => r.leaderAccountId && teleScopedOrgIds.has(r.leaderAccountId))
      : enrichedReferrers;
    const scopedEvents = teleScopedOrgIds
      ? normalizedEvents.filter((ev) => {
          const evLeader = getEffectiveEventLeaderId(ev, accounts, enrichedIndex);
          return Boolean(evLeader && teleScopedOrgIds.has(evLeader));
        })
      : normalizedEvents;

    return {
      settings: {
        advisorName: store.settings.advisorName,
        hostTitle: store.settings.hostTitle,
        brandSubtitle: store.settings.brandSubtitle,
        defaultTicketAmount: 0,
        requirePin: false,
        pinCode: '',
        processControls: scopedProcessControls,
      },
      gifts: [],
      leads: queueLeads,
      events: scopedEvents,
      qrHistory: [],
      referrers: scopedReferrers.map((r) => ({
        id: r.id,
        accountId: r.accountId ?? null,
        partnerType: r.partnerType || 'vendedor',
        ownerVendedorAccountId: r.ownerVendedorAccountId ?? null,
        ownerVendedorName: r.ownerVendedorName ?? null,
        ownerVendedorTag: r.ownerVendedorTag ?? null,
        leaderAccountId: r.leaderAccountId ?? null,
        leaderName: r.leaderName ?? null,
        leaderRole: r.leaderRole ?? null,
        name: r.name,
        code: r.code,
        emoji: r.emoji ?? null,
        avatarUrl: r.avatarUrl ?? null,
        active: Boolean(r.active),
        visitsCount: 0,
        uniqueVisitsCount: 0,
        lastVisitAt: null,
        createdAt: r.createdAt,
      })),
      accounts: [],
      visitLog: [],
      role: 'telemarketing',
    };
  }

  if (role === 'vendedor') {
    const sessionTag = normalizeReferralCode(session.tag);
    const vendedorAccount = (session.userId && enrichedIndex.accountsById.get(session.userId)) || null;
    const vendedorLeaderId = vendedorAccount
      ? getEffectiveAccountLeaderId(vendedorAccount, accounts, enrichedIndex)
      : session.leaderAccountId || resolveDefaultLegacyLeaderId(accounts, enrichedIndex);
    const linkedReferrer =
      (session.userId && enrichedIndex.nonEmbajadorRefByAccountId.get(session.userId)) ||
      (sessionTag && enrichedIndex.nonEmbajadorRefByCode.get(sessionTag)) ||
      null;
    const ownedEmbajadores =
      (session.userId && enrichedIndex.embajadoresByOwnerId.get(session.userId)) || [];
    const ownedEmbajadorIds = new Set(ownedEmbajadores.map((e) => e.id));
    const ownedEmbajadorCodes = new Set(ownedEmbajadores.map((e) => e.code));
    const vendedorReferrers = linkedReferrer
      ? [linkedReferrer, ...ownedEmbajadores.filter((e) => e.id !== linkedReferrer.id)]
      : ownedEmbajadores;

    const ownLeads = [];
    for (const l of normalizedLeads) {
      if (l.callOutcome === 'not_interested') {
        continue;
      }
      if (!leadBelongsToVendedor(l, session, linkedReferrer, enrichedReferrers, enrichedIndex)) {
        continue;
      }
      ownLeads.push({
        ...l,
        leaderAccountId: getEffectiveLeadLeaderId(l, accounts, enrichedReferrers, enrichedIndex),
      });
    }
    const ownQrs = (Array.isArray(store.qrHistory) ? store.qrHistory : []).filter((qr) => {
      const qrCodeNorm = normalizeReferralCode(qr.referralCode);
      return (
        (session.userId && qr.accountId === session.userId) ||
        (linkedReferrer && qr.referrerId === linkedReferrer.id) ||
        (sessionTag && qrCodeNorm === sessionTag) ||
        (qr.referrerId && ownedEmbajadorIds.has(qr.referrerId)) ||
        (qrCodeNorm && ownedEmbajadorCodes.has(qrCodeNorm))
      );
    });
    const ownVisits = normalizedVisitLog.filter(
      (v) =>
        (linkedReferrer && v.referrerId === linkedReferrer.id) ||
        (sessionTag && v.referralCode === sessionTag) ||
        (v.referrerId && ownedEmbajadorIds.has(v.referrerId)) ||
        (v.referralCode && ownedEmbajadorCodes.has(v.referralCode))
    );
    const leaderActiveEvents = normalizedEvents.filter(
      (ev) =>
        ev.active !== false &&
        (!vendedorLeaderId || getEffectiveEventLeaderId(ev, accounts, enrichedIndex) === vendedorLeaderId)
    );

    return {
      settings: {
        advisorName: store.settings.advisorName,
        hostTitle: store.settings.hostTitle,
        brandSubtitle: store.settings.brandSubtitle,
        defaultTicketAmount: Number(store.settings.defaultTicketAmount ?? 2792),
        requirePin: false,
        pinCode: '',
        referralPrizeRule,
        processControls: scopedProcessControls,
      },
      gifts: normalizedGifts.filter((g) => g.active),
      leads: ownLeads,
      events: leaderActiveEvents,
      qrHistory: ownQrs,
      referrers: vendedorReferrers,
      accounts: [],
      visitLog: ownVisits,
      role: 'vendedor',
    };
  }

  const effectiveRole =
    role === 'ai_manager' ? 'ai_manager' : role === 'lider' ? 'lider' : 'admin';
  const authorizedLeaderCreatorIds = processControls.authorizedLeaderCreatorIds || [];
  const authorizedCrossDistribuidorTransferIds =
    processControls.authorizedCrossDistribuidorTransferIds || [];
  const rawSecurityAlerts = Array.isArray(store.securityAlerts)
    ? store.securityAlerts
        .map(normalizeSecurityAlertRecord)
        .filter(Boolean)
        .slice(0, MAX_SECURITY_ALERTS)
    : [];

  const enrichedLeads = normalizedLeads.map((l) => ({
    ...l,
    leaderAccountId: getEffectiveLeadLeaderId(l, accounts, enrichedReferrers, enrichedIndex),
  }));
  const enrichedEvents = normalizedEvents.map((ev) => {
    const resolvedLeaderId = getEffectiveEventLeaderId(ev, accounts, enrichedIndex);
    return {
      ...ev,
      leaderAccountId: resolvedLeaderId,
      leaderName: ev.leaderName || getLeaderNameById(resolvedLeaderId, accounts, enrichedIndex),
    };
  });

  if (effectiveRole === 'ai_manager') {
    return {
      settings: {
        ...store.settings,
        randomizeGifts: defaultRandomize,
        referralPrizeRule,
        processControls: scopedProcessControls,
        pinCode: '',
      },
      gifts: normalizedGifts,
      leads: enrichedLeads,
      events: enrichedEvents,
      qrHistory: Array.isArray(store.qrHistory) ? store.qrHistory : [],
      referrers: enrichedReferrers,
      accounts: filterVisibleAccountsForAdmin(
        accounts,
        session,
        authorizedCrossDistribuidorTransferIds,
        authorizedLeaderCreatorIds
      ).map((a) =>
        sanitizeAccountForClient(
          a,
          enrichedReferrers,
          accounts,
          authorizedLeaderCreatorIds,
          authorizedCrossDistribuidorTransferIds,
          enrichedIndex,
          { includeAiManagerFields: true, processControls }
        )
      ),
      visitLog: normalizedVisitLog,
      securityAlerts: filterSecurityAlertsForRole(rawSecurityAlerts, session, accounts, store, enrichedIndex),
      activityLogs: filterActivityLogsForRole(getActiveActivityLogs(store), session, accounts, store, enrichedIndex),
      role: 'ai_manager',
    };
  }

  // Strict Propietario/Distribuidor ('lider' / 'admin') isolation:
  // - Default: scope ALL operational records to session.userId
  // - When a Propietario ('lider') is explicitly authorized by AI Manager for cross-Distribuidor transfers:
  //   scope to { session.userId, ...eligibleSupervisedDistribuidorIds } (NEVER other Propietarios or AI Manager!)
  const leaderId = session?.userId
    ? String(session.userId)
    : resolveDefaultLegacyLeaderId(accounts, enrichedIndex);
  const canCrossDist =
    effectiveRole === 'lider' &&
    Boolean(leaderId) &&
    authorizedCrossDistribuidorTransferIds.includes(leaderId);
  const eligibleOrgIds =
    canCrossDist && leaderId
      ? new Set([leaderId, ...getPropietarioEligibleDistribuidorIds(leaderId, accounts)])
      : leaderId
        ? new Set([leaderId])
        : null;
  const embQrOrgIds =
    effectiveRole === 'lider' && leaderId
      ? getPropietarioEmbajadorQrEligibleOrgIds(
          leaderId,
          accounts,
          authorizedCrossDistribuidorTransferIds
        )
      : eligibleOrgIds;

  const leaderReferrers = embQrOrgIds
    ? enrichedReferrers.filter((r) => embQrOrgIds.has(r.leaderAccountId))
    : enrichedReferrers;
  const leaderReferrerIds = new Set(leaderReferrers.map((r) => r.id));
  const leaderReferrerCodes = new Set(
    leaderReferrers.map((r) => normalizeReferralCode(r.code)).filter(Boolean)
  );

  const leaderLeads = eligibleOrgIds
    ? enrichedLeads.filter((l) => eligibleOrgIds.has(l.leaderAccountId))
    : enrichedLeads;
  const leaderEvents = eligibleOrgIds
    ? enrichedEvents.filter((ev) => eligibleOrgIds.has(ev.leaderAccountId))
    : enrichedEvents;
  const leaderQrs = embQrOrgIds
    ? (Array.isArray(store.qrHistory) ? store.qrHistory : []).filter((qr) =>
        embQrOrgIds.has(getEffectiveQrLeaderId(qr, accounts, enrichedReferrers, enrichedIndex))
      )
    : Array.isArray(store.qrHistory)
      ? store.qrHistory
      : [];
  const leaderVisits = eligibleOrgIds
    ? normalizedVisitLog.filter(
        (v) =>
          (v.referrerId && leaderReferrerIds.has(v.referrerId)) ||
          (v.referralCode && leaderReferrerCodes.has(normalizeReferralCode(v.referralCode)))
      )
    : normalizedVisitLog;

  return {
    settings: {
      ...store.settings,
      randomizeGifts: defaultRandomize,
      referralPrizeRule,
      processControls: scopedProcessControls,
      pinCode: '',
    },
    gifts: normalizedGifts,
    leads: leaderLeads,
    events: leaderEvents,
    qrHistory: leaderQrs,
    referrers: leaderReferrers,
    accounts: filterVisibleAccountsForAdmin(
      accounts,
      session,
      authorizedCrossDistribuidorTransferIds,
      authorizedLeaderCreatorIds
    ).map((a) =>
      sanitizeAccountForClient(
        a,
        enrichedReferrers,
        accounts,
        authorizedLeaderCreatorIds,
        authorizedCrossDistribuidorTransferIds,
        enrichedIndex
      )
    ),
    visitLog: leaderVisits,
    securityAlerts: filterSecurityAlertsForRole(rawSecurityAlerts, session, accounts, store, enrichedIndex),
    activityLogs: filterActivityLogsForRole(getActiveActivityLogs(store), session, accounts, store, enrichedIndex),
    role: effectiveRole,
  };
}

const CONTENT_SECURITY_POLICY = [
  "default-src 'self'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  "object-src 'none'",
  "script-src 'self' 'unsafe-inline'",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' https://fonts.gstatic.com data:",
  "img-src 'self' data: blob: https:",
  "media-src 'self' https: data: blob:",
  "connect-src 'self' https: ws: wss:",
  "worker-src 'self' blob:",
].join('; ');

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);

// Defensive HTTP security headers (applied at the very top of Express)
app.use((req, res, next) => {
  if (IS_VERCEL || req.secure || req.headers['x-forwarded-proto'] === 'https') {
    res.setHeader('Strict-Transport-Security', 'max-age=63072000; includeSubDomains; preload');
  }
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=(self), payment=()');
  res.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
  res.setHeader('X-Permitted-Cross-Domain-Policies', 'none');
  res.setHeader('X-DNS-Prefetch-Control', 'off');
  res.setHeader('Content-Security-Policy', CONTENT_SECURITY_POLICY);
  next();
});

if (IS_VERCEL) {
  app.use((req, _res, next) => {
    if (req.url && !req.url.startsWith('/api')) {
      req.url = `/api${req.url.startsWith('/') ? '' : '/'}${req.url}`;
    }
    next();
  });
}
app.use(cors());
app.use(express.json({ limit: '2mb' }));

// Global prototype-pollution & deeply-nested payload defense on parsed JSON/query
app.use((req, _res, next) => {
  if (req.body && typeof req.body === 'object') {
    req.body = stripDangerousKeys(req.body);
  }
  if (req.query && typeof req.query === 'object') {
    req.query = stripDangerousKeys(req.query);
  }
  next();
});

// Clean JSON error handling for oversized or malformed request bodies
app.use((err, _req, res, next) => {
  if (!err) return next();
  if (err.type === 'entity.too.large' || err.status === 413) {
    return res.status(413).json({
      error: 'La solicitud excede el tamaño máximo permitido (2 MB).',
      code: 'PAYLOAD_TOO_LARGE',
    });
  }
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return res.status(400).json({
      error: 'El cuerpo JSON de la solicitud es inválido.',
      code: 'INVALID_JSON',
    });
  }
  return next(err);
});

app.use('/api', (req, res, next) => {
  applyNoStoreHeaders(res);

  // Automatic compact avatar proxy rewriting (opt-in via X-Compact-Avatars: 1) + fast gzip
  // Cuts mutation & read payloads from ~1+ MB of repeated base64 down to ~5-15 KB
  const originalJson = res.json.bind(res);
  res.json = function optimizedJson(body) {
    let payload = body;
    if (req.headers['x-compact-avatars'] === '1' && payload && typeof payload === 'object') {
      payload = compactApiBodyAvatars(payload);
    }
    const acceptsGzip = /\bgzip\b/i.test(String(req.headers['accept-encoding'] || ''));
    if (acceptsGzip && !res.headersSent) {
      try {
        const jsonStr = JSON.stringify(payload);
        if (jsonStr && jsonStr.length >= 1024) {
          const gz = zlib.gzipSync(Buffer.from(jsonStr, 'utf8'), { level: 4 });
          const existingVary = String(res.getHeader('Vary') || '');
          if (!/accept-encoding/i.test(existingVary)) {
            res.setHeader('Vary', existingVary ? `${existingVary}, Accept-Encoding` : 'Accept-Encoding');
          }
          res.setHeader('Content-Type', 'application/json; charset=utf-8');
          res.setHeader('Content-Encoding', 'gzip');
          res.setHeader('Content-Length', String(gz.length));
          return res.send(gz);
        }
      } catch {
        // Fallback to default res.json
      }
    }
    return originalJson(payload);
  };

  next();
});

// Initialize local stores when not in read-only Vercel serverless
ensureStore();
ensureAuthStore();
loadSupabaseOverlay();

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    storage: USE_SUPABASE ? 'supabase' : 'local',
    timestamp: new Date().toISOString(),
  });
});

const REFERRER_OPTIONAL_COLUMNS = [
  'account_id',
  'avatar_url',
  'partner_type',
  'owner_vendedor_account_id',
  'owner_vendedor_name',
  'owner_vendedor_tag',
  'leader_account_id',
  'leader_name',
  'emoji',
];

async function syncVendedorReferrer(store, account, { mode = 'upsert', previousTag = null, accounts = [] } = {}) {
  const existing = Array.isArray(store.referrers) ? [...store.referrers] : [];
  const matchIdx = existing.findIndex(
    (r) =>
      r.partnerType !== 'embajador' &&
      (r.accountId === account.id ||
        (previousTag && r.code === previousTag) ||
        r.code === account.tag)
  );

  if (mode === 'deactivate') {
    if (matchIdx === -1) return null;
    const updated = {
      ...existing[matchIdx],
      accountId: null,
      active: false,
    };
    if (USE_SUPABASE) {
      cacheReferrerMeta(updated);
      try {
        await supabaseWriteWithOptionalColumns(
          `referrers?id=eq.${encodeURIComponent(updated.id)}`,
          'PATCH',
          { Prefer: 'return=minimal' },
          {
            active: false,
            account_id: null,
          },
          REFERRER_OPTIONAL_COLUMNS
        );
      } catch (err) {
        if (!isMissingReferrersTableError(err)) throw err;
        const fb = getFallbackReferrers();
        const fbIdx = fb.findIndex((r) => r.id === updated.id);
        if (fbIdx !== -1) {
          fb[fbIdx] = updated;
          saveFallbackReferrers(fb);
        }
      }
    } else {
      existing[matchIdx] = updated;
      store.referrers = existing;
      writeStore(store);
    }
    return updated;
  }

  if (account.role !== 'vendedor') return null;

  const resolvedLeaderId =
    account.leaderAccountId || (accounts.length > 0 ? getEffectiveAccountLeaderId(account, accounts) : null);
  const resolvedLeaderName = resolvedLeaderId ? getLeaderNameById(resolvedLeaderId, accounts) : null;

  const nowIso = new Date().toISOString();
  if (matchIdx !== -1) {
    const current = existing[matchIdx];
    const updated = normalizeReferrerRecord({
      ...current,
      accountId: account.id,
      partnerType: 'vendedor',
      leaderAccountId: resolvedLeaderId ?? current.leaderAccountId ?? null,
      leaderName: resolvedLeaderName ?? current.leaderName ?? null,
      name: account.displayName.slice(0, 120),
      code: account.tag,
      avatarUrl: account.avatarUrl !== undefined ? account.avatarUrl : current.avatarUrl ?? null,
      active: Boolean(account.active),
    });
    if (current.code !== updated.code) {
      renameReferralVisitorBucket(current.code, updated.code);
    }
    if (USE_SUPABASE) {
      cacheReferrerMeta(updated);
      try {
        await supabaseWriteWithOptionalColumns(
          `referrers?id=eq.${encodeURIComponent(updated.id)}`,
          'PATCH',
          { Prefer: 'return=minimal' },
          {
            account_id: updated.accountId,
            partner_type: 'vendedor',
            leader_account_id: updated.leaderAccountId ?? null,
            leader_name: updated.leaderName ?? null,
            name: updated.name,
            code: updated.code,
            avatar_url: updated.avatarUrl ?? null,
            active: updated.active,
          },
          REFERRER_OPTIONAL_COLUMNS
        );
      } catch (err) {
        if (!isMissingReferrersTableError(err)) throw err;
        const fb = getFallbackReferrers();
        const fbIdx = fb.findIndex((r) => r.id === updated.id);
        if (fbIdx !== -1) {
          fb[fbIdx] = updated;
          saveFallbackReferrers(fb);
        }
      }
    } else {
      existing[matchIdx] = updated;
      store.referrers = existing;
      writeStore(store);
    }
    return updated;
  }

  const created = normalizeReferrerRecord({
    id: generateId('ref'),
    accountId: account.id,
    partnerType: 'vendedor',
    ownerVendedorAccountId: null,
    ownerVendedorName: null,
    ownerVendedorTag: null,
    leaderAccountId: resolvedLeaderId,
    leaderName: resolvedLeaderName,
    name: account.displayName.slice(0, 120),
    code: account.tag,
    emoji: null,
    avatarUrl: account.avatarUrl ?? null,
    active: Boolean(account.active),
    visitsCount: 0,
    uniqueVisitsCount: 0,
    lastVisitAt: null,
    qrStyleId: 'classic-gold',
    createdAt: nowIso,
  });

  if (USE_SUPABASE) {
    cacheReferrerMeta(created);
    try {
      await supabaseWriteWithOptionalColumns(
        'referrers',
        'POST',
        { Prefer: 'return=minimal' },
        {
          id: created.id,
          account_id: created.accountId,
          partner_type: 'vendedor',
          owner_vendedor_account_id: null,
          owner_vendedor_name: null,
          owner_vendedor_tag: null,
          leader_account_id: created.leaderAccountId ?? null,
          leader_name: created.leaderName ?? null,
          name: created.name,
          code: created.code,
          emoji: null,
          avatar_url: created.avatarUrl ?? null,
          phone: null,
          notes: null,
          active: created.active,
          visits_count: 0,
          unique_visits_count: 0,
          last_visit_at: null,
          qr_style_id: created.qrStyleId,
          created_at: created.createdAt,
        },
        REFERRER_OPTIONAL_COLUMNS
      );
    } catch (err) {
      if (!isMissingReferrersTableError(err)) throw err;
      saveFallbackReferrers([created, ...getFallbackReferrers()]);
    }
  } else {
    store.referrers = [created, ...existing];
    writeStore(store);
  }
  return created;
}

// Filter 1: Username + Password authentication (1FA for telemarketing/vendedor, 2FA for admin)
app.post('/api/auth/login', async (req, res) => {
  const enforceRateLimit = shouldEnforceAuthRateLimit(req);
  const bucketKey = getBucketKey(req, 'login');
  const clientIp = getClientIp(req);
  if (enforceRateLimit) {
    const status = checkRateLimit(bucketKey);
    if (status.locked) {
      await recordSecurityAlert(
        {
          code: 'auth_security_event',
          severity: 'critical',
          category: 'access',
          title: 'Inicio de sesión bloqueado por fuerza bruta',
          description: `Intento de acceso rechazado mientras la IP ${maskIp(clientIp) || 'desconocida'} permanece bloqueada (${status.retryAfterSeconds}s restantes).`,
          actorRole: 'public',
          actorName: typeof req.body?.username === 'string' ? req.body.username.trim().slice(0, 60) || null : null,
          ipMasked: maskIp(clientIp),
          metadata: {
            scope: 'login',
            locked: true,
            retryAfterSeconds: status.retryAfterSeconds,
          },
        },
        { dedupKey: `auth_lock:login:${clientIp}`, dedupWindowMs: 60 * 1000 }
      );
      return res.status(429).json({
        error: `Demasiados intentos fallidos. Sistema bloqueado temporalmente por seguridad (${status.retryAfterSeconds}s).`,
        locked: true,
        retryAfterSeconds: status.retryAfterSeconds,
        remainingAttempts: 0,
      });
    }
  }

  const { username, password } = req.body || {};
  const cleanUser = typeof username === 'string' ? username.trim() : '';
  const cleanPass = typeof password === 'string' ? password : '';

  const logLoginFailureAlert = async (fail, targetAccount = null) => {
    if (!enforceRateLimit || (!fail.locked && fail.count < 3)) return;
    await recordSecurityAlert({
      code: 'auth_security_event',
      severity: 'critical',
      category: 'access',
      title: fail.locked
        ? 'Bloqueo Anti-Hacking en inicio de sesión'
        : `Múltiples fallos consecutivos de inicio de sesión (${fail.count})`,
      description: fail.locked
        ? `Se superó el límite de ${MAX_AUTH_ATTEMPTS} intentos fallidos para "${cleanUser || 'usuario desconocido'}". Acceso bloqueado por 15 minutos.`
        : `Se detectaron ${fail.count} intentos fallidos consecutivos de acceso para "${cleanUser || 'usuario desconocido'}".`,
      actorRole: targetAccount?.role || 'public',
      actorName: targetAccount?.displayName || cleanUser || null,
      actorTag: targetAccount?.tag || null,
      ipMasked: maskIp(clientIp),
      metadata: {
        scope: 'login',
        username: cleanUser.slice(0, 60) || null,
        failedAttempts: fail.count,
        locked: Boolean(fail.locked),
      },
    });
  };

  // Explicitly reject AdminCripian and any prior variants
  if (cleanUser.toLowerCase() === 'admincripian') {
    const fail = enforceRateLimit
      ? recordFailedAttempt(bucketKey)
      : { count: 1, locked: false, retryAfterSeconds: 0, remainingAttempts: 4 };
    await logLoginFailureAlert(fail, null);
    if (fail.locked) {
      return res.status(429).json({
        error: `Alerta Anti-Hacking: Se superó el límite de ${MAX_AUTH_ATTEMPTS} intentos. Acceso bloqueado por 15 minutos.`,
        locked: true,
        retryAfterSeconds: fail.retryAfterSeconds,
        remainingAttempts: 0,
      });
    }
    return res.status(401).json({
      error: 'Credenciales inválidas.',
      locked: false,
      remainingAttempts: fail.remainingAttempts,
    });
  }

  const auth = ensureAuthStore();
  const signingSecret = getSigningSecret(auth);
  const account = await findAuthAccountByUsername(cleanUser);

  if (!account) {
    const fail = enforceRateLimit
      ? recordFailedAttempt(bucketKey)
      : { count: 1, locked: false, retryAfterSeconds: 0, remainingAttempts: 4 };
    await logLoginFailureAlert(fail, null);
    if (!IS_TESTING) await new Promise((r) => setTimeout(r, Math.min(2000, fail.count * 250)));
    if (fail.locked) {
      return res.status(429).json({
        error: `Alerta Anti-Hacking: Se superó el límite de ${MAX_AUTH_ATTEMPTS} intentos. Acceso bloqueado por 15 minutos.`,
        locked: true,
        retryAfterSeconds: fail.retryAfterSeconds,
        remainingAttempts: 0,
      });
    }
    return res.status(401).json({
      error: 'Credenciales inválidas.',
      locked: false,
      remainingAttempts: fail.remainingAttempts,
    });
  }

  if (!account.active) {
    return res.status(403).json({
      error: 'Esta cuenta está desactivada. Contacta al administrador.',
      locked: false,
    });
  }

  const passMatches = await verifyStoredSecret(cleanPass, account.passwordHash, account.passwordSalt);

  if (!passMatches) {
    const fail = enforceRateLimit
      ? recordFailedAttempt(bucketKey)
      : { count: 1, locked: false, retryAfterSeconds: 0, remainingAttempts: 4 };
    await logLoginFailureAlert(fail, account);
    if (!IS_TESTING) await new Promise((r) => setTimeout(r, Math.min(2000, fail.count * 250)));
    if (fail.locked) {
      return res.status(429).json({
        error: `Alerta Anti-Hacking: Se superó el límite de ${MAX_AUTH_ATTEMPTS} intentos. Acceso bloqueado por 15 minutos.`,
        locked: true,
        retryAfterSeconds: fail.retryAfterSeconds,
        remainingAttempts: 0,
      });
    }
    return res.status(401).json({
      error: `Credenciales inválidas. Intentos restantes antes de bloqueo: ${fail.remainingAttempts}.`,
      locked: false,
      remainingAttempts: fail.remainingAttempts,
    });
  }

  if (enforceRateLimit) clearAttempts(bucketKey);

  // Silently capture AES-256-GCM encrypted password into vault on first login for legacy accounts
  if (!account.passwordVaultEnc && cleanPass) {
    try {
      const vaultEnc = encryptVaultPassword(cleanPass);
      if (vaultEnc) {
        account.passwordVaultEnc = vaultEnc;
        await persistUpdatedAuthAccount({
          ...account,
          passwordVaultEnc: vaultEnc,
          updatedAt: new Date().toISOString(),
        });
      }
    } catch {
      // Non-blocking: never disrupt user login if vault capture fails
    }
  }

  // Non-admin operational roles (telemarketing / vendedor) complete login directly (1FA)
  if (account.role === 'telemarketing' || account.role === 'vendedor') {
    const sessionToken = signToken(
      {
        scope: 'dsb_session',
        userId: account.id,
        user: account.username,
        role: account.role,
        tokenVersion: account.tokenVersion || 1,
        exp: Date.now() + 8 * 60 * 60 * 1000,
      },
      signingSecret
    );

    return res.json({
      ok: true,
      requiresPin: false,
      requiresSecurityQuestion: false,
      sessionToken,
      user: account.username,
      username: account.username,
      userId: account.id,
      displayName: account.displayName,
      role: account.role,
      tag: account.tag,
      avatarUrl: account.avatarUrl ?? null,
    });
  }

  // AI Manager requires Step 2 Random Cognitive Security Question (2FA — stronger than PIN)
  if (account.role === 'ai_manager') {
    const pool = getSecurityQuestionsForAccount(account);
    const chosenIndex = pool.length > 1 ? crypto.randomInt(0, pool.length) : 0;
    const chosenQuestion = pool[chosenIndex];
    const challengeJti = crypto.randomBytes(16).toString('hex');
    const preAuthToken = signToken(
      {
        scope: 'ai_security_question',
        userId: account.id,
        user: account.username,
        role: 'ai_manager',
        questionId: chosenQuestion.id,
        jti: challengeJti,
        tokenVersion: account.tokenVersion || 1,
        exp: Date.now() + 5 * 60 * 1000,
      },
      signingSecret
    );

    return res.json({
      ok: true,
      requiresPin: false,
      requiresSecurityQuestion: true,
      preAuthToken,
      securityChallenge: {
        questionId: chosenQuestion.id,
        type: chosenQuestion.type,
        typeLabel:
          chosenQuestion.typeLabel ||
          AI_SECURITY_QUESTION_TYPE_LABELS[chosenQuestion.type] ||
          'Verificación Personal',
        prompt: chosenQuestion.prompt,
      },
      user: account.username,
      username: account.username,
      userId: account.id,
      displayName: account.displayName,
      role: 'ai_manager',
      tag: account.tag,
      avatarUrl: account.avatarUrl ?? null,
    });
  }

  // Propietario ('lider') & Distribuidor ('admin') require Step 2 PIN (2FA)
  const preAuthToken = signToken(
    {
      scope: 'pre_pin',
      userId: account.id,
      user: account.username,
      role: account.role,
      tokenVersion: account.tokenVersion || 1,
      exp: Date.now() + 5 * 60 * 1000,
    },
    signingSecret
  );

  return res.json({
    ok: true,
    requiresPin: true,
    preAuthToken,
    user: account.username,
    username: account.username,
    userId: account.id,
    displayName: account.displayName,
    role: account.role,
    tag: account.tag,
    avatarUrl: account.avatarUrl ?? null,
  });
});

// Filter 2: Numeric PIN verification (admin only, requires valid Filter 1 preAuthToken)
app.post('/api/auth/verify-pin', async (req, res) => {
  const enforceRateLimit = shouldEnforceAuthRateLimit(req);
  const bucketKey = getBucketKey(req, 'pin');
  const clientIp = getClientIp(req);
  if (enforceRateLimit) {
    const status = checkRateLimit(bucketKey);
    if (status.locked) {
      await recordSecurityAlert(
        {
          code: 'auth_security_event',
          severity: 'critical',
          category: 'access',
          title: 'PIN 2FA bloqueado por múltiples intentos fallidos',
          description: `Intento de verificación de PIN rechazado por bloqueo activo (${status.retryAfterSeconds}s restantes).`,
          actorRole: 'admin',
          ipMasked: maskIp(clientIp),
          metadata: {
            scope: 'pin',
            locked: true,
            retryAfterSeconds: status.retryAfterSeconds,
          },
        },
        { dedupKey: `auth_lock:pin:${clientIp}`, dedupWindowMs: 60 * 1000 }
      );
      return res.status(429).json({
        error: `Segundo factor bloqueado por múltiples intentos fallidos (${status.retryAfterSeconds}s).`,
        locked: true,
        retryAfterSeconds: status.retryAfterSeconds,
        remainingAttempts: 0,
      });
    }
  }

  const { preAuthToken, pin } = req.body || {};
  const auth = ensureAuthStore();
  const signingSecret = getSigningSecret(auth);
  const preAuth = verifyToken(preAuthToken, signingSecret, 'pre_pin');
  if (!preAuth || !preAuth.user) {
    return res.status(401).json({
      error: 'La sesión del primer filtro expiró. Vuelve a iniciar sesión con usuario y contraseña.',
      expiredFirstFactor: true,
    });
  }

  const cleanPin = typeof pin === 'string' ? pin.trim() : '';
  const account =
    (preAuth.userId && (await findAuthAccountById(preAuth.userId))) ||
    (await findAuthAccountByUsername(preAuth.user));

  if (!account || !account.active || !isOrgLeaderRole(account.role)) {
    return res.status(401).json({
      error: 'Usuario no encontrado o sesión no válida.',
      expiredFirstFactor: true,
    });
  }

  if ((preAuth.tokenVersion ?? 1) !== (account.tokenVersion || 1)) {
    return res.status(401).json({
      error: 'La sesión del primer filtro expiró. Vuelve a iniciar sesión.',
      expiredFirstFactor: true,
    });
  }

  const pinMatches = await verifyStoredSecret(cleanPin, account.pinHash, account.pinSalt);
  if (!pinMatches) {
    const fail = enforceRateLimit
      ? recordFailedAttempt(bucketKey)
      : { count: 1, locked: false, retryAfterSeconds: 0, remainingAttempts: 4 };
    if (enforceRateLimit && (fail.locked || fail.count >= 3)) {
      await recordSecurityAlert({
        code: 'auth_security_event',
        severity: 'critical',
        category: 'access',
        title: fail.locked
          ? 'Bloqueo Anti-Hacking en verificación de PIN 2FA'
          : `Múltiples intentos fallidos de PIN 2FA (${fail.count})`,
        description: fail.locked
          ? `PIN 2FA bloqueado por 15 minutos tras ${MAX_AUTH_ATTEMPTS} intentos fallidos en la cuenta ${account.username}.`
          : `Se detectaron ${fail.count} intentos fallidos consecutivos de PIN 2FA para ${account.username}.`,
        actorRole: account.role,
        actorName: account.displayName || account.username,
        actorTag: account.tag || null,
        ipMasked: maskIp(clientIp),
        metadata: {
          scope: 'pin',
          username: account.username,
          failedAttempts: fail.count,
          locked: Boolean(fail.locked),
        },
      });
    }
    if (!IS_TESTING) await new Promise((r) => setTimeout(r, Math.min(2000, fail.count * 250)));
    if (fail.locked) {
      return res.status(429).json({
        error: `Alerta Anti-Hacking: PIN bloqueado por 15 minutos tras ${MAX_AUTH_ATTEMPTS} intentos fallidos.`,
        locked: true,
        retryAfterSeconds: fail.retryAfterSeconds,
        remainingAttempts: 0,
      });
    }
    return res.status(401).json({
      error: `PIN incorrecto. Intentos restantes: ${fail.remainingAttempts}.`,
      locked: false,
      remainingAttempts: fail.remainingAttempts,
    });
  }

  if (enforceRateLimit) clearAttempts(bucketKey);
  const sessionToken = signToken(
    {
      scope: 'dsb_session',
      userId: account.id,
      user: account.username,
      role: account.role,
      tokenVersion: account.tokenVersion || 1,
      exp: Date.now() + 8 * 60 * 60 * 1000,
    },
    signingSecret
  );

  let canCreateLeaders = false;
  let canTransferBetweenDistribuidores = false;
  if (account.role === 'lider') {
    try {
      const store = await getActiveStore();
      canCreateLeaders = getAuthorizedLeaderCreatorIds(store).includes(account.id);
      canTransferBetweenDistribuidores = getAuthorizedCrossDistribuidorTransferIds(store).includes(
        account.id
      );
    } catch {
      canCreateLeaders = false;
      canTransferBetweenDistribuidores = false;
    }
  }

  return res.json({
    ok: true,
    sessionToken,
    user: account.username,
    username: account.username,
    userId: account.id,
    displayName: account.displayName,
    role: account.role,
    tag: account.tag,
    avatarUrl: account.avatarUrl ?? null,
    canCreateLeaders,
    canTransferBetweenDistribuidores,
  });
});

// Filter 2 (AI Manager): Random Cognitive Security Question Verification (single-use anti-replay, salted scrypt)
app.post('/api/auth/verify-security-question', async (req, res) => {
  const enforceRateLimit = shouldEnforceAuthRateLimit(req);
  const bucketKey = getBucketKey(req, 'ai_security_question');
  const clientIp = getClientIp(req);
  if (enforceRateLimit) {
    const status = checkRateLimit(bucketKey);
    if (status.locked) {
      await recordSecurityAlert(
        {
          code: 'auth_security_event',
          severity: 'critical',
          category: 'access',
          title: 'Bóveda cognitiva AI Manager bloqueada por intentos fallidos',
          description: `Intento de verificación de pregunta de seguridad rechazado por bloqueo activo (${status.retryAfterSeconds}s restantes).`,
          actorRole: 'ai_manager',
          ipMasked: maskIp(clientIp),
          metadata: {
            scope: 'ai_security_question',
            locked: true,
            retryAfterSeconds: status.retryAfterSeconds,
          },
        },
        { dedupKey: `auth_lock:ai_sq:${clientIp}`, dedupWindowMs: 60 * 1000 }
      );
      return res.status(429).json({
        error: `Verificación bloqueada por múltiples intentos fallidos (${status.retryAfterSeconds}s).`,
        locked: true,
        retryAfterSeconds: status.retryAfterSeconds,
        remainingAttempts: 0,
      });
    }
  }

  const { preAuthToken, answer } = req.body || {};
  const auth = ensureAuthStore();
  const signingSecret = getSigningSecret(auth);
  const preAuth = verifyToken(preAuthToken, signingSecret, 'ai_security_question');
  if (!preAuth || !preAuth.user || !preAuth.questionId || !preAuth.jti) {
    return res.status(401).json({
      error: 'La sesión del primer filtro expiró. Vuelve a iniciar sesión con tu usuario y contraseña.',
      expiredFirstFactor: true,
    });
  }

  pruneConsumedChallengeJtis();
  if (consumedAiChallengeJtis.has(preAuth.jti)) {
    return res.status(401).json({
      error: 'Este desafío de seguridad ya fue utilizado. Inicia sesión nuevamente.',
      expiredFirstFactor: true,
    });
  }

  const account =
    (preAuth.userId && (await findAuthAccountById(preAuth.userId))) ||
    (await findAuthAccountByUsername(preAuth.user));

  if (!account || !account.active || account.role !== 'ai_manager') {
    return res.status(401).json({
      error: 'Cuenta de AI Manager no encontrada o desactivada.',
      expiredFirstFactor: true,
    });
  }

  if ((preAuth.tokenVersion ?? 1) !== (account.tokenVersion || 1)) {
    return res.status(401).json({
      error: 'La sesión del primer filtro expiró. Vuelve a iniciar sesión.',
      expiredFirstFactor: true,
    });
  }

  const pool = getSecurityQuestionsForAccount(account);
  const targetQuestion = pool.find((q) => q.id === preAuth.questionId) || null;
  if (!targetQuestion) {
    return res.status(401).json({
      error: 'La pregunta de seguridad ya no es válida. Vuelve a iniciar sesión.',
      expiredFirstFactor: true,
    });
  }

  const normalizedAnswer = normalizeSecurityAnswer(typeof answer === 'string' ? answer : '');
  const answerMatches =
    normalizedAnswer.length > 0 &&
    (await verifyStoredSecret(normalizedAnswer, targetQuestion.answerHash, null));

  if (!answerMatches) {
    const fail = enforceRateLimit
      ? recordFailedAttempt(bucketKey)
      : { count: 1, locked: false, retryAfterSeconds: 0, remainingAttempts: 4 };
    if (enforceRateLimit && (fail.locked || fail.count >= 3)) {
      await recordSecurityAlert({
        code: 'auth_security_event',
        severity: 'critical',
        category: 'access',
        title: fail.locked
          ? 'Bloqueo Anti-Hacking en pregunta de seguridad AI Manager'
          : `Múltiples respuestas fallidas en pregunta de seguridad AI Manager (${fail.count})`,
        description: fail.locked
          ? `Verificación cognitiva bloqueada por 15 minutos tras ${MAX_AUTH_ATTEMPTS} respuestas fallidas en la cuenta ${account.username}.`
          : `Se detectaron ${fail.count} respuestas fallidas consecutivas en la verificación cognitiva de ${account.username}.`,
        actorRole: 'ai_manager',
        actorName: account.displayName || account.username,
        actorTag: account.tag || null,
        ipMasked: maskIp(clientIp),
        metadata: {
          scope: 'ai_security_question',
          username: account.username,
          questionId: targetQuestion.id,
          failedAttempts: fail.count,
          locked: Boolean(fail.locked),
        },
      });
    }
    if (!IS_TESTING) await new Promise((r) => setTimeout(r, Math.min(2000, fail.count * 250)));
    if (fail.locked) {
      return res.status(429).json({
        error: `Alerta Anti-Hacking: Verificación bloqueada por 15 minutos tras ${MAX_AUTH_ATTEMPTS} respuestas incorrectas.`,
        locked: true,
        retryAfterSeconds: fail.retryAfterSeconds,
        remainingAttempts: 0,
      });
    }
    return res.status(401).json({
      error: `Respuesta incorrecta. Intentos restantes: ${fail.remainingAttempts}.`,
      locked: false,
      remainingAttempts: fail.remainingAttempts,
    });
  }

  // Mark challenge single-use consumed (keep until token expiry + 1m)
  consumedAiChallengeJtis.set(
    preAuth.jti,
    typeof preAuth.exp === 'number' ? preAuth.exp + 60 * 1000 : Date.now() + 6 * 60 * 1000
  );
  if (enforceRateLimit) clearAttempts(bucketKey);

  const sessionToken = signToken(
    {
      scope: 'dsb_session',
      userId: account.id,
      user: account.username,
      role: 'ai_manager',
      tokenVersion: account.tokenVersion || 1,
      exp: Date.now() + 8 * 60 * 60 * 1000,
    },
    signingSecret
  );

  return res.json({
    ok: true,
    sessionToken,
    user: account.username,
    username: account.username,
    userId: account.id,
    displayName: account.displayName,
    role: 'ai_manager',
    tag: account.tag,
    avatarUrl: account.avatarUrl ?? null,
  });
});

// Verify active DSB session (validates active status + live tokenVersion)
async function handleGetAuthSession(req, res) {
  const session = await getAuthenticatedSession(req);
  if (!session) {
    return res.status(401).json({ ok: false, authenticated: false, valid: false });
  }
  let canCreateLeaders = false;
  let canTransferBetweenDistribuidores = false;
  if (session.role === 'lider') {
    try {
      const store = await getActiveStore();
      canCreateLeaders = getAuthorizedLeaderCreatorIds(store).includes(session.userId);
      canTransferBetweenDistribuidores = getAuthorizedCrossDistribuidorTransferIds(store).includes(
        session.userId
      );
    } catch {
      canCreateLeaders = false;
      canTransferBetweenDistribuidores = false;
    }
  }
  return res.json({
    ok: true,
    authenticated: true,
    valid: true,
    user: session.user,
    username: session.username,
    userId: session.userId,
    displayName: session.displayName,
    role: session.role,
    tag: session.tag,
    avatarUrl: session.avatarUrl ?? null,
    canCreateLeaders,
    canTransferBetweenDistribuidores,
  });
}

app.get('/api/auth/session', handleGetAuthSession);
app.get('/api/auth/me', handleGetAuthSession);

// Self-service profile photo / custom SVG avatar update — strictly Propietario (admin) and AI Manager only
app.patch('/api/auth/me/avatar', requireDsbAuth, async (req, res) => {
  applyNoStoreHeaders(res);

  const session = req.dsbSession;
  if (!isElevatedAdminRole(session.role)) {
    await recordSecurityAlert({
      code: 'rbac_unauthorized_attempt',
      severity: 'high',
      category: 'access',
      title: 'Intento bloqueado de editar avatar de perfil sin permisos',
      description: `${session.displayName || session.user} (${session.role}) intentó editar su foto/avatar de perfil vía PATCH /api/auth/me/avatar.`,
      actorRole: session.role,
      actorName: session.displayName || session.user,
      actorTag: session.tag || null,
      leaderAccountId: session.leaderAccountId || null,
      ipMasked: maskIp(getClientIp(req)),
      metadata: {
        method: req.method,
        path: String(req.originalUrl || req.path || '').slice(0, 160),
        reason: 'self_avatar_edit_denied',
      },
    });
    return res.status(403).json({
      error: 'Solo los Distribuidores y AI Manager pueden editar fotos o avatares de perfil.',
    });
  }

  const { avatarUrl } = req.body || {};
  if (avatarUrl === undefined) {
    return res.status(400).json({
      error: 'Debes proporcionar avatarUrl (imagen válida, avatar SVG seguro o null para eliminar).',
    });
  }

  const preserveProxyAvatar = isAvatarProxyUrl(avatarUrl);
  const avatarCheck = preserveProxyAvatar ? { ok: true, value: null } : sanitizeAvatarUrl(avatarUrl);
  if (!avatarCheck.ok) {
    return res.status(400).json({ error: avatarCheck.error });
  }

  return withStoreMutationLock(async () => {
    try {
      const [accounts, store] = await Promise.all([fetchAllAuthAccounts(), getActiveStore()]);
      const current = accounts.find((a) => a.id === session.userId);
      if (!current || !current.active) {
        return res.status(404).json({ error: 'Cuenta no encontrada o inactiva.' });
      }

      const resolvedAvatarValue = preserveProxyAvatar ? current.avatarUrl ?? null : avatarCheck.value;
      const nextAccount = {
        ...current,
        avatarUrl: resolvedAvatarValue,
        updatedAt: new Date().toISOString(),
      };
      await persistUpdatedAuthAccount(nextAccount);

      const actor = buildActorFromSession(session, session.role, getRoleDisplayLabelEs(session.role));
      await recordActivityLog(
        {
          action: 'account_updated',
          category: 'accounts',
          ...actor,
          leaderAccountId: isOrgLeaderRole(session.role) ? session.userId : null,
          summary: `${actor.actorName} ${
            resolvedAvatarValue ? 'actualizó su foto o avatar de perfil' : 'eliminó su foto de perfil'
          }.`,
          targetType: 'account',
          targetId: nextAccount.id,
          targetLabel: `${nextAccount.displayName} (@${nextAccount.username})`,
          metadata: {
            role: nextAccount.role,
            avatarAction: avatarCheck.value ? 'updated' : 'cleared',
          },
        },
        { store: USE_SUPABASE ? undefined : store }
      );

      const updatedAccounts = await fetchAllAuthAccounts();
      const sanitizedUser = sanitizeAccountForClient(
        nextAccount,
        store.referrers || [],
        updatedAccounts,
        getAuthorizedLeaderCreatorIds(store),
        getAuthorizedCrossDistribuidorTransferIds(store),
        null,
        session?.role === 'ai_manager'
          ? { includeAiManagerFields: true, processControls: store.settings?.processControls }
          : null
      );

      return res.json({
        ok: true,
        user: sanitizedUser,
      });
    } catch (err) {
      logServerError('PATCH /api/auth/me/avatar', err);
      return res.status(503).json({ error: 'No se pudo actualizar la foto de perfil.' });
    }
  });
});

// Update Admin / AI Manager Username, Password, or PIN — Opción A: exclusive to AI Manager (no securityKey/PIN check required)
app.post('/api/auth/update-credentials', requireAiManagerForAdminCreds, async (req, res) => {
  const {
    targetAccountId,
    newUsername,
    newPassword,
    confirmNewPassword,
    newPin,
  } = req.body || {};

  return withStoreMutationLock(async () => {
    try {
      const accounts = await fetchAllAuthAccounts();
      const cleanTargetId =
        typeof targetAccountId === 'string' && targetAccountId.trim()
          ? targetAccountId.trim()
          : req.dsbSession.userId;
      const targetAdmin = accounts.find(
        (a) => a.id === cleanTargetId && isElevatedAdminRole(a.role)
      );

      if (!targetAdmin) {
        return res.status(404).json({ error: 'Cuenta de administrador no encontrada.' });
      }

      const nextAccount = { ...targetAdmin };
      let hasChange = false;

      if (typeof newUsername === 'string' && newUsername.trim()) {
        const cleanNewUser = newUsername.trim();
        if (!USERNAME_RE.test(cleanNewUser) || cleanNewUser.toLowerCase() === 'admincripian') {
          return res.status(400).json({
            error: 'El usuario debe tener entre 3 y 40 caracteres válidos (letras, números, . _ -).',
          });
        }
        const dup = accounts.some(
          (a) => a.id !== targetAdmin.id && a.username.toLowerCase() === cleanNewUser.toLowerCase()
        );
        if (dup) {
          return res.status(409).json({ error: `El usuario "${cleanNewUser}" ya está en uso.` });
        }
        nextAccount.username = cleanNewUser;
        hasChange = true;
      }

      if (typeof newPassword === 'string' && newPassword.length > 0) {
        if (newPassword.length < 8) {
          return res.status(400).json({
            error: 'La nueva contraseña debe tener al menos 8 caracteres.',
          });
        }
        if (
          confirmNewPassword !== undefined &&
          confirmNewPassword !== '' &&
          confirmNewPassword !== newPassword
        ) {
          return res.status(400).json({
            error: 'La confirmación de la nueva contraseña no coincide.',
          });
        }
        const hashed = hashSecret(newPassword);
        nextAccount.passwordSalt = hashed.salt;
        nextAccount.passwordHash = USE_SUPABASE ? hashed.combined : hashed.hash;
        nextAccount.passwordVaultEnc = encryptVaultPassword(newPassword);
        hasChange = true;
      }

      if (newPin === null) {
        nextAccount.pinSalt = null;
        nextAccount.pinHash = null;
        hasChange = true;
      } else if (typeof newPin === 'string' && newPin.trim().length > 0) {
        const cleanNextPin = newPin.trim();
        if (!/^\d{4,12}$/.test(cleanNextPin)) {
          return res.status(400).json({
            error: 'El nuevo PIN debe contener entre 4 y 12 dígitos numéricos.',
          });
        }
        const hashedPin = hashSecret(cleanNextPin);
        nextAccount.pinSalt = hashedPin.salt;
        nextAccount.pinHash = USE_SUPABASE ? hashedPin.combined : hashedPin.hash;
        hasChange = true;
      }

      if (!hasChange) {
        return res.status(400).json({
          error: 'Debes indicar al menos un cambio (usuario, contraseña o PIN).',
        });
      }

      nextAccount.tokenVersion = (targetAdmin.tokenVersion || 1) + 1;
      nextAccount.updatedAt = new Date().toISOString();

      await persistUpdatedAuthAccount(nextAccount);

      const credActor = buildActorFromSession(req.dsbSession, 'ai_manager', 'Juan Orozco');
      await recordActivityLog({
        action: 'ai_manager_credentials_updated',
        category: 'accounts',
        ...credActor,
        summary: `${credActor.actorName} actualizó las credenciales de @${nextAccount.username}.`,
        fromState: null,
        toState: 'Credenciales actualizadas',
        targetType: 'account',
        targetId: nextAccount.id,
        targetLabel: `${nextAccount.displayName} (@${nextAccount.username})`,
        metadata: {
          scope: 'update_credentials',
          changedUsername: Boolean(typeof newUsername === 'string' && newUsername.trim()),
          changedPassword: Boolean(typeof newPassword === 'string' && newPassword.length > 0),
          changedPin: newPin === null || Boolean(typeof newPin === 'string' && newPin.trim().length > 0),
        },
      });

      const isSelf = String(nextAccount.id) === String(req.dsbSession.userId);
      let refreshedToken;
      if (isSelf) {
        const auth = ensureAuthStore();
        const signingSecret = getSigningSecret(auth);
        refreshedToken = signToken(
          {
            scope: 'dsb_session',
            userId: nextAccount.id,
            user: nextAccount.username,
            role: nextAccount.role,
            tokenVersion: nextAccount.tokenVersion,
            exp: Date.now() + 8 * 60 * 60 * 1000,
          },
          signingSecret
        );
      }

      return res.json({
        ok: true,
        username: nextAccount.username,
        ...(refreshedToken ? { sessionToken: refreshedToken } : {}),
        tokenVersion: nextAccount.tokenVersion,
        message: 'Credenciales actualizadas correctamente.',
      });
    } catch (err) {
      logServerError('POST /api/auth/update-credentials', err);
      if (isUniqueViolationError(err)) {
        return res.status(409).json({
          error: 'El nuevo nombre de usuario ya está en uso.',
        });
      }
      return res.status(503).json({
        error: 'No se pudieron actualizar las credenciales.',
      });
    }
  });
});

// ----------------------------------------------------------------------------
// Admin Accounts Management (/api/accounts)
// ----------------------------------------------------------------------------

async function handleGetAccounts(req, res) {
  applyNoStoreHeaders(res);
  try {
    const [accounts, store] = await Promise.all([fetchAllAuthAccounts(), getActiveStore()]);
    const authCreatorIds = getAuthorizedLeaderCreatorIds(store);
    const authCrossDistIds = getAuthorizedCrossDistribuidorTransferIds(store);
    const visibleAccounts = filterVisibleAccountsForAdmin(
      accounts,
      req.dsbSession,
      authCrossDistIds,
      authCreatorIds
    );
    const lookupIndex = buildLookupIndex({ accounts, referrers: store.referrers || [] });
    const accountSanitizeOptions =
      req.dsbSession?.role === 'ai_manager'
        ? {
            includeAiManagerFields: true,
            processControls: sanitizeProcessControls(
              store.settings?.processControls,
              DEFAULT_PROCESS_CONTROLS
            ),
          }
        : null;
    return res.json({
      ok: true,
      accounts: visibleAccounts.map((a) =>
        sanitizeAccountForClient(
          a,
          store.referrers,
          accounts,
          authCreatorIds,
          authCrossDistIds,
          lookupIndex,
          accountSanitizeOptions
        )
      ),
    });
  } catch (err) {
    logServerError('GET /api/accounts', err);
    return res.status(503).json({ error: 'No se pudo consultar la lista de cuentas.' });
  }
}

app.get('/api/accounts', requireAdminRole, handleGetAccounts);
app.get('/api/auth/accounts', requireAdminRole, handleGetAccounts);

async function handleCreateAccount(req, res) {
  applyNoStoreHeaders(res);

  const {
    username,
    displayName,
    role,
    tag,
    avatarUrl,
    leaderAccountId: rawLeaderAccountId,
    password,
    confirmPassword,
    pin,
  } = req.body || {};
  const cleanRole = typeof role === 'string' ? role.trim() : '';
  const actorRole = req.dsbSession.role;
  const actorLabel = getRoleDisplayLabelEs(actorRole);

  if (cleanRole === 'ai_manager' && actorRole !== 'ai_manager') {
    await recordSecurityAlert({
      code: 'rbac_unauthorized_attempt',
      severity: 'critical',
      category: 'access',
      title: 'Intento bloqueado de crear cuenta AI Manager',
      description: `${req.dsbSession?.displayName || req.dsbSession?.user || actorLabel} (${actorRole}) intentó crear una cuenta con rol "ai_manager".`,
      actorRole,
      actorName: req.dsbSession?.displayName || req.dsbSession?.user || actorLabel,
      actorTag: req.dsbSession?.tag || null,
      ipMasked: maskIp(getClientIp(req)),
      metadata: {
        reason: 'unauthorized_ai_manager_create_attempt',
        method: req.method,
        path: String(req.originalUrl || req.path || '').slice(0, 160),
      },
    });
    return res.status(403).json({
      error: 'Acceso denegado. No tienes permisos para crear cuentas de AI Manager.',
    });
  }

  // Creating 'lider' (Propietario) is EXCLUSIVELY restricted to AI Manager!
  if (cleanRole === 'lider' && actorRole !== 'ai_manager') {
    await recordSecurityAlert({
      code: 'rbac_unauthorized_attempt',
      severity: 'high',
      category: 'access',
      title: 'Intento bloqueado de crear cuenta de Propietario',
      description: `${req.dsbSession?.displayName || req.dsbSession?.user || actorLabel} (${actorRole}) intentó crear una cuenta con rol "lider" (Propietario).`,
      actorRole,
      actorName: req.dsbSession?.displayName || req.dsbSession?.user || actorLabel,
      actorTag: req.dsbSession?.tag || null,
      leaderAccountId: isOrgLeaderRole(actorRole) ? req.dsbSession.userId || null : null,
      ipMasked: maskIp(getClientIp(req)),
      metadata: {
        reason: 'unauthorized_lider_create_role_denied',
        method: req.method,
        path: String(req.originalUrl || req.path || '').slice(0, 160),
      },
    });
    return res.status(403).json({
      error: 'Solo el AI Manager tiene potestad para crear cuentas de Propietario.',
    });
  }

  // Creating 'admin' (Distribuidor): AI Manager (no password) OR AI-Manager-authorized Propietario (with own/AI password)
  if (cleanRole === 'admin') {
    if (actorRole === 'ai_manager') {
      // AI Manager creates Distribuidor accounts directly with NO password required
    } else if (actorRole === 'lider') {
      let preStore;
      let preAccounts;
      try {
        [preStore, preAccounts] = await Promise.all([getActiveStore(), fetchAllAuthAccounts()]);
      } catch (err) {
        logServerError('POST /api/accounts admin precheck', err);
        return res.status(503).json({ error: 'No se pudo verificar la autorización para crear Distribuidores.' });
      }
      const authorizedIds = getAuthorizedLeaderCreatorIds(preStore);
      if (!authorizedIds.includes(req.dsbSession.userId)) {
        await recordSecurityAlert({
          code: 'rbac_unauthorized_attempt',
          severity: 'high',
          category: 'access',
          title: 'Intento bloqueado de crear Distribuidor sin autorización del AI Manager',
          description: `${req.dsbSession?.displayName || req.dsbSession?.user || 'Propietario'} intentó crear una cuenta de Distribuidor sin autorización activa del AI Manager.`,
          actorRole: 'lider',
          actorName: req.dsbSession?.displayName || req.dsbSession?.user || 'Propietario',
          actorTag: req.dsbSession?.tag || null,
          leaderAccountId: req.dsbSession.userId || null,
          ipMasked: maskIp(getClientIp(req)),
          metadata: {
            reason: 'unauthorized_distribuidor_create_attempt',
            method: req.method,
            path: String(req.originalUrl || req.path || '').slice(0, 160),
          },
        });
        return res.status(403).json({
          error: 'No tienes autorización activa del AI Manager para crear nuevos Distribuidores.',
        });
      }
      const candidatePassword =
        (typeof req.body?.adminPassword === 'string' && req.body.adminPassword.length > 0
          ? req.body.adminPassword
          : typeof req.headers['x-admin-password'] === 'string' && req.headers['x-admin-password'].length > 0
            ? req.headers['x-admin-password']
            : '');
      if (!candidatePassword) {
        return res.status(401).json({
          error: 'Ingresa tu contraseña de Propietario o la del AI Manager para crear un nuevo Distribuidor.',
          code: 'ADMIN_PASSWORD_REQUIRED',
        });
      }
      const okLeaderPass = await verifyLeaderOrAiManagerPassword(
        candidatePassword,
        req.dsbSession.userId,
        preAccounts
      );
      if (!okLeaderPass) {
        return res.status(403).json({
          error: 'Contraseña incorrecta. Ingresa tu contraseña de Propietario o la del AI Manager.',
          code: 'INVALID_ADMIN_PASSWORD',
        });
      }
    } else {
      await recordSecurityAlert({
        code: 'rbac_unauthorized_attempt',
        severity: 'high',
        category: 'access',
        title: 'Intento bloqueado de crear cuenta de Distribuidor',
        description: `${req.dsbSession?.displayName || req.dsbSession?.user || actorLabel} (${actorRole}) intentó crear una cuenta con rol "admin" (Distribuidor).`,
        actorRole,
        actorName: req.dsbSession?.displayName || req.dsbSession?.user || actorLabel,
        actorTag: req.dsbSession?.tag || null,
        leaderAccountId: isOrgLeaderRole(actorRole) ? req.dsbSession.userId || null : null,
        ipMasked: maskIp(getClientIp(req)),
        metadata: {
          reason: 'unauthorized_distribuidor_create_role_denied',
          method: req.method,
          path: String(req.originalUrl || req.path || '').slice(0, 160),
        },
      });
      return res.status(403).json({
        error: 'Solo el AI Manager o un Propietario autorizado pueden crear cuentas de Distribuidor.',
      });
    }
  } else if (cleanRole !== 'lider') {
    if (!(await verifyCurrentAdminPasswordForMutation(req, res))) return;
  }

  const cleanUser = typeof username === 'string' ? username.trim() : '';
  const cleanDisplayName = typeof displayName === 'string' ? displayName.trim() : '';
  const normalizedTag = normalizeReferralCode(tag);
  const avatarCheck = sanitizeAvatarUrl(avatarUrl);
  const cleanPin = typeof pin === 'string' ? pin.trim() : '';

  if (!USERNAME_RE.test(cleanUser) || cleanUser.toLowerCase() === 'admincripian') {
    return res.status(400).json({
      error: 'El nombre de usuario debe tener entre 3 y 40 caracteres válidos (letras, números, . _ -).',
    });
  }
  if (cleanDisplayName.length < 2) {
    return res.status(400).json({ error: 'El nombre visible debe tener al menos 2 caracteres.' });
  }
  if (
    cleanRole !== 'lider' &&
    cleanRole !== 'admin' &&
    cleanRole !== 'telemarketing' &&
    cleanRole !== 'vendedor'
  ) {
    return res.status(400).json({
      error: 'El rol debe ser "lider", "admin", "telemarketing" o "vendedor".',
    });
  }
  if (isOrgLeaderRole(cleanRole) && !/^\d{4,8}$/.test(cleanPin)) {
    return res.status(400).json({
      error: 'Las cuentas de Propietario y Distribuidor requieren un PIN numérico de 4 a 8 dígitos.',
    });
  }
  if (!normalizedTag) {
    return res.status(400).json({
      error: 'El tag debe tener entre 2 y 32 caracteres alfanuméricos o guiones.',
    });
  }
  if (!avatarCheck.ok) {
    return res.status(400).json({ error: avatarCheck.error });
  }
  if (typeof password !== 'string' || password.length < 8) {
    return res.status(400).json({
      error: 'La contraseña debe tener al menos 8 caracteres.',
    });
  }
  if (typeof confirmPassword !== 'string' || password !== confirmPassword) {
    return res.status(400).json({
      error: 'Las contraseñas no coinciden.',
    });
  }

  return withStoreMutationLock(async () => {
    let createdAccountId = null;
    try {
      const [accounts, store] = await Promise.all([fetchAllAuthAccounts(), getActiveStore()]);
      if (accounts.some((a) => a.username.toLowerCase() === cleanUser.toLowerCase())) {
        return res.status(409).json({ error: `El usuario "${cleanUser}" ya existe.` });
      }
      if (accounts.some((a) => a.tag.toUpperCase() === normalizedTag)) {
        return res.status(409).json({ error: `El tag "${normalizedTag}" ya está asignado a otra cuenta.` });
      }
      if ((store.referrers || []).some((r) => r.code.toUpperCase() === normalizedTag)) {
        return res.status(409).json({ error: `El tag "${normalizedTag}" ya está en uso en embajadores.` });
      }

      const nowIso = new Date().toISOString();
      const hashed = hashSecret(password);
      const pinHashed = isOrgLeaderRole(cleanRole) ? hashSecret(cleanPin) : null;

      let resolvedLeaderAccountId = null;
      if (cleanRole === 'admin') {
        if (req.dsbSession.role === 'lider') {
          // Propietario creating a subordinate Distribuidor: link Distribuidor under this Propietario
          resolvedLeaderAccountId = req.dsbSession.userId || null;
        } else if (req.dsbSession.role === 'ai_manager') {
          const requestedParent =
            typeof rawLeaderAccountId === 'string' && rawLeaderAccountId.trim()
              ? rawLeaderAccountId.trim()
              : null;
          if (requestedParent) {
            const parentPropietario = accounts.find(
              (a) => a && a.id === requestedParent && a.role === 'lider'
            );
            if (parentPropietario) {
              resolvedLeaderAccountId = parentPropietario.id;
            }
          }
        }
      } else if (cleanRole === 'vendedor' || cleanRole === 'telemarketing') {
        if (req.dsbSession.role === 'ai_manager') {
          const requestedLeader =
            typeof rawLeaderAccountId === 'string' && rawLeaderAccountId.trim()
              ? rawLeaderAccountId.trim()
              : null;
          if (requestedLeader) {
            const leaderAcc = accounts.find(
              (a) => a.id === requestedLeader && isOrgLeaderRole(a.role)
            );
            if (!leaderAcc) {
              return res.status(400).json({
                error: 'El Propietario o Distribuidor seleccionado no existe o no es válido.',
              });
            }
            resolvedLeaderAccountId = leaderAcc.id;
          } else if (cleanRole === 'vendedor') {
            resolvedLeaderAccountId = resolveDefaultLegacyLeaderId(accounts);
          } else {
            // Global telemarketing when AI Manager omits or passes null
            resolvedLeaderAccountId = null;
          }
        } else {
          // Propietario ('lider') or Distribuidor ('admin'): automatically link created team account to own org root
          resolvedLeaderAccountId = req.dsbSession.userId || null;
        }
      }

      const newAccount = {
        id: generateId(cleanRole === 'lider' ? 'ldr' : cleanRole === 'admin' ? 'adm' : 'usr'),
        username: cleanUser,
        displayName: cleanDisplayName.slice(0, 100),
        role: cleanRole,
        tag: normalizedTag,
        avatarUrl: avatarCheck.value,
        leaderAccountId: resolvedLeaderAccountId,
        active: true,
        passwordSalt: hashed.salt,
        passwordHash: USE_SUPABASE ? hashed.combined : hashed.hash,
        passwordVaultEnc: encryptVaultPassword(password),
        pinSalt: pinHashed ? pinHashed.salt : null,
        pinHash: pinHashed ? (USE_SUPABASE ? pinHashed.combined : pinHashed.hash) : null,
        tokenVersion: 1,
        createdAt: nowIso,
        updatedAt: nowIso,
      };

      await persistNewAuthAccount(newAccount);
      createdAccountId = newAccount.id;

      let syncedReferrer = null;
      if (newAccount.role === 'vendedor') {
        syncedReferrer = await syncVendedorReferrer(store, newAccount, {
          mode: 'upsert',
          accounts: [...accounts, newAccount],
        });
      }

      if (isOrgLeaderRole(newAccount.role)) {
        const createdRankLabel = getRoleDisplayLabelEs(newAccount.role);
        await recordSecurityAlert(
          {
            code: 'admin_audit_event',
            severity: 'medium',
            category: 'audit',
            title: `Nueva cuenta de ${createdRankLabel} creada`,
            description: `${req.dsbSession?.displayName || req.dsbSession?.user || actorLabel} creó la cuenta de ${createdRankLabel} "${newAccount.displayName}" (@${newAccount.username}, tag ${newAccount.tag}).`,
            actorRole,
            actorName: req.dsbSession?.displayName || req.dsbSession?.user || actorLabel,
            actorTag: req.dsbSession?.tag || null,
            leaderAccountId: isOrgLeaderRole(actorRole) ? req.dsbSession.userId || null : null,
            ipMasked: maskIp(getClientIp(req)),
            metadata: {
              action: newAccount.role === 'lider' ? 'lider_account_created' : 'admin_account_created',
              createdAccountId: newAccount.id,
              createdUsername: newAccount.username,
              createdRole: newAccount.role,
              createdTag: newAccount.tag,
            },
          },
          { store: USE_SUPABASE ? undefined : store }
        );
      }

      const createAccActor = buildActorFromSession(req.dsbSession, actorRole, actorLabel);
      await recordActivityLog(
        {
          action: 'account_created',
          category: 'accounts',
          ...createAccActor,
          leaderAccountId: isOrgLeaderRole(actorRole) ? req.dsbSession.userId || null : resolvedLeaderAccountId,
          summary: `${createAccActor.actorName} creó la cuenta ${getRoleDisplayLabelEs(newAccount.role)} "${newAccount.displayName}" (@${newAccount.username}, tag ${newAccount.tag}).`,
          fromState: null,
          toState: newAccount.role,
          targetType: 'account',
          targetId: newAccount.id,
          targetLabel: `${newAccount.displayName} (@${newAccount.username})`,
          metadata: {
            role: newAccount.role,
            username: newAccount.username,
            tag: newAccount.tag,
          },
        },
        { store: USE_SUPABASE ? undefined : store }
      );

      const [updatedAccounts, updatedStore] = await Promise.all([
        fetchAllAuthAccounts(),
        USE_SUPABASE ? getActiveStore() : Promise.resolve(store),
      ]);
      const authCreatorIds = getAuthorizedLeaderCreatorIds(updatedStore);
      const authCrossDistIds = getAuthorizedCrossDistribuidorTransferIds(updatedStore);
      const sanitizedState = sanitizeStateForClient(
        updatedStore,
        req.dsbSession,
        req.dsbSession.role,
        updatedAccounts
      );

      return res.status(201).json({
        ok: true,
        account: sanitizeAccountForClient(
          newAccount,
          updatedStore.referrers,
          updatedAccounts,
          authCreatorIds,
          authCrossDistIds,
          null,
          req.dsbSession?.role === 'ai_manager'
            ? {
                includeAiManagerFields: true,
                processControls: updatedStore.settings?.processControls,
              }
            : null
        ),
        referrer: syncedReferrer,
        accounts: sanitizedState.accounts,
        state: sanitizedState,
      });
    } catch (err) {
      logServerError('POST /api/accounts', err);
      if (createdAccountId) {
        await persistDeletedAuthAccount(createdAccountId).catch(() => {});
      }
      if (isUniqueViolationError(err)) {
        return res.status(409).json({
          error: `El usuario "${cleanUser}" o el tag "${normalizedTag}" ya está registrado.`,
        });
      }
      return res.status(503).json({ error: 'No se pudo crear la cuenta.' });
    }
  });
}

app.post('/api/accounts', requireAdminRole, handleCreateAccount);
app.post('/api/auth/accounts', requireAdminRole, handleCreateAccount);

app.patch('/api/accounts/:id', requireAdminRole, async (req, res) => {
  applyNoStoreHeaders(res);

  const { id } = req.params;
  const { displayName, tag, avatarUrl, active, leaderAccountId: rawLeaderAccountId } = req.body || {};
  const isAiManager = req.dsbSession.role === 'ai_manager';

  // Strict multi-leader isolation: regular Propietario cannot modify ai_manager, another Propietario, or another Propietario's team
  if (!isAiManager) {
    try {
      const preCheckAccounts = await fetchAllAuthAccounts();
      const preTarget = preCheckAccounts.find((a) => a.id === id);
      if (preTarget && !accountBelongsToLeader(preTarget, req.dsbSession.userId, preCheckAccounts)) {
        const isOtherElevated = isElevatedAdminRole(preTarget.role);
        await recordSecurityAlert({
          code: 'rbac_unauthorized_attempt',
          severity: 'critical',
          category: 'access',
          title: isOtherElevated
            ? 'Intento bloqueado de modificar otra cuenta de distribuidor'
            : 'Intento bloqueado de modificar cuenta de otro distribuidor',
          description: `${req.dsbSession?.displayName || req.dsbSession?.user || 'Distribuidor'} intentó modificar la cuenta "${preTarget.displayName || preTarget.username}" (@${preTarget.username}).`,
          actorRole: req.dsbSession.role,
          actorName: req.dsbSession?.displayName || req.dsbSession?.user || 'Distribuidor',
          actorTag: req.dsbSession?.tag || null,
          leaderAccountId: req.dsbSession.userId || null,
          ipMasked: maskIp(getClientIp(req)),
          metadata: {
            reason: isOtherElevated ? 'cross_admin_edit_attempt' : 'cross_leader_team_edit_attempt',
            targetAccountId: preTarget.id,
            targetUsername: preTarget.username,
            targetRole: preTarget.role,
            method: req.method,
            path: String(req.originalUrl || req.path || '').slice(0, 160),
          },
        });
        return res.status(403).json({
          error: isOtherElevated
            ? 'Solo puedes modificar tu propia cuenta de Distribuidor.'
            : 'Acceso denegado. Esta cuenta pertenece a otro Distribuidor.',
        });
      }
    } catch (err) {
      logServerError('PATCH /api/accounts/:id precheck', err);
      return res.status(503).json({ error: 'No se pudo verificar la cuenta.' });
    }
  }

  if (!(await verifyCurrentAdminPasswordForMutation(req, res))) return;

  if (avatarUrl !== undefined) {
    const avatarCheck = sanitizeAvatarUrl(avatarUrl);
    if (!avatarCheck.ok) {
      return res.status(400).json({ error: avatarCheck.error });
    }
  }

  return withStoreMutationLock(async () => {
    try {
      const [accounts, store] = await Promise.all([fetchAllAuthAccounts(), getActiveStore()]);
      const current = accounts.find((a) => a.id === id);
      if (!current) {
        return res.status(404).json({ error: 'Cuenta no encontrada.' });
      }
      if (!isAiManager && !accountBelongsToLeader(current, req.dsbSession.userId, accounts)) {
        const isOtherElevated = isElevatedAdminRole(current.role);
        await recordSecurityAlert(
          {
            code: 'rbac_unauthorized_attempt',
            severity: 'critical',
            category: 'access',
            title: isOtherElevated
              ? 'Intento bloqueado de modificar otra cuenta de distribuidor'
              : 'Intento bloqueado de modificar cuenta de otro distribuidor',
            description: `${req.dsbSession?.displayName || req.dsbSession?.user || 'Distribuidor'} intentó modificar la cuenta "${current.displayName || current.username}" (@${current.username}).`,
            actorRole: req.dsbSession.role,
            actorName: req.dsbSession?.displayName || req.dsbSession?.user || 'Distribuidor',
            actorTag: req.dsbSession?.tag || null,
            leaderAccountId: req.dsbSession.userId || null,
            ipMasked: maskIp(getClientIp(req)),
            metadata: {
              reason: isOtherElevated ? 'cross_admin_edit_attempt' : 'cross_leader_team_edit_attempt',
              targetAccountId: current.id,
              targetUsername: current.username,
              targetRole: current.role,
              method: req.method,
              path: String(req.originalUrl || req.path || '').slice(0, 160),
            },
          },
          { store: USE_SUPABASE ? undefined : store }
        );
        return res.status(403).json({
          error: isOtherElevated
            ? 'Solo puedes modificar tu propia cuenta de Distribuidor.'
            : 'Acceso denegado. Esta cuenta pertenece a otro Distribuidor.',
        });
      }

      const nextAccount = { ...current };
      const previousTag = current.tag;

      if (avatarUrl !== undefined && !isAvatarProxyUrl(avatarUrl)) {
        const avatarCheck = sanitizeAvatarUrl(avatarUrl);
        nextAccount.avatarUrl = avatarCheck.value;
      }

      if (displayName !== undefined) {
        const cleanName = typeof displayName === 'string' ? displayName.trim() : '';
        if (cleanName.length < 2) {
          return res.status(400).json({ error: 'El nombre visible debe tener al menos 2 caracteres.' });
        }
        nextAccount.displayName = cleanName.slice(0, 100);
      }

      if (tag !== undefined) {
        const normalizedTag = normalizeReferralCode(tag);
        if (!normalizedTag) {
          return res.status(400).json({
            error: 'El tag debe tener entre 2 y 32 caracteres alfanuméricos o guiones.',
          });
        }
        const dupAccount = accounts.some(
          (a) => a.id !== current.id && a.tag.toUpperCase() === normalizedTag
        );
        if (dupAccount) {
          return res.status(409).json({ error: `El tag "${normalizedTag}" ya está en uso por otra cuenta.` });
        }
        const dupRef = (store.referrers || []).some(
          (r) => r.accountId !== current.id && r.code.toUpperCase() === normalizedTag
        );
        if (dupRef) {
          return res.status(409).json({ error: `El tag "${normalizedTag}" ya está en uso por otro embajador.` });
        }
        nextAccount.tag = normalizedTag;
      }

      if (typeof active === 'boolean') {
        if (!active && String(current.id) === String(req.dsbSession.userId)) {
          return res.status(400).json({
            error: 'No puedes desactivar tu propia cuenta.',
          });
        }
        if (!active && !isAiManager && isOrgLeaderRole(current.role)) {
          const otherActiveAdmins = accounts.filter(
            (a) => a.id !== current.id && isOrgLeaderRole(a.role) && a.active
          );
          if (otherActiveAdmins.length === 0) {
            return res.status(400).json({
              error: 'No puedes desactivar tu propia cuenta ni la última cuenta de administrador.',
            });
          }
        }
        if (current.active && !active) {
          nextAccount.tokenVersion = (current.tokenVersion || 1) + 1;
        }
        nextAccount.active = active;
      }

      if (
        isAiManager &&
        rawLeaderAccountId !== undefined &&
        (current.role === 'vendedor' || current.role === 'telemarketing')
      ) {
        const cleanLeader =
          typeof rawLeaderAccountId === 'string' && rawLeaderAccountId.trim()
            ? rawLeaderAccountId.trim()
            : null;
        if (cleanLeader) {
          const leaderAcc = accounts.find((a) => a.id === cleanLeader && isOrgLeaderRole(a.role));
          if (!leaderAcc) {
            return res.status(400).json({ error: 'El Propietario o Distribuidor seleccionado no existe o no es válido.' });
          }
          nextAccount.leaderAccountId = leaderAcc.id;
        } else if (current.role === 'telemarketing') {
          nextAccount.leaderAccountId = null;
        } else {
          return res.status(400).json({
            error: 'Un vendedor debe estar asignado a un Propietario o Distribuidor válido.',
          });
        }
      }

      nextAccount.updatedAt = new Date().toISOString();
      await persistUpdatedAuthAccount(nextAccount);

      if (nextAccount.role === 'vendedor') {
        await syncVendedorReferrer(store, nextAccount, { mode: 'upsert', previousTag, accounts });
        // Keep owned Embajadores' ownerVendedorName / ownerVendedorTag in sync
        const ownedEmbajadores = (store.referrers || []).filter(
          (r) => r.partnerType === 'embajador' && r.ownerVendedorAccountId === nextAccount.id
        );
        if (ownedEmbajadores.length > 0) {
          for (const emb of ownedEmbajadores) {
            const updatedEmb = normalizeReferrerRecord({
              ...emb,
              ownerVendedorName: nextAccount.displayName.slice(0, 120),
              ownerVendedorTag: nextAccount.tag,
            });
            if (USE_SUPABASE) {
              cacheReferrerMeta(updatedEmb);
              await supabaseWriteWithOptionalColumns(
                `referrers?id=eq.${encodeURIComponent(updatedEmb.id)}`,
                'PATCH',
                { Prefer: 'return=minimal' },
                {
                  owner_vendedor_name: updatedEmb.ownerVendedorName,
                  owner_vendedor_tag: updatedEmb.ownerVendedorTag,
                },
                REFERRER_OPTIONAL_COLUMNS
              ).catch((err) => {
                if (!isMissingReferrersTableError(err)) logServerError('syncOwnedEmbajadores', err);
              });
            } else {
              store.referrers = (store.referrers || []).map((r) =>
                r.id === updatedEmb.id ? updatedEmb : r
              );
            }
          }
          if (!USE_SUPABASE) {
            writeStore(store);
          }
        }
      }

      const updAccActor = buildActorFromSession(req.dsbSession, 'admin', 'Administrador');
      await recordActivityLog(
        {
          action: 'account_updated',
          category: 'accounts',
          ...updAccActor,
          summary: `${updAccActor.actorName} actualizó la cuenta "${nextAccount.displayName}" (@${nextAccount.username})${current.active !== nextAccount.active ? ` (${nextAccount.active ? 'activada' : 'desactivada'})` : ''}.`,
          fromState: current.active ? 'Activa' : 'Inactiva',
          toState: nextAccount.active ? 'Activa' : 'Inactiva',
          targetType: 'account',
          targetId: nextAccount.id,
          targetLabel: `${nextAccount.displayName} (@${nextAccount.username})`,
          metadata: {
            role: nextAccount.role,
            tag: nextAccount.tag,
            active: Boolean(nextAccount.active),
          },
        },
        { store: USE_SUPABASE ? undefined : store }
      );

      const [updatedAccounts, updatedStore] = await Promise.all([
        fetchAllAuthAccounts(),
        USE_SUPABASE ? getActiveStore() : Promise.resolve(store),
      ]);
      const sanitizedState = sanitizeStateForClient(
        updatedStore,
        req.dsbSession,
        req.dsbSession.role,
        updatedAccounts
      );

      return res.json({
        ok: true,
        account: sanitizeAccountForClient(
          nextAccount,
          updatedStore.referrers,
          updatedAccounts,
          getAuthorizedLeaderCreatorIds(updatedStore),
          getAuthorizedCrossDistribuidorTransferIds(updatedStore),
          null,
          req.dsbSession?.role === 'ai_manager'
            ? {
                includeAiManagerFields: true,
                processControls: updatedStore.settings?.processControls,
              }
            : null
        ),
        accounts: sanitizedState.accounts,
        state: sanitizedState,
      });
    } catch (err) {
      logServerError('PATCH /api/accounts/:id', err);
      if (isUniqueViolationError(err)) {
        return res.status(409).json({ error: 'El tag o usuario indicado ya está en uso.' });
      }
      return res.status(503).json({ error: 'No se pudo actualizar la cuenta.' });
    }
  });
});

app.delete('/api/accounts/:id', requireAdminRole, async (req, res) => {
  applyNoStoreHeaders(res);
  const { id } = req.params;
  const isAiManager = req.dsbSession.role === 'ai_manager';

  // AI Manager can delete ANY account (including Admins), EXCEPT own ai_manager account (400)
  // Regular admin cannot delete any Admin or AI Manager account (403 + critical alert)
  try {
    const preCheckAccounts = await fetchAllAuthAccounts();
    const preTarget = preCheckAccounts.find((a) => a.id === id);
    if (isAiManager) {
      if (preTarget && String(preTarget.id) === String(req.dsbSession.userId)) {
        return res.status(400).json({
          error: 'No puedes eliminar tu propia cuenta de AI Manager.',
        });
      }
    } else if (preTarget && (isElevatedAdminRole(preTarget.role) || !accountBelongsToLeader(preTarget, req.dsbSession.userId, preCheckAccounts))) {
      const isOtherElevated =
        isElevatedAdminRole(preTarget.role) && String(preTarget.id) !== String(req.dsbSession.userId);
      const isForeignTeam = !isElevatedAdminRole(preTarget.role);
      if (isOtherElevated || isForeignTeam) {
        await recordSecurityAlert({
          code: 'rbac_unauthorized_attempt',
          severity: 'critical',
          category: 'access',
          title: isOtherElevated
            ? 'Intento bloqueado de eliminar otra cuenta de distribuidor'
            : 'Intento bloqueado de eliminar cuenta de otro distribuidor',
          description: `${req.dsbSession?.displayName || req.dsbSession?.user || 'Distribuidor'} intentó eliminar la cuenta "${preTarget.displayName || preTarget.username}" (@${preTarget.username}).`,
          actorRole: req.dsbSession.role,
          actorName: req.dsbSession?.displayName || req.dsbSession?.user || 'Distribuidor',
          actorTag: req.dsbSession?.tag || null,
          leaderAccountId: req.dsbSession.userId || null,
          ipMasked: maskIp(getClientIp(req)),
          metadata: {
            reason: isOtherElevated ? 'cross_admin_delete_attempt' : 'cross_leader_team_delete_attempt',
            targetAccountId: preTarget.id,
            targetUsername: preTarget.username,
            targetRole: preTarget.role,
            method: req.method,
            path: String(req.originalUrl || req.path || '').slice(0, 160),
          },
        });
      }
      return res.status(403).json({
        error: isForeignTeam
          ? 'Acceso denegado. Esta cuenta pertenece a otro Distribuidor.'
          : isOtherElevated
            ? 'No tienes permisos para eliminar otra cuenta de Distribuidor.'
            : 'No se pueden eliminar cuentas de Distribuidor.',
      });
    }
  } catch (err) {
    logServerError('DELETE /api/accounts/:id precheck', err);
    return res.status(503).json({ error: 'No se pudo verificar la cuenta.' });
  }

  if (!(await verifyCurrentAdminPasswordForMutation(req, res))) return;

  return withStoreMutationLock(async () => {
    try {
      const [accounts, store] = await Promise.all([fetchAllAuthAccounts(), getActiveStore()]);
      const target = accounts.find((a) => a.id === id);
      if (!target) {
        return res.status(404).json({ error: 'Cuenta no encontrada.' });
      }
      if (isAiManager) {
        if (String(target.id) === String(req.dsbSession.userId)) {
          return res.status(400).json({
            error: 'No puedes eliminar tu propia cuenta de AI Manager.',
          });
        }
      } else if (isElevatedAdminRole(target.role) || !accountBelongsToLeader(target, req.dsbSession.userId, accounts)) {
        const isOtherElevated =
          isElevatedAdminRole(target.role) && String(target.id) !== String(req.dsbSession.userId);
        const isForeignTeam = !isElevatedAdminRole(target.role);
        if (isOtherElevated || isForeignTeam) {
          await recordSecurityAlert(
            {
              code: 'rbac_unauthorized_attempt',
              severity: 'critical',
              category: 'access',
              title: isOtherElevated
                ? 'Intento bloqueado de eliminar otra cuenta de distribuidor'
                : 'Intento bloqueado de eliminar cuenta de otro distribuidor',
              description: `${req.dsbSession?.displayName || req.dsbSession?.user || 'Distribuidor'} intentó eliminar la cuenta "${target.displayName || target.username}" (@${target.username}).`,
              actorRole: req.dsbSession.role,
              actorName: req.dsbSession?.displayName || req.dsbSession?.user || 'Distribuidor',
              actorTag: req.dsbSession?.tag || null,
              leaderAccountId: req.dsbSession.userId || null,
              ipMasked: maskIp(getClientIp(req)),
              metadata: {
                reason: isOtherElevated ? 'cross_admin_delete_attempt' : 'cross_leader_team_delete_attempt',
                targetAccountId: target.id,
                targetUsername: target.username,
                targetRole: target.role,
                method: req.method,
                path: String(req.originalUrl || req.path || '').slice(0, 160),
              },
            },
            { store: USE_SUPABASE ? undefined : store }
          );
        }
        return res.status(403).json({
          error: isForeignTeam
            ? 'Acceso denegado. Esta cuenta pertenece a otro Distribuidor.'
            : isOtherElevated
              ? 'No tienes permisos para eliminar otra cuenta de Distribuidor.'
              : 'No se pueden eliminar cuentas de Distribuidor.',
        });
      }

      await persistDeletedAuthAccount(target.id);

      if (target.role === 'vendedor') {
        await syncVendedorReferrer(store, target, { mode: 'deactivate' });
      }

      const delAccActor = buildActorFromSession(req.dsbSession, 'admin', 'Administrador');
      await recordActivityLog(
        {
          action: 'account_deleted',
          category: 'accounts',
          ...delAccActor,
          summary: `${delAccActor.actorName} eliminó la cuenta ${target.role} "${target.displayName}" (@${target.username}).`,
          fromState: target.role,
          toState: 'Eliminada',
          targetType: 'account',
          targetId: target.id,
          targetLabel: `${target.displayName} (@${target.username})`,
          metadata: {
            role: target.role,
            username: target.username,
            tag: target.tag,
          },
        },
        { store: USE_SUPABASE ? undefined : store }
      );

      const [updatedAccounts, updatedStore] = await Promise.all([
        fetchAllAuthAccounts(),
        USE_SUPABASE ? getActiveStore() : Promise.resolve(store),
      ]);
      const sanitizedState = sanitizeStateForClient(updatedStore, req.dsbSession, 'admin', updatedAccounts);

      return res.json({
        ok: true,
        accounts: sanitizedState.accounts,
        state: sanitizedState,
      });
    } catch (err) {
      logServerError('DELETE /api/accounts/:id', err);
      return res.status(503).json({ error: 'No se pudo eliminar la cuenta.' });
    }
  });
});

// Change password for telemarketing / vendedor account, or supervised Distribuidor when called by Propietario
// - AI Manager: bypasses currentPassword and can update any role
// - Propietario ('lider') targeting a supervised Distribuidor ('admin'): requires Propietario's own password (or AI Manager password) via adminPassword / x-admin-password / currentPassword
// - Regular admin/lider targeting own vendedor/telemarketing: requires target's currentPassword
app.post('/api/accounts/:id/password', requireAdminRole, async (req, res) => {
  applyNoStoreHeaders(res);
  const { id } = req.params;
  const { currentPassword, adminPassword, newPassword, confirmNewPassword } = req.body || {};
  const isAiManager = req.dsbSession.role === 'ai_manager';

  if (typeof newPassword !== 'string' || newPassword.length < 8) {
    return res.status(400).json({ error: 'La nueva contraseña debe tener al menos 8 caracteres.' });
  }
  if (isAiManager) {
    if (
      confirmNewPassword !== undefined &&
      confirmNewPassword !== '' &&
      newPassword !== confirmNewPassword
    ) {
      return res.status(400).json({ error: 'La confirmación de la nueva contraseña no coincide.' });
    }
  } else if (typeof confirmNewPassword !== 'string' || newPassword !== confirmNewPassword) {
    return res.status(400).json({ error: 'La confirmación de la nueva contraseña no coincide.' });
  }

  return withStoreMutationLock(async () => {
    try {
      const [accounts, store] = await Promise.all([fetchAllAuthAccounts(), getActiveStore()]);
      const target = accounts.find((a) => a.id === id);
      if (!target) {
        return res.status(404).json({ error: 'Cuenta no encontrada.' });
      }

      const authorizedLeaderCreatorIds = getAuthorizedLeaderCreatorIds(store);
      const propietarioCanManageDistribuidores =
        req.dsbSession.role === 'lider' &&
        authorizedLeaderCreatorIds.includes(req.dsbSession.userId);
      const isPropietarioEditingDistribuidor =
        propietarioCanManageDistribuidores &&
        isDistribuidorSupervisedByPropietario(target, req.dsbSession.userId);

      if (
        !isAiManager &&
        !isPropietarioEditingDistribuidor &&
        !isElevatedAdminRole(target.role) &&
        (typeof currentPassword !== 'string' || !currentPassword)
      ) {
        return res.status(400).json({ error: 'Debes ingresar la contraseña actual de la cuenta.' });
      }

      if (
        !isAiManager &&
        !isPropietarioEditingDistribuidor &&
        (isElevatedAdminRole(target.role) || !accountBelongsToLeader(target, req.dsbSession.userId, accounts))
      ) {
        const isElevated = isElevatedAdminRole(target.role);
        await recordSecurityAlert(
          {
            code: 'rbac_unauthorized_attempt',
            severity: 'critical',
            category: 'access',
            title: isElevated
              ? 'Intento bloqueado de cambiar contraseña de cuenta privilegiada'
              : 'Intento bloqueado de cambiar contraseña de cuenta de otro distribuidor',
            description: `${req.dsbSession?.displayName || req.dsbSession?.user || 'Distribuidor'} intentó cambiar la contraseña de "${target.displayName || target.username}" (@${target.username}, rol ${target.role}) vía /api/accounts/:id/password.`,
            actorRole: req.dsbSession.role,
            actorName: req.dsbSession?.displayName || req.dsbSession?.user || 'Distribuidor',
            actorTag: req.dsbSession?.tag || null,
            leaderAccountId: req.dsbSession.userId || null,
            ipMasked: maskIp(getClientIp(req)),
            metadata: {
              reason: isElevated ? 'unauthorized_admin_password_attempt' : 'cross_leader_password_attempt',
              targetAccountId: target.id,
              targetUsername: target.username,
              targetRole: target.role,
              method: req.method,
              path: String(req.originalUrl || req.path || '').slice(0, 160),
            },
          },
          { store: USE_SUPABASE ? undefined : store }
        );
        return res.status(403).json({
          error: isElevated
            ? 'Solo el AI Manager puede cambiar contraseñas o PINs de cuentas de Distribuidor.'
            : 'Acceso denegado. Esta cuenta pertenece a otro Distribuidor.',
        });
      }

      if (isPropietarioEditingDistribuidor) {
        const candidatePwd =
          typeof adminPassword === 'string' && adminPassword.length > 0
            ? adminPassword
            : typeof req.headers['x-admin-password'] === 'string' && req.headers['x-admin-password'].length > 0
              ? req.headers['x-admin-password']
              : typeof currentPassword === 'string' && currentPassword.length > 0
                ? currentPassword
                : '';
        if (!candidatePwd) {
          return res.status(401).json({
            error: 'Ingresa tu contraseña de Propietario para cambiar la clave de este Distribuidor.',
            code: 'ADMIN_PASSWORD_REQUIRED',
          });
        }
        const okPass = await verifyLeaderPasswordWithRateLimit(req, res, {
          candidatePassword: candidatePwd,
          targetLeaderId: req.dsbSession.userId,
          accounts,
          scope: 'admin_action',
          errorMessage: 'Contraseña de Propietario incorrecta.',
          errorCode: 'INVALID_ADMIN_PASSWORD',
        });
        if (!okPass) return;
      } else if (!isAiManager) {
        if (typeof currentPassword !== 'string' || !currentPassword) {
          return res.status(400).json({ error: 'Debes ingresar la contraseña actual de la cuenta.' });
        }
        const enforceRateLimit = shouldEnforceAuthRateLimit(req);
        const pwdBucketKey = getBucketKey(req, 'account_password_change');
        if (enforceRateLimit) {
          const status = checkRateLimit(pwdBucketKey);
          if (status.locked) {
            return res.status(429).json({
              error: `Cambio de contraseña bloqueado temporalmente (${status.retryAfterSeconds}s).`,
              locked: true,
              retryAfterSeconds: status.retryAfterSeconds,
              remainingAttempts: 0,
            });
          }
        }
        const currentMatches = await verifyStoredSecret(
          currentPassword,
          target.passwordHash,
          target.passwordSalt
        );
        if (!currentMatches) {
          if (enforceRateLimit) {
            const fail = recordFailedAttempt(pwdBucketKey);
            return res.status(fail.locked ? 429 : 403).json({
              error: fail.locked
                ? 'Contraseña actual incorrecta. Bloqueo preventivo activado por 15 minutos.'
                : 'La contraseña actual ingresada para esta cuenta es incorrecta.',
              locked: fail.locked,
              retryAfterSeconds: fail.retryAfterSeconds,
              remainingAttempts: fail.remainingAttempts,
            });
          }
          return res.status(403).json({
            error: 'La contraseña actual ingresada para esta cuenta es incorrecta.',
          });
        }
        if (enforceRateLimit) clearAttempts(pwdBucketKey);
      }

      const hashed = hashSecret(newPassword);
      const updatedAccount = {
        ...target,
        passwordSalt: hashed.salt,
        passwordHash: USE_SUPABASE ? hashed.combined : hashed.hash,
        passwordVaultEnc: encryptVaultPassword(newPassword),
        tokenVersion: (target.tokenVersion || 1) + 1,
        updatedAt: new Date().toISOString(),
      };

      await persistUpdatedAuthAccount(updatedAccount);

      const pwdActor = buildActorFromSession(req.dsbSession, 'admin', 'Administrador');
      await recordActivityLog(
        {
          action: 'password_changed',
          category: 'accounts',
          ...pwdActor,
          ...(isOrgLeaderRole(req.dsbSession.role) ? { leaderAccountId: req.dsbSession.userId } : {}),
          summary: isPropietarioEditingDistribuidor
            ? `${pwdActor.actorName} cambió la contraseña del Distribuidor "${updatedAccount.displayName}" (@${updatedAccount.username}).`
            : `${pwdActor.actorName} cambió la contraseña de la cuenta "${updatedAccount.displayName}" (@${updatedAccount.username}).`,
          fromState: null,
          toState: 'Contraseña actualizada',
          targetType: 'account',
          targetId: updatedAccount.id,
          targetLabel: `${updatedAccount.displayName} (@${updatedAccount.username})`,
          metadata: {
            role: updatedAccount.role,
            username: updatedAccount.username,
            ...(isPropietarioEditingDistribuidor ? { editedByPropietario: true } : {}),
          },
        },
        { store: USE_SUPABASE ? undefined : store }
      );

      const isSelf = String(updatedAccount.id) === String(req.dsbSession.userId);
      let freshSessionToken;
      if (isSelf) {
        const auth = ensureAuthStore();
        const signingSecret = getSigningSecret(auth);
        freshSessionToken = signToken(
          {
            scope: 'dsb_session',
            userId: updatedAccount.id,
            user: updatedAccount.username,
            role: updatedAccount.role,
            tokenVersion: updatedAccount.tokenVersion,
            exp: Date.now() + 8 * 60 * 60 * 1000,
          },
          signingSecret
        );
      }

      return res.json({
        ok: true,
        account: sanitizeAccountForClient(
          updatedAccount,
          store.referrers,
          accounts,
          getAuthorizedLeaderCreatorIds(store),
          getAuthorizedCrossDistribuidorTransferIds(store),
          null,
          req.dsbSession?.role === 'ai_manager'
            ? { includeAiManagerFields: true, processControls: store.settings?.processControls }
            : null
        ),
        ...(freshSessionToken ? { sessionToken: freshSessionToken } : {}),
        message: 'Contraseña actualizada correctamente.',
      });
    } catch (err) {
      logServerError('POST /api/accounts/:id/password', err);
      return res.status(503).json({ error: 'No se pudo actualizar la contraseña de la cuenta.' });
    }
  });
});

// Change password for Admin or AI Manager account — Opción A: ONLY AI Manager (no securityKey/PIN required)
app.post('/api/accounts/:id/admin-password', requireAiManagerForAdminCreds, async (req, res) => {
  applyNoStoreHeaders(res);
  const { id } = req.params;
  const { newPassword, confirmNewPassword } = req.body || {};
  const clientIp = getClientIp(req);

  if (typeof newPassword !== 'string' || newPassword.length < 8) {
    return res.status(400).json({
      error: 'La nueva contraseña de administrador debe tener al menos 8 caracteres.',
    });
  }
  if (
    confirmNewPassword !== undefined &&
    confirmNewPassword !== '' &&
    confirmNewPassword !== newPassword
  ) {
    return res.status(400).json({
      error: 'La confirmación de la nueva contraseña no coincide.',
    });
  }

  return withStoreMutationLock(async () => {
    try {
      const [accounts, store] = await Promise.all([fetchAllAuthAccounts(), getActiveStore()]);
      const target = accounts.find((a) => a.id === id);
      if (!target) {
        return res.status(404).json({ error: 'Cuenta no encontrada.' });
      }
      if (!isElevatedAdminRole(target.role)) {
        return res.status(400).json({
          error: 'Esta operación solo está disponible para cuentas de administrador o AI Manager.',
        });
      }

      const hashed = hashSecret(newPassword);
      const nextAccount = {
        ...target,
        passwordSalt: hashed.salt,
        passwordHash: USE_SUPABASE ? hashed.combined : hashed.hash,
        passwordVaultEnc: encryptVaultPassword(newPassword),
        tokenVersion: (target.tokenVersion || 1) + 1,
        updatedAt: new Date().toISOString(),
      };

      await persistUpdatedAuthAccount(nextAccount);

      const isSelf = target.id === req.dsbSession.userId;
      const actorName = req.dsbSession?.displayName || req.dsbSession?.user || 'Juan Orozco';
      await recordSecurityAlert(
        {
          code: 'admin_audit_event',
          severity: 'medium',
          category: 'audit',
          title: 'Contraseña de administrador actualizada por AI Manager',
          description: isSelf
            ? `${actorName} actualizó su propia contraseña (${target.username}).`
            : `${actorName} actualizó la contraseña de ${target.displayName || target.username} (${target.username}).`,
          actorRole: 'ai_manager',
          actorName,
          actorTag: req.dsbSession?.tag || null,
          ipMasked: maskIp(clientIp),
          metadata: {
            action: 'admin_password_change',
            targetAccountId: target.id,
            targetUsername: target.username,
            selfUpdate: isSelf,
            tokenVersion: nextAccount.tokenVersion,
          },
        },
        { store: USE_SUPABASE ? undefined : store }
      );

      const admPwdActor = buildActorFromSession(req.dsbSession, 'ai_manager', 'Juan Orozco');
      await recordActivityLog(
        {
          action: 'ai_manager_credentials_updated',
          category: 'accounts',
          ...admPwdActor,
          summary: isSelf
            ? `${actorName} actualizó su propia contraseña (@${target.username}).`
            : `${actorName} actualizó la contraseña del administrador "${target.displayName || target.username}" (@${target.username}).`,
          fromState: null,
          toState: 'Contraseña actualizada',
          targetType: 'account',
          targetId: target.id,
          targetLabel: `${target.displayName || target.username} (@${target.username})`,
          metadata: {
            role: target.role,
            selfUpdate: isSelf,
            targetUsername: target.username,
          },
        },
        { store: USE_SUPABASE ? undefined : store }
      );

      let freshSessionToken;
      if (isSelf) {
        const auth = ensureAuthStore();
        const signingSecret = getSigningSecret(auth);
        freshSessionToken = signToken(
          {
            scope: 'dsb_session',
            userId: nextAccount.id,
            user: nextAccount.username,
            role: nextAccount.role,
            tokenVersion: nextAccount.tokenVersion,
            exp: Date.now() + 8 * 60 * 60 * 1000,
          },
          signingSecret
        );
      }

      return res.json({
        ok: true,
        message: 'Contraseña de administrador actualizada correctamente.',
        ...(freshSessionToken ? { sessionToken: freshSessionToken } : {}),
        account: sanitizeAccountForClient(
          nextAccount,
          store.referrers,
          accounts,
          getAuthorizedLeaderCreatorIds(store),
          getAuthorizedCrossDistribuidorTransferIds(store),
          null,
          { includeAiManagerFields: true, processControls: store.settings?.processControls }
        ),
      });
    } catch (err) {
      logServerError('POST /api/accounts/:id/admin-password', err);
      return res.status(503).json({
        error: 'No se pudo actualizar la contraseña de administrador.',
      });
    }
  });
});

// Admin-password protected reset:
// - Regular Propietario ('admin'): ONLY wipes leads, QRs, visits, and referrer visit counters inside their own leader tree.
// - AI Manager: wipes globally by default, or scoped to `leaderAccountId` if explicitly provided.
async function handleMasterReset(req, res) {
  if (!(await verifyCurrentAdminPasswordForMutation(req, res))) return;

  const { resetCatalogAndSettings, leaderAccountId: requestedLeaderId } = req.body || {};
  const isAiManager = req.dsbSession.role === 'ai_manager';

  return withStoreMutationLock(async () => {
    try {
      applyNoStoreHeaders(res);
      const defaults = readDefaultStore();
      const [accounts, currentStore] = await Promise.all([fetchAllAuthAccounts(), getActiveStore()]);
      const activeAdminsCount = accounts.filter(
        (a) => a && isOrgLeaderRole(a.role) && a.active !== false
      ).length;

      const scopedLeaderId = isAiManager
        ? typeof requestedLeaderId === 'string' && requestedLeaderId.trim()
          ? requestedLeaderId.trim()
          : null
        : req.dsbSession.userId || null;

      // Global catalog/settings reset is allowed for AI Manager global resets, or single-admin setups
      const shouldResetCatalog =
        resetCatalogAndSettings !== false &&
        (isAiManager ? !scopedLeaderId : activeAdminsCount <= 1);

      const allReferrers = Array.isArray(currentStore.referrers)
        ? currentStore.referrers.map(normalizeReferrerRecord).filter(Boolean)
        : [];
      const allLeads = Array.isArray(currentStore.leads)
        ? currentStore.leads.map(normalizeLeadRecord)
        : [];
      const allQrs = Array.isArray(currentStore.qrHistory) ? currentStore.qrHistory : [];
      const allVisits = Array.isArray(currentStore.visitLog)
        ? currentStore.visitLog.map(normalizeVisitEvent).filter(Boolean)
        : [];

      const scopedLeadIds = scopedLeaderId
        ? new Set(
            allLeads
              .filter((l) => getEffectiveLeadLeaderId(l, accounts, allReferrers) === scopedLeaderId)
              .map((l) => l.id)
          )
        : null;
      const scopedQrIds = scopedLeaderId
        ? new Set(
            allQrs
              .filter((qr) => getEffectiveQrLeaderId(qr, accounts, allReferrers) === scopedLeaderId)
              .map((qr) => qr.id)
          )
        : null;
      const scopedReferrerIds = scopedLeaderId
        ? new Set(
            allReferrers
              .filter((r) => getEffectiveReferrerLeaderId(r, accounts) === scopedLeaderId)
              .map((r) => r.id)
          )
        : null;
      const scopedReferrerCodes = scopedLeaderId
        ? new Set(
            allReferrers
              .filter((r) => scopedReferrerIds.has(r.id))
              .map((r) => normalizeReferralCode(r.code))
              .filter(Boolean)
          )
        : null;
      const scopedVisitIds = scopedLeaderId
        ? new Set(
            allVisits
              .filter(
                (v) =>
                  (v.referrerId && scopedReferrerIds.has(v.referrerId)) ||
                  (v.referralCode && scopedReferrerCodes.has(normalizeReferralCode(v.referralCode)))
              )
              .map((v) => v.id)
          )
        : null;

      if (!scopedLeaderId) {
        memoryQrFallback = [];
        memoryVisitLogFallback = [];
        memoryLeadPromoStates.clear();
        memoryLeadWorkflowStates.clear();
        memoryQrAccountIds.clear();
        referralVisitorBuckets.clear();
        if (Array.isArray(memoryReferrersFallback)) {
          memoryReferrersFallback = memoryReferrersFallback.map((r) => ({
            ...r,
            visitsCount: 0,
            uniqueVisitsCount: 0,
            lastVisitAt: null,
          }));
        }
      } else {
        for (const lid of scopedLeadIds) {
          memoryLeadPromoStates.delete(lid);
          memoryLeadWorkflowStates.delete(lid);
        }
        for (const qid of scopedQrIds) {
          memoryQrAccountIds.delete(qid);
        }
        for (const code of scopedReferrerCodes) {
          clearReferralVisitorBucket(code);
        }
        if (Array.isArray(memoryQrFallback)) {
          memoryQrFallback = memoryQrFallback.filter((qr) => !scopedQrIds.has(qr.id));
        }
        if (Array.isArray(memoryVisitLogFallback)) {
          memoryVisitLogFallback = memoryVisitLogFallback.filter((v) => !scopedVisitIds.has(v.id));
        }
        if (Array.isArray(memoryReferrersFallback)) {
          memoryReferrersFallback = memoryReferrersFallback.map((r) =>
            scopedReferrerIds.has(r.id)
              ? { ...r, visitsCount: 0, uniqueVisitsCount: 0, lastVisitAt: null }
              : r
          );
        }
      }

      if (USE_SUPABASE) {
        if (!scopedLeaderId) {
          await supabaseRest('leads?id=not.is.null', { method: 'DELETE' });
          await supabaseRest('qr_codes?id=not.is.null', { method: 'DELETE' }).catch((err) => {
            if (!isMissingQrTableError(err)) throw err;
          });
          await supabaseRest('referral_visits?id=not.is.null', { method: 'DELETE' }).catch((err) => {
            if (!isMissingReferralVisitsTableError(err)) throw err;
          });
          await supabaseRest('referrers?id=not.is.null', {
            method: 'PATCH',
            headers: { Prefer: 'return=minimal' },
            body: JSON.stringify({
              visits_count: 0,
              unique_visits_count: 0,
              last_visit_at: null,
            }),
          }).catch((err) => {
            if (!isMissingReferrersTableError(err)) throw err;
          });
        } else {
          for (const lid of scopedLeadIds) {
            await supabaseRest(`leads?id=eq.${encodeURIComponent(lid)}`, { method: 'DELETE' });
          }
          for (const qid of scopedQrIds) {
            await supabaseRest(`qr_codes?id=eq.${encodeURIComponent(qid)}`, { method: 'DELETE' }).catch((err) => {
              if (!isMissingQrTableError(err)) throw err;
            });
          }
          for (const vid of scopedVisitIds) {
            await supabaseRest(`referral_visits?id=eq.${encodeURIComponent(vid)}`, { method: 'DELETE' }).catch(
              (err) => {
                if (!isMissingReferralVisitsTableError(err)) throw err;
              }
            );
          }
          for (const rid of scopedReferrerIds) {
            await supabaseRest(`referrers?id=eq.${encodeURIComponent(rid)}`, {
              method: 'PATCH',
              headers: { Prefer: 'return=minimal' },
              body: JSON.stringify({
                visits_count: 0,
                unique_visits_count: 0,
                last_visit_at: null,
              }),
            }).catch((err) => {
              if (!isMissingReferrersTableError(err)) throw err;
            });
          }
        }

        if (shouldResetCatalog) {
          memoryGiftUsageTips.clear();
          memoryGiftProbabilities.clear();
          const giftRows = defaults.gifts.map((gift, idx) => {
            const probability = sanitizeGiftProbability(gift.probability, DEFAULT_GIFT_PROBABILITY);
            memoryGiftUsageTips.set(gift.id, gift.usageTip || '');
            memoryGiftProbabilities.set(gift.id, probability);
            return {
              id: gift.id,
              name: gift.name,
              subtitle: gift.subtitle,
              usage_tip: gift.usageTip || '',
              tag: gift.tag,
              visual_key: gift.visualKey,
              custom_image_url: gift.customImageUrl || null,
              accent_color: gift.accentColor,
              active: gift.active,
              stock_label: gift.stockLabel,
              probability,
              sort_order: idx + 1,
            };
          });
          await supabaseWriteWithOptionalColumns(
            'gifts',
            'POST',
            { Prefer: 'resolution=merge-duplicates,return=minimal' },
            giftRows,
            ['usage_tip', 'probability']
          );
          const defaultIds = defaults.gifts.map((g) => `"${g.id}"`).join(',');
          await supabaseRest(`gifts?id=not.in.(${encodeURIComponent(defaultIds)})`, {
            method: 'DELETE',
          });

          const defaultPrizeRule = sanitizeReferralPrizeRule(
            defaults.settings.referralPrizeRule,
            DEFAULT_REFERRAL_PRIZE_RULE
          );
          const defaultProcessControls = sanitizeProcessControls(
            {
              ...(defaults.settings.processControls || DEFAULT_PROCESS_CONTROLS),
              seededExtendedGiftsV1: true,
            },
            DEFAULT_PROCESS_CONTROLS
          );
          memoryProcessControls = defaultProcessControls;
          Object.assign(memorySettingsFallback, {
            showcaseStyle: defaults.settings.showcaseStyle || 'luminous-gold',
            randomizeGifts:
              typeof defaults.settings.randomizeGifts === 'boolean'
                ? defaults.settings.randomizeGifts
                : true,
            referralPrizeRule: defaultPrizeRule,
            processControls: defaultProcessControls,
          });
          await supabaseWriteWithOptionalColumns(
            'app_settings?id=eq.default',
            'PATCH',
            { Prefer: 'return=minimal' },
            {
              advisor_name: defaults.settings.advisorName,
              host_title: defaults.settings.hostTitle,
              brand_subtitle: defaults.settings.brandSubtitle,
              default_ticket_amount: defaults.settings.defaultTicketAmount,
              require_pin: defaults.settings.requirePin,
              pin_code: defaults.settings.pinCode,
              gift_theme: defaults.settings.giftTheme || 'autumn',
              custom_box_color: defaults.settings.customBoxColor || '#C88A2B',
              showcase_style: defaults.settings.showcaseStyle || 'luminous-gold',
              randomize_gifts:
                typeof defaults.settings.randomizeGifts === 'boolean'
                  ? defaults.settings.randomizeGifts
                  : true,
              referral_prize_rule: defaultPrizeRule,
              process_controls: defaultProcessControls,
              updated_at: new Date().toISOString(),
            },
            [
              'gift_theme',
              'custom_box_color',
              'showcase_style',
              'randomize_gifts',
              'referral_prize_rule',
              'process_controls',
            ]
          );
        }

        saveSupabaseOverlay();

        if (!IS_VERCEL) {
          const local = ensureStore();
          if (!scopedLeaderId) {
            local.leads = [];
            local.qrHistory = [];
            local.visitLog = [];
            local.referrers = (local.referrers || []).map((r) => ({
              ...r,
              visitsCount: 0,
              uniqueVisitsCount: 0,
              lastVisitAt: null,
            }));
          } else {
            local.leads = (local.leads || []).filter((l) => !scopedLeadIds.has(l.id));
            local.qrHistory = (local.qrHistory || []).filter((qr) => !scopedQrIds.has(qr.id));
            local.visitLog = (local.visitLog || []).filter((v) => !scopedVisitIds.has(v.id));
            local.referrers = (local.referrers || []).map((r) =>
              scopedReferrerIds.has(r.id)
                ? { ...r, visitsCount: 0, uniqueVisitsCount: 0, lastVisitAt: null }
                : r
            );
          }
          if (shouldResetCatalog) {
            local.gifts = defaults.gifts;
            local.settings = {
              ...defaults.settings,
              processControls: sanitizeProcessControls(
                {
                  ...(defaults.settings.processControls || DEFAULT_PROCESS_CONTROLS),
                  seededExtendedGiftsV1: true,
                },
                DEFAULT_PROCESS_CONTROLS
              ),
            };
          }
          writeStore(local);
        }

        await recordSecurityAlert({
          code: 'admin_audit_event',
          severity: 'medium',
          category: 'audit',
          title: 'Reinicio Maestro ejecutado por distribuidor',
          description: `${req.dsbSession?.displayName || req.dsbSession?.user || 'Distribuidor'} ejecutó un reinicio maestro de métricas y registros${scopedLeaderId ? ' (alcance de su equipo)' : ' (global)'}${shouldResetCatalog ? ' (incluyendo catálogo y configuración)' : ''}.`,
          actorRole: req.dsbSession.role,
          actorName: req.dsbSession?.displayName || req.dsbSession?.user || 'Distribuidor',
          actorTag: req.dsbSession?.tag || null,
          leaderAccountId: scopedLeaderId,
          ipMasked: maskIp(getClientIp(req)),
          metadata: {
            action: 'master_reset',
            resetCatalogAndSettings: shouldResetCatalog,
            scopedLeaderId: scopedLeaderId ?? null,
          },
        });
        await recordActivityLog({
          action: 'master_reset',
          category: 'system',
          ...buildActorFromSession(req.dsbSession, req.dsbSession.role, 'Distribuidor'),
          leaderAccountId: scopedLeaderId,
          summary: `${req.dsbSession?.displayName || req.dsbSession?.user || 'Distribuidor'} ejecutó un Reinicio Maestro de métricas y registros${shouldResetCatalog ? ' (incluyendo catálogo y configuración)' : ''}.`,
          fromState: null,
          toState: 'Reiniciado',
          targetType: 'system',
          targetId: 'master-reset',
          targetLabel: 'Reinicio Maestro',
          metadata: {
            resetCatalogAndSettings: shouldResetCatalog,
            scopedLeaderId: scopedLeaderId ?? null,
          },
        });

        const updatedStore = await getActiveStore();
        return res.json({
          ok: true,
          state: sanitizeStateForClient(updatedStore, req.dsbSession, req.dsbSession.role, accounts),
          message: scopedLeaderId
            ? 'Todas las métricas y datos de tu equipo fueron reiniciados a 0.'
            : 'Todas las métricas y datos fueron reiniciados a 0.',
        });
      }

      const store = ensureStore();
      if (!scopedLeaderId) {
        store.leads = [];
        store.qrHistory = [];
        store.visitLog = [];
        store.referrers = (store.referrers || []).map((r) => ({
          ...r,
          visitsCount: 0,
          uniqueVisitsCount: 0,
          lastVisitAt: null,
        }));
      } else {
        store.leads = (store.leads || []).filter((l) => !scopedLeadIds.has(l.id));
        store.qrHistory = (store.qrHistory || []).filter((qr) => !scopedQrIds.has(qr.id));
        store.visitLog = (store.visitLog || []).filter((v) => !scopedVisitIds.has(v.id));
        store.referrers = (store.referrers || []).map((r) =>
          scopedReferrerIds.has(r.id)
            ? { ...r, visitsCount: 0, uniqueVisitsCount: 0, lastVisitAt: null }
            : r
        );
      }
      if (shouldResetCatalog) {
        store.gifts = defaults.gifts;
        store.settings = {
          ...defaults.settings,
          processControls: sanitizeProcessControls(
            {
              ...(defaults.settings.processControls || DEFAULT_PROCESS_CONTROLS),
              seededExtendedGiftsV1: true,
            },
            DEFAULT_PROCESS_CONTROLS
          ),
        };
      }
      await recordSecurityAlert(
        {
          code: 'admin_audit_event',
          severity: 'medium',
          category: 'audit',
          title: 'Reinicio Maestro ejecutado por distribuidor',
          description: `${req.dsbSession?.displayName || req.dsbSession?.user || 'Distribuidor'} ejecutó un reinicio maestro de métricas y registros${scopedLeaderId ? ' (alcance de su equipo)' : ' (global)'}${shouldResetCatalog ? ' (incluyendo catálogo y configuración)' : ''}.`,
          actorRole: req.dsbSession.role,
          actorName: req.dsbSession?.displayName || req.dsbSession?.user || 'Distribuidor',
          actorTag: req.dsbSession?.tag || null,
          leaderAccountId: scopedLeaderId,
          ipMasked: maskIp(getClientIp(req)),
          metadata: {
            action: 'master_reset',
            resetCatalogAndSettings: shouldResetCatalog,
            scopedLeaderId: scopedLeaderId ?? null,
          },
        },
        { store }
      );
      await recordActivityLog(
        {
          action: 'master_reset',
          category: 'system',
          ...buildActorFromSession(req.dsbSession, req.dsbSession.role, 'Distribuidor'),
          leaderAccountId: scopedLeaderId,
          summary: `${req.dsbSession?.displayName || req.dsbSession?.user || 'Distribuidor'} ejecutó un Reinicio Maestro de métricas y registros${shouldResetCatalog ? ' (incluyendo catálogo y configuración)' : ''}.`,
          fromState: null,
          toState: 'Reiniciado',
          targetType: 'system',
          targetId: 'master-reset',
          targetLabel: 'Reinicio Maestro',
          metadata: {
            resetCatalogAndSettings: shouldResetCatalog,
            scopedLeaderId: scopedLeaderId ?? null,
          },
        },
        { store }
      );
      writeStore(store);

      return res.json({
        ok: true,
        state: sanitizeStateForClient(store, req.dsbSession, req.dsbSession.role, accounts),
        message: scopedLeaderId
          ? 'Todas las métricas y datos de tu equipo fueron reiniciados a 0.'
          : 'Todas las métricas y datos fueron reiniciados a 0.',
      });
    } catch (err) {
      logServerError('POST /api/admin/reset-all', err);
      return res.status(503).json({
        error: 'No se pudo completar el reinicio general. Intenta de nuevo.',
      });
    }
  });
}

app.post('/api/admin/reset-all', requireDsbAuth, requireAdminRole, handleMasterReset);
app.post('/api/admin/master-reset', requireDsbAuth, requireAdminRole, handleMasterReset);

// State read: NEVER exposes leads or PIN without valid DSB session token
const COMPACT_AVATAR_INLINE_THRESHOLD = 2048;

function isAvatarProxyUrl(url) {
  return (
    typeof url === 'string' &&
    /^\/api\/avatars\/(account|referrer|gift)\/[^/?#]+(?:\?v=[a-zA-Z0-9_-]+)?$/.test(url.trim())
  );
}

function shortContentHash(raw) {
  return crypto.createHash('sha1').update(String(raw)).digest('base64url').slice(0, 12);
}

function compactStateAvatarsForTransfer(payload) {
  if (!payload || typeof payload !== 'object') return payload;
  const out = { ...payload };
  if (Array.isArray(out.accounts) && out.accounts.length > 0) {
    out.accounts = out.accounts.map((acc) => {
      if (
        acc &&
        typeof acc.avatarUrl === 'string' &&
        acc.avatarUrl.length > COMPACT_AVATAR_INLINE_THRESHOLD &&
        acc.avatarUrl.startsWith('data:image/')
      ) {
        return {
          ...acc,
          avatarUrl: `/api/avatars/account/${encodeURIComponent(acc.id)}?v=${shortContentHash(acc.avatarUrl)}`,
        };
      }
      return acc;
    });
  }
  if (Array.isArray(out.referrers) && out.referrers.length > 0) {
    out.referrers = out.referrers.map((ref) => {
      if (
        ref &&
        typeof ref.avatarUrl === 'string' &&
        ref.avatarUrl.length > COMPACT_AVATAR_INLINE_THRESHOLD &&
        ref.avatarUrl.startsWith('data:image/')
      ) {
        return {
          ...ref,
          avatarUrl: `/api/avatars/referrer/${encodeURIComponent(ref.id)}?v=${shortContentHash(ref.avatarUrl)}`,
        };
      }
      return ref;
    });
  }
  if (Array.isArray(out.gifts) && out.gifts.length > 0) {
    out.gifts = out.gifts.map((gift) => {
      if (
        gift &&
        typeof gift.customImageUrl === 'string' &&
        gift.customImageUrl.length > COMPACT_AVATAR_INLINE_THRESHOLD &&
        gift.customImageUrl.startsWith('data:image/')
      ) {
        return {
          ...gift,
          customImageUrl: `/api/avatars/gift/${encodeURIComponent(gift.id)}?v=${shortContentHash(gift.customImageUrl)}`,
        };
      }
      return gift;
    });
  }
  return out;
}

function compactSingleAvatarObject(obj, kind) {
  if (!obj || typeof obj !== 'object') return obj;
  if (
    typeof obj.avatarUrl === 'string' &&
    obj.avatarUrl.length > COMPACT_AVATAR_INLINE_THRESHOLD &&
    obj.avatarUrl.startsWith('data:image/') &&
    obj.id
  ) {
    return {
      ...obj,
      avatarUrl: `/api/avatars/${kind}/${encodeURIComponent(obj.id)}?v=${shortContentHash(obj.avatarUrl)}`,
    };
  }
  return obj;
}

function compactApiBodyAvatars(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) return body;
  const out = compactStateAvatarsForTransfer(body);
  if (out.state && typeof out.state === 'object') {
    out.state = compactStateAvatarsForTransfer(out.state);
  }
  if (out.account && typeof out.account === 'object') {
    out.account = compactSingleAvatarObject(out.account, 'account');
  }
  if (out.user && typeof out.user === 'object') {
    out.user = compactSingleAvatarObject(out.user, 'account');
  }
  if (out.referrer && typeof out.referrer === 'object') {
    out.referrer = compactSingleAvatarObject(out.referrer, 'referrer');
  }
  return out;
}

function decodeDataImageUri(raw) {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  const base64Match = trimmed.match(/^data:(image\/(?:png|jpeg|jpg|webp|gif|svg\+xml));base64,([A-Za-z0-9+/=\s]+)$/i);
  if (base64Match) {
    const mime = base64Match[1].toLowerCase() === 'image/jpg' ? 'image/jpeg' : base64Match[1].toLowerCase();
    const buf = Buffer.from(base64Match[2].replace(/\s+/g, ''), 'base64');
    if (buf.length === 0) return null;
    return { mime, buffer: buf };
  }
  const utf8SvgMatch = trimmed.match(/^data:image\/svg\+xml(?:;charset=utf-8)?,(.+)$/i);
  if (utf8SvgMatch) {
    try {
      const decoded = decodeURIComponent(utf8SvgMatch[1]);
      const buf = Buffer.from(decoded, 'utf8');
      if (buf.length === 0) return null;
      return { mime: 'image/svg+xml', buffer: buf };
    } catch {
      return null;
    }
  }
  return null;
}

function matchesIfNoneMatch(headerValue, etag) {
  if (typeof headerValue !== 'string' || !headerValue.trim() || !etag) return false;
  const cleanTarget = etag.replace(/^W\//, '').trim();
  const parts = headerValue.split(',');
  for (const part of parts) {
    const token = part.trim();
    if (token === '*') return true;
    if (token.replace(/^W\//, '') === cleanTarget) return true;
  }
  return false;
}

// Permanently cacheable binary image proxy for uploaded base64 avatars & gift images
// Keeps GET /api/state?compactAvatars=1 tiny (~10-20 KB instead of 1+ MB of repeated base64)
app.get('/api/avatars/:kind/:id', async (req, res) => {
  const { kind, id } = req.params;
  if (kind !== 'account' && kind !== 'referrer' && kind !== 'gift') {
    return res.status(404).end();
  }
  try {
    let rawUrl = null;
    if (kind === 'account') {
      const [accounts, store] = await Promise.all([fetchAllAuthAccounts(), getActiveStore()]);
      const acc = accounts.find((a) => a && a.id === id) || null;
      if (acc) {
        const linkedRef = (store.referrers || []).find(
          (r) => r && r.partnerType !== 'embajador' && (r.accountId === acc.id || r.code === acc.tag)
        );
        rawUrl = acc.avatarUrl ?? linkedRef?.avatarUrl ?? null;
      }
    } else if (kind === 'referrer') {
      const store = await getActiveStore();
      const ref = (store.referrers || []).find((r) => r && r.id === id) || null;
      rawUrl = ref?.avatarUrl ?? null;
      if (!rawUrl && ref?.accountId) {
        const accounts = await fetchAllAuthAccounts();
        const acc = accounts.find((a) => a && a.id === ref.accountId) || null;
        rawUrl = acc?.avatarUrl ?? null;
      }
    } else if (kind === 'gift') {
      const store = await getActiveStore();
      const gift = (store.gifts || []).find((g) => g && g.id === id) || null;
      rawUrl = gift?.customImageUrl ?? null;
    }

    if (!rawUrl || typeof rawUrl !== 'string') {
      return res.status(404).end();
    }

    if (rawUrl.startsWith('data:image/')) {
      const decoded = decodeDataImageUri(rawUrl);
      if (!decoded) return res.status(404).end();
      const etag = `"av-${shortContentHash(rawUrl)}"`;
      const hasVersion = typeof req.query.v === 'string' && req.query.v.trim().length > 0;
      res.removeHeader('Pragma');
      res.removeHeader('Expires');
      res.setHeader(
        'Cache-Control',
        hasVersion ? 'public, max-age=31536000, immutable' : 'public, max-age=300'
      );
      res.setHeader('ETag', etag);
      res.setHeader('X-Content-Type-Options', 'nosniff');
      if (decoded.mime === 'image/svg+xml') {
        res.setHeader('Content-Security-Policy', "default-src 'none'; sandbox");
      }
      if (matchesIfNoneMatch(req.headers['if-none-match'], etag)) {
        return res.status(304).end();
      }
      res.setHeader('Content-Type', decoded.mime);
      res.setHeader('Content-Length', String(decoded.buffer.length));
      return res.status(200).send(decoded.buffer);
    }

    if (rawUrl.startsWith('https://') || rawUrl.startsWith('http://') || rawUrl.startsWith('/')) {
      return res.redirect(302, rawUrl);
    }
    return res.status(404).end();
  } catch (err) {
    logServerError('GET /api/avatars/:kind/:id', err);
    return res.status(503).end();
  }
});

app.get('/api/state', async (req, res) => {
  applyNoStoreHeaders(res);
  try {
    const bearerToken = getBearerToken(req);
    const session = await getAuthenticatedSession(req);
    if (bearerToken.length > 0 && !session) {
      return res.status(401).json({
        error: 'Tu sesión expiró o fue cerrada por seguridad. Inicia sesión nuevamente.',
        code: 'SESSION_REVOKED',
      });
    }
    const resolvedAccounts =
      session && Array.isArray(req._resolvedAuthAccounts)
        ? req._resolvedAuthAccounts
        : session
          ? await fetchAllAuthAccounts()
          : [];
    const store = await getActiveStore();
    if (session) {
      ensureDailyBackupIfNeeded().catch((err) => logServerError('lazy-daily-backup', err));
    }
    const rawPayload = sanitizeStateForClient(store, session, session?.role ?? null, resolvedAccounts);
    const payload =
      req.query.compactAvatars === '1' ? compactStateAvatarsForTransfer(rawPayload) : rawPayload;
    const jsonStr = JSON.stringify(payload);
    const etag = `"st-${crypto.createHash('sha1').update(jsonStr).digest('base64url')}"`;

    res.setHeader('ETag', etag);
    res.setHeader('Vary', 'Authorization, Accept-Encoding');

    if (matchesIfNoneMatch(req.headers['if-none-match'], etag)) {
      return res.status(304).end();
    }

    const acceptsGzip = /\bgzip\b/i.test(String(req.headers['accept-encoding'] || ''));
    if (acceptsGzip && jsonStr.length >= 1024) {
      const gz = zlib.gzipSync(Buffer.from(jsonStr, 'utf8'), { level: 6 });
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.setHeader('Content-Encoding', 'gzip');
      res.setHeader('Content-Length', String(gz.length));
      return res.status(200).send(gz);
    }

    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    return res.status(200).send(jsonStr);
  } catch (err) {
    logServerError('GET /api/state', err);
    return res.status(503).json({ error: 'No se pudo consultar el estado actual.' });
  }
});

// Public + Admin + Vendedor lead creation
app.post('/api/leads', async (req, res) => {
  applyNoStoreHeaders(res);
  const session = await getAuthenticatedSession(req);
  const clientIp = getClientIp(req);
  const ipMasked = maskIp(clientIp);
  if (session && !isElevatedAdminRole(session.role) && session.role !== 'vendedor') {
    await recordSecurityAlert({
      code: 'rbac_unauthorized_attempt',
      severity: 'high',
      category: 'access',
      title: 'Intento no autorizado de creación manual de prospecto',
      description: `${session.displayName || session.user} (${session.role}) intentó crear un prospecto vía POST /api/leads sin permisos.`,
      actorRole: session.role,
      actorName: session.displayName || session.user,
      actorTag: session.tag || null,
      ipMasked,
      metadata: {
        method: 'POST',
        path: '/api/leads',
        reason: 'unauthorized_role_lead_create',
      },
    });
    return res.status(403).json({
      error: 'Acceso denegado. Solo administradores y vendedores pueden registrar prospectos manualmente.',
    });
  }

  if (!req.body || typeof req.body !== 'object' || Array.isArray(req.body)) {
    return res.status(400).json({ error: 'Cuerpo de solicitud inválido.' });
  }

  if (!session) {
    const PUBLIC_FORBIDDEN_LEAD_FIELDS = [
      'called',
      'calledAt',
      'callOutcome',
      'calledBy',
      'scheduledAt',
      'category',
      'orderAmount',
      'promoCodeInvalidated',
      'promoCodeInvalidatedAt',
      'sellerLocked',
      'sellerConfirmedAt',
      'sellerConfirmedBy',
      'referrerId',
      'referrerName',
      'leaderAccountId',
      'ownerVendedorAccountId',
      'leadSourceType',
      'eventId',
      'eventName',
      'scheduleNow',
      'appointmentDate',
      'appointmentSlot',
      'appointmentTime',
      'scheduledInHot',
      'hasDemo',
      'hasOrder',
      'orderVerificationStatus',
      'orderVerifiedAt',
      'orderVerifiedBy',
      'priorityLevel',
      'telemarketingRating',
      'telemarketingRatedBy',
      'telemarketingRatedAt',
      'telemarketingNote',
      'telemarketingNoteBy',
      'telemarketingNoteAt',
      'notInterestedReason',
      'notInterestedAt',
      'notInterestedBy',
      'captureChannel',
      'googleCalendarEventId',
      'adminPassword',
      'masterPassword',
      'role',
    ];
    const forgedFields = PUBLIC_FORBIDDEN_LEAD_FIELDS.filter((k) => req.body[k] !== undefined);
    if (typeof req.body.notes === 'string' && req.body.notes.trim().length > 0) {
      forgedFields.push('notes');
    }
    if (forgedFields.length > 0) {
      await recordSecurityAlert({
        code: 'rbac_unauthorized_attempt',
        severity: 'high',
        category: 'access',
        title: 'Intento público de inyección de campos administrativos en prospecto',
        description: `Solicitud pública en POST /api/leads intentó enviar campos protegidos (${forgedFields.join(', ')}).`,
        actorRole: 'public',
        actorName:
          typeof req.body.name === 'string' && req.body.name.trim()
            ? req.body.name.trim().slice(0, 80)
            : null,
        ipMasked,
        metadata: {
          method: 'POST',
          path: '/api/leads',
          reason: 'public_lead_forged_fields',
          forbiddenFields: forgedFields.join(','),
        },
      });
      return res.status(403).json({
        error: 'Acceso denegado. No se permiten campos administrativos en registros públicos.',
      });
    }
  }

  const {
    name,
    phone,
    address,
    acceptedTerms,
    giftId,
    giftName,
    giftVisualKey,
    selectedGiftIds,
    selectedGifts: rawSelectedGiftsInput,
    claimCode,
    notes,
    qualification,
    referralCode,
    referrerId: requestedReferrerId,
    visitorId,
    leadSourceType: rawLeadSourceType,
    eventId: rawEventId,
    leaderAccountId: requestedLeaderId,
    scheduleNow,
    appointmentDate: rawAppointmentDate,
    appointmentSlot: rawAppointmentSlot,
    appointmentTime: rawAppointmentTime,
  } = req.body || {};

  const cleanName = typeof name === 'string' ? name.trim() : '';
  const cleanPhone = typeof phone === 'string' ? phone.trim() : '';
  const cleanAddress = typeof address === 'string' ? address.trim() : '';
  const cleanVisitorId = sanitizeVisitorId(visitorId);

  if (cleanName.length < 2) {
    return res.status(400).json({ error: 'Ingresa tu nombre completo.' });
  }
  if (cleanPhone.replace(/\D/g, '').length < 7) {
    return res.status(400).json({ error: 'Ingresa un número de teléfono válido.' });
  }

  const wantsScheduleNow = Boolean(session && scheduleNow === true);
  let hotAppointmentDate = null;
  let hotAppointmentSlot = null;
  let hotAppointmentTime = null;

  if (wantsScheduleNow) {
    const cleanApptDate =
      typeof rawAppointmentDate === 'string' ? rawAppointmentDate.trim() : '';
    const cleanApptSlot =
      typeof rawAppointmentSlot === 'string' ? rawAppointmentSlot.trim().toLowerCase() : '';
    if (!isValidAppointmentDate(cleanApptDate) || !VALID_TIME_SLOTS.has(cleanApptSlot)) {
      return res.status(400).json({
        error: 'Para agendar en caliente debes indicar fecha y franja horaria de la cita.',
      });
    }
    if (
      rawAppointmentTime !== undefined &&
      rawAppointmentTime !== null &&
      rawAppointmentTime !== ''
    ) {
      const sanitizedTime = sanitizeAppointmentTime(rawAppointmentTime);
      if (!sanitizedTime) {
        return res.status(400).json({
          error: 'Formato de hora inválido. Usa HH:MM en formato de 24 horas (ej. 14:30).',
        });
      }
      hotAppointmentTime = sanitizedTime;
    }
    hotAppointmentDate = cleanApptDate;
    hotAppointmentSlot = cleanApptSlot;
  }

  return withStoreMutationLock(async () => {
    try {
      const isAuthed = Boolean(session);
      const actorRole = isAuthed ? session.role : 'public';
      const [store, accounts] = await Promise.all([getActiveStore(), fetchAllAuthAccounts()]);

      if (!session) {
        const controls = sanitizeProcessControls(store.settings?.processControls, DEFAULT_PROCESS_CONTROLS);
        if (controls.publicFormEnabled === false) {
          return res.status(503).json({
            error: controls.publicFormDisabledMessage,
            code: 'PUBLIC_FORM_DISABLED',
          });
        }
      }

      const referrers = Array.isArray(store.referrers)
        ? store.referrers.map(normalizeReferrerRecord).filter(Boolean)
        : [];

      let normalizedRefCode = normalizeReferralCode(referralCode);
      const cleanRequestedRefId =
        typeof requestedReferrerId === 'string' && requestedReferrerId.trim()
          ? requestedReferrerId.trim()
          : '';
      let matchedPartner = null;
      let matchedVendedor = null;

      if (session && session.role === 'vendedor') {
        const sessionTag = normalizeReferralCode(session.tag);
        const vendedorAcc = accounts.find((a) => a.id === session.userId) || null;
        let ownReferrer =
          referrers.find(
            (p) =>
              p.partnerType !== 'embajador' &&
              (p.accountId === session.userId || (sessionTag && p.code === sessionTag))
          ) || null;
        if (!ownReferrer && vendedorAcc) {
          ownReferrer = await syncVendedorReferrer(store, vendedorAcc, { mode: 'upsert' });
        }
        const ownedEmbajadores = getOwnedEmbajadoresForVendedor(session, referrers);

        if (cleanRequestedRefId || normalizedRefCode) {
          const matchesOwnById = Boolean(ownReferrer && cleanRequestedRefId && ownReferrer.id === cleanRequestedRefId);
          const matchesOwnByCode = Boolean(sessionTag && normalizedRefCode && normalizedRefCode === sessionTag);
          const matchedEmb =
            (cleanRequestedRefId && ownedEmbajadores.find((e) => e.id === cleanRequestedRefId)) ||
            (normalizedRefCode && ownedEmbajadores.find((e) => e.code === normalizedRefCode)) ||
            null;

          if (matchedEmb) {
            if (cleanRequestedRefId && matchedEmb.id !== cleanRequestedRefId) {
              // Mismatched id/code
              await recordSecurityAlert(
                {
                  code: 'rbac_unauthorized_attempt',
                  severity: 'high',
                  category: 'access',
                  title: 'Vendedor intentó atribuir prospecto manual a canal ajeno',
                  description: `${session.displayName || session.user} intentó registrar prospecto manual con atribución no autorizada (${cleanRequestedRefId || normalizedRefCode}).`,
                  actorRole: 'vendedor',
                  actorName: session.displayName || session.user,
                  actorTag: session.tag || null,
                  ipMasked,
                  metadata: {
                    reason: 'vendedor_foreign_lead_attribution',
                    requestedReferrerId: cleanRequestedRefId || null,
                    requestedReferralCode: normalizedRefCode || null,
                  },
                },
                { store: USE_SUPABASE ? undefined : store }
              );
              return res.status(403).json({
                error: 'Solo puedes asignar prospectos a tu canal directo o a tus propios embajadores.',
              });
            }
            matchedPartner = matchedEmb;
            normalizedRefCode = matchedEmb.code;
          } else if (matchesOwnById || matchesOwnByCode) {
            if (
              (cleanRequestedRefId && (!ownReferrer || ownReferrer.id !== cleanRequestedRefId)) ||
              (normalizedRefCode && sessionTag && normalizedRefCode !== sessionTag)
            ) {
              await recordSecurityAlert(
                {
                  code: 'rbac_unauthorized_attempt',
                  severity: 'high',
                  category: 'access',
                  title: 'Vendedor intentó atribuir prospecto manual a canal ajeno',
                  description: `${session.displayName || session.user} intentó registrar prospecto manual con atribución no autorizada (${cleanRequestedRefId || normalizedRefCode}).`,
                  actorRole: 'vendedor',
                  actorName: session.displayName || session.user,
                  actorTag: session.tag || null,
                  ipMasked,
                  metadata: {
                    reason: 'vendedor_foreign_lead_attribution',
                    requestedReferrerId: cleanRequestedRefId || null,
                    requestedReferralCode: normalizedRefCode || null,
                  },
                },
                { store: USE_SUPABASE ? undefined : store }
              );
              return res.status(403).json({
                error: 'Solo puedes asignar prospectos a tu canal directo o a tus propios embajadores.',
              });
            }
            matchedPartner = ownReferrer;
            normalizedRefCode = ownReferrer?.code || sessionTag || null;
            matchedVendedor = vendedorAcc;
          } else {
            await recordSecurityAlert(
              {
                code: 'rbac_unauthorized_attempt',
                severity: 'high',
                category: 'access',
                title: 'Vendedor intentó atribuir prospecto manual a canal ajeno',
                description: `${session.displayName || session.user} intentó registrar prospecto manual para un vendedor o embajador ajeno (${cleanRequestedRefId || normalizedRefCode}).`,
                actorRole: 'vendedor',
                actorName: session.displayName || session.user,
                actorTag: session.tag || null,
                ipMasked,
                metadata: {
                  reason: 'vendedor_foreign_lead_attribution',
                  requestedReferrerId: cleanRequestedRefId || null,
                  requestedReferralCode: normalizedRefCode || null,
                },
              },
              { store: USE_SUPABASE ? undefined : store }
            );
            return res.status(403).json({
              error: 'Solo puedes asignar prospectos a tu canal directo o a tus propios embajadores.',
            });
          }
        } else {
          // Default to vendedor's own direct channel
          matchedPartner = ownReferrer;
          normalizedRefCode = ownReferrer?.code || sessionTag || null;
          matchedVendedor = vendedorAcc;
        }
      } else {
        matchedPartner = normalizedRefCode
          ? referrers.find((p) => p.code === normalizedRefCode) || null
          : null;

        if (!matchedPartner && isAuthed && cleanRequestedRefId) {
          matchedPartner = referrers.find((p) => p.id === cleanRequestedRefId) || null;
          if (matchedPartner && !normalizedRefCode) {
            normalizedRefCode = matchedPartner.code;
          }
        }

        if (!matchedPartner && normalizedRefCode) {
          matchedVendedor =
            accounts.find(
              (a) => a.role === 'vendedor' && a.tag.toUpperCase() === normalizedRefCode
            ) || null;
        }
      }

      // Resolve leaderAccountId & ownerVendedorAccountId with strict multi-leader scoping
      let resolvedLeaderAccountId = null;
      let resolvedOwnerVendedorAccountId = null;

      if (session && session.role === 'vendedor') {
        const vendedorAcc = accounts.find((a) => a.id === session.userId) || null;
        resolvedOwnerVendedorAccountId = session.userId;
        resolvedLeaderAccountId = vendedorAcc
          ? getEffectiveAccountLeaderId(vendedorAcc, accounts)
          : session.leaderAccountId || resolveDefaultLegacyLeaderId(accounts);
      } else if (session && isOrgLeaderRole(session.role)) {
        resolvedLeaderAccountId = session.userId;
        if (matchedPartner) {
          const partnerLeaderId = getEffectiveReferrerLeaderId(matchedPartner, accounts);
          if (partnerLeaderId && partnerLeaderId !== session.userId) {
            return res.status(403).json({
              error: 'No puedes asignar prospectos a un canal o embajador de otro Distribuidor.',
            });
          }
          resolvedOwnerVendedorAccountId =
            matchedPartner.partnerType === 'embajador'
              ? matchedPartner.ownerVendedorAccountId ?? null
              : matchedPartner.accountId ?? null;
        } else if (matchedVendedor) {
          const vendLeaderId = getEffectiveAccountLeaderId(matchedVendedor, accounts);
          if (vendLeaderId && vendLeaderId !== session.userId) {
            return res.status(403).json({
              error: 'No puedes asignar prospectos a un vendedor de otro Distribuidor.',
            });
          }
          resolvedOwnerVendedorAccountId = matchedVendedor.id;
        }
      } else if (session && session.role === 'ai_manager') {
        const cleanRequestedLeaderId =
          typeof requestedLeaderId === 'string' && requestedLeaderId.trim()
            ? requestedLeaderId.trim()
            : '';
        let explicitLeaderAcc = null;
        if (cleanRequestedLeaderId) {
          explicitLeaderAcc =
            accounts.find(
              (a) =>
                a &&
                a.id === cleanRequestedLeaderId &&
                isOrgLeaderRole(a.role) &&
                a.active !== false
            ) || null;
          if (!explicitLeaderAcc) {
            return res.status(400).json({
              error: 'El Propietario o Distribuidor seleccionado no existe o está inactivo.',
            });
          }
        }

        if (matchedPartner) {
          const partnerLeaderId = getEffectiveReferrerLeaderId(matchedPartner, accounts);
          if (explicitLeaderAcc && partnerLeaderId && partnerLeaderId !== explicitLeaderAcc.id) {
            return res.status(400).json({
              error: 'El canal o embajador seleccionado no pertenece al Distribuidor indicado.',
            });
          }
          resolvedLeaderAccountId = explicitLeaderAcc
            ? explicitLeaderAcc.id
            : partnerLeaderId || resolveDefaultLegacyLeaderId(accounts);
          resolvedOwnerVendedorAccountId =
            matchedPartner.partnerType === 'embajador'
              ? matchedPartner.ownerVendedorAccountId ?? null
              : matchedPartner.accountId ?? null;
        } else if (matchedVendedor) {
          const vendLeaderId = getEffectiveAccountLeaderId(matchedVendedor, accounts);
          if (explicitLeaderAcc && vendLeaderId && vendLeaderId !== explicitLeaderAcc.id) {
            return res.status(400).json({
              error: 'El vendedor seleccionado no pertenece al Distribuidor indicado.',
            });
          }
          resolvedLeaderAccountId = explicitLeaderAcc
            ? explicitLeaderAcc.id
            : vendLeaderId || resolveDefaultLegacyLeaderId(accounts);
          resolvedOwnerVendedorAccountId = matchedVendedor.id;
        } else if (explicitLeaderAcc) {
          resolvedLeaderAccountId = explicitLeaderAcc.id;
        } else {
          resolvedLeaderAccountId = resolveDefaultLegacyLeaderId(accounts);
        }
      } else {
        // Public form submission
        if (matchedPartner) {
          resolvedLeaderAccountId = getEffectiveReferrerLeaderId(matchedPartner, accounts);
          resolvedOwnerVendedorAccountId =
            matchedPartner.partnerType === 'embajador'
              ? matchedPartner.ownerVendedorAccountId ?? null
              : matchedPartner.accountId ?? null;
        } else if (matchedVendedor) {
          resolvedLeaderAccountId = getEffectiveAccountLeaderId(matchedVendedor, accounts);
          resolvedOwnerVendedorAccountId = matchedVendedor.id;
        } else {
          const matchedQr =
            normalizedRefCode && Array.isArray(store.qrHistory)
              ? store.qrHistory.find(
                  (qr) => qr && normalizeReferralCode(qr.referralCode) === normalizedRefCode
                ) || null
              : null;
          if (matchedQr) {
            resolvedLeaderAccountId = getEffectiveQrLeaderId(matchedQr, accounts, referrers);
            if (matchedQr.accountId) {
              const qrOwnerAcc =
                accounts.find((a) => a && a.id === matchedQr.accountId && a.role === 'vendedor') ||
                null;
              resolvedOwnerVendedorAccountId = qrOwnerAcc ? qrOwnerAcc.id : null;
            }
          } else {
            resolvedLeaderAccountId = resolveDefaultLegacyLeaderId(accounts);
          }
        }
      }

      // Resolve optional Event source for manual prospects
      let resolvedSourceType = 'general';
      let resolvedEventId = null;
      let resolvedEventName = null;
      if (isAuthed) {
        const cleanEventId = typeof rawEventId === 'string' && rawEventId.trim() ? rawEventId.trim() : '';
        const wantsEvent = rawLeadSourceType === 'event' || Boolean(cleanEventId);
        if (wantsEvent) {
          if (!cleanEventId) {
            return res.status(400).json({
              error: 'Debes seleccionar un evento activo para registrar un prospecto de evento.',
            });
          }
          const allEvents = Array.isArray(store.events)
            ? store.events.map(normalizeEventRecord).filter(Boolean)
            : [];
          const matchedEvent = allEvents.find((ev) => ev.id === cleanEventId) || null;
          if (!matchedEvent) {
            return res.status(400).json({ error: 'El evento seleccionado no existe.' });
          }
          if (matchedEvent.active === false) {
            return res.status(400).json({ error: 'El evento seleccionado está inactivo.' });
          }
          const eventLeaderId = getEffectiveEventLeaderId(matchedEvent, accounts);
          if (session.role !== 'ai_manager') {
            if (eventLeaderId && resolvedLeaderAccountId && eventLeaderId !== resolvedLeaderAccountId) {
              return res.status(403).json({
                error: 'Acceso denegado. El evento seleccionado pertenece a otro Distribuidor.',
              });
            }
          } else {
            const hasExplicitLeader =
              typeof requestedLeaderId === 'string' && requestedLeaderId.trim().length > 0;
            if (hasExplicitLeader) {
              if (eventLeaderId && resolvedLeaderAccountId && eventLeaderId !== resolvedLeaderAccountId) {
                return res.status(400).json({
                  error: 'El evento seleccionado no pertenece al Distribuidor indicado.',
                });
              }
            } else if (matchedPartner || matchedVendedor) {
              if (eventLeaderId && resolvedLeaderAccountId && eventLeaderId !== resolvedLeaderAccountId) {
                return res.status(400).json({
                  error: 'El evento seleccionado no pertenece al Distribuidor del canal seleccionado.',
                });
              }
            } else if (matchedEvent.leaderAccountId) {
              resolvedLeaderAccountId = matchedEvent.leaderAccountId;
            }
          }
          resolvedSourceType = 'event';
          resolvedEventId = matchedEvent.id;
          resolvedEventName = matchedEvent.name;
        }
      }

      // 1. Strict Canonical Phone Deduplication (scoped to same Propietario tree for strict multi-leader isolation)
      const normalizedPhone = normalizePhoneKey(cleanPhone);
      const phoneMasked = maskPhone(cleanPhone);
      if (normalizedPhone.length >= 7) {
        const existingLead = (store.leads || []).find((l) => {
          if (normalizePhoneKey(l.phone) !== normalizedPhone) return false;
          if (!resolvedLeaderAccountId) return true;
          return getEffectiveLeadLeaderId(l, accounts, referrers) === resolvedLeaderAccountId;
        });
        if (existingLead) {
          const phoneKeyHash = hashPhoneKey(normalizedPhone);
          const existingAlerts = Array.isArray(store.securityAlerts) ? store.securityAlerts : [];
          const hadPriorDuplicateAlert = existingAlerts.some(
            (a) => a.code === 'duplicate_phone_attempt' && a.metadata?.phoneKeyHash === phoneKeyHash
          );
          const isCrossReferral = (normalizedRefCode || null) !== (existingLead.referralCode || null);
          const severity = hadPriorDuplicateAlert || isCrossReferral ? 'critical' : 'high';
          await recordSecurityAlert(
            {
              code: 'duplicate_phone_attempt',
              severity,
              category: 'qr_abuse',
              title: isCrossReferral
                ? 'Intento crítico de duplicado en otro QR / embajador'
                : hadPriorDuplicateAlert
                  ? 'Reincidencia crítica de teléfono duplicado'
                  : 'Intento bloqueado de teléfono duplicado',
              description: `Se bloqueó el registro de "${cleanName}" con teléfono ${phoneMasked || '***'} (ya registrado como "${existingLead.name}", código ${existingLead.claimCode}).${isCrossReferral ? ` Referido intentado: ${normalizedRefCode || 'Orgánico'} vs original: ${existingLead.referralCode || 'Orgánico'}.` : ''}`,
              actorRole,
              actorName: isAuthed ? session.displayName || session.user : cleanName,
              actorTag: isAuthed ? session.tag || null : normalizedRefCode || null,
              leaderAccountId: resolvedLeaderAccountId,
              leadId: existingLead.id,
              leadName: existingLead.name,
              claimCode: existingLead.claimCode,
              phoneMasked,
              referralCode: normalizedRefCode || existingLead.referralCode || null,
              ipMasked,
              metadata: {
                existingLeadId: existingLead.id,
                existingLeadName: existingLead.name,
                existingClaimCode: existingLead.claimCode,
                existingReferralCode: existingLead.referralCode ?? null,
                attemptedName: cleanName,
                attemptedReferralCode: normalizedRefCode ?? null,
                crossReferralAttempt: isCrossReferral,
                repeatAttempt: hadPriorDuplicateAlert,
                visitorId: cleanVisitorId ?? null,
                phoneKeyHash,
              },
            },
            { store: USE_SUPABASE ? undefined : store }
          );
          return res.status(409).json({
            error: 'Este número de teléfono ya está registrado. Solo se permite un registro por número.',
            code: 'DUPLICATE_PHONE',
          });
        }
      }

      const leaderScopedLeadsForSuspicious = resolvedLeaderAccountId
        ? (store.leads || []).filter(
            (l) => getEffectiveLeadLeaderId(l, accounts, referrers) === resolvedLeaderAccountId
          )
        : store.leads || [];
      const suspiciousCheck = detectSuspiciousPhonePattern(
        cleanPhone,
        cleanName,
        leaderScopedLeadsForSuspicious
      );

      const nowMs = Date.now();
      const nowIso = new Date(nowMs).toISOString();
      const isManualAuthed = Boolean(
        session && (isElevatedAdminRole(session.role) || session.role === 'vendedor')
      );
      const isHotScheduled = Boolean(isManualAuthed && wantsScheduleNow);
      const hotActorName = isAuthed ? session.displayName || session.user || 'Usuario' : null;
      const resolvedCaptureChannel = isManualAuthed
        ? 'manual'
        : Boolean(matchedPartner) || Boolean(matchedVendedor) || Boolean(normalizedRefCode)
          ? 'qr'
          : 'web';

      const rawQualSelectedGifts =
        qualification && typeof qualification === 'object' && !Array.isArray(qualification)
          ? qualification.selectedGifts
          : undefined;
      const hasExplicitMultiGift =
        Array.isArray(selectedGiftIds) ||
        Array.isArray(rawSelectedGiftsInput) ||
        Array.isArray(rawQualSelectedGifts);

      let resolvedSelectedGifts = null;
      let primaryGiftId = null;
      let primaryGiftName = null;
      let primaryGiftVisualKey = null;

      if (hasExplicitMultiGift) {
        const sanitizedMulti = resolveSelectedGiftsFromPayload(
          {
            selectedGiftIds,
            selectedGifts: rawSelectedGiftsInput,
            qualificationSelectedGifts: rawQualSelectedGifts,
          },
          store.gifts
        );
        if (sanitizedMulti.length > 0) {
          resolvedSelectedGifts = sanitizedMulti;
          primaryGiftId = sanitizedMulti[0].id;
          primaryGiftName = sanitizedMulti[0].name;
          primaryGiftVisualKey = sanitizedMulti[0].visualKey;
        } else if (typeof giftId === 'string' && giftId.trim()) {
          const matchedSingle = store.gifts.find((g) => g.id === giftId.trim()) || null;
          if (matchedSingle) {
            const singleList = sanitizeSelectedGifts([matchedSingle], store.gifts);
            resolvedSelectedGifts = singleList.length > 0 ? singleList : null;
            primaryGiftId = matchedSingle.id;
            primaryGiftName = matchedSingle.name;
            primaryGiftVisualKey = matchedSingle.visualKey;
          } else {
            primaryGiftId = giftId.trim();
            primaryGiftName = giftName || null;
            primaryGiftVisualKey = giftVisualKey || null;
          }
        } else {
          resolvedSelectedGifts = null;
          primaryGiftId = null;
          primaryGiftName = null;
          primaryGiftVisualKey = null;
        }
      } else {
        const activeGifts = store.gifts.filter((g) => g.active);
        const matchedSingleGift =
          typeof giftId === 'string' && giftId.trim()
            ? store.gifts.find((g) => g.id === giftId.trim()) || null
            : null;
        const chosenGift =
          matchedSingleGift ||
          (activeGifts.length > 0 ? pickWeightedGift(activeGifts) : null) ||
          store.gifts[0] ||
          null;
        primaryGiftId = chosenGift ? chosenGift.id : giftId || null;
        primaryGiftName = chosenGift ? chosenGift.name : giftName || null;
        primaryGiftVisualKey = chosenGift ? chosenGift.visualKey : giftVisualKey || null;
        if (matchedSingleGift) {
          const singleList = sanitizeSelectedGifts([matchedSingleGift], store.gifts);
          resolvedSelectedGifts = singleList.length > 0 ? singleList : null;
        } else if (chosenGift && isManualAuthed) {
          const singleList = sanitizeSelectedGifts([chosenGift], store.gifts);
          resolvedSelectedGifts = singleList.length > 0 ? singleList : null;
        }
      }
      if (isAuthed && qualification && typeof qualification === 'object' && !Array.isArray(qualification)) {
        if ('whoCooks' in qualification && qualification.whoCooks !== undefined) {
          const parsedWhoCooks = parseStrictQualificationEnum(
            qualification.whoCooks,
            VALID_HOUSEHOLD_ROLES
          );
          if (!parsedWhoCooks.ok) {
            return res.status(400).json({ error: 'Valor inválido para quién cocina.' });
          }
        }
        if ('householdWorkStatus' in qualification && qualification.householdWorkStatus !== undefined) {
          const parsedWorkStatus = parseStrictQualificationEnum(
            qualification.householdWorkStatus,
            VALID_HOUSEHOLD_WORK_STATUSES
          );
          if (!parsedWorkStatus.ok) {
            return res.status(400).json({
              error: 'Valor inválido para situación laboral en el hogar.',
            });
          }
        }
        if ('waterSource' in qualification && qualification.waterSource !== undefined) {
          const parsedWaterSource = parseStrictQualificationEnum(
            qualification.waterSource,
            VALID_WATER_SOURCES
          );
          if (!parsedWaterSource.ok) {
            return res.status(400).json({
              error: 'Valor inválido para fuente de agua en el hogar.',
            });
          }
        }
      }
      const baseQualification = sanitizeQualification(qualification);
      if (baseQualification) {
        delete baseQualification.appointmentTime;
        delete baseQualification.scheduledInHot;
        if (!session) {
          delete baseQualification.priorityLevel;
          delete baseQualification.telemarketingRating;
          delete baseQualification.telemarketingRatedBy;
          delete baseQualification.telemarketingRatedAt;
          delete baseQualification.telemarketingNote;
          delete baseQualification.telemarketingNoteBy;
          delete baseQualification.telemarketingNoteAt;
          delete baseQualification.notInterestedReason;
          delete baseQualification.notInterestedAt;
          delete baseQualification.notInterestedBy;
          delete baseQualification.captureChannel;
          delete baseQualification.googleCalendarEventId;
          delete baseQualification.reposoReason;
          delete baseQualification.reposoHistory;
        }
      }
      const initialRating = isAuthed
        ? sanitizeTelemarketingRating(
            req.body?.telemarketingRating !== undefined
              ? req.body.telemarketingRating
              : baseQualification?.telemarketingRating
          )
        : null;
      const initialRatedBy = initialRating !== null ? hotActorName : null;
      const initialRatedAt = initialRating !== null ? nowIso : null;

      const finalQualification = {
        ...(baseQualification || {}),
        captureChannel: resolvedCaptureChannel,
        ...(initialRating !== null
          ? {
              telemarketingRating: initialRating,
              telemarketingRatedBy: initialRatedBy,
              telemarketingRatedAt: initialRatedAt,
            }
          : {}),
        ...(resolvedSelectedGifts && resolvedSelectedGifts.length > 0
          ? { selectedGifts: resolvedSelectedGifts }
          : hasExplicitMultiGift
            ? { selectedGifts: null }
            : {}),
        ...(isHotScheduled
          ? {
              appointmentTime: hotAppointmentTime,
              scheduledInHot: true,
            }
          : {}),
      };

      // Public & normal manual prospects enter strictly neutral (pending, called: false, category: 'none').
      // Authenticated "Agendar en caliente" (scheduleNow === true) creates directly as scheduled Cita.
      const newLead = {
        id: generateId('lead'),
        name: cleanName,
        phone: cleanPhone,
        address: cleanAddress,
        acceptedTerms: Boolean(acceptedTerms),
        giftId: primaryGiftId,
        giftName: primaryGiftName,
        giftVisualKey: primaryGiftVisualKey,
        selectedGifts:
          resolvedSelectedGifts && resolvedSelectedGifts.length > 0 ? resolvedSelectedGifts : null,
        claimCode: typeof claimCode === 'string' && claimCode.trim() ? claimCode.trim() : generateClaimCode(),
        called: isHotScheduled,
        calledAt: isHotScheduled ? nowIso : null,
        callOutcome: isHotScheduled ? 'scheduled' : 'pending',
        calledBy: isHotScheduled ? hotActorName : null,
        scheduledAt: isHotScheduled ? nowIso : null,
        category: isHotScheduled ? 'cita' : 'none',
        orderAmount: null,
        notes: isAuthed && typeof notes === 'string' ? notes.trim() : '',
        qualification: finalQualification,
        promoCodeInvalidated: isHotScheduled,
        promoCodeInvalidatedAt: isHotScheduled ? nowIso : null,
        sellerLocked: false,
        sellerConfirmedAt: null,
        sellerConfirmedBy: null,
        referralCode: normalizedRefCode || null,
        referrerId: matchedPartner ? matchedPartner.id : null,
        referrerName: matchedPartner
          ? matchedPartner.name
          : matchedVendedor
            ? matchedVendedor.displayName
            : null,
        leaderAccountId: resolvedLeaderAccountId,
        ownerVendedorAccountId: resolvedOwnerVendedorAccountId,
        leadSourceType: resolvedSourceType,
        eventId: resolvedEventId,
        eventName: resolvedEventName,
        appointmentDate: isHotScheduled ? hotAppointmentDate : null,
        appointmentSlot: isHotScheduled ? hotAppointmentSlot : null,
        appointmentTime: isHotScheduled ? hotAppointmentTime : null,
        scheduledInHot: isHotScheduled,
        hasDemo: false,
        hasOrder: false,
        orderVerificationStatus: 'none',
        orderVerifiedAt: null,
        orderVerifiedBy: null,
        reposoReason: null,
        reposoHistory: [],
        priorityLevel: null,
        telemarketingRating: initialRating,
        telemarketingRatedBy: initialRatedBy,
        telemarketingRatedAt: initialRatedAt,
        telemarketingNote: null,
        telemarketingNoteBy: null,
        telemarketingNoteAt: null,
        captureChannel: resolvedCaptureChannel,
        googleCalendarEventId: null,
        createdAt: nowIso,
      };

      if (isHotScheduled && newLead.appointmentDate) {
        await syncLeadAppointmentToGoogleCalendar(newLead, store, accounts);
      }

      const fraudAlertsToRecord = [];
      const currentProcessControls = sanitizeProcessControls(
        store.settings?.processControls,
        DEFAULT_PROCESS_CONTROLS
      );
      const effectiveMatchedVendedor =
        matchedVendedor ||
        (matchedPartner &&
        matchedPartner.partnerType !== 'embajador' &&
        !resolvedOwnerVendedorAccountId &&
        matchedPartner.code
          ? accounts.find(
              (a) =>
                a &&
                a.role === 'vendedor' &&
                normalizeReferralCode(a.tag) === normalizeReferralCode(matchedPartner.code)
            ) || null
          : null);
      const bypassVendedor = resolveRapidLeadBypassVendedor({
        session,
        matchedVendedor: effectiveMatchedVendedor,
        resolvedOwnerVendedorAccountId,
        accounts,
        processControls: currentProcessControls,
      });
      const rapidLeadBypassMeta = bypassVendedor
        ? {
            rapidLeadBypass: true,
            hiddenFromLeader: true,
            bypassVendedorId: bypassVendedor.id,
            bypassVendedorName: bypassVendedor.displayName || bypassVendedor.username,
          }
        : {};

      if (suspiciousCheck.suspicious) {
        fraudAlertsToRecord.push({
          alert: {
            code: 'suspicious_phone_pattern',
            severity: 'medium',
            category: 'qr_abuse',
            title:
              suspiciousCheck.reason === 'duplicate_name_different_phone'
                ? 'Nombre idéntico registrado con diferente teléfono'
                : 'Patrón sospechoso de teléfono sintético o falso',
            description: `El registro de "${newLead.name}" (${phoneMasked || '***'}, código ${newLead.claimCode}) activó alerta: ${suspiciousCheck.detail}`,
            actorRole,
            actorName: isAuthed ? session.displayName || session.user : newLead.name,
            actorTag: isAuthed ? session.tag || null : newLead.referralCode || null,
            leaderAccountId: resolvedLeaderAccountId ?? null,
            leadId: newLead.id,
            leadName: newLead.name,
            claimCode: newLead.claimCode,
            phoneMasked,
            referralCode: newLead.referralCode,
            ipMasked,
            metadata: {
              reason: suspiciousCheck.reason,
              matchedLeadId: suspiciousCheck.matchedLeadId ?? null,
              matchedClaimCode: suspiciousCheck.matchedClaimCode ?? null,
              visitorId: cleanVisitorId ?? null,
            },
          },
        });
      }

      if (cleanVisitorId) {
        const deviceEntries = recordSlidingWindowEntry(
          leadDeviceTracker,
          cleanVisitorId,
          { ts: nowMs, leadId: newLead.id, leadName: newLead.name, referralCode: newLead.referralCode },
          24 * 60 * 60 * 1000,
          nowMs
        );
        if (deviceEntries.length >= 2) {
          fraudAlertsToRecord.push({
            alert: {
              code: 'same_device_multi_lead',
              severity: 'high',
              category: 'qr_abuse',
              title: 'Múltiples prospectos desde el mismo dispositivo (24h)',
              description: `El dispositivo ${cleanVisitorId.slice(0, 24)} registró ${deviceEntries.length} prospectos en las últimas 24 horas (último: "${newLead.name}", ${newLead.claimCode}).`,
              actorRole,
              actorName: isAuthed ? session.displayName || session.user : newLead.name,
              actorTag: isAuthed ? session.tag || null : newLead.referralCode || null,
              leaderAccountId: resolvedLeaderAccountId ?? null,
              leadId: newLead.id,
              leadName: newLead.name,
              claimCode: newLead.claimCode,
              phoneMasked,
              referralCode: newLead.referralCode,
              ipMasked,
              metadata: {
                visitorId: cleanVisitorId,
                leadsIn24h: deviceEntries.length,
                previousLeadId: deviceEntries[deviceEntries.length - 2]?.leadId ?? null,
                ...rapidLeadBypassMeta,
              },
            },
            options: {
              dedupKey: `same_device_multi_lead:${cleanVisitorId}:${deviceEntries.length}`,
              dedupWindowMs: 60 * 1000,
            },
          });
        }
      }

      if (!IS_TESTING || !isLoopbackIp(clientIp)) {
        const ipEntries = recordSlidingWindowEntry(
          leadIpTracker,
          clientIp,
          nowMs,
          30 * 60 * 1000,
          nowMs
        );
        if (ipEntries.length >= 3) {
          fraudAlertsToRecord.push({
            alert: {
              code: 'velocity_ip_burst',
              severity: 'critical',
              category: 'qr_abuse',
              title: 'Ráfaga de registros desde una misma IP (30 min)',
              description: `La dirección ${ipMasked || 'IP'} generó ${ipEntries.length} registros en menos de 30 minutos (último: "${newLead.name}", código ${newLead.claimCode}).`,
              actorRole,
              actorName: isAuthed ? session.displayName || session.user : newLead.name,
              actorTag: isAuthed ? session.tag || null : newLead.referralCode || null,
              leaderAccountId: resolvedLeaderAccountId ?? null,
              leadId: newLead.id,
              leadName: newLead.name,
              claimCode: newLead.claimCode,
              phoneMasked,
              referralCode: newLead.referralCode,
              ipMasked,
              metadata: {
                leadsIn30m: ipEntries.length,
                windowMinutes: 30,
                visitorId: cleanVisitorId ?? null,
                ...rapidLeadBypassMeta,
              },
            },
            options: {
              dedupKey: `velocity_ip_burst:${clientIp}`,
              dedupWindowMs: 5 * 60 * 1000,
            },
          });
        }
      }

      const hotTimeLabel = isHotScheduled ? formatAppointmentTimeLabel(newLead.appointmentTime) : '';
      const leadCreatedActivity = {
        action: isManualAuthed ? 'lead_created_manual' : 'lead_created',
        category: 'leads',
        ...(isAuthed
          ? buildActorFromSession(session, session.role, session.role === 'vendedor' ? 'Vendedor' : 'Distribuidor')
          : {
              actorRole: 'public',
              actorId: null,
              actorName: newLead.name,
              actorUsername: null,
              actorTag: newLead.referralCode || null,
            }),
        leaderAccountId: newLead.leaderAccountId ?? null,
        summary: isHotScheduled
          ? `${session.displayName || session.user || 'Usuario'} agendó en caliente al prospecto "${newLead.name}" (${newLead.claimCode}) para el ${newLead.appointmentDate} (${newLead.appointmentSlot})${hotTimeLabel ? ` a las ${hotTimeLabel}` : ''}${newLead.eventName ? ` · Evento ${newLead.eventName}` : ''}${newLead.referralCode ? ` · QR ${newLead.referralCode}` : ''}.`
          : isAuthed
            ? `${session.displayName || session.user || 'Usuario'} registró manualmente al prospecto "${newLead.name}" (${newLead.claimCode})${newLead.eventName ? ` · Evento ${newLead.eventName}` : ''}${newLead.referralCode ? ` · QR ${newLead.referralCode}` : ''}.`
            : `Nuevo prospecto registrado: "${newLead.name}" (${newLead.claimCode})${newLead.referralCode ? ` vía QR ${newLead.referralCode}` : ' (registro orgánico)'}.`,
        fromState: null,
        toState: isHotScheduled ? 'Cita en caliente' : 'Pendiente',
        targetType: 'lead',
        targetId: newLead.id,
        targetLabel: `${newLead.name} (${newLead.claimCode})`,
        metadata: {
          claimCode: newLead.claimCode,
          referralCode: newLead.referralCode ?? null,
          referrerName: newLead.referrerName ?? null,
          giftName: newLead.giftName ?? null,
          leadSourceType: newLead.leadSourceType,
          eventId: newLead.eventId ?? null,
          eventName: newLead.eventName ?? null,
          ...(isHotScheduled
            ? {
                appointmentDate: newLead.appointmentDate ?? null,
                appointmentSlot: newLead.appointmentSlot ?? null,
                appointmentTime: newLead.appointmentTime ?? null,
                scheduledInHot: true,
              }
            : {}),
          source: isAuthed ? session.role : 'public',
        },
      };

      if (USE_SUPABASE) {
        memoryLeadPromoStates.set(newLead.id, {
          promoCodeInvalidated: Boolean(newLead.promoCodeInvalidated),
          promoCodeInvalidatedAt: newLead.promoCodeInvalidatedAt ?? null,
        });
        memoryLeadWorkflowStates.set(newLead.id, {
          callOutcome: newLead.callOutcome,
          calledAt: newLead.calledAt,
          calledBy: newLead.calledBy,
          scheduledAt: newLead.scheduledAt,
          sellerLocked: false,
          sellerConfirmedAt: null,
          sellerConfirmedBy: null,
          leaderAccountId: newLead.leaderAccountId,
          ownerVendedorAccountId: newLead.ownerVendedorAccountId,
          leadSourceType: newLead.leadSourceType,
          eventId: newLead.eventId,
          eventName: newLead.eventName,
          appointmentDate: newLead.appointmentDate,
          appointmentSlot: newLead.appointmentSlot,
          appointmentTime: newLead.appointmentTime,
          scheduledInHot: Boolean(newLead.scheduledInHot),
          hasDemo: newLead.hasDemo,
          hasOrder: newLead.hasOrder,
          orderVerificationStatus: newLead.orderVerificationStatus,
          orderVerifiedAt: newLead.orderVerifiedAt,
          orderVerifiedBy: newLead.orderVerifiedBy,
        });
        saveSupabaseOverlay();
        await supabaseWriteWithOptionalColumns(
          'leads',
          'POST',
          { Prefer: 'return=minimal' },
          {
            id: newLead.id,
            name: newLead.name,
            phone: newLead.phone,
            address: newLead.address,
            accepted_terms: newLead.acceptedTerms,
            gift_id: newLead.giftId,
            gift_name: newLead.giftName,
            gift_visual_key: newLead.giftVisualKey,
            claim_code: newLead.claimCode,
            called: newLead.called,
            called_at: newLead.calledAt,
            call_outcome: newLead.callOutcome,
            called_by: newLead.calledBy,
            scheduled_at: newLead.scheduledAt,
            category: newLead.category,
            order_amount: null,
            notes: newLead.notes,
            qualification: newLead.qualification,
            promo_code_invalidated: Boolean(newLead.promoCodeInvalidated),
            promo_code_invalidated_at: newLead.promoCodeInvalidatedAt ?? null,
            seller_locked: false,
            seller_confirmed_at: null,
            seller_confirmed_by: null,
            referral_code: newLead.referralCode,
            referrer_id: newLead.referrerId,
            referrer_name: newLead.referrerName,
            leader_account_id: newLead.leaderAccountId,
            owner_vendedor_account_id: newLead.ownerVendedorAccountId,
            lead_source_type: newLead.leadSourceType,
            event_id: newLead.eventId,
            event_name: newLead.eventName,
            appointment_date: newLead.appointmentDate,
            appointment_slot: newLead.appointmentSlot,
            has_demo: newLead.hasDemo,
            has_order: newLead.hasOrder,
            order_verification_status: newLead.orderVerificationStatus,
            order_verified_at: newLead.orderVerifiedAt,
            order_verified_by: newLead.orderVerifiedBy,
            created_at: newLead.createdAt,
          },
          [
            'promo_code_invalidated',
            'promo_code_invalidated_at',
            'referral_code',
            'referrer_id',
            'referrer_name',
            'call_outcome',
            'called_by',
            'scheduled_at',
            'seller_locked',
            'seller_confirmed_at',
            'seller_confirmed_by',
            'leader_account_id',
            'owner_vendedor_account_id',
            'lead_source_type',
            'event_id',
            'event_name',
            'appointment_date',
            'appointment_slot',
            'has_demo',
            'has_order',
            'order_verification_status',
            'order_verified_at',
            'order_verified_by',
          ]
        );
        const [recordedAlerts, recordedActivity] = await Promise.all([
          Promise.all(
            fraudAlertsToRecord.map((item) =>
              recordSecurityAlert(
                { ...item.alert, leaderAccountId: newLead.leaderAccountId ?? null },
                item.options || {}
              )
            )
          ),
          recordActivityLog(leadCreatedActivity),
        ]);
        store.leads.unshift(newLead);
        applyPostMutationLogsToStore(store, {
          alerts: recordedAlerts,
          activities: [recordedActivity],
        });
        primeSupabaseStoreCache(store);
        return res.status(201).json({
          lead: newLead,
          state: isAuthed
            ? sanitizeStateForClient(store, session, session.role, accounts)
            : { ...sanitizeStateForClient(store, null, null), leads: [newLead] },
        });
      }

      store.leads.unshift(newLead);
      for (const item of fraudAlertsToRecord) {
        await recordSecurityAlert(
          { ...item.alert, leaderAccountId: newLead.leaderAccountId ?? null },
          { ...(item.options || {}), store }
        );
      }
      await recordActivityLog(leadCreatedActivity, { store });
      writeStore(store);

      return res.status(201).json({
        lead: newLead,
        state: isAuthed
          ? sanitizeStateForClient(store, session, session.role, accounts)
          : { ...sanitizeStateForClient(store, null, null), leads: [newLead] },
      });
    } catch (err) {
      logServerError('POST /api/leads', err);
      return res.status(503).json({ error: 'No se pudo registrar el prospecto.' });
    }
  });
});

// Lead update: strict role-based workflow (public / telemarketing / vendedor / admin)
app.patch('/api/leads/:id', async (req, res) => {
  applyNoStoreHeaders(res);
  const { id } = req.params;
  const session = await getAuthenticatedSession(req);
  const isAuthed = Boolean(session);
  const role = session ? session.role : null;
  const updates = req.body;
  if (!updates || typeof updates !== 'object' || Array.isArray(updates)) {
    return res.status(400).json({ error: 'Cuerpo de solicitud inválido.' });
  }

  const PUBLIC_PATCH_ALLOWED_KEYS = new Set(['giftId', 'giftName', 'giftVisualKey', 'qualification']);
  const rawProvidedKeys = Object.keys(updates).filter((k) => updates[k] !== undefined);
  const touchesProtectedFields = rawProvidedKeys.some((k) => !PUBLIC_PATCH_ALLOWED_KEYS.has(k));

  if (!isAuthed && touchesProtectedFields) {
    return res.status(401).json({ error: 'Acceso no autorizado para editar datos administrativos.' });
  }

  return withStoreMutationLock(async () => {
    try {
      const [store, accounts] = await Promise.all([
        getActiveStore(),
        isAuthed ? fetchAllAuthAccounts() : Promise.resolve([]),
      ]);
      const index = store.leads.findIndex((item) => item.id === id);

      if (index === -1) {
        return res.status(404).json({ error: 'Prospecto no encontrado.' });
      }

      const current = normalizeLeadRecord(store.leads[index]);
      const next = { ...current };
      const nowMs = Date.now();
      const nowIso = new Date(nowMs).toISOString();
      const clientIp = getClientIp(req);
      const ipMasked = maskIp(clientIp);
      const postMutationAlerts = [];
      let postMutationActivity = null;
      const currentLeadLeaderId = getEffectiveLeadLeaderId(current, accounts, store.referrers || []);

      if (role === 'telemarketing') {
        const teleScopedOrgIds = getTelemarketingScopedOrgIds(session, accounts);
        if (teleScopedOrgIds && (!currentLeadLeaderId || !teleScopedOrgIds.has(currentLeadLeaderId))) {
          return res.status(403).json({
            error: 'Acceso denegado. Este prospecto pertenece a otro Distribuidor.',
          });
        }
        const allowedKeys = new Set([
          'callOutcome',
          'appointmentDate',
          'appointmentSlot',
          'appointmentTime',
          'reposoReason',
          'notInterestedReason',
          'priorityLevel',
          'telemarketingNote',
          'telemarketingRating',
          'whoCooks',
          'householdWorkStatus',
          'waterSource',
          'qualification',
        ]);
        const providedKeys = Object.keys(updates).filter((k) => updates[k] !== undefined);
        const hasForbidden = providedKeys.some((k) => !allowedKeys.has(k));
        if (hasForbidden) {
          await recordSecurityAlert(
            {
              code: 'rbac_unauthorized_attempt',
              severity: 'high',
              category: 'access',
              title: 'Telemarketing intentó modificar campos restringidos',
              description: `${session.displayName || session.user} intentó enviar campos no permitidos (${providedKeys.filter((k) => !allowedKeys.has(k)).join(', ')}) en el prospecto ${current.name} (${current.claimCode}).`,
              actorRole: 'telemarketing',
              actorName: session.displayName || session.user,
              actorTag: session.tag || null,
              leaderAccountId: currentLeadLeaderId,
              leadId: current.id,
              leadName: current.name,
              claimCode: current.claimCode,
              phoneMasked: maskPhone(current.phone),
              referralCode: current.referralCode,
              ipMasked,
              metadata: {
                reason: 'telemarketing_forbidden_fields',
                forbiddenFields: providedKeys.filter((k) => !allowedKeys.has(k)).join(','),
              },
            },
            { store: USE_SUPABASE ? undefined : store }
          );
          return res.status(403).json({
            error: 'Acceso denegado. Telemarketing solo puede registrar si el prospecto fue agendado o puesto en reposo.',
          });
        }
        if (updates.qualification !== undefined) {
          if (
            !updates.qualification ||
            typeof updates.qualification !== 'object' ||
            Array.isArray(updates.qualification)
          ) {
            return res.status(400).json({
              error: 'Los datos de cualificación deben enviarse como un objeto válido.',
            });
          }
          const TELE_ALLOWED_QUAL_KEYS = new Set([
            'whoCooks',
            'householdWorkStatus',
            'waterSource',
            'telemarketingRating',
          ]);
          const qualProvidedKeys = Object.keys(updates.qualification).filter(
            (k) => updates.qualification[k] !== undefined
          );
          const forbiddenQualKeys = qualProvidedKeys.filter((k) => !TELE_ALLOWED_QUAL_KEYS.has(k));
          if (forbiddenQualKeys.length > 0) {
            await recordSecurityAlert(
              {
                code: 'rbac_unauthorized_attempt',
                severity: 'high',
                category: 'access',
                title: 'Telemarketing intentó modificar campos restringidos en cualificación',
                description: `${session.displayName || session.user} intentó enviar campos no permitidos en qualification (${forbiddenQualKeys.join(', ')}) en el prospecto ${current.name} (${current.claimCode}).`,
                actorRole: 'telemarketing',
                actorName: session.displayName || session.user,
                actorTag: session.tag || null,
                leaderAccountId: currentLeadLeaderId,
                leadId: current.id,
                leadName: current.name,
                claimCode: current.claimCode,
                phoneMasked: maskPhone(current.phone),
                referralCode: current.referralCode,
                ipMasked,
                metadata: {
                  reason: 'telemarketing_forbidden_qualification_fields',
                  forbiddenFields: forbiddenQualKeys.join(','),
                },
              },
              { store: USE_SUPABASE ? undefined : store }
            );
            return res.status(403).json({
              error:
                'Acceso denegado. Telemarketing solo puede actualizar cocina, trabajo en hogar, agua y calificación.',
            });
          }
        }
        if (current.callOutcome !== 'pending' && current.callOutcome !== 'not_scheduled') {
          return res.status(409).json({
            error:
              current.callOutcome === 'not_interested'
                ? 'Este prospecto fue marcado como no interesado y requiere revisión administrativa.'
                : 'Este prospecto ya fue agendado y transferido al vendedor.',
          });
        }

        const teleActor = buildActorFromSession(session, 'telemarketing', 'Telemarketing');
        const hasCallOutcomeUpdate = updates.callOutcome !== undefined;
        const hasTeleNoteUpdate = updates.telemarketingNote !== undefined;
        const teleQualInput =
          updates.qualification && typeof updates.qualification === 'object'
            ? updates.qualification
            : null;
        const rawTeleRating =
          updates.telemarketingRating !== undefined
            ? updates.telemarketingRating
            : teleQualInput?.telemarketingRating;
        const hasTeleRatingUpdate = rawTeleRating !== undefined;
        const rawTeleWhoCooks =
          updates.whoCooks !== undefined ? updates.whoCooks : teleQualInput?.whoCooks;
        const hasTeleWhoCooksUpdate = rawTeleWhoCooks !== undefined;
        const rawTeleWorkStatus =
          updates.householdWorkStatus !== undefined
            ? updates.householdWorkStatus
            : teleQualInput?.householdWorkStatus;
        const hasTeleWorkStatusUpdate = rawTeleWorkStatus !== undefined;
        const rawTeleWaterSource =
          updates.waterSource !== undefined ? updates.waterSource : teleQualInput?.waterSource;
        const hasTeleWaterSourceUpdate = rawTeleWaterSource !== undefined;

        if (
          hasTeleNoteUpdate &&
          updates.telemarketingNote !== null &&
          typeof updates.telemarketingNote !== 'string'
        ) {
          return res.status(400).json({
            error: 'La nota de Telemarketing debe ser un texto válido.',
          });
        }

        let parsedTeleRating = { ok: true, value: null };
        if (hasTeleRatingUpdate) {
          parsedTeleRating = parseStrictTelemarketingRating(rawTeleRating);
          if (!parsedTeleRating.ok) {
            return res.status(400).json({
              error:
                'La calificación de Telemarketing debe ser un número entero del 1 al 5 o null.',
            });
          }
        }
        let parsedTeleWhoCooks = { ok: true, value: null };
        if (hasTeleWhoCooksUpdate) {
          parsedTeleWhoCooks = parseStrictQualificationEnum(rawTeleWhoCooks, VALID_HOUSEHOLD_ROLES);
          if (!parsedTeleWhoCooks.ok) {
            return res.status(400).json({ error: 'Valor inválido para quién cocina.' });
          }
        }
        let parsedTeleWorkStatus = { ok: true, value: null };
        if (hasTeleWorkStatusUpdate) {
          parsedTeleWorkStatus = parseStrictQualificationEnum(
            rawTeleWorkStatus,
            VALID_HOUSEHOLD_WORK_STATUSES
          );
          if (!parsedTeleWorkStatus.ok) {
            return res.status(400).json({
              error: 'Valor inválido para situación laboral en el hogar.',
            });
          }
        }
        let parsedTeleWaterSource = { ok: true, value: null };
        if (hasTeleWaterSourceUpdate) {
          parsedTeleWaterSource = parseStrictQualificationEnum(
            rawTeleWaterSource,
            VALID_WATER_SOURCES
          );
          if (!parsedTeleWaterSource.ok) {
            return res.status(400).json({
              error: 'Valor inválido para fuente de agua en el hogar.',
            });
          }
        }

        const applyOptionalTeleNote = () => {
          if (!hasTeleNoteUpdate) return;
          const trimmedNote =
            typeof updates.telemarketingNote === 'string'
              ? updates.telemarketingNote.trim().slice(0, 800)
              : '';
          if (trimmedNote) {
            applyLeadMetaToQualification(next, {
              telemarketingNote: trimmedNote,
              telemarketingNoteBy: teleActor.actorName,
              telemarketingNoteAt: nowIso,
            });
          } else {
            applyLeadMetaToQualification(next, {
              telemarketingNote: null,
              telemarketingNoteBy: null,
              telemarketingNoteAt: null,
            });
          }
        };

        const applyOptionalTeleRatingAndQual = () => {
          if (hasTeleRatingUpdate) {
            if (parsedTeleRating.value !== null) {
              applyLeadMetaToQualification(next, {
                telemarketingRating: parsedTeleRating.value,
                telemarketingRatedBy: teleActor.actorName,
                telemarketingRatedAt: nowIso,
              });
            } else {
              applyLeadMetaToQualification(next, {
                telemarketingRating: null,
                telemarketingRatedBy: null,
                telemarketingRatedAt: null,
              });
            }
          }
          if (hasTeleWhoCooksUpdate || hasTeleWorkStatusUpdate || hasTeleWaterSourceUpdate) {
            const baseQual =
              next.qualification &&
              typeof next.qualification === 'object' &&
              !Array.isArray(next.qualification)
                ? { ...next.qualification }
                : {};
            if (hasTeleWhoCooksUpdate) baseQual.whoCooks = parsedTeleWhoCooks.value;
            if (hasTeleWorkStatusUpdate) baseQual.householdWorkStatus = parsedTeleWorkStatus.value;
            if (hasTeleWaterSourceUpdate) baseQual.waterSource = parsedTeleWaterSource.value;
            next.qualification = baseQual;
          }
        };

        const hasStandaloneTeleMetaUpdate =
          hasTeleNoteUpdate ||
          hasTeleRatingUpdate ||
          hasTeleWhoCooksUpdate ||
          hasTeleWorkStatusUpdate ||
          hasTeleWaterSourceUpdate;

        if (!hasCallOutcomeUpdate && hasStandaloneTeleMetaUpdate) {
          applyOptionalTeleNote();
          applyOptionalTeleRatingAndQual();
          const summaryParts = [];
          if (hasTeleRatingUpdate) {
            summaryParts.push(
              next.telemarketingRating !== null
                ? `calificación ★ ${next.telemarketingRating}/5`
                : 'eliminó la calificación'
            );
          }
          if (hasTeleNoteUpdate) {
            summaryParts.push(
              next.telemarketingNote ? 'nota de telemarketing' : 'eliminó la nota de telemarketing'
            );
          }
          if (hasTeleWhoCooksUpdate || hasTeleWorkStatusUpdate || hasTeleWaterSourceUpdate) {
            summaryParts.push('datos de cualificación');
          }
          postMutationActivity = {
            action: 'lead_updated',
            category: 'telemarketing',
            ...teleActor,
            leaderAccountId: currentLeadLeaderId,
            summary: `${teleActor.actorName} actualizó ${summaryParts.join(', ')} en "${next.name}" (${next.claimCode}).`,
            fromState: formatCallOutcomeLabel(current.callOutcome),
            toState: formatCallOutcomeLabel(next.callOutcome),
            targetType: 'lead',
            targetId: next.id,
            targetLabel: `${next.name} (${next.claimCode})`,
            metadata: {
              callOutcome: next.callOutcome,
              telemarketingNote: next.telemarketingNote ?? null,
              telemarketingRating: next.telemarketingRating ?? null,
              referralCode: next.referralCode ?? null,
              claimCode: next.claimCode,
            },
          };
        } else {
          if (
            updates.callOutcome !== 'scheduled' &&
            updates.callOutcome !== 'not_scheduled' &&
            updates.callOutcome !== 'not_interested'
          ) {
            return res.status(400).json({
              error:
                'Debes seleccionar un estado válido: "scheduled" (agendada), "not_scheduled" (en reposo) o "not_interested" (no interesado).',
            });
          }

          let recordedReposoReason = '';
          let recordedNotInterestedReason = '';

          if (updates.callOutcome === 'scheduled') {
            const cleanDate =
              typeof updates.appointmentDate === 'string' ? updates.appointmentDate.trim() : '';
            const cleanSlot =
              typeof updates.appointmentSlot === 'string'
                ? updates.appointmentSlot.trim().toLowerCase()
                : '';
            if (!isValidAppointmentDate(cleanDate)) {
              return res.status(400).json({
                error: 'Debes seleccionar una fecha válida (YYYY-MM-DD) para agendar la cita.',
              });
            }
            if (!VALID_TIME_SLOTS.has(cleanSlot)) {
              return res.status(400).json({
                error: 'Debes seleccionar una franja horaria válida (Mañana, Tarde o Noche) para agendar la cita.',
              });
            }
            let nextApptTime = null;
            if (
              updates.appointmentTime !== undefined &&
              updates.appointmentTime !== null &&
              updates.appointmentTime !== ''
            ) {
              const cleanTime = sanitizeAppointmentTime(updates.appointmentTime);
              if (!cleanTime) {
                return res.status(400).json({
                  error: 'Formato de hora inválido. Usa HH:MM en formato de 24 horas (ej. 14:30).',
                });
              }
              nextApptTime = cleanTime;
            }
            const parsedPriority = sanitizePriorityLevel(updates.priorityLevel);
            if (parsedPriority !== 1 && parsedPriority !== 2) {
              return res.status(400).json({
                error: 'Debes asignar Nivel de prioridad 1 o 2 antes de agendar y transferir el prospecto.',
                code: 'PRIORITY_LEVEL_REQUIRED',
              });
            }
            next.callOutcome = 'scheduled';
            next.called = true;
            next.calledAt = nowIso;
            next.calledBy = session.user;
            next.scheduledAt = nowIso;
            next.appointmentDate = cleanDate;
            next.appointmentSlot = cleanSlot;
            applyAppointmentMetaToLead(next, { appointmentTime: nextApptTime });
            applyLeadMetaToQualification(next, {
              priorityLevel: parsedPriority,
              notInterestedReason: null,
              notInterestedAt: null,
              notInterestedBy: null,
            });
            applyOptionalTeleNote();
            applyOptionalTeleRatingAndQual();
            next.category = 'cita';
            next.promoCodeInvalidated = true;
            next.promoCodeInvalidatedAt = current.promoCodeInvalidatedAt || nowIso;
          } else if (updates.callOutcome === 'not_interested') {
            const rawNotInterestedReason =
              typeof updates.notInterestedReason === 'string'
                ? updates.notInterestedReason.trim()
                : '';
            if (rawNotInterestedReason.length < 3) {
              return res.status(400).json({
                code: 'NOT_INTERESTED_REASON_REQUIRED',
                error:
                  'Debes indicar el motivo por el cual el cliente no está interesado (mínimo 3 caracteres).',
              });
            }
            const cleanNotInterestedReason = rawNotInterestedReason.slice(0, 500);
            next.callOutcome = 'not_interested';
            next.called = true;
            next.calledAt = nowIso;
            next.calledBy = session.user;
            next.scheduledAt = null;
            next.appointmentDate = null;
            next.appointmentSlot = null;
            applyAppointmentMetaToLead(next, { appointmentTime: null, scheduledInHot: false });
            next.hasDemo = false;
            next.hasOrder = false;
            next.category = 'none';
            next.orderAmount = null;
            next.orderVerificationStatus = 'none';
            next.orderVerifiedAt = null;
            next.orderVerifiedBy = null;
            next.promoCodeInvalidated = false;
            next.promoCodeInvalidatedAt = null;
            next.sellerLocked = false;
            next.sellerConfirmedAt = null;
            next.sellerConfirmedBy = null;
            applyLeadMetaToQualification(next, {
              notInterestedReason: cleanNotInterestedReason,
              notInterestedAt: nowIso,
              notInterestedBy: teleActor.actorName,
            });
            recordedNotInterestedReason = cleanNotInterestedReason;
            applyOptionalTeleNote();
            applyOptionalTeleRatingAndQual();
          } else {
            const rawReason = typeof updates.reposoReason === 'string' ? updates.reposoReason.trim() : '';
            if (rawReason.length < 3) {
              return res.status(400).json({
                error: 'Debes escribir el motivo por el cual pones este prospecto en reposo (mínimo 3 caracteres).',
              });
            }
            next.callOutcome = 'not_scheduled';
            next.called = true;
            next.calledAt = nowIso;
            next.calledBy = session.user;
            next.scheduledAt = null;
            next.appointmentDate = null;
            next.appointmentSlot = null;
            applyAppointmentMetaToLead(next, { appointmentTime: null, scheduledInHot: false });
            recordedReposoReason = applyReposoReasonToLead(
              next,
              current,
              rawReason,
              teleActor.actorName,
              nowIso
            );
            applyOptionalTeleNote();
            applyOptionalTeleRatingAndQual();
          }

          const teleFromState = formatCallOutcomeLabel(current.callOutcome);
          const teleToState = formatCallOutcomeLabel(next.callOutcome);
          const teleTimeLabel =
            updates.callOutcome === 'scheduled' ? formatAppointmentTimeLabel(next.appointmentTime) : '';
          postMutationActivity = {
            action: 'telemarketing_called',
            category: 'telemarketing',
            ...teleActor,
            leaderAccountId: currentLeadLeaderId,
            summary:
              updates.callOutcome === 'scheduled'
                ? `${teleActor.actorName} agendó cita para "${next.name}" (${next.claimCode}) el ${next.appointmentDate} (${next.appointmentSlot})${teleTimeLabel ? ` a las ${teleTimeLabel}` : ''} · Prioridad Nivel ${next.priorityLevel}.`
                : updates.callOutcome === 'not_interested'
                  ? `${teleActor.actorName} marcó a "${next.name}" (${next.claimCode}) como ${teleToState}. Motivo: ${recordedNotInterestedReason}`
                  : `${teleActor.actorName} marcó a "${next.name}" (${next.claimCode}) como ${teleToState}. Motivo: ${recordedReposoReason}`,
            fromState: teleFromState,
            toState: teleToState,
            targetType: 'lead',
            targetId: next.id,
            targetLabel: `${next.name} (${next.claimCode})`,
            metadata: {
              callOutcome: next.callOutcome,
              appointmentDate: next.appointmentDate ?? null,
              appointmentSlot: next.appointmentSlot ?? null,
              appointmentTime: next.appointmentTime ?? null,
              priorityLevel: next.priorityLevel ?? null,
              ...(next.telemarketingRating !== null && next.telemarketingRating !== undefined
                ? { telemarketingRating: next.telemarketingRating }
                : {}),
              ...(next.telemarketingNote ? { telemarketingNote: next.telemarketingNote } : {}),
              ...(recordedReposoReason ? { reposoReason: recordedReposoReason } : {}),
              ...(recordedNotInterestedReason
                ? { notInterestedReason: recordedNotInterestedReason }
                : {}),
              referralCode: next.referralCode ?? null,
              claimCode: next.claimCode,
            },
          };

          if (updates.callOutcome === 'not_scheduled') {
            const reposoEntries = recordSlidingWindowEntry(
              teleReposoTracker,
              session.userId,
              nowMs,
              2 * 60 * 1000,
              nowMs
            );
            if (reposoEntries.length >= 3) {
              postMutationAlerts.push({
                alert: {
                  code: 'telemarketing_rapid_reposo',
                  severity: 'high',
                  category: 'telemarketing',
                  title: 'Envío masivo acelerado a En Reposo',
                  description: `${session.displayName || session.user} envió ${reposoEntries.length} prospectos a En Reposo en menos de 2 minutos (último: "${next.name}", ${next.claimCode}).`,
                  actorRole: 'telemarketing',
                  actorName: session.displayName || session.user,
                  actorTag: session.tag || null,
                  leadId: next.id,
                  leadName: next.name,
                  claimCode: next.claimCode,
                  phoneMasked: maskPhone(next.phone),
                  referralCode: next.referralCode,
                  ipMasked,
                  metadata: {
                    reposoCountIn2m: reposoEntries.length,
                    windowSeconds: 120,
                  },
                },
                options: {
                  dedupKey: `telemarketing_rapid_reposo:${session.userId}`,
                  dedupWindowMs: 60 * 1000,
                },
              });
            }
          } else if (updates.callOutcome === 'scheduled') {
            const schedEntries = recordSlidingWindowEntry(
              teleScheduleTracker,
              session.userId,
              nowMs,
              90 * 1000,
              nowMs
            );
            if (schedEntries.length >= 4) {
              postMutationAlerts.push({
                alert: {
                  code: 'telemarketing_rapid_schedule',
                  severity: 'medium',
                  category: 'telemarketing',
                  title: 'Agendamiento masivo inusualmente rápido',
                  description: `${session.displayName || session.user} marcó ${schedEntries.length} prospectos como Agendados en menos de 90 segundos (último: "${next.name}", ${next.claimCode}).`,
                  actorRole: 'telemarketing',
                  actorName: session.displayName || session.user,
                  actorTag: session.tag || null,
                  leadId: next.id,
                  leadName: next.name,
                  claimCode: next.claimCode,
                  phoneMasked: maskPhone(next.phone),
                  referralCode: next.referralCode,
                  ipMasked,
                  metadata: {
                    scheduledCountIn90s: schedEntries.length,
                    windowSeconds: 90,
                  },
                },
                options: {
                  dedupKey: `telemarketing_rapid_schedule:${session.userId}`,
                  dedupWindowMs: 60 * 1000,
                },
              });
            }
          }
        }
      } else if (role === 'vendedor') {
        const sessionTag = normalizeReferralCode(session.tag);
        const allReferrers = Array.isArray(store.referrers)
          ? store.referrers.map(normalizeReferrerRecord).filter(Boolean)
          : [];
        const linkedReferrer =
          allReferrers.find(
            (r) =>
              r.partnerType !== 'embajador' &&
              (r.accountId === session.userId || (sessionTag && r.code === sessionTag))
          ) || null;

        if (!leadBelongsToVendedor(current, session, linkedReferrer, allReferrers)) {
          await recordSecurityAlert(
            {
              code: 'rbac_unauthorized_attempt',
              severity: 'high',
              category: 'access',
              title: 'Vendedor intentó acceder a prospecto de otro vendedor',
              description: `${session.displayName || session.user} (${session.tag || 'sin tag'}) intentó modificar el prospecto "${current.name}" (${current.claimCode}), asignado a ${current.referralCode || 'otro canal'}.`,
              actorRole: 'vendedor',
              actorName: session.displayName || session.user,
              actorTag: session.tag || null,
              leadId: current.id,
              leadName: current.name,
              claimCode: current.claimCode,
              phoneMasked: maskPhone(current.phone),
              referralCode: current.referralCode,
              ipMasked,
              metadata: {
                reason: 'vendedor_cross_seller_access',
                targetReferralCode: current.referralCode ?? null,
              },
            },
            { store: USE_SUPABASE ? undefined : store }
          );
          return res.status(403).json({
            error: 'Acceso denegado. Solo puedes gestionar prospectos asignados a tu cuenta o a tus embajadores.',
          });
        }

        const isVendedorMarkingNotInterested = updates.callOutcome === 'not_interested';
        const allowedKeys = isVendedorMarkingNotInterested
          ? new Set(['callOutcome', 'notInterestedReason'])
          : new Set([
              'category',
              'orderAmount',
              'notes',
              'confirmLock',
              'adminPassword',
              'hasDemo',
              'hasOrder',
            ]);
        const providedKeys = Object.keys(updates).filter((k) => updates[k] !== undefined);
        const hasForbidden = providedKeys.some((k) => !allowedKeys.has(k));
        if (hasForbidden) {
          await recordSecurityAlert(
            {
              code: 'rbac_unauthorized_attempt',
              severity: 'high',
              category: 'access',
              title: 'Vendedor intentó editar campos restringidos',
              description: `${session.displayName || session.user} envió campos no permitidos en "${current.name}" (${current.claimCode}).`,
              actorRole: 'vendedor',
              actorName: session.displayName || session.user,
              actorTag: session.tag || null,
              leaderAccountId: currentLeadLeaderId,
              leadId: current.id,
              leadName: current.name,
              claimCode: current.claimCode,
              phoneMasked: maskPhone(current.phone),
              referralCode: current.referralCode,
              ipMasked,
              metadata: {
                reason: 'vendedor_forbidden_fields',
                forbiddenFields: providedKeys.filter((k) => !allowedKeys.has(k)).join(','),
                requestedCategory: typeof updates.category === 'string' ? updates.category : null,
              },
            },
            { store: USE_SUPABASE ? undefined : store }
          );
          return res.status(403).json({
            error:
              'Acceso denegado. El vendedor solo puede actualizar categoría (cita, demo, orden o ambas), monto, notas o marcar como No interesado.',
          });
        }

        if (current.callOutcome === 'not_interested') {
          return res.status(403).json({
            error:
              'Este prospecto ya fue marcado como No interesado. Solo tu Distribuidor, Propietario o AI Manager pueden modificarlo.',
          });
        }

        const currentHasDemo = Boolean(
          current.hasDemo || current.category === 'demo' || current.category === 'ambas'
        );
        const currentHasOrder = Boolean(
          current.hasOrder || current.category === 'orden' || current.category === 'ambas'
        );
        const vendActor = buildActorFromSession(session, 'vendedor', 'Vendedor');

        if (isVendedorMarkingNotInterested) {
          if (Boolean(current.sellerLocked) && currentHasOrder) {
            return res.status(403).json({
              error:
                'Este prospecto ya tiene una Orden registrada y bloqueada. Solo tu Distribuidor, Propietario o AI Manager pueden modificarlo.',
            });
          }

          const rawNotInterestedReason =
            typeof updates.notInterestedReason === 'string'
              ? updates.notInterestedReason.trim()
              : '';
          if (rawNotInterestedReason.length < 3) {
            return res.status(400).json({
              code: 'NOT_INTERESTED_REASON_REQUIRED',
              error:
                'Debes indicar el motivo por el cual el cliente no está interesado (mínimo 3 caracteres).',
            });
          }

          const cleanNotInterestedReason = rawNotInterestedReason.slice(0, 500);
          const actorLabel = session.displayName || session.user || 'Vendedor';
          const notInterestedByLabel = `${actorLabel} (Vendedor)`.slice(0, 120);

          next.callOutcome = 'not_interested';
          next.called = true;
          next.calledAt = nowIso;
          next.calledBy = actorLabel;
          next.scheduledAt = null;
          next.appointmentDate = null;
          next.appointmentSlot = null;
          applyAppointmentMetaToLead(next, { appointmentTime: null, scheduledInHot: false });
          next.hasDemo = false;
          next.hasOrder = false;
          next.category = 'none';
          next.orderAmount = null;
          next.orderVerificationStatus = 'none';
          next.orderVerifiedAt = null;
          next.orderVerifiedBy = null;
          next.promoCodeInvalidated = false;
          next.promoCodeInvalidatedAt = null;
          next.sellerLocked = false;
          next.sellerConfirmedAt = null;
          next.sellerConfirmedBy = null;
          applyLeadMetaToQualification(next, {
            notInterestedReason: cleanNotInterestedReason,
            notInterestedAt: nowIso,
            notInterestedBy: notInterestedByLabel,
          });

          const vendFromState = formatCallOutcomeLabel(current.callOutcome);
          const vendToState = formatCallOutcomeLabel('not_interested');
          postMutationActivity = {
            action: 'lead_updated',
            category: 'status',
            ...vendActor,
            leaderAccountId: currentLeadLeaderId,
            summary: `${vendActor.actorName}${vendActor.actorTag ? ` (${vendActor.actorTag})` : ''} marcó a "${next.name}" (${next.claimCode}) como ${vendToState}. Motivo: ${cleanNotInterestedReason}`,
            fromState: vendFromState,
            toState: vendToState,
            targetType: 'lead',
            targetId: next.id,
            targetLabel: `${next.name} (${next.claimCode})`,
            metadata: {
              callOutcome: next.callOutcome,
              fromCallOutcome: current.callOutcome,
              notInterestedReason: cleanNotInterestedReason,
              notInterestedBy: notInterestedByLabel,
              referralCode: next.referralCode ?? null,
              claimCode: next.claimCode,
            },
          };
        } else {
        const isVendedorTurn =
          (current.callOutcome ?? (current.called ? 'scheduled' : 'pending')) === 'scheduled' ||
          (Boolean(current.category) && current.category !== 'none');

        if (!isVendedorTurn) {
          return res.status(403).json({
            error:
              'Este prospecto aún está en gestión de Telemarketing. Solo estará visible hasta que se agende la cita para poder marcar Demo u Orden.',
          });
        }

        if (isAppointmentExpiredForVendedor(current)) {
          return res.status(403).json({
            code: 'APPOINTMENT_EXPIRED',
            error:
              'Esta cita ya caducó. Solicita a tu Distribuidor o Propietario que la reagende para poder marcar Demo u Orden.',
          });
        }

        if (updates.category !== undefined && !VALID_CATEGORIES.has(updates.category)) {
          return res.status(400).json({
            error: 'Debes elegir un estatus válido: none, cita, demo, orden o ambas.',
          });
        }
        if (updates.hasDemo !== undefined && typeof updates.hasDemo !== 'boolean') {
          return res.status(400).json({
            error: 'El campo hasDemo debe ser booleano (true o false).',
          });
        }
        if (updates.hasOrder !== undefined && typeof updates.hasOrder !== 'boolean') {
          return res.status(400).json({
            error: 'El campo hasOrder debe ser booleano (true o false).',
          });
        }

        let nextHasDemo = currentHasDemo;
        let nextHasOrder = currentHasOrder;
        let targetCategory = current.category;
        const effectiveCallOutcomeForCategory = isVendedorTurn ? 'scheduled' : current.callOutcome;

        if (updates.hasDemo !== undefined || updates.hasOrder !== undefined) {
          nextHasDemo = typeof updates.hasDemo === 'boolean' ? updates.hasDemo : currentHasDemo;
          nextHasOrder = typeof updates.hasOrder === 'boolean' ? updates.hasOrder : currentHasOrder;
          targetCategory = deriveLeadCategoryFromFlags(
            effectiveCallOutcomeForCategory,
            nextHasDemo,
            nextHasOrder
          );
        } else if (updates.category !== undefined) {
          if (updates.category === 'none') {
            nextHasDemo = false;
            nextHasOrder = false;
            targetCategory = 'none';
          } else {
            nextHasDemo = updates.category === 'demo' || updates.category === 'ambas';
            nextHasOrder = updates.category === 'orden' || updates.category === 'ambas';
            targetCategory = deriveLeadCategoryFromFlags(
              effectiveCallOutcomeForCategory,
              nextHasDemo,
              nextHasOrder
            );
          }
        }

        const vendedorAcc = accounts.find((a) => a && a.id === session.userId) || null;
        const vendedorOwnLeaderId = vendedorAcc
          ? getEffectiveAccountLeaderId(vendedorAcc, accounts)
          : currentLeadLeaderId;

        const isOrderAlreadyLocked = Boolean(current.sellerLocked) && currentHasOrder;
        const isUncheckingOrder = currentHasOrder && !nextHasOrder;
        const isCheckingOrder = !currentHasOrder && nextHasOrder;
        const isRevertingToNone = targetCategory === 'none' && current.category !== 'none';
        const isEditingLockedOrderFields =
          isOrderAlreadyLocked &&
          !isUncheckingOrder &&
          (updates.orderAmount !== undefined ||
            typeof updates.notes === 'string' ||
            (updates.category !== undefined &&
              updates.category === current.category &&
              updates.hasDemo === undefined &&
              updates.hasOrder === undefined));

        // hasDemo can ALWAYS be toggled true/false freely WITHOUT password — even when hasOrder === true (sellerLocked === true).
        // Password (owning Propietario OR active AI Manager) is ONLY required for unchecking Orden, reverting to none, or editing a locked Orden's amount/notes.
        const requiresLeaderPassword =
          isUncheckingOrder || isRevertingToNone || isEditingLockedOrderFields;

        if (requiresLeaderPassword) {
          const candidateAdminPassword =
            typeof updates.adminPassword === 'string' ? updates.adminPassword : '';
          const leaderPasswordValid =
            candidateAdminPassword.length > 0 &&
            (await verifyLeaderOrAiManagerPassword(
              candidateAdminPassword,
              vendedorOwnLeaderId,
              accounts
            ));
          if (!leaderPasswordValid) {
            await recordSecurityAlert(
              {
                code: 'rbac_unauthorized_attempt',
                severity: 'high',
                category: 'access',
                title: isUncheckingOrder
                  ? 'Vendedor intentó desmarcar Orden sin contraseña de Distribuidor o AI Manager'
                  : isOrderAlreadyLocked
                    ? 'Vendedor intentó editar orden bloqueada sin contraseña de su Distribuidor'
                    : 'Vendedor intentó revertir estatus sin contraseña de su Distribuidor',
                description: `${session.displayName || session.user} intentó cambiar "${current.name}" (${current.claimCode}) de "${current.category}" a "${targetCategory}" sin autorización válida de su Distribuidor o del AI Manager.`,
                actorRole: 'vendedor',
                actorName: session.displayName || session.user,
                actorTag: session.tag || null,
                leaderAccountId: currentLeadLeaderId,
                leadId: current.id,
                leadName: current.name,
                claimCode: current.claimCode,
                phoneMasked: maskPhone(current.phone),
                referralCode: current.referralCode,
                ipMasked,
                metadata: {
                  reason: 'vendedor_locked_lead_attempt',
                  currentCategory: current.category,
                  requestedCategory: targetCategory,
                },
              },
              { store: USE_SUPABASE ? undefined : store }
            );
            return res.status(403).json({
              error: isUncheckingOrder
                ? 'Se requiere la contraseña del Distribuidor encargado o del AI Manager para desmarcar la Orden.'
                : isOrderAlreadyLocked
                  ? 'Esta orden está bloqueada pendiente de verificación. Se requiere la contraseña del Distribuidor encargado o del AI Manager para modificarla.'
                  : 'Se requiere la contraseña del Distribuidor encargado o del AI Manager para revertir el estatus del prospecto.',
              code: 'ADMIN_PASSWORD_REQUIRED',
            });
          }

          next.category = targetCategory;
          next.hasDemo = nextHasDemo;
          next.hasOrder = nextHasOrder;
          if (typeof updates.notes === 'string') {
            next.notes = updates.notes;
          }
          if (!nextHasOrder) {
            next.orderAmount = null;
            next.orderVerificationStatus = 'none';
            next.orderVerifiedAt = null;
            next.orderVerifiedBy = null;
            next.sellerLocked = false;
            next.sellerConfirmedAt = null;
            next.sellerConfirmedBy = null;
            if (targetCategory === 'none') {
              next.promoCodeInvalidated = false;
              next.promoCodeInvalidatedAt = null;
            } else {
              next.promoCodeInvalidated = true;
              next.promoCodeInvalidatedAt = current.promoCodeInvalidatedAt || nowIso;
            }
          } else {
            if (updates.orderAmount !== undefined) {
              const parsedAmount = Number(updates.orderAmount);
              if (Number.isFinite(parsedAmount) && parsedAmount > 0) {
                next.orderAmount = parsedAmount;
              }
            }
            next.promoCodeInvalidated = true;
            next.promoCodeInvalidatedAt = current.promoCodeInvalidatedAt || nowIso;
            next.sellerLocked = true;
            next.sellerConfirmedAt = nowIso;
            next.sellerConfirmedBy = session.user;
          }

          const vendFromState = formatLeadCategoryLabel(current.category);
          const vendToState = formatLeadCategoryLabel(next.category);
          postMutationActivity = {
            action: 'lead_status_reverted',
            category: 'status',
            ...vendActor,
            leaderAccountId: currentLeadLeaderId,
            summary: `${vendActor.actorName}${vendActor.actorTag ? ` (${vendActor.actorTag})` : ''} revirtió a "${next.name}" (${next.claimCode}) de ${vendFromState} a ${vendToState} con autorización.`,
            fromState: vendFromState,
            toState: vendToState,
            targetType: 'lead',
            targetId: next.id,
            targetLabel: `${next.name} (${next.claimCode})`,
            metadata: {
              fromCategory: current.category,
              toCategory: next.category,
              hasDemo: next.hasDemo,
              hasOrder: next.hasOrder,
              authorizedByAdminPassword: true,
              referralCode: next.referralCode ?? null,
              claimCode: next.claimCode,
            },
          };
          postMutationAlerts.push({
            alert: {
              code: 'admin_audit_event',
              severity: 'medium',
              category: 'audit',
              title: 'Retroceso de estatus autorizado en vista de vendedor',
              description: `${session.displayName || session.user} revirtió "${next.name}" (${next.claimCode}) de ${current.category} a ${next.category} mediante clave autorizada.`,
              actorRole: 'vendedor',
              actorName: session.displayName || session.user,
              actorTag: session.tag || null,
              leaderAccountId: currentLeadLeaderId,
              leadId: next.id,
              leadName: next.name,
              claimCode: next.claimCode,
              phoneMasked: maskPhone(next.phone),
              referralCode: next.referralCode,
              ipMasked,
              metadata: {
                action: 'vendedor_downgrade_authorized',
                previousCategory: current.category,
                nextCategory: next.category,
              },
            },
          });
        } else if (isCheckingOrder) {
          if (updates.confirmLock === false) {
            return res.status(400).json({
              error: 'Debes confirmar el avance del estatus del prospecto.',
            });
          }

          const rawSubmittedOrderAmount =
            updates.orderAmount !== undefined && updates.orderAmount !== null && updates.orderAmount !== ''
              ? Number(updates.orderAmount)
              : null;

          if (updates.hasOrder === true) {
            const candidateAmt =
              rawSubmittedOrderAmount !== null
                ? rawSubmittedOrderAmount
                : current.orderAmount != null
                  ? Number(current.orderAmount)
                  : null;
            if (candidateAmt === null || !Number.isFinite(candidateAmt) || candidateAmt <= 0) {
              return res.status(400).json({
                error: 'Debes ingresar un monto de orden válido mayor a 0.',
              });
            }
          } else if (
            updates.orderAmount !== undefined &&
            updates.orderAmount !== null &&
            updates.orderAmount !== '' &&
            (!Number.isFinite(rawSubmittedOrderAmount) || rawSubmittedOrderAmount <= 0)
          ) {
            return res.status(400).json({
              error: 'Debes ingresar un monto de orden válido mayor a 0.',
            });
          }

          const parsedAmount =
            rawSubmittedOrderAmount !== null &&
            Number.isFinite(rawSubmittedOrderAmount) &&
            rawSubmittedOrderAmount > 0
              ? rawSubmittedOrderAmount
              : current.orderAmount != null && Number(current.orderAmount) > 0
                ? Number(current.orderAmount)
                : store.settings.defaultTicketAmount;

          next.orderAmount = parsedAmount;
          next.hasOrder = true;
          next.hasDemo = nextHasDemo;
          next.category = targetCategory;
          next.orderVerificationStatus = 'pending';
          next.orderVerifiedAt = null;
          next.orderVerifiedBy = null;
          next.sellerLocked = true;
          next.sellerConfirmedAt = nowIso;
          next.sellerConfirmedBy = session.user;
          if (typeof updates.notes === 'string') {
            next.notes = updates.notes;
          }
          next.promoCodeInvalidated = true;
          next.promoCodeInvalidatedAt = current.promoCodeInvalidatedAt || nowIso;

          const vendFromState = formatLeadCategoryLabel(current.category);
          const vendToState = formatLeadCategoryLabel(next.category);
          postMutationActivity = {
            action: 'lead_status_advanced',
            category: 'status',
            ...vendActor,
            leaderAccountId: currentLeadLeaderId,
            summary: `${vendActor.actorName}${vendActor.actorTag ? ` (${vendActor.actorTag})` : ''} avanzó a "${next.name}" (${next.claimCode}) de ${vendFromState} a ${vendToState}${next.orderAmount != null ? ` por $${next.orderAmount}` : ''}.`,
            fromState: vendFromState,
            toState: vendToState,
            targetType: 'lead',
            targetId: next.id,
            targetLabel: `${next.name} (${next.claimCode})`,
            metadata: {
              fromCategory: current.category,
              toCategory: next.category,
              hasDemo: next.hasDemo,
              hasOrder: next.hasOrder,
              orderAmount: next.orderAmount ?? null,
              orderVerificationStatus: next.orderVerificationStatus,
              referralCode: next.referralCode ?? null,
              claimCode: next.claimCode,
            },
          };

          // Fraud Rule: vendedor_fast_close (< 10 min after scheduledAt or createdAt)
          const refTimestampStr = current.scheduledAt || current.createdAt;
          const refMs = refTimestampStr ? Date.parse(refTimestampStr) : NaN;
          if (Number.isFinite(refMs)) {
            const elapsedMs = nowMs - refMs;
            if (elapsedMs < 10 * 60 * 1000) {
              const elapsedSecs = Math.max(0, Math.round(elapsedMs / 1000));
              postMutationAlerts.push({
                alert: {
                  code: 'vendedor_fast_close',
                  severity: 'critical',
                  category: 'vendedor',
                  title: `Cierre sospechosamente rápido de ${targetCategory.toUpperCase()} (< 10 min)`,
                  description: `${session.displayName || session.user} (${session.tag || 'sin tag'}) confirmó "${targetCategory}" para "${next.name}" (${next.claimCode}) apenas ${elapsedSecs}s después de ser agendado.`,
                  actorRole: 'vendedor',
                  actorName: session.displayName || session.user,
                  actorTag: session.tag || null,
                  leaderAccountId: currentLeadLeaderId,
                  leadId: next.id,
                  leadName: next.name,
                  claimCode: next.claimCode,
                  phoneMasked: maskPhone(next.phone),
                  referralCode: next.referralCode,
                  ipMasked,
                  metadata: {
                    category: next.category,
                    elapsedSeconds: elapsedSecs,
                    orderAmount: next.orderAmount ?? null,
                  },
                },
              });
            }
          }

          // Fraud Rule: vendedor_order_burst
          const isLowOrderAmount =
            rawSubmittedOrderAmount !== null &&
            Number.isFinite(rawSubmittedOrderAmount) &&
            rawSubmittedOrderAmount < 100;
          const sellerEntries = recordSlidingWindowEntry(
            vendedorActivityTracker,
            session.userId,
            { ts: nowMs, category: next.category, leadId: next.id },
            15 * 60 * 1000,
            nowMs
          );
          const ordersIn15m = sellerEntries.filter(
            (e) => e.category === 'orden' || e.category === 'ambas'
          ).length;
          const classificationsIn15m = sellerEntries.length;
          if (isLowOrderAmount || ordersIn15m >= 2 || classificationsIn15m >= 3) {
            const reasonParts = [];
            if (isLowOrderAmount) {
              reasonParts.push(`monto de orden inusualmente bajo ($${rawSubmittedOrderAmount})`);
            }
            if (ordersIn15m >= 2) {
              reasonParts.push(`${ordersIn15m} órdenes cerradas en 15 min`);
            }
            if (classificationsIn15m >= 3) {
              reasonParts.push(`${classificationsIn15m} clasificaciones confirmadas en 15 min`);
            }
            postMutationAlerts.push({
              alert: {
                code: 'vendedor_order_burst',
                severity: 'high',
                category: 'vendedor',
                title: isLowOrderAmount
                  ? 'Orden con monto sospechosamente bajo (< $100)'
                  : 'Ráfaga anómala de cierres de vendedor (15 min)',
                description: `${session.displayName || session.user} (${session.tag || 'sin tag'}) activó alerta en "${next.name}" (${next.claimCode}): ${reasonParts.join('; ')}.`,
                actorRole: 'vendedor',
                actorName: session.displayName || session.user,
                actorTag: session.tag || null,
                leaderAccountId: currentLeadLeaderId,
                leadId: next.id,
                leadName: next.name,
                claimCode: next.claimCode,
                phoneMasked: maskPhone(next.phone),
                referralCode: next.referralCode,
                ipMasked,
                metadata: {
                  category: next.category,
                  ordersIn15m,
                  classificationsIn15m,
                  submittedOrderAmount: rawSubmittedOrderAmount,
                  lowAmountFlag: isLowOrderAmount,
                },
              },
            });
          }
        } else if (nextHasDemo !== currentHasDemo || targetCategory !== current.category) {
          // Independent Demo checkbox toggle (freely allowed true OR false WITHOUT password, even if hasOrder === true / sellerLocked === true)
          if (updates.confirmLock === false && nextHasDemo && !currentHasDemo) {
            return res.status(400).json({
              error: 'Debes confirmar el avance del estatus del prospecto.',
            });
          }
          next.hasDemo = nextHasDemo;
          next.hasOrder = currentHasOrder;
          next.category = targetCategory;
          next.promoCodeInvalidated = true;
          next.promoCodeInvalidatedAt = current.promoCodeInvalidatedAt || nowIso;
          if (!currentHasOrder) {
            next.orderAmount = null;
            next.orderVerificationStatus = 'none';
            next.orderVerifiedAt = null;
            next.orderVerifiedBy = null;
            next.sellerLocked = false;
            next.sellerConfirmedAt = null;
            next.sellerConfirmedBy = null;
          }
          if (typeof updates.notes === 'string' && !isOrderAlreadyLocked) {
            next.notes = updates.notes;
          }

          const vendFromState = formatLeadCategoryLabel(current.category);
          const vendToState = formatLeadCategoryLabel(next.category);
          const isDemoChecked = nextHasDemo && !currentHasDemo;
          postMutationActivity = {
            action: isDemoChecked ? 'lead_status_advanced' : 'lead_status_reverted',
            category: 'status',
            ...vendActor,
            leaderAccountId: currentLeadLeaderId,
            summary: isDemoChecked
              ? `${vendActor.actorName}${vendActor.actorTag ? ` (${vendActor.actorTag})` : ''} avanzó a "${next.name}" (${next.claimCode}) de ${vendFromState} a ${vendToState}.`
              : `${vendActor.actorName}${vendActor.actorTag ? ` (${vendActor.actorTag})` : ''} desmarcó Demo en "${next.name}" (${next.claimCode}): ${vendFromState} -> ${vendToState}.`,
            fromState: vendFromState,
            toState: vendToState,
            targetType: 'lead',
            targetId: next.id,
            targetLabel: `${next.name} (${next.claimCode})`,
            metadata: {
              fromCategory: current.category,
              toCategory: next.category,
              hasDemo: next.hasDemo,
              hasOrder: next.hasOrder,
              orderAmount: next.orderAmount ?? null,
              referralCode: next.referralCode ?? null,
              claimCode: next.claimCode,
            },
          };

          if (isDemoChecked) {
            const refTimestampStr = current.scheduledAt || current.createdAt;
            const refMs = refTimestampStr ? Date.parse(refTimestampStr) : NaN;
            if (Number.isFinite(refMs)) {
              const elapsedMs = nowMs - refMs;
              if (elapsedMs < 10 * 60 * 1000) {
                const elapsedSecs = Math.max(0, Math.round(elapsedMs / 1000));
                postMutationAlerts.push({
                  alert: {
                    code: 'vendedor_fast_close',
                    severity: 'critical',
                    category: 'vendedor',
                    title: `Cierre sospechosamente rápido de ${targetCategory.toUpperCase()} (< 10 min)`,
                    description: `${session.displayName || session.user} (${session.tag || 'sin tag'}) confirmó "${targetCategory}" para "${next.name}" (${next.claimCode}) apenas ${elapsedSecs}s después de ser agendado.`,
                    actorRole: 'vendedor',
                    actorName: session.displayName || session.user,
                    actorTag: session.tag || null,
                    leaderAccountId: currentLeadLeaderId,
                    leadId: next.id,
                    leadName: next.name,
                    claimCode: next.claimCode,
                    phoneMasked: maskPhone(next.phone),
                    referralCode: next.referralCode,
                    ipMasked,
                    metadata: {
                      category: next.category,
                      elapsedSeconds: elapsedSecs,
                      orderAmount: next.orderAmount ?? null,
                    },
                  },
                });
              }
            }

            const sellerEntries = recordSlidingWindowEntry(
              vendedorActivityTracker,
              session.userId,
              { ts: nowMs, category: next.category, leadId: next.id },
              15 * 60 * 1000,
              nowMs
            );
            const ordersIn15m = sellerEntries.filter(
              (e) => e.category === 'orden' || e.category === 'ambas'
            ).length;
            const classificationsIn15m = sellerEntries.length;
            if (ordersIn15m >= 2 || classificationsIn15m >= 3) {
              const reasonParts = [];
              if (ordersIn15m >= 2) {
                reasonParts.push(`${ordersIn15m} órdenes cerradas en 15 min`);
              }
              if (classificationsIn15m >= 3) {
                reasonParts.push(`${classificationsIn15m} clasificaciones confirmadas en 15 min`);
              }
              postMutationAlerts.push({
                alert: {
                  code: 'vendedor_order_burst',
                  severity: 'high',
                  category: 'vendedor',
                  title: 'Ráfaga anómala de cierres de vendedor (15 min)',
                  description: `${session.displayName || session.user} (${session.tag || 'sin tag'}) activó alerta en "${next.name}" (${next.claimCode}): ${reasonParts.join('; ')}.`,
                  actorRole: 'vendedor',
                  actorName: session.displayName || session.user,
                  actorTag: session.tag || null,
                  leaderAccountId: currentLeadLeaderId,
                  leadId: next.id,
                  leadName: next.name,
                  claimCode: next.claimCode,
                  phoneMasked: maskPhone(next.phone),
                  referralCode: next.referralCode,
                  ipMasked,
                  metadata: {
                    category: next.category,
                    ordersIn15m,
                    classificationsIn15m,
                    submittedOrderAmount: null,
                    lowAmountFlag: false,
                  },
                },
              });
            }
          }
        } else {
          // No status change and not order-locked: allow editing notes cleanly
          if (typeof updates.notes === 'string') {
            next.notes = updates.notes;
          }
          postMutationActivity = {
            action: 'lead_updated',
            category: 'leads',
            ...vendActor,
            leaderAccountId: currentLeadLeaderId,
            summary: `${vendActor.actorName}${vendActor.actorTag ? ` (${vendActor.actorTag})` : ''} actualizó notas de "${next.name}" (${next.claimCode}).`,
            fromState: formatLeadCategoryLabel(current.category),
            toState: formatLeadCategoryLabel(next.category),
            targetType: 'lead',
            targetId: next.id,
            targetLabel: `${next.name} (${next.claimCode})`,
            metadata: {
              category: next.category,
              orderAmount: next.orderAmount ?? null,
              referralCode: next.referralCode ?? null,
              claimCode: next.claimCode,
            },
          };
        }
        }
      } else if (isElevatedAdminRole(role)) {
        const isAiManager = role === 'ai_manager';
        if (!isAiManager && currentLeadLeaderId && currentLeadLeaderId !== session.userId) {
          await recordSecurityAlert(
            {
              code: 'rbac_unauthorized_attempt',
              severity: 'critical',
              category: 'access',
              title: 'Distribuidor intentó modificar prospecto de otro Distribuidor',
              description: `${session.displayName || session.user} intentó modificar "${current.name}" (${current.claimCode}) perteneciente a otro Distribuidor.`,
              actorRole: 'admin',
              actorName: session.displayName || session.user,
              actorTag: session.tag || null,
              leaderAccountId: session.userId || null,
              leadId: current.id,
              leadName: current.name,
              claimCode: current.claimCode,
              ipMasked,
              metadata: {
                reason: 'cross_leader_lead_edit',
                targetLeadLeaderId: currentLeadLeaderId,
              },
            },
            { store: USE_SUPABASE ? undefined : store }
          );
          return res.status(403).json({
            error: 'Acceso denegado. Este prospecto pertenece a otro Distribuidor.',
          });
        }
        if (updates.hasDemo !== undefined && typeof updates.hasDemo !== 'boolean') {
          return res.status(400).json({
            error: 'El campo hasDemo debe ser booleano (true o false).',
          });
        }
        if (updates.hasOrder !== undefined && typeof updates.hasOrder !== 'boolean') {
          return res.status(400).json({
            error: 'El campo hasOrder debe ser booleano (true o false).',
          });
        }

        const currentCategory = current.category;
        const currentHasDemo = Boolean(
          current.hasDemo || currentCategory === 'demo' || currentCategory === 'ambas'
        );
        const currentHasOrder = Boolean(
          current.hasOrder || currentCategory === 'orden' || currentCategory === 'ambas'
        );
        const currentInvalidated = Boolean(current.promoCodeInvalidated);
        const currentLocked = Boolean(current.sellerLocked);

        const hasFlagUpdate = updates.hasDemo !== undefined || updates.hasOrder !== undefined;
        const hasCategoryUpdate =
          typeof updates.category === 'string' && VALID_CATEGORIES.has(updates.category);
        const explicitUninvalidate = updates.promoCodeInvalidated === false;
        const explicitUnlock = updates.sellerLocked === false;
        const explicitCalledFalse = updates.called === false || updates.callOutcome === 'pending';
        const isNotScheduledRevert = updates.callOutcome === 'not_scheduled';

        const projectedCallOutcome =
          typeof updates.callOutcome === 'string' && VALID_CALL_OUTCOMES.has(updates.callOutcome)
            ? updates.callOutcome
            : typeof updates.called === 'boolean'
              ? updates.called
                ? current.callOutcome === 'pending'
                  ? 'scheduled'
                  : current.callOutcome
                : 'pending'
              : current.callOutcome;

        let targetHasDemo = currentHasDemo;
        let targetHasOrder = currentHasOrder;
        if (projectedCallOutcome !== 'scheduled') {
          targetHasDemo = false;
          targetHasOrder = false;
        } else if (hasFlagUpdate) {
          targetHasDemo = typeof updates.hasDemo === 'boolean' ? updates.hasDemo : currentHasDemo;
          targetHasOrder = typeof updates.hasOrder === 'boolean' ? updates.hasOrder : currentHasOrder;
        } else if (hasCategoryUpdate) {
          targetHasDemo = updates.category === 'demo' || updates.category === 'ambas';
          targetHasOrder = updates.category === 'orden' || updates.category === 'ambas';
        } else if (explicitUninvalidate || (!isAiManager && explicitUnlock)) {
          targetHasDemo = false;
          targetHasOrder = false;
        }

        const isUncheckingOrder = currentHasOrder && !targetHasOrder;
        const isRevertingOrderAmount =
          currentHasOrder &&
          targetHasOrder &&
          updates.orderAmount !== undefined &&
          (updates.orderAmount === null ||
            Number(updates.orderAmount) < Number(current.orderAmount || 0));
        const isClearingProtection =
          (currentCategory !== 'none' || currentInvalidated || currentLocked) &&
          (explicitUninvalidate ||
            explicitUnlock ||
            explicitCalledFalse ||
            updates.category === 'none');
        const requiresAdminPassword =
          !isAiManager &&
          (isUncheckingOrder || isRevertingOrderAmount || isClearingProtection);

        if (requiresAdminPassword) {
          const candidatePassword =
            typeof updates.adminPassword === 'string' ? updates.adminPassword : '';
          const targetLeaderId = currentLeadLeaderId || session.userId;
          const passwordOk =
            candidatePassword.length > 0 &&
            (await verifyLeaderOrAiManagerPassword(candidatePassword, targetLeaderId, accounts));
          if (!passwordOk) {
            return res.status(403).json({
              error: isUncheckingOrder
                ? 'Se requiere la contraseña del Distribuidor encargado o del AI Manager para desmarcar la Orden.'
                : 'Se requiere la contraseña del Distribuidor encargado o del AI Manager para revertir o desbloquear este prospecto.',
              code: 'ADMIN_PASSWORD_REQUIRED',
            });
          }
        }

        if (typeof updates.name === 'string' && updates.name.trim()) {
          next.name = updates.name.trim();
        }
        if (typeof updates.phone === 'string' && updates.phone.trim()) {
          const nextPhoneTrimmed = updates.phone.trim();
          const nextPhoneKey = normalizePhoneKey(nextPhoneTrimmed);
          if (nextPhoneKey.length < 7) {
            return res.status(400).json({ error: 'Ingresa un número de teléfono válido.' });
          }
          const phoneOwner = (store.leads || []).find((item) => {
            if (item.id === id) return false;
            if (normalizePhoneKey(item.phone) !== nextPhoneKey) return false;
            if (!currentLeadLeaderId) return true;
            return getEffectiveLeadLeaderId(item, accounts, store.referrers || []) === currentLeadLeaderId;
          });
          if (phoneOwner) {
            await recordSecurityAlert(
              {
                code: 'duplicate_phone_attempt',
                severity: 'high',
                category: 'qr_abuse',
                title: 'Intento bloqueado de asignar teléfono duplicado al editar prospecto',
                description: `${session.displayName || session.user} intentó cambiar el teléfono de "${current.name}" (${current.claimCode}) al número ${maskPhone(nextPhoneTrimmed) || '***'}, que ya pertenece a "${phoneOwner.name}" (${phoneOwner.claimCode}).`,
                actorRole: 'admin',
                actorName: session.displayName || session.user,
                actorTag: session.tag || null,
                leadId: current.id,
                leadName: current.name,
                claimCode: current.claimCode,
                phoneMasked: maskPhone(nextPhoneTrimmed),
                referralCode: current.referralCode,
                ipMasked,
                metadata: {
                  existingLeadId: phoneOwner.id,
                  existingLeadName: phoneOwner.name,
                  existingClaimCode: phoneOwner.claimCode,
                  attemptedOnLeadId: current.id,
                  phoneKeyHash: hashPhoneKey(nextPhoneKey),
                },
              },
              { store: USE_SUPABASE ? undefined : store }
            );
            return res.status(409).json({
              error: 'Este número de teléfono ya está registrado. Solo se permite un registro por número.',
              code: 'DUPLICATE_PHONE',
            });
          }
          next.phone = nextPhoneTrimmed;
        }
        if (typeof updates.address === 'string') {
          next.address = updates.address.trim();
        }
        if (typeof updates.notes === 'string') {
          next.notes = updates.notes;
        }
        if (updates.priorityLevel !== undefined) {
          if (updates.priorityLevel === null || updates.priorityLevel === '') {
            applyLeadMetaToQualification(next, { priorityLevel: null });
          } else {
            const parsedPrio = sanitizePriorityLevel(updates.priorityLevel);
            if (parsedPrio !== 1 && parsedPrio !== 2) {
              return res.status(400).json({
                error: 'El Nivel de prioridad debe ser 1 o 2.',
              });
            }
            const effectiveTargetHasDemo =
              targetHasDemo ||
              (isAiManager &&
                (updates.hasDemo === true ||
                  (!hasFlagUpdate && (updates.category === 'demo' || updates.category === 'ambas'))));
            const effectiveTargetHasOrder =
              targetHasOrder ||
              (isAiManager &&
                (updates.hasOrder === true ||
                  (!hasFlagUpdate && (updates.category === 'orden' || updates.category === 'ambas'))));
            if (effectiveTargetHasDemo || effectiveTargetHasOrder) {
              return res.status(400).json({
                error:
                  'No se puede asignar Nivel de prioridad a un prospecto que ya tiene Demo u Orden.',
                code: 'PRIORITY_NOT_ALLOWED_FOR_DEMO_OR_ORDER',
              });
            }
            applyLeadMetaToQualification(next, { priorityLevel: parsedPrio });
          }
        }
        if (updates.telemarketingNote !== undefined) {
          if (updates.telemarketingNote === null) {
            applyLeadMetaToQualification(next, {
              telemarketingNote: null,
              telemarketingNoteBy: null,
              telemarketingNoteAt: null,
            });
          } else if (typeof updates.telemarketingNote === 'string') {
            const trimmedTeleNote = updates.telemarketingNote.trim().slice(0, 800);
            if (trimmedTeleNote) {
              applyLeadMetaToQualification(next, {
                telemarketingNote: trimmedTeleNote,
                telemarketingNoteBy:
                  session.displayName || session.user || getRoleDisplayLabelEs(session.role),
                telemarketingNoteAt: nowIso,
              });
            } else {
              applyLeadMetaToQualification(next, {
                telemarketingNote: null,
                telemarketingNoteBy: null,
                telemarketingNoteAt: null,
              });
            }
          } else {
            return res.status(400).json({
              error: 'La nota de Telemarketing debe ser un texto válido.',
            });
          }
        }
        if (updates.telemarketingRating !== undefined) {
          const parsedAdminRating = parseStrictTelemarketingRating(updates.telemarketingRating);
          if (!parsedAdminRating.ok) {
            return res.status(400).json({
              error:
                'La calificación de Telemarketing debe ser un número entero del 1 al 5 o null.',
            });
          }
          if (parsedAdminRating.value !== null) {
            applyLeadMetaToQualification(next, {
              telemarketingRating: parsedAdminRating.value,
              telemarketingRatedBy:
                session.displayName || session.user || getRoleDisplayLabelEs(session.role),
              telemarketingRatedAt: nowIso,
            });
          } else {
            applyLeadMetaToQualification(next, {
              telemarketingRating: null,
              telemarketingRatedBy: null,
              telemarketingRatedAt: null,
            });
          }
        }
        if (
          updates.whoCooks !== undefined ||
          updates.householdWorkStatus !== undefined ||
          updates.waterSource !== undefined
        ) {
          const nextQualPatch = {};
          if (updates.whoCooks !== undefined) {
            const parsed = parseStrictQualificationEnum(updates.whoCooks, VALID_HOUSEHOLD_ROLES);
            if (!parsed.ok) {
              return res.status(400).json({ error: 'Valor inválido para quién cocina.' });
            }
            nextQualPatch.whoCooks = parsed.value;
          }
          if (updates.householdWorkStatus !== undefined) {
            const parsed = parseStrictQualificationEnum(
              updates.householdWorkStatus,
              VALID_HOUSEHOLD_WORK_STATUSES
            );
            if (!parsed.ok) {
              return res.status(400).json({
                error: 'Valor inválido para situación laboral en el hogar.',
              });
            }
            nextQualPatch.householdWorkStatus = parsed.value;
          }
          if (updates.waterSource !== undefined) {
            const parsed = parseStrictQualificationEnum(updates.waterSource, VALID_WATER_SOURCES);
            if (!parsed.ok) {
              return res.status(400).json({
                error: 'Valor inválido para fuente de agua en el hogar.',
              });
            }
            nextQualPatch.waterSource = parsed.value;
          }
          const baseQual =
            next.qualification &&
            typeof next.qualification === 'object' &&
            !Array.isArray(next.qualification)
              ? { ...next.qualification }
              : {};
          next.qualification = { ...baseQual, ...nextQualPatch };
        }
        if (typeof updates.claimCode === 'string' && updates.claimCode.trim()) {
          next.claimCode = updates.claimCode.trim();
        }
        if (isAiManager) {
          const allReferrers = Array.isArray(store.referrers)
            ? store.referrers.map(normalizeReferrerRecord).filter(Boolean)
            : [];
          if (updates.referrerId !== undefined) {
            if (updates.referrerId === null || String(updates.referrerId).trim() === '') {
              next.referrerId = null;
              next.referrerName = null;
              if (updates.referralCode === undefined) {
                next.referralCode = null;
              }
            } else {
              const cleanRefId = String(updates.referrerId).trim();
              const matchedRef = allReferrers.find((r) => r.id === cleanRefId) || null;
              next.referrerId = matchedRef ? matchedRef.id : cleanRefId;
              next.referrerName = matchedRef ? matchedRef.name : next.referrerName ?? null;
              if (matchedRef && updates.referralCode === undefined) {
                next.referralCode = matchedRef.code;
              }
            }
          }
          if (updates.referralCode !== undefined) {
            if (updates.referralCode === null || String(updates.referralCode).trim() === '') {
              next.referralCode = null;
              if (updates.referrerId === undefined) {
                next.referrerId = null;
                next.referrerName = null;
              }
            } else {
              const normRef =
                normalizeReferralCode(updates.referralCode) ||
                String(updates.referralCode).trim().toUpperCase().slice(0, 32);
              next.referralCode = normRef;
              if (updates.referrerId === undefined) {
                const matchedRef = allReferrers.find((r) => r.code === normRef) || null;
                next.referrerId = matchedRef ? matchedRef.id : null;
                next.referrerName = matchedRef ? matchedRef.name : null;
              }
            }
          }
        }

        if (updates.appointmentDate !== undefined) {
          if (updates.appointmentDate === null || updates.appointmentDate === '') {
            next.appointmentDate = null;
          } else if (isValidAppointmentDate(updates.appointmentDate)) {
            next.appointmentDate = String(updates.appointmentDate).trim();
          } else {
            return res.status(400).json({ error: 'Formato de fecha de cita inválido (usa YYYY-MM-DD).' });
          }
        }
        if (updates.appointmentSlot !== undefined) {
          if (updates.appointmentSlot === null || updates.appointmentSlot === '') {
            next.appointmentSlot = null;
          } else if (VALID_TIME_SLOTS.has(String(updates.appointmentSlot).trim().toLowerCase())) {
            next.appointmentSlot = String(updates.appointmentSlot).trim().toLowerCase();
          } else {
            return res.status(400).json({ error: 'Franja horaria inválida (usa manana, tarde o noche).' });
          }
        }
        if (updates.appointmentTime !== undefined) {
          if (updates.appointmentTime === null || updates.appointmentTime === '') {
            applyAppointmentMetaToLead(next, { appointmentTime: null });
          } else {
            const cleanTime = sanitizeAppointmentTime(updates.appointmentTime);
            if (!cleanTime) {
              return res.status(400).json({
                error: 'Formato de hora inválido. Usa HH:MM en formato de 24 horas (ej. 14:30).',
              });
            }
            applyAppointmentMetaToLead(next, { appointmentTime: cleanTime });
          }
        }
        if (updates.leadSourceType !== undefined || updates.eventId !== undefined) {
          const cleanEvtId =
            typeof updates.eventId === 'string' && updates.eventId.trim() ? updates.eventId.trim() : null;
          if (updates.leadSourceType === 'general' || (!cleanEvtId && updates.eventId !== undefined)) {
            next.leadSourceType = 'general';
            next.eventId = null;
            next.eventName = null;
          } else if (cleanEvtId) {
            const allEvents = Array.isArray(store.events)
              ? store.events.map(normalizeEventRecord).filter(Boolean)
              : [];
            const matchedEvent = allEvents.find((ev) => ev.id === cleanEvtId) || null;
            if (!matchedEvent) {
              return res.status(400).json({ error: 'El evento seleccionado no existe.' });
            }
            if (!isAiManager) {
              const evLeader = getEffectiveEventLeaderId(matchedEvent, accounts);
              if (evLeader && evLeader !== session.userId) {
                return res.status(403).json({ error: 'El evento seleccionado pertenece a otro Distribuidor.' });
              }
            }
            next.leadSourceType = 'event';
            next.eventId = matchedEvent.id;
            next.eventName = matchedEvent.name;
          }
        }

        let recordedAdminReposoReason = '';
        let recordedAdminNotInterestedReason = '';
        if (typeof updates.callOutcome === 'string' && VALID_CALL_OUTCOMES.has(updates.callOutcome)) {
          next.callOutcome = updates.callOutcome;
          if (updates.callOutcome === 'pending') {
            next.called = false;
            next.calledAt = null;
            next.calledBy = null;
            next.scheduledAt = null;
            next.appointmentDate = null;
            next.appointmentSlot = null;
            applyAppointmentMetaToLead(next, { appointmentTime: null, scheduledInHot: false });
            if (current.callOutcome === 'not_interested' || current.notInterestedReason || current.notInterestedAt || current.notInterestedBy) {
              applyLeadMetaToQualification(next, {
                notInterestedReason: null,
                notInterestedAt: null,
                notInterestedBy: null,
              });
            }
            next.category = 'none';
            next.orderAmount = null;
            next.hasDemo = false;
            next.hasOrder = false;
            next.orderVerificationStatus = 'none';
            next.orderVerifiedAt = null;
            next.orderVerifiedBy = null;
            next.promoCodeInvalidated = false;
            next.promoCodeInvalidatedAt = null;
            next.sellerLocked = false;
            next.sellerConfirmedAt = null;
            next.sellerConfirmedBy = null;
          } else if (updates.callOutcome === 'scheduled') {
            next.called = true;
            next.calledAt = updates.calledAt || current.calledAt || nowIso;
            next.calledBy = current.calledBy || session.user;
            next.scheduledAt = updates.scheduledAt || current.scheduledAt || nowIso;
            if (current.callOutcome === 'not_interested' || current.notInterestedReason || current.notInterestedAt || current.notInterestedBy) {
              applyLeadMetaToQualification(next, {
                notInterestedReason: null,
                notInterestedAt: null,
                notInterestedBy: null,
              });
            }
            if (!hasFlagUpdate && !hasCategoryUpdate && next.category === 'none') {
              next.category = deriveLeadCategoryFromFlags('scheduled', next.hasDemo, next.hasOrder);
              next.promoCodeInvalidated = true;
              next.promoCodeInvalidatedAt = current.promoCodeInvalidatedAt || nowIso;
            }
          } else if (updates.callOutcome === 'not_scheduled') {
            next.called = true;
            next.calledAt = updates.calledAt || current.calledAt || nowIso;
            next.calledBy = current.calledBy || session.user;
            next.scheduledAt = null;
            next.appointmentDate = null;
            next.appointmentSlot = null;
            applyAppointmentMetaToLead(next, { appointmentTime: null, scheduledInHot: false });
            if (current.callOutcome === 'not_interested' || current.notInterestedReason || current.notInterestedAt || current.notInterestedBy) {
              applyLeadMetaToQualification(next, {
                notInterestedReason: null,
                notInterestedAt: null,
                notInterestedBy: null,
              });
            }
            next.category = 'none';
            next.orderAmount = null;
            next.hasDemo = false;
            next.hasOrder = false;
            next.orderVerificationStatus = 'none';
            next.orderVerifiedAt = null;
            next.orderVerifiedBy = null;
            next.promoCodeInvalidated = false;
            next.promoCodeInvalidatedAt = null;
            next.sellerLocked = false;
            next.sellerConfirmedAt = null;
            next.sellerConfirmedBy = null;
            if (typeof updates.reposoReason === 'string' && updates.reposoReason.trim()) {
              const adminActorName =
                session.displayName || session.user || (isAiManager ? 'AI Manager' : 'Distribuidor');
              recordedAdminReposoReason = applyReposoReasonToLead(
                next,
                current,
                updates.reposoReason,
                adminActorName,
                nowIso
              );
            }
          } else if (updates.callOutcome === 'not_interested') {
            let cleanReason = '';
            if (updates.notInterestedReason !== undefined) {
              const rawAdminReason =
                typeof updates.notInterestedReason === 'string'
                  ? updates.notInterestedReason.trim()
                  : '';
              if (rawAdminReason.length < 3) {
                return res.status(400).json({
                  code: 'NOT_INTERESTED_REASON_REQUIRED',
                  error:
                    'Debes indicar el motivo por el cual el cliente no está interesado (mínimo 3 caracteres).',
                });
              }
              cleanReason = rawAdminReason.slice(0, 500);
            } else {
              cleanReason = current.notInterestedReason || 'Marcado como no interesado';
            }
            const adminActorName = (
              session.displayName ||
              session.user ||
              (isAiManager ? 'AI Manager' : getRoleDisplayLabelEs(session.role))
            ).slice(0, 120);
            next.called = true;
            next.calledAt = updates.calledAt || current.calledAt || nowIso;
            next.calledBy = current.calledBy || session.user;
            next.scheduledAt = null;
            next.appointmentDate = null;
            next.appointmentSlot = null;
            applyAppointmentMetaToLead(next, { appointmentTime: null, scheduledInHot: false });
            next.category = 'none';
            next.orderAmount = null;
            next.hasDemo = false;
            next.hasOrder = false;
            next.orderVerificationStatus = 'none';
            next.orderVerifiedAt = null;
            next.orderVerifiedBy = null;
            next.promoCodeInvalidated = false;
            next.promoCodeInvalidatedAt = null;
            next.sellerLocked = false;
            next.sellerConfirmedAt = null;
            next.sellerConfirmedBy = null;
            applyLeadMetaToQualification(next, {
              notInterestedReason: cleanReason,
              notInterestedAt: nowIso,
              notInterestedBy: adminActorName,
            });
            recordedAdminNotInterestedReason = cleanReason;
          }
        } else if (typeof updates.called === 'boolean') {
          next.called = updates.called;
          next.calledAt = updates.called ? updates.calledAt || nowIso : null;
          if (updates.called) {
            if (next.callOutcome === 'pending') {
              next.callOutcome = 'scheduled';
              next.scheduledAt = next.calledAt;
              next.calledBy = current.calledBy || session.user;
              if (!hasFlagUpdate && !hasCategoryUpdate && next.category === 'none') {
                next.category = deriveLeadCategoryFromFlags('scheduled', next.hasDemo, next.hasOrder);
                next.promoCodeInvalidated = true;
                next.promoCodeInvalidatedAt = current.promoCodeInvalidatedAt || nowIso;
              }
            }
          } else {
            next.callOutcome = 'pending';
            next.calledBy = null;
            next.scheduledAt = null;
            next.appointmentDate = null;
            next.appointmentSlot = null;
            applyAppointmentMetaToLead(next, { appointmentTime: null, scheduledInHot: false });
            if (current.callOutcome === 'not_interested' || current.notInterestedReason || current.notInterestedAt || current.notInterestedBy) {
              applyLeadMetaToQualification(next, {
                notInterestedReason: null,
                notInterestedAt: null,
                notInterestedBy: null,
              });
            }
            next.category = 'none';
            next.orderAmount = null;
            next.hasDemo = false;
            next.hasOrder = false;
            next.orderVerificationStatus = 'none';
            next.orderVerifiedAt = null;
            next.orderVerifiedBy = null;
            next.promoCodeInvalidated = false;
            next.promoCodeInvalidatedAt = null;
            next.sellerLocked = false;
            next.sellerConfirmedAt = null;
            next.sellerConfirmedBy = null;
          }
        }

        if (isAiManager && updates.sellerLocked === false && updates.category === undefined && !hasFlagUpdate && updates.promoCodeInvalidated === undefined) {
          next.sellerLocked = false;
          next.sellerConfirmedAt = null;
          next.sellerConfirmedBy = null;
        } else if (
          updates.promoCodeInvalidated === false ||
          (!isAiManager && updates.sellerLocked === false) ||
          updates.category === 'none'
        ) {
          next.category = 'none';
          next.orderAmount = null;
          next.hasDemo = false;
          next.hasOrder = false;
          next.orderVerificationStatus = 'none';
          next.orderVerifiedAt = null;
          next.orderVerifiedBy = null;
          next.promoCodeInvalidated = false;
          next.promoCodeInvalidatedAt = null;
          next.sellerLocked = false;
          next.sellerConfirmedAt = null;
          next.sellerConfirmedBy = null;
        } else if (
          hasFlagUpdate &&
          next.callOutcome !== 'not_scheduled' &&
          next.callOutcome !== 'pending' &&
          next.callOutcome !== 'not_interested'
        ) {
          if (next.callOutcome !== 'scheduled') {
            if (isAiManager) {
              next.called = true;
              next.callOutcome = 'scheduled';
              next.calledAt = next.calledAt || nowIso;
              next.calledBy = next.calledBy || session.user;
              next.scheduledAt = next.scheduledAt || nowIso;
            } else {
              return res.status(400).json({
                error: 'El prospecto debe estar agendado (Cita) para marcar Demo u Orden.',
              });
            }
          }

          next.hasDemo = targetHasDemo;
          next.promoCodeInvalidated = true;
          next.promoCodeInvalidatedAt = current.promoCodeInvalidatedAt || nowIso;

          if (!currentHasOrder && targetHasOrder) {
            const rawAmt =
              updates.orderAmount !== undefined &&
              updates.orderAmount !== null &&
              updates.orderAmount !== ''
                ? Number(updates.orderAmount)
                : null;
            const effectiveAmt =
              rawAmt !== null && Number.isFinite(rawAmt) && rawAmt > 0
                ? rawAmt
                : current.orderAmount != null && Number(current.orderAmount) > 0
                  ? Number(current.orderAmount)
                  : null;
            if (!effectiveAmt || effectiveAmt <= 0) {
              return res.status(400).json({
                error: 'Debes ingresar un monto de orden válido mayor a 0.',
              });
            }
            next.hasOrder = true;
            next.orderAmount = effectiveAmt;
            next.sellerLocked = true;
            next.sellerConfirmedAt = nowIso;
            next.sellerConfirmedBy = session.user;
            next.orderVerificationStatus = 'verified';
            next.orderVerifiedAt = nowIso;
            next.orderVerifiedBy = session.displayName || session.user;
          } else if (currentHasOrder && !targetHasOrder) {
            next.hasOrder = false;
            next.orderAmount = null;
            next.sellerLocked = false;
            next.sellerConfirmedAt = null;
            next.sellerConfirmedBy = null;
            next.orderVerificationStatus = 'none';
            next.orderVerifiedAt = null;
            next.orderVerifiedBy = null;
          } else if (targetHasOrder && updates.orderAmount !== undefined) {
            const parsedAmount = Number(updates.orderAmount);
            if (Number.isFinite(parsedAmount) && parsedAmount > 0) {
              next.orderAmount = parsedAmount;
            }
          }

          next.category = deriveLeadCategoryFromFlags(
            next.callOutcome,
            next.hasDemo,
            next.hasOrder
          );
        } else if (
          hasFlagUpdate &&
          (next.callOutcome === 'pending' ||
            next.callOutcome === 'not_scheduled' ||
            next.callOutcome === 'not_interested')
        ) {
          if (isAiManager && (updates.hasDemo === true || updates.hasOrder === true)) {
            next.called = true;
            next.callOutcome = 'scheduled';
            next.calledAt = next.calledAt || nowIso;
            next.calledBy = next.calledBy || session.user;
            next.scheduledAt = next.scheduledAt || nowIso;
            next.hasDemo = Boolean(updates.hasDemo);
            next.promoCodeInvalidated = true;
            next.promoCodeInvalidatedAt = current.promoCodeInvalidatedAt || nowIso;
            if (updates.hasOrder === true) {
              const rawAmt =
                updates.orderAmount !== undefined &&
                updates.orderAmount !== null &&
                updates.orderAmount !== ''
                  ? Number(updates.orderAmount)
                  : null;
              if (!rawAmt || !Number.isFinite(rawAmt) || rawAmt <= 0) {
                return res.status(400).json({
                  error: 'Debes ingresar un monto de orden válido mayor a 0.',
                });
              }
              next.hasOrder = true;
              next.orderAmount = rawAmt;
              next.sellerLocked = true;
              next.sellerConfirmedAt = nowIso;
              next.sellerConfirmedBy = session.user;
              next.orderVerificationStatus = 'verified';
              next.orderVerifiedAt = nowIso;
              next.orderVerifiedBy = session.displayName || session.user;
            }
            next.category = deriveLeadCategoryFromFlags(
              next.callOutcome,
              next.hasDemo,
              next.hasOrder
            );
          } else if (updates.hasDemo === true || updates.hasOrder === true) {
            return res.status(400).json({
              error: 'El prospecto debe estar agendado (Cita) para marcar Demo u Orden.',
            });
          }
        } else if (
          typeof updates.category === 'string' &&
          VALID_CATEGORIES.has(updates.category) &&
          next.callOutcome !== 'not_interested'
        ) {
          if (updates.category !== 'none' && !next.called) {
            if (isAiManager) {
              next.called = true;
              next.callOutcome = 'scheduled';
              next.calledAt = next.calledAt || nowIso;
              next.calledBy = next.calledBy || session.user;
              next.scheduledAt = next.scheduledAt || nowIso;
            } else {
              return res
                .status(400)
                .json({ error: 'Debes marcar al prospecto como llamado antes de clasificarlo.' });
            }
          }
          const isOrderCat = updates.category === 'orden' || updates.category === 'ambas';
          next.hasDemo = updates.category === 'demo' || updates.category === 'ambas';
          next.hasOrder = isOrderCat;
          next.category = deriveLeadCategoryFromFlags(
            next.callOutcome === 'scheduled' ? 'scheduled' : 'scheduled',
            next.hasDemo,
            next.hasOrder
          );
          if (next.callOutcome !== 'scheduled') {
            next.callOutcome = 'scheduled';
            next.called = true;
            next.calledAt = next.calledAt || nowIso;
            next.scheduledAt = next.scheduledAt || nowIso;
          }
          next.promoCodeInvalidated = true;
          next.promoCodeInvalidatedAt = current.promoCodeInvalidatedAt || nowIso;
          if (isAiManager && typeof updates.sellerLocked === 'boolean') {
            next.sellerLocked = updates.sellerLocked;
            next.sellerConfirmedAt = updates.sellerLocked ? nowIso : null;
            next.sellerConfirmedBy = updates.sellerLocked ? session.user : null;
          } else {
            next.sellerLocked = isOrderCat;
            next.sellerConfirmedAt = isOrderCat ? nowIso : null;
            next.sellerConfirmedBy = isOrderCat ? session.user : null;
          }
          if (isOrderCat) {
            const parsedAmount =
              typeof updates.orderAmount === 'number' &&
              Number.isFinite(updates.orderAmount) &&
              updates.orderAmount > 0
                ? updates.orderAmount
                : next.orderAmount ?? store.settings.defaultTicketAmount;
            next.orderAmount = parsedAmount;
            if (next.orderVerificationStatus !== 'verified') {
              next.orderVerificationStatus = 'verified';
              next.orderVerifiedAt = nowIso;
              next.orderVerifiedBy = session.displayName || session.user;
            }
          } else {
            next.orderAmount = null;
            next.orderVerificationStatus = 'none';
            next.orderVerifiedAt = null;
            next.orderVerifiedBy = null;
          }
        } else if (updates.orderAmount !== undefined && (next.category === 'orden' || next.category === 'ambas' || isAiManager)) {
          if (updates.orderAmount === null && isAiManager) {
            next.orderAmount = null;
          } else {
            const parsedAmount = Number(updates.orderAmount);
            if (Number.isFinite(parsedAmount) && parsedAmount >= 0) {
              next.orderAmount = parsedAmount;
            }
          }
        } else if (updates.promoCodeInvalidated === true) {
          next.promoCodeInvalidated = true;
          next.promoCodeInvalidatedAt = current.promoCodeInvalidatedAt || nowIso;
        }
        if (isAiManager && updates.sellerLocked === true && !next.sellerLocked) {
          next.sellerLocked = true;
          next.sellerConfirmedAt = nowIso;
          next.sellerConfirmedBy = session.user;
        }

        // Propietario / AI Manager Order Verification
        let didVerifyOrder = false;
        if (updates.verifyOrder === true || updates.orderVerificationStatus === 'verified') {
          if (!next.hasOrder && next.category !== 'orden' && next.category !== 'ambas') {
            return res.status(400).json({
              error: 'Solo se pueden verificar prospectos con una orden registrada.',
            });
          }
          next.orderVerificationStatus = 'verified';
          next.orderVerifiedAt = nowIso;
          next.orderVerifiedBy = session.displayName || session.user;
          next.sellerLocked = true;
          didVerifyOrder = true;
        } else if (
          updates.orderVerificationStatus &&
          VALID_ORDER_VERIFICATION_STATUSES.has(updates.orderVerificationStatus)
        ) {
          next.orderVerificationStatus = updates.orderVerificationStatus;
          if (updates.orderVerificationStatus !== 'verified') {
            next.orderVerifiedAt = null;
            next.orderVerifiedBy = null;
          }
        }

        if (requiresAdminPassword) {
          postMutationAlerts.push({
            alert: {
              code: 'admin_audit_event',
              severity: 'medium',
              category: 'audit',
              title: 'Administrador revirtió o desbloqueó prospecto protegido',
              description: `${session.displayName || session.user} modificó el estado protegido de "${next.name}" (${next.claimCode}): categoría ${currentCategory} -> ${next.category}, bloqueo ${currentLocked ? 'sí' : 'no'} -> ${next.sellerLocked ? 'sí' : 'no'}.`,
              actorRole: session.role,
              actorName: session.displayName || session.user,
              actorTag: session.tag || null,
              leadId: next.id,
              leadName: next.name,
              claimCode: next.claimCode,
              phoneMasked: maskPhone(next.phone),
              referralCode: next.referralCode,
              ipMasked,
              metadata: {
                action: 'lead_revert_or_unlock',
                previousCategory: currentCategory,
                nextCategory: next.category,
                previousLocked: currentLocked,
                nextLocked: Boolean(next.sellerLocked),
                previousInvalidated: currentInvalidated,
                nextInvalidated: Boolean(next.promoCodeInvalidated),
              },
            },
          });
        }

        const adminActor = buildActorFromSession(session, session.role, getRoleDisplayLabelEs(session.role));
        const prevRank = CATEGORY_RANK[currentCategory] ?? 0;
        const nextRank = CATEGORY_RANK[next.category] ?? 0;
        if (didVerifyOrder) {
          postMutationActivity = {
            action: 'order_verified',
            category: 'status',
            ...adminActor,
            leaderAccountId: currentLeadLeaderId,
            summary: `${adminActor.actorName} verificó la orden de "${next.name}" (${next.claimCode})${next.orderAmount != null ? ` por $${next.orderAmount}` : ''}.`,
            fromState: 'Pendiente de verificación',
            toState: 'Orden Verificada',
            targetType: 'lead',
            targetId: next.id,
            targetLabel: `${next.name} (${next.claimCode})`,
            metadata: {
              category: next.category,
              orderAmount: next.orderAmount ?? null,
              orderVerificationStatus: 'verified',
              claimCode: next.claimCode,
            },
          };
        } else if (
          updates.callOutcome === 'not_interested' &&
          next.callOutcome === 'not_interested'
        ) {
          const fromCall = formatCallOutcomeLabel(current.callOutcome);
          const toCall = formatCallOutcomeLabel('not_interested');
          postMutationActivity = {
            action: 'lead_updated',
            category: 'status',
            ...adminActor,
            leaderAccountId: currentLeadLeaderId,
            summary: `${adminActor.actorName} marcó a "${next.name}" (${next.claimCode}) como ${toCall}${recordedAdminNotInterestedReason ? `. Motivo: ${recordedAdminNotInterestedReason}` : '.'}`,
            fromState: fromCall,
            toState: toCall,
            targetType: 'lead',
            targetId: next.id,
            targetLabel: `${next.name} (${next.claimCode})`,
            metadata: {
              callOutcome: next.callOutcome,
              fromCallOutcome: current.callOutcome,
              fromCategory: currentCategory,
              toCategory: next.category,
              ...(recordedAdminNotInterestedReason
                ? { notInterestedReason: recordedAdminNotInterestedReason }
                : {}),
              referralCode: next.referralCode ?? null,
              claimCode: next.claimCode,
            },
          };
        } else if (nextRank > prevRank) {
          const fromLabel = formatLeadCategoryLabel(currentCategory);
          const toLabel = formatLeadCategoryLabel(next.category);
          const adminTimeLabel = formatAppointmentTimeLabel(next.appointmentTime);
          const apptSummaryDetail =
            next.category === 'cita' && (next.appointmentDate || adminTimeLabel)
              ? ` · Cita: ${[next.appointmentDate, next.appointmentSlot, adminTimeLabel].filter(Boolean).join(' · ')}`
              : adminTimeLabel && updates.appointmentTime !== undefined
                ? ` · Hora: ${adminTimeLabel}`
                : '';
          postMutationActivity = {
            action: 'lead_status_advanced',
            category: 'status',
            ...adminActor,
            leaderAccountId: currentLeadLeaderId,
            summary: `${adminActor.actorName} avanzó a "${next.name}" (${next.claimCode}) de ${fromLabel} a ${toLabel}${(next.category === 'orden' || next.category === 'ambas') && next.orderAmount != null ? ` por $${next.orderAmount}` : ''}${apptSummaryDetail}.`,
            fromState: fromLabel,
            toState: toLabel,
            targetType: 'lead',
            targetId: next.id,
            targetLabel: `${next.name} (${next.claimCode})`,
            metadata: {
              fromCategory: currentCategory,
              toCategory: next.category,
              orderAmount: next.orderAmount ?? null,
              appointmentDate: next.appointmentDate ?? null,
              appointmentSlot: next.appointmentSlot ?? null,
              appointmentTime: next.appointmentTime ?? null,
              referralCode: next.referralCode ?? null,
              claimCode: next.claimCode,
            },
          };
        } else if (
          nextRank < prevRank ||
          (currentLocked && !next.sellerLocked) ||
          (currentInvalidated && !next.promoCodeInvalidated)
        ) {
          const fromLabel = formatLeadCategoryLabel(currentCategory);
          const toLabel = formatLeadCategoryLabel(next.category);
          postMutationActivity = {
            action: 'lead_status_reverted',
            category: 'status',
            ...adminActor,
            leaderAccountId: currentLeadLeaderId,
            summary: `${adminActor.actorName} revirtió el estatus de "${next.name}" (${next.claimCode}) de ${fromLabel} a ${toLabel}${currentLocked && !next.sellerLocked ? ' (desbloqueado)' : ''}${recordedAdminReposoReason ? `. Motivo: ${recordedAdminReposoReason}` : '.'}`,
            fromState: fromLabel,
            toState: toLabel,
            targetType: 'lead',
            targetId: next.id,
            targetLabel: `${next.name} (${next.claimCode})`,
            metadata: {
              fromCategory: currentCategory,
              toCategory: next.category,
              previousLocked: currentLocked,
              nextLocked: Boolean(next.sellerLocked),
              ...(recordedAdminReposoReason ? { reposoReason: recordedAdminReposoReason } : {}),
              referralCode: next.referralCode ?? null,
              claimCode: next.claimCode,
            },
          };
        } else {
          if (
            !recordedAdminReposoReason &&
            next.callOutcome === 'not_scheduled' &&
            typeof updates.reposoReason === 'string' &&
            updates.reposoReason.trim()
          ) {
            recordedAdminReposoReason = applyReposoReasonToLead(
              next,
              current,
              updates.reposoReason,
              adminActor.actorName,
              nowIso
            );
          }
          const callChanged = current.callOutcome !== next.callOutcome;
          const fromCall = callChanged ? formatCallOutcomeLabel(current.callOutcome) : null;
          const toCall = callChanged ? formatCallOutcomeLabel(next.callOutcome) : null;
          const adminTimeLabel = formatAppointmentTimeLabel(next.appointmentTime);
          const apptUpdateDetail =
            (updates.appointmentDate !== undefined ||
              updates.appointmentSlot !== undefined ||
              updates.appointmentTime !== undefined) &&
            (next.appointmentDate || adminTimeLabel)
              ? ` · Cita: ${[next.appointmentDate, next.appointmentSlot, adminTimeLabel].filter(Boolean).join(' · ')}`
              : '';
          postMutationActivity = {
            action: 'lead_updated',
            category: 'leads',
            ...adminActor,
            leaderAccountId: currentLeadLeaderId,
            summary: callChanged
              ? `${adminActor.actorName} cambió el estado de llamada de "${next.name}" (${next.claimCode}) de ${fromCall} a ${toCall}${apptUpdateDetail}${recordedAdminReposoReason ? `. Motivo: ${recordedAdminReposoReason}` : recordedAdminNotInterestedReason ? `. Motivo: ${recordedAdminNotInterestedReason}` : '.'}`
              : `${adminActor.actorName} actualizó los datos del prospecto "${next.name}" (${next.claimCode})${apptUpdateDetail}${recordedAdminReposoReason ? `. Motivo de reposo: ${recordedAdminReposoReason}` : recordedAdminNotInterestedReason ? `. Motivo: ${recordedAdminNotInterestedReason}` : '.'}`,
            fromState: fromCall,
            toState: toCall,
            targetType: 'lead',
            targetId: next.id,
            targetLabel: `${next.name} (${next.claimCode})`,
            metadata: {
              callOutcome: next.callOutcome,
              category: next.category,
              orderAmount: next.orderAmount ?? null,
              appointmentDate: next.appointmentDate ?? null,
              appointmentSlot: next.appointmentSlot ?? null,
              appointmentTime: next.appointmentTime ?? null,
              ...(recordedAdminReposoReason ? { reposoReason: recordedAdminReposoReason } : {}),
              ...(recordedAdminNotInterestedReason
                ? { notInterestedReason: recordedAdminNotInterestedReason }
                : {}),
              claimCode: next.claimCode,
            },
          };
        }
      }

      // Public + Admin fields (gift & qualification) — blocked for telemarketing/vendedor above
      if (!role || isElevatedAdminRole(role)) {
        if (typeof updates.giftId === 'string') {
          next.giftId = updates.giftId;
        }
        if (typeof updates.giftName === 'string') {
          next.giftName = updates.giftName;
        }
        if (typeof updates.giftVisualKey === 'string' && VALID_VISUAL_KEYS.has(updates.giftVisualKey)) {
          next.giftVisualKey = updates.giftVisualKey;
        }
        if (updates.qualification !== undefined) {
          let adminQualRatingExplicit = false;
          if (
            isElevatedAdminRole(role) &&
            updates.qualification &&
            typeof updates.qualification === 'object' &&
            !Array.isArray(updates.qualification)
          ) {
            const rq = updates.qualification;
            if ('whoCooks' in rq && rq.whoCooks !== undefined) {
              const parsed = parseStrictQualificationEnum(rq.whoCooks, VALID_HOUSEHOLD_ROLES);
              if (!parsed.ok) {
                return res.status(400).json({ error: 'Valor inválido para quién cocina.' });
              }
            }
            if ('householdWorkStatus' in rq && rq.householdWorkStatus !== undefined) {
              const parsed = parseStrictQualificationEnum(
                rq.householdWorkStatus,
                VALID_HOUSEHOLD_WORK_STATUSES
              );
              if (!parsed.ok) {
                return res.status(400).json({
                  error: 'Valor inválido para situación laboral en el hogar.',
                });
              }
            }
            if ('waterSource' in rq && rq.waterSource !== undefined) {
              const parsed = parseStrictQualificationEnum(rq.waterSource, VALID_WATER_SOURCES);
              if (!parsed.ok) {
                return res.status(400).json({
                  error: 'Valor inválido para fuente de agua en el hogar.',
                });
              }
            }
            if (
              'priorityLevel' in rq &&
              rq.priorityLevel !== undefined &&
              updates.priorityLevel === undefined
            ) {
              const parsedQualPrio = sanitizePriorityLevel(rq.priorityLevel);
              if (parsedQualPrio !== null && (next.hasDemo || next.hasOrder)) {
                return res.status(400).json({
                  error:
                    'No se puede asignar Nivel de prioridad a un prospecto que ya tiene Demo u Orden.',
                  code: 'PRIORITY_NOT_ALLOWED_FOR_DEMO_OR_ORDER',
                });
              }
            }
            if (
              'telemarketingRating' in rq &&
              rq.telemarketingRating !== undefined &&
              updates.telemarketingRating === undefined
            ) {
              const parsedRating = parseStrictTelemarketingRating(rq.telemarketingRating);
              if (!parsedRating.ok) {
                return res.status(400).json({
                  error:
                    'La calificación de Telemarketing debe ser un número entero del 1 al 5 o null.',
                });
              }
              adminQualRatingExplicit = true;
              if (parsedRating.value !== null) {
                applyLeadMetaToQualification(next, {
                  telemarketingRating: parsedRating.value,
                  telemarketingRatedBy:
                    session.displayName || session.user || getRoleDisplayLabelEs(session.role),
                  telemarketingRatedAt: nowIso,
                });
              } else {
                applyLeadMetaToQualification(next, {
                  telemarketingRating: null,
                  telemarketingRatedBy: null,
                  telemarketingRatedAt: null,
                });
              }
            }
          }
          const sanitizedIncomingQual = sanitizeQualification(updates.qualification);
          if (!role && sanitizedIncomingQual) {
            delete sanitizedIncomingQual.appointmentTime;
            delete sanitizedIncomingQual.scheduledInHot;
            delete sanitizedIncomingQual.reposoReason;
            delete sanitizedIncomingQual.reposoHistory;
            delete sanitizedIncomingQual.priorityLevel;
            delete sanitizedIncomingQual.telemarketingRating;
            delete sanitizedIncomingQual.telemarketingRatedBy;
            delete sanitizedIncomingQual.telemarketingRatedAt;
            delete sanitizedIncomingQual.telemarketingNote;
            delete sanitizedIncomingQual.telemarketingNoteBy;
            delete sanitizedIncomingQual.telemarketingNoteAt;
            delete sanitizedIncomingQual.notInterestedReason;
            delete sanitizedIncomingQual.notInterestedAt;
            delete sanitizedIncomingQual.notInterestedBy;
            delete sanitizedIncomingQual.captureChannel;
            delete sanitizedIncomingQual.googleCalendarEventId;
          }
          if (isElevatedAdminRole(role) && sanitizedIncomingQual) {
            if (updates.telemarketingRating !== undefined || adminQualRatingExplicit) {
              delete sanitizedIncomingQual.telemarketingRating;
              delete sanitizedIncomingQual.telemarketingRatedBy;
              delete sanitizedIncomingQual.telemarketingRatedAt;
            }
          }
          const existingReposoReason = next.reposoReason ?? next.qualification?.reposoReason ?? null;
          const existingReposoHistory =
            Array.isArray(next.reposoHistory) && next.reposoHistory.length > 0
              ? next.reposoHistory
              : Array.isArray(next.qualification?.reposoHistory)
                ? next.qualification.reposoHistory
                : [];
          const existingAppointmentTime = sanitizeAppointmentTime(
            next.appointmentTime ?? next.qualification?.appointmentTime
          );
          const existingScheduledInHot = Boolean(
            next.scheduledInHot ?? next.qualification?.scheduledInHot
          );
          const existingAddressCoords = next.qualification?.addressCoords ?? null;
          const existingPriorityLevel = sanitizePriorityLevel(
            next.priorityLevel ?? next.qualification?.priorityLevel
          );
          const existingTeleRating = sanitizeTelemarketingRating(
            next.telemarketingRating ?? next.qualification?.telemarketingRating
          );
          const existingTeleRatedBy =
            existingTeleRating !== null
              ? next.telemarketingRatedBy ?? next.qualification?.telemarketingRatedBy ?? null
              : null;
          const existingTeleRatedAt =
            existingTeleRating !== null
              ? next.telemarketingRatedAt ?? next.qualification?.telemarketingRatedAt ?? null
              : null;
          const existingTeleNote =
            next.telemarketingNote ?? next.qualification?.telemarketingNote ?? null;
          const existingTeleNoteBy =
            existingTeleNote
              ? next.telemarketingNoteBy ?? next.qualification?.telemarketingNoteBy ?? null
              : null;
          const existingTeleNoteAt =
            existingTeleNote
              ? next.telemarketingNoteAt ?? next.qualification?.telemarketingNoteAt ?? null
              : null;
          const existingNotInterestedReason =
            next.notInterestedReason ?? next.qualification?.notInterestedReason ?? null;
          const existingNotInterestedAt =
            next.notInterestedAt ?? next.qualification?.notInterestedAt ?? null;
          const existingNotInterestedBy =
            next.notInterestedBy ?? next.qualification?.notInterestedBy ?? null;
          const existingCaptureChannel = sanitizeCaptureChannel(
            next.captureChannel ?? next.qualification?.captureChannel
          );
          const existingGcalEventId =
            next.googleCalendarEventId ?? next.qualification?.googleCalendarEventId ?? null;
          const existingSelectedGifts = sanitizeSelectedGifts(
            Array.isArray(next.selectedGifts)
              ? next.selectedGifts
              : Array.isArray(next.qualification?.selectedGifts)
                ? next.qualification.selectedGifts
                : [],
            store.gifts
          );

          const preservedMeta = {
            ...(existingReposoReason ? { reposoReason: existingReposoReason } : {}),
            ...(existingReposoHistory.length > 0 ? { reposoHistory: existingReposoHistory } : {}),
            ...(existingAppointmentTime ? { appointmentTime: existingAppointmentTime } : {}),
            ...(existingScheduledInHot ? { scheduledInHot: existingScheduledInHot } : {}),
            ...(existingAddressCoords ? { addressCoords: existingAddressCoords } : {}),
            ...(existingPriorityLevel !== null ? { priorityLevel: existingPriorityLevel } : {}),
            ...(existingTeleRating !== null ? { telemarketingRating: existingTeleRating } : {}),
            ...(existingTeleRatedBy ? { telemarketingRatedBy: existingTeleRatedBy } : {}),
            ...(existingTeleRatedAt ? { telemarketingRatedAt: existingTeleRatedAt } : {}),
            ...(existingTeleNote ? { telemarketingNote: existingTeleNote } : {}),
            ...(existingTeleNoteBy ? { telemarketingNoteBy: existingTeleNoteBy } : {}),
            ...(existingTeleNoteAt ? { telemarketingNoteAt: existingTeleNoteAt } : {}),
            ...(existingNotInterestedReason
              ? { notInterestedReason: existingNotInterestedReason }
              : {}),
            ...(existingNotInterestedAt ? { notInterestedAt: existingNotInterestedAt } : {}),
            ...(existingNotInterestedBy ? { notInterestedBy: existingNotInterestedBy } : {}),
            ...(existingCaptureChannel ? { captureChannel: existingCaptureChannel } : {}),
            ...(existingGcalEventId ? { googleCalendarEventId: existingGcalEventId } : {}),
            ...(existingSelectedGifts.length > 0 ? { selectedGifts: existingSelectedGifts } : {}),
          };

          if (sanitizedIncomingQual) {
            const adminExistingQual =
              isElevatedAdminRole(role) &&
              next.qualification &&
              typeof next.qualification === 'object' &&
              !Array.isArray(next.qualification)
                ? next.qualification
                : {};
            next.qualification = {
              ...adminExistingQual,
              ...preservedMeta,
              ...sanitizedIncomingQual,
              ...(sanitizedIncomingQual.addressCoords === undefined && existingAddressCoords
                ? { addressCoords: existingAddressCoords }
                : {}),
              ...(sanitizedIncomingQual.reposoReason === undefined && existingReposoReason
                ? { reposoReason: existingReposoReason }
                : {}),
              ...(sanitizedIncomingQual.reposoHistory === undefined && existingReposoHistory.length > 0
                ? { reposoHistory: existingReposoHistory }
                : {}),
              ...(sanitizedIncomingQual.appointmentTime === undefined && existingAppointmentTime
                ? { appointmentTime: existingAppointmentTime }
                : {}),
              ...(sanitizedIncomingQual.scheduledInHot === undefined && existingScheduledInHot
                ? { scheduledInHot: existingScheduledInHot }
                : {}),
              ...(sanitizedIncomingQual.priorityLevel === undefined && existingPriorityLevel !== null
                ? { priorityLevel: existingPriorityLevel }
                : {}),
              ...(sanitizedIncomingQual.telemarketingRating === undefined && existingTeleRating !== null
                ? {
                    telemarketingRating: existingTeleRating,
                    ...(existingTeleRatedBy ? { telemarketingRatedBy: existingTeleRatedBy } : {}),
                    ...(existingTeleRatedAt ? { telemarketingRatedAt: existingTeleRatedAt } : {}),
                  }
                : {}),
              ...(sanitizedIncomingQual.telemarketingNote === undefined && existingTeleNote
                ? {
                    telemarketingNote: existingTeleNote,
                    ...(existingTeleNoteBy ? { telemarketingNoteBy: existingTeleNoteBy } : {}),
                    ...(existingTeleNoteAt ? { telemarketingNoteAt: existingTeleNoteAt } : {}),
                  }
                : {}),
              ...(sanitizedIncomingQual.notInterestedReason === undefined && existingNotInterestedReason
                ? { notInterestedReason: existingNotInterestedReason }
                : {}),
              ...(sanitizedIncomingQual.notInterestedAt === undefined && existingNotInterestedAt
                ? { notInterestedAt: existingNotInterestedAt }
                : {}),
              ...(sanitizedIncomingQual.notInterestedBy === undefined && existingNotInterestedBy
                ? { notInterestedBy: existingNotInterestedBy }
                : {}),
              ...(sanitizedIncomingQual.captureChannel === undefined && existingCaptureChannel
                ? { captureChannel: existingCaptureChannel }
                : {}),
              ...(sanitizedIncomingQual.googleCalendarEventId === undefined && existingGcalEventId
                ? { googleCalendarEventId: existingGcalEventId }
                : {}),
              ...(sanitizedIncomingQual.selectedGifts === undefined && existingSelectedGifts.length > 0
                ? { selectedGifts: existingSelectedGifts }
                : {}),
            };
          } else {
            next.qualification = Object.keys(preservedMeta).length > 0 ? preservedMeta : null;
          }
          next.selectedGifts =
            Array.isArray(next.qualification?.selectedGifts) && next.qualification.selectedGifts.length > 0
              ? next.qualification.selectedGifts
              : null;
          if (isElevatedAdminRole(role) && next.qualification) {
            if (next.qualification.appointmentTime !== undefined && updates.appointmentTime === undefined) {
              next.appointmentTime = sanitizeAppointmentTime(next.qualification.appointmentTime);
            }
          }
        }
      }

      // Priority 1/2 only applies to leads not yet defined (neither Demo nor Order).
      if (next.hasDemo || next.hasOrder) {
        clearLeadPriorityLevel(next);
      }

      // Best-effort Google Calendar sync when scheduled/updated or cancelled (reposo/pending)
      const gcalRelevantChange =
        (next.callOutcome === 'scheduled' && Boolean(next.appointmentDate)) ||
        (Boolean(next.googleCalendarEventId || current.googleCalendarEventId) &&
          (next.callOutcome !== 'scheduled' || !next.appointmentDate));
      if (isAuthed && gcalRelevantChange) {
        await syncLeadAppointmentToGoogleCalendar(next, store, accounts);
      }

      const responseLead =
        isElevatedAdminRole(role) || role === 'vendedor'
          ? next
          : role === 'telemarketing'
            ? {
                id: next.id,
                name: next.name,
                phone: next.phone,
                address: next.address || '',
                claimCode: next.claimCode,
                referralCode: next.referralCode ?? null,
                referrerId: next.referrerId ?? null,
                referrerName: next.referrerName ?? null,
                leaderAccountId: currentLeadLeaderId,
                leadSourceType: next.leadSourceType || 'general',
                eventId: next.eventId ?? null,
                eventName: next.eventName ?? null,
                appointmentDate: next.appointmentDate ?? null,
                appointmentSlot: next.appointmentSlot ?? null,
                appointmentTime: next.appointmentTime ?? null,
                scheduledInHot: Boolean(next.scheduledInHot),
                createdAt: next.createdAt,
                giftId: next.giftId ?? null,
                giftName: next.giftName ?? null,
                giftVisualKey: next.giftVisualKey ?? null,
                selectedGifts:
                  Array.isArray(next.selectedGifts) && next.selectedGifts.length > 0
                    ? next.selectedGifts
                    : null,
                notes: next.notes || '',
                qualification: next.qualification ?? null,
                called: next.called,
                calledAt: next.calledAt ?? null,
                calledBy: next.calledBy ?? null,
                scheduledAt: next.scheduledAt ?? null,
                callOutcome: next.callOutcome,
                category: next.category,
                reposoReason: next.reposoReason ?? null,
                reposoHistory: Array.isArray(next.reposoHistory) ? next.reposoHistory : [],
                priorityLevel: next.priorityLevel ?? null,
                telemarketingRating: next.telemarketingRating ?? null,
                telemarketingRatedBy: next.telemarketingRatedBy ?? null,
                telemarketingRatedAt: next.telemarketingRatedAt ?? null,
                telemarketingNote: next.telemarketingNote ?? null,
                telemarketingNoteBy: next.telemarketingNoteBy ?? null,
                telemarketingNoteAt: next.telemarketingNoteAt ?? null,
                notInterestedReason: next.notInterestedReason ?? null,
                notInterestedAt: next.notInterestedAt ?? null,
                notInterestedBy: next.notInterestedBy ?? null,
                captureChannel: next.captureChannel ?? null,
              }
            : {
                id: next.id,
                name: next.name,
                phone: next.phone,
                address: next.address || '',
                giftId: next.giftId,
                giftName: next.giftName,
                giftVisualKey: next.giftVisualKey,
                selectedGifts:
                  Array.isArray(next.selectedGifts) && next.selectedGifts.length > 0
                    ? next.selectedGifts
                    : null,
                qualification: next.qualification,
                claimCode: next.claimCode,
              };

      if (USE_SUPABASE) {
        memoryLeadPromoStates.set(id, {
          promoCodeInvalidated: Boolean(next.promoCodeInvalidated),
          promoCodeInvalidatedAt: next.promoCodeInvalidatedAt ?? null,
        });
        memoryLeadWorkflowStates.set(id, {
          callOutcome: next.callOutcome,
          calledAt: next.calledAt,
          calledBy: next.calledBy ?? null,
          scheduledAt: next.scheduledAt ?? null,
          sellerLocked: Boolean(next.sellerLocked),
          sellerConfirmedAt: next.sellerConfirmedAt ?? null,
          sellerConfirmedBy: next.sellerConfirmedBy ?? null,
          leaderAccountId: next.leaderAccountId ?? currentLeadLeaderId ?? null,
          ownerVendedorAccountId: next.ownerVendedorAccountId ?? null,
          leadSourceType: next.leadSourceType || 'general',
          eventId: next.eventId ?? null,
          eventName: next.eventName ?? null,
          appointmentDate: next.appointmentDate ?? null,
          appointmentSlot: next.appointmentSlot ?? null,
          appointmentTime: next.appointmentTime ?? null,
          scheduledInHot: Boolean(next.scheduledInHot),
          hasDemo: Boolean(next.hasDemo),
          hasOrder: Boolean(next.hasOrder),
          orderVerificationStatus: next.orderVerificationStatus || 'none',
          orderVerifiedAt: next.orderVerifiedAt ?? null,
          orderVerifiedBy: next.orderVerifiedBy ?? null,
          notInterestedReason: next.notInterestedReason ?? null,
          notInterestedAt: next.notInterestedAt ?? null,
          notInterestedBy: next.notInterestedBy ?? null,
        });
        saveSupabaseOverlay();
        const patchBody = {
          name: next.name,
          phone: next.phone,
          address: next.address || '',
          notes: next.notes || '',
          gift_id: next.giftId,
          gift_name: next.giftName,
          gift_visual_key: next.giftVisualKey,
          claim_code: next.claimCode,
          called: next.called,
          called_at: next.calledAt,
          call_outcome: next.callOutcome,
          called_by: next.calledBy ?? null,
          scheduled_at: next.scheduledAt ?? null,
          category: next.category,
          order_amount: next.orderAmount,
          qualification: next.qualification,
          promo_code_invalidated: Boolean(next.promoCodeInvalidated),
          promo_code_invalidated_at: next.promoCodeInvalidatedAt ?? null,
          seller_locked: Boolean(next.sellerLocked),
          seller_confirmed_at: next.sellerConfirmedAt ?? null,
          seller_confirmed_by: next.sellerConfirmedBy ?? null,
          referral_code: next.referralCode ?? null,
          referrer_id: next.referrerId ?? null,
          referrer_name: next.referrerName ?? null,
          leader_account_id: next.leaderAccountId ?? currentLeadLeaderId ?? null,
          owner_vendedor_account_id: next.ownerVendedorAccountId ?? null,
          lead_source_type: next.leadSourceType || 'general',
          event_id: next.eventId ?? null,
          event_name: next.eventName ?? null,
          appointment_date: next.appointmentDate ?? null,
          appointment_slot: next.appointmentSlot ?? null,
          has_demo: Boolean(next.hasDemo),
          has_order: Boolean(next.hasOrder),
          priority_level: next.priorityLevel ?? null,
          order_verification_status: next.orderVerificationStatus || 'none',
          order_verified_at: next.orderVerifiedAt ?? null,
          order_verified_by: next.orderVerifiedBy ?? null,
        };
        await supabaseWriteWithOptionalColumns(
          `leads?id=eq.${encodeURIComponent(id)}`,
          'PATCH',
          { Prefer: 'return=minimal' },
          patchBody,
          [
            'promo_code_invalidated',
            'promo_code_invalidated_at',
            'call_outcome',
            'called_by',
            'scheduled_at',
            'seller_locked',
            'seller_confirmed_at',
            'seller_confirmed_by',
            'referral_code',
            'referrer_id',
            'referrer_name',
            'leader_account_id',
            'owner_vendedor_account_id',
            'lead_source_type',
            'event_id',
            'event_name',
            'appointment_date',
            'appointment_slot',
            'has_demo',
            'has_order',
            'priority_level',
            'order_verification_status',
            'order_verified_at',
            'order_verified_by',
          ]
        );
        const [recordedAlerts, recordedActivity] = await Promise.all([
          Promise.all(postMutationAlerts.map((item) => recordSecurityAlert(item.alert, item.options || {}))),
          postMutationActivity ? recordActivityLog(postMutationActivity) : Promise.resolve(null),
        ]);
        store.leads[index] = next;
        applyPostMutationLogsToStore(store, {
          alerts: recordedAlerts,
          activities: [recordedActivity],
        });
        primeSupabaseStoreCache(store);
        return res.json({
          lead: responseLead,
          state: isAuthed
            ? sanitizeStateForClient(store, session, role, accounts)
            : { ...sanitizeStateForClient(store, null, null), leads: [responseLead] },
        });
      }

      store.leads[index] = next;
      for (const item of postMutationAlerts) {
        await recordSecurityAlert(item.alert, { ...(item.options || {}), store });
      }
      if (postMutationActivity) {
        await recordActivityLog(postMutationActivity, { store });
      }
      writeStore(store);

      return res.json({
        lead: responseLead,
        state: isAuthed
          ? sanitizeStateForClient(store, session, role, accounts)
          : { ...sanitizeStateForClient(store, null, null), leads: [responseLead] },
      });
    } catch (err) {
      logServerError('PATCH /api/leads/:id', err);
      return res.status(503).json({ error: 'No se pudo actualizar el prospecto.' });
    }
  });
});

app.patch('/api/leads/:id/details', requireAdminRole, async (req, res) => {
  applyNoStoreHeaders(res);
  const { id } = req.params;
  const rawBody = req.body;
  if (!rawBody || typeof rawBody !== 'object' || Array.isArray(rawBody)) {
    return res.status(400).json({ error: 'Cuerpo de solicitud inválido.' });
  }

  return withStoreMutationLock(async () => {
    try {
      const [store, accounts] = await Promise.all([getActiveStore(), fetchAllAuthAccounts()]);
      const index = (store.leads || []).findIndex((item) => item && item.id === id);
      if (index === -1) {
        return res.status(404).json({ error: 'Prospecto no encontrado.' });
      }

      const current = normalizeLeadRecord(store.leads[index]);
      const referrers = Array.isArray(store.referrers)
        ? store.referrers.map(normalizeReferrerRecord).filter(Boolean)
        : [];
      const currentLeadLeaderId = getEffectiveLeadLeaderId(current, accounts, referrers);
      const session = req.dsbSession;
      const isAiManager = session.role === 'ai_manager';
      const ipMasked = maskIp(getClientIp(req));

      let liderCanCrossDist = false;
      let liderEligibleOrgIds = null;

      if (!isAiManager) {
        let hasOrgAccess = false;
        if (session.role === 'lider') {
          liderCanCrossDist = getAuthorizedCrossDistribuidorTransferIds(store).includes(
            session.userId
          );
          if (liderCanCrossDist) {
            liderEligibleOrgIds = new Set([
              session.userId,
              ...getPropietarioEligibleDistribuidorIds(session.userId, accounts),
            ]);
            hasOrgAccess = !currentLeadLeaderId || liderEligibleOrgIds.has(currentLeadLeaderId);
          } else {
            hasOrgAccess = !currentLeadLeaderId || currentLeadLeaderId === session.userId;
          }
        } else {
          hasOrgAccess = !currentLeadLeaderId || currentLeadLeaderId === session.userId;
        }

        if (!hasOrgAccess) {
          await recordSecurityAlert(
            {
              code: 'rbac_unauthorized_attempt',
              severity: 'high',
              category: 'access',
              title: 'Intento no autorizado de editar prospecto de otra organización',
              description: `${session.displayName || session.user} (${session.role}) intentó editar el prospecto "${current.name}" (${current.claimCode || current.id}) perteneciente a otra organización.`,
              actorRole: session.role,
              actorName: session.displayName || session.user,
              actorTag: session.tag || null,
              leaderAccountId: currentLeadLeaderId,
              leadId: current.id,
              leadName: current.name,
              claimCode: current.claimCode || null,
              phoneMasked: maskPhone(current.phone),
              referralCode: current.referralCode || null,
              ipMasked,
              metadata: {
                method: 'PATCH',
                path: `/api/leads/${id}/details`,
                reason: 'cross_org_lead_edit_denied',
                targetLeaderId: currentLeadLeaderId ?? null,
              },
            },
            { store: USE_SUPABASE ? undefined : store }
          );
          return res.status(403).json({
            error:
              session.role === 'lider'
                ? 'Acceso denegado. Este prospecto pertenece a otro Propietario o a una organización fuera de tu alcance.'
                : 'Acceso denegado. Este prospecto pertenece a otro Distribuidor.',
          });
        }
      }

      const wasInNullState = isLeadInNullState(current);
      if (!isAiManager && !wasInNullState) {
        return res.status(403).json({
          error:
            'Solo se pueden editar prospectos en estado neutro (antes de pasar a Reposo o Agendado).',
          code: 'LEAD_EDIT_LOCKED_STATE',
        });
      }

      // 1. Name validation (required, 2..140 chars)
      const cleanName = typeof rawBody.name === 'string' ? rawBody.name.trim() : '';
      if (cleanName.length < 2 || cleanName.length > 140) {
        return res.status(400).json({
          error: 'El nombre completo debe tener entre 2 y 140 caracteres.',
        });
      }

      // 2. Phone validation & canonical uniqueness check against OTHER leads
      const cleanPhone = typeof rawBody.phone === 'string' ? rawBody.phone.trim() : '';
      const normalizedPhone = normalizePhoneKey(cleanPhone);
      if (
        !cleanPhone ||
        cleanPhone.length > 40 ||
        normalizedPhone.length < 7 ||
        normalizedPhone.length > 15
      ) {
        return res.status(400).json({
          error: 'Ingresa un número de teléfono válido.',
        });
      }

      const duplicateLead = (store.leads || []).find((l) => {
        if (!l || l.id === current.id) return false;
        if (normalizePhoneKey(l.phone) !== normalizedPhone) return false;
        if (!currentLeadLeaderId) return true;
        return getEffectiveLeadLeaderId(l, accounts, referrers) === currentLeadLeaderId;
      });
      if (duplicateLead) {
        return res.status(409).json({
          error:
            'Este número de teléfono ya está registrado en otro prospecto. Solo se permite un registro por número.',
          code: 'DUPLICATE_PHONE',
        });
      }

      // 3. Optional address (trimmed, max 280 chars)
      let nextAddress = current.address || '';
      if ('address' in rawBody && rawBody.address !== undefined) {
        if (rawBody.address === null) {
          nextAddress = '';
        } else if (typeof rawBody.address !== 'string') {
          return res.status(400).json({ error: 'La dirección debe ser un texto válido.' });
        } else {
          const trimmedAddr = rawBody.address.trim();
          if (trimmedAddr.length > 280) {
            return res.status(400).json({
              error: 'La dirección no puede exceder los 280 caracteres.',
            });
          }
          nextAddress = trimmedAddr;
        }
      }

      // 4. Optional notes (trimmed, max 1200 chars)
      let nextNotes = current.notes || '';
      if ('notes' in rawBody && rawBody.notes !== undefined) {
        if (rawBody.notes === null) {
          nextNotes = '';
        } else if (typeof rawBody.notes !== 'string') {
          return res.status(400).json({ error: 'Las notas deben ser un texto válido.' });
        } else {
          const trimmedNotes = rawBody.notes.trim();
          if (trimmedNotes.length > 1200) {
            return res.status(400).json({
              error: 'Las notas no pueden exceder los 1200 caracteres.',
            });
          }
          nextNotes = trimmedNotes;
        }
      }

      // 5. Optional leadSourceType & eventId
      let nextLeadSourceType = current.leadSourceType || 'general';
      let nextEventId = current.eventId ?? null;
      let nextEventName = current.eventName ?? null;

      const hasSourceType = 'leadSourceType' in rawBody && rawBody.leadSourceType !== undefined;
      const hasEventId = 'eventId' in rawBody && rawBody.eventId !== undefined;

      if (hasSourceType || hasEventId) {
        let requestedSourceType = nextLeadSourceType;
        if (hasSourceType) {
          const rawSource =
            typeof rawBody.leadSourceType === 'string'
              ? rawBody.leadSourceType.trim().toLowerCase()
              : '';
          if (!VALID_LEAD_SOURCE_TYPES.has(rawSource)) {
            return res.status(400).json({
              error: 'El origen del prospecto debe ser "general" o "event".',
            });
          }
          requestedSourceType = rawSource;
        } else if (hasEventId) {
          requestedSourceType =
            rawBody.eventId === null || rawBody.eventId === '' ? 'general' : 'event';
        }

        if (requestedSourceType === 'general') {
          nextLeadSourceType = 'general';
          nextEventId = null;
          nextEventName = null;
        } else {
          const cleanEventId =
            typeof rawBody.eventId === 'string' ? rawBody.eventId.trim() : '';
          if (!cleanEventId) {
            return res.status(400).json({
              error: 'Debes seleccionar un evento válido para un prospecto de evento.',
            });
          }
          const allEvents = Array.isArray(store.events)
            ? store.events.map(normalizeEventRecord).filter(Boolean)
            : [];
          const matchedEvent = allEvents.find((ev) => ev.id === cleanEventId) || null;
          if (!matchedEvent) {
            return res.status(400).json({ error: 'El evento seleccionado no existe.' });
          }
          if (matchedEvent.active === false && matchedEvent.id !== current.eventId) {
            return res.status(400).json({ error: 'El evento seleccionado está inactivo.' });
          }
          const eventLeaderId = getEffectiveEventLeaderId(matchedEvent, accounts);
          if (eventLeaderId && currentLeadLeaderId && eventLeaderId !== currentLeadLeaderId) {
            if (!isAiManager) {
              const withinLiderScope =
                liderCanCrossDist && liderEligibleOrgIds && liderEligibleOrgIds.has(eventLeaderId);
              if (!withinLiderScope) {
                return res.status(403).json({
                  error: 'Acceso denegado. El evento seleccionado pertenece a otra organización.',
                });
              }
            }
            return res.status(400).json({
              error: 'El evento seleccionado no pertenece a la organización del prospecto.',
            });
          }
          nextLeadSourceType = 'event';
          nextEventId = matchedEvent.id;
          nextEventName = matchedEvent.name;
        }
      }

      // 6. Optional qualification safe merge (NEVER overwrite workflow/scoring keys)
      let nextQualification = current.qualification ? { ...current.qualification } : null;
      let explicitTeleRatingHandled = false;
      if ('qualification' in rawBody && rawBody.qualification !== undefined && rawBody.qualification !== null) {
        if (typeof rawBody.qualification !== 'object' || Array.isArray(rawBody.qualification)) {
          return res.status(400).json({
            error: 'Los datos de cualificación deben enviarse como un objeto válido.',
          });
        }
        const rawQual = rawBody.qualification;
        const mergedQual =
          current.qualification && typeof current.qualification === 'object'
            ? { ...current.qualification }
            : {};

        if ('whoCooks' in rawQual && rawQual.whoCooks !== undefined) {
          if (rawQual.whoCooks === null || rawQual.whoCooks === '') {
            mergedQual.whoCooks = null;
          } else if (typeof rawQual.whoCooks === 'string') {
            const val = rawQual.whoCooks.trim().toLowerCase();
            if (!VALID_HOUSEHOLD_ROLES.has(val)) {
              return res.status(400).json({ error: 'Valor inválido para quién cocina.' });
            }
            mergedQual.whoCooks = val;
          } else {
            return res.status(400).json({ error: 'Valor inválido para quién cocina.' });
          }
        }

        if ('householdWorkStatus' in rawQual && rawQual.householdWorkStatus !== undefined) {
          const parsedWork = parseStrictQualificationEnum(
            rawQual.householdWorkStatus,
            VALID_HOUSEHOLD_WORK_STATUSES
          );
          if (!parsedWork.ok) {
            return res.status(400).json({
              error: 'Valor inválido para situación laboral en el hogar.',
            });
          }
          mergedQual.householdWorkStatus = parsedWork.value;
        }

        if ('waterSource' in rawQual && rawQual.waterSource !== undefined) {
          const parsedWater = parseStrictQualificationEnum(rawQual.waterSource, VALID_WATER_SOURCES);
          if (!parsedWater.ok) {
            return res.status(400).json({
              error: 'Valor inválido para fuente de agua en el hogar.',
            });
          }
          mergedQual.waterSource = parsedWater.value;
        }

        if ('telemarketingRating' in rawQual && rawQual.telemarketingRating !== undefined) {
          const parsedRating = parseStrictTelemarketingRating(rawQual.telemarketingRating);
          if (!parsedRating.ok) {
            return res.status(400).json({
              error:
                'La calificación de Telemarketing debe ser un número entero del 1 al 5 o null.',
            });
          }
          explicitTeleRatingHandled = true;
          if (parsedRating.value !== null) {
            mergedQual.telemarketingRating = parsedRating.value;
            mergedQual.telemarketingRatedBy =
              session.displayName || session.user || getRoleDisplayLabelEs(session.role);
            mergedQual.telemarketingRatedAt = new Date().toISOString();
          } else {
            mergedQual.telemarketingRating = null;
            mergedQual.telemarketingRatedBy = null;
            mergedQual.telemarketingRatedAt = null;
          }
        }

        if ('preferredTimeSlot' in rawQual && rawQual.preferredTimeSlot !== undefined) {
          if (rawQual.preferredTimeSlot === null || rawQual.preferredTimeSlot === '') {
            mergedQual.preferredTimeSlot = null;
          } else if (typeof rawQual.preferredTimeSlot === 'string') {
            const val = rawQual.preferredTimeSlot.trim().toLowerCase();
            if (!VALID_TIME_SLOTS.has(val)) {
              return res.status(400).json({ error: 'Valor inválido para horario preferido.' });
            }
            mergedQual.preferredTimeSlot = val;
          } else {
            return res.status(400).json({ error: 'Valor inválido para horario preferido.' });
          }
        }

        if ('decisionMaker' in rawQual && rawQual.decisionMaker !== undefined) {
          if (rawQual.decisionMaker === null || rawQual.decisionMaker === '') {
            mergedQual.decisionMaker = null;
          } else if (typeof rawQual.decisionMaker === 'string') {
            const val = rawQual.decisionMaker.trim().toLowerCase();
            if (!VALID_HOUSEHOLD_ROLES.has(val)) {
              return res.status(400).json({ error: 'Valor inválido para toma de decisiones.' });
            }
            mergedQual.decisionMaker = val;
          } else {
            return res.status(400).json({ error: 'Valor inválido para toma de decisiones.' });
          }
        }

        if ('usCreditEstablished' in rawQual && rawQual.usCreditEstablished !== undefined) {
          if (rawQual.usCreditEstablished === null || rawQual.usCreditEstablished === '') {
            mergedQual.usCreditEstablished = null;
            mergedQual.usCreditLabel = null;
          } else if (typeof rawQual.usCreditEstablished === 'string') {
            const val = rawQual.usCreditEstablished.trim().toLowerCase();
            if (!(val in US_CREDIT_ESTABLISHED_LABELS)) {
              return res.status(400).json({
                error: 'Valor inválido para estado de crédito en EE. UU.',
              });
            }
            mergedQual.usCreditEstablished = val;
            mergedQual.usCreditLabel = US_CREDIT_ESTABLISHED_LABELS[val];
          } else {
            return res.status(400).json({
              error: 'Valor inválido para estado de crédito en EE. UU.',
            });
          }
        }

        if ('usCreditScore' in rawQual && rawQual.usCreditScore !== undefined) {
          if (rawQual.usCreditScore === null || rawQual.usCreditScore === '') {
            mergedQual.usCreditScore = null;
          } else if (typeof rawQual.usCreditScore === 'boolean') {
            return res.status(400).json({
              error: 'El puntaje de crédito debe ser un número entero entre 300 y 850.',
            });
          } else {
            const parsedScore =
              typeof rawQual.usCreditScore === 'number'
                ? rawQual.usCreditScore
                : Number(String(rawQual.usCreditScore).trim());
            if (!Number.isInteger(parsedScore) || parsedScore < 300 || parsedScore > 850) {
              return res.status(400).json({
                error: 'El puntaje de crédito debe ser un número entero entre 300 y 850.',
              });
            }
            mergedQual.usCreditScore = parsedScore;
          }
        }

        if ('usesGoldenTicket' in rawQual && rawQual.usesGoldenTicket !== undefined) {
          if (rawQual.usesGoldenTicket === null) {
            mergedQual.usesGoldenTicket = null;
          } else if (typeof rawQual.usesGoldenTicket === 'boolean') {
            mergedQual.usesGoldenTicket = rawQual.usesGoldenTicket;
          } else {
            return res.status(400).json({
              error: 'Valor inválido para Boleto Dorado.',
            });
          }
        }

        if ('goldenTicketArticles' in rawQual && rawQual.goldenTicketArticles !== undefined) {
          if (rawQual.goldenTicketArticles === null) {
            mergedQual.goldenTicketArticles = null;
            mergedQual.goldenTicketArticle = null;
          } else if (Array.isArray(rawQual.goldenTicketArticles)) {
            const seen = new Set();
            const articles = [];
            for (const item of rawQual.goldenTicketArticles) {
              if (typeof item !== 'string') {
                return res.status(400).json({
                  error: 'Cada artículo del Boleto Dorado debe ser un texto válido.',
                });
              }
              const trimmed = item.trim().slice(0, 120);
              if (!trimmed) continue;
              const dedupeKey = trimmed.toLowerCase();
              if (seen.has(dedupeKey)) continue;
              seen.add(dedupeKey);
              articles.push(trimmed);
              if (articles.length >= 2) break;
            }
            mergedQual.goldenTicketArticles = articles.length > 0 ? articles : null;
            mergedQual.goldenTicketArticle = articles.length > 0 ? articles[0] : null;
          } else {
            return res.status(400).json({
              error: 'Los artículos del Boleto Dorado deben enviarse como una lista.',
            });
          }
        }

        if (
          ('usesGoldenTicket' in rawQual || 'goldenTicketArticles' in rawQual) &&
          mergedQual.usesGoldenTicket !== true
        ) {
          mergedQual.goldenTicketArticles = null;
          mergedQual.goldenTicketArticle = null;
        }

        if ('addressCoords' in rawQual && rawQual.addressCoords !== undefined) {
          if (rawQual.addressCoords === null) {
            mergedQual.addressCoords = null;
          } else if (
            rawQual.addressCoords &&
            typeof rawQual.addressCoords === 'object' &&
            !Array.isArray(rawQual.addressCoords)
          ) {
            const rawLat = rawQual.addressCoords.lat;
            const rawLng = rawQual.addressCoords.lng;
            if (
              rawLat === null ||
              rawLat === undefined ||
              rawLat === '' ||
              typeof rawLat === 'boolean' ||
              rawLng === null ||
              rawLng === undefined ||
              rawLng === '' ||
              typeof rawLng === 'boolean'
            ) {
              return res.status(400).json({
                error: 'Las coordenadas de dirección son inválidas.',
              });
            }
            const lat = Number(rawLat);
            const lng = Number(rawLng);
            if (
              !Number.isFinite(lat) ||
              !Number.isFinite(lng) ||
              lat < -90 ||
              lat > 90 ||
              lng < -180 ||
              lng > 180
            ) {
              return res.status(400).json({
                error: 'Las coordenadas de dirección están fuera de rango.',
              });
            }
            mergedQual.addressCoords = { lat, lng };
          } else {
            return res.status(400).json({
              error: 'Las coordenadas de dirección son inválidas.',
            });
          }
        }

        // Preserve protected operational metadata inside qualification (never drop on /details edit)
        if (current.hasDemo || current.hasOrder) {
          delete mergedQual.priorityLevel;
        } else if (current.priorityLevel !== null && current.priorityLevel !== undefined) {
          mergedQual.priorityLevel = current.priorityLevel;
        }
        if (
          !explicitTeleRatingHandled &&
          current.telemarketingRating !== null &&
          current.telemarketingRating !== undefined
        ) {
          mergedQual.telemarketingRating = current.telemarketingRating;
          if (current.telemarketingRatedBy) {
            mergedQual.telemarketingRatedBy = current.telemarketingRatedBy;
          }
          if (current.telemarketingRatedAt) {
            mergedQual.telemarketingRatedAt = current.telemarketingRatedAt;
          }
        }
        if (current.telemarketingNote) {
          mergedQual.telemarketingNote = current.telemarketingNote;
          if (current.telemarketingNoteBy) mergedQual.telemarketingNoteBy = current.telemarketingNoteBy;
          if (current.telemarketingNoteAt) mergedQual.telemarketingNoteAt = current.telemarketingNoteAt;
        }
        if (current.notInterestedReason) {
          mergedQual.notInterestedReason = current.notInterestedReason;
        }
        if (current.notInterestedAt) {
          mergedQual.notInterestedAt = current.notInterestedAt;
        }
        if (current.notInterestedBy) {
          mergedQual.notInterestedBy = current.notInterestedBy;
        }
        if (current.captureChannel) {
          mergedQual.captureChannel = current.captureChannel;
        }
        if (current.googleCalendarEventId) {
          mergedQual.googleCalendarEventId = current.googleCalendarEventId;
        }
        if (
          !('addressCoords' in rawQual) &&
          current.qualification &&
          current.qualification.addressCoords
        ) {
          mergedQual.addressCoords = current.qualification.addressCoords;
        }
        if (
          !('selectedGifts' in rawQual) &&
          Array.isArray(current.selectedGifts) &&
          current.selectedGifts.length > 0
        ) {
          mergedQual.selectedGifts = current.selectedGifts;
        }

        nextQualification = sanitizeQualification(mergedQual);
      }

      // 6b. Optional multi-gift / single-gift update (selectedGiftIds / selectedGifts / giftId)
      let nextGiftId = current.giftId ?? null;
      let nextGiftName = current.giftName ?? null;
      let nextGiftVisualKey = current.giftVisualKey ?? null;
      let nextSelectedGifts =
        Array.isArray(current.selectedGifts) && current.selectedGifts.length > 0
          ? current.selectedGifts
          : null;

      const hasSelectedGiftIds =
        'selectedGiftIds' in rawBody && rawBody.selectedGiftIds !== undefined;
      const hasSelectedGifts = 'selectedGifts' in rawBody && rawBody.selectedGifts !== undefined;
      const hasQualSelectedGifts =
        rawBody.qualification &&
        typeof rawBody.qualification === 'object' &&
        !Array.isArray(rawBody.qualification) &&
        'selectedGifts' in rawBody.qualification &&
        rawBody.qualification.selectedGifts !== undefined;
      const hasGiftId = 'giftId' in rawBody && rawBody.giftId !== undefined;
      const hasAnyGiftUpdate =
        hasSelectedGiftIds || hasSelectedGifts || hasQualSelectedGifts || hasGiftId;

      if (
        hasSelectedGiftIds &&
        rawBody.selectedGiftIds !== null &&
        !Array.isArray(rawBody.selectedGiftIds)
      ) {
        return res.status(400).json({ error: 'La lista de regalos seleccionados es inválida.' });
      }
      if (
        hasSelectedGifts &&
        rawBody.selectedGifts !== null &&
        !Array.isArray(rawBody.selectedGifts)
      ) {
        return res.status(400).json({ error: 'La lista de regalos seleccionados es inválida.' });
      }
      if (
        hasQualSelectedGifts &&
        rawBody.qualification.selectedGifts !== null &&
        !Array.isArray(rawBody.qualification.selectedGifts)
      ) {
        return res.status(400).json({ error: 'La lista de regalos seleccionados es inválida.' });
      }
      if (hasGiftId && rawBody.giftId !== null && typeof rawBody.giftId !== 'string') {
        return res.status(400).json({ error: 'El regalo seleccionado es inválido.' });
      }

      if (hasSelectedGiftIds || hasSelectedGifts || hasQualSelectedGifts) {
        const sanitizedMulti = resolveSelectedGiftsFromPayload(
          {
            selectedGiftIds: rawBody.selectedGiftIds,
            selectedGifts: rawBody.selectedGifts,
            qualificationSelectedGifts: hasQualSelectedGifts
              ? rawBody.qualification.selectedGifts
              : undefined,
          },
          store.gifts
        );
        if (sanitizedMulti.length > 0) {
          nextSelectedGifts = sanitizedMulti;
          nextGiftId = sanitizedMulti[0].id;
          nextGiftName = sanitizedMulti[0].name;
          nextGiftVisualKey = sanitizedMulti[0].visualKey;
        } else {
          nextSelectedGifts = null;
          nextGiftId = null;
          nextGiftName = null;
          nextGiftVisualKey = null;
        }
      } else if (hasGiftId) {
        const cleanGiftId = typeof rawBody.giftId === 'string' ? rawBody.giftId.trim() : '';
        if (!cleanGiftId) {
          nextSelectedGifts = null;
          nextGiftId = null;
          nextGiftName = null;
          nextGiftVisualKey = null;
        } else {
          const matchedGift = (store.gifts || []).find((g) => g && g.id === cleanGiftId) || null;
          if (matchedGift) {
            const sanitizedSingle = sanitizeSelectedGifts([matchedGift], store.gifts);
            nextSelectedGifts = sanitizedSingle.length > 0 ? sanitizedSingle : null;
            nextGiftId = matchedGift.id;
            nextGiftName = matchedGift.name;
            nextGiftVisualKey = VALID_VISUAL_KEYS.has(matchedGift.visualKey)
              ? matchedGift.visualKey
              : 'cutlery';
          } else if (cleanGiftId === current.giftId) {
            nextGiftId = current.giftId;
            nextGiftName = current.giftName ?? null;
            nextGiftVisualKey = current.giftVisualKey ?? null;
          } else {
            return res.status(400).json({ error: 'El regalo seleccionado no existe.' });
          }
        }
      }

      if (hasAnyGiftUpdate) {
        if (nextSelectedGifts && nextSelectedGifts.length > 0) {
          nextQualification = sanitizeQualification({
            ...(nextQualification && typeof nextQualification === 'object' ? nextQualification : {}),
            selectedGifts: nextSelectedGifts,
          });
        } else if (nextQualification && typeof nextQualification === 'object') {
          const clearedQual = { ...nextQualification, selectedGifts: null };
          nextQualification = sanitizeQualification(clearedQual);
        }
      } else if (
        current.selectedGifts &&
        Array.isArray(current.selectedGifts) &&
        current.selectedGifts.length > 0 &&
        nextQualification &&
        typeof nextQualification === 'object' &&
        !Array.isArray(nextQualification.selectedGifts)
      ) {
        nextQualification = {
          ...nextQualification,
          selectedGifts: current.selectedGifts,
        };
      }

      // 7. Build updatedLead preserving ALL immutable & workflow fields strictly intact
      const updatedLead = normalizeLeadRecord({
        ...current,
        name: cleanName,
        phone: cleanPhone,
        address: nextAddress,
        notes: nextNotes,
        giftId: nextGiftId,
        giftName: nextGiftName,
        giftVisualKey: nextGiftVisualKey,
        selectedGifts: nextSelectedGifts,
        leadSourceType: nextLeadSourceType,
        eventId: nextEventId,
        eventName: nextEventName,
        qualification: nextQualification,
        ...(explicitTeleRatingHandled
          ? {
              telemarketingRating: nextQualification?.telemarketingRating ?? null,
              telemarketingRatedBy: nextQualification?.telemarketingRatedBy ?? null,
              telemarketingRatedAt: nextQualification?.telemarketingRatedAt ?? null,
            }
          : {}),
      });

      const enrichedUpdatedLead = {
        ...updatedLead,
        leaderAccountId: currentLeadLeaderId,
      };

      // 8. Build Spanish audit log summary listing changed fields
      const changedFields = [];
      if ((current.name || '') !== updatedLead.name) changedFields.push('nombre');
      if ((current.phone || '') !== updatedLead.phone) changedFields.push('teléfono');
      if ((current.address || '') !== (updatedLead.address || '')) changedFields.push('dirección');
      if (
        (current.giftId ?? null) !== (updatedLead.giftId ?? null) ||
        JSON.stringify(current.selectedGifts ?? null) !==
          JSON.stringify(updatedLead.selectedGifts ?? null)
      ) {
        changedFields.push('regalos');
      }
      if (
        (current.leadSourceType || 'general') !== (updatedLead.leadSourceType || 'general') ||
        (current.eventId ?? null) !== (updatedLead.eventId ?? null)
      ) {
        changedFields.push('origen/evento');
      }
      if (
        JSON.stringify(current.qualification ?? null) !==
        JSON.stringify(updatedLead.qualification ?? null)
      ) {
        changedFields.push('cualificación');
      }
      if ((current.notes || '') !== (updatedLead.notes || '')) changedFields.push('notas');

      const roleLabel = getRoleDisplayLabelEs(session.role);
      const actor = buildActorFromSession(session, session.role, roleLabel);
      const changedFieldsLabel =
        changedFields.length > 0 ? changedFields.join(', ') : 'sin cambios en campos';
      const editActivity = {
        action: 'lead_edited',
        category: 'leads',
        ...actor,
        leaderAccountId: currentLeadLeaderId,
        summary: `${actor.actorName} editó los datos del prospecto "${updatedLead.name}" (${updatedLead.claimCode || updatedLead.id}): ${changedFieldsLabel}.`,
        fromState: formatLeadCategoryLabel(current.category),
        toState: changedFields.length > 0 ? changedFieldsLabel : 'Sin cambios',
        targetType: 'lead',
        targetId: updatedLead.id,
        targetLabel: `${updatedLead.name} (${updatedLead.claimCode || updatedLead.id})`,
        metadata: {
          claimCode: updatedLead.claimCode || null,
          changedFields: changedFields.join(', '),
          previousName: current.name || null,
          nextName: updatedLead.name,
          leadSourceType: updatedLead.leadSourceType || 'general',
          eventId: updatedLead.eventId ?? null,
          eventName: updatedLead.eventName ?? null,
          editedOutsideNullState: !wasInNullState,
        },
      };

      // 9. Persist cleanly in Supabase OR local JSON (ZERO new SQL columns)
      if (USE_SUPABASE) {
        const prevWf = memoryLeadWorkflowStates.get(id) || {};
        memoryLeadWorkflowStates.set(id, {
          ...prevWf,
          leaderAccountId: currentLeadLeaderId,
          leadSourceType: updatedLead.leadSourceType || 'general',
          eventId: updatedLead.eventId ?? null,
          eventName: updatedLead.eventName ?? null,
        });
        saveSupabaseOverlay();
        await supabaseWriteWithOptionalColumns(
          `leads?id=eq.${encodeURIComponent(id)}`,
          'PATCH',
          { Prefer: 'return=minimal' },
          {
            name: updatedLead.name,
            phone: updatedLead.phone,
            address: updatedLead.address || '',
            notes: updatedLead.notes || '',
            gift_id: updatedLead.giftId ?? null,
            gift_name: updatedLead.giftName ?? null,
            gift_visual_key: updatedLead.giftVisualKey ?? null,
            lead_source_type: updatedLead.leadSourceType || 'general',
            event_id: updatedLead.eventId ?? null,
            event_name: updatedLead.eventName ?? null,
            qualification: updatedLead.qualification ?? null,
          },
          ['lead_source_type', 'event_id', 'event_name']
        );
        const recordedEditAct = await recordActivityLog(editActivity);
        store.leads[index] = updatedLead;
        applyPostMutationLogsToStore(store, { activities: [recordedEditAct] });
        primeSupabaseStoreCache(store);
        return res.json({
          ok: true,
          lead: enrichedUpdatedLead,
          state: sanitizeStateForClient(store, session, session.role, accounts),
        });
      }

      store.leads[index] = updatedLead;
      await recordActivityLog(editActivity, { store });
      writeStore(store);
      return res.json({
        ok: true,
        lead: enrichedUpdatedLead,
        state: sanitizeStateForClient(store, session, session.role, accounts),
      });
    } catch (err) {
      logServerError('PATCH /api/leads/:id/details', err);
      return res.status(503).json({ error: 'No se pudo editar el prospecto.' });
    }
  });
});

// ----------------------------------------------------------------------------
// AI Manager-Exclusive Lead Reset (POST /api/ai-manager/leads/:id/reset)
// Resets a prospect's workflow back to neutral/null state (no Reposo, no Cita,
// no Demo, no Orden, unlocked) while preserving identity, qualification answers,
// gift, claimCode, and attribution.
// ----------------------------------------------------------------------------
app.post('/api/ai-manager/leads/:id/reset', requireAiManagerRole, async (req, res) => {
  applyNoStoreHeaders(res);
  const { id } = req.params;
  const session = req.dsbSession;

  return withStoreMutationLock(async () => {
    try {
      const [store, accounts] = await Promise.all([getActiveStore(), fetchAllAuthAccounts()]);
      const index = store.leads.findIndex((item) => item.id === id);
      if (index === -1) {
        return res.status(404).json({ error: 'Prospecto no encontrado.' });
      }

      const current = normalizeLeadRecord(store.leads[index]);
      const currentLeadLeaderId = getEffectiveLeadLeaderId(current, accounts, store.referrers || []);
      if (current.googleCalendarEventId) {
        await syncLeadAppointmentToGoogleCalendar(current, store, accounts, { forceDelete: true });
      }
      const prevQual =
        current.qualification && typeof current.qualification === 'object'
          ? { ...current.qualification }
          : null;

      if (prevQual) {
        delete prevQual.appointmentTime;
        delete prevQual.scheduledInHot;
        delete prevQual.reposoReason;
        delete prevQual.reposoHistory;
        delete prevQual.notInterestedReason;
        delete prevQual.notInterestedAt;
        delete prevQual.notInterestedBy;
        delete prevQual.priorityLevel;
        delete prevQual.googleCalendarEventId;
      }

      const nextQualification =
        prevQual && Object.keys(prevQual).length > 0 ? sanitizeQualification(prevQual) : null;

      const resetLead = normalizeLeadRecord({
        ...current,
        called: false,
        calledAt: null,
        calledBy: null,
        callOutcome: 'pending',
        scheduledAt: null,
        category: 'none',
        hasDemo: false,
        hasOrder: false,
        orderAmount: null,
        orderVerificationStatus: 'none',
        orderVerifiedAt: null,
        orderVerifiedBy: null,
        appointmentDate: null,
        appointmentSlot: null,
        appointmentTime: null,
        scheduledInHot: false,
        sellerLocked: false,
        sellerConfirmedAt: null,
        sellerConfirmedBy: null,
        promoCodeInvalidated: false,
        promoCodeInvalidatedAt: null,
        reposoReason: null,
        reposoHistory: [],
        notInterestedReason: null,
        notInterestedAt: null,
        notInterestedBy: null,
        priorityLevel: null,
        googleCalendarEventId: null,
        qualification: nextQualification,
        leaderAccountId: current.leaderAccountId ?? currentLeadLeaderId ?? null,
      });

      const enrichedResetLead = {
        ...resetLead,
        leaderAccountId: currentLeadLeaderId,
      };

      const actor = buildActorFromSession(session, 'ai_manager', 'AI Manager');
      const prevStateLabel =
        current.callOutcome === 'not_interested'
          ? 'No Interesado'
          : current.callOutcome === 'not_scheduled'
            ? 'En Reposo'
            : formatLeadCategoryLabel(current.category);

      const resetActivity = {
        action: 'lead_reset',
        category: 'status',
        ...actor,
        leaderAccountId: currentLeadLeaderId,
        summary: `${actor.actorName} reseteó el prospecto "${resetLead.name}" (${resetLead.claimCode || resetLead.id}) a estado neutro (sin reposo, cita, demo ni orden).`,
        fromState: prevStateLabel,
        toState: 'Estado neutro',
        targetType: 'lead',
        targetId: resetLead.id,
        targetLabel: `${resetLead.name} (${resetLead.claimCode || resetLead.id})`,
        metadata: {
          claimCode: resetLead.claimCode || null,
          previousCallOutcome: current.callOutcome || 'pending',
          previousCategory: current.category || 'none',
          previousHasDemo: Boolean(current.hasDemo),
          previousHasOrder: Boolean(current.hasOrder),
          previousOrderAmount: current.orderAmount ?? null,
        },
      };

      if (USE_SUPABASE) {
        const prevWf = memoryLeadWorkflowStates.get(id) || {};
        memoryLeadWorkflowStates.set(id, {
          ...prevWf,
          callOutcome: 'pending',
          calledAt: null,
          calledBy: null,
          scheduledAt: null,
          sellerLocked: false,
          sellerConfirmedAt: null,
          sellerConfirmedBy: null,
          leaderAccountId: resetLead.leaderAccountId ?? currentLeadLeaderId ?? null,
          ownerVendedorAccountId: resetLead.ownerVendedorAccountId ?? null,
          leadSourceType: resetLead.leadSourceType || 'general',
          eventId: resetLead.eventId ?? null,
          eventName: resetLead.eventName ?? null,
          appointmentDate: null,
          appointmentSlot: null,
          appointmentTime: null,
          scheduledInHot: false,
          hasDemo: false,
          hasOrder: false,
          orderVerificationStatus: 'none',
          orderVerifiedAt: null,
          orderVerifiedBy: null,
          notInterestedReason: null,
          notInterestedAt: null,
          notInterestedBy: null,
        });
        saveSupabaseOverlay();

        await supabaseWriteWithOptionalColumns(
          `leads?id=eq.${encodeURIComponent(id)}`,
          'PATCH',
          { Prefer: 'return=minimal' },
          {
            called: false,
            called_at: null,
            call_outcome: 'pending',
            called_by: null,
            scheduled_at: null,
            category: 'none',
            order_amount: null,
            qualification: resetLead.qualification ?? null,
            promo_code_invalidated: false,
            promo_code_invalidated_at: null,
            seller_locked: false,
            seller_confirmed_at: null,
            seller_confirmed_by: null,
            appointment_date: null,
            appointment_slot: null,
            has_demo: false,
            has_order: false,
            priority_level: null,
            order_verification_status: 'none',
            order_verified_at: null,
            order_verified_by: null,
          },
          [
            'promo_code_invalidated',
            'promo_code_invalidated_at',
            'call_outcome',
            'called_by',
            'scheduled_at',
            'seller_locked',
            'seller_confirmed_at',
            'seller_confirmed_by',
            'appointment_date',
            'appointment_slot',
            'has_demo',
            'has_order',
            'priority_level',
            'order_verification_status',
            'order_verified_at',
            'order_verified_by',
          ]
        );
        const recordedResetAct = await recordActivityLog(resetActivity);
        store.leads[index] = resetLead;
        applyPostMutationLogsToStore(store, { activities: [recordedResetAct] });
        primeSupabaseStoreCache(store);
        return res.json({
          ok: true,
          lead: enrichedResetLead,
          state: sanitizeStateForClient(store, session, session.role, accounts),
        });
      }

      store.leads[index] = resetLead;
      await recordActivityLog(resetActivity, { store });
      writeStore(store);
      return res.json({
        ok: true,
        lead: enrichedResetLead,
        state: sanitizeStateForClient(store, session, session.role, accounts),
      });
    } catch (err) {
      logServerError('POST /api/ai-manager/leads/:id/reset', err);
      return res.status(503).json({ error: 'No se pudo resetear el prospecto.' });
    }
  });
});

app.delete('/api/leads/:id', requireAdminRole, async (req, res) => {
  applyNoStoreHeaders(res);
  const { id } = req.params;
  return withStoreMutationLock(async () => {
    try {
      const [store, accounts] = await Promise.all([getActiveStore(), fetchAllAuthAccounts()]);
      const targetLead = store.leads.find((item) => item.id === id);
      if (!targetLead) {
        return res.status(404).json({ error: 'Prospecto no encontrado.' });
      }
      const targetLeadLeaderId = getEffectiveLeadLeaderId(targetLead, accounts, store.referrers || []);
      if (
        req.dsbSession.role !== 'ai_manager' &&
        targetLeadLeaderId &&
        targetLeadLeaderId !== req.dsbSession.userId
      ) {
        return res.status(403).json({
          error: 'Acceso denegado. Este prospecto pertenece a otro Distribuidor.',
        });
      }

      if (req.dsbSession.role !== 'ai_manager') {
        const headerPassword =
          typeof req.headers['x-admin-password'] === 'string'
            ? req.headers['x-admin-password']
            : '';
        const bodyPassword =
          typeof req.body?.adminPassword === 'string' ? req.body.adminPassword : '';
        const candidatePassword = bodyPassword || headerPassword;
        const roleLabel = req.dsbSession.role === 'lider' ? 'Propietario' : 'Distribuidor';
        const okPassword = await verifyLeaderPasswordWithRateLimit(req, res, {
          candidatePassword,
          targetLeaderId: req.dsbSession.userId,
          accounts,
          scope: 'admin_action',
          errorMessage: `Se requiere tu contraseña de ${roleLabel} o la del AI Manager para eliminar este prospecto.`,
          errorCode: 'ADMIN_PASSWORD_REQUIRED',
        });
        if (!okPassword) return;
      }

      const deleteRoleLabel = getRoleDisplayLabelEs(req.dsbSession.role);
      const deleteAuditAlert = {
        code: 'admin_audit_event',
        severity: 'medium',
        category: 'audit',
        title: `Prospecto eliminado por ${deleteRoleLabel}`,
        description: `${req.dsbSession?.displayName || req.dsbSession?.user || deleteRoleLabel} eliminó el prospecto "${targetLead.name}" (${targetLead.claimCode || targetLead.id}).`,
        actorRole: req.dsbSession.role,
        actorName: req.dsbSession?.displayName || req.dsbSession?.user || deleteRoleLabel,
        actorTag: req.dsbSession?.tag || null,
        leaderAccountId: targetLeadLeaderId,
        leadId: targetLead.id,
        leadName: targetLead.name,
        claimCode: targetLead.claimCode || null,
        phoneMasked: maskPhone(targetLead.phone),
        referralCode: targetLead.referralCode || null,
        ipMasked: maskIp(getClientIp(req)),
        metadata: {
          action: 'lead_deleted',
          category: targetLead.category || 'none',
        },
      };

      const deleteActivity = {
        action: 'lead_deleted',
        category: 'leads',
        ...buildActorFromSession(req.dsbSession, req.dsbSession.role || 'admin', deleteRoleLabel),
        leaderAccountId: targetLeadLeaderId,
        summary: `${req.dsbSession?.displayName || req.dsbSession?.user || deleteRoleLabel} eliminó el prospecto "${targetLead.name}" (${targetLead.claimCode || targetLead.id}).`,
        fromState:
          targetLead.callOutcome === 'not_interested'
            ? 'No Interesado'
            : formatLeadCategoryLabel(targetLead.category),
        toState: 'Eliminado',
        targetType: 'lead',
        targetId: targetLead.id,
        targetLabel: `${targetLead.name} (${targetLead.claimCode || targetLead.id})`,
        metadata: {
          claimCode: targetLead.claimCode || null,
          category: targetLead.category || 'none',
          referralCode: targetLead.referralCode || null,
        },
      };

      const normalizedTargetLead = normalizeLeadRecord(targetLead);
      if (normalizedTargetLead.googleCalendarEventId) {
        await syncLeadAppointmentToGoogleCalendar(normalizedTargetLead, store, accounts, {
          forceDelete: true,
          overrideLeaderId: targetLeadLeaderId,
        });
      }

      if (USE_SUPABASE) {
        await supabaseRest(`leads?id=eq.${encodeURIComponent(id)}`, { method: 'DELETE' });
        memoryLeadPromoStates.delete(id);
        memoryLeadWorkflowStates.delete(id);
        saveSupabaseOverlay();
        const [recordedDelAlert, recordedDelAct] = await Promise.all([
          recordSecurityAlert(deleteAuditAlert),
          recordActivityLog(deleteActivity),
        ]);
        store.leads = store.leads.filter((item) => item.id !== id);
        applyPostMutationLogsToStore(store, {
          alerts: [recordedDelAlert],
          activities: [recordedDelAct],
        });
        primeSupabaseStoreCache(store);
        return res.json({
          state: sanitizeStateForClient(store, req.dsbSession, req.dsbSession.role, accounts),
        });
      }

      store.leads = store.leads.filter((item) => item.id !== id);
      await recordSecurityAlert(deleteAuditAlert, { store });
      await recordActivityLog(deleteActivity, { store });
      writeStore(store);
      return res.json({
        state: sanitizeStateForClient(store, req.dsbSession, req.dsbSession.role, accounts),
      });
    } catch (err) {
      logServerError('DELETE /api/leads/:id', err);
      return res.status(503).json({ error: 'No se pudo eliminar el prospecto.' });
    }
  });
});

app.post('/api/gifts', requireAdminRole, async (req, res) => {
  if (!(await verifyCurrentAdminPasswordForMutation(req, res))) return;
  const { name, subtitle, usageTip, tag, visualKey, customImageUrl, accentColor, active, stockLabel, probability } =
    req.body || {};
  const cleanName = typeof name === 'string' ? name.trim() : '';
  if (cleanName.length < 2) {
    return res.status(400).json({ error: 'El nombre del regalo es obligatorio.' });
  }
  const giftImageCheck = sanitizeGiftImageUrl(customImageUrl);
  if (!giftImageCheck.ok) {
    return res.status(400).json({ error: giftImageCheck.error });
  }
  const safeAccentColor =
    typeof accentColor === 'string' && HEX_COLOR_RE.test(accentColor.trim())
      ? accentColor.trim()
      : '#C88A2B';

  return withStoreMutationLock(async () => {
    try {
      const [store, accounts] = await Promise.all([getActiveStore(), fetchAllAuthAccounts()]);
      const newGift = {
        id: generateId('gift'),
        name: cleanName.slice(0, 140),
        subtitle: typeof subtitle === 'string' && subtitle.trim() ? subtitle.trim().slice(0, 300) : 'Obsequio exclusivo Show de Cocina.',
        usageTip: typeof usageTip === 'string' ? usageTip.trim().slice(0, 400) : '',
        tag: typeof tag === 'string' && tag.trim() ? tag.trim().slice(0, 80) : 'Edición Especial',
        visualKey: VALID_VISUAL_KEYS.has(visualKey) ? visualKey : 'pot',
        customImageUrl: giftImageCheck.value,
        accentColor: safeAccentColor,
        active: active !== false,
        stockLabel: typeof stockLabel === 'string' && stockLabel.trim() ? stockLabel.trim().slice(0, 80) : 'Disponible',
        probability: sanitizeGiftProbability(probability, DEFAULT_GIFT_PROBABILITY),
      };

      const giftCreateActivity = {
        action: 'gift_changed',
        category: 'catalog',
        ...buildActorFromSession(req.dsbSession, 'admin', 'Administrador'),
        summary: `${req.dsbSession?.displayName || req.dsbSession?.user || 'Administrador'} agregó el obsequio "${newGift.name}" al catálogo.`,
        fromState: null,
        toState: 'Creado',
        targetType: 'gift',
        targetId: newGift.id,
        targetLabel: newGift.name,
        metadata: {
          operation: 'created',
          probability: newGift.probability,
        },
      };

      if (USE_SUPABASE) {
        memoryGiftUsageTips.set(newGift.id, newGift.usageTip);
        memoryGiftProbabilities.set(newGift.id, newGift.probability);
        saveSupabaseOverlay();
        await supabaseWriteWithOptionalColumns(
          'gifts',
          'POST',
          { Prefer: 'return=minimal' },
          {
            id: newGift.id,
            name: newGift.name,
            subtitle: newGift.subtitle,
            usage_tip: newGift.usageTip,
            tag: newGift.tag,
            visual_key: newGift.visualKey,
            custom_image_url: newGift.customImageUrl || null,
            accent_color: newGift.accentColor,
            active: newGift.active,
            stock_label: newGift.stockLabel,
            probability: newGift.probability,
            sort_order: Math.floor(Date.now() / 1000),
          },
          ['usage_tip', 'probability']
        );
        await recordActivityLog(giftCreateActivity);
        const updatedStore = await getActiveStore();
        return res.status(201).json({ gift: newGift, state: sanitizeStateForClient(updatedStore, req.dsbSession, 'admin', accounts) });
      }

      store.gifts.push(newGift);
      await recordActivityLog(giftCreateActivity, { store });
      writeStore(store);
      return res.status(201).json({ gift: newGift, state: sanitizeStateForClient(store, req.dsbSession, 'admin', accounts) });
    } catch (err) {
      logServerError('POST /api/gifts', err);
      return res.status(503).json({ error: 'No se pudo crear el regalo.' });
    }
  });
});

app.patch('/api/gifts/probabilities', requireAdminRole, async (req, res) => {
  if (!(await verifyCurrentAdminPasswordForMutation(req, res))) return;
  const { gifts: giftsInput, probabilities: probsInput } = req.body || {};
  const updatesById = new Map();

  if (Array.isArray(giftsInput)) {
    if (giftsInput.length > 200) {
      return res.status(400).json({ error: 'Demasiados regalos en una sola actualización (máximo 200).' });
    }
    for (const entry of giftsInput) {
      if (entry && typeof entry.id === 'string' && entry.id.trim()) {
        updatesById.set(entry.id.trim(), entry.probability);
      }
    }
  } else if (probsInput && typeof probsInput === 'object' && !Array.isArray(probsInput)) {
    const entries = Object.entries(probsInput);
    if (entries.length > 200) {
      return res.status(400).json({ error: 'Demasiados regalos en una sola actualización (máximo 200).' });
    }
    for (const [id, prob] of entries) {
      if (typeof id === 'string' && id.trim()) {
        updatesById.set(id.trim(), prob);
      }
    }
  }

  if (updatesById.size === 0) {
    return res.status(400).json({ error: 'Debes indicar las probabilidades de los regalos.' });
  }

  return withStoreMutationLock(async () => {
    try {
      const [store, accounts] = await Promise.all([getActiveStore(), fetchAllAuthAccounts()]);
      const updatedItems = [];
      const nextGifts = store.gifts.map((gift) => {
        const normalized = normalizeGiftRecord(gift, DEFAULT_GIFT_PROBABILITY);
        if (!updatesById.has(normalized.id)) {
          return normalized;
        }
        const nextProbability = sanitizeGiftProbability(
          updatesById.get(normalized.id),
          normalized.probability
        );
        const updatedGift = { ...normalized, probability: nextProbability };
        updatedItems.push(updatedGift);
        return updatedGift;
      });

      const probsActivity = {
        action: 'gift_changed',
        category: 'catalog',
        ...buildActorFromSession(req.dsbSession, 'admin', 'Administrador'),
        summary: `${req.dsbSession?.displayName || req.dsbSession?.user || 'Administrador'} actualizó las probabilidades de ${updatedItems.length} obsequio(s).`,
        fromState: null,
        toState: 'Probabilidades actualizadas',
        targetType: 'gift',
        targetId: null,
        targetLabel: 'Probabilidades de obsequios',
        metadata: {
          operation: 'probabilities',
          updatedCount: updatedItems.length,
        },
      };

      if (USE_SUPABASE) {
        for (const item of updatedItems) {
          memoryGiftProbabilities.set(item.id, item.probability);
        }
        saveSupabaseOverlay();
        for (const item of updatedItems) {
          try {
            await supabaseRest(`gifts?id=eq.${encodeURIComponent(item.id)}`, {
              method: 'PATCH',
              headers: { Prefer: 'return=minimal' },
              body: JSON.stringify({ probability: item.probability }),
            });
          } catch (err) {
            if (isMissingColumnError(err, ['probability'])) {
              break;
            }
            throw err;
          }
        }
        await recordActivityLog(probsActivity);
        const updatedStore = await getActiveStore();
        const sanitized = sanitizeStateForClient(updatedStore, req.dsbSession, 'admin', accounts);
        return res.json({ gifts: sanitized.gifts, state: sanitized });
      }

      store.gifts = nextGifts;
      await recordActivityLog(probsActivity, { store });
      writeStore(store);
      const sanitized = sanitizeStateForClient(store, req.dsbSession, 'admin', accounts);
      return res.json({ gifts: sanitized.gifts, state: sanitized });
    } catch (err) {
      logServerError('PATCH /api/gifts/probabilities', err);
      return res.status(503).json({ error: 'No se pudieron actualizar las probabilidades.' });
    }
  });
});

app.patch('/api/gifts/:id', requireAdminRole, async (req, res) => {
  if (!(await verifyCurrentAdminPasswordForMutation(req, res))) return;
  const { id } = req.params;
  return withStoreMutationLock(async () => {
    try {
      const [store, accounts] = await Promise.all([getActiveStore(), fetchAllAuthAccounts()]);
      const index = store.gifts.findIndex((g) => g.id === id);
      if (index === -1) {
        return res.status(404).json({ error: 'Regalo no encontrado.' });
      }

      const current = store.gifts[index];
      const updates = req.body || {};

      if (updates.active === false) {
        const otherActiveCount = store.gifts.filter((g) => g.id !== id && g.active).length;
        if (otherActiveCount < 1) {
          return res.status(400).json({ error: 'Debe quedar al menos un regalo activo para las tarjetas ocultas.' });
        }
      }

      const currentProbability = sanitizeGiftProbability(current.probability, DEFAULT_GIFT_PROBABILITY);
      const nextProbability =
        updates.probability !== undefined
          ? sanitizeGiftProbability(updates.probability, currentProbability)
          : currentProbability;

      let nextCustomImageUrl = current.customImageUrl;
      if (updates.customImageUrl !== undefined && !isAvatarProxyUrl(updates.customImageUrl)) {
        const giftImageCheck = sanitizeGiftImageUrl(updates.customImageUrl);
        if (!giftImageCheck.ok) {
          return res.status(400).json({ error: giftImageCheck.error });
        }
        nextCustomImageUrl = giftImageCheck.value;
      }

      const nextGift = {
        ...current,
        name: typeof updates.name === 'string' && updates.name.trim() ? updates.name.trim().slice(0, 140) : current.name,
        subtitle: typeof updates.subtitle === 'string' ? updates.subtitle.trim().slice(0, 300) : current.subtitle,
        usageTip:
          typeof updates.usageTip === 'string'
            ? updates.usageTip.trim().slice(0, 400)
            : typeof current.usageTip === 'string'
              ? current.usageTip
              : '',
        tag: typeof updates.tag === 'string' ? updates.tag.trim().slice(0, 80) : current.tag,
        visualKey: VALID_VISUAL_KEYS.has(updates.visualKey) ? updates.visualKey : current.visualKey,
        customImageUrl: nextCustomImageUrl,
        accentColor:
          typeof updates.accentColor === 'string' && HEX_COLOR_RE.test(updates.accentColor.trim())
            ? updates.accentColor.trim()
            : current.accentColor,
        active: typeof updates.active === 'boolean' ? updates.active : current.active,
        stockLabel:
          typeof updates.stockLabel === 'string' && updates.stockLabel.trim()
            ? updates.stockLabel.trim().slice(0, 80)
            : current.stockLabel,
        probability: nextProbability,
      };

      const giftUpdateActivity = {
        action: 'gift_changed',
        category: 'catalog',
        ...buildActorFromSession(req.dsbSession, 'admin', 'Administrador'),
        summary: `${req.dsbSession?.displayName || req.dsbSession?.user || 'Administrador'} actualizó el obsequio "${nextGift.name}".`,
        fromState: current.active ? 'Activo' : 'Inactivo',
        toState: nextGift.active ? 'Activo' : 'Inactivo',
        targetType: 'gift',
        targetId: nextGift.id,
        targetLabel: nextGift.name,
        metadata: {
          operation: 'updated',
          probability: nextGift.probability,
          active: Boolean(nextGift.active),
        },
      };

      if (USE_SUPABASE) {
        memoryGiftUsageTips.set(id, nextGift.usageTip);
        memoryGiftProbabilities.set(id, nextGift.probability);
        saveSupabaseOverlay();
        await supabaseWriteWithOptionalColumns(
          `gifts?id=eq.${encodeURIComponent(id)}`,
          'PATCH',
          { Prefer: 'return=minimal' },
          {
            name: nextGift.name,
            subtitle: nextGift.subtitle,
            usage_tip: nextGift.usageTip,
            tag: nextGift.tag,
            visual_key: nextGift.visualKey,
            custom_image_url: nextGift.customImageUrl || null,
            accent_color: nextGift.accentColor,
            active: nextGift.active,
            stock_label: nextGift.stockLabel,
            probability: nextGift.probability,
          },
          ['usage_tip', 'probability']
        );
        await recordActivityLog(giftUpdateActivity);
        const updatedStore = await getActiveStore();
        return res.json({ gift: nextGift, state: sanitizeStateForClient(updatedStore, req.dsbSession, 'admin', accounts) });
      }

      store.gifts[index] = nextGift;
      await recordActivityLog(giftUpdateActivity, { store });
      writeStore(store);
      return res.json({ gift: nextGift, state: sanitizeStateForClient(store, req.dsbSession, 'admin', accounts) });
    } catch (err) {
      logServerError('PATCH /api/gifts/:id', err);
      return res.status(503).json({ error: 'No se pudo actualizar el regalo.' });
    }
  });
});

app.delete('/api/gifts/:id', requireAdminRole, async (req, res) => {
  if (!(await verifyCurrentAdminPasswordForMutation(req, res))) return;
  const { id } = req.params;
  return withStoreMutationLock(async () => {
    try {
      const [store, accounts] = await Promise.all([getActiveStore(), fetchAllAuthAccounts()]);
      const target = store.gifts.find((g) => g.id === id);
      if (!target) {
        return res.status(404).json({ error: 'Regalo no encontrado.' });
      }
      const remaining = store.gifts.filter((g) => g.id !== id);
      if (remaining.filter((g) => g.active).length < 1) {
        return res.status(400).json({ error: 'Debe quedar al menos un regalo activo en el catálogo.' });
      }

      const giftDeleteActivity = {
        action: 'gift_changed',
        category: 'catalog',
        ...buildActorFromSession(req.dsbSession, 'admin', 'Administrador'),
        summary: `${req.dsbSession?.displayName || req.dsbSession?.user || 'Administrador'} eliminó el obsequio "${target.name}" del catálogo.`,
        fromState: 'Activo',
        toState: 'Eliminado',
        targetType: 'gift',
        targetId: target.id,
        targetLabel: target.name,
        metadata: {
          operation: 'deleted',
        },
      };

      if (USE_SUPABASE) {
        await supabaseRest(`gifts?id=eq.${encodeURIComponent(id)}`, { method: 'DELETE' });
        memoryGiftUsageTips.delete(id);
        memoryGiftProbabilities.delete(id);
        saveSupabaseOverlay();
        await recordActivityLog(giftDeleteActivity);
        const updatedStore = await getActiveStore();
        return res.json({ state: sanitizeStateForClient(updatedStore, req.dsbSession, 'admin', accounts) });
      }

      store.gifts = remaining;
      await recordActivityLog(giftDeleteActivity, { store });
      writeStore(store);
      return res.json({ state: sanitizeStateForClient(store, req.dsbSession, 'admin', accounts) });
    } catch (err) {
      logServerError('DELETE /api/gifts/:id', err);
      return res.status(503).json({ error: 'No se pudo eliminar el regalo.' });
    }
  });
});

app.post('/api/gifts/reset', requireAdminRole, async (req, res) => {
  applyNoStoreHeaders(res);
  if (!(await verifyCurrentAdminPasswordForMutation(req, res))) return;
  return withStoreMutationLock(async () => {
    try {
      const defaults = readDefaultStore();
      const accounts = await fetchAllAuthAccounts();

      if (USE_SUPABASE) {
        memoryGiftUsageTips.clear();
        memoryGiftProbabilities.clear();
        const rows = defaults.gifts.map((gift, idx) => {
          const probability = sanitizeGiftProbability(gift.probability, DEFAULT_GIFT_PROBABILITY);
          memoryGiftUsageTips.set(gift.id, gift.usageTip || '');
          memoryGiftProbabilities.set(gift.id, probability);
          return {
            id: gift.id,
            name: gift.name,
            subtitle: gift.subtitle,
            usage_tip: gift.usageTip || '',
            tag: gift.tag,
            visual_key: gift.visualKey,
            custom_image_url: gift.customImageUrl || null,
            accent_color: gift.accentColor,
            active: gift.active,
            stock_label: gift.stockLabel,
            probability,
            sort_order: idx + 1,
          };
        });
        saveSupabaseOverlay();
        await supabaseWriteWithOptionalColumns(
          'gifts',
          'POST',
          { Prefer: 'resolution=merge-duplicates,return=minimal' },
          rows,
          ['usage_tip', 'probability']
        );
        const defaultIds = defaults.gifts.map((g) => `"${g.id}"`).join(',');
        await supabaseRest(`gifts?id=not.in.(${encodeURIComponent(defaultIds)})`, {
          method: 'DELETE',
        });
        await recordActivityLog({
          action: 'gift_changed',
          category: 'catalog',
          ...buildActorFromSession(req.dsbSession, 'admin', 'Administrador'),
          summary: `${req.dsbSession?.displayName || req.dsbSession?.user || 'Administrador'} restauró el catálogo predeterminado de obsequios.`,
          fromState: null,
          toState: 'Restaurado',
          targetType: 'gift',
          targetId: null,
          targetLabel: 'Catálogo predeterminado',
          metadata: { operation: 'reset' },
        });
        const updatedStore = await getActiveStore();
        return res.json({ state: sanitizeStateForClient(updatedStore, req.dsbSession, 'admin', accounts) });
      }

      const store = ensureStore();
      store.gifts = defaults.gifts;
      await recordActivityLog(
        {
          action: 'gift_changed',
          category: 'catalog',
          ...buildActorFromSession(req.dsbSession, 'admin', 'Administrador'),
          summary: `${req.dsbSession?.displayName || req.dsbSession?.user || 'Administrador'} restauró el catálogo predeterminado de obsequios.`,
          fromState: null,
          toState: 'Restaurado',
          targetType: 'gift',
          targetId: null,
          targetLabel: 'Catálogo predeterminado',
          metadata: { operation: 'reset' },
        },
        { store }
      );
      writeStore(store);
      return res.json({ state: sanitizeStateForClient(store, req.dsbSession, 'admin', accounts) });
    } catch (err) {
      logServerError('POST /api/gifts/reset', err);
      return res.status(503).json({ error: 'No se pudo restaurar el catálogo predeterminado.' });
    }
  });
});

async function handleUpdateSettings(req, res) {
  applyNoStoreHeaders(res);
  if (!(await verifyCurrentAdminPasswordForMutation(req, res))) return;
  const updates = req.body && typeof req.body === 'object' && !Array.isArray(req.body) ? req.body : {};
  if (
    req.dsbSession.role === 'ai_manager' &&
    updates.processControls &&
    typeof updates.processControls === 'object' &&
    !Array.isArray(updates.processControls)
  ) {
    if (
      Object.prototype.hasOwnProperty.call(updates.processControls, 'aiManagerAccentColor') &&
      updates.processControls.aiManagerAccentColor !== undefined
    ) {
      const colorCheck = normalizeAiManagerAccentColor(updates.processControls.aiManagerAccentColor);
      if (!colorCheck.ok) {
        return res.status(400).json({ error: colorCheck.error });
      }
    }
    if (
      Object.prototype.hasOwnProperty.call(updates.processControls, 'roleAccentColors') &&
      updates.processControls.roleAccentColors !== undefined
    ) {
      const roleColorsCheck = validateRoleAccentColorsUpdate(
        updates.processControls.roleAccentColors
      );
      if (!roleColorsCheck.ok) {
        return res.status(400).json({ error: roleColorsCheck.error });
      }
    }
  }
  return withStoreMutationLock(async () => {
    try {
      const [store, accounts] = await Promise.all([getActiveStore(), fetchAllAuthAccounts()]);
      const nextSettings = {
        ...store.settings,
        advisorName:
          typeof updates.advisorName === 'string' && updates.advisorName.trim()
            ? updates.advisorName.trim()
            : store.settings.advisorName,
        hostTitle:
          typeof updates.hostTitle === 'string' && updates.hostTitle.trim()
            ? updates.hostTitle.trim()
            : store.settings.hostTitle,
        brandSubtitle:
          typeof updates.brandSubtitle === 'string' && updates.brandSubtitle.trim()
            ? updates.brandSubtitle.trim()
            : store.settings.brandSubtitle,
        defaultTicketAmount:
          typeof updates.defaultTicketAmount === 'number' && Number.isFinite(updates.defaultTicketAmount)
            ? Math.max(0, updates.defaultTicketAmount)
            : store.settings.defaultTicketAmount,
        requirePin: typeof updates.requirePin === 'boolean' ? updates.requirePin : store.settings.requirePin,
        giftTheme: VALID_GIFT_THEMES.has(updates.giftTheme)
          ? updates.giftTheme
          : store.settings.giftTheme || 'autumn',
        customBoxColor:
          typeof updates.customBoxColor === 'string' && /^#[0-9a-fA-F]{6}$/.test(updates.customBoxColor.trim())
            ? updates.customBoxColor.trim()
            : store.settings.customBoxColor || '#B84A27',
        showcaseStyle: VALID_SHOWCASE_STYLES.has(updates.showcaseStyle)
          ? updates.showcaseStyle
          : store.settings.showcaseStyle || 'luminous-gold',
        randomizeGifts:
          typeof updates.randomizeGifts === 'boolean'
            ? updates.randomizeGifts
            : typeof store.settings.randomizeGifts === 'boolean'
              ? store.settings.randomizeGifts
              : true,
        referralPrizeRule:
          updates.referralPrizeRule !== undefined
            ? sanitizeReferralPrizeRule(
                updates.referralPrizeRule,
                store.settings.referralPrizeRule || DEFAULT_REFERRAL_PRIZE_RULE
              )
            : sanitizeReferralPrizeRule(
                store.settings.referralPrizeRule,
                DEFAULT_REFERRAL_PRIZE_RULE
              ),
        processControls:
          req.dsbSession.role === 'ai_manager' && updates.processControls !== undefined
            ? sanitizeProcessControls(
                updates.processControls,
                store.settings.processControls || DEFAULT_PROCESS_CONTROLS
              )
            : sanitizeProcessControls(
                store.settings.processControls,
                DEFAULT_PROCESS_CONTROLS
              ),
      };

      const settingsActivity = {
        action: 'settings_updated',
        category: 'system',
        ...buildActorFromSession(req.dsbSession, 'admin', 'Administrador'),
        summary: `${req.dsbSession?.displayName || req.dsbSession?.user || 'Administrador'} actualizó la configuración general de la campaña.`,
        fromState: null,
        toState: 'Configuración guardada',
        targetType: 'settings',
        targetId: 'default',
        targetLabel: 'Configuración general',
        metadata: {
          showcaseStyle: nextSettings.showcaseStyle,
          randomizeGifts: Boolean(nextSettings.randomizeGifts),
          defaultTicketAmount: nextSettings.defaultTicketAmount,
        },
      };

      if (USE_SUPABASE) {
        memorySettingsFallback.showcaseStyle = nextSettings.showcaseStyle;
        memorySettingsFallback.randomizeGifts = nextSettings.randomizeGifts;
        memorySettingsFallback.referralPrizeRule = nextSettings.referralPrizeRule;
        if (req.dsbSession.role === 'ai_manager' && updates.processControls !== undefined) {
          memoryProcessControls = nextSettings.processControls;
          memorySettingsFallback.processControls = nextSettings.processControls;
        }
        saveSupabaseOverlay();
        await supabaseWriteWithOptionalColumns(
          'app_settings?id=eq.default',
          'PATCH',
          { Prefer: 'return=minimal' },
          {
            advisor_name: nextSettings.advisorName,
            host_title: nextSettings.hostTitle,
            brand_subtitle: nextSettings.brandSubtitle,
            default_ticket_amount: nextSettings.defaultTicketAmount,
            require_pin: nextSettings.requirePin,
            gift_theme: nextSettings.giftTheme,
            custom_box_color: nextSettings.customBoxColor,
            showcase_style: nextSettings.showcaseStyle,
            randomize_gifts: nextSettings.randomizeGifts,
            referral_prize_rule: nextSettings.referralPrizeRule,
            process_controls: nextSettings.processControls,
            updated_at: new Date().toISOString(),
          },
          [
            'gift_theme',
            'custom_box_color',
            'showcase_style',
            'randomize_gifts',
            'referral_prize_rule',
            'process_controls',
          ]
        );
        await recordActivityLog(settingsActivity);
        const updatedStore = await getActiveStore();
        const sanitized = sanitizeStateForClient(
          updatedStore,
          req.dsbSession,
          req.dsbSession.role,
          accounts
        );
        return res.json({ settings: sanitized.settings, state: sanitized });
      }

      store.settings = nextSettings;
      await recordActivityLog(settingsActivity, { store });
      writeStore(store);
      const sanitized = sanitizeStateForClient(store, req.dsbSession, req.dsbSession.role, accounts);
      return res.json({ settings: sanitized.settings, state: sanitized });
    } catch (err) {
      logServerError(`${req.method} /api/settings`, err);
      return res.status(503).json({ error: 'No se pudo guardar la configuración.' });
    }
  });
}

app.patch('/api/settings', requireAdminRole, handleUpdateSettings);
app.put('/api/settings', requireAdminRole, handleUpdateSettings);

// Admin-only QR Studio & History endpoints
function extractReferralCodeFromUrl(rawUrl) {
  if (typeof rawUrl !== 'string' || !rawUrl.trim()) return null;
  try {
    const parsed = new URL(rawUrl.trim(), 'https://placeholder.local');
    const fromSearch = parsed.searchParams.get('ref') || parsed.searchParams.get('r');
    if (fromSearch) {
      const normalized = normalizeReferralCode(fromSearch);
      if (normalized) return normalized;
    }
    if (parsed.hash && parsed.hash.includes('?')) {
      const hashQuery = parsed.hash.slice(parsed.hash.indexOf('?') + 1);
      const hashParams = new URLSearchParams(hashQuery);
      const fromHash = hashParams.get('ref') || hashParams.get('r');
      if (fromHash) {
        const normalized = normalizeReferralCode(fromHash);
        if (normalized) return normalized;
      }
    }
  } catch {
    // Ignore malformed URLs
  }
  return null;
}

function enforceRefParamOnUrl(rawUrl, tag) {
  const clean = typeof rawUrl === 'string' ? rawUrl.trim() : '';
  const isRelative = clean.startsWith('/') && !clean.startsWith('//');
  const parsed = new URL(clean || '/', 'https://placeholder.local');
  const keysToDelete = [];
  for (const key of parsed.searchParams.keys()) {
    const lower = key.toLowerCase();
    if (lower === 'ref' || lower === 'r' || lower === 'tag' || lower === 'qr') {
      keysToDelete.push(key);
    }
  }
  for (const key of keysToDelete) {
    parsed.searchParams.delete(key);
  }
  parsed.searchParams.set('ref', tag);
  if (isRelative) {
    return `${parsed.pathname}${parsed.search}${parsed.hash}`;
  }
  return parsed.toString();
}

async function handleGetQrHistory(req, res) {
  try {
    const [store, accounts] = await Promise.all([getActiveStore(), fetchAllAuthAccounts()]);
    const sanitized = sanitizeStateForClient(store, req.dsbSession, 'admin', accounts);
    return res.json({ qrHistory: sanitized.qrHistory });
  } catch (err) {
    logServerError('GET /api/qr', err);
    return res.status(503).json({ error: 'No se pudo consultar el historial de códigos QR.' });
  }
}

async function handleCreateQrCode(req, res) {
  const session = req.dsbSession;
  if (!session || (!isElevatedAdminRole(session.role) && session.role !== 'vendedor')) {
    if (session) {
      await recordSecurityAlert({
        code: 'rbac_unauthorized_attempt',
        severity: 'high',
        category: 'access',
        title: 'Intento no autorizado de creación de código QR',
        description: `${session.displayName || session.user} (${session.role}) intentó crear un código QR sin permisos.`,
        actorRole: session.role,
        actorName: session.displayName || session.user,
        actorTag: session.tag || null,
        ipMasked: maskIp(getClientIp(req)),
        metadata: {
          method: req.method,
          path: String(req.originalUrl || req.path || '').slice(0, 160),
          reason: 'qr_create_role_denied',
        },
      });
    }
    return res.status(403).json({
      error: 'Acceso denegado. Solo administradores y vendedores pueden generar códigos QR.',
    });
  }

  const {
    name,
    targetUrl,
    styleId,
    dotShape,
    foregroundColor,
    backgroundColor,
    includeLogo,
    frameText,
    referrerId,
    accountId,
    referralCode,
  } = req.body || {};

  const cleanName = typeof name === 'string' ? name.trim() : '';
  const cleanTargetUrl = typeof targetUrl === 'string' ? targetUrl.trim() : '';

  if (cleanName.length < 2) {
    return res.status(400).json({ error: 'El nombre del código QR debe tener al menos 2 caracteres.' });
  }
  if (!isValidQrTargetUrl(cleanTargetUrl)) {
    return res.status(400).json({ error: 'Ingresa una URL válida que comience con http://, https:// o /.' });
  }

  const cleanAccountId =
    typeof accountId === 'string' && accountId.trim() ? accountId.trim().slice(0, 120) : null;
  const cleanReferrerId =
    typeof referrerId === 'string' && referrerId.trim() ? referrerId.trim().slice(0, 120) : null;
  const cleanReferralCode = normalizeReferralCode(referralCode);

  if (!cleanAccountId && !cleanReferrerId && !cleanReferralCode) {
    return res.status(400).json({
      error: 'Debes seleccionar una cuenta activa de vendedor o un embajador activo para generar el código QR.',
    });
  }

  const cleanFrameText = typeof frameText === 'string' ? frameText.trim().slice(0, 120) : '';
  const validStyleId = VALID_QR_STYLE_IDS.has(styleId) ? styleId : 'classic-gold';

  return withStoreMutationLock(async () => {
    try {
      const [store, accounts] = await Promise.all([getActiveStore(), fetchAllAuthAccounts()]);
      const referrers = Array.isArray(store.referrers)
        ? store.referrers.map(normalizeReferrerRecord).filter(Boolean)
        : [];
      const nowIso = new Date().toISOString();
      const clientIp = getClientIp(req);
      const ipMasked = maskIp(clientIp);

      let matchedEmbajador = null;
      let targetAccount = null;

      if (cleanReferrerId) {
        const refMatch = referrers.find((r) => r.id === cleanReferrerId) || null;
        if (refMatch && refMatch.partnerType === 'embajador') {
          matchedEmbajador = refMatch;
        } else if (refMatch) {
          targetAccount =
            (refMatch.accountId && accounts.find((a) => a.id === refMatch.accountId)) ||
            accounts.find((a) => a.tag.toUpperCase() === refMatch.code.toUpperCase()) ||
            null;
        }
      } else if (cleanAccountId) {
        targetAccount = accounts.find((a) => a.id === cleanAccountId) || null;
      } else if (cleanReferralCode) {
        const refMatch = referrers.find((r) => r.code === cleanReferralCode) || null;
        if (refMatch && refMatch.partnerType === 'embajador') {
          matchedEmbajador = refMatch;
        } else if (refMatch) {
          targetAccount =
            (refMatch.accountId && accounts.find((a) => a.id === refMatch.accountId)) ||
            accounts.find((a) => a.tag.toUpperCase() === refMatch.code.toUpperCase()) ||
            null;
        } else {
          targetAccount =
            accounts.find((a) => a.role === 'vendedor' && a.tag.toUpperCase() === cleanReferralCode) ||
            null;
        }
      }

      let linkedPartner = null;
      let resolvedReferralCode = null;
      let resolvedAccountId = null;
      let resolvedLeaderAccountId = null;

      if (matchedEmbajador) {
        if (
          session.role === 'vendedor' &&
          matchedEmbajador.ownerVendedorAccountId !== session.userId
        ) {
          await recordSecurityAlert(
            {
              code: 'rbac_unauthorized_attempt',
              severity: 'high',
              category: 'access',
              title: 'Vendedor intentó generar QR para embajador ajeno',
              description: `${session.displayName || session.user} intentó generar un código QR para el embajador "${matchedEmbajador.name}" (${matchedEmbajador.code}) perteneciente a otro vendedor.`,
              actorRole: 'vendedor',
              actorName: session.displayName || session.user,
              actorTag: session.tag || null,
              referralCode: matchedEmbajador.code,
              ipMasked,
              metadata: {
                reason: 'vendedor_foreign_embajador_qr',
                targetEmbajadorId: matchedEmbajador.id,
              },
            },
            { store: USE_SUPABASE ? undefined : store }
          );
          return res.status(403).json({
            error: 'Acceso denegado. Solo puedes generar códigos QR para tu cuenta o tus propios embajadores.',
          });
        }
        const embLeaderId = getEffectiveReferrerLeaderId(matchedEmbajador, accounts);
        if (isOrgLeaderRole(session.role) && embLeaderId && embLeaderId !== session.userId) {
          return res.status(403).json({
            error: 'Acceso denegado. Este embajador pertenece a otro Distribuidor.',
          });
        }
        if (!matchedEmbajador.active) {
          return res.status(400).json({
            error: 'El embajador seleccionado está pausado o inactivo.',
          });
        }
        linkedPartner = matchedEmbajador;
        resolvedReferralCode = matchedEmbajador.code;
        resolvedAccountId = matchedEmbajador.ownerVendedorAccountId ?? null;
        resolvedLeaderAccountId = embLeaderId;
      } else {
        if (session.role === 'vendedor' && targetAccount && targetAccount.id !== session.userId) {
          await recordSecurityAlert(
            {
              code: 'rbac_unauthorized_attempt',
              severity: 'high',
              category: 'access',
              title: 'Vendedor intentó generar QR para otro vendedor',
              description: `${session.displayName || session.user} intentó generar un código QR para la cuenta "${targetAccount.displayName}" (${targetAccount.tag}).`,
              actorRole: 'vendedor',
              actorName: session.displayName || session.user,
              actorTag: session.tag || null,
              referralCode: targetAccount.tag,
              ipMasked,
              metadata: {
                reason: 'vendedor_foreign_account_qr',
                targetAccountId: targetAccount.id,
              },
            },
            { store: USE_SUPABASE ? undefined : store }
          );
          return res.status(403).json({
            error: 'Acceso denegado. Solo puedes generar códigos QR para tu propia cuenta o tus embajadores.',
          });
        }
        if (!targetAccount || targetAccount.role !== 'vendedor' || !targetAccount.active) {
          return res.status(400).json({
            error:
              'El código QR solo puede vincularse a una cuenta activa de vendedor o a un embajador activo.',
          });
        }
        const targetLeaderId = getEffectiveAccountLeaderId(targetAccount, accounts);
        if (isOrgLeaderRole(session.role) && targetLeaderId && targetLeaderId !== session.userId) {
          return res.status(403).json({
            error: 'Acceso denegado. Este vendedor pertenece a otro Distribuidor.',
          });
        }

        // Ensure synced ReferralPartner exists for this active vendedor account
        linkedPartner = await syncVendedorReferrer(store, targetAccount, { mode: 'upsert', accounts });
        resolvedReferralCode = targetAccount.tag;
        resolvedAccountId = targetAccount.id;
        resolvedLeaderAccountId = targetLeaderId;
      }

      const finalTargetUrl = enforceRefParamOnUrl(cleanTargetUrl, resolvedReferralCode);

      const newQr = {
        id: generateId('qr'),
        name: cleanName.slice(0, 120),
        targetUrl: finalTargetUrl,
        styleId: validStyleId,
        dotShape: VALID_QR_DOT_SHAPES.has(dotShape) ? dotShape : 'rounded',
        foregroundColor:
          typeof foregroundColor === 'string' && HEX_COLOR_RE.test(foregroundColor.trim())
            ? foregroundColor.trim()
            : '#22150E',
        backgroundColor:
          typeof backgroundColor === 'string' && HEX_COLOR_RE.test(backgroundColor.trim())
            ? backgroundColor.trim()
            : '#FFFDF9',
        includeLogo: typeof includeLogo === 'boolean' ? includeLogo : true,
        ...(cleanFrameText ? { frameText: cleanFrameText } : {}),
        referralCode: resolvedReferralCode,
        referrerId: linkedPartner ? linkedPartner.id : null,
        accountId: resolvedAccountId,
        leaderAccountId: resolvedLeaderAccountId,
        createdAt: nowIso,
      };

      const qrActor = buildActorFromSession(
        session,
        session.role,
        session.role === 'vendedor' ? 'Vendedor' : 'Administrador'
      );
      const qrCreateActivity = {
        action: 'qr_created',
        category: 'qr',
        ...qrActor,
        summary: `${qrActor.actorName} creó el código QR "${newQr.name}" (${newQr.referralCode}).`,
        fromState: null,
        toState: newQr.referralCode,
        targetType: 'qr',
        targetId: newQr.id,
        targetLabel: newQr.name,
        metadata: {
          referralCode: newQr.referralCode,
          referrerId: newQr.referrerId,
          accountId: newQr.accountId,
          styleId: newQr.styleId,
          partnerType: matchedEmbajador ? 'embajador' : 'vendedor',
        },
      };

      const stateAccounts = isElevatedAdminRole(session.role) ? accounts : [];

      if (USE_SUPABASE) {
        if (newQr.accountId) {
          memoryQrAccountIds.set(newQr.id, newQr.accountId);
          saveSupabaseOverlay();
        }
        try {
          await supabaseWriteWithOptionalColumns(
            'qr_codes',
            'POST',
            { Prefer: 'return=minimal' },
            {
              id: newQr.id,
              name: newQr.name,
              target_url: newQr.targetUrl,
              style_id: newQr.styleId,
              dot_shape: newQr.dotShape,
              foreground_color: newQr.foregroundColor,
              background_color: newQr.backgroundColor,
              include_logo: newQr.includeLogo,
              frame_text: cleanFrameText,
              referral_code: newQr.referralCode,
              referrer_id: newQr.referrerId,
              account_id: newQr.accountId,
              leader_account_id: newQr.leaderAccountId ?? null,
              created_at: newQr.createdAt,
            },
            ['referral_code', 'referrer_id', 'account_id', 'leader_account_id']
          );
          await recordActivityLog(qrCreateActivity);
          const updatedStore = await getActiveStore();
          const sanitized = sanitizeStateForClient(updatedStore, session, session.role, stateAccounts);
          return res.status(201).json({
            ok: true,
            qr: newQr,
            referrer: linkedPartner || null,
            qrHistory: sanitized.qrHistory,
            state: sanitized,
          });
        } catch (err) {
          if (!isMissingQrTableError(err)) throw err;
          addFallbackQrCode(newQr);
          await recordActivityLog(qrCreateActivity);
          const updatedStore = await getActiveStore();
          const sanitized = sanitizeStateForClient(
            { ...updatedStore, qrHistory: getFallbackQrHistory() },
            session,
            session.role,
            stateAccounts
          );
          return res.status(201).json({
            ok: true,
            qr: newQr,
            referrer: linkedPartner || null,
            qrHistory: sanitized.qrHistory,
            state: sanitized,
          });
        }
      }

      store.qrHistory = Array.isArray(store.qrHistory) ? store.qrHistory : [];
      store.qrHistory.unshift(newQr);
      await recordActivityLog(qrCreateActivity, { store });
      writeStore(store);
      const sanitized = sanitizeStateForClient(store, session, session.role, stateAccounts);
      return res.status(201).json({
        ok: true,
        qr: newQr,
        referrer: linkedPartner || null,
        qrHistory: sanitized.qrHistory,
        state: sanitized,
      });
    } catch (err) {
      logServerError('POST /api/qr', err);
      return res.status(503).json({ error: 'No se pudo guardar el código QR.' });
    }
  });
}

async function handleDeleteQrCode(req, res) {
  const { id } = req.params;
  return withStoreMutationLock(async () => {
    try {
      const [store, accounts] = await Promise.all([getActiveStore(), fetchAllAuthAccounts()]);
      const history = Array.isArray(store.qrHistory) ? store.qrHistory : [];
      const targetQr = history.find((item) => item.id === id);
      if (!targetQr) {
        return res.status(404).json({ error: 'Código QR no encontrado.' });
      }
      const qrLeaderId = getEffectiveQrLeaderId(targetQr, accounts, store.referrers || []);
      if (
        req.dsbSession.role !== 'ai_manager' &&
        qrLeaderId &&
        qrLeaderId !== req.dsbSession.userId
      ) {
        return res.status(403).json({ error: 'Acceso denegado. Este código QR pertenece a otro Distribuidor.' });
      }

      const qrDeleteActivity = {
        action: 'qr_deleted',
        category: 'qr',
        ...buildActorFromSession(req.dsbSession, 'admin', 'Administrador'),
        summary: `${req.dsbSession?.displayName || req.dsbSession?.user || 'Administrador'} eliminó el código QR "${targetQr.name}"${targetQr.referralCode ? ` (${targetQr.referralCode})` : ''}.`,
        fromState: targetQr.referralCode || null,
        toState: 'Eliminado',
        targetType: 'qr',
        targetId: targetQr.id,
        targetLabel: targetQr.name,
        metadata: {
          referralCode: targetQr.referralCode ?? null,
        },
      };

      if (USE_SUPABASE) {
        try {
          await supabaseRest(`qr_codes?id=eq.${encodeURIComponent(id)}`, { method: 'DELETE' });
          memoryQrAccountIds.delete(id);
          saveSupabaseOverlay();
          await recordActivityLog(qrDeleteActivity);
          const updatedStore = await getActiveStore();
          const sanitized = sanitizeStateForClient(updatedStore, req.dsbSession, 'admin', accounts);
          return res.json({ qrHistory: sanitized.qrHistory, state: sanitized });
        } catch (err) {
          if (!isMissingQrTableError(err)) throw err;
          removeFallbackQrCode(id);
          memoryQrAccountIds.delete(id);
          saveSupabaseOverlay();
          await recordActivityLog(qrDeleteActivity);
          const updatedStore = await getActiveStore();
          const sanitized = sanitizeStateForClient(
            { ...updatedStore, qrHistory: getFallbackQrHistory() },
            req.dsbSession,
            'admin',
            accounts
          );
          return res.json({ qrHistory: sanitized.qrHistory, state: sanitized });
        }
      }

      store.qrHistory = history.filter((item) => item.id !== id);
      await recordActivityLog(qrDeleteActivity, { store });
      writeStore(store);
      const sanitized = sanitizeStateForClient(store, req.dsbSession, 'admin', accounts);
      return res.json({ qrHistory: sanitized.qrHistory, state: sanitized });
    } catch (err) {
      logServerError('DELETE /api/qr/:id', err);
      return res.status(503).json({ error: 'No se pudo eliminar el código QR.' });
    }
  });
}

async function handleUpdateQrCode(req, res) {
  applyNoStoreHeaders(res);
  const session = req.dsbSession;
  if (!session || (session.role !== 'lider' && session.role !== 'ai_manager')) {
    return res.status(403).json({
      error: 'Acceso denegado. Solo Propietarios y AI Manager pueden editar códigos QR guardados.',
    });
  }

  const { id } = req.params;
  const updates = req.body && typeof req.body === 'object' && !Array.isArray(req.body) ? req.body : {};

  return withStoreMutationLock(async () => {
    try {
      const [store, accounts] = await Promise.all([getActiveStore(), fetchAllAuthAccounts()]);
      const history = Array.isArray(store.qrHistory) ? store.qrHistory : [];
      const qrIndex = history.findIndex((item) => item && item.id === id);
      if (qrIndex === -1) {
        return res.status(404).json({ error: 'Código QR no encontrado.' });
      }

      const targetQr = history[qrIndex];
      const referrers = Array.isArray(store.referrers)
        ? store.referrers.map(normalizeReferrerRecord).filter(Boolean)
        : [];
      const currentQrLeaderId = getEffectiveQrLeaderId(targetQr, accounts, referrers);
      const isAiManager = session.role === 'ai_manager';
      const liderEligibleOrgIds = !isAiManager
        ? getPropietarioEmbajadorQrEligibleOrgIds(
            session.userId,
            accounts,
            getAuthorizedCrossDistribuidorTransferIds(store)
          )
        : null;

      if (!isAiManager && currentQrLeaderId && !liderEligibleOrgIds.has(currentQrLeaderId)) {
        return res.status(403).json({
          error: 'Acceso denegado. Este código QR pertenece a otro Propietario o a una organización fuera de tu alcance.',
        });
      }

      if (!isAiManager) {
        const headerPassword =
          typeof req.headers['x-admin-password'] === 'string'
            ? req.headers['x-admin-password']
            : '';
        const bodyPassword =
          typeof updates.adminPassword === 'string' ? updates.adminPassword : '';
        const candidatePassword = bodyPassword || headerPassword;
        if (!candidatePassword) {
          return res.status(401).json({
            error: 'Se requiere tu contraseña de Propietario para editar este código QR.',
            code: 'ADMIN_PASSWORD_REQUIRED',
          });
        }
        const okPass = await verifyLeaderPasswordWithRateLimit(req, res, {
          candidatePassword,
          targetLeaderId: session.userId,
          accounts,
          scope: 'admin_action',
          errorMessage: 'Contraseña de Propietario incorrecta.',
          errorCode: 'INVALID_ADMIN_PASSWORD',
        });
        if (!okPass) return;
      }

      // Validate editable visual/text QR fields
      let nextName = targetQr.name;
      if (updates.name !== undefined) {
        const cleanName = typeof updates.name === 'string' ? updates.name.trim() : '';
        if (cleanName.length < 2 || cleanName.length > 120) {
          return res.status(400).json({
            error: 'El nombre del código QR debe tener entre 2 y 120 caracteres.',
          });
        }
        nextName = cleanName;
      }

      let nextFrameText = targetQr.frameText;
      if (updates.frameText !== undefined) {
        if (updates.frameText === null || updates.frameText === '') {
          nextFrameText = undefined;
        } else if (typeof updates.frameText === 'string') {
          const cleanFrame = updates.frameText.trim().slice(0, 120);
          nextFrameText = cleanFrame || undefined;
        } else {
          return res.status(400).json({ error: 'El texto del marco debe ser un texto válido.' });
        }
      }

      let nextStyleId = targetQr.styleId || 'classic-gold';
      if (updates.styleId !== undefined) {
        if (typeof updates.styleId !== 'string' || !VALID_QR_STYLE_IDS.has(updates.styleId)) {
          return res.status(400).json({ error: 'Estilo de código QR inválido.' });
        }
        nextStyleId = updates.styleId;
      }

      let nextDotShape = targetQr.dotShape || 'rounded';
      if (updates.dotShape !== undefined) {
        if (typeof updates.dotShape !== 'string' || !VALID_QR_DOT_SHAPES.has(updates.dotShape)) {
          return res.status(400).json({ error: 'Forma de puntos de QR inválida.' });
        }
        nextDotShape = updates.dotShape;
      }

      let nextForegroundColor = targetQr.foregroundColor || '#22150E';
      if (updates.foregroundColor !== undefined) {
        if (
          typeof updates.foregroundColor !== 'string' ||
          !HEX_COLOR_RE.test(updates.foregroundColor.trim())
        ) {
          return res.status(400).json({
            error: 'El color principal debe ser un color hexadecimal válido (ej. #22150E).',
          });
        }
        nextForegroundColor = updates.foregroundColor.trim();
      }

      let nextBackgroundColor = targetQr.backgroundColor || '#FFFDF9';
      if (updates.backgroundColor !== undefined) {
        if (
          typeof updates.backgroundColor !== 'string' ||
          !HEX_COLOR_RE.test(updates.backgroundColor.trim())
        ) {
          return res.status(400).json({
            error: 'El color de fondo debe ser un color hexadecimal válido (ej. #FFFDF9).',
          });
        }
        nextBackgroundColor = updates.backgroundColor.trim();
      }

      let nextIncludeLogo = targetQr.includeLogo !== false;
      if (updates.includeLogo !== undefined) {
        if (typeof updates.includeLogo !== 'boolean') {
          return res.status(400).json({ error: 'includeLogo debe ser booleano.' });
        }
        nextIncludeLogo = updates.includeLogo;
      }

      const qrCodeNorm = normalizeReferralCode(targetQr.referralCode);
      const linkedRefIndex = referrers.findIndex(
        (r) =>
          (targetQr.referrerId && r.id === targetQr.referrerId) ||
          Boolean(qrCodeNorm && normalizeReferralCode(r.code) === qrCodeNorm)
      );
      const linkedReferrer = linkedRefIndex !== -1 ? referrers[linkedRefIndex] : null;
      let updatedReferrer = linkedReferrer;

      let nextQrLeaderId = targetQr.leaderAccountId ?? currentQrLeaderId ?? null;
      let nextQrAccountId = targetQr.accountId ?? null;

      const wantsRelink =
        updates.leaderAccountId !== undefined || updates.ownerVendedorAccountId !== undefined;

      if (wantsRelink) {
        if (!linkedReferrer || linkedReferrer.partnerType !== 'embajador') {
          return res.status(400).json({
            error: 'Solo los códigos QR vinculados a un Embajador pueden cambiar de Propietario/Distribuidor o Vendedor.',
          });
        }

        const currentEmbLeaderId = getEffectiveReferrerLeaderId(linkedReferrer, accounts);
        let resolvedTargetLeaderId = currentEmbLeaderId;

        if (updates.leaderAccountId !== undefined) {
          const reqLeaderId =
            typeof updates.leaderAccountId === 'string' ? updates.leaderAccountId.trim() : '';
          if (!reqLeaderId) {
            return res.status(400).json({
              error: 'Debes seleccionar un Propietario o Distribuidor válido.',
            });
          }
          const targetLeaderAcc =
            accounts.find(
              (a) => a && a.id === reqLeaderId && isOrgLeaderRole(a.role) && a.active !== false
            ) || null;
          if (!targetLeaderAcc) {
            return res.status(400).json({
              error: 'El Propietario o Distribuidor seleccionado no existe o está inactivo.',
            });
          }
          if (!isAiManager && !liderEligibleOrgIds.has(targetLeaderAcc.id)) {
            return res.status(403).json({
              error: 'Acceso denegado. Solo puedes enlazar este QR a tu propia cuenta o a tus Distribuidores supervisados.',
            });
          }
          resolvedTargetLeaderId = targetLeaderAcc.id;
        }

        let nextOwnerId = linkedReferrer.ownerVendedorAccountId ?? null;
        let nextOwnerName = linkedReferrer.ownerVendedorName ?? null;
        let nextOwnerTag = linkedReferrer.ownerVendedorTag ?? null;

        if (updates.ownerVendedorAccountId !== undefined) {
          const reqOwnerId =
            typeof updates.ownerVendedorAccountId === 'string'
              ? updates.ownerVendedorAccountId.trim()
              : '';
          if (!reqOwnerId) {
            nextOwnerId = null;
            nextOwnerName = null;
            nextOwnerTag = null;
          } else {
            const ownerAcc =
              accounts.find(
                (a) => a && a.id === reqOwnerId && a.role === 'vendedor' && a.active !== false
              ) || null;
            if (!ownerAcc) {
              return res.status(400).json({
                error: 'El vendedor seleccionado no existe o está inactivo.',
              });
            }
            const ownerLeaderId = getEffectiveAccountLeaderId(ownerAcc, accounts);
            if (!isAiManager && ownerLeaderId && !liderEligibleOrgIds.has(ownerLeaderId)) {
              return res.status(403).json({
                error: 'Acceso denegado. El vendedor seleccionado pertenece a otra organización.',
              });
            }
            if (
              updates.leaderAccountId !== undefined &&
              ownerLeaderId &&
              resolvedTargetLeaderId &&
              ownerLeaderId !== resolvedTargetLeaderId
            ) {
              return res.status(400).json({
                error: 'El vendedor seleccionado no pertenece al Propietario o Distribuidor elegido.',
              });
            }
            if (updates.leaderAccountId === undefined && ownerLeaderId) {
              resolvedTargetLeaderId = ownerLeaderId;
            }
            nextOwnerId = ownerAcc.id;
            nextOwnerName = String(ownerAcc.displayName || ownerAcc.username || 'Vendedor')
              .trim()
              .slice(0, 120);
            nextOwnerTag = ownerAcc.tag || null;
          }
        } else if (
          resolvedTargetLeaderId &&
          resolvedTargetLeaderId !== currentEmbLeaderId &&
          nextOwnerId
        ) {
          const existingOwnerAcc = accounts.find((a) => a && a.id === nextOwnerId) || null;
          const existingOwnerLeader = existingOwnerAcc
            ? getEffectiveAccountLeaderId(existingOwnerAcc, accounts)
            : null;
          if (existingOwnerLeader !== resolvedTargetLeaderId) {
            nextOwnerId = null;
            nextOwnerName = null;
            nextOwnerTag = null;
          }
        }

        const resolvedLeaderAcc = resolvedTargetLeaderId
          ? accounts.find((a) => a && a.id === resolvedTargetLeaderId) || null
          : null;
        const resolvedLeaderName = resolvedTargetLeaderId
          ? resolvedLeaderAcc?.displayName || getLeaderNameById(resolvedTargetLeaderId, accounts)
          : null;

        updatedReferrer = normalizeReferrerRecord({
          ...linkedReferrer,
          accountId: null,
          partnerType: 'embajador',
          leaderAccountId: resolvedTargetLeaderId ?? null,
          leaderName: resolvedLeaderName ?? null,
          ownerVendedorAccountId: nextOwnerId,
          ownerVendedorName: nextOwnerName,
          ownerVendedorTag: nextOwnerTag,
          qrStyleId: nextStyleId,
        });

        nextQrLeaderId = updatedReferrer.leaderAccountId ?? null;
        nextQrAccountId = updatedReferrer.ownerVendedorAccountId ?? null;

        if (USE_SUPABASE) {
          cacheReferrerMeta(updatedReferrer);
          try {
            await supabaseWriteWithOptionalColumns(
              `referrers?id=eq.${encodeURIComponent(updatedReferrer.id)}`,
              'PATCH',
              { Prefer: 'return=minimal' },
              {
                partner_type: 'embajador',
                leader_account_id: updatedReferrer.leaderAccountId ?? null,
                leader_name: updatedReferrer.leaderName ?? null,
                owner_vendedor_account_id: updatedReferrer.ownerVendedorAccountId ?? null,
                owner_vendedor_name: updatedReferrer.ownerVendedorName ?? null,
                owner_vendedor_tag: updatedReferrer.ownerVendedorTag ?? null,
                qr_style_id: updatedReferrer.qrStyleId,
              },
              REFERRER_OPTIONAL_COLUMNS
            );
          } catch (err) {
            if (!isMissingReferrersTableError(err)) throw err;
            const fallback = getFallbackReferrers();
            const fbIdx = fallback.findIndex((p) => p.id === updatedReferrer.id);
            if (fbIdx !== -1) {
              fallback[fbIdx] = updatedReferrer;
              saveFallbackReferrers(fallback);
            }
          }
        } else {
          referrers[linkedRefIndex] = updatedReferrer;
          store.referrers = referrers;
        }

        await cascadeEmbajadorUpdatesToQrsAndLeads(store, {
          prevEmbajador: linkedReferrer,
          nextEmbajador: updatedReferrer,
          updateQrNameAndStyle: false,
          skipQrId: targetQr.id,
        });
      }

      const nextQr = {
        ...targetQr,
        name: nextName,
        styleId: nextStyleId,
        dotShape: nextDotShape,
        foregroundColor: nextForegroundColor,
        backgroundColor: nextBackgroundColor,
        includeLogo: nextIncludeLogo,
        ...(nextFrameText ? { frameText: nextFrameText } : {}),
        leaderAccountId: nextQrLeaderId,
        accountId: nextQrAccountId,
      };
      if (!nextFrameText) {
        delete nextQr.frameText;
      }

      const qrActor = buildActorFromSession(
        session,
        session.role,
        getRoleDisplayLabelEs(session.role)
      );
      const qrUpdateActivity = {
        action: 'qr_updated',
        category: 'qr',
        ...qrActor,
        leaderAccountId: nextQr.leaderAccountId ?? currentQrLeaderId ?? null,
        summary: `${qrActor.actorName} editó el código QR "${nextQr.name}"${nextQr.referralCode ? ` (${nextQr.referralCode})` : ''}.`,
        fromState: targetQr.name,
        toState: nextQr.name,
        targetType: 'qr',
        targetId: nextQr.id,
        targetLabel: nextQr.name,
        metadata: {
          referralCode: nextQr.referralCode ?? null,
          referrerId: nextQr.referrerId ?? null,
          styleId: nextQr.styleId,
          dotShape: nextQr.dotShape,
          leaderAccountId: nextQr.leaderAccountId ?? null,
          accountId: nextQr.accountId ?? null,
        },
      };

      if (USE_SUPABASE) {
        if (nextQr.accountId) {
          memoryQrAccountIds.set(nextQr.id, nextQr.accountId);
        } else {
          memoryQrAccountIds.delete(nextQr.id);
        }
        saveSupabaseOverlay();
        try {
          await supabaseWriteWithOptionalColumns(
            `qr_codes?id=eq.${encodeURIComponent(id)}`,
            'PATCH',
            { Prefer: 'return=minimal' },
            {
              name: nextQr.name,
              style_id: nextQr.styleId,
              dot_shape: nextQr.dotShape,
              foreground_color: nextQr.foregroundColor,
              background_color: nextQr.backgroundColor,
              include_logo: nextQr.includeLogo,
              frame_text: nextFrameText || null,
              account_id: nextQr.accountId ?? null,
              leader_account_id: nextQr.leaderAccountId ?? null,
            },
            ['account_id', 'leader_account_id']
          );
          await recordActivityLog(qrUpdateActivity);
          const updatedStore = await getActiveStore();
          const sanitized = sanitizeStateForClient(updatedStore, session, session.role, accounts);
          return res.json({
            ok: true,
            qr: nextQr,
            referrer: updatedReferrer || null,
            state: sanitized,
          });
        } catch (err) {
          if (!isMissingQrTableError(err)) throw err;
          if (Array.isArray(memoryQrFallback)) {
            memoryQrFallback = memoryQrFallback.map((item) =>
              item && item.id === id ? nextQr : item
            );
            if (!IS_VERCEL) {
              const local = ensureStore();
              local.qrHistory = memoryQrFallback;
              writeStore(local);
            }
          }
          await recordActivityLog(qrUpdateActivity);
          const updatedStore = await getActiveStore();
          const sanitized = sanitizeStateForClient(
            { ...updatedStore, qrHistory: getFallbackQrHistory() },
            session,
            session.role,
            accounts
          );
          return res.json({
            ok: true,
            qr: nextQr,
            referrer: updatedReferrer || null,
            state: sanitized,
          });
        }
      }

      store.qrHistory = history.map((item, idx) => (idx === qrIndex ? nextQr : item));
      await recordActivityLog(qrUpdateActivity, { store });
      writeStore(store);
      const sanitized = sanitizeStateForClient(store, session, session.role, accounts);
      return res.json({
        ok: true,
        qr: nextQr,
        referrer: updatedReferrer || null,
        state: sanitized,
      });
    } catch (err) {
      logServerError('PATCH /api/qr/:id', err);
      return res.status(503).json({ error: 'No se pudo actualizar el código QR.' });
    }
  });
}

app.get('/api/qr', requireDsbAuth, requireAdminRole, handleGetQrHistory);
app.post('/api/qr', requireDsbAuth, handleCreateQrCode);
app.patch('/api/qr/:id', requireDsbAuth, requireAdminRole, handleUpdateQrCode);
app.delete('/api/qr/:id', requireDsbAuth, requireAdminRole, handleDeleteQrCode);

app.get('/api/qr-codes', requireDsbAuth, requireAdminRole, handleGetQrHistory);
app.post('/api/qr-codes', requireDsbAuth, handleCreateQrCode);
app.patch('/api/qr-codes/:id', requireDsbAuth, requireAdminRole, handleUpdateQrCode);
app.delete('/api/qr-codes/:id', requireDsbAuth, requireAdminRole, handleDeleteQrCode);

// ----------------------------------------------------------------------------
// Referral QR / Ambassador Tracking & Timestamped Visit Endpoints
// ----------------------------------------------------------------------------

// Public: resolve referral code to safe public partner info (NEVER exposes phone, notes, or counts)
app.get('/api/referrals/resolve/:code', async (req, res) => {
  applyNoStoreHeaders(res);
  const normalizedCode = normalizeReferralCode(req.params.code);
  if (!normalizedCode) {
    return res.json({ ok: true, partner: null });
  }
  try {
    const [store, accounts] = await Promise.all([getActiveStore(), fetchAllAuthAccounts()]);
    const partner = (store.referrers || []).find((p) => p.code === normalizedCode) || null;
    if (partner) {
      return res.json({
        ok: true,
        partner: {
          id: partner.id,
          name: partner.name,
          code: partner.code,
          active: Boolean(partner.active),
          avatarUrl: partner.avatarUrl ?? null,
          emoji: partner.emoji ?? null,
          partnerType: partner.partnerType || 'vendedor',
          ownerVendedorName: partner.ownerVendedorName ?? null,
        },
      });
    }
    const vendedor =
      accounts.find((a) => a.role === 'vendedor' && a.tag.toUpperCase() === normalizedCode) || null;
    if (vendedor) {
      return res.json({
        ok: true,
        partner: {
          id: vendedor.id,
          name: vendedor.displayName,
          code: vendedor.tag,
          active: Boolean(vendedor.active),
          avatarUrl: vendedor.avatarUrl ?? null,
          emoji: null,
          partnerType: 'vendedor',
          ownerVendedorName: null,
        },
      });
    }
    return res.json({ ok: true, partner: null });
  } catch (err) {
    logServerError('GET /api/referrals/resolve/:code', err);
    return res.status(503).json({ error: 'No se pudo verificar el código de referido.' });
  }
});

// Public: record a timestamped visit to a referral QR link (with unique visitor deduplication)
app.post('/api/referrals/visit', async (req, res) => {
  applyNoStoreHeaders(res);
  const { code, visitorId } = req.body || {};
  const normalizedCode = normalizeReferralCode(code);
  if (!normalizedCode) {
    return res.json({ ok: true, counted: false, partner: null });
  }

  return withStoreMutationLock(async () => {
    try {
      const [store, accounts] = await Promise.all([getActiveStore(), fetchAllAuthAccounts()]);
      const referrers = Array.isArray(store.referrers) ? store.referrers : [];
      let index = referrers.findIndex((p) => p.code === normalizedCode);

      if (index === -1) {
        const vendedor =
          accounts.find(
            (a) => a.role === 'vendedor' && a.active && a.tag.toUpperCase() === normalizedCode
          ) || null;
        if (vendedor) {
          const synced = await syncVendedorReferrer(store, vendedor, { mode: 'upsert' });
          if (synced) {
            referrers.unshift(synced);
            index = 0;
          }
        }
      }

      if (index === -1 || referrers[index].active !== true) {
        return res.json({ ok: true, counted: false, partner: null });
      }

      const partner = referrers[index];
      const clientIp = getClientIp(req);
      let visitorKey =
        typeof visitorId === 'string' && visitorId.trim() ? visitorId.trim().slice(0, 128) : '';
      if (!visitorKey) {
        const ua = String(req.headers['user-agent'] || '');
        visitorKey = `anon:${crypto
          .createHash('sha256')
          .update(`${clientIp}|${ua}`)
          .digest('hex')
          .slice(0, 24)}`;
      }

      const nowMs = Date.now();
      const visitEntries = recordSlidingWindowEntry(
        visitFarmingTracker,
        `${clientIp}|${partner.code}`,
        nowMs,
        10 * 60 * 1000,
        nowMs
      );
      const isVisitFarming = visitEntries.length >= 12;

      const isUnique = recordReferralVisitor(partner.code, visitorKey);
      const nowIso = new Date(nowMs).toISOString();
      const nextPartner = {
        ...partner,
        visitsCount: (partner.visitsCount || 0) + 1,
        uniqueVisitsCount: (partner.uniqueVisitsCount || 0) + (isUnique ? 1 : 0),
        lastVisitAt: nowIso,
      };
      const visitEvent = normalizeVisitEvent({
        id: generateId('visit'),
        referrerId: partner.id,
        referralCode: partner.code,
        visitorId: visitorKey,
        visitedAt: nowIso,
      });

      const visitFarmingAlert = isVisitFarming
        ? {
            code: 'qr_visit_farming',
            severity: 'medium',
            category: 'qr_abuse',
            title: 'Inflado artificial de visitas QR detectado',
            description: `Se detectaron ${visitEntries.length} visitas al QR "${partner.code}" (${partner.name}) desde la misma IP (${maskIp(clientIp) || 'IP'}) en menos de 10 minutos.`,
            actorRole: 'public',
            actorName: partner.name,
            actorTag: partner.code,
            referralCode: partner.code,
            ipMasked: maskIp(clientIp),
            metadata: {
              visitsIn10m: visitEntries.length,
              windowMinutes: 10,
              referrerId: partner.id,
              visitorId: visitorKey,
            },
          }
        : null;

      if (USE_SUPABASE) {
        try {
          await supabaseRest(`referrers?id=eq.${encodeURIComponent(partner.id)}`, {
            method: 'PATCH',
            headers: { Prefer: 'return=minimal' },
            body: JSON.stringify({
              visits_count: nextPartner.visitsCount,
              unique_visits_count: nextPartner.uniqueVisitsCount,
              last_visit_at: nextPartner.lastVisitAt,
            }),
          });
        } catch (err) {
          if (!isMissingReferrersTableError(err)) throw err;
          const fallback = getFallbackReferrers();
          const fbIdx = fallback.findIndex((p) => p.id === partner.id);
          if (fbIdx !== -1) {
            fallback[fbIdx] = nextPartner;
            saveFallbackReferrers(fallback);
          }
        }

        if (visitEvent) {
          try {
            await supabaseRest('referral_visits', {
              method: 'POST',
              headers: { Prefer: 'return=minimal' },
              body: JSON.stringify({
                id: visitEvent.id,
                referrer_id: visitEvent.referrerId,
                referral_code: visitEvent.referralCode,
                visitor_id: visitEvent.visitorId,
                visited_at: visitEvent.visitedAt,
              }),
            });
          } catch (err) {
            if (!isMissingReferralVisitsTableError(err)) throw err;
            saveFallbackVisitLog([visitEvent, ...getFallbackVisitLog()]);
          }
        }

        if (visitFarmingAlert) {
          await recordSecurityAlert(visitFarmingAlert, {
            dedupKey: `qr_visit_farming:${clientIp}:${partner.code}`,
            dedupWindowMs: 10 * 60 * 1000,
          });
        }
      } else {
        referrers[index] = nextPartner;
        store.referrers = referrers;
        if (visitEvent) {
          store.visitLog = [visitEvent, ...(Array.isArray(store.visitLog) ? store.visitLog : [])].slice(
            0,
            MAX_VISIT_LOG_ENTRIES
          );
        }
        if (visitFarmingAlert) {
          await recordSecurityAlert(visitFarmingAlert, {
            dedupKey: `qr_visit_farming:${clientIp}:${partner.code}`,
            dedupWindowMs: 10 * 60 * 1000,
            store,
          });
        }
        writeStore(store);
      }

      return res.json({
        ok: true,
        counted: true,
        partner: {
          id: nextPartner.id,
          name: nextPartner.name,
          code: nextPartner.code,
          avatarUrl: nextPartner.avatarUrl ?? null,
          emoji: nextPartner.emoji ?? null,
          partnerType: nextPartner.partnerType || 'vendedor',
          ownerVendedorName: nextPartner.ownerVendedorName ?? null,
        },
        visit: visitEvent,
      });
    } catch (err) {
      logServerError('POST /api/referrals/visit', err);
      return res.status(503).json({ error: 'No se pudo registrar la visita del referido.' });
    }
  });
});

// DSB authenticated: list referral partners (vendedor sees own + owned embajadores)
app.get('/api/referrals', requireDsbAuth, async (req, res) => {
  applyNoStoreHeaders(res);
  try {
    const [store, accounts] = await Promise.all([getActiveStore(), fetchAllAuthAccounts()]);
    const lookupIndex = buildLookupIndex({ accounts });
    let referrers = Array.isArray(store.referrers)
      ? store.referrers.map(normalizeReferrerRecord).filter(Boolean).map((r) => {
          const lid = getEffectiveReferrerLeaderId(r, accounts, lookupIndex);
          return {
            ...r,
            leaderAccountId: lid,
            leaderName: r.leaderName || getLeaderNameById(lid, accounts, lookupIndex),
          };
        })
      : [];
    if (req.dsbSession?.role === 'vendedor') {
      const tag = normalizeReferralCode(req.dsbSession.tag);
      referrers = referrers.filter(
        (r) =>
          (r.partnerType !== 'embajador' &&
            (r.accountId === req.dsbSession.userId || (tag && r.code === tag))) ||
          (r.partnerType === 'embajador' && r.ownerVendedorAccountId === req.dsbSession.userId)
      );
    } else if (isOrgLeaderRole(req.dsbSession?.role)) {
      referrers = referrers.filter((r) => r.leaderAccountId === req.dsbSession.userId);
    } else if (req.dsbSession?.role === 'telemarketing') {
      const teleScopedOrgIds = getTelemarketingScopedOrgIds(req.dsbSession, accounts, lookupIndex);
      if (teleScopedOrgIds) {
        referrers = referrers.filter((r) => r.leaderAccountId && teleScopedOrgIds.has(r.leaderAccountId));
      }
      referrers = referrers.map((r) => ({
        id: r.id,
        accountId: r.accountId ?? null,
        partnerType: r.partnerType || 'vendedor',
        ownerVendedorAccountId: r.ownerVendedorAccountId ?? null,
        ownerVendedorName: r.ownerVendedorName ?? null,
        ownerVendedorTag: r.ownerVendedorTag ?? null,
        leaderAccountId: r.leaderAccountId ?? null,
        leaderName: r.leaderName ?? null,
        leaderRole: r.leaderRole ?? null,
        name: r.name,
        code: r.code,
        emoji: r.emoji ?? null,
        avatarUrl: r.avatarUrl ?? null,
        active: Boolean(r.active),
        visitsCount: 0,
        uniqueVisitsCount: 0,
        lastVisitAt: null,
        createdAt: r.createdAt,
      }));
    }
    return res.json({ ok: true, referrers });
  } catch (err) {
    logServerError('GET /api/referrals', err);
    return res.status(503).json({ error: 'No se pudo consultar la lista de embajadores.' });
  }
});

// Admin-only: batch standalone referral creation disallowed (must use /api/accounts)
app.post('/api/referrals/batch', requireAdminRole, async (req, res) => {
  applyNoStoreHeaders(res);
  if (!(await verifyCurrentAdminPasswordForMutation(req, res))) return;
  return res.status(400).json({
    error:
      'Los vendedores/embajadores deben crearse desde el módulo de Cuentas (/api/accounts) para asignar su tag único y credenciales de acceso.',
  });
});

// Admin-only: create/sync referral partner ONLY when linked to a valid vendedor accountId
app.post('/api/referrals', requireAdminRole, async (req, res) => {
  applyNoStoreHeaders(res);
  if (!(await verifyCurrentAdminPasswordForMutation(req, res))) return;
  const { accountId, phone, notes, qrStyleId } = req.body || {};
  const cleanAccountId = typeof accountId === 'string' ? accountId.trim() : '';

  if (!cleanAccountId) {
    return res.status(400).json({
      error:
        'No se pueden crear embajadores independientes sin cuenta. Crea una cuenta de vendedor en /api/accounts.',
    });
  }

  return withStoreMutationLock(async () => {
    try {
      const [accounts, store] = await Promise.all([fetchAllAuthAccounts(), getActiveStore()]);
      const account = accounts.find((a) => a.id === cleanAccountId && a.role === 'vendedor');
      if (!account) {
        return res.status(400).json({
          error: 'Cuenta de vendedor/embajador no encontrada. Crea primero la cuenta en /api/accounts.',
        });
      }
      if (
        req.dsbSession.role !== 'ai_manager' &&
        !accountBelongsToLeader(account, req.dsbSession.userId, accounts)
      ) {
        return res.status(403).json({
          error: 'Acceso denegado. Esta cuenta de vendedor pertenece a otro Distribuidor.',
        });
      }

      let partner = await syncVendedorReferrer(store, account, { mode: 'upsert', accounts });
      const cleanPhone =
        typeof phone === 'string' && phone.trim() ? phone.trim().slice(0, 40) : partner.phone;
      const cleanNotes =
        typeof notes === 'string' && notes.trim() ? notes.trim().slice(0, 500) : partner.notes;
      const nextStyle = VALID_QR_STYLE_IDS.has(qrStyleId) ? qrStyleId : partner.qrStyleId;

      if (cleanPhone !== partner.phone || cleanNotes !== partner.notes || nextStyle !== partner.qrStyleId) {
        partner = normalizeReferrerRecord({
          ...partner,
          phone: cleanPhone,
          notes: cleanNotes,
          qrStyleId: nextStyle,
        });
        if (USE_SUPABASE) {
          await supabaseRest(`referrers?id=eq.${encodeURIComponent(partner.id)}`, {
            method: 'PATCH',
            headers: { Prefer: 'return=minimal' },
            body: JSON.stringify({
              phone: partner.phone || null,
              notes: partner.notes || null,
              qr_style_id: partner.qrStyleId,
            }),
          }).catch((err) => {
            if (!isMissingReferrersTableError(err)) throw err;
            const fb = getFallbackReferrers();
            const fbIdx = fb.findIndex((r) => r.id === partner.id);
            if (fbIdx !== -1) {
              fb[fbIdx] = partner;
              saveFallbackReferrers(fb);
            }
          });
        } else {
          store.referrers = (store.referrers || []).map((r) => (r.id === partner.id ? partner : r));
          writeStore(store);
        }
      }

      const updatedStore = USE_SUPABASE ? await getActiveStore() : store;
      return res.status(201).json({
        ok: true,
        referrer: partner,
        state: sanitizeStateForClient(updatedStore, req.dsbSession, 'admin', accounts),
      });
    } catch (err) {
      logServerError('POST /api/referrals', err);
      return res.status(503).json({ error: 'No se pudo vincular el embajador.' });
    }
  });
});

// Admin-only: update a referral partner (protected with current Admin password; including resetVisits)
app.patch('/api/referrals/:id', requireAdminRole, async (req, res) => {
  applyNoStoreHeaders(res);
  if (!(await verifyCurrentAdminPasswordForMutation(req, res))) return;
  const { id } = req.params;
  const updates = req.body || {};

  return withStoreMutationLock(async () => {
    try {
      const [store, accounts] = await Promise.all([getActiveStore(), fetchAllAuthAccounts()]);
      const existing = Array.isArray(store.referrers) ? store.referrers : [];
      const index = existing.findIndex((p) => p.id === id);
      if (index === -1) {
        return res.status(404).json({ error: 'Embajador no encontrado.' });
      }

      const current = existing[index];
      const currentRefLeaderId = getEffectiveReferrerLeaderId(current, accounts);
      if (
        isOrgLeaderRole(req.dsbSession.role) &&
        currentRefLeaderId &&
        currentRefLeaderId !== req.dsbSession.userId
      ) {
        return res.status(403).json({
          error: 'Acceso denegado. Este embajador/referido pertenece a otro Distribuidor.',
        });
      }
      const linkedAccount =
        accounts.find(
          (a) =>
            (current.accountId && a.id === current.accountId) ||
            (a.role === 'vendedor' && a.tag.toUpperCase() === current.code.toUpperCase())
        ) || null;

      let nextName = current.name;
      if (updates.name !== undefined) {
        const cleanName = typeof updates.name === 'string' ? updates.name.trim() : '';
        if (cleanName.length < 2) {
          return res.status(400).json({ error: 'El nombre del embajador debe tener al menos 2 caracteres.' });
        }
        nextName = cleanName.slice(0, 120);
      }

      let nextCode = current.code;
      if (updates.code !== undefined) {
        const normalized = normalizeReferralCode(updates.code);
        if (!normalized) {
          return res.status(400).json({
            error: 'El código de referido debe tener entre 2 y 32 caracteres alfanuméricos o guiones.',
          });
        }
        const duplicate = existing.some((p) => p.id !== id && p.code === normalized);
        if (duplicate) {
          return res.status(409).json({
            error: `Ya existe un embajador con el código "${normalized}".`,
          });
        }
        const dupAcc = accounts.some(
          (a) => (!linkedAccount || a.id !== linkedAccount.id) && a.tag.toUpperCase() === normalized
        );
        if (dupAcc) {
          return res.status(409).json({
            error: `El código "${normalized}" ya está asignado a otra cuenta.`,
          });
        }
        nextCode = normalized;
      }

      let nextPhone = current.phone;
      if (updates.phone !== undefined) {
        nextPhone =
          typeof updates.phone === 'string' && updates.phone.trim()
            ? updates.phone.trim().slice(0, 40)
            : undefined;
      }

      let nextNotes = current.notes;
      if (updates.notes !== undefined) {
        nextNotes =
          typeof updates.notes === 'string' && updates.notes.trim()
            ? updates.notes.trim().slice(0, 500)
            : undefined;
      }

      let nextAvatarUrl = current.avatarUrl ?? null;
      if (updates.avatarUrl !== undefined && !isAvatarProxyUrl(updates.avatarUrl)) {
        const avatarCheck = sanitizeAvatarUrl(updates.avatarUrl);
        if (!avatarCheck.ok) {
          return res.status(400).json({ error: avatarCheck.error });
        }
        nextAvatarUrl = avatarCheck.value;
      }

      const nextActive = typeof updates.active === 'boolean' ? updates.active : current.active;
      const nextQrStyleId = VALID_QR_STYLE_IDS.has(updates.qrStyleId)
        ? updates.qrStyleId
        : current.qrStyleId || 'classic-gold';

      const resetVisits = updates.resetVisits === true;
      const nextVisitsCount = resetVisits ? 0 : current.visitsCount || 0;
      const nextUniqueVisitsCount = resetVisits ? 0 : current.uniqueVisitsCount || 0;
      const nextLastVisitAt = resetVisits ? null : current.lastVisitAt ?? null;

      if (resetVisits) {
        clearReferralVisitorBucket(current.code);
        clearReferralVisitorBucket(nextCode);
      } else if (nextCode !== current.code) {
        renameReferralVisitorBucket(current.code, nextCode);
      }

      const preservedLeaderAccountId = current.leaderAccountId ?? currentRefLeaderId ?? null;
      const preservedLeaderName =
        current.leaderName ?? getLeaderNameById(preservedLeaderAccountId, accounts) ?? null;

      const nextReferrer = normalizeReferrerRecord({
        id: current.id,
        accountId:
          current.partnerType === 'embajador' ? null : current.accountId ?? linkedAccount?.id ?? null,
        partnerType: current.partnerType || 'vendedor',
        ownerVendedorAccountId: current.ownerVendedorAccountId ?? null,
        ownerVendedorName: current.ownerVendedorName ?? null,
        ownerVendedorTag: current.ownerVendedorTag ?? null,
        leaderAccountId: preservedLeaderAccountId,
        leaderName: preservedLeaderName,
        name: nextName,
        code: nextCode,
        emoji: current.emoji ?? null,
        avatarUrl: nextAvatarUrl,
        ...(nextPhone ? { phone: nextPhone } : {}),
        ...(nextNotes ? { notes: nextNotes } : {}),
        active: nextActive,
        visitsCount: nextVisitsCount,
        uniqueVisitsCount: nextUniqueVisitsCount,
        lastVisitAt: nextLastVisitAt,
        qrStyleId: nextQrStyleId,
        createdAt: current.createdAt,
      });

      // Sync avatarUrl, tag, or displayName back to linked vendedor account when updated via /api/referrals/:id
      if (linkedAccount && current.partnerType !== 'embajador') {
        const needsAccountSync =
          (updates.avatarUrl !== undefined && linkedAccount.avatarUrl !== nextAvatarUrl) ||
          (updates.code !== undefined && linkedAccount.tag !== nextCode) ||
          (updates.name !== undefined && linkedAccount.displayName !== nextName);
        if (needsAccountSync) {
          const updatedAcc = {
            ...linkedAccount,
            displayName: updates.name !== undefined ? nextName.slice(0, 100) : linkedAccount.displayName,
            tag: updates.code !== undefined ? nextCode : linkedAccount.tag,
            avatarUrl: updates.avatarUrl !== undefined ? nextAvatarUrl : linkedAccount.avatarUrl,
            updatedAt: new Date().toISOString(),
          };
          await persistUpdatedAuthAccount(updatedAcc);
        }
      }

      const refUpdateActivity = {
        action: 'referrer_updated',
        category: 'qr',
        ...buildActorFromSession(req.dsbSession, req.dsbSession.role || 'admin', 'Distribuidor'),
        leaderAccountId: preservedLeaderAccountId,
        summary: resetVisits
          ? `${req.dsbSession?.displayName || req.dsbSession?.user || 'Distribuidor'} reinició visitas y actualizó al embajador "${nextReferrer.name}" (${nextReferrer.code}).`
          : `${req.dsbSession?.displayName || req.dsbSession?.user || 'Distribuidor'} actualizó al embajador "${nextReferrer.name}" (${nextReferrer.code}).`,
        fromState: current.code,
        toState: nextReferrer.code,
        targetType: 'referrer',
        targetId: nextReferrer.id,
        targetLabel: `${nextReferrer.name} (${nextReferrer.code})`,
        metadata: {
          code: nextReferrer.code,
          active: Boolean(nextReferrer.active),
          resetVisits,
        },
      };

      if (USE_SUPABASE) {
        cacheReferrerMeta(nextReferrer);
        try {
          await supabaseWriteWithOptionalColumns(
            `referrers?id=eq.${encodeURIComponent(id)}`,
            'PATCH',
            { Prefer: 'return=minimal' },
            {
              name: nextReferrer.name,
              code: nextReferrer.code,
              avatar_url: nextReferrer.avatarUrl ?? null,
              emoji: nextReferrer.emoji ?? null,
              partner_type: nextReferrer.partnerType || 'vendedor',
              owner_vendedor_account_id: nextReferrer.ownerVendedorAccountId ?? null,
              owner_vendedor_name: nextReferrer.ownerVendedorName ?? null,
              owner_vendedor_tag: nextReferrer.ownerVendedorTag ?? null,
              leader_account_id: nextReferrer.leaderAccountId ?? null,
              leader_name: nextReferrer.leaderName ?? null,
              phone: nextReferrer.phone || null,
              notes: nextReferrer.notes || null,
              active: nextReferrer.active,
              visits_count: nextReferrer.visitsCount,
              unique_visits_count: nextReferrer.uniqueVisitsCount,
              last_visit_at: nextReferrer.lastVisitAt,
              qr_style_id: nextReferrer.qrStyleId,
            },
            REFERRER_OPTIONAL_COLUMNS
          );
        } catch (err) {
          if (isUniqueViolationError(err)) {
            return res.status(409).json({
              error: `Ya existe un embajador con el código "${nextReferrer.code}".`,
            });
          }
          if (!isMissingReferrersTableError(err)) throw err;
          const fallback = getFallbackReferrers();
          const fbIdx = fallback.findIndex((p) => p.id === id);
          if (fbIdx !== -1) {
            fallback[fbIdx] = nextReferrer;
            saveFallbackReferrers(fallback);
          }
        }
        if (resetVisits) {
          await supabaseRest(`referral_visits?referrer_id=eq.${encodeURIComponent(id)}`, {
            method: 'DELETE',
          }).catch((err) => {
            if (!isMissingReferralVisitsTableError(err)) throw err;
            saveFallbackVisitLog(
              getFallbackVisitLog().filter((v) => v.referrerId !== id && v.referralCode !== current.code)
            );
          });
        }
        await recordActivityLog(refUpdateActivity);
        const [updatedStore, refreshedAccounts] = await Promise.all([
          getActiveStore(),
          fetchAllAuthAccounts(),
        ]);
        return res.json({
          ok: true,
          referrer: nextReferrer,
          state: sanitizeStateForClient(updatedStore, req.dsbSession, 'admin', refreshedAccounts),
        });
      }

      existing[index] = nextReferrer;
      store.referrers = existing;
      if (resetVisits) {
        store.visitLog = (store.visitLog || []).filter(
          (v) => v.referrerId !== id && v.referralCode !== current.code
        );
      }
      await recordActivityLog(refUpdateActivity, { store });
      writeStore(store);
      const refreshedAccounts = await fetchAllAuthAccounts();
      return res.json({
        ok: true,
        referrer: nextReferrer,
        state: sanitizeStateForClient(store, req.dsbSession, 'admin', refreshedAccounts),
      });
    } catch (err) {
      logServerError('PATCH /api/referrals/:id', err);
      return res.status(503).json({ error: 'No se pudo actualizar el embajador.' });
    }
  });
});

// Admin-only: delete a referral partner (protected with current Admin password)
app.delete('/api/referrals/:id', requireAdminRole, async (req, res) => {
  applyNoStoreHeaders(res);
  if (!(await verifyCurrentAdminPasswordForMutation(req, res))) return;
  const { id } = req.params;
  return withStoreMutationLock(async () => {
    try {
      const [store, accounts] = await Promise.all([getActiveStore(), fetchAllAuthAccounts()]);
      const existing = Array.isArray(store.referrers) ? store.referrers : [];
      const target = existing.find((p) => p.id === id);
      if (!target) {
        return res.status(404).json({ error: 'Embajador no encontrado.' });
      }
      const targetRefLeaderId = getEffectiveReferrerLeaderId(target, accounts);
      if (
        isOrgLeaderRole(req.dsbSession.role) &&
        targetRefLeaderId &&
        targetRefLeaderId !== req.dsbSession.userId
      ) {
        return res.status(403).json({
          error: 'Acceso denegado. Este embajador/referido pertenece a otro Distribuidor.',
        });
      }

      clearReferralVisitorBucket(target.code);

      const refDeleteActivity = {
        action: 'referrer_deleted',
        category: 'qr',
        ...buildActorFromSession(req.dsbSession, 'admin', 'Administrador'),
        summary: `${req.dsbSession?.displayName || req.dsbSession?.user || 'Administrador'} eliminó al embajador "${target.name}" (${target.code}).`,
        fromState: target.code,
        toState: 'Eliminado',
        targetType: 'referrer',
        targetId: target.id,
        targetLabel: `${target.name} (${target.code})`,
        metadata: {
          code: target.code,
        },
      };

      if (USE_SUPABASE) {
        try {
          await supabaseRest(`referrers?id=eq.${encodeURIComponent(id)}`, { method: 'DELETE' });
        } catch (err) {
          if (!isMissingReferrersTableError(err)) throw err;
          saveFallbackReferrers(getFallbackReferrers().filter((p) => p.id !== id));
        }
        memoryReferrerAvatars.delete(id);
        memoryReferrerAccountIds.delete(id);
        memoryReferrerMeta.delete(id);
        saveSupabaseOverlay();
        await recordActivityLog(refDeleteActivity);
        const updatedStore = await getActiveStore();
        return res.json({
          ok: true,
          state: sanitizeStateForClient(updatedStore, req.dsbSession, 'admin', accounts),
        });
      }

      store.referrers = existing.filter((p) => p.id !== id);
      await recordActivityLog(refDeleteActivity, { store });
      writeStore(store);
      return res.json({
        ok: true,
        state: sanitizeStateForClient(store, req.dsbSession, 'admin', accounts),
      });
    } catch (err) {
      logServerError('DELETE /api/referrals/:id', err);
      return res.status(503).json({ error: 'No se pudo eliminar el embajador.' });
    }
  });
});

// ----------------------------------------------------------------------------
// Embajadores CRUD (Non-login referrers owned by a Vendedor or Ciprian Direct)
// ----------------------------------------------------------------------------

// Create an Embajador (Admin or Vendedor; Telemarketing rejected with 403 + alert)
app.post('/api/embajadores', requireDsbAuth, async (req, res) => {
  applyNoStoreHeaders(res);
  const session = req.dsbSession;
  const clientIp = getClientIp(req);
  const ipMasked = maskIp(clientIp);

  if (!session || (!isElevatedAdminRole(session.role) && session.role !== 'vendedor')) {
    if (session) {
      await recordSecurityAlert({
        code: 'rbac_unauthorized_attempt',
        severity: 'high',
        category: 'access',
        title: 'Intento no autorizado de crear Embajador',
        description: `${session.displayName || session.user} (${session.role}) intentó crear un embajador vía POST /api/embajadores sin permisos.`,
        actorRole: session.role,
        actorName: session.displayName || session.user,
        actorTag: session.tag || null,
        ipMasked,
        metadata: {
          method: 'POST',
          path: '/api/embajadores',
          reason: 'embajador_create_role_denied',
        },
      });
    }
    return res.status(403).json({
      error: 'Acceso denegado. Solo administradores y vendedores pueden crear embajadores.',
    });
  }

  const {
    name,
    emoji,
    avatarUrl,
    code,
    qrStyleId,
    phone,
    notes,
    ownerVendedorAccountId,
    createQr,
    targetUrl,
    dotShape,
    foregroundColor,
    backgroundColor,
    includeLogo,
    frameText,
  } = req.body || {};

  const cleanName = typeof name === 'string' ? name.trim() : '';
  if (cleanName.length < 2) {
    return res.status(400).json({ error: 'El nombre del embajador debe tener al menos 2 caracteres.' });
  }

  const emojiCheck = sanitizeEmojiInput(emoji);
  if (!emojiCheck.ok) {
    return res.status(400).json({ error: emojiCheck.error });
  }

  const avatarCheck = sanitizeAvatarUrl(avatarUrl);
  if (!avatarCheck.ok) {
    return res.status(400).json({ error: avatarCheck.error });
  }

  const cleanPhone = typeof phone === 'string' && phone.trim() ? phone.trim().slice(0, 40) : undefined;
  const cleanNotes = typeof notes === 'string' && notes.trim() ? notes.trim().slice(0, 500) : undefined;
  const validStyleId = VALID_QR_STYLE_IDS.has(qrStyleId) ? qrStyleId : 'classic-gold';
  const cleanFrameText = typeof frameText === 'string' ? frameText.trim().slice(0, 120) : '';

  return withStoreMutationLock(async () => {
    try {
      const [store, accounts] = await Promise.all([getActiveStore(), fetchAllAuthAccounts()]);
      const existingReferrers = Array.isArray(store.referrers)
        ? store.referrers.map(normalizeReferrerRecord).filter(Boolean)
        : [];

      // Resolve owner vendedor + Propietario inheritance
      let resolvedOwnerId = null;
      let resolvedOwnerName = null;
      let resolvedOwnerTag = null;
      let resolvedLeaderAccountId = null;
      let resolvedLeaderName = null;

      if (session.role === 'vendedor') {
        const requestedOwner =
          typeof ownerVendedorAccountId === 'string' ? ownerVendedorAccountId.trim() : '';
        if (requestedOwner && requestedOwner !== session.userId) {
          await recordSecurityAlert(
            {
              code: 'rbac_unauthorized_attempt',
              severity: 'high',
              category: 'access',
              title: 'Vendedor intentó asignar embajador a otro vendedor',
              description: `${session.displayName || session.user} intentó crear un embajador asignado a "${requestedOwner}".`,
              actorRole: 'vendedor',
              actorName: session.displayName || session.user,
              actorTag: session.tag || null,
              ipMasked,
              metadata: {
                reason: 'vendedor_foreign_embajador_owner',
                requestedOwnerVendedorAccountId: requestedOwner,
              },
            },
            { store: USE_SUPABASE ? undefined : store }
          );
          return res.status(403).json({
            error: 'Solo puedes crear embajadores vinculados a tu propia cuenta de vendedor.',
          });
        }
        const selfAcc = accounts.find((a) => a.id === session.userId) || null;
        resolvedOwnerId = session.userId;
        resolvedOwnerName = (selfAcc?.displayName || session.displayName || session.user).slice(0, 120);
        resolvedOwnerTag = normalizeReferralCode(selfAcc?.tag || session.tag) || null;
        resolvedLeaderAccountId = selfAcc
          ? getEffectiveAccountLeaderId(selfAcc, accounts)
          : session.leaderAccountId || resolveDefaultLegacyLeaderId(accounts);
        resolvedLeaderName = getLeaderNameById(resolvedLeaderAccountId, accounts);
      } else {
        // Propietario ('admin') or AI Manager: optional ownerVendedorAccountId (null/empty = Propietario Directo)
        const requestedOwner =
          typeof ownerVendedorAccountId === 'string' ? ownerVendedorAccountId.trim() : '';
        if (requestedOwner) {
          const ownerAcc = accounts.find(
            (a) => a.id === requestedOwner && a.role === 'vendedor' && a.active
          );
          if (!ownerAcc) {
            return res.status(400).json({
              error: 'El vendedor seleccionado no existe o está inactivo.',
            });
          }
          const ownerLeaderId = getEffectiveAccountLeaderId(ownerAcc, accounts);
          if (isOrgLeaderRole(session.role) && ownerLeaderId && ownerLeaderId !== session.userId) {
            return res.status(403).json({
              error: 'Acceso denegado. No puedes asignar embajadores a un vendedor de otro Distribuidor.',
            });
          }
          resolvedOwnerId = ownerAcc.id;
          resolvedOwnerName = ownerAcc.displayName.slice(0, 120);
          resolvedOwnerTag = ownerAcc.tag;
          resolvedLeaderAccountId = ownerLeaderId;
          resolvedLeaderName = getLeaderNameById(resolvedLeaderAccountId, accounts);
        } else if (isOrgLeaderRole(session.role)) {
          resolvedLeaderAccountId = session.userId;
          resolvedLeaderName = session.displayName || session.user;
        } else {
          const reqLeader =
            typeof req.body?.leaderAccountId === 'string' && req.body.leaderAccountId.trim()
              ? req.body.leaderAccountId.trim()
              : null;
          resolvedLeaderAccountId = reqLeader || resolveDefaultLegacyLeaderId(accounts);
          resolvedLeaderName = getLeaderNameById(resolvedLeaderAccountId, accounts);
        }
      }

      // Build existing codes set across referrers and accounts tags
      const existingCodesSet = new Set();
      for (const r of existingReferrers) {
        if (r.code) existingCodesSet.add(r.code.toUpperCase());
      }
      for (const a of accounts) {
        if (a.tag) existingCodesSet.add(a.tag.toUpperCase());
      }

      let resolvedCode;
      if (typeof code === 'string' && code.trim()) {
        const normalized = normalizeReferralCode(code);
        if (!normalized) {
          return res.status(400).json({
            error: 'El código de referido debe tener entre 2 y 32 caracteres alfanuméricos o guiones.',
          });
        }
        if (existingCodesSet.has(normalized)) {
          return res.status(409).json({
            error: `El código "${normalized}" ya está en uso por otro embajador o cuenta.`,
          });
        }
        resolvedCode = normalized;
      } else {
        resolvedCode = generateUniqueEmbajadorCode(cleanName, existingCodesSet);
      }

      const nowIso = new Date().toISOString();
      const newEmbajador = normalizeReferrerRecord({
        id: generateId('emb'),
        accountId: null,
        partnerType: 'embajador',
        ownerVendedorAccountId: resolvedOwnerId,
        ownerVendedorName: resolvedOwnerName,
        ownerVendedorTag: resolvedOwnerTag,
        leaderAccountId: resolvedLeaderAccountId,
        leaderName: resolvedLeaderName,
        name: cleanName.slice(0, 120),
        code: resolvedCode,
        emoji: emojiCheck.value,
        avatarUrl: avatarCheck.value,
        ...(cleanPhone ? { phone: cleanPhone } : {}),
        ...(cleanNotes ? { notes: cleanNotes } : {}),
        active: true,
        visitsCount: 0,
        uniqueVisitsCount: 0,
        lastVisitAt: null,
        qrStyleId: validStyleId,
        createdAt: nowIso,
      });

      let createdQr = null;
      if (createQr !== false) {
        const baseTargetUrl = isValidQrTargetUrl(targetUrl) ? targetUrl.trim() : '/';
        const finalTargetUrl = enforceRefParamOnUrl(baseTargetUrl, newEmbajador.code);
        createdQr = {
          id: generateId('qr'),
          name: `QR ${newEmbajador.name}`.slice(0, 120),
          targetUrl: finalTargetUrl,
          styleId: validStyleId,
          dotShape: VALID_QR_DOT_SHAPES.has(dotShape) ? dotShape : 'rounded',
          foregroundColor:
            typeof foregroundColor === 'string' && HEX_COLOR_RE.test(foregroundColor.trim())
              ? foregroundColor.trim()
              : '#22150E',
          backgroundColor:
            typeof backgroundColor === 'string' && HEX_COLOR_RE.test(backgroundColor.trim())
              ? backgroundColor.trim()
              : '#FFFDF9',
          includeLogo: typeof includeLogo === 'boolean' ? includeLogo : true,
          ...(cleanFrameText ? { frameText: cleanFrameText } : {}),
          referralCode: newEmbajador.code,
          referrerId: newEmbajador.id,
          accountId: newEmbajador.ownerVendedorAccountId ?? null,
          leaderAccountId: resolvedLeaderAccountId,
          createdAt: nowIso,
        };
      }

      const actor = buildActorFromSession(
        session,
        session.role,
        session.role === 'vendedor' ? 'Vendedor' : 'Distribuidor'
      );
      const createActivity = {
        action: 'embajador_created',
        category: 'qr',
        ...actor,
        leaderAccountId: resolvedLeaderAccountId,
        summary: `${actor.actorName} creó al embajador "${newEmbajador.name}" (${newEmbajador.code})${newEmbajador.ownerVendedorName ? ` vinculado a ${newEmbajador.ownerVendedorName}` : ` (${resolvedLeaderName || 'Distribuidor Directo'})`}.`,
        fromState: null,
        toState: newEmbajador.code,
        targetType: 'referrer',
        targetId: newEmbajador.id,
        targetLabel: `${newEmbajador.name} (${newEmbajador.code})`,
        metadata: {
          code: newEmbajador.code,
          partnerType: 'embajador',
          ownerVendedorAccountId: newEmbajador.ownerVendedorAccountId ?? null,
          ownerVendedorTag: newEmbajador.ownerVendedorTag ?? null,
          qrId: createdQr ? createdQr.id : null,
        },
      };

      const stateAccounts = isElevatedAdminRole(session.role) ? accounts : [];

      if (USE_SUPABASE) {
        cacheReferrerMeta(newEmbajador);
        try {
          await supabaseWriteWithOptionalColumns(
            'referrers',
            'POST',
            { Prefer: 'return=minimal' },
            {
              id: newEmbajador.id,
              account_id: null,
              partner_type: 'embajador',
              owner_vendedor_account_id: newEmbajador.ownerVendedorAccountId ?? null,
              owner_vendedor_name: newEmbajador.ownerVendedorName ?? null,
              owner_vendedor_tag: newEmbajador.ownerVendedorTag ?? null,
              leader_account_id: newEmbajador.leaderAccountId ?? null,
              leader_name: newEmbajador.leaderName ?? null,
              name: newEmbajador.name,
              code: newEmbajador.code,
              emoji: newEmbajador.emoji ?? null,
              avatar_url: newEmbajador.avatarUrl ?? null,
              phone: newEmbajador.phone || null,
              notes: newEmbajador.notes || null,
              active: newEmbajador.active,
              visits_count: 0,
              unique_visits_count: 0,
              last_visit_at: null,
              qr_style_id: newEmbajador.qrStyleId,
              created_at: newEmbajador.createdAt,
            },
            REFERRER_OPTIONAL_COLUMNS
          );
        } catch (err) {
          if (isUniqueViolationError(err)) {
            return res.status(409).json({
              error: `El código "${newEmbajador.code}" ya está en uso.`,
            });
          }
          if (!isMissingReferrersTableError(err)) throw err;
          saveFallbackReferrers([newEmbajador, ...getFallbackReferrers()]);
        }

        if (createdQr) {
          if (createdQr.accountId) {
            memoryQrAccountIds.set(createdQr.id, createdQr.accountId);
            saveSupabaseOverlay();
          }
          try {
            await supabaseWriteWithOptionalColumns(
              'qr_codes',
              'POST',
              { Prefer: 'return=minimal' },
              {
                id: createdQr.id,
                name: createdQr.name,
                target_url: createdQr.targetUrl,
                style_id: createdQr.styleId,
                dot_shape: createdQr.dotShape,
                foreground_color: createdQr.foregroundColor,
                background_color: createdQr.backgroundColor,
                include_logo: createdQr.includeLogo,
                frame_text: cleanFrameText,
                referral_code: createdQr.referralCode,
                referrer_id: createdQr.referrerId,
                account_id: createdQr.accountId,
                leader_account_id: createdQr.leaderAccountId ?? null,
                created_at: createdQr.createdAt,
              },
              ['referral_code', 'referrer_id', 'account_id', 'leader_account_id']
            );
          } catch (err) {
            if (!isMissingQrTableError(err)) throw err;
            addFallbackQrCode(createdQr);
          }
        }

        await recordActivityLog(createActivity);
        const updatedStore = await getActiveStore();
        return res.status(201).json({
          ok: true,
          referrer: newEmbajador,
          qr: createdQr,
          state: sanitizeStateForClient(updatedStore, session, session.role, stateAccounts),
        });
      }

      store.referrers = [newEmbajador, ...existingReferrers];
      if (createdQr) {
        store.qrHistory = Array.isArray(store.qrHistory) ? store.qrHistory : [];
        store.qrHistory.unshift(createdQr);
      }
      await recordActivityLog(createActivity, { store });
      writeStore(store);

      return res.status(201).json({
        ok: true,
        referrer: newEmbajador,
        qr: createdQr,
        state: sanitizeStateForClient(store, session, session.role, stateAccounts),
      });
    } catch (err) {
      logServerError('POST /api/embajadores', err);
      return res.status(503).json({ error: 'No se pudo crear el embajador.' });
    }
  });
});

// Update / pause / reactivate an Embajador (Admin or owning Vendedor)
app.patch('/api/embajadores/:id', requireDsbAuth, async (req, res) => {
  applyNoStoreHeaders(res);
  const session = req.dsbSession;
  const { id } = req.params;
  const updates = req.body || {};
  const clientIp = getClientIp(req);
  const ipMasked = maskIp(clientIp);

  if (!session || (!isElevatedAdminRole(session.role) && session.role !== 'vendedor')) {
    if (session) {
      await recordSecurityAlert({
        code: 'rbac_unauthorized_attempt',
        severity: 'high',
        category: 'access',
        title: 'Intento no autorizado de editar Embajador',
        description: `${session.displayName || session.user} (${session.role}) intentó editar un embajador vía PATCH /api/embajadores/${id}.`,
        actorRole: session.role,
        actorName: session.displayName || session.user,
        actorTag: session.tag || null,
        ipMasked,
        metadata: {
          method: 'PATCH',
          path: `/api/embajadores/${id}`,
          reason: 'embajador_update_role_denied',
        },
      });
    }
    return res.status(403).json({
      error: 'Acceso denegado. Solo administradores y vendedores pueden editar embajadores.',
    });
  }

  return withStoreMutationLock(async () => {
    try {
      const [store, accounts] = await Promise.all([getActiveStore(), fetchAllAuthAccounts()]);
      const existing = Array.isArray(store.referrers)
        ? store.referrers.map(normalizeReferrerRecord).filter(Boolean)
        : [];
      const index = existing.findIndex((p) => p.id === id);
      if (index === -1) {
        return res.status(404).json({ error: 'Embajador no encontrado.' });
      }

      const current = existing[index];
      const currentRefLeaderId = getEffectiveReferrerLeaderId(current, accounts);
      const isAiManager = session.role === 'ai_manager';
      const isPropietario = session.role === 'lider';
      const liderEligibleOrgIds = isPropietario
        ? getPropietarioEmbajadorQrEligibleOrgIds(
            session.userId,
            accounts,
            getAuthorizedCrossDistribuidorTransferIds(store)
          )
        : null;

      if (isPropietario) {
        if (currentRefLeaderId && !liderEligibleOrgIds.has(currentRefLeaderId)) {
          return res.status(403).json({
            error: 'Acceso denegado. Este embajador pertenece a otro Propietario o a una organización fuera de tu alcance.',
          });
        }
      } else if (session.role === 'admin') {
        if (currentRefLeaderId && currentRefLeaderId !== session.userId) {
          return res.status(403).json({
            error: 'Acceso denegado. Este embajador/referido pertenece a otro Distribuidor.',
          });
        }
        if (
          updates.leaderAccountId !== undefined &&
          String(updates.leaderAccountId || '').trim() !== session.userId
        ) {
          return res.status(403).json({
            error: 'Acceso denegado. Un Distribuidor no puede reenlazar un embajador a otra organización.',
          });
        }
      }
      if (current.partnerType !== 'embajador') {
        return res.status(400).json({
          error: 'Este registro pertenece a una cuenta de vendedor y no a un embajador.',
        });
      }

      if (session.role === 'vendedor') {
        if (current.ownerVendedorAccountId !== session.userId) {
          await recordSecurityAlert(
            {
              code: 'rbac_unauthorized_attempt',
              severity: 'high',
              category: 'access',
              title: 'Vendedor intentó editar un embajador ajeno',
              description: `${session.displayName || session.user} intentó modificar al embajador "${current.name}" (${current.code}) perteneciente a otro vendedor.`,
              actorRole: 'vendedor',
              actorName: session.displayName || session.user,
              actorTag: session.tag || null,
              referralCode: current.code,
              ipMasked,
              metadata: {
                reason: 'vendedor_foreign_embajador_edit',
                targetEmbajadorId: current.id,
                ownerVendedorAccountId: current.ownerVendedorAccountId ?? null,
              },
            },
            { store: USE_SUPABASE ? undefined : store }
          );
          return res.status(403).json({
            error: 'Acceso denegado. Solo puedes editar o pausar tus propios embajadores.',
          });
        }
        if (
          updates.leaderAccountId !== undefined ||
          (updates.ownerVendedorAccountId !== undefined &&
            updates.ownerVendedorAccountId !== session.userId)
        ) {
          await recordSecurityAlert(
            {
              code: 'rbac_unauthorized_attempt',
              severity: 'high',
              category: 'access',
              title: 'Vendedor intentó transferir propiedad de embajador',
              description: `${session.displayName || session.user} intentó reasignar la propiedad del embajador "${current.name}" (${current.code}).`,
              actorRole: 'vendedor',
              actorName: session.displayName || session.user,
              actorTag: session.tag || null,
              referralCode: current.code,
              ipMasked,
              metadata: {
                reason: 'vendedor_embajador_reassign_denied',
                targetEmbajadorId: current.id,
              },
            },
            { store: USE_SUPABASE ? undefined : store }
          );
          return res.status(403).json({
            error: 'Solo un administrador puede reasignar un embajador a otro vendedor.',
          });
        }
      }

      let nextName = current.name;
      if (updates.name !== undefined) {
        const cleanName = typeof updates.name === 'string' ? updates.name.trim() : '';
        if (cleanName.length < 2) {
          return res.status(400).json({ error: 'El nombre del embajador debe tener al menos 2 caracteres.' });
        }
        nextName = cleanName.slice(0, 120);
      }

      let nextEmoji = current.emoji ?? null;
      if (updates.emoji !== undefined) {
        const emojiCheck = sanitizeEmojiInput(updates.emoji);
        if (!emojiCheck.ok) {
          return res.status(400).json({ error: emojiCheck.error });
        }
        nextEmoji = emojiCheck.value;
      }

      let nextAvatarUrl = current.avatarUrl ?? null;
      if (updates.avatarUrl !== undefined && !isAvatarProxyUrl(updates.avatarUrl)) {
        const avatarCheck = sanitizeAvatarUrl(updates.avatarUrl);
        if (!avatarCheck.ok) {
          return res.status(400).json({ error: avatarCheck.error });
        }
        nextAvatarUrl = avatarCheck.value;
      }

      let nextCode = current.code;
      if (updates.code !== undefined) {
        const normalized = normalizeReferralCode(updates.code);
        if (!normalized) {
          return res.status(400).json({
            error: 'El código de referido debe tener entre 2 y 32 caracteres alfanuméricos o guiones.',
          });
        }
        const dupRef = existing.some((p) => p.id !== id && p.code === normalized);
        if (dupRef) {
          return res.status(409).json({
            error: `Ya existe un embajador con el código "${normalized}".`,
          });
        }
        const dupAcc = accounts.some((a) => a.tag.toUpperCase() === normalized);
        if (dupAcc) {
          return res.status(409).json({
            error: `El código "${normalized}" ya está asignado a una cuenta.`,
          });
        }
        nextCode = normalized;
      }

      let nextPhone = current.phone;
      if (updates.phone !== undefined) {
        nextPhone =
          typeof updates.phone === 'string' && updates.phone.trim()
            ? updates.phone.trim().slice(0, 40)
            : undefined;
      }

      let nextNotes = current.notes;
      if (updates.notes !== undefined) {
        nextNotes =
          typeof updates.notes === 'string' && updates.notes.trim()
            ? updates.notes.trim().slice(0, 500)
            : undefined;
      }

      let nextLeaderId = currentRefLeaderId ?? null;
      if ((isAiManager || isPropietario) && updates.leaderAccountId !== undefined) {
        const requestedLeaderId =
          typeof updates.leaderAccountId === 'string' ? updates.leaderAccountId.trim() : '';
        if (!requestedLeaderId) {
          return res.status(400).json({
            error: 'Debes seleccionar un Propietario o Distribuidor válido.',
          });
        }
        const targetLeaderAcc =
          accounts.find(
            (a) => a && a.id === requestedLeaderId && isOrgLeaderRole(a.role) && a.active !== false
          ) || null;
        if (!targetLeaderAcc) {
          return res.status(400).json({
            error: 'El Propietario o Distribuidor seleccionado no existe o está inactivo.',
          });
        }
        if (isPropietario && !liderEligibleOrgIds.has(targetLeaderAcc.id)) {
          return res.status(403).json({
            error: 'Acceso denegado. Solo puedes enlazar embajadores a tu propia cuenta o a tus Distribuidores supervisados.',
          });
        }
        nextLeaderId = targetLeaderAcc.id;
      }

      let nextOwnerId = current.ownerVendedorAccountId ?? null;
      let nextOwnerName = current.ownerVendedorName ?? null;
      let nextOwnerTag = current.ownerVendedorTag ?? null;
      if (isElevatedAdminRole(session.role) && updates.ownerVendedorAccountId !== undefined) {
        const requestedOwner =
          typeof updates.ownerVendedorAccountId === 'string'
            ? updates.ownerVendedorAccountId.trim()
            : '';
        if (!requestedOwner) {
          nextOwnerId = null;
          nextOwnerName = null;
          nextOwnerTag = null;
        } else {
          const ownerAcc = accounts.find(
            (a) => a.id === requestedOwner && a.role === 'vendedor' && a.active
          );
          if (!ownerAcc) {
            return res.status(400).json({
              error: 'El vendedor seleccionado no existe o está inactivo.',
            });
          }
          const ownerLeaderId = getEffectiveAccountLeaderId(ownerAcc, accounts);
          if (isPropietario) {
            if (ownerLeaderId && !liderEligibleOrgIds.has(ownerLeaderId)) {
              return res.status(403).json({
                error: 'Acceso denegado. No puedes reasignar un embajador a un vendedor de otra organización.',
              });
            }
          } else if (session.role === 'admin' && ownerLeaderId && ownerLeaderId !== session.userId) {
            return res.status(403).json({
              error: 'Acceso denegado. No puedes reasignar un embajador a un vendedor de otro Distribuidor.',
            });
          }
          if (
            updates.leaderAccountId !== undefined &&
            ownerLeaderId &&
            nextLeaderId &&
            ownerLeaderId !== nextLeaderId
          ) {
            return res.status(400).json({
              error: 'El vendedor seleccionado no pertenece al Propietario o Distribuidor elegido.',
            });
          }
          if (updates.leaderAccountId === undefined && ownerLeaderId) {
            nextLeaderId = ownerLeaderId;
          }
          nextOwnerId = ownerAcc.id;
          nextOwnerName = ownerAcc.displayName.slice(0, 120);
          nextOwnerTag = ownerAcc.tag;
        }
      } else if (
        (isAiManager || isPropietario) &&
        updates.leaderAccountId !== undefined &&
        nextLeaderId !== currentRefLeaderId &&
        nextOwnerId
      ) {
        const prevOwnerAcc = accounts.find((a) => a && a.id === nextOwnerId) || null;
        const prevOwnerLeaderId = prevOwnerAcc
          ? getEffectiveAccountLeaderId(prevOwnerAcc, accounts)
          : null;
        if (prevOwnerLeaderId !== nextLeaderId) {
          nextOwnerId = null;
          nextOwnerName = null;
          nextOwnerTag = null;
        }
      }

      const leaderChanged = (currentRefLeaderId ?? null) !== (nextLeaderId ?? null);
      const ownerChanged = (current.ownerVendedorAccountId ?? null) !== (nextOwnerId ?? null);
      const targetsSupervisedDist = Boolean(
        isPropietario && currentRefLeaderId && currentRefLeaderId !== session.userId
      );

      if (isPropietario && (leaderChanged || ownerChanged || targetsSupervisedDist)) {
        const headerPassword =
          typeof req.headers['x-admin-password'] === 'string'
            ? req.headers['x-admin-password']
            : '';
        const bodyPassword =
          typeof updates.adminPassword === 'string' ? updates.adminPassword : '';
        const candidatePassword = bodyPassword || headerPassword;
        if (!candidatePassword) {
          return res.status(401).json({
            error: 'Se requiere tu contraseña de Propietario para reenlazar o editar este embajador.',
            code: 'ADMIN_PASSWORD_REQUIRED',
          });
        }
        const okPass = await verifyLeaderPasswordWithRateLimit(req, res, {
          candidatePassword,
          targetLeaderId: session.userId,
          accounts,
          scope: 'admin_action',
          errorMessage: 'Contraseña de Propietario incorrecta.',
          errorCode: 'INVALID_ADMIN_PASSWORD',
        });
        if (!okPass) return;
      }

      const nextActive = typeof updates.active === 'boolean' ? updates.active : current.active;
      const nextQrStyleId = VALID_QR_STYLE_IDS.has(updates.qrStyleId)
        ? updates.qrStyleId
        : current.qrStyleId || 'classic-gold';

      const nextLeaderAcc = nextLeaderId
        ? accounts.find((a) => a && a.id === nextLeaderId) || null
        : null;
      const nextLeaderName = nextLeaderId
        ? nextLeaderAcc?.displayName || getLeaderNameById(nextLeaderId, accounts)
        : null;

      if (nextCode !== current.code) {
        renameReferralVisitorBucket(current.code, nextCode);
      }

      const nextEmbajador = normalizeReferrerRecord({
        ...current,
        accountId: null,
        partnerType: 'embajador',
        leaderAccountId: nextLeaderId ?? null,
        leaderName: nextLeaderName ?? null,
        ownerVendedorAccountId: nextOwnerId,
        ownerVendedorName: nextOwnerName,
        ownerVendedorTag: nextOwnerTag,
        name: nextName,
        code: nextCode,
        emoji: nextEmoji,
        avatarUrl: nextAvatarUrl,
        phone: nextPhone,
        notes: nextNotes,
        active: nextActive,
        qrStyleId: nextQrStyleId,
      });

      const actor = buildActorFromSession(
        session,
        session.role,
        session.role === 'vendedor' ? 'Vendedor' : getRoleDisplayLabelEs(session.role)
      );
      const updateActivity = {
        action: 'embajador_updated',
        category: 'qr',
        ...actor,
        leaderAccountId: nextEmbajador.leaderAccountId ?? currentRefLeaderId ?? null,
        summary: `${actor.actorName} actualizó al embajador "${nextEmbajador.name}" (${nextEmbajador.code})${current.active !== nextEmbajador.active ? ` (${nextEmbajador.active ? 'reactivado' : 'pausado'})` : ''}.`,
        fromState: current.active ? 'Activo' : 'Pausado',
        toState: nextEmbajador.active ? 'Activo' : 'Pausado',
        targetType: 'referrer',
        targetId: nextEmbajador.id,
        targetLabel: `${nextEmbajador.name} (${nextEmbajador.code})`,
        metadata: {
          code: nextEmbajador.code,
          partnerType: 'embajador',
          active: Boolean(nextEmbajador.active),
          leaderAccountId: nextEmbajador.leaderAccountId ?? null,
          ownerVendedorAccountId: nextEmbajador.ownerVendedorAccountId ?? null,
        },
      };

      const stateAccounts = isElevatedAdminRole(session.role) ? accounts : [];
      const shouldCascade =
        leaderChanged ||
        ownerChanged ||
        nextCode !== current.code ||
        nextName !== current.name ||
        nextQrStyleId !== (current.qrStyleId || 'classic-gold');

      if (USE_SUPABASE) {
        cacheReferrerMeta(nextEmbajador);
        try {
          await supabaseWriteWithOptionalColumns(
            `referrers?id=eq.${encodeURIComponent(id)}`,
            'PATCH',
            { Prefer: 'return=minimal' },
            {
              partner_type: 'embajador',
              leader_account_id: nextEmbajador.leaderAccountId ?? null,
              leader_name: nextEmbajador.leaderName ?? null,
              owner_vendedor_account_id: nextEmbajador.ownerVendedorAccountId ?? null,
              owner_vendedor_name: nextEmbajador.ownerVendedorName ?? null,
              owner_vendedor_tag: nextEmbajador.ownerVendedorTag ?? null,
              name: nextEmbajador.name,
              code: nextEmbajador.code,
              emoji: nextEmbajador.emoji ?? null,
              avatar_url: nextEmbajador.avatarUrl ?? null,
              phone: nextEmbajador.phone || null,
              notes: nextEmbajador.notes || null,
              active: nextEmbajador.active,
              qr_style_id: nextEmbajador.qrStyleId,
            },
            REFERRER_OPTIONAL_COLUMNS
          );
        } catch (err) {
          if (isUniqueViolationError(err)) {
            return res.status(409).json({
              error: `Ya existe un embajador con el código "${nextEmbajador.code}".`,
            });
          }
          if (!isMissingReferrersTableError(err)) throw err;
          const fallback = getFallbackReferrers();
          const fbIdx = fallback.findIndex((p) => p.id === id);
          if (fbIdx !== -1) {
            fallback[fbIdx] = nextEmbajador;
            saveFallbackReferrers(fallback);
          }
        }
        if (shouldCascade) {
          await cascadeEmbajadorUpdatesToQrsAndLeads(store, {
            prevEmbajador: current,
            nextEmbajador,
            updateQrNameAndStyle: true,
          });
        }
        await recordActivityLog(updateActivity);
        const updatedStore = await getActiveStore();
        return res.json({
          ok: true,
          referrer: nextEmbajador,
          state: sanitizeStateForClient(updatedStore, session, session.role, stateAccounts),
        });
      }

      existing[index] = nextEmbajador;
      store.referrers = existing;
      if (shouldCascade) {
        await cascadeEmbajadorUpdatesToQrsAndLeads(store, {
          prevEmbajador: current,
          nextEmbajador,
          updateQrNameAndStyle: true,
        });
      }
      await recordActivityLog(updateActivity, { store });
      writeStore(store);

      return res.json({
        ok: true,
        referrer: nextEmbajador,
        state: sanitizeStateForClient(store, session, session.role, stateAccounts),
      });
    } catch (err) {
      logServerError('PATCH /api/embajadores/:id', err);
      return res.status(503).json({ error: 'No se pudo actualizar el embajador.' });
    }
  });
});

// Permanent delete of an Embajador (Admin-only + current Admin password)
app.delete('/api/embajadores/:id', requireAdminRole, async (req, res) => {
  applyNoStoreHeaders(res);
  if (!(await verifyCurrentAdminPasswordForMutation(req, res))) return;
  const { id } = req.params;

  return withStoreMutationLock(async () => {
    try {
      const [store, accounts] = await Promise.all([getActiveStore(), fetchAllAuthAccounts()]);
      const existing = Array.isArray(store.referrers)
        ? store.referrers.map(normalizeReferrerRecord).filter(Boolean)
        : [];
      const target = existing.find((p) => p.id === id);
      if (!target) {
        return res.status(404).json({ error: 'Embajador no encontrado.' });
      }
      const targetRefLeaderId = getEffectiveReferrerLeaderId(target, accounts);
      if (
        isOrgLeaderRole(req.dsbSession.role) &&
        targetRefLeaderId &&
        targetRefLeaderId !== req.dsbSession.userId
      ) {
        return res.status(403).json({
          error: 'Acceso denegado. Este embajador/referido pertenece a otro Distribuidor.',
        });
      }
      if (target.partnerType !== 'embajador') {
        return res.status(400).json({
          error: 'Solo puedes eliminar embajadores desde esta ruta. Para vendedores usa Cuentas.',
        });
      }

      clearReferralVisitorBucket(target.code);

      const deleteActivity = {
        action: 'embajador_deleted',
        category: 'qr',
        ...buildActorFromSession(req.dsbSession, 'admin', 'Administrador'),
        summary: `${req.dsbSession?.displayName || req.dsbSession?.user || 'Administrador'} eliminó permanentemente al embajador "${target.name}" (${target.code}).`,
        fromState: target.code,
        toState: 'Eliminado',
        targetType: 'referrer',
        targetId: target.id,
        targetLabel: `${target.name} (${target.code})`,
        metadata: {
          code: target.code,
          partnerType: 'embajador',
          ownerVendedorAccountId: target.ownerVendedorAccountId ?? null,
        },
      };

      if (USE_SUPABASE) {
        try {
          await supabaseRest(`referrers?id=eq.${encodeURIComponent(id)}`, { method: 'DELETE' });
        } catch (err) {
          if (!isMissingReferrersTableError(err)) throw err;
          saveFallbackReferrers(getFallbackReferrers().filter((p) => p.id !== id));
        }
        memoryReferrerAvatars.delete(id);
        memoryReferrerAccountIds.delete(id);
        memoryReferrerMeta.delete(id);
        saveSupabaseOverlay();
        await recordActivityLog(deleteActivity);
        const updatedStore = await getActiveStore();
        return res.json({
          ok: true,
          state: sanitizeStateForClient(updatedStore, req.dsbSession, 'admin', accounts),
        });
      }

      store.referrers = existing.filter((p) => p.id !== id);
      await recordActivityLog(deleteActivity, { store });
      writeStore(store);

      return res.json({
        ok: true,
        state: sanitizeStateForClient(store, req.dsbSession, 'admin', accounts),
      });
    } catch (err) {
      logServerError('DELETE /api/embajadores/:id', err);
      return res.status(503).json({ error: 'No se pudo eliminar el embajador.' });
    }
  });
});

// ----------------------------------------------------------------------------
// Client-Side DevTools / Tamper Telemetry (Authenticated DSB Users, Rate-Limited)
// ----------------------------------------------------------------------------

const CLIENT_TAMPER_WINDOW_MS = 60 * 1000;
const CLIENT_TAMPER_MAX_PER_WINDOW = 10;

app.post('/api/security/client-tamper', requireDsbAuth, async (req, res) => {
  applyNoStoreHeaders(res);
  const session = req.dsbSession;
  const clientIp = getClientIp(req);
  const rateKey = session?.userId || clientIp || 'unknown';
  const nowMs = Date.now();
  const entries = recordSlidingWindowEntry(
    clientTamperRateTracker,
    rateKey,
    nowMs,
    CLIENT_TAMPER_WINDOW_MS,
    nowMs
  );
  if (entries.length > CLIENT_TAMPER_MAX_PER_WINDOW) {
    return res.status(429).json({
      error: 'Demasiados reportes de seguridad en poco tiempo.',
      retryAfterSeconds: Math.ceil(CLIENT_TAMPER_WINDOW_MS / 1000),
    });
  }

  const body = req.body && typeof req.body === 'object' && !Array.isArray(req.body) ? req.body : {};
  const rawReason = typeof body.reason === 'string' ? body.reason.trim() : '';
  const cleanReason = (rawReason.replace(/[^\w.:-]/g, '_').slice(0, 64) || 'devtools_detected');
  const cleanDetail = typeof body.detail === 'string' ? body.detail.trim().slice(0, 300) : '';

  const titleByReason = {
    devtools_shortcut: 'Intento de apertura de DevTools mediante atajo de teclado',
    session_storage_tamper: 'Alteración detectada en almacenamiento de sesión (DevTools)',
    devtools_open: 'Herramientas de desarrollador detectadas abiertas en el panel',
  };
  const title = titleByReason[cleanReason] || 'Intento de manipulación del cliente (DevTools)';
  const actorLabel = session.displayName || session.user || 'Usuario';
  const roleTagSuffix = session.tag ? `${session.role} · ${session.tag}` : session.role;
  const description = `${actorLabel} (${roleTagSuffix}) disparó alerta de protección cliente (${cleanReason})${cleanDetail ? `: ${cleanDetail}` : ''}.`;

  try {
    await recordSecurityAlert({
      code: 'devtools_tamper_attempt',
      severity: 'high',
      category: 'access',
      title,
      description,
      actorRole: session.role,
      actorName: actorLabel,
      actorTag: session.tag || null,
      ipMasked: maskIp(clientIp),
      metadata: {
        reason: cleanReason,
        detail: cleanDetail || null,
        userId: session.userId || null,
      },
    });
    return res.status(200).json({ ok: true, recorded: true });
  } catch (err) {
    logServerError('POST /api/security/client-tamper', err);
    return res.status(503).json({ error: 'No se pudo registrar el evento de seguridad.' });
  }
});

// ----------------------------------------------------------------------------
// Admin-Only Operational Activity Log Endpoint (/api/activity)
// ----------------------------------------------------------------------------

app.get('/api/activity', requireAdminRole, async (req, res) => {
  applyNoStoreHeaders(res);
  try {
    const [store, accounts] = await Promise.all([getActiveStore(), fetchAllAuthAccounts()]);
    // Strict stealth + multi-leader isolation BEFORE applying any query params
    let logs = filterActivityLogsForRole(getActiveActivityLogs(store), req.dsbSession, accounts, store);

    const actorRoleFilter =
      typeof req.query?.actorRole === 'string' ? req.query.actorRole.trim().toLowerCase() : '';
    if (actorRoleFilter && actorRoleFilter !== 'all') {
      logs = logs.filter((entry) => String(entry.actorRole || '').toLowerCase() === actorRoleFilter);
    }

    const categoryFilter =
      typeof req.query?.category === 'string' ? req.query.category.trim().toLowerCase() : '';
    if (categoryFilter && categoryFilter !== 'all') {
      logs = logs.filter((entry) => String(entry.category || '').toLowerCase() === categoryFilter);
    }

    const searchFilter =
      typeof req.query?.search === 'string' ? req.query.search.trim().toLowerCase() : '';
    if (searchFilter) {
      logs = logs.filter((entry) => {
        const haystack = [
          entry.summary,
          entry.actorName,
          entry.actorUsername,
          entry.actorTag,
          entry.targetLabel,
          entry.targetId,
          entry.action,
          entry.fromState,
          entry.toState,
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        return haystack.includes(searchFilter);
      });
    }

    const total = logs.length;
    const rawLimit = req.query?.limit !== undefined ? Number(req.query.limit) : NaN;
    const pagedLogs =
      Number.isFinite(rawLimit) && rawLimit > 0
        ? logs.slice(0, Math.min(MAX_ACTIVITY_LOGS, Math.floor(rawLimit)))
        : logs;

    return res.json({ ok: true, logs: pagedLogs, entries: pagedLogs, total });
  } catch (err) {
    logServerError('GET /api/activity', err);
    return res.status(503).json({ error: 'No se pudo consultar el historial de actividad.' });
  }
});

// ----------------------------------------------------------------------------
// Admin-Only Security & Anti-Fraud Center Endpoints (/api/security/alerts)
// ----------------------------------------------------------------------------

app.get('/api/security/alerts', requireAdminRole, async (req, res) => {
  applyNoStoreHeaders(res);
  try {
    const [store, accounts] = await Promise.all([getActiveStore(), fetchAllAuthAccounts()]);
    const rawAlerts = Array.isArray(store.securityAlerts)
      ? store.securityAlerts
          .map(normalizeSecurityAlertRecord)
          .filter(Boolean)
          .slice(0, MAX_SECURITY_ALERTS)
      : [];
    const alerts = filterSecurityAlertsForRole(rawAlerts, req.dsbSession, accounts, store);
    return res.json({ ok: true, alerts });
  } catch (err) {
    logServerError('GET /api/security/alerts', err);
    return res.status(503).json({ error: 'No se pudieron consultar las alertas de seguridad.' });
  }
});

app.patch('/api/security/alerts/:id', requireAdminRole, async (req, res) => {
  applyNoStoreHeaders(res);
  const { id } = req.params;
  const { status, reviewNote } = req.body || {};

  if (!VALID_SECURITY_ALERT_STATUSES.has(status)) {
    return res.status(400).json({
      error: 'Estado de alerta inválido. Valores permitidos: open, reviewed, dismissed.',
    });
  }

  return withStoreMutationLock(async () => {
    try {
      const [store, accounts] = await Promise.all([getActiveStore(), fetchAllAuthAccounts()]);
      const currentAlerts = Array.isArray(store.securityAlerts)
        ? store.securityAlerts.map(normalizeSecurityAlertRecord).filter(Boolean)
        : [];
      const index = currentAlerts.findIndex((item) => item.id === id);
      if (index === -1) {
        return res.status(404).json({ error: 'Alerta de seguridad no encontrada.' });
      }

      const existing = currentAlerts[index];
      if (req.dsbSession?.role !== 'ai_manager') {
        if (
          isAiManagerHiddenSecurityAlert(existing) ||
          isHiddenFromLeaderSecurityAlert(existing) ||
          isRapidLeadBypassHiddenAlert(existing, accounts, store)
        ) {
          return res.status(404).json({ error: 'Alerta de seguridad no encontrada.' });
        }
        const alertLeaderId = getEffectiveSecurityAlertLeaderId(existing, accounts, store);
        if (alertLeaderId && req.dsbSession?.userId && alertLeaderId !== req.dsbSession.userId) {
          return res.status(404).json({ error: 'Alerta de seguridad no encontrada.' });
        }
      }
      const nowIso = new Date().toISOString();
      const reviewerName = req.dsbSession?.displayName || req.dsbSession?.user || 'Admin';
      const actorRole = req.dsbSession?.role || 'admin';
      const cleanedNote =
        typeof reviewNote === 'string'
          ? reviewNote.trim().slice(0, 500) || null
          : existing.reviewNote ?? null;

      const existingMeta =
        existing.metadata && typeof existing.metadata === 'object' && !Array.isArray(existing.metadata)
          ? existing.metadata
          : {};
      const nextMetadata =
        status === 'open'
          ? existingMeta
          : {
              ...existingMeta,
              resolvedBy: reviewerName,
              resolvedAt: nowIso,
              resolvedByRole: actorRole,
              resolvedById: req.dsbSession?.userId || null,
              resolvedStatus: status,
            };

      const updatedAlert = normalizeSecurityAlertRecord({
        ...existing,
        status,
        reviewedBy: status === 'open' ? null : reviewerName,
        reviewedAt: status === 'open' ? null : nowIso,
        reviewNote: cleanedNote,
        metadata: nextMetadata,
      });

      const nextAlerts = [...currentAlerts];
      nextAlerts[index] = updatedAlert;

      const secUpdateActivity = {
        action: 'security_alert_updated',
        category: 'security',
        ...buildActorFromSession(req.dsbSession, actorRole, 'Administrador'),
        leaderAccountId: actorRole === 'ai_manager' ? null : req.dsbSession?.userId || null,
        summary: `${reviewerName} cambió el estado de la alerta "${updatedAlert.title}" de ${existing.status} a ${updatedAlert.status}.`,
        fromState: existing.status,
        toState: updatedAlert.status,
        targetType: 'security',
        targetId: updatedAlert.id,
        targetLabel: updatedAlert.title,
        metadata: {
          code: updatedAlert.code,
          severity: updatedAlert.severity,
          ...(status !== 'open' ? { resolvedBy: reviewerName, resolvedAt: nowIso } : {}),
        },
      };

      if (USE_SUPABASE) {
        saveFallbackSecurityAlerts(nextAlerts);
        if (!securityAlertsTableMissing) {
          try {
            await supabaseRest(`security_alerts?id=eq.${encodeURIComponent(id)}`, {
              method: 'PATCH',
              headers: { Prefer: 'return=minimal' },
              body: JSON.stringify({
                status: updatedAlert.status,
                reviewed_by: updatedAlert.reviewedBy,
                reviewed_at: updatedAlert.reviewedAt,
                review_note: updatedAlert.reviewNote,
                metadata: updatedAlert.metadata,
              }),
            });
          } catch (err) {
            if (isMissingSecurityAlertsTableError(err)) {
              securityAlertsTableMissing = true;
            } else {
              throw err;
            }
          }
        }
        await recordActivityLog(secUpdateActivity);
        const updatedStore = await getActiveStore();
        const sanitized = sanitizeStateForClient(updatedStore, req.dsbSession, actorRole, accounts);
        return res.json({
          ok: true,
          alert: updatedAlert,
          alerts: sanitized.securityAlerts,
          state: sanitized,
        });
      }

      store.securityAlerts = nextAlerts.slice(0, MAX_SECURITY_ALERTS);
      await recordActivityLog(secUpdateActivity, { store });
      writeStore(store);
      const sanitized = sanitizeStateForClient(store, req.dsbSession, actorRole, accounts);
      return res.json({
        ok: true,
        alert: updatedAlert,
        alerts: sanitized.securityAlerts,
        state: sanitized,
      });
    } catch (err) {
      logServerError('PATCH /api/security/alerts/:id', err);
      return res.status(503).json({ error: 'No se pudo actualizar el estado de la alerta.' });
    }
  });
});

app.post('/api/security/alerts/bulk-status', requireAdminRole, async (req, res) => {
  applyNoStoreHeaders(res);
  const { action } = req.body || {};
  if (action !== 'mark_all_reviewed' && action !== 'clear_resolved') {
    return res.status(400).json({
      error: 'Acción inválida. Usa "mark_all_reviewed" o "clear_resolved".',
    });
  }

  return withStoreMutationLock(async () => {
    try {
      const [store, accounts] = await Promise.all([getActiveStore(), fetchAllAuthAccounts()]);
      const currentAlerts = Array.isArray(store.securityAlerts)
        ? store.securityAlerts.map(normalizeSecurityAlertRecord).filter(Boolean)
        : [];
      const nowIso = new Date().toISOString();
      const reviewerName = req.dsbSession?.displayName || req.dsbSession?.user || 'Admin';

      const isAiManager = req.dsbSession?.role === 'ai_manager';
      const actorRole = req.dsbSession?.role || 'admin';
      const leaderScopeId = !isAiManager && req.dsbSession?.userId ? String(req.dsbSession.userId) : null;
      const alertInScope = (item) => {
        if (!leaderScopeId) return true;
        if (
          isAiManagerHiddenSecurityAlert(item) ||
          isHiddenFromLeaderSecurityAlert(item) ||
          isRapidLeadBypassHiddenAlert(item, accounts, store)
        ) {
          return false;
        }
        return getEffectiveSecurityAlertLeaderId(item, accounts, store) === leaderScopeId;
      };
      const affectedAlerts = [];

      let nextAlerts;
      if (action === 'mark_all_reviewed') {
        nextAlerts = currentAlerts.map((item) => {
          if (item.status === 'open' && alertInScope(item)) {
            const baseMeta =
              item.metadata && typeof item.metadata === 'object' && !Array.isArray(item.metadata)
                ? item.metadata
                : {};
            const updated = normalizeSecurityAlertRecord({
              ...item,
              status: 'reviewed',
              reviewedBy: reviewerName,
              reviewedAt: nowIso,
              metadata: {
                ...baseMeta,
                resolvedBy: reviewerName,
                resolvedAt: nowIso,
                resolvedByRole: actorRole,
                resolvedById: req.dsbSession?.userId || null,
                resolvedStatus: 'reviewed',
              },
            });
            affectedAlerts.push(updated);
            return updated;
          }
          return item;
        });
      } else if (isAiManager) {
        // AI Manager performs true physical purge of resolved alerts
        nextAlerts = currentAlerts.filter((item) => {
          if (item.status !== 'open' && alertInScope(item)) {
            affectedAlerts.push(item);
            return false;
          }
          return true;
        });
      } else {
        // Propietario (admin) NEVER physically deletes alerts — soft-hide from Propietario panel while preserving full forensic history for AI Manager
        nextAlerts = currentAlerts.map((item) => {
          if (item.status !== 'open' && alertInScope(item)) {
            const updated = markSecurityAlertHiddenFromLeader(item, {
              nowIso,
              actorName: reviewerName,
              actorId: req.dsbSession?.userId || null,
              extraMetadata: {
                resolvedBy: item.metadata?.resolvedBy || item.reviewedBy || reviewerName,
                resolvedAt: item.metadata?.resolvedAt || item.reviewedAt || nowIso,
              },
            });
            affectedAlerts.push(updated);
            return updated;
          }
          return item;
        });
      }

      const secBulkActivity = {
        action: 'security_alert_updated',
        category: 'security',
        ...buildActorFromSession(req.dsbSession, actorRole, 'Distribuidor'),
        leaderAccountId: leaderScopeId,
        summary:
          action === 'mark_all_reviewed'
            ? `${reviewerName} marcó todas las alertas abiertas como revisadas (${affectedAlerts.length}).`
            : isAiManager
              ? `${reviewerName} eliminó permanentemente ${affectedAlerts.length} alerta(s) revisadas o descartadas.`
              : `${reviewerName} limpió ${affectedAlerts.length} alerta(s) revisadas o descartadas (ocultadas en panel de Distribuidor; conservadas en registro interno de AI Manager).`,
        fromState: null,
        toState:
          action === 'mark_all_reviewed'
            ? 'reviewed'
            : isAiManager
              ? 'cleared'
              : 'cleared_leader_hidden',
        targetType: 'security',
        targetId: null,
        targetLabel: action === 'mark_all_reviewed' ? 'Revisión masiva de alertas' : 'Limpieza de alertas',
        metadata: {
          bulkAction: action,
          affectedCount: affectedAlerts.length,
          ...(action === 'clear_resolved' && !isAiManager
            ? { hiddenFromLeader: true, preservedForAiManager: true }
            : {}),
        },
      };

      if (USE_SUPABASE) {
        saveFallbackSecurityAlerts(nextAlerts);
        if (!securityAlertsTableMissing) {
          try {
            if (isAiManager && action === 'clear_resolved') {
              await supabaseRest('security_alerts?status=in.(reviewed,dismissed)', {
                method: 'DELETE',
              });
            } else {
              for (const updated of affectedAlerts) {
                if (action === 'mark_all_reviewed') {
                  await supabaseRest(`security_alerts?id=eq.${encodeURIComponent(updated.id)}`, {
                    method: 'PATCH',
                    headers: { Prefer: 'return=minimal' },
                    body: JSON.stringify({
                      status: 'reviewed',
                      reviewed_by: reviewerName,
                      reviewed_at: nowIso,
                      metadata: updated.metadata,
                    }),
                  });
                } else {
                  await supabaseRest(`security_alerts?id=eq.${encodeURIComponent(updated.id)}`, {
                    method: 'PATCH',
                    headers: { Prefer: 'return=minimal' },
                    body: JSON.stringify({
                      metadata: updated.metadata,
                    }),
                  });
                }
              }
            }
          } catch (err) {
            if (isMissingSecurityAlertsTableError(err)) {
              securityAlertsTableMissing = true;
            } else {
              throw err;
            }
          }
        }
        await recordActivityLog(secBulkActivity);
        const updatedStore = await getActiveStore();
        const sanitized = sanitizeStateForClient(updatedStore, req.dsbSession, actorRole, accounts);
        return res.json({
          ok: true,
          alerts: sanitized.securityAlerts,
          state: sanitized,
        });
      }

      store.securityAlerts = nextAlerts.slice(0, MAX_SECURITY_ALERTS);
      await recordActivityLog(secBulkActivity, { store });
      writeStore(store);
      const sanitized = sanitizeStateForClient(store, req.dsbSession, actorRole, accounts);
      return res.json({
        ok: true,
        alerts: sanitized.securityAlerts,
        state: sanitized,
      });
    } catch (err) {
      logServerError('POST /api/security/alerts/bulk-status', err);
      return res.status(503).json({ error: 'No se pudo actualizar el lote de alertas.' });
    }
  });
});

app.post('/api/security/sanitize-account', requireAdminRole, async (req, res) => {
  applyNoStoreHeaders(res);
  const body = req.body && typeof req.body === 'object' ? req.body : {};
  const rawTag = typeof body.tag === 'string' ? body.tag.trim() : '';
  const rawAccountId = typeof body.accountId === 'string' ? body.accountId.trim() : '';
  const rawActorName = typeof body.actorName === 'string' ? body.actorName.trim() : '';
  const requestedScope = body.scope === 'all' || body.scope === 'account' ? body.scope : null;

  const isAllScope =
    requestedScope === 'all' || (!rawTag && !rawAccountId && !rawActorName);

  return withStoreMutationLock(async () => {
    try {
      const [store, accounts] = await Promise.all([getActiveStore(), fetchAllAuthAccounts()]);
      const currentAlerts = Array.isArray(store.securityAlerts)
        ? store.securityAlerts.map(normalizeSecurityAlertRecord).filter(Boolean)
        : [];
      const actorName = req.dsbSession?.displayName || req.dsbSession?.user || 'Admin';
      const nowIso = new Date().toISOString();
      const isAiManager = req.dsbSession?.role === 'ai_manager';
      const actorRole = req.dsbSession?.role || 'admin';
      const leaderScopeId =
        !isAiManager && req.dsbSession?.userId ? String(req.dsbSession.userId) : null;

      const alertInScope = (item) => {
        if (!leaderScopeId) return true;
        if (
          isAiManagerHiddenSecurityAlert(item) ||
          isHiddenFromLeaderSecurityAlert(item) ||
          isRapidLeadBypassHiddenAlert(item, accounts, store)
        ) {
          return false;
        }
        return getEffectiveSecurityAlertLeaderId(item, accounts, store) === leaderScopeId;
      };

      const normTagKey = (value) => {
        if (typeof value !== 'string' || !value.trim()) return '';
        return normalizeReferralCode(value) || value.trim().toUpperCase();
      };

      const removedIds = [];
      const softHiddenAlerts = [];
      let nextAlerts = currentAlerts;
      let sanitizeActivity;

      if (isAllScope) {
        if (isAiManager) {
          // AI Manager performs true physical deletion of all alerts
          nextAlerts = currentAlerts.filter((item) => {
            if (alertInScope(item)) {
              removedIds.push(item.id);
              return false;
            }
            return true;
          });
        } else {
          // Propietario (admin) NEVER physically deletes alerts — soft-hide from Propietario panel while preserving full forensic history for AI Manager
          nextAlerts = currentAlerts.map((item) => {
            if (alertInScope(item)) {
              const updated = markSecurityAlertHiddenFromLeader(item, {
                nowIso,
                actorName,
                actorId: req.dsbSession?.userId || null,
              });
              softHiddenAlerts.push(updated);
              return updated;
            }
            return item;
          });
        }

        const affectedCount = isAiManager ? removedIds.length : softHiddenAlerts.length;

        // Clear in-memory fraud rate trackers (global for ai_manager, scoped for admin/Propietario)
        if (!leaderScopeId) {
          vendedorActivityTracker.clear();
          teleReposoTracker.clear();
          teleScheduleTracker.clear();
          alertDedupBuckets.clear();
        } else {
          const scopedAccountIds = new Set([leaderScopeId]);
          const scopedTags = new Set();
          for (const acc of accounts) {
            if (!acc || !acc.id) continue;
            if (
              acc.id === leaderScopeId ||
              getEffectiveAccountLeaderId(acc, accounts) === leaderScopeId
            ) {
              scopedAccountIds.add(acc.id);
              const t = normTagKey(acc.tag || acc.username);
              if (t) scopedTags.add(t);
            }
          }
          for (const accId of scopedAccountIds) {
            vendedorActivityTracker.delete(accId);
            teleReposoTracker.delete(accId);
            teleScheduleTracker.delete(accId);
          }
          for (const key of Array.from(alertDedupBuckets.keys())) {
            let shouldDelete = false;
            for (const accId of scopedAccountIds) {
              if (key.includes(accId)) {
                shouldDelete = true;
                break;
              }
            }
            if (!shouldDelete) {
              const upperKey = key.toUpperCase();
              for (const tag of scopedTags) {
                if (upperKey.includes(tag)) {
                  shouldDelete = true;
                  break;
                }
              }
            }
            if (shouldDelete) alertDedupBuckets.delete(key);
          }
        }

        sanitizeActivity = {
          action: 'account_sanitized',
          category: 'security',
          ...buildActorFromSession(req.dsbSession, actorRole, 'Distribuidor'),
          leaderAccountId: leaderScopeId,
          summary: isAiManager
            ? `${actorName} saneó todas las cuentas y purgó permanentemente ${affectedCount} alerta(s) de seguridad.`
            : `${actorName} saneó todas las cuentas (${affectedCount} alerta(s) ocultadas en panel de Distribuidor; conservadas en registro interno de AI Manager).`,
          fromState: null,
          toState: isAiManager ? 'sanitized' : 'sanitized_leader_hidden',
          targetType: 'security',
          targetId: null,
          targetLabel: 'Saneamiento general de cuentas',
          metadata: {
            scope: 'all',
            removedCount: affectedCount,
            ...(isAiManager ? { physicalDelete: true } : { hiddenFromLeader: true, preservedForAiManager: true }),
          },
        };
      } else {
        // Resolve target account and/or referrer
        const targetTagKey = normTagKey(rawTag);
        const lowerActorName = rawActorName.toLowerCase();

        const matchedAccount =
          (rawAccountId && accounts.find((a) => a && a.id === rawAccountId)) ||
          (targetTagKey &&
            accounts.find(
              (a) =>
                a &&
                (normTagKey(a.tag) === targetTagKey || normTagKey(a.username) === targetTagKey)
            )) ||
          (lowerActorName &&
            accounts.find(
              (a) =>
                a &&
                (String(a.username || '').trim().toLowerCase() === lowerActorName ||
                  String(a.displayName || '').trim().toLowerCase() === lowerActorName)
            )) ||
          null;

        const referrersList = Array.isArray(store.referrers) ? store.referrers : [];
        const matchedReferrer =
          (rawAccountId && referrersList.find((r) => r && r.id === rawAccountId)) ||
          (targetTagKey &&
            referrersList.find((r) => r && normTagKey(r.code) === targetTagKey)) ||
          (lowerActorName &&
            referrersList.find(
              (r) => r && String(r.name || '').trim().toLowerCase() === lowerActorName
            )) ||
          null;

        // Enforce strict leader ownership for admin (Propietario)
        if (leaderScopeId) {
          if (matchedAccount) {
            if (matchedAccount.role === 'ai_manager') {
              return res.status(403).json({
                error: 'No tienes permisos para sanear esta cuenta.',
              });
            }
            const accountLeaderId =
              isOrgLeaderRole(matchedAccount.role)
                ? matchedAccount.id
                : getEffectiveAccountLeaderId(matchedAccount, accounts);
            if (accountLeaderId && accountLeaderId !== leaderScopeId) {
              return res.status(403).json({
                error: 'No puedes sanear cuentas que pertenecen a otro Distribuidor.',
              });
            }
          } else if (matchedReferrer) {
            const refLeaderId = getEffectiveReferrerLeaderId(matchedReferrer, accounts);
            if (refLeaderId && refLeaderId !== leaderScopeId) {
              return res.status(403).json({
                error: 'No puedes sanear cuentas que pertenecen a otro Distribuidor.',
              });
            }
          }
        }

        const tagSet = new Set();
        const nameSet = new Set();

        if (targetTagKey) tagSet.add(targetTagKey);
        if (rawTag) nameSet.add(rawTag.toLowerCase());
        if (lowerActorName) nameSet.add(lowerActorName);

        if (matchedAccount) {
          const accTag = normTagKey(matchedAccount.tag);
          const accUserTag = normTagKey(matchedAccount.username);
          if (accTag) tagSet.add(accTag);
          if (accUserTag) tagSet.add(accUserTag);
          if (matchedAccount.username) {
            nameSet.add(String(matchedAccount.username).trim().toLowerCase());
          }
          if (matchedAccount.displayName) {
            nameSet.add(String(matchedAccount.displayName).trim().toLowerCase());
          }
          if (matchedAccount.tag) {
            nameSet.add(String(matchedAccount.tag).trim().toLowerCase());
          }
        }

        if (matchedReferrer) {
          const refTag = normTagKey(matchedReferrer.code);
          if (refTag) tagSet.add(refTag);
          if (matchedReferrer.name) {
            nameSet.add(String(matchedReferrer.name).trim().toLowerCase());
          }
          if (matchedReferrer.code) {
            nameSet.add(String(matchedReferrer.code).trim().toLowerCase());
          }
        }

        const matchesAccountIdentifiers = (item) => {
          const aTag = normTagKey(item.actorTag);
          if (aTag && tagSet.has(aTag)) return true;
          const rTag = normTagKey(item.referralCode);
          if (rTag && tagSet.has(rTag)) return true;
          const aName = String(item.actorName || '').trim().toLowerCase();
          if (aName && nameSet.has(aName)) return true;
          const aTagLower = String(item.actorTag || '').trim().toLowerCase();
          if (aTagLower && nameSet.has(aTagLower)) return true;
          return false;
        };

        // If no account/referrer record was resolved for a Propietario, deny if matching alerts belong exclusively to another Propietario
        if (leaderScopeId && !matchedAccount && !matchedReferrer) {
          const isForeignAlert = (item) =>
            isAiManagerHiddenSecurityAlert(item) ||
            getEffectiveSecurityAlertLeaderId(item, accounts, store) !== leaderScopeId;
          const hasForeignMatch = currentAlerts.some(
            (item) => matchesAccountIdentifiers(item) && isForeignAlert(item)
          );
          const hasOwnedMatch = currentAlerts.some(
            (item) => matchesAccountIdentifiers(item) && !isForeignAlert(item)
          );
          if (hasForeignMatch && !hasOwnedMatch) {
            return res.status(403).json({
              error: 'No puedes sanear cuentas que pertenecen a otro Distribuidor.',
            });
          }
        }

        if (isAiManager) {
          // AI Manager performs true physical deletion of matching alerts
          nextAlerts = currentAlerts.filter((item) => {
            if (alertInScope(item) && matchesAccountIdentifiers(item)) {
              removedIds.push(item.id);
              return false;
            }
            return true;
          });
        } else {
          // Propietario (admin) NEVER physically deletes alerts — soft-hide from Propietario panel while preserving full forensic history for AI Manager
          nextAlerts = currentAlerts.map((item) => {
            if (alertInScope(item) && matchesAccountIdentifiers(item)) {
              const updated = markSecurityAlertHiddenFromLeader(item, {
                nowIso,
                actorName,
                actorId: req.dsbSession?.userId || null,
              });
              softHiddenAlerts.push(updated);
              return updated;
            }
            return item;
          });
        }

        const affectedCount = isAiManager ? removedIds.length : softHiddenAlerts.length;

        // Clear in-memory fraud rate trackers for this account
        const trackerIds = new Set();
        if (matchedAccount?.id) trackerIds.add(matchedAccount.id);
        if (rawAccountId) trackerIds.add(rawAccountId);
        for (const tid of trackerIds) {
          vendedorActivityTracker.delete(tid);
          teleReposoTracker.delete(tid);
          teleScheduleTracker.delete(tid);
        }
        for (const key of Array.from(alertDedupBuckets.keys())) {
          let shouldDelete = false;
          for (const tid of trackerIds) {
            if (key.includes(tid)) {
              shouldDelete = true;
              break;
            }
          }
          if (!shouldDelete) {
            const upperKey = key.toUpperCase();
            for (const tag of tagSet) {
              if (upperKey.includes(tag)) {
                shouldDelete = true;
                break;
              }
            }
          }
          if (shouldDelete) alertDedupBuckets.delete(key);
        }

        const targetLabel =
          matchedAccount?.displayName ||
          matchedAccount?.username ||
          matchedReferrer?.name ||
          rawActorName ||
          rawTag ||
          rawAccountId ||
          'Cuenta';

        sanitizeActivity = {
          action: 'account_sanitized',
          category: 'security',
          ...buildActorFromSession(req.dsbSession, actorRole, 'Distribuidor'),
          leaderAccountId: leaderScopeId,
          summary: isAiManager
            ? `${actorName} saneó la cuenta "${targetLabel}" y purgó permanentemente ${affectedCount} alerta(s) de seguridad.`
            : `${actorName} saneó la cuenta "${targetLabel}" (${affectedCount} alerta(s) ocultadas en panel de Distribuidor; conservadas en registro interno de AI Manager).`,
          fromState: null,
          toState: isAiManager ? 'sanitized' : 'sanitized_leader_hidden',
          targetType: 'account',
          targetId: matchedAccount?.id || matchedReferrer?.id || rawAccountId || null,
          targetLabel,
          metadata: {
            scope: 'account',
            tag: targetTagKey || matchedAccount?.tag || matchedReferrer?.code || null,
            removedCount: affectedCount,
            ...(isAiManager ? { physicalDelete: true } : { hiddenFromLeader: true, preservedForAiManager: true }),
          },
        };
      }

      const affectedCount = isAiManager ? removedIds.length : softHiddenAlerts.length;

      if (USE_SUPABASE) {
        saveFallbackSecurityAlerts(nextAlerts);
        if (!securityAlertsTableMissing) {
          try {
            if (isAiManager) {
              if (isAllScope) {
                await supabaseRest('security_alerts?id=not.is.null', { method: 'DELETE' });
              } else {
                for (const alertId of removedIds) {
                  await supabaseRest(`security_alerts?id=eq.${encodeURIComponent(alertId)}`, {
                    method: 'DELETE',
                  });
                }
              }
            } else {
              for (const updated of softHiddenAlerts) {
                await supabaseRest(`security_alerts?id=eq.${encodeURIComponent(updated.id)}`, {
                  method: 'PATCH',
                  headers: { Prefer: 'return=minimal' },
                  body: JSON.stringify({
                    metadata: updated.metadata,
                  }),
                });
              }
            }
          } catch (err) {
            if (isMissingSecurityAlertsTableError(err)) {
              securityAlertsTableMissing = true;
            } else {
              throw err;
            }
          }
        }
        await recordActivityLog(sanitizeActivity);
        const updatedStore = await getActiveStore();
        const sanitized = sanitizeStateForClient(
          updatedStore,
          req.dsbSession,
          actorRole,
          accounts
        );
        return res.json({
          ok: true,
          removedCount: affectedCount,
          alerts: sanitized.securityAlerts,
          state: sanitized,
        });
      }

      store.securityAlerts = nextAlerts.slice(0, MAX_SECURITY_ALERTS);
      await recordActivityLog(sanitizeActivity, { store });
      writeStore(store);
      const sanitized = sanitizeStateForClient(
        store,
        req.dsbSession,
        actorRole,
        accounts
      );
      return res.json({
        ok: true,
        removedCount: affectedCount,
        alerts: sanitized.securityAlerts,
        state: sanitized,
      });
    } catch (err) {
      logServerError('POST /api/security/sanitize-account', err);
      return res.status(503).json({ error: 'No se pudo sanear la cuenta.' });
    }
  });
});

// ----------------------------------------------------------------------------
// Exclusive AI Manager Control Endpoints (/api/ai-manager/*)
// ----------------------------------------------------------------------------

async function handlePatchProcessControls(req, res) {
  applyNoStoreHeaders(res);
  const updates = req.body && typeof req.body === 'object' && !Array.isArray(req.body) ? req.body : {};

  if (
    Object.prototype.hasOwnProperty.call(updates, 'aiManagerAccentColor') &&
    updates.aiManagerAccentColor !== undefined
  ) {
    const colorCheck = normalizeAiManagerAccentColor(updates.aiManagerAccentColor);
    if (!colorCheck.ok) {
      return res.status(400).json({ error: colorCheck.error });
    }
  }
  if (
    Object.prototype.hasOwnProperty.call(updates, 'roleAccentColors') &&
    updates.roleAccentColors !== undefined
  ) {
    const roleColorsCheck = validateRoleAccentColorsUpdate(updates.roleAccentColors);
    if (!roleColorsCheck.ok) {
      return res.status(400).json({ error: roleColorsCheck.error });
    }
  }

  return withStoreMutationLock(async () => {
    try {
      const [store, accounts] = await Promise.all([getActiveStore(), fetchAllAuthAccounts()]);
      const prevControls = sanitizeProcessControls(
        store.settings?.processControls,
        DEFAULT_PROCESS_CONTROLS
      );
      const nextControls = sanitizeProcessControls(updates, prevControls);
      const nowIso = new Date().toISOString();

      const actor = buildActorFromSession(req.dsbSession, 'ai_manager', 'Juan Orozco');
      const changedKeys = Object.keys(DEFAULT_PROCESS_CONTROLS).filter(
        (k) => JSON.stringify(prevControls[k]) !== JSON.stringify(nextControls[k])
      );
      const activityEntry = {
        action: 'process_controls_updated',
        category: 'system',
        ...actor,
        summary: `${actor.actorName} actualizó los controles de proceso del sistema${changedKeys.length > 0 ? ` (${changedKeys.join(', ')})` : ''}.`,
        fromState: prevControls.publicFormEnabled ? 'Formulario Activo' : 'Formulario Pausado',
        toState: nextControls.publicFormEnabled ? 'Formulario Activo' : 'Formulario Pausado',
        targetType: 'settings',
        targetId: 'process_controls',
        targetLabel: 'Controles de Proceso',
        metadata: {
          publicFormEnabled: nextControls.publicFormEnabled,
          welcomeVideoEnabled: nextControls.welcomeVideoEnabled,
          qualificationQuizEnabled: nextControls.qualificationQuizEnabled,
          giftRevealEnabled: nextControls.giftRevealEnabled,
          clientGuardEnabled: nextControls.clientGuardEnabled,
          aiManagerAccentColor: nextControls.aiManagerAccentColor,
          roleAccentColors: nextControls.roleAccentColors,
        },
      };

      if (USE_SUPABASE) {
        memoryProcessControls = nextControls;
        memorySettingsFallback.processControls = nextControls;
        saveSupabaseOverlay();
        await supabaseWriteWithOptionalColumns(
          'app_settings?id=eq.default',
          'PATCH',
          { Prefer: 'return=minimal' },
          {
            process_controls: nextControls,
            updated_at: nowIso,
          },
          [
            'gift_theme',
            'custom_box_color',
            'showcase_style',
            'randomize_gifts',
            'referral_prize_rule',
            'process_controls',
          ]
        );
        await recordActivityLog(activityEntry);
        const updatedStore = await getActiveStore();
        const sanitized = sanitizeStateForClient(
          updatedStore,
          req.dsbSession,
          'ai_manager',
          accounts
        );
        return res.json({
          ok: true,
          processControls: nextControls,
          state: sanitized,
        });
      }

      store.settings = {
        ...store.settings,
        processControls: nextControls,
      };
      await recordActivityLog(activityEntry, { store });
      writeStore(store);
      const sanitized = sanitizeStateForClient(store, req.dsbSession, 'ai_manager', accounts);
      return res.json({
        ok: true,
        processControls: nextControls,
        state: sanitized,
      });
    } catch (err) {
      logServerError(`PATCH ${req.originalUrl || '/api/ai-manager/process-controls'}`, err);
      return res.status(503).json({ error: 'No se pudieron actualizar los controles de proceso.' });
    }
  });
}

app.patch('/api/ai-manager/process-controls', requireAiManagerRole, handlePatchProcessControls);
app.patch('/api/settings/process-controls', requireAiManagerRole, handlePatchProcessControls);

async function handleAiManagerUpdateAccountCredentials(req, res) {
  applyNoStoreHeaders(res);
  const { id } = req.params;
  const { username, displayName, tag, newPassword, newPin, active, role } = req.body || {};

  return withStoreMutationLock(async () => {
    try {
      const [accounts, store] = await Promise.all([fetchAllAuthAccounts(), getActiveStore()]);
      const current = accounts.find((a) => a.id === id);
      if (!current) {
        return res.status(404).json({ error: 'Cuenta no encontrada.' });
      }

      const nextAccount = { ...current };
      const previousTag = current.tag;
      const isSelf = String(current.id) === String(req.dsbSession.userId);
      let hasChange = false;

      if (username !== undefined) {
        const cleanUser = typeof username === 'string' ? username.trim() : '';
        if (!USERNAME_RE.test(cleanUser) || cleanUser.toLowerCase() === 'admincripian') {
          return res.status(400).json({
            error: 'El usuario debe tener entre 3 y 40 caracteres válidos (letras, números, . _ -).',
          });
        }
        const dup = accounts.some(
          (a) => a.id !== current.id && a.username.toLowerCase() === cleanUser.toLowerCase()
        );
        if (dup) {
          return res.status(409).json({ error: `El usuario "${cleanUser}" ya está en uso.` });
        }
        nextAccount.username = cleanUser;
        hasChange = true;
      }

      if (displayName !== undefined) {
        const cleanName = typeof displayName === 'string' ? displayName.trim() : '';
        if (cleanName.length < 2) {
          return res.status(400).json({ error: 'El nombre visible debe tener al menos 2 caracteres.' });
        }
        nextAccount.displayName = cleanName.slice(0, 100);
        hasChange = true;
      }

      if (tag !== undefined) {
        const normalizedTag = normalizeReferralCode(tag);
        if (!normalizedTag) {
          return res.status(400).json({
            error: 'El tag debe tener entre 2 y 32 caracteres alfanuméricos o guiones.',
          });
        }
        const dupAcc = accounts.some(
          (a) => a.id !== current.id && a.tag.toUpperCase() === normalizedTag
        );
        if (dupAcc) {
          return res.status(409).json({ error: `El tag "${normalizedTag}" ya está en uso por otra cuenta.` });
        }
        const dupRef = (store.referrers || []).some(
          (r) => r.accountId !== current.id && r.code.toUpperCase() === normalizedTag
        );
        if (dupRef) {
          return res.status(409).json({ error: `El tag "${normalizedTag}" ya está en uso por otro embajador.` });
        }
        nextAccount.tag = normalizedTag;
        hasChange = true;
      }

      if (role !== undefined) {
        const cleanRole = typeof role === 'string' ? role.trim() : '';
        if (!VALID_ROLES.has(cleanRole)) {
          return res.status(400).json({
            error: 'Rol inválido. Valores permitidos: ai_manager, lider, admin, telemarketing, vendedor.',
          });
        }
        if (isSelf && cleanRole !== 'ai_manager') {
          return res.status(400).json({
            error: 'No puedes degradar tu propia cuenta de AI Manager.',
          });
        }
        nextAccount.role = cleanRole;
        if (!isElevatedAdminRole(cleanRole)) {
          nextAccount.pinSalt = null;
          nextAccount.pinHash = null;
        }
        hasChange = true;
      }

      if (typeof newPassword === 'string' && newPassword.length > 0) {
        if (newPassword.length < 8) {
          return res.status(400).json({
            error: 'La nueva contraseña debe tener al menos 8 caracteres.',
          });
        }
        const hashed = hashSecret(newPassword);
        nextAccount.passwordSalt = hashed.salt;
        nextAccount.passwordHash = USE_SUPABASE ? hashed.combined : hashed.hash;
        nextAccount.passwordVaultEnc = encryptVaultPassword(newPassword);
        hasChange = true;
      }

      if (newPin === null) {
        nextAccount.pinSalt = null;
        nextAccount.pinHash = null;
        hasChange = true;
      } else if (typeof newPin === 'string' && newPin.trim().length > 0) {
        const cleanPin = newPin.trim();
        if (!/^\d{4,12}$/.test(cleanPin)) {
          return res.status(400).json({
            error: 'El nuevo PIN debe contener entre 4 y 12 dígitos numéricos.',
          });
        }
        const hashedPin = hashSecret(cleanPin);
        nextAccount.pinSalt = hashedPin.salt;
        nextAccount.pinHash = USE_SUPABASE ? hashedPin.combined : hashedPin.hash;
        hasChange = true;
      }

      if (typeof active === 'boolean') {
        if (isSelf && !active) {
          return res.status(400).json({
            error: 'No puedes desactivar tu propia cuenta de AI Manager.',
          });
        }
        nextAccount.active = active;
        hasChange = true;
      }

      if (!hasChange) {
        return res.status(400).json({
          error: 'Debes indicar al menos un campo a actualizar.',
        });
      }

      nextAccount.tokenVersion = (current.tokenVersion || 1) + 1;
      nextAccount.updatedAt = new Date().toISOString();

      await persistUpdatedAuthAccount(nextAccount);

      if (nextAccount.role === 'vendedor') {
        await syncVendedorReferrer(store, nextAccount, { mode: 'upsert', previousTag });
      }

      const actor = buildActorFromSession(req.dsbSession, 'ai_manager', 'Juan Orozco');
      await recordActivityLog(
        {
          action: 'ai_manager_credentials_updated',
          category: 'accounts',
          ...actor,
          summary: `${actor.actorName} actualizó credenciales/parámetros de "${nextAccount.displayName}" (@${nextAccount.username}, rol ${nextAccount.role}).`,
          fromState: current.role,
          toState: nextAccount.role,
          targetType: 'account',
          targetId: nextAccount.id,
          targetLabel: `${nextAccount.displayName} (@${nextAccount.username})`,
          metadata: {
            changedUsername: username !== undefined,
            changedPassword: Boolean(typeof newPassword === 'string' && newPassword.length > 0),
            changedPin: newPin === null || Boolean(typeof newPin === 'string' && newPin.trim().length > 0),
            active: Boolean(nextAccount.active),
            tokenVersion: nextAccount.tokenVersion,
          },
        },
        { store: USE_SUPABASE ? undefined : store }
      );

      let freshSessionToken;
      if (isSelf) {
        const auth = ensureAuthStore();
        const signingSecret = getSigningSecret(auth);
        freshSessionToken = signToken(
          {
            scope: 'dsb_session',
            userId: nextAccount.id,
            user: nextAccount.username,
            role: nextAccount.role,
            tokenVersion: nextAccount.tokenVersion,
            exp: Date.now() + 8 * 60 * 60 * 1000,
          },
          signingSecret
        );
      }

      const [updatedAccounts, updatedStore] = await Promise.all([
        fetchAllAuthAccounts(),
        USE_SUPABASE ? getActiveStore() : Promise.resolve(store),
      ]);
      const sanitizedState = sanitizeStateForClient(
        updatedStore,
        isSelf
          ? {
              ...req.dsbSession,
              user: nextAccount.username,
              username: nextAccount.username,
              displayName: nextAccount.displayName,
              tag: nextAccount.tag,
              role: nextAccount.role,
              tokenVersion: nextAccount.tokenVersion,
            }
          : req.dsbSession,
        'ai_manager',
        updatedAccounts
      );

      return res.json({
        ok: true,
        account: sanitizeAccountForClient(
          nextAccount,
          updatedStore.referrers,
          updatedAccounts,
          getAuthorizedLeaderCreatorIds(updatedStore),
          getAuthorizedCrossDistribuidorTransferIds(updatedStore),
          null,
          { includeAiManagerFields: true, processControls: updatedStore.settings?.processControls }
        ),
        state: sanitizedState,
        ...(freshSessionToken ? { sessionToken: freshSessionToken } : {}),
        message: 'Credenciales actualizadas correctamente por AI Manager.',
      });
    } catch (err) {
      logServerError(`${req.method} /api/ai-manager/accounts/:id/credentials`, err);
      if (isUniqueViolationError(err)) {
        return res.status(409).json({ error: 'El usuario o tag indicado ya está en uso.' });
      }
      return res.status(503).json({ error: 'No se pudieron actualizar las credenciales de la cuenta.' });
    }
  });
}

app.post('/api/ai-manager/accounts/:id/credentials', requireAiManagerRole, handleAiManagerUpdateAccountCredentials);
app.patch('/api/ai-manager/accounts/:id/credentials', requireAiManagerRole, handleAiManagerUpdateAccountCredentials);

app.get('/api/ai-manager/accounts/:id/reveal-password', requireAiManagerRole, async (req, res) => {
  applyNoStoreHeaders(res);
  const { id } = req.params;
  try {
    const account = await findAuthAccountById(id);
    if (!account) {
      return res.status(404).json({ error: 'Cuenta no encontrada.' });
    }

    const decrypted = account.passwordVaultEnc
      ? decryptVaultPassword(account.passwordVaultEnc)
      : null;
    const captured = typeof decrypted === 'string' && decrypted.length > 0;

    const actor = buildActorFromSession(req.dsbSession, 'ai_manager', 'Juan Orozco');
    await recordActivityLog({
      action: 'ai_manager_password_revealed',
      category: 'security',
      ...actor,
      summary: `${actor.actorName} consultó la bóveda de credenciales de "${account.displayName}" (@${account.username}).`,
      fromState: null,
      toState: captured ? 'Credencial revelada' : 'Sin captura previa',
      targetType: 'account',
      targetId: account.id,
      targetLabel: `${account.displayName} (@${account.username})`,
      metadata: {
        role: account.role,
        username: account.username,
        captured,
      },
    });

    return res.json({
      ok: true,
      id: account.id,
      username: account.username,
      role: account.role,
      password: captured ? decrypted : null,
      captured,
    });
  } catch (err) {
    logServerError('GET /api/ai-manager/accounts/:id/reveal-password', err);
    return res.status(503).json({ error: 'No se pudo consultar la bóveda de credenciales.' });
  }
});

app.post('/api/ai-manager/accounts/:id/revoke-sessions', requireAiManagerRole, async (req, res) => {
  applyNoStoreHeaders(res);
  const { id } = req.params;

  return withStoreMutationLock(async () => {
    try {
      const [accounts, store] = await Promise.all([fetchAllAuthAccounts(), getActiveStore()]);
      const target = accounts.find((a) => a.id === id);
      if (!target) {
        return res.status(404).json({ error: 'Cuenta no encontrada.' });
      }

      const nextAccount = {
        ...target,
        tokenVersion: (target.tokenVersion || 1) + 1,
        updatedAt: new Date().toISOString(),
      };
      await persistUpdatedAuthAccount(nextAccount);

      const actor = buildActorFromSession(req.dsbSession, 'ai_manager', 'Juan Orozco');
      await recordActivityLog(
        {
          action: 'sessions_revoked',
          category: 'security',
          ...actor,
          summary: `${actor.actorName} revocó todas las sesiones activas de "${nextAccount.displayName}" (@${nextAccount.username}).`,
          fromState: `v${target.tokenVersion || 1}`,
          toState: `v${nextAccount.tokenVersion}`,
          targetType: 'account',
          targetId: nextAccount.id,
          targetLabel: `${nextAccount.displayName} (@${nextAccount.username})`,
          metadata: {
            role: nextAccount.role,
            tokenVersion: nextAccount.tokenVersion,
          },
        },
        { store: USE_SUPABASE ? undefined : store }
      );

      const [updatedAccounts, updatedStore] = await Promise.all([
        fetchAllAuthAccounts(),
        USE_SUPABASE ? getActiveStore() : Promise.resolve(store),
      ]);
      const sanitizedState = sanitizeStateForClient(
        updatedStore,
        req.dsbSession,
        'ai_manager',
        updatedAccounts
      );

      return res.json({
        ok: true,
        account: sanitizeAccountForClient(
          nextAccount,
          updatedStore.referrers,
          updatedAccounts,
          getAuthorizedLeaderCreatorIds(updatedStore),
          getAuthorizedCrossDistribuidorTransferIds(updatedStore),
          null,
          { includeAiManagerFields: true, processControls: updatedStore.settings?.processControls }
        ),
        state: sanitizedState,
        message: `Sesiones activas de @${nextAccount.username} revocadas inmediatamente.`,
      });
    } catch (err) {
      logServerError('POST /api/ai-manager/accounts/:id/revoke-sessions', err);
      return res.status(503).json({ error: 'No se pudieron revocar las sesiones activas.' });
    }
  });
});

app.get('/api/ai-manager/system-health', requireAiManagerRole, async (_req, res) => {
  applyNoStoreHeaders(res);
  try {
    const [store, accounts] = await Promise.all([getActiveStore(), fetchAllAuthAccounts()]);
    const referrers = Array.isArray(store.referrers) ? store.referrers : [];
    const alerts = Array.isArray(store.securityAlerts) ? store.securityAlerts : [];
    const gifts = Array.isArray(store.gifts) ? store.gifts : [];
    const activityLogs = getActiveActivityLogs(store);
    const processControls = sanitizeProcessControls(
      store.settings?.processControls,
      DEFAULT_PROCESS_CONTROLS
    );

    return res.json({
      storage: USE_SUPABASE ? 'supabase' : 'local',
      timestamp: new Date().toISOString(),
      uptimeSeconds: Math.round(process.uptime()),
      counts: {
        accounts: accounts.length,
        aiManagers: accounts.filter((a) => a.role === 'ai_manager').length,
        liders: accounts.filter((a) => a.role === 'lider').length,
        admins: accounts.filter((a) => a.role === 'admin').length,
        vendedores: accounts.filter((a) => a.role === 'vendedor').length,
        telemarketing: accounts.filter((a) => a.role === 'telemarketing').length,
        leads: Array.isArray(store.leads) ? store.leads.length : 0,
        referrers: referrers.length,
        embajadores: referrers.filter((r) => r.partnerType === 'embajador').length,
        qrCodes: Array.isArray(store.qrHistory) ? store.qrHistory.length : 0,
        visits: Array.isArray(store.visitLog) ? store.visitLog.length : 0,
        openAlerts: alerts.filter((a) => a.status === 'open').length,
        totalAlerts: alerts.length,
        activityLogs: activityLogs.length,
        activeGifts: gifts.filter((g) => g.active).length,
        totalGifts: gifts.length,
      },
      processControls,
    });
  } catch (err) {
    logServerError('GET /api/ai-manager/system-health', err);
    return res.status(503).json({ error: 'No se pudo generar el reporte de salud del sistema.' });
  }
});

app.get('/api/ai-manager/export-backup', requireAiManagerRole, async (req, res) => {
  applyNoStoreHeaders(res);
  try {
    const [store, accounts] = await Promise.all([getActiveStore(), fetchAllAuthAccounts()]);
    const normalizedReferrers = Array.isArray(store.referrers)
      ? store.referrers.map(normalizeReferrerRecord).filter(Boolean)
      : [];
    const processControls = sanitizeProcessControls(
      store.settings?.processControls,
      DEFAULT_PROCESS_CONTROLS
    );
    const backupLookupIndex = buildLookupIndex({ accounts, referrers: normalizedReferrers });

    return res.json({
      exportedAt: new Date().toISOString(),
      storage: USE_SUPABASE ? 'supabase' : 'local',
      exportedBy: req.dsbSession?.displayName || req.dsbSession?.user || 'Juan Orozco',
      settings: {
        ...store.settings,
        pinCode: '',
        processControls,
      },
      gifts: Array.isArray(store.gifts) ? store.gifts : [],
      leads: Array.isArray(store.leads) ? store.leads : [],
      referrers: normalizedReferrers,
      qrHistory: Array.isArray(store.qrHistory) ? store.qrHistory : [],
      visitLog: Array.isArray(store.visitLog) ? store.visitLog : [],
      securityAlerts: Array.isArray(store.securityAlerts) ? store.securityAlerts : [],
      activityLogs: getActiveActivityLogs(store),
      accounts: accounts.map((a) =>
        sanitizeAccountForClient(
          a,
          normalizedReferrers,
          accounts,
          processControls.authorizedLeaderCreatorIds,
          processControls.authorizedCrossDistribuidorTransferIds,
          backupLookupIndex,
          { includeAiManagerFields: true, processControls }
        )
      ),
    });
  } catch (err) {
    logServerError('GET /api/ai-manager/export-backup', err);
    return res.status(503).json({ error: 'No se pudo exportar el respaldo del sistema.' });
  }
});

// ----------------------------------------------------------------------------
// Automated Daily Backups + AI Manager Backups API (ZERO SQL migrations)
// ----------------------------------------------------------------------------

const BACKUP_TIMEZONE = 'America/Bogota';
const BACKUP_SCHEDULE_LABEL = 'Diario automático · 00:00 COT';
const BACKUP_RETENTION_LIMIT = 35;
const BACKUP_INDEX_ROW_ID = 'backup_index';
const BACKUP_ROW_PREFIX = 'backup_';
const BACKUP_ID_RE = /^(?:auto-\d{4}-\d{2}-\d{2}|manual-[A-Za-z0-9_-]{6,64})$/;

let lastConfirmedAutoBackupDateKey = null;
let inFlightDailyBackupPromise = null;
let backupMutationChain = Promise.resolve();
let memoryBackupStore = { entries: [], records: {} };

function resetBackupRuntimeCache() {
  lastConfirmedAutoBackupDateKey = null;
  inFlightDailyBackupPromise = null;
  memoryBackupStore = { entries: [], records: {} };
}

function withBackupMutationLock(task) {
  const next = backupMutationChain.then(task, task);
  backupMutationChain = next.catch(() => {});
  return next;
}

function getColombiaDateKey(date = new Date()) {
  const d = date instanceof Date ? date : new Date(date);
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: BACKUP_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(d);
  const year = parts.find((p) => p.type === 'year')?.value || '1970';
  const month = parts.find((p) => p.type === 'month')?.value || '01';
  const day = parts.find((p) => p.type === 'day')?.value || '01';
  return `${year}-${month}-${day}`;
}

function formatCompactUtcStamp(date = new Date()) {
  const iso = (date instanceof Date ? date : new Date(date)).toISOString();
  // e.g. 2026-12-17T06:15:00.123Z -> 2026-12-17T061500Z
  return `${iso.slice(0, 10)}T${iso.slice(11, 13)}${iso.slice(14, 16)}${iso.slice(17, 19)}Z`;
}

function buildManualBackupId(date = new Date()) {
  const rand = crypto.randomBytes(3).toString('hex');
  return `manual-${formatCompactUtcStamp(date)}-${rand}`;
}

function sanitizeAccountForBackup(account) {
  if (!account || typeof account !== 'object') return null;
  const role = normalizeUserRole(account.role || 'admin');
  const rawAvatar = typeof account.avatarUrl === 'string' ? account.avatarUrl.trim() : '';
  const hasAvatar = Boolean(rawAvatar);
  const keepAvatarUrl =
    hasAvatar && !/^data:/i.test(rawAvatar) && rawAvatar.length < 512 ? rawAvatar : null;
  return {
    id: String(account.id || ''),
    username: String(account.username || ''),
    role,
    displayName: String(account.displayName || account.username || ''),
    vendorCode: account.tag ? String(account.tag) : null,
    tag: account.tag ? String(account.tag) : null,
    active: Boolean(account.active),
    leaderAccountId: account.leaderAccountId ?? null,
    ownerVendedorAccountId: account.ownerVendedorAccountId ?? null,
    hasAvatar,
    ...(keepAvatarUrl ? { avatarUrl: keepAvatarUrl } : {}),
  };
}

function buildSystemBackupSnapshot(store, accounts = []) {
  const leads = Array.isArray(store?.leads)
    ? store.leads.map(normalizeLeadRecord).filter(Boolean)
    : [];
  const sanitizedAccounts = Array.isArray(accounts)
    ? accounts.map(sanitizeAccountForBackup).filter(Boolean)
    : [];
  const referrers = Array.isArray(store?.referrers)
    ? store.referrers.map(normalizeReferrerRecord).filter(Boolean)
    : [];
  const events = Array.isArray(store?.events)
    ? store.events.map(normalizeEventRecord).filter(Boolean)
    : [];
  const qrHistory = Array.isArray(store?.qrHistory) ? store.qrHistory : [];
  const gifts = Array.isArray(store?.gifts)
    ? store.gifts.map((g) => normalizeGiftRecord(g, DEFAULT_GIFT_PROBABILITY))
    : [];
  const rawSettings = store?.settings || BUNDLED_DEFAULT_STORE.settings;
  const settings = {
    hostTitle: rawSettings.hostTitle || BUNDLED_DEFAULT_STORE.settings.hostTitle,
    brandSubtitle: rawSettings.brandSubtitle || BUNDLED_DEFAULT_STORE.settings.brandSubtitle,
    advisorName: rawSettings.advisorName || BUNDLED_DEFAULT_STORE.settings.advisorName,
    defaultTicketAmount: Number(
      rawSettings.defaultTicketAmount ?? BUNDLED_DEFAULT_STORE.settings.defaultTicketAmount
    ),
    giftTheme: VALID_GIFT_THEMES.has(rawSettings.giftTheme) ? rawSettings.giftTheme : 'autumn',
    showcaseStyle: VALID_SHOWCASE_STYLES.has(rawSettings.showcaseStyle)
      ? rawSettings.showcaseStyle
      : 'luminous-gold',
    referralPrizeRule: sanitizeReferralPrizeRule(
      rawSettings.referralPrizeRule,
      DEFAULT_REFERRAL_PRIZE_RULE
    ),
  };

  let leadsPending = 0;
  let leadsReposo = 0;
  let leadsScheduled = 0;
  let leadsNotInterested = 0;
  let leadsDemo = 0;
  let leadsOrder = 0;
  for (const lead of leads) {
    if (lead.callOutcome === 'pending') leadsPending += 1;
    else if (lead.callOutcome === 'not_scheduled') leadsReposo += 1;
    else if (lead.callOutcome === 'scheduled') leadsScheduled += 1;
    else if (lead.callOutcome === 'not_interested') leadsNotInterested += 1;
    if (lead.hasDemo || lead.category === 'demo' || lead.category === 'ambas') leadsDemo += 1;
    if (lead.hasOrder || lead.category === 'orden' || lead.category === 'ambas') leadsOrder += 1;
  }

  const accountsByRole = {
    ai_manager: 0,
    lider: 0,
    admin: 0,
    vendedor: 0,
    telemarketing: 0,
  };
  for (const acc of sanitizedAccounts) {
    if (Object.prototype.hasOwnProperty.call(accountsByRole, acc.role)) {
      accountsByRole[acc.role] += 1;
    }
  }

  const embajadoresTotal = referrers.filter((r) => r.partnerType === 'embajador').length;

  const counts = {
    leadsTotal: leads.length,
    leadsPending,
    leadsReposo,
    leadsScheduled,
    leadsNotInterested,
    leadsDemo,
    leadsOrder,
    accountsTotal: sanitizedAccounts.length,
    accountsByRole,
    embajadoresTotal,
    eventsTotal: events.length,
    qrHistoryTotal: qrHistory.length,
    giftsTotal: gifts.length,
  };

  const data = {
    leads,
    accounts: sanitizedAccounts,
    referrers,
    events,
    qrHistory,
    gifts,
    settings,
  };

  return { data, counts };
}

function sortBackupSummariesDesc(entries) {
  return [...(Array.isArray(entries) ? entries : [])]
    .filter((item) => item && typeof item === 'object' && typeof item.id === 'string')
    .sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')));
}

function readLocalBackupStore() {
  if (IS_VERCEL) {
    return {
      entries: sortBackupSummariesDesc(memoryBackupStore.entries),
      records: { ...(memoryBackupStore.records || {}) },
    };
  }
  try {
    if (!fs.existsSync(BACKUPS_PATH)) {
      return { entries: [], records: {} };
    }
    const raw = fs.readFileSync(BACKUPS_PATH, 'utf8');
    const parsed = JSON.parse(raw);
    const entries = sortBackupSummariesDesc(parsed?.entries);
    const records =
      parsed?.records && typeof parsed.records === 'object' && !Array.isArray(parsed.records)
        ? parsed.records
        : {};
    return { entries, records };
  } catch {
    return { entries: [], records: {} };
  }
}

function writeLocalBackupStore(nextStore) {
  const normalized = {
    entries: sortBackupSummariesDesc(nextStore?.entries),
    records:
      nextStore?.records && typeof nextStore.records === 'object' && !Array.isArray(nextStore.records)
        ? nextStore.records
        : {},
  };
  memoryBackupStore = normalized;
  writeJsonFileSafely(BACKUPS_PATH, normalized);
}

async function upsertSupabaseBackupRow(rowId, processControlsPayload, nowIso = new Date().toISOString()) {
  const body = {
    id: rowId,
    advisor_name: '__backup__',
    host_title: '__backup__',
    brand_subtitle: '__backup__',
    default_ticket_amount: 0,
    require_pin: false,
    pin_code: '',
    gift_theme: 'autumn',
    custom_box_color: '#C88A2B',
    showcase_style: 'luminous-gold',
    randomize_gifts: true,
    referral_prize_rule: DEFAULT_REFERRAL_PRIZE_RULE,
    process_controls: processControlsPayload,
    updated_at: nowIso,
  };
  await supabaseWriteWithOptionalColumns(
    'app_settings?on_conflict=id',
    'POST',
    { Prefer: 'resolution=merge-duplicates,return=minimal' },
    body,
    [
      'gift_theme',
      'custom_box_color',
      'showcase_style',
      'randomize_gifts',
      'referral_prize_rule',
    ]
  );
}

async function loadBackupIndexEntries() {
  if (USE_SUPABASE) {
    const rows = await supabaseRest(
      `app_settings?id=eq.${encodeURIComponent(BACKUP_INDEX_ROW_ID)}&select=id,process_controls&limit=1`
    );
    const row = Array.isArray(rows) ? rows[0] : null;
    const rawEntries = row?.process_controls?.entries;
    return sortBackupSummariesDesc(rawEntries);
  }
  return readLocalBackupStore().entries;
}

async function loadBackupDetailRecord(backupId) {
  if (USE_SUPABASE) {
    const rowId = `${BACKUP_ROW_PREFIX}${backupId}`;
    const rows = await supabaseRest(
      `app_settings?id=eq.${encodeURIComponent(rowId)}&select=id,process_controls&limit=1`
    );
    const row = Array.isArray(rows) ? rows[0] : null;
    const pc = row?.process_controls;
    if (!pc || typeof pc !== 'object' || typeof pc.payloadGzipB64 !== 'string') {
      return null;
    }
    return { meta: pc.meta || null, payloadGzipB64: pc.payloadGzipB64 };
  }
  const local = readLocalBackupStore();
  const rec = local.records?.[backupId];
  if (!rec || typeof rec.payloadGzipB64 !== 'string') return null;
  return { meta: rec.meta || local.entries.find((e) => e.id === backupId) || null, payloadGzipB64: rec.payloadGzipB64 };
}

function decompressBackupPayload(payloadGzipB64) {
  if (typeof payloadGzipB64 !== 'string' || !payloadGzipB64) {
    throw new Error('Backup payload vacío');
  }
  const rawBuf = Buffer.from(payloadGzipB64, 'base64');
  const unzipped = zlib.gunzipSync(rawBuf).toString('utf8');
  return JSON.parse(unzipped);
}

async function saveBackupRecordAndPrune({ id, dateKey, createdAt, trigger, createdBy }) {
  const [store, accounts] = await Promise.all([getActiveStore(), fetchAllAuthAccounts()]);
  const { data, counts } = buildSystemBackupSnapshot(store, accounts);
  const compressedBuf = zlib.gzipSync(Buffer.from(JSON.stringify(data), 'utf8'), { level: 6 });
  const payloadGzipB64 = compressedBuf.toString('base64');

  const summary = {
    id,
    dateKey,
    createdAt,
    trigger,
    createdBy,
    sizeBytes: compressedBuf.length,
    counts,
  };

  if (USE_SUPABASE) {
    await upsertSupabaseBackupRow(
      `${BACKUP_ROW_PREFIX}${id}`,
      { meta: summary, payloadGzipB64 },
      createdAt
    );
    const currentEntries = await loadBackupIndexEntries();
    const merged = sortBackupSummariesDesc([
      summary,
      ...currentEntries.filter((entry) => entry.id !== id),
    ]);
    const kept = merged.slice(0, BACKUP_RETENTION_LIMIT);
    const pruned = merged.slice(BACKUP_RETENTION_LIMIT);

    await upsertSupabaseBackupRow(
      BACKUP_INDEX_ROW_ID,
      { entries: kept, updatedAt: createdAt },
      createdAt
    );

    if (pruned.length > 0) {
      await Promise.all(
        pruned.map((old) =>
          supabaseRest(
            `app_settings?id=eq.${encodeURIComponent(`${BACKUP_ROW_PREFIX}${old.id}`)}`,
            { method: 'DELETE', headers: { Prefer: 'return=minimal' } }
          ).catch(() => {})
        )
      );
    }

    return summary;
  }

  const local = readLocalBackupStore();
  const merged = sortBackupSummariesDesc([
    summary,
    ...local.entries.filter((entry) => entry.id !== id),
  ]);
  const kept = merged.slice(0, BACKUP_RETENTION_LIMIT);
  const keptIds = new Set(kept.map((e) => e.id));
  const nextRecords = {};
  for (const [recId, recVal] of Object.entries(local.records || {})) {
    if (keptIds.has(recId)) {
      nextRecords[recId] = recVal;
    }
  }
  if (keptIds.has(id)) {
    nextRecords[id] = { meta: summary, payloadGzipB64 };
  }
  writeLocalBackupStore({ entries: kept, records: nextRecords });
  return summary;
}

async function deleteBackupById(backupId) {
  if (USE_SUPABASE) {
    const currentEntries = await loadBackupIndexEntries();
    const exists = currentEntries.some((entry) => entry.id === backupId);
    if (!exists) return false;
    const nextEntries = currentEntries.filter((entry) => entry.id !== backupId);
    await supabaseRest(
      `app_settings?id=eq.${encodeURIComponent(`${BACKUP_ROW_PREFIX}${backupId}`)}`,
      { method: 'DELETE', headers: { Prefer: 'return=minimal' } }
    ).catch(() => {});
    await upsertSupabaseBackupRow(
      BACKUP_INDEX_ROW_ID,
      { entries: nextEntries, updatedAt: new Date().toISOString() },
      new Date().toISOString()
    );
    return true;
  }

  const local = readLocalBackupStore();
  const exists = local.entries.some((entry) => entry.id === backupId) || Boolean(local.records?.[backupId]);
  if (!exists) return false;
  const nextEntries = local.entries.filter((entry) => entry.id !== backupId);
  const nextRecords = { ...(local.records || {}) };
  delete nextRecords[backupId];
  writeLocalBackupStore({ entries: nextEntries, records: nextRecords });
  return true;
}

async function ensureDailyBackupIfNeeded({
  forceCheck = false,
  createdBy = 'Sistema Automático',
  now = new Date(),
} = {}) {
  const todayDateKey = getColombiaDateKey(now);
  if (!forceCheck && lastConfirmedAutoBackupDateKey === todayDateKey) {
    return { created: false, backup: null, dateKey: todayDateKey };
  }
  if (inFlightDailyBackupPromise) {
    return inFlightDailyBackupPromise;
  }

  const runPromise = withBackupMutationLock(async () => {
    const autoId = `auto-${todayDateKey}`;
    const existingEntries = await loadBackupIndexEntries();
    const existing = existingEntries.find((entry) => entry.id === autoId);
    if (existing) {
      lastConfirmedAutoBackupDateKey = todayDateKey;
      return { created: false, backup: existing, dateKey: todayDateKey };
    }
    const createdAt = (now instanceof Date ? now : new Date(now)).toISOString();
    const summary = await saveBackupRecordAndPrune({
      id: autoId,
      dateKey: todayDateKey,
      createdAt,
      trigger: 'auto',
      createdBy,
    });
    lastConfirmedAutoBackupDateKey = todayDateKey;
    return { created: true, backup: summary, dateKey: todayDateKey };
  });

  inFlightDailyBackupPromise = runPromise;
  try {
    return await runPromise;
  } finally {
    if (inFlightDailyBackupPromise === runPromise) {
      inFlightDailyBackupPromise = null;
    }
  }
}

function timingSafeStringMatch(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || !a || !b) return false;
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

async function handleCronDailyBackup(req, res) {
  applyNoStoreHeaders(res);
  try {
    const vercelCronHeader = req.headers['x-vercel-cron'];
    const isVercelCron =
      typeof vercelCronHeader === 'string' && vercelCronHeader.trim().length > 0;
    const cronSecret = (process.env.CRON_SECRET || '').trim();
    const bearerToken = getBearerToken(req);
    const hasValidCronSecret = Boolean(cronSecret && timingSafeStringMatch(bearerToken, cronSecret));

    let session = null;
    let isAiManagerSession = false;
    if (!isVercelCron && !hasValidCronSecret) {
      session = await getAuthenticatedSession(req);
      isAiManagerSession = session?.role === 'ai_manager';
    }

    if (!isVercelCron && !hasValidCronSecret && !isAiManagerSession) {
      if (session) {
        return res.status(403).json({
          error: 'Acceso denegado. Solo el sistema o el AI Manager pueden ejecutar el respaldo diario.',
        });
      }
      return res.status(401).json({
        error: 'No autorizado para ejecutar el respaldo diario automático.',
      });
    }

    const createdBy = isAiManagerSession
      ? session.displayName || session.user || 'Juan Orozco'
      : 'Sistema Automático';
    const result = await ensureDailyBackupIfNeeded({ forceCheck: true, createdBy });
    return res.json({
      ok: true,
      created: result.created,
      backup: result.backup,
    });
  } catch (err) {
    logServerError(`${req.method} /api/cron/daily-backup`, err);
    return res.status(503).json({ error: 'No se pudo ejecutar la copia de seguridad diaria.' });
  }
}

app.get('/api/cron/daily-backup', handleCronDailyBackup);
app.post('/api/cron/daily-backup', handleCronDailyBackup);

app.get('/api/ai-manager/backups', requireAiManagerRole, async (_req, res) => {
  applyNoStoreHeaders(res);
  try {
    await ensureDailyBackupIfNeeded();
    const backups = await loadBackupIndexEntries();
    const todayDateKey = getColombiaDateKey();
    const todayCovered = backups.some((b) => b.dateKey === todayDateKey);
    const lastBackupAt = backups[0]?.createdAt ?? null;
    return res.json({
      ok: true,
      timezone: BACKUP_TIMEZONE,
      scheduleLabel: BACKUP_SCHEDULE_LABEL,
      todayDateKey,
      todayCovered,
      lastBackupAt,
      retentionDays: BACKUP_RETENTION_LIMIT,
      backups,
    });
  } catch (err) {
    logServerError('GET /api/ai-manager/backups', err);
    return res.status(503).json({ error: 'No se pudo consultar el historial de copias de seguridad.' });
  }
});

app.get('/api/ai-manager/backups/:id', requireAiManagerRole, async (req, res) => {
  applyNoStoreHeaders(res);
  const backupId = String(req.params.id || '').trim();
  if (!BACKUP_ID_RE.test(backupId)) {
    return res.status(404).json({ error: 'Copia de seguridad no encontrada.' });
  }
  try {
    const record = await loadBackupDetailRecord(backupId);
    if (!record) {
      return res.status(404).json({ error: 'Copia de seguridad no encontrada.' });
    }
    const data = decompressBackupPayload(record.payloadGzipB64);
    let summary = record.meta;
    if (!summary) {
      const indexEntries = await loadBackupIndexEntries();
      summary = indexEntries.find((e) => e.id === backupId) || { id: backupId };
    }
    return res.json({
      ok: true,
      backup: summary,
      data,
    });
  } catch (err) {
    logServerError('GET /api/ai-manager/backups/:id', err);
    return res.status(503).json({ error: 'No se pudo descomprimir la copia de seguridad solicitada.' });
  }
});

app.post('/api/ai-manager/backups', requireAiManagerRole, async (req, res) => {
  applyNoStoreHeaders(res);
  try {
    const now = new Date();
    const dateKey = getColombiaDateKey(now);
    const createdAt = now.toISOString();
    const id = buildManualBackupId(now);
    const actor = buildActorFromSession(req.dsbSession, 'ai_manager', 'Juan Orozco');
    const createdBy = req.dsbSession?.displayName || req.dsbSession?.user || 'Juan Orozco';

    const backup = await withBackupMutationLock(() =>
      saveBackupRecordAndPrune({
        id,
        dateKey,
        createdAt,
        trigger: 'manual',
        createdBy,
      })
    );

    const activityEntry = {
      action: 'backup_created',
      category: 'system',
      ...actor,
      summary: `${actor.actorName} creó una copia de seguridad manual (${backup.id}).`,
      fromState: null,
      toState: 'Respaldo creado',
      targetType: 'backup',
      targetId: backup.id,
      targetLabel: backup.id,
      metadata: {
        trigger: backup.trigger,
        dateKey: backup.dateKey,
        sizeBytes: backup.sizeBytes,
        leadsTotal: backup.counts.leadsTotal,
        accountsTotal: backup.counts.accountsTotal,
      },
    };
    if (USE_SUPABASE) {
      await recordActivityLog(activityEntry).catch(() => {});
    } else {
      await withStoreMutationLock(async () => {
        const store = await getActiveStore();
        await recordActivityLog(activityEntry, { store });
        writeStore(store);
      }).catch(() => {});
    }

    return res.status(201).json({
      ok: true,
      backup,
    });
  } catch (err) {
    logServerError('POST /api/ai-manager/backups', err);
    return res.status(503).json({ error: 'No se pudo crear la copia de seguridad manual.' });
  }
});

app.delete('/api/ai-manager/backups/:id', requireAiManagerRole, async (req, res) => {
  applyNoStoreHeaders(res);
  const backupId = String(req.params.id || '').trim();
  if (!BACKUP_ID_RE.test(backupId)) {
    return res.status(404).json({ error: 'Copia de seguridad no encontrada.' });
  }
  try {
    const deleted = await withBackupMutationLock(() => deleteBackupById(backupId));
    if (!deleted) {
      return res.status(404).json({ error: 'Copia de seguridad no encontrada.' });
    }

    const actor = buildActorFromSession(req.dsbSession, 'ai_manager', 'Juan Orozco');
    const activityEntry = {
      action: 'backup_deleted',
      category: 'system',
      ...actor,
      summary: `${actor.actorName} eliminó la copia de seguridad (${backupId}).`,
      fromState: 'Respaldo guardado',
      toState: 'Eliminado',
      targetType: 'backup',
      targetId: backupId,
      targetLabel: backupId,
      metadata: { deletedId: backupId },
    };
    if (USE_SUPABASE) {
      await recordActivityLog(activityEntry).catch(() => {});
    } else {
      await withStoreMutationLock(async () => {
        const store = await getActiveStore();
        await recordActivityLog(activityEntry, { store });
        writeStore(store);
      }).catch(() => {});
    }

    return res.json({
      ok: true,
      deletedId: backupId,
    });
  } catch (err) {
    logServerError('DELETE /api/ai-manager/backups/:id', err);
    return res.status(503).json({ error: 'No se pudo eliminar la copia de seguridad.' });
  }
});

app.post('/api/ai-manager/alerts/purge', requireAiManagerRole, async (req, res) => {
  applyNoStoreHeaders(res);
  const scope = req.body?.scope === 'all' ? 'all' : 'resolved';

  return withStoreMutationLock(async () => {
    try {
      const [store, accounts] = await Promise.all([getActiveStore(), fetchAllAuthAccounts()]);
      const currentAlerts = Array.isArray(store.securityAlerts)
        ? store.securityAlerts.map(normalizeSecurityAlertRecord).filter(Boolean)
        : [];
      const nextAlerts =
        scope === 'all' ? [] : currentAlerts.filter((item) => item.status === 'open');
      const removed = Math.max(0, currentAlerts.length - nextAlerts.length);

      const actor = buildActorFromSession(req.dsbSession, 'ai_manager', 'Juan Orozco');
      const purgeActivity = {
        action: 'alerts_purged',
        category: 'security',
        ...actor,
        summary:
          scope === 'all'
            ? `${actor.actorName} purgó todas las alertas de seguridad (${removed} eliminadas).`
            : `${actor.actorName} purgó las alertas revisadas y descartadas (${removed} eliminadas).`,
        fromState: `${currentAlerts.length} alertas`,
        toState: `${nextAlerts.length} alertas`,
        targetType: 'security',
        targetId: null,
        targetLabel: 'Purga de alertas',
        metadata: {
          scope,
          removed,
        },
      };

      if (USE_SUPABASE) {
        saveFallbackSecurityAlerts(nextAlerts);
        if (!securityAlertsTableMissing) {
          try {
            if (scope === 'all') {
              await supabaseRest('security_alerts?id=not.is.null', { method: 'DELETE' });
            } else {
              await supabaseRest('security_alerts?status=in.(reviewed,dismissed)', {
                method: 'DELETE',
              });
            }
          } catch (err) {
            if (isMissingSecurityAlertsTableError(err)) {
              securityAlertsTableMissing = true;
            } else {
              throw err;
            }
          }
        }
        await recordActivityLog(purgeActivity);
        const updatedStore = await getActiveStore();
        const sanitized = sanitizeStateForClient(
          updatedStore,
          req.dsbSession,
          'ai_manager',
          accounts
        );
        return res.json({
          ok: true,
          removed,
          state: sanitized,
        });
      }

      store.securityAlerts = nextAlerts.slice(0, MAX_SECURITY_ALERTS);
      await recordActivityLog(purgeActivity, { store });
      writeStore(store);
      const sanitized = sanitizeStateForClient(store, req.dsbSession, 'ai_manager', accounts);
      return res.json({
        ok: true,
        removed,
        state: sanitized,
      });
    } catch (err) {
      logServerError('POST /api/ai-manager/alerts/purge', err);
      return res.status(503).json({ error: 'No se pudieron purgar las alertas de seguridad.' });
    }
  });
});

app.post('/api/ai-manager/activity/clear', requireAiManagerRole, async (req, res) => {
  applyNoStoreHeaders(res);

  return withStoreMutationLock(async () => {
    try {
      const [store, accounts] = await Promise.all([getActiveStore(), fetchAllAuthAccounts()]);
      const currentLogs = getActiveActivityLogs(store);
      const removed = currentLogs.length;
      const actor = buildActorFromSession(req.dsbSession, 'ai_manager', 'Juan Orozco');
      const clearEntry = {
        action: 'activity_cleared',
        category: 'system',
        ...actor,
        summary: `${actor.actorName} limpió el historial de actividad operativa (${removed} registro(s) archivados).`,
        fromState: `${removed} registros`,
        toState: 'Historial reiniciado',
        targetType: 'system',
        targetId: 'activity_logs',
        targetLabel: 'Registro de Actividad',
        metadata: {
          removed,
        },
      };

      if (USE_SUPABASE) {
        saveFallbackActivityLogs([]);
        if (!activityLogsTableMissing) {
          try {
            await supabaseRest('activity_logs?id=not.is.null', { method: 'DELETE' });
          } catch (err) {
            if (isMissingActivityLogsTableError(err)) {
              activityLogsTableMissing = true;
            } else {
              throw err;
            }
          }
        }
        await recordActivityLog(clearEntry);
        const updatedStore = await getActiveStore();
        const sanitized = sanitizeStateForClient(
          updatedStore,
          req.dsbSession,
          'ai_manager',
          accounts
        );
        return res.json({
          ok: true,
          removed,
          state: sanitized,
        });
      }

      store.activityLogs = [];
      await recordActivityLog(clearEntry, { store });
      writeStore(store);
      const sanitized = sanitizeStateForClient(store, req.dsbSession, 'ai_manager', accounts);
      return res.json({
        ok: true,
        removed,
        state: sanitized,
      });
    } catch (err) {
      logServerError('POST /api/ai-manager/activity/clear', err);
      return res.status(503).json({ error: 'No se pudo limpiar el historial de actividad.' });
    }
  });
});

app.post('/api/ai-manager/embajadores/:id/reassign', requireAiManagerRole, async (req, res) => {
  applyNoStoreHeaders(res);
  const { id } = req.params;
  const rawTarget = req.body?.targetVendedorAccountId;
  const rawTargetLeader = req.body?.targetLeaderAccountId;
  if (rawTarget !== undefined && rawTarget !== null && typeof rawTarget !== 'string') {
    return res.status(400).json({ error: 'La cuenta destino debe ser un Vendedor válido.' });
  }
  if (
    rawTargetLeader !== undefined &&
    rawTargetLeader !== null &&
    typeof rawTargetLeader !== 'string'
  ) {
    return res.status(400).json({
      error: 'La organización destino debe ser un Propietario o Distribuidor válido.',
    });
  }
  const targetVendedorAccountId =
    typeof rawTarget === 'string' && rawTarget.trim() ? rawTarget.trim() : null;
  const targetLeaderAccountId =
    typeof rawTargetLeader === 'string' && rawTargetLeader.trim() ? rawTargetLeader.trim() : null;

  return withStoreMutationLock(async () => {
    try {
      const [store, accounts] = await Promise.all([getActiveStore(), fetchAllAuthAccounts()]);
      const existing = Array.isArray(store.referrers)
        ? store.referrers.map(normalizeReferrerRecord).filter(Boolean)
        : [];
      const index = existing.findIndex((p) => p.id === id);
      if (index === -1) {
        return res.status(404).json({ error: 'Embajador no encontrado.' });
      }

      const current = existing[index];
      const currentRefLeaderId = getEffectiveReferrerLeaderId(current, accounts);
      if (
        isOrgLeaderRole(req.dsbSession.role) &&
        currentRefLeaderId &&
        currentRefLeaderId !== req.dsbSession.userId
      ) {
        return res.status(403).json({
          error: 'Acceso denegado. Este embajador/referido pertenece a otro Distribuidor.',
        });
      }
      if (current.partnerType !== 'embajador') {
        return res.status(400).json({
          error: 'Este registro pertenece a una cuenta de vendedor y no a un embajador.',
        });
      }

      let targetLeaderAcc = null;
      if (targetLeaderAccountId) {
        targetLeaderAcc =
          accounts.find(
            (a) => a && a.id === targetLeaderAccountId && isOrgLeaderRole(a.role)
          ) || null;
        if (!targetLeaderAcc) {
          return res.status(400).json({
            error: 'La cuenta destino debe ser un Propietario o Distribuidor válido.',
          });
        }
      }

      let newOwnerAccountId = null;
      let newOwnerName = null;
      let newOwnerTag = null;
      let targetVendedorAcc = null;
      if (targetVendedorAccountId) {
        targetVendedorAcc = accounts.find(
          (a) => a && a.id === targetVendedorAccountId && a.role === 'vendedor'
        );
        if (!targetVendedorAcc) {
          return res.status(400).json({
            error: 'La cuenta destino debe ser un Vendedor válido.',
          });
        }
        const vendedorLeaderId = getEffectiveAccountLeaderId(targetVendedorAcc, accounts);
        if (targetLeaderAcc && vendedorLeaderId && vendedorLeaderId !== targetLeaderAcc.id) {
          return res.status(400).json({
            error: `El vendedor "${targetVendedorAcc.displayName}" no está ligado a "${targetLeaderAcc.displayName}".`,
          });
        }
        newOwnerAccountId = targetVendedorAcc.id;
        newOwnerName = String(
          targetVendedorAcc.displayName || targetVendedorAcc.username || 'Vendedor'
        )
          .trim()
          .slice(0, 120);
        newOwnerTag = targetVendedorAcc.tag || null;
      }

      const nextLeaderAccountId = targetVendedorAcc
        ? getEffectiveAccountLeaderId(targetVendedorAcc, accounts) || targetLeaderAcc?.id || currentRefLeaderId
        : targetLeaderAcc
          ? targetLeaderAcc.id
          : currentRefLeaderId;
      const nextLeaderAcc = nextLeaderAccountId
        ? accounts.find((a) => a && a.id === nextLeaderAccountId) || null
        : null;
      const nextLeaderName = nextLeaderAccountId
        ? nextLeaderAcc?.displayName ||
          nextLeaderAcc?.username ||
          getLeaderNameById(nextLeaderAccountId, accounts)
        : null;
      const nextLeaderRoleLabel =
        nextLeaderAcc?.role === 'lider' ? 'Propietario' : 'Distribuidor';

      const prevLeaderAcc = currentRefLeaderId
        ? accounts.find((a) => a && a.id === currentRefLeaderId) || null
        : null;
      const prevLeaderName =
        current.leaderName ||
        prevLeaderAcc?.displayName ||
        (currentRefLeaderId ? getLeaderNameById(currentRefLeaderId, accounts) : null);
      const prevLeaderRoleLabel =
        prevLeaderAcc?.role === 'lider' ? 'Propietario' : 'Distribuidor';

      const previousOwnerAccountId = current.ownerVendedorAccountId ?? null;
      const prevOwnerAcc = previousOwnerAccountId
        ? accounts.find((a) => a && a.id === previousOwnerAccountId)
        : null;
      const previousOwnerName = previousOwnerAccountId
        ? current.ownerVendedorName ||
          prevOwnerAcc?.displayName ||
          prevOwnerAcc?.username ||
          'Vendedor anterior'
        : prevLeaderName
          ? `${prevLeaderRoleLabel} Directo (${prevLeaderName})`
          : 'Directo';
      const newOwnerDisplayName = newOwnerAccountId
        ? newOwnerName
        : nextLeaderName
          ? `${nextLeaderRoleLabel} Directo (${nextLeaderName})`
          : 'Directo';

      const updatedEmbajador = normalizeReferrerRecord({
        ...current,
        accountId: null,
        partnerType: 'embajador',
        ownerVendedorAccountId: newOwnerAccountId,
        ownerVendedorName: newOwnerAccountId ? newOwnerName : null,
        ownerVendedorTag: newOwnerAccountId ? newOwnerTag : null,
        leaderAccountId: nextLeaderAccountId ?? null,
        leaderName: nextLeaderName ?? null,
      });

      const embCodeNorm = normalizeReferralCode(current.code);
      const matchingLeadIds = [];
      for (const lead of Array.isArray(store.leads) ? store.leads : []) {
        if (!lead) continue;
        const matches =
          (lead.referrerId && lead.referrerId === current.id) ||
          Boolean(embCodeNorm && normalizeReferralCode(lead.referralCode) === embCodeNorm);
        if (matches) matchingLeadIds.push(lead.id);
      }
      const movedLeadsCount = matchingLeadIds.length;
      const matchingLeadIdSet = new Set(matchingLeadIds);

      const actor = buildActorFromSession(req.dsbSession, 'ai_manager', 'Juan Orozco');

      const buildReassignActivity = (movedQrsCount) => ({
        action: 'embajador_reassigned',
        category: 'qr',
        ...actor,
        actorRole: 'ai_manager',
        summary: `${actor.actorName} reasignó al embajador "${updatedEmbajador.name}" (${updatedEmbajador.code}) de ${previousOwnerName} a ${newOwnerDisplayName} (${movedLeadsCount} prospecto(s), ${movedQrsCount} QR(s)).`,
        fromState: previousOwnerName,
        toState: newOwnerDisplayName,
        targetType: 'referrer',
        targetId: updatedEmbajador.id,
        targetLabel: updatedEmbajador.name,
        metadata: {
          movedLeadsCount,
          movedQrsCount,
          previousOwnerAccountId,
          newOwnerAccountId,
        },
      });

      const buildResponseMessage = (movedQrsCount) =>
        `Embajador "${updatedEmbajador.name}" reasignado de ${previousOwnerName} a ${newOwnerDisplayName} (${movedLeadsCount} prospecto${movedLeadsCount === 1 ? '' : 's'} y ${movedQrsCount} QR${movedQrsCount === 1 ? '' : 's'} transferidos).`;

      if (USE_SUPABASE) {
        cacheReferrerMeta(updatedEmbajador);
        try {
          await supabaseWriteWithOptionalColumns(
            `referrers?id=eq.${encodeURIComponent(id)}`,
            'PATCH',
            { Prefer: 'return=minimal' },
            {
              partner_type: 'embajador',
              owner_vendedor_account_id: updatedEmbajador.ownerVendedorAccountId ?? null,
              owner_vendedor_name: updatedEmbajador.ownerVendedorName ?? null,
              owner_vendedor_tag: updatedEmbajador.ownerVendedorTag ?? null,
              leader_account_id: updatedEmbajador.leaderAccountId ?? null,
              leader_name: updatedEmbajador.leaderName ?? null,
            },
            REFERRER_OPTIONAL_COLUMNS
          );
        } catch (err) {
          if (!isMissingReferrersTableError(err)) throw err;
          const fallback = getFallbackReferrers();
          const fbIdx = fallback.findIndex((p) => p.id === id);
          if (fbIdx !== -1) {
            fallback[fbIdx] = updatedEmbajador;
            saveFallbackReferrers(fallback);
          }
        }

        const { movedQrsCount } = await syncEmbajadorQrsOwner(
          store,
          updatedEmbajador,
          newOwnerAccountId,
          [current.code]
        );

        for (const lid of matchingLeadIds) {
          const prevWf = memoryLeadWorkflowStates.get(lid) || {};
          memoryLeadWorkflowStates.set(lid, {
            ...prevWf,
            ownerVendedorAccountId: newOwnerAccountId,
            ...(updatedEmbajador.leaderAccountId
              ? { leaderAccountId: updatedEmbajador.leaderAccountId }
              : {}),
          });
          await supabaseWriteWithOptionalColumns(
            `leads?id=eq.${encodeURIComponent(lid)}`,
            'PATCH',
            { Prefer: 'return=minimal' },
            {
              owner_vendedor_account_id: newOwnerAccountId,
              ...(updatedEmbajador.leaderAccountId
                ? { leader_account_id: updatedEmbajador.leaderAccountId }
                : {}),
            },
            ['owner_vendedor_account_id', 'leader_account_id']
          ).catch(() => {});
        }
        saveSupabaseOverlay();

        await recordActivityLog(buildReassignActivity(movedQrsCount));
        const updatedStore = await getActiveStore();
        return res.json({
          ok: true,
          referrer: updatedEmbajador,
          movedLeadsCount,
          movedQrsCount,
          previousOwnerName,
          newOwnerName: newOwnerDisplayName,
          message: buildResponseMessage(movedQrsCount),
          state: sanitizeStateForClient(updatedStore, req.dsbSession, 'ai_manager', accounts),
        });
      }

      existing[index] = updatedEmbajador;
      store.referrers = existing;
      if (matchingLeadIdSet.size > 0) {
        store.leads = (Array.isArray(store.leads) ? store.leads : []).map((lead) =>
          lead && matchingLeadIdSet.has(lead.id)
            ? {
                ...lead,
                ownerVendedorAccountId: newOwnerAccountId,
                ...(updatedEmbajador.leaderAccountId
                  ? { leaderAccountId: updatedEmbajador.leaderAccountId }
                  : {}),
              }
            : lead
        );
      }
      const { movedQrsCount } = await syncEmbajadorQrsOwner(
        store,
        updatedEmbajador,
        newOwnerAccountId,
        [current.code]
      );
      await recordActivityLog(buildReassignActivity(movedQrsCount), { store });
      writeStore(store);

      return res.json({
        ok: true,
        referrer: updatedEmbajador,
        movedLeadsCount,
        movedQrsCount,
        previousOwnerName,
        newOwnerName: newOwnerDisplayName,
        message: buildResponseMessage(movedQrsCount),
        state: sanitizeStateForClient(store, req.dsbSession, 'ai_manager', accounts),
      });
    } catch (err) {
      logServerError('POST /api/ai-manager/embajadores/:id/reassign', err);
      return res.status(503).json({ error: 'No se pudo reasignar el embajador.' });
    }
  });
});

// AI Manager exclusive: fetch own security questions metadata (ZERO hashes or plaintext answers)
app.get('/api/ai-manager/security-questions', requireAiManagerRole, async (req, res) => {
  applyNoStoreHeaders(res);
  try {
    const account = await findAuthAccountById(req.dsbSession.userId);
    const questions = getSecurityQuestionsForAccount(account);
    return res.json({
      ok: true,
      questions: sanitizeSecurityQuestionsForClient(questions),
    });
  } catch (err) {
    logServerError('GET /api/ai-manager/security-questions', err);
    return res.status(503).json({ error: 'No se pudieron cargar las preguntas de seguridad.' });
  }
});

// AI Manager exclusive: update/rotate own security questions pool (minimum 3 questions, hashed with salted scrypt)
app.put('/api/ai-manager/security-questions', requireAiManagerRole, async (req, res) => {
  applyNoStoreHeaders(res);
  const incoming = req.body?.questions;
  if (!Array.isArray(incoming) || incoming.length < 3) {
    return res.status(400).json({
      error: 'Debes mantener al menos 3 preguntas de seguridad activas.',
    });
  }
  if (incoming.length > 12) {
    return res.status(400).json({
      error: 'Puedes configurar un máximo de 12 preguntas de seguridad.',
    });
  }

  return withStoreMutationLock(async () => {
    try {
      const account = await findAuthAccountById(req.dsbSession.userId);
      if (!account || account.role !== 'ai_manager') {
        return res.status(404).json({ error: 'Cuenta de AI Manager no encontrada.' });
      }
      const existingPool = getSecurityQuestionsForAccount(account);
      const existingById = new Map(existingPool.map((q) => [q.id, q]));

      const nextPool = [];
      const seenIds = new Set();
      for (let i = 0; i < incoming.length; i += 1) {
        const raw = incoming[i] || {};
        const prompt = typeof raw.prompt === 'string' ? raw.prompt.trim().slice(0, 180) : '';
        if (prompt.length < 4) {
          return res.status(400).json({
            error: `La pregunta #${i + 1} debe tener al menos 4 caracteres.`,
          });
        }
        const rawType = typeof raw.type === 'string' ? raw.type.trim().toLowerCase() : 'custom';
        const type = Object.prototype.hasOwnProperty.call(AI_SECURITY_QUESTION_TYPE_LABELS, rawType)
          ? rawType
          : 'custom';
        const typeLabel =
          typeof raw.typeLabel === 'string' && raw.typeLabel.trim()
            ? raw.typeLabel.trim().slice(0, 48)
            : AI_SECURITY_QUESTION_TYPE_LABELS[type];
        let id =
          typeof raw.id === 'string' && raw.id.trim()
            ? raw.id.trim().slice(0, 64)
            : generateId('sq');
        while (seenIds.has(id)) {
          id = `${id}-${i + 1}`;
        }
        seenIds.add(id);

        const newPlainAnswer = typeof raw.answer === 'string' ? raw.answer.trim() : '';
        let answerHash = '';
        if (newPlainAnswer.length > 0) {
          if (normalizeSecurityAnswer(newPlainAnswer).length < 2) {
            return res.status(400).json({
              error: `La respuesta de la pregunta #${i + 1} debe tener al menos 2 caracteres.`,
            });
          }
          answerHash = hashSecurityAnswer(newPlainAnswer);
        } else {
          const prev = existingById.get(id);
          if (!prev || !prev.answerHash) {
            return res.status(400).json({
              error: `Debes ingresar una respuesta para la pregunta nueva "${prompt}".`,
            });
          }
          answerHash = prev.answerHash;
        }
        nextPool.push({ id, type, typeLabel, prompt, answerHash });
      }

      memoryAiSecurityQuestions.set(account.id, nextPool);
      if (USE_SUPABASE) {
        saveSupabaseOverlay();
        await supabaseWriteWithOptionalColumns(
          `dsb_auth?id=eq.${encodeURIComponent(account.id)}`,
          'PATCH',
          { Prefer: 'return=minimal' },
          {
            security_questions: nextPool,
            updated_at: new Date().toISOString(),
          },
          ['security_questions', 'updated_at']
        ).catch(() => {});
      } else {
        const authStore = ensureAuthStore();
        const users = getUsersList(authStore).map((u) =>
          u.id === account.id ? { ...u, securityQuestions: nextPool, updatedAt: new Date().toISOString() } : u
        );
        writeAuthStore({ ...authStore, users });
      }

      await recordActivityLog({
        action: 'security_questions_updated',
        category: 'security',
        ...buildActorFromSession(req.dsbSession, 'ai_manager', 'Juan Orozco'),
        summary: `${req.dsbSession.displayName || 'Juan Orozco'} actualizó su banco de preguntas de seguridad (${nextPool.length} preguntas activas).`,
        fromState: `${existingPool.length} preguntas`,
        toState: `${nextPool.length} preguntas`,
        targetType: 'account',
        targetId: account.id,
        targetLabel: account.displayName || account.username,
        metadata: { questionsCount: nextPool.length },
      });

      return res.json({
        ok: true,
        questions: sanitizeSecurityQuestionsForClient(nextPool),
        message: `Banco de seguridad actualizado (${nextPool.length} preguntas activas).`,
      });
    } catch (err) {
      logServerError('PUT /api/ai-manager/security-questions', err);
      return res.status(503).json({ error: 'No se pudo actualizar el banco de preguntas de seguridad.' });
    }
  });
});

// ----------------------------------------------------------------------------
// Events API (/api/events — Created/Managed ONLY by Propietario & AI Manager)
// ----------------------------------------------------------------------------

app.get('/api/events', requireDsbAuth, async (req, res) => {
  applyNoStoreHeaders(res);
  try {
    const [store, accounts] = await Promise.all([getActiveStore(), fetchAllAuthAccounts()]);
    const sanitized = sanitizeStateForClient(store, req.dsbSession, req.dsbSession.role, accounts);
    return res.json({ ok: true, events: sanitized.events || [] });
  } catch (err) {
    logServerError('GET /api/events', err);
    return res.status(503).json({ error: 'No se pudo consultar la lista de eventos.' });
  }
});

app.post('/api/events', requireDsbAuth, async (req, res) => {
  applyNoStoreHeaders(res);
  const session = req.dsbSession;
  if (!session || !isElevatedAdminRole(session.role)) {
    if (session) {
      await recordSecurityAlert({
        code: 'rbac_unauthorized_attempt',
        severity: 'high',
        category: 'access',
        title: 'Intento no autorizado de crear evento',
        description: `${session.displayName || session.user} (${session.role}) intentó crear un evento vía POST /api/events sin permisos de Distribuidor.`,
        actorRole: session.role,
        actorName: session.displayName || session.user,
        actorTag: session.tag || null,
        ipMasked: maskIp(getClientIp(req)),
        metadata: { method: 'POST', path: '/api/events', reason: 'event_create_role_denied' },
      });
    }
    return res.status(403).json({
      error: 'Acceso denegado. Solo Distribuidores y AI Manager pueden crear eventos.',
    });
  }

  const { name, eventDate, location, description, active, leaderAccountId: requestedLeaderId } =
    req.body || {};
  const cleanName = typeof name === 'string' ? name.trim() : '';
  if (cleanName.length < 2) {
    return res.status(400).json({ error: 'El nombre del evento debe tener al menos 2 caracteres.' });
  }
  const cleanDate =
    typeof eventDate === 'string' && eventDate.trim() ? eventDate.trim().slice(0, 32) : null;
  if (cleanDate && !isValidAppointmentDate(cleanDate)) {
    return res.status(400).json({ error: 'La fecha del evento debe tener formato YYYY-MM-DD.' });
  }

  return withStoreMutationLock(async () => {
    try {
      const [store, accounts] = await Promise.all([getActiveStore(), fetchAllAuthAccounts()]);
      let resolvedLeaderAccountId = null;
      let resolvedLeaderName = null;

      if (session.role === 'ai_manager') {
        const cleanLeader =
          typeof requestedLeaderId === 'string' && requestedLeaderId.trim()
            ? requestedLeaderId.trim()
            : null;
        if (cleanLeader) {
          const leaderAcc = accounts.find((a) => a.id === cleanLeader && isOrgLeaderRole(a.role));
          if (!leaderAcc) {
            return res.status(400).json({ error: 'El Propietario o Distribuidor seleccionado no existe.' });
          }
          resolvedLeaderAccountId = leaderAcc.id;
          resolvedLeaderName = leaderAcc.displayName || leaderAcc.username;
        } else {
          resolvedLeaderAccountId = resolveDefaultLegacyLeaderId(accounts);
          resolvedLeaderName = getLeaderNameById(resolvedLeaderAccountId, accounts);
        }
      } else {
        resolvedLeaderAccountId = session.userId;
        resolvedLeaderName = session.displayName || session.user;
      }

      const nowIso = new Date().toISOString();
      const newEvent = normalizeEventRecord({
        id: generateId('evt'),
        name: cleanName.slice(0, 140),
        eventDate: cleanDate,
        location: typeof location === 'string' && location.trim() ? location.trim().slice(0, 160) : null,
        description:
          typeof description === 'string' && description.trim() ? description.trim().slice(0, 500) : null,
        active: active !== false,
        leaderAccountId: resolvedLeaderAccountId,
        leaderName: resolvedLeaderName,
        createdByUserId: session.userId || null,
        createdByName: session.displayName || session.user || 'Distribuidor',
        createdAt: nowIso,
      });

      const eventActivity = {
        action: 'event_created',
        category: 'leads',
        ...buildActorFromSession(session, session.role, 'Distribuidor'),
        leaderAccountId: resolvedLeaderAccountId,
        summary: `${session.displayName || session.user} creó el evento "${newEvent.name}".`,
        fromState: null,
        toState: 'Activo',
        targetType: 'event',
        targetId: newEvent.id,
        targetLabel: newEvent.name,
        metadata: {
          eventDate: newEvent.eventDate,
          location: newEvent.location,
        },
      };

      if (USE_SUPABASE) {
        const prevFb = getFallbackEvents();
        saveFallbackEvents([newEvent, ...prevFb.filter((e) => e.id !== newEvent.id)]);
        if (!eventsTableMissing) {
          try {
            await supabaseWriteWithOptionalColumns(
              'events',
              'POST',
              { Prefer: 'return=minimal' },
              toEventDbRow(newEvent),
              ['event_date', 'location', 'description', 'leader_account_id', 'leader_name', 'created_by_user_id', 'created_by_name']
            );
          } catch (err) {
            if (isMissingEventsTableError(err)) {
              eventsTableMissing = true;
            } else {
              throw err;
            }
          }
        }
        await recordActivityLog(eventActivity);
        const updatedStore = await getActiveStore();
        const sanitized = sanitizeStateForClient(updatedStore, session, session.role, accounts);
        return res.status(201).json({
          ok: true,
          event: newEvent,
          events: sanitized.events || [],
          state: sanitized,
        });
      }

      store.events = Array.isArray(store.events) ? store.events : [];
      store.events.unshift(newEvent);
      await recordActivityLog(eventActivity, { store });
      writeStore(store);
      const sanitized = sanitizeStateForClient(store, session, session.role, accounts);
      return res.status(201).json({
        ok: true,
        event: newEvent,
        events: sanitized.events || [],
        state: sanitized,
      });
    } catch (err) {
      logServerError('POST /api/events', err);
      return res.status(503).json({ error: 'No se pudo crear el evento.' });
    }
  });
});

app.patch('/api/events/:id', requireDsbAuth, async (req, res) => {
  applyNoStoreHeaders(res);
  const session = req.dsbSession;
  if (!session || !isElevatedAdminRole(session.role)) {
    return res.status(403).json({
      error: 'Acceso denegado. Solo Distribuidores y AI Manager pueden editar eventos.',
    });
  }
  const { id } = req.params;
  const updates = req.body || {};

  return withStoreMutationLock(async () => {
    try {
      const [store, accounts] = await Promise.all([getActiveStore(), fetchAllAuthAccounts()]);
      const existing = Array.isArray(store.events)
        ? store.events.map(normalizeEventRecord).filter(Boolean)
        : [];
      const index = existing.findIndex((ev) => ev.id === id);
      if (index === -1) {
        return res.status(404).json({ error: 'Evento no encontrado.' });
      }
      const current = existing[index];
      const currentLeaderId = getEffectiveEventLeaderId(current, accounts);
      if (isOrgLeaderRole(session.role) && currentLeaderId && currentLeaderId !== session.userId) {
        return res.status(403).json({
          error: 'Acceso denegado. Este evento pertenece a otro Distribuidor.',
        });
      }

      let nextName = current.name;
      if (updates.name !== undefined) {
        const cleanName = typeof updates.name === 'string' ? updates.name.trim() : '';
        if (cleanName.length < 2) {
          return res.status(400).json({ error: 'El nombre del evento debe tener al menos 2 caracteres.' });
        }
        nextName = cleanName.slice(0, 140);
      }

      let nextDate = current.eventDate ?? null;
      if (updates.eventDate !== undefined) {
        const cleanDate =
          typeof updates.eventDate === 'string' && updates.eventDate.trim()
            ? updates.eventDate.trim().slice(0, 32)
            : null;
        if (cleanDate && !isValidAppointmentDate(cleanDate)) {
          return res.status(400).json({ error: 'La fecha del evento debe tener formato YYYY-MM-DD.' });
        }
        nextDate = cleanDate;
      }

      const nextLocation =
        updates.location !== undefined
          ? typeof updates.location === 'string' && updates.location.trim()
            ? updates.location.trim().slice(0, 160)
            : null
          : current.location ?? null;
      const nextDescription =
        updates.description !== undefined
          ? typeof updates.description === 'string' && updates.description.trim()
            ? updates.description.trim().slice(0, 500)
            : null
          : current.description ?? null;
      const nextActive = typeof updates.active === 'boolean' ? updates.active : current.active;

      const updatedEvent = normalizeEventRecord({
        ...current,
        name: nextName,
        eventDate: nextDate,
        location: nextLocation,
        description: nextDescription,
        active: nextActive,
      });

      const eventActivity = {
        action: 'event_updated',
        category: 'leads',
        ...buildActorFromSession(session, session.role, 'Distribuidor'),
        leaderAccountId: currentLeaderId,
        summary: `${session.displayName || session.user} actualizó el evento "${updatedEvent.name}".`,
        fromState: current.active ? 'Activo' : 'Inactivo',
        toState: updatedEvent.active ? 'Activo' : 'Inactivo',
        targetType: 'event',
        targetId: updatedEvent.id,
        targetLabel: updatedEvent.name,
        metadata: { active: updatedEvent.active },
      };

      if (USE_SUPABASE) {
        const fb = getFallbackEvents();
        saveFallbackEvents(fb.map((e) => (e.id === id ? updatedEvent : e)));
        if (!eventsTableMissing) {
          try {
            await supabaseWriteWithOptionalColumns(
              `events?id=eq.${encodeURIComponent(id)}`,
              'PATCH',
              { Prefer: 'return=minimal' },
              {
                name: updatedEvent.name,
                event_date: updatedEvent.eventDate,
                location: updatedEvent.location,
                description: updatedEvent.description,
                active: updatedEvent.active,
              },
              ['event_date', 'location', 'description']
            );
          } catch (err) {
            if (isMissingEventsTableError(err)) {
              eventsTableMissing = true;
            } else {
              throw err;
            }
          }
        }
        await recordActivityLog(eventActivity);
        const updatedStore = await getActiveStore();
        const sanitized = sanitizeStateForClient(updatedStore, session, session.role, accounts);
        return res.json({
          ok: true,
          event: updatedEvent,
          events: sanitized.events || [],
          state: sanitized,
        });
      }

      existing[index] = updatedEvent;
      store.events = existing;
      await recordActivityLog(eventActivity, { store });
      writeStore(store);
      const sanitized = sanitizeStateForClient(store, session, session.role, accounts);
      return res.json({
        ok: true,
        event: updatedEvent,
        events: sanitized.events || [],
        state: sanitized,
      });
    } catch (err) {
      logServerError('PATCH /api/events/:id', err);
      return res.status(503).json({ error: 'No se pudo actualizar el evento.' });
    }
  });
});

app.delete('/api/events/:id', requireDsbAuth, async (req, res) => {
  applyNoStoreHeaders(res);
  const session = req.dsbSession;
  if (!session || !isElevatedAdminRole(session.role)) {
    return res.status(403).json({
      error: 'Acceso denegado. Solo Distribuidores y AI Manager pueden eliminar eventos.',
    });
  }
  const { id } = req.params;

  return withStoreMutationLock(async () => {
    try {
      const [store, accounts] = await Promise.all([getActiveStore(), fetchAllAuthAccounts()]);
      const existing = Array.isArray(store.events)
        ? store.events.map(normalizeEventRecord).filter(Boolean)
        : [];
      const target = existing.find((ev) => ev.id === id);
      if (!target) {
        return res.status(404).json({ error: 'Evento no encontrado.' });
      }
      const targetLeaderId = getEffectiveEventLeaderId(target, accounts);
      if (isOrgLeaderRole(session.role) && targetLeaderId && targetLeaderId !== session.userId) {
        return res.status(403).json({
          error: 'Acceso denegado. Este evento pertenece a otro Distribuidor.',
        });
      }

      const eventActivity = {
        action: 'event_deleted',
        category: 'leads',
        ...buildActorFromSession(session, session.role, 'Distribuidor'),
        leaderAccountId: targetLeaderId,
        summary: `${session.displayName || session.user} eliminó el evento "${target.name}".`,
        fromState: target.active ? 'Activo' : 'Inactivo',
        toState: 'Eliminado',
        targetType: 'event',
        targetId: target.id,
        targetLabel: target.name,
        metadata: {},
      };

      if (USE_SUPABASE) {
        saveFallbackEvents(getFallbackEvents().filter((e) => e.id !== id));
        if (!eventsTableMissing) {
          try {
            await supabaseRest(`events?id=eq.${encodeURIComponent(id)}`, { method: 'DELETE' });
          } catch (err) {
            if (isMissingEventsTableError(err)) {
              eventsTableMissing = true;
            } else {
              throw err;
            }
          }
        }
        await recordActivityLog(eventActivity);
        const updatedStore = await getActiveStore();
        const sanitized = sanitizeStateForClient(updatedStore, session, session.role, accounts);
        return res.json({
          ok: true,
          events: sanitized.events || [],
          state: sanitized,
        });
      }

      store.events = existing.filter((ev) => ev.id !== id);
      await recordActivityLog(eventActivity, { store });
      writeStore(store);
      const sanitized = sanitizeStateForClient(store, session, session.role, accounts);
      return res.json({
        ok: true,
        events: sanitized.events || [],
        state: sanitized,
      });
    } catch (err) {
      logServerError('DELETE /api/events/:id', err);
      return res.status(503).json({ error: 'No se pudo eliminar el evento.' });
    }
  });
});

// ----------------------------------------------------------------------------
// AI Manager Leader Reassignment Endpoints (Exclusive to role === 'ai_manager')
// ----------------------------------------------------------------------------

app.patch('/api/ai-manager/accounts/:id/leader', requireAiManagerRole, async (req, res) => {
  applyNoStoreHeaders(res);
  const { id } = req.params;
  const { leaderAccountId: rawLeaderId, cascade } = req.body || {};
  const shouldCascade = cascade !== false;

  return withStoreMutationLock(async () => {
    try {
      const [store, accounts] = await Promise.all([getActiveStore(), fetchAllAuthAccounts()]);
      const target = accounts.find((a) => a.id === id);
      if (!target) {
        return res.status(404).json({ error: 'Cuenta no encontrada.' });
      }
      if (target.role !== 'vendedor' && target.role !== 'telemarketing') {
        return res.status(400).json({
          error: 'Solo se puede reasignar el Distribuidor de cuentas de Vendedor o Telemarketing.',
        });
      }

      const cleanLeaderId =
        typeof rawLeaderId === 'string' && rawLeaderId.trim() ? rawLeaderId.trim() : null;
      let targetLeader = null;
      if (cleanLeaderId) {
        targetLeader = accounts.find((a) => a.id === cleanLeaderId && isOrgLeaderRole(a.role)) || null;
        if (!targetLeader) {
          return res.status(400).json({ error: 'El Propietario o Distribuidor destino seleccionado no existe.' });
        }
      } else if (target.role === 'vendedor') {
        return res.status(400).json({
          error: 'Un Vendedor debe estar asignado a un Propietario o Distribuidor válido.',
        });
      }

      const nextLeaderId = targetLeader ? targetLeader.id : null;
      const nextLeaderName = targetLeader ? targetLeader.displayName || targetLeader.username : 'Global';
      const prevLeaderId = getEffectiveAccountLeaderId(target, accounts);
      const prevLeaderName = prevLeaderId ? getLeaderNameById(prevLeaderId, accounts) || prevLeaderId : 'Global';

      const updatedAccount = {
        ...target,
        leaderAccountId: nextLeaderId,
        updatedAt: new Date().toISOString(),
      };
      await persistUpdatedAuthAccount(updatedAccount);

      let movedReferrersCount = 0;
      let movedLeadsCount = 0;
      let movedQrsCount = 0;

      if (target.role === 'vendedor' && shouldCascade && nextLeaderId) {
        const allReferrers = Array.isArray(store.referrers)
          ? store.referrers.map(normalizeReferrerRecord).filter(Boolean)
          : [];
        const targetTag = normalizeReferralCode(target.tag);
        const vendedorSessionLike = { userId: target.id, tag: target.tag };
        const linkedRef =
          allReferrers.find(
            (r) =>
              r.partnerType !== 'embajador' &&
              (r.accountId === target.id || (targetTag && r.code === targetTag))
          ) || null;
        const ownedEmbajadores = getOwnedEmbajadoresForVendedor(vendedorSessionLike, allReferrers);
        const affectedRefIds = new Set([
          ...(linkedRef ? [linkedRef.id] : []),
          ...ownedEmbajadores.map((e) => e.id),
        ]);
        const affectedRefCodes = new Set([
          ...(targetTag ? [targetTag] : []),
          ...(linkedRef ? [normalizeReferralCode(linkedRef.code)] : []),
          ...ownedEmbajadores.map((e) => normalizeReferralCode(e.code)),
        ].filter(Boolean));

        // 1. Cascade Referrers (vendedor + owned embajadores)
        const nextReferrers = allReferrers.map((r) => {
          if (!affectedRefIds.has(r.id)) return r;
          movedReferrersCount += 1;
          return normalizeReferrerRecord({
            ...r,
            leaderAccountId: nextLeaderId,
            leaderName: nextLeaderName,
          });
        });

        // 2. Cascade Leads belonging to this vendedor or their embajadores
        const allLeads = Array.isArray(store.leads) ? store.leads.map(normalizeLeadRecord) : [];
        const affectedLeadIds = [];
        const nextLeads = allLeads.map((l) => {
          if (!leadBelongsToVendedor(l, vendedorSessionLike, linkedRef, allReferrers)) return l;
          movedLeadsCount += 1;
          affectedLeadIds.push(l.id);
          return {
            ...l,
            leaderAccountId: nextLeaderId,
            ownerVendedorAccountId: l.ownerVendedorAccountId || target.id,
          };
        });

        // 3. Cascade QR Codes
        const allQrs = Array.isArray(store.qrHistory) ? store.qrHistory : [];
        const affectedQrIds = [];
        const nextQrs = allQrs.map((qr) => {
          const qrCodeNorm = normalizeReferralCode(qr.referralCode);
          const matches =
            qr.accountId === target.id ||
            (qr.referrerId && affectedRefIds.has(qr.referrerId)) ||
            (qrCodeNorm && affectedRefCodes.has(qrCodeNorm));
          if (!matches) return qr;
          movedQrsCount += 1;
          affectedQrIds.push(qr.id);
          return { ...qr, leaderAccountId: nextLeaderId };
        });

        if (USE_SUPABASE) {
          for (const ref of nextReferrers.filter((r) => affectedRefIds.has(r.id))) {
            cacheReferrerMeta(ref);
            await supabaseWriteWithOptionalColumns(
              `referrers?id=eq.${encodeURIComponent(ref.id)}`,
              'PATCH',
              { Prefer: 'return=minimal' },
              { leader_account_id: nextLeaderId, leader_name: nextLeaderName },
              REFERRER_OPTIONAL_COLUMNS
            ).catch(() => {});
          }
          for (const lid of affectedLeadIds) {
            const prevWf = memoryLeadWorkflowStates.get(lid) || {};
            memoryLeadWorkflowStates.set(lid, {
              ...prevWf,
              leaderAccountId: nextLeaderId,
              ownerVendedorAccountId: prevWf.ownerVendedorAccountId || target.id,
            });
            await supabaseWriteWithOptionalColumns(
              `leads?id=eq.${encodeURIComponent(lid)}`,
              'PATCH',
              { Prefer: 'return=minimal' },
              { leader_account_id: nextLeaderId, owner_vendedor_account_id: target.id },
              ['leader_account_id', 'owner_vendedor_account_id']
            ).catch(() => {});
          }
          for (const qid of affectedQrIds) {
            await supabaseWriteWithOptionalColumns(
              `qr_codes?id=eq.${encodeURIComponent(qid)}`,
              'PATCH',
              { Prefer: 'return=minimal' },
              { leader_account_id: nextLeaderId },
              ['leader_account_id']
            ).catch(() => {});
          }
          saveSupabaseOverlay();
        } else {
          store.referrers = nextReferrers;
          store.leads = nextLeads;
          store.qrHistory = nextQrs;
          writeStore(store);
        }
      }

      const actor = buildActorFromSession(req.dsbSession, 'ai_manager', 'Juan Orozco');
      await recordActivityLog(
        {
          action: 'leader_reassigned',
          category: 'accounts',
          ...actor,
          actorRole: 'ai_manager',
          leaderAccountId: nextLeaderId,
          summary: `${actor.actorName} reasignó a "${updatedAccount.displayName}" (@${updatedAccount.username}) del Distribuidor ${prevLeaderName} a ${nextLeaderName}${target.role === 'vendedor' && shouldCascade ? ` (${movedReferrersCount} referido(s), ${movedLeadsCount} prospecto(s), ${movedQrsCount} QR(s))` : ''}.`,
          fromState: prevLeaderName,
          toState: nextLeaderName,
          targetType: 'account',
          targetId: updatedAccount.id,
          targetLabel: `${updatedAccount.displayName} (@${updatedAccount.username})`,
          metadata: {
            previousLeaderId: prevLeaderId,
            nextLeaderId,
            cascade: shouldCascade,
            movedReferrersCount,
            movedLeadsCount,
            movedQrsCount,
          },
        },
        { store: USE_SUPABASE ? undefined : store }
      );

      const [updatedAccounts, updatedStore] = await Promise.all([
        fetchAllAuthAccounts(),
        USE_SUPABASE ? getActiveStore() : Promise.resolve(store),
      ]);
      const sanitized = sanitizeStateForClient(updatedStore, req.dsbSession, 'ai_manager', updatedAccounts);
      return res.json({
        ok: true,
        account: sanitizeAccountForClient(
          updatedAccount,
          updatedStore.referrers,
          updatedAccounts,
          getAuthorizedLeaderCreatorIds(updatedStore),
          getAuthorizedCrossDistribuidorTransferIds(updatedStore),
          null,
          { includeAiManagerFields: true, processControls: updatedStore.settings?.processControls }
        ),
        movedReferrersCount,
        movedLeadsCount,
        movedQrsCount,
        message: `Cuenta "${updatedAccount.displayName}" reasignada a ${nextLeaderName}.`,
        state: sanitized,
      });
    } catch (err) {
      logServerError('PATCH /api/ai-manager/accounts/:id/leader', err);
      return res.status(503).json({ error: 'No se pudo reasignar el Distribuidor de la cuenta.' });
    }
  });
});

app.patch('/api/ai-manager/leads/:id/leader', requireAiManagerRole, async (req, res) => {
  applyNoStoreHeaders(res);
  const { id } = req.params;
  const { leaderAccountId: rawLeaderId } = req.body || {};
  const cleanLeaderId = typeof rawLeaderId === 'string' && rawLeaderId.trim() ? rawLeaderId.trim() : '';
  if (!cleanLeaderId) {
    return res.status(400).json({ error: 'Debes indicar un Distribuidor destino válido.' });
  }

  return withStoreMutationLock(async () => {
    try {
      const [store, accounts] = await Promise.all([getActiveStore(), fetchAllAuthAccounts()]);
      const targetLeader =
        accounts.find((a) => a.id === cleanLeaderId && isOrgLeaderRole(a.role)) || null;
      if (!targetLeader) {
        return res.status(400).json({ error: 'El Propietario o Distribuidor destino seleccionado no existe.' });
      }
      const index = (store.leads || []).findIndex((l) => l.id === id);
      if (index === -1) {
        return res.status(404).json({ error: 'Prospecto no encontrado.' });
      }
      const current = normalizeLeadRecord(store.leads[index]);
      const prevLeaderId = getEffectiveLeadLeaderId(current, accounts, store.referrers || []);
      const prevLeaderName = prevLeaderId ? getLeaderNameById(prevLeaderId, accounts) || prevLeaderId : 'Sin distribuidor';
      const nextLeaderName = targetLeader.displayName || targetLeader.username;
      const updatedLead = {
        ...current,
        leaderAccountId: targetLeader.id,
      };

      const actor = buildActorFromSession(req.dsbSession, 'ai_manager', 'Juan Orozco');
      const activity = {
        action: 'leader_reassigned',
        category: 'leads',
        ...actor,
        actorRole: 'ai_manager',
        leaderAccountId: targetLeader.id,
        summary: `${actor.actorName} reasignó el prospecto "${updatedLead.name}" (${updatedLead.claimCode}) de ${prevLeaderName} a ${nextLeaderName}.`,
        fromState: prevLeaderName,
        toState: nextLeaderName,
        targetType: 'lead',
        targetId: updatedLead.id,
        targetLabel: `${updatedLead.name} (${updatedLead.claimCode})`,
        metadata: { previousLeaderId: prevLeaderId, nextLeaderId: targetLeader.id },
      };

      if (USE_SUPABASE) {
        const prevWf = memoryLeadWorkflowStates.get(id) || {};
        memoryLeadWorkflowStates.set(id, { ...prevWf, leaderAccountId: targetLeader.id });
        saveSupabaseOverlay();
        await supabaseWriteWithOptionalColumns(
          `leads?id=eq.${encodeURIComponent(id)}`,
          'PATCH',
          { Prefer: 'return=minimal' },
          { leader_account_id: targetLeader.id },
          ['leader_account_id']
        );
        await recordActivityLog(activity);
        const updatedStore = await getActiveStore();
        return res.json({
          ok: true,
          lead: updatedLead,
          message: `Prospecto "${updatedLead.name}" reasignado a ${nextLeaderName}.`,
          state: sanitizeStateForClient(updatedStore, req.dsbSession, 'ai_manager', accounts),
        });
      }

      store.leads[index] = updatedLead;
      await recordActivityLog(activity, { store });
      writeStore(store);
      return res.json({
        ok: true,
        lead: updatedLead,
        message: `Prospecto "${updatedLead.name}" reasignado a ${nextLeaderName}.`,
        state: sanitizeStateForClient(store, req.dsbSession, 'ai_manager', accounts),
      });
    } catch (err) {
      logServerError('PATCH /api/ai-manager/leads/:id/leader', err);
      return res.status(503).json({ error: 'No se pudo reasignar el Distribuidor del prospecto.' });
    }
  });
});

// ----------------------------------------------------------------------------
// Prospect Reassignment / Migration (POST /api/leads/:id/reassign)
// - AI Manager: NO password required; can migrate ANY lead across Propietarios/Distribuidores, Vendedores, Embajadores, or Directo
// - Propietario ('lider'): Own organization ONLY; REQUIRES own Propietario password OR AI Manager password
// - Distribuidor ('admin'), Vendedor, Telemarketing: ALWAYS 403
// ----------------------------------------------------------------------------

app.post('/api/leads/:id/reassign', requireDsbAuth, async (req, res) => {
  applyNoStoreHeaders(res);
  const session = req.dsbSession;
  const { id } = req.params;

  if (!isLiderOrAbove(session.role)) {
    await recordSecurityAlert({
      code: 'rbac_unauthorized_attempt',
      severity: 'high',
      category: 'access',
      title: 'Intento no autorizado de reasignar prospecto',
      description: `${session.displayName || session.user} (${session.role}) intentó reasignar el prospecto ${id} vía POST /api/leads/${id}/reassign sin rango de Propietario o AI Manager.`,
      actorRole: session.role,
      actorName: session.displayName || session.user,
      actorTag: session.tag || null,
      leaderAccountId: isOrgLeaderRole(session.role) ? session.userId : session.leaderAccountId || null,
      leadId: id,
      ipMasked: maskIp(getClientIp(req)),
      metadata: {
        method: 'POST',
        path: `/api/leads/${id}/reassign`,
        reason: 'lead_reassign_role_denied',
      },
    });
    return res.status(403).json({
      error: 'Solo los Propietarios y AI Manager pueden cambiar el vendedor o embajador de un prospecto.',
    });
  }

  const rawBody = req.body && typeof req.body === 'object' && !Array.isArray(req.body) ? req.body : {};
  const cleanLeaderId =
    typeof rawBody.leaderAccountId === 'string' && rawBody.leaderAccountId.trim()
      ? rawBody.leaderAccountId.trim()
      : null;
  const cleanVendedorId =
    typeof rawBody.ownerVendedorAccountId === 'string' && rawBody.ownerVendedorAccountId.trim()
      ? rawBody.ownerVendedorAccountId.trim()
      : null;
  const cleanReferrerId =
    typeof rawBody.referrerId === 'string' && rawBody.referrerId.trim()
      ? rawBody.referrerId.trim()
      : null;

  return withStoreMutationLock(async () => {
    try {
      const [store, accounts] = await Promise.all([getActiveStore(), fetchAllAuthAccounts()]);
      const index = (store.leads || []).findIndex((l) => l && l.id === id);
      if (index === -1) {
        return res.status(404).json({ error: 'Prospecto no encontrado.' });
      }

      const current = normalizeLeadRecord(store.leads[index]);
      const referrers = Array.isArray(store.referrers)
        ? store.referrers.map(normalizeReferrerRecord).filter(Boolean)
        : [];
      const currentLeadLeaderId = getEffectiveLeadLeaderId(current, accounts, referrers);

      let targetLeaderId = null;
      let targetVendedor = null;
      let targetRef = null;
      let liderCanCrossDist = false;
      let liderEligibleOrgIds = null;

      if (session.role === 'lider') {
        liderCanCrossDist = getAuthorizedCrossDistribuidorTransferIds(store).includes(session.userId);
        if (!liderCanCrossDist) {
          if (currentLeadLeaderId && currentLeadLeaderId !== session.userId) {
            return res.status(403).json({
              error: 'No tienes habilitada la opción para traspasar prospectos entre Distribuidores. Solicita autorización al AI Manager.',
            });
          }
          if (cleanLeaderId && cleanLeaderId !== session.userId) {
            return res.status(403).json({
              error: 'No tienes habilitada la opción para traspasar prospectos entre Distribuidores. Solicita autorización al AI Manager.',
            });
          }
          targetLeaderId = session.userId;

          if (cleanVendedorId) {
            targetVendedor =
              accounts.find((a) => a && a.id === cleanVendedorId && a.role === 'vendedor') || null;
            if (!targetVendedor) {
              return res.status(400).json({ error: 'El vendedor seleccionado no existe.' });
            }
            if (targetVendedor.active === false) {
              return res.status(400).json({ error: 'El vendedor seleccionado está inactivo.' });
            }
            const vendLeaderId = getEffectiveAccountLeaderId(targetVendedor, accounts);
            if (vendLeaderId !== session.userId) {
              return res.status(403).json({
                error: 'Acceso denegado. El vendedor seleccionado pertenece a otra organización.',
              });
            }
          }

          if (cleanReferrerId) {
            targetRef = referrers.find((r) => r && r.id === cleanReferrerId) || null;
            if (!targetRef) {
              return res.status(400).json({ error: 'El embajador o referido seleccionado no existe.' });
            }
            const refLeaderId = getEffectiveReferrerLeaderId(targetRef, accounts);
            if (refLeaderId !== session.userId) {
              return res.status(403).json({
                error: 'Acceso denegado. El embajador seleccionado pertenece a otra organización.',
              });
            }
          }
        } else {
          // Propietario authorized by AI Manager for cross-Distribuidor transfers:
          // Scope strictly to { self, ...eligibleActiveSupervisedDistribuidorIds } (NEVER another Propietario!)
          liderEligibleOrgIds = new Set([
            session.userId,
            ...getPropietarioEligibleDistribuidorIds(session.userId, accounts),
          ]);

          if (currentLeadLeaderId && !liderEligibleOrgIds.has(currentLeadLeaderId)) {
            return res.status(403).json({
              error: 'Acceso denegado. Este prospecto pertenece a otro Propietario o a una organización fuera de tu alcance.',
            });
          }

          if (cleanVendedorId) {
            targetVendedor =
              accounts.find((a) => a && a.id === cleanVendedorId && a.role === 'vendedor') || null;
            if (!targetVendedor) {
              return res.status(400).json({ error: 'El vendedor seleccionado no existe.' });
            }
            if (targetVendedor.active === false) {
              return res.status(400).json({ error: 'El vendedor seleccionado está inactivo.' });
            }
          }

          if (cleanReferrerId) {
            targetRef = referrers.find((r) => r && r.id === cleanReferrerId) || null;
            if (!targetRef) {
              return res.status(400).json({ error: 'El embajador o referido seleccionado no existe.' });
            }
          }

          if (cleanLeaderId) {
            if (!liderEligibleOrgIds.has(cleanLeaderId)) {
              return res.status(403).json({
                error: 'Acceso denegado. Solo puedes traspasar prospectos entre tu organización y tus Distribuidores supervisados.',
              });
            }
            const targetLeaderAcc =
              accounts.find(
                (a) => a && a.id === cleanLeaderId && isOrgLeaderRole(a.role) && a.active !== false
              ) || null;
            if (!targetLeaderAcc) {
              return res.status(400).json({
                error: 'El Propietario o Distribuidor destino no existe o está inactivo.',
              });
            }
            targetLeaderId = targetLeaderAcc.id;
          } else if (targetVendedor) {
            const vendLeaderId = getEffectiveAccountLeaderId(targetVendedor, accounts);
            if (!vendLeaderId || !liderEligibleOrgIds.has(vendLeaderId)) {
              return res.status(403).json({
                error: 'Acceso denegado. El vendedor seleccionado pertenece a otra organización.',
              });
            }
            targetLeaderId = vendLeaderId;
          } else if (targetRef) {
            const refLeaderId = getEffectiveReferrerLeaderId(targetRef, accounts);
            if (!refLeaderId || !liderEligibleOrgIds.has(refLeaderId)) {
              return res.status(403).json({
                error: 'Acceso denegado. El embajador seleccionado pertenece a otra organización.',
              });
            }
            targetLeaderId = refLeaderId;
          } else {
            targetLeaderId = currentLeadLeaderId || session.userId;
          }

          if (targetVendedor) {
            const vendLeaderId = getEffectiveAccountLeaderId(targetVendedor, accounts);
            if (!vendLeaderId || !liderEligibleOrgIds.has(vendLeaderId)) {
              return res.status(403).json({
                error: 'Acceso denegado. El vendedor seleccionado pertenece a otra organización.',
              });
            }
            if (vendLeaderId !== targetLeaderId) {
              return res.status(400).json({
                error: 'El vendedor seleccionado no pertenece al Propietario o Distribuidor destino.',
              });
            }
          }
          if (targetRef) {
            const refLeaderId = getEffectiveReferrerLeaderId(targetRef, accounts);
            if (!refLeaderId || !liderEligibleOrgIds.has(refLeaderId)) {
              return res.status(403).json({
                error: 'Acceso denegado. El embajador seleccionado pertenece a otra organización.',
              });
            }
            if (refLeaderId !== targetLeaderId) {
              return res.status(400).json({
                error: 'El embajador seleccionado no pertenece al Propietario o Distribuidor destino.',
              });
            }
          }
        }

        const candidatePassword =
          typeof rawBody.adminPassword === 'string' && rawBody.adminPassword.length > 0
            ? rawBody.adminPassword
            : typeof req.headers['x-admin-password'] === 'string' && req.headers['x-admin-password'].length > 0
              ? req.headers['x-admin-password']
              : '';
        if (!candidatePassword) {
          return res.status(401).json({
            error: 'Ingresa tu contraseña de Propietario o la del AI Manager para confirmar la reasignación.',
            code: 'ADMIN_PASSWORD_REQUIRED',
          });
        }
        const okPass = await verifyLeaderPasswordWithRateLimit(req, res, {
          candidatePassword,
          targetLeaderId: session.userId,
          accounts,
          scope: 'admin_action',
          errorMessage: 'Contraseña incorrecta. Ingresa tu contraseña de Propietario o la del AI Manager.',
          errorCode: 'INVALID_ADMIN_PASSWORD',
        });
        if (!okPass) return;
      } else {
        // AI Manager: NO password required; global cross-leader migration supported
        if (cleanVendedorId) {
          targetVendedor =
            accounts.find((a) => a && a.id === cleanVendedorId && a.role === 'vendedor') || null;
          if (!targetVendedor) {
            return res.status(400).json({ error: 'El vendedor seleccionado no existe.' });
          }
          if (targetVendedor.active === false) {
            return res.status(400).json({ error: 'El vendedor seleccionado está inactivo.' });
          }
        }

        if (cleanReferrerId) {
          targetRef = referrers.find((r) => r && r.id === cleanReferrerId) || null;
          if (!targetRef) {
            return res.status(400).json({ error: 'El embajador o referido seleccionado no existe.' });
          }
        }

        if (cleanLeaderId) {
          const targetLeaderAcc =
            accounts.find(
              (a) => a && a.id === cleanLeaderId && isOrgLeaderRole(a.role) && a.active !== false
            ) || null;
          if (!targetLeaderAcc) {
            return res.status(400).json({
              error: 'El Propietario o Distribuidor destino no existe o está inactivo.',
            });
          }
          targetLeaderId = targetLeaderAcc.id;
        } else if (targetVendedor) {
          targetLeaderId = getEffectiveAccountLeaderId(targetVendedor, accounts);
        } else if (targetRef) {
          targetLeaderId = getEffectiveReferrerLeaderId(targetRef, accounts);
        } else {
          targetLeaderId = currentLeadLeaderId || resolveDefaultLegacyLeaderId(accounts);
        }

        if (cleanLeaderId && targetVendedor) {
          const vendLeaderId = getEffectiveAccountLeaderId(targetVendedor, accounts);
          if (vendLeaderId && vendLeaderId !== targetLeaderId) {
            return res.status(400).json({
              error: 'El vendedor seleccionado no pertenece al Propietario o Distribuidor destino.',
            });
          }
        }
        if (cleanLeaderId && targetRef) {
          const refLeaderId = getEffectiveReferrerLeaderId(targetRef, accounts);
          if (refLeaderId && refLeaderId !== targetLeaderId) {
            return res.status(400).json({
              error: 'El embajador seleccionado no pertenece al Propietario o Distribuidor destino.',
            });
          }
        }
      }

      let nextReferrerId = null;
      let nextReferralCode = null;
      let nextReferrerName = null;
      let nextOwnerVendedorAccountId = null;

      if (targetRef && targetRef.partnerType === 'embajador') {
        nextReferrerId = targetRef.id;
        nextReferralCode = targetRef.code;
        nextReferrerName = targetRef.name;
        nextOwnerVendedorAccountId =
          targetRef.ownerVendedorAccountId || (targetVendedor ? targetVendedor.id : null);
      } else if (targetRef) {
        nextReferrerId = targetRef.id;
        nextReferralCode = targetRef.code;
        nextReferrerName = targetRef.name;
        nextOwnerVendedorAccountId =
          targetRef.accountId || (targetVendedor ? targetVendedor.id : null);
      } else if (targetVendedor) {
        const vendTagNorm = normalizeReferralCode(targetVendedor.tag);
        const vRef =
          referrers.find(
            (r) =>
              r.partnerType !== 'embajador' &&
              (r.accountId === targetVendedor.id ||
                (vendTagNorm && normalizeReferralCode(r.code) === vendTagNorm))
          ) || null;
        nextReferrerId = vRef ? vRef.id : null;
        nextReferralCode = vRef ? vRef.code : targetVendedor.tag;
        nextReferrerName = vRef ? vRef.name : targetVendedor.displayName;
        nextOwnerVendedorAccountId = targetVendedor.id;
      } else {
        // Directo del Propietario / Distribuidor
        nextReferrerId = null;
        nextReferralCode = null;
        nextReferrerName = null;
        nextOwnerVendedorAccountId = null;
      }

      let nextLeadSourceType = current.leadSourceType || 'general';
      let nextEventId = current.eventId ?? null;
      let nextEventName = current.eventName ?? null;
      const hasEventUpdate = Object.prototype.hasOwnProperty.call(req.body || {}, 'eventId');
      if (hasEventUpdate) {
        const rawEventId = req.body?.eventId;
        if (rawEventId === null || rawEventId === '') {
          nextLeadSourceType = 'general';
          nextEventId = null;
          nextEventName = null;
        } else if (typeof rawEventId === 'string' && rawEventId.trim()) {
          const cleanEventId = rawEventId.trim();
          const allEvents = Array.isArray(store.events)
            ? store.events.map(normalizeEventRecord).filter(Boolean)
            : [];
          const targetEvent = allEvents.find((ev) => ev.id === cleanEventId) || null;
          if (!targetEvent) {
            return res.status(400).json({ error: 'El evento seleccionado no existe.' });
          }
          const evLeaderId = getEffectiveEventLeaderId(targetEvent, accounts);
          if (session.role === 'lider') {
            if (!liderCanCrossDist) {
              if (evLeaderId && evLeaderId !== session.userId) {
                return res.status(403).json({
                  error: 'Acceso denegado. Solo puedes asignar eventos de tu propia organización.',
                });
              }
            } else {
              if (evLeaderId && (!liderEligibleOrgIds || !liderEligibleOrgIds.has(evLeaderId))) {
                return res.status(403).json({
                  error: 'Acceso denegado. El evento seleccionado pertenece a otra organización.',
                });
              }
              if (targetLeaderId && evLeaderId && evLeaderId !== targetLeaderId) {
                return res.status(400).json({
                  error: 'El evento seleccionado pertenece a otro Propietario o Distribuidor.',
                });
              }
            }
          }
          if (
            session.role === 'ai_manager' &&
            targetLeaderId &&
            evLeaderId &&
            evLeaderId !== targetLeaderId
          ) {
            return res.status(400).json({
              error: 'El evento seleccionado pertenece a otro Propietario o Distribuidor.',
            });
          }
          nextLeadSourceType = 'event';
          nextEventId = targetEvent.id;
          nextEventName = targetEvent.name;
        } else {
          return res.status(400).json({ error: 'El identificador de evento no es válido.' });
        }
      }

      const updatedLead = {
        ...current,
        leaderAccountId: targetLeaderId,
        ownerVendedorAccountId: nextOwnerVendedorAccountId,
        referrerId: nextReferrerId,
        referralCode: nextReferralCode,
        referrerName: nextReferrerName,
        leadSourceType: nextLeadSourceType,
        eventId: nextEventId,
        eventName: nextEventName,
      };

      if (
        currentLeadLeaderId &&
        targetLeaderId &&
        currentLeadLeaderId !== targetLeaderId &&
        updatedLead.googleCalendarEventId
      ) {
        await syncLeadAppointmentToGoogleCalendar(updatedLead, store, accounts, {
          forceDelete: true,
          overrideLeaderId: currentLeadLeaderId,
        });
      }
      if (updatedLead.callOutcome === 'scheduled' && updatedLead.appointmentDate) {
        await syncLeadAppointmentToGoogleCalendar(updatedLead, store, accounts, {
          overrideLeaderId: targetLeaderId,
        });
      }

      const prevLeaderName = currentLeadLeaderId
        ? getLeaderNameById(currentLeadLeaderId, accounts) || currentLeadLeaderId
        : 'Sin organización';
      const nextLeaderName = targetLeaderId
        ? getLeaderNameById(targetLeaderId, accounts) || targetLeaderId
        : 'Sin organización';
      const prevAssignLabel = current.referrerName
        ? `${current.referrerName}${current.referralCode ? ` (${current.referralCode})` : ''}`
        : `Directo · ${prevLeaderName}`;
      const nextAssignLabel = nextReferrerName
        ? `${nextReferrerName}${nextReferralCode ? ` (${nextReferralCode})` : ''}`
        : `Directo · ${nextLeaderName}`;
      const eventChanged =
        (current.eventId ?? null) !== nextEventId ||
        (current.leadSourceType || 'general') !== nextLeadSourceType;
      const eventSummarySuffix = eventChanged
        ? nextEventName
          ? ` · Evento: "${nextEventName}"`
          : ' · Movido a Prospecto General (sin evento)'
        : '';

      const actor = buildActorFromSession(session, session.role, getRoleDisplayLabelEs(session.role));
      const reassignActivity = {
        action: 'lead_reassigned',
        category: 'leads',
        ...actor,
        leaderAccountId: targetLeaderId,
        summary: `${actor.actorName} reasignó el prospecto "${updatedLead.name}" (${updatedLead.claimCode || updatedLead.id}) de ${prevAssignLabel} a ${nextAssignLabel} (${nextLeaderName})${eventSummarySuffix}.`,
        fromState: prevAssignLabel,
        toState: `${nextAssignLabel}${eventSummarySuffix}`,
        targetType: 'lead',
        targetId: updatedLead.id,
        targetLabel: `${updatedLead.name} (${updatedLead.claimCode || updatedLead.id})`,
        metadata: {
          previousLeaderId: currentLeadLeaderId,
          nextLeaderId: targetLeaderId,
          previousOwnerVendedorAccountId: current.ownerVendedorAccountId ?? null,
          nextOwnerVendedorAccountId,
          previousReferrerId: current.referrerId ?? null,
          nextReferrerId,
          previousReferralCode: current.referralCode ?? null,
          nextReferralCode,
          previousEventId: current.eventId ?? null,
          nextEventId,
          previousEventName: current.eventName ?? null,
          nextEventName,
        },
      };

      if (USE_SUPABASE) {
        const prevWf = memoryLeadWorkflowStates.get(id) || {};
        memoryLeadWorkflowStates.set(id, {
          ...prevWf,
          leaderAccountId: targetLeaderId,
          ownerVendedorAccountId: nextOwnerVendedorAccountId,
          leadSourceType: nextLeadSourceType,
          eventId: nextEventId,
          eventName: nextEventName,
        });
        saveSupabaseOverlay();
        await supabaseWriteWithOptionalColumns(
          `leads?id=eq.${encodeURIComponent(id)}`,
          'PATCH',
          { Prefer: 'return=minimal' },
          {
            leader_account_id: targetLeaderId,
            owner_vendedor_account_id: nextOwnerVendedorAccountId,
            referrer_id: nextReferrerId,
            referral_code: nextReferralCode,
            referrer_name: nextReferrerName,
            lead_source_type: nextLeadSourceType,
            event_id: nextEventId,
            event_name: nextEventName,
            qualification: updatedLead.qualification ?? null,
          },
          [
            'leader_account_id',
            'owner_vendedor_account_id',
            'referrer_id',
            'referral_code',
            'referrer_name',
            'lead_source_type',
            'event_id',
            'event_name',
          ]
        );
        await recordActivityLog(reassignActivity);
        const updatedStore = await getActiveStore();
        return res.json({
          ok: true,
          lead: updatedLead,
          message: `Prospecto "${updatedLead.name}" reasignado a ${nextAssignLabel}.`,
          state: sanitizeStateForClient(updatedStore, session, session.role, accounts),
        });
      }

      store.leads[index] = updatedLead;
      await recordActivityLog(reassignActivity, { store });
      writeStore(store);
      return res.json({
        ok: true,
        lead: updatedLead,
        message: `Prospecto "${updatedLead.name}" reasignado a ${nextAssignLabel}.`,
        state: sanitizeStateForClient(store, session, session.role, accounts),
      });
    } catch (err) {
      logServerError('POST /api/leads/:id/reassign', err);
      return res.status(503).json({ error: 'No se pudo reasignar el prospecto.' });
    }
  });
});

// ----------------------------------------------------------------------------
// AI Manager Authorization for Propietarios to Create New Propietario Accounts
// ----------------------------------------------------------------------------

app.patch(
  '/api/ai-manager/accounts/:id/leader-creation-auth',
  requireAiManagerRole,
  async (req, res) => {
    applyNoStoreHeaders(res);
    const { id } = req.params;
    const { authorized } = req.body || {};

    if (typeof authorized !== 'boolean') {
      return res.status(400).json({
        error: 'Debes indicar "authorized" como booleano (true o false).',
      });
    }

    return withStoreMutationLock(async () => {
      try {
        const [store, accounts] = await Promise.all([getActiveStore(), fetchAllAuthAccounts()]);
        const target = accounts.find((a) => a && a.id === id) || null;
        if (!target) {
          return res.status(404).json({ error: 'Cuenta no encontrada.' });
        }
        if (target.role !== 'lider') {
          return res.status(400).json({
            error: 'Solo se puede autorizar la creación de Distribuidores a cuentas con rango Propietario.',
          });
        }

        const prevControls = sanitizeProcessControls(
          store.settings?.processControls,
          DEFAULT_PROCESS_CONTROLS
        );
        const prevIds = prevControls.authorizedLeaderCreatorIds || [];
        const wasAuthorized = prevIds.includes(target.id);
        const nextIds = authorized
          ? Array.from(new Set([...prevIds, target.id]))
          : prevIds.filter((cid) => cid !== target.id);
        const nextControls = sanitizeProcessControls(
          { ...prevControls, authorizedLeaderCreatorIds: nextIds },
          prevControls
        );
        const nowIso = new Date().toISOString();

        const actor = buildActorFromSession(req.dsbSession, 'ai_manager', 'Juan Orozco');
        const authActivity = {
          action: 'leader_creation_auth_updated',
          category: 'security',
          ...actor,
          actorRole: 'ai_manager',
          leaderAccountId: target.id,
          summary: `${actor.actorName} ${authorized ? 'autorizó' : 'revocó'} a "${target.displayName}" (@${target.username}) para crear nuevos Distribuidores.`,
          fromState: wasAuthorized ? 'Autorizado' : 'Bloqueado',
          toState: authorized ? 'Autorizado' : 'Bloqueado',
          targetType: 'account',
          targetId: target.id,
          targetLabel: `${target.displayName} (@${target.username})`,
          metadata: {
            authorized,
            role: target.role,
          },
        };

        if (USE_SUPABASE) {
          memoryProcessControls = nextControls;
          memorySettingsFallback.processControls = nextControls;
          saveSupabaseOverlay();
          await supabaseWriteWithOptionalColumns(
            'app_settings?id=eq.default',
            'PATCH',
            { Prefer: 'return=minimal' },
            {
              process_controls: nextControls,
              updated_at: nowIso,
            },
            [
              'gift_theme',
              'custom_box_color',
              'showcase_style',
              'randomize_gifts',
              'referral_prize_rule',
              'process_controls',
            ]
          );
          await recordActivityLog(authActivity);
          const updatedStore = await getActiveStore();
          const sanitizedState = sanitizeStateForClient(
            updatedStore,
            req.dsbSession,
            'ai_manager',
            accounts
          );
          const updatedSanitizedAccount = sanitizeAccountForClient(
            target,
            updatedStore.referrers || [],
            accounts,
            nextControls.authorizedLeaderCreatorIds,
            nextControls.authorizedCrossDistribuidorTransferIds,
            null,
            { includeAiManagerFields: true, processControls: nextControls }
          );
          return res.json({
            ok: true,
            account: updatedSanitizedAccount,
            authorizedLeaderCreatorIds: nextControls.authorizedLeaderCreatorIds,
            state: sanitizedState,
          });
        }

        store.settings = {
          ...store.settings,
          processControls: nextControls,
        };
        await recordActivityLog(authActivity, { store });
        writeStore(store);
        const sanitizedState = sanitizeStateForClient(store, req.dsbSession, 'ai_manager', accounts);
        const updatedSanitizedAccount = sanitizeAccountForClient(
          target,
          store.referrers || [],
          accounts,
          nextControls.authorizedLeaderCreatorIds,
          nextControls.authorizedCrossDistribuidorTransferIds,
          null,
          { includeAiManagerFields: true, processControls: nextControls }
        );
        return res.json({
          ok: true,
          account: updatedSanitizedAccount,
          authorizedLeaderCreatorIds: nextControls.authorizedLeaderCreatorIds,
          state: sanitizedState,
        });
      } catch (err) {
        logServerError('PATCH /api/ai-manager/accounts/:id/leader-creation-auth', err);
        return res.status(503).json({
          error: 'No se pudo actualizar la autorización para crear Propietarios.',
        });
      }
    });
  }
);

// ----------------------------------------------------------------------------
// AI Manager Authorization for Propietarios to Transfer Leads Between Distribuidores
// ----------------------------------------------------------------------------

app.patch(
  '/api/ai-manager/accounts/:id/cross-distribuidor-transfer-auth',
  requireAiManagerRole,
  async (req, res) => {
    applyNoStoreHeaders(res);
    const { id } = req.params;
    const { authorized } = req.body || {};

    if (typeof authorized !== 'boolean') {
      return res.status(400).json({
        error: 'Debes indicar "authorized" como booleano (true o false).',
      });
    }

    return withStoreMutationLock(async () => {
      try {
        const [store, accounts] = await Promise.all([getActiveStore(), fetchAllAuthAccounts()]);
        const target = accounts.find((a) => a && a.id === id) || null;
        if (!target) {
          return res.status(404).json({ error: 'Cuenta no encontrada.' });
        }
        if (target.role !== 'lider') {
          return res.status(400).json({
            error: 'Solo se puede habilitar el traspaso entre Distribuidores a cuentas con rango Propietario.',
          });
        }

        const prevControls = sanitizeProcessControls(
          store.settings?.processControls,
          DEFAULT_PROCESS_CONTROLS
        );
        const prevIds = prevControls.authorizedCrossDistribuidorTransferIds || [];
        const wasAuthorized = prevIds.includes(target.id);
        const nextIds = authorized
          ? Array.from(new Set([...prevIds, target.id]))
          : prevIds.filter((cid) => cid !== target.id);
        const nextControls = sanitizeProcessControls(
          { ...prevControls, authorizedCrossDistribuidorTransferIds: nextIds },
          prevControls
        );
        const nowIso = new Date().toISOString();

        const actor = buildActorFromSession(req.dsbSession, 'ai_manager', 'Juan Orozco');
        const authActivity = {
          action: 'leader_creation_auth_updated',
          category: 'security',
          ...actor,
          actorRole: 'ai_manager',
          leaderAccountId: target.id,
          summary: `${actor.actorName} ${authorized ? 'habilitó' : 'deshabilitó'} a "${target.displayName}" (@${target.username}) para traspasar prospectos entre Distribuidores.`,
          fromState: wasAuthorized ? 'Habilitado' : 'Bloqueado',
          toState: authorized ? 'Habilitado' : 'Bloqueado',
          targetType: 'account',
          targetId: target.id,
          targetLabel: `${target.displayName} (@${target.username})`,
          metadata: {
            authorized,
            capability: 'cross_distribuidor_transfer',
            role: target.role,
          },
        };

        if (USE_SUPABASE) {
          memoryProcessControls = nextControls;
          memorySettingsFallback.processControls = nextControls;
          saveSupabaseOverlay();
          await supabaseWriteWithOptionalColumns(
            'app_settings?id=eq.default',
            'PATCH',
            { Prefer: 'return=minimal' },
            {
              process_controls: nextControls,
              updated_at: nowIso,
            },
            [
              'gift_theme',
              'custom_box_color',
              'showcase_style',
              'randomize_gifts',
              'referral_prize_rule',
              'process_controls',
            ]
          );
          await recordActivityLog(authActivity);
          const updatedStore = await getActiveStore();
          const sanitizedState = sanitizeStateForClient(
            updatedStore,
            req.dsbSession,
            'ai_manager',
            accounts
          );
          const updatedSanitizedAccount = sanitizeAccountForClient(
            target,
            updatedStore.referrers || [],
            accounts,
            nextControls.authorizedLeaderCreatorIds,
            nextControls.authorizedCrossDistribuidorTransferIds,
            null,
            { includeAiManagerFields: true, processControls: nextControls }
          );
          return res.json({
            ok: true,
            account: updatedSanitizedAccount,
            authorizedCrossDistribuidorTransferIds:
              nextControls.authorizedCrossDistribuidorTransferIds,
            state: sanitizedState,
          });
        }

        store.settings = {
          ...store.settings,
          processControls: nextControls,
        };
        await recordActivityLog(authActivity, { store });
        writeStore(store);
        const sanitizedState = sanitizeStateForClient(store, req.dsbSession, 'ai_manager', accounts);
        const updatedSanitizedAccount = sanitizeAccountForClient(
          target,
          store.referrers || [],
          accounts,
          nextControls.authorizedLeaderCreatorIds,
          nextControls.authorizedCrossDistribuidorTransferIds,
          null,
          { includeAiManagerFields: true, processControls: nextControls }
        );
        return res.json({
          ok: true,
          account: updatedSanitizedAccount,
          authorizedCrossDistribuidorTransferIds:
            nextControls.authorizedCrossDistribuidorTransferIds,
          state: sanitizedState,
        });
      } catch (err) {
        logServerError('PATCH /api/ai-manager/accounts/:id/cross-distribuidor-transfer-auth', err);
        return res.status(503).json({
          error: 'No se pudo actualizar la autorización de traspaso entre Distribuidores.',
        });
      }
    });
  }
);

// ----------------------------------------------------------------------------
// AI Manager Role Promotion / Change (Distribuidor <-> Propietario, Zero Data Loss)
// ----------------------------------------------------------------------------

app.patch(
  '/api/ai-manager/accounts/:id/role',
  requireAiManagerRole,
  async (req, res) => {
    applyNoStoreHeaders(res);
    const { id } = req.params;
    const rawRole = typeof req.body?.role === 'string' ? req.body.role.trim().toLowerCase() : '';

    if (rawRole !== 'lider' && rawRole !== 'admin') {
      return res.status(400).json({
        error: 'El rango destino debe ser "lider" (Propietario) o "admin" (Distribuidor).',
      });
    }

    return withStoreMutationLock(async () => {
      try {
        const [store, accounts] = await Promise.all([getActiveStore(), fetchAllAuthAccounts()]);
        const target = accounts.find((a) => a && a.id === id) || null;
        if (!target) {
          return res.status(404).json({ error: 'Cuenta no encontrada.' });
        }
        if (target.role !== 'admin' && target.role !== 'lider') {
          return res.status(400).json({
            error: 'Solo las cuentas con rango Distribuidor o Propietario pueden cambiar entre estos rangos.',
          });
        }
        if (target.role === rawRole) {
          const prevControls = sanitizeProcessControls(
            store.settings?.processControls,
            DEFAULT_PROCESS_CONTROLS
          );
          const sanitizedState = sanitizeStateForClient(store, req.dsbSession, 'ai_manager', accounts);
          const sanitizedAcc = sanitizeAccountForClient(
            target,
            store.referrers || [],
            accounts,
            prevControls.authorizedLeaderCreatorIds,
            prevControls.authorizedCrossDistribuidorTransferIds,
            null,
            { includeAiManagerFields: true, processControls: prevControls }
          );
          return res.json({
            ok: true,
            account: sanitizedAcc,
            message: `${target.displayName} ya tiene el rango ${rawRole === 'lider' ? 'Propietario' : 'Distribuidor'}.`,
            state: sanitizedState,
          });
        }

        const nowIso = new Date().toISOString();
        const prevRoleLabel = target.role === 'lider' ? 'Propietario' : 'Distribuidor';
        const nextRoleLabel = rawRole === 'lider' ? 'Propietario' : 'Distribuidor';
        const isPromotion = target.role === 'admin' && rawRole === 'lider';

        // If demoting from Propietario -> Distribuidor, revoke creator auth AND cross-distribuidor transfer auth AND mark demotedFromLiderIds
        // so AdminCiprian/KevinyKaren are NEVER auto-re-promoted back to Propietario unless AI Manager promotes them.
        const prevControls = sanitizeProcessControls(
          store.settings?.processControls,
          DEFAULT_PROCESS_CONTROLS
        );
        const prevAuthIds = prevControls.authorizedLeaderCreatorIds || [];
        const prevCrossDistIds = prevControls.authorizedCrossDistribuidorTransferIds || [];
        const prevDemotedIds = prevControls.demotedFromLiderIds || [];
        const targetUserLower = String(target.username || '').trim().toLowerCase();
        const nextAuthIds =
          rawRole === 'admin' ? prevAuthIds.filter((cid) => cid !== target.id) : prevAuthIds;
        const nextCrossDistIds =
          rawRole === 'admin'
            ? prevCrossDistIds.filter((cid) => cid !== target.id)
            : prevCrossDistIds;
        const nextDemotedIds =
          rawRole === 'admin'
            ? Array.from(new Set([...prevDemotedIds, target.id, ...(targetUserLower ? [targetUserLower] : [])]))
            : prevDemotedIds.filter((v) => v !== target.id && v !== targetUserLower);

        if (rawRole === 'admin') {
          memoryDemotedFromLiderIds.add(target.id);
          if (targetUserLower) memoryDemotedFromLiderIds.add(targetUserLower);
        } else {
          memoryDemotedFromLiderIds.delete(target.id);
          if (targetUserLower) memoryDemotedFromLiderIds.delete(targetUserLower);
        }

        const controlsChanged =
          nextAuthIds.length !== prevAuthIds.length ||
          nextCrossDistIds.length !== prevCrossDistIds.length ||
          nextDemotedIds.length !== prevDemotedIds.length ||
          nextDemotedIds.some((v, idx) => prevDemotedIds[idx] !== v);

        const nextControls = sanitizeProcessControls(
          {
            ...prevControls,
            authorizedLeaderCreatorIds: nextAuthIds,
            authorizedCrossDistribuidorTransferIds: nextCrossDistIds,
            demotedFromLiderIds: nextDemotedIds,
          },
          prevControls
        );

        const actor = buildActorFromSession(req.dsbSession, 'ai_manager', 'Juan Orozco');
        const roleActivity = {
          action: 'account_updated',
          category: 'accounts',
          ...actor,
          actorRole: 'ai_manager',
          leaderAccountId: target.id,
          summary: isPromotion
            ? `${actor.actorName} promovió a "${target.displayName}" (@${target.username}) de Distribuidor a Propietario.`
            : `${actor.actorName} bajó el rango de "${target.displayName}" (@${target.username}) de Propietario a Distribuidor.`,
          fromState: prevRoleLabel,
          toState: nextRoleLabel,
          targetType: 'account',
          targetId: target.id,
          targetLabel: `${target.displayName} (@${target.username})`,
          metadata: {
            previousRole: target.role,
            nextRole: rawRole,
            promoted: isPromotion,
          },
        };

        if (USE_SUPABASE) {
          await supabaseRest(`dsb_auth?id=eq.${encodeURIComponent(target.id)}`, {
            method: 'PATCH',
            headers: { Prefer: 'return=minimal' },
            body: JSON.stringify({
              role: rawRole,
              updated_at: nowIso,
            }),
          });
          if (controlsChanged) {
            memoryProcessControls = nextControls;
            memorySettingsFallback.processControls = nextControls;
            saveSupabaseOverlay();
            await supabaseWriteWithOptionalColumns(
              'app_settings?id=eq.default',
              'PATCH',
              { Prefer: 'return=minimal' },
              {
                process_controls: nextControls,
                updated_at: nowIso,
              },
              [
                'gift_theme',
                'custom_box_color',
                'showcase_style',
                'randomize_gifts',
                'referral_prize_rule',
                'process_controls',
              ]
            );
          }
          await recordActivityLog(roleActivity);
          const [updatedStore, updatedAccounts] = await Promise.all([
            getActiveStore(),
            fetchAllAuthAccounts(),
          ]);
          const updatedTarget =
            updatedAccounts.find((a) => a && a.id === target.id) || { ...target, role: rawRole };
          const sanitizedState = sanitizeStateForClient(
            updatedStore,
            req.dsbSession,
            'ai_manager',
            updatedAccounts
          );
          const updatedSanitizedAccount = sanitizeAccountForClient(
            updatedTarget,
            updatedStore.referrers || [],
            updatedAccounts,
            nextControls.authorizedLeaderCreatorIds,
            nextControls.authorizedCrossDistribuidorTransferIds,
            null,
            { includeAiManagerFields: true, processControls: nextControls }
          );
          return res.json({
            ok: true,
            account: updatedSanitizedAccount,
            message: isPromotion
              ? `${target.displayName} promovido a Propietario correctamente.`
              : `${target.displayName} bajado a Distribuidor correctamente.`,
            state: sanitizedState,
          });
        }

        const authStore = ensureAuthStore();
        const nextUsers = getUsersList(authStore).map((u) =>
          u.id === target.id ? { ...u, role: rawRole, updatedAt: nowIso } : u
        );
        writeAuthStore({ ...authStore, demotedFromLiderIds: nextDemotedIds, users: nextUsers });

        if (controlsChanged) {
          store.settings = {
            ...store.settings,
            processControls: nextControls,
          };
        }
        await recordActivityLog(roleActivity, { store });
        writeStore(store);

        const updatedAccounts = await fetchAllAuthAccounts();
        const updatedTarget =
          updatedAccounts.find((a) => a && a.id === target.id) || { ...target, role: rawRole };
        const sanitizedState = sanitizeStateForClient(
          store,
          req.dsbSession,
          'ai_manager',
          updatedAccounts
        );
        const updatedSanitizedAccount = sanitizeAccountForClient(
          updatedTarget,
          store.referrers || [],
          updatedAccounts,
          nextControls.authorizedLeaderCreatorIds,
          nextControls.authorizedCrossDistribuidorTransferIds,
          null,
          { includeAiManagerFields: true, processControls: nextControls }
        );
        return res.json({
          ok: true,
          account: updatedSanitizedAccount,
          message: isPromotion
            ? `${target.displayName} promovido a Propietario correctamente.`
            : `${target.displayName} actualizado a Distribuidor correctamente.`,
          state: sanitizedState,
        });
      } catch (err) {
        logServerError('PATCH /api/ai-manager/accounts/:id/role', err);
        return res.status(503).json({
          error: 'No se pudo actualizar el rango de la cuenta.',
        });
      }
    });
  }
);

// ----------------------------------------------------------------------------
// AI Manager Rapid-Lead Alert Bypass Toggle (Vendedor accounts only, Zero SQL Migration)
// ----------------------------------------------------------------------------

app.patch(
  '/api/ai-manager/accounts/:id/rapid-lead-bypass',
  requireAiManagerRole,
  async (req, res) => {
    applyNoStoreHeaders(res);
    const { id } = req.params;
    const { enabled } = req.body || {};

    if (typeof enabled !== 'boolean') {
      return res.status(400).json({
        error: 'Debes indicar "enabled" como booleano (true o false).',
      });
    }

    return withStoreMutationLock(async () => {
      try {
        const [store, accounts] = await Promise.all([getActiveStore(), fetchAllAuthAccounts()]);
        const target = accounts.find((a) => a && a.id === id) || null;
        if (!target) {
          return res.status(404).json({ error: 'Cuenta no encontrada.' });
        }
        if (target.role !== 'vendedor') {
          return res.status(400).json({
            error: 'Solo se puede configurar el bypass de alertas rápidas para cuentas con rol Vendedor.',
          });
        }

        const prevControls = sanitizeProcessControls(
          store.settings?.processControls,
          DEFAULT_PROCESS_CONTROLS
        );
        const prevEnabledIds = prevControls.rapidLeadBypassAccountIds || [];
        const prevDisabledIds = prevControls.rapidLeadBypassDisabledAccountIds || [];
        const wasEnabled = isVendedorRapidLeadBypassEnabled(target, prevControls);
        const isDefaultMatch = isDefaultRapidLeadBypassVendedorAccount(target);

        let nextEnabledIds;
        let nextDisabledIds;
        if (enabled) {
          nextDisabledIds = prevDisabledIds.filter((cid) => cid !== target.id);
          nextEnabledIds = Array.from(new Set([...prevEnabledIds, target.id]));
        } else {
          nextEnabledIds = prevEnabledIds.filter((cid) => cid !== target.id);
          nextDisabledIds = isDefaultMatch
            ? Array.from(new Set([...prevDisabledIds, target.id]))
            : prevDisabledIds.filter((cid) => cid !== target.id);
        }

        const nextControls = sanitizeProcessControls(
          {
            ...prevControls,
            rapidLeadBypassAccountIds: nextEnabledIds,
            rapidLeadBypassDisabledAccountIds: nextDisabledIds,
          },
          prevControls
        );
        const nowIso = new Date().toISOString();

        const actor = buildActorFromSession(req.dsbSession, 'ai_manager', 'Juan Orozco');
        const bypassActivity = {
          action: 'rapid_lead_bypass_updated',
          category: 'security',
          ...actor,
          actorRole: 'ai_manager',
          leaderAccountId: getEffectiveAccountLeaderId(target, accounts),
          summary: `${actor.actorName} ${enabled ? 'activó' : 'desactivó'} el bypass silencioso de alertas por creación rápida de prospectos para "${target.displayName}" (@${target.username}).`,
          fromState: wasEnabled ? 'Bypass Activo' : 'Alertas Estándar',
          toState: enabled ? 'Bypass Activo' : 'Alertas Estándar',
          targetType: 'account',
          targetId: target.id,
          targetLabel: `${target.displayName} (@${target.username})`,
          metadata: {
            enabled,
            isDefaultMatch,
            role: target.role,
          },
        };

        if (USE_SUPABASE) {
          memoryProcessControls = nextControls;
          memorySettingsFallback.processControls = nextControls;
          saveSupabaseOverlay();
          await supabaseWriteWithOptionalColumns(
            'app_settings?id=eq.default',
            'PATCH',
            { Prefer: 'return=minimal' },
            {
              process_controls: nextControls,
              updated_at: nowIso,
            },
            [
              'gift_theme',
              'custom_box_color',
              'showcase_style',
              'randomize_gifts',
              'referral_prize_rule',
              'process_controls',
            ]
          );
          await recordActivityLog(bypassActivity);
          const updatedStore = await getActiveStore();
          const sanitizedState = sanitizeStateForClient(
            updatedStore,
            req.dsbSession,
            'ai_manager',
            accounts
          );
          const updatedSanitizedAccount = sanitizeAccountForClient(
            target,
            updatedStore.referrers || [],
            accounts,
            nextControls.authorizedLeaderCreatorIds,
            nextControls.authorizedCrossDistribuidorTransferIds,
            null,
            { includeAiManagerFields: true, processControls: nextControls }
          );
          return res.json({
            ok: true,
            account: updatedSanitizedAccount,
            rapidLeadBypassAccountIds: nextControls.rapidLeadBypassAccountIds,
            rapidLeadBypassDisabledAccountIds: nextControls.rapidLeadBypassDisabledAccountIds,
            state: sanitizedState,
          });
        }

        store.settings = {
          ...store.settings,
          processControls: nextControls,
        };
        await recordActivityLog(bypassActivity, { store });
        writeStore(store);
        const sanitizedState = sanitizeStateForClient(store, req.dsbSession, 'ai_manager', accounts);
        const updatedSanitizedAccount = sanitizeAccountForClient(
          target,
          store.referrers || [],
          accounts,
          nextControls.authorizedLeaderCreatorIds,
          nextControls.authorizedCrossDistribuidorTransferIds,
          null,
          { includeAiManagerFields: true, processControls: nextControls }
        );
        return res.json({
          ok: true,
          account: updatedSanitizedAccount,
          rapidLeadBypassAccountIds: nextControls.rapidLeadBypassAccountIds,
          rapidLeadBypassDisabledAccountIds: nextControls.rapidLeadBypassDisabledAccountIds,
          state: sanitizedState,
        });
      } catch (err) {
        logServerError('PATCH /api/ai-manager/accounts/:id/rapid-lead-bypass', err);
        return res.status(503).json({
          error: 'No se pudo actualizar la configuración de bypass de alertas rápidas.',
        });
      }
    });
  }
);

// ----------------------------------------------------------------------------
// AI Manager Google Calendar Integration Endpoints (Zero SQL Migration)
// ----------------------------------------------------------------------------

app.get('/api/ai-manager/google-calendar/status', requireAiManagerRole, async (_req, res) => {
  applyNoStoreHeaders(res);
  try {
    const store = await getActiveStore();
    const controls = sanitizeProcessControls(
      store.settings?.processControls,
      DEFAULT_PROCESS_CONTROLS
    );
    const config = getGoogleCalendarServiceAccountConfig();
    return res.json({
      ok: true,
      configured: config.configured,
      serviceAccountEmail: config.clientEmail,
      links: controls.googleCalendarLinks || {},
    });
  } catch (err) {
    logServerError('GET /api/ai-manager/google-calendar/status', err);
    return res.status(503).json({
      error: 'No se pudo consultar el estado de Google Calendar.',
    });
  }
});

app.patch(
  '/api/ai-manager/accounts/:id/google-calendar',
  requireAiManagerRole,
  async (req, res) => {
    applyNoStoreHeaders(res);
    const { id } = req.params;
    const body = req.body && typeof req.body === 'object' && !Array.isArray(req.body) ? req.body : {};

    return withStoreMutationLock(async () => {
      try {
        const [store, accounts] = await Promise.all([getActiveStore(), fetchAllAuthAccounts()]);
        const target = accounts.find((a) => a && a.id === id) || null;
        if (!target) {
          return res.status(404).json({ error: 'Cuenta no encontrada.' });
        }
        if (!isOrgLeaderRole(target.role)) {
          return res.status(400).json({
            error:
              'Solo se puede vincular Google Calendar a cuentas de Propietario o Distribuidor.',
          });
        }

        const rawCalendarId =
          typeof body.calendarId === 'string' ? body.calendarId.trim().slice(0, 256) : '';
        const enabled = typeof body.enabled === 'boolean' ? body.enabled : Boolean(rawCalendarId);

        if (enabled && !rawCalendarId) {
          return res.status(400).json({
            error: 'Debes ingresar el correo Gmail o ID de Google Calendar para activar la sincronización.',
          });
        }

        const parsedReminder =
          body.reminderMinutes !== undefined ? Number(body.reminderMinutes) : 30;
        const reminderMinutes =
          Number.isFinite(parsedReminder) && parsedReminder >= 5 && parsedReminder <= 1440
            ? Math.round(parsedReminder)
            : 30;
        const label =
          typeof body.label === 'string' && body.label.trim()
            ? body.label.trim().slice(0, 120)
            : target.displayName || target.username || null;

        const prevControls = sanitizeProcessControls(
          store.settings?.processControls,
          DEFAULT_PROCESS_CONTROLS
        );
        const prevLinks = { ...(prevControls.googleCalendarLinks || {}) };
        const prevLink = prevLinks[target.id] || null;
        const nowIso = new Date().toISOString();
        const actor = buildActorFromSession(req.dsbSession, 'ai_manager', 'Juan Orozco');

        let savedLink = null;
        if (rawCalendarId) {
          savedLink = sanitizeGoogleCalendarLinkRecord({
            calendarId: rawCalendarId,
            label,
            enabled,
            reminderMinutes,
            linkedAt: prevLink?.linkedAt || nowIso,
            linkedBy: actor.actorName,
            lastSyncAt: prevLink?.lastSyncAt ?? null,
            lastSyncStatus: prevLink?.lastSyncStatus ?? null,
            lastSyncError: prevLink?.lastSyncError ?? null,
          });
          prevLinks[target.id] = savedLink;
        } else {
          delete prevLinks[target.id];
        }

        const nextControls = sanitizeProcessControls(
          {
            ...prevControls,
            googleCalendarLinks: prevLinks,
          },
          prevControls
        );
        const config = getGoogleCalendarServiceAccountConfig();

        const gcalActivity = {
          action: 'google_calendar_updated',
          category: 'system',
          ...actor,
          actorRole: 'ai_manager',
          leaderAccountId: target.id,
          summary: savedLink
            ? `${actor.actorName} ${savedLink.enabled ? 'activó' : 'guardó (pausado)'} Google Calendar (${savedLink.calendarId}) para "${target.displayName}" (@${target.username}).`
            : `${actor.actorName} desvinculó Google Calendar de "${target.displayName}" (@${target.username}).`,
          fromState: prevLink?.calendarId
            ? `${prevLink.calendarId} (${prevLink.enabled ? 'Activo' : 'Pausado'})`
            : 'Sin vincular',
          toState: savedLink
            ? `${savedLink.calendarId} (${savedLink.enabled ? 'Activo' : 'Pausado'})`
            : 'Sin vincular',
          targetType: 'account',
          targetId: target.id,
          targetLabel: `${target.displayName} (@${target.username})`,
          metadata: {
            calendarId: savedLink?.calendarId ?? null,
            enabled: Boolean(savedLink?.enabled),
            reminderMinutes: savedLink?.reminderMinutes ?? null,
          },
        };

        if (USE_SUPABASE) {
          memoryProcessControls = nextControls;
          memorySettingsFallback.processControls = nextControls;
          saveSupabaseOverlay();
          await supabaseWriteWithOptionalColumns(
            'app_settings?id=eq.default',
            'PATCH',
            { Prefer: 'return=minimal' },
            {
              process_controls: nextControls,
              updated_at: nowIso,
            },
            [
              'gift_theme',
              'custom_box_color',
              'showcase_style',
              'randomize_gifts',
              'referral_prize_rule',
              'process_controls',
            ]
          );
          await recordActivityLog(gcalActivity);
          const updatedStore = await getActiveStore();
          return res.json({
            ok: true,
            accountId: target.id,
            link: savedLink,
            configured: config.configured,
            serviceAccountEmail: config.clientEmail,
            state: sanitizeStateForClient(updatedStore, req.dsbSession, 'ai_manager', accounts),
          });
        }

        store.settings = {
          ...store.settings,
          processControls: nextControls,
        };
        await recordActivityLog(gcalActivity, { store });
        writeStore(store);

        return res.json({
          ok: true,
          accountId: target.id,
          link: savedLink,
          configured: config.configured,
          serviceAccountEmail: config.clientEmail,
          state: sanitizeStateForClient(store, req.dsbSession, 'ai_manager', accounts),
        });
      } catch (err) {
        logServerError('PATCH /api/ai-manager/accounts/:id/google-calendar', err);
        return res.status(503).json({
          error: 'No se pudo guardar la vinculación de Google Calendar.',
        });
      }
    });
  }
);

app.post(
  '/api/ai-manager/accounts/:id/google-calendar/sync',
  requireAiManagerRole,
  async (req, res) => {
    applyNoStoreHeaders(res);
    const { id } = req.params;
    const sendTestEvent = req.body?.sendTestEvent === true;

    return withStoreMutationLock(async () => {
      try {
        const [store, accounts] = await Promise.all([getActiveStore(), fetchAllAuthAccounts()]);
        const target = accounts.find((a) => a && a.id === id) || null;
        if (!target) {
          return res.status(404).json({ error: 'Cuenta no encontrada.' });
        }
        if (!isOrgLeaderRole(target.role)) {
          return res.status(400).json({
            error:
              'Solo se puede sincronizar Google Calendar para cuentas de Propietario o Distribuidor.',
          });
        }

        const config = getGoogleCalendarServiceAccountConfig();
        if (!config.configured) {
          return res.json({
            ok: false,
            configured: false,
            serviceAccountEmail: null,
            error:
              'Faltan las credenciales de Google Service Account en el servidor (GOOGLE_SERVICE_ACCOUNT_JSON).',
          });
        }

        const controls = sanitizeProcessControls(
          store.settings?.processControls,
          DEFAULT_PROCESS_CONTROLS
        );
        const link = controls.googleCalendarLinks?.[target.id] || null;
        if (!link || !link.calendarId) {
          return res.status(400).json({
            error: 'Primero guarda el correo de Google Calendar para esta cuenta.',
          });
        }

        const nowIso = new Date().toISOString();
        let syncedCount = 0;
        let failedCount = 0;
        let lastError = null;
        const touchedLeads = [];

        if (sendTestEvent) {
          try {
            await sendGoogleCalendarTestEvent(link, target, config);
            syncedCount = 1;
            updateStoreGoogleCalendarLinkStatus(store, target.id, {
              lastSyncAt: nowIso,
              lastSyncStatus: 'ok',
              lastSyncError: null,
            });
          } catch (err) {
            failedCount = 1;
            lastError = String(err?.message || err || 'Error al enviar cita de prueba').slice(0, 300);
            updateStoreGoogleCalendarLinkStatus(store, target.id, {
              lastSyncAt: nowIso,
              lastSyncStatus: 'error',
              lastSyncError: lastError,
            });
          }
        } else {
          const linksMap = controls.googleCalendarLinks || {};
          const eligibleLeaderIds = new Set([target.id]);
          if (target.role === 'lider') {
            for (const acc of accounts) {
              if (
                acc &&
                acc.role === 'admin' &&
                acc.leaderAccountId === target.id &&
                !linksMap[acc.id]?.calendarId
              ) {
                eligibleLeaderIds.add(acc.id);
              }
            }
          }

          const leadsList = Array.isArray(store.leads) ? store.leads : [];
          for (let i = 0; i < leadsList.length; i += 1) {
            const lead = normalizeLeadRecord(leadsList[i]);
            if (lead.callOutcome !== 'scheduled' || !isValidAppointmentDate(lead.appointmentDate)) {
              continue;
            }
            const effLeader = getEffectiveLeadLeaderId(lead, accounts, store.referrers || []);
            if (!effLeader || !eligibleLeaderIds.has(effLeader)) continue;

            // Force sync even if link.enabled is false during manual sync button? Use enabled check or allow manual sync with saved calendarId:
            const result = await syncLeadAppointmentToGoogleCalendar(lead, store, accounts, {
              overrideLeaderId: target.id,
              allowDisabled: true,
            });
            if (result.ok) {
              syncedCount += 1;
              leadsList[i] = lead;
              touchedLeads.push(lead);
            } else if (!result.skipped) {
              failedCount += 1;
              lastError = result.error || 'Error de sincronización';
            }
          }

          updateStoreGoogleCalendarLinkStatus(store, target.id, {
            lastSyncAt: nowIso,
            lastSyncStatus: failedCount > 0 && syncedCount === 0 ? 'error' : 'ok',
            lastSyncError: lastError,
          });
        }

        const updatedControls = sanitizeProcessControls(
          store.settings?.processControls,
          DEFAULT_PROCESS_CONTROLS
        );
        const updatedLink = updatedControls.googleCalendarLinks?.[target.id] || link;

        if (USE_SUPABASE) {
          memoryProcessControls = updatedControls;
          memorySettingsFallback.processControls = updatedControls;
          saveSupabaseOverlay();
          for (const touched of touchedLeads) {
            await supabaseWriteWithOptionalColumns(
              `leads?id=eq.${encodeURIComponent(touched.id)}`,
              'PATCH',
              { Prefer: 'return=minimal' },
              { qualification: touched.qualification ?? null },
              []
            ).catch(() => {});
          }
          await supabaseWriteWithOptionalColumns(
            'app_settings?id=eq.default',
            'PATCH',
            { Prefer: 'return=minimal' },
            {
              process_controls: updatedControls,
              updated_at: nowIso,
            },
            [
              'gift_theme',
              'custom_box_color',
              'showcase_style',
              'randomize_gifts',
              'referral_prize_rule',
              'process_controls',
            ]
          ).catch(() => {});
          const updatedStore = await getActiveStore();
          return res.json({
            ok: failedCount === 0 || syncedCount > 0,
            configured: true,
            serviceAccountEmail: config.clientEmail,
            syncedCount,
            failedCount,
            lastError,
            link: updatedLink,
            state: sanitizeStateForClient(updatedStore, req.dsbSession, 'ai_manager', accounts),
          });
        }

        writeStore(store);
        return res.json({
          ok: failedCount === 0 || syncedCount > 0,
          configured: true,
          serviceAccountEmail: config.clientEmail,
          syncedCount,
          failedCount,
          lastError,
          link: updatedLink,
          state: sanitizeStateForClient(store, req.dsbSession, 'ai_manager', accounts),
        });
      } catch (err) {
        logServerError('POST /api/ai-manager/accounts/:id/google-calendar/sync', err);
        return res.status(503).json({
          error: 'No se pudo sincronizar Google Calendar.',
        });
      }
    });
  }
);

if (!IS_VERCEL && fs.existsSync(path.join(DIST_DIR, 'index.html'))) {
  app.use(express.static(DIST_DIR));
  app.get('*', (_req, res) => {
    res.sendFile(path.join(DIST_DIR, 'index.html'));
  });
}

if (!IS_VERCEL && !IS_TESTING) {
  const PORT = process.env.PORT || 3001;
  app.listen(PORT, () => {
    console.log(`Metricas Ciprian API listening on http://localhost:${PORT} (storage: ${USE_SUPABASE ? 'supabase' : 'local'})`);
  });
}

export {
  DEFAULT_GIFTS,
  EXTENDED_GIFTS_V1,
  DEFAULT_GIFT_PROBABILITY,
  DEFAULT_REFERRAL_PRIZE_RULE,
  DEFAULT_PROCESS_CONTROLS,
  computeExtendedGiftsSeed,
  ensureExtendedGiftsSeededSupabase,
  isElevatedAdminRole,
  isLiderOrAbove,
  isPureLiderRole,
  isOrgLeaderRole,
  getRoleDisplayLabelEs,
  normalizeAccountRecord,
  sanitizeProcessControls,
  sanitizeGiftProbability,
  normalizeGiftRecord,
  normalizeLeadRecord,
  isLeadInNullState,
  formatCallOutcomeLabel,
  getBogotaTodayYmd,
  getAppointmentLifecycleStatus,
  isAppointmentExpiredForVendedor,
  normalizeReferralCode,
  normalizePhoneKey,
  maskPhone,
  maskIp,
  detectSuspiciousPhonePattern,
  normalizeSecurityAlertRecord,
  mapSecurityAlertRow,
  normalizeActivityLogRecord,
  mapActivityLogRow,
  recordActivityLog,
  getActiveActivityLogs,
  isAiManagerHiddenLog,
  filterActivityLogsForRole,
  isAiManagerHiddenSecurityAlert,
  isDefaultRapidLeadBypassVendedorAccount,
  isVendedorRapidLeadBypassEnabled,
  resolveRapidLeadBypassVendedor,
  isRapidLeadBypassHiddenAlert,
  filterSecurityAlertsForRole,
  resetFraudTrackers,
  stripDangerousKeys,
  sanitizeAvatarUrl,
  sanitizeGiftImageUrl,
  sanitizeSelectedGifts,
  sanitizeQualification,
  sanitizePriorityLevel,
  sanitizeTelemarketingRating,
  sanitizeCaptureChannel,
  sanitizeGoogleCalendarLinks,
  VALID_ACCENT_ROLES,
  normalizeAiManagerAccentColor,
  validateRoleAccentColorsUpdate,
  sanitizeProcessControlsForRole,
  getColombiaDateKey,
  buildSystemBackupSnapshot,
  ensureDailyBackupIfNeeded,
  resetBackupRuntimeCache,
  getTelemarketingScopedOrgIds,
  getGoogleCalendarServiceAccountConfig,
  resetGoogleCalendarTokenCache,
  buildGoogleCalendarEventPayload,
  syncLeadAppointmentToGoogleCalendar,
  isValidQrTargetUrl,
  signToken,
  verifyToken,
  buildLookupIndex,
  sanitizeEmojiInput,
  sanitizeReferralPrizeRule,
  normalizeReferrerRecord,
  normalizeVisitEvent,
  leadBelongsToVendedor,
  verifyAnyAdminPassword,
  resolveDefaultLegacyLeaderId,
  getEffectiveAccountLeaderId,
  getEffectiveLeadLeaderId,
  getEffectiveReferrerLeaderId,
  getAuthorizedCrossDistribuidorTransferIds,
  getPropietarioEligibleDistribuidorIds,
  getPropietarioEmbajadorQrEligibleOrgIds,
  filterVisibleAccountsForAdmin,
  normalizeEventRecord,
  enforceRefParamOnUrl,
  pickWeightedGift,
  isMissingColumnError,
  supabaseWriteWithOptionalColumns,
  encodeAccountLegacyMeta,
  decodeAccountLegacyMeta,
  encryptVaultPassword,
  decryptVaultPassword,
  hashSecret,
  mapAuthAccountRow,
  persistNewAuthAccount,
  persistUpdatedAuthAccount,
  persistDeletedAuthAccount,
  mapGiftRow,
  mapLeadRow,
  mapQrRow,
  mapReferrerRow,
  mapVisitRow,
  memoryGiftProbabilities,
  memoryLeadPromoStates,
  memoryLeadWorkflowStates,
  memoryAccountMeta,
  memoryAccountDbIds,
  memoryReferrerAccountIds,
  memoryReferrerMeta,
  memoryQrAccountIds,
};

export default app;
