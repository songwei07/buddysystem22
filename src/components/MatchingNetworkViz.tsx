import { useMemo, useState } from 'react'
import { ArrowUpRight, CalendarClock, Globe, Info, ShieldCheck } from 'lucide-react'
import { BuddyCandidate, CompatibilityBreakdown, UserProfile } from '../types'

interface ScoredBuddy {
  buddy: BuddyCandidate
  score: CompatibilityBreakdown
}

interface MatchingNetworkVizProps {
  user: UserProfile
  scoredBuddies: ScoredBuddy[]
  onPairBuddy: (buddy: BuddyCandidate) => void
  onJumpSchedule: (buddyId: string) => void
}

type MapFilter = 'all' | 'same_occ' | 'high_slots'

const COUNTRY_CODE: Record<string, string> = {
  Malaysia: 'MY',
  Indonesia: 'ID',
  Singapore: 'SG',
  China: 'CN',
  Bangladesh: 'BD',
  India: 'IN',
}

/**
 * Computes perfectly symmetrical node coordinates around the central UM KL hub (50, 50)
 * for ANY filtered count (1–6), preventing left-side clustering on "Same OCC".
 */
function getBalancedPositions(count: number): { x: number; y: number; qx: number; qy: number }[] {
  const presets: Record<number, { x: number; y: number }[]> = {
    1: [{ x: 50, y: 18 }],
    2: [
      { x: 20, y: 50 },
      { x: 80, y: 50 },
    ],
    3: [
      { x: 22, y: 24 },
      { x: 78, y: 24 },
      { x: 50, y: 84 },
    ],
    4: [
      { x: 22, y: 23 },
      { x: 78, y: 23 },
      { x: 78, y: 80 },
      { x: 22, y: 80 },
    ],
    5: [
      { x: 50, y: 16 },
      { x: 83, y: 38 },
      { x: 72, y: 82 },
      { x: 28, y: 82 },
      { x: 17, y: 38 },
    ],
    6: [
      { x: 22, y: 20 },
      { x: 78, y: 20 },
      { x: 86, y: 53 },
      { x: 76, y: 83 },
      { x: 24, y: 83 },
      { x: 14, y: 53 },
    ],
  }

  const pts = presets[Math.min(6, Math.max(1, count))] ?? presets[6]
  return pts.map((pt) => {
    const mx = (50 + pt.x) / 2
    const my = (50 + pt.y) / 2
    // Gentle perpendicular curve offset so flight arcs look organic and never overlap center
    const dx = pt.x - 50
    const dy = pt.y - 50
    return {
      x: pt.x,
      y: pt.y,
      qx: mx - dy * 0.14,
      qy: my + dx * 0.14,
    }
  })
}

// Stylized crisp dotted world continents coordinates (viewBox 0 0 100 60)
const WORLD_DOTS: [number, number][] = [
  // North America
  [12, 16], [15, 14], [18, 13], [21, 14], [24, 15], [27, 17],
  [14, 19], [17, 18], [20, 18], [23, 19], [26, 20],
  [16, 22], [19, 22], [22, 23], [24, 25], [21, 26], [23, 28],
  // South America
  [27, 33], [30, 34], [32, 36], [34, 39], [28, 37], [31, 39],
  [29, 42], [32, 43], [30, 46], [29, 49], [28, 52],
  // Europe
  [45, 14], [48, 13], [51, 13], [54, 14], [57, 15],
  [46, 17], [49, 17], [52, 17], [55, 18], [48, 20], [51, 20], [54, 21],
  // Africa
  [46, 25], [49, 24], [52, 24], [55, 25], [58, 27],
  [47, 28], [50, 28], [53, 29], [56, 30], [59, 31],
  [49, 32], [52, 33], [55, 34], [57, 36],
  [51, 37], [54, 38], [56, 40], [52, 42], [55, 43], [53, 46],
  // Asia + Middle East + India + China + SEA
  [60, 14], [64, 13], [68, 13], [72, 14], [76, 15], [80, 16], [84, 17],
  [61, 18], [65, 17], [69, 17], [73, 18], [77, 19], [81, 20], [85, 21],
  [62, 22], [66, 21], [70, 21], [74, 22], [78, 23], [82, 24], [86, 25],
  [64, 26], [68, 26], [71, 27], [75, 27], [79, 27], [83, 28],
  [69, 30], [72, 31], [76, 31], [79, 32], [82, 33],
  // Southeast Asia / Malaysia Hub Cluster
  [77, 35], [79, 36], [82, 36], [84, 37], [80, 38], [83, 39],
  // Australia
  [81, 44], [84, 43], [87, 44], [90, 46],
  [82, 47], [85, 47], [88, 48], [84, 50], [87, 50],
]

export function MatchingNetworkViz({
  user,
  scoredBuddies,
  onPairBuddy,
  onJumpSchedule,
}: MatchingNetworkVizProps) {
  const [mapFilter, setMapFilter] = useState<MapFilter>('all')

  const displayedNodes = useMemo(() => {
    const base = scoredBuddies.slice(0, 6)
    if (mapFilter === 'same_occ') {
      const same = scoredBuddies.filter((item) => item.buddy.occ === user.occ).slice(0, 6)
      return same.length > 0 ? same : base
    }
    if (mapFilter === 'high_slots') {
      return [...scoredBuddies]
        .sort((a, b) => b.score.mutualSlots.length - a.score.mutualSlots.length)
        .slice(0, 6)
    }
    return base
  }, [scoredBuddies, mapFilter, user.occ])

  const positions = useMemo(
    () => getBalancedPositions(displayedNodes.length),
    [displayedNodes.length],
  )

  const [activeId, setActiveId] = useState<string>('')

  const activeItem = activeId
    ? displayedNodes.find((item) => item.buddy.id === activeId) ?? null
    : null

  return (
    <div className="bm-topology-canvas flex flex-col justify-between overflow-hidden rounded-3xl p-4 sm:p-5">
      {/* Header + Interactive Map Filter Pills */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-stone-200/75 pb-3.5">
        <div>
          <div className="flex items-center gap-2">
            <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-orange-100 text-[#E85D3F]">
              <Globe className="h-3.5 w-3.5" aria-hidden="true" />
            </span>
            <h2 className="text-[15px] font-extrabold tracking-tight text-[#1C1917]">
              Global Campus Pairing Map
            </h2>
          </div>
          <p className="mt-0.5 text-[12px] text-[#78716C]">
            UM FSKTM local &amp; international peers · tap any node to inspect signals
          </p>
        </div>

        <div
          role="group"
          aria-label="Filter pairing map view"
          className="inline-flex rounded-full border border-stone-200/90 bg-white p-0.5 text-[11.5px] font-semibold shadow-xs"
        >
          {(
            [
              { id: 'all', label: 'Top 6' },
              { id: 'same_occ', label: 'Same OCC' },
              { id: 'high_slots', label: 'Best Slots' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              aria-pressed={mapFilter === tab.id}
              onClick={() => setMapFilter(tab.id)}
              className={`rounded-full px-2.5 py-1 transition-colors ${
                mapFilter === tab.id
                  ? 'bg-[#E85D3F] text-white shadow-xs'
                  : 'text-[#57534E] hover:text-[#1C1917]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Stylized Dotted World-Map + Balanced Orbital Topology Stage */}
      <div className="relative mx-auto my-2 h-[300px] w-full max-w-[540px] sm:h-[325px]">
        {/* Crisp Vector Dotted World Map & Latitude Meridians Backdrop */}
        <svg
          viewBox="0 0 100 60"
          preserveAspectRatio="xMidYMid meet"
          className="pointer-events-none absolute inset-0 h-full w-full"
          aria-hidden="true"
        >
          {/* Subtle Globe Latitude / Longitude Meridians */}
          <g stroke="#B45309" strokeOpacity="0.1" strokeWidth="0.22" fill="none">
            <line x1="2" y1="30" x2="98" y2="30" strokeDasharray="1.2 1.2" />
            <line x1="50" y1="4" x2="50" y2="56" strokeDasharray="1.2 1.2" />
            <ellipse cx="50" cy="30" rx="46" ry="26" />
            <ellipse cx="50" cy="30" rx="28" ry="26" />
            <path d="M 8 18 Q 50 23 92 18" />
            <path d="M 8 42 Q 50 37 92 42" />
          </g>

          {/* Stylized Dotted World Continents */}
          <g fill="#78350F" fillOpacity="0.2">
            {WORLD_DOTS.map(([cx, cy], idx) => (
              <circle key={idx} cx={cx} cy={cy} r="0.72" />
            ))}
          </g>

          {/* Subtle Warm Highlight over Malaysia / SEA Region */}
          <circle cx="80" cy="36" r="4.2" fill="#E85D3F" fillOpacity="0.14" />
        </svg>

        {/* Connection Flight Arcs Overlay */}
        <svg
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          className="pointer-events-none absolute inset-0 h-full w-full"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="bm-arc-active" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#E85D3F" />
              <stop offset="100%" stopColor="#E11D48" />
            </linearGradient>
          </defs>

          <circle
            cx="50"
            cy="50"
            r="24"
            fill="none"
            stroke="rgba(232, 93, 63, 0.14)"
            strokeWidth="0.32"
          />

          {/* Curved Flight Arcs from UM KL Hub (50,50) to Symmetrical Peer Nodes */}
          {displayedNodes.map((item, idx) => {
            const pos = positions[idx]
            if (!pos) return null
            const isSelected = activeItem?.buddy.id === item.buddy.id
            const d = `M 50 50 Q ${pos.qx} ${pos.qy} ${pos.x} ${pos.y}`
            return (
              <g key={item.buddy.id}>
                <path
                  d={d}
                  fill="none"
                  stroke={isSelected ? 'url(#bm-arc-active)' : 'rgba(120, 53, 15, 0.18)'}
                  strokeWidth={isSelected ? '0.9' : '0.35'}
                  strokeLinecap="round"
                  strokeDasharray={isSelected ? '2.4 1.4' : undefined}
                  className={isSelected ? 'bm-beam-flow' : ''}
                />
                {isSelected && (
                  <circle r="1.4" fill="#E85D3F">
                    <animateMotion dur="2s" repeatCount="indefinite" path={d} />
                  </circle>
                )}
              </g>
            )
          })}
        </svg>

        {/* Central Hub Pulse Halo */}
        <div
          aria-hidden="true"
          className="bm-pulse-halo pointer-events-none absolute top-1/2 left-1/2 h-[82px] w-[82px] rounded-full border-2 border-[#E85D3F]/45"
        />

        {/* Central Hub Node (You · UM KL) */}
        <div className="absolute top-1/2 left-1/2 z-10 flex h-[78px] w-[78px] -translate-x-1/2 -translate-y-1/2 flex-col items-center justify-center overflow-hidden rounded-full border-2 border-white bg-gradient-to-br from-[#E85D3F] to-[#E11D48] text-center shadow-[0_12px_28px_-8px_rgba(232,93,63,0.55)]">
          {user.avatarUrl ? (
            <img src={user.avatarUrl} alt={user.name || 'You'} className="h-full w-full object-cover" />
          ) : (
            <>
              <span className="text-[15px] font-extrabold text-white">
                {user.initials && user.initials !== '?' ? user.initials : 'YOU'}
              </span>
              <span className="mt-0.5 text-[10px] font-semibold text-orange-100">
                {user.occ ? `UM · ${user.occ}` : 'UM · FSKTM'}
              </span>
            </>
          )}
        </div>

        {/* Symmetrically Balanced Peer Nodes with Match Ring + Country Tag */}
        {displayedNodes.map((item, idx) => {
          const pos = positions[idx]
          if (!pos) return null
          const isSelected = activeItem?.buddy.id === item.buddy.id
          const ringRadius = 15
          const circumference = 2 * Math.PI * ringRadius
          const offset = circumference - (item.score.overall / 100) * circumference
          const code = COUNTRY_CODE[item.buddy.country] ?? item.buddy.country.slice(0, 2).toUpperCase()

          return (
            <button
              key={item.buddy.id}
              type="button"
              onMouseEnter={() => setActiveId(item.buddy.id)}
              onFocus={() => setActiveId(item.buddy.id)}
              onClick={() => setActiveId(item.buddy.id)}
              style={{
                left: `${pos.x}%`,
                top: `${pos.y}%`,
              }}
              aria-pressed={isSelected}
              aria-label={`Inspect ${item.buddy.name} from ${item.buddy.country}, ${item.score.overall}% match`}
              className={`absolute z-20 flex -translate-x-1/2 -translate-y-1/2 items-center gap-2 rounded-2xl border px-2 py-1.5 text-left transition-all duration-200 sm:px-2.5 ${
                isSelected
                  ? 'z-30 scale-105 border-[#E85D3F] bg-white shadow-[0_12px_26px_-10px_rgba(232,93,63,0.42)] ring-2 ring-orange-200'
                  : 'border-stone-200/90 bg-white/95 shadow-[0_6px_16px_-10px_rgba(92,45,18,0.22)] hover:scale-103 hover:border-orange-300'
              }`}
            >
              {/* Avatar inside Mini SVG Progress Ring */}
              <div className="relative flex h-9 w-9 shrink-0 items-center justify-center">
                <svg
                  className="absolute inset-0 h-full w-full -rotate-90"
                  viewBox="0 0 36 36"
                  aria-hidden="true"
                >
                  <circle
                    cx="18"
                    cy="18"
                    r={ringRadius}
                    fill="none"
                    stroke="#E7E0D8"
                    strokeWidth="2.5"
                  />
                  <circle
                    cx="18"
                    cy="18"
                    r={ringRadius}
                    fill="none"
                    stroke={isSelected ? '#E85D3F' : '#0D9488'}
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeDasharray={circumference}
                    strokeDashoffset={offset}
                  />
                </svg>
                <span
                  className="flex h-6 w-6 items-center justify-center rounded-full text-[10.5px] font-bold"
                  style={{
                    backgroundColor: item.buddy.avatarBg,
                    color: item.buddy.avatarFg,
                  }}
                >
                  {item.buddy.initials}
                </span>
              </div>

              <div className="min-w-0 leading-tight">
                <div className="flex items-center gap-1">
                  <span className="max-w-[56px] truncate text-[12px] font-bold text-[#1C1917] sm:max-w-[66px]">
                    {item.buddy.name.split(' ')[0]}
                  </span>
                  <span className="rounded bg-stone-100 px-1 py-0.2 text-[9.5px] font-bold text-[#57534E]">
                    {code}
                  </span>
                </div>
                <div
                  className={`mt-0.5 text-[11.5px] font-extrabold tabular-nums ${
                    isSelected ? 'text-[#E85D3F]' : 'text-[#0F766E]'
                  }`}
                >
                  {item.score.overall}%
                </div>
              </div>
            </button>
          )
        })}
      </div>

      {/* Selected-Peer Preview Dock (Or Fresh Prompt Until User Picks a Node) */}
      {activeItem ? (
        <div className="rounded-2xl border border-stone-200/85 bg-white p-4 shadow-xs">
          {/* Row 1: Identity + Overall Match Score */}
          <div className="flex items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-2.5">
              <span
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl text-[13px] font-extrabold shadow-xs"
                style={{
                  backgroundColor: activeItem.buddy.avatarBg,
                  color: activeItem.buddy.avatarFg,
                }}
              >
                {activeItem.buddy.initials}
              </span>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-1.5">
                  <h3 className="truncate text-[14.5px] font-extrabold text-[#1C1917]">
                    {activeItem.buddy.name}
                  </h3>
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-teal-50 px-2 py-0.5 text-[11px] font-bold text-[#0F766E]">
                    <ShieldCheck className="h-3 w-3" aria-hidden="true" />
                    {activeItem.buddy.occ}
                  </span>
                </div>
                <p className="truncate text-[12px] text-[#78716C]">
                  {activeItem.buddy.country} · {activeItem.buddy.year} {activeItem.buddy.program}
                </p>
              </div>
            </div>

            <span className="shrink-0 whitespace-nowrap rounded-full bg-gradient-to-r from-[#E85D3F] to-[#E11D48] px-3 py-1 text-[12px] font-extrabold tabular-nums text-white shadow-xs">
              {activeItem.score.overall}% match
            </span>
          </div>

          {/* Row 2: Live 3-Signal Compatibility Bars */}
          <div className="mt-3 grid grid-cols-3 gap-2.5 rounded-xl bg-[#FAF4EC] p-2.5">
            {[
              { label: 'Hobbies', val: activeItem.score.hobbies, color: 'bg-[#E85D3F]' },
              { label: 'Free Time', val: activeItem.score.timetable, color: 'bg-[#0D9488]' },
              { label: 'Course/OCC', val: activeItem.score.courseOcc, color: 'bg-[#F59E0B]' },
            ].map((bar) => (
              <div key={bar.label}>
                <div className="flex items-center justify-between text-[11px] font-semibold text-[#57534E]">
                  <span>{bar.label}</span>
                  <span className="font-bold tabular-nums text-[#1C1917]">{bar.val}%</span>
                </div>
                <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-stone-200">
                  <div
                    className={`h-full rounded-full ${bar.color} transition-[width] duration-300`}
                    style={{ width: `${bar.val}%` }}
                  />
                </div>
              </div>
            ))}
          </div>

          {/* Row 3: Fit Summary + Consistent Single-Line Note Slot (No Dock Height Jump) */}
          <p className="mt-2.5 text-[13px] font-medium text-[#292524]">
            {activeItem.score.headlineReason}
          </p>
          <div className="mt-2 flex min-h-[34px] items-center gap-2 rounded-xl border border-stone-200/75 bg-[#FAF4EC] px-3 py-1.5 text-[12px] text-[#57534E]">
            <Info className="h-3.5 w-3.5 shrink-0 text-[#78716C]" aria-hidden="true" />
            {activeItem.score.tradeoff ? (
              <span className="truncate" title={activeItem.score.tradeoff}>
                <strong className="font-semibold text-[#44403C]">Good to know:</strong>{' '}
                {activeItem.score.tradeoff}
              </span>
            ) : user.hobbies.length === 0 && user.courses.length === 0 ? (
              <span className="truncate text-[#57534E]">
                <strong className="font-semibold text-[#1C1917]">Tip:</strong> Select your hobbies
                &amp; OCC in Profile to personalize this compatibility score
              </span>
            ) : (
              <span className="truncate text-[#0F766E]">
                <strong className="font-semibold">Strong alignment:</strong> Same comfort pace and
                overlapping campus schedule
              </span>
            )}
          </div>

          {/* Row 4: Balanced Full-Width Footer Actions */}
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-stone-100 pt-3">
            <button
              type="button"
              onClick={() => onJumpSchedule(activeItem.buddy.id)}
              className="inline-flex items-center gap-1.5 rounded-full border border-stone-200 bg-white px-3.5 py-1.5 text-[12.5px] font-semibold text-[#44403C] transition-colors hover:border-orange-300 hover:text-[#C2410C]"
            >
              <CalendarClock className="h-3.5 w-3.5 text-[#E85D3F]" aria-hidden="true" />
              {activeItem.score.mutualSlots.length} mutual slots
            </button>
            <button
              type="button"
              onClick={() => onPairBuddy(activeItem.buddy)}
              className="bm-btn-primary inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-[12.5px] font-bold text-white"
            >
              Start with Icebreaker
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      ) : (
        <div className="flex min-h-[104px] flex-col items-center justify-center rounded-2xl border border-dashed border-stone-300/90 bg-white/85 px-4 py-5 text-center">
          <p className="text-[14px] font-bold text-[#1C1917]">
            Choose any student node on the map above
          </p>
          <p className="mt-1 text-[12.5px] text-[#78716C]">
            Hover or tap a peer to inspect their hobbies, course overlap, and free schedule slots.
          </p>
        </div>
      )}
    </div>
  )
}
