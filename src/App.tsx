import { useEffect, useMemo, useRef, useState } from 'react'
import {
  Activity,
  ArrowUp,
  Bell,
  CalendarClock,
  CheckCircle2,
  ChevronDown,
  Compass,
  Info,
  LogOut,
  MessageSquare,
  PanelLeftClose,
  PanelLeftOpen,
  RotateCcw,
  Search,
  ShieldCheck,
  Sparkles,
  UserCheck,
  Users,
  X,
} from 'lucide-react'
import {
  ActivitySuggestion,
  AIWeights,
  AppNotification,
  BuddyCandidate,
  ChatThread,
  Modality,
  PairRequest,
  ScheduleSubTab,
  SlotId,
  StudyCircle,
  TabId,
  TelemetryEntry,
  ToastItem,
  UserProfile,
} from './types'
import {
  DEFAULT_WEIGHTS,
  INITIAL_ACTIVITIES,
  INITIAL_BUDDIES,
  INITIAL_NOTIFICATIONS,
  INITIAL_PAIR_REQUESTS,
  INITIAL_STUDY_CIRCLES,
  INITIAL_THREADS,
  INITIAL_USER_PROFILE,
} from './data/mockData'
import { computeBuddyCompatibility, formatSlotLabel } from './engine/matching'
import { DiscoverView } from './components/DiscoverView'
import { StudyGroupsView } from './components/StudyGroupsView'
import { ScheduleProfileView } from './components/ScheduleProfileView'
import { ActivitiesView } from './components/ActivitiesView'
import { MessagesSafetyView } from './components/MessagesSafetyView'
import {
  CompareBuddiesModal,
  CreateCircleModal,
  PairUpModal,
  ProposeSessionModal,
  SafetyModal,
} from './components/Modals'
import { InlineSearchBox } from './components/InlineSearchBox'
import { NotificationsPopover } from './components/NotificationsPopover'
import { SiswamailModal } from './components/SiswamailModal'
import { TelemetryBar } from './components/TelemetryBar'

function BuddyMatchMark() {
  return (
    <svg
      width="36"
      height="36"
      viewBox="0 0 36 36"
      fill="none"
      aria-hidden="true"
      className="shrink-0"
    >
      <defs>
        <linearGradient id="bm-logo-grad" x1="0" y1="0" x2="36" y2="36" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#E85D3F" />
          <stop offset="100%" stopColor="#E11D48" />
        </linearGradient>
      </defs>
      <rect width="36" height="36" rx="11" fill="url(#bm-logo-grad)" />
      <circle cx="14.5" cy="18" r="5.5" stroke="#FFFFFF" strokeWidth="2.3" />
      <circle cx="21.5" cy="18" r="5.5" stroke="#FDE68A" strokeWidth="2.3" />
    </svg>
  )
}

function UserAvatarBadge({
  user,
  sizeClass = 'h-9 w-9 text-[13px]',
  roundedClass = 'rounded-xl',
}: {
  user: UserProfile
  sizeClass?: string
  roundedClass?: string
}) {
  if (user.avatarUrl) {
    return (
      <img
        src={user.avatarUrl}
        alt={user.name}
        className={`${sizeClass} ${roundedClass} shrink-0 object-cover ring-2 ring-white shadow-xs`}
      />
    )
  }
  return (
    <span
      className={`${sizeClass} ${roundedClass} flex shrink-0 items-center justify-center font-bold text-white shadow-xs`}
      style={{
        background: user.avatarColor || 'linear-gradient(135deg, #E85D3F 0%, #E11D48 100%)',
      }}
    >
      {user.initials}
    </span>
  )
}

export default function App() {
  const [activeTab, setActiveTab] = useState<TabId>('discover')
  const [resetEpoch, setResetEpoch] = useState(0)
  const [scheduleSubTab, setScheduleSubTab] = useState<ScheduleSubTab>('overlap')
  const [user, setUser] = useState<UserProfile>(INITIAL_USER_PROFILE)
  const [buddies, setBuddies] = useState<BuddyCandidate[]>(INITIAL_BUDDIES)
  const [weights, setWeights] = useState<AIWeights>(DEFAULT_WEIGHTS)
  const [isRecalculating, setIsRecalculating] = useState(false)
  const [circles, setCircles] = useState<StudyCircle[]>(INITIAL_STUDY_CIRCLES)
  const [requests, setRequests] = useState<PairRequest[]>(INITIAL_PAIR_REQUESTS)
  const [threads, setThreads] = useState<ChatThread[]>(INITIAL_THREADS)
  const [notifications, setNotifications] = useState<AppNotification[]>(INITIAL_NOTIFICATIONS)
  const [notifOpen, setNotifOpen] = useState(false)
  const [activeThreadId, setActiveThreadId] = useState<string>('')
  const [savedBuddyIds, setSavedBuddyIds] = useState<string[]>([])
  const [compareIds, setCompareIds] = useState<string[]>([])
  const [selectedScheduleBuddyId, setSelectedScheduleBuddyId] = useState<string>('')
  const [discoverHobbyDeepLink, setDiscoverHobbyDeepLink] = useState<string | null>(null)
  const [blockedIds, setBlockedIds] = useState<string[]>([])
  const [blockedNames, setBlockedNames] = useState<string[]>([])
  const [aiFeedbackBoost, setAiFeedbackBoost] = useState<Record<string, number>>({})
  const [activeToast, setActiveToast] = useState<ToastItem | null>(null)
  const [isLoggedIn, setIsLoggedIn] = useState(false)
  const [profileMenuOpen, setProfileMenuOpen] = useState(false)
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [sidebarWidth, setSidebarWidth] = useState(264)
  const [isResizingSidebar, setIsResizingSidebar] = useState(false)
  const [hoveredNavId, setHoveredNavId] = useState<TabId | null>(null)
  const [navPill, setNavPill] = useState<{ top: number; height: number; ready: boolean }>({
    top: 0,
    height: 42,
    ready: false,
  })
  const [isScrolled, setIsScrolled] = useState(false)
  const [showBackToTop, setShowBackToTop] = useState(false)

  // Modals & Overlays
  const [pairModalBuddy, setPairModalBuddy] = useState<BuddyCandidate | null>(null)
  const [showCompareModal, setShowCompareModal] = useState(false)
  const [showCreateCircle, setShowCreateCircle] = useState(false)
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false)
  const [authModalMode, setAuthModalMode] = useState<'login' | 'signup' | null>(null)
  const [proposeDraft, setProposeDraft] = useState<{
    title: string
    dateLabel: string
    venue: string
    modality: Modality
    defaultThreadId?: string
  } | null>(null)
  const [safetyThread, setSafetyThread] = useState<ChatThread | null>(null)

  // Optional Usability Testing Telemetry Recorder
  const [utMode, setUtMode] = useState(false)
  const [utPath, setUtPath] = useState<string[]>(['Discover'])
  const [utLogs, setUtLogs] = useState<TelemetryEntry[]>([])

  const notifRef = useRef<HTMLDivElement>(null)
  const mobileNotifRef = useRef<HTMLDivElement>(null)
  const profileMenuRef = useRef<HTMLDivElement>(null)
  const desktopSearchRef = useRef<HTMLInputElement>(null)
  const navItemRefs = useRef<Record<string, HTMLButtonElement | null>>({})
  const progressBarRef = useRef<HTMLDivElement>(null)
  const toastTimerRef = useRef<number | null>(null)

  const recordStep = (label: string) => {
    setUtPath((prev) => [...prev.slice(-19), label])
  }

  // Hover-Gliding Magnetic Sidebar Tab Pill Position
  useEffect(() => {
    const targetId = hoveredNavId ?? activeTab
    const el = navItemRefs.current[targetId]
    if (!el) return
    setNavPill({
      top: el.offsetTop,
      height: el.offsetHeight,
      ready: true,
    })
  }, [hoveredNavId, activeTab, sidebarCollapsed, sidebarWidth])

  useEffect(() => {
    if (!isResizingSidebar) return
    const onMouseMove = (e: MouseEvent) => {
      const clamped = Math.min(340, Math.max(216, e.clientX))
      setSidebarWidth(clamped)
    }
    const onMouseUp = () => {
      setIsResizingSidebar(false)
    }
    document.body.style.userSelect = 'none'
    document.body.style.cursor = 'col-resize'
    window.addEventListener('mousemove', onMouseMove)
    window.addEventListener('mouseup', onMouseUp)
    return () => {
      document.body.style.userSelect = ''
      document.body.style.cursor = ''
      window.removeEventListener('mousemove', onMouseMove)
      window.removeEventListener('mouseup', onMouseUp)
    }
  }, [isResizingSidebar])

  useEffect(() => {
    let ticking = false
    const updateScroll = () => {
      const y = window.scrollY
      setIsScrolled((prev) => {
        const next = y > 24
        return prev === next ? prev : next
      })
      setShowBackToTop((prev) => {
        const next = y > 360
        return prev === next ? prev : next
      })
      if (progressBarRef.current) {
        const docHeight = document.documentElement.scrollHeight - window.innerHeight
        const ratio = docHeight > 0 ? Math.min(1, Math.max(0, y / docHeight)) : 0
        progressBarRef.current.style.transform = `scaleX(${ratio})`
      }
      ticking = false
    }
    const onScroll = () => {
      if (!ticking) {
        ticking = true
        window.requestAnimationFrame(updateScroll)
      }
    }
    updateScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        if (desktopSearchRef.current) {
          desktopSearchRef.current.focus()
        } else {
          setMobileSearchOpen((prev) => !prev)
        }
        recordStep('InlineSearch(Cmd+K)')
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  useEffect(() => {
    if (!notifOpen && !profileMenuOpen) return
    const onClick = (e: MouseEvent) => {
      const inDesktopNotif = notifRef.current?.contains(e.target as Node)
      const inMobileNotif = mobileNotifRef.current?.contains(e.target as Node)
      if (notifOpen && !inDesktopNotif && !inMobileNotif) {
        setNotifOpen(false)
      }
      if (
        profileMenuOpen &&
        profileMenuRef.current &&
        !profileMenuRef.current.contains(e.target as Node)
      ) {
        setProfileMenuOpen(false)
      }
    }
    document.addEventListener('mousedown', onClick)
    return () => document.removeEventListener('mousedown', onClick)
  }, [notifOpen, profileMenuOpen])

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current)
    }
  }, [])

  const pushToast = (message: string, tone: ToastItem['tone'] = 'success') => {
    const id = `t-${Date.now()}`
    setActiveToast({ id, message, tone })
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current)
    toastTimerRef.current = window.setTimeout(() => {
      setActiveToast(null)
    }, 2400)
  }

  const triggerRecalculatingFeedback = () => {
    setIsRecalculating(true)
    window.setTimeout(() => setIsRecalculating(false), 320)
  }

  const handleNavigateTab = (tab: TabId, via = 'Sidebar') => {
    setActiveTab(tab)
    setNotifOpen(false)
    setProfileMenuOpen(false)
    window.scrollTo({ top: 0, behavior: 'smooth' })
    recordStep(`${via}:${tab}`)
  }

  const visibleBuddies = useMemo(
    () => buddies.filter((b) => !blockedIds.includes(b.id)),
    [buddies, blockedIds],
  )

  const scoredBuddies = useMemo(() => {
    return visibleBuddies
      .map((buddy) => ({
        buddy,
        score: computeBuddyCompatibility(
          user,
          buddy,
          weights,
          aiFeedbackBoost[buddy.id] ?? 0,
        ),
      }))
      .sort((a, b) => b.score.overall - a.score.overall)
  }, [visibleBuddies, user, weights, aiFeedbackBoost])

  const sentBuddyIds = useMemo(
    () =>
      requests
        .filter((r) => r.direction === 'sent' && r.status === 'pending')
        .map((r) => r.buddyId),
    [requests],
  )

  const pairedBuddyIds = useMemo(
    () => threads.filter((t) => t.kind === 'buddy').map((t) => t.targetId),
    [threads],
  )

  const incomingCount = requests.filter(
    (r) => r.direction === 'incoming' && r.status === 'pending',
  ).length
  const unreadMessages =
    threads.reduce((acc, t) => acc + t.unread, 0) + incomingCount
  const unreadNotifs = notifications.filter((n) => !n.read).length

  const profileCompleteness = useMemo(() => {
    let score = 0
    if (user.name.trim().length >= 2 && user.program && user.year && user.occ) score += 25
    else if (user.name.trim().length >= 2 || user.occ || user.program) score += 10
    if (user.hobbies.length >= 2) score += 15
    if (user.courses.length >= 1) score += 10
    if (user.comfortStyle && user.modality && user.residence) score += 20
    else if (user.comfortStyle || user.modality || user.residence) score += 10
    if (user.availability.length >= 2) score += 15
    if (user.bio.trim().length >= 15) score += 15
    return Math.min(100, score)
  }, [user])

  const handleResetDemo = () => {
    setUser(INITIAL_USER_PROFILE)
    setBuddies(INITIAL_BUDDIES)
    setWeights(DEFAULT_WEIGHTS)
    setCircles(INITIAL_STUDY_CIRCLES)
    setRequests(INITIAL_PAIR_REQUESTS)
    setThreads(INITIAL_THREADS)
    setNotifications(INITIAL_NOTIFICATIONS)
    setActiveThreadId('')
    setSavedBuddyIds([])
    setSelectedScheduleBuddyId('')
    setCompareIds([])
    setBlockedIds([])
    setBlockedNames([])
    setAiFeedbackBoost({})
    setDiscoverHobbyDeepLink(null)
    setActiveTab('discover')
    setIsLoggedIn(false)
    setProfileMenuOpen(false)
    setResetEpoch((e) => e + 1)
    setUtPath(['Discover'])
    pushToast('Reset to clean fresh state for next student', 'info')
  }

  const handleChangeWeights = (next: AIWeights, withFeedback = false) => {
    setWeights(next)
    recordStep('AIWeights:Update')
    if (withFeedback) triggerRecalculatingFeedback()
  }

  const handleToggleSave = (buddyId: string) => {
    setSavedBuddyIds((prev) => {
      const exists = prev.includes(buddyId)
      pushToast(exists ? 'Removed from saved buddies' : 'Saved buddy to shortlist', 'info')
      return exists ? prev.filter((id) => id !== buddyId) : [...prev, buddyId]
    })
  }

  const handleToggleCompare = (buddyId: string) => {
    setCompareIds((prev) => {
      if (prev.includes(buddyId)) return prev.filter((id) => id !== buddyId)
      if (prev.length >= 2) {
        pushToast('Comparing 2 buddies at a time — replaced first selection', 'info')
        return [prev[1], buddyId]
      }
      return [...prev, buddyId]
    })
  }

  const handleSendPairRequest = (
    buddy: BuddyCandidate,
    payload: {
      purpose: string
      icebreaker: string
      proposedSlot?: SlotId
      proposedVenue: string
      anonymousMode: boolean
    },
  ) => {
    const newReq: PairRequest = {
      id: `req-${Date.now()}`,
      direction: 'sent',
      buddyId: buddy.id,
      buddyName: buddy.name,
      buddyInitials: buddy.initials,
      buddyMeta: `${buddy.year} ${buddy.program} · ${buddy.occ} · ${buddy.country}`,
      purpose: payload.purpose,
      icebreaker: payload.icebreaker,
      proposedSlot: payload.proposedSlot,
      proposedVenue: payload.proposedVenue,
      anonymousMode: payload.anonymousMode,
      timestamp: 'Just now',
      status: 'pending',
    }
    setRequests((prev) => [newReq, ...prev])
    setNotifications((prev) => [
      {
        id: `n-${Date.now()}`,
        title: `Pair request sent to ${buddy.name}`,
        detail: `${payload.purpose} · Track or withdraw anytime under Messages`,
        timestamp: 'Just now',
        read: false,
        targetTab: 'messages',
      },
      ...prev,
    ])
    setPairModalBuddy(null)
    recordStep(`PairRequestSent:${buddy.name}`)
    pushToast(`Icebreaker sent to ${buddy.name}. Track or withdraw it under Messages`)
  }

  const handleRespondIncoming = (requestId: string, action: 'accepted' | 'declined') => {
    const req = requests.find((r) => r.id === requestId)
    if (!req) return

    setRequests((prev) =>
      prev.map((r) => (r.id === requestId ? { ...r, status: action } : r)),
    )

    if (action === 'accepted') {
      const buddy = buddies.find((b) => b.id === req.buddyId)
      const existing = threads.find((t) => t.kind === 'buddy' && t.targetId === req.buddyId)
      if (!existing) {
        const newThread: ChatThread = {
          id: `th-${req.buddyId}`,
          kind: 'buddy',
          targetId: req.buddyId,
          title: req.buddyName,
          subtitle: req.buddyMeta,
          initials: req.buddyInitials,
          avatarBg: buddy?.avatarBg ?? '#EAEAF7',
          avatarFg: buddy?.avatarFg ?? '#35347A',
          verified: true,
          unread: 0,
          messages: [
            {
              id: `sys-${Date.now()}`,
              sender: 'system',
              senderName: 'BuddyMatch AI',
              text: `Paired with ${req.buddyName} for ${req.purpose}.`,
              timestamp: 'Just now',
            },
            {
              id: `ice-${Date.now() + 1}`,
              sender: 'peer',
              senderName: req.buddyName,
              text: req.icebreaker,
              timestamp: req.timestamp,
              isIcebreaker: true,
            },
          ],
        }
        setThreads((prev) => [newThread, ...prev])
        setActiveThreadId(newThread.id)
      }
      recordStep(`AcceptedPair:${req.buddyName}`)
      pushToast(`Paired with ${req.buddyName}. Chat thread is now active`)
    } else {
      pushToast(`Declined pair request from ${req.buddyName}`, 'info')
    }
  }

  const handleWithdrawSent = (requestId: string) => {
    const req = requests.find((r) => r.id === requestId)
    setRequests((prev) =>
      prev.map((r) => (r.id === requestId ? { ...r, status: 'withdrawn' } : r)),
    )
    if (req) {
      recordStep(`WithdrewRequest:${req.buddyName}`)
      pushToast(`Withdrew pair request to ${req.buddyName}`, 'info')
    }
  }

  const handleToggleJoinCircle = (circleId: string) => {
    const target = circles.find((c) => c.id === circleId)
    if (!target) return

    const displayName = user.name.trim() || 'You'
    const displayInitials = user.initials && user.initials !== '?' ? user.initials : 'ME'
    const joining = !target.joined
    setCircles((prev) =>
      prev.map((c) => {
        if (c.id !== circleId) return c
        if (joining) {
          return {
            ...c,
            joined: true,
            attendance: 'going',
            members: [
              ...c.members,
              {
                name: displayName,
                initials: displayInitials,
                role: 'Member',
                avatarBg: '#DBEAFE',
                avatarFg: '#9A3412',
              },
            ],
          }
        }
        return {
          ...c,
          joined: false,
          attendance: 'none',
          members: c.members.filter((m) => m.name !== displayName),
        }
      }),
    )

    if (joining) {
      const exists = threads.find((t) => t.kind === 'circle' && t.targetId === circleId)
      if (!exists) {
        const circleThread: ChatThread = {
          id: `th-${circleId}`,
          kind: 'circle',
          targetId: circleId,
          title: target.name,
          subtitle: `${target.members.length + 1}/${target.maxMembers} members · ${target.course.split(' ')[0]} · ${target.occ}`,
          initials: target.course.slice(0, 2),
          avatarBg: '#DBEAFE',
          avatarFg: '#9A3412',
          unread: 0,
          messages: [
            {
              id: `sys-${Date.now()}`,
              sender: 'system',
              senderName: 'BuddyMatch AI',
              text: `${displayName} joined ${target.name}. Next session: ${target.nextSession} (${target.venue}).`,
              timestamp: 'Just now',
            },
          ],
        }
        setThreads((prev) => [circleThread, ...prev])
        setActiveThreadId(circleThread.id)
      }
      recordStep(`JoinedCircle:${target.name}`)
      pushToast(`Joined "${target.name}" — group chat is ready in Messages`)
    } else {
      pushToast(`Left "${target.name}"`, 'info')
    }
  }

  const handleSetAttendance = (circleId: string, status: 'going' | 'maybe') => {
    setCircles((prev) =>
      prev.map((c) => (c.id === circleId ? { ...c, attendance: status } : c)),
    )
    recordStep(`CircleAttendance:${status}`)
    pushToast(`Next session attendance updated to ${status === 'going' ? 'Going' : 'Maybe'}`)
  }

  const handleCreateCircle = (newCircle: StudyCircle) => {
    setCircles((prev) => [newCircle, ...prev])
    const circleThread: ChatThread = {
      id: `th-${newCircle.id}`,
      kind: 'circle',
      targetId: newCircle.id,
      title: newCircle.name,
      subtitle: `1/${newCircle.maxMembers} members · ${newCircle.course.split(' ')[0]} · ${newCircle.occ}`,
      initials: newCircle.course.slice(0, 2),
      avatarBg: '#DBEAFE',
      avatarFg: '#9A3412',
      unread: 0,
      messages: [
        {
          id: `sys-${Date.now()}`,
          sender: 'system',
          senderName: 'BuddyMatch AI',
          text: `Study Circle created by ${user.name}. BuddyMatch AI will recommend this circle to compatible ${newCircle.occ} peers.`,
          timestamp: 'Just now',
        },
      ],
    }
    setThreads((prev) => [circleThread, ...prev])
    setShowCreateCircle(false)
    recordStep(`CreatedCircle:${newCircle.name}`)
    pushToast(`Created "${newCircle.name}" — circle chat is ready in Messages`)
  }

  const handleToggleUserSlot = (slot: SlotId) => {
    const exists = user.availability.includes(slot)
    const nextSlots = exists
      ? user.availability.filter((s) => s !== slot)
      : [...user.availability, slot]
    setUser((prev) => ({ ...prev, availability: nextSlots }))
    recordStep(`ToggleSlot:${slot}`)
    pushToast(`Free time updated · ${nextSlots.length} weekly slots active`, 'info')
  }

  const handleSaveProfile = (updated: UserProfile) => {
    setUser(updated)
    triggerRecalculatingFeedback()
    recordStep('ProfileSaved')
    pushToast('Buddy Profile saved and match rankings recalculated')
  }

  const handleSendMessage = (threadId: string, text: string, isIcebreaker = false) => {
    setThreads((prev) =>
      prev.map((t) =>
        t.id === threadId
          ? {
              ...t,
              unread: 0,
              messages: [
                ...t.messages,
                {
                  id: `msg-${Date.now()}`,
                  sender: 'me',
                  senderName: user.name,
                  text,
                  timestamp: 'Just now',
                  isIcebreaker,
                },
              ],
            }
          : t,
      ),
    )
    recordStep('SentChatMessage')
  }

  const handleConfirmProposal = (payload: {
    threadId: string
    title: string
    dateLabel: string
    venue: string
    modality: Modality
    note: string
  }) => {
    setThreads((prev) =>
      prev.map((t) =>
        t.id === payload.threadId
          ? {
              ...t,
              messages: [
                ...t.messages,
                {
                  id: `prop-${Date.now()}`,
                  sender: 'me',
                  senderName: user.name,
                  text: payload.note || `Proposed: ${payload.title}`,
                  timestamp: 'Just now',
                  proposal: {
                    title: payload.title,
                    dateLabel: payload.dateLabel,
                    venue: payload.venue,
                    modality: payload.modality,
                    votes: 1,
                    userVoted: true,
                  },
                },
              ],
            }
          : t,
      ),
    )
    setProposeDraft(null)
    setActiveThreadId(payload.threadId)
    setActiveTab('messages')
    recordStep(`ProposedSession:${payload.title}`)
    pushToast(`Session proposal "${payload.title}" sent to chat`)
  }

  const handleTogglePollVote = (threadId: string, messageId: string) => {
    setThreads((prev) =>
      prev.map((t) => {
        if (t.id !== threadId) return t
        return {
          ...t,
          messages: t.messages.map((m) => {
            if (m.id !== messageId || !m.proposal) return m
            const voted = !m.proposal.userVoted
            return {
              ...m,
              proposal: {
                ...m.proposal,
                userVoted: voted,
                votes: voted ? m.proposal.votes + 1 : Math.max(0, m.proposal.votes - 1),
              },
            }
          }),
        }
      }),
    )
  }

  const handleRateComfort = (threadId: string, rating: number) => {
    const target = threads.find((t) => t.id === threadId)
    setThreads((prev) =>
      prev.map((t) => (t.id === threadId ? { ...t, comfortRated: rating } : t)),
    )
    if (target?.kind === 'buddy') {
      setAiFeedbackBoost((prev) => ({
        ...prev,
        [target.targetId]: rating >= 4 ? 3 : rating <= 2 ? -5 : 0,
      }))
    }
    recordStep(`RatedComfort:${rating}/5`)
    pushToast(`Rated ${rating}/5 — AI calibration updated for future matches`)
  }

  const handleSafetyAction = (action: 'unpair' | 'block_report', reason: string) => {
    if (!safetyThread) return
    const targetName = safetyThread.title
    const targetId = safetyThread.targetId
    setThreads((prev) => {
      const remaining = prev.filter((t) => t.id !== safetyThread.id)
      if (activeThreadId === safetyThread.id) {
        setActiveThreadId(remaining[0]?.id ?? '')
      }
      return remaining
    })
    if (safetyThread.kind === 'buddy') {
      setBlockedIds((prev) => [...prev, targetId])
      setBlockedNames((prev) => [...prev, targetName])
    }
    setSafetyThread(null)
    recordStep(`Safety:${action}`)
    pushToast(
      action === 'unpair'
        ? `Quietly unpaired from ${targetName} (${reason})`
        : `Blocked ${targetName} and logged safety report (${reason})`,
      'warning',
    )
  }

  const handleOpenNotification = (notif: AppNotification) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === notif.id ? { ...n, read: true } : n)),
    )
    if (notif.targetThreadId) setActiveThreadId(notif.targetThreadId)
    handleNavigateTab(notif.targetTab, 'Notification')
  }

  const navItems: {
    id: TabId
    label: string
    shortLabel: string
    icon: typeof Sparkles
    badge?: number
  }[] = [
    { id: 'discover', label: 'Discover', shortLabel: 'Discover', icon: Sparkles },
    { id: 'study_groups', label: 'Study Circles', shortLabel: 'Circles', icon: Users },
    { id: 'schedule', label: 'Schedule & Profile', shortLabel: 'Schedule', icon: CalendarClock },
    { id: 'activities', label: 'Buddy Outings', shortLabel: 'Outings', icon: Compass },
    { id: 'messages', label: 'Messages', shortLabel: 'Chat', icon: MessageSquare, badge: unreadMessages },
  ]

  const effectiveSidebarWidth = sidebarCollapsed ? 78 : sidebarWidth

  const comparedItems = scoredBuddies.filter(({ buddy }) => compareIds.includes(buddy.id))
  const pairModalBreakdown = pairModalBuddy
    ? computeBuddyCompatibility(
        user,
        pairModalBuddy,
        weights,
        aiFeedbackBoost[pairModalBuddy.id] ?? 0,
      )
    : null

  return (
    <div
      style={{ '--bm-sidebar-w': `${effectiveSidebarWidth}px` } as React.CSSProperties}
      className="relative min-h-screen text-[#1C1917]"
    >
      {/* Zero-Lag GPU-Composited Art-Directed Warm Architectural Campus Backdrop */}
      <div aria-hidden="true" className="bm-stage-bg overflow-hidden">
        <svg
          className="h-full w-full opacity-90"
          viewBox="0 0 1440 900"
          preserveAspectRatio="xMidYMid slice"
          fill="none"
        >
          {/* Architectural Campus Contour Curves & Geometric Framing */}
          <g stroke="#B45309" strokeOpacity="0.11" strokeWidth="1.2">
            <path d="M-80 210 C 260 90, 520 340, 920 180 C 1180 75, 1340 160, 1540 90" />
            <path d="M-60 280 C 310 160, 560 400, 960 240 C 1220 135, 1370 220, 1540 150" />
            <path d="M-40 350 C 360 230, 600 460, 1000 300 C 1260 195, 1400 280, 1540 210" />
          </g>
          <g stroke="#0F766E" strokeOpacity="0.1" strokeWidth="1.1">
            <path d="M-60 760 C 280 650, 580 860, 980 710 C 1230 615, 1380 710, 1540 640" />
            <path d="M-40 825 C 320 715, 620 915, 1020 770 C 1270 675, 1410 765, 1540 700" />
          </g>
          {/* Subtle Sunlit Arch Medallions */}
          <circle cx="1260" cy="140" r="240" stroke="#E85D3F" strokeOpacity="0.12" strokeWidth="1.2" />
          <circle
            cx="1260"
            cy="140"
            r="175"
            stroke="#E85D3F"
            strokeOpacity="0.09"
            strokeWidth="1"
            strokeDasharray="6 8"
          />
          <circle cx="220" cy="790" r="210" stroke="#0F766E" strokeOpacity="0.1" strokeWidth="1.2" />
          {/* Subtle Dot Coordinate Grid Accent */}
          <g fill="#78350F" fillOpacity="0.12">
            {[180, 360, 540, 720, 900, 1080, 1260].map((cx) =>
              [160, 360, 560, 760].map((cy) => (
                <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r="1.4" />
              )),
            )}
          </g>
        </svg>
      </div>

      {/* Keyboard Skip Link */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-xl focus:bg-[#E85D3F] focus:px-4 focus:py-2.5 focus:text-[15px] focus:font-bold focus:text-white"
      >
        Skip to main content
      </a>

      {/* DESKTOP ADJUSTABLE & COLLAPSIBLE LEFT SIDEBAR (Warm Studio Editorial) */}
      <aside
        aria-label="Primary sidebar navigation"
        style={{ width: `${effectiveSidebarWidth}px` }}
        className={`fixed inset-y-0 left-0 z-30 hidden flex-col justify-between border-r border-stone-200/90 bg-gradient-to-b from-[#FFF8F1] via-[#FCF8F3] to-[#FAF4EC] py-5 shadow-[10px_0_32px_-24px_rgba(92,45,18,0.18)] lg:flex ${
          sidebarCollapsed ? 'px-3' : 'px-4'
        } ${isResizingSidebar ? '' : 'transition-[width,padding] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]'}`}
      >
        <div className="space-y-6">
          {/* Brand Logo + Collapse Toggle */}
          <div
            className={`flex items-center ${
              sidebarCollapsed ? 'flex-col gap-3' : 'justify-between gap-2'
            }`}
          >
            <button
              type="button"
              onClick={() => handleNavigateTab('discover', 'Brand')}
              title="BuddyMatch — UM FSKTM"
              className="flex min-w-0 items-center gap-2.5 text-left"
            >
              <BuddyMatchMark />
              {!sidebarCollapsed && (
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="truncate text-[18px] font-extrabold tracking-tight text-[#1C1917]">
                      BuddyMatch
                    </span>
                    <span className="shrink-0 whitespace-nowrap rounded-md bg-orange-100/90 px-1.5 py-0.5 text-[10px] font-bold tracking-wide text-[#C2410C]">
                      FSKTM
                    </span>
                  </div>
                  <p className="truncate text-[11.5px] font-medium text-[#78716C]">
                    UM Student Pairing
                  </p>
                </div>
              )}
            </button>

            <button
              type="button"
              onClick={() => setSidebarCollapsed((c) => !c)}
              aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              title={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar (compact rail)'}
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-stone-200/90 bg-white text-[#78716C] shadow-2xs transition-colors hover:border-orange-300 hover:text-[#E85D3F]"
            >
              {sidebarCollapsed ? (
                <PanelLeftOpen className="h-4 w-4" aria-hidden="true" />
              ) : (
                <PanelLeftClose className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>

          <div className="space-y-2">
            {!sidebarCollapsed && (
              <div className="px-3 text-[10.5px] font-extrabold tracking-widest text-[#A8A29E] uppercase">
                Campus Workspace
              </div>
            )}

            {/* Hover-Gliding Magnetic Sidebar Navigation */}
            <nav
              aria-label="Main navigation"
              onMouseLeave={() => setHoveredNavId(null)}
              className="relative space-y-1.5"
            >
              {/* Gliding Magnetic Pill Highlight — follows mouse hover, snaps back to active until click */}
              {navPill.ready && (
                <div
                  aria-hidden="true"
                  style={{
                    transform: `translateY(${navPill.top}px)`,
                    height: `${navPill.height}px`,
                  }}
                  className={`bm-glide-pill pointer-events-none absolute right-0 left-0 z-0 rounded-2xl ${
                    hoveredNavId && hoveredNavId !== activeTab
                      ? 'bg-white/90 shadow-[0_6px_16px_-10px_rgba(232,93,63,0.28),inset_0_0_0_1px_rgba(232,93,63,0.24)]'
                      : 'bg-white shadow-[0_8px_20px_-12px_rgba(232,93,63,0.34),inset_0_0_0_1px_rgba(232,93,63,0.32)]'
                  }`}
                >
                  {!sidebarCollapsed && (
                    <span className="absolute top-2.5 bottom-2.5 left-0 w-[3.5px] rounded-r-full bg-gradient-to-b from-[#E85D3F] to-[#E11D48]" />
                  )}
                </div>
              )}

              {navItems.map((item) => {
                const Icon = item.icon
                const active = activeTab === item.id
                const isHighlighted = (hoveredNavId ?? activeTab) === item.id
                return (
                  <button
                    key={item.id}
                    ref={(node) => {
                      navItemRefs.current[item.id] = node
                    }}
                    type="button"
                    aria-current={active ? 'page' : undefined}
                    title={sidebarCollapsed ? item.label : undefined}
                    onMouseEnter={() => setHoveredNavId(item.id)}
                    onFocus={() => setHoveredNavId(item.id)}
                    onBlur={() => setHoveredNavId(null)}
                    onClick={() => {
                      setHoveredNavId(null)
                      handleNavigateTab(item.id, 'Sidebar')
                    }}
                    className={`group relative z-10 flex w-full items-center rounded-2xl transition-colors duration-200 ${
                      sidebarCollapsed
                        ? 'justify-center px-2 py-2.5'
                        : 'justify-between gap-3 px-3 py-2.5'
                    } text-[13.5px] ${
                      active
                        ? 'font-extrabold text-[#1C1917]'
                        : isHighlighted
                          ? 'font-bold text-[#9A3412]'
                          : 'font-semibold text-[#57534E]'
                    }`}
                  >
                    <span className="flex min-w-0 items-center gap-2.5">
                      <span
                        className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-xl transition-all duration-200 ${
                          active
                            ? 'bg-gradient-to-br from-[#E85D3F] to-[#E11D48] text-white shadow-xs'
                            : isHighlighted
                              ? 'bg-orange-100 text-[#E85D3F]'
                              : 'bg-stone-200/55 text-[#78716C]'
                        }`}
                      >
                        <Icon className="h-[15px] w-[15px]" aria-hidden="true" />
                      </span>
                      {!sidebarCollapsed && <span className="truncate">{item.label}</span>}
                    </span>
                    {item.badge !== undefined && item.badge > 0 && (
                      <span
                        className={`${
                          sidebarCollapsed
                            ? 'absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-[#E11D48]'
                            : 'shrink-0 rounded-full bg-gradient-to-r from-[#E85D3F] to-[#E11D48] px-2 py-0.5 text-[11px] font-bold tabular-nums text-white'
                        }`}
                      >
                        {sidebarCollapsed ? '' : item.badge}
                      </span>
                    )}
                  </button>
                )
              })}
            </nav>
          </div>
        </div>

        {/* Sidebar Bottom: Profile Readiness + Verified Student Card */}
        <div className="space-y-3 border-t border-stone-200/75 pt-4">
          {!sidebarCollapsed && (
            <div className="rounded-2xl border border-orange-100/90 bg-white/80 p-3.5 shadow-xs">
              <div className="flex items-center justify-between text-[13px]">
                <span className="font-semibold text-[#44403C]">Profile readiness</span>
                <span className="font-bold tabular-nums text-[#E85D3F]">
                  {profileCompleteness}%
                </span>
              </div>
              <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-orange-100">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#E85D3F] to-[#F59E0B] transition-[width] duration-300"
                  style={{ width: `${profileCompleteness}%` }}
                />
              </div>
              <p className="mt-2 truncate text-[12px] text-[#78716C]">
                {user.hobbies.length} hobbies · {user.availability.length} free slots
              </p>
            </div>
          )}

          <button
            type="button"
            title={sidebarCollapsed ? (user.name ? `${user.name} (${user.occ || 'FSKTM'})` : 'Set up your Buddy Profile') : undefined}
            onClick={() => {
              setScheduleSubTab('profile')
              handleNavigateTab('schedule', 'SidebarProfile')
            }}
            className={`flex w-full items-center rounded-2xl border border-stone-200/80 bg-white/88 text-left transition-all hover:border-orange-300 hover:bg-white ${
              sidebarCollapsed ? 'justify-center p-2' : 'gap-2.5 p-2.5'
            }`}
          >
            <UserAvatarBadge user={user} sizeClass="h-9 w-9 text-[13px]" roundedClass="rounded-xl" />
            {!sidebarCollapsed && (
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1">
                  <span className="truncate text-[13.5px] font-bold text-[#1C1917]">
                    {user.name.trim() || 'Set up your profile'}
                  </span>
                  {user.verified && (
                    <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[#0F766E]" aria-hidden="true" />
                  )}
                </div>
                <span className="block truncate text-[12px] text-[#78716C]">
                  {user.occ || user.year
                    ? [user.occ, user.year].filter(Boolean).join(' · ')
                    : 'Choose hobbies, OCC & slots'}
                </span>
              </div>
            )}
          </button>
        </div>

        {/* Drag-to-Resize Handle on Right Edge (Desktop) */}
        {!sidebarCollapsed && (
          <div
            role="separator"
            aria-orientation="vertical"
            aria-label="Drag to resize sidebar width (double-click to reset)"
            title="Drag to adjust sidebar width (double-click to reset)"
            onMouseDown={(e) => {
              e.preventDefault()
              setIsResizingSidebar(true)
            }}
            onDoubleClick={() => setSidebarWidth(264)}
            className={`group absolute top-0 right-0 bottom-0 w-2 cursor-col-resize transition-colors ${
              isResizingSidebar ? 'bg-[#E85D3F]/30' : 'hover:bg-[#E85D3F]/20'
            }`}
          >
            <span
              aria-hidden="true"
              className={`absolute top-1/2 left-1/2 h-10 w-1 -translate-x-1/2 -translate-y-1/2 rounded-full transition-opacity ${
                isResizingSidebar
                  ? 'bg-[#E85D3F] opacity-100'
                  : 'bg-stone-300 opacity-0 group-hover:opacity-100'
              }`}
            />
          </div>
        )}
      </aside>

      {/* PORTRAIT PHONE & TABLET TOP BAR (< lg) */}
      <header className="sticky top-0 z-30 border-b border-stone-200/80 bg-[#FFFDF9]/95 px-4 py-3 shadow-[0_6px_22px_-16px_rgba(92,45,18,0.16)] backdrop-blur-xs lg:hidden">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => handleNavigateTab('discover', 'MobileBrand')}
            className="flex items-center gap-2.5"
          >
            <BuddyMatchMark />
            <div className="text-left leading-tight">
              <div className="flex items-center gap-1.5">
                <span className="text-[17px] font-extrabold tracking-tight text-[#1C1917]">
                  BuddyMatch
                </span>
                <span className="rounded bg-orange-100 px-1.5 py-0.5 text-[10px] font-bold text-[#C2410C]">
                  FSKTM
                </span>
              </div>
              <span className="text-[11px] font-medium text-[#78716C]">UM Buddy Pairing</span>
            </div>
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setMobileSearchOpen((v) => !v)
                setNotifOpen(false)
              }}
              aria-label="Toggle search"
              aria-expanded={mobileSearchOpen}
              className={`flex h-9 w-9 items-center justify-center rounded-full border shadow-2xs transition-colors ${
                mobileSearchOpen
                  ? 'border-[#E85D3F] bg-orange-50 text-[#E85D3F]'
                  : 'border-stone-200/90 bg-white text-[#57534E]'
              }`}
            >
              {mobileSearchOpen ? (
                <X className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Search className="h-4 w-4" aria-hidden="true" />
              )}
            </button>

            <div ref={mobileNotifRef} className="relative">
              <button
                type="button"
                aria-label={`Notifications (${unreadNotifs} unread)`}
                aria-expanded={notifOpen}
                onClick={() => {
                  setNotifOpen((v) => !v)
                  setMobileSearchOpen(false)
                }}
                className="relative flex h-9 w-9 items-center justify-center rounded-full border border-stone-200/90 bg-white text-[#57534E] shadow-2xs"
              >
                <Bell className="h-4 w-4" aria-hidden="true" />
                {unreadNotifs > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-[#E11D48] text-[10px] font-bold text-white">
                    {unreadNotifs}
                  </span>
                )}
              </button>

              {notifOpen && (
                <NotificationsPopover
                  notifications={notifications}
                  onMarkAllRead={() =>
                    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })))
                  }
                  onSelectNotification={handleOpenNotification}
                  onViewAllMessages={() => {
                    setNotifOpen(false)
                    handleNavigateTab('messages', 'NotifFooter')
                  }}
                />
              )}
            </div>

            {isLoggedIn ? (
              <button
                type="button"
                aria-label="Open student profile"
                onClick={() => {
                  setScheduleSubTab('profile')
                  handleNavigateTab('schedule', 'MobileProfile')
                }}
                className="rounded-full"
              >
                <UserAvatarBadge user={user} sizeClass="h-9 w-9 text-[12px]" roundedClass="rounded-full" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setAuthModalMode('login')}
                className="bm-btn-primary rounded-full px-3.5 py-1.5 text-[12.5px] font-bold text-white"
              >
                Log in
              </button>
            )}
          </div>
        </div>

        {/* Inline Expandable Search Bar on Portrait Phone */}
        {mobileSearchOpen && (
          <div className="bm-animate-enter mt-3">
            <InlineSearchBox
              buddies={visibleBuddies}
              circles={circles}
              activities={INITIAL_ACTIVITIES}
              onNavigateTab={(t) => {
                setMobileSearchOpen(false)
                handleNavigateTab(t, 'InlineSearch')
              }}
              onOpenPairBuddy={(b) => {
                setMobileSearchOpen(false)
                setPairModalBuddy(b)
                recordStep(`InlineSearchPair:${b.name}`)
              }}
              onJumpSchedule={(buddyId) => {
                setMobileSearchOpen(false)
                setSelectedScheduleBuddyId(buddyId)
                setScheduleSubTab('overlap')
                handleNavigateTab('schedule', 'InlineSearchSlot')
              }}
              onProposeActivity={(act) => {
                setMobileSearchOpen(false)
                setProposeDraft({
                  title: act.title,
                  dateLabel: `${act.dateLabel} · ${act.timeLabel}`,
                  venue: act.venue,
                  modality: act.modality,
                  defaultThreadId: threads[0]?.id,
                })
              }}
            />
          </div>
        )}
      </header>

      {/* PORTRAIT PHONE FLOATING FROSTED BOTTOM TAB BAR (< lg) */}
      <nav
        aria-label="Mobile bottom navigation"
        className="fixed inset-x-3 bottom-3 z-40 rounded-2xl border border-white/95 bg-[#FFFBF7]/92 p-1.5 shadow-[0_18px_38px_-14px_rgba(92,45,18,0.28),0_0_0_1px_rgba(120,53,15,0.08)] backdrop-blur-xl lg:hidden"
      >
        <div className="grid grid-cols-5 gap-1">
          {navItems.map((item) => {
            const Icon = item.icon
            const active = activeTab === item.id
            return (
              <button
                key={item.id}
                type="button"
                aria-current={active ? 'page' : undefined}
                onClick={() => handleNavigateTab(item.id, 'MobileTabBar')}
                className={`relative flex flex-col items-center justify-center gap-0.5 rounded-xl py-2 text-[11px] font-semibold transition-all ${
                  active
                    ? 'bg-gradient-to-br from-[#E85D3F] to-[#E11D48] font-bold text-white shadow-[0_6px_14px_-4px_rgba(232,93,63,0.55)]'
                    : 'text-[#78716C] active:bg-orange-50'
                }`}
              >
                <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
                <span className="truncate">{item.shortLabel}</span>
                {item.badge !== undefined && item.badge > 0 && (
                  <span
                    className={`absolute top-1 right-2 flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[10px] font-bold ${
                      active ? 'bg-white text-[#E85D3F]' : 'bg-[#E11D48] text-white'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            )
          })}
        </div>
      </nav>

      {/* MAIN CONTENT SHELL (Dynamically adjusts to resizable/collapsible sidebar) */}
      <div
        className={`relative z-10 flex min-h-screen flex-col lg:pl-[var(--bm-sidebar-w)] ${
          isResizingSidebar ? '' : 'transition-[padding] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]'
        }`}
      >
        {/* Top Utility Bar — Scroll-Reactive Frosted Floating Header */}
        <div
          className={`sticky top-0 z-20 hidden transition-all duration-300 lg:block ${
            isScrolled ? 'px-5 pt-2.5 xl:px-7' : ''
          }`}
        >
          <div
            className={`relative mx-auto max-w-[1480px] overflow-visible transition-all duration-250 ${
              isScrolled
                ? 'rounded-2xl border border-stone-200/90 bg-[#FFFDF9]/96 px-5 py-2.5 shadow-[0_12px_30px_-16px_rgba(92,45,18,0.18)] backdrop-blur-xs'
                : 'border-b border-stone-300/45 bg-[#EFE7DC]/88 px-8 py-3 backdrop-blur-xs xl:px-10'
            }`}
          >
            {/* Zero-React-Rerender Scroll Progress Hairline */}
            <div
              aria-hidden="true"
              className={`pointer-events-none absolute right-4 bottom-0 left-4 h-[2px] overflow-hidden rounded-full bg-orange-100 transition-opacity duration-200 ${
                isScrolled ? 'opacity-100' : 'opacity-0'
              }`}
            >
              <div
                ref={progressBarRef}
                className="h-full w-full origin-left rounded-full bg-gradient-to-r from-[#E85D3F] to-[#E11D48]"
                style={{ transform: 'scaleX(0)' }}
              />
            </div>

            <div className="flex items-center justify-between gap-4">
              {/* Inline Live Type-Ahead Search Bar (Click for recommendations, type to filter!) */}
              <InlineSearchBox
                inputRef={desktopSearchRef}
                buddies={visibleBuddies}
                circles={circles}
                activities={INITIAL_ACTIVITIES}
                onNavigateTab={(t) => handleNavigateTab(t, 'InlineSearch')}
                onOpenPairBuddy={(b) => {
                  setPairModalBuddy(b)
                  recordStep(`InlineSearchPair:${b.name}`)
                }}
                onJumpSchedule={(buddyId) => {
                  setSelectedScheduleBuddyId(buddyId)
                  setScheduleSubTab('overlap')
                  handleNavigateTab('schedule', 'InlineSearchSlot')
                }}
                onProposeActivity={(act) => {
                  setProposeDraft({
                    title: act.title,
                    dateLabel: `${act.dateLabel} · ${act.timeLabel}`,
                    venue: act.venue,
                    modality: act.modality,
                    defaultThreadId: threads[0]?.id,
                  })
                }}
              />

              {/* Balanced Right Cluster: Reset | [Bell + Profile neatly paired side-by-side] */}
              <div className="flex shrink-0 items-center gap-3">
                <button
                  type="button"
                  onClick={handleResetDemo}
                  title="Reset prototype state for next usability test participant"
                  className="inline-flex h-9 items-center gap-1.5 rounded-full border border-stone-200/90 bg-white px-3 text-[12.5px] font-semibold text-[#57534E] shadow-2xs transition-colors hover:border-stone-400 hover:text-[#1C1917]"
                >
                  <RotateCcw className="h-3.5 w-3.5 text-[#78716C]" aria-hidden="true" />
                  Reset Demo
                </button>

                <span className="h-5 w-px bg-stone-300/75" aria-hidden="true" />

                <div className="flex items-center gap-2.5">
                  {/* Notifications Bell — Right Next to Profile */}
                  <div ref={notifRef} className="relative">
                    <button
                      type="button"
                      aria-label={`Notifications (${unreadNotifs} unread)`}
                      aria-expanded={notifOpen}
                      onClick={() => {
                        setNotifOpen((v) => !v)
                        setProfileMenuOpen(false)
                      }}
                      className={`relative flex h-9 w-9 items-center justify-center rounded-full border bg-white shadow-2xs transition-colors ${
                        notifOpen
                          ? 'border-[#E85D3F] bg-orange-50 text-[#E85D3F]'
                          : 'border-stone-200/90 text-[#57534E] hover:border-orange-300 hover:text-[#E85D3F]'
                      }`}
                    >
                      <Bell className="h-[17px] w-[17px]" aria-hidden="true" />
                      {unreadNotifs > 0 && (
                        <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-[#E11D48] text-[10px] font-bold text-white">
                          {unreadNotifs}
                        </span>
                      )}
                    </button>

                    {notifOpen && (
                      <NotificationsPopover
                        notifications={notifications}
                        onMarkAllRead={() =>
                          setNotifications((prev) => prev.map((n) => ({ ...n, read: true })))
                        }
                        onSelectNotification={handleOpenNotification}
                        onViewAllMessages={() => {
                          setNotifOpen(false)
                          handleNavigateTab('messages', 'NotifFooter')
                        }}
                      />
                    )}
                  </div>

                  {isLoggedIn ? (
                    <div ref={profileMenuRef} className="relative">
                      <button
                        type="button"
                        aria-expanded={profileMenuOpen}
                        aria-label="Open student profile menu"
                        onClick={() => {
                          setProfileMenuOpen((v) => !v)
                          setNotifOpen(false)
                        }}
                        className="inline-flex h-9 items-center gap-2 rounded-full border border-stone-200/90 bg-white pr-3 pl-1.5 text-[13px] font-bold text-[#1C1917] shadow-2xs transition-all hover:border-orange-300"
                      >
                        <UserAvatarBadge user={user} sizeClass="h-6 w-6 text-[11px]" roundedClass="rounded-full" />
                        <span className="whitespace-nowrap">{user.name.trim() || 'Student'}</span>
                        <ChevronDown className="h-3.5 w-3.5 text-[#78716C]" aria-hidden="true" />
                      </button>

                      {profileMenuOpen && (
                        <div className="bm-animate-enter absolute right-0 mt-2.5 w-64 overflow-hidden rounded-2xl border border-stone-200 bg-white p-1.5 shadow-2xl">
                          <div className="border-b border-stone-100 px-3.5 py-2.5">
                            <div className="flex items-center gap-1.5 text-[13.5px] font-bold text-[#1C1917]">
                              <span>{user.name.trim() || 'New Student'}</span>
                              {user.verified && (
                                <ShieldCheck className="h-3.5 w-3.5 text-[#0F766E]" aria-hidden="true" />
                              )}
                            </div>
                            <p className="truncate text-[12px] text-[#78716C]">
                              {user.email || 'Unverified student'}
                            </p>
                            <p className="mt-0.5 text-[11.5px] font-medium text-[#E85D3F]">
                              {[user.year, user.program, user.occ].filter(Boolean).join(' · ') ||
                                'Complete your Buddy Profile'}
                            </p>
                          </div>

                          <div className="py-1">
                            <button
                              type="button"
                              onClick={() => {
                                setProfileMenuOpen(false)
                                setScheduleSubTab('profile')
                                handleNavigateTab('schedule', 'ProfileDropdown')
                              }}
                              className="flex w-full items-center gap-2.5 rounded-xl px-3.5 py-2 text-[13px] font-semibold text-[#44403C] hover:bg-orange-50/70 hover:text-[#1C1917]"
                            >
                              <UserCheck className="h-4 w-4 text-[#E85D3F]" aria-hidden="true" />
                              Edit Buddy Profile
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setProfileMenuOpen(false)
                                setAuthModalMode('login')
                              }}
                              className="flex w-full items-center gap-2.5 rounded-xl px-3.5 py-2 text-[13px] font-semibold text-[#44403C] hover:bg-orange-50/70 hover:text-[#1C1917]"
                            >
                              <ShieldCheck className="h-4 w-4 text-[#0F766E]" aria-hidden="true" />
                              Siswamail Verification
                            </button>
                          </div>

                          <div className="border-t border-stone-100 pt-1">
                            <button
                              type="button"
                              onClick={() => {
                                setProfileMenuOpen(false)
                                setIsLoggedIn(false)
                                pushToast('Logged out — sign in anytime from top right', 'info')
                              }}
                              className="flex w-full items-center gap-2.5 rounded-xl px-3.5 py-2 text-[13px] font-semibold text-red-600 hover:bg-red-50"
                            >
                              <LogOut className="h-4 w-4" aria-hidden="true" />
                              Log out
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setAuthModalMode('login')
                          recordStep('OpenLogin')
                        }}
                        className="h-9 rounded-full px-3.5 text-[13.5px] font-semibold whitespace-nowrap text-[#44403C] transition-colors hover:bg-orange-50 hover:text-[#1C1917]"
                      >
                        Log in
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setAuthModalMode('signup')
                          recordStep('OpenSignUp')
                        }}
                        className="bm-btn-primary h-9 rounded-full px-4 text-[13.5px] font-bold whitespace-nowrap text-white"
                      >
                        Sign up
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Main Content */}
        <main
          id="main-content"
          className="mx-auto w-full max-w-[1480px] flex-1 px-4 py-8 sm:px-6 lg:px-8 lg:py-10 xl:px-10"
        >
          {activeTab === 'discover' && (
            <DiscoverView
              key={resetEpoch}
              user={user}
              scoredBuddies={scoredBuddies}
              circles={circles}
              weights={weights}
              isRecalculating={isRecalculating}
              onChangeWeights={handleChangeWeights}
              savedBuddyIds={savedBuddyIds}
              onToggleSave={handleToggleSave}
              sentBuddyIds={sentBuddyIds}
              pairedBuddyIds={pairedBuddyIds}
              compareIds={compareIds}
              onToggleCompare={handleToggleCompare}
              onOpenCompareModal={() => {
                setShowCompareModal(true)
                recordStep('OpenCompareModal')
              }}
              onOpenPairModal={(b) => {
                setPairModalBuddy(b)
                recordStep(`OpenPairModal:${b.name}`)
              }}
              onJumpToSchedule={(buddyId) => {
                setSelectedScheduleBuddyId(buddyId)
                setScheduleSubTab('overlap')
                handleNavigateTab('schedule', 'CardFreeTime')
              }}
              onNavigateTab={(t) => handleNavigateTab(t, 'DashboardShortcut')}
              onOpenProfileSetup={() => {
                setScheduleSubTab('profile')
                handleNavigateTab('schedule', 'HeroProfileSetup')
              }}
              onToggleJoinCircle={handleToggleJoinCircle}
              onSetAttendance={handleSetAttendance}
              initialHobbyFilter={discoverHobbyDeepLink}
              onClearInitialHobby={() => setDiscoverHobbyDeepLink(null)}
              unreadMessages={unreadMessages}
            />
          )}

          {activeTab === 'study_groups' && (
            <StudyGroupsView
              user={user}
              circles={circles}
              onToggleJoinCircle={handleToggleJoinCircle}
              onSetAttendance={handleSetAttendance}
              onOpenCreateCircle={() => {
                setShowCreateCircle(true)
                recordStep('OpenCreateCircle')
              }}
              onCheckSlotFit={(hostBuddyId) => {
                setSelectedScheduleBuddyId(hostBuddyId)
                setScheduleSubTab('overlap')
                handleNavigateTab('schedule', 'CircleSlotFit')
              }}
              onOpenCircleChat={(circleId) => {
                const found = threads.find((t) => t.kind === 'circle' && t.targetId === circleId)
                if (found) setActiveThreadId(found.id)
                handleNavigateTab('messages', 'CircleChatLink')
              }}
            />
          )}

          {activeTab === 'schedule' && (
            <ScheduleProfileView
              subTab={scheduleSubTab}
              onChangeSubTab={(sub) => {
                setScheduleSubTab(sub)
                recordStep(`ScheduleSubTab:${sub}`)
              }}
              user={user}
              buddies={visibleBuddies}
              selectedBuddyId={selectedScheduleBuddyId}
              onSelectBuddyId={setSelectedScheduleBuddyId}
              onToggleUserSlot={handleToggleUserSlot}
              onProposeFromSlot={(buddy, slot) => {
                const existingThread = threads.find(
                  (t) => t.kind === 'buddy' && t.targetId === buddy.id,
                )
                recordStep(`ClickMutualSlot:${slot}`)
                setProposeDraft({
                  title: `Buddy Study / Catch-up with ${buddy.name.split(' ')[0]}`,
                  dateLabel: formatSlotLabel(slot),
                  venue:
                    buddy.modality === 'Online'
                      ? 'Discord / MS Teams'
                      : 'FSKTM Block A Study Lounge',
                  modality: buddy.modality,
                  defaultThreadId: existingThread?.id ?? threads[0]?.id,
                })
              }}
              onSaveProfile={handleSaveProfile}
              onOpenSiswamailModal={() => {
                setAuthModalMode('login')
                recordStep('OpenSiswamailCheck')
              }}
            />
          )}

          {activeTab === 'activities' && (
            <ActivitiesView
              activities={INITIAL_ACTIVITIES}
              userHobbies={user.hobbies}
              onProposeActivity={(act: ActivitySuggestion) => {
                recordStep(`ProposeOuting:${act.title}`)
                setProposeDraft({
                  title: act.title,
                  dateLabel: `${act.dateLabel} · ${act.timeLabel}`,
                  venue: act.venue,
                  modality: act.modality,
                  defaultThreadId: threads[0]?.id,
                })
              }}
              onFindBuddyForHobby={(hobby) => {
                setDiscoverHobbyDeepLink(hobby)
                handleNavigateTab('discover', `ActivityHobby:${hobby}`)
                pushToast(`Filtered Discover to buddies who enjoy ${hobby}`, 'info')
              }}
            />
          )}

          {activeTab === 'messages' && (
            <MessagesSafetyView
              requests={requests}
              threads={threads}
              activeThreadId={activeThreadId}
              onSelectThread={(id) => {
                setActiveThreadId(id)
                setThreads((prev) => prev.map((t) => (t.id === id ? { ...t, unread: 0 } : t)))
              }}
              onRespondIncoming={handleRespondIncoming}
              onWithdrawSent={handleWithdrawSent}
              onCompareSchedule={(buddyId) => {
                setSelectedScheduleBuddyId(buddyId)
                setScheduleSubTab('overlap')
                handleNavigateTab('schedule', 'RequestCompareSlot')
              }}
              onSendMessage={handleSendMessage}
              onTogglePollVote={handleTogglePollVote}
              onRateComfort={handleRateComfort}
              onOpenSafetyModal={(thread) => {
                setSafetyThread(thread)
                recordStep('OpenSafetyModal')
              }}
              onNavigateTab={(t) => handleNavigateTab(t, 'MessagesEmptyCTA')}
              blockedNames={blockedNames}
            />
          )}
        </main>

        {/* Quiet Campus Footer */}
        <footer className="border-t border-white/80 bg-white/65 pb-24 backdrop-blur-md lg:pb-5">
          <div className="mx-auto flex max-w-[1480px] flex-wrap items-center justify-between gap-4 px-4 py-5 text-[13px] text-[#78716C] sm:px-6 lg:px-8 xl:px-10">
            <span>
              BuddyMatch · WIA2010 HCI Group O2G4 · Universiti Malaya FSKTM (Supported by PEKOM)
            </span>
            <div className="flex flex-wrap items-center gap-5">
              <button
                type="button"
                onClick={() => setAuthModalMode('login')}
                className="inline-flex items-center gap-1.5 font-semibold text-[#44403C] hover:text-[#E85D3F]"
              >
                <ShieldCheck className="h-4 w-4 text-[#0F766E]" aria-hidden="true" />
                Siswamail Verification Demo
              </button>
              <button
                type="button"
                onClick={() => setUtMode((v) => !v)}
                className={`inline-flex items-center gap-1.5 font-semibold transition-colors ${
                  utMode ? 'text-[#E85D3F]' : 'text-[#44403C] hover:text-[#E85D3F]'
                }`}
              >
                <Activity className="h-4 w-4 text-[#E85D3F]" aria-hidden="true" />
                {utMode ? 'Hide Usability Test Recorder' : 'Usability Test Mode'}
              </button>
            </div>
          </div>
        </footer>
      </div>

      {/* Modals */}
      {authModalMode && (
        <SiswamailModal
          initialMode={authModalMode}
          currentName={user.name}
          currentEmail={user.email}
          currentOcc={user.occ}
          currentYear={user.year}
          onClose={() => setAuthModalMode(null)}
          onAuthenticated={({ mode, email, name, occ, year }) => {
            setUser((prev) => {
              const nextName = name || prev.name
              const initials = nextName
                .split(/\s+/)
                .filter(Boolean)
                .slice(0, 2)
                .map((part) => part[0]?.toUpperCase() ?? '')
                .join('')
              return {
                ...prev,
                name: nextName,
                initials: initials || prev.initials,
                email,
                occ: occ ?? prev.occ,
                year: year ?? prev.year,
                verified: true,
              }
            })
            setIsLoggedIn(true)
            setAuthModalMode(null)
            recordStep(mode === 'signup' ? 'SiswamailSignUp' : 'SiswamailLogin')
            pushToast(
              mode === 'signup'
                ? `Welcome to BuddyMatch, ${name || user.name}`
                : `Signed in as ${email}`,
            )
          }}
        />
      )}

      {pairModalBuddy && pairModalBreakdown && (
        <PairUpModal
          user={user}
          buddy={pairModalBuddy}
          breakdown={pairModalBreakdown}
          onClose={() => setPairModalBuddy(null)}
          onConfirm={(payload) => handleSendPairRequest(pairModalBuddy, payload)}
        />
      )}

      {showCompareModal && comparedItems.length === 2 && (
        <CompareBuddiesModal
          items={comparedItems}
          onClose={() => setShowCompareModal(false)}
          onChoosePair={(buddy) => {
            setShowCompareModal(false)
            setPairModalBuddy(buddy)
          }}
        />
      )}

      {showCreateCircle && (
        <CreateCircleModal
          user={user}
          onClose={() => setShowCreateCircle(false)}
          onCreate={handleCreateCircle}
        />
      )}

      {proposeDraft && (
        <ProposeSessionModal
          threads={threads}
          initialTitle={proposeDraft.title}
          initialDateLabel={proposeDraft.dateLabel}
          initialVenue={proposeDraft.venue}
          initialModality={proposeDraft.modality}
          defaultThreadId={proposeDraft.defaultThreadId}
          onClose={() => setProposeDraft(null)}
          onConfirm={handleConfirmProposal}
        />
      )}

      {safetyThread && (
        <SafetyModal
          thread={safetyThread}
          onClose={() => setSafetyThread(null)}
          onSubmitAction={handleSafetyAction}
        />
      )}

      {utMode && (
        <TelemetryBar
          currentPath={utPath}
          logs={utLogs}
          onRecordEntry={(entry) => {
            setUtLogs((prev) => [...prev, entry])
            pushToast(`Logged ${entry.participantId} (${entry.durationSec}s, ${entry.errors} errors)`)
          }}
          onClearCurrentPath={() => setUtPath([activeTab])}
          onClose={() => setUtMode(false)}
        />
      )}

      {/* Floating Back-to-Top Button (sits above mobile tab bar on portrait phones) */}
      <button
        type="button"
        aria-label="Scroll back to top"
        onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
        className={`fixed right-5 bottom-24 z-40 flex h-11 w-11 items-center justify-center rounded-full border border-stone-200 bg-[#FFFDF9] text-[#1C1917] shadow-[0_12px_28px_-10px_rgba(92,45,18,0.26)] transition-all duration-250 hover:border-orange-300 hover:text-[#E85D3F] lg:right-6 lg:bottom-6 ${
          showBackToTop
            ? 'pointer-events-auto translate-y-0 opacity-100'
            : 'pointer-events-none translate-y-3 opacity-0'
        }`}
      >
        <ArrowUp className="h-4 w-4" aria-hidden="true" />
      </button>

      {/* Single Sleek Anti-Spam Frosted Toast Pill */}
      {activeToast && (
        <div
          aria-live="polite"
          className="pointer-events-none fixed bottom-24 left-1/2 z-50 -translate-x-1/2 px-4 lg:bottom-5 lg:pl-[var(--bm-sidebar-w)]"
        >
          <div
            key={activeToast.id}
            role="status"
            className="bm-animate-enter pointer-events-auto flex items-center gap-2.5 rounded-full border border-slate-700/80 bg-[#1C1917]/92 px-4 py-2 text-[13px] font-medium whitespace-nowrap text-white shadow-lg backdrop-blur-md"
          >
            {activeToast.tone === 'info' ? (
              <Info className="h-3.5 w-3.5 shrink-0 text-amber-300" aria-hidden="true" />
            ) : (
              <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-teal-300" aria-hidden="true" />
            )}
            <span>{activeToast.message}</span>
            <button
              type="button"
              onClick={() => setActiveToast(null)}
              aria-label="Dismiss notification"
              className="ml-1 text-white/55 hover:text-white"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
