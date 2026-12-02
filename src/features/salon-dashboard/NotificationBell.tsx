import { useEffect, useRef, useState } from 'react'

import { BellIcon } from '../../components/Icons'
import {
  listNotifications,
  markAllNotificationsRead,
  markNotificationRead,
  subscribeToNotifications,
  type Notification,
} from './notificationsApi'

const TYPE_ICON: Record<Notification['type'], string> = {
  new_booking: '🆕',
  cancelled: '❌',
  rescheduled: '🔁',
}

function timeAgo(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime()
  const minutes = Math.floor(diffMs / 60_000)
  if (minutes < 1) return "à l'instant"
  if (minutes < 60) return `il y a ${minutes} min`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `il y a ${hours} h`
  return new Date(iso).toLocaleDateString('fr-FR')
}

export function NotificationBell({ salonId }: { salonId: string }) {
  const [notifications, setNotifications] = useState<Notification[]>([])
  const [open, setOpen] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)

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

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const unreadCount = notifications.filter((n) => !n.is_read).length

  async function handleOpen() {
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

  return (
    <div className="relative" ref={containerRef}>
      <button
        type="button"
        onClick={() => void handleOpen()}
        className="relative inline-flex items-center justify-center rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-700 transition"
        title="Notifications"
      >
        <BellIcon className="h-5 w-5" />
        {unreadCount > 0 && (
          <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-600 px-1 text-[10px] font-bold text-white">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute end-0 z-40 mt-2 w-80 rounded-2xl border border-slate-200 bg-white shadow-lg">
          <div className="flex items-center justify-between border-b border-slate-100 px-4 py-2.5">
            <span className="text-sm font-bold text-slate-900">Notifications</span>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={() => void handleMarkAll()}
                className="text-xs font-semibold text-violet-600 hover:underline"
              >
                Tout marquer comme lu
              </button>
            )}
          </div>
          <ul className="max-h-96 overflow-y-auto">
            {notifications.length === 0 && (
              <li className="px-4 py-6 text-center text-xs text-slate-400">Aucune notification</li>
            )}
            {notifications.map((n) => (
              <li key={n.id}>
                <button
                  type="button"
                  onClick={() => void handleItemClick(n)}
                  className={`flex w-full items-start gap-2 border-b border-slate-50 px-4 py-2.5 text-start text-xs hover:bg-slate-50 ${
                    n.is_read ? 'text-slate-500' : 'bg-violet-50/50 font-medium text-slate-800'
                  }`}
                >
                  <span>{TYPE_ICON[n.type]}</span>
                  <span className="flex-1">
                    <span className="block">{n.message}</span>
                    <span className="mt-0.5 block text-[10px] text-slate-400">
                      {timeAgo(n.created_at)}
                    </span>
                  </span>
                  {!n.is_read && (
                    <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-violet-600" />
                  )}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}
