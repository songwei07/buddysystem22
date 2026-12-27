import { useState } from 'react'
import {
  ArrowRight,
  Bell,
  CheckCheck,
  MessageSquare,
  UserPlus,
  Users,
} from 'lucide-react'
import { AppNotification } from '../types'

interface NotificationsPopoverProps {
  notifications: AppNotification[]
  onMarkAllRead: () => void
  onSelectNotification: (notif: AppNotification) => void
  onViewAllMessages: () => void
}

export function NotificationsPopover({
  notifications,
  onMarkAllRead,
  onSelectNotification,
  onViewAllMessages,
}: NotificationsPopoverProps) {
  const [filter, setFilter] = useState<'all' | 'unread'>('all')
  const unreadCount = notifications.filter((n) => !n.read).length
  const visible = filter === 'unread' ? notifications.filter((n) => !n.read) : notifications

  const getIconMeta = (n: AppNotification) => {
    const title = n.title.toLowerCase()
    if (title.includes('pair request')) {
      return {
        icon: UserPlus,
        bg: 'bg-orange-100/90',
        fg: 'text-[#C2410C]',
        tag: 'Pair Request',
      }
    }
    if (title.includes('circle')) {
      return {
        icon: Users,
        bg: 'bg-amber-100/85',
        fg: 'text-[#B45309]',
        tag: 'Study Circle',
      }
    }
    return {
      icon: MessageSquare,
      bg: 'bg-teal-50',
      fg: 'text-[#0F766E]',
      tag: 'Direct Message',
    }
  }

  return (
    <div className="bm-animate-enter fixed inset-x-3 top-[68px] z-50 overflow-hidden rounded-3xl border border-stone-200/95 bg-white shadow-[0_22px_50px_-16px_rgba(92,45,18,0.28)] sm:absolute sm:inset-x-auto sm:top-auto sm:right-0 sm:mt-2.5 sm:w-[390px]">
      {/* Header + Filter Pills */}
      <div className="border-b border-stone-100 bg-[#FAF4EC]/75 px-4 pt-4 pb-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="text-[15px] font-extrabold text-[#1C1917]">Notifications</span>
            {unreadCount > 0 && (
              <span className="rounded-full bg-[#E85D3F] px-2 py-0.5 text-[11px] font-bold tabular-nums text-white">
                {unreadCount} new
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={onMarkAllRead}
            disabled={unreadCount === 0}
            className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[12px] font-bold text-[#E85D3F] transition-colors hover:bg-orange-100/70 disabled:opacity-40"
          >
            <CheckCheck className="h-3.5 w-3.5" aria-hidden="true" />
            Mark all read
          </button>
        </div>

        {/* All / Unread Toggle */}
        <div className="mt-2.5 inline-flex rounded-full border border-stone-200/80 bg-white p-0.5 text-[11.5px] font-bold">
          <button
            type="button"
            onClick={() => setFilter('all')}
            className={`rounded-full px-3 py-1 transition-colors ${
              filter === 'all' ? 'bg-[#1C1917] text-white' : 'text-[#57534E] hover:text-[#1C1917]'
            }`}
          >
            All ({notifications.length})
          </button>
          <button
            type="button"
            onClick={() => setFilter('unread')}
            className={`rounded-full px-3 py-1 transition-colors ${
              filter === 'unread' ? 'bg-[#1C1917] text-white' : 'text-[#57534E] hover:text-[#1C1917]'
            }`}
          >
            Unread ({unreadCount})
          </button>
        </div>
      </div>

      {/* Notification Feed */}
      <div className="max-h-[340px] divide-y divide-stone-100 overflow-y-auto p-1.5">
        {visible.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-1.5 py-10 text-center">
            <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-orange-50 text-[#E85D3F]">
              <Bell className="h-5 w-5" aria-hidden="true" />
            </span>
            <p className="text-[13.5px] font-bold text-[#1C1917]">You&apos;re all caught up</p>
            <p className="text-[12px] text-[#78716C]">No unread campus updates right now.</p>
          </div>
        ) : (
          visible.map((n) => {
            const meta = getIconMeta(n)
            const Icon = meta.icon
            return (
              <button
                key={n.id}
                type="button"
                onClick={() => onSelectNotification(n)}
                className={`group flex w-full items-start gap-3 rounded-2xl px-3 py-3 text-left transition-colors ${
                  n.read ? 'bg-white hover:bg-stone-50' : 'bg-orange-50/50 hover:bg-orange-50/85'
                }`}
              >
                <span
                  className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl ${meta.bg} ${meta.fg}`}
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </span>

                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-[13.5px] leading-snug font-bold text-[#1C1917] group-hover:text-[#C2410C]">
                      {n.title}
                    </span>
                    {!n.read && (
                      <span
                        className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[#E85D3F] ring-2 ring-orange-200"
                        aria-hidden="true"
                      />
                    )}
                  </div>
                  <p className="mt-0.5 text-[12.5px] leading-snug text-[#57534E]">{n.detail}</p>
                  <div className="mt-1.5 flex items-center gap-2 text-[11px] font-medium text-[#78716C]">
                    <span className="rounded-full bg-stone-100 px-2 py-0.5 font-semibold text-[#57534E]">
                      {meta.tag}
                    </span>
                    <span>· {n.timestamp}</span>
                  </div>
                </div>
              </button>
            )
          })
        )}
      </div>

      {/* Footer Link */}
      <div className="border-t border-stone-100 bg-[#FAF4EC]/75 px-4 py-2.5">
        <button
          type="button"
          onClick={onViewAllMessages}
          className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl py-1 text-[12.5px] font-bold text-[#C2410C] transition-colors hover:bg-orange-100/60"
        >
          Open Messages &amp; Pair Requests
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>
    </div>
  )
}
