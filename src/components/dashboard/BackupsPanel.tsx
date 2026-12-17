import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  Clock,
  DatabaseBackup,
  Download,
  Eye,
  FileSpreadsheet,
  Gift,
  Plus,
  QrCode,
  RefreshCw,
  Search,
  ShieldCheck,
  Sparkles,
  Trash2,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import type {
  BackupDetailResponse,
  BackupSummary,
  BackupsListResponse,
  Lead,
  UserRole,
} from '../../types/app';
import {
  createAiManagerBackup,
  deleteAiManagerBackup,
  fetchAiManagerBackupDetail,
  fetchAiManagerBackups,
} from '../../services/storeClient';
import { getEffectiveRoleTheme } from './roleTheme';
import type { DashboardSurfaceTheme } from './surfaceTheme';

export interface BackupsPanelProps {
  surfaceTheme?: DashboardSurfaceTheme;
  aiManagerAccentColor?: string | null;
}

type InspectorSubTab = 'leads' | 'accounts' | 'referrers' | 'events';

const INSPECTOR_PAGE_SIZE = 30;

function formatBytes(bytes: number): string {
  const safe = Math.max(0, Number(bytes) || 0);
  if (safe < 1024) return `${safe} B`;
  const kb = safe / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} KB`;
  return `${(kb / 1024).toFixed(2)} MB`;
}

function formatBogotaDateTime(iso?: string | null): string {
  if (!iso) return 'Sin registro';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  try {
    return new Intl.DateTimeFormat('es-CO', {
      timeZone: 'America/Bogota',
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: true,
    }).format(date);
  } catch {
    return date.toLocaleString('es-CO');
  }
}

function formatShortDate(iso?: string | null): string {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  try {
    return new Intl.DateTimeFormat('es-CO', {
      timeZone: 'America/Bogota',
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    }).format(date);
  } catch {
    return date.toLocaleDateString('es-CO');
  }
}

function getRoleLabel(role: UserRole): string {
  switch (role) {
    case 'ai_manager':
      return 'AI Manager';
    case 'lider':
      return 'Propietario';
    case 'admin':
      return 'Distribuidor';
    case 'vendedor':
      return 'Vendedor';
    case 'telemarketing':
      return 'Telemarketing';
    default:
      return role;
  }
}

function getLeadStatusLabel(lead: Lead): { label: string; tone: 'emerald' | 'blue' | 'amber' | 'slate' } {
  const hasOrder = Boolean(lead.hasOrder || lead.category === 'orden' || lead.category === 'ambas');
  const hasDemo = Boolean(lead.hasDemo || lead.category === 'demo' || lead.category === 'ambas');
  const outcome = lead.callOutcome ?? (lead.called ? 'scheduled' : 'pending');
  if (hasOrder) return { label: 'Orden', tone: 'emerald' };
  if (hasDemo) return { label: 'Demo', tone: 'blue' };
  if (outcome === 'scheduled' || lead.category === 'cita') return { label: 'Agendado', tone: 'blue' };
  if (outcome === 'not_scheduled') return { label: 'Reposo', tone: 'amber' };
  return { label: 'Neutro', tone: 'slate' };
}

/**
 * Neutralizes spreadsheet formula injection (=, +, -, @, tab, CR) and quotes CSV cells safely.
 */
function sanitizeCsvCell(value: unknown): string {
  const raw = value === null || value === undefined ? '' : String(value);
  const cleaned = raw.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  const trimmedLeading = cleaned.replace(/^[\s\u0000-\u001f]+/, '');
  const formulaPrefix = /^[=+\-@\t\r]/.test(cleaned) || /^[=+\-@]/.test(trimmedLeading);
  const safe = formulaPrefix ? `'${cleaned}` : cleaned;
  return `"${safe.replace(/"/g, '""')}"`;
}

function triggerFileDownload(content: string, mimeType: string, fileName: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

export const BackupsPanel: React.FC<BackupsPanelProps> = ({
  surfaceTheme = 'obsidian-marble',
  aiManagerAccentColor = null,
}) => {
  const isDark = surfaceTheme !== 'porcelain';
  const theme = getEffectiveRoleTheme('ai_manager', aiManagerAccentColor);

  const [listData, setListData] = useState<BackupsListResponse | null>(null);
  const [loadingList, setLoadingList] = useState(true);
  const [listError, setListError] = useState<string | null>(null);

  const [creatingBackup, setCreatingBackup] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  const [selectedBackupId, setSelectedBackupId] = useState<string | null>(null);
  const [detailData, setDetailData] = useState<BackupDetailResponse | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [detailError, setDetailError] = useState<string | null>(null);

  const [inspectorTab, setInspectorTab] = useState<InspectorSubTab>('leads');
  const [inspectorSearch, setInspectorSearch] = useState('');
  const [visibleRows, setVisibleRows] = useState(INSPECTOR_PAGE_SIZE);

  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const inspectorRef = useRef<HTMLDivElement | null>(null);

  const showToast = useCallback((type: 'success' | 'error', text: string) => {
    setFeedback({ type, text });
  }, []);

  useEffect(() => {
    if (!feedback) return;
    const timer = window.setTimeout(() => setFeedback(null), 4500);
    return () => window.clearTimeout(timer);
  }, [feedback]);

  const loadBackups = useCallback(async () => {
    setLoadingList(true);
    setListError(null);
    try {
      const res = await fetchAiManagerBackups();
      setListData(res);
    } catch (err) {
      setListError(
        err instanceof Error ? err.message : 'No se pudieron cargar las copias de seguridad.'
      );
    } finally {
      setLoadingList(false);
    }
  }, []);

  useEffect(() => {
    void loadBackups();
  }, [loadBackups]);

  useEffect(() => {
    setVisibleRows(INSPECTOR_PAGE_SIZE);
  }, [inspectorTab, inspectorSearch, selectedBackupId]);

  const handleCreateBackupNow = async () => {
    if (creatingBackup) return;
    setCreatingBackup(true);
    try {
      const res = await createAiManagerBackup();
      showToast(
        'success',
        `Copia manual creada (${res.backup.counts.leadsTotal} prospectos · ${formatBytes(res.backup.sizeBytes)}).`
      );
      await loadBackups();
    } catch (err) {
      showToast(
        'error',
        err instanceof Error ? err.message : 'No se pudo crear la copia de seguridad.'
      );
    } finally {
      setCreatingBackup(false);
    }
  };

  const handleInspectBackup = async (summary: BackupSummary) => {
    setSelectedBackupId(summary.id);
    setInspectorTab('leads');
    setInspectorSearch('');
    setDetailError(null);

    if (detailData?.backup?.id === summary.id) {
      inspectorRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      return;
    }

    setLoadingDetail(true);
    setDetailData(null);
    try {
      const detail = await fetchAiManagerBackupDetail(summary.id);
      setDetailData(detail);
      window.setTimeout(() => {
        inspectorRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 60);
    } catch (err) {
      setDetailError(
        err instanceof Error ? err.message : 'No se pudo descomprimir el contenido de esta copia.'
      );
    } finally {
      setLoadingDetail(false);
    }
  };

  const handleDownloadBackupJson = async (summary: BackupSummary) => {
    if (downloadingId) return;
    setDownloadingId(summary.id);
    try {
      const detail =
        detailData?.backup?.id === summary.id
          ? detailData
          : await fetchAiManagerBackupDetail(summary.id);
      const safeFileId = summary.id.replace(/[^a-zA-Z0-9_-]/g, '-');
      triggerFileDownload(
        JSON.stringify(
          {
            exportedAt: new Date().toISOString(),
            backup: detail.backup,
            data: detail.data,
          },
          null,
          2
        ),
        'application/json;charset=utf-8',
        `qr-caliente-backup-${safeFileId}.json`
      );
      showToast('success', `Copia ${summary.id} descargada en formato JSON.`);
    } catch (err) {
      showToast(
        'error',
        err instanceof Error ? err.message : 'No se pudo descargar la copia JSON.'
      );
    } finally {
      setDownloadingId(null);
    }
  };

  const handleExportLeadsCsv = () => {
    if (!detailData) return;
    const leads = Array.isArray(detailData.data?.leads) ? detailData.data.leads : [];
    const headers = [
      'ID',
      'Nombre',
      'Teléfono',
      'Dirección',
      'Estado',
      'Resultado Llamada',
      'Categoría',
      'Tiene Demo',
      'Tiene Orden',
      'Monto Orden',
      'Código Reclamo',
      'Regalo',
      'Referido / Tag',
      'Evento',
      'Fecha Cita',
      'Franja Cita',
      'Hora Cita',
      'Prioridad',
      'Nota Telemarketing',
      'Notas',
      'Fecha Registro',
    ];
    const rows = leads.map((lead) => {
      const status = getLeadStatusLabel(lead).label;
      return [
        lead.id,
        lead.name,
        lead.phone,
        lead.address || '',
        status,
        lead.callOutcome || '',
        lead.category || '',
        lead.hasDemo ? 'Sí' : 'No',
        lead.hasOrder ? 'Sí' : 'No',
        lead.orderAmount ?? '',
        lead.claimCode || '',
        lead.giftName || '',
        lead.referralCode || lead.referrerName || '',
        lead.eventName || '',
        lead.appointmentDate || '',
        lead.appointmentSlot || '',
        lead.appointmentTime || '',
        lead.priorityLevel ?? '',
        lead.telemarketingNote || '',
        lead.notes || '',
        lead.createdAt || '',
      ]
        .map(sanitizeCsvCell)
        .join(',');
    });

    const csv = `\uFEFF${[headers.map(sanitizeCsvCell).join(','), ...rows].join('\r\n')}`;
    const safeFileId = detailData.backup.id.replace(/[^a-zA-Z0-9_-]/g, '-');
    triggerFileDownload(csv, 'text/csv;charset=utf-8', `qr-caliente-prospectos-${safeFileId}.csv`);
    showToast('success', `Exportados ${leads.length} prospectos a CSV seguro.`);
  };

  const handleDeleteBackup = async (id: string) => {
    if (deletingId) return;
    if (confirmDeleteId !== id) {
      setConfirmDeleteId(id);
      return;
    }
    setDeletingId(id);
    setConfirmDeleteId(null);
    try {
      await deleteAiManagerBackup(id);
      setListData((prev) =>
        prev ? { ...prev, backups: prev.backups.filter((b) => b.id !== id) } : prev
      );
      if (selectedBackupId === id) {
        setSelectedBackupId(null);
        setDetailData(null);
        setDetailError(null);
      }
      showToast('success', `Copia ${id} eliminada correctamente.`);
      void loadBackups();
    } catch (err) {
      showToast(
        'error',
        err instanceof Error ? err.message : 'No se pudo eliminar la copia de seguridad.'
      );
    } finally {
      setDeletingId(null);
    }
  };

  const backups = listData?.backups ?? [];

  const inspectorLeads = useMemo(() => detailData?.data?.leads ?? [], [detailData]);
  const inspectorAccounts = useMemo(() => detailData?.data?.accounts ?? [], [detailData]);
  const inspectorReferrers = useMemo(() => detailData?.data?.referrers ?? [], [detailData]);
  const inspectorEvents = useMemo(() => detailData?.data?.events ?? [], [detailData]);

  const q = inspectorSearch.trim().toLowerCase();

  const filteredLeads = useMemo(() => {
    if (!q) return inspectorLeads;
    return inspectorLeads.filter((l) =>
      [l.name, l.phone, l.claimCode, l.referralCode, l.referrerName, l.giftName, l.eventName, l.notes]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(q))
    );
  }, [inspectorLeads, q]);

  const filteredAccounts = useMemo(() => {
    if (!q) return inspectorAccounts;
    return inspectorAccounts.filter((a) =>
      [a.displayName, a.username, a.role, getRoleLabel(a.role), a.tag, a.vendorCode, a.leaderName]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(q))
    );
  }, [inspectorAccounts, q]);

  const filteredReferrers = useMemo(() => {
    if (!q) return inspectorReferrers;
    return inspectorReferrers.filter((r) =>
      [r.name, r.code, r.partnerType, r.ownerVendedorName, r.leaderName, r.phone]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(q))
    );
  }, [inspectorReferrers, q]);

  const filteredEvents = useMemo(() => {
    if (!q) return inspectorEvents;
    return inspectorEvents.filter((ev) =>
      [ev.name, ev.location, ev.eventDate, ev.leaderName, ev.description]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(q))
    );
  }, [inspectorEvents, q]);

  const primaryButtonStyle: React.CSSProperties = {
    background: theme.activePillBg,
    borderColor: theme.activePillBorder,
    boxShadow: theme.activePillShadow,
  };

  const surfaceChipClass = isDark
    ? 'border-white/12 bg-white/[0.06] text-[#F5F2EB]'
    : 'border-[#22150E]/12 bg-black/[0.04] text-[#22150E]';

  return (
    <div className="space-y-4 min-w-0 max-w-full">
      {/* Header Summary Card */}
      <section
        className="dsb-glass relative overflow-hidden rounded-[22px] sm:rounded-[26px] border"
        style={{ borderColor: theme.borderTint }}
      >
        <div className="h-1.5 w-full" style={{ background: theme.headerStrip }} />
        <div className="p-4 sm:p-5 space-y-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="flex items-start gap-3 min-w-0">
              <div
                data-preserve-surface="true"
                className="flex h-11 w-11 sm:h-12 sm:w-12 shrink-0 items-center justify-center rounded-2xl border text-white shadow-md"
                style={primaryButtonStyle}
              >
                <DatabaseBackup className="h-5 w-5 sm:h-6 sm:w-6" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <h2 className="font-serif text-lg sm:text-xl font-bold tracking-tight text-[#22150E]">
                    Copias de Seguridad
                  </h2>
                  <span
                    data-preserve-surface="true"
                    className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[10.5px] font-bold ${
                      isDark
                        ? 'border-white/15 bg-white/[0.08] text-[#E8E2D8]'
                        : 'border-[#22150E]/15 bg-black/[0.05] text-[#4B362A]'
                    }`}
                  >
                    <Clock className="h-3 w-3 shrink-0" />
                    {listData?.scheduleLabel || 'Diario automático · 00:00 COT'}
                  </span>
                  {listData && (
                    <span
                      data-preserve-surface="true"
                      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[10.5px] font-extrabold ${
                        listData.todayCovered
                          ? isDark
                            ? 'border-emerald-400/40 bg-emerald-500/18 text-emerald-300'
                            : 'border-emerald-500/35 bg-emerald-50 text-emerald-700'
                          : isDark
                            ? 'border-amber-400/45 bg-amber-500/18 text-amber-200'
                            : 'border-amber-500/40 bg-amber-50 text-amber-800'
                      }`}
                    >
                      {listData.todayCovered ? (
                        <>
                          <CheckCircle2 className="h-3 w-3 shrink-0" />
                          Hoy respaldado
                        </>
                      ) : (
                        <>
                          <Clock className="h-3 w-3 shrink-0" />
                          Pendiente hoy
                        </>
                      )}
                    </span>
                  )}
                </div>
                <p className="mt-1 text-xs text-[#6B5447] leading-relaxed">
                  Respaldos comprimidos exclusivos de AI Manager con prospectos, cuentas sanitizadas, embajadores, eventos, QRs y configuración.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                disabled={loadingList}
                onClick={() => void loadBackups()}
                className="inline-flex min-h-[42px] flex-1 sm:flex-initial items-center justify-center gap-1.5 rounded-full border border-[#C8962E]/30 bg-black/[0.04] px-3.5 py-2 text-xs font-bold text-[#594133] hover:bg-black/[0.08] transition-colors cursor-pointer disabled:opacity-50"
              >
                <RefreshCw className={`h-3.5 w-3.5 shrink-0 ${loadingList ? 'animate-spin' : ''}`} />
                <span>Actualizar</span>
              </button>
              <button
                type="button"
                disabled={creatingBackup}
                onClick={() => void handleCreateBackupNow()}
                data-preserve-surface="true"
                style={primaryButtonStyle}
                className="inline-flex min-h-[42px] flex-1 sm:flex-initial items-center justify-center gap-1.5 rounded-full border px-4 py-2 text-xs font-bold text-white hover:brightness-110 active:scale-[0.985] transition-all cursor-pointer disabled:opacity-60"
              >
                {creatingBackup ? (
                  <RefreshCw className="h-3.5 w-3.5 shrink-0 animate-spin" />
                ) : (
                  <Plus className="h-3.5 w-3.5 shrink-0" />
                )}
                <span>{creatingBackup ? 'Creando copia...' : 'Crear copia ahora'}</span>
              </button>
            </div>
          </div>

          {/* Summary KPI Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <div className="dsb-glass-subtle rounded-2xl border border-[#C8962E]/20 px-3.5 py-2.5 min-w-0">
              <span className="block text-[10px] font-bold uppercase tracking-[0.12em] text-[#6B5447]">
                Último respaldo
              </span>
              <p className="mt-0.5 text-xs sm:text-sm font-bold text-[#22150E] truncate">
                {listData?.lastBackupAt ? formatBogotaDateTime(listData.lastBackupAt) : 'Sin copias aún'}
              </p>
            </div>
            <div className="dsb-glass-subtle rounded-2xl border border-[#C8962E]/20 px-3.5 py-2.5 min-w-0">
              <span className="block text-[10px] font-bold uppercase tracking-[0.12em] text-[#6B5447]">
                Copias guardadas
              </span>
              <p className="mt-0.5 text-xs sm:text-sm font-bold text-[#22150E] tabular-nums">
                {backups.length} {backups.length === 1 ? 'respaldo disponible' : 'respaldos disponibles'}
              </p>
            </div>
            <div className="dsb-glass-subtle rounded-2xl border border-[#C8962E]/20 px-3.5 py-2.5 min-w-0">
              <span className="block text-[10px] font-bold uppercase tracking-[0.12em] text-[#6B5447]">
                Retención automática
              </span>
              <p className="mt-0.5 text-xs sm:text-sm font-bold text-[#22150E]">
                Hasta {listData?.retentionDays ?? 35} copias recientes · COT
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Feedback Banner */}
      <AnimatePresence>
        {feedback && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            role="status"
            data-preserve-surface="true"
            className={`flex items-center justify-between gap-3 rounded-2xl border px-4 py-2.5 text-xs font-semibold shadow-sm ${
              feedback.type === 'success'
                ? isDark
                  ? 'border-emerald-400/35 bg-emerald-500/16 text-emerald-200'
                  : 'border-emerald-500/35 bg-emerald-50 text-emerald-800'
                : isDark
                  ? 'border-rose-400/40 bg-rose-500/18 text-rose-200'
                  : 'border-rose-500/40 bg-rose-50 text-rose-800'
            }`}
          >
            <span className="flex items-start sm:items-center gap-2 min-w-0 flex-1">
              {feedback.type === 'success' ? (
                <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5 sm:mt-0" />
              ) : (
                <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 sm:mt-0" />
              )}
              <span className="min-w-0 break-words leading-snug">{feedback.text}</span>
            </span>
            <button
              type="button"
              onClick={() => setFeedback(null)}
              aria-label="Cerrar notificación"
              className="p-1 opacity-75 hover:opacity-100 cursor-pointer shrink-0"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Saved Backups List */}
      <section className="dsb-glass rounded-[22px] sm:rounded-[26px] p-4 sm:p-5 space-y-3">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <h3 className="font-serif text-base sm:text-lg font-bold text-[#22150E]">
            Historial de Copias ({backups.length})
          </h3>
          <span className="text-[11px] font-semibold text-[#6B5447]">
            Ordenadas de la más reciente a la más antigua
          </span>
        </div>

        {loadingList && backups.length === 0 ? (
          <div className="space-y-2.5 animate-pulse py-2">
            {[0, 1, 2].map((idx) => (
              <div
                key={idx}
                className="h-24 rounded-2xl border border-[#C8962E]/15 bg-black/[0.04]"
              />
            ))}
          </div>
        ) : listError ? (
          <div
            data-preserve-surface="true"
            className={`rounded-2xl border p-4 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
              isDark
                ? 'border-rose-400/35 bg-rose-500/14 text-rose-200'
                : 'border-rose-300 bg-rose-50 text-rose-800'
            }`}
          >
            <span className="flex items-center gap-2 font-semibold">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              {listError}
            </span>
            <button
              type="button"
              onClick={() => void loadBackups()}
              className="rounded-full border border-current px-3 py-1.5 text-[11px] font-bold hover:opacity-80 cursor-pointer shrink-0"
            >
              Reintentar
            </button>
          </div>
        ) : backups.length === 0 ? (
          <div className="dsb-glass-subtle rounded-2xl border border-[#C8962E]/20 p-6 text-center space-y-2">
            <DatabaseBackup className="h-8 w-8 mx-auto text-[#6B5447] opacity-70" />
            <p className="text-sm font-bold text-[#22150E]">
              Aún no hay copias de seguridad guardadas
            </p>
            <p className="text-xs text-[#6B5447]">
              Pulsa &ldquo;Crear copia ahora&rdquo; para generar tu primer respaldo inmediato.
            </p>
          </div>
        ) : (
          <div className="space-y-2.5">
            {backups.map((backup) => {
              const isSelected = selectedBackupId === backup.id;
              const isAuto = backup.trigger === 'auto';
              const isConfirmingDelete = confirmDeleteId === backup.id;
              const isDeleting = deletingId === backup.id;
              const isDownloading = downloadingId === backup.id;

              return (
                <div
                  key={backup.id}
                  className="dsb-glass-subtle rounded-2xl border p-3.5 sm:p-4 transition-all space-y-3 min-w-0"
                  style={{
                    borderColor: isSelected ? theme.spotlightBorderRgba : theme.borderTint,
                    boxShadow: isSelected ? `0 0 0 1px ${theme.spotlightBorderRgba}` : undefined,
                  }}
                >
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 min-w-0">
                    {/* Left: Date, Trigger Badge, Author & Size */}
                    <div className="space-y-1.5 min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-xs sm:text-sm font-bold text-[#22150E]">
                          {formatBogotaDateTime(backup.createdAt)}
                        </span>
                        <span
                          data-preserve-surface="true"
                          className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider ${
                            isAuto
                              ? isDark
                                ? 'border-sky-400/40 bg-sky-500/18 text-sky-200'
                                : 'border-sky-500/35 bg-sky-50 text-sky-800'
                              : isDark
                                ? 'border-amber-400/45 bg-amber-500/18 text-amber-200'
                                : 'border-amber-500/40 bg-amber-50 text-amber-800'
                          }`}
                        >
                          {isAuto ? 'Automático Diario' : 'Manual'}
                        </span>
                        <span
                          data-preserve-surface="true"
                          className={`inline-flex items-center rounded-md border px-2 py-0.5 font-mono text-[10.5px] font-bold tabular-nums ${surfaceChipClass}`}
                        >
                          {formatBytes(backup.sizeBytes)}
                        </span>
                      </div>

                      <div className="flex items-center gap-2 flex-wrap text-[11px] text-[#6B5447]">
                        <span className="font-mono break-all">{backup.id}</span>
                        <span>·</span>
                        <span>Por: {backup.createdBy || 'Sistema'}</span>
                      </div>

                      {/* Quick Stat Pills */}
                      <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                        <span
                          data-preserve-surface="true"
                          className={`inline-flex items-center gap-1 rounded-lg border px-2 py-0.5 text-[11px] font-semibold tabular-nums ${surfaceChipClass}`}
                        >
                          <Users className="h-3 w-3 opacity-75 shrink-0" />
                          <span>Prospectos:</span>
                          <strong>{backup.counts?.leadsTotal ?? 0}</strong>
                        </span>
                        <span
                          data-preserve-surface="true"
                          className={`inline-flex items-center gap-1 rounded-lg border px-2 py-0.5 text-[11px] font-semibold tabular-nums ${surfaceChipClass}`}
                        >
                          <UserCheck className="h-3 w-3 opacity-75 shrink-0" />
                          <span>Cuentas:</span>
                          <strong>{backup.counts?.accountsTotal ?? 0}</strong>
                        </span>
                        <span
                          data-preserve-surface="true"
                          className={`inline-flex items-center gap-1 rounded-lg border px-2 py-0.5 text-[11px] font-semibold tabular-nums ${surfaceChipClass}`}
                        >
                          <Sparkles className="h-3 w-3 opacity-75 shrink-0" />
                          <span>Embajadores:</span>
                          <strong>{backup.counts?.embajadoresTotal ?? 0}</strong>
                        </span>
                        <span
                          data-preserve-surface="true"
                          className={`inline-flex items-center gap-1 rounded-lg border px-2 py-0.5 text-[11px] font-semibold tabular-nums ${surfaceChipClass}`}
                        >
                          <Calendar className="h-3 w-3 opacity-75 shrink-0" />
                          <span>Eventos:</span>
                          <strong>{backup.counts?.eventsTotal ?? 0}</strong>
                        </span>
                        <span
                          data-preserve-surface="true"
                          className={`inline-flex items-center gap-1 rounded-lg border px-2 py-0.5 text-[11px] font-semibold tabular-nums ${surfaceChipClass}`}
                        >
                          <QrCode className="h-3 w-3 opacity-75 shrink-0" />
                          <span>QRs:</span>
                          <strong>{backup.counts?.qrHistoryTotal ?? 0}</strong>
                        </span>
                      </div>
                    </div>

                    {/* Right: Actions */}
                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => void handleInspectBackup(backup)}
                        data-preserve-surface={isSelected ? 'true' : undefined}
                        style={isSelected ? primaryButtonStyle : undefined}
                        className={`inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition-all cursor-pointer ${
                          isSelected
                            ? 'text-white'
                            : 'border-[#C8962E]/35 bg-[#C8962E]/10 text-[#8A5610] hover:bg-[#C8962E]/18'
                        }`}
                      >
                        <Eye className="h-3.5 w-3.5 shrink-0" />
                        <span>{isSelected ? 'Viendo copia' : 'Ver contenido'}</span>
                      </button>

                      <button
                        type="button"
                        disabled={isDownloading}
                        onClick={() => void handleDownloadBackupJson(backup)}
                        className="inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-xl border border-[#C8962E]/30 bg-black/[0.04] px-3 py-1.5 text-xs font-bold text-[#594133] hover:bg-black/[0.08] transition-colors cursor-pointer disabled:opacity-50"
                      >
                        <Download className="h-3.5 w-3.5 shrink-0" />
                        <span>{isDownloading ? 'Descargando...' : 'Descargar JSON'}</span>
                      </button>

                      {isConfirmingDelete ? (
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={isDeleting}
                            onClick={() => void handleDeleteBackup(backup.id)}
                            data-preserve-surface="true"
                            className="inline-flex min-h-[38px] items-center justify-center gap-1 rounded-xl border border-rose-500/60 bg-rose-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-rose-700 cursor-pointer disabled:opacity-50"
                          >
                            <Trash2 className="h-3.5 w-3.5 shrink-0" />
                            <span>{isDeleting ? 'Eliminando...' : 'Confirmar'}</span>
                          </button>
                          <button
                            type="button"
                            disabled={isDeleting}
                            onClick={() => setConfirmDeleteId(null)}
                            className="inline-flex min-h-[38px] items-center justify-center rounded-xl border border-slate-400/35 bg-black/[0.04] px-2.5 py-1.5 text-xs font-semibold text-[#594133] hover:bg-black/[0.08] cursor-pointer"
                          >
                            Cancelar
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          disabled={Boolean(deletingId)}
                          onClick={() => setConfirmDeleteId(backup.id)}
                          aria-label={`Eliminar copia ${backup.id}`}
                          className="inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-1.5 text-xs font-bold text-rose-700 hover:bg-rose-500/18 transition-colors cursor-pointer disabled:opacity-50"
                        >
                          <Trash2 className="h-3.5 w-3.5 shrink-0" />
                          <span>Eliminar</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Rich Backup Content Inspector */}
      <AnimatePresence>
        {selectedBackupId && (
          <motion.section
            ref={inspectorRef}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            transition={{ duration: 0.2 }}
            className="dsb-glass relative overflow-hidden rounded-[22px] sm:rounded-[26px] border"
            style={{ borderColor: theme.spotlightBorderRgba }}
          >
            <div className="h-1 w-full" style={{ background: theme.headerStrip }} />
            <div className="p-4 sm:p-5 space-y-4">
              {/* Inspector Header */}
              <div className="flex flex-col md:flex-row md:items-start justify-between gap-3">
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span
                      data-preserve-surface="true"
                      className="inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-[0.14em]"
                      style={{
                        backgroundColor: theme.chipBg,
                        borderColor: theme.chipBorder,
                        color: isDark ? theme.textAccentDarkColor : theme.textAccentColor,
                      }}
                    >
                      <ShieldCheck className="h-3 w-3 shrink-0" />
                      Inspector de Copia
                    </span>
                    <span className="font-mono text-xs font-bold text-[#6B5447] break-all">
                      {selectedBackupId}
                    </span>
                  </div>
                  <h3 className="font-serif text-lg sm:text-xl font-bold text-[#22150E]">
                    {detailData?.backup
                      ? `Instantánea del ${formatBogotaDateTime(detailData.backup.createdAt)}`
                      : 'Cargando contenido de la copia...'}
                  </h3>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {detailData && (
                    <>
                      <button
                        type="button"
                        onClick={() => void handleDownloadBackupJson(detailData.backup)}
                        className="inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-xl border border-[#C8962E]/35 bg-[#C8962E]/10 px-3 py-1.5 text-xs font-bold text-[#8A5610] hover:bg-[#C8962E]/18 cursor-pointer"
                      >
                        <Download className="h-3.5 w-3.5 shrink-0" />
                        <span>Descargar JSON completo</span>
                      </button>
                      <button
                        type="button"
                        onClick={handleExportLeadsCsv}
                        data-preserve-surface="true"
                        className={`inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
                          isDark
                            ? 'border-emerald-400/40 bg-emerald-500/18 text-emerald-200 hover:bg-emerald-500/28'
                            : 'border-emerald-600/35 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                        }`}
                      >
                        <FileSpreadsheet className="h-3.5 w-3.5 shrink-0" />
                        <span>Exportar Prospectos (.csv)</span>
                      </button>
                    </>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedBackupId(null);
                      setDetailData(null);
                      setDetailError(null);
                    }}
                    aria-label="Cerrar inspector de copia"
                    className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[#C8962E]/25 bg-black/[0.04] text-[#594133] hover:bg-black/[0.1] cursor-pointer"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {loadingDetail ? (
                <div className="space-y-3 animate-pulse py-4">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    <div className="h-28 rounded-2xl bg-black/[0.05]" />
                    <div className="h-28 rounded-2xl bg-black/[0.05]" />
                    <div className="h-28 rounded-2xl bg-black/[0.05]" />
                  </div>
                  <div className="h-40 rounded-2xl bg-black/[0.05]" />
                </div>
              ) : detailError ? (
                <div
                  data-preserve-surface="true"
                  className={`rounded-2xl border p-4 text-xs font-semibold flex items-center gap-2 ${
                    isDark
                      ? 'border-rose-400/35 bg-rose-500/15 text-rose-200'
                      : 'border-rose-300 bg-rose-50 text-rose-800'
                  }`}
                >
                  <AlertTriangle className="h-4 w-4 shrink-0" />
                  <span>{detailError}</span>
                </div>
              ) : detailData ? (
                <>
                  {/* Full Breakdown Grid */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    {/* Prospectos Breakdown */}
                    <div className="dsb-glass-subtle rounded-2xl border border-[#C8962E]/22 p-3.5 space-y-2.5 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-[#22150E] flex items-center gap-1.5">
                          <Users className="h-3.5 w-3.5 text-[#8A5610] shrink-0" />
                          Prospectos
                        </span>
                        <span className="font-mono text-sm font-extrabold text-[#22150E] tabular-nums">
                          {detailData.backup.counts.leadsTotal}
                        </span>
                      </div>
                      <div className="grid grid-cols-2 gap-1.5 text-[11px]">
                        <div className="rounded-xl bg-black/[0.04] px-2.5 py-1.5 flex items-center justify-between">
                          <span className="text-[#6B5447]">Neutros</span>
                          <strong className="font-mono tabular-nums text-[#22150E]">
                            {detailData.backup.counts.leadsPending}
                          </strong>
                        </div>
                        <div className="rounded-xl bg-black/[0.04] px-2.5 py-1.5 flex items-center justify-between">
                          <span className="text-[#6B5447]">Reposo</span>
                          <strong className="font-mono tabular-nums text-[#22150E]">
                            {detailData.backup.counts.leadsReposo}
                          </strong>
                        </div>
                        <div className="rounded-xl bg-black/[0.04] px-2.5 py-1.5 flex items-center justify-between">
                          <span className="text-[#6B5447]">Agendados</span>
                          <strong className="font-mono tabular-nums text-[#22150E]">
                            {detailData.backup.counts.leadsScheduled}
                          </strong>
                        </div>
                        <div className="rounded-xl bg-black/[0.04] px-2.5 py-1.5 flex items-center justify-between">
                          <span className="text-[#6B5447]">Demos</span>
                          <strong className="font-mono tabular-nums text-[#22150E]">
                            {detailData.backup.counts.leadsDemo}
                          </strong>
                        </div>
                        <div className="col-span-2 rounded-xl bg-black/[0.04] px-2.5 py-1.5 flex items-center justify-between">
                          <span className="text-[#6B5447]">Órdenes cerradas</span>
                          <strong className="font-mono tabular-nums text-emerald-700">
                            {detailData.backup.counts.leadsOrder}
                          </strong>
                        </div>
                      </div>
                    </div>

                    {/* Accounts by Role Breakdown */}
                    <div className="dsb-glass-subtle rounded-2xl border border-[#C8962E]/22 p-3.5 space-y-2.5 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-[#22150E] flex items-center gap-1.5">
                          <UserCheck className="h-3.5 w-3.5 text-[#8A5610] shrink-0" />
                          Cuentas por Rol
                        </span>
                        <span className="font-mono text-sm font-extrabold text-[#22150E] tabular-nums">
                          {detailData.backup.counts.accountsTotal}
                        </span>
                      </div>
                      <div className="grid grid-cols-2 gap-1.5 text-[11px]">
                        <div className="rounded-xl bg-black/[0.04] px-2.5 py-1.5 flex items-center justify-between">
                          <span className="text-[#6B5447]">AI Manager</span>
                          <strong className="font-mono tabular-nums text-[#22150E]">
                            {detailData.backup.counts.accountsByRole?.ai_manager ?? 0}
                          </strong>
                        </div>
                        <div className="rounded-xl bg-black/[0.04] px-2.5 py-1.5 flex items-center justify-between">
                          <span className="text-[#6B5447]">Propietarios</span>
                          <strong className="font-mono tabular-nums text-[#22150E]">
                            {detailData.backup.counts.accountsByRole?.lider ?? 0}
                          </strong>
                        </div>
                        <div className="rounded-xl bg-black/[0.04] px-2.5 py-1.5 flex items-center justify-between">
                          <span className="text-[#6B5447]">Distribuidores</span>
                          <strong className="font-mono tabular-nums text-[#22150E]">
                            {detailData.backup.counts.accountsByRole?.admin ?? 0}
                          </strong>
                        </div>
                        <div className="rounded-xl bg-black/[0.04] px-2.5 py-1.5 flex items-center justify-between">
                          <span className="text-[#6B5447]">Vendedores</span>
                          <strong className="font-mono tabular-nums text-[#22150E]">
                            {detailData.backup.counts.accountsByRole?.vendedor ?? 0}
                          </strong>
                        </div>
                        <div className="col-span-2 rounded-xl bg-black/[0.04] px-2.5 py-1.5 flex items-center justify-between">
                          <span className="text-[#6B5447]">Telemarketing</span>
                          <strong className="font-mono tabular-nums text-[#22150E]">
                            {detailData.backup.counts.accountsByRole?.telemarketing ?? 0}
                          </strong>
                        </div>
                      </div>
                    </div>

                    {/* Ecosystem Breakdown */}
                    <div className="dsb-glass-subtle rounded-2xl border border-[#C8962E]/22 p-3.5 space-y-2.5 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-[#22150E] flex items-center gap-1.5">
                          <Gift className="h-3.5 w-3.5 text-[#8A5610] shrink-0" />
                          Ecosistema y Catálogo
                        </span>
                        <span className="font-mono text-xs font-bold text-[#6B5447] tabular-nums">
                          {formatBytes(detailData.backup.sizeBytes)}
                        </span>
                      </div>
                      <div className="grid grid-cols-2 gap-1.5 text-[11px]">
                        <div className="rounded-xl bg-black/[0.04] px-2.5 py-1.5 flex items-center justify-between">
                          <span className="text-[#6B5447]">Embajadores</span>
                          <strong className="font-mono tabular-nums text-[#22150E]">
                            {detailData.backup.counts.embajadoresTotal}
                          </strong>
                        </div>
                        <div className="rounded-xl bg-black/[0.04] px-2.5 py-1.5 flex items-center justify-between">
                          <span className="text-[#6B5447]">Eventos</span>
                          <strong className="font-mono tabular-nums text-[#22150E]">
                            {detailData.backup.counts.eventsTotal}
                          </strong>
                        </div>
                        <div className="rounded-xl bg-black/[0.04] px-2.5 py-1.5 flex items-center justify-between">
                          <span className="text-[#6B5447]">QRs</span>
                          <strong className="font-mono tabular-nums text-[#22150E]">
                            {detailData.backup.counts.qrHistoryTotal}
                          </strong>
                        </div>
                        <div className="rounded-xl bg-black/[0.04] px-2.5 py-1.5 flex items-center justify-between">
                          <span className="text-[#6B5447]">Obsequios</span>
                          <strong className="font-mono tabular-nums text-[#22150E]">
                            {detailData.backup.counts.giftsTotal}
                          </strong>
                        </div>
                      </div>
                      {detailData.data?.settings?.hostTitle && (
                        <p className="text-[11px] text-[#6B5447] truncate pt-0.5">
                          Marca: <strong className="text-[#22150E]">{detailData.data.settings.hostTitle}</strong>
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Searchable Sub-Tabs Toolbar */}
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-2.5 pt-1">
                    <div
                      role="tablist"
                      aria-label="Contenido de la copia"
                      className="grid grid-cols-2 sm:inline-flex gap-1 rounded-2xl border border-[#C8962E]/25 bg-black/[0.04] p-1"
                    >
                      {(
                        [
                          { id: 'leads', label: 'Prospectos', count: inspectorLeads.length },
                          { id: 'accounts', label: 'Cuentas', count: inspectorAccounts.length },
                          { id: 'referrers', label: 'Embajadores', count: inspectorReferrers.length },
                          { id: 'events', label: 'Eventos', count: inspectorEvents.length },
                        ] as Array<{ id: InspectorSubTab; label: string; count: number }>
                      ).map((tab) => {
                        const active = inspectorTab === tab.id;
                        return (
                          <button
                            key={tab.id}
                            type="button"
                            role="tab"
                            aria-selected={active}
                            onClick={() => setInspectorTab(tab.id)}
                            data-preserve-surface={active ? 'true' : undefined}
                            style={active ? primaryButtonStyle : undefined}
                            className={`min-h-[38px] inline-flex items-center justify-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition-all cursor-pointer ${
                              active ? 'border text-white' : 'text-[#594133] hover:bg-white/40'
                            }`}
                          >
                            <span className="truncate">{tab.label}</span>
                            <span
                              className={`rounded-full px-1.5 py-0.5 font-mono text-[10px] font-bold tabular-nums ${
                                active ? 'bg-black/25 text-white' : 'bg-[#C8962E]/15 text-[#8A5610]'
                              }`}
                            >
                              {tab.count}
                            </span>
                          </button>
                        );
                      })}
                    </div>

                    <div className="relative w-full md:w-72">
                      <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#8A5610]" />
                      <input
                        type="text"
                        value={inspectorSearch}
                        onChange={(e) => setInspectorSearch(e.target.value)}
                        placeholder="Buscar en esta copia..."
                        className="w-full min-h-[40px] rounded-xl border border-[#C8962E]/25 bg-white/80 pl-9 pr-8 py-1.5 text-base sm:text-xs text-[#22150E] focus:border-[#C8962E] focus:outline-none"
                      />
                      {inspectorSearch && (
                        <button
                          type="button"
                          onClick={() => setInspectorSearch('')}
                          aria-label="Limpiar búsqueda"
                          className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-[#6B5447] hover:text-[#22150E] cursor-pointer"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Inspector Rows */}
                  <div className="space-y-2 max-h-[460px] overflow-y-auto dsb-modal-scroll pr-0.5">
                    {inspectorTab === 'leads' && (
                      <>
                        {filteredLeads.length === 0 ? (
                          <p className="py-6 text-center text-xs text-[#6B5447]">
                            No se encontraron prospectos en esta copia con ese criterio.
                          </p>
                        ) : (
                          filteredLeads.slice(0, visibleRows).map((lead) => {
                            const status = getLeadStatusLabel(lead);
                            const badgeToneClass =
                              status.tone === 'emerald'
                                ? isDark
                                  ? 'border-emerald-400/40 bg-emerald-500/18 text-emerald-200'
                                  : 'border-emerald-500/35 bg-emerald-50 text-emerald-700'
                                : status.tone === 'blue'
                                  ? isDark
                                    ? 'border-sky-400/40 bg-sky-500/18 text-sky-200'
                                    : 'border-sky-500/35 bg-sky-50 text-sky-800'
                                  : status.tone === 'amber'
                                    ? isDark
                                      ? 'border-amber-400/40 bg-amber-500/18 text-amber-200'
                                      : 'border-amber-500/35 bg-amber-50 text-amber-800'
                                    : surfaceChipClass;

                            return (
                              <div
                                key={lead.id}
                                className="dsb-glass-subtle rounded-xl border border-[#C8962E]/18 px-3 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 min-w-0"
                              >
                                <div className="min-w-0 flex-1 space-y-0.5">
                                  <div className="flex items-center gap-2 flex-wrap">
                                    <span className="text-xs sm:text-sm font-bold text-[#22150E] break-words">
                                      {lead.name}
                                    </span>
                                    <span
                                      data-preserve-surface="true"
                                      className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${badgeToneClass}`}
                                    >
                                      {status.label}
                                    </span>
                                    {lead.claimCode && (
                                      <span className="font-mono text-[10.5px] font-bold text-[#8A5610]">
                                        {lead.claimCode}
                                      </span>
                                    )}
                                  </div>
                                  <p className="text-[11px] text-[#6B5447] break-words">
                                    {lead.phone}
                                    {lead.giftName ? ` · ${lead.giftName}` : ''}
                                    {lead.referralCode ? ` · QR ${lead.referralCode}` : ''}
                                    {lead.eventName ? ` · Evento: ${lead.eventName}` : ''}
                                  </p>
                                </div>
                                <div className="text-[11px] text-[#6B5447] sm:text-right shrink-0 tabular-nums">
                                  <span className="block">{formatShortDate(lead.createdAt)}</span>
                                  {lead.orderAmount ? (
                                    <span className="font-mono font-bold text-emerald-700">
                                      ${lead.orderAmount.toLocaleString('en-US')}
                                    </span>
                                  ) : null}
                                </div>
                              </div>
                            );
                          })
                        )}
                        {filteredLeads.length > visibleRows && (
                          <button
                            type="button"
                            onClick={() => setVisibleRows((prev) => prev + INSPECTOR_PAGE_SIZE)}
                            className="w-full min-h-[38px] rounded-xl border border-[#C8962E]/25 bg-black/[0.04] text-xs font-bold text-[#594133] hover:bg-black/[0.08] cursor-pointer"
                          >
                            Mostrar más ({filteredLeads.length - visibleRows} restantes)
                          </button>
                        )}
                      </>
                    )}

                    {inspectorTab === 'accounts' && (
                      <>
                        {filteredAccounts.length === 0 ? (
                          <p className="py-6 text-center text-xs text-[#6B5447]">
                            No se encontraron cuentas en esta copia con ese criterio.
                          </p>
                        ) : (
                          filteredAccounts.slice(0, visibleRows).map((acc) => (
                            <div
                              key={acc.id}
                              className="dsb-glass-subtle rounded-xl border border-[#C8962E]/18 px-3 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 min-w-0"
                            >
                              <div className="min-w-0 flex-1 space-y-0.5">
                                <div className="flex items-center gap-2 flex-wrap">
                                  <span className="text-xs sm:text-sm font-bold text-[#22150E] break-words">
                                    {acc.displayName}
                                  </span>
                                  <span
                                    data-preserve-surface="true"
                                    className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${surfaceChipClass}`}
                                  >
                                    {getRoleLabel(acc.role)}
                                  </span>
                                  <span
                                    data-preserve-surface="true"
                                    className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${
                                      acc.active
                                        ? isDark
                                          ? 'border-emerald-400/40 bg-emerald-500/18 text-emerald-200'
                                          : 'border-emerald-500/35 bg-emerald-50 text-emerald-700'
                                        : isDark
                                          ? 'border-rose-400/40 bg-rose-500/18 text-rose-200'
                                          : 'border-rose-400/40 bg-rose-50 text-rose-700'
                                    }`}
                                  >
                                    {acc.active ? 'Activa' : 'Inactiva'}
                                  </span>
                                </div>
                                <p className="text-[11px] font-mono text-[#6B5447] break-all">
                                  @{acc.username}
                                  {acc.tag || acc.vendorCode
                                    ? ` · ${acc.tag || acc.vendorCode}`
                                    : ''}
                                </p>
                              </div>
                              <div className="text-[11px] text-[#6B5447] sm:text-right shrink-0">
                                {acc.leaderName ? `Org: ${acc.leaderName}` : 'Sanitizada (sin hash)'}
                              </div>
                            </div>
                          ))
                        )}
                        {filteredAccounts.length > visibleRows && (
                          <button
                            type="button"
                            onClick={() => setVisibleRows((prev) => prev + INSPECTOR_PAGE_SIZE)}
                            className="w-full min-h-[38px] rounded-xl border border-[#C8962E]/25 bg-black/[0.04] text-xs font-bold text-[#594133] hover:bg-black/[0.08] cursor-pointer"
                          >
                            Mostrar más ({filteredAccounts.length - visibleRows} restantes)
                          </button>
                        )}
                      </>
                    )}

                    {inspectorTab === 'referrers' && (
                      <>
                        {filteredReferrers.length === 0 ? (
                          <p className="py-6 text-center text-xs text-[#6B5447]">
                            No se encontraron embajadores o socios QR en esta copia.
                          </p>
                        ) : (
                          filteredReferrers.slice(0, visibleRows).map((ref) => (
                            <div
                              key={ref.id}
                              className="dsb-glass-subtle rounded-xl border border-[#C8962E]/18 px-3 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 min-w-0"
                            >
                              <div className="min-w-0 flex-1 space-y-0.5">
                                <div className="flex items-center gap-2 flex-wrap">
                                  <span className="text-xs sm:text-sm font-bold text-[#22150E] break-words">
                                    {ref.name}
                                  </span>
                                  <span className="font-mono text-[10.5px] font-bold text-[#8A5610]">
                                    {ref.code}
                                  </span>
                                  <span
                                    data-preserve-surface="true"
                                    className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${surfaceChipClass}`}
                                  >
                                    {ref.partnerType === 'embajador' ? 'Embajador' : 'Vendedor QR'}
                                  </span>
                                </div>
                                <p className="text-[11px] text-[#6B5447] break-words">
                                  {ref.ownerVendedorName ? `Vendedor: ${ref.ownerVendedorName}` : 'Directo'}
                                  {ref.phone ? ` · ${ref.phone}` : ''}
                                </p>
                              </div>
                              <div className="text-[11px] text-[#6B5447] sm:text-right shrink-0 tabular-nums">
                                {ref.visitsCount ?? 0} visitas · {ref.active ? 'Activo' : 'Inactivo'}
                              </div>
                            </div>
                          ))
                        )}
                        {filteredReferrers.length > visibleRows && (
                          <button
                            type="button"
                            onClick={() => setVisibleRows((prev) => prev + INSPECTOR_PAGE_SIZE)}
                            className="w-full min-h-[38px] rounded-xl border border-[#C8962E]/25 bg-black/[0.04] text-xs font-bold text-[#594133] hover:bg-black/[0.08] cursor-pointer"
                          >
                            Mostrar más ({filteredReferrers.length - visibleRows} restantes)
                          </button>
                        )}
                      </>
                    )}

                    {inspectorTab === 'events' && (
                      <>
                        {filteredEvents.length === 0 ? (
                          <p className="py-6 text-center text-xs text-[#6B5447]">
                            No se encontraron eventos en esta copia.
                          </p>
                        ) : (
                          filteredEvents.slice(0, visibleRows).map((ev) => (
                            <div
                              key={ev.id}
                              className="dsb-glass-subtle rounded-xl border border-[#C8962E]/18 px-3 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 min-w-0"
                            >
                              <div className="min-w-0 flex-1 space-y-0.5">
                                <div className="flex items-center gap-2 flex-wrap">
                                  <span className="text-xs sm:text-sm font-bold text-[#22150E] break-words">
                                    {ev.name}
                                  </span>
                                  <span
                                    data-preserve-surface="true"
                                    className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${
                                      ev.active
                                        ? isDark
                                          ? 'border-emerald-400/40 bg-emerald-500/18 text-emerald-200'
                                          : 'border-emerald-500/35 bg-emerald-50 text-emerald-700'
                                        : surfaceChipClass
                                    }`}
                                  >
                                    {ev.active ? 'Activo' : 'Finalizado'}
                                  </span>
                                </div>
                                <p className="text-[11px] text-[#6B5447] break-words">
                                  {ev.eventDate || 'Sin fecha'}
                                  {ev.location ? ` · ${ev.location}` : ''}
                                  {ev.leaderName ? ` · Org: ${ev.leaderName}` : ''}
                                </p>
                              </div>
                              <span className="text-[11px] text-[#6B5447] shrink-0 tabular-nums">
                                {formatShortDate(ev.createdAt)}
                              </span>
                            </div>
                          ))
                        )}
                        {filteredEvents.length > visibleRows && (
                          <button
                            type="button"
                            onClick={() => setVisibleRows((prev) => prev + INSPECTOR_PAGE_SIZE)}
                            className="w-full min-h-[38px] rounded-xl border border-[#C8962E]/25 bg-black/[0.04] text-xs font-bold text-[#594133] hover:bg-black/[0.08] cursor-pointer"
                          >
                            Mostrar más ({filteredEvents.length - visibleRows} restantes)
                          </button>
                        )}
                      </>
                    )}
                  </div>
                </>
              ) : null}
            </div>
          </motion.section>
        )}
      </AnimatePresence>
    </div>
  );
};
