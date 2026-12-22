import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Activity,
  AlertTriangle,
  ArrowRightLeft,
  BellOff,
  BellRing,
  Calendar,
  CalendarCheck,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Copy,
  Crown,
  Database,
  Download,
  Eye,
  EyeOff,
  Filter,
  Gift,
  HelpCircle,
  KeyRound,
  LayoutTemplate,
  LogOut,
  Palette,
  Plus,
  Power,
  QrCode,
  RefreshCw,
  RotateCcw,
  Save,
  Search,
  Server,
  Settings,
  Shield,
  ShieldAlert,
  Sliders,
  Sparkles,
  Trash2,
  UserCheck,
  UserCog,
  Users,
  Video,
  X,
} from 'lucide-react';
import type {
  AiSecurityQuestionPublic,
  AppSettings,
  AppState,
  GoogleCalendarOrgLink,
  GoogleCalendarStatusResponse,
  ProcessControls,
  SecurityQuestionType,
  SystemHealthReport,
  UserAccount,
  UserRole,
} from '../../types/app';
import {
  DEFAULT_PROCESS_CONTROLS,
  aiManagerClearActivity,
  aiManagerPurgeAlerts,
  aiManagerReassignAccountLeader,
  aiManagerReassignEmbajador,
  aiManagerRevealAccountPassword,
  aiManagerRevokeSessions,
  aiManagerUpdateAccountCredentials,
  aiManagerUpdateAccountRole,
  createAccount,
  downloadSystemBackup,
  fetchAiGoogleCalendarStatus,
  fetchAiSecurityQuestions,
  fetchSystemHealth,
  setCrossDistribuidorTransferAuth,
  setLeaderCreationAuth,
  setVendedorRapidLeadBypass,
  syncAccountGoogleCalendar,
  updateAccountGoogleCalendar,
  updateAiSecurityQuestions,
  updateProcessControlsRemote,
  updateSettings,
} from '../../services/storeClient';
import { setClientGuardEnabled } from '../../utils/clientGuard';
import { computeEmbajadorMetrics } from '../../utils/partnerMetrics';
import { AmbassadorAvatar } from '../shared/AmbassadorAvatar';
import { RoleEmblemBadge, RoleSymbolSvg } from './RoleEmblem';
import { DsbSelect } from './DsbSelect';
import {
  AI_MANAGER_COLOR_SWATCHES,
  AI_MANAGER_RAINBOW_VALUE,
  DEFAULT_AI_MANAGER_ACCENT_HEX,
  ROLE_THEMES,
  getEffectiveRoleTheme,
  getRoleAccentCssVars,
  getRoleAccentMode,
  hexToRgb,
  isRainbowAccent,
  isValidHexColor,
  resolveRoleAccentColor,
} from './roleTheme';
import type { DashboardSurfaceTheme } from './surfaceTheme';

export interface AiManagerPanelProps {
  appState: AppState;
  accounts: UserAccount[];
  currentUser: { userId?: string; username?: string; displayName?: string; tag?: string } | null;
  surfaceTheme?: DashboardSurfaceTheme;
  onStateUpdated: (next: AppState) => void;
  onSaveSettings?: (updates: Partial<AppSettings>, masterPassword: string) => Promise<void>;
  onUpdateProcessControls?: (updates: Partial<ProcessControls>) => Promise<void>;
  onSessionTokenUpdated?: (token: string, username?: string) => void;
  onOpenMasterReset?: () => void;
  onCreateAdminClick?: () => void;
}

type AiSubTab =
  | 'public_controls'
  | 'colors'
  | 'admins_access'
  | 'embajadores_transfer'
  | 'google_calendar'
  | 'monitoring'
  | 'my_account';

const COLOR_EDITOR_ROLES: Array<{
  role: UserRole;
  label: string;
  subtitle: string;
  defaultHex: string;
}> = [
  { role: 'ai_manager', label: 'AI Manager', subtitle: 'Control Supremo', defaultHex: '#C8962E' },
  { role: 'lider', label: 'Propietario', subtitle: 'Dirección Estratégica', defaultHex: '#7C3AED' },
  { role: 'admin', label: 'Distribuidor', subtitle: 'Comando Central', defaultHex: '#8B0018' },
  { role: 'vendedor', label: 'Vendedor', subtitle: 'Vanguardia Comercial', defaultHex: '#2B3A24' },
  { role: 'telemarketing', label: 'Telemarketing', subtitle: 'Centro de Contacto', defaultHex: '#0B4F6C' },
];

function hexToHsv(hex: string): { h: number; s: number; v: number } {
  const { r, g, b } = hexToRgb(hex);
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const delta = max - min;
  let h = 0;
  if (delta !== 0) {
    if (max === rn) {
      h = 60 * (((gn - bn) / delta) % 6);
    } else if (max === gn) {
      h = 60 * ((bn - rn) / delta + 2);
    } else {
      h = 60 * ((rn - gn) / delta + 4);
    }
  }
  if (h < 0) h += 360;
  const s = max === 0 ? 0 : (delta / max) * 100;
  const v = max * 100;
  return { h, s, v };
}

function hsvToHex(h: number, s: number, v: number): string {
  const hn = ((h % 360) + 360) % 360;
  const sn = Math.max(0, Math.min(100, s)) / 100;
  const vn = Math.max(0, Math.min(100, v)) / 100;
  const c = vn * sn;
  const x = c * (1 - Math.abs(((hn / 60) % 2) - 1));
  const m = vn - c;
  let r1 = 0;
  let g1 = 0;
  let b1 = 0;
  if (hn < 60) {
    r1 = c;
    g1 = x;
  } else if (hn < 120) {
    r1 = x;
    g1 = c;
  } else if (hn < 180) {
    g1 = c;
    b1 = x;
  } else if (hn < 240) {
    g1 = x;
    b1 = c;
  } else if (hn < 300) {
    r1 = x;
    b1 = c;
  } else {
    r1 = c;
    b1 = x;
  }
  const toHex = (val: number) =>
    Math.max(0, Math.min(255, Math.round((val + m) * 255)))
      .toString(16)
      .padStart(2, '0');
  return `#${toHex(r1)}${toHex(g1)}${toHex(b1)}`.toUpperCase();
}
type AccountFilterRole = 'all' | 'lider' | 'admin' | 'vendedor' | 'telemarketing';

interface ControlToggleItem {
  key: keyof Pick<
    ProcessControls,
    | 'publicFormEnabled'
    | 'welcomeVideoEnabled'
    | 'qualificationQuizEnabled'
    | 'giftRevealEnabled'
    | 'clientGuardEnabled'
  >;
  label: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
  activeText: string;
  pausedText: string;
}

const PUBLIC_CONTROL_ITEMS: ControlToggleItem[] = [
  {
    key: 'publicFormEnabled',
    label: 'Pantalla del Formulario Público',
    description: 'Activa o pausa el registro público de invitados con mensaje personalizado.',
    icon: LayoutTemplate,
    activeText: 'En Línea',
    pausedText: 'Pausado',
  },
  {
    key: 'welcomeVideoEnabled',
    label: 'Video de Bienvenida',
    description: 'Muestra la ventana emergente de video introductorio al abrir el enlace.',
    icon: Video,
    activeText: 'Visible',
    pausedText: 'Oculto',
  },
  {
    key: 'qualificationQuizEnabled',
    label: 'Quiz de Cualificación',
    description: 'Habilita las preguntas rápidas de perfil después de llenar el formulario.',
    icon: HelpCircle,
    activeText: 'Activo',
    pausedText: 'Omitido',
  },
  {
    key: 'giftRevealEnabled',
    label: 'Cajas Misteriosas y Regalos',
    description: 'Activa la selección de cajas 3D y revelación del regalo; al pausarlo muestra confirmación VIP.',
    icon: Gift,
    activeText: 'Activo',
    pausedText: 'Solo VIP',
  },
  {
    key: 'clientGuardEnabled',
    label: 'Escudo Anti-Inspección (Client Guard)',
    description: 'Bloquea clic derecho y atajos de DevTools (F12 / Ctrl+Shift+I) en vivo.',
    icon: Shield,
    activeText: 'Protegido',
    pausedText: 'Libre',
  },
];

const NON_ADMIN_PAGE_SIZE = 6;
const EMBAJADORES_PAGE_SIZE = 10;

function formatUptime(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds || 0));
  const days = Math.floor(safe / 86400);
  const hours = Math.floor((safe % 86400) / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  if (days > 0) return `${days}d ${hours}h ${mins}m`;
  if (hours > 0) return `${hours}h ${mins}m`;
  if (mins > 0) return `${mins}m ${secs}s`;
  return `${secs}s`;
}

function getRoleBadgeMeta(role: UserRole): { label: string; className: string } {
  switch (role) {
    case 'ai_manager':
      return {
        label: 'AI Manager',
        className: 'text-[#8A5610]',
      };
    case 'lider':
      return {
        label: 'Propietario',
        className: 'text-[#6D28D9]',
      };
    case 'admin':
      return {
        label: 'Distribuidor',
        className: 'text-[#8B0018]',
      };
    case 'telemarketing':
      return {
        label: 'Telemarketing',
        className: 'text-[#0B4F6C]',
      };
    default:
      return {
        label: 'Vendedor',
        className: 'text-[#2B3A24]',
      };
  }
}

export const AiManagerPanel: React.FC<AiManagerPanelProps> = ({
  appState,
  accounts,
  currentUser,
  surfaceTheme = 'obsidian-marble',
  onStateUpdated,
  onSaveSettings,
  onUpdateProcessControls,
  onSessionTokenUpdated,
  onOpenMasterReset,
  onCreateAdminClick,
}) => {
  const isDark = surfaceTheme === 'obsidian-marble' || surfaceTheme === 'royal-blue';
  const [activeSubTab, setActiveSubTab] = useState<AiSubTab>('public_controls');
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Live Process Controls state
  const currentControls = useMemo<ProcessControls>(
    () => ({
      ...DEFAULT_PROCESS_CONTROLS,
      ...(appState.settings.processControls ?? {}),
    }),
    [appState.settings.processControls]
  );

  const activeAiAccentColor = useMemo(
    () => resolveRoleAccentColor('ai_manager', currentControls),
    [currentControls]
  );

  const activeAiTheme = useMemo(
    () => getEffectiveRoleTheme('ai_manager', activeAiAccentColor),
    [activeAiAccentColor]
  );

  // Per-role Color Studio state (Colores sub-tab)
  const [selectedColorRole, setSelectedColorRole] = useState<UserRole>('ai_manager');
  const selectedRoleMeta = useMemo(
    () => COLOR_EDITOR_ROLES.find((r) => r.role === selectedColorRole) ?? COLOR_EDITOR_ROLES[0],
    [selectedColorRole]
  );
  const savedSelectedRoleAccent = useMemo(
    () => resolveRoleAccentColor(selectedColorRole, currentControls),
    [selectedColorRole, currentControls]
  );
  const [draftRoleAccent, setDraftRoleAccent] = useState<string | null>(
    () => resolveRoleAccentColor('ai_manager', currentControls)
  );
  const [pickerHsv, setPickerHsv] = useState<{ h: number; s: number; v: number }>(() => {
    const initial = resolveRoleAccentColor('ai_manager', currentControls);
    const hex = isValidHexColor(initial) ? initial : DEFAULT_AI_MANAGER_ACCENT_HEX;
    return hexToHsv(hex);
  });
  const [hexInputText, setHexInputText] = useState<string>(() => {
    const initial = resolveRoleAccentColor('ai_manager', currentControls);
    return isValidHexColor(initial) ? initial : DEFAULT_AI_MANAGER_ACCENT_HEX;
  });
  const [savingAccentColor, setSavingAccentColor] = useState(false);
  const colorPadRef = useRef<HTMLDivElement | null>(null);
  const hueBarRef = useRef<HTMLDivElement | null>(null);

  const [savingControlKey, setSavingControlKey] = useState<string | null>(null);
  const [pauseTitle, setPauseTitle] = useState(currentControls.publicFormDisabledTitle);
  const [pauseMessage, setPauseMessage] = useState(currentControls.publicFormDisabledMessage);
  const [savingPauseCopy, setSavingPauseCopy] = useState(false);

  // Consolidated General Brand, Titles & Ticket Settings (previously in Ajustes)
  const [brandAdvisorName, setBrandAdvisorName] = useState(appState.settings.advisorName);
  const [brandHostTitle, setBrandHostTitle] = useState(appState.settings.hostTitle);
  const [brandSubtitleInput, setBrandSubtitleInput] = useState(appState.settings.brandSubtitle);
  const [brandTicketAmount, setBrandTicketAmount] = useState(
    String(appState.settings.defaultTicketAmount)
  );
  const [savingBrandSettings, setSavingBrandSettings] = useState(false);
  const [savedBrandSettings, setSavedBrandSettings] = useState(false);

  useEffect(() => {
    setPauseTitle(currentControls.publicFormDisabledTitle);
    setPauseMessage(currentControls.publicFormDisabledMessage);
  }, [currentControls.publicFormDisabledTitle, currentControls.publicFormDisabledMessage]);

  useEffect(() => {
    if (!savingBrandSettings) {
      setBrandAdvisorName(appState.settings.advisorName);
      setBrandHostTitle(appState.settings.hostTitle);
      setBrandSubtitleInput(appState.settings.brandSubtitle);
      setBrandTicketAmount(String(appState.settings.defaultTicketAmount));
    }
  }, [
    appState.settings.advisorName,
    appState.settings.hostTitle,
    appState.settings.brandSubtitle,
    appState.settings.defaultTicketAmount,
    savingBrandSettings,
  ]);

  // Sync draft editor whenever switching role or saving
  useEffect(() => {
    if (savingAccentColor) return;
    setDraftRoleAccent(savedSelectedRoleAccent);
    const effectiveHex = isValidHexColor(savedSelectedRoleAccent)
      ? savedSelectedRoleAccent.toUpperCase()
      : selectedRoleMeta.defaultHex;
    setPickerHsv(hexToHsv(effectiveHex));
    setHexInputText(effectiveHex);
  }, [selectedColorRole, savedSelectedRoleAccent, selectedRoleMeta.defaultHex, savingAccentColor]);

  // Accounts & Leaders state
  const [accountSearch, setAccountSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<AccountFilterRole>('all');
  const [otherAccountsPage, setOtherAccountsPage] = useState(1);
  const [busyAccountId, setBusyAccountId] = useState<string | null>(null);
  const [togglingLeaderAuthId, setTogglingLeaderAuthId] = useState<string | null>(null);
  const [togglingCrossTransferId, setTogglingCrossTransferId] = useState<string | null>(null);
  const [togglingRapidLeadBypassId, setTogglingRapidLeadBypassId] = useState<string | null>(null);
  const [promotingAccountId, setPromotingAccountId] = useState<string | null>(null);
  const [confirmRoleChange, setConfirmRoleChange] = useState<{
    account: UserAccount;
    targetRole: 'lider' | 'admin';
  } | null>(null);
  const [revealedPasswords, setRevealedPasswords] = useState<
    Record<string, { password: string | null; captured: boolean }>
  >({});
  const [revealingPasswordId, setRevealingPasswordId] = useState<string | null>(null);
  const [copiedPasswordId, setCopiedPasswordId] = useState<string | null>(null);
  const [selectedLeaderTargets, setSelectedLeaderTargets] = useState<Record<string, string>>({});
  const [reassigningLeaderId, setReassigningLeaderId] = useState<string | null>(null);
  const [confirmLeaderReassign, setConfirmLeaderReassign] = useState<{
    account: UserAccount;
    targetLeaderId: string | null;
    targetLeaderName: string;
    currentLeaderName: string;
  } | null>(null);

  // Edit Credentials Modal (ZERO password confirmation)
  const [editingAccount, setEditingAccount] = useState<UserAccount | null>(null);
  const [editUsername, setEditUsername] = useState('');
  const [editDisplayName, setEditDisplayName] = useState('');
  const [editNewPassword, setEditNewPassword] = useState('');
  const [editNewPin, setEditNewPin] = useState('');
  const [editClearPin, setEditClearPin] = useState(false);
  const [showEditPassword, setShowEditPassword] = useState(false);
  const [savingEditCreds, setSavingEditCreds] = useState(false);

  // Quick Create Propietario / Distribuidor Modal (ZERO password confirmation)
  const [createAdminOpen, setCreateAdminOpen] = useState(false);
  const [newAdminRole, setNewAdminRole] = useState<'lider' | 'admin'>('lider');
  const [newAdminUsername, setNewAdminUsername] = useState('');
  const [newAdminDisplayName, setNewAdminDisplayName] = useState('');
  const [newAdminTag, setNewAdminTag] = useState('');
  const [newAdminPassword, setNewAdminPassword] = useState('');
  const [newAdminPin, setNewAdminPin] = useState('');
  const [showNewAdminPassword, setShowNewAdminPassword] = useState(false);
  const [creatingAdmin, setCreatingAdmin] = useState(false);

  // Embajadores & Traspasos state
  const [embajadorSearch, setEmbajadorSearch] = useState('');
  const [embajadorOwnerFilter, setEmbajadorOwnerFilter] = useState<string>('all');
  const [embajadoresPage, setEmbajadoresPage] = useState(1);
  const [selectedEmbajadorLeaders, setSelectedEmbajadorLeaders] = useState<Record<string, string>>(
    {}
  );
  const [selectedTargets, setSelectedTargets] = useState<Record<string, string>>({});
  const [transferringId, setTransferringId] = useState<string | null>(null);
  const [transferBanner, setTransferBanner] = useState<{
    message: string;
    movedLeadsCount: number;
    movedQrsCount: number;
    previousOwnerName: string;
    newOwnerName: string;
  } | null>(null);

  // System Health & Maintenance state
  const [health, setHealth] = useState<SystemHealthReport | null>(null);
  const [loadingHealth, setLoadingHealth] = useState(false);
  const [healthError, setHealthError] = useState<string | null>(null);
  const [downloadingBackup, setDownloadingBackup] = useState(false);
  const [purgingAlerts, setPurgingAlerts] = useState<'resolved' | 'all' | null>(null);
  const [confirmPurgeAllAlerts, setConfirmPurgeAllAlerts] = useState(false);
  const [clearingActivity, setClearingActivity] = useState(false);
  const [confirmClearActivity, setConfirmClearActivity] = useState(false);

  // Self-service Mi Cuenta AI state
  const [selfDisplayName, setSelfDisplayName] = useState(currentUser?.displayName || 'Juan Orozco');
  const [selfUsername, setSelfUsername] = useState(currentUser?.username || 'JuanOrozco');
  const [selfNewPassword, setSelfNewPassword] = useState('');
  const [selfConfirmPassword, setSelfConfirmPassword] = useState('');
  const [showSelfPassword, setShowSelfPassword] = useState(false);
  const [savingSelf, setSavingSelf] = useState(false);

  // Security Questions 2FA Bank (Mi Cuenta AI)
  interface EditableSecurityQuestion {
    id: string;
    type: SecurityQuestionType;
    prompt: string;
    answer: string;
    hasAnswer: boolean;
  }
  const [secQuestions, setSecQuestions] = useState<EditableSecurityQuestion[]>([]);
  const [loadingSecQuestions, setLoadingSecQuestions] = useState(false);
  const [savingSecQuestions, setSavingSecQuestions] = useState(false);
  const [showSecAnswers, setShowSecAnswers] = useState(false);

  const loadSecQuestions = useCallback(async () => {
    setLoadingSecQuestions(true);
    try {
      const list: AiSecurityQuestionPublic[] = await fetchAiSecurityQuestions();
      setSecQuestions(
        list.map((q) => ({
          id: q.id,
          type: q.type,
          prompt: q.prompt,
          answer: '',
          hasAnswer: q.hasAnswer,
        }))
      );
    } catch {
      // Ignore transient error
    } finally {
      setLoadingSecQuestions(false);
    }
  }, []);

  useEffect(() => {
    if (activeSubTab === 'my_account' && secQuestions.length === 0 && !loadingSecQuestions) {
      void loadSecQuestions();
    }
  }, [activeSubTab, secQuestions.length, loadingSecQuestions, loadSecQuestions]);

  const handleSaveSecurityQuestions = async (e: React.FormEvent) => {
    e.preventDefault();
    if (savingSecQuestions) return;
    if (secQuestions.length < 3) {
      setFeedback({ type: 'error', text: 'Debes mantener al menos 3 preguntas de seguridad activas.' });
      return;
    }
    setSavingSecQuestions(true);
    try {
      const res = await updateAiSecurityQuestions(
        secQuestions.map((q) => ({
          id: q.id,
          type: q.type,
          prompt: q.prompt.trim(),
          ...(q.answer.trim() ? { answer: q.answer.trim() } : {}),
        }))
      );
      setSecQuestions(
        res.questions.map((q) => ({
          id: q.id,
          type: q.type,
          prompt: q.prompt,
          answer: '',
          hasAnswer: q.hasAnswer,
        }))
      );
      setFeedback({ type: 'success', text: res.message || 'Preguntas de seguridad actualizadas.' });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'No se pudieron guardar las preguntas de seguridad.',
      });
    } finally {
      setSavingSecQuestions(false);
    }
  };

  useEffect(() => {
    if (currentUser?.displayName) setSelfDisplayName(currentUser.displayName);
    if (currentUser?.username) setSelfUsername(currentUser.username);
  }, [currentUser?.displayName, currentUser?.username]);

  const showToast = useCallback((type: 'success' | 'error', text: string) => {
    setFeedback({ type, text });
  }, []);

  useEffect(() => {
    if (!feedback) return;
    const timer = window.setTimeout(() => setFeedback(null), 4500);
    return () => window.clearTimeout(timer);
  }, [feedback]);

  const loadHealth = useCallback(async () => {
    setLoadingHealth(true);
    setHealthError(null);
    try {
      const report = await fetchSystemHealth();
      setHealth(report);
    } catch (err) {
      setHealthError(
        err instanceof Error ? err.message : 'No se pudo consultar la salud del sistema.'
      );
    } finally {
      setLoadingHealth(false);
    }
  }, []);

  useEffect(() => {
    void loadHealth();
  }, [loadHealth]);

  useEffect(() => {
    setOtherAccountsPage(1);
  }, [accountSearch, roleFilter]);

  useEffect(() => {
    setEmbajadoresPage(1);
  }, [embajadorSearch, embajadorOwnerFilter]);

  const allAccounts = useMemo(() => {
    return accounts.length > 0 ? accounts : appState.accounts ?? [];
  }, [accounts, appState.accounts]);

  const authorizedLeaderCreatorIds = useMemo(
    () =>
      Array.isArray(currentControls.authorizedLeaderCreatorIds)
        ? currentControls.authorizedLeaderCreatorIds
        : [],
    [currentControls.authorizedLeaderCreatorIds]
  );

  const authorizedCrossDistribuidorTransferIds = useMemo(
    () =>
      Array.isArray(currentControls.authorizedCrossDistribuidorTransferIds)
        ? currentControls.authorizedCrossDistribuidorTransferIds
        : [],
    [currentControls.authorizedCrossDistribuidorTransferIds]
  );

  // Organization root accounts: both Propietarios ('lider') and Distribuidores ('admin')
  const adminAccounts = useMemo(
    () =>
      allAccounts
        .filter((acc) => acc.role === 'lider' || acc.role === 'admin')
        .sort((a, b) => {
          if (a.role !== b.role) return a.role === 'lider' ? -1 : 1;
          return a.displayName.localeCompare(b.displayName, 'es', { sensitivity: 'base' });
        }),
    [allAccounts]
  );

  // Google Calendar Integration State (AI Manager-Exclusive)
  const [gcalStatus, setGcalStatus] = useState<GoogleCalendarStatusResponse | null>(null);
  const [loadingGcal, setLoadingGcal] = useState(false);
  const [gcalLoadError, setGcalLoadError] = useState<string | null>(null);
  const [copiedGcalEmail, setCopiedGcalEmail] = useState(false);
  const [selectedGcalAccountId, setSelectedGcalAccountId] = useState<string>('');
  const [gcalCalendarId, setGcalCalendarId] = useState<string>('');
  const [gcalEnabled, setGcalEnabled] = useState<boolean>(true);
  const [gcalReminderMinutes, setGcalReminderMinutes] = useState<string>('30');
  const [savingGcal, setSavingGcal] = useState(false);
  const [syncingGcalMode, setSyncingGcalMode] = useState<'sync' | 'test' | null>(null);

  const loadGcalStatus = useCallback(async () => {
    setLoadingGcal(true);
    setGcalLoadError(null);
    try {
      const status = await fetchAiGoogleCalendarStatus();
      setGcalStatus(status);
    } catch (err) {
      setGcalLoadError(
        err instanceof Error
          ? err.message
          : 'No se pudo consultar el estado de Google Calendar.'
      );
    } finally {
      setLoadingGcal(false);
    }
  }, []);

  useEffect(() => {
    void loadGcalStatus();
  }, [loadGcalStatus]);

  const effectiveGcalLinks = useMemo<Record<string, GoogleCalendarOrgLink>>(() => {
    return {
      ...(currentControls.googleCalendarLinks ?? {}),
      ...(gcalStatus?.links ?? {}),
    };
  }, [currentControls.googleCalendarLinks, gcalStatus?.links]);

  const activeGcalLinksCount = useMemo(() => {
    return Object.values(effectiveGcalLinks).filter(
      (link) => Boolean(link?.enabled && link?.calendarId?.trim())
    ).length;
  }, [effectiveGcalLinks]);

  // Default account pre-selection: KevinyKaren (adm-kevin-legacy or username matching kevinykaren)
  useEffect(() => {
    if (selectedGcalAccountId && adminAccounts.some((a) => a.id === selectedGcalAccountId)) {
      return;
    }
    if (adminAccounts.length === 0) return;
    const kevinDefault =
      adminAccounts.find((a) => a.id === 'adm-kevin-legacy') ||
      adminAccounts.find((a) => a.username.trim().toLowerCase() === 'kevinykaren') ||
      adminAccounts.find((a) => a.username.trim().toLowerCase().includes('kevinykaren')) ||
      adminAccounts[0];
    if (kevinDefault) {
      setSelectedGcalAccountId(kevinDefault.id);
    }
  }, [adminAccounts, selectedGcalAccountId]);

  const selectedGcalAccount = useMemo(
    () => adminAccounts.find((a) => a.id === selectedGcalAccountId) || null,
    [adminAccounts, selectedGcalAccountId]
  );

  const selectedGcalLink = useMemo(
    () => (selectedGcalAccountId ? effectiveGcalLinks[selectedGcalAccountId] || null : null),
    [effectiveGcalLinks, selectedGcalAccountId]
  );

  // Sync per-account Google Calendar form fields whenever selected account or saved link changes
  useEffect(() => {
    if (!selectedGcalAccountId) return;
    const link = effectiveGcalLinks[selectedGcalAccountId];
    if (link) {
      setGcalCalendarId(link.calendarId || '');
      setGcalEnabled(Boolean(link.enabled));
      const allowedReminders = ['15', '30', '60', '120'];
      const remStr = String(link.reminderMinutes || 30);
      setGcalReminderMinutes(allowedReminders.includes(remStr) ? remStr : '30');
    } else {
      setGcalCalendarId('');
      setGcalEnabled(true);
      setGcalReminderMinutes('30');
    }
  }, [
    selectedGcalAccountId,
    selectedGcalLink?.calendarId,
    selectedGcalLink?.enabled,
    selectedGcalLink?.reminderMinutes,
  ]);

  const handleCopyGcalServiceEmail = async (email: string) => {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(email);
      } else {
        const ta = document.createElement('textarea');
        ta.value = email;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        ta.remove();
      }
      setCopiedGcalEmail(true);
      window.setTimeout(() => setCopiedGcalEmail(false), 2000);
    } catch {
      showToast('error', 'No se pudo copiar el correo de Service Account.');
    }
  };

  const handleSaveGcalLink = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedGcalAccountId || savingGcal) return;
    const cleanCalendarId = gcalCalendarId.trim();
    if (gcalEnabled && !cleanCalendarId) {
      showToast(
        'error',
        'Ingresa el correo Gmail o ID de Google Calendar antes de activar la sincronización.'
      );
      return;
    }
    setSavingGcal(true);
    try {
      const res = await updateAccountGoogleCalendar(selectedGcalAccountId, {
        calendarId: cleanCalendarId,
        enabled: gcalEnabled,
        label: selectedGcalAccount?.displayName || undefined,
        reminderMinutes: Number(gcalReminderMinutes) || 30,
      });
      onStateUpdated(res.state);
      setGcalStatus((prev) => {
        const nextLinks = { ...(prev?.links ?? {}) };
        if (res.link?.calendarId?.trim()) {
          nextLinks[res.accountId] = res.link;
        } else {
          delete nextLinks[res.accountId];
        }
        return {
          ok: true,
          configured: res.configured,
          serviceAccountEmail: res.serviceAccountEmail,
          links: nextLinks,
        };
      });
      showToast(
        'success',
        `Vinculación de Google Calendar guardada para ${selectedGcalAccount?.displayName || 'la cuenta'}.`
      );
    } catch (err) {
      showToast(
        'error',
        err instanceof Error
          ? err.message
          : 'No se pudo guardar la vinculación de Google Calendar.'
      );
    } finally {
      setSavingGcal(false);
    }
  };

  const handleSyncGcal = async (sendTestEvent: boolean) => {
    if (!selectedGcalAccountId || syncingGcalMode) return;
    setSyncingGcalMode(sendTestEvent ? 'test' : 'sync');
    try {
      const res = await syncAccountGoogleCalendar(
        selectedGcalAccountId,
        sendTestEvent ? { sendTestEvent: true } : undefined
      );
      if (res.state) {
        onStateUpdated(res.state);
      }
      setGcalStatus((prev) => ({
        ok: true,
        configured: res.configured,
        serviceAccountEmail: res.serviceAccountEmail,
        links: {
          ...(prev?.links ?? {}),
          ...(res.link ? { [selectedGcalAccountId]: res.link } : {}),
        },
      }));
      if (!res.ok) {
        showToast(
          'error',
          res.error ||
            res.lastError ||
            'No se pudo completar la sincronización con Google Calendar.'
        );
      } else if (sendTestEvent) {
        showToast(
          'success',
          `Cita de prueba enviada al Google Calendar de ${selectedGcalAccount?.displayName || 'la cuenta'}. Revisa tu celular.`
        );
      } else {
        const synced = res.syncedCount ?? 0;
        const failed = res.failedCount ?? 0;
        showToast(
          failed > 0 && synced === 0 ? 'error' : 'success',
          failed > 0
            ? `Sincronización completada: ${synced} citas sincronizadas, ${failed} con error${res.lastError ? ` (${res.lastError})` : ''}.`
            : `Sincronización exitosa: ${synced} ${synced === 1 ? 'cita sincronizada' : 'citas sincronizadas'} en Google Calendar.`
        );
      }
    } catch (err) {
      showToast(
        'error',
        err instanceof Error
          ? err.message
          : 'No se pudo sincronizar con Google Calendar.'
      );
    } finally {
      setSyncingGcalMode(null);
    }
  };

  const leaderMetaById = useMemo(() => {
    const map = new Map<string, { name: string; role: 'lider' | 'admin' }>();
    for (const acc of adminAccounts) {
      map.set(acc.id, {
        name: acc.displayName || acc.username,
        role: acc.role === 'lider' ? 'lider' : 'admin',
      });
    }
    return map;
  }, [adminAccounts]);

  const leaderNameById = useMemo(() => {
    const map = new Map<string, string>();
    for (const [id, meta] of leaderMetaById.entries()) {
      map.set(id, meta.name);
    }
    return map;
  }, [leaderMetaById]);

  const resolveAccountLeaderName = useCallback(
    (
      acc: UserAccount
    ): { label: string; leaderRole: 'lider' | 'admin'; isGlobal: boolean; isUnassigned: boolean } => {
      const meta = acc.leaderAccountId ? leaderMetaById.get(acc.leaderAccountId) : undefined;
      if (acc.leaderName?.trim()) {
        return {
          label: acc.leaderName.trim(),
          leaderRole: meta?.role ?? 'admin',
          isGlobal: false,
          isUnassigned: false,
        };
      }
      if (meta) {
        return { label: meta.name, leaderRole: meta.role, isGlobal: false, isUnassigned: false };
      }
      if (acc.role === 'telemarketing') {
        return { label: 'Global (Todos)', leaderRole: 'admin', isGlobal: true, isUnassigned: false };
      }
      return { label: 'Sin asignar', leaderRole: 'admin', isGlobal: false, isUnassigned: true };
    },
    [leaderMetaById]
  );

  const leaderHierarchyStats = useMemo(() => {
    const stats = new Map<
      string,
      { vendedores: number; telemarketing: number; embajadores: number; prospectos: number }
    >();
    const vendedorLeaderMap = new Map<string, string>();
    const referrerLeaderMap = new Map<string, string>();

    for (const leader of adminAccounts) {
      stats.set(leader.id, { vendedores: 0, telemarketing: 0, embajadores: 0, prospectos: 0 });
    }

    for (const acc of allAccounts) {
      if (!acc.leaderAccountId || !stats.has(acc.leaderAccountId)) continue;
      const bucket = stats.get(acc.leaderAccountId)!;
      if (acc.role === 'vendedor') {
        bucket.vendedores += 1;
        vendedorLeaderMap.set(acc.id, acc.leaderAccountId);
      } else if (acc.role === 'telemarketing') {
        bucket.telemarketing += 1;
      }
    }

    for (const ref of appState.referrers ?? []) {
      const resolvedLeader =
        (ref.leaderAccountId && stats.has(ref.leaderAccountId) ? ref.leaderAccountId : null) ||
        (ref.ownerVendedorAccountId ? vendedorLeaderMap.get(ref.ownerVendedorAccountId) || null : null) ||
        (ref.accountId ? vendedorLeaderMap.get(ref.accountId) || null : null);
      if (resolvedLeader && stats.has(resolvedLeader)) {
        referrerLeaderMap.set(ref.id, resolvedLeader);
        if (ref.partnerType === 'embajador') {
          stats.get(resolvedLeader)!.embajadores += 1;
        }
      }
    }

    for (const lead of appState.leads) {
      const resolvedLeader =
        (lead.leaderAccountId && stats.has(lead.leaderAccountId) ? lead.leaderAccountId : null) ||
        (lead.ownerVendedorAccountId
          ? vendedorLeaderMap.get(lead.ownerVendedorAccountId) || null
          : null) ||
        (lead.referrerId ? referrerLeaderMap.get(lead.referrerId) || null : null);
      if (resolvedLeader && stats.has(resolvedLeader)) {
        stats.get(resolvedLeader)!.prospectos += 1;
      }
    }

    return stats;
  }, [adminAccounts, allAccounts, appState.referrers, appState.leads]);

  const filteredAdmins = useMemo(() => {
    if (roleFilter !== 'all' && roleFilter !== 'lider' && roleFilter !== 'admin') return [];
    const roleMatched =
      roleFilter === 'lider'
        ? adminAccounts.filter((acc) => acc.role === 'lider')
        : roleFilter === 'admin'
          ? adminAccounts.filter((acc) => acc.role === 'admin')
          : adminAccounts;
    const q = accountSearch.trim().toLowerCase();
    if (!q) return roleMatched;
    return roleMatched.filter(
      (acc) =>
        acc.displayName.toLowerCase().includes(q) ||
        acc.username.toLowerCase().includes(q) ||
        acc.tag.toLowerCase().includes(q)
    );
  }, [adminAccounts, accountSearch, roleFilter]);

  const filteredNonAdmins = useMemo(() => {
    const q = accountSearch.trim().toLowerCase();
    return allAccounts.filter((acc) => {
      if (acc.role === 'lider' || acc.role === 'admin' || acc.role === 'ai_manager') return false;
      if (roleFilter !== 'all' && acc.role !== roleFilter) return false;
      if (!q) return true;
      return (
        acc.displayName.toLowerCase().includes(q) ||
        acc.username.toLowerCase().includes(q) ||
        acc.tag.toLowerCase().includes(q)
      );
    });
  }, [allAccounts, accountSearch, roleFilter]);

  const totalNonAdminPages = Math.max(1, Math.ceil(filteredNonAdmins.length / NON_ADMIN_PAGE_SIZE));
  const pagedNonAdmins = useMemo(() => {
    const safePage = Math.min(otherAccountsPage, totalNonAdminPages);
    const start = (safePage - 1) * NON_ADMIN_PAGE_SIZE;
    return filteredNonAdmins.slice(start, start + NON_ADMIN_PAGE_SIZE);
  }, [filteredNonAdmins, otherAccountsPage, totalNonAdminPages]);

  const roleCounts = useMemo(() => {
    let liders = 0;
    let admins = 0;
    let vendedores = 0;
    let telemarketing = 0;
    let aiManagers = 0;
    for (const acc of allAccounts) {
      if (acc.role === 'lider') liders += 1;
      else if (acc.role === 'admin') admins += 1;
      else if (acc.role === 'vendedor') vendedores += 1;
      else if (acc.role === 'telemarketing') telemarketing += 1;
      else if (acc.role === 'ai_manager') aiManagers += 1;
    }
    return { liders, admins, vendedores, telemarketing, aiManagers };
  }, [allAccounts]);

  const vendedorAccounts = useMemo(() => {
    return allAccounts
      .filter((acc) => acc.role === 'vendedor')
      .sort((a, b) => a.displayName.localeCompare(b.displayName, 'es', { sensitivity: 'base' }));
  }, [allAccounts]);

  const embajadorRows = useMemo(() => {
    const referrersList = appState.referrers ?? [];
    return referrersList
      .filter((r) => r.partnerType === 'embajador')
      .map((emb) =>
        computeEmbajadorMetrics(
          emb,
          appState.leads,
          appState.qrHistory ?? [],
          appState.visitLog ?? [],
          false,
          allAccounts,
          referrersList,
          appState.settings.defaultTicketAmount
        )
      )
      .sort((a, b) =>
        a.embajador.name.localeCompare(b.embajador.name, 'es', { sensitivity: 'base' })
      );
  }, [
    appState.referrers,
    appState.leads,
    appState.qrHistory,
    appState.visitLog,
    appState.settings.defaultTicketAmount,
    allAccounts,
  ]);

  const embajadorOwnerCounts = useMemo(() => {
    let direct = 0;
    const byVendedorId = new Map<string, number>();
    for (const row of embajadorRows) {
      if (row.owner.isDirect || !row.owner.accountId) {
        direct += 1;
      } else {
        byVendedorId.set(row.owner.accountId, (byVendedorId.get(row.owner.accountId) ?? 0) + 1);
      }
    }
    return { direct, byVendedorId };
  }, [embajadorRows]);

  const filteredEmbajadorRows = useMemo(() => {
    const q = embajadorSearch.trim().toLowerCase();
    return embajadorRows.filter((row) => {
      if (embajadorOwnerFilter === '__direct__') {
        if (!row.owner.isDirect && row.owner.accountId) return false;
      } else if (embajadorOwnerFilter !== 'all') {
        if (row.owner.accountId !== embajadorOwnerFilter) return false;
      }
      if (!q) return true;
      return (
        row.embajador.name.toLowerCase().includes(q) ||
        row.embajador.code.toLowerCase().includes(q) ||
        row.owner.name.toLowerCase().includes(q) ||
        (row.owner.tag || '').toLowerCase().includes(q)
      );
    });
  }, [embajadorRows, embajadorSearch, embajadorOwnerFilter]);

  const totalEmbajadorPages = Math.max(
    1,
    Math.ceil(filteredEmbajadorRows.length / EMBAJADORES_PAGE_SIZE)
  );
  const safeEmbajadoresPage = Math.min(embajadoresPage, totalEmbajadorPages);
  const pagedEmbajadorRows = useMemo(() => {
    const start = (safeEmbajadoresPage - 1) * EMBAJADORES_PAGE_SIZE;
    return filteredEmbajadorRows.slice(start, start + EMBAJADORES_PAGE_SIZE);
  }, [filteredEmbajadorRows, safeEmbajadoresPage]);

  const handleReassignEmbajador = async (
    embajadorId: string,
    targetVendedorAccountId: string | null,
    targetLeaderAccountId?: string | null
  ) => {
    if (transferringId) return;
    setTransferringId(embajadorId);
    try {
      const res = await aiManagerReassignEmbajador(
        embajadorId,
        targetVendedorAccountId,
        targetLeaderAccountId
      );
      onStateUpdated(res.state);
      setSelectedTargets((prev) => {
        if (!(embajadorId in prev)) return prev;
        const next = { ...prev };
        delete next[embajadorId];
        return next;
      });
      setSelectedEmbajadorLeaders((prev) => {
        if (!(embajadorId in prev)) return prev;
        const next = { ...prev };
        delete next[embajadorId];
        return next;
      });
      const finalMsg =
        res.message ||
        `Embajador ${res.referrer?.name || ''} transferido a ${res.newOwnerName} (${res.movedLeadsCount} prospectos y ${res.movedQrsCount} QRs traspasados).`;
      setTransferBanner({
        message: finalMsg,
        movedLeadsCount: res.movedLeadsCount,
        movedQrsCount: res.movedQrsCount,
        previousOwnerName: res.previousOwnerName,
        newOwnerName: res.newOwnerName,
      });
      showToast('success', finalMsg);
      void loadHealth();
    } catch (err) {
      showToast(
        'error',
        err instanceof Error ? err.message : 'No se pudo transferir el Embajador.'
      );
    } finally {
      setTransferringId(null);
    }
  };

  // Handlers: Public Controls
  const handleToggleControl = async (key: ControlToggleItem['key']) => {
    if (savingControlKey) return;
    const nextValue = !currentControls[key];
    setSavingControlKey(key);
    try {
      const res = await updateProcessControlsRemote({ [key]: nextValue });
      if (key === 'clientGuardEnabled') {
        setClientGuardEnabled(nextValue);
      }
      onStateUpdated(res.state);
      const item = PUBLIC_CONTROL_ITEMS.find((c) => c.key === key);
      showToast(
        'success',
        `${item?.label || key}: ${nextValue ? item?.activeText || 'Activado' : item?.pausedText || 'Pausado'}.`
      );
    } catch (err) {
      showToast(
        'error',
        err instanceof Error ? err.message : 'No se pudo actualizar el control público.'
      );
    } finally {
      setSavingControlKey(null);
    }
  };

  const handleSavePauseCopy = async (e: React.FormEvent) => {
    e.preventDefault();
    if (savingPauseCopy) return;
    setSavingPauseCopy(true);
    try {
      const updates: Partial<ProcessControls> = {
        publicFormDisabledTitle: pauseTitle.trim() || DEFAULT_PROCESS_CONTROLS.publicFormDisabledTitle,
        publicFormDisabledMessage:
          pauseMessage.trim() || DEFAULT_PROCESS_CONTROLS.publicFormDisabledMessage,
      };
      if (onUpdateProcessControls) {
        await onUpdateProcessControls(updates);
      } else {
        const res = await updateProcessControlsRemote(updates);
        onStateUpdated(res.state);
      }
      showToast('success', 'Mensaje de pausa pública guardado en vivo.');
    } catch (err) {
      showToast(
        'error',
        err instanceof Error ? err.message : 'No se pudo guardar el mensaje de pausa.'
      );
    } finally {
      setSavingPauseCopy(false);
    }
  };

  const handleSaveBrandSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (savingBrandSettings) return;
    const parsedTicket = Number(brandTicketAmount);
    const updates: Partial<AppSettings> = {
      advisorName: brandAdvisorName.trim() || appState.settings.advisorName,
      hostTitle: brandHostTitle.trim() || appState.settings.hostTitle,
      brandSubtitle: brandSubtitleInput.trim() || appState.settings.brandSubtitle,
      defaultTicketAmount:
        Number.isFinite(parsedTicket) && parsedTicket >= 0
          ? parsedTicket
          : appState.settings.defaultTicketAmount,
    };

    setSavingBrandSettings(true);
    setSavedBrandSettings(false);
    try {
      if (onSaveSettings) {
        await onSaveSettings(updates, '');
      } else {
        const nextState = await updateSettings(updates, '');
        onStateUpdated(nextState);
      }
      setSavedBrandSettings(true);
      showToast('success', 'Personalización de marca, títulos y ticket guardada al instante.');
      window.setTimeout(() => setSavedBrandSettings(false), 2600);
    } catch (err) {
      showToast(
        'error',
        err instanceof Error ? err.message : 'No se pudo guardar la personalización general.'
      );
    } finally {
      setSavingBrandSettings(false);
    }
  };

  const updateDraftFromHsv = useCallback((nextH: number, nextS: number, nextV: number) => {
    const clampedH = ((nextH % 360) + 360) % 360;
    const clampedS = Math.max(0, Math.min(100, nextS));
    const clampedV = Math.max(0, Math.min(100, nextV));
    const nextHex = hsvToHex(clampedH, clampedS, clampedV);
    setPickerHsv({ h: clampedH, s: clampedS, v: clampedV });
    setHexInputText(nextHex);
    setDraftRoleAccent(nextHex);
  }, []);

  const updateDraftFromHex = useCallback((rawHex: string) => {
    const clean = rawHex.trim().toUpperCase();
    setHexInputText(clean);
    if (isValidHexColor(clean)) {
      setPickerHsv(hexToHsv(clean));
      setDraftRoleAccent(clean);
    }
  }, []);

  const handlePadPointer = useCallback(
    (clientX: number, clientY: number) => {
      const el = colorPadRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const xRatio = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
      const yRatio = Math.max(0, Math.min(1, (clientY - rect.top) / rect.height));
      updateDraftFromHsv(pickerHsv.h, xRatio * 100, (1 - yRatio) * 100);
    },
    [pickerHsv.h, updateDraftFromHsv]
  );

  const handleHuePointer = useCallback(
    (clientX: number) => {
      const el = hueBarRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      if (rect.width <= 0) return;
      const xRatio = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
      updateDraftFromHsv(xRatio * 360, pickerHsv.s, pickerHsv.v);
    },
    [pickerHsv.s, pickerHsv.v, updateDraftFromHsv]
  );

  const handleApplyRoleAccentColor = async (targetRole: UserRole, nextValue: string | null) => {
    if (savingAccentColor) return;
    const normalized =
      nextValue === null
        ? null
        : isRainbowAccent(nextValue)
          ? AI_MANAGER_RAINBOW_VALUE
          : isValidHexColor(nextValue)
            ? nextValue.trim().toUpperCase()
            : undefined;
    if (normalized === undefined) {
      showToast('error', 'Selecciona un color hexadecimal válido (#RRGGBB) o el modo Rainbow.');
      return;
    }
    const roleLabel = ROLE_THEMES[targetRole]?.label || targetRole;
    setSavingAccentColor(true);
    try {
      const nextRoleAccentColors = {
        ...(currentControls.roleAccentColors ?? {}),
        [targetRole]: normalized,
      };
      const updates: Partial<ProcessControls> = {
        roleAccentColors: nextRoleAccentColors,
        ...(targetRole === 'ai_manager' ? { aiManagerAccentColor: normalized } : {}),
      };
      if (onUpdateProcessControls) {
        await onUpdateProcessControls(updates);
      } else {
        const res = await updateProcessControlsRemote(updates);
        onStateUpdated(res.state);
      }
      setDraftRoleAccent(normalized);
      if (normalized && isValidHexColor(normalized)) {
        setHexInputText(normalized);
        setPickerHsv(hexToHsv(normalized));
      } else if (normalized === null) {
        const fallbackHex =
          COLOR_EDITOR_ROLES.find((r) => r.role === targetRole)?.defaultHex ??
          DEFAULT_AI_MANAGER_ACCENT_HEX;
        setHexInputText(fallbackHex);
        setPickerHsv(hexToHsv(fallbackHex));
      }
      showToast(
        'success',
        normalized === AI_MANAGER_RAINBOW_VALUE
          ? `Modo Rainbow · Espectro Vivo aplicado a ${roleLabel}.`
          : normalized
            ? `Color de ${roleLabel} actualizado a ${normalized}.`
            : `Color de ${roleLabel} restablecido a su paleta original.`
      );
    } catch (err) {
      showToast(
        'error',
        err instanceof Error ? err.message : `No se pudo actualizar el color de ${roleLabel}.`
      );
    } finally {
      setSavingAccentColor(false);
    }
  };

  const clearRevealedPassword = useCallback((accountId: string) => {
    setRevealedPasswords((prev) => {
      if (!(accountId in prev)) return prev;
      const next = { ...prev };
      delete next[accountId];
      return next;
    });
    setCopiedPasswordId((prev) => (prev === accountId ? null : prev));
  }, []);

  const handleToggleRevealPassword = async (acc: UserAccount) => {
    if (acc.id in revealedPasswords) {
      clearRevealedPassword(acc.id);
      return;
    }
    if (revealingPasswordId === acc.id) return;
    setRevealingPasswordId(acc.id);
    try {
      const res = await aiManagerRevealAccountPassword(acc.id);
      setRevealedPasswords((prev) => ({
        ...prev,
        [acc.id]: {
          password: res.password ?? null,
          captured: Boolean(res.captured && res.password),
        },
      }));
    } catch (err) {
      showToast(
        'error',
        err instanceof Error ? err.message : 'No se pudo consultar la clave de la cuenta.'
      );
    } finally {
      setRevealingPasswordId((prev) => (prev === acc.id ? null : prev));
    }
  };

  const handleCopyRevealedPassword = async (accountId: string, password: string) => {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(password);
      } else {
        const ta = document.createElement('textarea');
        ta.value = password;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        ta.remove();
      }
      setCopiedPasswordId(accountId);
      window.setTimeout(() => {
        setCopiedPasswordId((prev) => (prev === accountId ? null : prev));
      }, 1800);
    } catch {
      showToast('error', 'No se pudo copiar la contraseña al portapapeles.');
    }
  };

  const renderRevealedPasswordRow = (accountId: string) => {
    const revealed = revealedPasswords[accountId];
    if (!revealed) return null;

    const isCopied = copiedPasswordId === accountId;

    return (
      <div
        className={`flex flex-wrap items-center justify-between gap-2 rounded-xl border px-2.5 py-2 text-xs ${
          revealed.captured && revealed.password
            ? 'border-[#C8962E]/35 bg-[#C8962E]/10'
            : 'border-slate-400/25 bg-black/[0.04]'
        }`}
      >
        {revealed.captured && revealed.password ? (
          <>
            <div className="flex items-center gap-2 min-w-0 flex-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#8A5610] shrink-0">
                Clave:
              </span>
              <code className="rounded-lg border border-[#C8962E]/30 bg-white/80 px-2 py-0.5 font-mono text-xs font-bold text-[#22150E] select-all break-all">
                {revealed.password}
              </code>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => void handleCopyRevealedPassword(accountId, revealed.password!)}
                className="inline-flex min-h-[30px] items-center gap-1 rounded-lg border border-emerald-500/35 bg-emerald-500/12 px-2 py-1 text-[11px] font-bold text-emerald-700 hover:bg-emerald-500/20 transition-colors cursor-pointer"
              >
                {isCopied ? <Check className="h-3 w-3 shrink-0" /> : <Copy className="h-3 w-3 shrink-0" />}
                <span>{isCopied ? 'Copiado' : 'Copiar'}</span>
              </button>
              <button
                type="button"
                onClick={() => clearRevealedPassword(accountId)}
                className="inline-flex min-h-[30px] items-center gap-1 rounded-lg border border-[#C8962E]/30 bg-white/70 px-2 py-1 text-[11px] font-bold text-[#6B5447] hover:bg-white transition-colors cursor-pointer"
              >
                <EyeOff className="h-3 w-3 shrink-0" />
                <span>Ocultar</span>
              </button>
            </div>
          </>
        ) : (
          <>
            <span className="text-[11px] italic text-[#6B5447] leading-snug">
              Disponible al próximo inicio de sesión o al cambiar contraseña
            </span>
            <button
              type="button"
              onClick={() => clearRevealedPassword(accountId)}
              className="inline-flex min-h-[28px] items-center gap-1 rounded-lg border border-slate-400/30 bg-white/60 px-2 py-0.5 text-[10.5px] font-bold text-[#6B5447] hover:bg-white transition-colors cursor-pointer shrink-0"
            >
              <EyeOff className="h-3 w-3 shrink-0" />
              <span>Ocultar</span>
            </button>
          </>
        )}
      </div>
    );
  };

  // Handlers: Admins & Accounts
  const openEditCredentialsModal = (acc: UserAccount) => {
    setEditingAccount(acc);
    setEditUsername(acc.username);
    setEditDisplayName(acc.displayName);
    setEditNewPassword('');
    setEditNewPin('');
    setEditClearPin(false);
    setShowEditPassword(false);
  };

  const handleSaveEditedCredentials = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingAccount || savingEditCreds) return;

    const payload: {
      username?: string;
      displayName?: string;
      newPassword?: string;
      newPin?: string | null;
    } = {};

    const cleanUser = editUsername.trim();
    const cleanName = editDisplayName.trim();
    const cleanPass = editNewPassword.trim();
    const cleanPin = editNewPin.trim();

    if (cleanUser && cleanUser !== editingAccount.username) {
      payload.username = cleanUser;
    }
    if (cleanName && cleanName !== editingAccount.displayName) {
      payload.displayName = cleanName;
    }
    if (cleanPass) {
      if (cleanPass.length < 8) {
        showToast('error', 'La nueva contraseña debe tener al menos 8 caracteres.');
        return;
      }
      payload.newPassword = cleanPass;
    }
    if (editClearPin) {
      payload.newPin = null;
    } else if (cleanPin) {
      if (!/^\d{4,8}$/.test(cleanPin)) {
        showToast('error', 'El PIN 2FA debe contener entre 4 y 8 dígitos numéricos.');
        return;
      }
      payload.newPin = cleanPin;
    }

    if (Object.keys(payload).length === 0) {
      showToast('error', 'Realiza al menos un cambio antes de guardar.');
      return;
    }

    setSavingEditCreds(true);
    try {
      const res = await aiManagerUpdateAccountCredentials(editingAccount.id, payload);
      clearRevealedPassword(editingAccount.id);
      onStateUpdated(res.state);
      showToast('success', res.message || `Credenciales actualizadas para ${editingAccount.displayName}.`);
      setEditingAccount(null);
      void loadHealth();
    } catch (err) {
      showToast(
        'error',
        err instanceof Error ? err.message : 'No se pudieron actualizar las credenciales.'
      );
    } finally {
      setSavingEditCreds(false);
    }
  };

  const handleRevokeSession = async (acc: UserAccount) => {
    if (busyAccountId) return;
    setBusyAccountId(acc.id);
    try {
      const res = await aiManagerRevokeSessions(acc.id);
      onStateUpdated(res.state);
      showToast('success', res.message || `Sesiones expulsadas para ${acc.displayName}.`);
    } catch (err) {
      showToast(
        'error',
        err instanceof Error ? err.message : 'No se pudo expulsar la sesión de la cuenta.'
      );
    } finally {
      setBusyAccountId(null);
    }
  };

  const handleToggleAccountActive = async (acc: UserAccount) => {
    if (busyAccountId) return;
    setBusyAccountId(acc.id);
    try {
      const nextActive = !acc.active;
      const res = await aiManagerUpdateAccountCredentials(acc.id, { active: nextActive });
      onStateUpdated(res.state);
      showToast(
        'success',
        `${acc.displayName} ${nextActive ? 'activado' : 'desactivado'} correctamente.`
      );
    } catch (err) {
      showToast(
        'error',
        err instanceof Error ? err.message : 'No se pudo cambiar el estado de la cuenta.'
      );
    } finally {
      setBusyAccountId(null);
    }
  };

  const handleConfirmReassignAccountLeader = async () => {
    if (!confirmLeaderReassign || reassigningLeaderId) return;
    const { account, targetLeaderId, targetLeaderName } = confirmLeaderReassign;
    setReassigningLeaderId(account.id);
    try {
      const res = await aiManagerReassignAccountLeader(account.id, targetLeaderId, true);
      onStateUpdated(res.state);
      setSelectedLeaderTargets((prev) => {
        if (!(account.id in prev)) return prev;
        const next = { ...prev };
        delete next[account.id];
        return next;
      });
      setConfirmLeaderReassign(null);
      const cascadeSummary =
        account.role === 'vendedor'
          ? ` (${res.movedReferrersCount} embajadores, ${res.movedLeadsCount} prospectos y ${res.movedQrsCount} QRs actualizados)`
          : '';
      showToast(
        'success',
        res.message ||
          `${account.displayName} reasignado a ${targetLeaderName}${cascadeSummary}.`
      );
      void loadHealth();
    } catch (err) {
      showToast(
        'error',
        err instanceof Error ? err.message : 'No se pudo reasignar el Distribuidor de esta cuenta.'
      );
    } finally {
      setReassigningLeaderId(null);
    }
  };

  const handleToggleLeaderCreationAuth = async (acc: UserAccount) => {
    if (acc.role !== 'lider' || togglingLeaderAuthId) return;
    const currentlyAuthorized = Boolean(
      acc.canCreateLeaders || authorizedLeaderCreatorIds.includes(acc.id)
    );
    const nextAuthorized = !currentlyAuthorized;
    setTogglingLeaderAuthId(acc.id);
    try {
      const res = await setLeaderCreationAuth(acc.id, nextAuthorized);
      onStateUpdated(res.state);
      showToast(
        'success',
        nextAuthorized
          ? `${acc.displayName} autorizado para crear Distribuidores y editar sus contraseñas.`
          : `Permiso de crear Distribuidores y editar sus contraseñas deshabilitado para ${acc.displayName}.`
      );
    } catch (err) {
      showToast(
        'error',
        err instanceof Error
          ? err.message
          : 'No se pudo actualizar la autorización para crear Distribuidores.'
      );
    } finally {
      setTogglingLeaderAuthId(null);
    }
  };

  const handleToggleCrossDistribuidorTransferAuth = async (acc: UserAccount) => {
    if (acc.role !== 'lider' || togglingCrossTransferId) return;
    const currentlyAuthorized = Boolean(
      acc.canTransferBetweenDistribuidores ||
        authorizedCrossDistribuidorTransferIds.includes(acc.id)
    );
    const nextAuthorized = !currentlyAuthorized;
    setTogglingCrossTransferId(acc.id);
    try {
      const res = await setCrossDistribuidorTransferAuth(acc.id, nextAuthorized);
      onStateUpdated(res.state);
      showToast(
        'success',
        nextAuthorized
          ? `${acc.displayName} autorizado para pasar leads entre Distribuidores.`
          : `Traspaso de leads entre Distribuidores bloqueado para ${acc.displayName}.`
      );
    } catch (err) {
      showToast(
        'error',
        err instanceof Error
          ? err.message
          : 'No se pudo actualizar la autorización para traspasar leads entre Distribuidores.'
      );
    } finally {
      setTogglingCrossTransferId(null);
    }
  };

  const handleToggleRapidLeadBypass = async (acc: UserAccount) => {
    if (acc.role !== 'vendedor' || togglingRapidLeadBypassId) return;
    const currentlyEnabled = Boolean(acc.rapidLeadAlertBypass);
    const nextEnabled = !currentlyEnabled;
    setTogglingRapidLeadBypassId(acc.id);
    try {
      const res = await setVendedorRapidLeadBypass(acc.id, nextEnabled);
      onStateUpdated(res.state);
      showToast(
        'success',
        nextEnabled
          ? `Bypass de alertas rápidas activado para ${acc.displayName} (solo visible para AI Manager).`
          : `Bypass de alertas rápidas desactivado para ${acc.displayName} (vuelve a notificar al Propietario).`
      );
    } catch (err) {
      showToast(
        'error',
        err instanceof Error
          ? err.message
          : 'No se pudo actualizar el bypass de alertas rápidas.'
      );
    } finally {
      setTogglingRapidLeadBypassId(null);
    }
  };

  const handleConfirmRoleChange = async () => {
    if (!confirmRoleChange || promotingAccountId) return;
    const { account: target, targetRole } = confirmRoleChange;
    setPromotingAccountId(target.id);
    try {
      const res = await aiManagerUpdateAccountRole(target.id, targetRole);
      onStateUpdated(res.state);
      setConfirmRoleChange(null);
      showToast(
        'success',
        res.message ||
          (targetRole === 'lider'
            ? `${target.displayName} promovido de Distribuidor a Propietario.`
            : `${target.displayName} bajado de Propietario a Distribuidor.`)
      );
      void loadHealth();
    } catch (err) {
      showToast(
        'error',
        err instanceof Error ? err.message : 'No se pudo cambiar el rango de la cuenta.'
      );
    } finally {
      setPromotingAccountId(null);
    }
  };

  const handleCreateAdminSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (creatingAdmin) return;
    const username = newAdminUsername.trim();
    const displayName = newAdminDisplayName.trim();
    const rolePrefix = newAdminRole === 'lider' ? 'LIDER' : 'DIST';
    const roleTitle = newAdminRole === 'lider' ? 'Propietario' : 'Distribuidor';
    const tag = newAdminTag.trim().toUpperCase() || `${rolePrefix}-${username.toUpperCase().slice(0, 8)}`;
    const password = newAdminPassword;
    const pin = newAdminPin.trim();

    if (!username || !displayName) {
      showToast('error', `Ingresa el usuario y nombre visible del ${roleTitle}.`);
      return;
    }
    if (password.length < 8) {
      showToast('error', `La contraseña del ${roleTitle} debe tener al menos 8 caracteres.`);
      return;
    }
    if (!/^\d{4,8}$/.test(pin)) {
      showToast('error', 'El PIN 2FA es obligatorio y debe contener entre 4 y 8 dígitos numéricos.');
      return;
    }

    setCreatingAdmin(true);
    try {
      const res = await createAccount({
        masterPassword: '',
        username,
        displayName,
        role: newAdminRole,
        tag,
        password,
        confirmPassword: password,
        ...(pin ? { pin } : {}),
      });
      let latestState = res.state;
      // Ensure PIN is applied cleanly if provided and account still reports !hasPin
      if (pin && res.account?.id && !res.account.hasPin) {
        const pinRes = await aiManagerUpdateAccountCredentials(res.account.id, { newPin: pin });
        latestState = pinRes.state;
      }
      onStateUpdated(latestState);
      setCreateAdminOpen(false);
      setNewAdminUsername('');
      setNewAdminDisplayName('');
      setNewAdminTag('');
      setNewAdminPassword('');
      setNewAdminPin('');
      showToast('success', `${roleTitle} "${displayName}" creado sin contraseña maestra.`);
      void loadHealth();
    } catch (err) {
      showToast(
        'error',
        err instanceof Error ? err.message : `No se pudo crear la cuenta de ${roleTitle}.`
      );
    } finally {
      setCreatingAdmin(false);
    }
  };

  // Handlers: Maintenance
  const handleDownloadBackup = async () => {
    if (downloadingBackup) return;
    setDownloadingBackup(true);
    try {
      const snapshot = await downloadSystemBackup();
      const blob = new Blob([JSON.stringify(snapshot, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 16);
      const link = document.createElement('a');
      link.href = url;
      link.download = `ciprian-backup-${stamp}.json`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
      showToast('success', 'Backup JSON descargado correctamente (sin hashes ni secretos).');
    } catch (err) {
      showToast(
        'error',
        err instanceof Error ? err.message : 'No se pudo descargar el respaldo JSON.'
      );
    } finally {
      setDownloadingBackup(false);
    }
  };

  const handlePurgeAlerts = async (scope: 'resolved' | 'all') => {
    if (purgingAlerts) return;
    if (scope === 'all' && !confirmPurgeAllAlerts) {
      setConfirmPurgeAllAlerts(true);
      return;
    }
    setPurgingAlerts(scope);
    setConfirmPurgeAllAlerts(false);
    try {
      const res = await aiManagerPurgeAlerts(scope);
      onStateUpdated(res.state);
      showToast(
        'success',
        scope === 'all'
          ? `Se purgaron todas las alertas (${res.removed} eliminadas).`
          : `Alertas resueltas purgadas (${res.removed} eliminadas).`
      );
      void loadHealth();
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'No se pudieron purgar las alertas.');
    } finally {
      setPurgingAlerts(null);
    }
  };

  const handleClearActivity = async () => {
    if (clearingActivity) return;
    if (!confirmClearActivity) {
      setConfirmClearActivity(true);
      return;
    }
    setClearingActivity(true);
    setConfirmClearActivity(false);
    try {
      const res = await aiManagerClearActivity();
      onStateUpdated(res.state);
      showToast('success', `Registro de actividad limpiado (${res.removed} entradas eliminadas).`);
      void loadHealth();
    } catch (err) {
      showToast(
        'error',
        err instanceof Error ? err.message : 'No se pudo limpiar el registro de actividad.'
      );
    } finally {
      setClearingActivity(false);
    }
  };

  // Handlers: Mi Cuenta AI
  const handleSaveSelfAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    if (savingSelf) return;

    const targetId =
      currentUser?.userId ||
      allAccounts.find((a) => a.role === 'ai_manager')?.id ||
      'ai-manager-juan';

    const payload: {
      displayName?: string;
      username?: string;
      newPassword?: string;
    } = {};

    const cleanName = selfDisplayName.trim();
    const cleanUser = selfUsername.trim();
    const cleanPass = selfNewPassword;

    if (cleanName && cleanName !== (currentUser?.displayName || '')) {
      payload.displayName = cleanName;
    }
    if (cleanUser && cleanUser !== (currentUser?.username || '')) {
      payload.username = cleanUser;
    }
    if (cleanPass) {
      if (cleanPass.length < 8) {
        showToast('error', 'La nueva contraseña AI Manager debe tener al menos 8 caracteres.');
        return;
      }
      if (selfConfirmPassword && cleanPass !== selfConfirmPassword) {
        showToast('error', 'La confirmación de contraseña no coincide.');
        return;
      }
      payload.newPassword = cleanPass;
    }

    if (Object.keys(payload).length === 0) {
      showToast('error', 'Modifica al menos un campo para actualizar tu cuenta AI.');
      return;
    }

    setSavingSelf(true);
    try {
      const res = await aiManagerUpdateAccountCredentials(targetId, payload);
      clearRevealedPassword(targetId);
      onStateUpdated(res.state);
      if (res.sessionToken) {
        onSessionTokenUpdated?.(res.sessionToken, res.account?.username || cleanUser);
      }
      setSelfNewPassword('');
      setSelfConfirmPassword('');
      showToast('success', res.message || 'Cuenta AI Manager actualizada correctamente.');
    } catch (err) {
      showToast(
        'error',
        err instanceof Error ? err.message : 'No se pudo actualizar tu cuenta AI Manager.'
      );
    } finally {
      setSavingSelf(false);
    }
  };

  const healthCounts = health?.counts;
  const kpiCards = [
    { label: 'Propietarios', value: healthCounts?.liders ?? roleCounts.liders },
    { label: 'Distribuidores', value: healthCounts?.admins ?? roleCounts.admins },
    { label: 'Vendedores', value: healthCounts?.vendedores ?? roleCounts.vendedores },
    { label: 'Telemarketing', value: healthCounts?.telemarketing ?? roleCounts.telemarketing },
    {
      label: 'Embajadores',
      value:
        healthCounts?.embajadores ??
        (appState.referrers ?? []).filter((r) => r.partnerType === 'embajador').length,
    },
    { label: 'Prospectos', value: healthCounts?.leads ?? appState.leads.length },
    { label: 'QRs', value: healthCounts?.qrCodes ?? (appState.qrHistory ?? []).length },
    { label: 'Visitas', value: healthCounts?.visits ?? (appState.visitLog ?? []).length },
    {
      label: 'Alertas Abiertas',
      value:
        healthCounts?.openAlerts ??
        (appState.securityAlerts ?? []).filter((a) => a.status === 'open').length,
    },
    { label: 'Registro', value: healthCounts?.activityLogs ?? (appState.activityLogs ?? []).length },
    {
      label: 'Regalos Activos',
      value:
        healthCounts !== undefined
          ? `${healthCounts.activeGifts}/${healthCounts.totalGifts}`
          : `${appState.gifts.filter((g) => g.active).length}/${appState.gifts.length}`,
    },
  ];

  const subTabs: Array<{
    id: AiSubTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: string | number;
  }> = [
    { id: 'public_controls', label: 'Control y Ajustes', icon: Sliders },
    { id: 'colors', label: 'Colores', icon: Palette },
    {
      id: 'admins_access',
      label: 'Propietarios y Accesos',
      icon: Users,
      badge: roleCounts.liders + roleCounts.admins,
    },
    {
      id: 'embajadores_transfer',
      label: 'Embajadores y Traspasos',
      icon: ArrowRightLeft,
      badge: embajadorRows.length,
    },
    {
      id: 'google_calendar',
      label: 'Google Calendar',
      icon: Calendar,
      badge: activeGcalLinksCount,
    },
    { id: 'monitoring', label: 'Monitoreo y Procesos', icon: Activity },
    { id: 'my_account', label: 'Mi Cuenta AI', icon: UserCog },
  ];

  const isAiRainbow = Boolean(activeAiTheme.isRainbow);
  const isAiCustomHex = Boolean(activeAiTheme.isCustomAccent && !activeAiTheme.isRainbow);
  const aiAccentTextColor = isDark
    ? activeAiTheme.rankTextColorDark || activeAiTheme.textAccentDarkColor
    : activeAiTheme.rankTextColor || activeAiTheme.textAccentColor;

  // Universal CSS-variable powered button & chip classes (zero gold leftovers on ANY hex or Rainbow!)
  const aiPrimaryBtnClass = 'dsb-role-btn-primary text-white';
  const aiPrimaryBtnStyle: React.CSSProperties | undefined = undefined;
  const aiSecondaryBtnClass = 'dsb-role-btn-secondary';
  const aiSecondaryBtnStyle: React.CSSProperties | undefined = undefined;
  const aiAccentChipClass = 'dsb-role-badge-soft';
  const aiAccentChipStyle: React.CSSProperties | undefined = undefined;

  const previewCssVars = useMemo(
    () => getRoleAccentCssVars(selectedColorRole, draftRoleAccent) as React.CSSProperties,
    [selectedColorRole, draftRoleAccent]
  );
  const previewMode = useMemo(
    () => getRoleAccentMode(selectedColorRole, draftRoleAccent),
    [selectedColorRole, draftRoleAccent]
  );
  const isDraftRainbow = isRainbowAccent(draftRoleAccent);
  const draftDisplayHex = isValidHexColor(draftRoleAccent)
    ? draftRoleAccent.toUpperCase()
    : selectedRoleMeta.defaultHex;
  const isDraftSameAsSaved =
    (draftRoleAccent ?? null) === (savedSelectedRoleAccent ?? null);

  return (
    <div className="space-y-4">
      {/* Compact AI Manager Header Strip & 7 Sleek Sub-Tabs */}
      <section
        className="dsb-glass relative overflow-hidden rounded-[22px] sm:rounded-[26px] border"
        style={{ borderColor: activeAiTheme.borderTint }}
      >
        <div className="h-1.5 w-full dsb-role-strip" />
        <div className="p-3.5 sm:p-4 flex flex-col gap-3">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5">
            <div className="flex items-center gap-3 min-w-0">
              <div className="shrink-0">
                <RoleSymbolSvg
                  role="ai_manager"
                  customAccentColor={activeAiAccentColor}
                  className="w-11 h-11 sm:w-12 sm:h-12 drop-shadow-[0_3px_10px_rgba(200,150,46,0.34)]"
                />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <h2 className="font-serif text-lg sm:text-xl font-bold tracking-tight text-[#22150E] break-words">
                    Centro AI · Control Supremo
                  </h2>
                  <span
                    data-preserve-surface="true"
                    className="dsb-role-badge-soft inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-[0.14em]"
                  >
                    <Crown className="h-3 w-3" />
                    <span className={isAiRainbow ? 'dsb-ai-rainbow-text' : undefined}>
                      {isAiRainbow ? 'Rainbow Vivo' : isAiCustomHex ? 'Color Exclusivo' : '24K Imperial'}
                    </span>
                  </span>
                </div>
                <p className="text-xs text-[#6B5447] break-words">
                  {currentUser?.displayName || 'Juan Orozco'} · Autoridad total sin confirmación de contraseña
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 self-start sm:self-center shrink-0">
              <span
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-bold ${
                  currentControls.publicFormEnabled
                    ? 'border-emerald-500/35 bg-emerald-500/12 text-emerald-700'
                    : 'border-amber-500/40 bg-amber-500/15 text-amber-800'
                }`}
              >
                <span
                  className={`h-2 w-2 rounded-full ${
                    currentControls.publicFormEnabled ? 'bg-emerald-500 animate-pulse' : 'bg-amber-500'
                  }`}
                />
                {currentControls.publicFormEnabled ? 'Formulario Público Activo' : 'Formulario Pausado'}
              </span>
            </div>
          </div>

          {/* 7 Sub-Tabs Navigation Bar */}
          <div
            role="tablist"
            aria-label="Secciones Centro AI"
            style={{ borderColor: activeAiTheme.borderTint }}
            className="grid grid-cols-2 md:grid-cols-4 xl:grid-cols-7 gap-1.5 rounded-2xl border bg-black/[0.04] p-1"
          >
            {subTabs.map((tab) => {
              const Icon = tab.icon;
              const active = activeSubTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveSubTab(tab.id)}
                  data-preserve-surface={active ? 'true' : undefined}
                  style={active ? aiPrimaryBtnStyle : undefined}
                  className={`min-h-[42px] min-w-0 inline-flex items-center justify-center gap-1.5 rounded-xl px-2.5 py-2 text-[11px] xl:text-xs font-bold transition-all cursor-pointer ${
                    active
                      ? aiPrimaryBtnClass
                      : 'text-[#594133] hover:bg-white/50'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">{tab.label}</span>
                  {tab.badge !== undefined && (
                    <span
                      data-preserve-surface={!active && (isAiRainbow || isAiCustomHex) ? 'true' : undefined}
                      style={!active ? aiAccentChipStyle : undefined}
                      className={`rounded-full px-1.5 py-0.5 text-[10px] font-mono font-bold ${
                        active ? 'bg-black/25 text-white' : aiAccentChipClass
                      }`}
                    >
                      {tab.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Instant Feedback Toast */}
      <AnimatePresence>
        {feedback && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            role="status"
            className={`flex items-center justify-between gap-3 rounded-2xl border px-4 py-2.5 text-xs font-semibold shadow-sm ${
              feedback.type === 'success'
                ? 'border-emerald-500/35 bg-emerald-500/12 text-emerald-800'
                : 'border-rose-500/40 bg-rose-500/14 text-rose-800'
            }`}
          >
            <span className="flex items-start sm:items-center gap-2 min-w-0 flex-1">
              {feedback.type === 'success' ? (
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500 mt-0.5 sm:mt-0" />
              ) : (
                <AlertTriangle className="h-4 w-4 shrink-0 text-rose-500 mt-0.5 sm:mt-0" />
              )}
              <span className="min-w-0 break-words leading-snug">{feedback.text}</span>
            </span>
            <button
              type="button"
              onClick={() => setFeedback(null)}
              aria-label="Cerrar aviso"
              className="p-1 opacity-70 hover:opacity-100 cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* SUB-TAB 1: CONTROL PÚBLICO */}
      {activeSubTab === 'public_controls' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          {/* 5 Instant Live Toggles */}
          <div className="lg:col-span-7 dsb-glass rounded-[22px] p-4 sm:p-5 space-y-2.5">
            <div className="flex items-center justify-between gap-2 pb-1">
              <div>
                <h3 className="font-serif text-base sm:text-lg font-bold text-[#22150E]">
                  Interruptores en Vivo
                </h3>
                <p className="text-[11px] text-[#6B5447]">
                  Cada cambio se guarda al instante y afecta el flujo público inmediatamente.
                </p>
              </div>
              <span
                data-preserve-surface={isAiRainbow || isAiCustomHex ? 'true' : undefined}
                style={aiAccentChipStyle}
                className={`rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider ${aiAccentChipClass}`}
              >
                Tiempo Real
              </span>
            </div>

            <div className="space-y-2">
              {PUBLIC_CONTROL_ITEMS.map((item) => {
                const Icon = item.icon;
                const enabled = Boolean(currentControls[item.key]);
                const isBusy = savingControlKey === item.key;

                return (
                  <div
                    key={item.key}
                    className="dsb-glass-subtle flex items-center justify-between gap-3 rounded-2xl border border-[#C8962E]/20 px-3.5 py-3 transition-colors"
                  >
                    <div className="flex items-start gap-3 min-w-0">
                      <div
                        data-preserve-surface={enabled && (isAiRainbow || isAiCustomHex) ? 'true' : undefined}
                        style={enabled ? aiAccentChipStyle : undefined}
                        className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border ${
                          enabled
                            ? aiAccentChipClass
                            : 'border-slate-400/25 bg-slate-500/10 text-slate-500'
                        }`}
                      >
                        <Icon className="h-4 w-4" />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-xs sm:text-sm font-bold text-[#22150E]">
                            {item.label}
                          </span>
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider ${
                              enabled
                                ? 'bg-emerald-500/15 text-emerald-700 border border-emerald-500/30'
                                : 'bg-rose-500/14 text-rose-700 border border-rose-500/30'
                            }`}
                          >
                            {enabled ? `ON · ${item.activeText}` : `OFF · ${item.pausedText}`}
                          </span>
                        </div>
                        <p className="mt-0.5 text-[11px] text-[#6B5447] leading-snug">
                          {item.description}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      role="switch"
                      aria-checked={enabled}
                      aria-label={item.label}
                      disabled={isBusy}
                      onClick={() => void handleToggleControl(item.key)}
                      data-preserve-surface="true"
                      style={enabled ? aiPrimaryBtnStyle : undefined}
                      className={`relative inline-flex h-8 w-14 shrink-0 items-center rounded-full border transition-all cursor-pointer disabled:opacity-60 ${
                        enabled
                          ? aiPrimaryBtnClass
                          : isDark
                            ? 'border-white/15 bg-white/10'
                            : 'border-stone-300 bg-stone-200'
                      }`}
                    >
                      <span
                        className={`inline-block h-6 w-6 transform rounded-full bg-white shadow-md transition-transform ${
                          enabled ? 'translate-x-7' : 'translate-x-1'
                        }`}
                      />
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Inline Editable Pause Title & Message */}
          <form
            onSubmit={handleSavePauseCopy}
            className="lg:col-span-5 dsb-glass rounded-[22px] p-4 sm:p-5 space-y-3.5"
          >
            <div>
              <h3 className="font-serif text-base sm:text-lg font-bold text-[#22150E]">
                Mensaje de Pausa Pública
              </h3>
              <p className="text-[11px] text-[#6B5447]">
                Visible cuando <strong className="font-semibold">Pantalla del Formulario Público</strong> está en OFF.
              </p>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="ai-pause-title"
                className="block text-xs font-bold text-[#594133]"
              >
                Título de Pausa
              </label>
              <input
                id="ai-pause-title"
                type="text"
                maxLength={120}
                value={pauseTitle}
                onChange={(e) => setPauseTitle(e.target.value)}
                placeholder={DEFAULT_PROCESS_CONTROLS.publicFormDisabledTitle}
                className="w-full min-h-[42px] rounded-xl border border-[#C8962E]/30 bg-white/80 px-3 py-2 text-base sm:text-sm text-[#22150E] focus:border-[#C8962E] focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="ai-pause-message"
                className="block text-xs font-bold text-[#594133]"
              >
                Mensaje para los Invitados
              </label>
              <textarea
                id="ai-pause-message"
                rows={3}
                maxLength={360}
                value={pauseMessage}
                onChange={(e) => setPauseMessage(e.target.value)}
                placeholder={DEFAULT_PROCESS_CONTROLS.publicFormDisabledMessage}
                className="w-full rounded-xl border border-[#C8962E]/30 bg-white/80 px-3 py-2 text-base sm:text-sm text-[#22150E] focus:border-[#C8962E] focus:outline-none resize-none"
              />
            </div>

            {/* Compact Live Mini-Preview */}
            <div className="dsb-glass-subtle rounded-2xl border border-[#C8962E]/25 p-3 text-center">
              <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#8A5610]">
                Vista previa en pausa
              </span>
              <p className="mt-1 font-serif text-sm font-bold text-[#22150E] truncate">
                {pauseTitle.trim() || DEFAULT_PROCESS_CONTROLS.publicFormDisabledTitle}
              </p>
              <p className="mt-0.5 text-[11px] text-[#6B5447] line-clamp-2">
                {pauseMessage.trim() || DEFAULT_PROCESS_CONTROLS.publicFormDisabledMessage}
              </p>
            </div>

            <button
              type="submit"
              disabled={savingPauseCopy}
              data-preserve-surface="true"
              style={aiPrimaryBtnStyle}
              className={`inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full px-5 py-2.5 text-xs font-bold hover:brightness-105 transition-all cursor-pointer disabled:opacity-60 ${aiPrimaryBtnClass}`}
            >
              <Save className="h-3.5 w-3.5" />
              {savingPauseCopy ? 'Guardando mensaje...' : 'Guardar Título y Mensaje'}
            </button>
          </form>

          {/* Consolidated General Settings: Personalización de Marca, Títulos y Ticket */}
          <form
            onSubmit={handleSaveBrandSettings}
            autoComplete="off"
            className="lg:col-span-12 dsb-glass relative overflow-hidden rounded-[22px] p-4 sm:p-5 space-y-3.5"
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 h-1 dsb-role-strip"
            />
            <div className="flex items-start justify-between gap-2 flex-wrap">
              <div className="min-w-0 flex-1">
                <h3 className="font-serif text-base sm:text-lg font-bold text-[#22150E] flex items-center gap-2">
                  <Settings
                    data-preserve-surface="true"
                    className="h-4 w-4 shrink-0"
                    style={{ color: aiAccentTextColor }}
                  />
                  <span>Personalización de Marca, Títulos y Ticket</span>
                </h3>
                <p className="text-[11px] text-[#6B5447] mt-0.5 leading-snug">
                  Ajustes generales consolidados en Centro AI. Guardado inmediato en 1 clic sin contraseña.
                </p>
              </div>
              <span
                data-preserve-surface="true"
                className="dsb-role-badge-soft rounded-full px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider shrink-0"
              >
                0 Claves
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label htmlFor="ai-brand-advisor" className="block text-xs font-bold text-[#594133]">
                  Nombre del asesor (Saludo)
                </label>
                <input
                  id="ai-brand-advisor"
                  type="text"
                  value={brandAdvisorName}
                  onChange={(e) => setBrandAdvisorName(e.target.value)}
                  className="w-full min-h-[42px] rounded-xl border border-[#C8962E]/30 bg-white/80 px-3 py-2 text-base sm:text-sm text-[#22150E] focus:border-[#C8962E] focus:outline-none"
                />
              </div>

              <div className="space-y-1">
                <label htmlFor="ai-brand-ticket" className="block text-xs font-bold text-[#594133]">
                  Ticket promedio base ($)
                </label>
                <input
                  id="ai-brand-ticket"
                  type="number"
                  min={0}
                  value={brandTicketAmount}
                  onChange={(e) => setBrandTicketAmount(e.target.value)}
                  className="w-full min-h-[42px] rounded-xl border border-[#C8962E]/30 bg-white/80 px-3 py-2 font-mono tabular-nums text-base sm:text-sm text-[#22150E] focus:border-[#C8962E] focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label htmlFor="ai-brand-host-title" className="block text-xs font-bold text-[#594133]">
                  Título destacado del formulario público
                </label>
                <input
                  id="ai-brand-host-title"
                  type="text"
                  value={brandHostTitle}
                  onChange={(e) => setBrandHostTitle(e.target.value)}
                  className="w-full min-h-[42px] rounded-xl border border-[#C8962E]/30 bg-white/80 px-3 py-2 text-base sm:text-sm text-[#22150E] focus:border-[#C8962E] focus:outline-none"
                />
              </div>

              <div className="space-y-1">
                <label htmlFor="ai-brand-subtitle" className="block text-xs font-bold text-[#594133]">
                  Subtítulo de marca
                </label>
                <input
                  id="ai-brand-subtitle"
                  type="text"
                  value={brandSubtitleInput}
                  onChange={(e) => setBrandSubtitleInput(e.target.value)}
                  className="w-full min-h-[42px] rounded-xl border border-[#C8962E]/30 bg-white/80 px-3 py-2 text-base sm:text-sm text-[#22150E] focus:border-[#C8962E] focus:outline-none"
                />
              </div>
            </div>

            <div className="pt-1 flex flex-wrap items-center justify-between gap-2">
              <span className="text-[11px] text-[#6B5447]">
                Se refleja de inmediato en formulario público y KPIs.
              </span>
              <button
                type="submit"
                disabled={savingBrandSettings}
                data-preserve-surface="true"
                className={`inline-flex min-h-[44px] w-full sm:w-auto items-center justify-center gap-2 rounded-full px-5 py-2 text-xs font-bold hover:brightness-105 active:scale-[0.985] transition-all cursor-pointer disabled:opacity-60 ${aiPrimaryBtnClass}`}
              >
                {savedBrandSettings ? (
                  <Check className="h-4 w-4 text-emerald-300" />
                ) : (
                  <Save className="h-3.5 w-3.5" />
                )}
                <span>
                  {savingBrandSettings
                    ? 'Guardando...'
                    : savedBrandSettings
                      ? 'Cambios guardados'
                      : 'Guardar Personalización'}
                </span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* SUB-TAB: COLORES Y TEMAS POR RANGO (ALL 5 ROLES) */}
      {activeSubTab === 'colors' && (
        <div className="space-y-4">
          {/* Role Selector Header Bar */}
          <div className="dsb-glass relative overflow-hidden rounded-[22px] p-4 sm:p-5 space-y-4">
            <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-1 dsb-role-strip" />
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
              <div>
                <h3 className="font-serif text-base sm:text-lg font-bold text-[#22150E] flex items-center gap-2">
                  <Palette
                    data-preserve-surface="true"
                    className="h-4 w-4 shrink-0"
                    style={{ color: aiAccentTextColor }}
                  />
                  <span>Estudio de Colores por Rango</span>
                </h3>
                <p className="text-[11px] text-[#6B5447] mt-0.5 leading-snug">
                  Elige cualquier rango y selecciona el tono exacto con la paleta interactiva o el modo Rainbow. Cada cambio transforma insignias, botones, pestañas y atmósfera de ese rango.
                </p>
              </div>
              <span
                data-preserve-surface="true"
                className="dsb-role-badge-soft inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[10px] font-extrabold uppercase tracking-wider shrink-0 self-start sm:self-center"
              >
                <Sparkles className="h-3 w-3" />
                5 Rangos Independientes
              </span>
            </div>

            {/* 5 Role Selector Pills */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2">
              {COLOR_EDITOR_ROLES.map((item) => {
                const roleAccent = resolveRoleAccentColor(item.role, currentControls);
                const roleIsRainbow = isRainbowAccent(roleAccent);
                const roleDotColor = isValidHexColor(roleAccent) ? roleAccent : item.defaultHex;
                const isActiveRole = selectedColorRole === item.role;
                const pillPreviewAccent = isActiveRole ? draftRoleAccent : roleAccent;
                const pillPreviewMode = getRoleAccentMode(item.role, pillPreviewAccent);
                const pillPreviewVars = getRoleAccentCssVars(
                  item.role,
                  pillPreviewAccent
                ) as React.CSSProperties;
                return (
                  <div
                    key={item.role}
                    data-role-accent-preview={pillPreviewMode}
                    style={isActiveRole ? pillPreviewVars : undefined}
                    className="min-w-0"
                  >
                    <button
                      type="button"
                      onClick={() => setSelectedColorRole(item.role)}
                      data-preserve-surface={isActiveRole ? 'true' : undefined}
                      className={`w-full flex items-center gap-2.5 rounded-2xl border px-3 py-2.5 text-left transition-all cursor-pointer min-w-0 ${
                        isActiveRole
                          ? 'dsb-role-btn-primary text-white shadow-md scale-[1.01]'
                          : 'dsb-glass-subtle hover:brightness-105 text-[#22150E]'
                      }`}
                    >
                      <span
                        data-preserve-surface="true"
                        className={`h-5 w-5 shrink-0 rounded-full border border-white/60 shadow-sm ${
                          roleIsRainbow ? 'dsb-ai-rainbow-strip' : ''
                        }`}
                        style={roleIsRainbow ? undefined : { backgroundColor: roleDotColor }}
                      />
                      <span className="min-w-0 flex-1">
                        <span className="block text-xs font-bold truncate leading-tight">
                          {item.label}
                        </span>
                        <span
                          className={`block text-[10px] font-mono truncate ${
                            isActiveRole ? 'text-white/85' : 'text-[#6B5447]'
                          }`}
                        >
                          {roleIsRainbow ? 'RAINBOW' : roleAccent ? roleAccent : 'Original'}
                        </span>
                      </span>
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Interactive Palette + Live Preview Split */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
            {/* Left: Interactive 2D Color Pad + Hue Slider + HEX + Swatches */}
            <div className="lg:col-span-7 dsb-glass rounded-[22px] p-4 sm:p-5 space-y-4">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div>
                  <h4 className="font-serif text-sm sm:text-base font-bold text-[#22150E]">
                    Paleta Interactiva Exacta · {selectedRoleMeta.label}
                  </h4>
                  <p className="text-[11px] text-[#6B5447]">
                    Arrastra en el lienzo o en la barra de matiz para elegir el tono exacto.
                  </p>
                </div>
                <span
                  data-preserve-surface="true"
                  className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 font-mono text-xs font-bold tabular-nums ${
                    isDark
                      ? 'border-white/15 bg-white/[0.08] text-[#F5F2EB]'
                      : 'border-[#22150E]/15 bg-black/[0.05] text-[#22150E]'
                  }`}
                >
                  <span
                    className={`h-2.5 w-2.5 rounded-full border border-white/50 ${
                      isDraftRainbow ? 'dsb-ai-rainbow-strip' : ''
                    }`}
                    style={isDraftRainbow ? undefined : { backgroundColor: draftDisplayHex }}
                  />
                  {isDraftRainbow ? 'RAINBOW' : draftDisplayHex}
                </span>
              </div>

              {/* 2D Saturation / Value Gradient Pad */}
              <div
                ref={colorPadRef}
                role="slider"
                aria-label={`Saturación y brillo para ${selectedRoleMeta.label}`}
                aria-valuetext={isDraftRainbow ? 'Rainbow' : draftDisplayHex}
                tabIndex={0}
                data-preserve-surface="true"
                onPointerDown={(e) => {
                  e.currentTarget.setPointerCapture(e.pointerId);
                  handlePadPointer(e.clientX, e.clientY);
                }}
                onPointerMove={(e) => {
                  if (e.buttons === 1 || e.pointerType === 'touch') {
                    handlePadPointer(e.clientX, e.clientY);
                  }
                }}
                className="relative h-48 sm:h-52 w-full rounded-2xl overflow-hidden cursor-crosshair select-none touch-none border border-white/25 shadow-inner"
                style={{
                  backgroundColor: `hsl(${Math.round(pickerHsv.h)}, 100%, 50%)`,
                  backgroundImage:
                    'linear-gradient(to top, #000000 0%, transparent 100%), linear-gradient(to right, #ffffff 0%, transparent 100%)',
                }}
              >
                <div
                  className="pointer-events-none absolute h-5 w-5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow-[0_0_0_1.5px_rgba(0,0,0,0.65),0_4px_12px_rgba(0,0,0,0.45)]"
                  style={{
                    left: `${pickerHsv.s}%`,
                    top: `${100 - pickerHsv.v}%`,
                    backgroundColor: hsvToHex(pickerHsv.h, pickerHsv.s, pickerHsv.v),
                  }}
                />
              </div>

              {/* Hue Rainbow Slider */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-[11px] font-semibold text-[#6B5447]">
                  <span>Matiz (Hue)</span>
                  <span className="font-mono tabular-nums">{Math.round(pickerHsv.h)}°</span>
                </div>
                <div
                  ref={hueBarRef}
                  role="slider"
                  aria-label="Selector de matiz"
                  aria-valuemin={0}
                  aria-valuemax={360}
                  aria-valuenow={Math.round(pickerHsv.h)}
                  tabIndex={0}
                  data-preserve-surface="true"
                  onPointerDown={(e) => {
                    e.currentTarget.setPointerCapture(e.pointerId);
                    handleHuePointer(e.clientX);
                  }}
                  onPointerMove={(e) => {
                    if (e.buttons === 1 || e.pointerType === 'touch') {
                      handleHuePointer(e.clientX);
                    }
                  }}
                  className="relative h-4 w-full rounded-full cursor-pointer select-none touch-none border border-white/30 shadow-inner"
                  style={{
                    background:
                      'linear-gradient(to right, #ff0000 0%, #ffff00 17%, #00ff00 33%, #00ffff 50%, #0000ff 67%, #ff00ff 83%, #ff0000 100%)',
                  }}
                >
                  <div
                    className="pointer-events-none absolute top-1/2 h-5 w-5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow-[0_0_0_1.5px_rgba(0,0,0,0.55),0_3px_8px_rgba(0,0,0,0.4)]"
                    style={{
                      left: `${(pickerHsv.h / 360) * 100}%`,
                      backgroundColor: `hsl(${Math.round(pickerHsv.h)}, 100%, 50%)`,
                    }}
                  />
                </div>
              </div>

              {/* Synced HEX Input + Native Color Picker */}
              <div className="flex flex-wrap items-center gap-2.5">
                <label
                  htmlFor="role-native-color-picker"
                  className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-black/[0.04] px-3 py-2 text-xs font-bold text-[#594133] cursor-pointer hover:brightness-105 transition-all"
                >
                  <span
                    data-preserve-surface="true"
                    className="relative inline-flex h-6 w-6 items-center justify-center overflow-hidden rounded-lg border border-white/40 shadow-sm"
                    style={{ backgroundColor: draftDisplayHex }}
                  >
                    <input
                      id="role-native-color-picker"
                      type="color"
                      value={draftDisplayHex}
                      onChange={(e) => updateDraftFromHex(e.target.value)}
                      aria-label={`Selector nativo de color para ${selectedRoleMeta.label}`}
                      className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                    />
                  </span>
                  <span>Gotero nativo</span>
                </label>

                <div className="flex items-center gap-2 flex-1 min-w-[160px]">
                  <label htmlFor="role-hex-input" className="text-xs font-bold text-[#6B5447] shrink-0">
                    HEX
                  </label>
                  <input
                    id="role-hex-input"
                    type="text"
                    maxLength={7}
                    value={hexInputText}
                    onChange={(e) => {
                      const raw = e.target.value.toUpperCase();
                      const formatted = raw.startsWith('#') ? raw : `#${raw}`;
                      updateDraftFromHex(formatted);
                    }}
                    placeholder="#C8962E"
                    className="w-full min-h-[40px] rounded-xl border border-[#C8962E]/30 bg-white/80 px-3 py-1.5 font-mono text-sm font-bold uppercase text-[#22150E] focus:outline-none"
                  />
                </div>
              </div>

              {/* 8 Curated Luxury Swatches + Rainbow Mode */}
              <div className="space-y-2 pt-1">
                <span className="block text-[11px] font-bold uppercase tracking-wider text-[#6B5447]">
                  Paleta Curada Royal & Espectro Vivo
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {AI_MANAGER_COLOR_SWATCHES.map((swatch) => {
                    const isSelected = !isDraftRainbow && draftDisplayHex === swatch.hex.toUpperCase();
                    return (
                      <button
                        key={swatch.id}
                        type="button"
                        disabled={savingAccentColor}
                        onClick={() => updateDraftFromHex(swatch.hex)}
                        className="dsb-glass-subtle flex items-center gap-2 rounded-xl border p-2 text-left transition-all hover:scale-[1.01] active:scale-[0.985] cursor-pointer disabled:opacity-60 min-w-0"
                        style={{
                          borderColor: isSelected ? swatch.hex : undefined,
                          boxShadow: isSelected ? `0 0 0 1.5px ${swatch.hex}` : undefined,
                        }}
                      >
                        <span
                          data-preserve-surface="true"
                          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-white/40 shadow-sm"
                          style={{ backgroundColor: swatch.hex }}
                        >
                          {isSelected && <Check className="h-3.5 w-3.5 text-white drop-shadow" />}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block text-[11px] font-bold text-[#22150E] truncate leading-tight">
                            {swatch.name}
                          </span>
                          <span className="block font-mono text-[9.5px] text-[#6B5447] truncate">
                            {swatch.hex}
                          </span>
                        </span>
                      </button>
                    );
                  })}

                  {/* Rainbow · Espectro Vivo Button */}
                  <button
                    type="button"
                    disabled={savingAccentColor}
                    aria-pressed={isDraftRainbow}
                    onClick={() => setDraftRoleAccent(AI_MANAGER_RAINBOW_VALUE)}
                    className="col-span-2 sm:col-span-1 dsb-glass-subtle flex items-center gap-2 rounded-xl border p-2 text-left transition-all hover:scale-[1.01] active:scale-[0.985] cursor-pointer disabled:opacity-60 min-w-0"
                    style={{
                      borderColor: isDraftRainbow ? '#E879F9' : undefined,
                      boxShadow: isDraftRainbow
                        ? '0 0 0 1.5px #E879F9, 0 6px 18px -6px rgba(168, 85, 247, 0.55)'
                        : undefined,
                    }}
                  >
                    <span
                      data-preserve-surface="true"
                      className="dsb-ai-rainbow-strip flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-white/55 shadow-sm"
                    >
                      {isDraftRainbow ? (
                        <Check className="h-3.5 w-3.5 text-white drop-shadow" />
                      ) : (
                        <Sparkles className="h-3.5 w-3.5 text-white drop-shadow" />
                      )}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="dsb-ai-rainbow-text block text-[11px] font-extrabold truncate leading-tight">
                        Rainbow
                      </span>
                      <span className="block font-mono text-[9.5px] text-[#6B5447] truncate">
                        Espectro Vivo
                      </span>
                    </span>
                  </button>
                </div>
              </div>
            </div>

            {/* Right: Live Preview Card + Save / Reset Actions */}
            <div className="lg:col-span-5 space-y-4">
              <div
                data-role-accent-preview={previewMode}
                style={previewCssVars}
                className="dsb-glass relative overflow-hidden rounded-[22px] p-4 sm:p-5 space-y-4"
              >
                <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-1.5 dsb-role-strip" />
                <div className="flex items-center justify-between gap-2 pt-1">
                  <span className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-[#6B5447]">
                    Vista Previa en Vivo
                  </span>
                  <span
                    data-preserve-surface="true"
                    className="dsb-role-badge-soft rounded-full px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider"
                  >
                    {previewMode === 'rainbow'
                      ? 'Rainbow Vivo'
                      : previewMode === 'custom'
                        ? draftDisplayHex
                        : 'Color Original'}
                  </span>
                </div>

                {/* Live RoleEmblemBadge in Fraktur */}
                <div className="dsb-glass-subtle rounded-2xl p-3.5 flex items-center justify-between gap-3">
                  <RoleEmblemBadge
                    role={selectedColorRole}
                    customAccentColor={draftRoleAccent}
                    isDarkSurface={isDark}
                    size="lg"
                    showCodename
                  />
                </div>

                {/* Live Sample Controls */}
                <div className="space-y-2.5">
                  <span className="block text-[10px] font-bold uppercase tracking-wider text-[#6B5447]">
                    Botones y Pestaña Activa
                  </span>
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      data-preserve-surface="true"
                      className="dsb-role-btn-primary inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold"
                    >
                      <Crown className="h-3.5 w-3.5" />
                      Pestaña Activa
                    </span>
                    <span
                      data-preserve-surface="true"
                      className="dsb-role-badge-soft inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold"
                    >
                      Insignia Suave
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <button
                      type="button"
                      tabIndex={-1}
                      data-preserve-surface="true"
                      className="dsb-role-btn-primary min-h-[38px] rounded-full px-3 py-1.5 text-xs font-bold pointer-events-none"
                    >
                      Botón Principal
                    </button>
                    <button
                      type="button"
                      tabIndex={-1}
                      data-preserve-surface="true"
                      className="dsb-role-btn-secondary min-h-[38px] rounded-full px-3 py-1.5 text-xs font-bold pointer-events-none"
                    >
                      Botón Secundario
                    </button>
                  </div>
                </div>
              </div>

              {/* Save / Reset Controls */}
              <div
                data-role-accent-preview={previewMode}
                style={previewCssVars}
                className="dsb-glass rounded-[22px] p-4 space-y-2.5"
              >
                <button
                  type="button"
                  disabled={savingAccentColor || isDraftSameAsSaved}
                  onClick={() => void handleApplyRoleAccentColor(selectedColorRole, draftRoleAccent)}
                  data-preserve-surface="true"
                  className={`inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full px-5 py-2.5 text-xs font-bold hover:brightness-105 active:scale-[0.985] transition-all cursor-pointer disabled:opacity-50 ${aiPrimaryBtnClass}`}
                >
                  <Palette className="h-4 w-4 shrink-0" />
                  <span>
                    {savingAccentColor
                      ? 'Aplicando color...'
                      : `Aplicar color a ${selectedRoleMeta.label}`}
                  </span>
                </button>
                <button
                  type="button"
                  disabled={savingAccentColor || !savedSelectedRoleAccent}
                  onClick={() => void handleApplyRoleAccentColor(selectedColorRole, null)}
                  data-preserve-surface="true"
                  className={`inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-full px-4 py-2 text-xs font-bold transition-all cursor-pointer disabled:opacity-45 ${aiSecondaryBtnClass}`}
                >
                  <RotateCcw className="h-3.5 w-3.5 shrink-0" />
                  <span>Restablecer color original</span>
                </button>
                <p className="text-[11px] text-center text-[#6B5447] leading-snug">
                  El color guardado se aplica de inmediato a todos los usuarios con el rango{' '}
                  <strong className="font-semibold">{selectedRoleMeta.label}</strong>.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SUB-TAB 2: ADMINS Y ACCESOS */}
      {activeSubTab === 'admins_access' && (
        <div className="space-y-4">
          {/* Toolbar: Search, Filters & Create Admin */}
          <div className="dsb-glass rounded-[22px] p-3.5 sm:p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="flex flex-1 flex-col sm:flex-row sm:items-center gap-2.5 min-w-0">
              <div className="relative flex-1 min-w-0 w-full">
                <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#8A5610]" />
                <input
                  type="text"
                  value={accountSearch}
                  onChange={(e) => setAccountSearch(e.target.value)}
                  placeholder="Buscar por nombre, usuario o tag..."
                  className="w-full min-h-[42px] rounded-xl border border-[#C8962E]/25 bg-white/80 pl-9 pr-3 py-2 text-base sm:text-sm text-[#22150E] focus:border-[#C8962E] focus:outline-none"
                />
              </div>

              <div className="flex items-center gap-1 flex-wrap">
                {(
                  [
                    { id: 'all', label: `Todos (${allAccounts.filter((a) => a.role !== 'ai_manager').length})` },
                    { id: 'lider', label: `Propietarios (${roleCounts.liders})` },
                    { id: 'admin', label: `Distribuidores (${roleCounts.admins})` },
                    { id: 'vendedor', label: `Vendedores (${roleCounts.vendedores})` },
                    { id: 'telemarketing', label: `TMK (${roleCounts.telemarketing})` },
                  ] as Array<{ id: AccountFilterRole; label: string }>
                ).map((f) => {
                  const isActiveFilter = roleFilter === f.id;
                  const useAiActiveFilter = isActiveFilter && f.id !== 'lider';
                  return (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setRoleFilter(f.id)}
                      data-preserve-surface={useAiActiveFilter ? 'true' : undefined}
                      style={useAiActiveFilter ? aiPrimaryBtnStyle : undefined}
                      className={`min-h-[36px] rounded-xl px-2.5 py-1 text-[11px] font-bold transition-all cursor-pointer border ${
                        isActiveFilter
                          ? f.id === 'lider'
                            ? 'border-violet-500/55 bg-violet-500/18 text-[#6D28D9]'
                            : aiPrimaryBtnClass
                          : 'border-transparent bg-black/[0.04] text-[#6B5447] hover:bg-black/[0.08]'
                      }`}
                    >
                      {f.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0 flex-wrap">
              {onCreateAdminClick && (
                <button
                  type="button"
                  onClick={() => onCreateAdminClick()}
                  data-preserve-surface={isAiRainbow || isAiCustomHex ? 'true' : undefined}
                  style={aiSecondaryBtnStyle}
                  className={`inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-bold transition-colors cursor-pointer ${aiSecondaryBtnClass}`}
                >
                  <Users className="h-3.5 w-3.5" />
                  Ir a Cuentas
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setNewAdminRole('lider');
                  setCreateAdminOpen(true);
                }}
                data-preserve-surface="true"
                style={aiPrimaryBtnStyle}
                className={`inline-flex min-h-[42px] shrink-0 items-center justify-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold hover:brightness-105 transition-all cursor-pointer ${aiPrimaryBtnClass}`}
              >
                <Plus className="h-4 w-4" />
                Crear Propietario / Dist.
              </button>
            </div>
          </div>

          {/* Prominent Propietarios & Distribuidores Section */}
          {(roleFilter === 'all' || roleFilter === 'lider' || roleFilter === 'admin') && (
            <div className="dsb-glass rounded-[22px] p-4 space-y-3">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="flex items-center gap-2">
                  <Crown
                    data-preserve-surface={isAiRainbow || isAiCustomHex ? 'true' : undefined}
                    className={`h-4 w-4 ${isAiRainbow || isAiCustomHex ? '' : 'text-[#8A5610]'}`}
                    style={isAiRainbow || isAiCustomHex ? { color: aiAccentTextColor } : undefined}
                  />
                  <h3 className="font-serif text-base font-bold text-[#22150E]">
                    {roleFilter === 'lider'
                      ? `Cuentas de Propietario (${filteredAdmins.length})`
                      : roleFilter === 'admin'
                        ? `Cuentas de Distribuidor (${filteredAdmins.length})`
                        : `Propietarios y Distribuidores (${filteredAdmins.length})`}
                  </h3>
                </div>
                <span className="text-[11px] font-semibold text-[#6B5447]">
                  Control exclusivo AI Manager (Clave + PIN 2FA · Permisos de Propietario · Jerarquía aislada)
                </span>
              </div>

              {filteredAdmins.length === 0 ? (
                <p className="text-xs text-[#6B5447] py-3 text-center">
                  No se encontraron cuentas de Propietario o Distribuidor con ese filtro.
                </p>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {filteredAdmins.map((admin) => {
                    const isLiderAccount = admin.role === 'lider';
                    const isBusy = busyAccountId === admin.id;
                    const isTogglingAuth = togglingLeaderAuthId === admin.id;
                    const isTogglingCrossTransfer = togglingCrossTransferId === admin.id;
                    const isAuthorizedCreator =
                      isLiderAccount &&
                      Boolean(
                        admin.canCreateLeaders || authorizedLeaderCreatorIds.includes(admin.id)
                      );
                    const isAuthorizedCrossTransfer =
                      isLiderAccount &&
                      Boolean(
                        admin.canTransferBetweenDistribuidores ||
                          authorizedCrossDistribuidorTransferIds.includes(admin.id)
                      );
                    const hStats = leaderHierarchyStats.get(admin.id) || {
                      vendedores: 0,
                      telemarketing: 0,
                      embajadores: 0,
                      prospectos: 0,
                    };
                    return (
                      <div
                        key={admin.id}
                        className={`dsb-glass-subtle min-w-0 max-w-full rounded-2xl border p-3.5 flex flex-col justify-between gap-3 ${
                          isLiderAccount ? 'border-violet-500/35' : 'border-[#C8962E]/28'
                        }`}
                      >
                        <div className="space-y-2.5 min-w-0">
                          <div className="flex flex-wrap items-start justify-between gap-2 min-w-0">
                            <div className="flex items-start gap-2.5 min-w-0 flex-1">
                              <div className="relative shrink-0">
                                <AmbassadorAvatar
                                  name={admin.displayName}
                                  avatarUrl={admin.avatarUrl}
                                  size="sm"
                                  ring={admin.active ? 'gold' : 'subtle'}
                                />
                                <span
                                  className="absolute -bottom-1 -right-1 drop-shadow-[0_2px_4px_rgba(0,0,0,0.35)]"
                                  aria-hidden="true"
                                >
                                  <RoleSymbolSvg
                                    role={admin.role}
                                    className="h-4 w-4"
                                    animated={false}
                                  />
                                </span>
                              </div>
                              <div className="min-w-0 flex-1">
                                <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap min-w-0">
                                  <span className="text-sm font-bold text-[#22150E] break-words">
                                    {admin.displayName}
                                  </span>
                                  <span
                                    data-dsb-role-label={admin.role}
                                    className={`inline-flex items-center gap-1 font-role-fraktur text-[18px] leading-none ${
                                      isLiderAccount ? 'text-[#6D28D9]' : 'text-[#8B0018]'
                                    }`}
                                  >
                                    {isLiderAccount ? 'Propietario' : 'Distribuidor'}
                                  </span>
                                  <span
                                    className={`rounded-md border px-1.5 py-0.5 font-mono text-[10px] font-bold break-all ${
                                      isLiderAccount
                                        ? 'border-violet-400/45 bg-violet-500/12 text-[#6D28D9]'
                                        : 'border-[#C8962E]/35 bg-[#C8962E]/14 text-[#8A5610]'
                                    }`}
                                  >
                                    {admin.tag}
                                  </span>
                                </div>
                                <p className="text-xs font-mono text-[#6B5447] mt-0.5 break-all">
                                  @{admin.username}
                                </p>
                              </div>
                            </div>

                            <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                              <span
                                className={`rounded-full px-2 py-0.5 text-[10px] font-bold border ${
                                  admin.hasPin
                                    ? 'border-[#C8962E]/35 bg-[#C8962E]/12 text-[#8A5610]'
                                    : 'border-slate-400/30 bg-slate-500/10 text-slate-500'
                                }`}
                              >
                                {admin.hasPin ? 'PIN 2FA' : 'Sin PIN'}
                              </span>
                              <span
                                className={`rounded-full px-2 py-0.5 text-[10px] font-bold border ${
                                  admin.active
                                    ? 'border-emerald-500/30 bg-emerald-500/12 text-emerald-700'
                                    : 'border-rose-500/30 bg-rose-500/12 text-rose-700'
                                }`}
                              >
                                {admin.active ? 'Activo' : 'Inactivo'}
                              </span>
                            </div>
                          </div>

                          {/* Violet-Gold AI Manager Authorization Toggle for Creating Distribuidores + Demote to Distribuidor */}
                          {isLiderAccount && (
                            <div className="space-y-2">
                              <div
                                className={`rounded-xl border px-3 py-2.5 flex items-center justify-between gap-2.5 transition-colors ${
                                  isAuthorizedCreator
                                    ? 'border-violet-400/45 bg-gradient-to-r from-violet-500/12 via-purple-500/8 to-amber-500/10'
                                    : 'border-slate-400/25 bg-black/[0.03]'
                                }`}
                              >
                                <div className="min-w-0 space-y-1">
                                  <div className="flex items-center gap-1.5 flex-wrap">
                                    <Crown className="h-3.5 w-3.5 shrink-0 text-[#7C3AED]" />
                                    <span className="text-[11.5px] font-bold text-[#22150E]">
                                      Crear Distribuidores y editar sus claves
                                    </span>
                                  </div>
                                  <span
                                    className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold ${
                                      isAuthorizedCreator
                                        ? 'border-emerald-500/40 bg-emerald-500/14 text-emerald-700'
                                        : 'border-slate-400/35 bg-slate-500/12 text-slate-600'
                                    }`}
                                  >
                                    <span
                                      className={`h-1.5 w-1.5 rounded-full ${
                                        isAuthorizedCreator ? 'bg-emerald-500' : 'bg-slate-400'
                                      }`}
                                    />
                                    {isAuthorizedCreator
                                      ? 'Habilitado (crear y cambiar claves)'
                                      : 'Deshabilitado'}
                                  </span>
                                </div>

                                <button
                                  type="button"
                                  role="switch"
                                  aria-checked={isAuthorizedCreator}
                                  aria-label={`Autorizar a ${admin.displayName} para crear Distribuidores`}
                                  disabled={isTogglingAuth || isBusy}
                                  onClick={() => void handleToggleLeaderCreationAuth(admin)}
                                  data-preserve-surface="true"
                                  style={
                                    isAuthorizedCreator && (isAiRainbow || isAiCustomHex)
                                      ? aiPrimaryBtnStyle
                                      : undefined
                                  }
                                  className={`relative inline-flex h-7 w-13 shrink-0 items-center rounded-full border transition-all cursor-pointer disabled:opacity-60 ${
                                    isAuthorizedCreator
                                      ? isAiRainbow || isAiCustomHex
                                        ? aiPrimaryBtnClass
                                        : 'border-[#C4B5FD]/80 bg-gradient-to-r from-[#5B21B6] via-[#7C3AED] to-[#C8962E] shadow-[0_4px_14px_-3px_rgba(124,58,237,0.6)]'
                                      : isDark
                                        ? 'border-white/15 bg-white/10'
                                        : 'border-stone-300 bg-stone-200'
                                  }`}
                                >
                                  <span
                                    className={`inline-block h-5 w-5 transform rounded-full bg-white shadow-md transition-transform ${
                                      isAuthorizedCreator ? 'translate-x-7' : 'translate-x-1'
                                    }`}
                                  />
                                </button>
                              </div>

                              <div
                                className={`rounded-xl border px-3 py-2.5 flex items-center justify-between gap-2.5 transition-colors ${
                                  isAuthorizedCrossTransfer
                                    ? 'border-violet-400/45 bg-gradient-to-r from-violet-500/12 via-purple-500/8 to-amber-500/10'
                                    : 'border-slate-400/25 bg-black/[0.03]'
                                }`}
                              >
                                <div className="min-w-0 space-y-1">
                                  <div className="flex items-center gap-1.5 flex-wrap">
                                    <ArrowRightLeft className="h-3.5 w-3.5 shrink-0 text-[#7C3AED]" />
                                    <span className="text-[11.5px] font-bold text-[#22150E]">
                                      Traspasar leads entre Distribuidores
                                    </span>
                                  </div>
                                  <span
                                    className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold ${
                                      isAuthorizedCrossTransfer
                                        ? 'border-emerald-500/40 bg-gradient-to-r from-violet-500/15 to-emerald-500/15 text-emerald-700'
                                        : 'border-slate-400/35 bg-slate-500/12 text-slate-600'
                                    }`}
                                  >
                                    <span
                                      className={`h-1.5 w-1.5 rounded-full ${
                                        isAuthorizedCrossTransfer ? 'bg-emerald-500' : 'bg-slate-400'
                                      }`}
                                    />
                                    {isAuthorizedCrossTransfer
                                      ? 'Autorizado para pasar leads entre Distribuidores'
                                      : 'Traspaso entre Distribuidores bloqueado'}
                                  </span>
                                </div>

                                <button
                                  type="button"
                                  role="switch"
                                  aria-checked={isAuthorizedCrossTransfer}
                                  aria-label={`Autorizar a ${admin.displayName} para traspasar leads entre Distribuidores`}
                                  disabled={isTogglingCrossTransfer || isBusy}
                                  onClick={() =>
                                    void handleToggleCrossDistribuidorTransferAuth(admin)
                                  }
                                  data-preserve-surface="true"
                                  style={
                                    isAuthorizedCrossTransfer && (isAiRainbow || isAiCustomHex)
                                      ? aiPrimaryBtnStyle
                                      : undefined
                                  }
                                  className={`relative inline-flex h-7 w-13 shrink-0 items-center rounded-full border transition-all cursor-pointer disabled:opacity-60 ${
                                    isAuthorizedCrossTransfer
                                      ? isAiRainbow || isAiCustomHex
                                        ? aiPrimaryBtnClass
                                        : 'border-[#C4B5FD]/80 bg-gradient-to-r from-[#5B21B6] via-[#7C3AED] to-[#C8962E] shadow-[0_4px_14px_-3px_rgba(124,58,237,0.6)]'
                                      : isDark
                                        ? 'border-white/15 bg-white/10'
                                        : 'border-stone-300 bg-stone-200'
                                  }`}
                                >
                                  <span
                                    className={`inline-block h-5 w-5 transform rounded-full bg-white shadow-md transition-transform ${
                                      isAuthorizedCrossTransfer ? 'translate-x-7' : 'translate-x-1'
                                    }`}
                                  />
                                </button>
                              </div>

                              <div className="rounded-xl border border-rose-400/30 bg-rose-500/[0.06] px-3 py-2 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                                <p className="text-[10.5px] text-[#6B5447] leading-snug min-w-0">
                                  Revoca privilegios de Propietario sin perder equipo ni prospectos.
                                </p>
                                <button
                                  type="button"
                                  disabled={isBusy || promotingAccountId === admin.id}
                                  onClick={() =>
                                    setConfirmRoleChange({ account: admin, targetRole: 'admin' })
                                  }
                                  data-preserve-surface="true"
                                  className="inline-flex min-h-[38px] sm:min-h-[34px] shrink-0 items-center justify-center gap-1.5 rounded-xl border border-rose-400/55 bg-gradient-to-r from-[#6E0A19] via-[#8B0018] to-[#A31629] px-3 py-1.5 text-[11px] font-bold text-white shadow-xs hover:brightness-110 transition-all cursor-pointer disabled:opacity-60"
                                >
                                  <Shield className="h-3.5 w-3.5 shrink-0 text-[#FDE68A]" />
                                  <span>
                                    {promotingAccountId === admin.id
                                      ? 'Actualizando...'
                                      : 'Bajar a Distribuidor'}
                                  </span>
                                </button>
                              </div>
                            </div>
                          )}

                          {/* Promote Distribuidor -> Propietario action (AI Manager exclusive) */}
                          {!isLiderAccount && admin.role === 'admin' && (
                            <div className="rounded-xl border border-violet-400/35 bg-gradient-to-r from-violet-500/10 via-purple-500/8 to-amber-500/8 px-3 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                              <div className="min-w-0 space-y-0.5">
                                <div className="flex items-center gap-1.5 flex-wrap">
                                  <Crown className="h-3.5 w-3.5 shrink-0 text-[#7C3AED]" />
                                  <span className="text-[11.5px] font-bold text-[#22150E]">
                                    Ascender a Propietario
                                  </span>
                                </div>
                                <p className="text-[10.5px] text-[#6B5447] leading-snug">
                                  Habilita reasignación de prospectos de su equipo sin perder datos.
                                </p>
                              </div>
                              <button
                                type="button"
                                disabled={isBusy || promotingAccountId === admin.id}
                                onClick={() =>
                                  setConfirmRoleChange({ account: admin, targetRole: 'lider' })
                                }
                                data-preserve-surface="true"
                                className="inline-flex min-h-[42px] sm:min-h-[36px] shrink-0 items-center justify-center gap-1.5 rounded-xl border border-[#C4B5FD]/70 bg-gradient-to-r from-[#5B21B6] via-[#7C3AED] to-[#6D28D9] px-3.5 py-1.5 text-[11.5px] font-bold text-white shadow-[0_6px_18px_-4px_rgba(109,40,217,0.55)] hover:brightness-110 transition-all cursor-pointer disabled:opacity-60"
                              >
                                <Crown className="h-3.5 w-3.5 shrink-0 text-[#DDD6FE]" />
                                <span>
                                  {promotingAccountId === admin.id
                                    ? 'Promoviendo...'
                                    : 'Promover a Propietario'}
                                </span>
                              </button>
                            </div>
                          )}

                          {/* Per-Leader Hierarchy Counts */}
                          <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 text-center tabular-nums">
                            <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/8 px-1.5 py-1.5 min-w-0">
                              <span className="block text-[9.5px] font-semibold text-[#6B5447] truncate">
                                Vendedores
                              </span>
                              <strong className="font-mono text-xs font-extrabold text-[#22150E]">
                                {hStats.vendedores}
                              </strong>
                            </div>
                            <div className="rounded-xl border border-cyan-500/20 bg-cyan-500/8 px-1.5 py-1.5 min-w-0">
                              <span className="block text-[9.5px] font-semibold text-[#6B5447] truncate">
                                TMK
                              </span>
                              <strong className="font-mono text-xs font-extrabold text-[#22150E]">
                                {hStats.telemarketing}
                              </strong>
                            </div>
                            <div className="rounded-xl border border-[#C8962E]/25 bg-[#C8962E]/10 px-1.5 py-1.5 min-w-0">
                              <span className="block text-[9.5px] font-semibold text-[#6B5447] truncate">
                                Embaj.
                              </span>
                              <strong className="font-mono text-xs font-extrabold text-[#22150E]">
                                {hStats.embajadores}
                              </strong>
                            </div>
                            <div className="rounded-xl border border-rose-500/20 bg-rose-500/8 px-1.5 py-1.5 min-w-0">
                              <span className="block text-[9.5px] font-semibold text-[#6B5447] truncate">
                                Prospectos
                              </span>
                              <strong className="font-mono text-xs font-extrabold text-[#22150E]">
                                {hStats.prospectos}
                              </strong>
                            </div>
                          </div>
                        </div>

                        {renderRevealedPasswordRow(admin.id)}

                        <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-1.5 pt-2 border-t border-[#C8962E]/15">
                          <button
                            type="button"
                            disabled={isBusy || revealingPasswordId === admin.id}
                            onClick={() => void handleToggleRevealPassword(admin)}
                            data-preserve-surface={
                              admin.id in revealedPasswords || isAiRainbow || isAiCustomHex
                                ? 'true'
                                : undefined
                            }
                            style={
                              admin.id in revealedPasswords ? aiPrimaryBtnStyle : aiSecondaryBtnStyle
                            }
                            className={`inline-flex min-h-[40px] sm:min-h-[36px] items-center justify-center gap-1 rounded-xl px-2.5 py-1.5 text-[11px] font-bold transition-colors cursor-pointer disabled:opacity-50 ${
                              admin.id in revealedPasswords ? aiPrimaryBtnClass : aiSecondaryBtnClass
                            }`}
                          >
                            {revealingPasswordId === admin.id ? (
                              <RefreshCw className="h-3.5 w-3.5 shrink-0 animate-spin" />
                            ) : admin.id in revealedPasswords ? (
                              <EyeOff className="h-3.5 w-3.5 shrink-0" />
                            ) : (
                              <Eye className="h-3.5 w-3.5 shrink-0" />
                            )}
                            <span className="truncate">{admin.id in revealedPasswords ? 'Ocultar' : 'Ver clave'}</span>
                          </button>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => openEditCredentialsModal(admin)}
                            data-preserve-surface={isAiRainbow || isAiCustomHex ? 'true' : undefined}
                            style={aiSecondaryBtnStyle}
                            className={`inline-flex min-h-[40px] sm:min-h-[36px] sm:flex-1 items-center justify-center gap-1.5 rounded-xl px-2.5 py-1.5 text-[11px] font-bold transition-colors cursor-pointer disabled:opacity-50 ${aiSecondaryBtnClass}`}
                          >
                            <KeyRound className="h-3.5 w-3.5 shrink-0" />
                            <span className="truncate">Clave / PIN</span>
                          </button>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => void handleRevokeSession(admin)}
                            className="inline-flex min-h-[40px] sm:min-h-[36px] items-center justify-center gap-1 rounded-xl border border-amber-500/35 bg-amber-500/12 px-2.5 py-1.5 text-[11px] font-bold text-amber-800 hover:bg-amber-500/20 transition-colors cursor-pointer disabled:opacity-50"
                          >
                            <LogOut className="h-3.5 w-3.5 shrink-0" />
                            <span className="truncate">Expulsar sesión</span>
                          </button>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => void handleToggleAccountActive(admin)}
                            className={`inline-flex min-h-[40px] sm:min-h-[36px] items-center justify-center gap-1 rounded-xl border px-2.5 py-1.5 text-[11px] font-bold transition-colors cursor-pointer disabled:opacity-50 ${
                              admin.active
                                ? 'border-rose-500/30 bg-rose-500/10 text-rose-700 hover:bg-rose-500/18'
                                : 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 hover:bg-emerald-500/18'
                            }`}
                          >
                            <Power className="h-3.5 w-3.5 shrink-0" />
                            <span>{admin.active ? 'Desactivar' : 'Activar'}</span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* Filterable Non-Admin Accounts */}
          {roleFilter !== 'admin' && roleFilter !== 'lider' && (
            <div className="dsb-glass rounded-[22px] p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-serif text-base font-bold text-[#22150E]">
                  Equipo Operativo ({filteredNonAdmins.length})
                </h3>
                {totalNonAdminPages > 1 && (
                  <div className="flex items-center gap-1.5 text-xs">
                    <button
                      type="button"
                      disabled={otherAccountsPage <= 1}
                      onClick={() => setOtherAccountsPage((p) => Math.max(1, p - 1))}
                      aria-label="Página anterior"
                      data-preserve-surface={isAiRainbow || isAiCustomHex ? 'true' : undefined}
                      style={aiSecondaryBtnStyle}
                      className={`flex h-8 w-8 items-center justify-center rounded-lg disabled:opacity-40 cursor-pointer ${aiSecondaryBtnClass}`}
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </button>
                    <span className="font-mono text-[11px] font-semibold text-[#594133]">
                      {Math.min(otherAccountsPage, totalNonAdminPages)} / {totalNonAdminPages}
                    </span>
                    <button
                      type="button"
                      disabled={otherAccountsPage >= totalNonAdminPages}
                      onClick={() => setOtherAccountsPage((p) => Math.min(totalNonAdminPages, p + 1))}
                      aria-label="Página siguiente"
                      data-preserve-surface={isAiRainbow || isAiCustomHex ? 'true' : undefined}
                      style={aiSecondaryBtnStyle}
                      className={`flex h-8 w-8 items-center justify-center rounded-lg disabled:opacity-40 cursor-pointer ${aiSecondaryBtnClass}`}
                    >
                      <ChevronRight className="h-4 w-4" />
                    </button>
                  </div>
                )}
              </div>

              {pagedNonAdmins.length === 0 ? (
                <p className="text-xs text-[#6B5447] py-3 text-center">
                  No hay cuentas operativas que coincidan con el filtro.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {pagedNonAdmins.map((acc) => {
                    const roleBadge = getRoleBadgeMeta(acc.role);
                    const isBusy = busyAccountId === acc.id || reassigningLeaderId === acc.id;
                    const currentLeaderInfo = resolveAccountLeaderName(acc);
                    const currentLeaderId = acc.leaderAccountId || '';
                    const selectedLeaderId =
                      acc.id in selectedLeaderTargets ? selectedLeaderTargets[acc.id] : currentLeaderId;
                    const leaderUnchanged = selectedLeaderId === currentLeaderId;
                    const targetLeaderName = selectedLeaderId
                      ? leaderNameById.get(selectedLeaderId) || selectedLeaderId
                      : acc.role === 'telemarketing'
                        ? 'Global (Todos los Propietarios y Distribuidores)'
                        : 'Sin organización asignada';

                    return (
                      <div
                        key={acc.id}
                        className="dsb-glass-subtle min-w-0 max-w-full flex flex-col gap-2.5 rounded-2xl border border-white/15 px-3.5 py-3"
                      >
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 min-w-0">
                          <div className="flex flex-wrap sm:flex-nowrap items-start sm:items-center gap-2 sm:gap-3 min-w-0 flex-1">
                            <span
                              data-dsb-role-label={acc.role}
                              className={`inline-flex items-center gap-1.5 font-role-fraktur text-[18px] leading-none shrink-0 ${roleBadge.className}`}
                            >
                              <RoleSymbolSvg
                                role={acc.role}
                                className="w-5 h-5 shrink-0 drop-shadow-[0_2px_4px_rgba(0,0,0,0.22)]"
                                animated={false}
                              />
                              {roleBadge.label}
                            </span>
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap min-w-0">
                                <span className="text-xs sm:text-sm font-bold text-[#22150E] break-words">
                                  {acc.displayName}
                                </span>
                                <span className="font-mono text-[11px] text-[#6B5447] break-all">
                                  @{acc.username}
                                </span>
                                <span className="rounded bg-black/5 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[#594133] break-all">
                                  {acc.tag}
                                </span>
                                <span
                                  className={`inline-flex max-w-full flex-wrap items-baseline gap-1 text-[11.5px] font-bold ${
                                    currentLeaderInfo.isGlobal
                                      ? 'text-[#0B4F6C]'
                                      : currentLeaderInfo.isUnassigned
                                        ? 'text-[#8A5610]'
                                        : currentLeaderInfo.leaderRole === 'lider'
                                          ? 'text-[#6D28D9]'
                                          : 'text-[#8B0018]'
                                  }`}
                                >
                                  <span
                                    data-dsb-role-label={currentLeaderInfo.leaderRole}
                                    className="font-role-fraktur text-[16px] leading-none"
                                  >
                                    {currentLeaderInfo.leaderRole === 'lider'
                                      ? 'Propietario'
                                      : 'Distribuidor'}
                                  </span>
                                  <span className="break-words">: {currentLeaderInfo.label}</span>
                                </span>
                              </div>
                            </div>
                          </div>

                          <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-1.5 w-full sm:w-auto shrink-0">
                            <button
                              type="button"
                              disabled={isBusy || revealingPasswordId === acc.id}
                              onClick={() => void handleToggleRevealPassword(acc)}
                              data-preserve-surface={
                                acc.id in revealedPasswords || isAiRainbow || isAiCustomHex
                                  ? 'true'
                                  : undefined
                              }
                              style={
                                acc.id in revealedPasswords ? aiPrimaryBtnStyle : aiSecondaryBtnStyle
                              }
                              className={`inline-flex min-h-[40px] sm:min-h-[34px] items-center justify-center gap-1 rounded-xl px-2.5 py-1 text-[11px] font-bold transition-colors cursor-pointer disabled:opacity-50 ${
                                acc.id in revealedPasswords ? aiPrimaryBtnClass : aiSecondaryBtnClass
                              }`}
                            >
                              {revealingPasswordId === acc.id ? (
                                <RefreshCw className="h-3 w-3 shrink-0 animate-spin" />
                              ) : acc.id in revealedPasswords ? (
                                <EyeOff className="h-3 w-3 shrink-0" />
                              ) : (
                                <Eye className="h-3 w-3 shrink-0" />
                              )}
                              {acc.id in revealedPasswords ? 'Ocultar' : 'Ver clave'}
                            </button>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => openEditCredentialsModal(acc)}
                              data-preserve-surface={isAiRainbow || isAiCustomHex ? 'true' : undefined}
                              style={aiSecondaryBtnStyle}
                              className={`inline-flex min-h-[40px] sm:min-h-[34px] items-center justify-center gap-1 rounded-xl px-2.5 py-1 text-[11px] font-bold cursor-pointer disabled:opacity-50 ${aiSecondaryBtnClass}`}
                            >
                              <KeyRound className="h-3 w-3 shrink-0" />
                              Clave
                            </button>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => void handleRevokeSession(acc)}
                              className="inline-flex min-h-[40px] sm:min-h-[34px] items-center justify-center gap-1 rounded-xl border border-amber-500/30 bg-amber-500/10 px-2.5 py-1 text-[11px] font-bold text-amber-800 hover:bg-amber-500/18 cursor-pointer disabled:opacity-50"
                            >
                              <LogOut className="h-3 w-3 shrink-0" />
                              Expulsar
                            </button>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => void handleToggleAccountActive(acc)}
                              className={`inline-flex min-h-[40px] sm:min-h-[34px] items-center justify-center gap-1 rounded-xl border px-2.5 py-1 text-[11px] font-bold cursor-pointer disabled:opacity-50 ${
                                acc.active
                                  ? 'border-rose-500/30 bg-rose-500/10 text-rose-700 hover:bg-rose-500/18'
                                  : 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 hover:bg-emerald-500/18'
                              }`}
                            >
                              <Power className="h-3 w-3 shrink-0" />
                              {acc.active ? 'Desactivar' : 'Activar'}
                            </button>
                          </div>
                        </div>

                        {renderRevealedPasswordRow(acc.id)}

                        {/* Rapid-Lead Alert Bypass Toggle (Vendedores only · AI Manager exclusive) */}
                        {acc.role === 'vendedor' && (() => {
                          const rapidBypassEnabled = Boolean(acc.rapidLeadAlertBypass);
                          const isTogglingBypass = togglingRapidLeadBypassId === acc.id;
                          return (
                            <div
                              className={`rounded-xl border px-3 py-2.5 flex items-center justify-between gap-2.5 min-w-0 transition-colors ${
                                rapidBypassEnabled
                                  ? 'border-emerald-500/35 bg-emerald-500/10'
                                  : 'border-slate-400/25 bg-black/[0.03]'
                              }`}
                            >
                              <div className="min-w-0 flex-1 space-y-1">
                                <div className="flex items-center gap-1.5 flex-wrap min-w-0">
                                  <BellOff className="h-3.5 w-3.5 shrink-0 text-[#8A5610]" />
                                  <span className="text-[11.5px] font-bold text-[#22150E] break-words">
                                    Bypass alertas rápidas
                                  </span>
                                </div>
                                <span
                                  className={`inline-flex max-w-full flex-wrap items-center gap-1.5 rounded-full border px-2 py-0.5 text-[10px] font-bold leading-snug ${
                                    rapidBypassEnabled
                                      ? 'border-emerald-500/40 bg-emerald-500/14 text-emerald-700'
                                      : 'border-slate-400/35 bg-slate-500/12 text-slate-600'
                                  }`}
                                >
                                  <span
                                    className={`h-1.5 w-1.5 shrink-0 rounded-full ${
                                      rapidBypassEnabled ? 'bg-emerald-500' : 'bg-slate-400'
                                    }`}
                                  />
                                  <span className="min-w-0 break-words">
                                    {rapidBypassEnabled
                                      ? 'Activo · Solo AI Manager'
                                      : 'Normal (notifica al Propietario)'}
                                  </span>
                                </span>
                              </div>

                              <button
                                type="button"
                                role="switch"
                                aria-checked={rapidBypassEnabled}
                                aria-label={`Bypass alertas rápidas para ${acc.displayName}`}
                                disabled={isTogglingBypass || isBusy}
                                onClick={() => void handleToggleRapidLeadBypass(acc)}
                                data-preserve-surface="true"
                                style={
                                  rapidBypassEnabled && (isAiRainbow || isAiCustomHex)
                                    ? aiPrimaryBtnStyle
                                    : undefined
                                }
                                className={`relative inline-flex h-7 w-13 shrink-0 items-center rounded-full border transition-all cursor-pointer disabled:opacity-60 ${
                                  rapidBypassEnabled
                                    ? isAiRainbow || isAiCustomHex
                                      ? aiPrimaryBtnClass
                                      : 'border-[#F5D67B]/75 bg-gradient-to-r from-[#047857] via-[#059669] to-[#C8962E] shadow-[0_4px_14px_-3px_rgba(16,185,129,0.55)]'
                                    : isDark
                                      ? 'border-white/15 bg-white/10'
                                      : 'border-stone-300 bg-stone-200'
                                }`}
                              >
                                <span
                                  className={`inline-block h-5 w-5 transform rounded-full bg-white shadow-md transition-transform ${
                                    rapidBypassEnabled ? 'translate-x-7' : 'translate-x-1'
                                  }`}
                                />
                              </button>
                            </div>
                          );
                        })()}

                        {/* 1-Click Leader Reassignment Control */}
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-2 border-t border-[#C8962E]/15 min-w-0">
                          <span className="text-[11px] font-semibold text-[#6B5447] min-w-0 break-words">
                            {acc.role === 'vendedor'
                              ? 'Reasignar organización de Propietario / Distribuidor (cascada a embajadores, prospectos y QRs):'
                              : 'Asignación de Propietario / Distribuidor (o Global para todos):'}
                          </span>
                          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 sm:gap-1.5 w-full sm:w-auto min-w-0 shrink-0">
                            <DsbSelect
                              ariaLabel={`Propietario o Distribuidor destino para ${acc.displayName}`}
                              disabled={isBusy}
                              value={selectedLeaderId}
                              onChange={(val) =>
                                setSelectedLeaderTargets((prev) => ({
                                  ...prev,
                                  [acc.id]: val,
                                }))
                              }
                              searchable
                              size="sm"
                              className="w-full sm:w-auto sm:min-w-[210px] min-w-0"
                              options={[
                                {
                                  value: '',
                                  label:
                                    acc.role === 'telemarketing'
                                      ? 'Global (Todos los Propietarios y Distribuidores)'
                                      : 'Sin organización específica',
                                },
                                ...adminAccounts.map((leader) => ({
                                  value: leader.id,
                                  label: `[${leader.role === 'lider' ? 'Propietario' : 'Distribuidor'}] ${leader.displayName} (@${leader.username})${leader.active ? '' : ' · Inactivo'}`,
                                })),
                              ]}
                            />
                            <button
                              type="button"
                              disabled={isBusy || leaderUnchanged}
                              onClick={() =>
                                setConfirmLeaderReassign({
                                  account: acc,
                                  targetLeaderId: selectedLeaderId || null,
                                  targetLeaderName,
                                  currentLeaderName: currentLeaderInfo.label,
                                })
                              }
                              data-preserve-surface={!leaderUnchanged && !isBusy ? 'true' : undefined}
                              data-dsb-disabled-control={leaderUnchanged || isBusy ? 'true' : undefined}
                              style={!leaderUnchanged && !isBusy ? aiPrimaryBtnStyle : undefined}
                              className={`inline-flex min-h-[42px] sm:min-h-[36px] w-full sm:w-auto shrink-0 items-center justify-center gap-1.5 rounded-xl px-3 py-1.5 sm:py-1 text-[11px] font-bold transition-all ${
                                leaderUnchanged || isBusy
                                  ? 'border border-stone-300/80 bg-stone-100/80 text-stone-500 cursor-not-allowed'
                                  : `${aiPrimaryBtnClass} hover:brightness-105 cursor-pointer`
                              }`}
                            >
                              <ArrowRightLeft className="h-3 w-3 shrink-0" />
                              Reasignar
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* SUB-TAB 3: EMBAJADORES Y TRASPASOS */}
      {activeSubTab === 'embajadores_transfer' && (
        <div className="space-y-4">
          {/* Header & Explanation Card */}
          <div className="dsb-glass rounded-[22px] p-4 sm:p-5 space-y-3.5">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
              <div className="flex items-start gap-3 min-w-0">
                <div
                  data-preserve-surface={isAiRainbow || isAiCustomHex ? 'true' : undefined}
                  style={aiAccentChipStyle}
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${aiAccentChipClass}`}
                >
                  <ArrowRightLeft className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="font-serif text-base sm:text-lg font-bold text-[#22150E]">
                      Embajadores y Traspasos
                    </h3>
                    <span
                      data-preserve-surface={isAiRainbow || isAiCustomHex ? 'true' : undefined}
                      style={aiAccentChipStyle}
                      className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider tabular-nums ${aiAccentChipClass}`}
                    >
                      {embajadorRows.length}{' '}
                      {embajadorRows.length === 1 ? 'embajador' : 'embajadores'}
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-[#6B5447] leading-relaxed">
                    Mueve cualquier Embajador a otro Propietario, Distribuidor o a un Vendedor ligado a ese equipo en 1 clic. Todos sus prospectos históricos y códigos QR pasarán automáticamente al destino.
                  </p>
                </div>
              </div>

              <span className="inline-flex self-start shrink-0 items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/12 px-3 py-1 text-[11px] font-bold text-emerald-700">
                <UserCheck className="h-3.5 w-3.5 shrink-0" />
                Traspaso directo · 0 claves
              </span>
            </div>

            {/* Crisp Emerald/Gold Transfer Success Banner */}
            <AnimatePresence>
              {transferBanner && (
                <motion.div
                  initial={{ opacity: 0, y: -6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  role="status"
                  className="rounded-2xl border border-emerald-500/35 bg-emerald-50 px-3.5 py-3 flex items-start justify-between gap-3"
                >
                  <div className="flex items-start gap-2.5 min-w-0">
                    <CheckCircle2 className="h-4 w-4 mt-0.5 shrink-0 text-emerald-700" />
                    <div className="min-w-0 space-y-1.5">
                      <p className="text-xs font-bold text-emerald-800 leading-snug break-words">
                        {transferBanner.message}
                      </p>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="rounded-full border border-[#C8962E]/35 bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-[#8A5610] tabular-nums">
                          {transferBanner.movedLeadsCount}{' '}
                          {transferBanner.movedLeadsCount === 1 ? 'prospecto' : 'prospectos'} traspasados
                        </span>
                        <span className="rounded-full border border-[#C8962E]/35 bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-[#8A5610] tabular-nums">
                          {transferBanner.movedQrsCount}{' '}
                          {transferBanner.movedQrsCount === 1 ? 'QR' : 'QRs'} traspasados
                        </span>
                        <span className="text-[10.5px] font-semibold text-emerald-700">
                          {transferBanner.previousOwnerName} → {transferBanner.newOwnerName}
                        </span>
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setTransferBanner(null)}
                    aria-label="Cerrar confirmación de traspaso"
                    className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-emerald-700 hover:bg-emerald-100 transition-colors cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Compact Search & Vendedor Filter Toolbar */}
            {embajadorRows.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 pt-0.5">
                <div className="relative sm:col-span-7 min-w-0">
                  <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#8A5610]" />
                  <input
                    type="text"
                    value={embajadorSearch}
                    onChange={(e) => setEmbajadorSearch(e.target.value)}
                    placeholder="Buscar Embajador por nombre o código QR..."
                    aria-label="Buscar Embajador por nombre o código QR"
                    className="w-full min-h-[42px] rounded-xl border border-[#C8962E]/25 bg-white/80 pl-9 pr-9 py-2 text-base sm:text-xs text-[#22150E] placeholder:text-[#6B5447] focus:border-[#C8962E] focus:outline-none"
                  />
                  {embajadorSearch && (
                    <button
                      type="button"
                      onClick={() => setEmbajadorSearch('')}
                      aria-label="Limpiar búsqueda de embajadores"
                      className="absolute right-1.5 top-1/2 -translate-y-1/2 flex h-7 w-7 items-center justify-center rounded-lg text-[#6B5447] hover:bg-black/5 cursor-pointer"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>

                <div className="relative sm:col-span-5 min-w-0 flex items-center gap-2">
                  <div className="relative flex-1 min-w-0">
                    <Filter className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 z-10 h-3.5 w-3.5 text-[#8A5610]" />
                    <DsbSelect
                      ariaLabel="Filtrar por vendedor actual"
                      value={embajadorOwnerFilter}
                      onChange={setEmbajadorOwnerFilter}
                      searchable
                      size="sm"
                      buttonClassName="pl-8"
                      options={[
                        { value: 'all', label: `Todos los vendedores (${embajadorRows.length})` },
                        { value: '__direct__', label: `Distribuidor Directo (${embajadorOwnerCounts.direct})` },
                        ...vendedorAccounts.map((v) => ({
                          value: v.id,
                          label: `${v.displayName} (${v.tag}) · ${embajadorOwnerCounts.byVendedorId.get(v.id) ?? 0}`,
                        })),
                      ]}
                    />
                  </div>

                  {(embajadorSearch.trim() || embajadorOwnerFilter !== 'all') && (
                    <button
                      type="button"
                      onClick={() => {
                        setEmbajadorSearch('');
                        setEmbajadorOwnerFilter('all');
                      }}
                      title="Limpiar filtros"
                      aria-label="Limpiar filtros de embajadores"
                      data-preserve-surface={isAiRainbow || isAiCustomHex ? 'true' : undefined}
                      style={aiSecondaryBtnStyle}
                      className={`inline-flex min-h-[42px] shrink-0 items-center justify-center rounded-xl px-3 text-xs font-bold transition-colors cursor-pointer ${aiSecondaryBtnClass}`}
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Embajadores List / Empty State */}
          <div className="dsb-glass rounded-[22px] p-4 sm:p-5 space-y-3">
            {embajadorRows.length === 0 ? (
              <div className="dsb-glass-subtle rounded-2xl border border-[#C8962E]/20 py-10 px-4 text-center space-y-2.5">
                <div
                  data-preserve-surface={isAiRainbow || isAiCustomHex ? 'true' : undefined}
                  style={aiAccentChipStyle}
                  className={`mx-auto flex h-12 w-12 items-center justify-center rounded-2xl ${aiAccentChipClass}`}
                >
                  <ArrowRightLeft className="h-5 w-5" />
                </div>
                <p className="font-serif text-base font-bold text-[#22150E]">
                  Aún no hay Embajadores creados
                </p>
                <p className="text-xs text-[#6B5447] max-w-md mx-auto leading-relaxed">
                  Cuando se registren Embajadores desde el Estudio QR o desde un Vendedor, aparecerán aquí para transferirlos en 1 clic junto con todos sus prospectos y códigos QR.
                </p>
              </div>
            ) : filteredEmbajadorRows.length === 0 ? (
              <div className="dsb-glass-subtle rounded-2xl border border-[#C8962E]/20 py-8 px-4 text-center space-y-2.5">
                <p className="text-sm font-bold text-[#22150E]">
                  No hay Embajadores que coincidan con tu búsqueda
                </p>
                <p className="text-xs text-[#6B5447]">
                  Ajusta el filtro de vendedor actual o limpia el texto de búsqueda.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setEmbajadorSearch('');
                    setEmbajadorOwnerFilter('all');
                  }}
                  data-preserve-surface={isAiRainbow || isAiCustomHex ? 'true' : undefined}
                  style={aiSecondaryBtnStyle}
                  className={`inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-bold transition-colors cursor-pointer ${aiSecondaryBtnClass}`}
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Restablecer filtros
                </button>
              </div>
            ) : (
              <>
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <span className="text-xs font-bold text-[#594133] tabular-nums">
                    Mostrando {pagedEmbajadorRows.length} de {filteredEmbajadorRows.length}{' '}
                    {filteredEmbajadorRows.length === 1 ? 'embajador' : 'embajadores'}
                    {filteredEmbajadorRows.length !== embajadorRows.length
                      ? ` (total ${embajadorRows.length})`
                      : ''}
                  </span>
                  {totalEmbajadorPages > 1 && (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={safeEmbajadoresPage <= 1}
                        onClick={() => setEmbajadoresPage((p) => Math.max(1, p - 1))}
                        aria-label="Página anterior de embajadores"
                        data-preserve-surface={isAiRainbow || isAiCustomHex ? 'true' : undefined}
                        style={aiSecondaryBtnStyle}
                        className={`flex h-8 w-8 items-center justify-center rounded-lg disabled:opacity-40 cursor-pointer ${aiSecondaryBtnClass}`}
                      >
                        <ChevronLeft className="h-4 w-4" />
                      </button>
                      <span className="font-mono text-[11px] font-bold text-[#594133] tabular-nums">
                        {safeEmbajadoresPage} / {totalEmbajadorPages}
                      </span>
                      <button
                        type="button"
                        disabled={safeEmbajadoresPage >= totalEmbajadorPages}
                        onClick={() =>
                          setEmbajadoresPage((p) => Math.min(totalEmbajadorPages, p + 1))
                        }
                        aria-label="Página siguiente de embajadores"
                        data-preserve-surface={isAiRainbow || isAiCustomHex ? 'true' : undefined}
                        style={aiSecondaryBtnStyle}
                        className={`flex h-8 w-8 items-center justify-center rounded-lg disabled:opacity-40 cursor-pointer ${aiSecondaryBtnClass}`}
                      >
                        <ChevronRight className="h-4 w-4" />
                      </button>
                    </div>
                  )}
                </div>

                <div className="space-y-2.5">
                  {pagedEmbajadorRows.map((row) => {
                    const { embajador, owner, leadsCount, qrCount, visitsCount, ordenesCount } = row;
                    const currentOwnerId = owner.accountId || '';
                    const ownerAccForCurrent = currentOwnerId
                      ? allAccounts.find((a) => a.id === currentOwnerId)
                      : null;
                    const currentLeaderId =
                      embajador.leaderAccountId || ownerAccForCurrent?.leaderAccountId || '';
                    const selectedLeaderId =
                      embajador.id in selectedEmbajadorLeaders
                        ? selectedEmbajadorLeaders[embajador.id]
                        : currentLeaderId;
                    const selectedTarget =
                      embajador.id in selectedTargets
                        ? selectedTargets[embajador.id]
                        : currentOwnerId;
                    const selectedLeaderMeta = selectedLeaderId
                      ? leaderMetaById.get(selectedLeaderId)
                      : undefined;
                    const vendedoresForSelectedLeader = selectedLeaderId
                      ? vendedorAccounts.filter(
                          (v) => (v.leaderAccountId || '') === selectedLeaderId
                        )
                      : vendedorAccounts;
                    const isUnchanged =
                      selectedTarget === currentOwnerId && selectedLeaderId === currentLeaderId;
                    const isSubmittingThis = transferringId === embajador.id;
                    const isDisabled = isUnchanged || transferringId !== null;

                    return (
                      <div
                        key={embajador.id}
                        className="dsb-glass-subtle rounded-2xl border border-[#C8962E]/22 p-3.5 flex flex-col lg:flex-row lg:items-center justify-between gap-3"
                      >
                        {/* Left side: Avatar + identity + current owner + compact metric chips */}
                        <div className="flex items-start gap-3 min-w-0 flex-1">
                          <AmbassadorAvatar
                            name={embajador.name}
                            avatarUrl={embajador.avatarUrl}
                            emoji={embajador.emoji}
                            size="md"
                            ring="gold"
                          />
                          <div className="min-w-0 flex-1 space-y-1.5">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="text-sm font-bold text-[#22150E] break-words">
                                {embajador.name}
                              </span>
                              <span
                                data-dsb-role-label="embajador"
                                className="inline-flex items-center gap-1 font-role-fraktur text-[18px] leading-none text-[#8A5610]"
                              >
                                <Sparkles className="h-3.5 w-3.5 shrink-0" />
                                Embajador
                              </span>
                              <span className="inline-flex items-center gap-1 rounded-md border border-[#C8962E]/35 bg-amber-50 px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#8A5610]">
                                <QrCode className="h-2.5 w-2.5 shrink-0" />
                                {embajador.code}
                              </span>
                              <span
                                className={`rounded-full px-2 py-0.5 text-[10px] font-bold border ${
                                  embajador.active
                                    ? 'border-emerald-500/30 bg-emerald-50 text-emerald-700'
                                    : 'border-rose-500/30 bg-rose-50 text-rose-700'
                                }`}
                              >
                                {embajador.active ? 'Activo' : 'Pausado'}
                              </span>
                            </div>

                            {/* Current hierarchy chain: Distribuidor → Vendedor */}
                            <div className="flex items-center gap-1.5 flex-wrap">
                              {(() => {
                                const ownerAcc = owner.accountId
                                  ? allAccounts.find((a) => a.id === owner.accountId)
                                  : null;
                                const resolvedLeaderId =
                                  embajador.leaderAccountId || ownerAcc?.leaderAccountId || null;
                                const leaderMeta = resolvedLeaderId
                                  ? leaderMetaById.get(resolvedLeaderId)
                                  : undefined;
                                const embLeaderName =
                                  embajador.leaderName ||
                                  leaderMeta?.name ||
                                  ownerAcc?.leaderName ||
                                  null;
                                const embLeaderRole = leaderMeta?.role ?? 'admin';
                                return (
                                  <>
                                    {embLeaderName && (
                                      <span
                                        className={`inline-flex items-baseline gap-1 text-xs font-bold ${
                                          embLeaderRole === 'lider' ? 'text-[#6D28D9]' : 'text-[#8B0018]'
                                        }`}
                                      >
                                        <span
                                          data-dsb-role-label={embLeaderRole}
                                          className="font-role-fraktur text-[16px] leading-none"
                                        >
                                          {embLeaderRole === 'lider' ? 'Propietario' : 'Distribuidor'}
                                        </span>
                                        <span>: {embLeaderName}</span>
                                        {!owner.isDirect && <span className="opacity-65">→</span>}
                                      </span>
                                    )}
                                    <span
                                      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${
                                        owner.isDirect
                                          ? 'border-amber-300 bg-amber-50 text-[#8A5610]'
                                          : 'border-emerald-500/30 bg-emerald-50 text-emerald-800'
                                      }`}
                                    >
                                      {owner.isDirect
                                        ? embLeaderName
                                          ? `${embLeaderRole === 'lider' ? 'Propietario' : 'Distribuidor'} Directo (${embLeaderName})`
                                          : 'Directo (Propietario / Distribuidor)'
                                        : `Vendedor: ${owner.name}${owner.tag ? ` (${owner.tag})` : ''}`}
                                    </span>
                                  </>
                                );
                              })()}
                            </div>

                            {/* Compact metric chips */}
                            <div className="flex flex-wrap items-center gap-1.5 text-[10.5px] font-semibold tabular-nums">
                              <span className="rounded-lg border border-slate-200 bg-white/70 px-2 py-0.5 text-[#594133]">
                                <strong className="font-bold text-[#22150E]">{leadsCount}</strong>{' '}
                                prospectos
                              </span>
                              <span className="rounded-lg border border-slate-200 bg-white/70 px-2 py-0.5 text-[#594133]">
                                <strong className="font-bold text-[#22150E]">{qrCount}</strong>{' '}
                                QRs
                              </span>
                              <span className="rounded-lg border border-slate-200 bg-white/70 px-2 py-0.5 text-[#594133]">
                                <strong className="font-bold text-[#22150E]">{visitsCount}</strong>{' '}
                                visitas
                              </span>
                              <span className="rounded-lg border border-slate-200 bg-white/70 px-2 py-0.5 text-[#594133]">
                                <strong className="font-bold text-[#22150E]">{ordenesCount}</strong>{' '}
                                órdenes
                              </span>
                            </div>
                          </div>
                        </div>

                        {/* Right side: 2-step Propietario/Distribuidor -> Linked Vendedor cascade + 1-click Transferir */}
                        <div className="flex flex-col gap-2 shrink-0 lg:min-w-[360px] pt-2 lg:pt-0 border-t lg:border-t-0 border-[#C8962E]/15">
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            <DsbSelect
                              ariaLabel={`Propietario o Distribuidor destino para ${embajador.name}`}
                              disabled={transferringId !== null}
                              value={selectedLeaderId}
                              onChange={(nextLeaderId) => {
                                setSelectedEmbajadorLeaders((prev) => ({
                                  ...prev,
                                  [embajador.id]: nextLeaderId,
                                }));
                                // Reset Vendedor selection to Directo when switching Propietario/Distribuidor
                                setSelectedTargets((prev) => ({
                                  ...prev,
                                  [embajador.id]: '',
                                }));
                              }}
                              searchable
                              size="sm"
                              className="w-full"
                              placeholder="Propietario / Distribuidor..."
                              options={adminAccounts.map((leader) => ({
                                value: leader.id,
                                label: `[${leader.role === 'lider' ? 'Propietario' : 'Distribuidor'}] ${leader.displayName}${leader.active ? '' : ' · Inactivo'}`,
                              }))}
                            />

                            <DsbSelect
                              ariaLabel={`Vendedor destino para ${embajador.name}`}
                              disabled={transferringId !== null}
                              value={selectedTarget}
                              onChange={(val) =>
                                setSelectedTargets((prev) => ({
                                  ...prev,
                                  [embajador.id]: val,
                                }))
                              }
                              searchable
                              size="sm"
                              className="w-full"
                              options={[
                                {
                                  value: '',
                                  label: selectedLeaderMeta
                                    ? `Directo de ${selectedLeaderMeta.name} (sin vendedor)`
                                    : 'Directo (sin vendedor)',
                                },
                                ...vendedoresForSelectedLeader.map((v) => ({
                                  value: v.id,
                                  label: `${v.displayName} (${v.tag})${v.active ? '' : ' · Inactivo'}`,
                                })),
                              ]}
                            />
                          </div>

                          <button
                            type="button"
                            disabled={isDisabled}
                            onClick={() =>
                              void handleReassignEmbajador(
                                embajador.id,
                                selectedTarget ? selectedTarget : null,
                                selectedLeaderId ? selectedLeaderId : null
                              )
                            }
                            data-preserve-surface={!isDisabled ? 'true' : undefined}
                            data-dsb-disabled-control={isDisabled ? 'true' : undefined}
                            style={!isDisabled ? aiPrimaryBtnStyle : undefined}
                            className={`inline-flex min-h-[42px] sm:min-h-[38px] w-full shrink-0 items-center justify-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition-all ${
                              isDisabled
                                ? 'border border-stone-300/80 bg-stone-100/80 text-stone-500 cursor-not-allowed'
                                : `${aiPrimaryBtnClass} hover:brightness-105 cursor-pointer`
                            }`}
                          >
                            {isSubmittingThis ? (
                              <RefreshCw className="h-3.5 w-3.5 animate-spin shrink-0" />
                            ) : (
                              <ArrowRightLeft className="h-3.5 w-3.5 shrink-0" />
                            )}
                            <span>{isSubmittingThis ? 'Transfiriendo...' : 'Transferir Embajador'}</span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {totalEmbajadorPages > 1 && (
                  <div className="pt-2.5 border-t border-[#C8962E]/15 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-[#6B5447] tabular-nums">
                      Página {safeEmbajadoresPage} de {totalEmbajadorPages} ·{' '}
                      {filteredEmbajadorRows.length}{' '}
                      {filteredEmbajadorRows.length === 1 ? 'embajador' : 'embajadores'}
                    </span>
                    <div className="flex items-center justify-between sm:justify-end gap-1.5">
                      <button
                        type="button"
                        disabled={safeEmbajadoresPage <= 1}
                        onClick={() => setEmbajadoresPage((p) => Math.max(1, p - 1))}
                        data-preserve-surface={isAiRainbow || isAiCustomHex ? 'true' : undefined}
                        style={aiSecondaryBtnStyle}
                        className={`inline-flex min-h-[36px] items-center gap-1 rounded-xl px-3 py-1 text-xs font-bold cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${aiSecondaryBtnClass}`}
                      >
                        <ChevronLeft className="h-3.5 w-3.5" />
                        Anterior
                      </button>
                      <button
                        type="button"
                        disabled={safeEmbajadoresPage >= totalEmbajadorPages}
                        onClick={() =>
                          setEmbajadoresPage((p) => Math.min(totalEmbajadorPages, p + 1))
                        }
                        data-preserve-surface={isAiRainbow || isAiCustomHex ? 'true' : undefined}
                        style={aiSecondaryBtnStyle}
                        className={`inline-flex min-h-[36px] items-center gap-1 rounded-xl px-3 py-1 text-xs font-bold cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${aiSecondaryBtnClass}`}
                      >
                        Siguiente
                        <ChevronRight className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      )}

      {/* SUB-TAB: GOOGLE CALENDAR · CITAS Y NOTIFICACIONES MÓVILES */}
      {activeSubTab === 'google_calendar' && (
        <div className="space-y-4">
          {/* Header & Live Server Credential Status */}
          <div className="dsb-glass rounded-[22px] p-4 sm:p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
              <div className="flex items-start gap-3 min-w-0">
                <div
                  data-dsb-icon-tile="amber"
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-amber-200 bg-amber-100/85 text-amber-800"
                >
                  <Calendar className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="font-serif text-base sm:text-lg font-bold text-[#22150E] break-words">
                      Google Calendar · Citas y Notificaciones Móviles
                    </h3>
                    <span
                      data-preserve-surface={isAiRainbow || isAiCustomHex ? 'true' : undefined}
                      style={aiAccentChipStyle}
                      className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${aiAccentChipClass}`}
                    >
                      Exclusivo AI Manager
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-[#6B5447] leading-relaxed">
                    Sincroniza automáticamente cada cita agendada con Google Calendar para disparar alertas push en el celular del Propietario o Distribuidor.
                  </p>
                </div>
              </div>

              <button
                type="button"
                disabled={loadingGcal}
                onClick={() => void loadGcalStatus()}
                data-preserve-surface={isAiRainbow || isAiCustomHex ? 'true' : undefined}
                style={aiSecondaryBtnStyle}
                className={`inline-flex min-h-[38px] self-start shrink-0 items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold transition-colors cursor-pointer disabled:opacity-60 ${aiSecondaryBtnClass}`}
              >
                <RefreshCw className={`h-3.5 w-3.5 ${loadingGcal ? 'animate-spin' : ''}`} />
                {loadingGcal ? 'Verificando...' : 'Verificar conexión'}
              </button>
            </div>

            {gcalLoadError && (
              <div className="flex items-start gap-2 rounded-xl border border-rose-500/35 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-800">
                <AlertTriangle className="h-4 w-4 shrink-0 text-rose-600 mt-0.5" />
                <span className="min-w-0 break-words">{gcalLoadError}</span>
              </div>
            )}

            {/* Credential Status Card */}
            {gcalStatus?.configured ? (
              <div className="rounded-2xl border border-emerald-500/35 bg-emerald-50 p-3.5 sm:p-4 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/35 bg-emerald-100/80 px-2.5 py-1 text-xs font-bold text-emerald-800">
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                    Google Cloud conectado
                  </span>
                  <span className="text-[11px] font-semibold text-emerald-800">
                    Service Account lista para sincronizar
                  </span>
                </div>

                {gcalStatus.serviceAccountEmail && (
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-xl border border-emerald-500/25 bg-white/80 px-3 py-2">
                    <div className="min-w-0 flex-1">
                      <span className="block text-[10px] font-bold uppercase tracking-wider text-[#6B5447]">
                        Correo Service Account
                      </span>
                      <code className="block font-mono text-xs font-bold text-[#22150E] break-all select-all">
                        {gcalStatus.serviceAccountEmail}
                      </code>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        void handleCopyGcalServiceEmail(gcalStatus.serviceAccountEmail!)
                      }
                      className="inline-flex min-h-[38px] sm:min-h-[34px] shrink-0 items-center justify-center gap-1.5 rounded-xl border border-emerald-500/35 bg-emerald-50 hover:bg-emerald-100 px-3 py-1.5 text-xs font-bold text-emerald-800 transition-colors cursor-pointer"
                    >
                      {copiedGcalEmail ? (
                        <>
                          <Check className="h-3.5 w-3.5 shrink-0" />
                          Copiado
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5 shrink-0" />
                          Copiar correo
                        </>
                      )}
                    </button>
                  </div>
                )}

                <p className="text-[11.5px] text-emerald-900 leading-snug">
                  Comparte el Google Calendar destino con este correo otorgando el permiso{' '}
                  <strong>«Hacer cambios en eventos»</strong> para recibir notificaciones móviles al instante.
                </p>
              </div>
            ) : (
              <div className="rounded-2xl border border-amber-500/35 bg-amber-50 p-3.5 sm:p-4 space-y-2.5">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/40 bg-amber-100/80 px-2.5 py-1 text-xs font-bold text-amber-900">
                    <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                    {loadingGcal && !gcalStatus
                      ? 'Consultando credenciales de Google Cloud...'
                      : 'Pendiente configurar Google Service Account en el servidor'}
                  </span>
                </div>
                <p className="text-xs text-amber-900 leading-snug">
                  Puedes dejar guardada la vinculación desde ahora. Para activar el envío en vivo sigue estos 3 pasos:
                </p>
                <ol className="space-y-1.5 text-xs text-amber-900 pl-1">
                  <li className="flex items-start gap-2">
                    <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-amber-200/75 font-mono text-[11px] font-extrabold text-amber-950">
                      1
                    </span>
                    <span className="min-w-0 break-words">
                      Crear una <strong>Service Account</strong> en Google Cloud Console y habilitar{' '}
                      <strong>Google Calendar API</strong>.
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-amber-200/75 font-mono text-[11px] font-extrabold text-amber-950">
                      2
                    </span>
                    <span className="min-w-0 break-words">
                      Pegar el JSON de credenciales en la variable de entorno{' '}
                      <code className="rounded bg-white/75 px-1.5 py-0.5 font-mono text-[11px] font-bold text-[#22150E] break-all">
                        GOOGLE_SERVICE_ACCOUNT_JSON
                      </code>{' '}
                      en el servidor (.env) y reiniciar el servicio.
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-amber-200/75 font-mono text-[11px] font-extrabold text-amber-950">
                      3
                    </span>
                    <span className="min-w-0 break-words">
                      Compartir el Google Calendar de <strong>Kevin y Karen</strong> (o el Propietario/Distribuidor) con el correo de la Service Account con permiso{' '}
                      <strong>«Hacer cambios en eventos»</strong>.
                    </span>
                  </li>
                </ol>
              </div>
            )}
          </div>

          {/* 2-Column Split: Per-Account Config Form + Linked Accounts Overview */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
            {/* Left: Per-Account Configuration Form */}
            <form
              onSubmit={handleSaveGcalLink}
              className="lg:col-span-7 dsb-glass rounded-[22px] p-4 sm:p-5 space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="min-w-0">
                  <h4 className="font-serif text-base font-bold text-[#22150E]">
                    Configurar Calendario por Cuenta
                  </h4>
                  <p className="text-[11px] text-[#6B5447]">
                    Selecciona cualquier Propietario o Distribuidor (KevinyKaren preseleccionado por defecto).
                  </p>
                </div>

                {/* Per-Account Status Pill */}
                {selectedGcalLink && selectedGcalLink.calendarId ? (
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-bold ${
                      selectedGcalLink.lastSyncStatus === 'error'
                        ? 'border-rose-500/35 bg-rose-50 text-rose-800'
                        : selectedGcalLink.enabled
                          ? 'border-emerald-500/35 bg-emerald-50 text-emerald-800'
                          : 'border-amber-500/35 bg-amber-50 text-amber-800'
                    }`}
                  >
                    <span
                      className={`h-2 w-2 rounded-full ${
                        selectedGcalLink.lastSyncStatus === 'error'
                          ? 'bg-rose-500'
                          : selectedGcalLink.enabled
                            ? 'bg-emerald-500'
                            : 'bg-amber-500'
                      }`}
                    />
                    {selectedGcalLink.lastSyncStatus === 'error'
                      ? 'Error en última sinc.'
                      : selectedGcalLink.enabled
                        ? 'Sincronización Activa'
                        : 'Vinculado (Pausado)'}
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-100 px-2.5 py-1 text-[11px] font-bold text-slate-600">
                    Sin vincular
                  </span>
                )}
              </div>

              {/* Account Selector */}
              <div className="space-y-1">
                <label
                  htmlFor="ai-gcal-account-select"
                  className="block text-xs font-bold text-[#594133]"
                >
                  Propietario / Distribuidor
                </label>
                <DsbSelect
                  id="ai-gcal-account-select"
                  ariaLabel="Seleccionar Propietario o Distribuidor para Google Calendar"
                  value={selectedGcalAccountId}
                  onChange={setSelectedGcalAccountId}
                  searchable
                  size="md"
                  placeholder="Seleccionar cuenta..."
                  options={adminAccounts.map((acc) => {
                    const link = effectiveGcalLinks[acc.id];
                    const linkedTag = link?.calendarId
                      ? link.enabled
                        ? ' · ✓ Conectado'
                        : ' · Pausado'
                      : '';
                    return {
                      value: acc.id,
                      label: `[${acc.role === 'lider' ? 'Propietario' : 'Distribuidor'}] ${acc.displayName} (@${acc.username})${linkedTag}`,
                    };
                  })}
                />
              </div>

              {/* Calendar ID / Gmail Input */}
              <div className="space-y-1">
                <label
                  htmlFor="ai-gcal-calendar-id"
                  className="block text-xs font-bold text-[#594133]"
                >
                  Correo Gmail / ID de Calendario
                </label>
                <input
                  id="ai-gcal-calendar-id"
                  type="text"
                  value={gcalCalendarId}
                  onChange={(e) => setGcalCalendarId(e.target.value)}
                  placeholder="Ej. kevinykaren@gmail.com o ID de calendario"
                  className="w-full min-h-[44px] rounded-xl border border-[#C8962E]/30 bg-white/80 px-3.5 py-2 text-base sm:text-sm text-[#22150E] placeholder:text-[#6B5447] focus:border-[#C8962E] focus:outline-none"
                />
                <p className="text-[11px] text-[#6B5447]">
                  Normalmente es el correo Gmail principal del calendario compartido (o el ID que termina en <code className="font-mono">@group.calendar.google.com</code>).
                </p>
              </div>

              {/* Reminder Push + Auto-Sync Toggle */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-stretch">
                <div className="space-y-1">
                  <label
                    htmlFor="ai-gcal-reminder-select"
                    className="flex items-center gap-1.5 text-xs font-bold text-[#594133]"
                  >
                    <BellRing className="h-3.5 w-3.5 text-[#8A5610] shrink-0" />
                    Recordatorio push en celular
                  </label>
                  <DsbSelect
                    id="ai-gcal-reminder-select"
                    ariaLabel="Recordatorio push en celular"
                    value={gcalReminderMinutes}
                    onChange={setGcalReminderMinutes}
                    size="md"
                    options={[
                      { value: '15', label: '15 min antes' },
                      { value: '30', label: '30 min antes' },
                      { value: '60', label: '1 hora antes' },
                      { value: '120', label: '2 horas antes' },
                    ]}
                  />
                </div>

                <div className="dsb-glass-subtle flex items-center justify-between gap-3 rounded-2xl border border-[#C8962E]/25 px-3.5 py-2.5">
                  <div className="min-w-0">
                    <span className="block text-xs font-bold text-[#22150E]">
                      Sincronizar citas automáticamente
                    </span>
                    <span className="block text-[10.5px] text-[#6B5447]">
                      {gcalEnabled ? 'Envío automático al agendar' : 'Pausado temporalmente'}
                    </span>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={gcalEnabled}
                    onClick={() => setGcalEnabled((prev) => !prev)}
                    data-preserve-surface={gcalEnabled ? 'true' : undefined}
                    className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full border transition-colors cursor-pointer ${
                      gcalEnabled
                        ? 'bg-emerald-600 border-emerald-700'
                        : 'bg-[#E5D7C4] border-[#CDBAA1]'
                    }`}
                  >
                    <span
                      data-preserve-surface="true"
                      className={`inline-block h-5 w-5 transform rounded-full bg-white shadow-sm transition-transform ${
                        gcalEnabled ? 'translate-x-6' : 'translate-x-1'
                      }`}
                    />
                  </button>
                </div>
              </div>

              {/* Last Sync Telemetry & Error Box */}
              {selectedGcalLink && (selectedGcalLink.lastSyncAt || selectedGcalLink.lastSyncStatus || selectedGcalLink.lastSyncError) && (
                <div className="dsb-glass-subtle rounded-2xl border border-[#C8962E]/20 p-3 space-y-2 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 font-semibold text-[#594133]">
                      <Clock className="h-3.5 w-3.5 text-[#8A5610] shrink-0" />
                      Última sincronización:{' '}
                      <strong className="text-[#22150E]">
                        {selectedGcalLink.lastSyncAt
                          ? (() => {
                              try {
                                return new Intl.DateTimeFormat('es-ES', {
                                  dateStyle: 'short',
                                  timeStyle: 'short',
                                }).format(new Date(selectedGcalLink.lastSyncAt));
                              } catch {
                                return selectedGcalLink.lastSyncAt;
                              }
                            })()
                          : 'Pendiente'}
                      </strong>
                    </span>

                    {selectedGcalLink.lastSyncStatus && (
                      <span
                        className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10.5px] font-bold uppercase tracking-wider ${
                          selectedGcalLink.lastSyncStatus === 'ok'
                            ? 'border-emerald-500/35 bg-emerald-50 text-emerald-800'
                            : 'border-rose-500/35 bg-rose-50 text-rose-800'
                        }`}
                      >
                        {selectedGcalLink.lastSyncStatus === 'ok' ? 'OK' : 'Error'}
                      </span>
                    )}
                  </div>

                  {selectedGcalLink.lastSyncError && (
                    <div className="flex items-start gap-2 rounded-xl border border-rose-500/30 bg-rose-50 px-3 py-2 text-[11.5px] font-semibold text-rose-800">
                      <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-rose-600 mt-0.5" />
                      <span className="min-w-0 break-words">
                        {selectedGcalLink.lastSyncError}
                      </span>
                    </div>
                  )}
                </div>
              )}

              {/* Action Buttons */}
              <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-2 pt-1">
                <button
                  type="submit"
                  disabled={!selectedGcalAccountId || savingGcal}
                  data-preserve-surface="true"
                  style={aiPrimaryBtnStyle}
                  className={`inline-flex min-h-[44px] sm:min-h-[40px] flex-1 sm:flex-none items-center justify-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold hover:brightness-105 transition-all cursor-pointer disabled:opacity-55 ${aiPrimaryBtnClass}`}
                >
                  <Save className="h-3.5 w-3.5 shrink-0" />
                  {savingGcal ? 'Guardando...' : 'Guardar vinculación'}
                </button>

                <button
                  type="button"
                  disabled={
                    !selectedGcalAccountId ||
                    savingGcal ||
                    syncingGcalMode !== null ||
                    !selectedGcalLink?.calendarId
                  }
                  onClick={() => void handleSyncGcal(false)}
                  data-preserve-surface={isAiRainbow || isAiCustomHex ? 'true' : undefined}
                  style={aiSecondaryBtnStyle}
                  className={`inline-flex min-h-[44px] sm:min-h-[40px] flex-1 sm:flex-none items-center justify-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition-colors cursor-pointer disabled:opacity-50 ${aiSecondaryBtnClass}`}
                >
                  <RefreshCw
                    className={`h-3.5 w-3.5 shrink-0 ${
                      syncingGcalMode === 'sync' ? 'animate-spin' : ''
                    }`}
                  />
                  {syncingGcalMode === 'sync' ? 'Sincronizando...' : 'Sincronizar citas ahora'}
                </button>

                <button
                  type="button"
                  disabled={
                    !selectedGcalAccountId ||
                    savingGcal ||
                    syncingGcalMode !== null ||
                    !selectedGcalLink?.calendarId
                  }
                  onClick={() => void handleSyncGcal(true)}
                  className="inline-flex min-h-[44px] sm:min-h-[40px] flex-1 sm:flex-none items-center justify-center gap-1.5 rounded-xl border border-emerald-500/35 bg-emerald-50 hover:bg-emerald-100 px-3.5 py-2 text-xs font-bold text-emerald-800 transition-colors cursor-pointer disabled:opacity-50"
                >
                  <CalendarCheck className="h-3.5 w-3.5 shrink-0" />
                  {syncingGcalMode === 'test' ? 'Enviando prueba...' : 'Enviar cita de prueba'}
                </button>
              </div>
            </form>

            {/* Right: Compact Overview List of All Propietarios & Distribuidores */}
            <div className="lg:col-span-5 dsb-glass rounded-[22px] p-4 sm:p-5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <h4 className="font-serif text-base font-bold text-[#22150E]">
                    Cuentas Vinculadas
                  </h4>
                  <p className="text-[11px] text-[#6B5447]">
                    Toca una cuenta para editar su calendario o sincronizar.
                  </p>
                </div>
                <span
                  data-preserve-surface={isAiRainbow || isAiCustomHex ? 'true' : undefined}
                  style={aiAccentChipStyle}
                  className={`rounded-full px-2.5 py-0.5 font-mono text-[11px] font-bold tabular-nums shrink-0 ${aiAccentChipClass}`}
                >
                  {activeGcalLinksCount}/{adminAccounts.length}
                </span>
              </div>

              {adminAccounts.length === 0 ? (
                <div className="dsb-glass-subtle rounded-2xl border border-[#C8962E]/20 p-6 text-center text-xs text-[#6B5447]">
                  No hay Propietarios ni Distribuidores registrados.
                </div>
              ) : (
                <div className="space-y-2 max-h-[460px] overflow-y-auto overscroll-contain pr-0.5">
                  {adminAccounts.map((acc) => {
                    const link = effectiveGcalLinks[acc.id];
                    const isSelected = acc.id === selectedGcalAccountId;
                    const hasCalendar = Boolean(link?.calendarId?.trim());
                    const isLinkedActive = Boolean(hasCalendar && link?.enabled);
                    const hasError = link?.lastSyncStatus === 'error';

                    return (
                      <button
                        key={acc.id}
                        type="button"
                        onClick={() => setSelectedGcalAccountId(acc.id)}
                        style={
                          isSelected && (isAiRainbow || isAiCustomHex)
                            ? {
                                borderColor: activeAiTheme.mid,
                                boxShadow: `0 0 0 2px ${activeAiTheme.spotlightBorderRgba}`,
                              }
                            : undefined
                        }
                        className={`w-full text-left dsb-glass-subtle rounded-2xl border p-3 transition-all cursor-pointer space-y-1.5 min-w-0 ${
                          isSelected
                            ? isAiRainbow || isAiCustomHex
                              ? ''
                              : 'border-[#C8962E] ring-2 ring-[#C8962E]/30'
                            : 'border-[#C8962E]/20 hover:border-[#C8962E]/45'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2 min-w-0">
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="text-xs sm:text-sm font-bold text-[#22150E] truncate">
                                {acc.displayName}
                              </span>
                              <span
                                data-dsb-role-tag={acc.role}
                                className={`rounded-full px-2 py-0.5 text-[10px] font-bold border ${
                                  acc.role === 'lider'
                                    ? 'border-violet-200 bg-violet-50 text-[#6D28D9]'
                                    : 'border-rose-200 bg-rose-50 text-[#8B0018]'
                                }`}
                              >
                                {acc.role === 'lider' ? 'Propietario' : 'Distribuidor'}
                              </span>
                            </div>
                            <p className="mt-0.5 font-mono text-[11px] text-[#6B5447] truncate">
                              {hasCalendar ? link!.calendarId : `@${acc.username} · Sin calendario`}
                            </p>
                          </div>

                          <span
                            className={`shrink-0 inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold ${
                              hasError
                                ? 'border-rose-500/35 bg-rose-50 text-rose-800'
                                : isLinkedActive
                                  ? 'border-emerald-500/35 bg-emerald-50 text-emerald-800'
                                  : hasCalendar
                                    ? 'border-amber-500/35 bg-amber-50 text-amber-800'
                                    : 'border-slate-200 bg-slate-100 text-slate-600'
                            }`}
                          >
                            <span
                              className={`h-1.5 w-1.5 rounded-full ${
                                hasError
                                  ? 'bg-rose-500'
                                  : isLinkedActive
                                    ? 'bg-emerald-500'
                                    : hasCalendar
                                      ? 'bg-amber-500'
                                      : 'bg-slate-400'
                              }`}
                            />
                            {hasError
                              ? 'Error'
                              : isLinkedActive
                                ? 'Activo'
                                : hasCalendar
                                  ? 'Pausado'
                                  : 'Sin vincular'}
                          </span>
                        </div>

                        {hasCalendar && (
                          <div className="flex flex-wrap items-center gap-2 text-[10.5px] text-[#6B5447]">
                            <span className="inline-flex items-center gap-1">
                              <BellRing className="h-3 w-3 text-[#8A5610]" />
                              {link!.reminderMinutes >= 60
                                ? `${Math.round(link!.reminderMinutes / 60)} h antes`
                                : `${link!.reminderMinutes} min antes`}
                            </span>
                            {link!.lastSyncAt && (
                              <span className="inline-flex items-center gap-1 truncate">
                                <Clock className="h-3 w-3 shrink-0" />
                                {(() => {
                                  try {
                                    return new Intl.DateTimeFormat('es-ES', {
                                      day: 'numeric',
                                      month: 'short',
                                      hour: '2-digit',
                                      minute: '2-digit',
                                    }).format(new Date(link!.lastSyncAt!));
                                  } catch {
                                    return link!.lastSyncAt;
                                  }
                                })()}
                              </span>
                            )}
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* SUB-TAB 4: MONITOREO Y PROCESOS */}
      {activeSubTab === 'monitoring' && (
        <div className="space-y-4">
          {/* Live Health Status Strip + KPI Grid */}
          <div className="dsb-glass rounded-[22px] p-4 sm:p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
              <div className="flex items-center gap-2.5 flex-wrap">
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold ${
                    health?.storage === 'supabase'
                      ? 'border-emerald-500/35 bg-emerald-500/14 text-emerald-700'
                      : 'border-amber-500/35 bg-amber-500/14 text-amber-800'
                  }`}
                >
                  <Database className="h-3.5 w-3.5" />
                  {health?.storage === 'supabase' ? 'Supabase Conectado' : 'Almacenamiento Local'}
                </span>

                <span
                  data-preserve-surface={isAiRainbow || isAiCustomHex ? 'true' : undefined}
                  style={aiAccentChipStyle}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${aiAccentChipClass}`}
                >
                  <Clock className="h-3.5 w-3.5" />
                  Uptime: {health ? formatUptime(health.uptimeSeconds) : '—'}
                </span>

                {health?.timestamp && (
                  <span className="inline-flex items-center gap-1 text-[11px] text-[#6B5447]">
                    <Server className="h-3 w-3" />
                    {new Date(health.timestamp).toLocaleTimeString()}
                  </span>
                )}
              </div>

              <button
                type="button"
                disabled={loadingHealth}
                onClick={() => void loadHealth()}
                data-preserve-surface={isAiRainbow || isAiCustomHex ? 'true' : undefined}
                style={aiSecondaryBtnStyle}
                className={`inline-flex min-h-[38px] self-start sm:self-auto items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold transition-colors cursor-pointer disabled:opacity-60 ${aiSecondaryBtnClass}`}
              >
                <RefreshCw className={`h-3.5 w-3.5 ${loadingHealth ? 'animate-spin' : ''}`} />
                {loadingHealth ? 'Actualizando...' : 'Actualizar'}
              </button>
            </div>

            {healthError && (
              <div className="rounded-xl border border-rose-500/35 bg-rose-500/10 px-3.5 py-2 text-xs font-semibold text-rose-700">
                {healthError}
              </div>
            )}

            {/* 10 Exact System Counts KPI Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
              {kpiCards.map((kpi) => (
                <div
                  key={kpi.label}
                  className="dsb-glass-subtle rounded-2xl border border-[#C8962E]/20 px-3 py-2.5"
                >
                  <p className="text-[10px] font-bold uppercase tracking-wider text-[#6B5447] truncate">
                    {kpi.label}
                  </p>
                  <p className="mt-1 font-mono text-lg sm:text-xl font-extrabold tabular-nums text-[#22150E]">
                    {kpi.value}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* 2x2 Compact Quick Maintenance Actions */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {/* 1. Download JSON Backup */}
            <div className="dsb-glass rounded-[20px] p-4 flex flex-col justify-between gap-3">
              <div className="flex items-start gap-3">
                <div
                  data-preserve-surface={isAiRainbow || isAiCustomHex ? 'true' : undefined}
                  style={aiAccentChipStyle}
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${aiAccentChipClass}`}
                >
                  <Download className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <h4 className="text-sm font-bold text-[#22150E]">Descargar Backup JSON</h4>
                  <p className="mt-0.5 text-[11px] text-[#6B5447] leading-snug">
                    Exporta una copia íntegra de prospectos, cuentas (sin hashes), QRs, regalos y ajustes.
                  </p>
                </div>
              </div>
              <button
                type="button"
                disabled={downloadingBackup}
                onClick={() => void handleDownloadBackup()}
                data-preserve-surface="true"
                style={aiPrimaryBtnStyle}
                className={`inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold hover:brightness-105 transition-all cursor-pointer disabled:opacity-60 ${aiPrimaryBtnClass}`}
              >
                <Download className="h-3.5 w-3.5" />
                {downloadingBackup ? 'Generando respaldo...' : 'Descargar Backup JSON'}
              </button>
            </div>

            {/* 2. Purge Alerts */}
            <div className="dsb-glass rounded-[20px] p-4 flex flex-col justify-between gap-3">
              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-amber-500/35 bg-amber-500/12 text-amber-800">
                  <ShieldAlert className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <h4 className="text-sm font-bold text-[#22150E]">Purgar Alertas de Seguridad</h4>
                  <p className="mt-0.5 text-[11px] text-[#6B5447] leading-snug">
                    Limpia alertas ya revisadas/descartadas o vacía todo el historial de seguridad.
                  </p>
                </div>
              </div>
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                <button
                  type="button"
                  disabled={purgingAlerts !== null}
                  onClick={() => void handlePurgeAlerts('resolved')}
                  data-preserve-surface={isAiRainbow || isAiCustomHex ? 'true' : undefined}
                  style={aiSecondaryBtnStyle}
                  className={`inline-flex min-h-[42px] sm:min-h-[40px] flex-1 items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold transition-colors cursor-pointer disabled:opacity-50 ${aiSecondaryBtnClass}`}
                >
                  {purgingAlerts === 'resolved' ? 'Purgando...' : 'Solo Resueltas'}
                </button>
                <button
                  type="button"
                  disabled={purgingAlerts !== null}
                  onClick={() => void handlePurgeAlerts('all')}
                  onBlur={() => setConfirmPurgeAllAlerts(false)}
                  className="inline-flex min-h-[42px] sm:min-h-[40px] flex-1 items-center justify-center gap-1.5 rounded-xl border border-rose-500/35 bg-rose-500/12 px-3 py-2 text-xs font-bold text-rose-700 hover:bg-rose-500/20 transition-colors cursor-pointer disabled:opacity-50"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  {purgingAlerts === 'all'
                    ? 'Purgando...'
                    : confirmPurgeAllAlerts
                      ? 'Confirmar Todas'
                      : 'Purgar Todas'}
                </button>
              </div>
            </div>

            {/* 3. Clear Activity Log */}
            <div className="dsb-glass rounded-[20px] p-4 flex flex-col justify-between gap-3">
              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-cyan-500/30 bg-cyan-500/12 text-[#0B4F6C]">
                  <Activity className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <h4 className="text-sm font-bold text-[#22150E]">Limpiar Registro de Actividad</h4>
                  <p className="mt-0.5 text-[11px] text-[#6B5447] leading-snug">
                    Elimina el historial de eventos de auditoría manteniendo un asiento de limpieza AI.
                  </p>
                </div>
              </div>
              <button
                type="button"
                disabled={clearingActivity}
                onClick={() => void handleClearActivity()}
                onBlur={() => setConfirmClearActivity(false)}
                className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl border border-amber-500/35 bg-amber-500/14 px-4 py-2 text-xs font-bold text-amber-800 hover:bg-amber-500/22 transition-colors cursor-pointer disabled:opacity-50"
              >
                <Trash2 className="h-3.5 w-3.5" />
                {clearingActivity
                  ? 'Limpiando registro...'
                  : confirmClearActivity
                    ? 'Clic de nuevo para confirmar limpieza'
                    : 'Limpiar Registro de Actividad'}
              </button>
            </div>

            {/* 4. Master Reset to 0 */}
            <div className="dsb-glass rounded-[20px] p-4 flex flex-col justify-between gap-3 border border-rose-500/25">
              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-rose-500/35 bg-rose-500/14 text-rose-700">
                  <RotateCcw className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <h4 className="text-sm font-bold text-[#22150E]">Reinicio Maestro a 0</h4>
                  <p className="mt-0.5 text-[11px] text-[#6B5447] leading-snug">
                    Restablece prospectos, métricas e historial QR a 0 en 1 clic sin pedir contraseña.
                  </p>
                </div>
              </div>
              <button
                type="button"
                disabled={!onOpenMasterReset}
                onClick={() => onOpenMasterReset?.()}
                className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl border border-rose-500/40 bg-rose-500/14 px-4 py-2 text-xs font-bold text-rose-700 hover:bg-rose-500/22 transition-colors cursor-pointer disabled:opacity-50"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Abrir Reinicio Maestro (Sin Clave)
              </button>
            </div>
          </div>
        </div>
      )}

      {/* SUB-TAB 4: MI CUENTA AI */}
      {activeSubTab === 'my_account' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          {/* Identity Card */}
          <div className="lg:col-span-5 dsb-glass rounded-[22px] p-5 space-y-4">
            <div className="flex items-center gap-3.5">
              <RoleSymbolSvg
                role="ai_manager"
                customAccentColor={currentControls.aiManagerAccentColor}
                className="w-14 h-14 sm:w-16 sm:h-16 shrink-0 drop-shadow-[0_4px_12px_rgba(200,150,46,0.38)]"
              />
              <div className="min-w-0">
                <div className="inline-flex items-center gap-1.5 leading-none">
                  <Sparkles
                    data-preserve-surface={isAiCustomHex || isAiRainbow ? 'true' : undefined}
                    className={`h-4 w-4 shrink-0 ${
                      isAiCustomHex || isAiRainbow ? '' : 'text-[#8A5610]'
                    }`}
                    style={
                      isAiCustomHex || isAiRainbow
                        ? {
                            color: isDark
                              ? activeAiTheme.rankTextColorDark || activeAiTheme.textAccentDarkColor
                              : activeAiTheme.rankTextColor || activeAiTheme.textAccentColor,
                          }
                        : undefined
                    }
                  />
                  <span
                    data-dsb-role-label="ai_manager"
                    data-preserve-surface={isAiCustomHex || isAiRainbow ? 'true' : undefined}
                    className={`font-role-fraktur text-[24px] sm:text-[26px] leading-none ${
                      isAiRainbow ? 'dsb-ai-rainbow-text' : isAiCustomHex ? '' : 'text-[#8A5610]'
                    }`}
                    style={
                      isAiCustomHex
                        ? {
                            color: isDark
                              ? activeAiTheme.rankTextColorDark || activeAiTheme.textAccentDarkColor
                              : activeAiTheme.rankTextColor || activeAiTheme.textAccentColor,
                            textShadow: isDark
                              ? `0 2px 10px rgba(0, 0, 0, 0.74), 0 0 16px ${activeAiTheme.rankGlowColor || activeAiTheme.glowRgba}`
                              : undefined,
                          }
                        : undefined
                    }
                  >
                    AI Manager
                  </span>
                </div>
                <h3 className="mt-1 font-serif text-lg font-bold text-[#22150E] truncate">
                  {currentUser?.displayName || 'Juan Orozco'}
                </h3>
                <p className="font-mono text-xs text-[#6B5447]">
                  @{currentUser?.username || 'JuanOrozco'} · {currentUser?.tag || 'AI-MANAGER'}
                </p>
              </div>
            </div>

            <div className="dsb-glass-subtle rounded-2xl border border-[#C8962E]/25 p-3.5 space-y-2 text-xs text-[#594133]">
              <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5">
                <span className="text-[#6B5447]">Autenticación:</span>
                <span className="font-bold text-[#8A5610] text-right">2FA Cognitivo (Pregunta Aleatoria)</span>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5">
                <span className="text-[#6B5447]">Banco Activo:</span>
                <span className="font-bold text-[#22150E] text-right">
                  {secQuestions.length > 0 ? `${secQuestions.length} preguntas cifradas` : '5 preguntas cifradas'}
                </span>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5">
                <span className="text-[#6B5447]">Privilegios:</span>
                <span className="font-bold text-emerald-700 text-right">Supremo · 0 Claves</span>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5">
                <span className="text-[#6B5447]">Visibilidad ante Distribuidores:</span>
                <span className="font-bold text-[#22150E] text-right">Oculta (Silenciosa)</span>
              </div>
            </div>
          </div>

          {/* Self-service Update Form */}
          <form
            onSubmit={handleSaveSelfAccount}
            className="lg:col-span-7 dsb-glass rounded-[22px] p-5 space-y-3.5"
            autoComplete="off"
          >
            <div>
              <h3 className="font-serif text-base sm:text-lg font-bold text-[#22150E]">
                Actualizar Mis Credenciales AI
              </h3>
              <p className="text-[11px] text-[#6B5447]">
                Tu sesión activa se renovará automáticamente al guardar los cambios.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label htmlFor="ai-self-name" className="block text-xs font-bold text-[#594133]">
                  Nombre Visible
                </label>
                <input
                  id="ai-self-name"
                  type="text"
                  value={selfDisplayName}
                  onChange={(e) => setSelfDisplayName(e.target.value)}
                  className="w-full min-h-[42px] rounded-xl border border-[#C8962E]/30 bg-white/80 px-3 py-2 text-base sm:text-sm text-[#22150E] focus:border-[#C8962E] focus:outline-none"
                />
              </div>

              <div className="space-y-1">
                <label htmlFor="ai-self-username" className="block text-xs font-bold text-[#594133]">
                  Usuario de Acceso
                </label>
                <input
                  id="ai-self-username"
                  type="text"
                  value={selfUsername}
                  onChange={(e) => setSelfUsername(e.target.value)}
                  className="w-full min-h-[42px] rounded-xl border border-[#C8962E]/30 bg-white/80 px-3 py-2 text-base sm:text-sm text-[#22150E] focus:border-[#C8962E] focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label htmlFor="ai-self-pass" className="block text-xs font-bold text-[#594133]">
                  Nueva Contraseña (opcional)
                </label>
                <div className="relative">
                  <input
                    id="ai-self-pass"
                    type={showSelfPassword ? 'text' : 'password'}
                    value={selfNewPassword}
                    onChange={(e) => setSelfNewPassword(e.target.value)}
                    placeholder="Mínimo 8 caracteres"
                    className="w-full min-h-[42px] rounded-xl border border-[#C8962E]/30 bg-white/80 pl-3 pr-10 py-2 text-base sm:text-sm text-[#22150E] focus:border-[#C8962E] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowSelfPassword((prev) => !prev)}
                    aria-label={showSelfPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                    className="absolute right-1 top-1/2 -translate-y-1/2 flex h-9 w-9 items-center justify-center rounded-lg text-[#6B5447] cursor-pointer"
                  >
                    {showSelfPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <div className="space-y-1">
                <label htmlFor="ai-self-pass-confirm" className="block text-xs font-bold text-[#594133]">
                  Confirmar Nueva Contraseña (opcional)
                </label>
                <input
                  id="ai-self-pass-confirm"
                  type={showSelfPassword ? 'text' : 'password'}
                  value={selfConfirmPassword}
                  onChange={(e) => setSelfConfirmPassword(e.target.value)}
                  placeholder="Opcional — repite la contraseña"
                  className="w-full min-h-[42px] rounded-xl border border-[#C8962E]/30 bg-white/80 px-3 py-2 text-base sm:text-sm text-[#22150E] focus:border-[#C8962E] focus:outline-none"
                />
              </div>
            </div>

            <div className="flex justify-end pt-1">
              <button
                type="submit"
                disabled={savingSelf}
                data-preserve-surface="true"
                style={aiPrimaryBtnStyle}
                className={`inline-flex min-h-[44px] w-full sm:w-auto items-center justify-center gap-2 rounded-full px-6 py-2.5 text-xs font-bold hover:brightness-105 transition-all cursor-pointer disabled:opacity-60 ${aiPrimaryBtnClass}`}
              >
                <Save className="h-3.5 w-3.5" />
                {savingSelf ? 'Guardando cambios...' : 'Guardar Cambios AI'}
              </button>
            </div>
          </form>

          {/* Cognitive 2FA Security Questions Manager */}
          <form
            onSubmit={handleSaveSecurityQuestions}
            className="lg:col-span-12 dsb-glass rounded-[22px] p-5 space-y-4"
            autoComplete="off"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
              <div>
                <h3 className="font-serif text-base sm:text-lg font-bold text-[#22150E] flex items-center gap-2">
                  <HelpCircle className="h-4 w-4 text-[#C8962E] shrink-0" />
                  Banco de Preguntas de Seguridad (2FA Aleatorio)
                </h3>
                <p className="text-[11px] text-[#6B5447] mt-0.5">
                  En cada inicio de sesión el sistema elige 1 pregunta al azar. Todas las respuestas se cifran con <span className="font-mono">scrypt</span> y nunca se muestran en texto plano.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowSecAnswers((prev) => !prev)}
                  data-preserve-surface={isAiRainbow || isAiCustomHex ? 'true' : undefined}
                  style={aiSecondaryBtnStyle}
                  className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold cursor-pointer ${aiSecondaryBtnClass}`}
                >
                  {showSecAnswers ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                  {showSecAnswers ? 'Ocultar nuevas' : 'Mostrar nuevas'}
                </button>
                <button
                  type="button"
                  disabled={secQuestions.length >= 12}
                  onClick={() =>
                    setSecQuestions((prev) => [
                      ...prev,
                      {
                        id: `sq-custom-${Date.now()}`,
                        type: 'custom',
                        prompt: '',
                        answer: '',
                        hasAnswer: false,
                      },
                    ])
                  }
                  data-preserve-surface={isAiRainbow || isAiCustomHex ? 'true' : undefined}
                  style={aiSecondaryBtnStyle}
                  className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold cursor-pointer disabled:opacity-45 ${aiSecondaryBtnClass}`}
                >
                  <Plus className="h-3.5 w-3.5" />
                  Añadir pregunta
                </button>
              </div>
            </div>

            {loadingSecQuestions ? (
              <p className="text-xs text-[#6B5447] py-4 text-center">Cargando banco de seguridad...</p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {secQuestions.map((q, idx) => (
                  <div
                    key={q.id}
                    className="dsb-glass-subtle rounded-2xl border border-[#C8962E]/25 p-3.5 space-y-2.5"
                  >
                    <div className="flex items-center justify-between gap-2 min-w-0">
                      <div className="flex items-center gap-2 min-w-0 flex-1">
                        <span
                          data-preserve-surface={isAiRainbow || isAiCustomHex ? 'true' : undefined}
                          style={aiAccentChipStyle}
                          className={`inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-lg font-mono text-[11px] font-extrabold ${aiAccentChipClass}`}
                        >
                          #{idx + 1}
                        </span>
                        <DsbSelect
                          ariaLabel={`Tipo de pregunta ${idx + 1}`}
                          value={q.type}
                          onChange={(val) => {
                            const nextType = val as SecurityQuestionType;
                            setSecQuestions((prev) =>
                              prev.map((item) => (item.id === q.id ? { ...item, type: nextType } : item))
                            );
                          }}
                          size="sm"
                          className="flex-1 min-w-0 sm:flex-none sm:min-w-[175px]"
                          options={[
                            { value: 'personal', label: 'Origen / Personal' },
                            { value: 'fecha', label: 'Año / Fecha Clave' },
                            { value: 'clave', label: 'Palabra Secreta' },
                            { value: 'codigo', label: 'Código Personal' },
                            { value: 'gusto', label: 'Gusto Personal' },
                            { value: 'custom', label: 'Personalizada' },
                          ]}
                        />
                      </div>

                      {secQuestions.length > 3 && (
                        <button
                          type="button"
                          onClick={() =>
                            setSecQuestions((prev) => prev.filter((item) => item.id !== q.id))
                          }
                          aria-label={`Eliminar pregunta ${idx + 1}`}
                          className="flex h-7 w-7 items-center justify-center rounded-lg border border-rose-500/25 bg-rose-500/10 text-rose-700 hover:bg-rose-500/20 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>

                    <input
                      type="text"
                      value={q.prompt}
                      onChange={(e) => {
                        const nextPrompt = e.target.value;
                        setSecQuestions((prev) =>
                          prev.map((item) => (item.id === q.id ? { ...item, prompt: nextPrompt } : item))
                        );
                      }}
                      placeholder="Escribe la pregunta de seguridad..."
                      className="w-full min-h-[40px] rounded-xl border border-[#C8962E]/25 bg-white/80 px-3 py-1.5 text-base sm:text-xs font-semibold text-[#22150E] focus:border-[#C8962E] focus:outline-none"
                    />

                    <input
                      type={showSecAnswers ? 'text' : 'password'}
                      value={q.answer}
                      onChange={(e) => {
                        const nextAns = e.target.value;
                        setSecQuestions((prev) =>
                          prev.map((item) => (item.id === q.id ? { ...item, answer: nextAns } : item))
                        );
                      }}
                      placeholder={
                        q.hasAnswer
                          ? 'Respuesta cifrada guardada (escribir solo si deseas cambiarla)'
                          : 'Escribe la respuesta secreta (obligatoria)'
                      }
                      className="w-full min-h-[40px] rounded-xl border border-[#C8962E]/25 bg-white/80 px-3 py-1.5 text-base sm:text-xs text-[#22150E] placeholder:text-[#6B5447] focus:border-[#C8962E] focus:outline-none"
                    />
                  </div>
                ))}
              </div>
            )}

            <div className="flex justify-end pt-1">
              <button
                type="submit"
                disabled={savingSecQuestions || secQuestions.length < 3}
                data-preserve-surface="true"
                style={aiPrimaryBtnStyle}
                className={`inline-flex min-h-[44px] w-full sm:w-auto items-center justify-center gap-2 rounded-full px-6 py-2.5 text-xs font-bold hover:brightness-105 transition-all cursor-pointer disabled:opacity-50 ${aiPrimaryBtnClass}`}
              >
                <Save className="h-3.5 w-3.5" />
                {savingSecQuestions ? 'Cifrando y guardando...' : 'Guardar Banco de Seguridad'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL: EDIT ACCOUNT CREDENTIALS / PIN (ZERO PASSWORD CONFIRMATION) */}
      <AnimatePresence>
        {editingAccount && (
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={`Editar credenciales de ${editingAccount.displayName}`}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => !savingEditCreds && setEditingAccount(null)}
            className="fixed inset-0 z-[65] flex items-center justify-center bg-[#0C0804]/78 px-3 py-4 backdrop-blur-sm overflow-y-auto overscroll-contain"
          >
            <motion.form
              initial={{ opacity: 0, scale: 0.94, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95 }}
              onClick={(e) => e.stopPropagation()}
              onSubmit={handleSaveEditedCredentials}
              autoComplete="off"
              data-preserve-surface="true"
              className="relative w-full max-w-[calc(100vw-1.5rem)] sm:max-w-[440px] max-h-[90dvh] overflow-y-auto overscroll-contain rounded-[24px] border border-[#D4A437]/50 bg-gradient-to-b from-[#211509] via-[#170F07] to-[#100A05] p-4 sm:p-5 text-[#FFFDF9] shadow-[0_32px_80px_-14px_rgba(0,0,0,0.88)] space-y-3.5"
            >
              <div
                className={`absolute inset-x-0 top-0 h-1 ${isAiRainbow ? 'dsb-ai-rainbow-strip' : ''}`}
                style={isAiRainbow ? undefined : { background: activeAiTheme.headerStrip }}
              />

              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <span className="text-[10px] font-bold uppercase tracking-[0.15em] text-[#F7DC88]">
                    Control Directo AI · Sin Contraseña
                  </span>
                  <h3 className="font-serif text-lg font-bold text-white break-words leading-snug">
                    {editingAccount.displayName}
                  </h3>
                </div>
                <button
                  type="button"
                  disabled={savingEditCreds}
                  onClick={() => setEditingAccount(null)}
                  aria-label="Cerrar editor de credenciales"
                  className="flex min-h-[42px] min-w-[42px] shrink-0 items-center justify-center rounded-xl text-[#D6C2A3] hover:bg-white/10 hover:text-white cursor-pointer"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-[#F5D67B]">Nombre visible (opcional)</label>
                <input
                  type="text"
                  value={editDisplayName}
                  onChange={(e) => setEditDisplayName(e.target.value)}
                  className="w-full min-h-[42px] rounded-xl border border-[#F5D67B]/35 bg-[#120B05] px-3 py-2 text-base sm:text-sm text-white focus:border-[#F5D67B] focus:outline-none"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-[#F5D67B]">Nuevo usuario (opcional)</label>
                <input
                  type="text"
                  value={editUsername}
                  onChange={(e) => setEditUsername(e.target.value)}
                  className="w-full min-h-[42px] rounded-xl border border-[#F5D67B]/35 bg-[#120B05] px-3 py-2 text-base sm:text-sm text-white focus:border-[#F5D67B] focus:outline-none"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-[#F5D67B]">Nueva contraseña (opcional)</label>
                <div className="relative">
                  <input
                    type={showEditPassword ? 'text' : 'password'}
                    value={editNewPassword}
                    onChange={(e) => setEditNewPassword(e.target.value)}
                    placeholder="Dejar vacío para conservar la actual"
                    className="w-full min-h-[42px] rounded-xl border border-[#F5D67B]/35 bg-[#120B05] pl-3 pr-11 py-2 text-base sm:text-sm text-white placeholder:text-white/35 focus:border-[#F5D67B] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowEditPassword((p) => !p)}
                    aria-label={showEditPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                    className="absolute right-1 top-1/2 -translate-y-1/2 flex h-9 w-9 items-center justify-center text-white/60 hover:text-[#F5D67B] cursor-pointer"
                  >
                    {showEditPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              {(editingAccount.role === 'admin' || editingAccount.role === 'lider') && (
                <div className="space-y-2 rounded-2xl border border-[#F5D67B]/25 bg-white/[0.03] p-3">
                  <label className="text-xs font-bold text-[#F5D67B] block">
                    Nuevo PIN 2FA (opcional, 4–8 dígitos)
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={8}
                    disabled={editClearPin}
                    value={editNewPin}
                    onChange={(e) => setEditNewPin(e.target.value.replace(/\D/g, ''))}
                    placeholder="Ej. 1966"
                    className="w-full min-h-[42px] rounded-xl border border-[#F5D67B]/35 bg-[#120B05] px-3 py-2 font-mono text-base sm:text-sm text-white placeholder:text-white/35 focus:border-[#F5D67B] focus:outline-none disabled:opacity-45"
                  />
                  <label className="flex items-center gap-2 text-[11px] text-[#E3CEB6] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={editClearPin}
                      onChange={(e) => setEditClearPin(e.target.checked)}
                      className="h-4 w-4 rounded accent-[#D4A437]"
                    />
                    Quitar PIN 2FA de esta cuenta
                  </label>
                </div>
              )}

              <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2 pt-1">
                <button
                  type="button"
                  disabled={savingEditCreds}
                  onClick={() => setEditingAccount(null)}
                  className="min-h-[44px] sm:min-h-[42px] w-full sm:w-auto rounded-full border border-white/15 bg-white/5 px-4 py-2 text-xs font-semibold text-[#EAD5BC] hover:bg-white/10 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={savingEditCreds}
                  data-preserve-surface="true"
                  style={isAiRainbow || isAiCustomHex ? aiPrimaryBtnStyle : undefined}
                  className={`inline-flex min-h-[44px] sm:min-h-[42px] w-full sm:w-auto items-center justify-center gap-1.5 rounded-full px-5 py-2 text-xs font-bold shadow-lg hover:brightness-105 cursor-pointer disabled:opacity-60 ${
                    isAiRainbow || isAiCustomHex
                      ? aiPrimaryBtnClass
                      : 'bg-gradient-to-r from-[#C88A2B] via-[#F5D67B] to-[#C88A2B] text-[#1A0E08]'
                  }`}
                >
                  <KeyRound className="h-3.5 w-3.5" />
                  {savingEditCreds ? 'Aplicando...' : 'Aplicar Cambios'}
                </button>
              </div>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>

      {/* MODAL: QUICK CREATE LEADER (ZERO PASSWORD CONFIRMATION) */}
      <AnimatePresence>
        {createAdminOpen && (
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Crear nueva cuenta de Distribuidor"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => !creatingAdmin && setCreateAdminOpen(false)}
            className="fixed inset-0 z-[65] flex items-center justify-center bg-[#0C0804]/78 px-3 py-4 backdrop-blur-sm overflow-y-auto overscroll-contain"
          >
            <motion.form
              initial={{ opacity: 0, scale: 0.94, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95 }}
              onClick={(e) => e.stopPropagation()}
              onSubmit={handleCreateAdminSubmit}
              autoComplete="off"
              data-preserve-surface="true"
              className="relative w-full max-w-[calc(100vw-1.5rem)] sm:max-w-[440px] max-h-[90dvh] overflow-y-auto overscroll-contain rounded-[24px] border border-[#D4A437]/50 bg-gradient-to-b from-[#211509] via-[#170F07] to-[#100A05] p-4 sm:p-5 text-[#FFFDF9] shadow-[0_32px_80px_-14px_rgba(0,0,0,0.88)] space-y-3.5"
            >
              <div
                className={`absolute inset-x-0 top-0 h-1 ${isAiRainbow ? 'dsb-ai-rainbow-strip' : ''}`}
                style={isAiRainbow ? undefined : { background: activeAiTheme.headerStrip }}
              />

              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <span className="text-[10px] font-bold uppercase tracking-[0.15em] text-[#F7DC88]">
                    Alta Suprema · Sin Contraseña Maestra
                  </span>
                  <h3 className="font-serif text-lg font-bold text-white leading-snug">
                    {newAdminRole === 'lider' ? 'Crear Nuevo Propietario' : 'Crear Nuevo Distribuidor'}
                  </h3>
                </div>
                <button
                  type="button"
                  disabled={creatingAdmin}
                  onClick={() => setCreateAdminOpen(false)}
                  aria-label="Cerrar creación de cuenta"
                  className="flex min-h-[42px] min-w-[42px] shrink-0 items-center justify-center rounded-xl text-[#D6C2A3] hover:bg-white/10 hover:text-white cursor-pointer"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              {/* Rank Selector: Propietario (Royal Purple) vs Distribuidor (Crimson) */}
              <div className="grid grid-cols-2 gap-2">
                {(
                  [
                    {
                      id: 'lider' as const,
                      label: 'Propietario',
                      sub: 'Dirección Estratégica',
                      activeClass:
                        'border-[#C4B5FD] bg-gradient-to-r from-[#4C1D95]/90 to-[#7C3AED]/80 text-white shadow-[0_6px_18px_-6px_rgba(124,58,237,0.65)]',
                    },
                    {
                      id: 'admin' as const,
                      label: 'Distribuidor',
                      sub: 'Comando Central',
                      activeClass:
                        'border-[#F5D67B]/70 bg-gradient-to-r from-[#5C0A17]/95 to-[#8B1528]/85 text-white shadow-[0_6px_18px_-6px_rgba(139,0,24,0.6)]',
                    },
                  ]
                ).map((opt) => {
                  const selected = newAdminRole === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setNewAdminRole(opt.id)}
                      className={`flex items-center gap-2 rounded-xl border p-2.5 text-left transition-all cursor-pointer ${
                        selected
                          ? opt.activeClass
                          : 'border-white/15 bg-white/[0.04] text-[#EAD5BC] hover:bg-white/[0.08]'
                      }`}
                    >
                      <RoleSymbolSvg role={opt.id} className="h-7 w-7 shrink-0" animated={false} />
                      <div className="min-w-0">
                        <span className="block font-role-fraktur text-lg leading-none">
                          {opt.label}
                        </span>
                        <span className="block text-[10px] opacity-80 truncate mt-0.5">
                          {opt.sub}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-[#F5D67B]">Nombre visible *</label>
                  <input
                    type="text"
                    required
                    value={newAdminDisplayName}
                    onChange={(e) => setNewAdminDisplayName(e.target.value)}
                    placeholder="Ej. Carlos Ciprian"
                    className="w-full min-h-[42px] rounded-xl border border-[#F5D67B]/35 bg-[#120B05] px-3 py-2 text-base sm:text-sm text-white placeholder:text-white/35 focus:border-[#F5D67B] focus:outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-[#F5D67B]">Usuario *</label>
                  <input
                    type="text"
                    required
                    value={newAdminUsername}
                    onChange={(e) => setNewAdminUsername(e.target.value)}
                    placeholder={newAdminRole === 'lider' ? 'Ej. CarlosLider' : 'Ej. CarlosDist'}
                    className="w-full min-h-[42px] rounded-xl border border-[#F5D67B]/35 bg-[#120B05] px-3 py-2 text-base sm:text-sm text-white placeholder:text-white/35 focus:border-[#F5D67B] focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-[#F5D67B]">Etiqueta (Tag)</label>
                  <input
                    type="text"
                    value={newAdminTag}
                    onChange={(e) => setNewAdminTag(e.target.value.toUpperCase())}
                    placeholder={newAdminRole === 'lider' ? 'LIDER-CARLOS' : 'DIST-CARLOS'}
                    className="w-full min-h-[42px] rounded-xl border border-[#F5D67B]/35 bg-[#120B05] px-3 py-2 font-mono text-base sm:text-sm text-white placeholder:text-white/35 focus:border-[#F5D67B] focus:outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-[#F5D67B]">PIN 2FA (4–8 dígitos) *</label>
                  <input
                    type="text"
                    required
                    inputMode="numeric"
                    minLength={4}
                    maxLength={8}
                    value={newAdminPin}
                    onChange={(e) => setNewAdminPin(e.target.value.replace(/\D/g, ''))}
                    placeholder="Ej. 2026"
                    className="w-full min-h-[42px] rounded-xl border border-[#F5D67B]/35 bg-[#120B05] px-3 py-2 font-mono text-base sm:text-sm text-white placeholder:text-white/35 focus:border-[#F5D67B] focus:outline-none"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-[#F5D67B]">Contraseña de acceso *</label>
                <div className="relative">
                  <input
                    type={showNewAdminPassword ? 'text' : 'password'}
                    required
                    minLength={8}
                    value={newAdminPassword}
                    onChange={(e) => setNewAdminPassword(e.target.value)}
                    placeholder="Mínimo 8 caracteres"
                    className="w-full min-h-[42px] rounded-xl border border-[#F5D67B]/35 bg-[#120B05] pl-3 pr-11 py-2 text-base sm:text-sm text-white placeholder:text-white/35 focus:border-[#F5D67B] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewAdminPassword((p) => !p)}
                    aria-label={showNewAdminPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                    className="absolute right-1 top-1/2 -translate-y-1/2 flex h-9 w-9 items-center justify-center text-white/60 hover:text-[#F5D67B] cursor-pointer"
                  >
                    {showNewAdminPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2 pt-1">
                <button
                  type="button"
                  disabled={creatingAdmin}
                  onClick={() => setCreateAdminOpen(false)}
                  className="min-h-[44px] sm:min-h-[42px] w-full sm:w-auto rounded-full border border-white/15 bg-white/5 px-4 py-2 text-xs font-semibold text-[#EAD5BC] hover:bg-white/10 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={creatingAdmin}
                  data-preserve-surface="true"
                  style={isAiRainbow || isAiCustomHex ? aiPrimaryBtnStyle : undefined}
                  className={`inline-flex min-h-[44px] sm:min-h-[42px] w-full sm:w-auto items-center justify-center gap-1.5 rounded-full px-5 py-2 text-xs font-bold shadow-lg hover:brightness-105 cursor-pointer disabled:opacity-60 ${
                    isAiRainbow || isAiCustomHex
                      ? aiPrimaryBtnClass
                      : 'bg-gradient-to-r from-[#C88A2B] via-[#F5D67B] to-[#C88A2B] text-[#1A0E08]'
                  }`}
                >
                  <Crown className="h-3.5 w-3.5" />
                  {creatingAdmin
                    ? newAdminRole === 'lider'
                      ? 'Creando Propietario...'
                      : 'Creando Distribuidor...'
                    : newAdminRole === 'lider'
                      ? 'Crear Propietario'
                      : 'Crear Distribuidor'}
                </button>
              </div>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>

      {/* MODAL: CONFIRM LEADER REASSIGNMENT (WITH CASCADE DETAILS) */}
      <AnimatePresence>
        {confirmLeaderReassign && (
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Confirmar reasignación de Distribuidor"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => !reassigningLeaderId && setConfirmLeaderReassign(null)}
            className="fixed inset-0 z-[65] flex items-center justify-center bg-[#0C0804]/78 px-3 py-4 backdrop-blur-sm overflow-y-auto overscroll-contain"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95 }}
              onClick={(e) => e.stopPropagation()}
              data-preserve-surface="true"
              className="relative w-full max-w-[calc(100vw-1.5rem)] sm:max-w-[450px] max-h-[90dvh] overflow-y-auto overscroll-contain rounded-[24px] border border-[#D4A437]/50 bg-gradient-to-b from-[#211509] via-[#170F07] to-[#100A05] p-4 sm:p-5 text-[#FFFDF9] shadow-[0_32px_80px_-14px_rgba(0,0,0,0.88)] space-y-4"
            >
              <div
                className={`absolute inset-x-0 top-0 h-1 ${isAiRainbow ? 'dsb-ai-rainbow-strip' : ''}`}
                style={isAiRainbow ? undefined : { background: activeAiTheme.headerStrip }}
              />

              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <span className="text-[10px] font-bold uppercase tracking-[0.15em] text-[#F7DC88]">
                    Reasignación de Jerarquía · AI Manager
                  </span>
                  <h3 className="font-serif text-lg font-bold text-white leading-snug break-words">
                    Reasignar organización de {confirmLeaderReassign.account.displayName}
                  </h3>
                </div>
                <button
                  type="button"
                  disabled={Boolean(reassigningLeaderId)}
                  onClick={() => setConfirmLeaderReassign(null)}
                  aria-label="Cerrar confirmación de reasignación"
                  className="flex min-h-[42px] min-w-[42px] shrink-0 items-center justify-center rounded-xl text-[#D6C2A3] hover:bg-white/10 hover:text-white cursor-pointer"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="rounded-2xl border border-[#F5D67B]/30 bg-white/[0.04] p-3.5 space-y-2 text-xs text-[#EAD5BC]">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[#C8B29A]">Propietario / Distribuidor actual:</span>
                  <strong className="text-white text-right break-words">
                    {confirmLeaderReassign.currentLeaderName}
                  </strong>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[#C8B29A]">Nuevo Propietario / Distribuidor:</span>
                  <strong className="text-[#F5D67B] text-right break-words">
                    {confirmLeaderReassign.targetLeaderName}
                  </strong>
                </div>
              </div>

              <p className="text-xs leading-relaxed text-[#E3CEB6]">
                {confirmLeaderReassign.account.role === 'vendedor' ? (
                  <>
                    Esta acción aplicará en <strong className="text-[#F5D67B]">cascada</strong>: todos los{' '}
                    <strong className="text-white">Embajadores, Prospectos y Códigos QR</strong> vinculados a{' '}
                    <strong className="text-white">{confirmLeaderReassign.account.displayName}</strong> pasarán
                    automáticamente al equipo de{' '}
                    <strong className="text-[#F5D67B]">{confirmLeaderReassign.targetLeaderName}</strong>.
                  </>
                ) : (
                  <>
                    El operador de Telemarketing{' '}
                    <strong className="text-white">{confirmLeaderReassign.account.displayName}</strong> quedará
                    asignado a{' '}
                    <strong className="text-[#F5D67B]">{confirmLeaderReassign.targetLeaderName}</strong> de forma
                    inmediata.
                  </>
                )}
              </p>

              <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2 pt-1">
                <button
                  type="button"
                  disabled={Boolean(reassigningLeaderId)}
                  onClick={() => setConfirmLeaderReassign(null)}
                  className="min-h-[44px] sm:min-h-[42px] w-full sm:w-auto rounded-full border border-white/15 bg-white/5 px-4 py-2 text-xs font-semibold text-[#EAD5BC] hover:bg-white/10 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  disabled={Boolean(reassigningLeaderId)}
                  onClick={() => void handleConfirmReassignAccountLeader()}
                  data-preserve-surface="true"
                  style={isAiRainbow || isAiCustomHex ? aiPrimaryBtnStyle : undefined}
                  className={`inline-flex min-h-[44px] sm:min-h-[42px] w-full sm:w-auto items-center justify-center gap-1.5 rounded-full px-5 py-2 text-xs font-bold shadow-lg hover:brightness-105 cursor-pointer disabled:opacity-60 ${
                    isAiRainbow || isAiCustomHex
                      ? aiPrimaryBtnClass
                      : 'bg-gradient-to-r from-[#C88A2B] via-[#F5D67B] to-[#C88A2B] text-[#1A0E08]'
                  }`}
                >
                  <ArrowRightLeft className="h-3.5 w-3.5" />
                  {reassigningLeaderId ? 'Reasignando...' : 'Confirmar Reasignación'}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Modal: Confirm Promote Distribuidor <-> Demote Propietario */}
      <AnimatePresence>
        {confirmRoleChange && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[9750] flex items-center justify-center bg-[#0C0705]/75 backdrop-blur-md p-3 sm:p-4"
            onClick={() => !promotingAccountId && setConfirmRoleChange(null)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 12 }}
              transition={{ duration: 0.2 }}
              onClick={(e) => e.stopPropagation()}
              data-preserve-surface="true"
              className={`relative w-full max-w-[calc(100vw-1.5rem)] sm:max-w-[460px] max-h-[90dvh] overflow-y-auto overscroll-contain rounded-[24px] p-4 sm:p-5 text-[#FFFDF9] shadow-[0_32px_80px_-14px_rgba(0,0,0,0.88)] space-y-4 ${
                confirmRoleChange.targetRole === 'lider'
                  ? 'border border-[#A78BFA]/55 bg-gradient-to-b from-[#1E1136] via-[#150C26] to-[#0E081A]'
                  : 'border border-rose-400/50 bg-gradient-to-b from-[#2A0B12] via-[#1B070C] to-[#110407]'
              }`}
            >
              <div
                className="absolute inset-x-0 top-0 h-1"
                style={{
                  background:
                    confirmRoleChange.targetRole === 'lider'
                      ? 'linear-gradient(90deg, #3B0764 0%, #6D28D9 38%, #8B5CF6 72%, #DDD6FE 100%)'
                      : 'linear-gradient(90deg, #4A040E 0%, #8B0018 40%, #C4283D 75%, #FDE68A 100%)',
                }}
              />

              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  <RoleSymbolSvg
                    role={confirmRoleChange.targetRole}
                    className="h-10 w-10 shrink-0"
                  />
                  <div className="min-w-0">
                    <span
                      className={`text-[10px] font-bold uppercase tracking-[0.15em] ${
                        confirmRoleChange.targetRole === 'lider'
                          ? 'text-[#DDD6FE]'
                          : 'text-[#FDE68A]'
                      }`}
                    >
                      {confirmRoleChange.targetRole === 'lider'
                        ? 'Ascenso de Rango · Control Supremo'
                        : 'Cambio de Rango · Control Supremo'}
                    </span>
                    <h3 className="font-serif text-lg font-bold text-white leading-snug break-words">
                      {confirmRoleChange.targetRole === 'lider'
                        ? 'Promover a Propietario'
                        : 'Bajar a Distribuidor'}
                    </h3>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={Boolean(promotingAccountId)}
                  onClick={() => setConfirmRoleChange(null)}
                  aria-label="Cerrar confirmación de cambio de rango"
                  className="flex min-h-[42px] min-w-[42px] shrink-0 items-center justify-center rounded-xl text-white/75 hover:bg-white/10 hover:text-white cursor-pointer"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="rounded-2xl border border-white/15 bg-white/[0.05] p-3.5 space-y-2 text-xs text-white/90">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-white/65">Cuenta seleccionada:</span>
                  <strong className="text-white text-right break-words">
                    {confirmRoleChange.account.displayName} (@{confirmRoleChange.account.username})
                  </strong>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-white/65">Cambio de rango:</span>
                  <strong className="inline-flex items-center gap-1.5 text-right">
                    {confirmRoleChange.targetRole === 'lider' ? (
                      <>
                        <span className="text-rose-300">Distribuidor</span>
                        <span className="text-white/50">→</span>
                        <span className="text-[#DDD6FE]">Propietario</span>
                      </>
                    ) : (
                      <>
                        <span className="text-[#DDD6FE]">Propietario</span>
                        <span className="text-white/50">→</span>
                        <span className="text-rose-300">Distribuidor</span>
                      </>
                    )}
                  </strong>
                </div>
              </div>

              <p className="text-xs leading-relaxed text-white/85">
                {confirmRoleChange.targetRole === 'lider' ? (
                  <>
                    <strong className="text-white">{confirmRoleChange.account.displayName}</strong>{' '}
                    conservará intacta su contraseña, PIN 2FA, vendedores, telemarketing,
                    embajadores, eventos y prospectos. Al pasar a{' '}
                    <strong className="text-[#DDD6FE]">Propietario</strong>, podrá reasignar
                    prospectos dentro de su equipo (con contraseña) y podrás autorizarle la creación
                    de nuevos Distribuidores si lo deseas.
                  </>
                ) : (
                  <>
                    <strong className="text-white">{confirmRoleChange.account.displayName}</strong>{' '}
                    conservará intacta su contraseña, PIN 2FA, equipo y prospectos, pero volverá al
                    rango <strong className="text-rose-300">Distribuidor</strong> y perderá los
                    permisos exclusivos de Propietario (reasignar prospectos, ver registros de otros
                    Distribuidores y crear Distribuidores).
                  </>
                )}
              </p>

              <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2 pt-1">
                <button
                  type="button"
                  disabled={Boolean(promotingAccountId)}
                  onClick={() => setConfirmRoleChange(null)}
                  className="min-h-[44px] sm:min-h-[42px] w-full sm:w-auto rounded-full border border-white/15 bg-white/5 px-4 py-2 text-xs font-semibold text-white/90 hover:bg-white/10 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  disabled={Boolean(promotingAccountId)}
                  onClick={() => void handleConfirmRoleChange()}
                  className={`inline-flex min-h-[44px] sm:min-h-[42px] w-full sm:w-auto items-center justify-center gap-1.5 rounded-full px-5 py-2 text-xs font-bold text-white shadow-lg hover:brightness-110 cursor-pointer disabled:opacity-60 ${
                    confirmRoleChange.targetRole === 'lider'
                      ? 'border border-[#DDD6FE]/70 bg-gradient-to-r from-[#5B21B6] via-[#7C3AED] to-[#8B5CF6]'
                      : 'border border-rose-300/60 bg-gradient-to-r from-[#6E0A19] via-[#8B0018] to-[#B91C1C]'
                  }`}
                >
                  {confirmRoleChange.targetRole === 'lider' ? (
                    <Crown className="h-3.5 w-3.5 text-[#DDD6FE]" />
                  ) : (
                    <Shield className="h-3.5 w-3.5 text-[#FDE68A]" />
                  )}
                  {promotingAccountId
                    ? 'Actualizando...'
                    : confirmRoleChange.targetRole === 'lider'
                      ? 'Confirmar ascenso a Propietario'
                      : 'Confirmar bajada a Distribuidor'}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
