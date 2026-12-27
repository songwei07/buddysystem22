import { useEffect, useId, useMemo, useRef, useState } from 'react'
import {
  Calendar,
  Check,
  Clock,
  EyeOff,
  GitCompareArrows,
  Globe,
  Laptop,
  MapPin,
  Send,
  ShieldAlert,
  Sparkles,
  Users,
  X,
} from 'lucide-react'
import {
  BuddyCandidate,
  ChatThread,
  CompatibilityBreakdown,
  Modality,
  OCC,
  SlotId,
  StudyCircle,
  UserProfile,
} from '../types'
import { ALL_COURSES } from '../data/mockData'
import { formatSlotLabel, generateIcebreakers } from '../engine/matching'

const DAY_INDEX: Record<string, number> = {
  Sun: 0,
  Mon: 1,
  Tue: 2,
  Wed: 3,
  Thu: 4,
  Fri: 5,
  Sat: 6,
}

function toIsoDate(d: Date): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

function getNextDateForWeekday(dayName?: string): string {
  const base = new Date()
  if (!dayName || DAY_INDEX[dayName] === undefined) {
    base.setDate(base.getDate() + 1)
    return toIsoDate(base)
  }
  const target = DAY_INDEX[dayName]
  const diff = (target - base.getDay() + 7) % 7 || 7
  base.setDate(base.getDate() + diff)
  return toIsoDate(base)
}

function parseInitialDateTime(label: string): { date: string; time: string } {
  const dayMatch = label.match(/\b(Mon|Tue|Wed|Thu|Fri|Sat|Sun)\b/i)
  const dayKey = dayMatch
    ? dayMatch[1].charAt(0).toUpperCase() + dayMatch[1].slice(1, 3).toLowerCase()
    : undefined
  const date = getNextDateForWeekday(dayKey)

  const lower = label.toLowerCase()
  let time = '14:00'
  if (lower.includes('morning')) time = '09:30'
  else if (lower.includes('early pm') || lower.includes('12 pm') || lower.includes('12:00'))
    time = '12:30'
  else if (lower.includes('late pm') || lower.includes('2 pm') || lower.includes('3 pm'))
    time = '15:00'
  else if (lower.includes('evening') || lower.includes('5 pm')) time = '17:30'
  else if (lower.includes('night') || lower.includes('7 pm') || lower.includes('8 pm'))
    time = '20:00'
  else {
    const tMatch = label.match(/(\d{1,2}):(\d{2})\s*(AM|PM)/i)
    if (tMatch) {
      let hh = Number(tMatch[1])
      const mm = tMatch[2]
      const ap = tMatch[3].toUpperCase()
      if (ap === 'PM' && hh < 12) hh += 12
      if (ap === 'AM' && hh === 12) hh = 0
      time = `${String(hh).padStart(2, '0')}:${mm}`
    }
  }
  return { date, time }
}

function formatReadableDateTime(dateIso: string, time24: string, durationMins: number): string {
  const [y, m, d] = dateIso.split('-').map(Number)
  const [hh, mm] = time24.split(':').map(Number)
  if (!y || !m || !d || Number.isNaN(hh) || Number.isNaN(mm)) return `${dateIso} · ${time24}`
  const start = new Date(y, m - 1, d, hh, mm)
  const end = new Date(start.getTime() + durationMins * 60000)
  const dayPart = start.toLocaleDateString('en-MY', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  })
  const fmtTime = (dt: Date) =>
    dt.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true })
  return `${dayPart} · ${fmtTime(start)} – ${fmtTime(end)}`
}

const VENUE_PRESETS: Record<Modality, string[]> = {
  'In-Person': [
    'FSKTM Block A Study Lounge',
    'UM Central Library Level 3',
    'KPS Cafe / Varsity Lake',
    'UM Sports Centre',
  ],
  Hybrid: [
    'FSKTM Block A Lounge + Discord',
    'UM Central Library L3 + Meet',
    'KPS Cafe + Voice Call',
  ],
  Online: ['Discord Study Voice', 'Google Meet', 'Microsoft Teams'],
}

const SESSION_TITLE_PRESETS = [
  'WIA2010 Study Sprint',
  'Coffee & Notes Catch-up',
  'Assignment Lab Prep',
  'Badminton / Campus Hangout',
]

function ModalShell({
  title,
  subtitle,
  onClose,
  children,
  footer,
  maxWidth = 'max-w-xl',
}: {
  title: string
  subtitle?: string
  onClose: () => void
  children: React.ReactNode
  footer: React.ReactNode
  maxWidth?: string
}) {
  const titleId = useId()
  const panelRef = useRef<HTMLDivElement>(null)
  const previousFocusRef = useRef<HTMLElement | null>(null)

  useEffect(() => {
    previousFocusRef.current = document.activeElement as HTMLElement | null
    panelRef.current?.focus()
    return () => {
      previousFocusRef.current?.focus()
    }
  }, [])

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-stone-950/50 p-0 sm:items-center sm:p-4"
      onKeyDown={(e) => {
        if (e.key === 'Escape') {
          e.stopPropagation()
          onClose()
        }
      }}
    >
      <div
        ref={panelRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className={`bm-animate-enter flex max-h-[92vh] w-full ${maxWidth} flex-col overflow-hidden rounded-t-3xl border border-stone-200 bg-white text-[#1C1917] shadow-2xl focus:outline-none sm:max-h-[90vh] sm:rounded-3xl`}
      >
        <div className="flex shrink-0 items-start justify-between gap-3 border-b border-stone-100 px-5 py-4 sm:px-6">
          <div>
            <h2 id={titleId} className="text-[18px] font-extrabold tracking-tight text-[#1C1917]">
              {title}
            </h2>
            {subtitle && <p className="mt-0.5 text-[13px] text-[#78716C]">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="rounded-full p-1.5 text-[#78716C] transition-colors hover:bg-stone-100 hover:text-[#1C1917]"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-4 sm:px-6 sm:py-5">{children}</div>

        <div className="flex shrink-0 flex-wrap items-center justify-end gap-2.5 border-t border-stone-100 bg-[#FAF4EC] px-5 py-3.5 sm:px-6">
          {footer}
        </div>
      </div>
    </div>
  )
}

export function PairUpModal({
  user,
  buddy,
  breakdown,
  onClose,
  onConfirm,
}: {
  user: UserProfile
  buddy: BuddyCandidate
  breakdown: CompatibilityBreakdown
  onClose: () => void
  onConfirm: (payload: {
    purpose: string
    icebreaker: string
    proposedSlot?: SlotId
    proposedVenue: string
    anonymousMode: boolean
  }) => void
}) {
  const aiPrompts = generateIcebreakers(user, buddy, breakdown)
  const [purpose, setPurpose] = useState('')
  const [icebreaker, setIcebreaker] = useState('')
  const [selectedSlot, setSelectedSlot] = useState<string>('')
  const [venue, setVenue] = useState(
    buddy.modality === 'Online' ? 'Discord / MS Teams' : 'FSKTM Block A Study Area',
  )
  const [anonymousMode, setAnonymousMode] = useState(false)

  return (
    <ModalShell
      title={`Start with an Icebreaker · ${buddy.name}`}
      subtitle={`${breakdown.overall}% Match · ${buddy.year} ${buddy.program} (${buddy.occ})`}
      onClose={onClose}
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-[15px] font-semibold text-[#57534E] hover:border-slate-400"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={!purpose || !icebreaker.trim()}
            onClick={() =>
              onConfirm({
                purpose,
                icebreaker: icebreaker.trim(),
                proposedSlot: selectedSlot ? (selectedSlot as SlotId) : undefined,
                proposedVenue: venue,
                anonymousMode,
              })
            }
            className="inline-flex items-center gap-2 rounded-xl bg-[#E85D3F] px-5 py-2.5 text-[15px] font-bold text-white transition-colors hover:bg-[#C2410C] disabled:opacity-40"
          >
            <Send className="h-4 w-4" aria-hidden="true" />
            Send Pair Request
          </button>
        </>
      }
    >
      <div className="space-y-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <label className="block space-y-1.5">
            <span className="text-[14px] font-bold text-[#292524]">Pairing Goal</span>
            <select
              value={purpose}
              onChange={(e) => setPurpose(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-[#FAF4EC] px-3.5 py-2.5 text-[15px] text-[#1C1917]"
            >
              <option value="">Choose pairing goal...</option>
              <option value="WIA2010 Study Buddy">WIA2010 Study Buddy</option>
              <option value="Assignment Group Partner">Assignment Group Partner</option>
              <option value="Campus Interest Buddy">Campus Interest Buddy</option>
              <option value="PEKOM Outing Companion">PEKOM Outing Companion</option>
            </select>
          </label>

          <label className="block space-y-1.5">
            <span className="text-[14px] font-bold text-[#292524]">Suggested Mutual Slot</span>
            <select
              value={selectedSlot}
              onChange={(e) => setSelectedSlot(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-[#FAF4EC] px-3.5 py-2.5 text-[15px] text-[#1C1917]"
            >
              <option value="">Decide later in chat</option>
              {breakdown.mutualSlots.map((slot) => (
                <option key={slot} value={slot}>
                  {formatSlotLabel(slot)}
                </option>
              ))}
            </select>
          </label>
        </div>

        <label className="block space-y-1.5">
          <span className="text-[14px] font-bold text-[#292524]">Suggested Spot / Mode</span>
          <input
            type="text"
            value={venue}
            onChange={(e) => setVenue(e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-[#FAF4EC] px-3.5 py-2.5 text-[15px] text-[#1C1917]"
          />
        </label>

        <div className="space-y-2.5">
          <span className="inline-flex items-center gap-1.5 text-[14px] font-bold text-[#C2410C]">
            <Sparkles className="h-4 w-4" aria-hidden="true" />
            AI-Generated Low-Pressure Icebreakers (Click to pick and edit)
          </span>
          <div className="space-y-2">
            {aiPrompts.map((p, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => setIcebreaker(p)}
                className={`block w-full rounded-xl border p-3 text-left text-[14px] leading-relaxed transition-colors ${
                  icebreaker === p
                    ? 'border-[#E85D3F] bg-orange-50 text-[#9A3412]'
                    : 'border-slate-200 bg-[#FAF4EC] text-[#44403C] hover:border-orange-300'
                }`}
              >
                {p}
              </button>
            ))}
          </div>

          <textarea
            aria-label="Icebreaker message"
            rows={3}
            value={icebreaker}
            onChange={(e) => setIcebreaker(e.target.value)}
            placeholder="Write or customize your intro message"
            className="w-full rounded-xl border border-slate-200 bg-white p-3.5 text-[15px] text-[#1C1917] focus:border-[#E85D3F] focus:outline-none"
          />
        </div>

        {buddy.anonymousFriendly && (
          <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 bg-[#FAF4EC] p-4">
            <input
              type="checkbox"
              checked={anonymousMode}
              onChange={(e) => setAnonymousMode(e.target.checked)}
              className="mt-1 h-4 w-4 accent-[#E85D3F]"
            />
            <div className="text-[14px]">
              <span className="inline-flex items-center gap-1.5 font-bold text-[#1C1917]">
                <EyeOff className="h-4 w-4 text-[#E85D3F]" aria-hidden="true" />
                Send as Anonymous First Intro
              </span>
              <p className="mt-0.5 text-[#57534E]">
                Shares your OCC, hobbies, and compatibility score first — reveals your full name
                once accepted.
              </p>
            </div>
          </label>
        )}
      </div>
    </ModalShell>
  )
}

export function CompareBuddiesModal({
  items,
  onClose,
  onChoosePair,
}: {
  items: { buddy: BuddyCandidate; score: CompatibilityBreakdown }[]
  onClose: () => void
  onChoosePair: (buddy: BuddyCandidate) => void
}) {
  return (
    <ModalShell
      title="Side-by-Side Buddy Comparison"
      subtitle="Compare sub-scores, shared hobbies, and overlapping free slots before pairing."
      onClose={onClose}
      maxWidth="max-w-3xl"
      footer={
        <button
          type="button"
          onClick={onClose}
          className="rounded-xl bg-[#1C1917] px-5 py-2.5 text-[15px] font-bold text-white"
        >
          Done Comparing
        </button>
      }
    >
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        {items.map(({ buddy, score }) => (
          <div
            key={buddy.id}
            className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-[#FAF4EC] p-5"
          >
            <div>
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-3">
                  <div
                    className="flex h-11 w-11 items-center justify-center rounded-xl text-[15px] font-bold"
                    style={{ backgroundColor: buddy.avatarBg, color: buddy.avatarFg }}
                  >
                    {buddy.initials}
                  </div>
                  <div>
                    <div className="text-[18px] font-bold text-[#1C1917]">{buddy.name}</div>
                    <div className="text-[13px] text-[#57534E]">
                      {buddy.year} · {buddy.occ} · {buddy.country}
                    </div>
                  </div>
                </div>
                <span className="rounded-xl bg-orange-50 px-3 py-1 text-[18px] font-extrabold tabular-nums text-[#E85D3F]">
                  {score.overall}%
                </span>
              </div>

              <div className="mt-4 space-y-2.5 text-[15px]">
                {[
                  { label: 'Hobbies', v: score.hobbies },
                  { label: 'Timetable', v: score.timetable },
                  { label: 'Course / OCC', v: score.courseOcc },
                  { label: 'Comfort & Area', v: score.comfortLocation },
                ].map((row) => (
                  <div key={row.label} className="flex items-center justify-between">
                    <span className="text-[#57534E]">{row.label}</span>
                    <span className="font-bold tabular-nums text-[#1C1917]">{row.v}%</span>
                  </div>
                ))}
              </div>

              <div className="mt-4 border-t border-slate-200 pt-3 text-[14px]">
                <div className="font-bold text-[#1C1917]">Shared Hobbies</div>
                <p className="mt-0.5 text-[#57534E]">
                  {score.sharedHobbies.length > 0 ? score.sharedHobbies.join(', ') : 'None directly'}
                </p>
                <div className="mt-2.5 font-bold text-[#1C1917]">
                  Overlapping Free Slots ({score.mutualSlots.length})
                </div>
                <p className="mt-0.5 text-[#0F766E]">
                  {score.mutualSlots.slice(0, 3).map(formatSlotLabel).join(' · ') || 'None'}
                </p>
                <div className="mt-2.5 font-bold text-[#1C1917]">Pace &amp; Mode</div>
                <p className="mt-0.5 text-[#57534E]">
                  {buddy.comfortStyle} · {buddy.modality} · {buddy.residence}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => onChoosePair(buddy)}
              className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#E85D3F] px-4 py-2.5 text-[15px] font-bold text-white transition-colors hover:bg-[#C2410C]"
            >
              <GitCompareArrows className="h-4 w-4" aria-hidden="true" />
              Pair with {buddy.name.split(' ')[0]}
            </button>
          </div>
        ))}
      </div>
    </ModalShell>
  )
}

export function CreateCircleModal({
  user,
  onClose,
  onCreate,
}: {
  user: UserProfile
  onClose: () => void
  onCreate: (circle: StudyCircle) => void
}) {
  const initialModality: Modality = user.modality || 'Hybrid'
  const [name, setName] = useState('')
  const [course, setCourse] = useState(user.courses[0] ?? ALL_COURSES[0])
  const [occ, setOcc] = useState<OCC | 'Cross-OCC'>(user.occ || 'OCC 2')
  const [goal, setGoal] = useState<StudyCircle['goal']>('Assignment Group')
  const [modality, setModality] = useState<Modality>(initialModality)
  const [venue, setVenue] = useState(VENUE_PRESETS[initialModality][0])
  const [sessionDate, setSessionDate] = useState(() => getNextDateForWeekday('Thu'))
  const [sessionTime, setSessionTime] = useState('16:00')
  const [maxMembers, setMaxMembers] = useState(4)
  const [description, setDescription] = useState('')
  const [error, setError] = useState('')

  const formattedTarget = useMemo(
    () => formatReadableDateTime(sessionDate, sessionTime, 60),
    [sessionDate, sessionTime],
  )

  const handleSubmit = () => {
    if (!name.trim() || !description.trim()) {
      setError('Enter both a circle name and a short description before creating.')
      return
    }
    const newCircle: StudyCircle = {
      id: `sc-${Date.now()}`,
      name: name.trim(),
      course,
      occ,
      goal,
      modality,
      venue: venue.trim() || 'FSKTM Block A',
      description: description.trim(),
      members: [
        {
          name: user.name.trim() || 'You',
          initials: user.initials && user.initials !== '?' ? user.initials : 'ME',
          role: 'Circle Lead',
          avatarBg: '#FED7AA',
          avatarFg: '#9A3412',
        },
      ],
      maxMembers,
      joined: true,
      attendance: 'going',
      completedSessions: 0,
      scheduleSlots: user.availability.slice(0, 3),
      nextSession: formattedTarget,
      tags: [goal, modality],
      hostBuddyId: 'b-maya',
    }
    onCreate(newCircle)
  }

  return (
    <ModalShell
      title="Create a New Study Circle"
      subtitle="Form a focused 3–5 person academic buddy group with an instant group chat."
      onClose={onClose}
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full border border-stone-200 bg-white px-4 py-2 text-[13.5px] font-semibold text-[#57534E] hover:bg-stone-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            className="bm-btn-primary inline-flex items-center gap-2 rounded-full px-5 py-2 text-[13.5px] font-bold text-white"
          >
            <Users className="h-4 w-4" aria-hidden="true" />
            Create Circle
          </button>
        </>
      }
    >
      <div className="space-y-4">
        {error && (
          <div
            id="circle-form-error"
            role="alert"
            className="rounded-2xl border border-red-200 bg-red-50 px-4 py-2.5 text-[13px] font-semibold text-red-700"
          >
            {error}
          </div>
        )}

        <div>
          <label htmlFor="circle-name" className="block text-[13px] font-bold text-[#292524]">
            Circle Name <span aria-hidden="true">*</span>
          </label>
          <input
            id="circle-name"
            type="text"
            required
            aria-required="true"
            aria-invalid={!!error && !name.trim()}
            aria-describedby={error ? 'circle-form-error' : undefined}
            value={name}
            onChange={(e) => {
              setName(e.target.value)
              if (error) setError('')
            }}
            placeholder="e.g. WIA2010 Usability & Prototype Squad"
            className="mt-1.5 w-full rounded-xl border border-stone-200 bg-[#FAF7F2] px-3.5 py-2.5 text-[14.5px] text-[#1C1917] focus:border-[#E85D3F] focus:bg-white focus:outline-none"
          />
        </div>

        {/* Course & Goal */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor="circle-course" className="block text-[13px] font-bold text-[#292524]">
              FSKTM Course
            </label>
            <select
              id="circle-course"
              value={course}
              onChange={(e) => setCourse(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-stone-200 bg-[#FAF7F2] px-3 py-2.5 text-[14px] text-[#1C1917] focus:border-[#E85D3F] focus:bg-white focus:outline-none"
            >
              {ALL_COURSES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div>
            <span className="block text-[13px] font-bold text-[#292524]">Group Goal</span>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {(['Assignment Group', 'Exam Revision', 'Weekly Study Circle'] as const).map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => setGoal(g)}
                  className={`rounded-full border px-2.5 py-1.5 text-[12px] font-semibold transition-colors ${
                    goal === g
                      ? 'border-[#E85D3F] bg-[#E85D3F] text-white'
                      : 'border-stone-200 bg-white text-[#44403C] hover:border-orange-300'
                  }`}
                >
                  {g.replace(' Study Circle', '')}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* OCC Scope + Size */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <span className="block text-[13px] font-bold text-[#292524]">OCC Scope</span>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {(['OCC 1', 'OCC 2', 'OCC 3', 'OCC 4', 'Cross-OCC'] as const).map((o) => (
                <button
                  key={o}
                  type="button"
                  onClick={() => setOcc(o)}
                  className={`rounded-full border px-2.5 py-1 text-[12px] font-semibold transition-colors ${
                    occ === o
                      ? 'border-[#E85D3F] bg-orange-50 text-[#C2410C]'
                      : 'border-stone-200 bg-white text-[#57534E] hover:border-orange-300'
                  }`}
                >
                  {o}
                </button>
              ))}
            </div>
          </div>

          <div>
            <span className="block text-[13px] font-bold text-[#292524]">Mode &amp; Max Size</span>
            <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
              {(['In-Person', 'Hybrid', 'Online'] as Modality[]).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => {
                    setModality(m)
                    setVenue(VENUE_PRESETS[m][0])
                  }}
                  className={`rounded-full border px-2.5 py-1 text-[12px] font-semibold transition-colors ${
                    modality === m
                      ? 'border-[#0F766E] bg-[#0F766E] text-white'
                      : 'border-stone-200 bg-white text-[#57534E] hover:border-teal-300'
                  }`}
                >
                  {m}
                </button>
              ))}
              <select
                aria-label="Max Members"
                value={maxMembers}
                onChange={(e) => setMaxMembers(Number(e.target.value))}
                className="rounded-full border border-stone-200 bg-[#FAF7F2] px-2.5 py-1 text-[12px] font-bold text-[#1C1917]"
              >
                <option value={3}>3 ppl</option>
                <option value={4}>4 ppl</option>
                <option value={5}>5 ppl</option>
              </select>
            </div>
          </div>
        </div>

        {/* Real First-Session Date & Time Picker */}
        <div className="rounded-2xl border border-stone-200/80 bg-[#FAF4EC] p-3.5">
          <span className="inline-flex items-center gap-1.5 text-[12.5px] font-bold text-[#292524]">
            <Calendar className="h-3.5 w-3.5 text-[#E85D3F]" aria-hidden="true" />
            First Target Session
          </span>
          <div className="mt-2 grid grid-cols-2 gap-2.5">
            <input
              type="date"
              aria-label="Target session date"
              value={sessionDate}
              onChange={(e) => setSessionDate(e.target.value)}
              className="rounded-xl border border-stone-200 bg-white px-3 py-2 text-[13.5px] font-semibold text-[#1C1917] focus:border-[#E85D3F] focus:outline-none"
            />
            <input
              type="time"
              aria-label="Target session start time"
              value={sessionTime}
              onChange={(e) => setSessionTime(e.target.value)}
              className="rounded-xl border border-stone-200 bg-white px-3 py-2 text-[13.5px] font-semibold text-[#1C1917] focus:border-[#E85D3F] focus:outline-none"
            />
          </div>
        </div>

        {/* Venue with Quick Chips */}
        <div>
          <label htmlFor="circle-venue" className="block text-[13px] font-bold text-[#292524]">
            Preferred Spot / Room Link
          </label>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            {VENUE_PRESETS[modality].map((spot) => (
              <button
                key={spot}
                type="button"
                onClick={() => setVenue(spot)}
                className={`rounded-full border px-2.5 py-1 text-[11.5px] font-semibold transition-colors ${
                  venue === spot
                    ? 'border-[#E85D3F] bg-orange-50 text-[#C2410C]'
                    : 'border-stone-200 bg-white text-[#57534E] hover:border-orange-300'
                }`}
              >
                {spot}
              </button>
            ))}
          </div>
          <input
            id="circle-venue"
            type="text"
            value={venue}
            onChange={(e) => setVenue(e.target.value)}
            className="mt-2 w-full rounded-xl border border-stone-200 bg-[#FAF7F2] px-3.5 py-2 text-[14px] text-[#1C1917] focus:border-[#E85D3F] focus:bg-white focus:outline-none"
          />
        </div>

        <div>
          <label htmlFor="circle-desc" className="block text-[13px] font-bold text-[#292524]">
            Short Description <span aria-hidden="true">*</span>
          </label>
          <textarea
            id="circle-desc"
            required
            aria-required="true"
            aria-invalid={!!error && !description.trim()}
            aria-describedby={error ? 'circle-form-error' : undefined}
            rows={2}
            value={description}
            onChange={(e) => {
              setDescription(e.target.value)
              if (error) setError('')
            }}
            placeholder="Describe your study pace, goals, and what kind of buddies fit well..."
            className="mt-1.5 w-full rounded-xl border border-stone-200 bg-[#FAF7F2] p-3 text-[14px] text-[#1C1917] focus:border-[#E85D3F] focus:bg-white focus:outline-none"
          />
        </div>
      </div>
    </ModalShell>
  )
}

export function ProposeSessionModal({
  threads,
  initialTitle,
  initialDateLabel,
  initialVenue,
  initialModality,
  defaultThreadId,
  onClose,
  onConfirm,
}: {
  threads: ChatThread[]
  initialTitle: string
  initialDateLabel: string
  initialVenue: string
  initialModality: Modality
  defaultThreadId?: string
  onClose: () => void
  onConfirm: (payload: {
    threadId: string
    title: string
    dateLabel: string
    venue: string
    modality: Modality
    note: string
  }) => void
}) {
  const parsed = useMemo(() => parseInitialDateTime(initialDateLabel), [initialDateLabel])
  const [threadId, setThreadId] = useState(defaultThreadId ?? threads[0]?.id ?? '')
  const [title, setTitle] = useState(initialTitle)
  const [sessionDate, setSessionDate] = useState(parsed.date)
  const [sessionTime, setSessionTime] = useState(parsed.time)
  const [durationMins, setDurationMins] = useState(60)
  const [venue, setVenue] = useState(initialVenue)
  const [modality, setModality] = useState<Modality>(initialModality)
  const [note, setNote] = useState(
    'Spotted a mutual free slot — want to lock this in? Tap Count Me In if this works!',
  )

  const formattedDateLabel = useMemo(
    () => formatReadableDateTime(sessionDate, sessionTime, durationMins),
    [sessionDate, sessionTime, durationMins],
  )

  const selectedThread = threads.find((t) => t.id === threadId) ?? threads[0]

  const quickDays = useMemo(() => {
    const out: { label: string; iso: string }[] = []
    const now = new Date()
    for (let i = 0; i < 6; i++) {
      const d = new Date(now)
      d.setDate(now.getDate() + i)
      const label =
        i === 0
          ? 'Today'
          : i === 1
            ? 'Tomorrow'
            : d.toLocaleDateString('en-US', { weekday: 'short', day: 'numeric' })
      out.push({ label, iso: toIsoDate(d) })
    }
    return out
  }, [])

  return (
    <ModalShell
      title="Propose Buddy Session / Outing"
      subtitle="Pick a real date, time, and campus spot — sends a 1-tap RSVP card to chat."
      onClose={onClose}
      maxWidth="max-w-2xl"
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full border border-stone-200 bg-white px-4 py-2 text-[13.5px] font-semibold text-[#57534E] hover:bg-stone-50"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={threads.length === 0 || !threadId || !title.trim()}
            onClick={() =>
              onConfirm({
                threadId,
                title: title.trim(),
                dateLabel: formattedDateLabel,
                venue: venue.trim() || VENUE_PRESETS[modality][0],
                modality,
                note: note.trim(),
              })
            }
            className="bm-btn-primary inline-flex items-center gap-2 rounded-full px-5 py-2 text-[13.5px] font-bold text-white disabled:opacity-40"
          >
            <Send className="h-3.5 w-3.5" aria-hidden="true" />
            Send Proposal to Chat
          </button>
        </>
      }
    >
      {threads.length === 0 ? (
        <div className="rounded-2xl border border-stone-200 bg-[#FAF4EC] p-6 text-center text-[14px] text-[#57534E]">
          Pair with a buddy or join a Study Circle first so you have an active chat to send this
          session proposal to.
        </div>
      ) : (
        <div className="space-y-4">
          {/* 1. Visual Recipient Picker Chips (Replaces Clunky Native Select) */}
          <div>
            <span className="block text-[12.5px] font-bold tracking-wide text-[#57534E] uppercase">
              1. Send To Buddy or Circle
            </span>
            <div className="mt-2 flex gap-2 overflow-x-auto pb-1">
              {threads.map((t) => {
                const active = t.id === threadId
                return (
                  <button
                    key={t.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setThreadId(t.id)}
                    className={`flex shrink-0 items-center gap-2 rounded-2xl border px-3 py-2 text-left transition-all ${
                      active
                        ? 'border-[#E85D3F] bg-orange-50/90 shadow-xs ring-1 ring-orange-200'
                        : 'border-stone-200 bg-white hover:border-orange-300'
                    }`}
                  >
                    <span
                      className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl text-[11px] font-extrabold"
                      style={{ backgroundColor: t.avatarBg, color: t.avatarFg }}
                    >
                      {t.initials}
                    </span>
                    <div className="leading-tight">
                      <div className="max-w-[140px] truncate text-[13px] font-bold text-[#1C1917]">
                        {t.title}
                      </div>
                      <div className="text-[11px] text-[#78716C]">
                        {t.kind === 'circle' ? 'Study Circle' : '1-on-1 Buddy'}
                      </div>
                    </div>
                  </button>
                )
              })}
            </div>
          </div>

          {/* 2. Session Title + 1-Tap Quick Templates */}
          <div>
            <label
              htmlFor="propose-title"
              className="block text-[12.5px] font-bold tracking-wide text-[#57534E] uppercase"
            >
              2. Session / Activity Title
            </label>
            <input
              id="propose-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. WIA2010 Study Sprint with Maya"
              className="mt-1.5 w-full rounded-xl border border-stone-200 bg-[#FAF7F2] px-3.5 py-2.5 text-[14.5px] font-semibold text-[#1C1917] focus:border-[#E85D3F] focus:bg-white focus:outline-none"
            />
            <div className="mt-2 flex flex-wrap gap-1.5">
              {SESSION_TITLE_PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setTitle(preset)}
                  className="rounded-full border border-stone-200 bg-white px-2.5 py-1 text-[11.5px] font-semibold text-[#57534E] transition-colors hover:border-orange-300 hover:bg-orange-50/70 hover:text-[#C2410C]"
                >
                  + {preset}
                </button>
              ))}
            </div>
          </div>

          {/* 3. REAL Date Picker + Time Picker + Duration Pills */}
          <div className="rounded-2xl border border-stone-200/85 bg-[#FAF4EC] p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-[12.5px] font-bold tracking-wide text-[#57534E] uppercase">
                <Calendar className="h-3.5 w-3.5 text-[#E85D3F]" aria-hidden="true" />
                3. Date, Start Time &amp; Duration
              </span>
              <span className="rounded-full bg-white px-2.5 py-0.5 text-[12px] font-bold text-[#0F766E] ring-1 ring-teal-200/80">
                {formattedDateLabel}
              </span>
            </div>

            {/* 1-Tap Day Chips */}
            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {quickDays.map((qd) => {
                const active = sessionDate === qd.iso
                return (
                  <button
                    key={qd.iso}
                    type="button"
                    onClick={() => setSessionDate(qd.iso)}
                    className={`rounded-full px-3 py-1 text-[12px] font-bold transition-colors ${
                      active
                        ? 'bg-[#E85D3F] text-white shadow-xs'
                        : 'border border-stone-200 bg-white text-[#44403C] hover:border-orange-300'
                    }`}
                  >
                    {qd.label}
                  </button>
                )
              })}
            </div>

            {/* Real Native Date + Time Inputs + Duration Pills */}
            <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-12">
              <div className="sm:col-span-5">
                <label
                  htmlFor="propose-date"
                  className="mb-1 block text-[11.5px] font-semibold text-[#78716C]"
                >
                  Pick Calendar Date
                </label>
                <input
                  id="propose-date"
                  type="date"
                  value={sessionDate}
                  onChange={(e) => setSessionDate(e.target.value)}
                  className="w-full rounded-xl border border-stone-200 bg-white px-3 py-2 text-[14px] font-semibold text-[#1C1917] focus:border-[#E85D3F] focus:outline-none"
                />
              </div>

              <div className="sm:col-span-3">
                <label
                  htmlFor="propose-time"
                  className="mb-1 block text-[11.5px] font-semibold text-[#78716C]"
                >
                  Start Time
                </label>
                <input
                  id="propose-time"
                  type="time"
                  value={sessionTime}
                  onChange={(e) => setSessionTime(e.target.value)}
                  className="w-full rounded-xl border border-stone-200 bg-white px-3 py-2 text-[14px] font-semibold text-[#1C1917] focus:border-[#E85D3F] focus:outline-none"
                />
              </div>

              <div className="sm:col-span-4">
                <span className="mb-1 block text-[11.5px] font-semibold text-[#78716C]">
                  Duration
                </span>
                <div className="grid grid-cols-4 gap-1">
                  {[
                    { mins: 30, label: '30m' },
                    { mins: 60, label: '1h' },
                    { mins: 90, label: '1.5h' },
                    { mins: 120, label: '2h' },
                  ].map((d) => (
                    <button
                      key={d.mins}
                      type="button"
                      onClick={() => setDurationMins(d.mins)}
                      className={`rounded-xl border py-2 text-[12px] font-bold transition-colors ${
                        durationMins === d.mins
                          ? 'border-[#E85D3F] bg-[#E85D3F] text-white'
                          : 'border-stone-200 bg-white text-[#44403C] hover:border-orange-300'
                      }`}
                    >
                      {d.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* 4. Visual Mode Pills + Smart UM Venue Quick Chips */}
          <div className="space-y-2.5">
            <span className="block text-[12.5px] font-bold tracking-wide text-[#57534E] uppercase">
              4. Meetup Mode &amp; Campus Spot
            </span>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { id: 'In-Person' as Modality, icon: MapPin },
                  { id: 'Hybrid' as Modality, icon: Globe },
                  { id: 'Online' as Modality, icon: Laptop },
                ] as const
              ).map((m) => {
                const MIcon = m.icon
                const active = modality === m.id
                return (
                  <button
                    key={m.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => {
                      setModality(m.id)
                      setVenue(VENUE_PRESETS[m.id][0])
                    }}
                    className={`inline-flex items-center justify-center gap-1.5 rounded-xl border py-2 text-[13px] font-bold transition-colors ${
                      active
                        ? 'border-[#0F766E] bg-[#0F766E] text-white shadow-xs'
                        : 'border-stone-200 bg-white text-[#44403C] hover:border-teal-300'
                    }`}
                  >
                    <MIcon className="h-3.5 w-3.5" aria-hidden="true" />
                    {m.id}
                  </button>
                )
              })}
            </div>

            <div className="flex flex-wrap gap-1.5">
              {VENUE_PRESETS[modality].map((spot) => (
                <button
                  key={spot}
                  type="button"
                  onClick={() => setVenue(spot)}
                  className={`rounded-full border px-2.5 py-1 text-[11.5px] font-semibold transition-colors ${
                    venue === spot
                      ? 'border-[#E85D3F] bg-orange-50 text-[#C2410C]'
                      : 'border-stone-200 bg-white text-[#57534E] hover:border-orange-300'
                  }`}
                >
                  {spot}
                </button>
              ))}
            </div>

            <input
              type="text"
              aria-label="Campus spot or online room"
              value={venue}
              onChange={(e) => setVenue(e.target.value)}
              placeholder="Or type a custom campus spot / link..."
              className="w-full rounded-xl border border-stone-200 bg-[#FAF7F2] px-3.5 py-2 text-[14px] text-[#1C1917] focus:border-[#E85D3F] focus:bg-white focus:outline-none"
            />
          </div>

          {/* 5. Message Note + Compact Live RSVP Card Preview */}
          <div>
            <label
              htmlFor="propose-note"
              className="block text-[12.5px] font-bold tracking-wide text-[#57534E] uppercase"
            >
              5. Friendly Note (Optional)
            </label>
            <textarea
              id="propose-note"
              rows={2}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-stone-200 bg-[#FAF7F2] p-3 text-[13.5px] leading-snug text-[#1C1917] focus:border-[#E85D3F] focus:bg-white focus:outline-none"
            />
          </div>

          {/* Live Invite Summary Preview */}
          {selectedThread && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-teal-200/80 bg-teal-50/55 px-4 py-2.5 text-[12.5px]">
              <div className="min-w-0">
                <span className="font-bold text-[#0F766E]">
                  RSVP card preview → {selectedThread.title}
                </span>
                <p className="truncate text-[#44403C]">
                  <Clock className="mr-1 inline h-3.5 w-3.5 text-[#0F766E]" aria-hidden="true" />
                  {formattedDateLabel} · {venue || VENUE_PRESETS[modality][0]} ({modality})
                </p>
              </div>
              <span className="shrink-0 rounded-full bg-[#0F766E] px-2.5 py-0.5 text-[11px] font-bold text-white">
                Count Me In
              </span>
            </div>
          )}
        </div>
      )}
    </ModalShell>
  )
}

export function SafetyModal({
  thread,
  onClose,
  onSubmitAction,
}: {
  thread: ChatThread
  onClose: () => void
  onSubmitAction: (action: 'unpair' | 'block_report', reason: string) => void
}) {
  const [action, setAction] = useState<'unpair' | 'block_report'>('unpair')
  const [reason, setReason] = useState('Schedule or study pace did not match')

  return (
    <ModalShell
      title={`Safety & Comfort Controls · ${thread.title}`}
      subtitle="Quietly unpair or report and block this account immediately."
      onClose={onClose}
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-[15px] font-semibold text-[#57534E]"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => onSubmitAction(action, reason)}
            className="inline-flex items-center gap-2 rounded-xl bg-red-600 px-5 py-2.5 text-[15px] font-bold text-white transition-colors hover:bg-red-700"
          >
            {action === 'unpair' ? (
              <Check className="h-4 w-4" aria-hidden="true" />
            ) : (
              <ShieldAlert className="h-4 w-4" aria-hidden="true" />
            )}
            {action === 'unpair' ? 'Confirm Quiet Unpair' : 'Block & Submit Report'}
          </button>
        </>
      }
    >
      <div className="space-y-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <button
            type="button"
            aria-pressed={action === 'unpair'}
            onClick={() => setAction('unpair')}
            className={`rounded-2xl border p-4 text-left transition-colors ${
              action === 'unpair'
                ? 'border-[#E85D3F] bg-orange-50/80'
                : 'border-slate-200 bg-[#FAF4EC]'
            }`}
          >
            <div className="text-[16px] font-bold text-[#1C1917]">Quietly Unpair</div>
            <p className="mt-1 text-[14px] text-[#57534E]">
              Ends the match respectfully and signals the AI to suggest better-fitting buddies next.
            </p>
          </button>

          <button
            type="button"
            aria-pressed={action === 'block_report'}
            onClick={() => setAction('block_report')}
            className={`rounded-2xl border p-4 text-left transition-colors ${
              action === 'block_report'
                ? 'border-red-300 bg-red-50'
                : 'border-slate-200 bg-[#FAF4EC]'
            }`}
          >
            <div className="text-[16px] font-bold text-red-700">Block &amp; Report</div>
            <p className="mt-1 text-[14px] text-[#57534E]">
              Removes the chat, hides your profile, and logs a safety report for FSKTM moderation.
            </p>
          </button>
        </div>

        <label className="block space-y-1.5">
          <span className="text-[14px] font-bold text-[#292524]">Reason</span>
          <select
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-[#FAF4EC] px-3.5 py-2.5 text-[15px] text-[#1C1917]"
          >
            <option value="Schedule or study pace did not match">
              Schedule or study pace did not match
            </option>
            <option value="Unresponsive / inactive">Unresponsive / inactive</option>
            <option value="Made me feel uncomfortable">Made me feel uncomfortable</option>
            <option value="Spam or inappropriate messages">Spam or inappropriate messages</option>
          </select>
        </label>
      </div>
    </ModalShell>
  )
}
