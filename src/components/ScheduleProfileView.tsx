import { useEffect, useRef, useState } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  CalendarClock,
  Camera,
  Check,
  Coffee,
  EyeOff,
  MapPin,
  Moon,
  RefreshCw,
  Save,
  ShieldCheck,
  Sparkles,
  Sun,
  Sunrise,
  Sunset,
  Trash2,
  Upload,
  UserCheck,
  Users,
  Wand2,
  X,
} from 'lucide-react'
import {
  BuddyCandidate,
  ComfortStyle,
  Modality,
  OCC,
  Program,
  ScheduleSubTab,
  SlotId,
  SlotKey,
  UserProfile,
  YearOfStudy,
} from '../types'
import { ALL_COUNTRIES, ALL_COURSES, ALL_HOBBIES, ALL_RESIDENCES } from '../data/mockData'
import { DAYS, SLOTS, formatSlotLabel } from '../engine/matching'

interface ScheduleProfileViewProps {
  subTab: ScheduleSubTab
  onChangeSubTab: (sub: ScheduleSubTab) => void
  user: UserProfile
  buddies: BuddyCandidate[]
  selectedBuddyId: string
  onSelectBuddyId: (id: string) => void
  onToggleUserSlot: (slot: SlotId) => void
  onProposeFromSlot: (buddy: BuddyCandidate, slot: SlotId) => void
  onSaveProfile: (updated: UserProfile) => void
  onOpenSiswamailModal: () => void
}

const AVATAR_GRADIENTS = [
  { id: 'sunset', label: 'Sunset Coral', css: 'linear-gradient(135deg, #E85D3F 0%, #E11D48 100%)' },
  { id: 'honey', label: 'Warm Honey', css: 'linear-gradient(135deg, #F59E0B 0%, #EA580C 100%)' },
  { id: 'sage', label: 'Campus Sage', css: 'linear-gradient(135deg, #0D9488 0%, #059669 100%)' },
  { id: 'plum', label: 'Berry Plum', css: 'linear-gradient(135deg, #C026D3 0%, #9333EA 100%)' },
  { id: 'espresso', label: 'Warm Espresso', css: 'linear-gradient(135deg, #44403C 0%, #1C1917 100%)' },
]

const BIO_STARTERS = [
  'Looking for a reliable WIA2010 study buddy to split notes and prep for labs together!',
  'Usually quieter at first — happy to start with a short text chat or 30-min cafe study sprint.',
  'Always down for evening badminton, makan hunting around PJ, or late-night Discord revision.',
]

const WIZARD_STEPS = [
  { id: 1, title: 'Photo & Basics', subtitle: 'Avatar, name & OCC' },
  { id: 2, title: 'Interests & Courses', subtitle: 'Hobbies & FSKTM subjects' },
  { id: 3, title: 'Study Vibe', subtitle: 'Pace, mode & privacy' },
  { id: 4, title: 'Short Intro', subtitle: 'Bio & save profile' },
] as const

const SLOT_ICONS: Record<SlotKey, typeof Sunrise> = {
  morning: Sunrise,
  early_pm: Sun,
  late_pm: Coffee,
  evening: Sunset,
  night: Moon,
}

export function ScheduleProfileView({
  subTab,
  onChangeSubTab,
  user,
  buddies,
  selectedBuddyId,
  onSelectBuddyId,
  onToggleUserSlot,
  onProposeFromSlot,
  onSaveProfile,
  onOpenSiswamailModal,
}: ScheduleProfileViewProps) {
  const [draft, setDraft] = useState<UserProfile>(user)
  const [wizardStep, setWizardStep] = useState<1 | 2 | 3 | 4>(1)
  const [formError, setFormError] = useState('')
  const [photoError, setPhotoError] = useState('')
  const fileInputRef = useRef<HTMLInputElement>(null)

  // Live Camera ("Take Photo") Modal State
  const [cameraOpen, setCameraOpen] = useState(false)
  const [cameraError, setCameraError] = useState('')
  const [capturedPreview, setCapturedPreview] = useState<string | null>(null)
  const videoRef = useRef<HTMLVideoElement>(null)
  const streamRef = useRef<MediaStream | null>(null)

  // Honest Real Profile Completion Calculation (NOT tied to active step index!)
  const stepCompletion = {
    1:
      draft.name.trim().length >= 2 &&
      Boolean(draft.program) &&
      Boolean(draft.year) &&
      Boolean(draft.occ),
    2: draft.hobbies.length >= 2 && draft.courses.length >= 1,
    3: Boolean(draft.comfortStyle && draft.modality && draft.residence),
    4: draft.bio.trim().length >= 15,
  }
  const completedStepsCount = [
    stepCompletion[1],
    stepCompletion[2],
    stepCompletion[3],
    stepCompletion[4],
  ].filter(Boolean).length
  const actualCompletionPct = Math.round((completedStepsCount / 4) * 100)

  const stopCameraStream = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop())
      streamRef.current = null
    }
  }

  useEffect(() => {
    if (!cameraOpen || capturedPreview) return
    let cancelled = false
    setCameraError('')
    const startCamera = async () => {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setCameraError(
          'Live camera is not supported in this browser context. You can still upload a photo from your device.',
        )
        return
      }
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 640 } },
          audio: false,
        })
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop())
          return
        }
        streamRef.current = stream
        if (videoRef.current) {
          videoRef.current.srcObject = stream
        }
      } catch {
        if (!cancelled) {
          setCameraError(
            'Camera permission was denied or no webcam was detected. Allow camera access or upload an image instead.',
          )
        }
      }
    }
    startCamera()
    return () => {
      cancelled = true
      stopCameraStream()
    }
  }, [cameraOpen, capturedPreview])

  const handleCloseCamera = () => {
    stopCameraStream()
    setCapturedPreview(null)
    setCameraError('')
    setCameraOpen(false)
  }

  const handleCaptureFrame = () => {
    const video = videoRef.current
    if (!video || !video.videoWidth || !video.videoHeight) return
    const size = Math.min(video.videoWidth, video.videoHeight)
    const sx = (video.videoWidth - size) / 2
    const sy = (video.videoHeight - size) / 2
    const canvas = document.createElement('canvas')
    canvas.width = 480
    canvas.height = 480
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    // Mirror horizontally to match natural selfie preview
    ctx.translate(480, 0)
    ctx.scale(-1, 1)
    ctx.drawImage(video, sx, sy, size, size, 0, 0, 480, 480)
    const dataUrl = canvas.toDataURL('image/jpeg', 0.9)
    stopCameraStream()
    setCapturedPreview(dataUrl)
  }

  const handleUseCapturedPhoto = () => {
    if (!capturedPreview) return
    const nextDraft = { ...draft, avatarUrl: capturedPreview }
    setDraft(nextDraft)
    onSaveProfile({
      ...nextDraft,
      availability: user.availability,
      offCampus: nextDraft.residence.startsWith('Off-Campus'),
    })
    handleCloseCamera()
  }

  // Hover-Gliding Magnetic Sub-Tab Switcher
  const [hoveredSubTab, setHoveredSubTab] = useState<ScheduleSubTab | null>(null)
  const subTabRefs = useRef<Record<string, HTMLButtonElement | null>>({})
  const [subTabPill, setSubTabPill] = useState<{ left: number; width: number; ready: boolean }>({
    left: 0,
    width: 180,
    ready: false,
  })

  useEffect(() => {
    setDraft(user)
    setFormError('')
  }, [user])

  useEffect(() => {
    const target = hoveredSubTab ?? subTab
    const el = subTabRefs.current[target]
    if (!el) return
    setSubTabPill({
      left: el.offsetLeft,
      width: el.offsetWidth,
      ready: true,
    })
  }, [hoveredSubTab, subTab])

  const selectedBuddy = selectedBuddyId
    ? buddies.find((b) => b.id === selectedBuddyId) ?? null
    : null

  const userSlots = new Set(user.availability)
  const peerSlots = new Set(selectedBuddy?.availability ?? [])
  const mutualSlots = (selectedBuddy?.availability ?? []).filter((s) => userSlots.has(s))
  const mutualCount = mutualSlots.length
  const bestMutualSlot = mutualSlots[0]

  const toggleDraftChip = (field: 'hobbies' | 'courses', value: string) => {
    setFormError('')
    setDraft((prev) => {
      const exists = prev[field].includes(value)
      const next = exists
        ? prev[field].filter((x) => x !== value)
        : [...prev[field], value]
      return { ...prev, [field]: next }
    })
  }

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    setPhotoError('')
    const file = e.target.files?.[0]
    if (!file) return
    if (!file.type.startsWith('image/')) {
      setPhotoError('Please choose a valid image file (PNG, JPG, or WebP).')
      return
    }
    if (file.size > 4 * 1024 * 1024) {
      setPhotoError('Image must be under 4MB for instant preview.')
      return
    }
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        const nextDraft = { ...draft, avatarUrl: reader.result }
        setDraft(nextDraft)
        // Persist avatar photo right away so sidebar/header/pairing map reflect it immediately!
        onSaveProfile({
          ...nextDraft,
          availability: user.availability,
          offCampus: nextDraft.residence.startsWith('Off-Campus'),
        })
      }
    }
    reader.readAsDataURL(file)
  }

  const handleRemovePhoto = () => {
    const nextDraft = { ...draft, avatarUrl: undefined }
    setDraft(nextDraft)
    if (fileInputRef.current) fileInputRef.current.value = ''
    onSaveProfile({
      ...nextDraft,
      availability: user.availability,
      offCampus: nextDraft.residence.startsWith('Off-Campus'),
    })
  }

  const handleNextStep = () => {
    if (wizardStep === 1 && (draft.name.trim().length < 2 || !draft.program || !draft.year || !draft.occ)) {
      setFormError('Enter your name and choose your Programme, Year, and OCC before continuing.')
      return
    }
    if (wizardStep === 2 && draft.hobbies.length < 2) {
      setFormError('Pick at least 2 hobbies so BuddyMatch AI can find strong matches for you.')
      return
    }
    if (wizardStep === 3 && (!draft.comfortStyle || !draft.modality || !draft.residence)) {
      setFormError('Choose your social pace, meetup mode, and residence area before continuing.')
      return
    }
    setFormError('')
    setWizardStep((s) => (s < 4 ? ((s + 1) as 1 | 2 | 3 | 4) : s))
  }

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault()
    if (draft.hobbies.length < 2) {
      setWizardStep(2)
      setFormError('Select at least 2 hobbies so BuddyMatch AI can calculate accurate compatibility.')
      return
    }
    setFormError('')
    const initials =
      draft.name
        .trim()
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 2)
        .map((p) => p[0]?.toUpperCase() ?? '')
        .join('') || draft.initials

    onSaveProfile({
      ...draft,
      initials,
      availability: user.availability,
      offCampus: draft.residence.startsWith('Off-Campus'),
    })
  }

  const handleQuickFillAfternoons = () => {
    const targets: SlotId[] = ['Mon-late_pm', 'Tue-late_pm', 'Wed-late_pm', 'Thu-late_pm', 'Fri-late_pm']
    targets.forEach((slot) => {
      if (!userSlots.has(slot)) onToggleUserSlot(slot)
    })
  }

  return (
    <div className="bm-animate-enter space-y-7">
      {/* Header + Hover-Gliding Magnetic Sub-Tab Switcher */}
      <div className="flex flex-col gap-5 xl:flex-row xl:items-end xl:justify-between">
        <div className="max-w-3xl">
          <h1 className="text-[26px] font-extrabold tracking-[-0.025em] text-[#1C1917] lg:text-[30px]">
            {subTab === 'overlap' ? 'Weekly Free-Time Calendar' : 'My Buddy Profile Studio'}
          </h1>
          <p className="mt-1.5 text-[14.5px] leading-relaxed text-[#57534E]">
            {subTab === 'overlap'
              ? 'Tap any peer below to spot glowing mutual free blocks and book zero-friction campus meetups.'
              : 'Update your photo, interests, and study vibe one step at a time — watch your live student card update beside you.'}
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Schedule and profile views"
          onMouseLeave={() => setHoveredSubTab(null)}
          className="relative inline-flex w-fit shrink-0 rounded-2xl border border-stone-200/90 bg-white/90 p-1.5 shadow-xs backdrop-blur-md"
        >
          {subTabPill.ready && (
            <div
              aria-hidden="true"
              style={{
                transform: `translateX(${subTabPill.left - 6}px)`,
                width: `${subTabPill.width}px`,
              }}
              className={`bm-glide-pill pointer-events-none absolute top-1.5 bottom-1.5 left-1.5 z-0 rounded-xl ${
                hoveredSubTab && hoveredSubTab !== subTab
                  ? 'bg-orange-100/90'
                  : 'bg-gradient-to-r from-[#E85D3F] to-[#E11D48] shadow-xs'
              }`}
            />
          )}
          {(
            [
              { id: 'overlap' as const, label: 'Mutual Calendar', icon: CalendarClock },
              { id: 'profile' as const, label: 'My Buddy Profile', icon: UserCheck },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon
            const isSelected = subTab === tab.id
            const isHoveringOther = hoveredSubTab !== null && hoveredSubTab !== subTab
            const isTextWhite = isSelected && !isHoveringOther
            return (
              <button
                key={tab.id}
                ref={(node) => {
                  subTabRefs.current[tab.id] = node
                }}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onMouseEnter={() => setHoveredSubTab(tab.id)}
                onClick={() => {
                  setHoveredSubTab(null)
                  onChangeSubTab(tab.id)
                }}
                className={`relative z-10 inline-flex items-center gap-2 whitespace-nowrap rounded-xl px-4 py-2 text-[14px] font-bold transition-colors ${
                  isTextWhite
                    ? 'text-white'
                    : hoveredSubTab === tab.id
                      ? 'text-[#C2410C]'
                      : 'text-[#57534E]'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                {tab.label}
              </button>
            )
          })}
        </div>
      </div>

      {subTab === 'overlap' ? (
        <div className="space-y-5">
          {/* Horizontal Avatar Peer Picker Strip */}
          <div className="bm-panel rounded-3xl p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3">
              <span className="text-[13px] font-bold text-[#44403C]">
                Compare weekly schedule with a matched peer:
              </span>
              <button
                type="button"
                onClick={handleQuickFillAfternoons}
                className="inline-flex items-center gap-1.5 rounded-full border border-orange-200 bg-orange-50/80 px-3 py-1 text-[12px] font-bold text-[#C2410C] transition-colors hover:bg-orange-100"
              >
                <Wand2 className="h-3.5 w-3.5" aria-hidden="true" />
                Quick-fill Weekday Afternoons
              </button>
            </div>

            <div className="flex gap-2.5 overflow-x-auto pb-1">
              {buddies.map((b) => {
                const isSelected = b.id === selectedBuddy?.id
                const shared = b.availability.filter((s) => userSlots.has(s)).length
                return (
                  <button
                    key={b.id}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => onSelectBuddyId(b.id)}
                    className={`flex shrink-0 items-center gap-2.5 rounded-2xl border px-3.5 py-2 text-left transition-all ${
                      isSelected
                        ? 'border-[#E85D3F] bg-gradient-to-r from-orange-50 to-rose-50/70 shadow-sm ring-1 ring-orange-200'
                        : 'border-stone-200/80 bg-white/85 hover:border-orange-300 hover:bg-white'
                    }`}
                  >
                    <span
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-[12.5px] font-extrabold shadow-xs"
                      style={{ backgroundColor: b.avatarBg, color: b.avatarFg }}
                    >
                      {b.initials}
                    </span>
                    <div className="leading-tight">
                      <div className="text-[13.5px] font-bold text-[#1C1917]">
                        {b.name.split(' ')[0]}
                      </div>
                      <div className="mt-0.5 flex items-center gap-1.5 text-[11.5px]">
                        <span className="text-[#78716C]">{b.occ}</span>
                        <span className="rounded-full bg-teal-50 px-1.5 py-0.5 font-bold tabular-nums text-[#0F766E]">
                          {shared} mutual
                        </span>
                      </div>
                    </div>
                  </button>
                )
              })}
            </div>
          </div>

          {/* 3 Spotlight Summary Cards */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <div className="bm-panel flex items-center justify-between gap-3 rounded-2xl p-4">
              <div>
                <span className="text-[11.5px] font-bold tracking-wide text-[#0F766E] uppercase">
                  Best Mutual Slot
                </span>
                <div className="mt-1 text-[16px] font-extrabold text-[#1C1917]">
                  {!selectedBuddy
                    ? 'Pick a peer above'
                    : bestMutualSlot
                      ? formatSlotLabel(bestMutualSlot)
                      : 'Toggle a slot to match'}
                </div>
                <p className="mt-0.5 text-[12px] text-[#78716C]">
                  {selectedBuddy
                    ? `Both you & ${selectedBuddy.name.split(' ')[0]} are free`
                    : 'Choose any peer above to overlay their schedule'}
                </p>
              </div>
              {bestMutualSlot && selectedBuddy && (
                <button
                  type="button"
                  onClick={() => onProposeFromSlot(selectedBuddy, bestMutualSlot)}
                  className="bm-btn-primary inline-flex shrink-0 items-center gap-1 rounded-full px-3.5 py-2 text-[12.5px] font-bold text-white"
                >
                  Book
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              )}
            </div>

            <div className="bm-panel rounded-2xl p-4">
              <span className="text-[11.5px] font-bold tracking-wide text-[#E85D3F] uppercase">
                {selectedBuddy ? `Overlap with ${selectedBuddy.name.split(' ')[0]}` : 'Peer Overlap'}
              </span>
              <div className="mt-1 flex items-baseline gap-2">
                <span className="text-[22px] font-extrabold tabular-nums text-[#1C1917]">
                  {mutualCount}
                </span>
                <span className="text-[13px] font-semibold text-[#57534E]">
                  mutual {mutualCount === 1 ? 'block' : 'blocks'} this week
                </span>
              </div>
              <p className="mt-0.5 text-[12px] text-[#78716C]">
                {selectedBuddy
                  ? 'Click any teal card below to send a 1-tap meetup proposal'
                  : 'Select a peer above to see overlapping free hours'}
              </p>
            </div>

            <div className="bm-panel rounded-2xl p-4">
              <span className="text-[11.5px] font-bold tracking-wide text-[#B45309] uppercase">
                Your Free Schedule
              </span>
              <div className="mt-1 flex items-baseline gap-2">
                <span className="text-[22px] font-extrabold tabular-nums text-[#1C1917]">
                  {user.availability.length}
                </span>
                <span className="text-[13px] font-semibold text-[#57534E]">
                  active weekly slots
                </span>
              </div>
              <p className="mt-0.5 text-[12px] text-[#78716C]">
                Tap empty or amber tiles to expand your availability live
              </p>
            </div>
          </div>

          {/* Redesigned Visual Calendar Board */}
          <section className="bm-panel rounded-3xl p-5 lg:p-6">
            {/* Color Legend */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-200/75 pb-4">
              <div className="flex flex-wrap items-center gap-4 text-[13px] font-medium text-[#57534E]">
                <span className="inline-flex items-center gap-2">
                  <span
                    className="h-3.5 w-3.5 rounded-md bg-gradient-to-br from-[#0D9488] to-[#059669] shadow-xs"
                    aria-hidden="true"
                  />
                  <strong className="font-bold text-[#0F766E]">Mutual Match</strong> (Click to Propose)
                </span>
                <span className="inline-flex items-center gap-2">
                  <span
                    className="h-3.5 w-3.5 rounded-md border border-orange-300 bg-orange-100"
                    aria-hidden="true"
                  />
                  You&apos;re Free
                </span>
                <span className="inline-flex items-center gap-2">
                  <span
                    className="h-3.5 w-3.5 rounded-md border border-dashed border-amber-400 bg-amber-50"
                    aria-hidden="true"
                  />
                  {selectedBuddy
                    ? `${selectedBuddy.name.split(' ')[0]} Free (Tap to Join)`
                    : 'Peer Free (Pick a peer above)'}
                </span>
              </div>
              <span className="text-[12px] font-semibold text-[#78716C]">
                Live sync with AI Compatibility Engine
              </span>
            </div>

            <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-[680px] table-fixed border-separate border-spacing-2 lg:min-w-0">
                <thead>
                  <tr>
                    <th className="w-36 pb-2 text-left text-[12.5px] font-bold tracking-wide text-[#78716C] uppercase">
                      Time of Day
                    </th>
                    {DAYS.map((day) => {
                      const dayFreeCount = SLOTS.filter((s) =>
                        userSlots.has(`${day}-${s.key}` as SlotId),
                      ).length
                      const dayMutualCount = SLOTS.filter(
                        (s) =>
                          userSlots.has(`${day}-${s.key}` as SlotId) &&
                          peerSlots.has(`${day}-${s.key}` as SlotId),
                      ).length
                      return (
                        <th key={day} className="pb-2 text-center">
                          <div className="inline-flex flex-col items-center rounded-2xl bg-[#FAF4EC] px-3 py-1.5">
                            <span className="text-[14px] font-extrabold text-[#1C1917]">{day}</span>
                            <span className="mt-0.5 text-[10.5px] font-semibold tabular-nums text-[#78716C]">
                              {dayMutualCount > 0 ? (
                                <span className="text-[#0F766E]">{dayMutualCount} match</span>
                              ) : (
                                `${dayFreeCount} free`
                              )}
                            </span>
                          </div>
                        </th>
                      )
                    })}
                  </tr>
                </thead>
                <tbody>
                  {SLOTS.map((slot) => {
                    const SlotIcon = SLOT_ICONS[slot.key]
                    return (
                      <tr key={slot.key}>
                        <td className="pr-2 align-middle">
                          <div className="flex items-center gap-2.5">
                            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-orange-50 text-[#E85D3F]">
                              <SlotIcon className="h-4 w-4" aria-hidden="true" />
                            </span>
                            <div className="leading-tight">
                              <div className="text-[13.5px] font-bold text-[#1C1917]">
                                {slot.label}
                              </div>
                              <div className="text-[11.5px] tabular-nums text-[#78716C]">
                                {slot.range}
                              </div>
                            </div>
                          </div>
                        </td>
                        {DAYS.map((day) => {
                          const slotId = `${day}-${slot.key}` as SlotId
                          const me = userSlots.has(slotId)
                          const peer = peerSlots.has(slotId)
                          const mutual = me && peer

                          return (
                            <td key={slotId}>
                              {mutual ? (
                                <button
                                  type="button"
                                  onClick={() =>
                                    selectedBuddy && onProposeFromSlot(selectedBuddy, slotId)
                                  }
                                  className="group flex h-14 w-full flex-col items-center justify-center rounded-2xl bg-gradient-to-br from-[#0D9488] to-[#059669] px-1 text-white shadow-[0_8px_18px_-8px_rgba(13,148,136,0.6)] transition-all hover:-translate-y-0.5 hover:brightness-105"
                                  aria-label={`${day} ${slot.label} mutual free slot — propose session with ${selectedBuddy?.name}`}
                                >
                                  <span className="inline-flex items-center gap-0.5 text-[12.5px] font-extrabold">
                                    Propose
                                    <ArrowUpRight
                                      className="h-3 w-3 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                                      aria-hidden="true"
                                    />
                                  </span>
                                  <span className="text-[10.5px] font-medium text-teal-100">
                                    Both free
                                  </span>
                                </button>
                              ) : me ? (
                                <button
                                  type="button"
                                  onClick={() => onToggleUserSlot(slotId)}
                                  className="group flex h-14 w-full flex-col items-center justify-center rounded-2xl border border-orange-200/90 bg-gradient-to-b from-orange-50 to-orange-100/60 px-1 text-[#C2410C] transition-all hover:border-red-300 hover:from-red-50 hover:to-red-50 hover:text-red-700"
                                  aria-label={`${day} ${slot.label} marked free — click to remove`}
                                >
                                  <span className="inline-flex items-center gap-1 text-[12.5px] font-bold">
                                    <Check className="h-3 w-3" aria-hidden="true" />
                                    Free
                                  </span>
                                  <span className="text-[10px] opacity-0 transition-opacity group-hover:opacity-80">
                                    Click to clear
                                  </span>
                                </button>
                              ) : peer ? (
                                <button
                                  type="button"
                                  onClick={() => onToggleUserSlot(slotId)}
                                  className="flex h-14 w-full flex-col items-center justify-center rounded-2xl border border-dashed border-amber-300 bg-amber-50/70 px-1 text-[#B45309] transition-all hover:border-teal-400 hover:bg-teal-50 hover:text-[#0F766E]"
                                  aria-label={`${day} ${slot.label} peer free — click to mark yourself free too`}
                                >
                                  <span className="text-[12px] font-bold">
                                    {selectedBuddy?.name.split(' ')[0]}
                                  </span>
                                  <span className="text-[10.5px] font-medium opacity-80">
                                    + Match slot
                                  </span>
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => onToggleUserSlot(slotId)}
                                  className="group flex h-14 w-full items-center justify-center rounded-2xl border border-stone-200/75 bg-white/75 px-1 text-[12px] font-semibold text-transparent transition-all hover:border-orange-300 hover:bg-orange-50/50 hover:text-[#C2410C]"
                                  aria-label={`${day} ${slot.label} unavailable — click to mark free`}
                                >
                                  + Free
                                </button>
                              )}
                            </td>
                          )
                        })}
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      ) : (
        /* ONE-BY-ONE 4-STEP BUDDY PROFILE BUILDER + LIVE PREVIEW CARD */
        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
          {/* Left: Step-by-Step Interactive Wizard */}
          <form
            onSubmit={handleSave}
            noValidate
            className="bm-panel space-y-6 rounded-3xl p-5 sm:p-7 lg:col-span-8"
          >
            {/* Honest Profile Completion Progress Bar & Clickable Section Tabs */}
            <div className="space-y-3 border-b border-stone-200/75 pb-5">
              <div className="flex flex-wrap items-center justify-between gap-2 text-[12.5px] font-bold">
                <span className="text-[#E85D3F]">
                  Section {wizardStep} of {WIZARD_STEPS.length} ·{' '}
                  {WIZARD_STEPS[wizardStep - 1].title}
                </span>
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 tabular-nums ${
                    actualCompletionPct === 100
                      ? 'bg-teal-50 text-[#0F766E]'
                      : 'bg-orange-50 text-[#C2410C]'
                  }`}
                >
                  {actualCompletionPct === 100 && <Check className="h-3.5 w-3.5" aria-hidden="true" />}
                  {actualCompletionPct}% profile complete
                </span>
              </div>

              <div className="h-2 w-full overflow-hidden rounded-full bg-stone-200/90">
                <div
                  className={`h-full rounded-full transition-[width] duration-400 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                    actualCompletionPct === 100
                      ? 'bg-gradient-to-r from-[#0D9488] to-[#059669]'
                      : 'bg-gradient-to-r from-[#E85D3F] via-[#F59E0B] to-[#E11D48]'
                  }`}
                  style={{ width: `${actualCompletionPct}%` }}
                />
              </div>

              <div className="grid grid-cols-2 gap-2 pt-1 sm:grid-cols-4">
                {WIZARD_STEPS.map((st) => {
                  const isCurrent = wizardStep === st.id
                  const isFilled = stepCompletion[st.id]
                  return (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() => {
                        setFormError('')
                        setWizardStep(st.id)
                      }}
                      className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-left transition-all ${
                        isCurrent
                          ? 'border-[#E85D3F] bg-orange-50/90 text-[#1C1917] shadow-xs ring-1 ring-orange-200'
                          : isFilled
                            ? 'border-teal-200/90 bg-teal-50/55 text-[#0F766E] hover:border-teal-300'
                            : 'border-stone-200/80 bg-white text-[#78716C] hover:border-orange-200'
                      }`}
                    >
                      <span
                        className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11.5px] font-extrabold ${
                          isCurrent
                            ? 'bg-[#E85D3F] text-white'
                            : isFilled
                              ? 'bg-[#0F766E] text-white'
                              : 'bg-stone-200 text-[#57534E]'
                        }`}
                      >
                        {isFilled ? <Check className="h-3.5 w-3.5" aria-hidden="true" /> : st.id}
                      </span>
                      <div className="min-w-0 leading-tight">
                        <div className="truncate text-[12px] font-bold">{st.title}</div>
                      </div>
                    </button>
                  )
                })}
              </div>
            </div>

            {formError && (
              <div
                role="alert"
                className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-[13.5px] font-semibold text-red-700"
              >
                {formError}
              </div>
            )}

            {/* STEP 1: PHOTO UPLOAD & CAMPUS BASICS */}
            {wizardStep === 1 && (
              <div key="step-1" className="bm-animate-enter space-y-6">
                {/* Profile Picture Upload Card */}
                <div className="flex flex-col items-center gap-5 rounded-3xl border border-orange-100 bg-gradient-to-br from-orange-50/75 via-white to-amber-50/60 p-5 sm:flex-row">
                  <div className="relative shrink-0">
                    {draft.avatarUrl ? (
                      <img
                        src={draft.avatarUrl}
                        alt={draft.name}
                        className="h-24 w-24 rounded-3xl object-cover shadow-md ring-4 ring-white"
                      />
                    ) : (
                      <div
                        className="flex h-24 w-24 items-center justify-center rounded-3xl text-[26px] font-extrabold text-white shadow-md ring-4 ring-white"
                        style={{
                          background:
                            draft.avatarColor ||
                            'linear-gradient(135deg, #E85D3F 0%, #E11D48 100%)',
                        }}
                      >
                        {draft.initials}
                      </div>
                    )}
                    <button
                      type="button"
                      onClick={() => setCameraOpen(true)}
                      aria-label="Take a photo with camera"
                      className="absolute -right-2 -bottom-2 flex h-9 w-9 items-center justify-center rounded-full bg-[#1C1917] text-white shadow-md transition-transform hover:scale-105"
                    >
                      <Camera className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>

                  <div className="flex-1 text-center sm:text-left">
                    <h2 className="text-[15.5px] font-extrabold text-[#1C1917]">
                      Your Campus Profile Photo
                    </h2>
                    <p className="mt-0.5 text-[13px] text-[#57534E]">
                      Take a quick selfie with your camera, upload a photo from your device, or
                      choose a warm avatar style below.
                    </p>

                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handlePhotoUpload}
                      className="hidden"
                    />

                    <div className="mt-3 flex flex-wrap items-center justify-center gap-2 sm:justify-start">
                      <button
                        type="button"
                        onClick={() => setCameraOpen(true)}
                        className="bm-btn-primary inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-[13px] font-bold text-white"
                      >
                        <Camera className="h-3.5 w-3.5" aria-hidden="true" />
                        Take Photo
                      </button>

                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="inline-flex items-center gap-1.5 rounded-full border border-stone-300 bg-white px-4 py-2 text-[13px] font-bold text-[#1C1917] transition-colors hover:border-orange-300 hover:bg-orange-50/60"
                      >
                        <Upload className="h-3.5 w-3.5 text-[#E85D3F]" aria-hidden="true" />
                        Upload Photo
                      </button>

                      {draft.avatarUrl && (
                        <button
                          type="button"
                          onClick={handleRemovePhoto}
                          className="inline-flex items-center gap-1.5 rounded-full border border-stone-200 bg-white px-3.5 py-2 text-[13px] font-semibold text-[#57534E] hover:border-red-300 hover:text-red-600"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          Remove
                        </button>
                      )}

                      <div className="flex items-center gap-1.5 pl-1">
                        {AVATAR_GRADIENTS.map((g) => (
                          <button
                            key={g.id}
                            type="button"
                            title={g.label}
                            aria-label={`Choose ${g.label} avatar color`}
                            onClick={() =>
                              setDraft((prev) => ({
                                ...prev,
                                avatarUrl: undefined,
                                avatarColor: g.css,
                              }))
                            }
                            style={{ background: g.css }}
                            className={`h-6 w-6 rounded-full ring-2 transition-transform hover:scale-110 ${
                              !draft.avatarUrl && draft.avatarColor === g.css
                                ? 'scale-110 ring-[#1C1917]'
                                : 'ring-white'
                            }`}
                          />
                        ))}
                      </div>
                    </div>
                    {photoError && (
                      <p className="mt-2 text-[12.5px] font-semibold text-red-600">{photoError}</p>
                    )}
                  </div>
                </div>

                {/* Identity Fields */}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="prof-name"
                      className="block text-[13px] font-bold text-[#44403C]"
                    >
                      Display Name
                    </label>
                    <input
                      id="prof-name"
                      type="text"
                      value={draft.name}
                      placeholder="Enter your full name (e.g. Aiman Hakim)"
                      onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                      className="mt-1.5 w-full rounded-xl border border-stone-200 bg-white px-3.5 py-2.5 text-[14.5px] text-[#1C1917] placeholder:text-[#A8A29E] focus:border-[#E85D3F] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="prof-country"
                      className="block text-[13px] font-bold text-[#44403C]"
                    >
                      Home Country
                    </label>
                    <select
                      id="prof-country"
                      value={draft.country}
                      onChange={(e) => setDraft({ ...draft, country: e.target.value })}
                      className="mt-1.5 w-full rounded-xl border border-stone-200 bg-white px-3.5 py-2.5 text-[14.5px] text-[#1C1917] focus:border-[#E85D3F] focus:outline-none"
                    >
                      <option value="">Choose home country...</option>
                      {ALL_COUNTRIES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="prof-program"
                      className="block text-[13px] font-bold text-[#44403C]"
                    >
                      FSKTM Programme
                    </label>
                    <select
                      id="prof-program"
                      value={draft.program}
                      onChange={(e) => setDraft({ ...draft, program: e.target.value as Program | '' })}
                      className="mt-1.5 w-full rounded-xl border border-stone-200 bg-white px-3.5 py-2.5 text-[14.5px] text-[#1C1917] focus:border-[#E85D3F] focus:outline-none"
                    >
                      <option value="">Choose FSKTM programme...</option>
                      <option value="Software Engineering">Software Engineering</option>
                      <option value="Artificial Intelligence">Artificial Intelligence</option>
                      <option value="Computer Systems & Network">Computer Systems &amp; Network</option>
                      <option value="Data Science">Data Science</option>
                      <option value="Information Systems">Information Systems</option>
                    </select>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label
                        htmlFor="prof-year"
                        className="block text-[13px] font-bold text-[#44403C]"
                      >
                        Year
                      </label>
                      <select
                        id="prof-year"
                        value={draft.year}
                        onChange={(e) =>
                          setDraft({ ...draft, year: e.target.value as YearOfStudy | '' })
                        }
                        className="mt-1.5 w-full rounded-xl border border-stone-200 bg-white px-3 py-2.5 text-[14.5px] text-[#1C1917] focus:border-[#E85D3F] focus:outline-none"
                      >
                        <option value="">Select year...</option>
                        <option value="Year 1">Year 1</option>
                        <option value="Year 2">Year 2</option>
                        <option value="Year 3">Year 3</option>
                        <option value="Year 4">Year 4</option>
                      </select>
                    </div>

                    <div>
                      <label
                        htmlFor="prof-occ"
                        className="block text-[13px] font-bold text-[#44403C]"
                      >
                        OCC Group
                      </label>
                      <select
                        id="prof-occ"
                        value={draft.occ}
                        onChange={(e) => setDraft({ ...draft, occ: e.target.value as OCC | '' })}
                        className="mt-1.5 w-full rounded-xl border border-stone-200 bg-white px-3 py-2.5 text-[14.5px] text-[#1C1917] focus:border-[#E85D3F] focus:outline-none"
                      >
                        <option value="">Select OCC...</option>
                        <option value="OCC 1">OCC 1</option>
                        <option value="OCC 2">OCC 2</option>
                        <option value="OCC 3">OCC 3</option>
                        <option value="OCC 4">OCC 4</option>
                      </select>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-teal-200/80 bg-teal-50/70 px-4 py-3 text-[13px]">
                  <span className="inline-flex items-center gap-2 font-semibold text-[#0F766E]">
                    <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                    {draft.verified && draft.email
                      ? `Verified UM Siswamail: ${draft.email}`
                      : 'Verify your @siswa.um.edu.my email for a Verified Student badge'}
                  </span>
                  <button
                    type="button"
                    onClick={onOpenSiswamailModal}
                    className="font-bold text-[#0F766E] underline-offset-2 hover:underline"
                  >
                    {draft.verified ? 'Switch / Verify' : 'Verify Now'}
                  </button>
                </div>
              </div>
            )}

            {/* STEP 2: HOBBIES & COURSES */}
            {wizardStep === 2 && (
              <div key="step-2" className="bm-animate-enter space-y-6">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-[16px] font-extrabold text-[#1C1917]">
                      What do you enjoy outside lectures?
                    </h2>
                    <span className="rounded-full bg-orange-100 px-2.5 py-0.5 text-[12px] font-bold tabular-nums text-[#C2410C]">
                      {draft.hobbies.length} selected (min 2)
                    </span>
                  </div>
                  <p className="mt-1 text-[13px] text-[#57534E]">
                    Tap hobbies to personalize your AI compatibility scores and icebreaker prompts.
                  </p>

                  <div className="mt-3.5 flex flex-wrap gap-2">
                    {ALL_HOBBIES.map((h) => {
                      const active = draft.hobbies.includes(h)
                      return (
                        <button
                          key={h}
                          type="button"
                          aria-pressed={active}
                          onClick={() => toggleDraftChip('hobbies', h)}
                          className={`inline-flex items-center gap-1.5 rounded-full border px-4 py-2 text-[13.5px] font-semibold transition-all ${
                            active
                              ? 'border-[#E85D3F] bg-gradient-to-r from-[#E85D3F] to-[#E11D48] text-white shadow-xs'
                              : 'border-stone-200 bg-white text-[#44403C] hover:border-orange-300 hover:bg-orange-50/40'
                          }`}
                        >
                          {active && <Check className="h-3.5 w-3.5" aria-hidden="true" />}
                          {h}
                        </button>
                      )
                    })}
                  </div>
                </div>

                <div className="border-t border-stone-200/75 pt-5">
                  <h2 className="text-[16px] font-extrabold text-[#1C1917]">
                    Current FSKTM Courses
                  </h2>
                  <p className="mt-1 text-[13px] text-[#57534E]">
                    Helps pair you with assignment partners and study circles in the same classes.
                  </p>
                  <div className="mt-3.5 flex flex-wrap gap-2">
                    {ALL_COURSES.map((c) => {
                      const active = draft.courses.includes(c)
                      return (
                        <button
                          key={c}
                          type="button"
                          aria-pressed={active}
                          onClick={() => toggleDraftChip('courses', c)}
                          className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-[13px] font-semibold transition-all ${
                            active
                              ? 'border-[#0F766E] bg-[#0F766E] text-white shadow-xs'
                              : 'border-stone-200 bg-white text-[#44403C] hover:border-teal-300'
                          }`}
                        >
                          {active && <Check className="h-3.5 w-3.5" aria-hidden="true" />}
                          {c}
                        </button>
                      )
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* STEP 3: STUDY VIBE, RESIDENCE & COMFORT */}
            {wizardStep === 3 && (
              <div key="step-3" className="bm-animate-enter space-y-6">
                <div>
                  <h2 className="text-[16px] font-extrabold text-[#1C1917]">
                    Choose your social &amp; study comfort pace
                  </h2>
                  <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
                    {(
                      [
                        {
                          value: 'Quiet 1-on-1' as ComfortStyle,
                          title: 'Quiet 1-on-1',
                          desc: 'Calm library or cafe focus with one buddy',
                        },
                        {
                          value: 'Small Circle (3-4)' as ComfortStyle,
                          title: 'Small Circle (3–4)',
                          desc: 'Cozy assignment or revision study group',
                        },
                        {
                          value: 'Active & Social' as ComfortStyle,
                          title: 'Active & Social',
                          desc: 'Sports, outings, and cross-OCC hangouts',
                        },
                      ] as const
                    ).map((opt) => {
                      const selected = draft.comfortStyle === opt.value
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          aria-pressed={selected}
                          onClick={() => setDraft({ ...draft, comfortStyle: opt.value })}
                          className={`rounded-2xl border p-4 text-left transition-all ${
                            selected
                              ? 'border-[#E85D3F] bg-orange-50/85 shadow-sm ring-1 ring-orange-200'
                              : 'border-stone-200 bg-white hover:border-orange-300'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[14px] font-extrabold text-[#1C1917]">
                              {opt.title}
                            </span>
                            {selected && (
                              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#E85D3F] text-white">
                                <Check className="h-3 w-3" aria-hidden="true" />
                              </span>
                            )}
                          </div>
                          <p className="mt-1 text-[12px] leading-snug text-[#57534E]">{opt.desc}</p>
                        </button>
                      )
                    })}
                  </div>
                </div>

                <div>
                  <h2 className="text-[15px] font-extrabold text-[#1C1917]">Preferred Meetup Mode</h2>
                  <div className="mt-2.5 grid grid-cols-3 gap-2.5">
                    {(['In-Person', 'Hybrid', 'Online'] as Modality[]).map((m) => {
                      const selected = draft.modality === m
                      return (
                        <button
                          key={m}
                          type="button"
                          aria-pressed={selected}
                          onClick={() => setDraft({ ...draft, modality: m })}
                          className={`rounded-xl border px-3 py-2.5 text-[13.5px] font-bold transition-all ${
                            selected
                              ? 'border-[#E85D3F] bg-[#E85D3F] text-white shadow-xs'
                              : 'border-stone-200 bg-white text-[#44403C] hover:border-orange-300'
                          }`}
                        >
                          {m}
                        </button>
                      )
                    })}
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="prof-res"
                      className="block text-[13px] font-bold text-[#44403C]"
                    >
                      Residential College / Off-Campus Area
                    </label>
                    <select
                      id="prof-res"
                      value={draft.residence}
                      onChange={(e) => setDraft({ ...draft, residence: e.target.value })}
                      className="mt-1.5 w-full rounded-xl border border-stone-200 bg-white px-3.5 py-2.5 text-[14px] text-[#1C1917] focus:border-[#E85D3F] focus:outline-none"
                    >
                      <option value="">Choose college or off-campus area...</option>
                      {ALL_RESIDENCES.map((r) => (
                        <option key={r} value={r}>
                          {r}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="prof-vis"
                      className="block text-[13px] font-bold text-[#44403C]"
                    >
                      Profile Visibility
                    </label>
                    <select
                      id="prof-vis"
                      value={draft.visibility}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          visibility: e.target.value as UserProfile['visibility'],
                        })
                      }
                      className="mt-1.5 w-full rounded-xl border border-stone-200 bg-white px-3.5 py-2.5 text-[14px] text-[#1C1917] focus:border-[#E85D3F] focus:outline-none"
                    >
                      <option value="Verified FSKTM Only">Verified FSKTM Only</option>
                      <option value="Same OCC Priority">Same OCC Priority</option>
                      <option value="All UM Students">All UM Students</option>
                    </select>
                  </div>
                </div>

                <label className="flex cursor-pointer items-center justify-between gap-4 rounded-2xl border border-stone-200/80 bg-[#FAF4EC] p-4">
                  <div className="flex items-start gap-3">
                    <EyeOff className="mt-0.5 h-5 w-5 shrink-0 text-[#E85D3F]" aria-hidden="true" />
                    <div>
                      <span className="block text-[14px] font-bold text-[#1C1917]">
                        Enable Anonymous First-Intro Chat
                      </span>
                      <span className="mt-0.5 block text-[12.5px] text-[#57534E]">
                        Hide your full name during the first icebreaker until both sides feel
                        comfortable.
                      </span>
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={draft.anonymousIntro}
                    onChange={(e) => setDraft({ ...draft, anonymousIntro: e.target.checked })}
                    className="h-5 w-5 shrink-0 accent-[#E85D3F]"
                  />
                </label>
              </div>
            )}

            {/* STEP 4: SHORT INTRO BIO & SAVE */}
            {wizardStep === 4 && (
              <div key="step-4" className="bm-animate-enter space-y-5">
                <div>
                  <h2 className="text-[16px] font-extrabold text-[#1C1917]">
                    Add a quick friendly intro
                  </h2>
                  <p className="mt-1 text-[13px] text-[#57534E]">
                    Tap a prompt starter below or write 1–2 lines so peers know what you&apos;re
                    looking for this semester.
                  </p>

                  <div className="mt-3 flex flex-wrap gap-2">
                    {BIO_STARTERS.map((starter, i) => (
                      <button
                        key={i}
                        type="button"
                        onClick={() => setDraft({ ...draft, bio: starter })}
                        className="inline-flex items-center gap-1.5 rounded-full border border-orange-200 bg-orange-50/75 px-3 py-1.5 text-[12px] font-semibold text-[#C2410C] transition-colors hover:bg-orange-100"
                      >
                        <Sparkles className="h-3 w-3 shrink-0" aria-hidden="true" />
                        Use starter #{i + 1}
                      </button>
                    ))}
                  </div>

                  <textarea
                    id="prof-bio"
                    rows={4}
                    maxLength={240}
                    value={draft.bio}
                    onChange={(e) => setDraft({ ...draft, bio: e.target.value })}
                    placeholder="Share your study style, favourite campus spot, or weekend hobbies..."
                    className="mt-3 w-full rounded-2xl border border-stone-200 bg-white p-4 text-[14.5px] leading-relaxed text-[#1C1917] focus:border-[#E85D3F] focus:outline-none"
                  />
                  <div className="mt-1 text-right text-[12px] tabular-nums text-[#78716C]">
                    {draft.bio.length}/240 characters
                  </div>
                </div>
              </div>
            )}

            {/* Step Navigation Footer */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-stone-200/75 pt-5">
              {wizardStep > 1 ? (
                <button
                  type="button"
                  onClick={() => {
                    setFormError('')
                    setWizardStep((s) => (s > 1 ? ((s - 1) as 1 | 2 | 3 | 4) : s))
                  }}
                  className="inline-flex items-center gap-1.5 rounded-full border border-stone-200 bg-white px-4 py-2 text-[13.5px] font-semibold text-[#44403C] hover:border-stone-400"
                >
                  <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                  Back
                </button>
              ) : (
                <span className="text-[12.5px] font-medium text-[#78716C]">
                  Takes under 30 seconds · Updates AI ranking live
                </span>
              )}

              <div className="flex items-center gap-2.5">
                {wizardStep < 4 ? (
                  <button
                    type="button"
                    onClick={handleNextStep}
                    className="bm-btn-primary inline-flex items-center gap-1.5 rounded-full px-5 py-2.5 text-[13.5px] font-bold text-white"
                  >
                    Next Step
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                ) : (
                  <button
                    type="submit"
                    className="bm-btn-primary inline-flex items-center gap-2 rounded-full px-6 py-2.5 text-[14px] font-bold text-white"
                  >
                    <Save className="h-4 w-4" aria-hidden="true" />
                    Save Profile &amp; Recalculate Matches
                  </button>
                )}
              </div>
            </div>
          </form>

          {/* Right: Live Real-Time Student Card Preview */}
          <aside className="space-y-3 lg:sticky lg:top-24 lg:col-span-4">
            <div className="flex items-center justify-between px-1">
              <span className="text-[12px] font-extrabold tracking-wide text-[#78716C] uppercase">
                Live Preview · How Peers See You
              </span>
              <span className="rounded-full bg-teal-50 px-2.5 py-0.5 text-[11px] font-bold text-[#0F766E]">
                Live
              </span>
            </div>

            <div className="bm-card overflow-hidden rounded-3xl">
              <div
                className="flex items-center gap-3.5 border-b border-stone-100 px-5 py-4"
                style={{
                  background:
                    'linear-gradient(125deg, rgba(254,215,170,0.55) 0%, rgba(255,255,255,0.88) 65%, rgba(254,226,226,0.45) 100%)',
                }}
              >
                {draft.avatarUrl ? (
                  <img
                    src={draft.avatarUrl}
                    alt={draft.name}
                    className="h-14 w-14 shrink-0 rounded-2xl object-cover shadow-sm ring-2 ring-white"
                  />
                ) : (
                  <div
                    className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl text-[18px] font-extrabold text-white shadow-sm ring-2 ring-white"
                    style={{
                      background:
                        draft.avatarColor || 'linear-gradient(135deg, #E85D3F 0%, #E11D48 100%)',
                    }}
                  >
                    {draft.initials}
                  </div>
                )}
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <h3 className="truncate text-[16px] font-extrabold text-[#1C1917]">
                      {draft.name.trim() || 'Your Name'}
                    </h3>
                    {draft.verified && (
                      <ShieldCheck className="h-4 w-4 shrink-0 text-[#0F766E]" aria-hidden="true" />
                    )}
                  </div>
                  <p className="truncate text-[12.5px] font-medium text-[#57534E]">
                    {[draft.year, draft.program, draft.occ].filter(Boolean).join(' · ') ||
                      'Select your year, programme & OCC'}
                  </p>
                </div>
              </div>

              <div className="space-y-3.5 p-5">
                <div className="flex flex-wrap items-center gap-2 text-[12px] text-[#57534E]">
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5 text-[#E85D3F]" aria-hidden="true" />
                    {draft.residence || 'Residence not selected'}
                  </span>
                  {draft.modality && (
                    <span className="rounded-full bg-orange-50 px-2 py-0.5 font-semibold text-[#C2410C]">
                      {draft.modality}
                    </span>
                  )}
                  {draft.comfortStyle && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-stone-100 px-2 py-0.5 font-semibold text-[#44403C]">
                      <Users className="h-3 w-3" aria-hidden="true" />
                      {draft.comfortStyle}
                    </span>
                  )}
                </div>

                <p className="rounded-2xl bg-[#FAF4EC] p-3 text-[13px] leading-relaxed text-[#44403C]">
                  {draft.bio.trim() || 'Add a short intro on Step 4 so matched peers can break the ice easily.'}
                </p>

                <div className="flex flex-wrap gap-1.5">
                  {draft.hobbies.slice(0, 4).map((h) => (
                    <span
                      key={h}
                      className="rounded-full bg-orange-50 px-2.5 py-0.5 text-[11.5px] font-semibold text-[#C2410C]"
                    >
                      {h}
                    </span>
                  ))}
                  {draft.courses.slice(0, 2).map((c) => (
                    <span
                      key={c}
                      className="rounded-full bg-teal-50 px-2.5 py-0.5 text-[11.5px] font-bold text-[#0F766E]"
                    >
                      {c.split(' ')[0]}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </aside>
        </div>
      )}
      {/* Live Camera Capture Modal ("Take Photo") */}
      {cameraOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/55 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="camera-modal-title"
          onKeyDown={(e) => e.key === 'Escape' && handleCloseCamera()}
        >
          <div className="bm-animate-enter w-full max-w-md overflow-hidden rounded-3xl border border-stone-200 bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-stone-100 px-5 py-4">
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-orange-50 text-[#E85D3F]">
                  <Camera className="h-4 w-4" aria-hidden="true" />
                </span>
                <div>
                  <h2 id="camera-modal-title" className="text-[16px] font-bold text-[#1C1917]">
                    Take Profile Photo
                  </h2>
                  <p className="text-[12px] text-[#78716C]">
                    Stored locally in your browser preview
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleCloseCamera}
                aria-label="Close camera modal"
                className="rounded-xl p-1.5 text-[#78716C] hover:bg-stone-100 hover:text-[#1C1917]"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <div className="p-5">
              {cameraError ? (
                <div className="space-y-4 rounded-2xl border border-orange-200 bg-orange-50/70 p-5 text-center">
                  <p className="text-[13.5px] font-medium text-[#9A3412]">{cameraError}</p>
                  <div className="flex flex-wrap items-center justify-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => {
                        handleCloseCamera()
                        fileInputRef.current?.click()
                      }}
                      className="bm-btn-primary inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-[13px] font-bold text-white"
                    >
                      <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                      Upload Photo Instead
                    </button>
                    <button
                      type="button"
                      onClick={handleCloseCamera}
                      className="rounded-full border border-stone-200 bg-white px-4 py-2 text-[13px] font-semibold text-[#57534E]"
                    >
                      Close
                    </button>
                  </div>
                </div>
              ) : capturedPreview ? (
                <div className="space-y-4 text-center">
                  <img
                    src={capturedPreview}
                    alt="Captured preview"
                    className="mx-auto h-64 w-64 rounded-3xl object-cover shadow-md ring-4 ring-orange-100"
                  />
                  <div className="flex items-center justify-center gap-3">
                    <button
                      type="button"
                      onClick={() => setCapturedPreview(null)}
                      className="inline-flex items-center gap-1.5 rounded-full border border-stone-200 bg-white px-4 py-2 text-[13.5px] font-semibold text-[#44403C] hover:bg-stone-50"
                    >
                      <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                      Retake
                    </button>
                    <button
                      type="button"
                      onClick={handleUseCapturedPhoto}
                      className="bm-btn-primary inline-flex items-center gap-1.5 rounded-full px-5 py-2 text-[13.5px] font-bold text-white"
                    >
                      <Check className="h-4 w-4" aria-hidden="true" />
                      Use This Photo
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-4 text-center">
                  <div className="relative mx-auto h-64 w-64 overflow-hidden rounded-3xl bg-stone-900 shadow-inner ring-4 ring-orange-100">
                    <video
                      ref={videoRef}
                      autoPlay
                      playsInline
                      muted
                      className="h-full w-full scale-x-[-1] object-cover"
                    />
                  </div>
                  <div className="flex items-center justify-center gap-3">
                    <button
                      type="button"
                      onClick={handleCloseCamera}
                      className="rounded-full border border-stone-200 bg-white px-4 py-2 text-[13.5px] font-semibold text-[#57534E]"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={handleCaptureFrame}
                      className="bm-btn-primary inline-flex items-center gap-1.5 rounded-full px-5 py-2 text-[13.5px] font-bold text-white"
                    >
                      <Camera className="h-4 w-4" aria-hidden="true" />
                      Capture Photo
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
