import { useEffect, useState } from 'react'
import { Bell } from 'lucide-react'
import { Card } from '../ui/Card'
import { api } from '../../services/api'

type Notification = {
  id: string
  title: string
  message: string
  read: boolean
  createdAt: string
}

export function NotificationList({ limit = 4 }: { limit?: number }) {
  const [notifications, setNotifications] = useState<Notification[]>([])
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    api.notifications()
      .then((items: Notification[]) => {
        if (active) setNotifications(items)
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'Unable to load notifications')
      })
    return () => { active = false }
  }, [])

  async function markRead(notification: Notification) {
    if (notification.read) return
    try {
      await api.markNotificationRead(notification.id)
      setNotifications((items) => items.map((item) => item.id === notification.id ? { ...item, read: true } : item))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update notification')
    }
  }

  return (
    <Card className="overflow-hidden">
      <div className="flex items-center gap-2 border-b border-[#e7e7e7] px-5 py-4">
        <Bell size={17} className="text-[#16834A]" />
        <h2 className="text-base font-bold text-[#111111]">Notifications</h2>
      </div>
      {error && <p role="alert" className="px-5 py-3 text-sm text-red-700">{error}</p>}
      <div className="divide-y divide-[#f0f0f0]">
        {notifications.slice(0, limit).map((notification) => (
          <button
            key={notification.id}
            type="button"
            onClick={() => void markRead(notification)}
            className="block w-full px-5 py-3 text-left hover:bg-[#fafafa]"
          >
            <p className="flex items-center gap-2 text-sm font-semibold text-[#111111]">
              {!notification.read && <span className="h-2 w-2 rounded-full bg-[#16834A]" />}
              {notification.title}
            </p>
            <p className="mt-1 text-sm leading-5 text-[#737373]">{notification.message}</p>
            <time className="mt-1 block text-xs text-[#8a8a8a]" dateTime={notification.createdAt}>
              {new Date(notification.createdAt).toLocaleString()}
            </time>
          </button>
        ))}
        {!notifications.length && !error && <p className="px-5 py-4 text-sm text-[#737373]">No notifications yet.</p>}
      </div>
    </Card>
  )
}
