import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Calendar,
  Check,
  Loader2,
  MapPin,
  Pencil,
  Plus,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import type { EventItem, UserAccount, UserRole } from '../../types/app';
import { formatAppointmentDate } from '../../shared/qualificationCatalog';
import { getRoleTheme } from './roleTheme';
import { DsbSelect } from './DsbSelect';
import { DsbDatePicker } from './DsbDatePicker';

export interface EventsManagerModalProps {
  isOpen: boolean;
  onClose: () => void;
  events: EventItem[];
  userRole: UserRole;
  leaderAccounts?: UserAccount[];
  defaultLeaderId?: string;
  onCreateEvent: (payload: {
    name: string;
    eventDate?: string | null;
    location?: string | null;
    description?: string | null;
    leaderAccountId?: string | null;
  }) => Promise<EventItem | null>;
  onUpdateEvent: (
    id: string,
    updates: {
      name?: string;
      eventDate?: string | null;
      location?: string | null;
      active?: boolean;
    }
  ) => Promise<EventItem | null>;
  onDeleteEvent: (id: string) => Promise<void>;
}

export const EventsManagerModal: React.FC<EventsManagerModalProps> = ({
  isOpen,
  onClose,
  events,
  userRole,
  leaderAccounts = [],
  defaultLeaderId = '',
  onCreateEvent,
  onUpdateEvent,
  onDeleteEvent,
}) => {
  const isAiManager = userRole === 'ai_manager';
  const roleTheme = getRoleTheme(userRole);

  // Create form state
  const [newName, setNewName] = useState('');
  const [newDate, setNewDate] = useState('');
  const [newLocation, setNewLocation] = useState('');
  const [newLeaderId, setNewLeaderId] = useState('');
  const [creating, setCreating] = useState(false);

  // Filter for AI Manager
  const [filterLeaderId, setFilterLeaderId] = useState<string>('all');

  // Inline edit state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editDate, setEditDate] = useState('');
  const [editLocation, setEditLocation] = useState('');
  const [savingId, setSavingId] = useState<string | null>(null);

  // Delete confirm state
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const [error, setError] = useState<string | null>(null);

  const activeLeaders = useMemo(
    () =>
      leaderAccounts
        .filter((a) => (a.role === 'lider' || a.role === 'admin') && a.active)
        .sort((a, b) => {
          if (a.role !== b.role) return a.role === 'lider' ? -1 : 1;
          return (a.displayName || a.username).localeCompare(b.displayName || b.username, 'es');
        }),
    [leaderAccounts]
  );

  const leaderRoleById = useMemo(() => {
    const map = new Map<string, 'lider' | 'admin'>();
    for (const acc of leaderAccounts) {
      if (acc.role === 'lider' || acc.role === 'admin') {
        map.set(acc.id, acc.role);
      }
    }
    return map;
  }, [leaderAccounts]);

  useEffect(() => {
    if (!isOpen) return;
    setError(null);
    setEditingId(null);
    setConfirmDeleteId(null);
    if (isAiManager) {
      const preferred =
        defaultLeaderId && defaultLeaderId !== 'all'
          ? defaultLeaderId
          : activeLeaders[0]?.id || '';
      setNewLeaderId(preferred);
      setFilterLeaderId(
        defaultLeaderId && defaultLeaderId !== 'all' ? defaultLeaderId : 'all'
      );
    }
  }, [isOpen, isAiManager, defaultLeaderId, activeLeaders]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  const visibleEvents = useMemo(() => {
    const sorted = [...events].sort((a, b) =>
      String(b.createdAt || '').localeCompare(String(a.createdAt || ''))
    );
    if (!isAiManager || filterLeaderId === 'all') return sorted;
    return sorted.filter((ev) => ev.leaderAccountId === filterLeaderId);
  }, [events, isAiManager, filterLeaderId]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newName.trim();
    if (trimmed.length < 2) {
      setError('Escribe un nombre de evento válido (mínimo 2 caracteres).');
      return;
    }
    setCreating(true);
    setError(null);
    try {
      await onCreateEvent({
        name: trimmed,
        eventDate: newDate.trim() || null,
        location: newLocation.trim() || null,
        leaderAccountId: isAiManager ? newLeaderId || null : undefined,
      });
      setNewName('');
      setNewDate('');
      setNewLocation('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo crear el evento.');
    } finally {
      setCreating(false);
    }
  };

  const startEdit = (ev: EventItem) => {
    setEditingId(ev.id);
    setEditName(ev.name);
    setEditDate(ev.eventDate || '');
    setEditLocation(ev.location || '');
    setConfirmDeleteId(null);
    setError(null);
  };

  const handleSaveEdit = async (id: string) => {
    const trimmed = editName.trim();
    if (trimmed.length < 2) {
      setError('El nombre del evento debe tener al menos 2 caracteres.');
      return;
    }
    setSavingId(id);
    setError(null);
    try {
      await onUpdateEvent(id, {
        name: trimmed,
        eventDate: editDate.trim() || null,
        location: editLocation.trim() || null,
      });
      setEditingId(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo actualizar el evento.');
    } finally {
      setSavingId(null);
    }
  };

  const handleConfirmDelete = async (id: string) => {
    setDeletingId(id);
    setError(null);
    try {
      await onDeleteEvent(id);
      setConfirmDeleteId(null);
      if (editingId === id) setEditingId(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo eliminar el evento.');
    } finally {
      setDeletingId(null);
    }
  };

  if (typeof document === 'undefined') return null;
  const portalTarget = document.querySelector('.dsb-theme-root') ?? document.body;

  return createPortal(
    <AnimatePresence>
      {isOpen && (
        <div
          className="fixed inset-0 z-[9500] flex items-center justify-center p-2.5 sm:p-4 overscroll-contain"
          role="dialog"
          aria-modal="true"
          aria-label="Gestionar eventos"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/55 backdrop-blur-sm"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 10 }}
            transition={{ type: 'spring', stiffness: 360, damping: 30 }}
            className="dsb-glass-strong relative z-10 w-full max-w-2xl min-w-0 max-h-[90vh] supports-[height:100dvh]:max-h-[90dvh] flex flex-col rounded-[20px] sm:rounded-[24px] overflow-hidden shadow-2xl"
          >
            {/* Header */}
            <div className="shrink-0 flex items-center justify-between gap-3 px-4 sm:px-5 py-3.5 sm:py-4 border-b border-[#DFCBB3]/40">
              <div className="flex items-center gap-2.5 min-w-0">
                <div
                  data-preserve-surface="true"
                  style={{ background: roleTheme.heroGradient }}
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-white shadow-sm"
                >
                  <Sparkles className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                  <h3 className="font-serif text-base sm:text-lg font-bold text-[#22150E] truncate">
                    Gestión de Eventos
                  </h3>
                  <p className="text-[11px] sm:text-xs text-[#6E5341] leading-snug">
                    Agrega, edita el nombre o elimina eventos disponibles para los prospectos.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Cerrar gestor de eventos"
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#DFCBB3]/60 text-[#594133] hover:opacity-80 transition-opacity cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Body */}
            <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-3.5 sm:p-5 space-y-4">
              {error && (
                <div className="rounded-xl border border-rose-300 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800">
                  {error}
                </div>
              )}

              {/* Create Event Form */}
              <form
                onSubmit={handleCreate}
                className="dsb-glass-subtle rounded-2xl p-4 space-y-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-bold uppercase tracking-wider text-[#6E5341] flex items-center gap-1.5">
                    <Plus className="h-3.5 w-3.5" />
                    Nuevo evento
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div className={isAiManager ? 'sm:col-span-1' : 'sm:col-span-2'}>
                    <label className="block text-[11px] font-semibold text-[#594133] mb-1">
                      Nombre del evento *
                    </label>
                    <input
                      type="text"
                      value={newName}
                      onChange={(e) => setNewName(e.target.value)}
                      placeholder="Ej. Feria de Otoño Orlando"
                      className="w-full rounded-xl border border-[#DFCBB3] bg-white/85 px-3 py-2 text-xs text-[#22150E] focus:outline-none focus:ring-2 focus:ring-[#C88A2B]/40"
                    />
                  </div>

                  {isAiManager && (
                    <div>
                      <label className="block text-[11px] font-semibold text-[#594133] mb-1">
                        Propietario / Distribuidor asignado
                      </label>
                      <DsbSelect
                        value={newLeaderId}
                        onChange={setNewLeaderId}
                        size="sm"
                        ariaLabel="Propietario o Distribuidor del nuevo evento"
                        options={activeLeaders.map((l) => ({
                          value: l.id,
                          label: `[${l.role === 'lider' ? 'Propietario' : 'Distribuidor'}] ${l.displayName || l.username}`,
                        }))}
                      />
                    </div>
                  )}

                  <div>
                    <label className="block text-[11px] font-semibold text-[#594133] mb-1">
                      Fecha (opcional)
                    </label>
                    <DsbDatePicker
                      value={newDate}
                      onChange={setNewDate}
                      placeholder="Seleccionar fecha"
                      clearable
                      size="sm"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-[#594133] mb-1">
                      Lugar (opcional)
                    </label>
                    <input
                      type="text"
                      value={newLocation}
                      onChange={(e) => setNewLocation(e.target.value)}
                      placeholder="Ej. Salón Central / Plaza"
                      className="w-full rounded-xl border border-[#DFCBB3] bg-white/85 px-3 py-2 text-xs text-[#22150E] focus:outline-none focus:ring-2 focus:ring-[#C88A2B]/40"
                    />
                  </div>
                </div>

                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={creating || newName.trim().length < 2}
                    data-preserve-surface="true"
                    style={{ background: roleTheme.heroGradient }}
                    className="inline-flex min-h-[40px] sm:min-h-[38px] w-full sm:w-auto items-center justify-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold text-white shadow-sm hover:brightness-110 disabled:opacity-50 transition-all cursor-pointer"
                  >
                    {creating ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Plus className="h-3.5 w-3.5" />
                    )}
                    Agregar evento
                  </button>
                </div>
              </form>

              {/* Events List Header */}
              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <p className="text-xs font-bold uppercase tracking-wider text-[#6E5341]">
                  Eventos registrados ({visibleEvents.length})
                </p>
                {isAiManager && activeLeaders.length > 0 && (
                  <div className="w-full sm:w-52 min-w-0">
                    <DsbSelect
                      value={filterLeaderId}
                      onChange={setFilterLeaderId}
                      size="sm"
                      ariaLabel="Filtrar eventos por Propietario o Distribuidor"
                      options={[
                        { value: 'all', label: 'Todos los Propietarios y Dist.' },
                        ...activeLeaders.map((l) => ({
                          value: l.id,
                          label: `[${l.role === 'lider' ? 'Propietario' : 'Distribuidor'}] ${l.displayName || l.username}`,
                        })),
                      ]}
                    />
                  </div>
                )}
              </div>

              {/* Events List */}
              {visibleEvents.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-[#DFCBB3]/70 py-8 text-center text-xs text-[#7D6250]">
                  Aún no hay eventos creados. Agrega el primero arriba.
                </div>
              ) : (
                <div className="space-y-2">
                  {visibleEvents.map((ev) => {
                    const isEditing = editingId === ev.id;
                    const isConfirmingDelete = confirmDeleteId === ev.id;
                    return (
                      <div
                        key={ev.id}
                        className="dsb-glass-subtle rounded-2xl p-3.5 transition-all"
                      >
                        {isEditing ? (
                          <div className="space-y-2.5">
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                              <div className="sm:col-span-2">
                                <label className="block text-[11px] font-semibold text-[#594133] mb-1">
                                  Nombre del evento
                                </label>
                                <input
                                  type="text"
                                  value={editName}
                                  onChange={(e) => setEditName(e.target.value)}
                                  className="w-full rounded-xl border border-[#DFCBB3] bg-white/90 px-3 py-2 text-xs text-[#22150E] focus:outline-none focus:ring-2 focus:ring-[#C88A2B]/40"
                                />
                              </div>
                              <div>
                                <label className="block text-[11px] font-semibold text-[#594133] mb-1">
                                  Fecha
                                </label>
                                <DsbDatePicker
                                  value={editDate}
                                  onChange={setEditDate}
                                  placeholder="Sin fecha"
                                  clearable
                                  size="sm"
                                />
                              </div>
                              <div>
                                <label className="block text-[11px] font-semibold text-[#594133] mb-1">
                                  Lugar
                                </label>
                                <input
                                  type="text"
                                  value={editLocation}
                                  onChange={(e) => setEditLocation(e.target.value)}
                                  placeholder="Lugar (opcional)"
                                  className="w-full rounded-xl border border-[#DFCBB3] bg-white/90 px-3 py-2 text-xs text-[#22150E] focus:outline-none focus:ring-2 focus:ring-[#C88A2B]/40"
                                />
                              </div>
                            </div>
                            <div className="flex flex-wrap items-center justify-end gap-2">
                              <button
                                type="button"
                                onClick={() => setEditingId(null)}
                                className="min-h-[36px] rounded-full border border-[#DFCBB3] px-3.5 py-1.5 text-xs font-semibold text-[#594133] cursor-pointer"
                              >
                                Cancelar
                              </button>
                              <button
                                type="button"
                                disabled={savingId === ev.id}
                                onClick={() => handleSaveEdit(ev.id)}
                                data-preserve-surface="true"
                                style={{ background: roleTheme.heroGradient }}
                                className="inline-flex min-h-[36px] items-center gap-1 rounded-full px-4 py-1.5 text-xs font-semibold text-white cursor-pointer disabled:opacity-50"
                              >
                                {savingId === ev.id ? (
                                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                ) : (
                                  <Check className="h-3.5 w-3.5" />
                                )}
                                Guardar
                              </button>
                            </div>
                          </div>
                        ) : (
                          <div className="flex flex-wrap items-center justify-between gap-2.5">
                            <div className="min-w-0 flex-1 space-y-1">
                              <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 min-w-0">
                                <span className="text-sm font-bold text-[#22150E] break-words min-w-0">
                                  {ev.name}
                                </span>
                                {isAiManager && ev.leaderName && (() => {
                                  const evLeaderRole = ev.leaderAccountId
                                    ? leaderRoleById.get(ev.leaderAccountId)
                                    : undefined;
                                  const isLiderEv = evLeaderRole === 'lider';
                                  return (
                                    <span
                                      className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold max-w-full truncate ${
                                        isLiderEv
                                          ? 'border-violet-300/80 bg-violet-50/80 text-[#5B21B6]'
                                          : 'border-[#DFCBB3]/70 text-[#6E5341]'
                                      }`}
                                    >
                                      {isLiderEv ? 'Propietario' : 'Distribuidor'}: {ev.leaderName}
                                    </span>
                                  );
                                })()}
                              </div>
                              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-[#7D6250]">
                                {ev.eventDate && (
                                  <span className="inline-flex items-center gap-1">
                                    <Calendar className="h-3 w-3 shrink-0" />
                                    {formatAppointmentDate(ev.eventDate)}
                                  </span>
                                )}
                                {ev.location && (
                                  <span className="inline-flex items-center gap-1 min-w-0 break-words">
                                    <MapPin className="h-3 w-3 shrink-0" />
                                    {ev.location}
                                  </span>
                                )}
                              </div>
                            </div>

                            {isConfirmingDelete ? (
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span className="text-[11px] font-semibold text-rose-600">
                                  ¿Eliminar?
                                </span>
                                <button
                                  type="button"
                                  disabled={deletingId === ev.id}
                                  onClick={() => handleConfirmDelete(ev.id)}
                                  data-preserve-surface="true"
                                  className="inline-flex min-h-[32px] items-center gap-1 rounded-full bg-rose-600 px-3 py-1 text-[11px] font-semibold text-white hover:bg-rose-700 cursor-pointer disabled:opacity-50"
                                >
                                  {deletingId === ev.id ? (
                                    <Loader2 className="h-3 w-3 animate-spin" />
                                  ) : (
                                    'Sí, quitar'
                                  )}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteId(null)}
                                  className="min-h-[32px] rounded-full border border-[#DFCBB3] px-2.5 py-1 text-[11px] font-semibold text-[#594133] cursor-pointer"
                                >
                                  No
                                </button>
                              </div>
                            ) : (
                              <div className="flex items-center gap-1.5 shrink-0">
                                <button
                                  type="button"
                                  onClick={() => startEdit(ev)}
                                  title="Editar evento"
                                  className="inline-flex h-8 items-center gap-1 rounded-full border border-[#DFCBB3]/70 px-2.5 text-[11px] font-semibold text-[#4E382B] hover:opacity-80 transition-opacity cursor-pointer"
                                >
                                  <Pencil className="h-3 w-3" />
                                  <span>Editar</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteId(ev.id)}
                                  title="Quitar evento"
                                  className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-rose-300/60 text-rose-600 hover:bg-rose-500/10 transition-colors cursor-pointer"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    portalTarget
  );
};
