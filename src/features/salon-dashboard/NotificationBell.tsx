import { useCallback, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useTranslation } from 'react-i18next'

import { BellIcon, CalendarIcon, CheckIcon, ClockIcon, SparklesIcon } from '../../components/Icons'
import {
  listNotifications,
  markAllNotificationsRead,
  markNotificationRead,
  subscribeToNotifications,
  type Notification,
} from './notificationsApi'

const TYPE_BADGE: Record<
  Notification['type'],
  { bg: string; text: string; icon: React.ComponentType<{ className?: string }> }
> = {
  new_booking: { bg: 'bg-emerald-100', text: 'text-emerald-700', icon: SparklesIcon },
  cancelled: { bg: 'bg-rose-100', text: 'text-rose-700', icon: CalendarIcon },
  rescheduled: { bg: 'bg-amber-100', text: 'text-amber-700', icon: ClockIcon },
}

function timeAgo(iso: string, isRtl: boolean): string {
  const diffMs = Date.now() - new Date(iso).getTime()
  const minutes = Math.floor(diffMs / 60_000)
  if (minutes < 1) return isRtl ? 'الآن' : "à l'instant"
  if (minutes < 60) return isRtl ? `منذ ${minutes} د` : `il y a ${minutes} min`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return isRtl ? `منذ ${hours} س` : `il y a ${hours} h`
  return new Date(iso).toLocaleDateString(isRtl ? 'ar-DZ' : 'fr-FR')
}

export function NotificationBell({ salonId }: { salonId: string }) {
  const { i18n } = useTranslation()
  const isRtl = i18n.language === 'ar'
  const [notifications, setNotifications] = useState<Notification[]>([])
  const [open, setOpen] = useState(false)
  const [coords, setCoords] = useState<{ top: number; left: number; width: number }>({
    top: 0,
    left: 0,
    width: 352,
  })
  const buttonRef = useRef<HTMLButtonElement>(null)
  const dropdownRef = useRef<HTMLDivElement>(null)

  async function reload() {
    setNotifications(await listNotifications(salonId))
  }

  useEffect(() => {
    void reload()
    const unsubscribe = subscribeToNotifications(salonId, (n) => {
      setNotifications((prev) => [n, ...prev])
    })
    return unsubscribe
  }, [salonId])

  const updatePosition = useCallback(() => {
    const btn = buttonRef.current
    if (!btn) return
    const rect = btn.getBoundingClientRect()
    const width = Math.min(384, window.innerWidth - 24)
    let left = isRtl ? rect.left : rect.right - width
    left = Math.max(12, Math.min(left, window.innerWidth - width - 12))
    setCoords({
      top: rect.bottom + 10,
      left,
      width,
    })
  }, [isRtl])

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
    function handleClickOutside(e: MouseEvent) {
      const target = e.target as Node
      if (
        buttonRef.current &&
        !buttonRef.current.contains(target) &&
        (!dropdownRef.current || !dropdownRef.current.contains(target))
      ) {
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const unreadCount = notifications.filter((n) => !n.is_read).length

  function handleOpen() {
    if (!open) updatePosition()
    setOpen((v) => !v)
  }

  async function handleItemClick(n: Notification) {
    if (!n.is_read) {
      await markNotificationRead(n.id)
      setNotifications((prev) => prev.map((x) => (x.id === n.id ? { ...x, is_read: true } : x)))
    }
  }

  async function handleMarkAll() {
    await markAllNotificationsRead(salonId)
    setNotifications((prev) => prev.map((x) => ({ ...x, is_read: true })))
  }

  const dropdown = open ? (
    <div
      ref={dropdownRef}
      dir={isRtl ? 'rtl' : 'ltr'}
      style={{ top: coords.top, left: coords.left, width: coords.width }}
      className="animate-scale-in fixed z-[100] overflow-hidden rounded-2xl border border-slate-200/90 bg-white/95 shadow-2xl shadow-slate-900/20 backdrop-blur-xl"
    >
      {/* Header */}
      <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50/80 px-4 py-3">
        <div className="flex items-center gap-2">
          <span className="text-sm font-extrabold text-slate-900">
            {isRtl ? 'الإشعارات' : 'Notifications'}
          </span>
          {unreadCount > 0 && (
            <span className="rounded-full bg-violet-100 px-2 py-0.5 text-[10px] font-bold text-violet-700">
              {unreadCount}
            </span>
          )}
        </div>
        {unreadCount > 0 && (
          <button
            type="button"
            onClick={() => void handleMarkAll()}
            className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-bold text-violet-600 transition hover:bg-violet-50"
          >
            <CheckIcon className="h-3 w-3" />
            <span>{isRtl ? 'تحديد الكل كمقروء' : 'Tout marquer lu'}</span>
          </button>
        )}
      </div>

      {/* List */}
      <ul className="max-h-[70vh] divide-y divide-slate-100/80 overflow-y-auto">
        {notifications.length === 0 ? (
          <li className="flex flex-col items-center justify-center px-6 py-10 text-center">
            <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
              <BellIcon className="h-6 w-6" />
            </div>
            <p className="text-xs font-bold text-slate-700">
              {isRtl ? 'لا توجد إشعارات حالياً' : 'Aucune notification'}
            </p>
            <p className="mt-1 text-[11px] text-slate-400">
              {isRtl
                ? 'ستظهر هنا الحجوزات الجديدة أو التعديلات فوراً.'
                : 'Les nouveaux rendez-vous et modifications apparaîtront ici.'}
            </p>
          </li>
        ) : (
          notifications.map((n) => {
            const badge = TYPE_BADGE[n.type]
            const TypeIcon = badge.icon
            return (
              <li key={n.id}>
                <button
                  type="button"
                  onClick={() => void handleItemClick(n)}
                  className={`flex w-full items-start gap-3 px-4 py-3 text-start text-xs transition ${
                    n.is_read
                      ? 'bg-white text-slate-500 hover:bg-slate-50'
                      : 'bg-violet-50/50 font-medium text-slate-800 hover:bg-violet-50'
                  }`}
                >
                  <div
                    className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${badge.bg} ${badge.text}`}
                  >
                    <TypeIcon className="h-4 w-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <span className="block leading-relaxed">{n.message}</span>
                    <span className="mt-1 block text-[10px] font-medium text-slate-400">
                      {timeAgo(n.created_at, isRtl)}
                    </span>
                  </div>
                  {!n.is_read && (
                    <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-violet-600" />
                  )}
                </button>
              </li>
            )
          })
        )}
      </ul>
    </div>
  ) : null

  return (
    <div className="relative">
      <button
        ref={buttonRef}
        type="button"
        onClick={handleOpen}
        aria-expanded={open}
        aria-label="Notifications"
        className={`relative inline-flex items-center justify-center rounded-xl border p-2 shadow-2xs transition hover:-translate-y-0.5 hover:shadow-sm ${
          open
            ? 'border-violet-300 bg-violet-50 text-violet-700'
            : 'border-slate-200/90 bg-white/90 text-slate-600 hover:border-slate-300 hover:bg-white hover:text-slate-900'
        }`}
        title="Notifications"
      >
        <BellIcon className="h-4.5 w-4.5" />
        {unreadCount > 0 && (
          <span className="animate-scale-in absolute -end-1 -top-1 flex h-4.5 min-w-4.5 items-center justify-center rounded-full bg-rose-600 px-1 text-[10px] font-bold text-white ring-2 ring-white">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {dropdown && typeof document !== 'undefined' ? createPortal(dropdown, document.body) : null}
    </div>
  )
}
