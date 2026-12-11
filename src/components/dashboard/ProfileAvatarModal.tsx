import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertTriangle,
  Camera,
  Check,
  ImagePlus,
  Loader2,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import type { UserRole } from '../../types/app';
import { compressAvatarFile } from '../../utils/avatarImageUtils';
import { getRoleTheme } from './roleTheme';
import { AvatarStudioBuilder } from './AvatarStudioBuilder';

export interface ProfileAvatarModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentAvatarUrl?: string | null;
  userName?: string | null;
  userRole: UserRole;
  onSaveAvatar: (avatarUrl: string | null) => Promise<void>;
}

type AvatarModalTab = 'upload' | 'studio';

function getUserInitials(name?: string | null): string {
  const clean = (name || '').trim();
  if (!clean) return 'RP';
  const parts = clean.split(/\s+/).filter(Boolean);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] || ''}${parts[1][0] || ''}`.toUpperCase() || 'RP';
}

export const ProfileAvatarModal: React.FC<ProfileAvatarModalProps> = ({
  isOpen,
  onClose,
  currentAvatarUrl,
  userName,
  userRole,
  onSaveAvatar,
}) => {
  const [activeTab, setActiveTab] = useState<AvatarModalTab>('upload');
  const [pendingPhotoUrl, setPendingPhotoUrl] = useState<string | null>(null);
  const [compressing, setCompressing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const backdropMouseDownRef = useRef(false);

  const roleTheme = getRoleTheme(userRole);
  const initials = getUserInitials(userName);
  const hasCurrentAvatar = Boolean(currentAvatarUrl && currentAvatarUrl.trim());
  const previewSrc = pendingPhotoUrl || (hasCurrentAvatar ? currentAvatarUrl!.trim() : null);

  useEffect(() => {
    if (!isOpen) {
      setPendingPhotoUrl(null);
      setCompressing(false);
      setSaving(false);
      setError(null);
      setActiveTab('upload');
      backdropMouseDownRef.current = false;
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !saving && !compressing) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, saving, compressing, onClose]);

  const handleClose = () => {
    if (saving || compressing) return;
    onClose();
  };

  const handleBackdropMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    backdropMouseDownRef.current = e.target === e.currentTarget;
  };

  const handleBackdropClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const startedOnBackdrop = backdropMouseDownRef.current;
    backdropMouseDownRef.current = false;
    if (!startedOnBackdrop || e.target !== e.currentTarget || saving || compressing) return;
    onClose();
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setError(null);
    setCompressing(true);
    try {
      const compressed = await compressAvatarFile(file);
      setPendingPhotoUrl(compressed);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo procesar la foto seleccionada.');
    } finally {
      setCompressing(false);
    }
  };

  const handleSavePhoto = async () => {
    if (!pendingPhotoUrl || saving || compressing) return;
    setError(null);
    setSaving(true);
    try {
      await onSaveAvatar(pendingPhotoUrl);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo guardar la foto de perfil.');
    } finally {
      setSaving(false);
    }
  };

  const handleRemoveAvatar = async () => {
    if (saving || compressing) return;
    setError(null);
    setSaving(true);
    try {
      await onSaveAvatar(null);
      setPendingPhotoUrl(null);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo quitar la foto de perfil.');
    } finally {
      setSaving(false);
    }
  };

  const handleApplyStudioAvatar = async (avatarSvgDataUrl: string) => {
    if (saving) return;
    setError(null);
    setSaving(true);
    try {
      await onSaveAvatar(avatarSvgDataUrl);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo guardar el avatar personalizado.');
    } finally {
      setSaving(false);
    }
  };

  const modalContent = (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-labelledby="profile-avatar-modal-title"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          onMouseDown={handleBackdropMouseDown}
          onClick={handleBackdropClick}
          className="fixed inset-0 z-[75] flex items-center justify-center bg-[#0C0806]/70 p-2.5 sm:p-4 backdrop-blur-md overscroll-contain"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 10 }}
            transition={{ type: 'spring', stiffness: 360, damping: 30 }}
            onClick={(e) => e.stopPropagation()}
            className={`dsb-glass-strong relative w-full min-w-0 transition-[max-width] duration-200 ${
              activeTab === 'studio' ? 'max-w-2xl' : 'max-w-[560px]'
            } max-h-[90vh] supports-[height:100dvh]:max-h-[90dvh] flex flex-col overflow-hidden rounded-[22px] sm:rounded-[28px] border border-[#C88A2B]/35 shadow-[0_32px_80px_-14px_rgba(0,0,0,0.65)]`}
          >
            {/* Role-tinted top accent strip */}
            <div
              data-preserve-surface="true"
              className="h-1.5 w-full shrink-0"
              style={{ background: roleTheme.headerStrip }}
            />

            {/* Pinned Header */}
            <div className="shrink-0 flex items-start justify-between gap-3 px-4 sm:px-6 pt-3.5 sm:pt-5 pb-3 sm:pb-4 border-b border-[#DFCBB3]/40">
              <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
                <div
                  data-preserve-surface="true"
                  className="flex h-9 w-9 sm:h-11 sm:w-11 shrink-0 items-center justify-center rounded-2xl border border-[#F4CA73]/40 text-[#F7DC88] shadow-sm"
                  style={{ background: roleTheme.heroGradient }}
                >
                  <Camera className="h-4.5 w-4.5 sm:h-5 sm:w-5" />
                </div>
                <div className="min-w-0">
                  <span className="text-[10px] font-bold uppercase tracking-[0.15em] text-[#9A6B16] block truncate">
                    Perfil · {roleTheme.label}
                  </span>
                  <h3
                    id="profile-avatar-modal-title"
                    className="font-serif text-base sm:text-xl font-bold text-[#22150E] leading-tight truncate"
                  >
                    {userName ? `Foto de ${userName}` : 'Foto de perfil o avatar'}
                  </h3>
                </div>
              </div>

              <button
                type="button"
                disabled={saving || compressing}
                onClick={handleClose}
                aria-label="Cerrar selector de perfil"
                className="flex min-h-[38px] min-w-[38px] sm:min-h-[40px] sm:min-w-[40px] shrink-0 items-center justify-center rounded-xl border border-[#DFCBB3]/70 bg-white/70 text-[#5C4434] hover:bg-[#F5E9D6] transition-colors cursor-pointer disabled:opacity-50"
              >
                <X className="h-4.5 w-4.5" />
              </button>
            </div>

            {/* Scrollable Body */}
            <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-3.5 sm:p-6 space-y-4 sm:space-y-5">

              {/* Tabs */}
              <div className="dsb-glass-subtle grid grid-cols-2 gap-1.5 rounded-2xl border border-[#E6D5BF] p-1">
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => {
                    setError(null);
                    setActiveTab('upload');
                  }}
                  data-preserve-surface={activeTab === 'upload' ? 'true' : undefined}
                  className={`inline-flex min-h-[40px] items-center justify-center gap-2 rounded-xl px-3 py-2 text-xs font-bold transition-all cursor-pointer ${
                    activeTab === 'upload'
                      ? roleTheme.activePillClass
                      : 'text-[#5C4434] hover:bg-white/60'
                  }`}
                >
                  <ImagePlus className="h-3.5 w-3.5 shrink-0" />
                  Subir foto
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => {
                    setError(null);
                    setActiveTab('studio');
                  }}
                  data-preserve-surface={activeTab === 'studio' ? 'true' : undefined}
                  className={`inline-flex min-h-[40px] items-center justify-center gap-2 rounded-xl px-3 py-2 text-xs font-bold transition-all cursor-pointer ${
                    activeTab === 'studio'
                      ? roleTheme.activePillClass
                      : 'text-[#5C4434] hover:bg-white/60'
                  }`}
                >
                  <Sparkles className="h-3.5 w-3.5 shrink-0" />
                  Crear avatar
                </button>
              </div>

              {/* Error feedback */}
              {error && (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-2xl border border-rose-300/80 bg-rose-50/90 px-3.5 py-2.5 text-xs font-semibold text-rose-800"
                >
                  <AlertTriangle className="h-4 w-4 shrink-0 text-rose-600 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              {/* Tab content */}
              {activeTab === 'upload' ? (
                <div className="space-y-4">
                  <div className="flex flex-col items-center gap-4 rounded-2xl border border-[#E6D5BF] bg-[#FAF4EA]/80 px-4 py-6 text-center">
                    <div
                      data-preserve-surface="true"
                      className="relative rounded-full p-1 bg-gradient-to-tr from-[#9E6F16] via-[#F4CA73] to-[#C88A2B] shadow-[0_14px_30px_-10px_rgba(184,134,30,0.45)]"
                    >
                      <div className="flex h-28 w-28 sm:h-32 sm:w-32 items-center justify-center overflow-hidden rounded-full bg-gradient-to-br from-[#2B1B12] via-[#1B100A] to-[#6E4514] text-[#F4CA73] font-serif text-3xl font-bold select-none">
                        {previewSrc ? (
                          <img
                            src={previewSrc}
                            alt={userName ? `Vista previa de ${userName}` : 'Vista previa de foto'}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <span>{initials}</span>
                        )}
                      </div>
                    </div>

                    <div className="space-y-1 max-w-sm">
                      <p className="text-xs font-bold text-[#2C1B12]">
                        {pendingPhotoUrl
                          ? 'Nueva foto lista para guardar'
                          : 'Elige una foto desde tu galería, cámara o computadora'}
                      </p>
                      <p className="text-[11px] text-[#7B5D4A]">
                        Se recorta y optimiza automáticamente en formato circular de alta nitidez (JPG, PNG o WebP).
                      </p>
                    </div>

                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      className="hidden"
                      disabled={saving || compressing}
                      onChange={handleFileChange}
                    />

                    <div className="flex flex-wrap items-center justify-center gap-2.5">
                      <button
                        type="button"
                        disabled={saving || compressing}
                        onClick={() => fileInputRef.current?.click()}
                        className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-full border border-[#DFCBB3] bg-white px-4 py-2 text-xs font-bold text-[#3E281B] hover:bg-[#F5E9D6] transition-colors cursor-pointer disabled:opacity-50"
                      >
                        {compressing ? (
                          <Loader2 className="h-4 w-4 animate-spin text-[#B84A27]" />
                        ) : (
                          <Camera className="h-4 w-4 text-[#B84A27]" />
                        )}
                        {compressing
                          ? 'Optimizando foto...'
                          : pendingPhotoUrl
                            ? 'Elegir otra foto'
                            : 'Seleccionar foto'}
                      </button>

                      {pendingPhotoUrl && (
                        <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-[11px] font-bold text-emerald-800">
                          <Check className="h-3.5 w-3.5 text-emerald-600" />
                          Optimizada
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Action buttons */}
                  <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-2.5 pt-1">
                    <div>
                      {hasCurrentAvatar && (
                        <button
                          type="button"
                          disabled={saving || compressing}
                          onClick={handleRemoveAvatar}
                          className="inline-flex min-h-[42px] w-full sm:w-auto items-center justify-center gap-1.5 rounded-full border border-rose-300/80 bg-rose-50/85 px-4 py-2 text-xs font-bold text-rose-700 hover:bg-rose-100 transition-colors cursor-pointer disabled:opacity-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Quitar foto
                        </button>
                      )}
                    </div>

                    <div className="flex flex-col-reverse sm:flex-row items-center gap-2">
                      <button
                        type="button"
                        disabled={saving || compressing}
                        onClick={handleClose}
                        className="min-h-[42px] w-full sm:w-auto rounded-full border border-[#DFCBB3] bg-white/80 px-4 py-2 text-xs font-semibold text-[#5C4434] hover:bg-[#F5E9D6] transition-colors cursor-pointer disabled:opacity-50"
                      >
                        Cancelar
                      </button>
                      <button
                        type="button"
                        disabled={!pendingPhotoUrl || saving || compressing}
                        onClick={handleSavePhoto}
                        data-preserve-surface="true"
                        className="inline-flex min-h-[42px] w-full sm:w-auto items-center justify-center gap-1.5 rounded-full bg-gradient-to-r from-[#A6731A] via-[#E8BD55] to-[#B88324] px-5 py-2 text-xs font-extrabold text-[#1A0E08] shadow-[0_8px_20px_-6px_rgba(184,134,30,0.5)] hover:brightness-105 transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        {saving ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Check className="h-3.5 w-3.5" />
                        )}
                        {saving ? 'Guardando...' : 'Guardar foto'}
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  <AvatarStudioBuilder
                    onApply={handleApplyStudioAvatar}
                    applying={saving}
                    applyLabel={saving ? 'Guardando avatar...' : 'Usar este avatar'}
                  />

                  {hasCurrentAvatar && (
                    <div className="flex justify-start pt-1">
                      <button
                        type="button"
                        disabled={saving}
                        onClick={handleRemoveAvatar}
                        className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-rose-300/80 bg-rose-50/85 px-3.5 py-1.5 text-xs font-bold text-rose-700 hover:bg-rose-100 transition-colors cursor-pointer disabled:opacity-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Quitar avatar actual
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );

  if (typeof document === 'undefined') {
    return modalContent;
  }

  const portalTarget = document.querySelector('.dsb-theme-root') ?? document.body;
  return createPortal(modalContent, portalTarget);
};
