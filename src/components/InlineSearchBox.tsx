import { useEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowUpRight,
  CalendarClock,
  Compass,
  Search,
  Sparkles,
  Users,
  X,
} from 'lucide-react'
import { ActivitySuggestion, BuddyCandidate, StudyCircle, TabId } from '../types'

interface SearchResultItem {
  id: string
  group: 'Matched Peers' | 'Study Circles' | 'Buddy Outings' | 'Quick Jump'
  title: string
  subtitle: string
  initials?: string
  avatarBg?: string
  avatarFg?: string
  badge?: string
  onSelect: () => void
}

interface InlineSearchBoxProps {
  buddies: BuddyCandidate[]
  circles: StudyCircle[]
  activities: ActivitySuggestion[]
  onNavigateTab: (tab: TabId) => void
  onOpenPairBuddy: (buddy: BuddyCandidate) => void
  onJumpSchedule: (buddyId: string) => void
  onProposeActivity: (act: ActivitySuggestion) => void
  inputRef?: React.RefObject<HTMLInputElement | null>
}

export function InlineSearchBox({
  buddies,
  circles,
  activities,
  onNavigateTab,
  onOpenPairBuddy,
  onJumpSchedule,
  onProposeActivity,
  inputRef,
}: InlineSearchBoxProps) {
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false)
  const [activeIdx, setActiveIdx] = useState(0)
  const containerRef = useRef<HTMLDivElement>(null)
  const internalInputRef = useRef<HTMLInputElement>(null)
  const resolvedInputRef = inputRef ?? internalInputRef

  useEffect(() => {
    if (!open) return
    const onMouseDown = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false)
      }
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false)
        resolvedInputRef.current?.blur()
      }
    }
    document.addEventListener('mousedown', onMouseDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('mousedown', onMouseDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [open, resolvedInputRef])

  const allItems = useMemo<SearchResultItem[]>(() => {
    const peerItems: SearchResultItem[] = buddies.map((b) => ({
      id: `peer-${b.id}`,
      group: 'Matched Peers',
      title: b.name,
      subtitle: `${b.year} ${b.program} · ${b.occ} · ${b.hobbies.slice(0, 2).join(', ')}`,
      initials: b.initials,
      avatarBg: b.avatarBg,
      avatarFg: b.avatarFg,
      badge: b.occ,
      onSelect: () => onOpenPairBuddy(b),
    }))

    const circleItems: SearchResultItem[] = circles.map((c) => ({
      id: `circle-${c.id}`,
      group: 'Study Circles',
      title: c.name,
      subtitle: `${c.course.split(' ')[0]} · ${c.occ} · ${c.modality} · ${c.venue}`,
      badge: c.course.split(' ')[0],
      onSelect: () => onJumpSchedule(c.hostBuddyId),
    }))

    const outingItems: SearchResultItem[] = activities.map((a) => ({
      id: `outing-${a.id}`,
      group: 'Buddy Outings',
      title: a.title,
      subtitle: `${a.dateLabel} · ${a.venue}`,
      badge: a.category,
      onSelect: () => onProposeActivity(a),
    }))

    const quickNavs: SearchResultItem[] = [
      {
        id: 'nav-discover',
        group: 'Quick Jump',
        title: 'Discover Study Buddies',
        subtitle: 'AI compatibility ranking & Global Pairing Map',
        onSelect: () => onNavigateTab('discover'),
      },
      {
        id: 'nav-circles',
        group: 'Quick Jump',
        title: 'Study & Assignment Circles',
        subtitle: 'Join or create 3–4 person WIA2010 circles',
        onSelect: () => onNavigateTab('study_groups'),
      },
      {
        id: 'nav-schedule',
        group: 'Quick Jump',
        title: 'Weekly Free-Time Calendar & Profile',
        subtitle: 'Compare overlapping slots or edit buddy profile',
        onSelect: () => onNavigateTab('schedule'),
      },
      {
        id: 'nav-messages',
        group: 'Quick Jump',
        title: 'Messages & Pair Requests',
        subtitle: 'DMs, chat translation, incoming & sent requests',
        onSelect: () => onNavigateTab('messages'),
      },
    ]

    return [...peerItems, ...circleItems, ...outingItems, ...quickNavs]
  }, [
    buddies,
    circles,
    activities,
    onNavigateTab,
    onOpenPairBuddy,
    onJumpSchedule,
    onProposeActivity,
  ])

  const visibleItems = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) {
      // Curated instant recommendations when clicking search before typing
      return [
        ...allItems.filter((i) => i.group === 'Matched Peers').slice(0, 3),
        ...allItems.filter((i) => i.group === 'Study Circles').slice(0, 2),
        ...allItems.filter((i) => i.group === 'Buddy Outings').slice(0, 2),
      ]
    }
    return allItems
      .filter((item) =>
        `${item.title} ${item.subtitle} ${item.group} ${item.badge ?? ''}`
          .toLowerCase()
          .includes(q),
      )
      .slice(0, 8)
  }, [allItems, query])

  const safeIdx = Math.min(activeIdx, Math.max(0, visibleItems.length - 1))

  const handleSelect = (item: SearchResultItem) => {
    item.onSelect()
    setOpen(false)
    setQuery('')
    resolvedInputRef.current?.blur()
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Escape') {
      setOpen(false)
      resolvedInputRef.current?.blur()
    } else if (e.key === 'ArrowDown') {
      e.preventDefault()
      setOpen(true)
      setActiveIdx((i) => Math.min(i + 1, Math.max(0, visibleItems.length - 1)))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setActiveIdx((i) => Math.max(i - 1, 0))
    } else if (e.key === 'Enter' && open && visibleItems[safeIdx]) {
      e.preventDefault()
      handleSelect(visibleItems[safeIdx])
    }
  }

  const quickQueries = ['WIA2010', 'Badminton', 'OCC 2', 'Library']

  return (
    <div ref={containerRef} className="relative w-full max-w-md">
      <div
        className={`flex items-center gap-2.5 rounded-full border bg-white px-3.5 py-2 shadow-2xs transition-all ${
          open
            ? 'border-[#E85D3F] ring-2 ring-orange-100'
            : 'border-stone-200/90 hover:border-orange-300'
        }`}
      >
        <Search className="h-4 w-4 shrink-0 text-[#E85D3F]" aria-hidden="true" />
        <input
          ref={resolvedInputRef}
          type="text"
          role="combobox"
          aria-expanded={open}
          aria-controls="inline-search-results"
          aria-label="Search buddies, study circles, or outings"
          value={query}
          onFocus={() => setOpen(true)}
          onChange={(e) => {
            setQuery(e.target.value)
            setActiveIdx(0)
            setOpen(true)
          }}
          onKeyDown={handleKeyDown}
          placeholder="Search peers, WIA2010 circles, hobbies..."
          className="min-w-0 flex-1 bg-transparent text-[13.5px] text-[#1C1917] placeholder:text-[#78716C] focus:outline-none"
        />
        {query ? (
          <button
            type="button"
            onClick={() => {
              setQuery('')
              setActiveIdx(0)
              resolvedInputRef.current?.focus()
            }}
            aria-label="Clear search"
            className="rounded-full p-0.5 text-[#78716C] hover:bg-stone-100 hover:text-[#1C1917]"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        ) : (
          <kbd className="hidden shrink-0 rounded-full border border-stone-200 bg-orange-50/70 px-2 py-0.5 text-[11px] font-semibold text-[#78716C] sm:inline">
            ⌘K
          </kbd>
        )}
      </div>

      {/* Inline Dropdown Results & Recommendations (No Full-Screen Page Takeover!) */}
      {open && (
        <div
          id="inline-search-results"
          role="listbox"
          className="bm-animate-enter absolute top-full right-0 left-0 z-50 mt-2 overflow-hidden rounded-2xl border border-stone-200/95 bg-white shadow-[0_20px_48px_-16px_rgba(92,45,18,0.28)]"
        >
          {/* Quick Filter Chips when input is empty */}
          {!query.trim() && (
            <div className="flex flex-wrap items-center gap-1.5 border-b border-stone-100 bg-[#FAF4EC]/75 px-3.5 py-2.5">
              <span className="inline-flex items-center gap-1 text-[11px] font-bold tracking-wide text-[#78716C] uppercase">
                <Sparkles className="h-3 w-3 text-[#E85D3F]" aria-hidden="true" />
                Try:
              </span>
              {quickQueries.map((chip) => (
                <button
                  key={chip}
                  type="button"
                  onClick={() => {
                    setQuery(chip)
                    setActiveIdx(0)
                    resolvedInputRef.current?.focus()
                  }}
                  className="rounded-full border border-stone-200 bg-white px-2.5 py-0.5 text-[11.5px] font-semibold text-[#44403C] transition-colors hover:border-orange-300 hover:text-[#C2410C]"
                >
                  {chip}
                </button>
              ))}
            </div>
          )}

          <div className="max-h-[360px] divide-y divide-stone-100 overflow-y-auto p-1.5">
            {visibleItems.length === 0 ? (
              <div className="px-4 py-8 text-center">
                <p className="text-[13.5px] font-bold text-[#1C1917]">No results for &ldquo;{query}&rdquo;</p>
                <p className="mt-0.5 text-[12px] text-[#78716C]">
                  Try a student name, course code (WIA2010), or hobby (Badminton).
                </p>
              </div>
            ) : (
              visibleItems.map((item, idx) => {
                const isActive = idx === safeIdx
                const prevGroup = idx > 0 ? visibleItems[idx - 1].group : null
                const showGroupHeader = item.group !== prevGroup

                return (
                  <div key={item.id} className="border-none">
                    {showGroupHeader && (
                      <div className="px-3 pt-2 pb-1 text-[10.5px] font-extrabold tracking-wider text-[#78716C] uppercase">
                        {query.trim() ? item.group : `Recommended · ${item.group}`}
                      </div>
                    )}
                    <button
                      type="button"
                      role="option"
                      aria-selected={isActive}
                      onMouseEnter={() => setActiveIdx(idx)}
                      onClick={() => handleSelect(item)}
                      className={`flex w-full items-center justify-between gap-2.5 rounded-xl px-3 py-2 text-left transition-colors ${
                        isActive ? 'bg-orange-50/90 text-[#1C1917]' : 'text-[#1C1917] hover:bg-stone-50'
                      }`}
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        {item.initials ? (
                          <span
                            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-[11.5px] font-extrabold"
                            style={{ backgroundColor: item.avatarBg, color: item.avatarFg }}
                          >
                            {item.initials}
                          </span>
                        ) : (
                          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-orange-50 text-[#E85D3F]">
                            {item.group === 'Study Circles' ? (
                              <Users className="h-4 w-4" aria-hidden="true" />
                            ) : item.group === 'Buddy Outings' ? (
                              <Compass className="h-4 w-4" aria-hidden="true" />
                            ) : (
                              <CalendarClock className="h-4 w-4" aria-hidden="true" />
                            )}
                          </span>
                        )}

                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="truncate text-[13.5px] font-bold">{item.title}</span>
                            {item.badge && (
                              <span className="shrink-0 rounded-full bg-stone-100 px-2 py-0.5 text-[10.5px] font-semibold text-[#57534E]">
                                {item.badge}
                              </span>
                            )}
                          </div>
                          <p className="truncate text-[12px] text-[#78716C]">{item.subtitle}</p>
                        </div>
                      </div>
                      <ArrowUpRight
                        className={`h-4 w-4 shrink-0 transition-transform ${
                          isActive ? 'translate-x-0.5 -translate-y-0.5 text-[#E85D3F]' : 'text-[#A8A29E]'
                        }`}
                        aria-hidden="true"
                      />
                    </button>
                  </div>
                )
              })
            )}
          </div>

          <div className="flex items-center justify-between border-t border-stone-100 bg-[#FAF4EC]/75 px-3.5 py-2 text-[11px] font-medium text-[#78716C]">
            <span>Type to filter instantly</span>
            <span>↑↓ Move · Enter Select · Esc Close</span>
          </div>
        </div>
      )}
    </div>
  )
}
