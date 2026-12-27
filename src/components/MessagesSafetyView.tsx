import { useEffect, useMemo, useRef, useState } from 'react'
import {
  CalendarClock,
  Check,
  EyeOff,
  Inbox,
  Languages,
  MessageSquare,
  Search,
  Send,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Star,
  ThumbsUp,
  Undo2,
  Users,
  X,
} from 'lucide-react'
import { ChatThread, PairRequest, TabId } from '../types'
import { formatSlotLabel } from '../engine/matching'

interface MessagesSafetyViewProps {
  requests: PairRequest[]
  threads: ChatThread[]
  activeThreadId: string
  onSelectThread: (id: string) => void
  onRespondIncoming: (requestId: string, action: 'accepted' | 'declined') => void
  onWithdrawSent: (requestId: string) => void
  onCompareSchedule: (buddyId: string) => void
  onSendMessage: (threadId: string, text: string, isIcebreaker?: boolean) => void
  onTogglePollVote: (threadId: string, messageId: string) => void
  onRateComfort: (threadId: string, rating: number) => void
  onOpenSafetyModal: (thread: ChatThread) => void
  onNavigateTab: (tab: TabId) => void
  blockedNames: string[]
}

type MessagesTab = 'dm' | 'incoming' | 'sent'
type ThreadFilter = 'all' | 'buddy' | 'circle'

const QUICK_ICEBREAKERS = [
  {
    label: '30-min study sprint',
    text: 'Want to start with a 30-minute library or Discord study sprint this week?',
  },
  {
    label: 'Swap WIA2010 notes',
    text: 'Which topic in WIA2010 is trickiest right now? Happy to swap notes.',
  },
  {
    label: 'Chat here first (low-pressure)',
    text: 'No rush to meet right away — happy to chat here first until comfortable.',
  },
]

export function MessagesSafetyView({
  requests,
  threads,
  activeThreadId,
  onSelectThread,
  onRespondIncoming,
  onWithdrawSent,
  onCompareSchedule,
  onSendMessage,
  onTogglePollVote,
  onRateComfort,
  onOpenSafetyModal,
  onNavigateTab,
  blockedNames,
}: MessagesSafetyViewProps) {
  const [activeTab, setActiveTab] = useState<MessagesTab>('dm')
  const [threadSearch, setThreadSearch] = useState('')
  const [threadFilter, setThreadFilter] = useState<ThreadFilter>('all')
  const [composer, setComposer] = useState('')
  const [showRatingBar, setShowRatingBar] = useState(false)
  const [translatedIds, setTranslatedIds] = useState<string[]>([])

  // Discord-style Hover-Gliding Top Tabs
  const [hoveredTab, setHoveredTab] = useState<MessagesTab | null>(null)
  const tabRefs = useRef<Record<string, HTMLButtonElement | null>>({})
  const [tabPill, setTabPill] = useState<{ left: number; width: number; ready: boolean }>({
    left: 0,
    width: 140,
    ready: false,
  })

  const incomingPending = requests.filter(
    (r) => r.direction === 'incoming' && r.status === 'pending',
  )
  const sentRequests = requests.filter(
    (r) => r.direction === 'sent' && r.status === 'pending',
  )
  const unreadDmCount = threads.reduce((acc, t) => acc + t.unread, 0)

  useEffect(() => {
    const target = hoveredTab ?? activeTab
    const el = tabRefs.current[target]
    if (!el) return
    setTabPill({
      left: el.offsetLeft,
      width: el.offsetWidth,
      ready: true,
    })
  }, [hoveredTab, activeTab, incomingPending.length, sentRequests.length, unreadDmCount])

  const filteredThreads = useMemo(() => {
    const q = threadSearch.trim().toLowerCase()
    return threads.filter((t) => {
      if (threadFilter !== 'all' && t.kind !== threadFilter) return false
      if (q && !`${t.title} ${t.subtitle}`.toLowerCase().includes(q)) return false
      return true
    })
  }, [threads, threadSearch, threadFilter])

  const activeThread =
    threads.find((t) => t.id === activeThreadId) ?? filteredThreads[0] ?? threads[0]

  const toggleTranslate = (messageId: string) => {
    setTranslatedIds((prev) =>
      prev.includes(messageId)
        ? prev.filter((id) => id !== messageId)
        : [...prev, messageId],
    )
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!activeThread || !composer.trim()) return
    onSendMessage(activeThread.id, composer.trim())
    setComposer('')
  }

  const tabs: { id: MessagesTab; label: string; icon: typeof MessageSquare; count: number }[] = [
    { id: 'dm', label: 'Direct Messages', icon: MessageSquare, count: unreadDmCount },
    { id: 'incoming', label: 'Incoming Requests', icon: Inbox, count: incomingPending.length },
    { id: 'sent', label: 'Sent Requests', icon: Send, count: sentRequests.length },
  ]

  return (
    <div className="bm-animate-enter space-y-5">
      {/* Discord-Style Top Header + Gliding Sub-Tab Bar */}
      <div className="flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between">
        <div className="max-w-md">
          <h1 className="text-[24px] font-extrabold tracking-[-0.02em] text-[#1C1917] lg:text-[28px]">
            Messages &amp; Requests
          </h1>
          <p className="mt-1 text-[13.5px] leading-snug text-[#57534E]">
            Chat with paired buddies and study circles, translate chats, or manage pair requests.
          </p>
        </div>

        {/* Discord-Style Segmented Top Tab Bar (Full-fit on Desktop, Scrollable on Phone) */}
        <div className="max-w-full shrink-0 overflow-x-auto pb-1 xl:pb-0">
          <div
            role="tablist"
            aria-label="Messages sections"
            onMouseLeave={() => setHoveredTab(null)}
            className="relative inline-flex shrink-0 rounded-2xl border border-stone-200/90 bg-white p-1.5 shadow-xs"
          >
            {tabPill.ready && (
              <div
                aria-hidden="true"
                style={{
                  transform: `translateX(${tabPill.left - 6}px)`,
                  width: `${tabPill.width}px`,
                }}
                className={`bm-glide-pill pointer-events-none absolute top-1.5 bottom-1.5 left-1.5 z-0 rounded-xl ${
                  hoveredTab && hoveredTab !== activeTab
                    ? 'bg-orange-100/90'
                    : 'bg-gradient-to-r from-[#E85D3F] to-[#E11D48] shadow-xs'
                }`}
              />
            )}

            {tabs.map((tab) => {
              const Icon = tab.icon
              const isSelected = activeTab === tab.id
              const isHoveringOther = hoveredTab !== null && hoveredTab !== activeTab
              const isTextWhite = isSelected && !isHoveringOther
              return (
                <button
                  key={tab.id}
                  ref={(node) => {
                    tabRefs.current[tab.id] = node
                  }}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onMouseEnter={() => setHoveredTab(tab.id)}
                  onClick={() => {
                    setHoveredTab(null)
                    setActiveTab(tab.id)
                  }}
                  className={`relative z-10 inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl px-3 py-2 text-[13px] font-bold transition-colors ${
                    isTextWhite
                      ? 'text-white'
                      : hoveredTab === tab.id
                        ? 'text-[#C2410C]'
                        : 'text-[#57534E]'
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{tab.label}</span>
                  {tab.count > 0 && (
                    <span
                      className={`rounded-full px-1.5 py-0.5 text-[11px] font-extrabold tabular-nums ${
                        isTextWhite
                          ? 'bg-white/25 text-white'
                          : tab.id === 'incoming'
                            ? 'bg-[#E11D48] text-white'
                            : 'bg-orange-100 text-[#C2410C]'
                      }`}
                    >
                      {tab.count}
                    </span>
                  )}
                </button>
              )
            })}
          </div>
        </div>
      </div>

      {/* TAB 1: DIRECT MESSAGES (Discord / Modern DM Workspace) */}
      {activeTab === 'dm' && (
        <div
          key="tab-dm"
          className="bm-animate-enter bm-panel grid grid-cols-1 overflow-hidden rounded-3xl lg:grid-cols-12"
        >
          {/* Portrait Phone Quick Horizontal Avatar Switcher (< lg) */}
          <div className="border-b border-stone-200/80 bg-[#FAF4EC]/90 p-3 lg:hidden">
            <div className="flex gap-2 overflow-x-auto pb-0.5">
              {threads.map((thread) => {
                const isSelected = activeThread?.id === thread.id
                return (
                  <button
                    key={thread.id}
                    type="button"
                    aria-current={isSelected ? 'true' : undefined}
                    onClick={() => {
                      onSelectThread(thread.id)
                      setShowRatingBar(false)
                    }}
                    className={`flex shrink-0 items-center gap-2 rounded-2xl border px-3 py-2 text-left transition-all ${
                      isSelected
                        ? 'border-[#E85D3F] bg-white shadow-xs ring-1 ring-orange-200'
                        : 'border-stone-200/80 bg-white/75'
                    }`}
                  >
                    <span
                      className="relative flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-[11.5px] font-bold"
                      style={{ backgroundColor: thread.avatarBg, color: thread.avatarFg }}
                    >
                      {thread.initials}
                      <span className="absolute -right-0.5 -bottom-0.5 h-2.5 w-2.5 rounded-full border-2 border-white bg-emerald-500" />
                    </span>
                    <div className="max-w-[120px] leading-tight">
                      <div className="truncate text-[13px] font-bold text-[#1C1917]">
                        {thread.title}
                      </div>
                      <div className="text-[11px] text-[#78716C]">
                        {thread.kind === 'circle' ? 'Circle' : 'Buddy DM'}
                      </div>
                    </div>
                    {thread.unread > 0 && (
                      <span className="rounded-full bg-[#E85D3F] px-1.5 py-0.5 text-[10.5px] font-bold text-white">
                        {thread.unread}
                      </span>
                    )}
                  </button>
                )
              })}
            </div>
          </div>

          {/* Desktop Left Thread Sidebar (lg+) */}
          <aside className="hidden flex-col border-r border-stone-200/80 bg-[#FAF4EC]/85 lg:col-span-4 lg:flex">
            <div className="space-y-2.5 border-b border-stone-200/80 p-3.5">
              <div className="relative">
                <Search
                  className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[#78716C]"
                  aria-hidden="true"
                />
                <input
                  type="text"
                  aria-label="Search conversations"
                  value={threadSearch}
                  onChange={(e) => setThreadSearch(e.target.value)}
                  placeholder="Find a buddy or circle chat..."
                  className="w-full rounded-full border border-stone-200 bg-white py-1.5 pr-3 pl-8 text-[13px] text-[#1C1917] placeholder:text-[#A8A29E] focus:border-[#E85D3F] focus:outline-none"
                />
              </div>

              <div className="flex items-center gap-1.5">
                {(
                  [
                    { id: 'all' as const, label: `All (${threads.length})` },
                    { id: 'buddy' as const, label: '1-on-1 DMs' },
                    { id: 'circle' as const, label: 'Circles' },
                  ] as const
                ).map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setThreadFilter(f.id)}
                    className={`rounded-full px-2.5 py-1 text-[11.5px] font-bold transition-colors ${
                      threadFilter === f.id
                        ? 'bg-[#1C1917] text-white'
                        : 'bg-white text-[#57534E] hover:bg-orange-50 hover:text-[#C2410C]'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex-1 divide-y divide-stone-200/60 overflow-y-auto">
              {filteredThreads.length === 0 ? (
                <p className="p-6 text-center text-[13px] text-[#78716C]">
                  No chats match your filter.
                </p>
              ) : (
                filteredThreads.map((thread) => {
                  const isSelected = activeThread?.id === thread.id
                  const lastMsg = thread.messages[thread.messages.length - 1]
                  return (
                    <button
                      key={thread.id}
                      type="button"
                      aria-current={isSelected ? 'true' : undefined}
                      onClick={() => {
                        onSelectThread(thread.id)
                        setShowRatingBar(false)
                      }}
                      className={`flex w-full items-start gap-3 px-4 py-3.5 text-left transition-colors ${
                        isSelected
                          ? 'bg-white shadow-[inset_3px_0_0_0_#E85D3F]'
                          : 'hover:bg-white/65'
                      }`}
                    >
                      <div
                        className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl text-[13px] font-bold shadow-2xs"
                        style={{ backgroundColor: thread.avatarBg, color: thread.avatarFg }}
                      >
                        {thread.initials}
                        <span
                          className="absolute -right-0.5 -bottom-0.5 h-2.5 w-2.5 rounded-full border-2 border-white bg-emerald-500"
                          aria-hidden="true"
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="truncate text-[14px] font-bold text-[#1C1917]">
                            {thread.title}
                          </span>
                          {thread.unread > 0 && (
                            <span className="rounded-full bg-[#E85D3F] px-1.5 py-0.5 text-[10.5px] font-bold tabular-nums text-white">
                              {thread.unread}
                            </span>
                          )}
                        </div>
                        <p className="truncate text-[11.5px] font-medium text-[#78716C]">
                          {thread.subtitle}
                        </p>
                        {lastMsg && (
                          <p className="mt-1 truncate text-[12.5px] text-[#57534E]">
                            {lastMsg.text}
                          </p>
                        )}
                      </div>
                    </button>
                  )
                })
              )}
            </div>

            {blockedNames.length > 0 && (
              <div className="border-t border-stone-200/80 px-4 py-3 text-[12px] text-[#78716C]">
                Blocked / unpaired: {blockedNames.join(', ')}
              </div>
            )}
          </aside>

          {/* Active DM / Circle Chat Pane */}
          <div className="flex min-h-[540px] flex-col bg-white lg:col-span-8">
            {!activeThread ? (
              <div className="flex flex-1 flex-col items-center justify-center gap-3 p-8 text-center">
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-orange-50 text-[#E85D3F]">
                  <MessageSquare className="h-6 w-6" aria-hidden="true" />
                </span>
                <div>
                  <p className="text-[16px] font-bold text-[#1C1917]">No active chats yet</p>
                  <p className="mt-1 max-w-sm text-[13.5px] text-[#78716C]">
                    Start an icebreaker with a matched peer or join a Study Circle to unlock group
                    and 1-on-1 messaging.
                  </p>
                </div>
                <div className="mt-1 flex flex-wrap items-center justify-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => onNavigateTab('discover')}
                    className="bm-btn-primary rounded-full px-4 py-2 text-[13px] font-bold text-white"
                  >
                    Discover Study Buddies
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigateTab('study_groups')}
                    className="rounded-full border border-stone-200 bg-white px-4 py-2 text-[13px] font-semibold text-[#44403C] hover:border-orange-300 hover:text-[#C2410C]"
                  >
                    Browse Study Circles
                  </button>
                </div>
              </div>
            ) : (
              <>
                {/* Crisp Chat Header */}
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-200/80 px-4 py-3.5 sm:px-5">
                  <div className="flex min-w-0 items-center gap-3">
                    <div
                      className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl text-[13px] font-bold"
                      style={{
                        backgroundColor: activeThread.avatarBg,
                        color: activeThread.avatarFg,
                      }}
                    >
                      {activeThread.initials}
                      <span
                        className="absolute -right-0.5 -bottom-0.5 h-2.5 w-2.5 rounded-full border-2 border-white bg-emerald-500"
                        aria-hidden="true"
                      />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <h2 className="truncate text-[15.5px] font-extrabold text-[#1C1917]">
                          {activeThread.title}
                        </h2>
                        {activeThread.verified && (
                          <ShieldCheck
                            className="h-4 w-4 shrink-0 text-[#0F766E]"
                            aria-hidden="true"
                          />
                        )}
                      </div>
                      <p className="truncate text-[12px] text-[#78716C]">{activeThread.subtitle}</p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      aria-expanded={showRatingBar}
                      onClick={() => setShowRatingBar((v) => !v)}
                      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[12px] font-bold transition-colors ${
                        activeThread.comfortRated
                          ? 'border-orange-200 bg-orange-50 text-[#C2410C]'
                          : 'border-stone-200 bg-white text-[#44403C] hover:border-orange-300'
                      }`}
                    >
                      <Star className="h-3.5 w-3.5 text-[#E85D3F]" aria-hidden="true" />
                      {activeThread.comfortRated
                        ? `Comfort: ${activeThread.comfortRated}/5`
                        : 'Rate AI Match'}
                    </button>

                    <button
                      type="button"
                      onClick={() => onOpenSafetyModal(activeThread)}
                      className="inline-flex items-center gap-1.5 rounded-full border border-red-200 bg-red-50 px-3 py-1.5 text-[12px] font-bold text-red-700 transition-colors hover:bg-red-100"
                    >
                      <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
                      Safety
                    </button>
                  </div>
                </div>

                {showRatingBar && (
                  <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-orange-200 bg-orange-50/85 px-5 py-3">
                    <div className="text-[13px] text-[#9A3412]">
                      <strong className="font-bold">Calibrate BuddyMatch AI:</strong> How
                      comfortable is this pairing?
                    </div>
                    <div className="flex items-center gap-1.5">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <button
                          key={star}
                          type="button"
                          onClick={() => {
                            onRateComfort(activeThread.id, star)
                            setShowRatingBar(false)
                          }}
                          className={`rounded-full border px-2.5 py-1 text-[12px] font-bold tabular-nums transition-colors ${
                            activeThread.comfortRated === star
                              ? 'border-[#E85D3F] bg-[#E85D3F] text-white'
                              : 'border-orange-200 bg-white text-[#C2410C] hover:bg-[#E85D3F] hover:text-white'
                          }`}
                        >
                          {star}/5
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Chat Feed */}
                <div className="flex-1 space-y-3 overflow-y-auto bg-[#FAF7F2] p-4 sm:p-5">
                  {activeThread.messages.map((msg) => {
                    if (msg.sender === 'system') {
                      return (
                        <div
                          key={msg.id}
                          className="mx-auto max-w-lg rounded-2xl border border-stone-200/80 bg-white px-3.5 py-2 text-center text-[12.5px] leading-snug text-[#57534E]"
                        >
                          <span className="font-bold text-[#E85D3F]">BuddyMatch AI · </span>
                          {msg.text}
                        </div>
                      )
                    }

                    const isMe = msg.sender === 'me'
                    const isTranslated = translatedIds.includes(msg.id)
                    const bodyText =
                      isTranslated && msg.translatedText ? msg.translatedText : msg.text

                    return (
                      <div
                        key={msg.id}
                        className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}
                      >
                        <div
                          className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-[14.5px] leading-[1.45] sm:max-w-[78%] ${
                            isMe
                              ? 'rounded-br-md bg-gradient-to-br from-[#E85D3F] to-[#D9462F] text-white shadow-xs'
                              : 'rounded-bl-md border border-stone-200/90 bg-white text-[#1C1917] shadow-2xs'
                          }`}
                        >
                          {msg.isIcebreaker && (
                            <div
                              className={`mb-1 inline-flex items-center gap-1 text-[11px] font-bold tracking-wide uppercase ${
                                isMe ? 'text-orange-100' : 'text-[#E85D3F]'
                              }`}
                            >
                              <Sparkles className="h-3 w-3" aria-hidden="true" />
                              Icebreaker
                            </div>
                          )}
                          <p>{bodyText}</p>

                          {msg.translatedText && (
                            <div className="mt-2 border-t border-stone-100 pt-1.5">
                              <button
                                type="button"
                                onClick={() => toggleTranslate(msg.id)}
                                className="inline-flex items-center gap-1.5 text-[12.5px] font-bold text-[#E85D3F] hover:underline"
                              >
                                <Languages className="h-3.5 w-3.5" aria-hidden="true" />
                                {isTranslated
                                  ? `Show original (${msg.sourceLang ?? 'Original'})`
                                  : `Translate to English (${msg.sourceLang ?? 'Auto'})`}
                              </button>
                            </div>
                          )}

                          {msg.proposal && (
                            <div className="mt-2.5 rounded-xl border border-stone-200 bg-[#FAF4EC] p-3.5 text-[#1C1917]">
                              <div className="text-[13.5px] font-bold">{msg.proposal.title}</div>
                              <div className="mt-0.5 text-[12.5px] text-[#57534E]">
                                {msg.proposal.dateLabel} · {msg.proposal.venue} (
                                {msg.proposal.modality})
                              </div>
                              <div className="mt-2.5 flex items-center justify-between gap-2">
                                <span className="text-[12.5px] font-bold tabular-nums text-[#0F766E]">
                                  {msg.proposal.votes}{' '}
                                  {msg.proposal.votes === 1 ? 'buddy in' : 'buddies in'}
                                </span>
                                <button
                                  type="button"
                                  aria-pressed={msg.proposal.userVoted}
                                  onClick={() => onTogglePollVote(activeThread.id, msg.id)}
                                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[12px] font-bold transition-colors ${
                                    msg.proposal.userVoted
                                      ? 'bg-[#0F766E] text-white'
                                      : 'border border-stone-300 bg-white text-[#1C1917] hover:border-[#0F766E]'
                                  }`}
                                >
                                  <ThumbsUp className="h-3 w-3" aria-hidden="true" />
                                  {msg.proposal.userVoted ? 'Counted In' : 'Count Me In'}
                                </button>
                              </div>
                            </div>
                          )}
                        </div>
                        <span className="mt-1 px-1 text-[11.5px] text-[#78716C]">
                          {msg.senderName} · {msg.timestamp}
                        </span>
                      </div>
                    )
                  })}
                </div>

                {/* Composer + Quick Icebreakers */}
                <div className="border-t border-stone-200/80 bg-white p-3.5 sm:p-4">
                  <div className="mb-2.5 flex flex-wrap items-center gap-1.5">
                    <span className="inline-flex items-center gap-1 text-[12px] font-bold text-[#E85D3F]">
                      <Sparkles className="h-3 w-3" aria-hidden="true" />
                      Icebreakers:
                    </span>
                    {QUICK_ICEBREAKERS.map((prompt, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setComposer(prompt.text)}
                        className="rounded-full border border-orange-200 bg-orange-50/75 px-3 py-1 text-[12px] font-semibold text-[#C2410C] transition-colors hover:bg-orange-100"
                        title={prompt.text}
                      >
                        {prompt.label}
                      </button>
                    ))}
                  </div>

                  <form onSubmit={handleSubmit} className="flex items-center gap-2.5">
                    <input
                      aria-label={`Message ${activeThread.title}`}
                      type="text"
                      value={composer}
                      onChange={(e) => setComposer(e.target.value)}
                      placeholder={`Message ${activeThread.title}...`}
                      className="flex-1 rounded-full border border-stone-200 bg-[#FAF7F2] px-4 py-2.5 text-[16px] text-[#1C1917] placeholder:text-[#A8A29E] focus:border-[#E85D3F] focus:bg-white focus:outline-none sm:text-[14.5px]"
                    />
                    <button
                      type="submit"
                      disabled={!composer.trim()}
                      className="bm-btn-primary inline-flex items-center gap-1.5 rounded-full px-4 py-2.5 text-[13.5px] font-bold text-white disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <Send className="h-3.5 w-3.5" aria-hidden="true" />
                      Send
                    </button>
                  </form>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: INCOMING PAIR REQUESTS ONLY (Discord Pending-Incoming View) */}
      {activeTab === 'incoming' && (
        <section key="tab-incoming" className="bm-animate-enter bm-panel rounded-3xl p-5 sm:p-6">
          <div className="flex items-center justify-between gap-2 border-b border-stone-100 pb-4">
            <div>
              <h2 className="inline-flex items-center gap-2 text-[16.5px] font-extrabold text-[#1C1917]">
                <Inbox className="h-4 w-4 text-[#E85D3F]" aria-hidden="true" />
                Incoming Pair Requests
              </h2>
              <p className="mt-0.5 text-[13px] text-[#78716C]">
                Accept a request to immediately open a direct message thread.
              </p>
            </div>
            <span className="shrink-0 whitespace-nowrap rounded-full bg-orange-50 px-3 py-1 text-[12px] font-bold tabular-nums text-[#C2410C]">
              {incomingPending.length} pending
            </span>
          </div>

          {incomingPending.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-2 py-12 text-center">
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-orange-50 text-[#E85D3F]">
                <Inbox className="h-6 w-6" aria-hidden="true" />
              </span>
              <p className="text-[15px] font-bold text-[#1C1917]">All caught up</p>
              <p className="max-w-sm text-[13.5px] text-[#78716C]">
                No pending incoming buddy requests right now. Check back after updating your free
                time or study circles.
              </p>
            </div>
          ) : (
            <div className="mt-4 grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
              {incomingPending.map((req) => (
                <div
                  key={req.id}
                  className="rounded-2xl border border-stone-200/85 bg-[#FAF4EC]/80 p-4 sm:p-5"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-orange-100 text-[13px] font-extrabold text-[#C2410C]">
                        {req.buddyInitials}
                      </span>
                      <div>
                        <div className="text-[15px] font-extrabold text-[#1C1917]">
                          {req.buddyName}
                        </div>
                        <div className="text-[12.5px] text-[#57534E]">{req.buddyMeta}</div>
                      </div>
                    </div>
                    <span className="shrink-0 text-[11.5px] font-medium text-[#78716C]">
                      {req.timestamp}
                    </span>
                  </div>

                  <p className="mt-3 rounded-xl border border-stone-200/80 bg-white p-3.5 text-[13.5px] leading-[1.45] text-[#292524]">
                    &ldquo;{req.icebreaker}&rdquo;
                  </p>

                  {req.proposedSlot && (
                    <p className="mt-2.5 text-[12.5px] font-semibold text-[#0F766E]">
                      Suggested slot: {formatSlotLabel(req.proposedSlot)}
                      {req.proposedVenue ? ` · ${req.proposedVenue}` : ''}
                    </p>
                  )}

                  <div className="mt-4 flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        onRespondIncoming(req.id, 'accepted')
                        setActiveTab('dm')
                      }}
                      className="bm-btn-primary inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-[13px] font-bold text-white"
                    >
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      Accept Pair
                    </button>
                    <button
                      type="button"
                      onClick={() => onRespondIncoming(req.id, 'declined')}
                      className="inline-flex items-center gap-1 rounded-full border border-stone-200 bg-white px-3.5 py-1.5 text-[13px] font-semibold text-[#57534E] transition-colors hover:border-red-300 hover:text-red-700"
                    >
                      <X className="h-3.5 w-3.5" aria-hidden="true" />
                      Decline
                    </button>
                    <button
                      type="button"
                      onClick={() => onCompareSchedule(req.buddyId)}
                      className="inline-flex items-center gap-1.5 rounded-full border border-stone-200 bg-white px-3.5 py-1.5 text-[13px] font-semibold text-[#44403C] transition-colors hover:border-orange-300 hover:text-[#C2410C]"
                    >
                      <CalendarClock className="h-3.5 w-3.5 text-[#E85D3F]" aria-hidden="true" />
                      Compare Free Time
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* TAB 3: SENT PAIR REQUESTS ONLY (Discord Pending-Outgoing View) */}
      {activeTab === 'sent' && (
        <section key="tab-sent" className="bm-animate-enter bm-panel rounded-3xl p-5 sm:p-6">
          <div className="flex items-center justify-between gap-2 border-b border-stone-100 pb-4">
            <div>
              <h2 className="inline-flex items-center gap-2 text-[16.5px] font-extrabold text-[#1C1917]">
                <Send className="h-4 w-4 text-[#EA580C]" aria-hidden="true" />
                Sent Pair Requests
              </h2>
              <p className="mt-0.5 text-[13px] text-[#78716C]">
                Outgoing buddy requests awaiting a reply — you can withdraw anytime.
              </p>
            </div>
            <span className="shrink-0 whitespace-nowrap rounded-full bg-orange-50 px-3 py-1 text-[12px] font-bold tabular-nums text-[#C2410C]">
              {sentRequests.length} sent
            </span>
          </div>

          {sentRequests.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-2 py-12 text-center">
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-orange-50 text-[#E85D3F]">
                <Users className="h-6 w-6" aria-hidden="true" />
              </span>
              <p className="text-[15px] font-bold text-[#1C1917]">No outgoing requests</p>
              <p className="max-w-sm text-[13.5px] text-[#78716C]">
                Use <strong className="font-bold text-[#1C1917]">Start with Icebreaker</strong> on
                any buddy card in Discover to send a low-pressure introduction.
              </p>
            </div>
          ) : (
            <div className="mt-4 grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
              {sentRequests.map((req) => (
                <div
                  key={req.id}
                  className="rounded-2xl border border-stone-200/85 bg-[#FAF4EC]/80 p-4 sm:p-5"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-teal-50 text-[13px] font-extrabold text-[#0F766E]">
                        {req.buddyInitials}
                      </span>
                      <div>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-[15px] font-extrabold text-[#1C1917]">
                            {req.buddyName}
                          </span>
                          {req.anonymousMode && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-stone-200/80 px-2 py-0.5 text-[11px] font-semibold text-[#44403C]">
                              <EyeOff className="h-3 w-3" aria-hidden="true" />
                              Anonymous Intro
                            </span>
                          )}
                        </div>
                        <div className="text-[12.5px] text-[#57534E]">{req.buddyMeta}</div>
                      </div>
                    </div>
                    <span className="rounded-full bg-orange-100/90 px-2.5 py-0.5 text-[11.5px] font-bold text-[#C2410C]">
                      Pending
                    </span>
                  </div>

                  <p className="mt-3 rounded-xl border border-stone-200/80 bg-white p-3.5 text-[13.5px] leading-[1.45] text-[#292524]">
                    Sent icebreaker: &ldquo;{req.icebreaker}&rdquo;
                  </p>

                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[12px] text-[#78716C]">Sent {req.timestamp}</span>
                    <button
                      type="button"
                      onClick={() => onWithdrawSent(req.id)}
                      className="inline-flex items-center gap-1.5 rounded-full border border-red-200 bg-red-50 px-3.5 py-1.5 text-[12.5px] font-bold text-red-700 transition-colors hover:bg-red-100"
                    >
                      <Undo2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Withdraw Request
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  )
}
