import { useEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowRight,
  CalendarClock,
  Compass,
  MessageSquare,
  Search,
  Users,
  X,
} from 'lucide-react'
import { ActivitySuggestion, BuddyCandidate, StudyCircle, TabId } from '../types'

interface QuickItem {
  id: string
  category: 'Navigation' | 'Buddy' | 'Study Circle' | 'Outing'
  title: string
  subtitle: string
  onSelect: () => void
}

interface QuickSearchModalProps {
  buddies: BuddyCandidate[]
  circles: StudyCircle[]
  activities: ActivitySuggestion[]
  onClose: () => void
  onNavigateTab: (tab: TabId) => void
  onOpenPairBuddy: (buddy: BuddyCandidate) => void
  onJumpSchedule: (buddyId: string) => void
  onProposeActivity: (act: ActivitySuggestion) => void
}

export function QuickSearchModal({
  buddies,
  circles,
  activities,
  onClose,
  onNavigateTab,
  onOpenPairBuddy,
  onJumpSchedule,
  onProposeActivity,
}: QuickSearchModalProps) {
  const [query, setQuery] = useState('')
  const [activeIdx, setActiveIdx] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    inputRef.current?.focus()
  }, [])

  const allItems = useMemo<QuickItem[]>(() => {
    const navs: QuickItem[] = [
      {
        id: 'nav-discover',
        category: 'Navigation',
        title: 'Discover Study Buddies',
        subtitle: 'Tune AI weights, compare buddies, and start with an icebreaker',
        onSelect: () => onNavigateTab('discover'),
      },
      {
        id: 'nav-study',
        category: 'Navigation',
        title: 'Study & Assignment Circles',
        subtitle: 'Find WIA2010 / OCC study groups or create a circle',
        onSelect: () => onNavigateTab('study_groups'),
      },
      {
        id: 'nav-schedule',
        category: 'Navigation',
        title: 'Mutual Free-Time Grid & Buddy Profile',
        subtitle: 'Compare 7x5 weekly slots or edit hobbies and comfort settings',
        onSelect: () => onNavigateTab('schedule'),
      },
      {
        id: 'nav-activities',
        category: 'Navigation',
        title: 'Buddy Outings & PEKOM Partner Activities',
        subtitle: 'Propose low-pressure meetups to your paired circle',
        onSelect: () => onNavigateTab('activities'),
      },
      {
        id: 'nav-messages',
        category: 'Navigation',
        title: 'Messages, Pair Requests & Safety',
        subtitle: 'Incoming/sent requests, chat translation, comfort rating, block/report',
        onSelect: () => onNavigateTab('messages'),
      },
    ]

    const buddyItems: QuickItem[] = buddies.map((b) => ({
      id: `b-${b.id}`,
      category: 'Buddy',
      title: `Pair with ${b.name}`,
      subtitle: `${b.year} ${b.program} · ${b.occ} · ${b.country} · ${b.hobbies.slice(0, 2).join(', ')}`,
      onSelect: () => onOpenPairBuddy(b),
    }))

    const circleItems: QuickItem[] = circles.map((c) => ({
      id: `c-${c.id}`,
      category: 'Study Circle',
      title: c.name,
      subtitle: `${c.course.split(' ')[0]} · ${c.occ} · ${c.modality} · Check slot match`,
      onSelect: () => onJumpSchedule(c.hostBuddyId),
    }))

    const actItems: QuickItem[] = activities.map((a) => ({
      id: `a-${a.id}`,
      category: 'Outing',
      title: a.title,
      subtitle: `${a.category} · ${a.dateLabel} · ${a.venue}`,
      onSelect: () => onProposeActivity(a),
    }))

    return [...navs, ...buddyItems, ...circleItems, ...actItems]
  }, [
    buddies,
    circles,
    activities,
    onNavigateTab,
    onOpenPairBuddy,
    onJumpSchedule,
    onProposeActivity,
  ])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return allItems.slice(0, 10)
    return allItems
      .filter((item) =>
        `${item.title} ${item.subtitle} ${item.category}`.toLowerCase().includes(q),
      )
      .slice(0, 10)
  }, [allItems, query])

  const safeIdx = Math.min(activeIdx, Math.max(0, filtered.length - 1))

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault()
      onClose()
    } else if (e.key === 'ArrowDown') {
      e.preventDefault()
      setActiveIdx((i) => Math.min(i + 1, Math.max(0, filtered.length - 1)))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setActiveIdx((i) => Math.max(i - 1, 0))
    } else if (e.key === 'Enter' && filtered[safeIdx]) {
      e.preventDefault()
      filtered[safeIdx].onSelect()
      onClose()
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-slate-900/45 px-4 pt-20 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Quick search and navigation"
      onKeyDown={handleKeyDown}
    >
      <div className="flex max-h-[74vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white text-[#1C1917] shadow-2xl">
        <div className="flex items-center gap-3 border-b border-slate-100 px-5 py-4">
          <Search className="h-5 w-5 shrink-0 text-[#E85D3F]" aria-hidden="true" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value)
              setActiveIdx(0)
            }}
            placeholder="Jump to a screen, buddy, WIA2010 circle, or outing..."
            className="flex-1 bg-transparent text-[16px] text-[#1C1917] placeholder:text-[#A8A29E] focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close quick search"
            className="rounded-xl p-1.5 text-[#78716C] hover:bg-slate-100 hover:text-[#1C1917]"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <ul role="listbox" className="flex-1 divide-y divide-slate-100 overflow-y-auto p-2.5">
          {filtered.length === 0 ? (
            <li className="px-4 py-10 text-center text-[15px] text-[#78716C]">
              No matching buddies, circles, or screens found
            </li>
          ) : (
            filtered.map((item, idx) => {
              const active = idx === safeIdx
              return (
                <li key={item.id} role="option" aria-selected={active}>
                  <button
                    type="button"
                    onMouseEnter={() => setActiveIdx(idx)}
                    onClick={() => {
                      item.onSelect()
                      onClose()
                    }}
                    className={`flex w-full items-center justify-between gap-3 rounded-2xl px-4 py-3 text-left transition-colors ${
                      active ? 'bg-orange-50 text-[#9A3412]' : 'text-[#1C1917] hover:bg-slate-50'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2.5">
                        <span className="truncate text-[16px] font-bold">{item.title}</span>
                        <span className="shrink-0 rounded-full bg-slate-100 px-2.5 py-0.5 text-[12px] font-semibold text-[#57534E]">
                          {item.category}
                        </span>
                      </div>
                      <p className="mt-0.5 truncate text-[14px] text-[#78716C]">{item.subtitle}</p>
                    </div>
                    <ArrowRight className="h-4 w-4 shrink-0 text-[#E85D3F]" aria-hidden="true" />
                  </button>
                </li>
              )
            })
          )}
        </ul>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 bg-[#FAF4EC] px-5 py-3 text-[13px] text-[#78716C]">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
            <span className="inline-flex items-center gap-1.5">
              <Users className="h-3.5 w-3.5 text-[#E85D3F]" aria-hidden="true" /> Circles
            </span>
            <span className="inline-flex items-center gap-1.5">
              <CalendarClock className="h-3.5 w-3.5 text-[#E85D3F]" aria-hidden="true" /> Slots
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Compass className="h-3.5 w-3.5 text-[#E85D3F]" aria-hidden="true" /> Outings
            </span>
            <span className="inline-flex items-center gap-1.5">
              <MessageSquare className="h-3.5 w-3.5 text-[#E85D3F]" aria-hidden="true" /> Chats
            </span>
          </div>
          <span className="hidden whitespace-nowrap sm:inline">↑↓ Navigate · Enter Open · Esc Close</span>
        </div>
      </div>
    </div>
  )
}
