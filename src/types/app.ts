export type UserRole = 'ai_manager' | 'lider' | 'admin' | 'telemarketing' | 'vendedor';

export type LeadCategory = 'none' | 'cita' | 'demo' | 'orden' | 'ambas';

export type LeadSourceType = 'general' | 'event';

export type TimeSlot = 'manana' | 'tarde' | 'noche';

export type HouseholdRoleOption = 'usted' | 'pareja' | 'ambos';

export type HouseholdWorkStatus = 'ambos' | 'uno_solo';

export type WaterSourceOption = 'compran' | 'llave';

export type TelemarketingRating = 1 | 2 | 3 | 4 | 5;

export type OrderVerificationStatus = 'none' | 'pending' | 'verified';

export type CallOutcome = 'pending' | 'scheduled' | 'not_scheduled' | 'not_interested';

export type AppointmentLifecycleStatus =
  | 'unscheduled'
  | 'scheduled'
  | 'today'
  | 'expired'
  | 'reposo'
  | 'not_interested';

export type CreditTier = 'alto' | 'medio' | 'basico';

export type LeadPriorityLevel = 1 | 2;

export interface GoogleCalendarOrgLink {
  calendarId: string;
  label?: string | null;
  enabled: boolean;
  reminderMinutes: number;
  linkedAt?: string | null;
  linkedBy?: string | null;
  lastSyncAt?: string | null;
  lastSyncStatus?: 'ok' | 'error' | null;
  lastSyncError?: string | null;
}

export interface GoogleCalendarStatusResponse {
  ok: true;
  configured: boolean;
  serviceAccountEmail: string | null;
  links: Record<string, GoogleCalendarOrgLink>;
}

export interface EventItem {
  id: string;
  name: string;
  eventDate?: string | null;
  location?: string | null;
  description?: string | null;
  active: boolean;
  leaderAccountId?: string | null;
  leaderName?: string | null;
  createdByUserId?: string | null;
  createdByName?: string | null;
  createdAt: string;
}

export interface ReposoHistoryEntry {
  reason: string;
  by: string;
  at: string;
}

export interface LeadQualification {
  creditProfile?: string;
  housingStatus?: string;
  investmentPriority?: string;
  score?: number;
  tier?: CreditTier;
  knowsBrand?: boolean;
  isClient?: boolean;
  productRating?: number | null;
  healthyEatingInterest?: string;
  desiredProduct?: string;
  cedeGoldenTicket?: boolean;
  usCreditEstablished?: 'yes' | 'building' | 'no' | null;
  usCreditLabel?: string;
  usCreditScore?: number | null;
  whoCooks?: HouseholdRoleOption | null;
  householdWorkStatus?: HouseholdWorkStatus | null;
  waterSource?: WaterSourceOption | null;
  preferredTimeSlot?: TimeSlot | null;
  decisionMaker?: HouseholdRoleOption | null;
  usesGoldenTicket?: boolean | null;
  goldenTicketArticle?: string | null;
  goldenTicketArticles?: string[] | null;
  reposoReason?: string | null;
  reposoHistory?: ReposoHistoryEntry[] | null;
  notInterestedReason?: string | null;
  notInterestedAt?: string | null;
  notInterestedBy?: string | null;
  addressCoords?: { lat: number; lng: number } | null;
  appointmentTime?: string | null; // 'HH:MM' 24h
  scheduledInHot?: boolean | null;
  priorityLevel?: LeadPriorityLevel | null;
  telemarketingRating?: TelemarketingRating | null;
  telemarketingRatedBy?: string | null;
  telemarketingRatedAt?: string | null;
  telemarketingNote?: string | null;
  telemarketingNoteBy?: string | null;
  telemarketingNoteAt?: string | null;
  captureChannel?: 'qr' | 'web' | 'manual' | null;
  googleCalendarEventId?: string | null;
  selectedGifts?: SelectedGiftSummary[] | null;
}

export type GiftVisualKey =
  | 'cutlery'
  | 'bowls'
  | 'knife'
  | 'thermo'
  | 'bamboo'
  | 'skillet'
  | 'pot'
  | 'blender'
  | 'kettle';

export interface SelectedGiftSummary {
  id: string;
  name: string;
  visualKey?: GiftVisualKey;
  subtitle?: string;
  customImageUrl?: string | null;
}

export type GiftThemeId =
  | 'autumn'
  | 'marble-gold'
  | 'obsidian-luxe'
  | 'emerald-sage'
  | 'ruby-velvet'
  | 'custom';

export type ShowcaseStyleId = 'luminous-gold' | 'crystal-aurora' | 'royal-ember';

export interface GiftItem {
  id: string;
  name: string;
  subtitle: string;
  usageTip?: string;
  tag: string;
  visualKey: GiftVisualKey;
  customImageUrl?: string;
  accentColor: string;
  active: boolean;
  stockLabel: string;
  probability?: number;
}

export interface UserAccount {
  id: string;
  username: string;
  displayName: string;
  role: UserRole;
  tag: string;
  avatarUrl?: string | null;
  active: boolean;
  hasPin: boolean;
  tokenVersion: number;
  referrerId?: string | null;
  leaderAccountId?: string | null;
  leaderName?: string | null;
  canCreateLeaders?: boolean;
  canTransferBetweenDistribuidores?: boolean;
  rapidLeadAlertBypass?: boolean;
  createdAt: string;
  updatedAt: string;
}

export type DsbAccount = UserAccount;

export interface AuthSessionInfo {
  authenticated: boolean;
  userId?: string;
  username?: string;
  displayName?: string;
  role?: UserRole;
  tag?: string;
  avatarUrl?: string | null;
  leaderAccountId?: string | null;
  canCreateLeaders?: boolean;
  canTransferBetweenDistribuidores?: boolean;
}

export type DsbSessionUser = AuthSessionInfo;

export type SecurityQuestionType =
  | 'personal'
  | 'fecha'
  | 'clave'
  | 'codigo'
  | 'gusto'
  | 'custom';

export interface AiSecurityQuestionChallenge {
  questionId: string;
  type: SecurityQuestionType;
  typeLabel: string;
  prompt: string;
}

export interface AiSecurityQuestionPublic {
  id: string;
  type: SecurityQuestionType;
  typeLabel: string;
  prompt: string;
  hasAnswer: boolean;
}

export interface Lead {
  id: string;
  name: string;
  phone: string;
  address?: string;
  acceptedTerms: boolean;
  giftId: string | null;
  giftName: string | null;
  giftVisualKey: GiftVisualKey | null;
  selectedGifts?: SelectedGiftSummary[] | null;
  claimCode: string;
  called: boolean;
  calledAt: string | null;
  callOutcome: CallOutcome;
  calledBy?: string | null;
  scheduledAt?: string | null;
  category: LeadCategory;
  orderAmount: number | null;
  notes: string;
  qualification?: LeadQualification | null;
  promoCodeInvalidated?: boolean;
  promoCodeInvalidatedAt?: string | null;
  sellerLocked?: boolean;
  sellerConfirmedAt?: string | null;
  sellerConfirmedBy?: string | null;
  referralCode?: string | null;
  referrerId?: string | null;
  referrerName?: string | null;
  leaderAccountId?: string | null;
  ownerVendedorAccountId?: string | null;
  leadSourceType?: LeadSourceType;
  eventId?: string | null;
  eventName?: string | null;
  appointmentDate?: string | null;
  appointmentSlot?: TimeSlot | null;
  appointmentTime?: string | null;
  scheduledInHot?: boolean | null;
  hasDemo?: boolean;
  hasOrder?: boolean;
  orderVerificationStatus?: OrderVerificationStatus;
  orderVerifiedAt?: string | null;
  orderVerifiedBy?: string | null;
  reposoReason?: string | null;
  reposoHistory?: ReposoHistoryEntry[] | null;
  notInterestedReason?: string | null;
  notInterestedAt?: string | null;
  notInterestedBy?: string | null;
  priorityLevel?: LeadPriorityLevel | null;
  telemarketingRating?: TelemarketingRating | null;
  telemarketingRatedBy?: string | null;
  telemarketingRatedAt?: string | null;
  telemarketingNote?: string | null;
  telemarketingNoteBy?: string | null;
  telemarketingNoteAt?: string | null;
  captureChannel?: 'qr' | 'web' | 'manual' | null;
  googleCalendarEventId?: string | null;
  createdAt: string;
}

export type ReferralMetricKey = 'leads' | 'citas' | 'demos' | 'ordenes' | 'points';

export interface ReferralPrizeRule {
  prizeName: string;
  metric: ReferralMetricKey;
  targetCount: number;
  maxWinners: number;
  pointsPerLead: number;
  pointsPerCita: number;
  pointsPerDemo: number;
  pointsPerOrden: number;
}

export type ReferralPartnerType = 'vendedor' | 'embajador';

export interface ReferralPartner {
  id: string;
  accountId?: string | null;
  partnerType?: ReferralPartnerType;
  ownerVendedorAccountId?: string | null;
  ownerVendedorName?: string | null;
  ownerVendedorTag?: string | null;
  leaderAccountId?: string | null;
  leaderName?: string | null;
  leaderRole?: 'lider' | 'admin' | null;
  name: string;
  code: string;
  emoji?: string | null;
  avatarUrl?: string | null;
  phone?: string;
  notes?: string;
  active: boolean;
  visitsCount: number;
  uniqueVisitsCount: number;
  lastVisitAt?: string | null;
  qrStyleId?: QrStyleId;
  createdAt: string;
}

export type Referrer = ReferralPartner;

export interface ReferralVisitEvent {
  id: string;
  referrerId: string | null;
  referralCode: string;
  visitorId: string;
  visitedAt: string;
}

export type RoleAccentColorsMap = Partial<Record<UserRole, string | null>>;

export interface ProcessControls {
  publicFormEnabled: boolean;
  publicFormDisabledTitle: string;
  publicFormDisabledMessage: string;
  welcomeVideoEnabled: boolean;
  qualificationQuizEnabled: boolean;
  giftRevealEnabled: boolean;
  clientGuardEnabled: boolean;
  authorizedLeaderCreatorIds?: string[];
  authorizedCrossDistribuidorTransferIds?: string[];
  demotedFromLiderIds?: string[];
  rapidLeadBypassAccountIds?: string[];
  rapidLeadBypassDisabledAccountIds?: string[];
  googleCalendarLinks?: Record<string, GoogleCalendarOrgLink>;
  /** Exclusive AI Manager accent color (legacy/synced with roleAccentColors.ai_manager): '#RRGGBB', 'rainbow', or null. */
  aiManagerAccentColor?: string | null;
  /** Per-role custom accent colors map: '#RRGGBB', 'rainbow', or null (default role palette). */
  roleAccentColors?: RoleAccentColorsMap;
}

export interface BackupCounts {
  leadsTotal: number;
  leadsPending: number;
  leadsReposo: number;
  leadsScheduled: number;
  leadsDemo: number;
  leadsOrder: number;
  accountsTotal: number;
  accountsByRole: {
    ai_manager: number;
    lider: number;
    admin: number;
    vendedor: number;
    telemarketing: number;
  };
  embajadoresTotal: number;
  eventsTotal: number;
  qrHistoryTotal: number;
  giftsTotal: number;
}

export type BackupTrigger = 'auto' | 'manual';

export interface BackupSummary {
  id: string;
  dateKey: string;
  createdAt: string;
  trigger: BackupTrigger;
  createdBy: string;
  sizeBytes: number;
  counts: BackupCounts;
}

export interface BackupsListResponse {
  ok: true;
  timezone: string;
  scheduleLabel: string;
  todayDateKey: string;
  todayCovered: boolean;
  lastBackupAt: string | null;
  retentionDays: number;
  backups: BackupSummary[];
}

export interface BackupSanitizedAccount {
  id: string;
  username: string;
  role: UserRole;
  displayName: string;
  tag?: string;
  vendorCode?: string | null;
  active: boolean;
  hasPin?: boolean;
  hasAvatar?: boolean;
  avatarUrl?: string | null;
  leaderAccountId?: string | null;
  leaderName?: string | null;
  ownerVendedorAccountId?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface BackupSnapshotData {
  leads: Lead[];
  accounts: BackupSanitizedAccount[];
  referrers: ReferralPartner[];
  events: EventItem[];
  qrHistory: QrCodeRecord[];
  gifts: GiftItem[];
  settings: Partial<AppSettings>;
}

export interface BackupDetailResponse {
  ok: true;
  backup: BackupSummary;
  data: BackupSnapshotData;
}

export interface SystemHealthReport {
  storage: 'supabase' | 'local';
  timestamp: string;
  uptimeSeconds: number;
  counts: {
    accounts: number;
    aiManagers: number;
    liders?: number;
    admins: number;
    vendedores: number;
    telemarketing: number;
    leads: number;
    referrers: number;
    embajadores: number;
    qrCodes: number;
    visits: number;
    openAlerts: number;
    totalAlerts: number;
    activityLogs: number;
    activeGifts: number;
    totalGifts: number;
  };
  processControls: ProcessControls;
}

export interface AppSettings {
  advisorName: string;
  hostTitle: string;
  brandSubtitle: string;
  defaultTicketAmount: number;
  requirePin: boolean;
  pinCode: string;
  giftTheme?: GiftThemeId;
  customBoxColor?: string;
  showcaseStyle?: ShowcaseStyleId;
  randomizeGifts?: boolean;
  referralPrizeRule?: ReferralPrizeRule;
  processControls?: ProcessControls;
}

export type QrStyleId =
  | 'classic-gold'
  | 'obsidian-dots'
  | 'ivory-rounded'
  | 'emerald-heritage'
  | 'ruby-atelier';

export type QrDotShape = 'square' | 'rounded' | 'dots';

export interface QrCodeRecord {
  id: string;
  name: string;
  targetUrl: string;
  styleId: QrStyleId;
  dotShape: QrDotShape;
  foregroundColor: string;
  backgroundColor: string;
  includeLogo: boolean;
  frameText?: string;
  referralCode?: string | null;
  referrerId?: string | null;
  accountId?: string | null;
  leaderAccountId?: string | null;
  createdAt: string;
}

export type SecurityAlertSeverity = 'critical' | 'high' | 'medium' | 'info';

export type SecurityAlertCategory =
  | 'qr_abuse'
  | 'vendedor'
  | 'telemarketing'
  | 'access'
  | 'audit';

export type SecurityAlertStatus = 'open' | 'reviewed' | 'dismissed';

export interface SecurityAlert {
  id: string;
  code: string;
  severity: SecurityAlertSeverity;
  category: SecurityAlertCategory;
  status: SecurityAlertStatus;
  title: string;
  description: string;
  actorRole?: UserRole | 'public' | 'system';
  actorName?: string | null;
  actorTag?: string | null;
  leadId?: string | null;
  leadName?: string | null;
  claimCode?: string | null;
  phoneMasked?: string | null;
  referralCode?: string | null;
  ipMasked?: string | null;
  metadata?: Record<string, string | number | boolean | null>;
  reviewedBy?: string | null;
  reviewedAt?: string | null;
  reviewNote?: string | null;
  createdAt: string;
}

export type ActivityLogCategory =
  | 'leads'
  | 'telemarketing'
  | 'status'
  | 'accounts'
  | 'qr'
  | 'catalog'
  | 'security'
  | 'system';

export type ActivityLogAction =
  | 'lead_created'
  | 'lead_edited'
  | 'lead_reset'
  | 'lead_updated'
  | 'lead_deleted'
  | 'lead_reassigned'
  | 'lead_status_advanced'
  | 'lead_status_reverted'
  | 'lead_revert_or_unlock'
  | 'telemarketing_called'
  | 'order_verified'
  | 'account_created'
  | 'account_updated'
  | 'account_deleted'
  | 'password_changed'
  | 'admin_password_change'
  | 'ai_manager_credentials_updated'
  | 'rapid_lead_bypass_updated'
  | 'google_calendar_updated'
  | 'qr_updated'
  | 'gift_changed'
  | 'master_reset'
  | (string & {});

export interface ActivityLogEntry {
  id: string;
  action: ActivityLogAction;
  category: ActivityLogCategory;
  actorRole: UserRole | 'public' | 'system';
  actorId?: string | null;
  actorName: string;
  actorUsername?: string | null;
  actorTag?: string | null;
  leaderAccountId?: string | null;
  summary: string;
  fromState?: string | null;
  toState?: string | null;
  targetType?: 'lead' | 'account' | 'qr' | 'referrer' | 'gift' | 'settings' | 'security' | 'system' | 'event';
  targetId?: string | null;
  targetLabel?: string | null;
  metadata?: Record<string, string | number | boolean | null>;
  createdAt: string;
}

export interface AppState {
  settings: AppSettings;
  gifts: GiftItem[];
  leads: Lead[];
  events?: EventItem[];
  qrHistory?: QrCodeRecord[];
  referrers?: ReferralPartner[];
  accounts?: UserAccount[];
  visitLog?: ReferralVisitEvent[];
  securityAlerts?: SecurityAlert[];
  activityLogs?: ActivityLogEntry[];
  role?: UserRole;
}

export type AppStore = AppState;
