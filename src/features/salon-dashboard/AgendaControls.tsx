import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react'
import { createPortal } from 'react-dom'

import { ConfirmDeleteModal } from '../../components/ConfirmDeleteModal'
import {
  AlertCircleIcon,
  CalendarIcon,
  CheckIcon,
  ClockIcon,
  ScissorsIcon,
  UserIcon,
} from '../../components/Icons'
import type { AgendaAppointment } from './agendaApi'

export interface SelectOption<T extends string> {
  value: T
  label: string
  dotClass?: string
  initial?: string
}

interface AgendaSelectMenuProps<T extends string> {
  value: T
  options: SelectOption<T>[]
  onChange: (value: T) => void
  triggerClassName?: string
  ariaLabel?: string
}

export function AgendaSelectMenu<T extends string>({
  value,
  options,
  onChange,
  triggerClassName = 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50',
  ariaLabel,
}: AgendaSelectMenuProps<T>) {
  const [open, setOpen] = useState(false)
  const [coords, setCoords] = useState<{ top: number; left: number; minWidth: number }>({
    top: 0,
    left: 0,
    minWidth: 160,
  })
  const buttonRef = useRef<HTMLButtonElement>(null)
  const menuRef = useRef<HTMLDivElement>(null)

  const current = options.find((o) => o.value === value) ?? options[0]

  const updatePosition = useCallback(() => {
    const btn = buttonRef.current
    if (!btn) return
    const rect = btn.getBoundingClientRect()
    const menuWidth = Math.max(168, rect.width)
    const estimatedHeight = options.length * 36 + 16
    const openUpward =
      rect.bottom + estimatedHeight + 12 > window.innerHeight && rect.top > estimatedHeight
    const top = openUpward ? Math.max(12, rect.top - estimatedHeight - 6) : rect.bottom + 6
    const left = Math.max(12, Math.min(rect.left, window.innerWidth - menuWidth - 12))
    setCoords({ top, left, minWidth: menuWidth })
  }, [options.length])

  useEffect(() => {
    if (!open) return
    updatePosition()
    window.addEventListener('resize', updatePosition)
    window.addEventListener('scroll', updatePosition, true)
    return () => {
      window.removeEventListener('resize', updatePosition)
      window.removeEventListener('scroll', updatePosition, true)
    }
  }, [open, updatePosition])

  useEffect(() => {
    if (!open) return
    function handleOutside(e: MouseEvent) {
      const target = e.target as Node
      if (
        buttonRef.current &&
        !buttonRef.current.contains(target) &&
        (!menuRef.current || !menuRef.current.contains(target))
      ) {
        setOpen(false)
      }
    }
    function handleKey(e: KeyboardEvent) {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', handleOutside)
    document.addEventListener('keydown', handleKey)
    return () => {
      document.removeEventListener('mousedown', handleOutside)
      document.removeEventListener('keydown', handleKey)
    }
  }, [open])

  const menu = open ? (
    <div
      ref={menuRef}
      style={{ top: coords.top, left: coords.left, minWidth: coords.minWidth }}
      className="animate-scale-in fixed z-[100] overflow-hidden rounded-2xl border border-slate-200/90 bg-white/95 p-1.5 shadow-2xl shadow-slate-900/15 backdrop-blur-xl"
      role="listbox"
    >
      {options.map((opt) => {
        const isSelected = opt.value === value
        return (
          <button
            key={opt.value}
            type="button"
            role="option"
            aria-selected={isSelected}
            onClick={() => {
              setOpen(false)
              if (opt.value !== value) {
                onChange(opt.value)
              }
            }}
            className={`flex w-full items-center justify-between gap-2.5 rounded-xl px-2.5 py-2 text-start text-xs font-semibold transition ${
              isSelected
                ? 'bg-violet-50 text-violet-900'
                : 'text-slate-700 hover:bg-slate-100/80 hover:text-slate-900'
            }`}
          >
            <span className="flex items-center gap-2 truncate">
              {opt.dotClass && <span className={`h-2 w-2 shrink-0 rounded-full ${opt.dotClass}`} />}
              {opt.initial && (
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-violet-100 text-[10px] font-bold text-violet-700">
                  {opt.initial}
                </span>
              )}
              <span className="truncate">{opt.label}</span>
            </span>
            {isSelected && <CheckIcon className="h-3.5 w-3.5 shrink-0 text-violet-600" />}
          </button>
        )
      })}
    </div>
  ) : null

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={ariaLabel}
        onClick={() => {
          if (!open) updatePosition()
          setOpen((v) => !v)
        }}
        className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-semibold shadow-2xs transition ${triggerClassName}`}
      >
        {current?.dotClass && (
          <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${current.dotClass}`} />
        )}
        {current?.initial && (
          <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded bg-violet-100 text-[9px] font-extrabold text-violet-700">
            {current.initial}
          </span>
        )}
        <span>{current?.label}</span>
        <svg
          className={`h-3 w-3 shrink-0 opacity-60 transition-transform duration-200 ${
            open ? 'rotate-180' : ''
          }`}
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {menu && typeof document !== 'undefined' ? createPortal(menu, document.body) : null}
    </>
  )
}

function shiftTime(time: string, deltaMinutes: number): string {
  const [hhStr, mmStr] = time.split(':')
  const hh = Number(hhStr)
  const mm = Number(mmStr)
  if (Number.isNaN(hh) || Number.isNaN(mm)) return time
  const total = Math.max(0, Math.min(23 * 60 + 55, hh * 60 + mm + deltaMinutes))
  const nextH = String(Math.floor(total / 60)).padStart(2, '0')
  const nextM = String(total % 60).padStart(2, '0')
  return `${nextH}:${nextM}`
}

interface RescheduleModalProps {
  appointment: AgendaAppointment
  onClose: () => void
  onSubmit: (date: string, time: string) => Promise<void>
}

export function RescheduleModal({ appointment, onClose, onSubmit }: RescheduleModalProps) {
  const [moveDate, setMoveDate] = useState(appointment.starts_at.slice(0, 10))
  const [moveTime, setMoveTime] = useState(appointment.starts_at.slice(11, 16))
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    function handleKey(e: KeyboardEvent) {
      if (e.key === 'Escape' && !saving) onClose()
    }
    document.addEventListener('keydown', handleKey)
    return () => document.removeEventListener('keydown', handleKey)
  }, [onClose, saving])

  async function handleFormSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (!moveDate || !moveTime) return
    setSaving(true)
    setError(null)
    try {
      await onSubmit(moveDate, moveTime)
      onClose()
    } catch {
      setError('Ce créneau est déjà occupé pour cette coiffeuse.')
    } finally {
      setSaving(false)
    }
  }

  const modal = (
    <div
      className="fixed inset-0 z-[110] flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm animate-fade-in-up"
      onClick={() => {
        if (!saving) onClose()
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="reschedule-modal-title"
        onClick={(e) => e.stopPropagation()}
        className="animate-scale-in w-full max-w-md overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-2xl shadow-slate-900/25"
      >
        {/* Top Banner Header */}
        <div className="flex items-center justify-between border-b border-slate-100 bg-gradient-to-r from-violet-600/10 via-purple-500/10 to-pink-500/10 px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-600 to-indigo-600 text-white shadow-md shadow-violet-500/25">
              <ClockIcon className="h-5 w-5" />
            </div>
            <div>
              <h2 id="reschedule-modal-title" className="text-base font-extrabold text-slate-900">
                Déplacer le rendez-vous
              </h2>
              <p className="text-[11px] text-slate-500">Choisissez une nouvelle date ou heure</p>
            </div>
          </div>

          <button
            type="button"
            disabled={saving}
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-xl text-slate-400 transition hover:bg-white hover:text-slate-700"
            aria-label="Fermer"
          >
            ✕
          </button>
        </div>

        <form onSubmit={handleFormSubmit} className="space-y-5 p-6">
          {/* Appointment Summary Card */}
          <div className="rounded-2xl border border-slate-200/80 bg-slate-50/80 p-3.5 text-xs">
            <div className="flex items-center justify-between font-bold text-slate-900">
              <span className="inline-flex items-center gap-1.5">
                <ScissorsIcon className="h-3.5 w-3.5 text-violet-600" />
                {appointment.service_name}
              </span>
              <span className="flex items-center gap-1.5">
                <span className="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-bold text-violet-700 border border-slate-200">
                  {appointment.duration_minutes} min
                </span>
                <span className="rounded-full bg-violet-100 px-2.5 py-0.5 text-[11px] font-bold text-violet-800">
                  {appointment.total_price_da} DA
                </span>
              </span>
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-3 text-[11px] text-slate-600">
              <span className="inline-flex items-center gap-1">
                <UserIcon className="h-3.5 w-3.5 text-slate-400" />
                {appointment.client_name}
              </span>
              <span>·</span>
              <span>Coiffeuse : {appointment.staff_name}</span>
            </div>
          </div>

          {/* Date & Time Inputs */}
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <label className="flex flex-col gap-1.5 text-xs font-bold text-slate-700">
              <span className="inline-flex items-center gap-1.5">
                <CalendarIcon className="h-3.5 w-3.5 text-violet-600" />
                Nouvelle date
              </span>
              <input
                type="date"
                required
                value={moveDate}
                onChange={(e) => setMoveDate(e.target.value)}
                className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-semibold text-slate-900 shadow-2xs transition focus:border-violet-500 focus:ring-2 focus:ring-violet-500/20"
              />
            </label>

            <label className="flex flex-col gap-1.5 text-xs font-bold text-slate-700">
              <span className="inline-flex items-center gap-1.5">
                <ClockIcon className="h-3.5 w-3.5 text-violet-600" />
                Nouvelle heure
              </span>
              <input
                type="time"
                required
                value={moveTime}
                onChange={(e) => setMoveTime(e.target.value)}
                className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-semibold text-slate-900 shadow-2xs transition focus:border-violet-500 focus:ring-2 focus:ring-violet-500/20"
              />
            </label>
          </div>

          {/* Quick Time Shift Buttons */}
          <div>
            <div className="mb-2 text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Décalage rapide
            </div>
            <div className="flex flex-wrap gap-1.5">
              {[
                { label: '-30 min', delta: -30 },
                { label: '-15 min', delta: -15 },
                { label: '+15 min', delta: 15 },
                { label: '+30 min', delta: 30 },
                { label: '+1 heure', delta: 60 },
              ].map((btn) => (
                <button
                  key={btn.label}
                  type="button"
                  onClick={() => setMoveTime((t) => shiftTime(t, btn.delta))}
                  className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-bold text-slate-700 shadow-2xs transition hover:border-violet-300 hover:bg-violet-50 hover:text-violet-700"
                >
                  {btn.label}
                </button>
              ))}
            </div>
          </div>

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
              disabled={saving}
              onClick={onClose}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
            >
              Annuler
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 px-5 py-2.5 text-xs font-bold text-white shadow-md shadow-violet-500/25 transition hover:from-violet-700 hover:to-indigo-700 disabled:opacity-50"
            >
              {saving ? (
                <>
                  <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white border-t-transparent" />
                  <span>Déplacement…</span>
                </>
              ) : (
                <>
                  <CheckIcon className="h-3.5 w-3.5" />
                  <span>Enregistrer</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  )

  return typeof document !== 'undefined' ? createPortal(modal, document.body) : null
}

interface DeleteAppointmentModalProps {
  appointment: AgendaAppointment
  onClose: () => void
  onConfirm: () => Promise<void>
}

export function DeleteAppointmentModal({
  appointment,
  onClose,
  onConfirm,
}: DeleteAppointmentModalProps) {
  return (
    <ConfirmDeleteModal
      title="Supprimer le rendez-vous"
      description="Êtes-vous sûre de vouloir supprimer définitivement ce rendez-vous de l'agenda ?"
      onClose={onClose}
      onConfirm={onConfirm}
      details={
        <div className="rounded-2xl border border-rose-100 bg-rose-50/40 p-4 text-xs">
          <div className="flex items-center justify-between font-bold text-slate-900">
            <span className="inline-flex items-center gap-1.5">
              <ScissorsIcon className="h-3.5 w-3.5 text-rose-600" />
              {appointment.service_name}
            </span>
            <span className="inline-flex items-center gap-1 rounded-full border border-rose-200 bg-white px-2.5 py-0.5 text-[11px] font-bold text-rose-700">
              <ClockIcon className="h-3 w-3" />
              {appointment.starts_at.slice(11, 16)}
            </span>
          </div>
          <div className="mt-2 flex flex-wrap items-center gap-3 text-[11px] text-slate-600">
            <span className="inline-flex items-center gap-1 font-semibold text-slate-800">
              <UserIcon className="h-3.5 w-3.5 text-slate-400" />
              {appointment.client_name}
            </span>
            <span>·</span>
            <span>
              {new Date(appointment.starts_at).toLocaleDateString('fr-FR', {
                weekday: 'short',
                day: 'numeric',
                month: 'short',
              })}
            </span>
            <span>·</span>
            <span>{appointment.staff_name}</span>
            <span>·</span>
            <span className="font-bold text-slate-800">{appointment.total_price_da} DA</span>
          </div>
        </div>
      }
    />
  )
}
