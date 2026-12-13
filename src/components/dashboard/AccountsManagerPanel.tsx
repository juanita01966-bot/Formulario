import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertTriangle,
  ArrowRight,
  ArrowRightLeft,
  Check,
  Crown,
  Edit3,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  Plus,
  Power,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  UserPlus,
  X,
} from 'lucide-react';
import type { AppState, ReferralPartner, UserAccount, UserRole } from '../../types/app';
import type {
  CreateAccountPayload,
  UpdateAccountPasswordPayload,
  UpdateAccountPayload,
  UpdateAdminAccountPasswordPayload,
} from '../../services/storeClient';
import {
  DsbAuthError,
  aiManagerUpdateAccountRole,
  setCrossDistribuidorTransferAuth,
  setLeaderCreationAuth,
} from '../../services/storeClient';
import {
  normalizeReferralCodeInput,
  sanitizeReferralCodeDraft,
  suggestReferralCodeFromName,
} from './referralQrExport';
import { AmbassadorAvatar } from '../shared/AmbassadorAvatar';
import { AvatarPickerField } from './AvatarPickerField';
import { SecretKeyModal } from './SecretKeyModal';
import { validateAvatarUrlInput } from '../../utils/avatarImageUtils';
import { getRoleTheme } from './roleTheme';
import { RoleEmblemBadge, RoleSymbolSvg } from './RoleEmblem';
import { DsbSelect } from './DsbSelect';

const ACCOUNT_USERNAME_RE = /^[a-zA-Z0-9._-]{3,40}$/;

type PendingCreateAccountDraft = Omit<CreateAccountPayload, 'masterPassword' | 'adminPassword'>;

type CreatableRole = 'vendedor' | 'telemarketing' | 'lider' | 'admin';
type AccountsRoleFilter = 'all' | 'lider' | 'admin' | 'vendedor' | 'telemarketing' | 'ai_manager';

interface AccountsManagerPanelProps {
  accounts: UserAccount[];
  referrers?: ReferralPartner[];
  userRole?: UserRole;
  currentUserId?: string;
  currentUsername?: string;
  currentDisplayName?: string;
  canCreateLeaders?: boolean;
  authorizedLeaderCreatorIds?: string[];
  authorizedCrossDistribuidorTransferIds?: string[];
  openCreateAdminSignal?: number;
  onGoToAiControl?: () => void;
  onStateChange?: (next: AppState) => void;
  onCreateAccount: (payload: CreateAccountPayload) => Promise<void>;
  onUpdateAccount: (id: string, payload: UpdateAccountPayload) => Promise<void>;
  onUpdateAccountPassword: (id: string, payload: UpdateAccountPasswordPayload) => Promise<string>;
  onUpdateAdminAccountPassword?: (
    id: string,
    payload: UpdateAdminAccountPasswordPayload
  ) => Promise<string>;
  onDeleteAccount: (id: string, masterPassword: string) => Promise<void>;
  onBusyChange?: (busy: boolean) => void;
}

function formatDate(iso?: string | null): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return new Intl.DateTimeFormat('es-ES', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(d);
}

export const AccountsManagerPanel: React.FC<AccountsManagerPanelProps> = ({
  accounts,
  referrers = [],
  userRole = 'admin',
  currentUserId,
  currentUsername,
  currentDisplayName,
  canCreateLeaders = false,
  authorizedLeaderCreatorIds = [],
  authorizedCrossDistribuidorTransferIds = [],
  openCreateAdminSignal = 0,
  onGoToAiControl,
  onStateChange,
  onCreateAccount,
  onUpdateAccount,
  onUpdateAccountPassword,
  onDeleteAccount,
  onBusyChange,
}) => {
  const isAiManager = userRole === 'ai_manager';
  const isLiderRank = userRole === 'lider';
  const currentRoleLabel = isLiderRank ? 'Propietario' : 'Distribuidor';
  const [roleFilter, setRoleFilter] = useState<AccountsRoleFilter>('all');
  const [banner, setBanner] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [togglingLeaderAuthId, setTogglingLeaderAuthId] = useState<string | null>(null);
  const [togglingCrossTransferId, setTogglingCrossTransferId] = useState<string | null>(null);
  const [promotingAccountId, setPromotingAccountId] = useState<string | null>(null);
  const [confirmRoleChange, setConfirmRoleChange] = useState<{
    account: UserAccount;
    targetRole: 'lider' | 'admin';
  } | null>(null);

  // Create Modal
  const [createOpen, setCreateOpen] = useState(false);
  const [cDisplayName, setCDisplayName] = useState('');
  const [cUsername, setCUsername] = useState('');
  const [cRole, setCRole] = useState<CreatableRole>('vendedor');
  const [cTag, setCTag] = useState('');
  const [cTagTouched, setCTagTouched] = useState(false);
  const [cAvatarUrl, setCAvatarUrl] = useState('');
  const [cPassword, setCPassword] = useState('');
  const [cConfirmPassword, setCConfirmPassword] = useState('');
  const [cPin, setCPin] = useState('');
  const [cLeaderAccountId, setCLeaderAccountId] = useState('');
  const [cLeaderAuthPassword, setCLeaderAuthPassword] = useState('');
  const [cShowLeaderAuthPassword, setCShowLeaderAuthPassword] = useState(false);
  const [cShowPasswords, setCShowPasswords] = useState(false);
  const [cSubmitting, setCSubmitting] = useState(false);
  const [cError, setCError] = useState<string | null>(null);
  const [pendingCreateDraft, setPendingCreateDraft] = useState<PendingCreateAccountDraft | null>(
    null
  );

  const cErrorRef = useRef<HTMLDivElement | null>(null);
  const eErrorRef = useRef<HTMLDivElement | null>(null);
  const createBackdropDownRef = useRef(false);
  const editBackdropDownRef = useRef(false);
  const passBackdropDownRef = useRef(false);
  const secretBackdropDownRef = useRef(false);
  const lastCreateAdminSignalRef = useRef(openCreateAdminSignal);

  // Edit Modal (displayName, tag, active, avatarUrl, leaderAccountId)
  const [editingAccount, setEditingAccount] = useState<UserAccount | null>(null);
  const [eDisplayName, setEDisplayName] = useState('');
  const [eTag, setETag] = useState('');
  const [eAvatarUrl, setEAvatarUrl] = useState('');
  const [eLeaderAccountId, setELeaderAccountId] = useState('');
  const [eActive, setEActive] = useState(true);
  const [eMasterPassword, setEMasterPassword] = useState('');
  const [eShowMaster, setEShowMaster] = useState(false);
  const [eSubmitting, setESubmitting] = useState(false);
  const [eError, setEError] = useState<string | null>(null);

  // Change Password Modal (strictly 3 fields: currentPassword, newPassword, confirmNewPassword)
  const [passwordModalAccount, setPasswordModalAccount] = useState<UserAccount | null>(null);
  const [pCurrent, setPCurrent] = useState('');
  const [pNew, setPNew] = useState('');
  const [pConfirm, setPConfirm] = useState('');
  const [pShow, setPShow] = useState(false);
  const [pSubmitting, setPSubmitting] = useState(false);
  const [pError, setPError] = useState<string | null>(null);

  // Delete / Toggle Active Modal
  const [secretActionModal, setSecretActionModal] = useState<{
    kind: 'delete' | 'toggle';
    account: UserAccount;
  } | null>(null);
  const [sMasterPassword, setSMasterPassword] = useState('');
  const [sShowMaster, setSShowMaster] = useState(false);
  const [sSubmitting, setSSubmitting] = useState(false);
  const [sError, setSError] = useState<string | null>(null);

  // AI Manager sees ALL accounts; Propietario sees self + supervised Distribuidores + own team (never other Propietarios, other org teams, or AI Manager); Distribuidor sees self + own team
  const scopedAccounts = useMemo(
    () =>
      isAiManager
        ? accounts
        : accounts.filter((acc) => {
            if (acc.role === 'ai_manager') return false;
            if (isLiderRank && acc.role === 'admin') {
              return !acc.leaderAccountId || !currentUserId || acc.leaderAccountId === currentUserId;
            }
            if (acc.role !== 'admin' && acc.role !== 'lider') {
              if (currentUserId && acc.leaderAccountId && acc.leaderAccountId !== currentUserId) {
                return false;
              }
              return true;
            }
            if (currentUserId) return acc.id === currentUserId;
            if (currentUsername) {
              return acc.username.toLowerCase() === currentUsername.trim().toLowerCase();
            }
            return false;
          }),
    [accounts, isAiManager, isLiderRank, currentUserId, currentUsername]
  );

  const activeLeaderAccounts = useMemo(
    () =>
      accounts
        .filter((a) => (a.role === 'lider' || a.role === 'admin') && a.active)
        .sort((a, b) => {
          if (a.role !== b.role) return a.role === 'lider' ? -1 : 1;
          return a.displayName.localeCompare(b.displayName, 'es', { sensitivity: 'base' });
        }),
    [accounts]
  );

  const allLeaderAccounts = useMemo(
    () =>
      accounts
        .filter((a) => a.role === 'lider' || a.role === 'admin')
        .sort((a, b) => {
          if (a.role !== b.role) return a.role === 'lider' ? -1 : 1;
          return a.displayName.localeCompare(b.displayName, 'es', { sensitivity: 'base' });
        }),
    [accounts]
  );

  const leaderMetaById = useMemo(() => {
    const map = new Map<string, { name: string; role: 'lider' | 'admin' }>();
    for (const acc of accounts) {
      if (acc.role === 'lider' || acc.role === 'admin') {
        map.set(acc.id, { name: acc.displayName || acc.username, role: acc.role });
      }
    }
    return map;
  }, [accounts]);

  const resolveAccountLeaderLabel = (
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
      return { label: 'Global', leaderRole: 'admin', isGlobal: true, isUnassigned: false };
    }
    return { label: 'Sin asignar', leaderRole: 'admin', isGlobal: false, isUnassigned: true };
  };

  const currentAdminAccount = useMemo(
    () =>
      currentUserId
        ? scopedAccounts.find((a) => a.id === currentUserId)
        : scopedAccounts.find(
            (a) => a.role === 'lider' || a.role === 'admin' || a.role === 'ai_manager'
          ),
    [scopedAccounts, currentUserId]
  );

  const isLeaderAuthorizedToCreate = (acc: UserAccount): boolean =>
    Boolean(acc.canCreateLeaders || authorizedLeaderCreatorIds.includes(acc.id));

  const isLeaderAuthorizedToTransferCrossDist = (acc: UserAccount): boolean =>
    Boolean(
      acc.canTransferBetweenDistribuidores ||
        authorizedCrossDistribuidorTransferIds.includes(acc.id)
    );

  const handleToggleLeaderCreationAuth = async (acc: UserAccount) => {
    if (!isAiManager || acc.role !== 'lider' || togglingLeaderAuthId) return;
    const nextAuthorized = !isLeaderAuthorizedToCreate(acc);
    setTogglingLeaderAuthId(acc.id);
    try {
      const res = await setLeaderCreationAuth(acc.id, nextAuthorized);
      onStateChange?.(res.state);
      setBanner({
        type: 'success',
        text: nextAuthorized
          ? `${acc.displayName} ahora está autorizado para crear nuevas cuentas de Distribuidor.`
          : `Se revocó el permiso de ${acc.displayName} para crear cuentas de Distribuidor.`,
      });
    } catch (err) {
      setBanner({
        type: 'error',
        text:
          err instanceof Error
            ? err.message
            : 'No se pudo actualizar la autorización para crear Distribuidores.',
      });
    } finally {
      setTogglingLeaderAuthId(null);
    }
  };

  const handleToggleCrossDistribuidorTransferAuth = async (acc: UserAccount) => {
    if (!isAiManager || acc.role !== 'lider' || togglingCrossTransferId) return;
    const nextAuthorized = !isLeaderAuthorizedToTransferCrossDist(acc);
    setTogglingCrossTransferId(acc.id);
    try {
      const res = await setCrossDistribuidorTransferAuth(acc.id, nextAuthorized);
      onStateChange?.(res.state);
      setBanner({
        type: 'success',
        text: nextAuthorized
          ? `${acc.displayName} ahora está autorizado para pasar leads entre Distribuidores.`
          : `Se revocó el permiso de ${acc.displayName} para traspasar leads entre Distribuidores.`,
      });
    } catch (err) {
      setBanner({
        type: 'error',
        text:
          err instanceof Error
            ? err.message
            : 'No se pudo actualizar la autorización para traspasar leads entre Distribuidores.',
      });
    } finally {
      setTogglingCrossTransferId(null);
    }
  };

  const handleConfirmRoleChange = async () => {
    if (!isAiManager || !confirmRoleChange || promotingAccountId) return;
    const { account: target, targetRole } = confirmRoleChange;
    setPromotingAccountId(target.id);
    try {
      const res = await aiManagerUpdateAccountRole(target.id, targetRole);
      onStateChange?.(res.state);
      setConfirmRoleChange(null);
      setBanner({
        type: 'success',
        text:
          res.message ||
          (targetRole === 'lider'
            ? `${target.displayName} fue promovido de Distribuidor a Propietario.`
            : `${target.displayName} fue bajado de Propietario a Distribuidor.`),
      });
    } catch (err) {
      setBanner({
        type: 'error',
        text:
          err instanceof Error
            ? err.message
            : 'No se pudo actualizar el rango de la cuenta.',
      });
    } finally {
      setPromotingAccountId(null);
    }
  };

  const adminLabel = useMemo(() => {
    const display = (currentDisplayName || currentAdminAccount?.displayName || '').trim();
    const uname = (currentUsername || currentAdminAccount?.username || '').trim();
    if (display && uname && display.toLowerCase() !== uname.toLowerCase()) {
      return `${display} (@${uname})`;
    }
    if (uname) return `@${uname}`;
    return display || 'tu cuenta actual';
  }, [currentDisplayName, currentUsername, currentAdminAccount]);

  useEffect(() => {
    const busy =
      createOpen ||
      Boolean(pendingCreateDraft) ||
      Boolean(editingAccount) ||
      Boolean(passwordModalAccount) ||
      Boolean(secretActionModal) ||
      Boolean(confirmRoleChange);
    onBusyChange?.(busy);
    return () => onBusyChange?.(false);
  }, [
    createOpen,
    pendingCreateDraft,
    editingAccount,
    passwordModalAccount,
    secretActionModal,
    confirmRoleChange,
    onBusyChange,
  ]);

  useEffect(() => {
    if (cError) {
      cErrorRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }, [cError]);

  useEffect(() => {
    if (eError) {
      eErrorRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }, [eError]);

  const existingTags = useMemo(() => {
    const tags = new Set<string>();
    for (const a of accounts) {
      const code = a.tag.trim().toUpperCase();
      if (code) tags.add(code);
    }
    for (const r of referrers) {
      const code = r.code.trim().toUpperCase();
      if (code) tags.add(code);
    }
    return tags;
  }, [accounts, referrers]);

  useEffect(() => {
    if (!cTagTouched && createOpen) {
      if (cDisplayName.trim().length >= 2) {
        setCTag(suggestReferralCodeFromName(cDisplayName, existingTags));
      } else {
        setCTag('');
      }
    }
  }, [cDisplayName, cTagTouched, createOpen, existingTags]);

  const counts = useMemo(() => {
    return {
      all: scopedAccounts.length,
      lider: scopedAccounts.filter((a) => a.role === 'lider').length,
      admin: scopedAccounts.filter((a) => a.role === 'admin').length,
      vendedor: scopedAccounts.filter((a) => a.role === 'vendedor').length,
      telemarketing: scopedAccounts.filter((a) => a.role === 'telemarketing').length,
      ai_manager: scopedAccounts.filter((a) => a.role === 'ai_manager').length,
    };
  }, [scopedAccounts]);

  const visibleAccounts = useMemo(() => {
    if (roleFilter === 'all') return scopedAccounts;
    return scopedAccounts.filter((a) => a.role === roleFilter);
  }, [scopedAccounts, roleFilter]);

  const openCreateModal = (initialRole: CreatableRole = 'vendedor') => {
    let resolvedRole: CreatableRole = initialRole;
    if (resolvedRole === 'lider' && !isAiManager) {
      resolvedRole = 'vendedor';
    }
    if (resolvedRole === 'admin' && !isAiManager && !(isLiderRank && canCreateLeaders)) {
      resolvedRole = 'vendedor';
    }
    setCDisplayName('');
    setCUsername('');
    setCRole(resolvedRole);
    setCTag('');
    setCTagTouched(false);
    setCAvatarUrl('');
    setCPassword('');
    setCConfirmPassword('');
    setCPin('');
    setCLeaderAuthPassword('');
    setCShowLeaderAuthPassword(false);
    setCLeaderAccountId(
      isAiManager
        ? resolvedRole === 'vendedor'
          ? activeLeaderAccounts[0]?.id || ''
          : ''
        : currentUserId || ''
    );
    setCShowPasswords(false);
    setCError(null);
    setPendingCreateDraft(null);
    setCreateOpen(true);
  };

  useEffect(() => {
    if (isAiManager && openCreateAdminSignal > lastCreateAdminSignalRef.current) {
      lastCreateAdminSignalRef.current = openCreateAdminSignal;
      openCreateModal('admin');
    }
  }, [isAiManager, openCreateAdminSignal]);

  const formatCreatableRoleLabel = (role: CreatableRole): string => {
    if (role === 'lider') return 'Propietario';
    if (role === 'admin') return 'Distribuidor';
    if (role === 'vendedor') return 'Vendedor / Embajador';
    return 'Telemarketing';
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (cSubmitting || pendingCreateDraft) return;
    setCError(null);

    const cleanDisplay = cDisplayName.trim();
    const cleanUser = cUsername.trim();
    const cleanTag = normalizeReferralCodeInput(cTag);

    if (cleanDisplay.length < 2) {
      setCError('Ingresa un nombre visible válido (mínimo 2 caracteres).');
      return;
    }
    if (!ACCOUNT_USERNAME_RE.test(cleanUser) || cleanUser.toLowerCase() === 'admincripian') {
      setCError(
        'El usuario debe tener entre 3 y 40 caracteres válidos (solo letras sin acentos, números, . _ - sin espacios).'
      );
      return;
    }
    if (cleanTag.length < 2) {
      setCError('Ingresa un Tag único válido (mínimo 2 caracteres alfanuméricos).');
      return;
    }
    const avatarCheck =
      cRole === 'vendedor' ? validateAvatarUrlInput(cAvatarUrl) : { ok: true, value: null };
    if (!avatarCheck.ok) {
      setCError(avatarCheck.error || 'La foto de perfil no es válida.');
      return;
    }
    if (cPassword.length < 8) {
      setCError('La contraseña debe tener al menos 8 caracteres.');
      return;
    }
    if (cPassword !== cConfirmPassword) {
      setCError('Las contraseñas no coinciden.');
      return;
    }
    const cleanPin = cPin.trim();
    if ((cRole === 'admin' || cRole === 'lider') && !/^\d{4,8}$/.test(cleanPin)) {
      setCError(
        `El PIN 2FA de ${cRole === 'lider' ? 'Propietario' : 'Distribuidor'} es obligatorio y debe tener entre 4 y 8 dígitos.`
      );
      return;
    }
    if (cRole === 'lider' && !isAiManager) {
      setCError('Solo el AI Manager tiene potestad para crear cuentas de Propietario.');
      return;
    }
    if (cRole === 'admin' && isLiderRank && !canCreateLeaders) {
      setCError('Requiere autorización previa del AI Manager para crear nuevos Distribuidores.');
      return;
    }

    const draft: PendingCreateAccountDraft = {
      username: cleanUser,
      displayName: cleanDisplay,
      role: cRole,
      tag: cleanTag,
      ...(cRole === 'vendedor' && avatarCheck.value ? { avatarUrl: avatarCheck.value } : {}),
      ...(isAiManager && (cRole === 'vendedor' || cRole === 'telemarketing')
        ? { leaderAccountId: cLeaderAccountId || null }
        : {}),
      password: cPassword,
      confirmPassword: cConfirmPassword,
      ...(cRole === 'admin' || cRole === 'lider' ? { pin: cleanPin } : {}),
    };

    if (isAiManager) {
      setCSubmitting(true);
      try {
        await onCreateAccount({
          ...draft,
          masterPassword: '',
          adminPassword: '',
        });
        setCreateOpen(false);
        const roleLabel = formatCreatableRoleLabel(draft.role as CreatableRole);
        setBanner({
          type: 'success',
          text: `Cuenta "${draft.displayName}" (${roleLabel}) creada con tag ${draft.tag}.`,
        });
      } catch (err) {
        setCError(
          err instanceof DsbAuthError || err instanceof Error
            ? err.message
            : 'No se pudo crear la cuenta.'
        );
      } finally {
        setCSubmitting(false);
      }
      return;
    }

    // Authorized Propietario creating a new Distribuidor uses the inline royal-violet security confirmation input
    if (isLiderRank && cRole === 'admin') {
      if (!cLeaderAuthPassword.trim()) {
        setCError(
          'Ingresa tu contraseña de Propietario (o la contraseña del AI Manager) para autorizar la creación del nuevo Distribuidor.'
        );
        return;
      }
      setCSubmitting(true);
      try {
        await onCreateAccount({
          ...draft,
          masterPassword: cLeaderAuthPassword,
          adminPassword: cLeaderAuthPassword,
        });
        setCreateOpen(false);
        setCLeaderAuthPassword('');
        setBanner({
          type: 'success',
          text: `Cuenta "${draft.displayName}" (Distribuidor) creada con tag ${draft.tag}.`,
        });
      } catch (err) {
        setCError(
          err instanceof DsbAuthError || err instanceof Error
            ? err.message
            : 'No se pudo autorizar la creación del nuevo Distribuidor.'
        );
      } finally {
        setCSubmitting(false);
      }
      return;
    }

    setPendingCreateDraft(draft);
  };

  const handleAuthorizeCreateAccount = async (authSecret: string) => {
    if (!pendingCreateDraft) return;
    const draft = pendingCreateDraft;
    setCSubmitting(true);
    try {
      await onCreateAccount({
        ...draft,
        masterPassword: authSecret,
        adminPassword: authSecret,
      });
      setPendingCreateDraft(null);
      setCreateOpen(false);
      const roleLabel = formatCreatableRoleLabel(draft.role as CreatableRole);
      setBanner({
        type: 'success',
        text: `Cuenta "${draft.displayName}" (${roleLabel}) creada con tag ${draft.tag}.`,
      });
    } finally {
      setCSubmitting(false);
    }
  };

  const openEditModal = (acc: UserAccount) => {
    setEditingAccount(acc);
    setEDisplayName(acc.displayName);
    setETag(acc.tag);
    setEAvatarUrl(acc.avatarUrl || '');
    setELeaderAccountId(acc.leaderAccountId || '');
    setEActive(acc.active);
    setEMasterPassword('');
    setEShowMaster(false);
    setEError(null);
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingAccount || eSubmitting) return;
    setEError(null);

    const cleanDisplay = eDisplayName.trim();
    const cleanTag = normalizeReferralCodeInput(eTag);

    if (cleanDisplay.length < 2) {
      setEError('El nombre visible debe tener al menos 2 caracteres.');
      return;
    }
    if (cleanTag.length < 2) {
      setEError('El Tag debe tener al menos 2 caracteres alfanuméricos.');
      return;
    }
    const avatarCheck =
      editingAccount.role === 'vendedor'
        ? validateAvatarUrlInput(eAvatarUrl)
        : { ok: true, value: null };
    if (!avatarCheck.ok) {
      setEError(avatarCheck.error || 'La foto de perfil no es válida.');
      return;
    }
    if (!isAiManager && !eMasterPassword) {
      setEError(`Ingresa tu contraseña de ${currentRoleLabel} para guardar los cambios.`);
      return;
    }

    setESubmitting(true);
    try {
      await onUpdateAccount(editingAccount.id, {
        masterPassword: isAiManager ? '' : eMasterPassword,
        displayName: cleanDisplay,
        tag: cleanTag,
        ...(editingAccount.role === 'vendedor' ? { avatarUrl: avatarCheck.value } : {}),
        ...(isAiManager &&
        (editingAccount.role === 'vendedor' || editingAccount.role === 'telemarketing')
          ? { leaderAccountId: eLeaderAccountId || null }
          : {}),
        active: eActive,
      });
      setEditingAccount(null);
      setBanner({
        type: 'success',
        text: `Cuenta "${cleanDisplay}" actualizada correctamente.`,
      });
    } catch (err) {
      setEError(
        err instanceof DsbAuthError || err instanceof Error
          ? err.message
          : 'No se pudo actualizar la cuenta.'
      );
    } finally {
      setESubmitting(false);
    }
  };

  const openPasswordModal = (acc: UserAccount) => {
    setPasswordModalAccount(acc);
    setPCurrent('');
    setPNew('');
    setPConfirm('');
    setPShow(false);
    setPError(null);
  };

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!passwordModalAccount || pSubmitting) return;
    setPError(null);

    const isPropietarioEditingDistribuidor =
      isLiderRank && passwordModalAccount.role === 'admin';

    if (!isAiManager && !pCurrent) {
      setPError(
        isPropietarioEditingDistribuidor
          ? 'Ingresa tu contraseña de Propietario para autorizar el cambio.'
          : 'Ingresa la contraseña antigua del usuario.'
      );
      return;
    }
    if (pNew.length < 8) {
      setPError('La nueva contraseña debe tener al menos 8 caracteres.');
      return;
    }
    if ((!isAiManager && pNew !== pConfirm) || (isAiManager && pConfirm && pNew !== pConfirm)) {
      setPError('La nueva contraseña y su confirmación no coinciden.');
      return;
    }

    setPSubmitting(true);
    try {
      const msg = await onUpdateAccountPassword(
        passwordModalAccount.id,
        isAiManager
          ? {
              newPassword: pNew,
              ...(pConfirm ? { confirmNewPassword: pConfirm } : {}),
            }
          : isPropietarioEditingDistribuidor
            ? {
                currentPassword: '',
                adminPassword: pCurrent,
                newPassword: pNew,
                confirmNewPassword: pConfirm,
              }
            : {
                currentPassword: pCurrent,
                newPassword: pNew,
                confirmNewPassword: pConfirm,
              }
      );
      setPasswordModalAccount(null);
      setBanner({
        type: 'success',
        text: `${msg} (${passwordModalAccount.displayName})`,
      });
    } catch (err) {
      setPError(
        err instanceof DsbAuthError || err instanceof Error
          ? err.message
          : 'No se pudo cambiar la contraseña.'
      );
    } finally {
      setPSubmitting(false);
    }
  };

  const openSecretAction = (kind: 'delete' | 'toggle', account: UserAccount) => {
    setSecretActionModal({ kind, account });
    setSMasterPassword('');
    setSShowMaster(false);
    setSError(null);
  };

  const handleSecretActionSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!secretActionModal || sSubmitting) return;
    setSError(null);
    if (!isAiManager && !sMasterPassword) {
      setSError(`Ingresa tu contraseña de ${currentRoleLabel}.`);
      return;
    }

    const { kind, account } = secretActionModal;
    const effectiveSecret = isAiManager ? '' : sMasterPassword;
    setSSubmitting(true);
    try {
      if (kind === 'delete') {
        await onDeleteAccount(account.id, effectiveSecret);
        setBanner({
          type: 'success',
          text: `Cuenta "${account.displayName}" eliminada.`,
        });
      } else {
        await onUpdateAccount(account.id, {
          masterPassword: effectiveSecret,
          active: !account.active,
        });
        setBanner({
          type: 'success',
          text: account.active
            ? `Cuenta "${account.displayName}" desactivada.`
            : `Cuenta "${account.displayName}" reactivada.`,
        });
      }
      setSecretActionModal(null);
    } catch (err) {
      setSError(
        err instanceof DsbAuthError || err instanceof Error
          ? err.message
          : `Contraseña de ${currentRoleLabel} incorrecta o error al aplicar la acción.`
      );
    } finally {
      setSSubmitting(false);
    }
  };

  const adminTheme = getRoleTheme(userRole);

  return (
    <div className="space-y-4">
      {/* Header */}
      <motion.section
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
        className="relative overflow-hidden dsb-glass rounded-[22px] sm:rounded-[26px] p-3.5 sm:p-5"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-1"
          style={{ background: adminTheme.headerStrip }}
        />
        <div className="relative flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex items-start gap-3 min-w-0">
            <div className="flex shrink-0 items-center justify-center">
              <RoleSymbolSvg
                role={userRole}
                className="h-10 w-10 sm:h-11 sm:w-11 drop-shadow-[0_3px_8px_rgba(0,0,0,0.24)]"
                animated={false}
              />
            </div>
            <div className="min-w-0">
              <span
                className={`inline-flex items-center gap-1.5 text-[10.5px] font-bold uppercase tracking-[0.14em] ${
                  isLiderRank ? 'text-[#6D28D9]' : 'text-[#8B0018]'
                }`}
              >
                <ShieldCheck
                  className={`h-3.5 w-3.5 shrink-0 ${isLiderRank ? 'text-[#7C3AED]' : 'text-[#B91C1C]'}`}
                />
                {isAiManager
                  ? 'Directorio Global · Autoridad AI Manager'
                  : 'Gestión de Cuentas y Tags Únicos'}
              </span>
              <h2 className="font-serif text-lg sm:text-xl font-bold text-[#22150E] leading-snug">
                {isAiManager
                  ? 'Todas las Cuentas (Propietarios, Distribuidores, Vendedores y Telemarketing)'
                  : isLiderRank
                    ? 'Cuentas de Tu Organización de Propietario'
                    : 'Cuentas de Telemarketing y Vendedores'}
              </h2>
              <p className="text-xs text-[#594133] mt-0.5 max-w-2xl">
                {isAiManager
                  ? 'Crea, edita, activa/desactiva o elimina cualquier cuenta (incluyendo Propietarios y Distribuidores) en 1 clic sin contraseñas. Autoriza qué Propietarios pueden crear nuevos Distribuidores o rota claves/PIN 2FA desde Centro AI.'
                  : isLiderRank
                    ? `Cada Vendedor / Embajador tiene su Tag único sincronizado con Estudio QR y Métricas. ${
                        canCreateLeaders
                          ? 'Además, cuentas con autorización activa del AI Manager para crear nuevos Distribuidores.'
                          : 'Crear, editar o eliminar cuentas de equipo se autoriza con tu contraseña de Propietario.'
                      } (${adminLabel}).`
                    : `Cada Vendedor / Embajador tiene su Tag único sincronizado con Estudio QR y Métricas. Crear, editar o eliminar cuentas de equipo se autoriza con tu contraseña (${adminLabel}).`}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => openCreateModal('vendedor')}
            style={{ background: adminTheme.heroGradient }}
            className="inline-flex min-h-[42px] w-full sm:w-auto items-center justify-center gap-1.5 rounded-full px-5 py-2 text-xs font-bold text-white shadow-md hover:brightness-110 active:scale-[0.985] transition-all cursor-pointer shrink-0"
          >
            <UserPlus className="h-4 w-4 shrink-0" />
            Crear cuenta nueva
          </button>
        </div>
      </motion.section>

      {/* Banner */}
      <AnimatePresence>
        {banner && (
          <motion.div
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            className={`flex items-start justify-between gap-3 rounded-2xl border backdrop-blur-md px-4 py-3 text-xs font-semibold ${
              banner.type === 'success'
                ? 'border-emerald-200 bg-emerald-50/90 text-emerald-900'
                : 'border-rose-200 bg-rose-50/90 text-rose-900'
            }`}
          >
            <div className="flex items-start gap-2">
              {banner.type === 'success' ? (
                <Check className="h-4 w-4 shrink-0 text-emerald-600 mt-0.5" />
              ) : (
                <AlertTriangle className="h-4 w-4 shrink-0 text-rose-600 mt-0.5" />
              )}
              <span>{banner.text}</span>
            </div>
            <button
              type="button"
              onClick={() => setBanner(null)}
              className="text-current opacity-70 hover:opacity-100 cursor-pointer shrink-0"
              aria-label="Cerrar aviso"
            >
              <X className="h-4 w-4" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Filter Pills + Directory */}
      <section className="dsb-glass rounded-[22px] sm:rounded-[26px] p-3.5 sm:p-5 space-y-3.5">
        <div className="flex items-center gap-1.5 overflow-x-auto overscroll-x-contain max-w-full sm:flex-wrap border-b border-slate-900/10 pb-3 -mx-0.5 px-0.5">
          {(
            [
              { id: 'all' as const, label: `Todas (${counts.all})`, roleKey: userRole },
              ...(isAiManager || isLiderRank
                ? [
                    {
                      id: 'lider' as const,
                      label: isAiManager
                        ? `Propietarios (${counts.lider})`
                        : `Mi cuenta Propietario (${counts.lider})`,
                      roleKey: 'lider' as const,
                    },
                  ]
                : []),
              ...(isAiManager || !isLiderRank || counts.admin > 0
                ? [
                    {
                      id: 'admin' as const,
                      label:
                        isAiManager || isLiderRank
                          ? `Distribuidores (${counts.admin})`
                          : `Mi cuenta Distribuidor (${counts.admin})`,
                      roleKey: 'admin' as const,
                    },
                  ]
                : []),
              {
                id: 'vendedor' as const,
                label: `Vendedores / Embajadores (${counts.vendedor})`,
                roleKey: 'vendedor' as const,
              },
              {
                id: 'telemarketing' as const,
                label: `Telemarketing (${counts.telemarketing})`,
                roleKey: 'telemarketing' as const,
              },
              ...(isAiManager && counts.ai_manager > 0
                ? [
                    {
                      id: 'ai_manager' as const,
                      label: `AI Manager (${counts.ai_manager})`,
                      roleKey: 'ai_manager' as const,
                    },
                  ]
                : []),
            ]
          ).map((tab) => {
            const active = roleFilter === tab.id;
            const tabTheme = getRoleTheme(tab.roleKey);
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setRoleFilter(tab.id)}
                className={`inline-flex items-center gap-1.5 shrink-0 whitespace-nowrap min-h-[36px] rounded-full px-3.5 py-1 text-xs font-semibold transition-all cursor-pointer ${
                  active
                    ? tabTheme.activePillClass
                    : 'dsb-glass-subtle text-[#594133] hover:bg-white/80'
                }`}
              >
                {tab.id !== 'all' && (
                  <RoleSymbolSvg role={tab.roleKey} className="h-4 w-4 shrink-0" animated={false} />
                )}
                {tab.label}
              </button>
            );
          })}
        </div>

        {visibleAccounts.length === 0 ? (
          <div className="dsb-glass-subtle rounded-2xl border-dashed border-[#DEC9AE] py-10 px-4 text-center space-y-2.5">
            <p className="font-serif text-lg font-semibold text-[#594133]">
              No hay cuentas en esta categoría
            </p>
            <p className="text-xs text-[#6E5341]">
              Crea una cuenta de equipo para comenzar.
            </p>
            <button
              type="button"
              onClick={() =>
                openCreateModal(
                  roleFilter === 'admin' && (isAiManager || (isLiderRank && canCreateLeaders))
                    ? 'admin'
                    : roleFilter === 'lider' && isAiManager
                      ? 'lider'
                      : 'vendedor'
                )
              }
              style={{ background: adminTheme.heroGradient }}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full px-5 py-2 text-xs font-bold text-white hover:brightness-110 cursor-pointer shadow-sm"
            >
              <Plus className="h-4 w-4" />
              Crear cuenta nueva
            </button>
          </div>
        ) : (
          <div className="space-y-2.5">
            {visibleAccounts.map((acc) => {
              const isLiderAcc = acc.role === 'lider';
              const isAdminAcc = acc.role === 'admin';
              const isOrgRootAcc = isLiderAcc || isAdminAcc;
              const isAiMgrAcc = acc.role === 'ai_manager';
              const isSelf = Boolean(
                (currentUserId && acc.id === currentUserId) ||
                  (!currentUserId &&
                    currentUsername &&
                    acc.username.toLowerCase() === currentUsername.trim().toLowerCase())
              );
              const accTheme = getRoleTheme(acc.role);
              const liderAuthorized = isLiderAcc && isLeaderAuthorizedToCreate(acc);
              const isTogglingThisAuth = togglingLeaderAuthId === acc.id;
              const liderCrossTransferAuthorized =
                isLiderAcc && isLeaderAuthorizedToTransferCrossDist(acc);
              const isTogglingThisCrossTransfer = togglingCrossTransferId === acc.id;

              return (
                <div
                  key={acc.id}
                  data-dsb-card={!acc.active ? 'locked' : undefined}
                  style={{
                    borderColor: acc.active ? accTheme.borderTint : undefined,
                  }}
                  className={`relative overflow-hidden min-w-0 max-w-full rounded-2xl border p-3 sm:p-3.5 flex flex-col gap-3 transition-all duration-200 ${
                    !acc.active
                      ? 'border-stone-300/80 bg-stone-100/65 backdrop-blur-md opacity-80'
                      : 'dsb-glass-subtle bg-white/70 hover:bg-white/85 hover:shadow-sm'
                  }`}
                >
                  {/* Signature role side-bar */}
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-y-0 left-0 w-1"
                    style={{ background: acc.active ? accTheme.heroGradient : '#a8a29e' }}
                  />

                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                    <div className="flex items-start gap-3 min-w-0 flex-1 pl-1.5">
                      {acc.role === 'vendedor' ? (
                        <div className="relative shrink-0">
                          <AmbassadorAvatar
                            name={acc.displayName}
                            avatarUrl={acc.avatarUrl}
                            size="md"
                            ring={acc.active ? 'gold' : 'subtle'}
                          />
                          <span
                            className="absolute -bottom-1 -right-1 drop-shadow-[0_2px_4px_rgba(0,0,0,0.35)]"
                            aria-hidden="true"
                          >
                            <RoleSymbolSvg role="vendedor" className="h-5 w-5" animated={false} />
                          </span>
                        </div>
                      ) : (
                        <div className="flex shrink-0 items-center justify-center">
                          <RoleSymbolSvg
                            role={acc.role}
                            className="h-9 w-9 sm:h-10 sm:w-10 drop-shadow-[0_3px_8px_rgba(0,0,0,0.24)]"
                            animated={false}
                          />
                        </div>
                      )}

                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2.5 min-w-0">
                          <h3 className="text-[14.5px] font-bold text-[#22150E] min-w-0 max-w-full break-words">
                            {acc.displayName}
                          </h3>
                          <span className="font-mono text-xs text-[#594133] bg-white/80 border border-slate-900/10 rounded-md px-2 py-0.5 max-w-full break-all sm:truncate">
                            @{acc.username}
                          </span>
                          <RoleEmblemBadge
                            role={acc.role}
                            tag={acc.tag}
                            size="sm"
                            showCodename
                          />
                          {(acc.role === 'vendedor' || acc.role === 'telemarketing') && (() => {
                            const leaderInfo = resolveAccountLeaderLabel(acc);
                            return (
                              <span
                                className={`inline-flex max-w-full flex-wrap items-baseline gap-1 text-xs font-bold ${
                                  leaderInfo.isGlobal
                                    ? 'text-[#0B4F6C]'
                                    : leaderInfo.isUnassigned
                                      ? 'text-[#8A5610]'
                                      : leaderInfo.leaderRole === 'lider'
                                        ? 'text-[#6D28D9]'
                                        : 'text-[#8B0018]'
                                }`}
                              >
                                <span
                                  data-dsb-role-label={leaderInfo.leaderRole}
                                  className="font-role-fraktur text-[16px] leading-none"
                                >
                                  {leaderInfo.leaderRole === 'lider' ? 'Propietario' : 'Distribuidor'}
                                </span>
                                <span className="break-words">: {leaderInfo.label}</span>
                              </span>
                            );
                          })()}
                          {!acc.active && (
                            <span className="rounded-full bg-stone-200 px-2 py-0.5 text-[10px] font-bold text-stone-700">
                              Inactiva
                            </span>
                          )}
                        </div>

                        <p className="text-[11px] text-[#6E5341]">
                          Creada: {formatDate(acc.createdAt)} · Acceso:{' '}
                          {isAiMgrAcc
                            ? '2FA Cognitivo · Autoridad Suprema'
                            : isOrgRootAcc
                              ? 'Usuario + Contraseña + PIN 2FA'
                              : 'Usuario + Contraseña (sin PIN)'}
                        </p>
                      </div>
                    </div>

                    {/* Per-account actions */}
                    <div className="flex flex-wrap items-center gap-1.5 w-full lg:w-auto lg:shrink-0 pt-2 border-t border-slate-900/10 lg:pt-0 lg:border-t-0">
                      {isAiMgrAcc ? (
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="inline-flex items-center gap-1 rounded-xl border border-amber-300/80 bg-amber-50/85 px-3 py-1.5 text-[11px] font-bold text-amber-900">
                            <Crown className="h-3.5 w-3.5 text-amber-700 shrink-0" />
                            Cuenta Suprema
                          </span>
                          {onGoToAiControl && (
                            <button
                              type="button"
                              onClick={onGoToAiControl}
                              className="inline-flex min-h-[36px] items-center gap-1 rounded-xl border border-[#DFCBB3] bg-white px-3 py-1.5 text-xs font-bold text-[#594133] hover:bg-[#FAF1E4] cursor-pointer"
                            >
                              Centro AI
                              <ArrowRight className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      ) : !isOrgRootAcc ? (
                        <>
                          <button
                            type="button"
                            onClick={() => openPasswordModal(acc)}
                            className="inline-flex min-h-[42px] sm:min-h-[36px] flex-1 sm:flex-none min-w-0 items-center justify-center gap-1.5 rounded-xl border border-[#DFCBB3] bg-[#FAF3E8] px-3 py-1.5 text-xs font-bold text-[#594133] hover:bg-[#F3E4CE] transition-colors cursor-pointer"
                          >
                            <KeyRound className="h-3.5 w-3.5 text-[#B84A27] shrink-0" />
                            <span className="truncate">Cambiar contraseña</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => openEditModal(acc)}
                            className="inline-flex min-h-[42px] sm:min-h-[36px] flex-1 sm:flex-none items-center justify-center gap-1 rounded-xl border border-[#DFCBB3] bg-white px-3 py-1.5 text-xs font-semibold text-[#594133] hover:bg-[#FAF1E4] transition-colors cursor-pointer"
                          >
                            <Edit3 className="h-3.5 w-3.5 shrink-0" />
                            Editar
                          </button>

                          <button
                            type="button"
                            onClick={() => openSecretAction('toggle', acc)}
                            className={`inline-flex min-h-[42px] sm:min-h-[36px] flex-1 sm:flex-none items-center justify-center gap-1 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                              acc.active
                                ? 'border-emerald-200 bg-emerald-50/70 text-emerald-800 hover:bg-emerald-100'
                                : 'border-stone-300 bg-stone-100 text-stone-700 hover:bg-stone-200'
                            }`}
                          >
                            <Power className="h-3.5 w-3.5 shrink-0" />
                            {acc.active ? 'Desactivar' : 'Activar'}
                          </button>

                          {!isSelf && (
                            <button
                              type="button"
                              onClick={() => openSecretAction('delete', acc)}
                              title="Eliminar cuenta"
                              aria-label={`Eliminar cuenta ${acc.displayName}`}
                              className="inline-flex min-h-[42px] min-w-[42px] sm:min-h-[36px] sm:min-w-[36px] shrink-0 items-center justify-center rounded-xl border border-rose-200 bg-rose-50/70 text-rose-700 hover:bg-rose-100 transition-colors cursor-pointer"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </>
                      ) : isAiManager ? (
                        <>
                          {onGoToAiControl && (
                            <button
                              type="button"
                              onClick={onGoToAiControl}
                              className="inline-flex min-h-[42px] sm:min-h-[36px] flex-1 sm:flex-none min-w-0 items-center justify-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-bold text-amber-900 hover:bg-amber-100 transition-colors cursor-pointer"
                            >
                              <Crown className="h-3.5 w-3.5 text-amber-700 shrink-0" />
                              <span className="truncate">Clave / PIN en Centro AI</span>
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => openEditModal(acc)}
                            className="inline-flex min-h-[42px] sm:min-h-[36px] flex-1 sm:flex-none items-center justify-center gap-1 rounded-xl border border-[#DFCBB3] bg-white px-3 py-1.5 text-xs font-semibold text-[#594133] hover:bg-[#FAF1E4] transition-colors cursor-pointer"
                          >
                            <Edit3 className="h-3.5 w-3.5 shrink-0" />
                            Editar
                          </button>
                          <button
                            type="button"
                            onClick={() => openSecretAction('toggle', acc)}
                            className={`inline-flex min-h-[42px] sm:min-h-[36px] flex-1 sm:flex-none items-center justify-center gap-1 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                              acc.active
                                ? 'border-emerald-200 bg-emerald-50/70 text-emerald-800 hover:bg-emerald-100'
                                : 'border-stone-300 bg-stone-100 text-stone-700 hover:bg-stone-200'
                            }`}
                          >
                            <Power className="h-3.5 w-3.5 shrink-0" />
                            {acc.active ? 'Desactivar' : 'Activar'}
                          </button>
                          {!isSelf && (
                            <button
                              type="button"
                              onClick={() => openSecretAction('delete', acc)}
                              title={`Eliminar cuenta de ${isLiderAcc ? 'Propietario' : 'Distribuidor'}`}
                              aria-label={`Eliminar cuenta ${acc.displayName}`}
                              className="inline-flex min-h-[42px] min-w-[42px] sm:min-h-[36px] sm:min-w-[36px] shrink-0 items-center justify-center rounded-xl border border-rose-200 bg-rose-50/70 text-rose-700 hover:bg-rose-100 transition-colors cursor-pointer"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </>
                      ) : isLiderRank &&
                        isAdminAcc &&
                        !isSelf &&
                        (!acc.leaderAccountId ||
                          !currentUserId ||
                          acc.leaderAccountId === currentUserId) ? (
                        <button
                          type="button"
                          onClick={() => openPasswordModal(acc)}
                          className="inline-flex min-h-[42px] sm:min-h-[36px] flex-1 sm:flex-none min-w-0 items-center justify-center gap-1.5 rounded-xl border border-violet-300/80 bg-violet-50/90 px-3.5 py-1.5 text-xs font-bold text-[#5B21B6] hover:bg-violet-100 transition-colors cursor-pointer"
                        >
                          <KeyRound className="h-3.5 w-3.5 text-[#7C3AED] shrink-0" />
                          <span className="truncate">Cambiar contraseña</span>
                        </button>
                      ) : (
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="inline-flex items-baseline gap-1.5 text-xs font-semibold text-[#7B5D4A]">
                            Tu cuenta de{' '}
                            <span
                              data-dsb-role-label={acc.role}
                              className={`font-role-fraktur text-[18px] leading-none ${
                                isLiderAcc ? 'text-[#6D28D9]' : 'text-[#8B0018]'
                              }`}
                            >
                              {isLiderAcc ? 'Propietario' : 'Distribuidor'}
                            </span>
                          </span>
                          {isLiderAcc && canCreateLeaders && (
                            <span className="inline-flex items-center gap-1 rounded-full border border-violet-300 bg-violet-50 px-2.5 py-0.5 text-[10.5px] font-bold text-[#6D28D9]">
                              <ShieldCheck className="h-3 w-3 shrink-0" />
                              Autorizado para crear Distribuidores
                            </span>
                          )}
                          {isLiderAcc && liderCrossTransferAuthorized && (
                            <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/45 bg-gradient-to-r from-violet-500/15 to-emerald-500/15 px-2.5 py-0.5 text-[10.5px] font-bold text-emerald-700">
                              <ArrowRightLeft className="h-3 w-3 shrink-0 text-[#7C3AED]" />
                              Autorizado para pasar leads entre Distribuidores
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* AI Manager Security Toggles: Autorizar crear Distribuidores + Traspasar leads entre Distribuidores + Demote Propietario -> Distribuidor */}
                  {isAiManager && isLiderAcc && (
                    <div className="pl-1.5 pt-2.5 border-t border-violet-400/25 space-y-2.5">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                        <div className="flex flex-wrap items-center gap-2 min-w-0">
                          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#5B21B6]">
                            <Crown className="h-3.5 w-3.5 text-[#7C3AED] shrink-0" />
                            <span>Autorizar crear Distribuidores</span>
                          </span>
                          <span
                            className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[10.5px] font-bold ${
                              liderAuthorized
                                ? 'border-emerald-400/45 bg-gradient-to-r from-violet-500/15 to-emerald-500/15 text-emerald-700'
                                : 'border-slate-300/70 bg-slate-500/10 text-slate-600'
                            }`}
                          >
                            <span
                              className={`h-1.5 w-1.5 rounded-full ${
                                liderAuthorized ? 'bg-emerald-500' : 'bg-slate-400'
                              }`}
                            />
                            {liderAuthorized
                              ? 'Autorizado para crear Distribuidores'
                              : 'Creación de Distribuidores bloqueada'}
                          </span>
                        </div>

                        <button
                          type="button"
                          role="switch"
                          aria-checked={liderAuthorized}
                          aria-label={`Autorizar a ${acc.displayName} para crear Distribuidores`}
                          disabled={isTogglingThisAuth}
                          onClick={() => void handleToggleLeaderCreationAuth(acc)}
                          data-preserve-surface="true"
                          className={`relative inline-flex h-7 w-13 shrink-0 items-center self-start sm:self-auto rounded-full border transition-all cursor-pointer disabled:opacity-60 ${
                            liderAuthorized
                              ? 'border-[#C4B5FD]/80 bg-gradient-to-r from-[#5B21B6] via-[#7C3AED] to-[#C8962E] shadow-[0_4px_14px_-3px_rgba(124,58,237,0.6)]'
                              : 'border-slate-400/50 bg-slate-500/35'
                          }`}
                        >
                          <span
                            className={`inline-block h-5 w-5 transform rounded-full bg-white shadow-md transition-transform ${
                              liderAuthorized ? 'translate-x-7' : 'translate-x-1'
                            }`}
                          />
                        </button>
                      </div>

                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pt-2 border-t border-violet-400/20">
                        <div className="flex flex-wrap items-center gap-2 min-w-0">
                          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#5B21B6]">
                            <ArrowRightLeft className="h-3.5 w-3.5 text-[#7C3AED] shrink-0" />
                            <span>Traspasar leads entre Distribuidores</span>
                          </span>
                          <span
                            className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[10.5px] font-bold ${
                              liderCrossTransferAuthorized
                                ? 'border-emerald-400/45 bg-gradient-to-r from-violet-500/15 to-emerald-500/15 text-emerald-700'
                                : 'border-slate-300/70 bg-slate-500/10 text-slate-600'
                            }`}
                          >
                            <span
                              className={`h-1.5 w-1.5 rounded-full ${
                                liderCrossTransferAuthorized ? 'bg-emerald-500' : 'bg-slate-400'
                              }`}
                            />
                            {liderCrossTransferAuthorized
                              ? 'Autorizado para pasar leads entre Distribuidores'
                              : 'Traspaso entre Distribuidores bloqueado'}
                          </span>
                        </div>

                        <button
                          type="button"
                          role="switch"
                          aria-checked={liderCrossTransferAuthorized}
                          aria-label={`Autorizar a ${acc.displayName} para traspasar leads entre Distribuidores`}
                          disabled={isTogglingThisCrossTransfer}
                          onClick={() => void handleToggleCrossDistribuidorTransferAuth(acc)}
                          data-preserve-surface="true"
                          className={`relative inline-flex h-7 w-13 shrink-0 items-center self-start sm:self-auto rounded-full border transition-all cursor-pointer disabled:opacity-60 ${
                            liderCrossTransferAuthorized
                              ? 'border-[#C4B5FD]/80 bg-gradient-to-r from-[#5B21B6] via-[#7C3AED] to-[#C8962E] shadow-[0_4px_14px_-3px_rgba(124,58,237,0.6)]'
                              : 'border-slate-400/50 bg-slate-500/35'
                          }`}
                        >
                          <span
                            className={`inline-block h-5 w-5 transform rounded-full bg-white shadow-md transition-transform ${
                              liderCrossTransferAuthorized ? 'translate-x-7' : 'translate-x-1'
                            }`}
                          />
                        </button>
                      </div>

                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-2 border-t border-rose-400/20">
                        <span className="text-[11px] text-[#6B5447]">
                          Revoca privilegios de Propietario conservando equipo y prospectos.
                        </span>
                        <button
                          type="button"
                          disabled={promotingAccountId === acc.id}
                          onClick={() =>
                            setConfirmRoleChange({ account: acc, targetRole: 'admin' })
                          }
                          data-preserve-surface="true"
                          className="inline-flex min-h-[40px] sm:min-h-[34px] shrink-0 items-center justify-center gap-1.5 self-start sm:self-auto rounded-xl border border-rose-400/55 bg-gradient-to-r from-[#6E0A19] via-[#8B0018] to-[#A31629] px-3 py-1.5 text-xs font-bold text-white shadow-xs hover:brightness-110 transition-all cursor-pointer disabled:opacity-60"
                        >
                          <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[#FDE68A]" />
                          <span>
                            {promotingAccountId === acc.id
                              ? 'Actualizando...'
                              : 'Bajar a Distribuidor'}
                          </span>
                        </button>
                      </div>
                    </div>
                  )}

                  {/* AI Manager Action: Promote Distribuidor -> Propietario */}
                  {isAiManager && isAdminAcc && (
                    <div className="pl-1.5 pt-2.5 border-t border-violet-400/25 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                      <div className="flex flex-wrap items-center gap-2 min-w-0">
                        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#5B21B6]">
                          <Crown className="h-3.5 w-3.5 text-[#7C3AED] shrink-0" />
                          <span>Ascender rango a Propietario</span>
                        </span>
                        <span className="text-[11px] text-[#6B5447]">
                          Conserva equipo, prospectos y credenciales sin pérdida de datos.
                        </span>
                      </div>
                      <button
                        type="button"
                        disabled={promotingAccountId === acc.id}
                        onClick={() =>
                          setConfirmRoleChange({ account: acc, targetRole: 'lider' })
                        }
                        data-preserve-surface="true"
                        className="inline-flex min-h-[42px] sm:min-h-[36px] shrink-0 items-center justify-center gap-1.5 self-start sm:self-auto rounded-xl border border-[#C4B5FD]/70 bg-gradient-to-r from-[#5B21B6] via-[#7C3AED] to-[#6D28D9] px-3.5 py-1.5 text-xs font-bold text-white shadow-[0_6px_18px_-4px_rgba(109,40,217,0.5)] hover:brightness-110 transition-all cursor-pointer disabled:opacity-60"
                      >
                        <Crown className="h-3.5 w-3.5 shrink-0 text-[#DDD6FE]" />
                        <span>
                          {promotingAccountId === acc.id
                            ? 'Promoviendo...'
                            : 'Promover a Propietario'}
                        </span>
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Compact Single-Card Policy Banner */}
      <section
        aria-label="Política de credenciales de Propietarios y Distribuidores"
        className="relative overflow-hidden dsb-glass rounded-[20px] sm:rounded-[22px] p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        style={{ borderColor: adminTheme.borderTint }}
      >
        <div className="flex items-start sm:items-center gap-3 min-w-0">
          <div
            data-preserve-surface="true"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-[#FDE68A] shadow-sm border border-white/20"
            style={{ background: adminTheme.heroGradient }}
          >
            {isAiManager ? <Crown className="h-4.5 w-4.5" /> : <Lock className="h-4.5 w-4.5" />}
          </div>
          <div className="min-w-0">
            <p className="text-xs sm:text-sm font-bold text-[#22150E] leading-snug">
              {isAiManager
                ? 'Cambio de contraseña y PIN 2FA de cuentas de Propietario y Distribuidor'
                : isLiderRank
                  ? 'El cambio de contraseña o PIN de tu cuenta de Propietario es gestionado exclusivamente por el AI Manager.'
                  : `El cambio de contraseña o PIN de cuentas de ${currentRoleLabel} es gestionado exclusivamente por el AI Manager.`}
            </p>
            <p className="text-[11px] sm:text-xs text-[#6E5341] mt-0.5">
              {isAiManager
                ? 'Usa Centro AI para rotar contraseñas, PINs 2FA, autorizar creación de Distribuidores, traspaso entre Distribuidores y revocar sesiones activas en 1 clic.'
                : isLiderRank
                  ? 'Puedes cambiar la contraseña de tus Distribuidores y equipo confirmando con tu propia contraseña de Propietario; tu propia clave y PIN 2FA solo los gestiona el AI Manager.'
                  : `Por política de seguridad institucional, solo el AI Manager puede modificar credenciales de ${currentRoleLabel}.`}
            </p>
          </div>
        </div>
        {isAiManager && onGoToAiControl && (
          <button
            type="button"
            onClick={onGoToAiControl}
            style={{ background: adminTheme.heroGradient }}
            className="inline-flex min-h-[38px] w-full sm:w-auto shrink-0 items-center justify-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-bold text-white shadow-sm hover:brightness-110 cursor-pointer"
          >
            <span>Ir a Centro AI</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        )}
      </section>

      {/* Modal 1: Create Account */}
      <AnimatePresence>
        {createOpen && (
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="create-account-title"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#1c1009]/65 backdrop-blur-xs p-3 sm:p-4 overflow-y-auto overscroll-contain"
            onMouseDown={(e) => {
              createBackdropDownRef.current = e.target === e.currentTarget;
            }}
            onClick={(e) => {
              const startedOnBackdrop = createBackdropDownRef.current;
              createBackdropDownRef.current = false;
              if (!startedOnBackdrop || e.target !== e.currentTarget) return;
              if (cSubmitting || pendingCreateDraft) return;
              setCreateOpen(false);
            }}
          >
            <motion.form
              initial={{ opacity: 0, scale: 0.95, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96 }}
              onClick={(e) => e.stopPropagation()}
              onSubmit={handleCreateSubmit}
              noValidate
              autoComplete="off"
              className="dsb-glass-strong w-full max-w-[calc(100vw-1.5rem)] sm:max-w-lg max-h-[90dvh] overflow-y-auto overscroll-contain rounded-[22px] sm:rounded-[26px] border border-[#E6D5BF] p-4 sm:p-6 shadow-2xl space-y-3.5 sm:space-y-4"
            >
              <div className="flex items-start justify-between gap-2.5 sm:gap-3">
                <div className="min-w-0 flex-1">
                  <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#9A6315]">
                    Nueva Cuenta de Equipo
                  </span>
                  <h3 id="create-account-title" className="font-serif text-lg sm:text-xl font-bold text-[#22150E] leading-snug">
                    Crear Usuario y Tag Único
                  </h3>
                </div>
                <button
                  type="button"
                  disabled={cSubmitting || Boolean(pendingCreateDraft)}
                  onClick={() => setCreateOpen(false)}
                  aria-label="Cerrar modal"
                  className="flex min-h-[42px] min-w-[42px] shrink-0 items-center justify-center rounded-full text-[#7B5D4A] hover:bg-[#FAF1E4] cursor-pointer disabled:opacity-50"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div
                className={`grid grid-cols-1 ${
                  isAiManager ? 'sm:grid-cols-2' : isLiderRank ? 'sm:grid-cols-3' : 'sm:grid-cols-2'
                } gap-2`}
              >
                {(isAiManager
                  ? (['lider', 'admin', 'vendedor', 'telemarketing'] as const)
                  : isLiderRank
                    ? (['vendedor', 'telemarketing', 'admin'] as const)
                    : (['vendedor', 'telemarketing'] as const)
                ).map((roleOption) => {
                  const optTheme = getRoleTheme(roleOption);
                  const selected = cRole === roleOption;
                  const isLockedLiderOption =
                    roleOption === 'admin' && isLiderRank && !canCreateLeaders;
                  return (
                    <button
                      key={roleOption}
                      type="button"
                      disabled={isLockedLiderOption}
                      title={
                        isLockedLiderOption
                          ? 'Requiere autorización previa del AI Manager'
                          : undefined
                      }
                      onClick={() => {
                        if (isLockedLiderOption) return;
                        setCRole(roleOption);
                        setCError(null);
                        if (isAiManager) {
                          if (roleOption === 'vendedor' && !cLeaderAccountId && activeLeaderAccounts[0]) {
                            setCLeaderAccountId(activeLeaderAccounts[0].id);
                          } else if (roleOption === 'telemarketing') {
                            setCLeaderAccountId('');
                          }
                        }
                      }}
                      style={{
                        borderColor: isLockedLiderOption
                          ? undefined
                          : selected
                            ? optTheme.primary
                            : optTheme.borderTint,
                        boxShadow:
                          selected && !isLockedLiderOption
                            ? `0 8px 22px -10px ${optTheme.glowRgba}`
                            : undefined,
                      }}
                      className={`flex items-center gap-2 rounded-2xl border p-2.5 text-left transition-all min-w-0 ${
                        isLockedLiderOption
                          ? 'border-violet-300/60 bg-slate-100/75 opacity-70 cursor-not-allowed'
                          : selected
                            ? 'bg-white ring-1 cursor-pointer'
                            : 'bg-white/60 hover:bg-white/85 opacity-85 hover:opacity-100 cursor-pointer'
                      }`}
                    >
                      <RoleSymbolSvg
                        role={roleOption}
                        className={`h-8 w-8 sm:h-9 sm:w-9 shrink-0 drop-shadow-[0_2px_6px_rgba(0,0,0,0.22)] ${
                          isLockedLiderOption ? 'grayscale-[35%]' : ''
                        }`}
                        animated={selected && !isLockedLiderOption}
                      />
                      <div className="min-w-0 flex-1">
                        <span
                          data-dsb-role-label={roleOption}
                          className="block font-role-fraktur text-[19px] leading-tight truncate"
                          style={{ color: optTheme.primary }}
                        >
                          {roleOption === 'lider'
                            ? 'Propietario'
                            : roleOption === 'admin'
                              ? 'Distribuidor'
                              : roleOption === 'vendedor'
                                ? 'Vendedor'
                                : 'Telemarketing'}
                        </span>
                        <span className="block text-[10px] font-medium text-[#6E5341] truncate mt-0.5">
                          {isLockedLiderOption ? 'Bloqueado por AI Manager' : optTheme.codename}
                        </span>
                      </div>
                      {isLockedLiderOption ? (
                        <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-violet-100 border border-violet-300 text-[#6D28D9]">
                          <Lock className="h-3 w-3" />
                        </span>
                      ) : (
                        selected && (
                          <span
                            className="flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-full text-white"
                            style={{ backgroundColor: optTheme.primary }}
                          >
                            <Check className="h-3 w-3" />
                          </span>
                        )
                      )}
                    </button>
                  );
                })}
              </div>

              {isLiderRank && !canCreateLeaders && (
                <div className="flex items-start gap-2 rounded-xl border border-violet-300/70 bg-violet-50/75 px-3 py-2 text-[11px] font-semibold text-[#5B21B6]">
                  <Lock className="h-3.5 w-3.5 shrink-0 text-[#7C3AED] mt-0.5" />
                  <span>
                    La opción <strong>Distribuidor</strong> está bloqueada: <strong>Requiere autorización previa del AI Manager</strong>.
                  </span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#594133] mb-1">
                    Nombre completo *
                  </label>
                  <input
                    type="text"
                    required
                    value={cDisplayName}
                    onChange={(e) => setCDisplayName(e.target.value)}
                    placeholder="Ej. María González"
                    className="w-full min-h-[44px] rounded-xl border border-[#DFCBB3] bg-[#FCF8F2] px-3.5 py-2 text-base sm:text-sm text-[#22150E] focus:bg-white focus:border-[#C88A2B] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#594133] mb-1">
                    Usuario de acceso *
                  </label>
                  <input
                    type="text"
                    required
                    value={cUsername}
                    onChange={(e) => setCUsername(e.target.value)}
                    placeholder="Ej. maria.gonzalez"
                    className="w-full min-h-[44px] rounded-xl border border-[#DFCBB3] bg-[#FCF8F2] px-3.5 py-2 text-base sm:text-sm text-[#22150E] focus:bg-white focus:border-[#C88A2B] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#594133] mb-1">
                  Tag único (?ref=...) *
                </label>
                <input
                  type="text"
                  required
                  maxLength={32}
                  value={cTag}
                  onChange={(e) => {
                    setCTagTouched(true);
                    setCTag(sanitizeReferralCodeDraft(e.target.value));
                  }}
                  onBlur={() => setCTag((prev) => normalizeReferralCodeInput(prev))}
                  placeholder="Ej. MARIA-01"
                  className="w-full min-h-[44px] rounded-xl border border-[#DFCBB3] bg-[#FCF8F2] px-3.5 py-2 font-mono text-base sm:text-sm font-bold uppercase text-[#8C4A19] focus:bg-white focus:border-[#C88A2B] focus:outline-none"
                />
                <p className="mt-1 text-[11px] text-[#7B5D4A]">
                  {cRole === 'vendedor'
                    ? 'Se vinculará automáticamente a su perfil Embajador y a todos los códigos QR que generes para este vendedor.'
                    : cRole === 'lider'
                      ? 'Identificador único de la nueva cuenta de Propietario (organización independiente con acceso contraseña + PIN 2FA).'
                      : cRole === 'admin'
                        ? 'Identificador único de la nueva cuenta de Distribuidor (acceso con contraseña + PIN 2FA).'
                        : 'Identificador único interno del operador de Telemarketing.'}
                </p>
              </div>

              {(cRole === 'vendedor' || cRole === 'telemarketing') && (
                isAiManager ? (
                  <div>
                    <label
                      htmlFor="create-account-leader-select"
                      className="block text-xs font-semibold text-[#594133] mb-1"
                    >
                      Propietario / Distribuidor asignado
                    </label>
                    <DsbSelect
                      id="create-account-leader-select"
                      ariaLabel="Propietario o Distribuidor asignado"
                      value={cLeaderAccountId}
                      disabled={cSubmitting}
                      onChange={setCLeaderAccountId}
                      searchable
                      size="md"
                      options={[
                        {
                          value: '',
                          label:
                            cRole === 'telemarketing'
                              ? 'Global (Todos los Propietarios y Distribuidores)'
                              : 'Sin organización específica (Predeterminado)',
                        },
                        ...activeLeaderAccounts.map((leader) => ({
                          value: leader.id,
                          label: `[${leader.role === 'lider' ? 'Propietario' : 'Distribuidor'}] ${leader.displayName} (@${leader.username}) · ${leader.tag}`,
                        })),
                      ]}
                    />
                    <p className="mt-1 text-[11px] text-[#7B5D4A]">
                      {cRole === 'telemarketing'
                        ? 'Asigna este operador a un Propietario o Distribuidor específico, o déjalo en Global para atender a todos.'
                        : 'Define la organización de Propietario o Distribuidor a la que pertenecerán este Vendedor, sus Embajadores y sus prospectos.'}
                    </p>
                  </div>
                ) : (
                  <div
                    className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-[11.5px] font-semibold ${
                      isLiderRank
                        ? 'border-violet-300/75 bg-violet-50/75 text-[#5B21B6]'
                        : 'border-[#8B0018]/20 bg-rose-50/70 text-[#8B0018]'
                    }`}
                  >
                    <ShieldCheck className="h-4 w-4 shrink-0" />
                    <span>
                      Esta cuenta se vinculará automáticamente a tu equipo de{' '}
                      <span
                        data-dsb-role-label={isLiderRank ? 'lider' : 'admin'}
                        className="font-role-fraktur text-[16px]"
                      >
                        {currentRoleLabel}
                      </span>{' '}
                      ({currentDisplayName || currentAdminAccount?.displayName || adminLabel}).
                    </span>
                  </div>
                )
              )}

              {cRole === 'vendedor' && (
                <AvatarPickerField
                  name={cDisplayName || cUsername || 'Vendedor'}
                  value={cAvatarUrl}
                  onChange={setCAvatarUrl}
                  disabled={cSubmitting}
                  label="Foto de perfil del Vendedor / Embajador (opcional)"
                />
              )}

              {(cRole === 'admin' || cRole === 'lider') && (isAiManager || (isLiderRank && canCreateLeaders)) && (
                <div>
                  <label className="block text-xs font-semibold text-[#594133] mb-1">
                    PIN 2FA de {cRole === 'lider' ? 'Propietario' : 'Distribuidor'} (4 a 8 dígitos) *
                  </label>
                  <input
                    type={cShowPasswords ? 'text' : 'password'}
                    required
                    inputMode="numeric"
                    maxLength={8}
                    disabled={cSubmitting}
                    value={cPin}
                    onChange={(e) => setCPin(e.target.value.replace(/\D/g, '').slice(0, 8))}
                    placeholder="Ej. 2026 (obligatorio, 4 a 8 dígitos)"
                    className="w-full min-h-[44px] rounded-xl border border-[#DFCBB3] bg-[#FCF8F2] px-3.5 py-2 font-mono text-base sm:text-sm text-[#22150E] focus:bg-white focus:border-[#C88A2B] focus:outline-none disabled:opacity-60"
                  />
                </div>
              )}

              <div className="space-y-2">
                <div className="flex items-center justify-end">
                  <button
                    type="button"
                    onClick={() => setCShowPasswords((p) => !p)}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#6E5341] hover:text-[#22150E] cursor-pointer"
                  >
                    {cShowPasswords ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                    {cShowPasswords ? 'Ocultar contraseñas' : 'Mostrar contraseñas'}
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#594133] mb-1">
                      Contraseña (mín. 8 caracteres) *
                    </label>
                    <input
                      type={cShowPasswords ? 'text' : 'password'}
                      required
                      disabled={cSubmitting}
                      value={cPassword}
                      onChange={(e) => setCPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full min-h-[44px] rounded-xl border border-[#DFCBB3] bg-[#FCF8F2] px-3.5 py-2 text-base sm:text-sm text-[#22150E] focus:bg-white focus:border-[#C88A2B] focus:outline-none disabled:opacity-60"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#594133] mb-1">
                      Confirmar contraseña *
                    </label>
                    <input
                      type={cShowPasswords ? 'text' : 'password'}
                      required
                      disabled={cSubmitting}
                      value={cConfirmPassword}
                      onChange={(e) => setCConfirmPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full min-h-[44px] rounded-xl border border-[#DFCBB3] bg-[#FCF8F2] px-3.5 py-2 text-base sm:text-sm text-[#22150E] focus:bg-white focus:border-[#C88A2B] focus:outline-none disabled:opacity-60"
                    />
                  </div>
                </div>
              </div>

              {!isAiManager && isLiderRank && cRole === 'admin' ? (
                <div
                  data-preserve-surface="true"
                  className="rounded-2xl border border-[#A78BFA]/55 bg-gradient-to-br from-[#1E1038] via-[#2E1065] to-[#170B2B] p-3.5 sm:p-4 text-[#F5F3FF] space-y-2.5 shadow-[0_12px_28px_-12px_rgba(109,40,217,0.65)]"
                >
                  <div className="flex items-start justify-between gap-2">
                    <label
                      htmlFor="create-lider-auth-password"
                      className="flex items-center gap-1.5 text-xs font-bold text-[#DDD6FE]"
                    >
                      <ShieldAlert className="h-4 w-4 shrink-0 text-[#C4B5FD]" />
                      Tu contraseña de Propietario (o contraseña de AI Manager) *
                    </label>
                    <button
                      type="button"
                      onClick={() => setCShowLeaderAuthPassword((p) => !p)}
                      className="text-[11px] font-semibold text-[#C4B5FD] hover:text-white cursor-pointer shrink-0"
                    >
                      {cShowLeaderAuthPassword ? 'Ocultar' : 'Mostrar'}
                    </button>
                  </div>
                  <p className="text-[11px] text-[#DDD6FE]/85 leading-snug">
                    Autorización reforzada para crear una cuenta de rango{' '}
                    <strong className="text-white">Distribuidor</strong> vinculada bajo tu supervisión. Se valida con tu contraseña actual ({adminLabel}) o la del AI Manager.
                  </p>
                  <input
                    id="create-lider-auth-password"
                    type={cShowLeaderAuthPassword ? 'text' : 'password'}
                    required
                    disabled={cSubmitting}
                    value={cLeaderAuthPassword}
                    onChange={(e) => {
                      setCLeaderAuthPassword(e.target.value);
                      setCError(null);
                    }}
                    placeholder="Ingresa tu contraseña de Propietario o la de AI Manager"
                    className="w-full min-h-[44px] rounded-xl border border-[#C4B5FD]/45 bg-[#0F071E] px-3.5 py-2 text-base sm:text-sm text-white placeholder:text-[#C4B5FD]/45 focus:border-[#DDD6FE] focus:outline-none disabled:opacity-60"
                  />
                </div>
              ) : (
                !isAiManager && (
                  <div className="rounded-2xl border border-[#C88A2B]/45 bg-[#23140D] p-3.5 text-[#FFFDF9] flex items-start gap-2.5">
                    <ShieldAlert className="h-4 w-4 shrink-0 text-[#F4CA73] mt-0.5" />
                    <div className="text-xs leading-relaxed">
                      <p className="font-bold text-[#F4CA73]">
                        Autorización con contraseña de {currentRoleLabel}
                      </p>
                      <p className="text-[#E8D5BE] mt-0.5">
                        Al continuar, te pediremos la contraseña de tu cuenta de {currentRoleLabel} ({adminLabel}) para crear esta cuenta de{' '}
                        {cRole === 'vendedor' ? 'Vendedor / Embajador' : 'Telemarketing'}.
                      </p>
                    </div>
                  </div>
                )
              )}

              {cError && (
                <div
                  ref={cErrorRef}
                  role="alert"
                  className="flex items-start gap-2 rounded-xl border border-rose-300 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-800"
                >
                  <AlertTriangle className="h-4 w-4 shrink-0 text-rose-600 mt-0.5" />
                  <span>{cError}</span>
                </div>
              )}

              <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2 pt-1">
                <button
                  type="button"
                  disabled={cSubmitting || Boolean(pendingCreateDraft)}
                  onClick={() => setCreateOpen(false)}
                  className="min-h-[44px] w-full sm:w-auto rounded-full border border-[#DFCBB3] px-4 py-2 text-xs font-semibold text-[#6E5341] hover:bg-[#FAF1E4] cursor-pointer disabled:opacity-50"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={cSubmitting || Boolean(pendingCreateDraft)}
                  data-preserve-surface={isLiderRank && cRole === 'admin' ? 'true' : undefined}
                  className={`min-h-[44px] w-full sm:w-auto inline-flex items-center justify-center gap-1.5 rounded-full px-5 py-2 text-xs font-bold cursor-pointer disabled:opacity-50 ${
                    isLiderRank && cRole === 'admin'
                      ? 'border border-[#C4B5FD]/55 bg-gradient-to-r from-[#4C1D95] via-[#7C3AED] to-[#5B21B6] text-white shadow-md hover:brightness-110'
                      : 'border border-[#C88A2B]/45 bg-[#22150E] text-[#F4CA73] hover:bg-[#3A2418]'
                  }`}
                >
                  <UserPlus className="h-4 w-4" />
                  {cSubmitting
                    ? 'Creando cuenta...'
                    : isAiManager
                      ? 'Crear cuenta'
                      : isLiderRank && cRole === 'admin'
                        ? 'Autorizar y crear Distribuidor'
                        : 'Continuar y autorizar'}
                </button>
              </div>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Modal 2: Edit Account */}
      <AnimatePresence>
        {editingAccount && (
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="edit-account-title"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#1c1009]/65 backdrop-blur-xs p-3 sm:p-4 overflow-y-auto overscroll-contain"
            onMouseDown={(e) => {
              editBackdropDownRef.current = e.target === e.currentTarget;
            }}
            onClick={(e) => {
              const startedOnBackdrop = editBackdropDownRef.current;
              editBackdropDownRef.current = false;
              if (!startedOnBackdrop || e.target !== e.currentTarget || eSubmitting) return;
              setEditingAccount(null);
            }}
          >
            <motion.form
              initial={{ opacity: 0, scale: 0.95, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96 }}
              onClick={(e) => e.stopPropagation()}
              onSubmit={handleEditSubmit}
              noValidate
              autoComplete="off"
              className="dsb-glass-strong w-full max-w-[calc(100vw-1.5rem)] sm:max-w-md max-h-[90dvh] overflow-y-auto overscroll-contain rounded-[22px] sm:rounded-[26px] border border-[#E6D5BF] p-4 sm:p-6 shadow-2xl space-y-3.5 sm:space-y-4"
            >
              <div className="flex items-start justify-between gap-2.5 sm:gap-3">
                <div className="min-w-0 flex-1">
                  <span className="text-[10px] font-bold uppercase tracking-[0.15em] text-[#9A6315] block truncate">
                    Editar Cuenta (@{editingAccount.username})
                  </span>
                  <h3 id="edit-account-title" className="font-serif text-lg sm:text-xl font-bold text-[#22150E] break-words leading-snug">
                    {editingAccount.displayName}
                  </h3>
                </div>
                <button
                  type="button"
                  disabled={eSubmitting}
                  onClick={() => setEditingAccount(null)}
                  aria-label="Cerrar modal"
                  className="flex min-h-[42px] min-w-[42px] shrink-0 items-center justify-center rounded-full text-[#7B5D4A] hover:bg-[#FAF1E4] cursor-pointer"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-[#594133] mb-1">
                    Nombre visible *
                  </label>
                  <input
                    type="text"
                    required
                    value={eDisplayName}
                    onChange={(e) => setEDisplayName(e.target.value)}
                    className="w-full min-h-[44px] rounded-xl border border-[#DFCBB3] bg-[#FCF8F2] px-3.5 py-2 text-base sm:text-sm text-[#22150E] focus:bg-white focus:border-[#C88A2B] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#594133] mb-1">
                    Tag único *
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={32}
                    value={eTag}
                    onChange={(e) => setETag(sanitizeReferralCodeDraft(e.target.value))}
                    onBlur={() => setETag((prev) => normalizeReferralCodeInput(prev))}
                    className="w-full min-h-[44px] rounded-xl border border-[#DFCBB3] bg-[#FCF8F2] px-3.5 py-2 font-mono text-base sm:text-sm font-bold uppercase text-[#8C4A19] focus:bg-white focus:border-[#C88A2B] focus:outline-none"
                  />
                </div>

                {editingAccount.role === 'vendedor' && (
                  <AvatarPickerField
                    name={eDisplayName || editingAccount.displayName}
                    value={eAvatarUrl}
                    onChange={setEAvatarUrl}
                    disabled={eSubmitting}
                    label="Foto de perfil del Vendedor / Embajador"
                  />
                )}

                {isAiManager &&
                  (editingAccount.role === 'vendedor' ||
                    editingAccount.role === 'telemarketing') && (
                    <div>
                      <label
                        htmlFor="edit-account-leader-select"
                        className="block text-xs font-semibold text-[#594133] mb-1"
                      >
                        Propietario / Distribuidor asignado
                      </label>
                      <DsbSelect
                        id="edit-account-leader-select"
                        ariaLabel="Propietario o Distribuidor asignado"
                        value={eLeaderAccountId}
                        disabled={eSubmitting}
                        onChange={setELeaderAccountId}
                        searchable
                        size="md"
                        options={[
                          {
                            value: '',
                            label:
                              editingAccount.role === 'telemarketing'
                                ? 'Global (Todos los Propietarios y Distribuidores)'
                                : 'Sin organización específica',
                          },
                          ...allLeaderAccounts.map((leader) => ({
                            value: leader.id,
                            label: `[${leader.role === 'lider' ? 'Propietario' : 'Distribuidor'}] ${leader.displayName} (@${leader.username})${leader.active ? '' : ' · Inactivo'}`,
                          })),
                        ]}
                      />
                      <p className="mt-1 text-[11px] text-[#7B5D4A]">
                        Para reasignar en cascada con todos sus Embajadores, Prospectos y QRs usa Centro AI.
                      </p>
                    </div>
                  )}

                <label className="flex items-center justify-between gap-3 rounded-xl border border-[#EFE3D2] bg-[#FAF3E8]/60 px-3.5 py-2.5 cursor-pointer">
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-[#22150E]">Cuenta activa</p>
                    <p className="text-[11px] text-[#7B5D4A]">
                      Si se desactiva, se revoca inmediatamente su sesión actual.
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={eActive}
                    onChange={(e) => setEActive(e.target.checked)}
                    className="h-5 w-5 shrink-0 accent-[#22150E]"
                  />
                </label>

                {!isAiManager && (
                  <div className="rounded-2xl border border-[#C88A2B]/45 bg-[#23140D] p-3.5 text-[#FFFDF9] space-y-2">
                    <div className="flex items-center justify-between">
                      <label className="flex items-center gap-1.5 text-xs font-bold text-[#F4CA73]">
                        <ShieldAlert className="h-3.5 w-3.5" />
                        Tu contraseña de {currentRoleLabel} *
                      </label>
                      <button
                        type="button"
                        onClick={() => setEShowMaster((p) => !p)}
                        className="text-[11px] text-[#E8D5BE] hover:text-white cursor-pointer"
                      >
                        {eShowMaster ? 'Ocultar' : 'Mostrar'}
                      </button>
                    </div>
                    <input
                      type={eShowMaster ? 'text' : 'password'}
                      required
                      value={eMasterPassword}
                      onChange={(e) => setEMasterPassword(e.target.value)}
                      placeholder={`Ingresa tu contraseña de ${currentRoleLabel} (${adminLabel})`}
                      className="w-full min-h-[44px] rounded-xl border border-[#F4CA73]/40 bg-[#110804] px-3.5 py-2 text-base sm:text-sm text-white placeholder:text-white/35 focus:border-[#F4CA73] focus:outline-none"
                    />
                  </div>
                )}
              </div>

              {eError && (
                <div
                  ref={eErrorRef}
                  role="alert"
                  className="flex items-start gap-2 rounded-xl border border-rose-300 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-800"
                >
                  <AlertTriangle className="h-4 w-4 shrink-0 text-rose-600 mt-0.5" />
                  <span>{eError}</span>
                </div>
              )}

              <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2 pt-1">
                <button
                  type="button"
                  disabled={eSubmitting}
                  onClick={() => setEditingAccount(null)}
                  className="min-h-[44px] w-full sm:w-auto rounded-full border border-[#DFCBB3] px-4 py-2 text-xs font-semibold text-[#6E5341] hover:bg-[#FAF1E4] cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={eSubmitting}
                  className="min-h-[44px] w-full sm:w-auto inline-flex items-center justify-center gap-1.5 rounded-full border border-[#C88A2B]/45 bg-[#22150E] px-5 py-2 text-xs font-bold text-[#F4CA73] hover:bg-[#3A2418] cursor-pointer disabled:opacity-50"
                >
                  {eSubmitting
                    ? 'Guardando...'
                    : isAiManager
                      ? 'Guardar cambios'
                      : 'Autorizar y guardar'}
                </button>
              </div>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Modal 3: Change Password for Telemarketing / Vendedor (or Distribuidor by Propietario) */}
      <AnimatePresence>
        {passwordModalAccount && (() => {
          const isPropietarioEditingDistribuidor =
            isLiderRank && passwordModalAccount.role === 'admin';
          return (
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="change-user-password-title"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#120804]/78 px-3 sm:px-4 py-3 sm:py-4 backdrop-blur-sm overflow-y-auto overscroll-contain"
            onMouseDown={(e) => {
              passBackdropDownRef.current = e.target === e.currentTarget;
            }}
            onClick={(e) => {
              const startedOnBackdrop = passBackdropDownRef.current;
              passBackdropDownRef.current = false;
              if (!startedOnBackdrop || e.target !== e.currentTarget || pSubmitting) return;
              setPasswordModalAccount(null);
            }}
          >
            <motion.form
              initial={{ opacity: 0, scale: 0.94, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95 }}
              onClick={(e) => e.stopPropagation()}
              onSubmit={handlePasswordSubmit}
              autoComplete="off"
              data-preserve-surface="true"
              className={`relative w-full max-w-[calc(100vw-1.5rem)] sm:max-w-[450px] max-h-[90dvh] overflow-y-auto overscroll-contain rounded-[22px] sm:rounded-[26px] p-4 sm:p-6 text-[#FFFDF9] shadow-2xl space-y-4 ${
                isPropietarioEditingDistribuidor
                  ? 'border border-[#A78BFA]/60 bg-gradient-to-b from-[#1E1038] via-[#170C2B] to-[#0F071E]'
                  : 'border border-[#C88A2B]/55 bg-gradient-to-b from-[#23140D] via-[#1A0E08] to-[#120804]'
              }`}
            >
              <div
                className={`absolute inset-x-0 top-0 h-1 ${
                  isPropietarioEditingDistribuidor
                    ? 'bg-gradient-to-r from-[#5B21B6] via-[#A78BFA] to-[#F4CA73]'
                    : 'bg-gradient-to-r from-[#8C3318] via-[#F4CA73] to-[#C88A2B]'
                }`}
              />

              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  {passwordModalAccount.role === 'vendedor' ? (
                    <AmbassadorAvatar
                      name={passwordModalAccount.displayName}
                      avatarUrl={passwordModalAccount.avatarUrl}
                      size="sm"
                      ring="gold"
                    />
                  ) : isPropietarioEditingDistribuidor ? (
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#C4B5FD]/45 bg-[#7C3AED]/20 text-[#DDD6FE]">
                      <KeyRound className="h-5 w-5" />
                    </div>
                  ) : (
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#F4CA73]/40 bg-[#F4CA73]/15 text-[#F4CA73]">
                      <KeyRound className="h-5 w-5" />
                    </div>
                  )}
                  <div className="min-w-0">
                    <span
                      className={`text-[10px] font-bold uppercase tracking-[0.15em] block truncate ${
                        isPropietarioEditingDistribuidor ? 'text-[#DDD6FE]' : 'text-[#F4CA73]'
                      }`}
                    >
                      Cambio de Contraseña · @{passwordModalAccount.username}
                    </span>
                    <h3
                      id="change-user-password-title"
                      className="font-serif text-lg font-bold text-white truncate"
                    >
                      {passwordModalAccount.displayName}
                    </h3>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={pSubmitting}
                  onClick={() => setPasswordModalAccount(null)}
                  aria-label="Cerrar modal"
                  className="flex min-h-[42px] min-w-[42px] shrink-0 items-center justify-center rounded-xl text-[#C8B29A] hover:bg-white/10 hover:text-white cursor-pointer"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              {isPropietarioEditingDistribuidor && (
                <div className="flex items-start gap-2.5 rounded-2xl border border-[#A78BFA]/45 bg-[#5B21B6]/25 px-3.5 py-2.5 text-xs text-[#EDE9FE]">
                  <ShieldCheck className="h-4 w-4 shrink-0 text-[#C4B5FD] mt-0.5" />
                  <p className="leading-snug">
                    <strong className="text-white">Confirmación de Propietario:</strong> ingresa tu propia contraseña para cambiar la clave del Distribuidor{' '}
                    <strong className="text-[#FDE68A]">{passwordModalAccount.displayName}</strong>.
                  </p>
                </div>
              )}

              <div className="flex items-center justify-between gap-2 flex-wrap">
                {isAiManager ? (
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-[#F4CA73]/40 bg-[#F4CA73]/12 px-2.5 py-1 text-[10.5px] font-bold tracking-wide text-[#F4CA73]">
                    <Crown className="h-3 w-3 shrink-0" />
                    Autoridad Suprema · Sin clave previa
                  </span>
                ) : isPropietarioEditingDistribuidor ? (
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-[#C4B5FD]/40 bg-[#7C3AED]/20 px-2.5 py-1 text-[10.5px] font-bold tracking-wide text-[#DDD6FE]">
                    <ShieldCheck className="h-3 w-3 shrink-0" />
                    Autorización de Propietario
                  </span>
                ) : (
                  <span />
                )}
                <button
                  type="button"
                  onClick={() => setPShow((prev) => !prev)}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#E8D5BE] hover:text-[#F4CA73] cursor-pointer"
                >
                  {pShow ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                  {pShow ? 'Ocultar contraseñas' : 'Mostrar contraseñas'}
                </button>
              </div>

              <div className="space-y-3">
                {!isAiManager && (
                  <div>
                    <label
                      htmlFor="account-password-current-input"
                      className={`block text-xs font-semibold mb-1 ${
                        isPropietarioEditingDistribuidor ? 'text-[#DDD6FE]' : 'text-[#E8D5BE]'
                      }`}
                    >
                      {isPropietarioEditingDistribuidor
                        ? 'Tu contraseña de Propietario *'
                        : 'Contraseña antigua *'}
                    </label>
                    <input
                      id="account-password-current-input"
                      type={pShow ? 'text' : 'password'}
                      required
                      autoFocus
                      disabled={pSubmitting}
                      value={pCurrent}
                      onChange={(e) => {
                        setPCurrent(e.target.value);
                        setPError(null);
                      }}
                      placeholder={
                        isPropietarioEditingDistribuidor
                          ? `Ingresa tu contraseña de Propietario (${adminLabel})`
                          : 'Ingresa la contraseña actual de la cuenta'
                      }
                      className={`w-full min-h-[44px] rounded-xl border px-3.5 py-2.5 text-base sm:text-sm text-white placeholder:text-white/35 focus:outline-none ${
                        isPropietarioEditingDistribuidor
                          ? 'border-[#C4B5FD]/40 bg-[#0B0416] focus:border-[#DDD6FE]'
                          : 'border-white/20 bg-[#110804] focus:border-[#F4CA73]'
                      }`}
                    />
                  </div>
                )}

                <div>
                  <label
                    htmlFor="account-password-new-input"
                    className={`block text-xs font-semibold mb-1 ${
                      isPropietarioEditingDistribuidor ? 'text-[#DDD6FE]' : 'text-[#E8D5BE]'
                    }`}
                  >
                    {isPropietarioEditingDistribuidor
                      ? 'Nueva contraseña del Distribuidor *'
                      : 'Nueva contraseña (mín. 8 caracteres) *'}
                  </label>
                  <input
                    id="account-password-new-input"
                    type={pShow ? 'text' : 'password'}
                    required
                    autoFocus={isAiManager}
                    disabled={pSubmitting}
                    value={pNew}
                    onChange={(e) => {
                      setPNew(e.target.value);
                      setPError(null);
                    }}
                    placeholder={
                      isPropietarioEditingDistribuidor
                        ? 'Nueva contraseña del Distribuidor (mín. 8 caracteres)'
                        : 'Nueva contraseña'
                    }
                    className={`w-full min-h-[44px] rounded-xl border px-3.5 py-2.5 text-base sm:text-sm text-white placeholder:text-white/35 focus:outline-none ${
                      isPropietarioEditingDistribuidor
                        ? 'border-[#C4B5FD]/30 bg-[#0B0416] focus:border-[#DDD6FE]'
                        : 'border-white/20 bg-[#110804] focus:border-[#F4CA73]'
                    }`}
                  />
                </div>

                <div>
                  <label
                    htmlFor="account-password-confirm-input"
                    className={`block text-xs font-semibold mb-1 ${
                      isPropietarioEditingDistribuidor ? 'text-[#DDD6FE]' : 'text-[#E8D5BE]'
                    }`}
                  >
                    {isAiManager
                      ? 'Confirmar nueva contraseña (opcional)'
                      : 'Confirmar nueva contraseña *'}
                  </label>
                  <input
                    id="account-password-confirm-input"
                    type={pShow ? 'text' : 'password'}
                    required={!isAiManager}
                    disabled={pSubmitting}
                    value={pConfirm}
                    onChange={(e) => {
                      setPConfirm(e.target.value);
                      setPError(null);
                    }}
                    placeholder={
                      isAiManager
                        ? 'Opcional — repite la nueva contraseña'
                        : 'Repite la nueva contraseña'
                    }
                    className={`w-full min-h-[44px] rounded-xl border px-3.5 py-2.5 text-base sm:text-sm text-white placeholder:text-white/35 focus:outline-none ${
                      isPropietarioEditingDistribuidor
                        ? 'border-[#C4B5FD]/30 bg-[#0B0416] focus:border-[#DDD6FE]'
                        : 'border-white/20 bg-[#110804] focus:border-[#F4CA73]'
                    }`}
                  />
                </div>
              </div>

              {pError && (
                <div className="flex items-start gap-2 rounded-xl border border-rose-400/40 bg-rose-950/65 px-3.5 py-2.5 text-xs font-semibold text-rose-200">
                  <AlertTriangle className="h-4 w-4 shrink-0 text-rose-400 mt-0.5" />
                  <span>{pError}</span>
                </div>
              )}

              <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2 pt-1">
                <button
                  type="button"
                  disabled={pSubmitting}
                  onClick={() => setPasswordModalAccount(null)}
                  className="min-h-[44px] w-full sm:w-auto rounded-full border border-white/15 bg-white/5 px-4 py-2 text-xs font-semibold text-[#EAD5BC] hover:bg-white/10 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={pSubmitting}
                  data-preserve-surface="true"
                  className={`min-h-[44px] w-full sm:w-auto inline-flex items-center justify-center gap-1.5 rounded-full px-5 py-2 text-xs font-bold shadow hover:brightness-105 cursor-pointer disabled:opacity-60 ${
                    isPropietarioEditingDistribuidor
                      ? 'border border-[#C4B5FD]/55 bg-gradient-to-r from-[#5B21B6] via-[#7C3AED] to-[#C8962E] text-white'
                      : 'bg-gradient-to-r from-[#C88A2B] via-[#F4CA73] to-[#C88A2B] text-[#1A0E08]'
                  }`}
                >
                  <KeyRound className="h-3.5 w-3.5" />
                  {pSubmitting ? 'Actualizando...' : 'Actualizar contraseña'}
                </button>
              </div>
            </motion.form>
          </motion.div>
          );
        })()}
      </AnimatePresence>

      {/* Modal 4: Confirmation for Toggle Active / Delete (Zero-Password for AI Manager) */}
      <AnimatePresence>
        {secretActionModal && (
          <motion.div
            role="dialog"
            aria-modal="true"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#120804]/78 px-3 sm:px-4 py-3 sm:py-4 backdrop-blur-sm overflow-y-auto overscroll-contain"
            onMouseDown={(e) => {
              secretBackdropDownRef.current = e.target === e.currentTarget;
            }}
            onClick={(e) => {
              const startedOnBackdrop = secretBackdropDownRef.current;
              secretBackdropDownRef.current = false;
              if (!startedOnBackdrop || e.target !== e.currentTarget || sSubmitting) return;
              setSecretActionModal(null);
            }}
          >
            <motion.form
              initial={{ opacity: 0, scale: 0.94, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95 }}
              onClick={(e) => e.stopPropagation()}
              onSubmit={handleSecretActionSubmit}
              autoComplete="off"
              className="relative w-full max-w-[calc(100vw-1.5rem)] sm:max-w-[430px] max-h-[90dvh] overflow-y-auto overscroll-contain rounded-[22px] sm:rounded-[26px] border border-[#C88A2B]/55 bg-gradient-to-b from-[#23140D] via-[#1A0E08] to-[#120804] p-4 sm:p-6 text-[#FFFDF9] shadow-2xl space-y-4"
            >
              <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#8C3318] via-[#F4CA73] to-[#C88A2B]" />

              <div className="flex items-start justify-between gap-2.5 sm:gap-3">
                <div className="min-w-0 flex-1">
                  <span className="text-[10px] font-bold uppercase tracking-[0.15em] text-[#F4CA73]">
                    {isAiManager
                      ? 'Autoridad AI Manager · Sin Contraseña'
                      : `Autorización de ${currentRoleLabel}`}
                  </span>
                  <h3 className="font-serif text-base sm:text-lg font-bold text-white break-words leading-snug">
                    {secretActionModal.kind === 'delete'
                      ? `¿Eliminar cuenta "${secretActionModal.account.displayName}"?`
                      : secretActionModal.account.active
                        ? `¿Desactivar "${secretActionModal.account.displayName}"?`
                        : `¿Activar "${secretActionModal.account.displayName}"?`}
                  </h3>
                </div>
                <button
                  type="button"
                  disabled={sSubmitting}
                  onClick={() => setSecretActionModal(null)}
                  aria-label="Cerrar modal"
                  className="flex min-h-[42px] min-w-[42px] shrink-0 items-center justify-center rounded-xl text-[#C8B29A] hover:bg-white/10 hover:text-white cursor-pointer"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <p className="text-xs text-[#E3CEB6] leading-relaxed">
                {secretActionModal.kind === 'delete'
                  ? 'La cuenta perderá acceso inmediatamente y su perfil Embajador quedará desactivado/desvinculado de forma segura (conservando sus prospectos históricos).'
                  : secretActionModal.account.active
                    ? 'Al desactivar esta cuenta se cerrarán sus sesiones activas.'
                    : 'La cuenta volverá a poder iniciar sesión y recibir atribución en QRs.'}
              </p>

              {!isAiManager && (
                <div className="space-y-1.5">
                  <label className="flex items-center gap-1.5 text-xs font-bold text-[#F4CA73]">
                    <ShieldAlert className="h-3.5 w-3.5" />
                    Tu contraseña de {currentRoleLabel}
                  </label>
                  <div className="relative">
                    <input
                      type={sShowMaster ? 'text' : 'password'}
                      autoFocus
                      required
                      disabled={sSubmitting}
                      value={sMasterPassword}
                      onChange={(e) => {
                        setSMasterPassword(e.target.value);
                        setSError(null);
                      }}
                      placeholder={`Ingresa tu contraseña de ${currentRoleLabel} (${adminLabel})`}
                      className="w-full min-h-[44px] rounded-xl border border-[#F4CA73]/40 bg-[#110804] pl-3.5 pr-12 py-2.5 text-base sm:text-sm text-white placeholder:text-white/35 focus:border-[#F4CA73] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setSShowMaster((p) => !p)}
                      className="absolute right-1 top-1/2 -translate-y-1/2 flex h-10 w-10 items-center justify-center text-white/60 hover:text-[#F4CA73] cursor-pointer"
                    >
                      {sShowMaster ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>
              )}

              {sError && (
                <div className="flex items-start gap-2 rounded-xl border border-rose-400/40 bg-rose-950/65 px-3.5 py-2.5 text-xs font-semibold text-rose-200">
                  <AlertTriangle className="h-4 w-4 shrink-0 text-rose-400 mt-0.5" />
                  <span>{sError}</span>
                </div>
              )}

              <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2 pt-1">
                <button
                  type="button"
                  disabled={sSubmitting}
                  onClick={() => setSecretActionModal(null)}
                  className="min-h-[44px] w-full sm:w-auto rounded-full border border-white/15 bg-white/5 px-4 py-2 text-xs font-semibold text-[#EAD5BC] hover:bg-white/10 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={sSubmitting}
                  data-preserve-surface={secretActionModal.kind === 'delete' ? undefined : 'true'}
                  className={`min-h-[44px] w-full sm:w-auto inline-flex items-center justify-center gap-1.5 rounded-full px-5 py-2 text-xs font-bold shadow cursor-pointer disabled:opacity-60 ${
                    secretActionModal.kind === 'delete'
                      ? 'bg-rose-600 hover:bg-rose-700 text-white'
                      : 'bg-gradient-to-r from-[#C88A2B] via-[#F4CA73] to-[#C88A2B] text-[#1A0E08]'
                  }`}
                >
                  {sSubmitting
                    ? 'Aplicando...'
                    : secretActionModal.kind === 'delete'
                      ? 'Confirmar eliminación'
                      : 'Confirmar cambio'}
                </button>
              </div>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Modal 5: Per-Leader Password Authorization for Create Account */}
      <SecretKeyModal
        open={Boolean(pendingCreateDraft)}
        userRole={userRole}
        bypassPassword={isAiManager}
        badgeLabel={`Autorización de ${currentRoleLabel}`}
        title={`Confirmar con tu contraseña de ${currentRoleLabel}`}
        description={
          pendingCreateDraft
            ? `Ingresa tu contraseña de ${currentRoleLabel} (${adminLabel}) para crear esta cuenta de ${formatCreatableRoleLabel(
                pendingCreateDraft.role as CreatableRole
              )}.`
            : undefined
        }
        inputLabel={`Tu contraseña de ${currentRoleLabel}`}
        inputPlaceholder={`Ingresa tu contraseña de ${currentRoleLabel} (${adminLabel})`}
        emptyErrorMessage={`Ingresa tu contraseña de ${currentRoleLabel}.`}
        confirmLabel="Autorizar y crear cuenta"
        closeOnNonAuthError
        onNonAuthError={(err) => setCError(err.message || 'No se pudo crear la cuenta.')}
        onClose={() => setPendingCreateDraft(null)}
        onAuthorize={handleAuthorizeCreateAccount}
      />

      {/* Modal 6: Confirm Promote Distribuidor <-> Demote Propietario (AI Manager) */}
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
                    conservará intacta su contraseña, PIN 2FA, equipo y prospectos, y pasará al rango
                    morado <strong className="text-[#DDD6FE]">Propietario</strong> con permiso para
                    reasignar prospectos de su equipo (con contraseña).
                  </>
                ) : (
                  <>
                    <strong className="text-white">{confirmRoleChange.account.displayName}</strong>{' '}
                    conservará intacta su contraseña, PIN 2FA, equipo y prospectos, y volverá al
                    rango <strong className="text-rose-300">Distribuidor</strong> sin privilegios de
                    Propietario.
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
                    <ShieldCheck className="h-3.5 w-3.5 text-[#FDE68A]" />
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

