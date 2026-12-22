import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertTriangle,
  ArrowRightLeft,
  BadgeCheck,
  Briefcase,
  Calendar,
  CalendarCheck2,
  CalendarClock,
  Check,
  CheckCircle2,
  CheckSquare,
  ChefHat,
  ChevronDown,
  Clock,
  CreditCard,
  Crown,
  Download,
  Droplets,
  Edit3,
  Eye,
  EyeOff,
  Flag,
  Flame,
  Hash,
  KeyRound,
  LayoutList,
  List,
  Lock,
  MapPin,
  MessageCircle,
  MoonStar,
  Package,
  PauseCircle,
  Phone,
  PhoneCall,
  Plus,
  QrCode,
  RotateCcw,
  Search,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Square,
  Star,
  StickyNote,
  Sun,
  Sunrise,
  Ticket,
  Trash2,
  UserX,
  X,
} from 'lucide-react';
import type {
  AppState,
  CallOutcome,
  EventItem,
  GiftItem,
  HouseholdRoleOption,
  HouseholdWorkStatus,
  Lead,
  LeadCategory,
  LeadQualification,
  LeadSourceType,
  ReferralPartner,
  SelectedGiftSummary,
  TelemarketingRating,
  TimeSlot,
  UserAccount,
  UserRole,
  WaterSourceOption,
} from '../../types/app';
import {
  aiManagerResetLead,
  editLeadDetails,
  reassignLead,
  type EditLeadDetailsPayload,
  type ReassignLeadPayload,
  type UpdateLeadPayload,
} from '../../services/storeClient';
import {
  TIME_SLOT_OPTIONS,
  formatAppointmentDate,
  formatAppointmentTime,
  formatHouseholdRole,
  formatTimeSlot,
} from '../../shared/qualificationCatalog';
import { GiftIllustration } from '../gifts/GiftIllustration';
import { AmbassadorAvatar } from '../shared/AmbassadorAvatar';
import {
  ROYAL_PRESTIGE_PRODUCTS,
  RoyalProductIcon,
  resolveRoyalProductKey,
} from '../shared/RoyalProductIcon';
import {
  AmbassadorEmblemIcon,
  EventTentIcon,
  FireVipIcon,
  SeedlingPotentialIcon,
  SparkleStarIcon,
} from '../shared/RoyalUiIcons';
import type { KpiFilterKey } from './KpiGrid';
import { CustomAppointmentCalendar } from './CustomAppointmentCalendar';
import { DsbDatePicker } from './DsbDatePicker';
import { DsbSelect, type DsbSelectOption } from './DsbSelect';
import { EventsManagerModal } from './EventsManagerModal';
import {
  AssignedGiftsChipList,
  GiftLightboxModal,
  InteractiveGiftShowcasePicker,
  formatLeadGiftNames,
  resolveLeadDisplayGifts,
} from './InteractiveGiftShowcasePicker';
import { LocationNavMenu } from './LocationNavMenu';
import { ProspectQualificationBadges } from './ProspectQualificationBadges';
import { SmartAddressInput } from './SmartAddressInput';
import {
  getAppointmentLifecycleStatus,
  getAppointmentStatusMeta,
  getLeadNotInterestedReason,
  getTodayYmd,
  isAppointmentExpiredForVendedor,
} from './appointmentStatus';
import { getEffectiveRoleTheme } from './roleTheme';

function normalizeCode(value?: string | null): string {
  return (value || '').trim().toUpperCase();
}

const CSV_FORMULA_PREFIX_RE = /^[\s\uFEFF]*[=+\-@\t\r]/;

/**
 * Neutralizes CSV formula injection (Excel / Google Sheets / LibreOffice)
 * by prefixing cells starting with =, +, -, @, \t, or \r (after optional leading whitespace)
 * with a single quote prior to RFC-4180 quoting.
 */
function sanitizeCsvCell(value: unknown): string {
  if (value === null || value === undefined) return '""';
  const raw = String(value);
  const neutralized = CSV_FORMULA_PREFIX_RE.test(raw) ? `'${raw}` : raw;
  return `"${neutralized.replace(/"/g, '""')}"`;
}

function buildLeadContactLinks(
  lead: Lead,
  catalogGifts: GiftItem[] = []
): { cleanTel: string; whatsappUrl?: string } {
  const cleanTel = (lead.phone || '').replace(/[^\d+]/g, '');
  const giftLabel = formatLeadGiftNames(lead, catalogGifts) || lead.giftName || 'regalo especial';
  const whatsappUrl = cleanTel
    ? `https://wa.me/${cleanTel.replace(/^\+/, '')}?text=${encodeURIComponent(
        `Hola ${lead.name}, te saludo de Royal Prestige / Show de Cocina respecto a tu obsequio "${giftLabel}" (Número de orden ${lead.claimCode}).`
      )}`
    : undefined;
  return { cleanTel, whatsappUrl };
}

export type LeadUpdatePayload = UpdateLeadPayload;

type LeadWithPromo = Lead & {
  promoCodeInvalidated?: boolean;
  promoCodeInvalidatedAt?: string | null;
};

export interface ManualLeadCreatePayload {
  name: string;
  phone: string;
  address: string;
  giftId: string;
  selectedGiftIds?: string[];
  selectedGifts?: SelectedGiftSummary[];
  referrerId?: string | null;
  referralCode?: string | null;
  leaderAccountId?: string | null;
  leadSourceType?: LeadSourceType;
  eventId?: string | null;
  eventName?: string | null;
  qualification?: Partial<LeadQualification> | null;
  notes?: string;
  scheduleNow?: boolean;
  appointmentDate?: string | null;
  appointmentSlot?: TimeSlot | null;
  appointmentTime?: string | null;
}

const WHO_COOKS_PILL_OPTIONS: ReadonlyArray<{ value: HouseholdRoleOption; label: string }> = [
  { value: 'usted', label: 'Usted' },
  { value: 'pareja', label: 'Su esposo/a' },
  { value: 'ambos', label: 'Ambos' },
];

const HOUSEHOLD_WORK_PILL_OPTIONS: ReadonlyArray<{ value: HouseholdWorkStatus; label: string }> = [
  { value: 'ambos', label: 'Trabajan los dos' },
  { value: 'uno_solo', label: 'Trabaja uno solo' },
];

const WATER_SOURCE_PILL_OPTIONS: ReadonlyArray<{ value: WaterSourceOption; label: string }> = [
  { value: 'compran', label: 'Compran agua' },
  { value: 'llave', label: 'De la llave / grifo / sink / plumilla' },
];

const TELEMARKETING_RATING_CSV_LABELS: Record<TelemarketingRating, string> = {
  1: '1/5 · Muy frío',
  2: '2/5 · Tibio',
  3: '3/5 · Buen potencial',
  4: '4/5 · Muy calificado',
  5: '5/5 · Caliente / VIP',
};

function formatWhoCooksCsv(val?: string | null): string {
  if (!val) return '';
  const clean = String(val).trim().toLowerCase();
  if (clean === 'usted') return 'Usted';
  if (clean === 'pareja') return 'Su esposo/a';
  if (clean === 'ambos') return 'Ambos';
  return formatHouseholdRole(val);
}

function formatHouseholdWorkCsv(val?: string | null): string {
  if (!val) return '';
  const clean = String(val).trim().toLowerCase();
  if (clean === 'ambos') return 'Trabajan los dos';
  if (clean === 'uno_solo') return 'Trabaja uno solo';
  return '';
}

function formatWaterSourceCsv(val?: string | null): string {
  if (!val) return '';
  const clean = String(val).trim().toLowerCase();
  if (clean === 'compran') return 'Compran agua';
  if (clean === 'llave') return 'Llave / grifo / sink / plumilla';
  return '';
}

interface ProspectsManagerProps {
  leads: Lead[];
  gifts: GiftItem[];
  events?: EventItem[];
  allEvents?: EventItem[];
  referrers?: ReferralPartner[];
  allReferrers?: ReferralPartner[];
  accounts?: UserAccount[];
  allAccounts?: UserAccount[];
  selectedLeaderFilter?: string;
  userRole?: UserRole;
  customAccentColor?: string | null;
  canTransferCrossDistribuidores?: boolean;
  currentUser?: {
    userId?: string;
    displayName?: string;
    username?: string;
    tag?: string;
  } | null;
  hideOriginFilter?: boolean;
  defaultTicketAmount: number;
  activeFilter: KpiFilterKey;
  onFilterChange: (filter: KpiFilterKey) => void;
  appointmentDateFilter?: string | null;
  appointmentDatesFilter?: string[];
  onClearAppointmentDateFilter?: () => void;
  onUpdateLead: (id: string, updates: LeadUpdatePayload) => Promise<void>;
  onCreateManualLead?: (payload: ManualLeadCreatePayload) => Promise<void>;
  onCreateEvent?: (payload: {
    name: string;
    eventDate?: string | null;
    location?: string | null;
    description?: string | null;
    leaderAccountId?: string | null;
  }) => Promise<EventItem | null>;
  onUpdateEvent?: (
    id: string,
    updates: {
      name?: string;
      eventDate?: string | null;
      location?: string | null;
      active?: boolean;
    }
  ) => Promise<EventItem | null>;
  onDeleteEvent?: (id: string) => Promise<void>;
  onDeleteLead?: (id: string, adminPassword?: string) => Promise<void>;
  onStateChange?: (next: AppState) => void;
  onBusyChange?: (busy: boolean) => void;
  telemarketingQueueCount?: number;
  telemarketingPendingCount?: number;
  telemarketingReposoCount?: number;
}

function getLeaderRankTag(role: UserRole): string {
  return role === 'lider' ? 'Propietario' : 'Distribuidor';
}

const CATEGORY_RANK: Record<LeadCategory, number> = {
  none: 0,
  cita: 1,
  demo: 2,
  orden: 3,
  ambas: 4,
};

function leadHasDemo(lead: Lead): boolean {
  return Boolean(lead.hasDemo) || lead.category === 'demo' || lead.category === 'ambas';
}

function leadHasOrder(lead: Lead): boolean {
  return Boolean(lead.hasOrder) || lead.category === 'orden' || lead.category === 'ambas';
}

function isLeadInNullState(lead: Lead): boolean {
  return (
    (!lead.callOutcome || lead.callOutcome === 'pending') &&
    (!lead.category || lead.category === 'none') &&
    !lead.hasDemo &&
    !lead.hasOrder &&
    !lead.appointmentDate
  );
}

function getLeadStageLabel(lead: Lead): string {
  const hasDemo = leadHasDemo(lead);
  const hasOrder = leadHasOrder(lead);
  if (hasDemo && hasOrder) return 'Demo + Orden';
  if (hasOrder) return 'Orden';
  if (hasDemo) return 'Demo';
  return getAppointmentStatusMeta(getAppointmentLifecycleStatus(lead)).label;
}

function resolveCanonicalGoldenArticles(q?: LeadQualification | null): string[] {
  if (!q) return [];
  const rawList: string[] = [];
  if (Array.isArray(q.goldenTicketArticles) && q.goldenTicketArticles.length > 0) {
    for (const item of q.goldenTicketArticles) {
      if (typeof item === 'string' && item.trim()) rawList.push(item.trim());
    }
  } else if (typeof q.goldenTicketArticle === 'string' && q.goldenTicketArticle.trim()) {
    for (const part of q.goldenTicketArticle.split(/\s*\+\s*/)) {
      if (part.trim()) rawList.push(part.trim());
    }
  }
  const canonical: string[] = [];
  for (const item of rawList) {
    const key = resolveRoyalProductKey(item);
    const product = key ? ROYAL_PRESTIGE_PRODUCTS.find((p) => p.key === key) : null;
    const resolvedVal = product ? product.value : item;
    if (!canonical.includes(resolvedVal)) {
      canonical.push(resolvedVal);
    }
    if (canonical.length >= 2) break;
  }
  return canonical;
}

function isLeadReadyForVendedor(lead: Lead): boolean {
  if (lead.callOutcome === 'not_interested') return false;
  return (
    (lead.callOutcome ?? (lead.called ? 'scheduled' : 'pending')) === 'scheduled' ||
    lead.category !== 'none'
  );
}

function getLeadReposoReason(lead: Lead): string {
  const fromLead = (lead.reposoReason || lead.qualification?.reposoReason || '').trim();
  if (fromLead) return fromLead;
  const history =
    Array.isArray(lead.reposoHistory) && lead.reposoHistory.length > 0
      ? lead.reposoHistory
      : Array.isArray(lead.qualification?.reposoHistory)
        ? lead.qualification.reposoHistory
        : [];
  const lastEntry = history.length > 0 ? history[history.length - 1] : null;
  return (lastEntry?.reason || '').trim();
}

function isPromoCodeInvalidated(lead: Lead): boolean {
  const extended = lead as LeadWithPromo;
  if (typeof extended.promoCodeInvalidated === 'boolean') {
    return extended.promoCodeInvalidated;
  }
  return lead.category !== 'none';
}

function isClientLead(lead: Lead): boolean | null {
  if (!lead.qualification) return null;
  if (typeof lead.qualification.isClient === 'boolean') {
    return lead.qualification.isClient;
  }
  const profile = (lead.qualification.creditProfile || '').toLowerCase();
  if (profile.includes('no es cliente') || profile.includes('no conoc')) return false;
  if (profile.includes('es cliente')) return true;
  return null;
}

function TimeSlotSmallIcon({ slot }: { slot: TimeSlot }) {
  if (slot === 'manana') return <Sunrise className="h-3 w-3 shrink-0" />;
  if (slot === 'tarde') return <Sun className="h-3 w-3 shrink-0" />;
  return <MoonStar className="h-3 w-3 shrink-0" />;
}

const NOT_INTERESTED_QUICK_CHIPS = [
  'No le interesa por ahora',
  'Pidió no ser contactado',
  'Ya tiene sistema similar',
  'No desea demostración',
] as const;

const ADMIN_FILTER_PILLS: Array<{ key: KpiFilterKey; label: string }> = [
  { key: 'all', label: 'Todos' },
  { key: 'priority_1', label: 'Prioridad 1' },
  { key: 'priority_2', label: 'Prioridad 2' },
  { key: 'pending', label: 'Sin agendar' },
  { key: 'scheduled', label: 'Agendada' },
  { key: 'today_cita', label: 'Cita del día' },
  { key: 'expired_cita', label: 'Cita caducada' },
  { key: 'reposo', label: 'En Reposo' },
  { key: 'not_interested', label: 'No interesados' },
  { key: 'cita', label: 'Citas' },
  { key: 'demo', label: 'Demos' },
  { key: 'orden', label: 'Órdenes' },
  { key: 'ambas', label: 'Demo + Orden' },
  { key: 'pending_verify', label: 'Por verificar' },
  { key: 'client', label: 'Es cliente' },
  { key: 'non_client', label: 'No es cliente' },
  { key: 'called', label: 'Ya llamados' },
];

const VENDEDOR_FILTER_PILLS: Array<{ key: KpiFilterKey; label: string }> = [
  { key: 'all', label: 'Todos' },
  { key: 'priority_1', label: 'Prioridad 1' },
  { key: 'priority_2', label: 'Prioridad 2' },
  { key: 'pending', label: 'Sin agendar' },
  { key: 'scheduled', label: 'Agendada' },
  { key: 'today_cita', label: 'Cita del día' },
  { key: 'expired_cita', label: 'Cita caducada' },
  { key: 'reposo', label: 'En Reposo' },
  { key: 'demo', label: 'Demo' },
  { key: 'orden', label: 'Orden' },
  { key: 'ambas', label: 'Demo + Orden' },
  { key: 'pending_verify', label: 'Pend. verificación' },
];

function formatRelativeOrDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat('es-ES', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export const ProspectsManager: React.FC<ProspectsManagerProps> = ({
  leads,
  gifts,
  events = [],
  allEvents,
  referrers = [],
  allReferrers,
  accounts = [],
  allAccounts,
  selectedLeaderFilter = 'all',
  userRole = 'admin',
  customAccentColor = null,
  canTransferCrossDistribuidores = false,
  currentUser = null,
  hideOriginFilter = false,
  defaultTicketAmount,
  activeFilter,
  onFilterChange,
  appointmentDateFilter = null,
  appointmentDatesFilter,
  onClearAppointmentDateFilter,
  onUpdateLead,
  onCreateManualLead,
  onCreateEvent,
  onUpdateEvent,
  onDeleteEvent,
  onDeleteLead,
  onStateChange,
  onBusyChange,
  telemarketingQueueCount = 0,
  telemarketingPendingCount = 0,
  telemarketingReposoCount = 0,
}) => {
  const isAiManager = userRole === 'ai_manager';
  const isLiderRank = userRole === 'lider';
  const isDistribuidor = userRole === 'admin';
  const isLeader = isDistribuidor || isLiderRank || isAiManager;
  const isVendedor = userRole === 'vendedor';
  const canReassignProspect = isAiManager || isLiderRank;
  const canSelectTargetOrgInReassign =
    isAiManager || (isLiderRank && Boolean(canTransferCrossDistribuidores));
  const canEditLead = (lead: Lead): boolean => {
    if (isAiManager) return true;
    if (!isLeader) return false;
    return isLeadInNullState(lead);
  };
  const roleTheme = getEffectiveRoleTheme(userRole, customAccentColor);
  const authRankLabel = isLiderRank
    ? 'Propietario'
    : isDistribuidor
      ? 'Distribuidor'
      : 'Propietario o Distribuidor';

  const [viewMode, setViewMode] = useState<'compact' | 'detailed'>('compact');
  const [expandedCompactIds, setExpandedCompactIds] = useState<Record<string, boolean>>({});
  const getDefaultVisibleLimit = () =>
    typeof window !== 'undefined' && window.innerWidth < 768 ? 20 : 30;
  const [visibleLimit, setVisibleLimit] = useState<number>(getDefaultVisibleLimit);

  const [search, setSearch] = useState('');
  const [originFilter, setOriginFilter] = useState<string>('all');
  const [lockedHintId, setLockedHintId] = useState<string | null>(null);
  const [updatingStatusLeadId, setUpdatingStatusLeadId] = useState<string | null>(null);
  const [verifyingLeadId, setVerifyingLeadId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [successToast, setSuccessToast] = useState<string | null>(null);
  const [expandedNotesId, setExpandedNotesId] = useState<string | null>(null);
  const [notesDraft, setNotesDraft] = useState<Record<string, string>>({});
  const [amountDraft, setAmountDraft] = useState<Record<string, string>>({});
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingLeadId, setDeletingLeadId] = useState<string | null>(null);

  const modalAccountsPool = allAccounts ?? accounts;
  const modalReferrersPool = allReferrers ?? referrers;
  const modalEventsPool = allEvents ?? events;

  const allLeaderAccounts = useMemo(
    () =>
      modalAccountsPool
        .filter((a) => a.role === 'lider' || a.role === 'admin')
        .sort((a, b) => {
          if (a.role !== b.role) return a.role === 'lider' ? -1 : 1;
          return (a.displayName || a.username).localeCompare(b.displayName || b.username, 'es');
        }),
    [modalAccountsPool]
  );

  const activeLeaders = useMemo(
    () => allLeaderAccounts.filter((a) => a.active),
    [allLeaderAccounts]
  );

  const defaultLegacyLeaderId = useMemo(() => {
    const byUsername = activeLeaders.find(
      (l) => l.username.trim().toLowerCase() === 'kevinykaren'
    );
    if (byUsername) return byUsername.id;
    const byDisplay = activeLeaders.find((l) =>
      (l.displayName || '').trim().toLowerCase().replace(/\s+/g, '').includes('kevinykaren')
    );
    if (byDisplay) return byDisplay.id;
    return activeLeaders[0]?.id || '';
  }, [activeLeaders]);

  const defaultManualLeaderId = useMemo(() => {
    if (!isAiManager) return '';
    if (
      selectedLeaderFilter &&
      selectedLeaderFilter !== 'all' &&
      activeLeaders.some((l) => l.id === selectedLeaderFilter)
    ) {
      return selectedLeaderFilter;
    }
    return defaultLegacyLeaderId || activeLeaders[0]?.id || '';
  }, [isAiManager, selectedLeaderFilter, activeLeaders, defaultLegacyLeaderId]);

  // Manual Lead Modal (Propietario, AI Manager & Vendedor)
  const [manualOpen, setManualOpen] = useState(false);
  const [eventsManagerOpen, setEventsManagerOpen] = useState(false);
  const [manualLeaderId, setManualLeaderId] = useState(defaultManualLeaderId);
  const [manualVendedorId, setManualVendedorId] = useState('');
  const [manualEmbajadorId, setManualEmbajadorId] = useState('');
  const [manualSourceType, setManualSourceType] = useState<LeadSourceType>('general');
  const [manualEventId, setManualEventId] = useState('');
  const [manualName, setManualName] = useState('');
  const [manualPhone, setManualPhone] = useState('');
  const [manualAddress, setManualAddress] = useState('');
  const [manualAddressCoords, setManualAddressCoords] = useState<{ lat: number; lng: number } | null>(null);
  // Optional Qualification fields
  const [manualWhoCooks, setManualWhoCooks] = useState<HouseholdRoleOption | null>(null);
  const [manualHouseholdWorkStatus, setManualHouseholdWorkStatus] =
    useState<HouseholdWorkStatus | null>(null);
  const [manualWaterSource, setManualWaterSource] = useState<WaterSourceOption | null>(null);
  const [manualPreferredSlot, setManualPreferredSlot] = useState<TimeSlot | null>(null);
  const [manualUsesGoldenTicket, setManualUsesGoldenTicket] = useState<boolean | null>(null);
  const [manualGoldenArticles, setManualGoldenArticles] = useState<string[]>([]);
  const [manualGoldenMaxHint, setManualGoldenMaxHint] = useState(false);
  const [manualUsCredit, setManualUsCredit] = useState<'yes' | 'building' | 'no' | null>(null);
  const [manualUsCreditScore, setManualUsCreditScore] = useState('');
  const [manualRating, setManualRating] = useState<TelemarketingRating | null>(null);
  const [manualNotes, setManualNotes] = useState('');
  const [manualScheduleNow, setManualScheduleNow] = useState(false);
  const [manualApptDate, setManualApptDate] = useState<string | null>(null);
  const [manualApptSlot, setManualApptSlot] = useState<TimeSlot | null>(null);
  const [manualApptTime, setManualApptTime] = useState<string | null>(null);
  const [manualSubmitting, setManualSubmitting] = useState(false);
  const [manualError, setManualError] = useState<string | null>(null);

  // Mandatory Agendar / Reprogramar Cita Modal (Propietario & AI Manager)
  const [citaModalLead, setCitaModalLead] = useState<Lead | null>(null);
  // Password-verified Delete Prospect Modal (Propietario only; AI Manager deletes directly without password)
  const [deleteModalLead, setDeleteModalLead] = useState<Lead | null>(null);
  const [deleteModalPassword, setDeleteModalPassword] = useState('');
  const [showDeleteModalPassword, setShowDeleteModalPassword] = useState(false);
  const [deleteModalError, setDeleteModalError] = useState<string | null>(null);
  const [citaModalDate, setCitaModalDate] = useState<string | null>(null);
  const [citaModalSlot, setCitaModalSlot] = useState<TimeSlot | null>(null);
  const [citaModalTime, setCitaModalTime] = useState<string | null>(null);
  const [citaModalSaving, setCitaModalSaving] = useState(false);
  const [citaModalError, setCitaModalError] = useState<string | null>(null);

  const selectedManualLeader = useMemo(
    () => activeLeaders.find((l) => l.id === manualLeaderId) || null,
    [activeLeaders, manualLeaderId]
  );

  const modalActiveEvents = useMemo(() => {
    if (isAiManager && manualLeaderId) {
      return modalEventsPool.filter(
        (ev) => ev.active && (ev.leaderAccountId || defaultLegacyLeaderId) === manualLeaderId
      );
    }
    return modalEventsPool.filter((ev) => ev.active);
  }, [modalEventsPool, isAiManager, manualLeaderId, defaultLegacyLeaderId]);

  // Inline "+ Crear nuevo evento" sub-form (Propietario & AI Manager ONLY)
  const [createEventOpen, setCreateEventOpen] = useState(false);
  const [newEventName, setNewEventName] = useState('');
  const [newEventDate, setNewEventDate] = useState('');
  const [newEventLocation, setNewEventLocation] = useState('');
  const [creatingEvent, setCreatingEvent] = useState(false);
  const [createEventError, setCreateEventError] = useState<string | null>(null);

  // Order Confirmation Modal (checking Orden checkbox)
  const [confirmOrderModal, setConfirmOrderModal] = useState<{
    lead: Lead;
  } | null>(null);
  const [confirmOrderAmount, setConfirmOrderAmount] = useState('');
  const [confirmNotes, setConfirmNotes] = useState('');
  const [confirmLoading, setConfirmLoading] = useState(false);
  const [confirmError, setConfirmError] = useState<string | null>(null);
  const [savingOrderAmountId, setSavingOrderAmountId] = useState<string | null>(null);

  // Propietario / AI Manager Password & Confirmation Modal (unchecking Orden, moving Order lead to Reposo, or reactivating code)
  const [leaderRevertModal, setLeaderRevertModal] = useState<{
    lead: Lead;
    mode: 'uncheck_order' | 'move_to_reposo' | 'reactivate_code';
    requirePassword: boolean;
  } | null>(null);
  const [leaderPassword, setLeaderPassword] = useState('');
  const [showLeaderPassword, setShowLeaderPassword] = useState(false);
  const [leaderLoading, setLeaderLoading] = useState(false);
  const [leaderError, setLeaderError] = useState<string | null>(null);

  // Reassign / Migrate Prospect Modal (AI Manager & Propietario ONLY — never Distribuidor/Vendedor/Telemarketing)
  const [reassignModalLead, setReassignModalLead] = useState<Lead | null>(null);
  const [reassignLeaderId, setReassignLeaderId] = useState('');
  const [reassignVendedorId, setReassignVendedorId] = useState('');
  const [reassignEmbajadorId, setReassignEmbajadorId] = useState('');
  const [reassignEventId, setReassignEventId] = useState('');
  const [reassignPassword, setReassignPassword] = useState('');
  const [showReassignPassword, setShowReassignPassword] = useState(false);
  const [reassignSubmitting, setReassignSubmitting] = useState(false);
  const [reassignError, setReassignError] = useState<string | null>(null);

  // Edit Prospect Details Modal (AI Manager always; Propietario & Distribuidor only in null state)
  const [editingLead, setEditingLead] = useState<Lead | null>(null);
  const [editName, setEditName] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editAddress, setEditAddress] = useState('');
  const [editAddressCoords, setEditAddressCoords] = useState<{ lat: number; lng: number } | null>(
    null
  );
  const [editSourceType, setEditSourceType] = useState<LeadSourceType>('general');
  const [editEventId, setEditEventId] = useState('');
  const [editWhoCooks, setEditWhoCooks] = useState<HouseholdRoleOption | null>(null);
  const [editHouseholdWorkStatus, setEditHouseholdWorkStatus] =
    useState<HouseholdWorkStatus | null>(null);
  const [editWaterSource, setEditWaterSource] = useState<WaterSourceOption | null>(null);
  const [editPreferredSlot, setEditPreferredSlot] = useState<TimeSlot | null>(null);
  const [editUsesGoldenTicket, setEditUsesGoldenTicket] = useState<boolean | null>(null);
  const [editGoldenArticles, setEditGoldenArticles] = useState<string[]>([]);
  const [editGoldenMaxHint, setEditGoldenMaxHint] = useState(false);
  const [editUsCredit, setEditUsCredit] = useState<'yes' | 'building' | 'no' | null>(null);
  const [editUsCreditScore, setEditUsCreditScore] = useState('');
  const [editRating, setEditRating] = useState<TelemarketingRating | null>(null);
  const [editNotes, setEditNotes] = useState('');
  const [editQualExpanded, setEditQualExpanded] = useState(true);
  const [editSubmitting, setEditSubmitting] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);

  // AI Manager-exclusive Reset Prospect to neutral/null state modal
  const [resettingLead, setResettingLead] = useState<Lead | null>(null);
  const [resetLeadSubmitting, setResetLeadSubmitting] = useState(false);
  const [resetLeadError, setResetLeadError] = useState<string | null>(null);

  // "No interesado" Modal (Vendedor, Distribuidor, Propietario & AI Manager)
  const [notInterestedModalLead, setNotInterestedModalLead] = useState<Lead | null>(null);
  const [notInterestedReason, setNotInterestedReason] = useState('');
  const [notInterestedSubmitting, setNotInterestedSubmitting] = useState(false);
  const [notInterestedError, setNotInterestedError] = useState<string | null>(null);

  // Prospect card gift zoom presentation lightbox
  const [cardGiftLightbox, setCardGiftLightbox] = useState<{
    gifts: GiftItem[];
    initialGiftId: string;
    title: string;
  } | null>(null);

  useEffect(() => {
    const busy =
      manualOpen ||
      Boolean(citaModalLead) ||
      citaModalSaving ||
      Boolean(confirmOrderModal) ||
      Boolean(leaderRevertModal) ||
      Boolean(deleteModalLead) ||
      Boolean(reassignModalLead) ||
      reassignSubmitting ||
      Boolean(editingLead) ||
      editSubmitting ||
      Boolean(resettingLead) ||
      resetLeadSubmitting ||
      Boolean(notInterestedModalLead) ||
      notInterestedSubmitting ||
      Boolean(cardGiftLightbox) ||
      Boolean(updatingStatusLeadId) ||
      Boolean(verifyingLeadId) ||
      Boolean(savingOrderAmountId) ||
      expandedNotesId !== null;
    onBusyChange?.(busy);
    return () => onBusyChange?.(false);
  }, [
    manualOpen,
    citaModalLead,
    citaModalSaving,
    confirmOrderModal,
    leaderRevertModal,
    deleteModalLead,
    reassignModalLead,
    reassignSubmitting,
    editingLead,
    editSubmitting,
    resettingLead,
    resetLeadSubmitting,
    notInterestedModalLead,
    notInterestedSubmitting,
    cardGiftLightbox,
    updatingStatusLeadId,
    verifyingLeadId,
    savingOrderAmountId,
    expandedNotesId,
    onBusyChange,
  ]);

  useEffect(() => {
    if (!notInterestedModalLead) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !notInterestedSubmitting) {
        setNotInterestedError(null);
        setNotInterestedReason('');
        setNotInterestedModalLead(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [notInterestedModalLead, notInterestedSubmitting]);

  const openNotInterestedModal = (lead: Lead) => {
    if (updatingStatusLeadId || notInterestedSubmitting) return;
    setActionError(null);
    setNotInterestedError(null);
    setNotInterestedReason('');
    setNotInterestedModalLead(lead);
  };

  const closeNotInterestedModal = () => {
    if (notInterestedSubmitting) return;
    setNotInterestedError(null);
    setNotInterestedReason('');
    setNotInterestedModalLead(null);
  };

  const handleConfirmNotInterested = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!notInterestedModalLead || notInterestedSubmitting) return;
    const trimmed = notInterestedReason.trim();
    if (trimmed.length < 3) {
      setNotInterestedError('Escribe un motivo de al menos 3 caracteres.');
      return;
    }
    setNotInterestedSubmitting(true);
    setNotInterestedError(null);
    try {
      const targetName = notInterestedModalLead.name;
      await onUpdateLead(notInterestedModalLead.id, {
        callOutcome: 'not_interested',
        notInterestedReason: trimmed,
      });
      setNotInterestedModalLead(null);
      setNotInterestedReason('');
      showToast(
        isVendedor
          ? `Prospecto "${targetName}" marcado como No interesado y enviado a revisión de tu líder.`
          : `Prospecto "${targetName}" marcado como No interesado.`
      );
    } catch (err) {
      setNotInterestedError(
        err instanceof Error
          ? err.message
          : 'No se pudo marcar el prospecto como No interesado.'
      );
    } finally {
      setNotInterestedSubmitting(false);
    }
  };

  useEffect(() => {
    if (!resettingLead) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !resetLeadSubmitting) {
        setResetLeadError(null);
        setResettingLead(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [resettingLead, resetLeadSubmitting]);

  const handleConfirmResetLead = async () => {
    if (!resettingLead || resetLeadSubmitting || !isAiManager) return;
    setResetLeadSubmitting(true);
    setResetLeadError(null);
    try {
      const targetName = resettingLead.name;
      const res = await aiManagerResetLead(resettingLead.id);
      onStateChange?.(res.state);
      setResettingLead(null);
      showToast(
        `Prospecto "${targetName}" reseteado a estado neutro (sin reposo, cita, demo ni orden).`
      );
    } catch (err) {
      setResetLeadError(
        err instanceof Error ? err.message : 'No se pudo resetear el prospecto.'
      );
    } finally {
      setResetLeadSubmitting(false);
    }
  };

  useEffect(() => {
    if (!editingLead) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !editSubmitting) {
        setEditError(null);
        setEditingLead(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [editingLead, editSubmitting]);

  useEffect(() => {
    if (!reassignModalLead) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !reassignSubmitting) {
        setReassignError(null);
        setReassignPassword('');
        setReassignModalLead(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [reassignModalLead, reassignSubmitting]);

  useEffect(() => {
    if (!citaModalLead) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !citaModalSaving) {
        setCitaModalError(null);
        setCitaModalLead(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [citaModalLead, citaModalSaving]);

  const showToast = (msg: string) => {
    setSuccessToast(msg);
    window.setTimeout(() => {
      setSuccessToast((cur) => (cur === msg ? null : cur));
    }, 6000);
  };

  const referrerById = useMemo(() => {
    const map = new Map<string, ReferralPartner>();
    for (const r of referrers) {
      map.set(r.id, r);
    }
    return map;
  }, [referrers]);

  const referrerByCode = useMemo(() => {
    const map = new Map<string, ReferralPartner>();
    for (const r of referrers) {
      map.set(r.code.trim().toUpperCase(), r);
    }
    return map;
  }, [referrers]);

  const accountByTag = useMemo(() => {
    const map = new Map<string, UserAccount>();
    for (const acc of accounts) {
      if (acc.role !== 'vendedor') continue;
      map.set(acc.tag.trim().toUpperCase(), acc);
    }
    return map;
  }, [accounts]);

  const resolveLeadReferral = (
    lead: Lead
  ): {
    code: string;
    name: string | null;
    partnerId: string | null;
    avatarUrl: string | null;
    emoji: string | null;
    isEmbajador: boolean;
    ownerVendedorName: string | null;
    ownerVendedorTag: string | null;
    linkedOwner: {
      kind: 'vendedor' | 'lider' | 'admin';
      roleLabel: 'Vendedor' | 'Propietario' | 'Distribuidor';
      name: string;
      tag: string | null;
    } | null;
  } | null => {
    const rawCode = (lead.referralCode || '').trim().toUpperCase();
    const matchedPartner =
      (lead.referrerId ? referrerById.get(lead.referrerId) : undefined) ||
      (rawCode ? referrerByCode.get(rawCode) : undefined);
    const codeUpper = rawCode || (matchedPartner?.code || '').trim().toUpperCase();
    const matchedAccount = codeUpper ? accountByTag.get(codeUpper) : undefined;
    const avatarUrl = matchedPartner?.avatarUrl ?? matchedAccount?.avatarUrl ?? null;
    const emoji = matchedPartner?.emoji ?? null;
    const isEmbajador = matchedPartner?.partnerType === 'embajador';

    if (matchedPartner) {
      let linkedOwner: {
        kind: 'vendedor' | 'lider' | 'admin';
        roleLabel: 'Vendedor' | 'Propietario' | 'Distribuidor';
        name: string;
        tag: string | null;
      } | null = null;

      if (isEmbajador) {
        const ownerVendedorId =
          lead.ownerVendedorAccountId || matchedPartner.ownerVendedorAccountId || null;
        const ownerVendedorTagUpper = (matchedPartner.ownerVendedorTag || '').trim().toUpperCase();
        const ownerVendedorAcc =
          (ownerVendedorId
            ? accounts.find((a) => a.role === 'vendedor' && a.id === ownerVendedorId)
            : undefined) ||
          (ownerVendedorTagUpper ? accountByTag.get(ownerVendedorTagUpper) : undefined);

        if (ownerVendedorAcc) {
          linkedOwner = {
            kind: 'vendedor',
            roleLabel: 'Vendedor',
            name: ownerVendedorAcc.displayName,
            tag: ownerVendedorAcc.tag || null,
          };
        } else if (matchedPartner.ownerVendedorName || matchedPartner.ownerVendedorTag) {
          linkedOwner = {
            kind: 'vendedor',
            roleLabel: 'Vendedor',
            name: matchedPartner.ownerVendedorName || matchedPartner.ownerVendedorTag || '',
            tag: matchedPartner.ownerVendedorTag || null,
          };
        } else {
          const resolvedLeaderId = lead.leaderAccountId || matchedPartner.leaderAccountId || null;
          const leaderAcc = resolvedLeaderId
            ? accounts.find(
                (a) => (a.role === 'lider' || a.role === 'admin') && a.id === resolvedLeaderId
              )
            : undefined;
          const leaderKind: 'lider' | 'admin' =
            leaderAcc?.role === 'lider' || matchedPartner.leaderRole === 'lider'
              ? 'lider'
              : 'admin';
          const leaderName =
            leaderAcc?.displayName ||
            matchedPartner.leaderName ||
            (leaderKind === 'lider' ? 'Propietario directo' : 'Distribuidor directo');
          linkedOwner = {
            kind: leaderKind,
            roleLabel: leaderKind === 'lider' ? 'Propietario' : 'Distribuidor',
            name: leaderName,
            tag: leaderAcc?.tag || null,
          };
        }
      }

      return {
        code: rawCode || matchedPartner.code,
        name: matchedPartner.name,
        partnerId: matchedPartner.id,
        avatarUrl,
        emoji,
        isEmbajador,
        ownerVendedorName:
          linkedOwner?.kind === 'vendedor'
            ? linkedOwner.name
            : matchedPartner.ownerVendedorName ?? null,
        ownerVendedorTag:
          linkedOwner?.kind === 'vendedor'
            ? linkedOwner.tag
            : matchedPartner.ownerVendedorTag ?? null,
        linkedOwner,
      };
    }
    if (rawCode || lead.referrerName) {
      return {
        code: rawCode,
        name: lead.referrerName || matchedAccount?.displayName || null,
        partnerId: lead.referrerId || matchedAccount?.referrerId || null,
        avatarUrl,
        emoji: null,
        isEmbajador: false,
        ownerVendedorName: null,
        ownerVendedorTag: null,
        linkedOwner: null,
      };
    }
    return null;
  };

  const originFilterOptions = useMemo(() => {
    let organicCount = 0;
    const countsByPartnerId = new Map<string, number>();
    const orphanCodes = new Map<string, { label: string; count: number }>();

    for (const lead of leads) {
      const ref = resolveLeadReferral(lead);
      if (!ref) {
        organicCount += 1;
        continue;
      }
      if (ref.partnerId && referrerById.has(ref.partnerId)) {
        countsByPartnerId.set(ref.partnerId, (countsByPartnerId.get(ref.partnerId) || 0) + 1);
      } else if (ref.code) {
        const prev = orphanCodes.get(ref.code);
        orphanCodes.set(ref.code, {
          label: ref.name ? `${ref.name} (${ref.code})` : ref.code,
          count: (prev?.count || 0) + 1,
        });
      }
    }

    const partnerEntries = referrers.map((partner) => ({
      value: `partner:${partner.id}`,
      label: `${partner.name} (${partner.code})`,
      emoji: partner.emoji ?? null,
      isEmbajador: partner.partnerType === 'embajador',
      count: countsByPartnerId.get(partner.id) || 0,
    }));

    const orphanEntries = Array.from(orphanCodes.entries()).map(([code, meta]) => ({
      value: `code:${code}`,
      label: meta.label,
      count: meta.count,
    }));

    return {
      organicCount,
      partnerEntries,
      orphanEntries,
    };
  }, [leads, referrers, referrerById, referrerByCode]);

  const vendedorOwnTag = (currentUser?.tag || '').trim().toUpperCase();
  const vendedorOwnReferrer = useMemo(() => {
    if (!isVendedor) return null;
    return (
      referrers.find(
        (r) =>
          r.partnerType !== 'embajador' &&
          ((currentUser?.userId && r.accountId === currentUser.userId) ||
            (vendedorOwnTag && r.code.trim().toUpperCase() === vendedorOwnTag))
      ) || null
    );
  }, [isVendedor, referrers, currentUser?.userId, vendedorOwnTag]);

  const modalReferrerById = useMemo(() => {
    const map = new Map<string, ReferralPartner>();
    for (const r of modalReferrersPool) {
      map.set(r.id, r);
    }
    return map;
  }, [modalReferrersPool]);

  // Step 1: Active Propietarios & Distribuidores options (AI Manager)
  const manualLeaderSelectOptions = useMemo<DsbSelectOption[]>(() => {
    if (activeLeaders.length === 0) {
      return [{ value: '', label: 'Sin propietarios o distribuidores activos disponibles', disabled: true }];
    }
    return activeLeaders.map((leader) => ({
      value: leader.id,
      label: `[${getLeaderRankTag(leader.role)}] ${leader.displayName || leader.username}${leader.tag ? ` (${leader.tag})` : ''}`,
    }));
  }, [activeLeaders]);

  // Step 2: Active Vendedores belonging to the active Propietario/Distribuidor (with legacy leader fallback)
  const cascadingVendedores = useMemo<UserAccount[]>(() => {
    if (!isLeader) return [];
    const targetLeaderId = isAiManager
      ? manualLeaderId
      : allAccounts && currentUser?.userId
        ? currentUser.userId
        : null;

    return modalAccountsPool
      .filter((acc) => {
        if (acc.role !== 'vendedor' || !acc.active) return false;
        if (!targetLeaderId) return true;
        const resolvedAccLeaderId =
          acc.leaderAccountId || defaultLegacyLeaderId || (!isAiManager ? currentUser?.userId || '' : '');
        return resolvedAccLeaderId === targetLeaderId;
      })
      .sort((a, b) => a.displayName.localeCompare(b.displayName, 'es'));
  }, [isLeader, isAiManager, manualLeaderId, allAccounts, currentUser?.userId, modalAccountsPool, defaultLegacyLeaderId]);

  const selectedManualVendedor = useMemo(
    () => (manualVendedorId ? cascadingVendedores.find((v) => v.id === manualVendedorId) || null : null),
    [cascadingVendedores, manualVendedorId]
  );

  const manualVendedorDirectLabel = isLiderRank
    ? 'Directo de tu organización (Propietario · Sin vendedor)'
    : isAiManager
      ? selectedManualLeader?.role === 'lider'
        ? 'Directo del Propietario (Sin vendedor)'
        : selectedManualLeader?.role === 'admin'
          ? 'Directo del Distribuidor (Sin vendedor)'
          : 'Directo del Propietario/Distribuidor (Sin vendedor)'
      : 'Directo del Distribuidor (Sin vendedor)';

  const manualVendedorSelectOptions = useMemo<DsbSelectOption[]>(
    () => [
      { value: '', label: manualVendedorDirectLabel },
      ...cascadingVendedores.map((acc) => ({
        value: acc.id,
        label: `${acc.displayName}${acc.tag ? ` (${normalizeCode(acc.tag)})` : ''}`,
      })),
    ],
    [cascadingVendedores, manualVendedorDirectLabel]
  );

  // Step 3: Active Embajadores cascading from selected Vendedor (or direct under Propietario/Distribuidor)
  const cascadingEmbajadores = useMemo<ReferralPartner[]>(() => {
    const activeEmbajadores = modalReferrersPool.filter(
      (ref) => ref.partnerType === 'embajador' && ref.active
    );

    if (isVendedor) {
      const myId = currentUser?.userId || '';
      return activeEmbajadores
        .filter((ref) => {
          const matchesId = Boolean(myId) && ref.ownerVendedorAccountId === myId;
          const matchesTag =
            Boolean(vendedorOwnTag) && normalizeCode(ref.ownerVendedorTag) === vendedorOwnTag;
          return matchesId || matchesTag;
        })
        .sort((a, b) => a.name.localeCompare(b.name, 'es'));
    }

    if (selectedManualVendedor) {
      const targetVendedorId = selectedManualVendedor.id;
      const targetVendedorTag = normalizeCode(selectedManualVendedor.tag);
      return activeEmbajadores
        .filter((ref) => {
          const matchesId = ref.ownerVendedorAccountId === targetVendedorId;
          const matchesTag =
            Boolean(targetVendedorTag) && normalizeCode(ref.ownerVendedorTag) === targetVendedorTag;
          return matchesId || matchesTag;
        })
        .sort((a, b) => a.name.localeCompare(b.name, 'es'));
    }

    // "Directo del Propietario/Distribuidor" selected -> show direct Embajadores (no ownerVendedor)
    const targetLeaderId = isAiManager
      ? manualLeaderId
      : allAccounts && currentUser?.userId
        ? currentUser.userId
        : null;

    return activeEmbajadores
      .filter((ref) => {
        if (ref.ownerVendedorAccountId || ref.ownerVendedorTag) return false;
        if (!targetLeaderId) return true;
        const resolvedRefLeaderId =
          ref.leaderAccountId || defaultLegacyLeaderId || (!isAiManager ? currentUser?.userId || '' : '');
        return resolvedRefLeaderId === targetLeaderId;
      })
      .sort((a, b) => a.name.localeCompare(b.name, 'es'));
  }, [
    modalReferrersPool,
    isVendedor,
    currentUser?.userId,
    vendedorOwnTag,
    selectedManualVendedor,
    isAiManager,
    manualLeaderId,
    allAccounts,
    defaultLegacyLeaderId,
  ]);

  const manualEmbajadorSelectOptions = useMemo<DsbSelectOption[]>(() => {
    const directLabel = isVendedor
      ? `Directo de ${currentUser?.displayName || currentUser?.username || 'mi canal'}${vendedorOwnTag ? ` (${vendedorOwnTag})` : ''}`
      : selectedManualVendedor
        ? `Directo de ${selectedManualVendedor.displayName}`
        : isLiderRank
          ? 'Directo de tu organización (Propietario · Orgánico)'
          : isAiManager
            ? selectedManualLeader?.role === 'lider'
              ? 'Directo del Propietario (Orgánico)'
              : selectedManualLeader?.role === 'admin'
                ? 'Directo del Distribuidor (Orgánico)'
                : 'Directo del Propietario/Distribuidor (Orgánico)'
            : 'Directo del Distribuidor (Orgánico)';

    return [
      { value: '', label: directLabel },
      ...cascadingEmbajadores.map((ref) => ({
        value: ref.id,
        label: `${ref.name} (${normalizeCode(ref.code)})`,
        icon: <AmbassadorEmblemIcon value={ref.emoji} className="h-4 w-4" />,
      })),
    ];
  }, [
    isVendedor,
    isLiderRank,
    isAiManager,
    selectedManualLeader,
    currentUser?.displayName,
    currentUser?.username,
    vendedorOwnTag,
    selectedManualVendedor,
    cascadingEmbajadores,
  ]);

  // --- Reassign / Migrate Prospect helpers & cascading options (AI Manager & Propietario ONLY) ---
  const resolveLeadAssignment = (lead: Lead) => {
    const rawCode = normalizeCode(lead.referralCode);
    const matchedPartner =
      (lead.referrerId ? modalReferrerById.get(lead.referrerId) : undefined) ||
      (rawCode
        ? modalReferrersPool.find((r) => normalizeCode(r.code) === rawCode)
        : undefined) ||
      null;

    const currentEmbajador =
      matchedPartner && matchedPartner.partnerType === 'embajador' ? matchedPartner : null;

    let currentVendedor: UserAccount | null = null;
    if (lead.ownerVendedorAccountId) {
      currentVendedor =
        modalAccountsPool.find(
          (a) => a.role === 'vendedor' && a.id === lead.ownerVendedorAccountId
        ) || null;
    }
    if (!currentVendedor && currentEmbajador?.ownerVendedorAccountId) {
      currentVendedor =
        modalAccountsPool.find(
          (a) => a.role === 'vendedor' && a.id === currentEmbajador.ownerVendedorAccountId
        ) || null;
    }
    if (!currentVendedor && currentEmbajador?.ownerVendedorTag) {
      const tagUpper = normalizeCode(currentEmbajador.ownerVendedorTag);
      currentVendedor =
        modalAccountsPool.find(
          (a) => a.role === 'vendedor' && normalizeCode(a.tag) === tagUpper
        ) || null;
    }
    if (!currentVendedor && matchedPartner && matchedPartner.partnerType !== 'embajador') {
      currentVendedor =
        modalAccountsPool.find(
          (a) =>
            a.role === 'vendedor' &&
            (a.id === matchedPartner.accountId ||
              a.referrerId === matchedPartner.id ||
              normalizeCode(a.tag) === normalizeCode(matchedPartner.code))
        ) || null;
    }
    if (!currentVendedor && rawCode && !currentEmbajador) {
      currentVendedor =
        modalAccountsPool.find(
          (a) => a.role === 'vendedor' && normalizeCode(a.tag) === rawCode
        ) || null;
    }

    const resolvedLeaderId =
      lead.leaderAccountId ||
      currentVendedor?.leaderAccountId ||
      currentEmbajador?.leaderAccountId ||
      (isLiderRank ? currentUser?.userId || '' : defaultLegacyLeaderId) ||
      '';

    const currentLeader = resolvedLeaderId
      ? allLeaderAccounts.find((a) => a.id === resolvedLeaderId) || null
      : null;

    const fallbackVendedorLabel =
      !currentVendedor && currentEmbajador?.ownerVendedorName
        ? currentEmbajador.ownerVendedorName
        : !currentVendedor && !currentEmbajador && (lead.referrerName || rawCode)
          ? `${lead.referrerName || rawCode}${lead.referrerName && rawCode ? ` (${rawCode})` : ''}`
          : null;

    return {
      leader: currentLeader,
      leaderId: currentLeader?.id || resolvedLeaderId || '',
      vendedor: currentVendedor,
      vendedorId: currentVendedor?.id || '',
      embajador: currentEmbajador,
      embajadorId: currentEmbajador?.id || '',
      fallbackVendedorLabel,
    };
  };

  const reassignCurrentInfo = useMemo(
    () => (reassignModalLead ? resolveLeadAssignment(reassignModalLead) : null),
    [
      reassignModalLead,
      modalReferrerById,
      modalReferrersPool,
      modalAccountsPool,
      allLeaderAccounts,
      isLiderRank,
      currentUser?.userId,
      defaultLegacyLeaderId,
    ]
  );

  const reassignAllowedLeaders = useMemo<UserAccount[]>(() => {
    if (isAiManager) return activeLeaders;
    if (isLiderRank && Boolean(canTransferCrossDistribuidores)) {
      const selfId = currentUser?.userId || '';
      const filtered = activeLeaders.filter(
        (a) =>
          (a.role === 'lider' && Boolean(selfId) && a.id === selfId) ||
          (a.role === 'admin' &&
            (!a.leaderAccountId || (Boolean(selfId) && a.leaderAccountId === selfId)))
      );
      if (selfId && !filtered.some((a) => a.id === selfId)) {
        const selfAccount = modalAccountsPool.find((a) => a.id === selfId);
        if (selfAccount) {
          return [selfAccount, ...filtered];
        }
        return [
          {
            id: selfId,
            username: currentUser?.username || 'propietario',
            displayName: currentUser?.displayName || currentUser?.username || 'Mi organización',
            role: 'lider',
            tag: currentUser?.tag || '',
            active: true,
            hasPin: false,
            tokenVersion: 0,
            createdAt: '',
            updatedAt: '',
          },
          ...filtered,
        ];
      }
      return filtered;
    }
    return [];
  }, [
    isAiManager,
    isLiderRank,
    canTransferCrossDistribuidores,
    activeLeaders,
    modalAccountsPool,
    currentUser?.userId,
    currentUser?.username,
    currentUser?.displayName,
    currentUser?.tag,
  ]);

  const reassignLeaderSelectOptions = useMemo<DsbSelectOption[]>(() => {
    if (isAiManager) return manualLeaderSelectOptions;
    if (reassignAllowedLeaders.length === 0) {
      return [
        {
          value: '',
          label: 'Sin propietario o distribuidores activos disponibles',
          disabled: true,
        },
      ];
    }
    return reassignAllowedLeaders.map((leader) => ({
      value: leader.id,
      label: `[${getLeaderRankTag(leader.role)}] ${leader.displayName || leader.username}${leader.tag ? ` (${leader.tag})` : ''}`,
    }));
  }, [isAiManager, manualLeaderSelectOptions, reassignAllowedLeaders]);

  const selectedReassignLeader = useMemo(
    () =>
      reassignLeaderId
        ? reassignAllowedLeaders.find((l) => l.id === reassignLeaderId) ||
          activeLeaders.find((l) => l.id === reassignLeaderId) ||
          null
        : null,
    [reassignAllowedLeaders, activeLeaders, reassignLeaderId]
  );

  const reassignCascadingVendedores = useMemo<UserAccount[]>(() => {
    if (!canReassignProspect) return [];
    const targetLeaderId = canSelectTargetOrgInReassign
      ? reassignLeaderId
      : currentUser?.userId || null;
    return modalAccountsPool
      .filter((acc) => {
        if (acc.role !== 'vendedor' || !acc.active) return false;
        if (!targetLeaderId) return true;
        const resolvedAccLeaderId =
          acc.leaderAccountId || defaultLegacyLeaderId || (isLiderRank ? currentUser?.userId || '' : '');
        return resolvedAccLeaderId === targetLeaderId;
      })
      .sort((a, b) => a.displayName.localeCompare(b.displayName, 'es'));
  }, [
    canReassignProspect,
    canSelectTargetOrgInReassign,
    isLiderRank,
    reassignLeaderId,
    currentUser?.userId,
    modalAccountsPool,
    defaultLegacyLeaderId,
  ]);

  const selectedReassignVendedor = useMemo(
    () =>
      reassignVendedorId
        ? reassignCascadingVendedores.find((v) => v.id === reassignVendedorId) || null
        : null,
    [reassignCascadingVendedores, reassignVendedorId]
  );

  const reassignCascadingEmbajadores = useMemo<ReferralPartner[]>(() => {
    if (!canReassignProspect) return [];
    const activeEmbajadores = modalReferrersPool.filter(
      (ref) => ref.partnerType === 'embajador' && ref.active
    );

    if (selectedReassignVendedor) {
      const targetVendedorId = selectedReassignVendedor.id;
      const targetVendedorTag = normalizeCode(selectedReassignVendedor.tag);
      return activeEmbajadores
        .filter((ref) => {
          const matchesId = ref.ownerVendedorAccountId === targetVendedorId;
          const matchesTag =
            Boolean(targetVendedorTag) && normalizeCode(ref.ownerVendedorTag) === targetVendedorTag;
          return matchesId || matchesTag;
        })
        .sort((a, b) => a.name.localeCompare(b.name, 'es'));
    }

    const targetLeaderId = canSelectTargetOrgInReassign
      ? reassignLeaderId
      : currentUser?.userId || null;
    return activeEmbajadores
      .filter((ref) => {
        if (ref.ownerVendedorAccountId || ref.ownerVendedorTag) return false;
        if (!targetLeaderId) return true;
        const resolvedRefLeaderId =
          ref.leaderAccountId || defaultLegacyLeaderId || (isLiderRank ? currentUser?.userId || '' : '');
        return resolvedRefLeaderId === targetLeaderId;
      })
      .sort((a, b) => a.name.localeCompare(b.name, 'es'));
  }, [
    canReassignProspect,
    modalReferrersPool,
    selectedReassignVendedor,
    canSelectTargetOrgInReassign,
    isLiderRank,
    reassignLeaderId,
    currentUser?.userId,
    defaultLegacyLeaderId,
  ]);

  const reassignVendedorSelectOptions = useMemo<DsbSelectOption[]>(() => {
    const directLabel = canSelectTargetOrgInReassign
      ? selectedReassignLeader?.role === 'lider'
        ? 'Directo del Propietario (sin vendedor)'
        : selectedReassignLeader?.role === 'admin'
          ? 'Directo del Distribuidor (sin vendedor)'
          : 'Directo del Propietario/Distribuidor (sin vendedor)'
      : 'Directo de tu equipo (sin vendedor)';
    return [
      { value: '', label: directLabel },
      ...reassignCascadingVendedores.map((acc) => ({
        value: acc.id,
        label: `${acc.displayName}${acc.tag ? ` (${normalizeCode(acc.tag)})` : ''}`,
      })),
    ];
  }, [canSelectTargetOrgInReassign, selectedReassignLeader, reassignCascadingVendedores]);

  const reassignEmbajadorSelectOptions = useMemo<DsbSelectOption[]>(
    () => [
      { value: '', label: 'Sin embajador (directo)' },
      ...reassignCascadingEmbajadores.map((ref) => ({
        value: ref.id,
        label: `${ref.name} (${normalizeCode(ref.code)})`,
        icon: <AmbassadorEmblemIcon value={ref.emoji} className="h-4 w-4" />,
      })),
    ],
    [reassignCascadingEmbajadores]
  );

  const reassignCascadingEvents = useMemo(() => {
    const active = modalEventsPool.filter((ev) => ev.active !== false);
    if (canSelectTargetOrgInReassign && reassignLeaderId) {
      return active.filter((ev) => !ev.leaderAccountId || ev.leaderAccountId === reassignLeaderId);
    }
    return active;
  }, [modalEventsPool, canSelectTargetOrgInReassign, reassignLeaderId]);

  const reassignEventSelectOptions = useMemo(
    () => [
      { value: '', label: 'Prospecto General (Sin evento)' },
      ...reassignCascadingEvents.map((ev) => ({
        value: ev.id,
        label: `${ev.name}${ev.eventDate ? ` · ${formatAppointmentDate(ev.eventDate)}` : ''}${ev.location ? ` (${ev.location})` : ''}`,
        icon: <EventTentIcon className="h-4 w-4" />,
      })),
    ],
    [reassignCascadingEvents]
  );

  // Reset reassign cascading selections if current value no longer belongs
  useEffect(() => {
    if (!reassignModalLead || !canSelectTargetOrgInReassign) return;
    if (reassignLeaderId && !reassignAllowedLeaders.some((l) => l.id === reassignLeaderId)) {
      const fallbackId = isAiManager
        ? defaultManualLeaderId || reassignAllowedLeaders[0]?.id || ''
        : currentUser?.userId && reassignAllowedLeaders.some((l) => l.id === currentUser.userId)
          ? currentUser.userId
          : reassignAllowedLeaders[0]?.id || '';
      setReassignLeaderId(fallbackId);
    }
  }, [
    reassignModalLead,
    canSelectTargetOrgInReassign,
    reassignLeaderId,
    reassignAllowedLeaders,
    isAiManager,
    defaultManualLeaderId,
    currentUser?.userId,
  ]);

  useEffect(() => {
    if (!reassignModalLead) return;
    if (reassignVendedorId && !reassignCascadingVendedores.some((v) => v.id === reassignVendedorId)) {
      setReassignVendedorId('');
    }
  }, [reassignModalLead, reassignVendedorId, reassignCascadingVendedores]);

  useEffect(() => {
    if (!reassignModalLead) return;
    if (reassignEmbajadorId && !reassignCascadingEmbajadores.some((e) => e.id === reassignEmbajadorId)) {
      setReassignEmbajadorId('');
    }
  }, [reassignModalLead, reassignEmbajadorId, reassignCascadingEmbajadores]);

  useEffect(() => {
    if (!reassignModalLead) return;
    if (reassignEventId && !reassignCascadingEvents.some((ev) => ev.id === reassignEventId)) {
      setReassignEventId('');
    }
  }, [reassignModalLead, reassignEventId, reassignCascadingEvents]);

  const openReassignModal = (lead: Lead) => {
    if (!canReassignProspect) return;
    const current = resolveLeadAssignment(lead);
    const initialLeaderId = canSelectTargetOrgInReassign
      ? reassignAllowedLeaders.some((l) => l.id === current.leaderId)
        ? current.leaderId
        : isAiManager
          ? defaultManualLeaderId || reassignAllowedLeaders[0]?.id || activeLeaders[0]?.id || ''
          : currentUser?.userId && reassignAllowedLeaders.some((l) => l.id === currentUser.userId)
            ? currentUser.userId
            : reassignAllowedLeaders[0]?.id || ''
      : currentUser?.userId || '';
    const initialVendedorId =
      current.vendedor && current.vendedor.active ? current.vendedor.id : '';
    const initialEmbajadorId =
      current.embajador && current.embajador.active ? current.embajador.id : '';

    setActionError(null);
    setReassignLeaderId(initialLeaderId);
    setReassignVendedorId(initialVendedorId);
    setReassignEmbajadorId(initialEmbajadorId);
    setReassignEventId(lead.leadSourceType === 'event' && lead.eventId ? lead.eventId : '');
    setReassignPassword('');
    setShowReassignPassword(false);
    setReassignError(null);
    setReassignModalLead(lead);
  };

  const closeReassignModal = () => {
    if (reassignSubmitting) return;
    setReassignError(null);
    setReassignPassword('');
    setShowReassignPassword(false);
    setReassignModalLead(null);
  };

  const handleSubmitReassign = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reassignModalLead || reassignSubmitting || !canReassignProspect) return;

    const hasSelectableReassignLeaders =
      reassignAllowedLeaders.length > 0 &&
      reassignLeaderSelectOptions.some((opt) => !opt.disabled && Boolean(opt.value));

    if (
      canSelectTargetOrgInReassign &&
      hasSelectableReassignLeaders &&
      (!reassignLeaderId || !reassignAllowedLeaders.some((l) => l.id === reassignLeaderId))
    ) {
      setReassignError('Selecciona un Propietario o Distribuidor de destino.');
      return;
    }
    if (!isAiManager && !reassignPassword.trim()) {
      setReassignError('Ingresa tu contraseña de Propietario o la del AI Manager para confirmar.');
      return;
    }

    const payload: ReassignLeadPayload = {
      ...(canSelectTargetOrgInReassign ? { leaderAccountId: reassignLeaderId || null } : {}),
      ownerVendedorAccountId: reassignVendedorId || null,
      referrerId: reassignEmbajadorId || null,
      eventId: reassignEventId || null,
      ...(!isAiManager ? { adminPassword: reassignPassword } : {}),
    };

    setReassignError(null);
    setReassignSubmitting(true);
    try {
      const res = await reassignLead(reassignModalLead.id, payload);
      if (res?.state) {
        onStateChange?.(res.state);
      }

      const targetLeaderObj = canSelectTargetOrgInReassign
        ? reassignAllowedLeaders.find((l) => l.id === reassignLeaderId) ||
          activeLeaders.find((l) => l.id === reassignLeaderId) ||
          null
        : null;
      const targetVendedorObj = reassignVendedorId
        ? reassignCascadingVendedores.find((v) => v.id === reassignVendedorId) || null
        : null;
      const targetEmbajadorObj = reassignEmbajadorId
        ? reassignCascadingEmbajadores.find((em) => em.id === reassignEmbajadorId) || null
        : null;

      const summaryParts: string[] = [];
      if (targetLeaderObj) {
        summaryParts.push(
          `${getLeaderRankTag(targetLeaderObj.role)}: ${targetLeaderObj.displayName || targetLeaderObj.username}`
        );
      }
      if (targetVendedorObj) {
        summaryParts.push(`Vendedor: ${targetVendedorObj.displayName}`);
      } else {
        summaryParts.push(
          targetLeaderObj
            ? `Directo de ${targetLeaderObj.displayName || targetLeaderObj.username}`
            : 'Directo de tu organización'
        );
      }
      if (targetEmbajadorObj) {
        summaryParts.push(`Embajador: ${targetEmbajadorObj.name}`);
      }
      const targetEventObj = reassignEventId
        ? reassignCascadingEvents.find((ev) => ev.id === reassignEventId) || null
        : null;
      if (targetEventObj) {
        summaryParts.push(`Evento: ${targetEventObj.name}`);
      } else if (reassignModalLead.leadSourceType === 'event' && reassignModalLead.eventId) {
        summaryParts.push('Sin evento (General)');
      }

      const leadName = reassignModalLead.name;
      setReassignModalLead(null);
      setReassignPassword('');
      setShowReassignPassword(false);
      setReassignError(null);
      showToast(`"${leadName}" reasignado → ${summaryParts.join(' · ')}.`);
    } catch (err) {
      setReassignError(
        err instanceof Error ? err.message : 'No se pudo reasignar el prospecto.'
      );
    } finally {
      setReassignSubmitting(false);
    }
  };

  // --- Edit Prospect Details Modal helpers & handlers ---
  const editLeadOrgId = useMemo(() => {
    if (!editingLead) return '';
    if (editingLead.leaderAccountId) return editingLead.leaderAccountId;
    return resolveLeadAssignment(editingLead).leaderId || defaultLegacyLeaderId || '';
  }, [
    editingLead,
    modalReferrerById,
    modalReferrersPool,
    modalAccountsPool,
    allLeaderAccounts,
    isLiderRank,
    currentUser?.userId,
    defaultLegacyLeaderId,
  ]);

  const editScopedEvents = useMemo(() => {
    if (!editingLead) return [];
    return modalEventsPool.filter((ev) => {
      const isCurrentEvent = Boolean(editingLead.eventId) && ev.id === editingLead.eventId;
      if (ev.active === false && !isCurrentEvent) return false;
      if (!editLeadOrgId) return true;
      if (!ev.leaderAccountId) {
        return !defaultLegacyLeaderId || defaultLegacyLeaderId === editLeadOrgId || isCurrentEvent;
      }
      return ev.leaderAccountId === editLeadOrgId;
    });
  }, [editingLead, modalEventsPool, editLeadOrgId, defaultLegacyLeaderId]);

  const editEventSelectOptions = useMemo<DsbSelectOption[]>(
    () => [
      { value: '', label: 'Selecciona un evento...' },
      ...editScopedEvents.map((ev) => ({
        value: ev.id,
        label: `${ev.name}${ev.active === false ? ' (Inactivo)' : ''}${ev.eventDate ? ` · ${formatAppointmentDate(ev.eventDate)}` : ''}${ev.location ? ` (${ev.location})` : ''}`,
        icon: <EventTentIcon className="h-4 w-4" />,
      })),
    ],
    [editScopedEvents]
  );

  const editQualFilledCount = useMemo(() => {
    let count = 0;
    if (editWhoCooks) count += 1;
    if (editHouseholdWorkStatus) count += 1;
    if (editWaterSource) count += 1;
    if (editPreferredSlot) count += 1;
    if (editUsesGoldenTicket !== null) count += 1;
    if (editUsCredit || editUsCreditScore.trim()) count += 1;
    if (editRating !== null) count += 1;
    return count;
  }, [
    editWhoCooks,
    editHouseholdWorkStatus,
    editWaterSource,
    editPreferredSlot,
    editUsesGoldenTicket,
    editUsCredit,
    editUsCreditScore,
    editRating,
  ]);

  const handleToggleEditGoldenArticle = (articleValue: string) => {
    setEditError(null);
    setEditGoldenArticles((prev) => {
      if (prev.includes(articleValue)) {
        setEditGoldenMaxHint(false);
        return prev.filter((item) => item !== articleValue);
      }
      if (prev.length >= 2) {
        setEditGoldenMaxHint(true);
        return prev;
      }
      setEditGoldenMaxHint(false);
      return [...prev, articleValue];
    });
  };

  const openEditModal = (lead: Lead) => {
    if (!canEditLead(lead)) return;
    const q = lead.qualification;
    const initialGoldenArticles = resolveCanonicalGoldenArticles(q);
    const initialUsesGolden: boolean | null =
      typeof q?.usesGoldenTicket === 'boolean'
        ? q.usesGoldenTicket
        : initialGoldenArticles.length > 0
          ? true
          : null;
    const initialSourceType: LeadSourceType =
      lead.leadSourceType === 'event' || Boolean(lead.eventId) ? 'event' : 'general';

    setActionError(null);
    setEditName(lead.name || '');
    setEditPhone(lead.phone || '');
    setEditAddress(lead.address || '');
    setEditAddressCoords(q?.addressCoords ?? null);
    setEditSourceType(initialSourceType);
    setEditEventId(initialSourceType === 'event' ? lead.eventId || '' : '');
    setEditWhoCooks(q?.whoCooks ?? null);
    setEditHouseholdWorkStatus(
      q?.householdWorkStatus === 'ambos' || q?.householdWorkStatus === 'uno_solo'
        ? q.householdWorkStatus
        : null
    );
    setEditWaterSource(
      q?.waterSource === 'compran' || q?.waterSource === 'llave' ? q.waterSource : null
    );
    setEditPreferredSlot(q?.preferredTimeSlot ?? null);
    setEditUsesGoldenTicket(initialUsesGolden);
    setEditGoldenArticles(initialUsesGolden === true ? initialGoldenArticles : []);
    setEditGoldenMaxHint(false);
    const initialEditCredit: 'yes' | 'building' | 'no' | null =
      q?.usCreditEstablished === 'yes' ||
      q?.usCreditEstablished === 'building' ||
      q?.usCreditEstablished === 'no'
        ? q.usCreditEstablished
        : null;
    const initialEditScore =
      typeof q?.usCreditScore === 'number' &&
      Number.isFinite(q.usCreditScore) &&
      q.usCreditScore >= 300 &&
      q.usCreditScore <= 850
        ? String(Math.round(q.usCreditScore))
        : '';
    setEditUsCredit(initialEditCredit);
    setEditUsCreditScore(initialEditScore);
    const rawInitialRating = lead.telemarketingRating ?? q?.telemarketingRating ?? null;
    setEditRating(
      typeof rawInitialRating === 'number' &&
        Number.isInteger(rawInitialRating) &&
        rawInitialRating >= 1 &&
        rawInitialRating <= 5
        ? (rawInitialRating as TelemarketingRating)
        : null
    );
    setEditNotes(lead.notes || '');
    setEditQualExpanded(true);
    setEditError(null);
    setEditingLead(lead);
  };

  const closeEditModal = () => {
    if (editSubmitting) return;
    setEditError(null);
    setEditGoldenMaxHint(false);
    setEditingLead(null);
  };

  const handleSubmitEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingLead || editSubmitting || !canEditLead(editingLead)) return;

    const trimmedName = editName.trim();
    const trimmedPhone = editPhone.trim();
    const trimmedAddress = editAddress.trim();
    const trimmedNotes = editNotes.trim();

    if (trimmedName.length < 2) {
      setEditError('Ingresa el nombre completo del prospecto (mínimo 2 caracteres).');
      return;
    }
    const phoneDigits = trimmedPhone.replace(/\D/g, '');
    if (phoneDigits.length < 7) {
      setEditError('Ingresa un número de teléfono válido.');
      return;
    }
    if (editSourceType === 'event' && !editEventId) {
      setEditError('Selecciona el evento de origen o cambia a "Prospecto General".');
      return;
    }

    const trimmedEditScore = editUsCreditScore.trim();
    let parsedEditCreditScore: number | null = null;
    if (trimmedEditScore !== '') {
      const numericScore = Number(trimmedEditScore);
      if (!Number.isInteger(numericScore) || numericScore < 300 || numericScore > 850) {
        setEditError(
          'El puntaje de crédito de EE. UU. debe ser un número entero entre 300 y 850 (o déjalo vacío).'
        );
        return;
      }
      parsedEditCreditScore = numericScore;
    }
    const effectiveEditUsCredit: 'yes' | 'building' | 'no' | null =
      editUsCredit ??
      (parsedEditCreditScore !== null
        ? parsedEditCreditScore >= 680
          ? 'yes'
          : parsedEditCreditScore >= 580
            ? 'building'
            : 'no'
        : null);

    const resolvedGoldenArticles =
      editUsesGoldenTicket === true ? editGoldenArticles.slice(0, 2) : [];

    // Omit giftId/selectedGiftIds/selectedGifts so existing historical/QR gift data stays untouched
    const payload: EditLeadDetailsPayload = {
      name: trimmedName,
      phone: trimmedPhone,
      address: trimmedAddress,
      notes: trimmedNotes,
      leadSourceType: editSourceType,
      eventId: editSourceType === 'event' ? editEventId || null : null,
      qualification: {
        whoCooks: editWhoCooks,
        householdWorkStatus: editHouseholdWorkStatus,
        waterSource: editWaterSource,
        preferredTimeSlot: editPreferredSlot,
        usesGoldenTicket: editUsesGoldenTicket,
        goldenTicketArticles:
          editUsesGoldenTicket === true && resolvedGoldenArticles.length > 0
            ? resolvedGoldenArticles
            : null,
        usCreditEstablished: effectiveEditUsCredit,
        usCreditScore: parsedEditCreditScore,
        telemarketingRating: editRating,
        addressCoords: trimmedAddress ? editAddressCoords : null,
      },
    };

    setEditError(null);
    setEditSubmitting(true);
    try {
      const res = await editLeadDetails(editingLead.id, payload);
      if (res?.state) {
        onStateChange?.(res.state);
      }
      const updatedName = res?.lead?.name || trimmedName;
      setEditingLead(null);
      setEditError(null);
      setEditGoldenMaxHint(false);
      showToast(`Datos de "${updatedName}" actualizados correctamente.`);
    } catch (err) {
      setEditError(
        err instanceof Error ? err.message : 'No se pudieron guardar los cambios del prospecto.'
      );
    } finally {
      setEditSubmitting(false);
    }
  };

  // Options for Origin QR filter, Page Size, Events, and Gifts
  const originSelectOptions = useMemo<DsbSelectOption[]>(
    () => [
      { value: 'all', label: `Todos los orígenes (${leads.length})` },
      { value: 'organic', label: `Orgánico / Sin QR (${originFilterOptions.organicCount})` },
      ...originFilterOptions.partnerEntries.map((entry) => ({
        value: entry.value,
        label: `${entry.label} · ${entry.count}`,
        ...(entry.isEmbajador
          ? { icon: <AmbassadorEmblemIcon value={entry.emoji} className="h-4 w-4" /> }
          : {}),
      })),
      ...originFilterOptions.orphanEntries.map((entry) => ({
        value: entry.value,
        label: `QR ${entry.label} · ${entry.count}`,
      })),
    ],
    [leads.length, originFilterOptions]
  );

  const manualEventSelectOptions = useMemo<DsbSelectOption[]>(
    () => [
      { value: '', label: 'Selecciona un evento...' },
      ...modalActiveEvents.map((ev) => ({
        value: ev.id,
        label: `${ev.name}${ev.eventDate ? ` · ${formatAppointmentDate(ev.eventDate)}` : ''}${ev.location ? ` (${ev.location})` : ''}`,
        icon: <EventTentIcon className="h-4 w-4" />,
      })),
    ],
    [modalActiveEvents]
  );

  // Reset cascading selections if current value no longer belongs
  useEffect(() => {
    if (manualVendedorId && !cascadingVendedores.some((v) => v.id === manualVendedorId)) {
      setManualVendedorId('');
    }
  }, [manualVendedorId, cascadingVendedores]);

  useEffect(() => {
    if (manualEmbajadorId && !cascadingEmbajadores.some((e) => e.id === manualEmbajadorId)) {
      setManualEmbajadorId('');
    }
  }, [manualEmbajadorId, cascadingEmbajadores]);

  useEffect(() => {
    if (!isAiManager) return;
    if (manualEventId && !modalActiveEvents.some((ev) => ev.id === manualEventId)) {
      setManualEventId('');
    }
  }, [isAiManager, manualLeaderId, manualEventId, modalActiveEvents]);

  const todayYmd = getTodayYmd();

  const matchesLeadFilter = (lead: Lead, filterKey: KpiFilterKey): boolean => {
    const outcome: CallOutcome = lead.callOutcome ?? (lead.called ? 'scheduled' : 'pending');
    const lifecycleStatus = getAppointmentLifecycleStatus(lead, todayYmd);
    const rawPriority = lead.priorityLevel ?? lead.qualification?.priorityLevel ?? null;
    if (filterKey === 'not_interested') {
      return !isVendedor && lifecycleStatus === 'not_interested';
    }
    if (filterKey === 'all') {
      return lifecycleStatus !== 'not_interested';
    }
    if (filterKey === 'priority_1') {
      return (
        lifecycleStatus !== 'not_interested' &&
        (rawPriority === 1 || String(rawPriority) === '1')
      );
    }
    if (filterKey === 'priority_2') {
      return (
        lifecycleStatus !== 'not_interested' &&
        (rawPriority === 2 || String(rawPriority) === '2')
      );
    }
    if (filterKey === 'today_cita') {
      return lifecycleStatus === 'today';
    }
    if (filterKey === 'expired_cita') {
      return lifecycleStatus === 'expired';
    }
    if (filterKey === 'scheduled') {
      return lifecycleStatus === 'scheduled' || lifecycleStatus === 'today';
    }
    if (filterKey === 'pending') {
      return isVendedor
        ? !isLeadReadyForVendedor(lead) && lifecycleStatus === 'unscheduled'
        : lifecycleStatus === 'unscheduled';
    }
    if (filterKey === 'reposo') {
      return isVendedor
        ? !isLeadReadyForVendedor(lead) && lifecycleStatus === 'reposo'
        : lifecycleStatus === 'reposo';
    }
    if (filterKey === 'demo') return leadHasDemo(lead);
    if (filterKey === 'orden') return leadHasOrder(lead);
    if (filterKey === 'ambas') {
      return lead.category === 'ambas' || (leadHasDemo(lead) && leadHasOrder(lead));
    }
    if (filterKey === 'pending_verify') {
      return leadHasOrder(lead) && lead.orderVerificationStatus !== 'verified';
    }
    if (lifecycleStatus === 'not_interested') return false;
    if (filterKey === 'vip') return lead.qualification?.tier === 'alto';
    if (filterKey === 'client') return isClientLead(lead) === true;
    if (filterKey === 'non_client') return isClientLead(lead) === false;
    if (filterKey === 'called') return Boolean(lead.called);
    if (filterKey === 'cita') {
      return (
        !leadHasDemo(lead) &&
        !leadHasOrder(lead) &&
        (lead.category === 'cita' ||
          (outcome === 'scheduled' && Boolean((lead.appointmentDate || '').trim())))
      );
    }
    return true;
  };

  const vendedorPillCounts = useMemo<Record<KpiFilterKey, number>>(() => {
    const counts: Record<KpiFilterKey, number> = {
      all: 0,
      vip: 0,
      priority_1: 0,
      priority_2: 0,
      client: 0,
      non_client: 0,
      pending: 0,
      called: 0,
      scheduled: 0,
      today_cita: 0,
      expired_cita: 0,
      reposo: 0,
      not_interested: 0,
      cita: 0,
      demo: 0,
      orden: 0,
      ambas: 0,
      pending_verify: 0,
    };
    if (!isVendedor) return counts;
    for (const lead of leads) {
      if (matchesLeadFilter(lead, 'all')) counts.all += 1;
      if (matchesLeadFilter(lead, 'vip')) counts.vip += 1;
      if (matchesLeadFilter(lead, 'priority_1')) counts.priority_1 += 1;
      if (matchesLeadFilter(lead, 'priority_2')) counts.priority_2 += 1;
      if (matchesLeadFilter(lead, 'pending')) counts.pending += 1;
      if (matchesLeadFilter(lead, 'scheduled')) counts.scheduled += 1;
      if (matchesLeadFilter(lead, 'today_cita')) counts.today_cita += 1;
      if (matchesLeadFilter(lead, 'expired_cita')) counts.expired_cita += 1;
      if (matchesLeadFilter(lead, 'reposo')) counts.reposo += 1;
      if (matchesLeadFilter(lead, 'cita')) counts.cita += 1;
      if (matchesLeadFilter(lead, 'demo')) counts.demo += 1;
      if (matchesLeadFilter(lead, 'orden')) counts.orden += 1;
      if (matchesLeadFilter(lead, 'ambas')) counts.ambas += 1;
      if (matchesLeadFilter(lead, 'pending_verify')) counts.pending_verify += 1;
    }
    return counts;
  }, [isVendedor, leads, todayYmd]);

  const filteredLeads = useMemo(() => {
    const q = search.trim().toLowerCase();
    const rawCodeQuery = q.replace(/^#/, '');
    return leads.filter((lead) => {
      if (!matchesLeadFilter(lead, activeFilter)) return false;

      if (!hideOriginFilter && originFilter !== 'all') {
        const ref = resolveLeadReferral(lead);
        if (originFilter === 'organic') {
          if (ref !== null) return false;
        } else if (originFilter.startsWith('partner:')) {
          const targetId = originFilter.slice('partner:'.length);
          const targetPartner = referrerById.get(targetId);
          const matchesId = ref?.partnerId === targetId;
          const matchesCode =
            Boolean(targetPartner) &&
            Boolean(ref?.code) &&
            ref?.code === targetPartner!.code.trim().toUpperCase();
          if (!matchesId && !matchesCode) return false;
        } else if (originFilter.startsWith('code:')) {
          const targetCode = originFilter.slice('code:'.length);
          if (!ref || ref.code !== targetCode) return false;
        }
      }

      if (!q) return true;
      const claimLower = (lead.claimCode || '').toLowerCase();
      const claimDigits = claimLower.replace(/^otn-/, '');
      const refInfo = resolveLeadReferral(lead);
      const reposoReasonLower = getLeadReposoReason(lead).toLowerCase();
      const allGiftNamesLower = formatLeadGiftNames(lead, gifts).toLowerCase();
      const goldenArticlesLower = (
        Array.isArray(lead.qualification?.goldenTicketArticles) &&
        lead.qualification.goldenTicketArticles.length > 0
          ? lead.qualification.goldenTicketArticles.join(' ')
          : lead.qualification?.goldenTicketArticle || ''
      ).toLowerCase();
      const tmNoteLower = (
        lead.telemarketingNote ||
        lead.qualification?.telemarketingNote ||
        ''
      ).toLowerCase();
      const notInterestedReasonLower = getLeadNotInterestedReason(lead).toLowerCase();
      return (
        lead.name.toLowerCase().includes(q) ||
        lead.phone.toLowerCase().includes(q) ||
        (lead.address || '').toLowerCase().includes(q) ||
        (lead.eventName || '').toLowerCase().includes(q) ||
        claimLower.includes(rawCodeQuery) ||
        claimDigits.includes(rawCodeQuery) ||
        allGiftNamesLower.includes(q) ||
        (lead.giftName || '').toLowerCase().includes(q) ||
        (refInfo?.code || '').toLowerCase().includes(q) ||
        (refInfo?.name || '').toLowerCase().includes(q) ||
        goldenArticlesLower.includes(q) ||
        reposoReasonLower.includes(q) ||
        tmNoteLower.includes(q) ||
        notInterestedReasonLower.includes(q)
      );
    });
  }, [leads, gifts, activeFilter, originFilter, search, referrerById, referrerByCode, hideOriginFilter, isVendedor, todayYmd]);

  const activeCalendarDates = useMemo(() => {
    if (Array.isArray(appointmentDatesFilter) && appointmentDatesFilter.length > 0) {
      return appointmentDatesFilter.filter((d) => typeof d === 'string' && d.trim().length > 0);
    }
    if (appointmentDateFilter && appointmentDateFilter.trim()) {
      return [appointmentDateFilter.trim()];
    }
    return [];
  }, [appointmentDatesFilter, appointmentDateFilter]);

  const appointmentDatesKey = useMemo(
    () => activeCalendarDates.join(','),
    [activeCalendarDates]
  );

  useEffect(() => {
    setVisibleLimit(getDefaultVisibleLimit());
  }, [activeFilter, search, originFilter, appointmentDateFilter, appointmentDatesKey]);

  const displayedLeads = useMemo(
    () => filteredLeads.slice(0, visibleLimit),
    [filteredLeads, visibleLimit]
  );
  const remainingLeadsCount = Math.max(0, filteredLeads.length - displayedLeads.length);

  const toggleCompactRowExpanded = (leadId: string) => {
    setExpandedCompactIds((prev) => ({ ...prev, [leadId]: !prev[leadId] }));
  };

  const handleVerifyOrder = async (lead: Lead) => {
    if (!isLeader || verifyingLeadId) return;
    setActionError(null);
    setVerifyingLeadId(lead.id);
    try {
      await onUpdateLead(lead.id, { verifyOrder: true });
      showToast(`Orden de "${lead.name}" verificada correctamente.`);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'No se pudo verificar la orden.');
    } finally {
      setVerifyingLeadId(null);
    }
  };

  // Stage 1: Open Mandatory Calendar Modal to schedule or reschedule Cita (Propietario & AI Manager)
  const handleOpenCitaModal = (lead: Lead) => {
    if (!isLeader || updatingStatusLeadId || citaModalSaving) return;
    setActionError(null);
    setCitaModalError(null);
    const isExpired = getAppointmentLifecycleStatus(lead, todayYmd) === 'expired';
    setCitaModalDate(isExpired ? todayYmd : (lead.appointmentDate ?? null));
    setCitaModalSlot(lead.appointmentSlot ?? lead.qualification?.preferredTimeSlot ?? null);
    setCitaModalTime(lead.appointmentTime ?? lead.qualification?.appointmentTime ?? null);
    setCitaModalLead(lead);
  };

  const handleCloseCitaModal = () => {
    if (citaModalSaving) return;
    setCitaModalError(null);
    setCitaModalLead(null);
  };

  const handleConfirmCitaModal = async () => {
    if (!citaModalLead || citaModalSaving) return;
    if (!citaModalDate || !citaModalSlot) {
      setCitaModalError('Selecciona fecha y franja horaria obligatorias para agendar la cita.');
      return;
    }
    const targetLead = citaModalLead;
    const wasAlreadyScheduled =
      (targetLead.callOutcome ?? (targetLead.called ? 'scheduled' : 'pending')) === 'scheduled';
    setCitaModalError(null);
    setCitaModalSaving(true);
    setUpdatingStatusLeadId(targetLead.id);
    try {
      await onUpdateLead(targetLead.id, {
        callOutcome: 'scheduled',
        appointmentDate: citaModalDate,
        appointmentSlot: citaModalSlot,
        appointmentTime: citaModalTime || null,
      });
      setLockedHintId(null);
      setCitaModalLead(null);
      const formattedTime = formatAppointmentTime(citaModalTime);
      const timeSuffix = formattedTime ? ` · ${formattedTime}` : '';
      showToast(
        wasAlreadyScheduled
          ? `Cita reprogramada para "${targetLead.name}" (${formatAppointmentDate(citaModalDate)} · ${formatTimeSlot(citaModalSlot)}${timeSuffix}).`
          : `Cita agendada para "${targetLead.name}" (${formatAppointmentDate(citaModalDate)} · ${formatTimeSlot(citaModalSlot)}${timeSuffix}) · Ahora puedes marcar Demo y/o Orden.`
      );
    } catch (err) {
      setCitaModalError(
        err instanceof Error ? err.message : 'No se pudo agendar la cita del prospecto.'
      );
    } finally {
      setCitaModalSaving(false);
      setUpdatingStatusLeadId(null);
    }
  };

  // Stage 1: Set prospect to En Reposo (not_scheduled -> orange)
  const handleSetStageReposo = async (lead: Lead) => {
    if (!isLeader || updatingStatusLeadId) return;
    const outcome: CallOutcome = lead.callOutcome ?? (lead.called ? 'scheduled' : 'pending');
    const hasOrder = leadHasOrder(lead);
    if (outcome === 'not_scheduled' && !hasOrder && !leadHasDemo(lead)) return;

    // If lead has an active Order, require Propietario / AI Manager password (unless AI Manager)
    if (hasOrder && !isAiManager) {
      setActionError(null);
      setLeaderPassword('');
      setShowLeaderPassword(false);
      setLeaderError(null);
      setLeaderRevertModal({
        lead,
        mode: 'move_to_reposo',
        requirePassword: true,
      });
      return;
    }

    setActionError(null);
    setUpdatingStatusLeadId(lead.id);
    try {
      await onUpdateLead(lead.id, {
        callOutcome: 'not_scheduled',
        ...(hasOrder ? { hasOrder: false, hasDemo: false } : {}),
      });
      setLockedHintId(null);
      showToast(`"${lead.name}" movido a En Reposo.`);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'No se pudo mover a En Reposo.');
    } finally {
      setUpdatingStatusLeadId(null);
    }
  };

  // Stage 2: Independent [✓] Demo checkbox (FREE for Vendedor, Propietario & AI Manager — no password!)
  const handleToggleDemoCheckbox = async (lead: Lead) => {
    if (updatingStatusLeadId) return;
    if (isVendedor && !isLeadReadyForVendedor(lead)) return;
    if (isVendedor && isAppointmentExpiredForVendedor(lead, todayYmd)) return;
    const outcome: CallOutcome = lead.callOutcome ?? (lead.called ? 'scheduled' : 'pending');
    const isDemoChecked = leadHasDemo(lead);
    const inCitaStage =
      outcome === 'scheduled' ||
      leadHasDemo(lead) ||
      leadHasOrder(lead) ||
      lead.category !== 'none';

    if (!inCitaStage && !isAiManager) {
      setLockedHintId(lead.id);
      window.setTimeout(() => setLockedHintId((cur) => (cur === lead.id ? null : cur)), 2400);
      return;
    }

    setActionError(null);
    setUpdatingStatusLeadId(lead.id);
    try {
      await onUpdateLead(lead.id, { hasDemo: !isDemoChecked });
      setLockedHintId(null);
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'No se pudo actualizar el estado de Demo.'
      );
    } finally {
      setUpdatingStatusLeadId(null);
    }
  };

  // Stage 2: Independent [✓] Orden checkbox
  const handleToggleOrderCheckbox = (lead: Lead) => {
    if (updatingStatusLeadId) return;
    if (isVendedor && !isLeadReadyForVendedor(lead)) return;
    if (isVendedor && isAppointmentExpiredForVendedor(lead, todayYmd)) return;
    const outcome: CallOutcome = lead.callOutcome ?? (lead.called ? 'scheduled' : 'pending');
    const isOrderChecked = leadHasOrder(lead);
    const inCitaStage =
      outcome === 'scheduled' ||
      leadHasDemo(lead) ||
      leadHasOrder(lead) ||
      lead.category !== 'none';

    if (!inCitaStage && !isAiManager) {
      setLockedHintId(lead.id);
      window.setTimeout(() => setLockedHintId((cur) => (cur === lead.id ? null : cur)), 2400);
      return;
    }

    if (!isOrderChecked) {
      // Unchecked -> Open Order Amount + optional note confirmation modal
      setActionError(null);
      setConfirmError(null);
      setConfirmNotes(lead.notes || '');
      setConfirmOrderAmount(String(lead.orderAmount ?? defaultTicketAmount));
      setConfirmOrderModal({ lead });
      return;
    }

    // Checked -> Open verification modal to uncheck Orden
    // AI Manager can confirm directly without password; Propietario & Vendedor require Propietario / AI Manager password
    setActionError(null);
    setLeaderPassword('');
    setShowLeaderPassword(false);
    setLeaderError(null);
    setLeaderRevertModal({
      lead,
      mode: 'uncheck_order',
      requirePassword: !isAiManager,
    });
  };

  const handleImmediateAiReactivate = async (lead: Lead) => {
    if (updatingStatusLeadId) return;
    setActionError(null);
    setUpdatingStatusLeadId(lead.id);
    try {
      await onUpdateLead(lead.id, {
        category: 'none',
        hasDemo: false,
        hasOrder: false,
        orderVerificationStatus: 'none',
        promoCodeInvalidated: false,
        sellerLocked: false,
        orderAmount: null,
      });
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'No se pudo revertir el estado del prospecto.'
      );
    } finally {
      setUpdatingStatusLeadId(null);
    }
  };

  const handleOpenReactivateModal = (lead: Lead) => {
    if (isAiManager) {
      void handleImmediateAiReactivate(lead);
      return;
    }
    if (!isLeader) return;
    setActionError(null);
    setLeaderPassword('');
    setShowLeaderPassword(false);
    setLeaderError(null);
    setLeaderRevertModal({
      lead,
      mode: 'reactivate_code',
      requirePassword: true,
    });
  };

  const handleConfirmOrderAssign = async () => {
    if (!confirmOrderModal || confirmLoading) return;
    const { lead } = confirmOrderModal;
    if (isVendedor && !isLeadReadyForVendedor(lead)) return;
    if (isVendedor && isAppointmentExpiredForVendedor(lead, todayYmd)) return;
    const trimmedAmount = confirmOrderAmount.trim();
    const parsed = trimmedAmount === '' ? defaultTicketAmount : Number(trimmedAmount);
    if (!Number.isFinite(parsed) || parsed <= 0) {
      setConfirmError('Ingresa un monto de orden válido (mayor a 0).');
      return;
    }

    setConfirmError(null);
    setConfirmLoading(true);
    try {
      const trimmedNotes = confirmNotes.trim();
      await onUpdateLead(lead.id, {
        hasOrder: true,
        orderAmount: parsed,
        ...(trimmedNotes !== (lead.notes || '').trim() ? { notes: trimmedNotes } : {}),
        confirmLock: true,
      });
      setAmountDraft((prev) => {
        if (!(lead.id in prev)) return prev;
        const next = { ...prev };
        delete next[lead.id];
        return next;
      });
      setExpandedNotesId((cur) => (cur === lead.id ? null : cur));
      setConfirmDeleteId((cur) => (cur === lead.id ? null : cur));
      setConfirmOrderModal(null);
      showToast(
        `Orden registrada para "${lead.name}" · Pendiente de verificación del ${authRankLabel}.`
      );
    } catch (err) {
      setConfirmError(
        err instanceof Error ? err.message : 'No se pudo confirmar la orden.'
      );
    } finally {
      setConfirmLoading(false);
    }
  };

  const handleSubmitLeaderRevert = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!leaderRevertModal || leaderLoading) return;
    const { lead, mode, requirePassword } = leaderRevertModal;
    if (isVendedor && !isLeadReadyForVendedor(lead)) return;
    if (isVendedor && isAppointmentExpiredForVendedor(lead, todayYmd)) return;
    if (requirePassword && !leaderPassword) {
      setLeaderError(
        isLiderRank
          ? 'Ingresa tu contraseña de Propietario o la de AI Manager.'
          : isDistribuidor
            ? 'Ingresa tu contraseña de Distribuidor o la de AI Manager.'
            : 'Ingresa la contraseña del Propietario/Distribuidor encargado o del AI Manager.'
      );
      return;
    }
    setLeaderError(null);
    setLeaderLoading(true);
    try {
      const passwordField = leaderPassword ? { adminPassword: leaderPassword } : {};
      if (mode === 'uncheck_order') {
        await onUpdateLead(lead.id, {
          hasOrder: false,
          ...passwordField,
        });
        showToast(`Orden desmarcada para "${lead.name}".`);
      } else if (mode === 'move_to_reposo') {
        await onUpdateLead(lead.id, {
          callOutcome: 'not_scheduled',
          hasOrder: false,
          hasDemo: false,
          ...passwordField,
        });
        showToast(`"${lead.name}" movido a En Reposo.`);
      } else {
        await onUpdateLead(lead.id, {
          category: 'none',
          hasDemo: false,
          hasOrder: false,
          ...(isVendedor
            ? { orderAmount: null }
            : {
                orderVerificationStatus: 'none',
                promoCodeInvalidated: false,
                sellerLocked: false,
                orderAmount: null,
              }),
          ...passwordField,
        });
        showToast(`Estado revertido y código reactivado para "${lead.name}".`);
      }
      setLeaderPassword('');
      setLeaderRevertModal(null);
    } catch (err) {
      setLeaderError(
        err instanceof Error ? err.message : 'Contraseña incorrecta o error de autorización.'
      );
    } finally {
      setLeaderLoading(false);
    }
  };

  const handleSaveOrderAmount = async (lead: Lead) => {
    if (savingOrderAmountId) return;
    if (isVendedor && !isLeadReadyForVendedor(lead)) return;
    if (isVendedor && isAppointmentExpiredForVendedor(lead, todayYmd)) return;
    if (lead.orderAmount !== null && lead.orderAmount !== undefined) return;
    const raw = amountDraft[lead.id] ?? String(defaultTicketAmount);
    const parsed = Number(raw);
    if (!Number.isFinite(parsed) || parsed <= 0) {
      setActionError('Ingresa un monto de orden válido (mayor a 0).');
      return;
    }
    setActionError(null);
    setSavingOrderAmountId(lead.id);
    try {
      await onUpdateLead(lead.id, { orderAmount: parsed });
      setAmountDraft((prev) => {
        if (!(lead.id in prev)) return prev;
        const next = { ...prev };
        delete next[lead.id];
        return next;
      });
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'No se pudo guardar el monto de la orden.');
    } finally {
      setSavingOrderAmountId(null);
    }
  };

  const handleSaveNotes = async (lead: Lead) => {
    if (isVendedor) return;
    const isLocked =
      Boolean(lead.sellerLocked) ||
      lead.category !== 'none' ||
      isPromoCodeInvalidated(lead);
    if (isLocked) return;
    const nextNotes = notesDraft[lead.id] ?? lead.notes;
    setActionError(null);
    try {
      await onUpdateLead(lead.id, { notes: nextNotes });
      setExpandedNotesId(null);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'No se pudo guardar la nota.');
    }
  };

  const handleExportCsv = () => {
    const headers = [
      'Nombre',
      'Telefono',
      'Direccion',
      'OrigenTipo',
      'Evento',
      'Nivel de prioridad',
      'Canal (QR/Manual/Web)',
      'EstatusCita',
      'FechaCita',
      'FranjaCita',
      'HoraCita',
      'EnCaliente',
      'Regalos',
      'Codigo',
      'Calificacion',
      'CalificacionTM',
      'Puntaje',
      'QuienCocina',
      'TrabajoEnCasa',
      'ConsumoDeAgua',
      'HorarioDisponible',
      'TomaDecisiones',
      'BoletoDorado',
      'ArticuloBoletoDorado',
      'CreditoEEUU',
      'PuntajeCreditoEEUU',
      'EstadoMarca',
      'Llamado',
      'MotivoReposo',
      'MotivoNoInteresado',
      'Nota de Telemarketing',
      'Categoria',
      'TieneDemo',
      'TieneOrden',
      'VerificacionOrden',
      'MontoOrden',
      'OrigenQR',
      'CodigoReferido',
      'Fecha',
      'Notas',
    ];
    const rows = filteredLeads.map((l) => {
      const refInfo = resolveLeadReferral(l);
      const goldenExport = resolveCanonicalGoldenArticles(l.qualification).join(' + ');
      const reposoReasonExport = getLeadReposoReason(l);
      const notInterestedReasonExport = getLeadNotInterestedReason(l);
      const lifecycleLabelExport = getAppointmentStatusMeta(
        getAppointmentLifecycleStatus(l, todayYmd)
      ).label;
      const allGiftsExport = formatLeadGiftNames(l, gifts);
      const brandParts: string[] = [];
      if (typeof l.qualification?.isClient === 'boolean') {
        brandParts.push(l.qualification.isClient ? 'Es cliente' : 'No es cliente');
      }
      if (typeof l.qualification?.knowsBrand === 'boolean') {
        brandParts.push(
          l.qualification.knowsBrand ? 'Conoce Royal Prestige' : 'No conocía la marca'
        );
      }
      const brandExport = brandParts.join(' · ');
      const rawPriority = l.priorityLevel ?? l.qualification?.priorityLevel ?? null;
      const priorityExport =
        rawPriority === 1 || String(rawPriority) === '1'
          ? 'Nivel 1 (Alta)'
          : rawPriority === 2 || String(rawPriority) === '2'
            ? 'Nivel 2 (Estándar)'
            : '';
      const rawChannel = l.captureChannel ?? l.qualification?.captureChannel ?? null;
      const channelExport =
        rawChannel === 'qr'
          ? 'Por QR'
          : rawChannel === 'manual'
            ? 'Manual'
            : rawChannel === 'web'
              ? 'Web'
              : (l.referralCode || '').trim()
                ? 'Por QR'
                : '';
      const tmNoteExport = (l.telemarketingNote || l.qualification?.telemarketingNote || '').trim();
      const rawTmRating = l.telemarketingRating ?? l.qualification?.telemarketingRating ?? null;
      const tmRatingExport =
        typeof rawTmRating === 'number' &&
        Number.isInteger(rawTmRating) &&
        rawTmRating >= 1 &&
        rawTmRating <= 5
          ? TELEMARKETING_RATING_CSV_LABELS[rawTmRating as TelemarketingRating]
          : '';
      const cells: Array<unknown> = [
        l.name || '',
        l.phone || '',
        l.address || '',
        l.leadSourceType === 'event' ? 'Evento' : 'General',
        l.eventName || '',
        priorityExport,
        channelExport,
        lifecycleLabelExport,
        l.appointmentDate || '',
        formatTimeSlot(l.appointmentSlot),
        formatAppointmentTime(l.appointmentTime || l.qualification?.appointmentTime),
        Boolean(l.scheduledInHot || l.qualification?.scheduledInHot) ? 'Si' : 'No',
        allGiftsExport,
        l.claimCode || '',
        l.qualification?.tier || '',
        tmRatingExport,
        l.qualification?.score ?? '',
        formatWhoCooksCsv(l.qualification?.whoCooks),
        formatHouseholdWorkCsv(l.qualification?.householdWorkStatus),
        formatWaterSourceCsv(l.qualification?.waterSource),
        formatTimeSlot(l.qualification?.preferredTimeSlot),
        formatWhoCooksCsv(l.qualification?.decisionMaker),
        l.qualification?.usesGoldenTicket === true
          ? 'Sí'
          : l.qualification?.usesGoldenTicket === false
            ? 'No'
            : '',
        goldenExport,
        l.qualification?.usCreditEstablished === 'yes'
          ? 'Establecido'
          : l.qualification?.usCreditEstablished === 'building'
            ? 'En construcción'
            : l.qualification?.usCreditEstablished === 'no'
              ? 'Sin historial'
              : l.qualification?.usCreditLabel || '',
        l.qualification?.usCreditScore ?? '',
        brandExport,
        l.called ? 'Si' : 'No',
        reposoReasonExport,
        notInterestedReasonExport,
        tmNoteExport,
        l.category,
        leadHasDemo(l) ? 'Si' : 'No',
        leadHasOrder(l) ? 'Si' : 'No',
        l.orderVerificationStatus || 'none',
        l.orderAmount ?? '',
        refInfo?.name || (refInfo ? 'QR' : 'Orgánico'),
        refInfo?.code || '',
        l.createdAt || '',
        l.notes || '',
      ];
      return cells.map(sanitizeCsvCell);
    });
    const csv = [
      headers.map(sanitizeCsvCell).join(','),
      ...rows.map((r) => r.join(',')),
    ].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `prospectos-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleDeleteLeadClick = async (leadId: string, adminPassword?: string) => {
    if (!onDeleteLead || deletingLeadId) return;
    setActionError(null);
    setDeletingLeadId(leadId);
    try {
      await onDeleteLead(leadId, adminPassword);
      setConfirmDeleteId((cur) => (cur === leadId ? null : cur));
      setDeleteModalLead((cur) => (cur?.id === leadId ? null : cur));
      setDeleteModalPassword('');
      setDeleteModalError(null);
      showToast('Prospecto eliminado correctamente.');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'No se pudo eliminar el prospecto.';
      if (deleteModalLead && deleteModalLead.id === leadId) {
        setDeleteModalError(msg);
      } else {
        setActionError(msg);
      }
    } finally {
      setDeletingLeadId(null);
    }
  };

  const openDeleteLeadFlow = (lead: Lead) => {
    if (!isLeader || !onDeleteLead) return;
    if (isAiManager) {
      setConfirmDeleteId(lead.id);
      return;
    }
    setDeleteModalError(null);
    setDeleteModalPassword('');
    setShowDeleteModalPassword(false);
    setDeleteModalLead(lead);
  };

  const handleSubmitLeaderDeleteModal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!deleteModalLead || deletingLeadId) return;
    if (!deleteModalPassword.trim()) {
      setDeleteModalError(
        isLiderRank
          ? 'Ingresa tu contraseña de Propietario o la de AI Manager.'
          : 'Ingresa tu contraseña de Distribuidor o la de AI Manager.'
      );
      return;
    }
    await handleDeleteLeadClick(deleteModalLead.id, deleteModalPassword);
  };

  const handleCreateInlineEvent = async () => {
    if (!onCreateEvent || creatingEvent) return;
    const cleanName = newEventName.trim();
    if (cleanName.length < 2) {
      setCreateEventError('Ingresa un nombre válido para el evento (mínimo 2 caracteres).');
      return;
    }
    if (isAiManager && activeLeaders.length > 0 && !manualLeaderId) {
      setCreateEventError('Selecciona primero el Propietario o Distribuidor asignado para este evento.');
      return;
    }
    setCreateEventError(null);
    setCreatingEvent(true);
    try {
      const created = await onCreateEvent({
        name: cleanName,
        eventDate: newEventDate.trim() || null,
        location: newEventLocation.trim() || null,
        ...(isAiManager && manualLeaderId ? { leaderAccountId: manualLeaderId } : {}),
      });
      if (created?.id) {
        setManualEventId(created.id);
      }
      setNewEventName('');
      setNewEventDate('');
      setNewEventLocation('');
      setCreateEventOpen(false);
    } catch (err) {
      setCreateEventError(
        err instanceof Error ? err.message : 'No se pudo crear el evento.'
      );
    } finally {
      setCreatingEvent(false);
    }
  };

  const resetManualForm = () => {
    setManualLeaderId(defaultManualLeaderId);
    setManualVendedorId('');
    setManualEmbajadorId('');
    setManualSourceType('general');
    setManualEventId('');
    setManualName('');
    setManualPhone('');
    setManualAddress('');
    setManualAddressCoords(null);
    setManualWhoCooks(null);
    setManualHouseholdWorkStatus(null);
    setManualWaterSource(null);
    setManualPreferredSlot(null);
    setManualUsesGoldenTicket(null);
    setManualGoldenArticles([]);
    setManualGoldenMaxHint(false);
    setManualUsCredit(null);
    setManualUsCreditScore('');
    setManualRating(null);
    setManualNotes('');
    setManualScheduleNow(false);
    setManualApptDate(null);
    setManualApptSlot(null);
    setManualApptTime(null);
    setManualError(null);
    setCreateEventOpen(false);
    setNewEventName('');
    setNewEventDate('');
    setNewEventLocation('');
    setCreateEventError(null);
  };

  const handleToggleManualGoldenArticle = (articleValue: string) => {
    setManualGoldenArticles((prev) => {
      if (prev.includes(articleValue)) {
        setManualGoldenMaxHint(false);
        return prev.filter((item) => item !== articleValue);
      }
      if (prev.length >= 2) {
        setManualGoldenMaxHint(true);
        window.setTimeout(() => setManualGoldenMaxHint(false), 3200);
        return prev;
      }
      setManualGoldenMaxHint(false);
      return [...prev, articleValue];
    });
  };

  const closeManualModal = () => {
    if (manualSubmitting) return;
    resetManualForm();
    setManualOpen(false);
  };

  const handleManualSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!onCreateManualLead || manualSubmitting) return;
    setManualError(null);
    if (isAiManager && activeLeaders.length > 0 && !manualLeaderId) {
      setManualError('Selecciona el Propietario o Distribuidor asignado para este prospecto.');
      return;
    }
    if (manualName.trim().length < 2) {
      setManualError('Ingresa un nombre completo válido (mínimo 2 caracteres).');
      return;
    }
    if (manualPhone.replace(/\D/g, '').length < 7) {
      setManualError('Ingresa un número de teléfono válido (mínimo 7 dígitos).');
      return;
    }
    if (manualSourceType === 'event' && !manualEventId) {
      setManualError('Selecciona el evento de origen o cambia a "Prospecto General".');
      return;
    }
    if (manualScheduleNow && (!manualApptDate || !manualApptSlot)) {
      setManualError('Selecciona fecha y franja horaria para agendar la cita en caliente.');
      return;
    }

    const chosenEvent =
      manualSourceType === 'event'
        ? modalEventsPool.find((ev) => ev.id === manualEventId) || null
        : null;

    let resolvedReferrerId: string | null = null;
    let resolvedReferralCode: string | null = null;

    if (manualEmbajadorId) {
      const chosenEmbajador =
        cascadingEmbajadores.find((r) => r.id === manualEmbajadorId) ||
        modalReferrerById.get(manualEmbajadorId) ||
        null;
      resolvedReferrerId = chosenEmbajador?.id ?? null;
      resolvedReferralCode = chosenEmbajador ? normalizeCode(chosenEmbajador.code) || null : null;
    } else if (isVendedor) {
      resolvedReferrerId = vendedorOwnReferrer?.id ?? null;
      resolvedReferralCode =
        vendedorOwnTag || normalizeCode(vendedorOwnReferrer?.code) || null;
    } else if (selectedManualVendedor) {
      const vendedorTagNorm = normalizeCode(selectedManualVendedor.tag);
      const vendedorPartner =
        modalReferrersPool.find(
          (ref) =>
            ref.partnerType !== 'embajador' &&
            (ref.accountId === selectedManualVendedor.id ||
              (selectedManualVendedor.referrerId && ref.id === selectedManualVendedor.referrerId) ||
              (Boolean(vendedorTagNorm) && normalizeCode(ref.code) === vendedorTagNorm))
        ) || null;
      resolvedReferrerId = vendedorPartner?.id ?? selectedManualVendedor.referrerId ?? null;
      resolvedReferralCode =
        (vendedorPartner ? normalizeCode(vendedorPartner.code) : '') || vendedorTagNorm || null;
    }

    const trimmedManualScore = manualUsCreditScore.trim();
    let parsedManualCreditScore: number | null = null;
    if (trimmedManualScore !== '') {
      const numericScore = Number(trimmedManualScore);
      if (!Number.isInteger(numericScore) || numericScore < 300 || numericScore > 850) {
        setManualError(
          'El puntaje de crédito de EE. UU. debe ser un número entero entre 300 y 850 (o déjalo vacío).'
        );
        return;
      }
      parsedManualCreditScore = numericScore;
    }
    const effectiveManualUsCredit: 'yes' | 'building' | 'no' | null =
      manualUsCredit ??
      (parsedManualCreditScore !== null
        ? parsedManualCreditScore >= 680
          ? 'yes'
          : parsedManualCreditScore >= 580
            ? 'building'
            : 'no'
        : null);
    const manualUsCreditLabel =
      effectiveManualUsCredit === 'yes'
        ? 'Crédito establecido en EE. UU.'
        : effectiveManualUsCredit === 'building'
          ? 'Construyendo crédito en EE. UU.'
          : effectiveManualUsCredit === 'no'
            ? 'Sin crédito establecido en EE. UU.'
            : undefined;

    const resolvedGoldenArticles =
      manualUsesGoldenTicket === true ? manualGoldenArticles.slice(0, 2) : [];
    const resolvedGoldenArticle =
      resolvedGoldenArticles.length > 0 ? resolvedGoldenArticles.join(' + ') : null;

    const hasAnyQualField =
      manualWhoCooks !== null ||
      manualHouseholdWorkStatus !== null ||
      manualWaterSource !== null ||
      manualPreferredSlot !== null ||
      manualUsesGoldenTicket !== null ||
      resolvedGoldenArticles.length > 0 ||
      effectiveManualUsCredit !== null ||
      parsedManualCreditScore !== null ||
      manualRating !== null ||
      manualAddressCoords !== null;

    const qualificationPayload: Partial<LeadQualification> | null = hasAnyQualField
      ? {
          whoCooks: manualWhoCooks,
          householdWorkStatus: manualHouseholdWorkStatus,
          waterSource: manualWaterSource,
          preferredTimeSlot: manualPreferredSlot,
          usesGoldenTicket: manualUsesGoldenTicket,
          goldenTicketArticles: resolvedGoldenArticles.length > 0 ? resolvedGoldenArticles : null,
          goldenTicketArticle: resolvedGoldenArticle,
          ...(effectiveManualUsCredit !== null
            ? { usCreditEstablished: effectiveManualUsCredit, usCreditLabel: manualUsCreditLabel }
            : {}),
          ...(parsedManualCreditScore !== null ? { usCreditScore: parsedManualCreditScore } : {}),
          ...(manualRating !== null ? { telemarketingRating: manualRating } : {}),
          ...(manualAddressCoords ? { addressCoords: manualAddressCoords } : {}),
        }
      : null;

    const createdName = manualName.trim();
    const isHotScheduleSubmit = manualScheduleNow;
    const submittedApptDate = isHotScheduleSubmit ? manualApptDate : null;
    const submittedApptSlot = isHotScheduleSubmit ? manualApptSlot : null;
    const submittedApptTime = isHotScheduleSubmit ? manualApptTime || null : null;

    setManualSubmitting(true);
    try {
      await onCreateManualLead({
        name: createdName,
        phone: manualPhone.trim(),
        address: manualAddress.trim(),
        giftId: '',
        selectedGiftIds: [],
        selectedGifts: [],
        referrerId: resolvedReferrerId,
        referralCode: resolvedReferralCode,
        ...(isAiManager && manualLeaderId ? { leaderAccountId: manualLeaderId } : {}),
        leadSourceType: manualSourceType,
        eventId: chosenEvent?.id ?? null,
        eventName: chosenEvent?.name ?? null,
        qualification: qualificationPayload,
        notes: manualNotes.trim(),
        scheduleNow: isHotScheduleSubmit,
        appointmentDate: submittedApptDate,
        appointmentSlot: submittedApptSlot,
        appointmentTime: submittedApptTime,
      });
      resetManualForm();
      setManualOpen(false);
      if (isHotScheduleSubmit && submittedApptDate && submittedApptSlot) {
        const formattedTime = formatAppointmentTime(submittedApptTime);
        const apptSummary = `${formatAppointmentDate(submittedApptDate)} · ${formatTimeSlot(submittedApptSlot)}${formattedTime ? ` · ${formattedTime}` : ''}`;
        showToast(
          isVendedor
            ? `Cita en caliente agendada para "${createdName}" (${apptSummary}). Ya está desbloqueada en tu lista para marcar Demo u Orden.`
            : `Cita en caliente agendada para "${createdName}" (${apptSummary}). Ya pasa directo al Vendedor.`
        );
      } else {
        showToast(
          isVendedor
            ? `Prospecto "${createdName}" registrado. Ya está visible en tu lista en modo solo lectura mientras Telemarketing lo llama y agenda la cita.`
            : `Prospecto "${createdName}" registrado en estado neutro y enviado a la cola de Telemarketing.`
        );
      }
    } catch (err) {
      setManualError(
        err instanceof Error ? err.message : 'No se pudo registrar el prospecto.'
      );
    } finally {
      setManualSubmitting(false);
    }
  };

  const activeFilterPills = useMemo(() => {
    if (!isVendedor) return ADMIN_FILTER_PILLS;
    if (activeFilter === 'cita') {
      return [
        VENDEDOR_FILTER_PILLS[0],
        { key: 'cita' as KpiFilterKey, label: 'Solo Citas' },
        ...VENDEDOR_FILTER_PILLS.slice(1),
      ];
    }
    return VENDEDOR_FILTER_PILLS;
  }, [isVendedor, activeFilter]);

  const renderViewModeToggle = (compactMobile: boolean) => (
    <div
      role="group"
      aria-label="Modo de vista de prospectos"
      className={`dsb-glass-subtle inline-flex items-center gap-0.5 rounded-full shrink-0 ${
        compactMobile ? 'p-0.5' : 'p-1'
      }`}
    >
      <button
        type="button"
        onClick={() => setViewMode('compact')}
        aria-pressed={viewMode === 'compact'}
        aria-label="Vista compacta"
        title="Vista compacta"
        data-preserve-surface={viewMode === 'compact' ? 'true' : undefined}
        className={`inline-flex items-center gap-1 rounded-full font-bold transition-all cursor-pointer ${
          compactMobile
            ? 'min-h-[30px] px-2 py-0.5 text-[10.5px]'
            : 'min-h-[34px] px-3 py-1 text-xs'
        } ${
          viewMode === 'compact'
            ? `${roleTheme.activePillClass} !border-transparent`
            : 'text-[#594133] hover:opacity-80'
        }`}
      >
        <List className="h-3.5 w-3.5 shrink-0" />
        <span className={compactMobile ? 'hidden min-[380px]:inline' : ''}>Compacta</span>
      </button>
      <button
        type="button"
        onClick={() => setViewMode('detailed')}
        aria-pressed={viewMode === 'detailed'}
        aria-label="Vista detallada"
        title="Vista detallada"
        data-preserve-surface={viewMode === 'detailed' ? 'true' : undefined}
        className={`inline-flex items-center gap-1 rounded-full font-bold transition-all cursor-pointer ${
          compactMobile
            ? 'min-h-[30px] px-2 py-0.5 text-[10.5px]'
            : 'min-h-[34px] px-3 py-1 text-xs'
        } ${
          viewMode === 'detailed'
            ? `${roleTheme.activePillClass} !border-transparent`
            : 'text-[#594133] hover:opacity-80'
        }`}
      >
        <LayoutList className="h-3.5 w-3.5 shrink-0" />
        <span className={compactMobile ? 'hidden min-[380px]:inline' : ''}>Detallada</span>
      </button>
    </div>
  );

  return (
    <>
      <section className="relative overflow-hidden dsb-glass rounded-[18px] sm:rounded-[26px] p-2.5 sm:p-6">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-1 dsb-role-strip"
        />

        {/* Toolbar */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2 sm:gap-3 pb-2.5 sm:pb-4 border-b border-slate-900/10">
          <div className="min-w-0">
            {/* Row 1 on mobile: Concise Title + Count + Compact Icon-First Switch */}
            <div className="flex items-center justify-between gap-2 sm:justify-start">
              <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 min-w-0">
                <h2 className="font-serif text-[15px] sm:text-xl font-bold text-[#22150E] leading-tight sm:leading-snug truncate">
                  {isVendedor ? (
                    <>
                      <span className="sm:hidden">Mis Prospectos</span>
                      <span className="hidden sm:inline">Mis Prospectos y Citas</span>
                    </>
                  ) : (
                    <>
                      <span className="sm:hidden">Prospectos</span>
                      <span className="hidden sm:inline">Prospectos del Show de Cocina</span>
                    </>
                  )}
                </h2>
                <span className="dsb-glass-subtle inline-flex items-center rounded-full px-2 sm:px-2.5 py-0.5 text-[10.5px] sm:text-[11px] font-bold text-[#594133] tabular-nums shrink-0">
                  {filteredLeads.length}
                </span>
                {isVendedor && telemarketingQueueCount > 0 && (
                  <span
                    title={`En gestión de Telemarketing: ${telemarketingPendingCount} · En Reposo: ${telemarketingReposoCount}`}
                    className="hidden sm:inline-flex max-w-full items-center gap-1.5 rounded-full border border-cyan-300/80 bg-cyan-50 px-2.5 py-0.5 text-[11px] font-bold text-cyan-800"
                  >
                    <Clock className="h-3 w-3 shrink-0" />
                    <span className="min-w-0 break-words">
                      {telemarketingQueueCount}{' '}
                      {telemarketingQueueCount === 1
                        ? 'prospecto en solo lectura'
                        : 'prospectos en solo lectura'}
                    </span>
                  </span>
                )}
              </div>

              <div className="sm:hidden shrink-0">{renderViewModeToggle(true)}</div>
            </div>

            <p className="hidden sm:block text-xs text-[#594133] mt-0.5 leading-relaxed">
              {isAiManager ? (
                <>
                  Autoridad <span className="font-role-fraktur text-sm">AI Manager</span>: verifica
                  órdenes, avanza, retrocede o reactiva códigos en 1 clic sin contraseña.
                </>
              ) : isVendedor ? (
                <>
                  Todos tus prospectos aparecen aquí al instante. Los que están en Telemarketing o
                  En Reposo son visibles en <strong>solo lectura</strong>; al agendarse la cita
                  podrás marcar <strong>Demo</strong> (libre) y/o <strong>Orden</strong>.
                </>
              ) : isLiderRank ? (
                <>
                  Panel de <span className="font-role-fraktur text-sm">Propietario</span>: gestiona
                  prospectos, verifica órdenes pendientes, reasigna vendedores/embajadores y controla
                  el avance de tu organización.
                </>
              ) : (
                <>
                  Panel de <span className="font-role-fraktur text-sm">Distribuidor</span>: gestiona
                  prospectos, verifica órdenes pendientes y controla el avance de tu equipo.
                </>
              )}
            </p>
          </div>

          {/* Row 2 on mobile (compact single action row); Desktop preserves full right cluster */}
          <div className="flex flex-nowrap sm:flex-wrap items-center gap-1.5 sm:gap-2 w-full lg:w-auto shrink-0">
            <div className="hidden sm:inline-flex shrink-0">{renderViewModeToggle(false)}</div>

            {(isLeader || isVendedor) && onCreateManualLead && (
              <button
                type="button"
                data-preserve-surface="true"
                onClick={() => {
                  resetManualForm();
                  setManualOpen(true);
                }}
                className="dsb-role-btn-primary inline-flex min-h-[36px] sm:min-h-[40px] flex-1 sm:flex-none min-w-0 items-center justify-center gap-1 sm:gap-1.5 rounded-full border px-2.5 sm:px-4 py-1 sm:py-1.5 text-[11px] sm:text-xs font-semibold text-white whitespace-nowrap shadow-md hover:brightness-110 active:scale-[0.985] transition-all cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5 shrink-0" />
                <span className="sm:hidden">Prospecto</span>
                <span className="hidden sm:inline">Agregar prospecto</span>
              </button>
            )}

            {isLeader && onCreateEvent && onUpdateEvent && onDeleteEvent && (
              <button
                type="button"
                onClick={() => setEventsManagerOpen(true)}
                className="dsb-glass-subtle inline-flex min-h-[36px] sm:min-h-[40px] items-center justify-center gap-1 sm:gap-1.5 rounded-full px-2.5 sm:px-3.5 py-1 sm:py-1.5 text-[11px] sm:text-xs font-semibold text-[#4E382B] hover:brightness-105 active:scale-[0.985] transition-all cursor-pointer shrink-0 whitespace-nowrap"
              >
                <Sparkles className="h-3.5 w-3.5 shrink-0" />
                <span>Eventos</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleExportCsv}
              className="dsb-glass-subtle inline-flex min-h-[36px] sm:min-h-[40px] items-center justify-center gap-1 sm:gap-1.5 rounded-full px-2.5 sm:px-3.5 py-1 sm:py-1.5 text-[11px] sm:text-xs font-semibold text-[#4E382B] hover:brightness-105 active:scale-[0.985] transition-all cursor-pointer shrink-0 whitespace-nowrap"
            >
              <Download className="h-3.5 w-3.5 shrink-0" />
              <span>CSV</span>
            </button>
          </div>
        </div>

        {/* Informative Telemarketing Read-Only Summary Banner for Vendedor */}
        {isVendedor && telemarketingQueueCount > 0 && (
          <div
            data-dsb-banner="cyan"
            className="mt-2.5 sm:mt-3 flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 sm:gap-2 rounded-xl sm:rounded-2xl border border-cyan-200/90 bg-cyan-50/80 px-2.5 sm:px-3.5 py-2 sm:py-2.5 text-[11px] sm:text-xs min-w-0"
          >
            <div className="flex items-start gap-2 sm:gap-2.5 min-w-0 flex-1">
              <Eye className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0 text-cyan-700 mt-0.5" />
              <div className="min-w-0 space-y-0.5">
                <p className="font-bold text-cyan-900 leading-snug break-words">
                  {telemarketingQueueCount === 1
                    ? '1 prospecto visible abajo en modo solo lectura esperando agenda de Telemarketing'
                    : `${telemarketingQueueCount} prospectos visibles abajo en modo solo lectura esperando agenda de Telemarketing`}
                </p>
                <p className="hidden sm:block text-[11px] text-cyan-800 leading-snug break-words">
                  {telemarketingPendingCount > 0 && telemarketingReposoCount > 0
                    ? `${telemarketingPendingCount} en gestión de Telemarketing · ${telemarketingReposoCount} en reposo. `
                    : telemarketingPendingCount > 0
                      ? `${telemarketingPendingCount} en gestión de Telemarketing. `
                      : `${telemarketingReposoCount} en reposo (seguimiento de Telemarketing). `}
                  Podrás marcar Demo u Orden en cuanto Telemarketing agende la cita.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Success Toast Banner */}
        <AnimatePresence>
          {successToast && (
            <motion.div
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              className="mt-2.5 sm:mt-3 flex items-start justify-between gap-2 rounded-xl border border-emerald-300 bg-emerald-50 px-3 sm:px-3.5 py-2 sm:py-2.5 text-xs font-semibold text-emerald-800"
            >
              <div className="flex items-start gap-2 min-w-0">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 mt-0.5" />
                <span className="min-w-0 break-words">{successToast}</span>
              </div>
              <button
                type="button"
                onClick={() => setSuccessToast(null)}
                aria-label="Cerrar notificación"
                className="opacity-70 hover:opacity-100 cursor-pointer shrink-0"
              >
                <X className="h-4 w-4" />
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Search, Origin Dropdown & Filter Chips */}
        <div className="mt-2.5 sm:mt-4 space-y-2 sm:space-y-3">
          <div className="flex flex-col md:flex-row md:items-center gap-2 sm:gap-3 min-w-0">
            <div className="relative flex-1 md:max-w-md min-w-0">
              <Search className="absolute left-3 sm:left-3.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 sm:h-4 sm:w-4 text-[#7B5D4A]" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar por nombre, teléfono, evento, Nº de orden o regalo..."
                className="w-full min-h-[38px] sm:min-h-[42px] rounded-xl border border-[#DFCBB3]/85 bg-white/75 backdrop-blur-sm py-1.5 sm:py-2 pl-9 sm:pl-10 pr-3 sm:pr-4 text-sm text-[#22150E] placeholder:text-[#8A6D5B] focus:border-[#8B0018] focus:bg-white focus:outline-none transition-colors"
              />
            </div>

            {!hideOriginFilter && isLeader && (
              <div className="flex items-center gap-1.5 sm:gap-2 w-full md:w-auto min-w-0 shrink-0">
                <QrCode className={`h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0 ${roleTheme.textAccent}`} />
                <label
                  htmlFor="prospects-origin-filter"
                  className="text-[11px] sm:text-xs font-semibold text-[#594133] whitespace-nowrap shrink-0"
                >
                  Origen QR:
                </label>
                <DsbSelect
                  id="prospects-origin-filter"
                  value={originFilter}
                  onChange={setOriginFilter}
                  options={originSelectOptions}
                  ariaLabel="Filtrar por origen QR"
                  searchable={originSelectOptions.length > 6}
                  size="sm"
                  className="flex-1 md:flex-none min-w-0 w-full md:w-auto md:min-w-[200px] md:max-w-[260px]"
                />
              </div>
            )}
          </div>

          {activeCalendarDates.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 min-w-0">
              <span
                title={activeCalendarDates.map((d) => formatAppointmentDate(d)).join(', ')}
                className="inline-flex max-w-full items-center gap-1.5 rounded-full border border-amber-300/80 bg-amber-50/85 px-2.5 sm:px-3 py-1 text-[11px] sm:text-xs font-bold text-amber-900"
              >
                <Calendar className="h-3.5 w-3.5 shrink-0 text-[#B84A27]" />
                <span className="min-w-0 truncate">
                  {activeCalendarDates.length > 1
                    ? `${activeCalendarDates.length} días seleccionados`
                    : `Cita: ${formatAppointmentDate(activeCalendarDates[0])}`}
                </span>
                {onClearAppointmentDateFilter && (
                  <button
                    type="button"
                    onClick={onClearAppointmentDateFilter}
                    aria-label="Limpiar filtro de calendario"
                    title="Limpiar filtro de calendario"
                    className="ml-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full hover:bg-amber-100 text-amber-900 transition-colors cursor-pointer touch-manipulation"
                  >
                    <X className="h-3 w-3" />
                  </button>
                )}
              </span>
            </div>
          )}

          <div className="flex flex-nowrap items-center gap-1.5 overflow-x-auto no-scrollbar [scrollbar-width:none] [&::-webkit-scrollbar]:hidden overscroll-x-contain pb-0.5 sm:pb-0 sm:flex-wrap sm:overflow-visible max-w-full">
            {activeFilterPills.map((pill) => {
              const active = activeFilter === pill.key;
              return (
                <button
                  key={pill.key}
                  type="button"
                  onClick={() => onFilterChange(pill.key)}
                  data-preserve-surface={active ? 'true' : undefined}
                  className={`inline-flex items-center gap-1 sm:gap-1.5 shrink-0 whitespace-nowrap min-h-[32px] sm:min-h-[34px] rounded-full px-2.5 sm:px-3.5 py-1 sm:py-1.5 text-[11px] sm:text-xs font-semibold transition-all cursor-pointer touch-manipulation ${
                    active
                      ? roleTheme.activePillClass
                      : 'dsb-glass-subtle text-[#594133] hover:bg-white/85'
                  }`}
                >
                  {pill.key === 'vip' && <FireVipIcon className="h-3.5 w-3.5 shrink-0" />}
                  {pill.key === 'priority_1' && <Flame className="h-3.5 w-3.5 shrink-0" />}
                  {pill.key === 'priority_2' && <Flag className="h-3.5 w-3.5 shrink-0" />}
                  <span>{pill.label}</span>
                  {isVendedor && (
                    <span
                      className={`inline-flex items-center justify-center rounded-full px-1.5 py-[1px] text-[10px] font-bold tabular-nums ${
                        active ? 'bg-white/20 text-white' : 'bg-slate-900/10 text-[#594133]'
                      }`}
                    >
                      {vendedorPillCounts[pill.key]}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {actionError && (
          <div className="mt-3 flex items-start justify-between gap-2 rounded-xl border border-rose-200 bg-rose-50/90 backdrop-blur-sm px-3.5 py-2.5 text-xs font-semibold text-rose-800">
            <div className="flex items-start gap-2">
              <AlertTriangle className="h-4 w-4 shrink-0 text-rose-600 mt-0.5" />
              <span>{actionError}</span>
            </div>
            <button
              type="button"
              onClick={() => setActionError(null)}
              className="text-rose-700 hover:underline cursor-pointer shrink-0"
            >
              Cerrar
            </button>
          </div>
        )}

        {/* Leads List */}
        <div
          className={
            viewMode === 'compact'
              ? 'mt-2 sm:mt-3.5 space-y-1.5 sm:space-y-2.5'
              : 'mt-2 sm:mt-4 space-y-2 sm:space-y-3'
          }
        >
          {filteredLeads.length === 0 ? (
            <div className="dsb-glass-subtle rounded-2xl border-dashed border-[#DFCBB3] py-8 sm:py-10 px-4 text-center">
              <p className="font-serif text-base sm:text-lg font-semibold text-[#594133]">
                {isVendedor
                  ? activeFilter === 'all'
                    ? 'Sin prospectos registrados todavía'
                    : 'Sin prospectos en este filtro'
                  : 'Sin prospectos en esta vista'}
              </p>
              <p className="mt-1 text-xs text-[#7B5D4A]">
                {isVendedor
                  ? (activeFilter === 'scheduled' || activeFilter === 'cita') &&
                    telemarketingQueueCount > 0
                    ? `Tienes ${telemarketingQueueCount} ${telemarketingQueueCount === 1 ? 'prospecto visible' : 'prospectos visibles'} en "Todos" en modo solo lectura esperando agenda de Telemarketing.`
                    : 'Cuando se registre un prospecto con tu enlace QR o de forma manual aparecerá aquí automáticamente.'
                  : 'Cuando alguien complete el formulario o se registre manualmente aparecerá automáticamente aquí.'}
              </p>
            </div>
          ) : (
            displayedLeads.map((lead) => {
              const displayGifts = resolveLeadDisplayGifts(lead, gifts);
              const matchedGift = displayGifts[0] || gifts.find((g) => g.id === lead.giftId);
              const referralSource = resolveLeadReferral(lead);
              const showLockHint = lockedHintId === lead.id;
              const notesOpen = expandedNotesId === lead.id;
              const promoInvalidated = isPromoCodeInvalidated(lead);
              const leadOutcome: CallOutcome =
                lead.callOutcome ?? (lead.called ? 'scheduled' : 'pending');
              const lifecycleStatus = getAppointmentLifecycleStatus(lead, todayYmd);
              const lifecycleMeta = getAppointmentStatusMeta(lifecycleStatus);
              const isNotInterested = lifecycleStatus === 'not_interested';
              const isExpiredAppointment = lifecycleStatus === 'expired';
              const isTodayAppointment = lifecycleStatus === 'today';
              const isExpiredLockedForVendedor =
                isVendedor && isAppointmentExpiredForVendedor(lead, todayYmd);
              const canQuickRescheduleExpired = !isVendedor && isLeader && isExpiredAppointment;
              const currentRank = CATEGORY_RANK[lead.category];
              const hasAssignedCategory = currentRank > 0;
              const hasOrder = leadHasOrder(lead);
              const hasDemo = leadHasDemo(lead);
              const isReposo = leadOutcome === 'not_scheduled';
              const isInCitaStage =
                !isReposo &&
                !isNotInterested &&
                (leadOutcome === 'scheduled' || hasDemo || hasOrder || lead.category === 'cita');
              const isPendingNeutral =
                !isReposo && !isNotInterested && !isInCitaStage && !hasDemo && !hasOrder;
              const isVendedorReadOnly = isVendedor && !isLeadReadyForVendedor(lead);
              const leadReposoReason = getLeadReposoReason(lead);
              const leadNotInterestedReason = getLeadNotInterestedReason(lead);
              const resolvedAppointmentTime =
                lead.appointmentTime || lead.qualification?.appointmentTime || null;
              const formattedAppointmentTime = formatAppointmentTime(resolvedAppointmentTime);
              const isHotScheduled = Boolean(
                lead.scheduledInHot || lead.qualification?.scheduledInHot
              );
              const isOrderVerified = lead.orderVerificationStatus === 'verified';
              const isOrderPendingVerify = hasOrder && !isOrderVerified;
              const isFinalStage = hasOrder;
              const canMarkNotInterested =
                (isVendedor || isDistribuidor || isLiderRank || isAiManager) &&
                lead.callOutcome !== 'not_interested' &&
                (!isVendedor || !(Boolean(lead.sellerLocked) && hasOrder));
              const hasStatusLock =
                Boolean(lead.sellerLocked) || hasAssignedCategory || promoInvalidated;
              const isUpdatingStatusThis = updatingStatusLeadId === lead.id;
              const isVerifyingThis = verifyingLeadId === lead.id;
              const isOrderAmountLocked =
                hasOrder &&
                lead.orderAmount !== null &&
                lead.orderAmount !== undefined;
              const isSavingAmountThis = savingOrderAmountId === lead.id;
              const { cleanTel, whatsappUrl } = buildLeadContactLinks(lead, gifts);
              const isCompactCollapsed = viewMode === 'compact' && !expandedCompactIds[lead.id];
              const rawLeadPriority = lead.priorityLevel ?? lead.qualification?.priorityLevel ?? null;
              const leadPriority: 1 | 2 | null =
                rawLeadPriority === 1 || String(rawLeadPriority) === '1'
                  ? 1
                  : rawLeadPriority === 2 || String(rawLeadPriority) === '2'
                    ? 2
                    : null;
              const leadChannel =
                lead.captureChannel ??
                lead.qualification?.captureChannel ??
                ((lead.referralCode || '').trim() ? 'qr' : null);
              const leadTmNote = (
                lead.telemarketingNote ||
                lead.qualification?.telemarketingNote ||
                ''
              ).trim();

              const mobileQuickContactCluster = (
                <div className="flex sm:hidden items-center gap-1 shrink-0">
                  {whatsappUrl && (
                    <a
                      href={whatsappUrl}
                      target="_blank"
                      rel="noreferrer"
                      onClick={(e) => e.stopPropagation()}
                      aria-label={`WhatsApp a ${lead.name}`}
                      title="WhatsApp"
                      className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 active:scale-95 transition-all"
                    >
                      <MessageCircle className="h-3.5 w-3.5" />
                    </a>
                  )}
                  {cleanTel && (
                    <a
                      href={`tel:${cleanTel}`}
                      onClick={(e) => e.stopPropagation()}
                      aria-label={`Llamar a ${lead.name}`}
                      title={`Llamar: ${lead.phone}`}
                      className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#E6D5BF] bg-[#FAF3E8]/70 text-[#B84A27] hover:bg-[#F3E4CE] active:scale-95 transition-all"
                    >
                      <Phone className="h-3.5 w-3.5" />
                    </a>
                  )}
                  <LocationNavMenu
                    address={lead.address}
                    coords={lead.qualification?.addressCoords}
                    size="sm"
                    className="!h-8 !w-8 !min-h-0 !p-0 !rounded-full [&>button]:!h-8 [&>button]:!w-8 [&>button]:!min-h-0 [&>button]:!p-0 [&>button]:!rounded-full [&_span]:hidden shrink-0"
                  />
                </div>
              );

              if (isCompactCollapsed) {
                return (
                  <div
                    key={lead.id}
                    data-dsb-card={
                      isNotInterested
                        ? 'locked'
                        : isReposo
                          ? 'default'
                          : isFinalStage
                            ? 'locked'
                            : isInCitaStage
                              ? 'default'
                              : 'pending'
                    }
                    className={`dsb-mobile-card-item relative overflow-hidden min-w-0 max-w-full rounded-[15px] sm:rounded-2xl border p-2 sm:px-3.5 sm:py-2.5 backdrop-blur-md transition-all duration-150 ${
                      isNotInterested
                        ? 'border-rose-300/80 bg-rose-50/70'
                        : isReposo
                          ? 'border-2 border-orange-500/70 bg-gradient-to-r from-orange-50/75 to-amber-50/60'
                          : isFinalStage
                            ? 'border-stone-300/80 bg-stone-50/70'
                            : isExpiredAppointment
                              ? 'border-rose-300/80 bg-white/72 shadow-[0_4px_14px_-10px_rgba(190,18,60,0.16)] hover:bg-white/88'
                              : isInCitaStage
                                ? 'border-white/75 bg-white/72 shadow-[0_4px_14px_-10px_rgba(15,23,42,0.14)] hover:bg-white/88'
                                : 'border-amber-300/80 bg-gradient-to-r from-white/78 to-[#FEF7E8]/75 hover:bg-white/90'
                    }`}
                  >
                    {isReposo && (
                      <span
                        aria-hidden="true"
                        data-preserve-surface="true"
                        className="pointer-events-none absolute inset-0 bg-gradient-to-r from-orange-500/12 via-orange-400/6 to-transparent"
                      />
                    )}
                    <div className="relative z-10 flex flex-col gap-2 min-w-0 max-w-full">
                      {/* Row 1: Full-width Prospect Identity & Compact Metadata (never squished by action buttons) */}
                      <div className="min-w-0 w-full max-w-full space-y-1 sm:space-y-0">
                        <div className="flex items-start justify-between gap-1.5 sm:block min-w-0">
                          <button
                            type="button"
                            onClick={() => toggleCompactRowExpanded(lead.id)}
                            aria-expanded={false}
                            className="flex flex-wrap items-center gap-x-1.5 sm:gap-x-2 gap-y-1 sm:gap-y-1.5 min-w-0 flex-1 max-w-full text-left cursor-pointer group"
                          >
                            <span
                              className={`h-2 w-2 sm:h-2.5 sm:w-2.5 rounded-full shrink-0 ${
                                isNotInterested
                                  ? 'bg-rose-600'
                                  : isExpiredAppointment
                                    ? 'bg-rose-500'
                                    : isTodayAppointment
                                      ? 'bg-emerald-500 animate-pulse'
                                      : isReposo
                                        ? 'bg-orange-500'
                                        : hasOrder && hasDemo
                                          ? 'bg-gradient-to-r from-sky-500 to-emerald-500'
                                          : hasOrder
                                            ? 'bg-emerald-500'
                                            : hasDemo
                                              ? 'bg-sky-500'
                                              : isInCitaStage
                                                ? 'bg-sky-500'
                                                : 'bg-slate-400'
                              }`}
                            />
                            <span className="text-[13.5px] sm:text-sm font-bold text-[#22150E] leading-snug min-w-0 max-w-full break-words sm:truncate sm:max-w-[220px] group-hover:underline">
                              {lead.name}
                            </span>

                            {/* Compact Dynamic Appointment Lifecycle Status Badge */}
                            <span
                              data-preserve-surface={lifecycleMeta.preserveSurface ? 'true' : undefined}
                              title={
                                isReposo && leadReposoReason
                                  ? `Motivo de Reposo: ${leadReposoReason}`
                                  : isNotInterested && leadNotInterestedReason
                                    ? `Motivo (No interesado): ${leadNotInterestedReason}`
                                    : lifecycleMeta.description
                              }
                              className={`inline-flex max-w-full items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold shrink-0 ${lifecycleMeta.pillClassName}`}
                            >
                              <span
                                aria-hidden="true"
                                className={`h-1.5 w-1.5 rounded-full shrink-0 ${lifecycleMeta.dotClassName}`}
                              />
                              <span className="break-words">{lifecycleMeta.label}</span>
                            </span>

                            {/* Compact Priority Badge next to name */}
                            {leadPriority === 1 && (
                              <span
                                data-preserve-surface="true"
                                title="Prioridad Nivel 1 · Alta (Caliente / Muy interesado)"
                                className="inline-flex items-center gap-0.5 rounded-full border border-amber-300/80 bg-gradient-to-r from-[#8B0018] via-[#C2410C] to-[#D97706] px-1.5 sm:px-2 py-0.5 text-[10px] font-bold text-white shadow-2xs shrink-0"
                              >
                                <Flame className="h-2.5 w-2.5 shrink-0" />
                                <span>Nivel 1</span>
                              </span>
                            )}
                            {leadPriority === 2 && (
                              <span
                                data-preserve-surface="true"
                                title="Prioridad Nivel 2 · Estándar"
                                className="inline-flex items-center gap-0.5 rounded-full border border-sky-300/75 bg-gradient-to-r from-[#0369A1] via-[#0891B2] to-[#0D9488] px-1.5 sm:px-2 py-0.5 text-[10px] font-bold text-white shadow-2xs shrink-0"
                              >
                                <Flag className="h-2.5 w-2.5 shrink-0" />
                                <span>Nivel 2</span>
                              </span>
                            )}

                            {/* Compact Stage Badges next to name */}
                            {!isReposo && !isNotInterested && hasDemo && (
                              <span
                                data-preserve-surface="true"
                                className="inline-flex items-center gap-0.5 rounded-full bg-sky-600 px-1.5 sm:px-2 py-0.5 text-[10px] font-bold text-white shrink-0"
                              >
                                <Briefcase className="h-2.5 w-2.5 shrink-0" />
                                Demo
                              </span>
                            )}
                            {!isReposo && !isNotInterested && hasOrder && (
                              <span
                                data-preserve-surface="true"
                                className="inline-flex items-center gap-0.5 rounded-full bg-emerald-600 px-1.5 sm:px-2 py-0.5 text-[10px] font-bold text-white shrink-0"
                              >
                                <Package className="h-2.5 w-2.5 shrink-0" />
                                Orden
                              </span>
                            )}
                            {hasOrder && lead.orderAmount != null && (
                              <span className="font-mono text-[10.5px] sm:text-[11px] font-bold text-emerald-700 tabular-nums shrink-0">
                                ${Number(lead.orderAmount).toLocaleString('en-US')}
                              </span>
                            )}
                            {isOrderPendingVerify && (
                              <span
                                data-preserve-surface="true"
                                className="inline-flex items-center gap-0.5 rounded-full bg-amber-500/90 border border-amber-300/60 px-1.5 sm:px-2 py-0.5 text-[10px] font-bold text-white shrink-0"
                              >
                                <Lock className="h-2.5 w-2.5 shrink-0" />
                                Por verificar
                              </span>
                            )}
                            {hasOrder && isOrderVerified && (
                              <span
                                data-preserve-surface="true"
                                className="inline-flex items-center gap-0.5 rounded-full bg-emerald-600 px-1.5 sm:px-2 py-0.5 text-[10px] font-bold text-white shrink-0"
                              >
                                <BadgeCheck className="h-2.5 w-2.5 shrink-0" />
                                Verificada
                              </span>
                            )}

                            {/* Desktop keeps all metadata inline with name */}
                            <span className="hidden sm:inline font-mono text-[11.5px] text-[#594133] tabular-nums max-w-full break-all">
                              {lead.phone}
                            </span>
                            <span
                              className={`hidden sm:inline-flex max-w-full items-center gap-0.5 rounded-md border px-1.5 py-0.5 font-mono text-[10px] font-bold tabular-nums break-all ${
                                promoInvalidated
                                  ? 'bg-stone-100 border-stone-300 text-stone-500 line-through'
                                  : 'bg-[#FAF0E0] border-[#E6C99E] text-[#8C4A19]'
                              }`}
                            >
                              {lead.claimCode}
                            </span>
                            {lead.leadSourceType === 'event' && lead.eventName && (
                              <span className="hidden sm:inline-flex items-center gap-1 rounded-full border border-violet-300/80 bg-violet-50 px-2 py-0.5 text-[10px] font-bold text-violet-800 max-w-[160px] min-w-0">
                                <Sparkles className="h-2.5 w-2.5 shrink-0" />
                                <span className="truncate">{lead.eventName}</span>
                              </span>
                            )}
                            {lead.appointmentDate && (
                              <span
                                className={`hidden sm:inline-flex flex-wrap max-w-full items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold min-w-0 ${
                                  isExpiredAppointment
                                    ? 'border-rose-300/80 bg-rose-50 text-rose-800'
                                    : 'border-emerald-300/80 bg-emerald-50 text-emerald-800'
                                }`}
                              >
                                <Calendar className="h-2.5 w-2.5 shrink-0" />
                                <span>{formatAppointmentDate(lead.appointmentDate)}</span>
                                {lead.appointmentSlot && (
                                  <>
                                    <span>·</span>
                                    <TimeSlotSmallIcon slot={lead.appointmentSlot} />
                                    <span>{formatTimeSlot(lead.appointmentSlot)}</span>
                                  </>
                                )}
                                {formattedAppointmentTime && (
                                  <>
                                    <span>·</span>
                                    <Clock className="h-2.5 w-2.5 shrink-0" />
                                    <span className="font-mono tabular-nums">
                                      {formattedAppointmentTime}
                                    </span>
                                  </>
                                )}
                              </span>
                            )}
                            {isHotScheduled && (
                              <span
                                data-preserve-surface="true"
                                title="Cita agendada en caliente (directa al Vendedor)"
                                className="hidden sm:inline-flex max-w-full items-center gap-1 rounded-full bg-gradient-to-r from-orange-500 via-rose-500 to-amber-500 border border-amber-300/70 px-2 py-0.5 text-[10px] font-bold text-white shadow-2xs"
                              >
                                <FireVipIcon className="h-3.5 w-3.5 shrink-0" />
                                <span>En caliente</span>
                              </span>
                            )}
                            {isPendingNeutral && isVendedorReadOnly && (
                              <span className="hidden sm:inline-flex max-w-full items-center gap-1 rounded-full border border-cyan-300/85 bg-cyan-50 px-2 py-0.5 text-[10px] font-bold text-cyan-800">
                                <Clock className="h-2.5 w-2.5 shrink-0" />
                                <span className="break-words">Solo lectura</span>
                              </span>
                            )}
                            {isNotInterested && leadNotInterestedReason && (
                              <span
                                title={`Motivo (No interesado): ${leadNotInterestedReason}`}
                                className="hidden sm:inline-flex max-w-[220px] min-w-0 items-center gap-1 rounded-full border border-rose-300/80 bg-rose-50 px-2 py-0.5 text-[10px] font-semibold text-rose-800"
                              >
                                <span className="truncate">Motivo: {leadNotInterestedReason}</span>
                              </span>
                            )}
                            {referralSource && (
                              <span className="hidden sm:inline-flex items-center gap-1 rounded-full border border-[#E5C17B] bg-[#FFF4DC] px-2 py-0.5 text-[10px] font-bold text-[#7A4610] max-w-[160px] min-w-0">
                                {referralSource.isEmbajador && (
                                  <Sparkles className="h-2.5 w-2.5 shrink-0 text-[#C88A2B]" />
                                )}
                                <span className="truncate">
                                  {referralSource.name || referralSource.code}
                                </span>
                              </span>
                            )}
                            {referralSource?.isEmbajador && referralSource.linkedOwner && (
                              <span
                                title={`Embajador vinculado a ${referralSource.linkedOwner.roleLabel}: ${referralSource.linkedOwner.name}${
                                  referralSource.linkedOwner.tag
                                    ? ` (${referralSource.linkedOwner.tag})`
                                    : ''
                                }`}
                                className={`hidden sm:inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold max-w-[195px] min-w-0 ${
                                  referralSource.linkedOwner.kind === 'vendedor'
                                    ? 'border-[#3F5432]/35 bg-[#E6EEDB]/80 text-[#2B3A24]'
                                    : referralSource.linkedOwner.kind === 'lider'
                                      ? 'border-violet-400/50 bg-violet-500/12 text-[#6D28D9]'
                                      : 'border-[#8B0018]/30 bg-[#FEE2E2]/70 text-[#8B0018]'
                                }`}
                              >
                                <span className="opacity-70 shrink-0">→</span>
                                <span className="truncate">
                                  {referralSource.linkedOwner.roleLabel}:{' '}
                                  {referralSource.linkedOwner.name}
                                </span>
                              </span>
                            )}
                            {leadChannel === 'qr' && (
                              <span
                                title="Registrado por QR"
                                className="hidden sm:inline-flex items-center gap-0.5 rounded-full border border-amber-300/80 bg-amber-50 px-1.5 py-0.5 text-[10px] font-bold text-amber-900 shrink-0"
                              >
                                <QrCode className="h-2.5 w-2.5 shrink-0" />
                                <span>Por QR</span>
                              </span>
                            )}
                            {leadTmNote && (
                              <span
                                title={`Nota de Telemarketing: ${leadTmNote}`}
                                className="hidden sm:inline-flex max-w-[180px] min-w-0 items-center gap-1 rounded-full border border-cyan-300/80 bg-cyan-50 px-2 py-0.5 text-[10px] font-bold text-cyan-900"
                              >
                                <PhoneCall className="h-2.5 w-2.5 shrink-0 text-[#0891B2]" />
                                <span className="truncate">TM: {leadTmNote}</span>
                              </span>
                            )}
                            {isReposo && isVendedorReadOnly && leadReposoReason && (
                              <span
                                title={`Motivo de Reposo: ${leadReposoReason}`}
                                className="hidden sm:inline-flex max-w-[220px] min-w-0 items-center gap-1 rounded-full border border-orange-300/80 bg-orange-50 px-2 py-0.5 text-[10px] font-semibold text-orange-800"
                              >
                                <span className="truncate">Motivo: {leadReposoReason}</span>
                              </span>
                            )}
                          </button>

                          {/* Mobile Top-Right: 1-tap WhatsApp, Llamar, Mapa + Expand */}
                          <div className="flex sm:hidden items-center gap-1 shrink-0">
                            {mobileQuickContactCluster}
                            <button
                              type="button"
                              onClick={() => toggleCompactRowExpanded(lead.id)}
                              aria-label={`Expandir detalles de ${lead.name}`}
                              title="Ver detalles completos"
                              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#DFCBB3]/85 bg-white/75 hover:bg-white text-[#594133] transition-colors cursor-pointer"
                            >
                              <ChevronDown className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>

                        {/* Mobile Compact Metadata Row (phone + attribution/event/appt chips) */}
                        <button
                          type="button"
                          onClick={() => toggleCompactRowExpanded(lead.id)}
                          aria-expanded={false}
                          className="flex sm:hidden flex-wrap items-center gap-1 w-full text-left cursor-pointer"
                        >
                          <span className="font-mono text-[10.5px] font-medium text-[#594133] tabular-nums">
                            {lead.phone}
                          </span>
                          <span
                            className={`inline-flex items-center rounded border px-1 py-0 font-mono text-[9.5px] font-bold tabular-nums ${
                              promoInvalidated
                                ? 'bg-stone-100 border-stone-300 text-stone-500 line-through'
                                : 'bg-[#FAF0E0] border-[#E6C99E] text-[#8C4A19]'
                            }`}
                          >
                            {lead.claimCode}
                          </span>
                          {lead.appointmentDate && (
                            <span
                              className={`inline-flex items-center gap-0.5 rounded-full border px-1.5 py-0.5 text-[10px] font-bold ${
                                isExpiredAppointment
                                  ? 'border-rose-300/80 bg-rose-50 text-rose-800'
                                  : 'border-emerald-300/80 bg-emerald-50 text-emerald-800'
                              }`}
                            >
                              <Calendar className="h-2.5 w-2.5 shrink-0" />
                              <span>{formatAppointmentDate(lead.appointmentDate)}</span>
                              {formattedAppointmentTime && (
                                <span className="font-mono tabular-nums">
                                  · {formattedAppointmentTime}
                                </span>
                              )}
                            </span>
                          )}
                          {isHotScheduled && (
                            <span
                              data-preserve-surface="true"
                              className="inline-flex items-center gap-0.5 rounded-full bg-gradient-to-r from-orange-500 via-rose-500 to-amber-500 px-1.5 py-0.5 text-[9.5px] font-bold text-white"
                            >
                              <FireVipIcon className="h-3 w-3 shrink-0" />
                              <span>Caliente</span>
                            </span>
                          )}
                          {lead.leadSourceType === 'event' && lead.eventName && (
                            <span className="inline-flex items-center gap-0.5 rounded-full border border-violet-300/80 bg-violet-50 px-1.5 py-0.5 text-[10px] font-bold text-violet-800 max-w-[130px] min-w-0">
                              <Sparkles className="h-2.5 w-2.5 shrink-0" />
                              <span className="truncate">{lead.eventName}</span>
                            </span>
                          )}
                          {referralSource && (
                            <span className="inline-flex items-center gap-0.5 rounded-full border border-[#E5C17B] bg-[#FFF4DC] px-1.5 py-0.5 text-[10px] font-bold text-[#7A4610] max-w-[135px] min-w-0">
                              {referralSource.isEmbajador && (
                                <Sparkles className="h-2.5 w-2.5 shrink-0 text-[#C88A2B]" />
                              )}
                              <span className="truncate">
                                {referralSource.name || referralSource.code}
                              </span>
                            </span>
                          )}
                          {referralSource?.isEmbajador && referralSource.linkedOwner && (
                            <span
                              className={`inline-flex items-center gap-0.5 rounded-full border px-1.5 py-0.5 text-[10px] font-bold max-w-[155px] min-w-0 ${
                                referralSource.linkedOwner.kind === 'vendedor'
                                  ? 'border-[#3F5432]/35 bg-[#E6EEDB]/80 text-[#2B3A24]'
                                  : referralSource.linkedOwner.kind === 'lider'
                                    ? 'border-violet-400/50 bg-violet-500/12 text-[#6D28D9]'
                                    : 'border-[#8B0018]/30 bg-[#FEE2E2]/70 text-[#8B0018]'
                              }`}
                            >
                              <span className="opacity-70 shrink-0">→</span>
                              <span className="truncate">{referralSource.linkedOwner.name}</span>
                            </span>
                          )}
                          {isPendingNeutral && isVendedorReadOnly && (
                            <span className="inline-flex items-center gap-0.5 rounded-full border border-cyan-300/85 bg-cyan-50 px-1.5 py-0.5 text-[10px] font-bold text-cyan-800">
                              <Clock className="h-2.5 w-2.5 shrink-0" />
                              <span>Telemarketing</span>
                            </span>
                          )}
                          {isNotInterested && leadNotInterestedReason && (
                            <span className="inline-flex max-w-[180px] min-w-0 items-center rounded-full border border-rose-300/80 bg-rose-50 px-1.5 py-0.5 text-[10px] font-semibold text-rose-800">
                              <span className="truncate">Motivo: {leadNotInterestedReason}</span>
                            </span>
                          )}
                          {leadChannel === 'qr' && (
                            <span className="inline-flex items-center gap-0.5 rounded-full border border-amber-300/80 bg-amber-50 px-1.5 py-0.5 text-[9.5px] font-bold text-amber-900">
                              <QrCode className="h-2.5 w-2.5 shrink-0" />
                              <span>Por QR</span>
                            </span>
                          )}
                          {leadTmNote && (
                            <span
                              title={`Nota de Telemarketing: ${leadTmNote}`}
                              className="inline-flex max-w-[165px] min-w-0 items-center gap-0.5 rounded-full border border-cyan-300/80 bg-cyan-50 px-1.5 py-0.5 text-[9.5px] font-bold text-cyan-900"
                            >
                              <PhoneCall className="h-2.5 w-2.5 shrink-0 text-[#0891B2]" />
                              <span className="truncate">TM: {leadTmNote}</span>
                            </span>
                          )}
                          {isReposo && isVendedorReadOnly && leadReposoReason && (
                            <span className="inline-flex max-w-[180px] min-w-0 items-center rounded-full border border-orange-300/80 bg-orange-50 px-1.5 py-0.5 text-[10px] font-semibold text-orange-800">
                              <span className="truncate">Motivo: {leadReposoReason}</span>
                            </span>
                          )}
                        </button>

                        {displayGifts.length > 0 && (
                          <div className="pt-1">
                            <AssignedGiftsChipList
                              lead={lead}
                              catalogGifts={gifts}
                              compact
                              onOpenGift={(leadGifts, initialGiftId) =>
                                setCardGiftLightbox({
                                  gifts: leadGifts,
                                  initialGiftId,
                                  title: `Obsequio${leadGifts.length > 1 ? 's' : ''} de ${lead.name}`,
                                })
                              }
                            />
                          </div>
                        )}
                      </div>

                      {/* Row 2: Action Strip — Stage 1 (Cita / En Reposo) + Stage 2 (Demo / Orden) + Verify + Admin */}
                      <div className="relative flex flex-wrap items-center justify-between sm:justify-start gap-1.5 w-full min-w-0 max-w-full pt-1.5 border-t border-slate-900/8">
                        {isLeader && isOrderPendingVerify && (
                          <button
                            type="button"
                            disabled={isVerifyingThis}
                            data-preserve-surface="true"
                            onClick={() => handleVerifyOrder(lead)}
                            className="inline-flex min-h-[34px] sm:min-h-[32px] items-center justify-center gap-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 px-2.5 py-1 text-[11px] font-bold text-white shadow-xs transition-colors cursor-pointer disabled:opacity-50"
                          >
                            <BadgeCheck className="h-3.5 w-3.5 shrink-0" />
                            <span>{isVerifyingThis ? 'Verificando...' : 'Verificar Orden'}</span>
                          </button>
                        )}

                        {/* Stage 1: Cita vs En Reposo (Propietario & AI Manager) */}
                        {isLeader && (
                          <div
                            role="group"
                            aria-label="Etapa Cita o En Reposo"
                            className="inline-flex max-w-full items-center rounded-xl p-0.5 border border-[#DFCBB3]/85 bg-[#FAF3E8]/80"
                          >
                            <button
                              type="button"
                              disabled={isUpdatingStatusThis}
                              aria-pressed={isInCitaStage}
                              data-preserve-surface={isInCitaStage ? 'true' : undefined}
                              onClick={() => handleOpenCitaModal(lead)}
                              title={
                                isInCitaStage
                                  ? 'Reprogramar fecha, franja y hora de la cita'
                                  : 'Agendar fecha, franja y hora de la cita'
                              }
                              className={`inline-flex min-h-[32px] sm:min-h-[30px] items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-bold transition-all cursor-pointer disabled:opacity-55 ${
                                isInCitaStage
                                  ? 'bg-rose-600 text-white shadow-xs'
                                  : 'text-[#594133] hover:bg-white/80'
                              }`}
                            >
                              <CalendarCheck2 className="h-3 w-3 shrink-0" />
                              <span>Cita</span>
                            </button>
                            <button
                              type="button"
                              disabled={isUpdatingStatusThis}
                              aria-pressed={isReposo}
                              data-preserve-surface={isReposo ? 'true' : undefined}
                              onClick={() => handleSetStageReposo(lead)}
                              title={
                                hasOrder && !isAiManager
                                  ? `Mover a En Reposo (requiere contraseña de ${authRankLabel} o AI Manager)`
                                  : 'Mover a En Reposo'
                              }
                              className={`inline-flex min-h-[32px] sm:min-h-[30px] items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-bold transition-all cursor-pointer disabled:opacity-55 ${
                                isReposo
                                  ? 'bg-gradient-to-r from-orange-500 to-amber-600 text-white shadow-xs'
                                  : 'text-[#6E5341] hover:bg-orange-50 hover:text-orange-700'
                              }`}
                            >
                              <PauseCircle className="h-3 w-3 shrink-0" />
                              <span>Reposo</span>
                            </button>
                          </div>
                        )}

                        {canQuickRescheduleExpired ? (
                          <button
                            type="button"
                            disabled={isUpdatingStatusThis}
                            data-preserve-surface="true"
                            onClick={() => handleOpenCitaModal(lead)}
                            title="Reagendar cita caducada a hoy o una fecha futura"
                            className="inline-flex min-h-[34px] sm:min-h-[32px] items-center justify-center gap-1 rounded-xl bg-gradient-to-r from-rose-600 to-amber-600 hover:brightness-110 px-2.5 sm:px-3 py-1 text-[11px] font-bold text-white shadow-xs transition-all cursor-pointer disabled:opacity-55 shrink-0"
                          >
                            <CalendarClock className="h-3.5 w-3.5 sm:h-3 sm:w-3 shrink-0" />
                            <span>Reagendar</span>
                          </button>
                        ) : (
                          isLeader &&
                          isInCitaStage && (
                            <button
                              type="button"
                              disabled={isUpdatingStatusThis}
                              onClick={() => handleOpenCitaModal(lead)}
                              title="Reprogramar fecha, franja u hora de la cita"
                              className="inline-flex min-h-[34px] sm:min-h-[32px] items-center gap-1 rounded-xl border border-[#DFCBB3] bg-white/85 hover:bg-[#FAF3E8] px-2 py-1 text-[11px] font-bold text-[#594133] transition-colors cursor-pointer disabled:opacity-55"
                            >
                              <CalendarClock className="h-3.5 w-3.5 sm:h-3 sm:w-3 shrink-0 text-[#B84A27]" />
                              <span className="hidden xl:inline">Reprogramar</span>
                            </button>
                          )
                        )}

                        {/* Stage 2: Independent Checkboxes [✓] Demo & [✓] Orden (once in Cita; locked in read-only or expired for Vendedor) */}
                        {isVendedorReadOnly ? (
                          <div
                            data-dsb-disabled-control="true"
                            role="status"
                            aria-label="Solo visible · Podrás marcar Demo u Orden cuando Telemarketing agende la cita"
                            className="inline-flex flex-1 md:flex-initial min-h-[34px] sm:min-h-[32px] max-w-full min-w-0 items-center gap-1.5 rounded-xl border border-stone-300/80 bg-stone-100/80 px-2.5 py-1 text-[10.5px] sm:text-[11px] font-semibold text-stone-600"
                          >
                            <Lock className="h-3 w-3 shrink-0 opacity-85" />
                            <span className="min-w-0 break-words leading-snug">
                              <span className="sm:hidden">Solo lectura · Esperando cita</span>
                              <span className="hidden sm:inline">
                                Solo visible · Podrás marcar Demo u Orden cuando Telemarketing agende
                                la cita
                              </span>
                            </span>
                          </div>
                        ) : (
                          isInCitaStage && (
                            <div className="flex flex-col items-stretch md:items-end gap-1.5 max-w-full min-w-0">
                              <div
                                role="group"
                                aria-label="Casillas de Demo y Orden"
                                className="inline-flex flex-wrap max-w-full items-center gap-1.5"
                              >
                                <button
                                  type="button"
                                  role="checkbox"
                                  aria-checked={hasDemo}
                                  aria-disabled={isExpiredLockedForVendedor || undefined}
                                  disabled={isUpdatingStatusThis || isExpiredLockedForVendedor}
                                  data-preserve-surface={hasDemo && !isExpiredLockedForVendedor ? 'true' : undefined}
                                  data-dsb-disabled-control={isExpiredLockedForVendedor ? 'true' : undefined}
                                  onClick={() => handleToggleDemoCheckbox(lead)}
                                  title={
                                    isExpiredLockedForVendedor
                                      ? 'Cita caducada · Solicita a tu Distribuidor o Propietario reagendarla para marcar Demo u Orden'
                                      : hasDemo
                                        ? 'Desmarcar Demo (libre, sin contraseña)'
                                        : 'Marcar Demo (libre, sin contraseña)'
                                  }
                                  className={`inline-flex min-h-[34px] sm:min-h-[32px] items-center gap-1 rounded-xl border px-2 sm:px-2.5 py-1 text-[11px] font-bold transition-all ${
                                    isExpiredLockedForVendedor
                                      ? 'border-stone-300/80 bg-stone-100/80 text-stone-500 opacity-65 cursor-not-allowed'
                                      : hasDemo
                                        ? 'bg-sky-600 border-sky-500 text-white shadow-xs hover:bg-sky-700 cursor-pointer disabled:opacity-55'
                                        : 'border-[#DFCBB3] bg-white/85 text-[#4E382B] hover:border-sky-400 hover:bg-sky-50/85 cursor-pointer disabled:opacity-55'
                                  }`}
                                >
                                  {isExpiredLockedForVendedor ? (
                                    <Lock className="h-3 w-3 shrink-0 opacity-80" />
                                  ) : hasDemo ? (
                                    <CheckSquare className="h-3.5 w-3.5 shrink-0" />
                                  ) : (
                                    <Square className="h-3.5 w-3.5 shrink-0 opacity-75" />
                                  )}
                                  <span>Demo</span>
                                </button>

                                <button
                                  type="button"
                                  role="checkbox"
                                  aria-checked={hasOrder}
                                  aria-disabled={isExpiredLockedForVendedor || undefined}
                                  disabled={isUpdatingStatusThis || isExpiredLockedForVendedor}
                                  data-preserve-surface={hasOrder && !isExpiredLockedForVendedor ? 'true' : undefined}
                                  data-dsb-disabled-control={isExpiredLockedForVendedor ? 'true' : undefined}
                                  onClick={() => handleToggleOrderCheckbox(lead)}
                                  title={
                                    isExpiredLockedForVendedor
                                      ? 'Cita caducada · Solicita a tu Distribuidor o Propietario reagendarla para marcar Demo u Orden'
                                      : hasOrder
                                        ? isAiManager
                                          ? 'Desmarcar Orden (confirmación AI Manager)'
                                          : `Desmarcar Orden (requiere contraseña de ${authRankLabel} o AI Manager)`
                                        : 'Marcar Orden (ingresar monto)'
                                  }
                                  className={`inline-flex min-h-[34px] sm:min-h-[32px] items-center gap-1 rounded-xl border px-2 sm:px-2.5 py-1 text-[11px] font-bold transition-all ${
                                    isExpiredLockedForVendedor
                                      ? 'border-stone-300/80 bg-stone-100/80 text-stone-500 opacity-65 cursor-not-allowed'
                                      : hasOrder
                                        ? 'bg-emerald-600 border-emerald-500 text-white shadow-xs hover:bg-emerald-700 cursor-pointer disabled:opacity-55'
                                        : 'border-[#DFCBB3] bg-white/85 text-[#4E382B] hover:border-emerald-400 hover:bg-emerald-50/80 cursor-pointer disabled:opacity-55'
                                  }`}
                                >
                                  {isExpiredLockedForVendedor ? (
                                    <Lock className="h-3 w-3 shrink-0 opacity-80" />
                                  ) : hasOrder ? (
                                    <CheckSquare className="h-3.5 w-3.5 shrink-0" />
                                  ) : (
                                    <Square className="h-3.5 w-3.5 shrink-0 opacity-75" />
                                  )}
                                  <span>Orden</span>
                                  {!isExpiredLockedForVendedor && hasOrder && !isAiManager && (
                                    <Lock className="h-2.5 w-2.5 shrink-0 opacity-85" />
                                  )}
                                </button>
                              </div>

                              {isExpiredLockedForVendedor && (
                                <div
                                  role="status"
                                  aria-label="Cita caducada · Solicita a tu Distribuidor o Propietario reagendarla para marcar Demo u Orden"
                                  className="flex items-start gap-1.5 rounded-xl border border-rose-300/80 bg-rose-50/90 px-2.5 py-1.5 text-[10.5px] sm:text-[11px] font-semibold text-rose-800 max-w-full min-w-0"
                                >
                                  <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-rose-600 mt-0.5" />
                                  <span className="min-w-0 break-words leading-snug">
                                    Cita caducada · Solicita a tu Distribuidor o Propietario reagendarla
                                    para marcar Demo u Orden
                                  </span>
                                </div>
                              )}
                            </div>
                          )
                        )}

                        <div className="inline-flex flex-wrap items-center gap-1 sm:gap-1.5 ml-auto md:ml-0 shrink-0 max-w-full">
                          {canMarkNotInterested && (
                            <button
                              type="button"
                              disabled={isUpdatingStatusThis}
                              onClick={() => openNotInterestedModal(lead)}
                              title="Marcar prospecto como No interesado"
                              aria-label={`Marcar a ${lead.name} como No interesado`}
                              className="inline-flex min-h-[34px] sm:min-h-[32px] items-center justify-center gap-1 rounded-xl border border-rose-300/80 bg-rose-50 px-2 sm:px-2.5 py-1 text-[11px] font-bold text-rose-700 hover:bg-rose-100 transition-colors cursor-pointer touch-manipulation disabled:opacity-55 shrink-0"
                            >
                              <UserX className="h-3.5 w-3.5 shrink-0" />
                              <span>No interesado</span>
                            </button>
                          )}

                          {canEditLead(lead) && (
                            <button
                              type="button"
                              onClick={() => openEditModal(lead)}
                              title={
                                isAiManager
                                  ? 'Editar datos del prospecto (Control Supremo · cualquier estado)'
                                  : 'Editar datos del prospecto'
                              }
                              aria-label={`Editar a ${lead.name}`}
                              className="inline-flex min-h-[34px] sm:min-h-[32px] items-center justify-center gap-1 rounded-xl border border-sky-300/85 bg-sky-50 px-2 sm:px-2.5 py-1 text-[11px] font-bold text-sky-800 hover:bg-sky-100 transition-colors cursor-pointer shrink-0"
                            >
                              <Edit3 className="h-3.5 w-3.5 shrink-0" />
                              <span>Editar</span>
                            </button>
                          )}

                          {isAiManager && !isLeadInNullState(lead) && (
                            <button
                              type="button"
                              onClick={() => {
                                setResetLeadError(null);
                                setResettingLead(lead);
                              }}
                              title="Resetear prospecto a estado neutro (exclusivo AI Manager)"
                              aria-label={`Resetear prospecto ${lead.name}`}
                              className="inline-flex min-h-[34px] sm:min-h-[32px] items-center justify-center gap-1 rounded-xl border border-amber-300/85 bg-amber-50 px-2 sm:px-2.5 py-1 text-[11px] font-bold text-amber-900 hover:bg-amber-100 transition-colors cursor-pointer shrink-0"
                            >
                              <RotateCcw className="h-3.5 w-3.5 shrink-0 text-[#B84A27]" />
                              <span>Resetear</span>
                            </button>
                          )}

                          {canReassignProspect && (
                            <button
                              type="button"
                              onClick={() => openReassignModal(lead)}
                              title={
                                isAiManager
                                  ? 'Reasignar Propietario/Distribuidor, Vendedor o Embajador (sin contraseña)'
                                  : canSelectTargetOrgInReassign
                                    ? 'Reasignar Propietario/Distribuidor, Vendedor o Embajador'
                                    : 'Reasignar Vendedor o Embajador de tu equipo'
                              }
                              aria-label={`Reasignar a ${lead.name}`}
                              className="inline-flex min-h-[34px] sm:min-h-[32px] items-center justify-center gap-1 rounded-xl border border-violet-300/85 bg-violet-50 px-2 sm:px-2.5 py-1 text-[11px] font-bold text-violet-800 hover:bg-violet-100 transition-colors cursor-pointer shrink-0"
                            >
                              <ArrowRightLeft className="h-3.5 w-3.5 shrink-0" />
                              <span>Reasignar</span>
                            </button>
                          )}

                          {isLeader && onDeleteLead && (
                            isAiManager && confirmDeleteId === lead.id ? (
                              <span className="inline-flex items-center gap-1.5 rounded-xl bg-red-50 border border-red-200 px-2.5 py-1 text-[11px] shrink-0">
                                <button
                                  type="button"
                                  disabled={deletingLeadId === lead.id}
                                  onClick={() => handleDeleteLeadClick(lead.id)}
                                  className="min-h-[30px] font-bold text-red-700 hover:underline cursor-pointer disabled:opacity-50"
                                >
                                  {deletingLeadId === lead.id ? 'Eliminando...' : 'Eliminar'}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteId(null)}
                                  className="min-h-[30px] text-[#6E5341] hover:text-[#22150E] cursor-pointer"
                                >
                                  No
                                </button>
                              </span>
                            ) : (
                              <button
                                type="button"
                                onClick={() => openDeleteLeadFlow(lead)}
                                title={
                                  isAiManager
                                    ? 'Eliminar prospecto (sin restricciones · AI Manager)'
                                    : `Eliminar prospecto (requiere contraseña de ${authRankLabel} o AI Manager)`
                                }
                                aria-label={`Eliminar a ${lead.name}`}
                                className="inline-flex h-[34px] w-[34px] sm:h-8 sm:w-8 shrink-0 items-center justify-center rounded-xl border border-rose-200/70 bg-rose-50/70 text-rose-600 hover:bg-rose-100/80 transition-colors cursor-pointer"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            )
                          )}

                          <button
                            type="button"
                            onClick={() => toggleCompactRowExpanded(lead.id)}
                            aria-label={`Expandir detalles de ${lead.name}`}
                            title="Ver detalles completos"
                            className="hidden sm:inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-[#DFCBB3]/85 bg-white/75 hover:bg-white text-[#594133] transition-colors cursor-pointer"
                          >
                            <ChevronDown className="h-4 w-4" />
                          </button>
                        </div>

                        <AnimatePresence>
                          {showLockHint && (
                            <motion.div
                              initial={{ opacity: 0, y: 4 }}
                              animate={{ opacity: 1, y: 0 }}
                              exit={{ opacity: 0 }}
                              className="w-full md:w-auto md:absolute md:right-0 md:-bottom-8 z-20 rounded-lg bg-[#22150E] px-2.5 py-1 text-[10px] font-semibold text-amber-200 shadow-lg text-center md:whitespace-nowrap"
                            >
                              Primero selecciona “Cita” para marcar Demo u Orden
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>
                    </div>
                  </div>
                );
              }

              // Expanded / Detailed Card
              return (
                <div
                  key={lead.id}
                  data-dsb-card={
                    isNotInterested
                      ? 'locked'
                      : isReposo
                        ? 'default'
                        : isFinalStage
                          ? 'locked'
                          : isInCitaStage
                            ? 'default'
                            : 'pending'
                  }
                  className={`dsb-mobile-card-item relative overflow-hidden min-w-0 max-w-full rounded-[15px] sm:rounded-2xl border p-2 sm:p-4 backdrop-blur-md transition-all duration-200 ${
                    isNotInterested
                      ? 'border-rose-300/80 bg-rose-50/70'
                      : isReposo
                        ? 'border-2 border-orange-500/70 bg-gradient-to-r from-orange-50/75 to-amber-50/55'
                        : isFinalStage
                          ? 'border-stone-300/80 bg-stone-50/70'
                          : isExpiredAppointment
                            ? 'border-rose-300/80 bg-white/72 shadow-[0_6px_20px_-14px_rgba(190,18,60,0.18),inset_0_1px_0_rgba(255,255,255,0.85)] hover:bg-white/85'
                            : isInCitaStage
                              ? 'border-white/75 bg-white/72 shadow-[0_6px_20px_-14px_rgba(15,23,42,0.16),inset_0_1px_0_rgba(255,255,255,0.85)] hover:bg-white/85'
                              : 'border-amber-300/80 bg-gradient-to-r from-white/78 to-[#FEF7E8]/75 shadow-[0_6px_20px_-14px_rgba(180,83,9,0.16),inset_0_1px_0_rgba(255,255,255,0.85)] hover:bg-white/88'
                  }`}
                >
                  {isReposo && (
                    <span
                      aria-hidden="true"
                      data-preserve-surface="true"
                      className="pointer-events-none absolute inset-0 bg-gradient-to-r from-orange-500/12 via-orange-400/6 to-transparent"
                    />
                  )}
                  <div className="relative z-10">
                  {viewMode === 'compact' && (
                    <div className="mb-2 sm:mb-2.5 pb-1.5 sm:pb-2 border-b border-slate-900/10 flex items-center justify-between gap-2 min-w-0">
                      <span className="text-[10px] sm:text-[10.5px] font-bold uppercase tracking-wider text-[#7B5D4A] truncate min-w-0 flex-1">
                        Vista expandida · {lead.name}
                      </span>
                      <button
                        type="button"
                        onClick={() => toggleCompactRowExpanded(lead.id)}
                        className="inline-flex min-h-[30px] shrink-0 items-center gap-1 rounded-full border border-[#DFCBB3] bg-white/80 hover:bg-white px-2.5 py-0.5 text-[11px] font-bold text-[#594133] cursor-pointer"
                      >
                        <span>Contraer</span>
                        <ChevronDown className="h-3.5 w-3.5 rotate-180" />
                      </button>
                    </div>
                  )}

                  <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-2 sm:gap-4 min-w-0">
                    {/* Left: Person, Gift, Badges & Actions */}
                    <div className="flex items-start gap-2 sm:gap-3.5 min-w-0 flex-1">
                      <button
                        type="button"
                        disabled={displayGifts.length === 0}
                        onClick={() => {
                          if (displayGifts.length === 0) return;
                          setCardGiftLightbox({
                            gifts: displayGifts,
                            initialGiftId: displayGifts[0].id,
                            title: `Obsequio${displayGifts.length > 1 ? 's' : ''} de ${lead.name}`,
                          });
                        }}
                        title={
                          displayGifts.length > 0
                            ? `Ampliar obsequio${displayGifts.length > 1 ? 's' : ''}`
                            : 'Sin regalo asignado'
                        }
                        aria-label={
                          displayGifts.length > 0
                            ? `Ampliar obsequio de ${lead.name}`
                            : 'Sin regalo asignado'
                        }
                        className={`relative flex h-9 w-9 sm:h-11 sm:w-11 shrink-0 items-center justify-center rounded-xl sm:rounded-2xl border transition-transform ${
                          displayGifts.length > 0 ? 'cursor-pointer hover:scale-105' : 'cursor-default'
                        } ${
                          isFinalStage
                            ? 'bg-stone-100 border-stone-200 opacity-75'
                            : 'bg-[#FAF3E8] border-[#E6D5BF]'
                        }`}
                      >
                        <GiftIllustration
                          visualKey={matchedGift?.visualKey || lead.giftVisualKey || 'cutlery'}
                          customImageUrl={matchedGift?.customImageUrl}
                          accentColor={matchedGift?.accentColor || '#C88A2B'}
                          size={28}
                        />
                        {displayGifts.length > 1 && (
                          <span
                            data-preserve-surface="true"
                            className="absolute -top-1.5 -right-1.5 inline-flex h-4.5 min-w-[18px] items-center justify-center rounded-full bg-gradient-to-r from-[#8B0018] to-[#C88A2B] border border-[#FDE68A]/80 px-1 text-[9px] font-extrabold text-white shadow tabular-nums"
                          >
                            {displayGifts.length}
                          </span>
                        )}
                      </button>

                      <div className="min-w-0 flex-1 space-y-1.5 sm:space-y-2">
                        {/* Header row: Name + status badge + mobile 1-tap circular contact icons */}
                        <div className="flex items-start justify-between gap-1.5 sm:block min-w-0">
                          <div className="flex flex-wrap items-center gap-1 sm:gap-2 min-w-0 flex-1">
                            <h3 className="text-[13.5px] sm:text-[15px] font-bold text-[#22150E] min-w-0 max-w-full break-words leading-snug">
                              {lead.name}
                            </h3>
                            <span
                              className={`inline-flex max-w-full min-w-0 items-center gap-0.5 sm:gap-1 rounded-md border px-1.5 sm:px-2 py-0.5 font-mono text-[10px] sm:text-[11px] font-bold tabular-nums break-words ${
                                promoInvalidated
                                  ? 'bg-stone-100 border-stone-300 text-stone-500 line-through'
                                  : 'bg-[#FAF0E0] border-[#E6C99E] text-[#8C4A19]'
                              }`}
                            >
                              <Hash className="h-2.5 w-2.5 sm:h-3 sm:w-3 shrink-0 opacity-75" />
                              <span className="min-w-0 break-all">Orden {lead.claimCode}</span>
                            </span>

                            {/* Dynamic Appointment Lifecycle + Order Verification Status Badges */}
                            <span
                              data-preserve-surface={lifecycleMeta.preserveSurface ? 'true' : undefined}
                              title={lifecycleMeta.description}
                              className={`inline-flex max-w-full items-center gap-1 rounded-full border px-2 sm:px-2.5 py-0.5 text-[10px] font-bold ${lifecycleMeta.pillClassName}`}
                            >
                              <span
                                aria-hidden="true"
                                className={`h-1.5 w-1.5 rounded-full shrink-0 ${lifecycleMeta.dotClassName}`}
                              />
                              <span className="break-words">{lifecycleMeta.label}</span>
                            </span>

                            {!isReposo && !isNotInterested && (
                              <>
                                {hasDemo && (
                                  <span
                                    data-preserve-surface="true"
                                    className="inline-flex items-center gap-1 rounded-full bg-sky-600 border border-sky-400/50 px-2 sm:px-2.5 py-0.5 text-[10px] font-bold text-white shadow-2xs"
                                  >
                                    <Briefcase className="h-2.5 w-2.5 shrink-0" />
                                    <span>Demo</span>
                                  </span>
                                )}
                                {hasOrder &&
                                  (isOrderVerified ? (
                                    <span
                                      data-preserve-surface="true"
                                      title={
                                        lead.orderVerifiedBy
                                          ? `Verificada por ${lead.orderVerifiedBy}`
                                          : 'Orden verificada'
                                      }
                                      className="inline-flex items-center gap-1 rounded-full bg-emerald-600 border border-emerald-400/50 px-2 sm:px-2.5 py-0.5 text-[10px] font-bold text-white shadow-2xs"
                                    >
                                      <BadgeCheck className="h-3 w-3 shrink-0" />
                                      <span>Orden · Verificada</span>
                                    </span>
                                  ) : (
                                    <span
                                      data-preserve-surface="true"
                                      className="inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-amber-500 to-orange-500 border border-amber-300/60 px-2 sm:px-2.5 py-0.5 text-[10px] font-bold text-white shadow-2xs"
                                    >
                                      <Lock className="h-2.5 w-2.5 shrink-0" />
                                      <span>Orden · Pendiente de verificación</span>
                                    </span>
                                  ))}
                                {!hasDemo && !hasOrder && !isInCitaStage && isVendedorReadOnly && (
                                  <span className="inline-flex max-w-full items-center gap-1 rounded-full border border-cyan-300/85 bg-cyan-50 px-2 sm:px-2.5 py-0.5 text-[10px] font-bold text-cyan-800">
                                    <Clock className="h-2.5 w-2.5 shrink-0" />
                                    <span className="break-words">
                                      En gestión de Telemarketing · Solo lectura
                                    </span>
                                  </span>
                                )}
                              </>
                            )}

                            {referralSource && (
                              <span
                                className={`inline-flex max-w-full min-w-0 items-center gap-1 sm:gap-1.5 rounded-full border pl-1 pr-2 sm:pr-2.5 py-0.5 text-[10px] sm:text-[10.5px] font-bold ${
                                  referralSource.isEmbajador
                                    ? 'border-[#C8A85B]/75 bg-[#FFF4DC] text-[#6B3F0E]'
                                    : 'border-[#E5C17B] bg-[#FFF4DC] text-[#7A4610]'
                                }`}
                              >
                                {referralSource.avatarUrl || referralSource.emoji ? (
                                  <AmbassadorAvatar
                                    name={referralSource.name || referralSource.code}
                                    avatarUrl={referralSource.avatarUrl}
                                    emoji={referralSource.emoji}
                                    size="xs"
                                    ring="none"
                                  />
                                ) : (
                                  <QrCode className="h-3 w-3 shrink-0 text-[#C88A2B] ml-1" />
                                )}
                                <span className="min-w-0 break-words">
                                  {referralSource.isEmbajador ? '' : 'QR · '}
                                  {referralSource.name ? `${referralSource.name}` : referralSource.code}
                                  {referralSource.name && referralSource.code
                                    ? ` (${referralSource.code})`
                                    : ''}
                                </span>
                                {referralSource.isEmbajador && (
                                  <span className="inline-flex items-center gap-0.5 rounded-full border border-[#C88A2B]/40 bg-white/75 px-1.5 py-0.25 text-[10px] font-role-fraktur text-[#8C4A19] shrink-0">
                                    <Sparkles className="h-2.5 w-2.5 shrink-0 text-[#C88A2B]" />
                                    Embajador
                                  </span>
                                )}
                              </span>
                            )}
                            {referralSource?.isEmbajador && referralSource.linkedOwner && (
                              <span
                                className={`inline-flex max-w-full min-w-0 items-center gap-1 rounded-full border px-2 sm:px-2.5 py-0.5 text-[10px] sm:text-[10.5px] font-bold ${
                                  referralSource.linkedOwner.kind === 'vendedor'
                                    ? 'border-[#3F5432]/35 bg-[#E6EEDB]/80 text-[#2B3A24]'
                                    : referralSource.linkedOwner.kind === 'lider'
                                      ? 'border-violet-400/50 bg-violet-500/12 text-[#6D28D9]'
                                      : 'border-[#8B0018]/30 bg-[#FEE2E2]/70 text-[#8B0018]'
                                }`}
                              >
                                <span className="opacity-70 shrink-0">Vinculado a</span>
                                <span className="min-w-0 break-words">
                                  {referralSource.linkedOwner.roleLabel}:{' '}
                                  {referralSource.linkedOwner.name}
                                  {referralSource.linkedOwner.tag
                                    ? ` (${referralSource.linkedOwner.tag})`
                                    : ''}
                                </span>
                              </span>
                            )}

                            {lead.qualification?.tier && (
                              <span
                                className={`inline-flex max-w-full min-w-0 items-center gap-1 break-words leading-snug rounded-full px-2 sm:px-2.5 py-0.5 text-[10px] font-bold tracking-wide border ${
                                  lead.qualification.tier === 'alto'
                                    ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                                    : lead.qualification.tier === 'medio'
                                      ? 'bg-amber-50 text-amber-800 border-amber-200'
                                      : 'bg-stone-100 text-stone-700 border-stone-200'
                                }`}
                              >
                                {(() => {
                                  const scorePart =
                                    typeof lead.qualification.score === 'number' &&
                                    Number.isFinite(lead.qualification.score)
                                      ? ` (${Math.round(lead.qualification.score)} pts)`
                                      : '';
                                  if (lead.qualification.tier === 'alto') {
                                    return (
                                      <>
                                        <FireVipIcon className="h-3.5 w-3.5 shrink-0" />
                                        <span>Alto Potencial{scorePart}</span>
                                      </>
                                    );
                                  }
                                  if (lead.qualification.tier === 'medio') {
                                    return (
                                      <>
                                        <SparkleStarIcon className="h-3.5 w-3.5 shrink-0" />
                                        <span>Potencial Medio{scorePart}</span>
                                      </>
                                    );
                                  }
                                  return (
                                    <>
                                      <SeedlingPotentialIcon className="h-3.5 w-3.5 shrink-0" />
                                      <span>Potencial Básico{scorePart}</span>
                                    </>
                                  );
                                })()}
                              </span>
                            )}
                          </div>

                          {mobileQuickContactCluster}
                        </div>

                        <div className="flex flex-wrap items-center gap-x-1.5 sm:gap-x-2 gap-y-0.5 sm:gap-y-1 text-[11px] sm:text-xs text-[#6E5341] min-w-0">
                          <span className="font-mono tabular-nums font-medium text-[#22150E] break-all">
                            {lead.phone}
                          </span>
                          <span className="text-[#C8B29A]">·</span>
                          <span>{formatRelativeOrDate(lead.createdAt)}</span>
                          {displayGifts.length === 0 && (
                            <>
                              <span className="text-[#C8B29A]">·</span>
                              <span className="font-semibold text-[#8C3318]">Sin regalo</span>
                            </>
                          )}
                        </div>

                        {displayGifts.length > 0 && (
                          <AssignedGiftsChipList
                            lead={lead}
                            catalogGifts={gifts}
                            onOpenGift={(leadGifts, initialGiftId) =>
                              setCardGiftLightbox({
                                gifts: leadGifts,
                                initialGiftId,
                                title: `Obsequio${leadGifts.length > 1 ? 's' : ''} de ${lead.name}`,
                              })
                            }
                          />
                        )}

                        {lead.address && (
                          <div className="flex items-start gap-1.5 text-[11px] sm:text-xs text-[#5C4332] min-w-0 max-w-full">
                            <MapPin className="h-3.5 w-3.5 shrink-0 text-[#9E4725] mt-0.5" />
                            <span className="break-words min-w-0">{lead.address}</span>
                          </div>
                        )}

                        {/* ALL New & Old Prospect Info + Event + Appointment + Client Note */}
                        <ProspectQualificationBadges lead={lead} showAppointment />

                        {/* Quick Contact (Desktop pills; mobile uses top circular icons), Notes & Admin Action Bar */}
                        <div className="pt-0.5 sm:pt-1 flex flex-wrap items-center gap-1.5 sm:gap-2 min-w-0">
                          {cleanTel && (
                            <a
                              href={`tel:${cleanTel}`}
                              className="hidden sm:inline-flex min-h-[34px] items-center justify-center gap-1.5 rounded-lg border border-[#E6D5BF] bg-[#FAF3E8]/70 px-2.5 py-1 text-[11px] font-semibold text-[#4E382B] hover:bg-[#F3E4CE] transition-colors"
                            >
                              <Phone className="h-3 w-3 shrink-0 text-[#B84A27]" />
                              <span>Llamar</span>
                            </a>
                          )}
                          {whatsappUrl && (
                            <a
                              href={whatsappUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="hidden sm:inline-flex min-h-[34px] items-center justify-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-800 hover:bg-emerald-100 transition-colors"
                            >
                              <MessageCircle className="h-3 w-3 shrink-0" />
                              <span>WhatsApp</span>
                            </a>
                          )}
                          <LocationNavMenu
                            address={lead.address}
                            coords={lead.qualification?.addressCoords}
                            size="md"
                            className="hidden sm:inline-flex"
                          />

                          {isLeader && (
                            <button
                              type="button"
                              disabled={hasStatusLock && !lead.notes}
                              data-dsb-disabled-control={hasStatusLock && !lead.notes ? 'true' : undefined}
                              onClick={() => {
                                if (hasStatusLock && !lead.notes) return;
                                setExpandedNotesId(notesOpen ? null : lead.id);
                                setNotesDraft((prev) => ({ ...prev, [lead.id]: lead.notes }));
                              }}
                              className={`inline-flex min-h-[36px] sm:min-h-[34px] items-center justify-center gap-1.5 rounded-xl sm:rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                                hasStatusLock && !lead.notes
                                  ? 'border-stone-200 bg-stone-100 text-stone-400 cursor-not-allowed'
                                  : 'border-[#E6D5BF] bg-white text-[#6E5341] hover:bg-[#FAF3E8] cursor-pointer'
                              }`}
                            >
                              <StickyNote className="h-3.5 w-3.5 sm:h-3 sm:w-3 shrink-0" />
                              <span>{lead.notes ? 'Editar/Ver nota' : 'Nota'}</span>
                            </button>
                          )}

                          {canMarkNotInterested && (
                            <button
                              type="button"
                              disabled={isUpdatingStatusThis}
                              onClick={() => openNotInterestedModal(lead)}
                              title="Marcar prospecto como No interesado"
                              aria-label={`Marcar a ${lead.name} como No interesado`}
                              className="inline-flex min-h-[36px] sm:min-h-[34px] items-center justify-center gap-1.5 rounded-xl sm:rounded-lg border border-rose-300/80 bg-rose-50 px-2.5 py-1 text-[11px] font-bold text-rose-700 hover:bg-rose-100 transition-colors cursor-pointer touch-manipulation disabled:opacity-55"
                            >
                              <UserX className="h-3.5 w-3.5 sm:h-3 sm:w-3 shrink-0" />
                              <span>No interesado</span>
                            </button>
                          )}

                          {canEditLead(lead) && (
                            <button
                              type="button"
                              onClick={() => openEditModal(lead)}
                              title={
                                isAiManager
                                  ? 'Editar datos del prospecto (Control Supremo · cualquier estado)'
                                  : 'Editar datos del prospecto'
                              }
                              aria-label={`Editar a ${lead.name}`}
                              className="inline-flex min-h-[36px] sm:min-h-[34px] items-center justify-center gap-1.5 rounded-xl sm:rounded-lg border border-sky-300/85 bg-sky-50 px-2.5 py-1 text-[11px] font-bold text-sky-800 hover:bg-sky-100 transition-colors cursor-pointer"
                            >
                              <Edit3 className="h-3.5 w-3.5 sm:h-3 sm:w-3 shrink-0" />
                              <span>Editar</span>
                            </button>
                          )}

                          {isAiManager && !isLeadInNullState(lead) && (
                            <button
                              type="button"
                              onClick={() => {
                                setResetLeadError(null);
                                setResettingLead(lead);
                              }}
                              title="Resetear prospecto a estado neutro (exclusivo AI Manager)"
                              aria-label={`Resetear prospecto ${lead.name}`}
                              className="inline-flex min-h-[36px] sm:min-h-[34px] items-center justify-center gap-1.5 rounded-xl sm:rounded-lg border border-amber-300/85 bg-amber-50 px-2.5 py-1 text-[11px] font-bold text-amber-900 hover:bg-amber-100 transition-colors cursor-pointer"
                            >
                              <RotateCcw className="h-3.5 w-3.5 sm:h-3 sm:w-3 shrink-0 text-[#B84A27]" />
                              <span>Resetear</span>
                            </button>
                          )}

                          {canReassignProspect && (
                            <button
                              type="button"
                              onClick={() => openReassignModal(lead)}
                              title={
                                isAiManager
                                  ? 'Reasignar Propietario/Distribuidor, Vendedor o Embajador (sin contraseña)'
                                  : canSelectTargetOrgInReassign
                                    ? 'Reasignar Propietario/Distribuidor, Vendedor o Embajador'
                                    : 'Reasignar Vendedor o Embajador de tu equipo'
                              }
                              className="inline-flex min-h-[36px] sm:min-h-[34px] items-center justify-center gap-1.5 rounded-xl sm:rounded-lg border border-violet-300/85 bg-violet-50 px-2.5 py-1 text-[11px] font-bold text-violet-800 hover:bg-violet-100 transition-colors cursor-pointer"
                            >
                              <ArrowRightLeft className="h-3.5 w-3.5 sm:h-3 sm:w-3 shrink-0" />
                              <span>Reasignar</span>
                            </button>
                          )}

                          {isLeader && hasStatusLock && (
                            <button
                              type="button"
                              onClick={() => handleOpenReactivateModal(lead)}
                              className="inline-flex max-w-full min-h-[36px] sm:min-h-[34px] items-center justify-center gap-1.5 rounded-xl sm:rounded-lg border border-amber-300 bg-amber-50 px-2.5 py-1 text-[11px] font-bold text-amber-900 hover:bg-amber-100 transition-colors cursor-pointer"
                            >
                              <RotateCcw className="h-3.5 w-3.5 sm:h-3 sm:w-3 shrink-0 text-[#B84A27]" />
                              <span className="break-words text-left">
                                Revertir / Reactivar código
                              </span>
                            </button>
                          )}

                          {isLeader && onDeleteLead && (
                            isAiManager && confirmDeleteId === lead.id ? (
                              <span className="inline-flex flex-wrap max-w-full min-h-[36px] sm:min-h-[34px] items-center gap-2 rounded-xl sm:rounded-lg bg-red-50 border border-red-200 px-2.5 py-1 text-[11px]">
                                <button
                                  type="button"
                                  disabled={deletingLeadId === lead.id}
                                  onClick={() => handleDeleteLeadClick(lead.id)}
                                  className="min-h-[28px] sm:min-h-0 font-bold text-red-700 hover:underline cursor-pointer disabled:opacity-50"
                                >
                                  {deletingLeadId === lead.id ? 'Eliminando...' : 'Confirmar eliminar'}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteId(null)}
                                  className="min-h-[28px] sm:min-h-0 text-[#6E5341] hover:text-[#22150E] cursor-pointer"
                                >
                                  Cancelar
                                </button>
                              </span>
                            ) : (
                              <button
                                type="button"
                                onClick={() => openDeleteLeadFlow(lead)}
                                className="inline-flex h-[36px] w-[36px] sm:h-auto sm:w-auto sm:min-h-[34px] sm:min-w-[34px] items-center justify-center rounded-xl sm:rounded-lg p-1.5 sm:p-1 text-[#A48A77] hover:bg-red-50 hover:text-red-600 transition-colors cursor-pointer"
                                title={
                                  isAiManager
                                    ? 'Eliminar prospecto (sin restricciones · AI Manager)'
                                    : `Eliminar prospecto (requiere contraseña de ${authRankLabel} o AI Manager)`
                                }
                                aria-label={`Eliminar a ${lead.name}`}
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            )
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Right Column: Verify Order (Propietario) + Stage 1 (Cita vs En Reposo) + Stage 2 (Demo & Orden Checkboxes) */}
                    <div className="flex flex-col items-stretch sm:items-end gap-1.5 sm:gap-2 shrink-0 w-full lg:w-auto pt-2 lg:pt-0 border-t lg:border-t-0 border-[#DFCBB3]/45">
                      {/* Propietario / AI Manager Order Verification CTA */}
                      {isLeader && isOrderPendingVerify && (
                        <button
                          type="button"
                          disabled={isVerifyingThis}
                          data-preserve-surface="true"
                          onClick={() => handleVerifyOrder(lead)}
                          className="inline-flex min-h-[36px] sm:min-h-[40px] w-full sm:w-auto items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:brightness-110 px-3 sm:px-4 py-1.5 sm:py-2 text-[11px] sm:text-xs font-bold text-white shadow-sm transition-all cursor-pointer disabled:opacity-50"
                        >
                          <BadgeCheck className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" />
                          <span>{isVerifyingThis ? 'Verificando orden...' : 'Verificar Orden'}</span>
                        </button>
                      )}

                      <div className="relative flex flex-wrap sm:flex-row sm:items-center gap-1.5 sm:gap-2 w-full sm:w-auto">
                        {/* Stage 1: Cita vs En Reposo (Propietario & AI Manager) */}
                        {isLeader && (
                          <div
                            role="group"
                            aria-label="Etapa Cita o En Reposo"
                            className="inline-flex items-center rounded-xl p-0.5 sm:p-1 border border-[#DFCBB3]/85 bg-[#FAF3E8]/80"
                          >
                            <button
                              type="button"
                              disabled={isUpdatingStatusThis}
                              aria-pressed={isInCitaStage}
                              data-preserve-surface={isInCitaStage ? 'true' : undefined}
                              onClick={() => handleOpenCitaModal(lead)}
                              title={
                                isInCitaStage
                                  ? 'Reprogramar fecha, franja y hora de la cita'
                                  : 'Agendar fecha, franja y hora de la cita'
                              }
                              className={`inline-flex min-h-[34px] items-center justify-center gap-1 sm:gap-1.5 rounded-lg px-2.5 sm:px-3 py-1 sm:py-1.5 text-[11px] sm:text-xs font-bold transition-all cursor-pointer disabled:opacity-55 ${
                                isInCitaStage
                                  ? 'bg-rose-600 text-white shadow-xs'
                                  : 'text-[#594133] hover:bg-white/80'
                              }`}
                            >
                              <CalendarCheck2 className="h-3.5 w-3.5 shrink-0" />
                              <span>Cita</span>
                            </button>
                            <button
                              type="button"
                              disabled={isUpdatingStatusThis}
                              aria-pressed={isReposo}
                              data-preserve-surface={isReposo ? 'true' : undefined}
                              onClick={() => handleSetStageReposo(lead)}
                              title={
                                hasOrder && !isAiManager
                                  ? `Mover a En Reposo (requiere contraseña de ${authRankLabel} o AI Manager)`
                                  : 'Mover a En Reposo'
                              }
                              className={`inline-flex min-h-[34px] items-center justify-center gap-1 sm:gap-1.5 rounded-lg px-2.5 sm:px-3 py-1 sm:py-1.5 text-[11px] sm:text-xs font-bold transition-all cursor-pointer disabled:opacity-55 ${
                                isReposo
                                  ? 'bg-gradient-to-r from-orange-500 to-amber-600 text-white shadow-xs'
                                  : 'text-[#6E5341] hover:bg-orange-50 hover:text-orange-700'
                              }`}
                            >
                              <PauseCircle className="h-3.5 w-3.5 shrink-0" />
                              <span className="sm:hidden">Reposo</span>
                              <span className="hidden sm:inline">En Reposo</span>
                            </button>
                          </div>
                        )}

                        {canQuickRescheduleExpired ? (
                          <button
                            type="button"
                            disabled={isUpdatingStatusThis}
                            data-preserve-surface="true"
                            onClick={() => handleOpenCitaModal(lead)}
                            title="Reagendar cita caducada a hoy o una fecha futura"
                            className="inline-flex min-h-[36px] items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-rose-600 to-amber-600 hover:brightness-110 px-3 sm:px-3.5 py-1 sm:py-1.5 text-[11px] sm:text-xs font-bold text-white shadow-sm transition-all cursor-pointer disabled:opacity-55 shrink-0"
                          >
                            <CalendarClock className="h-3.5 w-3.5 shrink-0" />
                            <span>Reagendar</span>
                          </button>
                        ) : (
                          isLeader &&
                          isInCitaStage && (
                            <button
                              type="button"
                              disabled={isUpdatingStatusThis}
                              onClick={() => handleOpenCitaModal(lead)}
                              title="Reprogramar fecha, franja u hora de la cita"
                              className="inline-flex min-h-[36px] items-center justify-center gap-1 sm:gap-1.5 rounded-xl border border-[#DFCBB3] bg-white/85 hover:bg-[#FAF3E8] px-2.5 sm:px-3 py-1 sm:py-1.5 text-[11px] sm:text-xs font-bold text-[#594133] transition-colors cursor-pointer disabled:opacity-55"
                            >
                              <CalendarClock className="h-3.5 w-3.5 shrink-0 text-[#B84A27]" />
                              <span>Reprogramar</span>
                            </button>
                          )
                        )}

                        {/* Stage 2: Independent Checkboxes [✓] Demo & [✓] Orden (once in Cita; locked read-only or expired for Vendedor) */}
                        {isVendedorReadOnly ? (
                          <div
                            data-dsb-disabled-control="true"
                            role="status"
                            aria-label="Solo visible · Podrás marcar Demo u Orden cuando Telemarketing agende la cita"
                            className="flex items-start gap-2 rounded-xl border border-stone-300/80 bg-stone-100/80 px-2.5 sm:px-3 py-2 sm:py-2.5 text-[11px] sm:text-xs font-semibold text-stone-600 w-full lg:max-w-[290px] min-w-0"
                          >
                            <Lock className="h-3.5 w-3.5 shrink-0 mt-0.5 opacity-85" />
                            <span className="min-w-0 leading-snug break-words text-[11px] sm:text-[11.5px]">
                              Solo visible · Podrás marcar Demo u Orden cuando Telemarketing agende
                              la cita
                            </span>
                          </div>
                        ) : (
                          isInCitaStage && (
                            <div className="flex flex-col items-stretch sm:items-end gap-1.5 w-full sm:w-auto max-w-full min-w-0">
                              <div
                                role="group"
                                aria-label="Casillas independientes de Demo y Orden"
                                className="inline-flex flex-wrap items-center gap-1.5 sm:gap-2"
                              >
                                <button
                                  type="button"
                                  role="checkbox"
                                  aria-checked={hasDemo}
                                  aria-disabled={isExpiredLockedForVendedor || undefined}
                                  disabled={isUpdatingStatusThis || isExpiredLockedForVendedor}
                                  data-preserve-surface={hasDemo && !isExpiredLockedForVendedor ? 'true' : undefined}
                                  data-dsb-disabled-control={isExpiredLockedForVendedor ? 'true' : undefined}
                                  onClick={() => handleToggleDemoCheckbox(lead)}
                                  title={
                                    isExpiredLockedForVendedor
                                      ? 'Cita caducada · Solicita a tu Distribuidor o Propietario reagendarla para marcar Demo u Orden'
                                      : hasDemo
                                        ? 'Desmarcar Demo (libre, sin contraseña)'
                                        : 'Marcar Demo (libre, sin contraseña)'
                                  }
                                  className={`inline-flex min-h-[36px] items-center justify-center gap-1.5 sm:gap-2 rounded-xl border px-2.5 sm:px-3.5 py-1 sm:py-1.5 text-[11px] sm:text-xs font-bold transition-all ${
                                    isExpiredLockedForVendedor
                                      ? 'border-stone-300/80 bg-stone-100/80 text-stone-500 opacity-65 cursor-not-allowed'
                                      : hasDemo
                                        ? 'bg-sky-600 border-sky-500 text-white shadow-xs hover:bg-sky-700 cursor-pointer disabled:opacity-55'
                                        : 'border-[#DFCBB3] bg-white/85 text-[#4E382B] hover:border-sky-400 hover:bg-sky-50/85 cursor-pointer disabled:opacity-55'
                                  }`}
                                >
                                  {isExpiredLockedForVendedor ? (
                                    <Lock className="h-3.5 w-3.5 shrink-0 opacity-80" />
                                  ) : hasDemo ? (
                                    <CheckSquare className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" />
                                  ) : (
                                    <Square className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0 opacity-75" />
                                  )}
                                  <span>Demo</span>
                                </button>

                                <button
                                  type="button"
                                  role="checkbox"
                                  aria-checked={hasOrder}
                                  aria-disabled={isExpiredLockedForVendedor || undefined}
                                  disabled={isUpdatingStatusThis || isExpiredLockedForVendedor}
                                  data-preserve-surface={hasOrder && !isExpiredLockedForVendedor ? 'true' : undefined}
                                  data-dsb-disabled-control={isExpiredLockedForVendedor ? 'true' : undefined}
                                  onClick={() => handleToggleOrderCheckbox(lead)}
                                  title={
                                    isExpiredLockedForVendedor
                                      ? 'Cita caducada · Solicita a tu Distribuidor o Propietario reagendarla para marcar Demo u Orden'
                                      : hasOrder
                                        ? isAiManager
                                          ? 'Desmarcar Orden (confirmación AI Manager)'
                                          : `Desmarcar Orden (requiere contraseña de ${authRankLabel} o AI Manager)`
                                        : 'Marcar Orden (ingresar monto)'
                                  }
                                  className={`inline-flex min-h-[36px] items-center justify-center gap-1.5 sm:gap-2 rounded-xl border px-2.5 sm:px-3.5 py-1 sm:py-1.5 text-[11px] sm:text-xs font-bold transition-all ${
                                    isExpiredLockedForVendedor
                                      ? 'border-stone-300/80 bg-stone-100/80 text-stone-500 opacity-65 cursor-not-allowed'
                                      : hasOrder
                                        ? 'bg-emerald-600 border-emerald-500 text-white shadow-xs hover:bg-emerald-700 cursor-pointer disabled:opacity-55'
                                        : 'border-[#DFCBB3] bg-white/85 text-[#4E382B] hover:border-emerald-400 hover:bg-emerald-50/80 cursor-pointer disabled:opacity-55'
                                  }`}
                                >
                                  {isExpiredLockedForVendedor ? (
                                    <Lock className="h-3.5 w-3.5 shrink-0 opacity-80" />
                                  ) : hasOrder ? (
                                    <CheckSquare className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" />
                                  ) : (
                                    <Square className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0 opacity-75" />
                                  )}
                                  <span>Orden</span>
                                  {!isExpiredLockedForVendedor && hasOrder && !isAiManager && (
                                    <Lock className="h-2.5 w-2.5 sm:h-3 sm:w-3 shrink-0 opacity-85" />
                                  )}
                                </button>
                              </div>

                              {isExpiredLockedForVendedor && (
                                <div
                                  role="status"
                                  aria-label="Cita caducada · Solicita a tu Distribuidor o Propietario reagendarla para marcar Demo u Orden"
                                  className="flex items-start gap-2 rounded-xl border border-rose-300/80 bg-rose-50/90 px-2.5 sm:px-3 py-2 text-[11px] sm:text-xs font-semibold text-rose-800 w-full lg:max-w-[310px] min-w-0"
                                >
                                  <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-rose-600 mt-0.5" />
                                  <span className="min-w-0 leading-snug break-words text-[11px] sm:text-[11.5px]">
                                    Cita caducada · Solicita a tu Distribuidor o Propietario reagendarla
                                    para marcar Demo u Orden
                                  </span>
                                </div>
                              )}
                            </div>
                          )
                        )}

                        <AnimatePresence>
                          {showLockHint && (
                            <motion.div
                              initial={{ opacity: 0, y: 4 }}
                              animate={{ opacity: 1, y: 0 }}
                              exit={{ opacity: 0 }}
                              className="mt-1 sm:mt-0 sm:absolute sm:right-0 sm:-bottom-8 z-20 rounded-lg bg-[#22150E] px-2.5 py-1 text-[10px] font-semibold text-amber-200 shadow-lg text-center sm:whitespace-nowrap"
                            >
                              Primero selecciona “Cita” para marcar Demo u Orden
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>
                    </div>
                  </div>

                  {/* Order amount bar when hasOrder (orden or ambas) */}
                  {hasOrder &&
                    (isOrderAmountLocked ? (
                      <div className="mt-3 pt-2.5 sm:pt-3 border-t border-stone-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-stone-100/90 rounded-xl px-3 sm:px-3.5 py-2.5 min-w-0 max-w-full">
                        <div className="flex items-center gap-2 text-xs font-semibold text-stone-600 min-w-0">
                          {isOrderVerified ? (
                            <BadgeCheck className="h-4 w-4 shrink-0 text-emerald-600" />
                          ) : (
                            <Lock className="h-3.5 w-3.5 shrink-0 text-amber-600" />
                          )}
                          <span className="min-w-0 break-words">
                            {isOrderVerified
                              ? `Monto de la orden verificado${lead.orderVerifiedBy ? ` por ${lead.orderVerifiedBy}` : ''}:`
                              : `Monto de la orden confirmado (pendiente de verificación del ${authRankLabel}):`}
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          <span className="inline-flex items-center gap-1 rounded-lg border border-stone-300 bg-white/80 px-3 py-1 font-mono text-xs font-bold text-stone-700 tabular-nums">
                            ${Number(lead.orderAmount).toLocaleString('en-US')} USD
                          </span>
                          <span
                            data-preserve-surface="true"
                            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white ${
                              isOrderVerified ? 'bg-emerald-600' : 'bg-amber-500/90'
                            }`}
                          >
                            {isOrderVerified ? (
                              <>
                                <BadgeCheck className="h-2.5 w-2.5 shrink-0" />
                                Verificada
                              </>
                            ) : (
                              <>
                                <Lock className="h-2.5 w-2.5 shrink-0" />
                                Por verificar
                              </>
                            )}
                          </span>
                        </div>
                      </div>
                    ) : (
                      <div className="mt-3 pt-2.5 sm:pt-3 border-t border-amber-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 bg-amber-50/70 rounded-xl px-3 py-2.5 min-w-0 max-w-full">
                        <span className="text-xs font-semibold text-[#594133] min-w-0 break-words">
                          Monto de la orden (al guardar quedará bloqueado):
                        </span>
                        <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 w-full sm:w-auto min-w-0">
                          <div className="flex items-center gap-1.5 flex-1 min-w-[110px] sm:flex-none">
                            <span className="text-sm sm:text-xs font-bold text-[#6E5341] shrink-0">$</span>
                            <input
                              type="number"
                              min={1}
                              disabled={isSavingAmountThis}
                              value={amountDraft[lead.id] ?? String(defaultTicketAmount)}
                              onChange={(e) =>
                                setAmountDraft((prev) => ({ ...prev, [lead.id]: e.target.value }))
                              }
                              className="w-full min-w-0 sm:w-28 min-h-[42px] sm:min-h-[34px] rounded-xl sm:rounded-lg border border-[#DFCBB3] bg-white px-3 py-1.5 text-base sm:text-xs font-mono font-bold text-[#22150E] tabular-nums focus:outline-none focus:ring-2 focus:ring-[#C88A2B]/40 disabled:opacity-60"
                            />
                          </div>
                          <button
                            type="button"
                            disabled={isSavingAmountThis}
                            onClick={() => handleSaveOrderAmount(lead)}
                            className="min-h-[42px] sm:min-h-[34px] flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 rounded-xl sm:rounded-lg bg-[#22150E] px-3.5 sm:px-3 py-1.5 text-xs font-semibold text-white whitespace-nowrap hover:bg-[#3A2418] transition-colors cursor-pointer shrink-0 disabled:opacity-60"
                          >
                            <Lock className="h-3 w-3 shrink-0" />
                            <span>{isSavingAmountThis ? 'Guardando...' : 'Guardar y bloquear'}</span>
                          </button>
                        </div>
                      </div>
                    ))}

                  {/* Expandable Notes Editor (Propietario) */}
                  <AnimatePresence>
                    {notesOpen && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        className="overflow-hidden"
                      >
                        {hasStatusLock || isVendedor ? (
                          <div className="mt-3 pt-2.5 sm:pt-3 border-t border-stone-200 flex items-start gap-2 rounded-xl bg-stone-100/80 px-3 sm:px-3.5 py-2.5 text-xs text-stone-600 min-w-0 max-w-full">
                            <Lock className="h-3.5 w-3.5 shrink-0 text-stone-400 mt-0.5" />
                            <p className="min-w-0 break-words leading-relaxed">
                              {lead.notes || 'Sin nota registrada.'}
                            </p>
                          </div>
                        ) : (
                          <div className="mt-3 pt-2.5 sm:pt-3 border-t border-[#EFE3D2] flex flex-col sm:flex-row gap-2 min-w-0">
                            <input
                              type="text"
                              value={notesDraft[lead.id] ?? ''}
                              onChange={(e) =>
                                setNotesDraft((prev) => ({ ...prev, [lead.id]: e.target.value }))
                              }
                              placeholder="Escribe notas sobre el cliente, preferencia o seguimiento..."
                              className="flex-1 min-w-0 w-full min-h-[42px] sm:min-h-[44px] rounded-xl border border-[#DFCBB3] bg-[#FCF8F2] px-3.5 py-2 text-base sm:text-xs text-[#22150E] focus:bg-white focus:border-[#B84A27] focus:outline-none"
                            />
                            <button
                              type="button"
                              onClick={() => handleSaveNotes(lead)}
                              className="min-h-[42px] sm:min-h-[44px] w-full sm:w-auto rounded-xl bg-[#22150E] px-4 py-2 text-xs font-semibold text-white hover:bg-[#3A2418] cursor-pointer shrink-0"
                            >
                              Guardar nota
                            </button>
                          </div>
                        )}
                      </motion.div>
                    )}
                  </AnimatePresence>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Progressive Pagination Footer */}
        {filteredLeads.length > 0 && (
          <div className="mt-2.5 sm:mt-4 pt-2.5 sm:pt-3 border-t border-slate-900/10 flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-2.5">
            <span className="text-[11px] sm:text-xs font-semibold text-[#594133] tabular-nums">
              Mostrando {displayedLeads.length} de {filteredLeads.length}{' '}
              {filteredLeads.length === 1 ? 'prospecto' : 'prospectos'}
            </span>

            {remainingLeadsCount > 0 && (
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setVisibleLimit((prev) => prev + 20)}
                  className="inline-flex min-h-[36px] sm:min-h-[38px] flex-1 sm:flex-none items-center justify-center gap-1.5 rounded-xl border border-[#DFCBB3] bg-white/85 hover:bg-white px-3.5 py-1.5 text-[11.5px] sm:text-xs font-bold text-[#22150E] transition-colors cursor-pointer touch-manipulation tabular-nums"
                >
                  <span>Mostrar 20 más (quedan {remainingLeadsCount})</span>
                </button>
                <button
                  type="button"
                  onClick={() => setVisibleLimit(filteredLeads.length)}
                  className="inline-flex min-h-[36px] sm:min-h-[38px] items-center justify-center rounded-xl px-2.5 py-1.5 text-[11.5px] sm:text-xs font-bold text-[#8B0018] hover:underline transition-colors cursor-pointer touch-manipulation whitespace-nowrap"
                >
                  Ver todos
                </button>
              </div>
            )}
          </div>
        )}
      </section>

      {/* Modal 1: Order Confirmation & Leader Verification Lock */}
      <AnimatePresence>
        {confirmOrderModal && (
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="confirm-order-title"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#1c1009]/65 backdrop-blur-xs sm:backdrop-blur-sm p-3 sm:p-4 overflow-y-auto overscroll-contain"
            onClick={() => !confirmLoading && setConfirmOrderModal(null)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96 }}
              onClick={(e) => e.stopPropagation()}
              className="dsb-glass-strong w-full max-w-[calc(100vw-1.5rem)] sm:max-w-md max-h-[90dvh] overflow-y-auto overscroll-contain rounded-[24px] sm:rounded-3xl border border-[#E6D5BF] p-4 sm:p-6 shadow-2xl space-y-3.5 sm:space-y-4"
            >
              <div className="flex items-start justify-between gap-2.5 sm:gap-3">
                <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
                  <div className="flex h-10 w-10 sm:h-11 sm:w-11 shrink-0 items-center justify-center rounded-xl sm:rounded-2xl bg-amber-100 border border-amber-300 text-[#8C3318]">
                    <ShieldAlert className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#B84A27] block">
                      Confirmación de Orden · Verificación de {authRankLabel}
                    </span>
                    <h3
                      id="confirm-order-title"
                      className="font-serif text-base sm:text-xl font-bold text-[#22150E] leading-snug"
                    >
                      ¿Confirmar cierre de Orden?
                    </h3>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={confirmLoading}
                  onClick={() => setConfirmOrderModal(null)}
                  aria-label="Cerrar confirmación"
                  className="flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-full text-[#7B5D4A] hover:bg-[#FAF3E8] cursor-pointer"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="rounded-2xl border border-[#E6D5BF] bg-[#FAF3E8]/75 p-3 sm:p-3.5 space-y-2 text-xs">
                <div className="flex items-start justify-between gap-2">
                  <span className="text-[#6E5341] shrink-0">Prospecto:</span>
                  <strong className="text-[#22150E] text-right min-w-0 break-words">
                    {confirmOrderModal.lead.name}
                  </strong>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[#6E5341] shrink-0">Número de orden / cupón:</span>
                  <span className="rounded-md bg-white border border-[#E6C99E] px-2 py-0.5 font-mono font-bold text-[#8C4A19] break-all">
                    {confirmOrderModal.lead.claimCode}
                  </span>
                </div>
              </div>

              <div className="rounded-2xl border border-[#DFCBB3] bg-[#FFF8EC] p-3 sm:p-3.5 space-y-2">
                <label
                  htmlFor="confirm-order-amount-input"
                  className="block text-xs font-bold text-[#22150E]"
                >
                  Monto de la orden ($ USD)
                </label>
                <div className="flex items-center gap-2 min-w-0">
                  <span className="text-sm font-bold text-[#6E5341] shrink-0">$</span>
                  <input
                    id="confirm-order-amount-input"
                    type="number"
                    min={1}
                    step="any"
                    disabled={confirmLoading}
                    value={confirmOrderAmount}
                    onChange={(e) => {
                      setConfirmOrderAmount(e.target.value);
                      setConfirmError(null);
                    }}
                    className="flex-1 min-w-0 min-h-[44px] rounded-xl border border-[#DFCBB3] bg-white px-3.5 py-2 text-base sm:text-sm font-mono font-bold text-[#22150E] tabular-nums focus:border-[#B84A27] focus:outline-none"
                  />
                  <span className="text-xs font-semibold text-[#7B5D4A] shrink-0">USD</span>
                </div>
                <p className="text-[11px] text-[#7B5D4A] leading-relaxed">
                  Actualiza el Ticket Promedio y el volumen de ventas de tu equipo. La casilla Demo
                  permanece independiente y libre.
                </p>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="confirm-order-notes"
                  className="block text-xs font-semibold text-[#594133]"
                >
                  Nota opcional
                </label>
                <textarea
                  id="confirm-order-notes"
                  rows={2}
                  disabled={confirmLoading}
                  value={confirmNotes}
                  onChange={(e) => setConfirmNotes(e.target.value)}
                  placeholder="Ej. Demostración en domicilio, adquirió set de ollas..."
                  className="w-full rounded-xl border border-[#DFCBB3] bg-[#FCF8F2] px-3 py-2 text-base sm:text-xs text-[#22150E] focus:bg-white focus:border-[#B84A27] focus:outline-none resize-none"
                />
              </div>

              <div className="rounded-2xl border border-amber-300 bg-amber-50/85 p-3 sm:p-3.5 text-xs text-amber-950 space-y-1.5">
                <p className="font-bold flex items-center gap-1.5 text-[#8C3318]">
                  <ShieldCheck className="h-4 w-4 shrink-0" />
                  <span>Bloqueo para verificación del {authRankLabel}</span>
                </p>
                <p className="leading-relaxed">
                  <strong>
                    Al confirmar una Orden, quedará pendiente de verificación del {authRankLabel}.
                  </strong>{' '}
                  Para desmarcar la Orden después se requerirá la contraseña del {authRankLabel}{' '}
                  encargado o del AI Manager.
                </p>
              </div>

              {confirmError && (
                <div className="flex items-start gap-2 rounded-xl border border-rose-300 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-800">
                  <AlertTriangle className="h-4 w-4 shrink-0 text-rose-600 mt-0.5" />
                  <span className="min-w-0 break-words">{confirmError}</span>
                </div>
              )}

              <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2 pt-1">
                <button
                  type="button"
                  disabled={confirmLoading}
                  onClick={() => setConfirmOrderModal(null)}
                  className="min-h-[44px] w-full sm:w-auto rounded-full border border-[#DFCBB3] px-4 py-2 text-xs font-semibold text-[#6E5341] hover:bg-[#FAF3E8] cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  disabled={confirmLoading}
                  data-preserve-surface="true"
                  onClick={handleConfirmOrderAssign}
                  className="min-h-[44px] w-full sm:w-auto inline-flex items-center justify-center gap-1.5 rounded-full bg-gradient-to-r from-[#22150E] to-[#8C3318] px-4 sm:px-5 py-2 text-xs font-bold text-[#FFFDF9] text-center shadow hover:brightness-110 transition-all cursor-pointer disabled:opacity-60"
                >
                  <Check className="h-3.5 w-3.5 shrink-0" />
                  <span>{confirmLoading ? 'Confirmando...' : 'Confirmar Orden'}</span>
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Modal 2: Propietario / AI Manager Authorization Modal (Uncheck Orden, Move to Reposo, Reactivate) */}
      <AnimatePresence>
        {leaderRevertModal && (
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="leader-revert-title"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#120804]/78 px-3 sm:px-4 py-4 sm:py-6 backdrop-blur-sm sm:backdrop-blur-md overflow-y-auto overscroll-contain"
            onClick={() => !leaderLoading && setLeaderRevertModal(null)}
          >
            <motion.form
              initial={{ opacity: 0, scale: 0.94, y: 14 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95 }}
              onClick={(e) => e.stopPropagation()}
              onSubmit={handleSubmitLeaderRevert}
              autoComplete="off"
              data-preserve-surface="true"
              className="relative w-full max-w-[calc(100vw-1.5rem)] sm:max-w-[440px] max-h-[90dvh] overflow-y-auto overscroll-contain rounded-[24px] sm:rounded-[28px] border border-[#C88A2B]/55 bg-gradient-to-b from-[#23140D] via-[#1A0E08] to-[#120804] p-4 sm:p-6 text-[#FFFDF9] shadow-[0_32px_80px_-14px_rgba(0,0,0,0.85)] space-y-3.5 sm:space-y-4"
            >
              <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#8C3318] via-[#F4CA73] to-[#C88A2B]" />

              <div className="flex items-start justify-between gap-2.5 sm:gap-3">
                <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
                  <div className="flex h-10 w-10 sm:h-11 sm:w-11 shrink-0 items-center justify-center rounded-xl sm:rounded-2xl border border-[#F4CA73]/40 bg-[#F4CA73]/15 text-[#F4CA73]">
                    <KeyRound className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <span className="text-[11px] font-bold tracking-[0.08em] text-[#F4CA73] block">
                      {leaderRevertModal.requirePassword ? (
                        <>
                          Autorización de{' '}
                          <span className="font-role-fraktur text-sm font-normal">
                            {isLiderRank ? 'Propietario' : isDistribuidor ? 'Distribuidor' : 'Propietario / Distribuidor'}
                          </span>{' '}
                          o AI Manager
                        </>
                      ) : (
                        <>
                          Confirmación{' '}
                          <span className="font-role-fraktur text-sm font-normal">AI Manager</span>
                        </>
                      )}
                    </span>
                    <h3
                      id="leader-revert-title"
                      className="font-serif text-base sm:text-xl font-bold text-white leading-snug"
                    >
                      {leaderRevertModal.mode === 'uncheck_order'
                        ? 'Desmarcar Orden'
                        : leaderRevertModal.mode === 'move_to_reposo'
                          ? 'Mover a En Reposo'
                          : 'Revertir y reactivar código'}
                    </h3>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={leaderLoading}
                  onClick={() => setLeaderRevertModal(null)}
                  aria-label="Cerrar modal de autorización"
                  className="flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-xl text-[#C8B29A] hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="rounded-2xl border border-[#F4CA73]/25 bg-white/[0.04] p-3 sm:p-3.5 text-xs space-y-1.5 text-[#E8D5BE]">
                <div className="flex items-start justify-between gap-2">
                  <span className="shrink-0">Prospecto:</span>
                  <strong className="text-white text-right min-w-0 break-words">
                    {leaderRevertModal.lead.name}
                  </strong>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="shrink-0">Número de orden:</span>
                  <span className="font-mono font-bold text-[#F4CA73] break-all">
                    {leaderRevertModal.lead.claimCode}
                  </span>
                </div>
                <div className="flex items-start justify-between gap-2">
                  <span className="shrink-0">Detalle:</span>
                  <strong className="text-white text-right min-w-0 break-words">
                    {leaderRevertModal.mode === 'uncheck_order'
                      ? leaderRevertModal.requirePassword
                        ? isLiderRank
                          ? 'Se requiere tu contraseña de Propietario o la de AI Manager'
                          : isDistribuidor
                            ? 'Se requiere tu contraseña de Distribuidor o la de AI Manager'
                            : 'Se requiere la contraseña del Propietario/Distribuidor encargado o del AI Manager'
                        : 'Se desmarcará la Orden (la casilla Demo permanece sin cambios)'
                      : leaderRevertModal.mode === 'move_to_reposo'
                        ? isLiderRank
                          ? 'Mover a En Reposo con Orden activa requiere tu contraseña de Propietario o la de AI Manager'
                          : 'Mover a En Reposo con Orden activa requiere tu contraseña de Distribuidor o la de AI Manager'
                        : 'Quitar clasificación y reactivar código'}
                  </strong>
                </div>
              </div>

              {leaderRevertModal.requirePassword && (
                <div className="space-y-1.5">
                  <label
                    htmlFor="dsb-leader-revert-password"
                    className="flex items-center gap-1.5 text-xs font-bold text-[#F4CA73]"
                  >
                    <Lock className="h-3.5 w-3.5" />
                    {isLiderRank
                      ? 'Tu contraseña de Propietario o la de AI Manager'
                      : isDistribuidor
                        ? 'Tu contraseña de Distribuidor o la de AI Manager'
                        : 'Contraseña del Propietario/Distribuidor encargado o AI Manager'}
                  </label>
                  <div className="relative">
                    <input
                      id="dsb-leader-revert-password"
                      type={showLeaderPassword ? 'text' : 'password'}
                      autoFocus
                      disabled={leaderLoading}
                      value={leaderPassword}
                      onChange={(e) => {
                        setLeaderPassword(e.target.value);
                        setLeaderError(null);
                      }}
                      placeholder={
                        isLiderRank
                          ? 'Ingresa tu contraseña de Propietario o la de AI Manager'
                          : isDistribuidor
                            ? 'Ingresa tu contraseña de Distribuidor o la de AI Manager'
                            : 'Ingresa la contraseña de Propietario/Distribuidor o AI Manager'
                      }
                      className="w-full min-h-[44px] rounded-xl border border-[#F4CA73]/40 bg-[#110804] pl-3.5 pr-12 py-2.5 text-base sm:text-sm text-white placeholder:text-white/35 focus:border-[#F4CA73] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowLeaderPassword((prev) => !prev)}
                      aria-label={showLeaderPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                      className="absolute right-1 top-1/2 -translate-y-1/2 flex h-10 w-10 items-center justify-center rounded-lg text-white/55 hover:text-[#F4CA73] cursor-pointer"
                    >
                      {showLeaderPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>
              )}

              {leaderError && (
                <div className="flex items-start gap-2 rounded-xl border border-rose-400/40 bg-rose-950/65 px-3.5 py-2.5 text-xs font-semibold text-rose-200">
                  <AlertTriangle className="h-4 w-4 shrink-0 text-rose-400 mt-0.5" />
                  <span className="min-w-0 break-words">{leaderError}</span>
                </div>
              )}

              <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-2.5 pt-1">
                <button
                  type="button"
                  disabled={leaderLoading}
                  onClick={() => setLeaderRevertModal(null)}
                  className="min-h-[44px] w-full sm:w-auto rounded-full border border-white/15 bg-white/5 px-4 py-2 text-xs font-semibold text-[#EAD5BC] hover:bg-white/10 transition-colors cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={leaderLoading}
                  data-preserve-surface="true"
                  className="inline-flex min-h-[44px] w-full sm:w-auto items-center justify-center gap-1.5 rounded-full bg-gradient-to-r from-[#C88A2B] via-[#F4CA73] to-[#C88A2B] px-5 py-2 text-xs font-bold text-[#1A0E08] shadow-lg hover:brightness-105 transition-all cursor-pointer disabled:opacity-60"
                >
                  <RotateCcw className="h-3.5 w-3.5 shrink-0" />
                  <span>
                    {leaderLoading
                      ? 'Procesando...'
                      : leaderRevertModal.mode === 'uncheck_order'
                        ? 'Confirmar y desmarcar Orden'
                        : 'Autorizar cambio'}
                  </span>
                </button>
              </div>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Modal 3: Enhanced Manual Prospect Registration */}
      <AnimatePresence>
        {manualOpen && (
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="manual-prospect-title"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#1c1009]/60 backdrop-blur-xs sm:backdrop-blur-sm p-3 sm:p-4 overflow-y-auto overscroll-contain"
            onClick={closeManualModal}
          >
            <motion.form
              initial={{ opacity: 0, scale: 0.94, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96 }}
              onClick={(e) => e.stopPropagation()}
              onSubmit={handleManualSubmit}
              className="dsb-glass-strong w-full max-w-[calc(100vw-1.5rem)] sm:max-w-xl max-h-[90dvh] overflow-y-auto overscroll-contain rounded-[24px] sm:rounded-3xl border border-[#E6D5BF] p-4 sm:p-6 shadow-2xl space-y-4"
            >
              {/* Modal Title */}
              <div className="flex items-start justify-between gap-2 pb-2 border-b border-[#E6D5BF]/70">
                <div className="min-w-0 flex-1">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#B84A27] block">
                    {manualScheduleNow
                      ? isVendedor
                        ? 'Cita en caliente · Desbloqueada al instante para Demo/Orden'
                        : 'Cita en caliente · Pasa directo al Vendedor'
                      : isVendedor
                        ? 'Visible en tu lista (solo lectura) · Telemarketing agenda la cita'
                        : 'Estado neutro · Se envía a la cola de Telemarketing'}
                  </span>
                  <h3
                    id="manual-prospect-title"
                    className="font-serif text-lg sm:text-xl font-bold text-[#22150E]"
                  >
                    Nuevo prospecto manual
                  </h3>
                </div>
                <button
                  type="button"
                  disabled={manualSubmitting}
                  onClick={closeManualModal}
                  aria-label="Cerrar modal"
                  className="flex min-h-[42px] min-w-[42px] shrink-0 items-center justify-center rounded-full p-1 text-[#7B5D4A] hover:bg-[#FAF3E8] cursor-pointer"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              {/* 0. 3-Step Cascading Assignment: Propietario -> Vendedor -> Embajador */}
              {(isAiManager || isLeader) && (
                <div className="rounded-2xl border border-[#C88A2B]/50 bg-[#FAF3E8]/80 p-3.5 space-y-2.5">
                  {isAiManager && (
                    <div className="space-y-1">
                      <label
                        htmlFor="manual-leader-select"
                        className="flex items-center gap-1.5 text-xs font-bold text-[#4E382B]"
                      >
                        <Crown className="h-3.5 w-3.5 shrink-0 text-[#C88A2B]" />
                        <span>1. Propietario / Distribuidor asignado *</span>
                      </label>
                      <DsbSelect
                        id="manual-leader-select"
                        value={manualLeaderId}
                        onChange={(nextLeaderId) => {
                          setManualLeaderId(nextLeaderId);
                          setManualVendedorId('');
                          setManualEmbajadorId('');
                          setManualEventId('');
                          setManualError(null);
                        }}
                        options={manualLeaderSelectOptions}
                        placeholder="Selecciona un Propietario o Distribuidor..."
                        ariaLabel="Propietario o Distribuidor asignado"
                        searchable={activeLeaders.length > 5}
                        size="md"
                      />
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div className="space-y-1 min-w-0">
                      <label
                        htmlFor="manual-vendedor-select"
                        className="flex items-center gap-1.5 text-xs font-bold text-[#4E382B]"
                      >
                        <Briefcase className="h-3.5 w-3.5 shrink-0 text-[#B84A27]" />
                        <span>{isAiManager ? '2. Vendedor' : '1. Vendedor'}</span>
                      </label>
                      <DsbSelect
                        id="manual-vendedor-select"
                        value={manualVendedorId}
                        onChange={(nextVendedorId) => {
                          setManualVendedorId(nextVendedorId);
                          setManualEmbajadorId('');
                          setManualError(null);
                        }}
                        options={manualVendedorSelectOptions}
                        placeholder={manualVendedorDirectLabel}
                        ariaLabel="Vendedor asignado"
                        searchable={cascadingVendedores.length > 5}
                        size="md"
                      />
                    </div>

                    <div className="space-y-1 min-w-0">
                      <label
                        htmlFor="manual-embajador-select"
                        className="flex items-center gap-1.5 text-xs font-bold text-[#4E382B]"
                      >
                        <Sparkles className="h-3.5 w-3.5 shrink-0 text-[#C88A2B]" />
                        <span>{isAiManager ? '3. Embajador' : '2. Embajador'}</span>
                      </label>
                      <DsbSelect
                        id="manual-embajador-select"
                        value={manualEmbajadorId}
                        onChange={(nextEmbId) => {
                          setManualEmbajadorId(nextEmbId);
                          setManualError(null);
                        }}
                        options={manualEmbajadorSelectOptions}
                        ariaLabel="Embajador asignado"
                        searchable={cascadingEmbajadores.length > 5}
                        size="md"
                      />
                    </div>
                  </div>

                  <p className="text-[11px] text-[#6E5341] leading-snug">
                    {isAiManager
                      ? 'Cascada automática: elegir Propietario o Distribuidor filtra sus Vendedores y Eventos; elegir Vendedor filtra sus Embajadores.'
                      : isLiderRank
                        ? 'Elige un Vendedor de tu equipo (o Directo de tu organización) y opcionalmente uno de sus Embajadores.'
                        : 'Elige un Vendedor de tu equipo (o Directo del Distribuidor) y opcionalmente uno de sus Embajadores.'}
                  </p>
                </div>
              )}

              {/* 1. Source Selector: Prospecto General vs De un Evento */}
              <div className="space-y-2">
                <label className="block text-xs font-bold text-[#594133]">
                  Origen del prospecto
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setManualSourceType('general');
                      setManualError(null);
                    }}
                    data-preserve-surface={manualSourceType === 'general' ? 'true' : undefined}
                    className={`min-h-[42px] rounded-xl border px-3 py-2 text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                      manualSourceType === 'general'
                        ? roleTheme.activePillClass
                        : 'border-[#DFCBB3] bg-[#FCF8F2] text-[#594133] hover:bg-[#FAF3E8]'
                    }`}
                  >
                    <span>Prospecto General</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setManualSourceType('event');
                      if (!manualEventId && modalActiveEvents.length > 0) {
                        setManualEventId(modalActiveEvents[0].id);
                      }
                      setManualError(null);
                    }}
                    data-preserve-surface={manualSourceType === 'event' ? 'true' : undefined}
                    className={`min-h-[42px] rounded-xl border px-3 py-2 text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                      manualSourceType === 'event'
                        ? roleTheme.activePillClass
                        : 'border-[#DFCBB3] bg-[#FCF8F2] text-[#594133] hover:bg-[#FAF3E8]'
                    }`}
                  >
                    <Sparkles className="h-3.5 w-3.5 shrink-0" />
                    <span>De un Evento</span>
                  </button>
                </div>

                {/* Event Picker + Inline Create Event (Propietario / AI Manager only) */}
                <AnimatePresence initial={false}>
                  {manualSourceType === 'event' && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      className="overflow-hidden"
                    >
                      <div className="mt-2 rounded-2xl border border-[#DFCBB3] bg-[#FAF3E8]/70 p-3 space-y-2.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <label
                            htmlFor="manual-event-select"
                            className="text-xs font-bold text-[#4E382B] min-w-0 break-words"
                          >
                            {isAiManager && selectedManualLeader
                              ? `Evento activo (${selectedManualLeader.displayName || selectedManualLeader.username})`
                              : 'Evento activo'}
                          </label>
                          {isLeader && onCreateEvent && (
                            <button
                              type="button"
                              onClick={() => {
                                setCreateEventOpen((prev) => !prev);
                                setCreateEventError(null);
                              }}
                              className="inline-flex items-center gap-1 rounded-full border border-[#C88A2B]/60 bg-white/80 px-2.5 py-1 text-[11px] font-bold text-[#8C3318] hover:bg-white transition-colors cursor-pointer"
                            >
                              <Plus className="h-3 w-3" />
                              <span>{createEventOpen ? 'Ocultar formulario' : 'Crear nuevo evento'}</span>
                            </button>
                          )}
                        </div>

                        {modalActiveEvents.length > 0 ? (
                          <DsbSelect
                            id="manual-event-select"
                            value={manualEventId}
                            onChange={(val) => {
                              setManualEventId(val);
                              setManualError(null);
                            }}
                            options={manualEventSelectOptions}
                            placeholder="Selecciona un evento..."
                            ariaLabel="Evento activo"
                            searchable={modalActiveEvents.length > 5}
                            size="md"
                          />
                        ) : (
                          <p className="text-xs text-[#6E5341] leading-relaxed">
                            {isLeader
                              ? isAiManager && selectedManualLeader
                                ? `Aún no hay eventos activos para ${selectedManualLeader.displayName || selectedManualLeader.username}. Usa "+ Crear nuevo evento" aquí arriba para agregar el primero.`
                                : 'Aún no hay eventos activos creados. Usa "+ Crear nuevo evento" aquí arriba para agregar el primero.'
                              : 'Aún no hay eventos activos creados por tu Propietario o Distribuidor. Pídele que registre el evento o guarda como Prospecto General.'}
                          </p>
                        )}

                        {/* Inline Create Event Sub-form (strictly Propietario & AI Manager only) */}
                        {isLeader && onCreateEvent && createEventOpen && (
                          <div className="rounded-xl border border-[#C88A2B]/45 bg-white/90 p-3 space-y-2">
                            <p className="text-[11px] font-bold text-[#8C3318]">
                              Nuevo Evento (se seleccionará automáticamente)
                            </p>
                            <input
                              type="text"
                              value={newEventName}
                              onChange={(e) => {
                                setNewEventName(e.target.value);
                                setCreateEventError(null);
                              }}
                              placeholder="Nombre del evento (Ej. Expo Hogar Noviembre)"
                              className="w-full min-h-[38px] rounded-lg border border-[#DFCBB3] bg-[#FCF8F2] px-3 py-1.5 text-base sm:text-xs focus:bg-white focus:border-[#B84A27] focus:outline-none"
                            />
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                              <DsbDatePicker
                                value={newEventDate}
                                onChange={setNewEventDate}
                                placeholder="Fecha del evento (opcional)"
                                ariaLabel="Fecha del evento (opcional)"
                                clearable
                                size="sm"
                              />
                              <input
                                type="text"
                                value={newEventLocation}
                                onChange={(e) => setNewEventLocation(e.target.value)}
                                placeholder="Ubicación (opcional)"
                                className="w-full min-h-[38px] rounded-lg border border-[#DFCBB3] bg-[#FCF8F2] px-3 py-1.5 text-base sm:text-xs focus:bg-white focus:border-[#B84A27] focus:outline-none"
                              />
                            </div>
                            {createEventError && (
                              <p className="text-[11px] font-semibold text-rose-700">
                                {createEventError}
                              </p>
                            )}
                            <div className="flex justify-end gap-2">
                              <button
                                type="button"
                                disabled={creatingEvent}
                                onClick={() => setCreateEventOpen(false)}
                                className="rounded-full px-3 py-1.5 text-[11px] font-semibold text-[#6E5341] hover:bg-[#FAF3E8] cursor-pointer"
                              >
                                Cancelar
                              </button>
                              <button
                                type="button"
                                disabled={creatingEvent}
                                data-preserve-surface="true"
                                onClick={handleCreateInlineEvent}
                                className="inline-flex items-center gap-1 rounded-full bg-emerald-600 hover:bg-emerald-700 px-3.5 py-1.5 text-[11px] font-bold text-white cursor-pointer disabled:opacity-50"
                              >
                                <Check className="h-3 w-3" />
                                <span>{creatingEvent ? 'Creando...' : 'Crear y seleccionar'}</span>
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* 2. Contact Fields */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="min-w-0">
                  <label className="block text-xs font-semibold text-[#594133] mb-1">
                    Nombre completo *
                  </label>
                  <input
                    type="text"
                    required
                    value={manualName}
                    onChange={(e) => setManualName(e.target.value)}
                    placeholder="Ej. Laura Gómez"
                    className="w-full min-h-[42px] rounded-xl border border-[#DFCBB3] bg-[#FCF8F2] px-3.5 py-2 text-base sm:text-sm focus:bg-white focus:border-[#B84A27] focus:outline-none"
                  />
                </div>
                <div className="min-w-0">
                  <label className="block text-xs font-semibold text-[#594133] mb-1">
                    Teléfono *
                  </label>
                  <input
                    type="tel"
                    required
                    value={manualPhone}
                    onChange={(e) => setManualPhone(e.target.value)}
                    placeholder="Ej. +1 555 123 4567"
                    className="w-full min-h-[42px] rounded-xl border border-[#DFCBB3] bg-[#FCF8F2] px-3.5 py-2 text-base sm:text-sm focus:bg-white focus:border-[#B84A27] focus:outline-none"
                  />
                </div>
              </div>

              <div className="min-w-0">
                <label className="block text-xs font-semibold text-[#594133] mb-1">
                  Dirección
                </label>
                <SmartAddressInput
                  value={manualAddress}
                  coords={manualAddressCoords}
                  onChange={(addr, coords) => {
                    setManualAddress(addr);
                    setManualAddressCoords(coords ?? null);
                  }}
                />
              </div>

              {isVendedor && (
                <div className="min-w-0">
                  <label
                    htmlFor="manual-vendedor-embajador-select"
                    className="block text-xs font-semibold text-[#594133] mb-1"
                  >
                    Embajador (opcional)
                  </label>
                  <DsbSelect
                    id="manual-vendedor-embajador-select"
                    value={manualEmbajadorId}
                    onChange={setManualEmbajadorId}
                    options={manualEmbajadorSelectOptions}
                    ariaLabel="Embajador asignado"
                    searchable={cascadingEmbajadores.length > 5}
                    size="md"
                  />
                </div>
              )}

              {/* Catálogo visual de regalos disponibles (solo exhibición / zoom) */}
              <div className="rounded-2xl border border-[#E6D5BF] bg-[#FAF3E8]/55 p-3 sm:p-3.5 min-w-0">
                <InteractiveGiftShowcasePicker
                  gifts={gifts}
                  selectedGiftIds={[]}
                  onChange={() => {}}
                  disabled={manualSubmitting}
                  readOnly
                />
              </div>

              {/* 3. Cualificación Opcional */}
              <div className="rounded-2xl border border-[#E6D5BF] bg-[#FAF3E8]/55 p-3.5 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h4 className="text-xs font-bold text-[#22150E] flex items-center gap-1.5">
                    <Sparkles className="h-3.5 w-3.5 text-[#C88A2B]" />
                    <span>Cualificación del prospecto</span>
                  </h4>
                  <span className="rounded-full bg-white/80 border border-[#DFCBB3] px-2 py-0.5 text-[10px] font-bold text-[#7B5D4A]">
                    Opcional
                  </span>
                </div>

                {/* 1. ¿Quién cocina en su casa: usted, su esposo/a o ambos? */}
                <div className="space-y-1.5">
                  <span className="flex items-center gap-1.5 text-[11px] font-semibold text-[#594133] leading-snug">
                    <ChefHat className="h-3.5 w-3.5 shrink-0 text-[#9E4725]" />
                    <span>¿Quién cocina en su casa: usted, su esposo/a o ambos?</span>
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {WHO_COOKS_PILL_OPTIONS.map((opt) => {
                      const active = manualWhoCooks === opt.value;
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          aria-pressed={active}
                          onClick={() => setManualWhoCooks(active ? null : opt.value)}
                          data-preserve-surface={active ? 'true' : undefined}
                          className={`min-h-[34px] rounded-full border px-3 py-1 text-xs font-semibold transition-all cursor-pointer ${
                            active
                              ? roleTheme.activePillClass
                              : 'border-[#DFCBB3] bg-white text-[#594133] hover:bg-[#FAF3E8]'
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* 2. ¿Trabaja uno solo o los dos? */}
                <div className="space-y-1.5">
                  <span className="flex items-center gap-1.5 text-[11px] font-semibold text-[#594133] leading-snug">
                    <Briefcase className="h-3.5 w-3.5 shrink-0 text-[#9E4725]" />
                    <span>¿Trabaja uno solo o los dos?</span>
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {HOUSEHOLD_WORK_PILL_OPTIONS.map((opt) => {
                      const active = manualHouseholdWorkStatus === opt.value;
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          aria-pressed={active}
                          onClick={() => setManualHouseholdWorkStatus(active ? null : opt.value)}
                          data-preserve-surface={active ? 'true' : undefined}
                          className={`min-h-[34px] rounded-full border px-3 py-1 text-xs font-semibold transition-all cursor-pointer ${
                            active
                              ? roleTheme.activePillClass
                              : 'border-[#DFCBB3] bg-white text-[#594133] hover:bg-[#FAF3E8]'
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* 3. ¿Compran agua o la beben de la llave, grifo, sink o plumilla? */}
                <div className="space-y-1.5">
                  <span className="flex items-center gap-1.5 text-[11px] font-semibold text-[#594133] leading-snug">
                    <Droplets className="h-3.5 w-3.5 shrink-0 text-[#0891B2]" />
                    <span>¿Compran agua o la beben de la llave, grifo, sink o plumilla?</span>
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {WATER_SOURCE_PILL_OPTIONS.map((opt) => {
                      const active = manualWaterSource === opt.value;
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          aria-pressed={active}
                          onClick={() => setManualWaterSource(active ? null : opt.value)}
                          data-preserve-surface={active ? 'true' : undefined}
                          className={`min-h-[34px] max-w-full rounded-full border px-3 py-1 text-xs font-semibold text-left leading-snug transition-all cursor-pointer ${
                            active
                              ? roleTheme.activePillClass
                              : 'border-[#DFCBB3] bg-white text-[#594133] hover:bg-[#FAF3E8]'
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Crédito en EE. UU. (Opcional) */}
                <div className="space-y-1.5">
                  <span className="flex items-center gap-1.5 text-[11px] font-semibold text-[#594133] leading-snug">
                    <CreditCard className="h-3.5 w-3.5 shrink-0 text-emerald-700" />
                    <span>Historial de crédito en EE. UU. (opcional)</span>
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {(
                      [
                        { value: 'yes' as const, label: 'Sí, establecido' },
                        { value: 'building' as const, label: 'En construcción' },
                        { value: 'no' as const, label: 'Sin historial' },
                      ] as const
                    ).map((opt) => {
                      const active = manualUsCredit === opt.value;
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          aria-pressed={active}
                          onClick={() => setManualUsCredit(active ? null : opt.value)}
                          data-preserve-surface={active ? 'true' : undefined}
                          className={`min-h-[34px] max-w-full rounded-full border px-3 py-1 text-xs font-semibold text-left leading-snug transition-all cursor-pointer ${
                            active
                              ? roleTheme.activePillClass
                              : 'border-[#DFCBB3] bg-white text-[#594133] hover:bg-[#FAF3E8]'
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                  <div className="flex items-center gap-2 pt-0.5">
                    <input
                      type="number"
                      inputMode="numeric"
                      min={300}
                      max={850}
                      value={manualUsCreditScore}
                      onChange={(e) => {
                        setManualUsCreditScore(e.target.value);
                        setManualError(null);
                      }}
                      placeholder="Puntaje opcional (300 - 850)"
                      className="w-full sm:max-w-[230px] rounded-xl border border-[#DFCBB3] bg-white px-3 py-1.5 text-xs font-medium text-[#22150E] placeholder:text-[#9A816E] focus:border-[#C88A2B] focus:outline-none"
                    />
                  </div>
                </div>

                {/* Calificar prospecto (Opcional · 1★ a 5★) */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-1.5 text-[11px] font-semibold text-[#594133] leading-snug">
                      <Star className="h-3.5 w-3.5 shrink-0 text-amber-500 fill-amber-400" />
                      <span>Calificar prospecto (opcional)</span>
                    </span>
                    {manualRating !== null && (
                      <button
                        type="button"
                        onClick={() => setManualRating(null)}
                        className="text-[11px] font-semibold text-[#8A5610] hover:underline cursor-pointer"
                      >
                        Sin calificar
                      </button>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {([1, 2, 3, 4, 5] as const).map((starVal) => {
                      const active = manualRating !== null && starVal <= manualRating;
                      return (
                        <button
                          key={starVal}
                          type="button"
                          aria-label={`Calificar con ${starVal} ${starVal === 1 ? 'estrella' : 'estrellas'}`}
                          aria-pressed={manualRating === starVal}
                          onClick={() => setManualRating(manualRating === starVal ? null : starVal)}
                          data-preserve-surface={active ? 'true' : undefined}
                          className={`inline-flex h-9 w-9 items-center justify-center rounded-xl border transition-all cursor-pointer touch-manipulation ${
                            active
                              ? 'border-amber-400 bg-gradient-to-br from-amber-500 to-orange-500 text-white shadow-xs'
                              : 'border-[#DFCBB3] bg-white text-amber-600 hover:bg-amber-100'
                          }`}
                        >
                          <Star className={`h-4 w-4 ${active ? 'fill-white' : ''}`} />
                        </button>
                      );
                    })}
                    {manualRating !== null && (
                      <span className="text-xs font-bold text-[#8A5610] ml-1">
                        {TELEMARKETING_RATING_CSV_LABELS[manualRating]}
                      </span>
                    )}
                  </div>
                </div>

                {/* Horario de disponibilidad */}
                <div className="space-y-1.5">
                  <span className="block text-[11px] font-semibold text-[#594133]">
                    Horario de disponibilidad (franja)
                  </span>
                  <div className="grid grid-cols-3 gap-1.5">
                    {TIME_SLOT_OPTIONS.map((opt) => {
                      const active = manualPreferredSlot === opt.value;
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          onClick={() => setManualPreferredSlot(active ? null : opt.value)}
                          data-preserve-surface={active ? 'true' : undefined}
                          className={`min-h-[40px] sm:min-h-[38px] min-w-0 rounded-xl border px-1.5 sm:px-2 py-1.5 text-[11px] sm:text-xs font-semibold transition-all cursor-pointer flex items-center justify-center gap-1 sm:gap-1.5 ${
                            active
                              ? opt.value === 'manana'
                                ? 'bg-amber-500 text-white border-amber-400 shadow-xs'
                                : opt.value === 'tarde'
                                  ? 'bg-orange-500 text-white border-orange-400 shadow-xs'
                                  : 'bg-indigo-600 text-white border-indigo-400 shadow-xs'
                              : 'border-[#DFCBB3] bg-white text-[#594133] hover:bg-[#FAF3E8]'
                          }`}
                        >
                          <TimeSlotSmallIcon slot={opt.value} />
                          <span>{opt.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Boleto Dorado */}
                <div className="space-y-1.5">
                  <span className="flex items-center gap-1 text-[11px] font-semibold text-[#594133]">
                    <Ticket className="h-3.5 w-3.5 text-[#C88A2B]" />
                    Boleto Dorado
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        if (manualUsesGoldenTicket === true) {
                          setManualUsesGoldenTicket(null);
                          setManualGoldenArticles([]);
                          setManualGoldenMaxHint(false);
                        } else {
                          setManualUsesGoldenTicket(true);
                        }
                      }}
                      data-preserve-surface={manualUsesGoldenTicket === true ? 'true' : undefined}
                      className={`min-h-[34px] rounded-full border px-4 py-1 text-xs font-bold transition-all cursor-pointer ${
                        manualUsesGoldenTicket === true
                          ? 'bg-gradient-to-r from-[#B8860B] to-[#D4AF37] text-white border-[#F4CA73] shadow-xs'
                          : 'border-[#DFCBB3] bg-white text-[#594133] hover:bg-[#FAF3E8]'
                      }`}
                    >
                      Sí
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (manualUsesGoldenTicket === false) {
                          setManualUsesGoldenTicket(null);
                        } else {
                          setManualUsesGoldenTicket(false);
                          setManualGoldenArticles([]);
                          setManualGoldenMaxHint(false);
                        }
                      }}
                      data-preserve-surface={manualUsesGoldenTicket === false ? 'true' : undefined}
                      className={`min-h-[34px] rounded-full border px-4 py-1 text-xs font-bold transition-all cursor-pointer ${
                        manualUsesGoldenTicket === false
                          ? 'bg-stone-700 text-white border-stone-600 shadow-xs'
                          : 'border-[#DFCBB3] bg-white text-[#594133] hover:bg-[#FAF3E8]'
                      }`}
                    >
                      No
                    </button>
                  </div>

                  {/* Reveal "¿En qué artículo se lo gastaría?" when Boleto Dorado === Sí (Multi-select 1 or 2) */}
                  <AnimatePresence initial={false}>
                    {manualUsesGoldenTicket === true && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        className="overflow-hidden"
                      >
                        <div className="pt-2 space-y-2">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="block text-[11px] font-bold text-[#8C4A19]">
                                ¿En qué artículo se lo gastaría?
                              </span>
                              <span
                                data-preserve-surface={
                                  manualGoldenArticles.length === 2 ? 'true' : undefined
                                }
                                className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-bold tabular-nums transition-colors ${
                                  manualGoldenArticles.length === 2
                                    ? 'border-[#F4CA73] bg-gradient-to-r from-[#B8860B] to-[#D4AF37] text-white'
                                    : 'border-amber-300/80 bg-amber-50 text-amber-900'
                                }`}
                              >
                                Elige 1 o 2 artículos · Seleccionados: {manualGoldenArticles.length} / 2
                              </span>
                            </div>
                            {manualGoldenArticles.length > 0 && (
                              <button
                                type="button"
                                onClick={() => {
                                  setManualGoldenArticles([]);
                                  setManualGoldenMaxHint(false);
                                }}
                                className="text-[10.5px] font-semibold text-[#8C4A19] underline-offset-2 hover:underline cursor-pointer"
                              >
                                Quitar selección
                              </button>
                            )}
                          </div>

                          <AnimatePresence>
                            {manualGoldenMaxHint && (
                              <motion.div
                                initial={{ opacity: 0, y: -4, scale: 0.98 }}
                                animate={{ opacity: 1, y: 0, scale: 1 }}
                                exit={{ opacity: 0, y: -4 }}
                                className="rounded-lg border border-amber-300/85 bg-amber-50 px-2.5 py-1.5 text-[11px] font-bold text-amber-950 flex items-center gap-1.5"
                              >
                                <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-amber-600" />
                                <span>Máximo 2 artículos — desmarca uno para cambiar</span>
                              </motion.div>
                            )}
                          </AnimatePresence>

                          <div
                            role="group"
                            aria-label="Artículos para Boleto Dorado (elige 1 o 2)"
                            className="grid grid-cols-1 sm:grid-cols-2 gap-2"
                          >
                            {ROYAL_PRESTIGE_PRODUCTS.map((product) => {
                              const selectedIndex = manualGoldenArticles.indexOf(product.value);
                              const selected = selectedIndex !== -1;
                              const atLimit = !selected && manualGoldenArticles.length >= 2;
                              return (
                                <button
                                  key={product.key}
                                  type="button"
                                  aria-pressed={selected}
                                  title={
                                    atLimit
                                      ? 'Máximo 2 artículos — desmarca uno para cambiar'
                                      : product.label
                                  }
                                  onClick={() => handleToggleManualGoldenArticle(product.value)}
                                  data-preserve-surface={selected ? 'true' : undefined}
                                  className={`group relative flex items-center gap-2.5 rounded-xl border p-2.5 text-left transition-all cursor-pointer min-h-[60px] ${
                                    selected
                                      ? 'border-[#E5AE4E] bg-gradient-to-br from-[#2B170B] via-[#472811] to-[#1F1007] text-[#FFFDF9] ring-2 ring-[#E5AE4E]/45 shadow-[0_10px_22px_-10px_rgba(184,134,11,0.55)]'
                                      : atLimit
                                        ? 'border-[#DFCBB3] bg-white/70 text-[#22150E] opacity-60 hover:opacity-85 hover:border-amber-400'
                                        : 'border-[#DFCBB3] bg-white text-[#22150E] hover:border-[#C88A2B] hover:bg-[#FAF3E8]/75'
                                  }`}
                                >
                                  <span
                                    className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border transition-colors ${
                                      selected
                                        ? 'border-[#F4CA73]/45 bg-white/12'
                                        : 'border-[#EAD9C2] bg-[#FAF3E8]'
                                    }`}
                                  >
                                    <RoyalProductIcon
                                      productKey={product.key}
                                      className="h-9 w-9 shrink-0"
                                    />
                                  </span>
                                  <div className="min-w-0 flex-1 pr-7">
                                    <p
                                      className={`text-xs font-bold leading-snug ${
                                        selected ? 'text-[#FFFDF9]' : 'text-[#22150E]'
                                      }`}
                                    >
                                      {product.shortLabel}
                                    </p>
                                    <p
                                      className={`mt-0.5 text-[10.5px] leading-snug ${
                                        selected ? 'text-[#F4CA73]' : 'text-[#6E5341]'
                                      }`}
                                    >
                                      {product.description}
                                    </p>
                                  </div>
                                  {selected ? (
                                    <span
                                      data-preserve-surface="true"
                                      className="absolute right-2 top-2 inline-flex h-5 min-w-[24px] items-center justify-center rounded-full border border-[#FEF08A] bg-gradient-to-br from-[#D4AF37] to-[#B8860B] px-1.5 text-[10px] font-black text-[#1D0F06] shadow-xs tabular-nums"
                                    >
                                      #{selectedIndex + 1}
                                    </span>
                                  ) : (
                                    <span className="absolute right-2 top-2 flex h-4.5 w-4.5 items-center justify-center rounded-full border border-[#D4BE9F] bg-white/70" />
                                  )}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                {/* Nota al cliente */}
                <div className="space-y-1">
                  <label
                    htmlFor="manual-client-notes"
                    className="block text-[11px] font-semibold text-[#594133]"
                  >
                    Nota al cliente (opcional)
                  </label>
                  <textarea
                    id="manual-client-notes"
                    rows={2}
                    value={manualNotes}
                    onChange={(e) => setManualNotes(e.target.value)}
                    placeholder="Ej. Prefiere que le llamen después de las 6 PM, interesada en extractor..."
                    className="w-full rounded-xl border border-[#DFCBB3] bg-white px-3 py-2 text-base sm:text-xs text-[#22150E] placeholder:text-[#9A806E] focus:border-[#B84A27] focus:outline-none resize-none"
                  />
                </div>
              </div>

              {/* 4. ¿Cómo ingresa este prospecto? (Cola de Telemarketing Neutro vs Agendar en Caliente) */}
              <div className="rounded-2xl border border-[#DFCBB3] bg-[#FAF3E8]/60 p-3.5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h4 className="text-xs font-bold text-[#22150E] flex items-center gap-1.5">
                    <Flame className="h-3.5 w-3.5 text-orange-600" />
                    <span>¿Cómo ingresa este prospecto?</span>
                  </h4>
                  <span
                    data-preserve-surface={manualScheduleNow ? 'true' : undefined}
                    className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold transition-colors ${
                      manualScheduleNow
                        ? 'border-amber-300/70 bg-gradient-to-r from-orange-500 to-rose-600 text-white'
                        : 'border-slate-300/80 bg-slate-100 text-slate-700'
                    }`}
                  >
                    {manualScheduleNow ? (
                      <>
                        <FireVipIcon className="h-3.5 w-3.5 shrink-0" />
                        <span>Cita directa</span>
                      </>
                    ) : (
                      'Neutro · Por defecto'
                    )}
                  </span>
                </div>

                <div
                  role="group"
                  aria-label="¿Cómo ingresa este prospecto?"
                  className="grid grid-cols-1 sm:grid-cols-2 gap-2.5"
                >
                  <button
                    type="button"
                    aria-pressed={!manualScheduleNow}
                    data-preserve-surface={!manualScheduleNow ? 'true' : undefined}
                    onClick={() => {
                      setManualScheduleNow(false);
                      setManualError(null);
                    }}
                    className={`flex flex-col items-start gap-1 rounded-2xl border p-3 text-left transition-all cursor-pointer ${
                      !manualScheduleNow
                        ? `${roleTheme.activePillClass} shadow-sm`
                        : 'border-[#DFCBB3] bg-white/85 text-[#4E382B] hover:bg-white'
                    }`}
                  >
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold">
                      <Clock className="h-3.5 w-3.5 shrink-0" />
                      <span>Cola de Telemarketing (Neutro)</span>
                    </span>
                    <span
                      className={`text-[11px] leading-snug ${
                        !manualScheduleNow ? 'text-white/90' : 'text-[#6E5341]'
                      }`}
                    >
                      {isVendedor
                        ? 'Aparece de inmediato en tu lista en modo solo lectura mientras Telemarketing lo llama y agenda.'
                        : 'Entra en estado neutro (sin agendar) para que Telemarketing lo llame.'}
                    </span>
                  </button>

                  <button
                    type="button"
                    aria-pressed={manualScheduleNow}
                    data-preserve-surface={manualScheduleNow ? 'true' : undefined}
                    onClick={() => {
                      setManualScheduleNow(true);
                      if (!manualApptSlot && manualPreferredSlot) {
                        setManualApptSlot(manualPreferredSlot);
                      }
                      setManualError(null);
                    }}
                    className={`flex flex-col items-start gap-1 rounded-2xl border p-3 text-left transition-all cursor-pointer ${
                      manualScheduleNow
                        ? 'border-amber-300/80 bg-gradient-to-br from-orange-500 via-rose-600 to-amber-600 text-white shadow-[0_12px_24px_-10px_rgba(234,88,12,0.55)]'
                        : 'border-[#DFCBB3] bg-white/85 text-[#4E382B] hover:border-orange-400/70 hover:bg-orange-50/40'
                    }`}
                  >
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold">
                      <Flame className="h-3.5 w-3.5 shrink-0" />
                      <span>Agendar en caliente (Cita directa)</span>
                    </span>
                    <span
                      className={`text-[11px] leading-snug ${
                        manualScheduleNow ? 'text-white/90' : 'text-[#6E5341]'
                      }`}
                    >
                      {isVendedor
                        ? 'Agenda la cita de inmediato y desbloquea Demo y Orden al instante sin pasar por Telemarketing.'
                        : 'Agenda la cita de inmediato y pasa directo al Vendedor sin pasar por Telemarketing.'}
                    </span>
                  </button>
                </div>

                <AnimatePresence initial={false}>
                  {manualScheduleNow && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      className="overflow-hidden"
                    >
                      <div className="pt-1 space-y-2.5">
                        <CustomAppointmentCalendar
                          mode="schedule"
                          userRole={userRole}
                          customAccentColor={customAccentColor}
                          selectedDate={manualApptDate}
                          onSelectDate={(d) => {
                            setManualApptDate(d);
                            setManualError(null);
                          }}
                          selectedSlot={manualApptSlot}
                          onSelectSlot={(s) => {
                            setManualApptSlot(s);
                            setManualError(null);
                          }}
                          selectedTime={manualApptTime}
                          onSelectTime={(t) => {
                            setManualApptTime(t);
                            setManualError(null);
                          }}
                          preferredSlot={manualPreferredSlot || null}
                          compact
                          title="Fecha, franja y hora de la cita en caliente"
                        />

                        {manualApptDate && manualApptSlot && (
                          <div className="rounded-xl border border-emerald-400/50 bg-emerald-500/12 px-3 py-2 text-xs font-semibold text-emerald-900 flex flex-wrap items-center gap-1.5">
                            <span className="inline-flex items-center gap-1">
                              <FireVipIcon className="h-3.5 w-3.5 shrink-0" />
                              <span>Cita en caliente:</span>
                            </span>
                            <strong>{formatAppointmentDate(manualApptDate)}</strong>
                            <span>·</span>
                            <strong>{formatTimeSlot(manualApptSlot)}</strong>
                            {manualApptTime && (
                              <>
                                <span>·</span>
                                <strong className="font-mono tabular-nums">
                                  {formatAppointmentTime(manualApptTime)}
                                </strong>
                              </>
                            )}
                          </div>
                        )}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {manualError && (
                <div className="flex items-start gap-2 rounded-xl border border-rose-300 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-800">
                  <AlertTriangle className="h-4 w-4 shrink-0 text-rose-600 mt-0.5" />
                  <span className="min-w-0 break-words">{manualError}</span>
                </div>
              )}

              <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2 pt-1">
                <button
                  type="button"
                  disabled={manualSubmitting}
                  onClick={closeManualModal}
                  className="min-h-[44px] w-full sm:w-auto rounded-full px-4 py-2 text-xs font-semibold text-[#6E5341] hover:bg-[#FAF3E8] cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={manualSubmitting}
                  data-preserve-surface="true"
                  className={`min-h-[44px] w-full sm:w-auto inline-flex items-center justify-center gap-1.5 rounded-full border px-5 py-2 text-xs font-bold shadow cursor-pointer disabled:opacity-50 transition-all ${
                    manualScheduleNow
                      ? 'border-amber-300/70 bg-gradient-to-r from-orange-600 via-rose-600 to-amber-600 text-white hover:brightness-105'
                      : 'border-[#C88A2B]/45 bg-[#22150E] text-[#FAF3E8] hover:bg-[#3A2418]'
                  }`}
                >
                  {manualScheduleNow && <Flame className="h-3.5 w-3.5 shrink-0" />}
                  <span>
                    {manualSubmitting
                      ? 'Guardando...'
                      : manualScheduleNow
                        ? 'Guardar y agendar en caliente'
                        : 'Guardar y enviar a Telemarketing'}
                  </span>
                </button>
              </div>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Modal 4: Mandatory Agendar / Reprogramar Cita Modal (Propietario & AI Manager, portaled to .dsb-theme-root) */}
      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {citaModalLead && (
              <motion.div
                role="dialog"
                aria-modal="true"
                aria-labelledby="leader-cita-modal-title"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="fixed inset-0 z-[9500] flex items-center justify-center bg-[#1c1009]/65 backdrop-blur-sm p-3 sm:p-4 overflow-y-auto overscroll-contain"
                onClick={handleCloseCitaModal}
              >
                <motion.div
                  initial={{ opacity: 0, scale: 0.94, y: 12 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.96, y: 8 }}
                  transition={{ type: 'spring', stiffness: 360, damping: 30 }}
                  onClick={(e) => e.stopPropagation()}
                  className="dsb-glass-strong relative w-full max-w-[calc(100vw-1.5rem)] sm:max-w-lg max-h-[90dvh] overflow-y-auto overscroll-contain rounded-[24px] sm:rounded-[26px] border border-[#DFCBB3] p-4 sm:p-6 shadow-2xl space-y-4"
                >
                  <div
                    aria-hidden="true"
                    className="pointer-events-none -mx-4 -mt-4 sm:-mx-6 sm:-mt-6 mb-1 h-1.5 dsb-role-strip"
                  />

                  <div className="flex items-start justify-between gap-2.5 sm:gap-3">
                    <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
                      <div
                        data-preserve-surface="true"
                        className="flex h-10 w-10 sm:h-11 sm:w-11 shrink-0 items-center justify-center rounded-xl sm:rounded-2xl bg-emerald-600 text-white shadow-sm"
                      >
                        <CalendarCheck2 className="h-5 w-5" />
                      </div>
                      <div className="min-w-0">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 block">
                          {(citaModalLead.callOutcome ??
                            (citaModalLead.called ? 'scheduled' : 'pending')) === 'scheduled'
                            ? 'Reprogramar Cita · Fecha, Franja y Hora'
                            : 'Agendar Cita · Calendario Obligatorio'}
                        </span>
                        <h3
                          id="leader-cita-modal-title"
                          className="font-serif text-base sm:text-xl font-bold text-[#22150E] leading-snug truncate"
                        >
                          {(citaModalLead.callOutcome ??
                            (citaModalLead.called ? 'scheduled' : 'pending')) === 'scheduled'
                            ? `Reprogramar · ${citaModalLead.name}`
                            : `Agendar cita · ${citaModalLead.name}`}
                        </h3>
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={citaModalSaving}
                      onClick={handleCloseCitaModal}
                      aria-label="Cerrar calendario de cita"
                      className="flex min-h-[42px] min-w-[42px] shrink-0 items-center justify-center rounded-full text-[#7B5D4A] hover:bg-[#FAF3E8] cursor-pointer"
                    >
                      <X className="h-5 w-5" />
                    </button>
                  </div>

                  {/* Prospect Summary Strip */}
                  <div className="rounded-2xl border border-[#DFCBB3]/80 bg-[#FAF3E8]/70 px-3.5 py-2.5 text-xs space-y-1">
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-[#6E5341] shrink-0">Prospecto:</span>
                      <strong className="text-[#22150E] text-right min-w-0 break-words">
                        {citaModalLead.name}
                      </strong>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[#6E5341] shrink-0">Teléfono:</span>
                      <span className="font-mono font-bold text-[#22150E]">
                        {citaModalLead.phone}
                      </span>
                    </div>
                    {citaModalLead.claimCode && (
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[#6E5341] shrink-0">Orden:</span>
                        <span className="font-mono font-bold text-[#8C4A19]">
                          {citaModalLead.claimCode}
                        </span>
                      </div>
                    )}
                  </div>

                  <CustomAppointmentCalendar
                    mode="schedule"
                    userRole={userRole}
                    customAccentColor={customAccentColor}
                    selectedDate={citaModalDate}
                    onSelectDate={(d) => {
                      setCitaModalDate(d);
                      setCitaModalError(null);
                    }}
                    selectedSlot={citaModalSlot}
                    onSelectSlot={(s) => {
                      setCitaModalSlot(s);
                      setCitaModalError(null);
                    }}
                    selectedTime={citaModalTime}
                    onSelectTime={(t) => {
                      setCitaModalTime(t);
                      setCitaModalError(null);
                    }}
                    preferredSlot={citaModalLead.qualification?.preferredTimeSlot ?? null}
                    title="Selecciona fecha, franja y hora de la cita"
                  />

                  {citaModalDate && citaModalSlot && (
                    <div className="rounded-xl border border-emerald-400/45 bg-emerald-500/10 px-3.5 py-2.5 text-xs font-semibold text-emerald-900 flex flex-wrap items-center gap-1.5">
                      <CalendarCheck2 className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                      <span>Cita seleccionada:</span>
                      <strong>{formatAppointmentDate(citaModalDate)}</strong>
                      <span>·</span>
                      <strong>{formatTimeSlot(citaModalSlot)}</strong>
                      {citaModalTime && (
                        <>
                          <span>·</span>
                          <strong className="font-mono tabular-nums">
                            {formatAppointmentTime(citaModalTime)}
                          </strong>
                        </>
                      )}
                    </div>
                  )}

                  {citaModalError && (
                    <div className="flex items-start gap-2 rounded-xl border border-rose-300 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-800">
                      <AlertTriangle className="h-4 w-4 shrink-0 text-rose-600 mt-0.5" />
                      <span className="min-w-0 break-words">{citaModalError}</span>
                    </div>
                  )}

                  <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2 pt-1">
                    <button
                      type="button"
                      disabled={citaModalSaving}
                      onClick={handleCloseCitaModal}
                      className="min-h-[44px] w-full sm:w-auto rounded-full border border-[#DFCBB3] px-4 py-2 text-xs font-semibold text-[#6E5341] hover:bg-[#FAF3E8] cursor-pointer"
                    >
                      Cancelar
                    </button>
                    <button
                      type="button"
                      disabled={citaModalSaving || !citaModalDate || !citaModalSlot}
                      data-preserve-surface="true"
                      onClick={handleConfirmCitaModal}
                      className="min-h-[44px] w-full sm:w-auto inline-flex items-center justify-center gap-1.5 rounded-full bg-emerald-600 hover:bg-emerald-700 px-5 py-2 text-xs font-bold text-white shadow cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed transition-all"
                    >
                      <Check className="h-4 w-4 shrink-0" />
                      <span>
                        {citaModalSaving
                          ? 'Guardando...'
                          : (citaModalLead.callOutcome ??
                                (citaModalLead.called ? 'scheduled' : 'pending')) === 'scheduled'
                            ? 'Guardar nueva cita'
                            : 'Confirmar y Agendar Cita'}
                      </span>
                    </button>
                  </div>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>,
          document.querySelector('.dsb-theme-root') ?? document.body
        )}

      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {deleteModalLead && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="fixed inset-0 z-[9550] flex items-center justify-center bg-[#180E09]/65 backdrop-blur-sm p-3 sm:p-4 overflow-y-auto overscroll-contain"
                onClick={() => {
                  if (!deletingLeadId) {
                    setDeleteModalLead(null);
                    setDeleteModalPassword('');
                    setDeleteModalError(null);
                  }
                }}
              >
                <motion.form
                  initial={{ scale: 0.95, opacity: 0, y: 12 }}
                  animate={{ scale: 1, opacity: 1, y: 0 }}
                  exit={{ scale: 0.95, opacity: 0, y: 8 }}
                  onSubmit={handleSubmitLeaderDeleteModal}
                  onClick={(e) => e.stopPropagation()}
                  className="dsb-glass-strong w-full max-w-[calc(100vw-1.5rem)] sm:max-w-md max-h-[90dvh] overflow-y-auto overscroll-contain rounded-3xl border border-rose-300/60 p-4 sm:p-6 shadow-2xl space-y-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-2.5 min-w-0 flex-1">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-rose-50 border border-rose-200 text-rose-600">
                        <Trash2 className="h-5 w-5" />
                      </div>
                      <div className="min-w-0">
                        <h3 className="font-serif text-base sm:text-lg font-bold text-[#22150E]">
                          Eliminar prospecto
                        </h3>
                        <p className="text-xs text-[#6E5341] break-words">
                          {deleteModalLead.name} ({deleteModalLead.claimCode})
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={Boolean(deletingLeadId)}
                      onClick={() => {
                        setDeleteModalLead(null);
                        setDeleteModalPassword('');
                        setDeleteModalError(null);
                      }}
                      aria-label="Cerrar"
                      className="inline-flex min-h-[42px] min-w-[42px] shrink-0 items-center justify-center rounded-full border border-[#DFCBB3]/70 text-[#594133] hover:opacity-80 cursor-pointer"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>

                  <div className="rounded-xl border border-rose-200/80 bg-rose-50/70 px-3.5 py-2.5 text-xs text-rose-900 leading-relaxed">
                    Esta acción eliminará permanentemente al prospecto de tu panel. Ingresa{' '}
                    <strong>
                      {isLiderRank ? 'tu contraseña de Propietario' : 'tu contraseña de Distribuidor'}
                    </strong>{' '}
                    o la contraseña del <strong>AI Manager</strong> para autorizarlo.
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-[#6E5341] mb-1.5">
                      {isLiderRank
                        ? 'Tu contraseña de Propietario o la de AI Manager *'
                        : 'Tu contraseña de Distribuidor o la de AI Manager *'}
                    </label>
                    <div className="relative">
                      <input
                        type={showDeleteModalPassword ? 'text' : 'password'}
                        value={deleteModalPassword}
                        onChange={(e) => {
                          setDeleteModalPassword(e.target.value);
                          if (deleteModalError) setDeleteModalError(null);
                        }}
                        autoFocus
                        placeholder="Ingresa contraseña de autorización"
                        className="w-full min-h-[44px] rounded-xl border border-[#DFCBB3] bg-white/90 px-3.5 py-2.5 pr-11 text-base sm:text-sm text-[#22150E] focus:outline-none focus:ring-2 focus:ring-rose-500/35"
                      />
                      <button
                        type="button"
                        onClick={() => setShowDeleteModalPassword((v) => !v)}
                        className="absolute right-1.5 top-1/2 -translate-y-1/2 flex h-10 w-10 items-center justify-center text-[#7D6250] hover:text-[#22150E] cursor-pointer"
                        aria-label={showDeleteModalPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                      >
                        {showDeleteModalPassword ? (
                          <EyeOff className="h-4 w-4" />
                        ) : (
                          <Eye className="h-4 w-4" />
                        )}
                      </button>
                    </div>
                  </div>

                  {deleteModalError && (
                    <div className="rounded-xl border border-rose-300 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 break-words">
                      {deleteModalError}
                    </div>
                  )}

                  <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2 pt-1">
                    <button
                      type="button"
                      disabled={Boolean(deletingLeadId)}
                      onClick={() => {
                        setDeleteModalLead(null);
                        setDeleteModalPassword('');
                        setDeleteModalError(null);
                      }}
                      className="min-h-[44px] w-full sm:w-auto rounded-full border border-[#DFCBB3] px-4 py-2 text-xs font-semibold text-[#594133] cursor-pointer"
                    >
                      Cancelar
                    </button>
                    <button
                      type="submit"
                      disabled={Boolean(deletingLeadId) || !deleteModalPassword.trim()}
                      data-preserve-surface="true"
                      className="min-h-[44px] w-full sm:w-auto inline-flex items-center justify-center gap-1.5 rounded-full bg-gradient-to-r from-rose-700 to-red-600 px-5 py-2 text-xs font-bold text-white shadow-md hover:brightness-110 disabled:opacity-50 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>{deletingLeadId ? 'Eliminando...' : 'Autorizar y eliminar'}</span>
                    </button>
                  </div>
                </motion.form>
              </motion.div>
            )}
          </AnimatePresence>,
          document.querySelector('.dsb-theme-root') ?? document.body
        )}

      {/* Modal 6: Reassign / Migrate Prospect Modal (AI Manager & Propietario ONLY, portaled to .dsb-theme-root) */}
      {canReassignProspect &&
        typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {reassignModalLead && (
              <motion.div
                role="dialog"
                aria-modal="true"
                aria-labelledby="reassign-prospect-modal-title"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="fixed inset-0 z-[9560] flex items-center justify-center bg-[#140B1F]/70 backdrop-blur-sm p-3 sm:p-4 overflow-y-auto overscroll-contain"
                onClick={closeReassignModal}
              >
                <motion.form
                  initial={{ scale: 0.95, opacity: 0, y: 12 }}
                  animate={{ scale: 1, opacity: 1, y: 0 }}
                  exit={{ scale: 0.95, opacity: 0, y: 8 }}
                  transition={{ type: 'spring', stiffness: 360, damping: 30 }}
                  onSubmit={handleSubmitReassign}
                  onClick={(e) => e.stopPropagation()}
                  autoComplete="off"
                  className="dsb-glass-strong relative flex flex-col w-full max-w-[calc(100vw-1.5rem)] sm:max-w-lg max-h-[90dvh] overflow-hidden rounded-[24px] sm:rounded-3xl border border-violet-300/60 shadow-2xl"
                >
                  {/* Top Accent Strip */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none h-1.5 shrink-0 w-full"
                    style={{
                      background: isAiManager
                        ? 'linear-gradient(90deg, #5B21B6 0%, #7C3AED 45%, #D4A437 82%, #F5D67B 100%)'
                        : 'linear-gradient(90deg, #4C1D95 0%, #6D28D9 48%, #8B5CF6 82%, #DDD6FE 100%)',
                    }}
                  />

                  {/* Pinned Header */}
                  <div className="shrink-0 flex items-start justify-between gap-2.5 sm:gap-3 px-4 sm:px-6 pt-4 pb-3 border-b border-violet-200/60">
                    <div className="flex items-start gap-2.5 sm:gap-3 min-w-0 flex-1">
                      <div
                        data-preserve-surface="true"
                        className="flex h-10 w-10 sm:h-11 sm:w-11 shrink-0 items-center justify-center rounded-xl sm:rounded-2xl bg-gradient-to-br from-[#5B21B6] via-[#7C3AED] to-[#9333EA] text-white shadow-sm"
                      >
                        <ArrowRightLeft className="h-5 w-5" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-violet-700 block">
                          {isAiManager
                            ? 'Migración de Prospecto · Control Global'
                            : canTransferCrossDistribuidores
                              ? 'Migración entre Distribuidores · Rango Propietario'
                              : 'Reasignación de Equipo · Rango Propietario'}
                        </span>
                        <h3
                          id="reassign-prospect-modal-title"
                          className="font-serif text-base sm:text-xl font-bold text-[#22150E] leading-snug"
                        >
                          Reasignar prospecto
                        </h3>
                        <div className="mt-1 flex flex-wrap items-center gap-1.5 min-w-0">
                          <span className="text-xs font-semibold text-[#594133] min-w-0 break-words">
                            {reassignModalLead.name}
                          </span>
                          {reassignModalLead.claimCode && (
                            <span className="inline-flex items-center gap-0.5 rounded-md border border-[#E6C99E] bg-[#FAF0E0] px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#8C4A19] tabular-nums">
                              <Hash className="h-2.5 w-2.5 shrink-0 opacity-75" />
                              {reassignModalLead.claimCode}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={reassignSubmitting}
                      onClick={closeReassignModal}
                      aria-label="Cerrar reasignación"
                      className="inline-flex min-h-[42px] min-w-[42px] shrink-0 items-center justify-center rounded-full border border-[#DFCBB3]/70 text-[#594133] hover:opacity-80 cursor-pointer disabled:opacity-45"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>

                  {/* Scrollable Body */}
                  <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-4 sm:px-6 py-4 space-y-4">
                    {/* Golden Control Supremo Badge for AI Manager (NO password field) */}
                    {isAiManager && (
                      <div className="flex items-center gap-2 rounded-2xl border border-amber-300/85 bg-amber-50/85 px-3.5 py-2.5 text-xs font-bold text-amber-900">
                        <Crown className="h-4 w-4 shrink-0 text-[#C88A2B]" />
                        <span className="min-w-0 break-words">
                          Control Supremo · Migración directa sin contraseña
                        </span>
                      </div>
                    )}

                    {/* Royal-Violet Badge for Propietario when AI Manager enables cross-distribuidor transfers */}
                    {isLiderRank && Boolean(canTransferCrossDistribuidores) && (
                      <div className="flex items-center gap-2 rounded-2xl border border-violet-300/80 bg-violet-100/85 px-3.5 py-2.5 text-xs font-bold text-violet-900">
                        <ShieldCheck className="h-4 w-4 shrink-0 text-violet-700" />
                        <span className="min-w-0 break-words">
                          Traspaso entre Distribuidores habilitado por AI Manager
                        </span>
                      </div>
                    )}

                    {/* Current Assignment Card */}
                    <div className="rounded-2xl border border-[#DFCBB3]/85 bg-[#FAF3E8]/75 p-3.5 space-y-2 text-xs">
                      <p className="text-[10.5px] font-bold uppercase tracking-wider text-[#7B5D4A]">
                        Asignación actual
                      </p>

                      <div className="flex items-start justify-between gap-2 min-w-0">
                        <span className="text-[#6E5341] shrink-0">Propietario / Distribuidor:</span>
                        <div className="flex flex-wrap items-center justify-end gap-1.5 min-w-0 text-right">
                          {reassignCurrentInfo?.leader ? (
                            <>
                              <span
                                data-preserve-surface="true"
                                className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-bold text-white shrink-0 ${
                                  reassignCurrentInfo.leader.role === 'lider'
                                    ? 'bg-gradient-to-r from-[#5B21B6] to-[#7C3AED]'
                                    : 'bg-gradient-to-r from-[#8B0018] to-[#A31629]'
                                }`}
                              >
                                {getLeaderRankTag(reassignCurrentInfo.leader.role)}
                              </span>
                              <strong className="text-[#22150E] break-words">
                                {reassignCurrentInfo.leader.displayName ||
                                  reassignCurrentInfo.leader.username}
                              </strong>
                            </>
                          ) : isLiderRank ? (
                            <strong className="text-[#22150E] break-words">
                              {currentUser?.displayName || currentUser?.username || 'Tu organización'}
                            </strong>
                          ) : (
                            <span className="text-[#7B5D4A] italic">Sin asignar</span>
                          )}
                        </div>
                      </div>

                      <div className="flex items-start justify-between gap-2 min-w-0">
                        <span className="text-[#6E5341] shrink-0">Vendedor:</span>
                        <strong className="text-[#22150E] text-right min-w-0 break-words">
                          {reassignCurrentInfo?.vendedor
                            ? `${reassignCurrentInfo.vendedor.displayName}${
                                reassignCurrentInfo.vendedor.tag
                                  ? ` (${normalizeCode(reassignCurrentInfo.vendedor.tag)})`
                                  : ''
                              }`
                            : reassignCurrentInfo?.fallbackVendedorLabel
                              ? reassignCurrentInfo.fallbackVendedorLabel
                              : 'Directo (sin vendedor)'}
                        </strong>
                      </div>

                      <div className="flex items-start justify-between gap-2 min-w-0">
                        <span className="text-[#6E5341] shrink-0">Embajador:</span>
                        <div className="inline-flex items-center justify-end gap-1.5 text-right min-w-0">
                          {reassignCurrentInfo?.embajador ? (
                            <>
                              <AmbassadorEmblemIcon
                                value={reassignCurrentInfo.embajador.emoji}
                                className="h-3.5 w-3.5 shrink-0"
                              />
                              <strong className="text-[#22150E] break-words">
                                {reassignCurrentInfo.embajador.name} (
                                {normalizeCode(reassignCurrentInfo.embajador.code)})
                              </strong>
                            </>
                          ) : (
                            <span className="text-[#7B5D4A]">Sin embajador (directo)</span>
                          )}
                        </div>
                      </div>

                      <div className="flex items-start justify-between gap-2 min-w-0">
                        <span className="text-[#6E5341] shrink-0">Origen / Evento:</span>
                        <div className="inline-flex items-center justify-end gap-1 text-right min-w-0">
                          {reassignModalLead.leadSourceType === 'event' && reassignModalLead.eventName ? (
                            <span className="inline-flex items-center gap-1 font-bold text-violet-800 break-words">
                              <EventTentIcon className="h-3.5 w-3.5 shrink-0" />
                              <span className="min-w-0 break-words">{reassignModalLead.eventName}</span>
                            </span>
                          ) : (
                            <span className="text-[#7B5D4A]">Prospecto General (sin evento)</span>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Cascading Selectors (100% custom DsbSelect) */}
                    <div className="rounded-2xl border border-violet-300/70 bg-violet-50/85 p-3.5 space-y-3">
                      {canSelectTargetOrgInReassign ? (
                        <>
                          <div className="space-y-1 min-w-0">
                            <label
                              htmlFor="reassign-leader-select"
                              className="flex items-center gap-1.5 text-xs font-bold text-[#22150E]"
                            >
                              <Crown className="h-3.5 w-3.5 shrink-0 text-[#C88A2B]" />
                              <span>1. Propietario / Distribuidor de destino *</span>
                            </label>
                            <DsbSelect
                              id="reassign-leader-select"
                              value={reassignLeaderId}
                              onChange={(nextLeaderId) => {
                                setReassignLeaderId(nextLeaderId);
                                setReassignVendedorId('');
                                setReassignEmbajadorId('');
                                setReassignEventId('');
                                setReassignError(null);
                              }}
                              options={reassignLeaderSelectOptions}
                              placeholder="Selecciona un Propietario o Distribuidor..."
                              ariaLabel="Propietario o Distribuidor de destino"
                              searchable={reassignAllowedLeaders.length > 5}
                              disabled={reassignSubmitting}
                              size="md"
                            />
                          </div>

                          <div className="space-y-1 min-w-0">
                            <label
                              htmlFor="reassign-vendedor-select"
                              className="flex items-center gap-1.5 text-xs font-bold text-[#22150E]"
                            >
                              <Briefcase className="h-3.5 w-3.5 shrink-0 text-violet-700" />
                              <span>2. Vendedor</span>
                            </label>
                            <DsbSelect
                              id="reassign-vendedor-select"
                              value={reassignVendedorId}
                              onChange={(nextVendedorId) => {
                                setReassignVendedorId(nextVendedorId);
                                setReassignEmbajadorId('');
                                setReassignError(null);
                              }}
                              options={reassignVendedorSelectOptions}
                              ariaLabel="Vendedor de destino"
                              searchable={reassignCascadingVendedores.length > 5}
                              disabled={reassignSubmitting}
                              size="md"
                            />
                          </div>

                          <div className="space-y-1 min-w-0">
                            <label
                              htmlFor="reassign-embajador-select"
                              className="flex items-center gap-1.5 text-xs font-bold text-[#22150E]"
                            >
                              <Sparkles className="h-3.5 w-3.5 shrink-0 text-[#C88A2B]" />
                              <span>3. Embajador</span>
                            </label>
                            <DsbSelect
                              id="reassign-embajador-select"
                              value={reassignEmbajadorId}
                              onChange={(nextEmbId) => {
                                setReassignEmbajadorId(nextEmbId);
                                setReassignError(null);
                              }}
                              options={reassignEmbajadorSelectOptions}
                              ariaLabel="Embajador de destino"
                              searchable={reassignCascadingEmbajadores.length > 5}
                              disabled={reassignSubmitting}
                              size="md"
                            />
                          </div>
                        </>
                      ) : (
                        <>
                          <div className="flex items-center justify-between gap-2 pb-2 border-b border-violet-300/45 text-[11px] min-w-0">
                            <span className="font-semibold text-violet-800 shrink-0">
                              Organización asignada:
                            </span>
                            <span className="font-bold text-violet-900 truncate min-w-0">
                              {currentUser?.displayName || currentUser?.username || 'Tu equipo'}
                            </span>
                          </div>

                          <div className="space-y-1 min-w-0">
                            <label
                              htmlFor="reassign-lider-vendedor-select"
                              className="flex items-center gap-1.5 text-xs font-bold text-[#22150E]"
                            >
                              <Briefcase className="h-3.5 w-3.5 shrink-0 text-violet-700" />
                              <span>1. Vendedor de tu equipo</span>
                            </label>
                            <DsbSelect
                              id="reassign-lider-vendedor-select"
                              value={reassignVendedorId}
                              onChange={(nextVendedorId) => {
                                setReassignVendedorId(nextVendedorId);
                                setReassignEmbajadorId('');
                                setReassignError(null);
                              }}
                              options={reassignVendedorSelectOptions}
                              ariaLabel="Vendedor de tu equipo"
                              searchable={reassignCascadingVendedores.length > 5}
                              disabled={reassignSubmitting}
                              size="md"
                            />
                          </div>

                          <div className="space-y-1 min-w-0">
                            <label
                              htmlFor="reassign-lider-embajador-select"
                              className="flex items-center gap-1.5 text-xs font-bold text-[#22150E]"
                            >
                              <Sparkles className="h-3.5 w-3.5 shrink-0 text-[#C88A2B]" />
                              <span>2. Embajador de tu equipo</span>
                            </label>
                            <DsbSelect
                              id="reassign-lider-embajador-select"
                              value={reassignEmbajadorId}
                              onChange={(nextEmbId) => {
                                setReassignEmbajadorId(nextEmbId);
                                setReassignError(null);
                              }}
                              options={reassignEmbajadorSelectOptions}
                              ariaLabel="Embajador de tu equipo"
                              searchable={reassignCascadingEmbajadores.length > 5}
                              disabled={reassignSubmitting}
                              size="md"
                            />
                          </div>
                        </>
                      )}

                      <div className="space-y-1 min-w-0 pt-2 border-t border-violet-300/45">
                        <label
                          htmlFor="reassign-event-select"
                          className="flex items-center gap-1.5 text-xs font-bold text-[#22150E]"
                        >
                          <EventTentIcon className="h-3.5 w-3.5 shrink-0" />
                          <span>
                            {canSelectTargetOrgInReassign
                              ? '4. Evento (o quitar evento)'
                              : '3. Evento (o quitar evento)'}
                          </span>
                        </label>
                        <DsbSelect
                          id="reassign-event-select"
                          value={reassignEventId}
                          onChange={(nextEvId) => {
                            setReassignEventId(nextEvId);
                            setReassignError(null);
                          }}
                          options={reassignEventSelectOptions}
                          placeholder="Prospecto General (Sin evento)"
                          ariaLabel="Evento asignado al prospecto"
                          searchable={reassignCascadingEvents.length > 5}
                          disabled={reassignSubmitting}
                          size="md"
                        />
                      </div>

                      <p className="text-[11px] text-[#6E5341] leading-snug">
                        {canSelectTargetOrgInReassign
                          ? 'Cambiar el Propietario o Distribuidor actualiza automáticamente los Vendedores, Embajadores y Eventos disponibles.'
                          : 'Elige un Vendedor, un Embajador y opcionalmente asigna o quita un Evento de tu organización.'}
                      </p>
                    </div>

                    {/* Mandatory Security Password Confirmation for Propietario ONLY */}
                    {isLiderRank && (
                      <div className="rounded-2xl border border-violet-300/80 bg-violet-50 p-3.5 space-y-2">
                        <label
                          htmlFor="reassign-lider-password"
                          className="flex items-center gap-1.5 text-xs font-bold text-violet-900"
                        >
                          <KeyRound className="h-3.5 w-3.5 shrink-0 text-violet-700" />
                          <span>Contraseña de Propietario (o AI Manager) *</span>
                        </label>
                        <div className="relative">
                          <input
                            id="reassign-lider-password"
                            type={showReassignPassword ? 'text' : 'password'}
                            value={reassignPassword}
                            disabled={reassignSubmitting}
                            onChange={(e) => {
                              setReassignPassword(e.target.value);
                              if (reassignError) setReassignError(null);
                            }}
                            placeholder="Ingresa tu contraseña de Propietario o la de AI Manager"
                            className="w-full min-h-[44px] rounded-xl border border-violet-300/85 bg-white/90 px-3.5 py-2.5 pr-11 text-base sm:text-sm text-[#22150E] focus:outline-none focus:ring-2 focus:ring-violet-500/40"
                          />
                          <button
                            type="button"
                            onClick={() => setShowReassignPassword((v) => !v)}
                            className="absolute right-1.5 top-1/2 -translate-y-1/2 flex h-10 w-10 items-center justify-center text-[#7D6250] hover:text-[#22150E] cursor-pointer"
                            aria-label={showReassignPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                          >
                            {showReassignPassword ? (
                              <EyeOff className="h-4 w-4" />
                            ) : (
                              <Eye className="h-4 w-4" />
                            )}
                          </button>
                        </div>
                        <p className="text-[11px] text-violet-800 leading-snug">
                          {canTransferCrossDistribuidores
                            ? 'Confirmación obligatoria para migrar o reasignar el propietario, distribuidor, vendedor o embajador de este prospecto.'
                            : 'Confirmación obligatoria para cambiar el vendedor o embajador asignado a este prospecto.'}
                        </p>
                      </div>
                    )}

                    {reassignError && (
                      <div className="flex items-start gap-2 rounded-xl border border-rose-300 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-800">
                        <AlertTriangle className="h-4 w-4 shrink-0 text-rose-600 mt-0.5" />
                        <span className="min-w-0 break-words">{reassignError}</span>
                      </div>
                    )}
                  </div>

                  {/* Pinned Footer */}
                  <div className="shrink-0 flex flex-col-reverse sm:flex-row sm:justify-end gap-2 px-4 sm:px-6 py-3.5 border-t border-violet-200/60">
                    <button
                      type="button"
                      disabled={reassignSubmitting}
                      onClick={closeReassignModal}
                      className="min-h-[44px] w-full sm:w-auto rounded-full border border-[#DFCBB3] px-4 py-2 text-xs font-semibold text-[#594133] hover:bg-[#FAF3E8] cursor-pointer disabled:opacity-50"
                    >
                      Cancelar
                    </button>
                    <button
                      type="submit"
                      disabled={
                        reassignSubmitting ||
                        (isLiderRank && !reassignPassword.trim()) ||
                        (canSelectTargetOrgInReassign &&
                          reassignAllowedLeaders.length > 0 &&
                          !reassignLeaderId)
                      }
                      data-preserve-surface="true"
                      className="min-h-[44px] w-full sm:w-auto inline-flex items-center justify-center gap-1.5 rounded-full bg-gradient-to-r from-[#5B21B6] via-[#7C3AED] to-[#9333EA] px-5 py-2 text-xs font-bold text-white shadow-md hover:brightness-110 transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      <ArrowRightLeft className="h-3.5 w-3.5 shrink-0" />
                      <span>
                        {reassignSubmitting ? 'Reasignando...' : 'Confirmar reasignación'}
                      </span>
                    </button>
                  </div>
                </motion.form>
              </motion.div>
            )}
          </AnimatePresence>,
          document.querySelector('.dsb-theme-root') ?? document.body
        )}

      {/* Modal 7: Edit Prospect Details Modal (AI Manager always; Propietario & Distribuidor only in null state, portaled to .dsb-theme-root) */}
      {isLeader &&
        typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {editingLead && (
              <motion.div
                role="dialog"
                aria-modal="true"
                aria-labelledby="edit-prospect-modal-title"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="fixed inset-0 z-[9565] flex items-center justify-center bg-[#140B1F]/70 backdrop-blur-sm p-3 sm:p-4 overflow-y-auto overscroll-contain"
                onClick={closeEditModal}
              >
                <motion.form
                  initial={{ scale: 0.95, opacity: 0, y: 12 }}
                  animate={{ scale: 1, opacity: 1, y: 0 }}
                  exit={{ scale: 0.95, opacity: 0, y: 8 }}
                  transition={{ type: 'spring', stiffness: 360, damping: 30 }}
                  onSubmit={handleSubmitEdit}
                  onClick={(e) => e.stopPropagation()}
                  autoComplete="off"
                  className="dsb-glass-strong relative flex flex-col w-full max-w-[calc(100vw-1.5rem)] sm:max-w-xl max-h-[90dvh] overflow-hidden rounded-[24px] sm:rounded-3xl border border-[#DFCBB3] shadow-2xl"
                >
                  {/* Top Accent Strip */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none h-1.5 shrink-0 w-full"
                    style={{
                      background: isAiManager
                        ? 'linear-gradient(90deg, #0369A1 0%, #0284C7 42%, #D4A437 82%, #F5D67B 100%)'
                        : 'linear-gradient(90deg, #0369A1 0%, #0284C7 55%, #38BDF8 100%)',
                    }}
                  />

                  {/* Pinned Header */}
                  <div className="shrink-0 flex items-start justify-between gap-2.5 sm:gap-3 px-4 sm:px-6 pt-4 pb-3 border-b border-[#E6D5BF]/70">
                    <div className="flex items-start gap-2.5 sm:gap-3 min-w-0 flex-1">
                      <div
                        data-preserve-surface="true"
                        className="flex h-10 w-10 sm:h-11 sm:w-11 shrink-0 items-center justify-center rounded-xl sm:rounded-2xl bg-gradient-to-br from-[#0369A1] via-[#0284C7] to-[#0EA5E9] text-white shadow-sm"
                      >
                        <Edit3 className="h-5 w-5" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-sky-700 block">
                          {isAiManager
                            ? 'Edición de Prospecto · Control Supremo'
                            : 'Edición de Prospecto · Estado Neutro'}
                        </span>
                        <h3
                          id="edit-prospect-modal-title"
                          className="font-serif text-base sm:text-xl font-bold text-[#22150E] leading-snug"
                        >
                          Editar Prospecto
                        </h3>
                        <div className="mt-1 flex flex-wrap items-center gap-1.5 min-w-0">
                          <span className="text-xs font-semibold text-[#594133] min-w-0 break-words">
                            {editingLead.name}
                          </span>
                          {editingLead.claimCode && (
                            <span className="inline-flex items-center gap-0.5 rounded-md border border-[#E6C99E] bg-[#FAF0E0] px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#8C4A19] tabular-nums">
                              <Hash className="h-2.5 w-2.5 shrink-0 opacity-75" />
                              {editingLead.claimCode}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={editSubmitting}
                      onClick={closeEditModal}
                      aria-label="Cerrar edición de prospecto"
                      className="inline-flex min-h-[42px] min-w-[42px] shrink-0 items-center justify-center rounded-full border border-[#DFCBB3]/70 text-[#594133] hover:opacity-80 cursor-pointer disabled:opacity-45"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>

                  {/* Scrollable Body */}
                  <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-4 sm:px-6 py-4 space-y-4">
                    {/* Subtle gold AI Manager note when editing a non-null lead */}
                    {isAiManager && !isLeadInNullState(editingLead) && (
                      <div className="flex items-start gap-2.5 rounded-2xl border border-amber-300/85 bg-amber-50/85 px-3.5 py-2.5 text-xs text-amber-950">
                        <Crown className="h-4 w-4 shrink-0 text-[#C88A2B] mt-0.5" />
                        <div className="min-w-0 space-y-0.5">
                          <p className="font-bold text-amber-900 break-words">
                            Control Supremo · Edición en estado activo ({getLeadStageLabel(editingLead)})
                          </p>
                          <p className="text-[11px] leading-snug text-amber-900 break-words">
                            Editar estos datos conserva intactos su estado actual, cita agendada,
                            Demo/Orden e historial completo.
                          </p>
                        </div>
                      </div>
                    )}

                    {/* 1. Contact Fields */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="min-w-0">
                        <label
                          htmlFor="edit-lead-name"
                          className="block text-xs font-semibold text-[#594133] mb-1"
                        >
                          Nombre completo *
                        </label>
                        <input
                          id="edit-lead-name"
                          type="text"
                          required
                          disabled={editSubmitting}
                          value={editName}
                          onChange={(e) => {
                            setEditName(e.target.value);
                            if (editError) setEditError(null);
                          }}
                          placeholder="Ej. Laura Gómez"
                          className="w-full min-h-[42px] rounded-xl border border-[#DFCBB3] bg-[#FCF8F2] px-3.5 py-2 text-base sm:text-sm text-[#22150E] focus:bg-white focus:border-[#B84A27] focus:outline-none disabled:opacity-60"
                        />
                      </div>
                      <div className="min-w-0">
                        <label
                          htmlFor="edit-lead-phone"
                          className="block text-xs font-semibold text-[#594133] mb-1"
                        >
                          Teléfono *
                        </label>
                        <input
                          id="edit-lead-phone"
                          type="tel"
                          required
                          disabled={editSubmitting}
                          value={editPhone}
                          onChange={(e) => {
                            setEditPhone(e.target.value);
                            if (editError) setEditError(null);
                          }}
                          placeholder="Ej. +1 555 123 4567"
                          className="w-full min-h-[42px] rounded-xl border border-[#DFCBB3] bg-[#FCF8F2] px-3.5 py-2 text-base sm:text-sm text-[#22150E] focus:bg-white focus:border-[#B84A27] focus:outline-none disabled:opacity-60"
                        />
                      </div>
                    </div>

                    <div className="min-w-0">
                      <label className="block text-xs font-semibold text-[#594133] mb-1">
                        Dirección
                      </label>
                      <SmartAddressInput
                        value={editAddress}
                        coords={editAddressCoords}
                        onChange={(addr, coords) => {
                          setEditAddress(addr);
                          setEditAddressCoords(coords ?? null);
                          if (editError) setEditError(null);
                        }}
                      />
                    </div>

                    {/* 2. Source Selector: Prospecto General vs Evento */}
                    <div className="space-y-2">
                      <label className="block text-xs font-bold text-[#594133]">
                        Origen del prospecto
                      </label>
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          disabled={editSubmitting}
                          onClick={() => {
                            setEditSourceType('general');
                            setEditEventId('');
                            setEditError(null);
                          }}
                          data-preserve-surface={editSourceType === 'general' ? 'true' : undefined}
                          className={`min-h-[42px] min-w-0 rounded-xl border px-3 py-2 text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 disabled:opacity-60 ${
                            editSourceType === 'general'
                              ? roleTheme.activePillClass
                              : 'border-[#DFCBB3] bg-[#FCF8F2] text-[#594133] hover:bg-[#FAF3E8]'
                          }`}
                        >
                          <span className="truncate">Prospecto General</span>
                        </button>
                        <button
                          type="button"
                          disabled={editSubmitting}
                          onClick={() => {
                            setEditSourceType('event');
                            if (!editEventId && editScopedEvents.length > 0) {
                              setEditEventId(editScopedEvents[0].id);
                            }
                            setEditError(null);
                          }}
                          data-preserve-surface={editSourceType === 'event' ? 'true' : undefined}
                          className={`min-h-[42px] min-w-0 rounded-xl border px-3 py-2 text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 disabled:opacity-60 ${
                            editSourceType === 'event'
                              ? roleTheme.activePillClass
                              : 'border-[#DFCBB3] bg-[#FCF8F2] text-[#594133] hover:bg-[#FAF3E8]'
                          }`}
                        >
                          <EventTentIcon className="h-3.5 w-3.5 shrink-0" />
                          <span className="truncate">Evento</span>
                        </button>
                      </div>

                      <AnimatePresence initial={false}>
                        {editSourceType === 'event' && (
                          <motion.div
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: 'auto' }}
                            exit={{ opacity: 0, height: 0 }}
                            className="overflow-hidden"
                          >
                            <div className="mt-2 rounded-2xl border border-[#DFCBB3] bg-[#FAF3E8]/70 p-3 space-y-2">
                              <label
                                htmlFor="edit-lead-event-select"
                                className="block text-xs font-bold text-[#4E382B]"
                              >
                                Evento de origen
                              </label>
                              {editScopedEvents.length > 0 ? (
                                <DsbSelect
                                  id="edit-lead-event-select"
                                  value={editEventId}
                                  onChange={(val) => {
                                    setEditEventId(val);
                                    setEditError(null);
                                  }}
                                  options={editEventSelectOptions}
                                  placeholder="Selecciona un evento..."
                                  ariaLabel="Evento de origen"
                                  searchable={editScopedEvents.length > 5}
                                  disabled={editSubmitting}
                                  size="md"
                                />
                              ) : (
                                <p className="text-xs text-[#6E5341] leading-relaxed">
                                  No hay eventos activos disponibles para la organización de este
                                  prospecto. Cambia a «Prospecto General» para guardar sin evento.
                                </p>
                              )}
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>

                    {/* 2b. Catálogo visual de regalos disponibles (solo exhibición / zoom) */}
                    <div className="rounded-2xl border border-[#E6D5BF] bg-[#FAF3E8]/55 p-3 sm:p-3.5 min-w-0">
                      <InteractiveGiftShowcasePicker
                        gifts={gifts}
                        selectedGiftIds={[]}
                        onChange={() => {}}
                        disabled={editSubmitting}
                        readOnly
                      />
                    </div>

                    {/* 3. Cualificación Opcional (collapsible) */}
                    <div className="rounded-2xl border border-[#E6D5BF] bg-[#FAF3E8]/55 p-3.5 space-y-3">
                      <button
                        type="button"
                        onClick={() => setEditQualExpanded((prev) => !prev)}
                        aria-expanded={editQualExpanded}
                        className="w-full flex items-center justify-between gap-2 text-left cursor-pointer"
                      >
                        <h4 className="text-xs font-bold text-[#22150E] flex items-center gap-1.5 min-w-0">
                          <Sparkles className="h-3.5 w-3.5 shrink-0 text-[#C88A2B]" />
                          <span className="truncate">Cualificación opcional</span>
                        </h4>
                        <div className="inline-flex items-center gap-1.5 shrink-0">
                          <span className="rounded-full bg-white/80 border border-[#DFCBB3] px-2 py-0.5 text-[10px] font-bold text-[#7B5D4A] tabular-nums">
                            {editQualFilledCount > 0 ? `${editQualFilledCount}/5` : 'Opcional'}
                          </span>
                          <ChevronDown
                            className={`h-4 w-4 text-[#7B5D4A] transition-transform ${
                              editQualExpanded ? 'rotate-180' : ''
                            }`}
                          />
                        </div>
                      </button>

                      <AnimatePresence initial={false}>
                        {editQualExpanded && (
                          <motion.div
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: 'auto' }}
                            exit={{ opacity: 0, height: 0 }}
                            className="overflow-hidden"
                          >
                            <div className="space-y-3 pt-1">
                              {/* 1. ¿Quién cocina en su casa: usted, su esposo/a o ambos? */}
                              <div className="space-y-1.5">
                                <span className="flex items-center gap-1.5 text-[11px] font-semibold text-[#594133] leading-snug">
                                  <ChefHat className="h-3.5 w-3.5 shrink-0 text-[#9E4725]" />
                                  <span>¿Quién cocina en su casa: usted, su esposo/a o ambos?</span>
                                </span>
                                <div className="flex flex-wrap gap-1.5">
                                  {WHO_COOKS_PILL_OPTIONS.map((opt) => {
                                    const active = editWhoCooks === opt.value;
                                    return (
                                      <button
                                        key={opt.value}
                                        type="button"
                                        disabled={editSubmitting}
                                        aria-pressed={active}
                                        onClick={() => setEditWhoCooks(active ? null : opt.value)}
                                        data-preserve-surface={active ? 'true' : undefined}
                                        className={`min-h-[36px] rounded-full border px-3 py-1 text-xs font-semibold transition-all cursor-pointer disabled:opacity-60 ${
                                          active
                                            ? roleTheme.activePillClass
                                            : 'border-[#DFCBB3] bg-white text-[#594133] hover:bg-[#FAF3E8]'
                                        }`}
                                      >
                                        {opt.label}
                                      </button>
                                    );
                                  })}
                                </div>
                              </div>

                              {/* 2. ¿Trabaja uno solo o los dos? */}
                              <div className="space-y-1.5">
                                <span className="flex items-center gap-1.5 text-[11px] font-semibold text-[#594133] leading-snug">
                                  <Briefcase className="h-3.5 w-3.5 shrink-0 text-[#9E4725]" />
                                  <span>¿Trabaja uno solo o los dos?</span>
                                </span>
                                <div className="flex flex-wrap gap-1.5">
                                  {HOUSEHOLD_WORK_PILL_OPTIONS.map((opt) => {
                                    const active = editHouseholdWorkStatus === opt.value;
                                    return (
                                      <button
                                        key={opt.value}
                                        type="button"
                                        disabled={editSubmitting}
                                        aria-pressed={active}
                                        onClick={() =>
                                          setEditHouseholdWorkStatus(active ? null : opt.value)
                                        }
                                        data-preserve-surface={active ? 'true' : undefined}
                                        className={`min-h-[36px] rounded-full border px-3 py-1 text-xs font-semibold transition-all cursor-pointer disabled:opacity-60 ${
                                          active
                                            ? roleTheme.activePillClass
                                            : 'border-[#DFCBB3] bg-white text-[#594133] hover:bg-[#FAF3E8]'
                                        }`}
                                      >
                                        {opt.label}
                                      </button>
                                    );
                                  })}
                                </div>
                              </div>

                              {/* 3. ¿Compran agua o la beben de la llave, grifo, sink o plumilla? */}
                              <div className="space-y-1.5">
                                <span className="flex items-center gap-1.5 text-[11px] font-semibold text-[#594133] leading-snug">
                                  <Droplets className="h-3.5 w-3.5 shrink-0 text-[#0891B2]" />
                                  <span>
                                    ¿Compran agua o la beben de la llave, grifo, sink o plumilla?
                                  </span>
                                </span>
                                <div className="flex flex-wrap gap-1.5">
                                  {WATER_SOURCE_PILL_OPTIONS.map((opt) => {
                                    const active = editWaterSource === opt.value;
                                    return (
                                      <button
                                        key={opt.value}
                                        type="button"
                                        disabled={editSubmitting}
                                        aria-pressed={active}
                                        onClick={() =>
                                          setEditWaterSource(active ? null : opt.value)
                                        }
                                        data-preserve-surface={active ? 'true' : undefined}
                                        className={`min-h-[36px] max-w-full rounded-full border px-3 py-1 text-xs font-semibold text-left leading-snug transition-all cursor-pointer disabled:opacity-60 ${
                                          active
                                            ? roleTheme.activePillClass
                                            : 'border-[#DFCBB3] bg-white text-[#594133] hover:bg-[#FAF3E8]'
                                        }`}
                                      >
                                        {opt.label}
                                      </button>
                                    );
                                  })}
                                </div>
                              </div>

                              {/* Crédito en EE. UU. (Opcional) */}
                              <div className="space-y-1.5">
                                <span className="flex items-center gap-1.5 text-[11px] font-semibold text-[#594133] leading-snug">
                                  <CreditCard className="h-3.5 w-3.5 shrink-0 text-emerald-700" />
                                  <span>Historial de crédito en EE. UU. (opcional)</span>
                                </span>
                                <div className="flex flex-wrap gap-1.5">
                                  {(
                                    [
                                      { value: 'yes' as const, label: 'Sí, establecido' },
                                      { value: 'building' as const, label: 'En construcción' },
                                      { value: 'no' as const, label: 'Sin historial' },
                                    ] as const
                                  ).map((opt) => {
                                    const active = editUsCredit === opt.value;
                                    return (
                                      <button
                                        key={opt.value}
                                        type="button"
                                        disabled={editSubmitting}
                                        aria-pressed={active}
                                        onClick={() => setEditUsCredit(active ? null : opt.value)}
                                        data-preserve-surface={active ? 'true' : undefined}
                                        className={`min-h-[36px] max-w-full rounded-full border px-3 py-1 text-xs font-semibold text-left leading-snug transition-all cursor-pointer disabled:opacity-60 ${
                                          active
                                            ? roleTheme.activePillClass
                                            : 'border-[#DFCBB3] bg-white text-[#594133] hover:bg-[#FAF3E8]'
                                        }`}
                                      >
                                        {opt.label}
                                      </button>
                                    );
                                  })}
                                </div>
                                <div className="flex items-center gap-2 pt-0.5">
                                  <input
                                    type="number"
                                    inputMode="numeric"
                                    min={300}
                                    max={850}
                                    disabled={editSubmitting}
                                    value={editUsCreditScore}
                                    onChange={(e) => {
                                      setEditUsCreditScore(e.target.value);
                                      setEditError(null);
                                    }}
                                    placeholder="Puntaje opcional (300 - 850)"
                                    className="w-full sm:max-w-[230px] rounded-xl border border-[#DFCBB3] bg-white px-3 py-1.5 text-xs font-medium text-[#22150E] placeholder:text-[#9A816E] focus:border-[#C88A2B] focus:outline-none disabled:opacity-60"
                                  />
                                </div>
                              </div>

                              {/* Calificar prospecto (Opcional · 1★ a 5★) */}
                              <div className="space-y-1.5">
                                <div className="flex items-center justify-between gap-2">
                                  <span className="flex items-center gap-1.5 text-[11px] font-semibold text-[#594133] leading-snug">
                                    <Star className="h-3.5 w-3.5 shrink-0 text-amber-500 fill-amber-400" />
                                    <span>Calificar prospecto (opcional)</span>
                                  </span>
                                  {editRating !== null && (
                                    <button
                                      type="button"
                                      disabled={editSubmitting}
                                      onClick={() => setEditRating(null)}
                                      className="text-[11px] font-semibold text-[#8A5610] hover:underline cursor-pointer disabled:opacity-60"
                                    >
                                      Sin calificar
                                    </button>
                                  )}
                                </div>
                                <div className="flex flex-wrap items-center gap-1.5">
                                  {([1, 2, 3, 4, 5] as const).map((starVal) => {
                                    const active = editRating !== null && starVal <= editRating;
                                    return (
                                      <button
                                        key={starVal}
                                        type="button"
                                        disabled={editSubmitting}
                                        aria-label={`Calificar con ${starVal} ${starVal === 1 ? 'estrella' : 'estrellas'}`}
                                        aria-pressed={editRating === starVal}
                                        onClick={() =>
                                          setEditRating(editRating === starVal ? null : starVal)
                                        }
                                        data-preserve-surface={active ? 'true' : undefined}
                                        className={`inline-flex h-9 w-9 items-center justify-center rounded-xl border transition-all cursor-pointer touch-manipulation disabled:opacity-60 ${
                                          active
                                            ? 'border-amber-400 bg-gradient-to-br from-amber-500 to-orange-500 text-white shadow-xs'
                                            : 'border-[#DFCBB3] bg-white text-amber-600 hover:bg-amber-100'
                                        }`}
                                      >
                                        <Star className={`h-4 w-4 ${active ? 'fill-white' : ''}`} />
                                      </button>
                                    );
                                  })}
                                  {editRating !== null && (
                                    <span className="text-xs font-bold text-[#8A5610] ml-1">
                                      {TELEMARKETING_RATING_CSV_LABELS[editRating]}
                                    </span>
                                  )}
                                </div>
                              </div>

                              {/* Horario preferido */}
                              <div className="space-y-1.5">
                                <span className="block text-[11px] font-semibold text-[#594133]">
                                  Horario preferido (franja)
                                </span>
                                <div className="grid grid-cols-3 gap-1.5">
                                  {TIME_SLOT_OPTIONS.map((opt) => {
                                    const active = editPreferredSlot === opt.value;
                                    return (
                                      <button
                                        key={opt.value}
                                        type="button"
                                        disabled={editSubmitting}
                                        aria-pressed={active}
                                        onClick={() =>
                                          setEditPreferredSlot(active ? null : opt.value)
                                        }
                                        data-preserve-surface={active ? 'true' : undefined}
                                        className={`min-h-[40px] sm:min-h-[38px] min-w-0 rounded-xl border px-1.5 sm:px-2 py-1.5 text-[11px] sm:text-xs font-semibold transition-all cursor-pointer flex items-center justify-center gap-1 sm:gap-1.5 disabled:opacity-60 ${
                                          active
                                            ? opt.value === 'manana'
                                              ? 'bg-amber-500 text-white border-amber-400 shadow-xs'
                                              : opt.value === 'tarde'
                                                ? 'bg-orange-500 text-white border-orange-400 shadow-xs'
                                                : 'bg-indigo-600 text-white border-indigo-400 shadow-xs'
                                            : 'border-[#DFCBB3] bg-white text-[#594133] hover:bg-[#FAF3E8]'
                                        }`}
                                      >
                                        <TimeSlotSmallIcon slot={opt.value} />
                                        <span className="truncate">{opt.label}</span>
                                      </button>
                                    );
                                  })}
                                </div>
                              </div>

                              {/* Boleto Dorado */}
                              <div className="space-y-1.5">
                                <span className="flex items-center gap-1 text-[11px] font-semibold text-[#594133]">
                                  <Ticket className="h-3.5 w-3.5 shrink-0 text-[#C88A2B]" />
                                  Boleto Dorado
                                </span>
                                <div className="flex flex-wrap gap-1.5">
                                  <button
                                    type="button"
                                    disabled={editSubmitting}
                                    aria-pressed={editUsesGoldenTicket === true}
                                    onClick={() => {
                                      if (editUsesGoldenTicket === true) {
                                        setEditUsesGoldenTicket(null);
                                        setEditGoldenArticles([]);
                                        setEditGoldenMaxHint(false);
                                      } else {
                                        setEditUsesGoldenTicket(true);
                                      }
                                    }}
                                    data-preserve-surface={
                                      editUsesGoldenTicket === true ? 'true' : undefined
                                    }
                                    className={`min-h-[36px] rounded-full border px-4 py-1 text-xs font-bold transition-all cursor-pointer disabled:opacity-60 ${
                                      editUsesGoldenTicket === true
                                        ? 'bg-gradient-to-r from-[#B8860B] to-[#D4AF37] text-white border-[#F4CA73] shadow-xs'
                                        : 'border-[#DFCBB3] bg-white text-[#594133] hover:bg-[#FAF3E8]'
                                    }`}
                                  >
                                    Sí
                                  </button>
                                  <button
                                    type="button"
                                    disabled={editSubmitting}
                                    aria-pressed={editUsesGoldenTicket === false}
                                    onClick={() => {
                                      if (editUsesGoldenTicket === false) {
                                        setEditUsesGoldenTicket(null);
                                      } else {
                                        setEditUsesGoldenTicket(false);
                                        setEditGoldenArticles([]);
                                        setEditGoldenMaxHint(false);
                                      }
                                    }}
                                    data-preserve-surface={
                                      editUsesGoldenTicket === false ? 'true' : undefined
                                    }
                                    className={`min-h-[36px] rounded-full border px-4 py-1 text-xs font-bold transition-all cursor-pointer disabled:opacity-60 ${
                                      editUsesGoldenTicket === false
                                        ? 'bg-stone-700 text-white border-stone-600 shadow-xs'
                                        : 'border-[#DFCBB3] bg-white text-[#594133] hover:bg-[#FAF3E8]'
                                    }`}
                                  >
                                    No
                                  </button>
                                </div>

                                <AnimatePresence initial={false}>
                                  {editUsesGoldenTicket === true && (
                                    <motion.div
                                      initial={{ opacity: 0, height: 0 }}
                                      animate={{ opacity: 1, height: 'auto' }}
                                      exit={{ opacity: 0, height: 0 }}
                                      className="overflow-hidden"
                                    >
                                      <div className="pt-2 space-y-2">
                                        <div className="flex flex-wrap items-center justify-between gap-2">
                                          <div className="flex flex-wrap items-center gap-1.5">
                                            <span className="block text-[11px] font-bold text-[#8C4A19]">
                                              ¿En qué artículo se lo gastaría?
                                            </span>
                                            <span
                                              data-preserve-surface={
                                                editGoldenArticles.length === 2 ? 'true' : undefined
                                              }
                                              className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-bold tabular-nums transition-colors ${
                                                editGoldenArticles.length === 2
                                                  ? 'border-[#F4CA73] bg-gradient-to-r from-[#B8860B] to-[#D4AF37] text-white'
                                                  : 'border-amber-300/80 bg-amber-50 text-amber-900'
                                              }`}
                                            >
                                              Hasta 2 artículos · {editGoldenArticles.length} / 2
                                            </span>
                                          </div>
                                          {editGoldenArticles.length > 0 && (
                                            <button
                                              type="button"
                                              disabled={editSubmitting}
                                              onClick={() => {
                                                setEditGoldenArticles([]);
                                                setEditGoldenMaxHint(false);
                                              }}
                                              className="text-[10.5px] font-semibold text-[#8C4A19] underline-offset-2 hover:underline cursor-pointer"
                                            >
                                              Quitar selección
                                            </button>
                                          )}
                                        </div>

                                        <AnimatePresence>
                                          {editGoldenMaxHint && (
                                            <motion.div
                                              initial={{ opacity: 0, y: -4, scale: 0.98 }}
                                              animate={{ opacity: 1, y: 0, scale: 1 }}
                                              exit={{ opacity: 0, y: -4 }}
                                              className="rounded-lg border border-amber-300/85 bg-amber-50 px-2.5 py-1.5 text-[11px] font-bold text-amber-950 flex items-center gap-1.5"
                                            >
                                              <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-amber-600" />
                                              <span>
                                                Máximo 2 artículos — desmarca uno para cambiar
                                              </span>
                                            </motion.div>
                                          )}
                                        </AnimatePresence>

                                        <div
                                          role="group"
                                          aria-label="Artículos para Boleto Dorado (hasta 2)"
                                          className="grid grid-cols-1 sm:grid-cols-2 gap-2"
                                        >
                                          {ROYAL_PRESTIGE_PRODUCTS.map((product) => {
                                            const selectedIndex = editGoldenArticles.indexOf(
                                              product.value
                                            );
                                            const selected = selectedIndex !== -1;
                                            const atLimit =
                                              !selected && editGoldenArticles.length >= 2;
                                            return (
                                              <button
                                                key={product.key}
                                                type="button"
                                                disabled={editSubmitting}
                                                aria-pressed={selected}
                                                title={
                                                  atLimit
                                                    ? 'Máximo 2 artículos — desmarca uno para cambiar'
                                                    : product.label
                                                }
                                                onClick={() =>
                                                  handleToggleEditGoldenArticle(product.value)
                                                }
                                                data-preserve-surface={selected ? 'true' : undefined}
                                                className={`group relative flex items-center gap-2.5 rounded-xl border p-2.5 text-left transition-all cursor-pointer min-h-[60px] disabled:opacity-60 ${
                                                  selected
                                                    ? 'border-[#E5AE4E] bg-gradient-to-br from-[#2B170B] via-[#472811] to-[#1F1007] text-[#FFFDF9] ring-2 ring-[#E5AE4E]/45 shadow-[0_10px_22px_-10px_rgba(184,134,11,0.55)]'
                                                    : atLimit
                                                      ? 'border-[#DFCBB3] bg-white/70 text-[#22150E] opacity-60 hover:opacity-85 hover:border-amber-400'
                                                      : 'border-[#DFCBB3] bg-white text-[#22150E] hover:border-[#C88A2B] hover:bg-[#FAF3E8]/75'
                                                }`}
                                              >
                                                <span
                                                  className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border transition-colors ${
                                                    selected
                                                      ? 'border-[#F4CA73]/45 bg-white/12'
                                                      : 'border-[#EAD9C2] bg-[#FAF3E8]'
                                                  }`}
                                                >
                                                  <RoyalProductIcon
                                                    productKey={product.key}
                                                    className="h-9 w-9 shrink-0"
                                                  />
                                                </span>
                                                <div className="min-w-0 flex-1 pr-7">
                                                  <p
                                                    className={`text-xs font-bold leading-snug break-words ${
                                                      selected ? 'text-[#FFFDF9]' : 'text-[#22150E]'
                                                    }`}
                                                  >
                                                    {product.shortLabel}
                                                  </p>
                                                  <p
                                                    className={`mt-0.5 text-[10.5px] leading-snug break-words ${
                                                      selected ? 'text-[#F4CA73]' : 'text-[#6E5341]'
                                                    }`}
                                                  >
                                                    {product.description}
                                                  </p>
                                                </div>
                                                {selected ? (
                                                  <span
                                                    data-preserve-surface="true"
                                                    className="absolute right-2 top-2 inline-flex h-5 min-w-[24px] items-center justify-center rounded-full border border-[#FEF08A] bg-gradient-to-br from-[#D4AF37] to-[#B8860B] px-1.5 text-[10px] font-black text-[#1D0F06] shadow-xs tabular-nums"
                                                  >
                                                    #{selectedIndex + 1}
                                                  </span>
                                                ) : (
                                                  <span className="absolute right-2 top-2 flex h-4.5 w-4.5 items-center justify-center rounded-full border border-[#D4BE9F] bg-white/70" />
                                                )}
                                              </button>
                                            );
                                          })}
                                        </div>
                                      </div>
                                    </motion.div>
                                  )}
                                </AnimatePresence>
                              </div>
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>

                    {/* 4. Notas del cliente */}
                    <div className="space-y-1">
                      <label
                        htmlFor="edit-lead-notes"
                        className="block text-xs font-semibold text-[#594133]"
                      >
                        Notas del cliente
                      </label>
                      <textarea
                        id="edit-lead-notes"
                        rows={3}
                        disabled={editSubmitting}
                        value={editNotes}
                        onChange={(e) => {
                          setEditNotes(e.target.value);
                          if (editError) setEditError(null);
                        }}
                        placeholder="Ej. Prefiere que le llamen después de las 6 PM, interesada en extractor..."
                        className="w-full rounded-xl border border-[#DFCBB3] bg-[#FCF8F2] px-3.5 py-2 text-base sm:text-xs text-[#22150E] placeholder:text-[#9A806E] focus:bg-white focus:border-[#B84A27] focus:outline-none resize-none disabled:opacity-60"
                      />
                    </div>

                    {editError && (
                      <div
                        role="alert"
                        className="flex items-start gap-2 rounded-xl border border-rose-300 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-800"
                      >
                        <AlertTriangle className="h-4 w-4 shrink-0 text-rose-600 mt-0.5" />
                        <span className="min-w-0 break-words">{editError}</span>
                      </div>
                    )}
                  </div>

                  {/* Pinned Footer */}
                  <div className="shrink-0 flex flex-col-reverse sm:flex-row sm:justify-end gap-2 px-4 sm:px-6 py-3.5 border-t border-[#E6D5BF]/70">
                    <button
                      type="button"
                      disabled={editSubmitting}
                      onClick={closeEditModal}
                      className="min-h-[44px] w-full sm:w-auto rounded-full border border-[#DFCBB3] px-4 py-2 text-xs font-semibold text-[#594133] hover:bg-[#FAF3E8] cursor-pointer disabled:opacity-50"
                    >
                      Cancelar
                    </button>
                    <button
                      type="submit"
                      disabled={editSubmitting}
                      data-preserve-surface="true"
                      className="min-h-[44px] w-full sm:w-auto inline-flex items-center justify-center gap-1.5 rounded-full bg-gradient-to-r from-[#0369A1] via-[#0284C7] to-[#0EA5E9] px-5 py-2 text-xs font-bold text-white shadow-md hover:brightness-110 transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      <Check className="h-3.5 w-3.5 shrink-0" />
                      <span>{editSubmitting ? 'Guardando...' : 'Guardar cambios'}</span>
                    </button>
                  </div>
                </motion.form>
              </motion.div>
            )}
          </AnimatePresence>,
          document.querySelector('.dsb-theme-root') ?? document.body
        )}

      {/* Portaled "No interesado" Reason Modal (Vendedor, Distribuidor, Propietario & AI Manager) */}
      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {notInterestedModalLead && (
              <motion.div
                role="dialog"
                aria-modal="true"
                aria-labelledby="prospects-not-interested-title"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={closeNotInterestedModal}
                className="fixed inset-0 z-[9565] flex items-center justify-center bg-[#1c1009]/70 backdrop-blur-xs p-3 sm:p-4 overflow-y-auto overscroll-contain"
              >
                <motion.form
                  initial={{ opacity: 0, scale: 0.95, y: 12 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.96, y: 8 }}
                  onClick={(e) => e.stopPropagation()}
                  onSubmit={handleConfirmNotInterested}
                  className="dsb-glass-strong relative w-full max-w-[calc(100vw-1.5rem)] sm:max-w-lg max-h-[90dvh] overflow-y-auto overscroll-contain rounded-[22px] sm:rounded-[26px] border border-rose-400/55 p-4 sm:p-6 shadow-2xl space-y-4"
                >
                  <div
                    aria-hidden="true"
                    data-preserve-surface="true"
                    className="pointer-events-none -mx-4 -mt-4 sm:-mx-6 sm:-mt-6 mb-1 h-1.5 bg-gradient-to-r from-rose-600 via-red-500 to-rose-700"
                  />

                  <div className="flex items-start justify-between gap-2.5 sm:gap-3">
                    <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
                      <span
                        data-preserve-surface="true"
                        className="flex h-10 w-10 sm:h-11 sm:w-11 shrink-0 items-center justify-center rounded-xl sm:rounded-2xl bg-gradient-to-br from-rose-600 to-red-700 text-white shadow-sm"
                      >
                        <UserX className="h-5 w-5" />
                      </span>
                      <div className="min-w-0">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-rose-700 block">
                          {isVendedor
                            ? 'Descarte de Vendedor · Revisión de Liderazgo'
                            : 'Descarte de Prospecto'}
                        </span>
                        <h3
                          id="prospects-not-interested-title"
                          className="font-serif text-base sm:text-xl font-bold text-[#22150E] leading-snug"
                        >
                          Marcar como No interesado
                        </h3>
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={notInterestedSubmitting}
                      onClick={closeNotInterestedModal}
                      aria-label="Cerrar modal"
                      className="flex min-h-[38px] min-w-[38px] sm:min-h-[42px] sm:min-w-[42px] shrink-0 items-center justify-center rounded-full text-[#7B5D4A] hover:bg-rose-50 transition-colors cursor-pointer disabled:opacity-50"
                    >
                      <X className="h-5 w-5" />
                    </button>
                  </div>

                  <div className="rounded-2xl border border-rose-300/75 bg-rose-50/80 px-3.5 py-2.5 text-xs space-y-1">
                    <div className="flex items-start justify-between gap-2">
                      <span className="shrink-0 text-rose-800">Prospecto:</span>
                      <strong className="text-[#22150E] text-right min-w-0 break-words">
                        {notInterestedModalLead.name}
                      </strong>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="shrink-0 text-rose-800">Teléfono:</span>
                      <span className="font-mono font-bold text-[#22150E]">
                        {notInterestedModalLead.phone || 'Sin teléfono'}
                      </span>
                    </div>
                    {notInterestedModalLead.claimCode && (
                      <div className="flex items-center justify-between gap-2">
                        <span className="shrink-0 text-rose-800">Orden:</span>
                        <span className="font-mono font-bold text-rose-800">
                          {notInterestedModalLead.claimCode}
                        </span>
                      </div>
                    )}
                  </div>

                  {isVendedor && (
                    <div
                      role="note"
                      className="flex items-start gap-2 rounded-xl border border-amber-300/80 bg-amber-50/85 px-3 py-2.5 text-[11.5px] font-semibold text-amber-950 leading-relaxed"
                    >
                      <AlertTriangle className="h-4 w-4 shrink-0 text-[#B84A27] mt-0.5" />
                      <span className="min-w-0 break-words">
                        Una vez marcado como No interesado, este prospecto saldrá de tu panel y solo
                        tu Distribuidor, Propietario o AI Manager podrán cambiarlo o eliminarlo.
                      </span>
                    </div>
                  )}

                  <div className="space-y-1.5">
                    <span className="block text-[11px] font-bold text-[#594133]">
                      Motivos rápidos (1 toque):
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {NOT_INTERESTED_QUICK_CHIPS.map((chip) => {
                        const selected = notInterestedReason.trim() === chip;
                        return (
                          <button
                            key={chip}
                            type="button"
                            disabled={notInterestedSubmitting}
                            data-preserve-surface={selected ? 'true' : undefined}
                            onClick={() => {
                              setNotInterestedReason(chip);
                              setNotInterestedError(null);
                            }}
                            className={`min-h-[32px] rounded-full border px-3 py-1 text-[11.5px] font-semibold transition-all cursor-pointer touch-manipulation disabled:opacity-50 ${
                              selected
                                ? 'border-rose-500 bg-rose-600 text-white shadow-2xs'
                                : 'border-rose-300/80 bg-white/85 text-rose-800 hover:bg-rose-50'
                            }`}
                          >
                            {chip}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <label
                        htmlFor="prospects-not-interested-reason"
                        className="text-xs font-bold text-[#22150E]"
                      >
                        Motivo obligatorio *
                      </label>
                      <span className="text-[10.5px] font-semibold text-[#7B5D4A] tabular-nums">
                        {notInterestedReason.trim().length}/500
                      </span>
                    </div>
                    <textarea
                      id="prospects-not-interested-reason"
                      rows={3}
                      maxLength={500}
                      disabled={notInterestedSubmitting}
                      value={notInterestedReason}
                      onChange={(e) => {
                        setNotInterestedReason(e.target.value);
                        if (notInterestedError) setNotInterestedError(null);
                      }}
                      placeholder="Explica brevemente por qué el prospecto no está interesado (mínimo 3 caracteres)..."
                      className="w-full rounded-xl border border-rose-300/80 bg-white/90 px-3.5 py-2 text-base sm:text-xs text-[#22150E] placeholder:text-[#8A6D5B] focus:border-rose-500 focus:bg-white focus:outline-none resize-none transition-colors"
                    />
                  </div>

                  {notInterestedError && (
                    <div
                      role="alert"
                      className="flex items-start gap-2 rounded-xl border border-rose-300 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-800"
                    >
                      <AlertTriangle className="h-4 w-4 shrink-0 text-rose-600 mt-0.5" />
                      <span className="min-w-0 break-words">{notInterestedError}</span>
                    </div>
                  )}

                  <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2 pt-1">
                    <button
                      type="button"
                      disabled={notInterestedSubmitting}
                      onClick={closeNotInterestedModal}
                      className="min-h-[42px] w-full sm:w-auto rounded-full border border-[#DFCBB3] px-4 py-2 text-xs font-semibold text-[#594133] hover:bg-[#FAF3E8] transition-colors cursor-pointer disabled:opacity-50"
                    >
                      Cancelar
                    </button>
                    <button
                      type="submit"
                      disabled={notInterestedSubmitting || notInterestedReason.trim().length < 3}
                      data-preserve-surface="true"
                      className="min-h-[42px] w-full sm:w-auto inline-flex items-center justify-center gap-1.5 rounded-full bg-gradient-to-r from-rose-600 to-red-700 hover:brightness-110 px-5 py-2 text-xs font-bold text-white shadow-md transition-all cursor-pointer touch-manipulation disabled:opacity-50"
                    >
                      <UserX className="h-4 w-4 shrink-0" />
                      <span>
                        {notInterestedSubmitting ? 'Guardando...' : 'Confirmar No interesado'}
                      </span>
                    </button>
                  </div>
                </motion.form>
              </motion.div>
            )}
          </AnimatePresence>,
          document.querySelector('.dsb-theme-root') ?? document.body
        )}

      {/* AI Manager-Exclusive Modal: Reset Prospect to Neutral State */}
      {isAiManager &&
        typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {resettingLead && (
              <motion.div
                role="dialog"
                aria-modal="true"
                aria-labelledby="reset-lead-modal-title"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => {
                  if (!resetLeadSubmitting) {
                    setResetLeadError(null);
                    setResettingLead(null);
                  }
                }}
                className="fixed inset-0 z-[9570] flex items-center justify-center bg-[#1c1009]/70 backdrop-blur-xs p-3 sm:p-4 overflow-y-auto overscroll-contain"
              >
                <motion.div
                  initial={{ opacity: 0, scale: 0.95, y: 12 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.96, y: 8 }}
                  onClick={(e) => e.stopPropagation()}
                  className="dsb-glass-strong w-full max-w-[calc(100vw-1.5rem)] sm:max-w-md max-h-[90dvh] overflow-y-auto overscroll-contain rounded-[22px] sm:rounded-[26px] border border-amber-400/50 p-4 sm:p-6 shadow-2xl space-y-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-2.5 min-w-0 flex-1">
                      <span
                        data-preserve-surface="true"
                        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#92400E] via-[#C88A2B] to-[#D97706] text-white shadow-md"
                      >
                        <RotateCcw className="h-5 w-5" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-[0.15em] text-[#9A6315]">
                          <Crown className="h-3 w-3 shrink-0" />
                          Exclusivo AI Manager
                        </span>
                        <h3
                          id="reset-lead-modal-title"
                          className="font-serif text-lg sm:text-xl font-bold text-[#22150E] leading-snug break-words"
                        >
                          Resetear prospecto a estado neutro
                        </h3>
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={resetLeadSubmitting}
                      onClick={() => {
                        setResetLeadError(null);
                        setResettingLead(null);
                      }}
                      aria-label="Cerrar modal"
                      className="flex min-h-[42px] min-w-[42px] shrink-0 items-center justify-center rounded-full text-[#7B5D4A] hover:bg-[#FAF1E4] cursor-pointer disabled:opacity-50"
                    >
                      <X className="h-5 w-5" />
                    </button>
                  </div>

                  <div className="rounded-2xl border border-amber-300/65 bg-amber-50/85 p-3.5 text-xs text-amber-950 space-y-1.5">
                    <p className="font-bold break-words">
                      {resettingLead.name}{' '}
                      <span className="font-mono text-[11px] opacity-80">
                        ({resettingLead.claimCode})
                      </span>
                    </p>
                    <p className="leading-relaxed">
                      Esta acción limpiará por completo su estado actual (<strong>Reposo</strong>,{' '}
                      <strong>Cita</strong>, <strong>Demo</strong>, <strong>Orden</strong>, monto y
                      bloqueos) y lo devolverá a <strong>estado neutro</strong> en cola de
                      Telemarketing. Sus datos personales, cualificación y atribución de equipo se
                      conservan intactos.
                    </p>
                  </div>

                  {resetLeadError && (
                    <div
                      role="alert"
                      className="flex items-start gap-2 rounded-xl border border-rose-300 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-800"
                    >
                      <AlertTriangle className="h-4 w-4 shrink-0 text-rose-600 mt-0.5" />
                      <span className="min-w-0 break-words">{resetLeadError}</span>
                    </div>
                  )}

                  <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2 pt-1">
                    <button
                      type="button"
                      disabled={resetLeadSubmitting}
                      onClick={() => {
                        setResetLeadError(null);
                        setResettingLead(null);
                      }}
                      className="min-h-[44px] w-full sm:w-auto rounded-full border border-[#DFCBB3] px-4 py-2 text-xs font-semibold text-[#594133] hover:bg-[#FAF3E8] cursor-pointer disabled:opacity-50"
                    >
                      Cancelar
                    </button>
                    <button
                      type="button"
                      disabled={resetLeadSubmitting}
                      onClick={() => void handleConfirmResetLead()}
                      data-preserve-surface="true"
                      className="min-h-[44px] w-full sm:w-auto inline-flex items-center justify-center gap-1.5 rounded-full bg-gradient-to-r from-[#92400E] via-[#C88A2B] to-[#D97706] px-5 py-2 text-xs font-bold text-white shadow-md hover:brightness-110 transition-all cursor-pointer disabled:opacity-50"
                    >
                      <RotateCcw className="h-3.5 w-3.5 shrink-0" />
                      <span>
                        {resetLeadSubmitting ? 'Reseteando...' : 'Confirmar reseteo'}
                      </span>
                    </button>
                  </div>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>,
          document.querySelector('.dsb-theme-root') ?? document.body
        )}

      {isLeader && onCreateEvent && onUpdateEvent && onDeleteEvent && (
        <EventsManagerModal
          isOpen={eventsManagerOpen}
          onClose={() => setEventsManagerOpen(false)}
          events={isAiManager ? allEvents ?? events : events}
          userRole={userRole}
          leaderAccounts={activeLeaders}
          defaultLeaderId={defaultManualLeaderId}
          onCreateEvent={onCreateEvent}
          onUpdateEvent={onUpdateEvent}
          onDeleteEvent={onDeleteEvent}
        />
      )}

      <GiftLightboxModal
        open={Boolean(cardGiftLightbox)}
        gifts={cardGiftLightbox?.gifts ?? []}
        initialGiftId={cardGiftLightbox?.initialGiftId ?? null}
        title={cardGiftLightbox?.title}
        onClose={() => setCardGiftLightbox(null)}
      />
    </>
  );
};
