import { useState } from 'react'
import {
  CalendarClock,
  Check,
  EyeOff,
  Inbox,
  Languages,
  Send,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Star,
  ThumbsUp,
  Undo2,
  X,
} from 'lucide-react'
import { ChatThread, PairRequest } from '../types'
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
  blockedNames: string[]
}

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
  blockedNames,
}: MessagesSafetyViewProps) {
  const [composer, setComposer] = useState('')
  const [showRatingBar, setShowRatingBar] = useState(false)
  const [translatedIds, setTranslatedIds] = useState<string[]>([])

  const incomingPending = requests.filter(
    (r) => r.direction === 'incoming' && r.status === 'pending',
  )
  const sentRequests = requests.filter(
    (r) => r.direction === 'sent' && r.status === 'pending',
  )

  const activeThread = threads.find((t) => t.id === activeThreadId) ?? threads[0]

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

  return (
    <div className="bm-animate-enter space-y-6">
      <div className="max-w-3xl">
        <h1 className="text-[24px] font-extrabold tracking-[-0.02em] text-[#1C1917] lg:text-[28px]">
          Messages, Pair Requests &amp; Safety
        </h1>
        <p className="mt-1 text-[14px] leading-relaxed text-[#57534E]">
          Review incoming and sent buddy requests, break the ice with quick prompts, translate
          international peer chats, vote on meetups, rate comfort, or manage safety.
        </p>
      </div>

      {/* Separated Incoming vs Sent Pair Requests */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
        <section className="bm-panel rounded-3xl p-5">
          <div className="flex items-center justify-between gap-2 border-b border-stone-100 pb-3.5">
            <h2 className="inline-flex items-center gap-2 text-[15.5px] font-bold text-[#1C1917]">
              <Inbox className="h-4 w-4 text-[#E85D3F]" aria-hidden="true" />
              Incoming Pair Requests
            </h2>
            <span className="shrink-0 whitespace-nowrap rounded-full bg-orange-50 px-2.5 py-0.5 text-[12px] font-bold tabular-nums text-[#C2410C]">
              {incomingPending.length} pending
            </span>
          </div>

          {incomingPending.length === 0 ? (
            <p className="py-6 text-center text-[13.5px] text-[#78716C]">
              No pending incoming requests right now.
            </p>
          ) : (
            <div className="mt-3.5 space-y-3">
              {incomingPending.map((req) => (
                <div
                  key={req.id}
                  className="rounded-2xl border border-stone-200/80 bg-[#FAF4EC]/75 p-4"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-[15px] font-bold text-[#1C1917]">{req.buddyName}</div>
                      <div className="text-[12.5px] text-[#57534E]">{req.buddyMeta}</div>
                    </div>
                    <span className="shrink-0 text-[11.5px] text-[#78716C]">{req.timestamp}</span>
                  </div>
                  <p className="mt-2.5 rounded-xl border border-stone-200/75 bg-white p-3 text-[13.5px] leading-[1.45] text-[#292524]">
                    &ldquo;{req.icebreaker}&rdquo;
                  </p>
                  {req.proposedSlot && (
                    <p className="mt-2 text-[12.5px] font-semibold text-[#0F766E]">
                      Suggested slot: {formatSlotLabel(req.proposedSlot)}
                      {req.proposedVenue ? ` · ${req.proposedVenue}` : ''}
                    </p>
                  )}
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onRespondIncoming(req.id, 'accepted')}
                      className="bm-btn-primary inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[13px] font-bold text-white"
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

        <section className="bm-panel rounded-3xl p-5">
          <div className="flex items-center justify-between gap-2 border-b border-stone-100 pb-3.5">
            <h2 className="inline-flex items-center gap-2 text-[15.5px] font-bold text-[#1C1917]">
              <Send className="h-4 w-4 text-[#EA580C]" aria-hidden="true" />
              Sent Pair Requests (Awaiting Reply)
            </h2>
            <span className="shrink-0 whitespace-nowrap rounded-full bg-orange-50 px-2.5 py-0.5 text-[12px] font-bold tabular-nums text-[#C2410C]">
              {sentRequests.length} sent
            </span>
          </div>

          {sentRequests.length === 0 ? (
            <p className="py-6 text-center text-[13.5px] text-[#78716C]">
              No pending outgoing requests. Use{' '}
              <strong className="font-bold text-[#1C1917]">Start with Icebreaker</strong> on any
              buddy in Discover.
            </p>
          ) : (
            <div className="mt-3.5 space-y-3">
              {sentRequests.map((req) => (
                <div
                  key={req.id}
                  className="rounded-2xl border border-stone-200/80 bg-[#FAF4EC]/75 p-4"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-[15px] font-bold text-[#1C1917]">
                          {req.buddyName}
                        </span>
                        {req.anonymousMode && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-stone-200/80 px-2 py-0.5 text-[11.5px] font-semibold text-[#44403C]">
                            <EyeOff className="h-3 w-3" aria-hidden="true" />
                            Anonymous Intro
                          </span>
                        )}
                      </div>
                      <div className="text-[12.5px] text-[#57534E]">{req.buddyMeta}</div>
                    </div>
                    <span className="rounded-full bg-orange-50 px-2.5 py-0.5 text-[11.5px] font-bold text-[#C2410C]">
                      Pending
                    </span>
                  </div>
                  <p className="mt-2.5 rounded-xl border border-stone-200/75 bg-white p-3 text-[13.5px] leading-[1.45] text-[#292524]">
                    Sent icebreaker: &ldquo;{req.icebreaker}&rdquo;
                  </p>
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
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
      </div>

      {/* Main DM & Circle Chat Workspace (Modern Crisp Messaging Scale) */}
      <div className="bm-panel grid grid-cols-1 overflow-hidden rounded-3xl lg:grid-cols-12">
        {/* Thread Inbox Sidebar */}
        <aside className="border-b border-stone-200/80 bg-[#FAF4EC]/85 lg:col-span-4 lg:border-r lg:border-b-0">
          <div className="border-b border-stone-200/80 px-4 py-3.5 text-[13.5px] font-bold text-[#44403C]">
            Active Buddy &amp; Circle Chats ({threads.length})
          </div>
          <div className="divide-y divide-stone-200/60">
            {threads.length === 0 ? (
              <p className="p-6 text-center text-[13.5px] text-[#78716C]">
                No active chats. Accept a request or join a Study Circle to start chatting.
              </p>
            ) : (
              threads.map((thread) => {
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
                        : 'hover:bg-white/60'
                    }`}
                  >
                    <div
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl text-[13px] font-bold shadow-xs"
                      style={{ backgroundColor: thread.avatarBg, color: thread.avatarFg }}
                    >
                      {thread.initials}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate text-[14.5px] font-bold text-[#1C1917]">
                          {thread.title}
                        </span>
                        {thread.unread > 0 && (
                          <span className="rounded-full bg-[#E85D3F] px-1.5 py-0.5 text-[11px] font-bold tabular-nums text-white">
                            {thread.unread}
                          </span>
                        )}
                      </div>
                      <p className="truncate text-[12px] font-medium text-[#78716C]">
                        {thread.subtitle}
                      </p>
                      {lastMsg && (
                        <p className="mt-1 truncate text-[13px] text-[#57534E]">{lastMsg.text}</p>
                      )}
                    </div>
                  </button>
                )
              })
            )}
          </div>

          {blockedNames.length > 0 && (
            <div className="border-t border-stone-200/80 p-3.5 text-[12.5px] text-[#78716C]">
              Blocked or unpaired: {blockedNames.join(', ')}
            </div>
          )}
        </aside>

        {/* Active Chat Pane */}
        <div className="flex min-h-[500px] flex-col bg-white lg:col-span-8">
          {!activeThread ? (
            <div className="flex flex-1 items-center justify-center p-8 text-[14px] text-[#78716C]">
              Select a buddy or circle chat to start messaging.
            </div>
          ) : (
            <>
              {/* Chat Header */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-200/80 px-5 py-3.5">
                <div className="flex items-center gap-3">
                  <div
                    className="flex h-10 w-10 items-center justify-center rounded-2xl text-[13px] font-bold"
                    style={{
                      backgroundColor: activeThread.avatarBg,
                      color: activeThread.avatarFg,
                    }}
                  >
                    {activeThread.initials}
                  </div>
                  <div>
                    <div className="flex items-center gap-1.5">
                      <h3 className="text-[15.5px] font-bold text-[#1C1917]">
                        {activeThread.title}
                      </h3>
                      {activeThread.verified && (
                        <ShieldCheck className="h-4 w-4 text-[#0F766E]" aria-hidden="true" />
                      )}
                    </div>
                    <p className="text-[12.5px] text-[#78716C]">{activeThread.subtitle}</p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    aria-expanded={showRatingBar}
                    onClick={() => setShowRatingBar((v) => !v)}
                    className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[12.5px] font-bold transition-colors ${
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
                    className="inline-flex items-center gap-1.5 rounded-full border border-red-200 bg-red-50 px-3 py-1.5 text-[12.5px] font-bold text-red-700 transition-colors hover:bg-red-100"
                  >
                    <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
                    Safety / Report
                  </button>
                </div>
              </div>

              {showRatingBar && (
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-orange-200 bg-orange-50/80 px-5 py-3">
                  <div className="text-[13px] text-[#9A3412]">
                    <strong className="font-bold">Calibrate BuddyMatch AI:</strong> How comfortable
                    is this pairing?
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
                        className={`rounded-full border px-2.5 py-1 text-[12.5px] font-bold tabular-nums transition-colors ${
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

              {/* Message Feed (14.5px crisp body, tight 1.45 leading, 11.5px timestamps) */}
              <div className="flex-1 space-y-3 overflow-y-auto bg-[#FAF7F2] p-5">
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
                        className={`max-w-[82%] rounded-2xl px-4 py-2.5 text-[14.5px] leading-[1.45] ${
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
                                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[12.5px] font-bold transition-colors ${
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
    </div>
  )
}
