import { useEffect, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'

import { AlertCircleIcon, TrashIcon } from './Icons'
import { getErrorMessage } from '../lib/errors'

interface ConfirmDeleteModalProps {
  title: string
  subtitle?: string
  description: string
  details?: ReactNode
  confirmLabel?: string
  cancelLabel?: string
  deletingLabel?: string
  dir?: 'ltr' | 'rtl'
  onClose: () => void
  onConfirm: () => Promise<void>
}

export function ConfirmDeleteModal({
  title,
  subtitle = 'Cette action est irréversible',
  description,
  details,
  confirmLabel = 'Supprimer définitivement',
  cancelLabel = 'Annuler',
  deletingLabel = 'Suppression…',
  dir = 'ltr',
  onClose,
  onConfirm,
}: ConfirmDeleteModalProps) {
  const [deleting, setDeleting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    function handleKey(e: KeyboardEvent) {
      if (e.key === 'Escape' && !deleting) onClose()
    }
    document.addEventListener('keydown', handleKey)
    return () => document.removeEventListener('keydown', handleKey)
  }, [onClose, deleting])

  async function handleConfirm() {
    setDeleting(true)
    setError(null)
    try {
      await onConfirm()
      onClose()
    } catch (err) {
      setError(getErrorMessage(err) || 'Une erreur est survenue lors de la suppression.')
    } finally {
      setDeleting(false)
    }
  }

  const modal = (
    <div
      dir={dir}
      className="fixed inset-0 z-[110] flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm animate-fade-in-up"
      onClick={() => {
        if (!deleting) onClose()
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="confirm-delete-modal-title"
        onClick={(e) => e.stopPropagation()}
        className="animate-scale-in w-full max-w-md overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-2xl shadow-slate-900/25"
      >
        {/* Top Rose Danger Header */}
        <div className="flex items-center justify-between border-b border-rose-100 bg-gradient-to-r from-rose-500/10 via-pink-500/10 to-orange-500/5 px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-rose-500 to-rose-600 text-white shadow-md shadow-rose-500/25">
              <TrashIcon className="h-5 w-5" />
            </div>
            <div>
              <h2
                id="confirm-delete-modal-title"
                className="text-base font-extrabold text-slate-900"
              >
                {title}
              </h2>
              <p className="text-[11px] font-medium text-rose-600">{subtitle}</p>
            </div>
          </div>

          <button
            type="button"
            disabled={deleting}
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-xl text-slate-400 transition hover:bg-white hover:text-slate-700"
            aria-label={cancelLabel}
          >
            ✕
          </button>
        </div>

        <div className="space-y-4 p-6">
          <p className="text-xs leading-relaxed text-slate-600">{description}</p>

          {details}

          {error && (
            <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs font-semibold text-rose-700 animate-scale-in">
              <AlertCircleIcon className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Footer Buttons */}
          <div className="flex items-center justify-end gap-2.5 border-t border-slate-100 pt-4">
            <button
              type="button"
              disabled={deleting}
              onClick={onClose}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
            >
              {cancelLabel}
            </button>
            <button
              type="button"
              disabled={deleting}
              onClick={() => void handleConfirm()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-rose-600 to-rose-500 px-5 py-2.5 text-xs font-bold text-white shadow-md shadow-rose-500/25 transition hover:from-rose-700 hover:to-rose-600 disabled:opacity-50"
            >
              {deleting ? (
                <>
                  <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white border-t-transparent" />
                  <span>{deletingLabel}</span>
                </>
              ) : (
                <>
                  <TrashIcon className="h-3.5 w-3.5" />
                  <span>{confirmLabel}</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  )

  return typeof document !== 'undefined' ? createPortal(modal, document.body) : null
}
