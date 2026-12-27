import { useEffect, useMemo, useState } from 'react'
import {
  ArrowRight,
  Bookmark,
  CalendarClock,
  Check,
  ChevronDown,
  ChevronUp,
  Filter,
  GitCompareArrows,
  Globe,
  Info,
  Loader2,
  MapPin,
  MessageSquare,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Users,
  X,
} from 'lucide-react'
import {
  AIWeights,
  BuddyCandidate,
  CompatibilityBreakdown,
  Modality,
  OCC,
  StudyCircle,
  TabId,
  UserProfile,
  YearOfStudy,
} from '../types'
import { ALL_COUNTRIES, ALL_COURSES, ALL_HOBBIES, DEFAULT_WEIGHTS } from '../data/mockData'
import { computeCircleCompatibility, formatSlotLabel, normalizeWeights } from '../engine/matching'
import { MatchingNetworkViz } from './MatchingNetworkViz'
import { ScrollReveal } from './ScrollReveal'

interface ScoredBuddy {
  buddy: BuddyCandidate
  score: CompatibilityBreakdown
}

type IntentPreset = 'balanced' | 'study' | 'timetable' | 'cross_occ'

interface DiscoverViewProps {
  user: UserProfile
  scoredBuddies: ScoredBuddy[]
  circles: StudyCircle[]
  weights: AIWeights
  isRecalculating: boolean
  onChangeWeights: (next: AIWeights, triggerFeedback?: boolean) => void
  savedBuddyIds: string[]
  onToggleSave: (buddyId: string) => void
  sentBuddyIds: string[]
  pairedBuddyIds: string[]
  compareIds: string[]
  onToggleCompare: (buddyId: string) => void
  onOpenCompareModal: () => void
  onOpenPairModal: (buddy: BuddyCandidate) => void
  onJumpToSchedule: (buddyId: string) => void
  onNavigateTab: (tab: TabId) => void
  onOpenProfileSetup: () => void
  onToggleJoinCircle: (circleId: string) => void
  onSetAttendance: (circleId: string, status: 'going' | 'maybe') => void
  initialHobbyFilter?: string | null
  onClearInitialHobby?: () => void
  unreadMessages: number
}

export function DiscoverView({
  user,
  scoredBuddies,
  circles,
  weights,
  isRecalculating,
  onChangeWeights,
  savedBuddyIds,
  onToggleSave,
  sentBuddyIds,
  pairedBuddyIds,
  compareIds,
  onToggleCompare,
  onOpenCompareModal,
  onOpenPairModal,
  onJumpToSchedule,
  onNavigateTab,
  onOpenProfileSetup,
  onToggleJoinCircle,
  onSetAttendance,
  initialHobbyFilter,
  onClearInitialHobby,
}: DiscoverViewProps) {
  const [search, setSearch] = useState('')
  const [activeIntent, setActiveIntent] = useState<IntentPreset | null>(null)
  const [hobbyFilter, setHobbyFilter] = useState<string>(initialHobbyFilter || 'All')
  const [courseFilter, setCourseFilter] = useState<string>('All')
  const [occFilter, setOccFilter] = useState<'All' | OCC>('All')
  const [yearFilter, setYearFilter] = useState<'All' | YearOfStudy>('All')
  const [countryFilter, setCountryFilter] = useState<string>('All')
  const [modalityFilter, setModalityFilter] = useState<'All' | Modality>('All')
  const [savedOnly, setSavedOnly] = useState(false)
  const [weightsOpen, setWeightsOpen] = useState(false)
  const [filtersOpen, setFiltersOpen] = useState(false)
  const [whyModalId, setWhyModalId] = useState<string | null>(null)

  const whyModalItem = useMemo(
    () => (whyModalId ? scoredBuddies.find((s) => s.buddy.id === whyModalId) ?? null : null),
    [whyModalId, scoredBuddies],
  )

  useEffect(() => {
    if (!whyModalId) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setWhyModalId(null)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [whyModalId])

  useEffect(() => {
    if (initialHobbyFilter) {
      setHobbyFilter(initialHobbyFilter)
      setFiltersOpen(true)
    }
  }, [initialHobbyFilter])

  const norm = normalizeWeights(weights)

  const upcomingJoinedCircle = circles.find((c) => c.joined) ?? null
  const recommendedCircle = useMemo(() => {
    const unjoined = circles.filter((c) => !c.joined)
    const pool = unjoined.length > 0 ? unjoined : circles
    return pool
      .map((circle) => ({ circle, fit: computeCircleCompatibility(user, circle) }))
      .sort((a, b) => b.fit.score - a.fit.score)[0]
  }, [circles, user])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return scoredBuddies.filter(({ buddy }) => {
      if (savedOnly && !savedBuddyIds.includes(buddy.id)) return false
      if (hobbyFilter !== 'All' && !buddy.hobbies.includes(hobbyFilter)) return false
      if (courseFilter !== 'All' && !buddy.courses.includes(courseFilter)) return false
      if (occFilter !== 'All' && buddy.occ !== occFilter) return false
      if (yearFilter !== 'All' && buddy.year !== yearFilter) return false
      if (countryFilter !== 'All' && buddy.country !== countryFilter) return false
      if (modalityFilter !== 'All' && buddy.modality !== modalityFilter) return false
      if (q) {
        const hay = [
          buddy.name,
          buddy.program,
          buddy.occ,
          buddy.country,
          buddy.residence,
          buddy.bio,
          ...buddy.courses,
          ...buddy.hobbies,
        ]
          .join(' ')
          .toLowerCase()
        if (!hay.includes(q)) return false
      }
      return true
    })
  }, [
    scoredBuddies,
    search,
    hobbyFilter,
    courseFilter,
    occFilter,
    yearFilter,
    countryFilter,
    modalityFilter,
    savedOnly,
    savedBuddyIds,
  ])

  const activeFilterCount = [
    hobbyFilter !== 'All',
    courseFilter !== 'All',
    occFilter !== 'All',
    yearFilter !== 'All',
    countryFilter !== 'All',
    modalityFilter !== 'All',
  ].filter(Boolean).length

  const hasActiveFilters = search.trim() !== '' || activeFilterCount > 0 || savedOnly

  const clearFilters = () => {
    setSearch('')
    setHobbyFilter('All')
    setCourseFilter('All')
    setOccFilter('All')
    setYearFilter('All')
    setCountryFilter('All')
    setModalityFilter('All')
    setSavedOnly(false)
    onClearInitialHobby?.()
  }

  const applyIntent = (preset: IntentPreset) => {
    setActiveIntent(preset)
    if (preset === 'balanced') {
      onChangeWeights({ ...DEFAULT_WEIGHTS }, true)
    } else if (preset === 'study') {
      onChangeWeights(
        {
          hobbies: 15,
          timetable: 25,
          courseOcc: 50,
          comfortLocation: 10,
          preferCrossOcc: false,
        },
        true,
      )
    } else if (preset === 'timetable') {
      onChangeWeights(
        {
          hobbies: 20,
          timetable: 55,
          courseOcc: 15,
          comfortLocation: 10,
          preferCrossOcc: false,
        },
        true,
      )
    } else {
      onChangeWeights(
        {
          hobbies: 45,
          timetable: 20,
          courseOcc: 25,
          comfortLocation: 10,
          preferCrossOcc: true,
        },
        true,
      )
    }
  }

  const intentOptions: { id: IntentPreset; label: string; hint: string }[] = [
    { id: 'balanced', label: 'Balanced Match', hint: 'Hobbies + schedule + OCC' },
    { id: 'study', label: 'Same Course (WIA2010)', hint: 'Prioritize course overlap' },
    { id: 'timetable', label: 'Same Free Slots', hint: 'Prioritize mutual hours' },
    { id: 'cross_occ', label: 'Meet Across OCCs', hint: 'Expand beyond your class' },
  ]

  return (
    <div className="space-y-12">
      {/* SUNLIT EDITORIAL HERO (Top-Aligned — Zero Blank Top Gap & Zero Jump on Map Click) */}
      <section className="bm-animate-enter grid grid-cols-1 items-start gap-8 xl:grid-cols-12">
        <div className="space-y-5 xl:col-span-6 xl:pt-1">
          <div className="inline-flex items-center gap-2 rounded-full border border-orange-200/90 bg-white/90 px-3 py-1 text-[12px] font-bold text-[#C2410C] shadow-2xs">
            <ShieldCheck className="h-3.5 w-3.5 text-[#0F766E]" aria-hidden="true" />
            UM FSKTM · Verified @siswa.um.edu.my Buddy Matching
          </div>

          <h1 className="text-[32px] font-extrabold tracking-[-0.028em] leading-[1.1] text-[#1C1917] sm:text-[38px] xl:text-[42px]">
            Find a study partner{' '}
            <span className="font-editorial font-normal italic text-[#E85D3F]">
              for this semester
            </span>
          </h1>

          <p className="max-w-xl text-[14.5px] leading-[1.6] text-[#57534E]">
            {user.name.trim() && (user.occ || user.program) ? (
              <>
                Matched for <span className="font-semibold text-[#1C1917]">{user.name}</span> (
                {[user.year, user.program, user.occ].filter(Boolean).join(' · ')}) using transparent
                timetable overlap, shared interests, and low-pressure icebreakers.
              </>
            ) : (
              <>
                Start fresh — pick your own matching priority below, or personalize your courses,
                hobbies, and weekly free slots so BuddyMatch AI ranks UM FSKTM peers for you.
              </>
            )}
          </p>

          {/* Intent-First Selector (Unselected by default so new students choose their own priority) */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-[13px] font-semibold text-[#57534E]">
                What matters most to you right now?{' '}
                {!activeIntent && (
                  <span className="font-bold text-[#E85D3F]">(Choose an option)</span>
                )}
              </span>
              {isRecalculating && (
                <span
                  role="status"
                  aria-live="polite"
                  className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-[#E85D3F]"
                >
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                  Updating ranking
                </span>
              )}
            </div>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {intentOptions.map((opt) => {
                const selected = activeIntent === opt.id
                return (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => applyIntent(opt.id)}
                    className={`rounded-2xl border px-3.5 py-2.5 text-left transition-all ${
                      selected
                        ? 'border-[#E85D3F] bg-orange-50/85 text-[#1C1917] shadow-xs'
                        : 'border-stone-200/90 bg-white text-[#44403C] hover:border-orange-300'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[14px] font-bold">{opt.label}</span>
                      {selected && (
                        <span className="h-2 w-2 rounded-full bg-[#E85D3F]" aria-hidden="true" />
                      )}
                    </div>
                    <span className="mt-0.5 block text-[12.5px] text-[#78716C]">{opt.hint}</span>
                  </button>
                )
              })}
            </div>
          </div>

          {/* Primary & Secondary Actions */}
          <div className="flex flex-wrap items-center gap-3 pt-1">
            {!user.name.trim() && user.hobbies.length === 0 ? (
              <button
                type="button"
                onClick={onOpenProfileSetup}
                className="bm-btn-primary group inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-[14px] font-bold text-white"
              >
                Personalize My Profile
                <ArrowRight
                  className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5"
                  aria-hidden="true"
                />
              </button>
            ) : (
              <a
                href="#recommended-buddies"
                className="bm-btn-primary group inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-[14px] font-bold text-white"
              >
                Review {filtered.length} matched peers
                <ArrowRight
                  className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5"
                  aria-hidden="true"
                />
              </a>
            )}

            <button
              type="button"
              onClick={() => onNavigateTab('study_groups')}
              className="inline-flex items-center gap-2 rounded-full border border-stone-300/90 bg-white px-5 py-2.5 text-[14px] font-semibold text-[#1C1917] shadow-xs transition-all hover:border-orange-300 hover:bg-orange-50/50"
            >
              <Users className="h-4 w-4 text-[#E85D3F]" aria-hidden="true" />
              Browse Study Circles
            </button>
          </div>

          {/* Compact Campus Snapshot Strip (Balances Hero Column Visually) */}
          <div className="grid grid-cols-3 gap-2.5 pt-2">
            <div className="rounded-2xl border border-stone-200/80 bg-white/90 px-3.5 py-2.5 shadow-2xs">
              <div className="text-[17px] font-extrabold tabular-nums text-[#E85D3F]">
                {scoredBuddies.length}
              </div>
              <div className="text-[11.5px] font-medium text-[#78716C]">Verified peers</div>
            </div>
            <div className="rounded-2xl border border-stone-200/80 bg-white/90 px-3.5 py-2.5 shadow-2xs">
              <div className="text-[17px] font-extrabold tabular-nums text-[#0F766E]">
                {user.availability.length}
              </div>
              <div className="text-[11.5px] font-medium text-[#78716C]">Your free slots</div>
            </div>
            <div className="rounded-2xl border border-stone-200/80 bg-white/90 px-3.5 py-2.5 shadow-2xs">
              <div className="text-[17px] font-extrabold tabular-nums text-[#1C1917]">
                {circles.length}
              </div>
              <div className="text-[11.5px] font-medium text-[#78716C]">Study circles</div>
            </div>
          </div>
        </div>

        {/* Sunlit Interactive Campus Buddy Network */}
        <div className="xl:col-span-6">
          <MatchingNetworkViz
            user={user}
            scoredBuddies={scoredBuddies}
            onPairBuddy={onOpenPairModal}
            onJumpSchedule={onJumpToSchedule}
          />
        </div>
      </section>

      {/* MATCHED PEERS WORKSPACE */}
      <section
        id="recommended-buddies"
        className="space-y-5 border-t border-slate-200/80 pt-9 scroll-mt-20"
      >
        <ScrollReveal>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2 className="text-[22px] font-extrabold tracking-[-0.02em] text-[#1C1917] lg:text-[24px]">
                Recommended Study Buddies
              </h2>
              <p className="mt-1 text-[14px] text-[#57534E]">
                {filtered.length} verified FSKTM peers ranked using{' '}
                <span className="font-semibold tabular-nums text-[#1C1917]">
                  {Math.round(norm.hobbies * 100)}% hobbies, {Math.round(norm.timetable * 100)}% free
                  time, {Math.round(norm.courseOcc * 100)}% course/OCC
                </span>
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {compareIds.length > 0 && (
                <span className="text-[13px] font-semibold tabular-nums text-[#E85D3F]">
                  {compareIds.length}/2 selected
                </span>
              )}
              <button
                type="button"
                disabled={compareIds.length !== 2}
                onClick={onOpenCompareModal}
                className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-[13.5px] font-bold transition-colors ${
                  compareIds.length === 2
                    ? 'bg-[#E85D3F] text-white hover:bg-[#C2410C]'
                    : 'cursor-not-allowed border border-slate-200 bg-slate-100 text-slate-400'
                }`}
              >
                <GitCompareArrows className="h-4 w-4" aria-hidden="true" />
                Compare 2 Matches
              </button>
            </div>
          </div>
        </ScrollReveal>

        {/* Clean Progressive-Disclosure Toolbar */}
        <div className="bm-panel rounded-2xl p-3.5">
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative min-w-[220px] flex-1">
              <Search
                className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#78716C]"
                aria-hidden="true"
              />
              <input
                aria-label="Search buddies"
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by name, course (WIA2010), hobby, country..."
                className="w-full rounded-full border border-slate-200 bg-[#FAF4EC] py-2 pr-4 pl-10 text-[14px] text-[#1C1917] placeholder:text-[#A8A29E] focus:border-[#E85D3F] focus:bg-white focus:outline-none"
              />
            </div>

            <button
              type="button"
              aria-expanded={weightsOpen}
              onClick={() => setWeightsOpen((v) => !v)}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-[13.5px] font-semibold transition-colors ${
                weightsOpen
                  ? 'border-[#E85D3F] bg-orange-50 text-[#C2410C]'
                  : 'border-slate-200 bg-white text-[#44403C] hover:border-orange-300'
              }`}
            >
              <SlidersHorizontal className="h-3.5 w-3.5 text-[#E85D3F]" aria-hidden="true" />
              Tune AI Weights
              {weightsOpen ? (
                <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
              )}
            </button>

            <button
              type="button"
              aria-expanded={filtersOpen}
              onClick={() => setFiltersOpen((v) => !v)}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-[13.5px] font-semibold transition-colors ${
                filtersOpen || activeFilterCount > 0
                  ? 'border-[#E85D3F] bg-orange-50 text-[#C2410C]'
                  : 'border-slate-200 bg-white text-[#44403C] hover:border-orange-300'
              }`}
            >
              <Filter className="h-3.5 w-3.5 text-[#E85D3F]" aria-hidden="true" />
              Filters{activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}
            </button>

            <button
              type="button"
              aria-pressed={savedOnly}
              onClick={() => setSavedOnly((v) => !v)}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-[13.5px] font-semibold transition-colors ${
                savedOnly
                  ? 'border-[#1C1917] bg-[#1C1917] text-white'
                  : 'border-slate-200 bg-white text-[#44403C] hover:border-slate-400'
              }`}
            >
              <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />
              Saved ({savedBuddyIds.length})
            </button>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="inline-flex items-center gap-1 rounded-full px-3 py-2 text-[13.5px] font-semibold text-[#EA580C] hover:bg-orange-50"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
                Clear
              </button>
            )}
          </div>

          {/* Collapsible AI Sliders */}
          {weightsOpen && (
            <div className="mt-4 border-t border-slate-200/80 pt-5">
              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
                {[
                  {
                    label: 'Hobbies & Interests',
                    value: weights.hobbies,
                    pct: Math.round(norm.hobbies * 100),
                    key: 'hobbies' as const,
                  },
                  {
                    label: 'Free-Time Overlap',
                    value: weights.timetable,
                    pct: Math.round(norm.timetable * 100),
                    key: 'timetable' as const,
                  },
                  {
                    label: 'Course & OCC Match',
                    value: weights.courseOcc,
                    pct: Math.round(norm.courseOcc * 100),
                    key: 'courseOcc' as const,
                  },
                  {
                    label: 'Comfort & Location',
                    value: weights.comfortLocation,
                    pct: Math.round(norm.comfortLocation * 100),
                    key: 'comfortLocation' as const,
                  },
                ].map((slider) => (
                  <label key={slider.key} className="block space-y-2">
                    <div className="flex items-center justify-between text-[15px] font-semibold text-[#292524]">
                      <span>{slider.label}</span>
                      <span className="font-bold tabular-nums text-[#E85D3F]">{slider.pct}%</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={slider.value}
                      onChange={(e) =>
                        onChangeWeights({ ...weights, [slider.key]: Number(e.target.value) })
                      }
                      className="bm-slider w-full"
                    />
                  </label>
                ))}
              </div>

              <label className="mt-4 flex cursor-pointer items-center gap-3 text-[15px] text-[#57534E]">
                <input
                  type="checkbox"
                  checked={weights.preferCrossOcc}
                  onChange={(e) =>
                    onChangeWeights({ ...weights, preferCrossOcc: e.target.checked }, true)
                  }
                  className="h-4 w-4 rounded accent-[#E85D3F]"
                />
                <span>
                  Boost <strong className="font-bold text-[#1C1917]">Cross-OCC buddies</strong>{' '}
                  (recommended by PEKOM stakeholder to help students expand beyond their usual class)
                </span>
              </label>
            </div>
          )}

          {/* Collapsible Filters */}
          {filtersOpen && (
            <div className="mt-4 grid grid-cols-1 gap-3 border-t border-slate-200/80 pt-4 sm:grid-cols-2 lg:grid-cols-6">
              <select
                aria-label="Filter by Hobby"
                value={hobbyFilter}
                onChange={(e) => {
                  onClearInitialHobby?.()
                  setHobbyFilter(e.target.value)
                }}
                className="rounded-xl border border-slate-200 bg-[#FAF4EC] px-3.5 py-2.5 text-[15px] font-medium text-[#1C1917]"
              >
                <option value="All">All Hobbies</option>
                {ALL_HOBBIES.map((h) => (
                  <option key={h} value={h}>
                    {h}
                  </option>
                ))}
              </select>

              <select
                aria-label="Filter by Course"
                value={courseFilter}
                onChange={(e) => setCourseFilter(e.target.value)}
                className="rounded-xl border border-slate-200 bg-[#FAF4EC] px-3.5 py-2.5 text-[15px] font-medium text-[#1C1917]"
              >
                <option value="All">All Courses</option>
                {ALL_COURSES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>

              <select
                aria-label="Filter by OCC"
                value={occFilter}
                onChange={(e) => setOccFilter(e.target.value as 'All' | OCC)}
                className="rounded-xl border border-slate-200 bg-[#FAF4EC] px-3.5 py-2.5 text-[15px] font-medium text-[#1C1917]"
              >
                <option value="All">All OCCs</option>
                <option value="OCC 1">OCC 1</option>
                <option value="OCC 2">OCC 2</option>
                <option value="OCC 3">OCC 3</option>
                <option value="OCC 4">OCC 4</option>
              </select>

              <select
                aria-label="Filter by Country"
                value={countryFilter}
                onChange={(e) => setCountryFilter(e.target.value)}
                className="rounded-xl border border-slate-200 bg-[#FAF4EC] px-3.5 py-2.5 text-[15px] font-medium text-[#1C1917]"
              >
                <option value="All">All Countries</option>
                {ALL_COUNTRIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>

              <select
                aria-label="Filter by Year"
                value={yearFilter}
                onChange={(e) => setYearFilter(e.target.value as 'All' | YearOfStudy)}
                className="rounded-xl border border-slate-200 bg-[#FAF4EC] px-3.5 py-2.5 text-[15px] font-medium text-[#1C1917]"
              >
                <option value="All">All Years</option>
                <option value="Year 1">Year 1</option>
                <option value="Year 2">Year 2</option>
                <option value="Year 3">Year 3</option>
              </select>

              <select
                aria-label="Filter by Modality"
                value={modalityFilter}
                onChange={(e) => setModalityFilter(e.target.value as 'All' | Modality)}
                className="rounded-xl border border-slate-200 bg-[#FAF4EC] px-3.5 py-2.5 text-[15px] font-medium text-[#1C1917]"
              >
                <option value="All">Any Mode</option>
                <option value="In-Person">In-Person</option>
                <option value="Hybrid">Hybrid</option>
                <option value="Online">Online / Off-Campus</option>
              </select>
            </div>
          )}
        </div>

        {/* Friendly Student Match Cards */}
        {filtered.length === 0 ? (
          <div className="bm-panel rounded-3xl p-12 text-center">
            <p className="text-[21px] font-bold text-[#1C1917]">No peers match these filters</p>
            <p className="mt-2 text-[16px] text-[#78716C]">
              Broaden your filters to discover more verified FSKTM study partners.
            </p>
            <button
              type="button"
              onClick={clearFilters}
              className="mt-5 rounded-xl bg-[#E85D3F] px-5 py-3 text-[15px] font-bold text-white"
            >
              Reset filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
            {filtered.map(({ buddy, score }, idx) => {
              const isSaved = savedBuddyIds.includes(buddy.id)
              const isSent = sentBuddyIds.includes(buddy.id)
              const isPaired = pairedBuddyIds.includes(buddy.id)
              const isCompared = compareIds.includes(buddy.id)
              const ringR = 30
              const ringCirc = 2 * Math.PI * ringR
              const ringOffset = ringCirc - (score.overall / 100) * ringCirc

              return (
                <ScrollReveal key={buddy.id} delayMs={(idx % 4) * 55} className="h-full">
                  <article
                    className={`bm-card group flex h-full flex-col justify-between overflow-hidden rounded-3xl ${
                      isCompared ? '!border-[#E85D3F] ring-2 ring-orange-200/80' : ''
                    }`}
                  >
                    <div>
                      {/* Tinted Personalized Visual Header Band + 64px Circular Score Ring */}
                      <div
                        className="flex items-center justify-between gap-3 border-b border-stone-100/90 px-5 py-4"
                        style={{
                          background: `linear-gradient(125deg, ${buddy.avatarBg}88 0%, rgba(255,255,255,0.88) 58%, rgba(255,247,237,0.65) 100%)`,
                        }}
                      >
                        <div className="flex min-w-0 items-center gap-3.5">
                          <div
                            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl text-[15px] font-extrabold shadow-sm ring-2 ring-white transition-transform duration-200 group-hover:scale-105"
                            style={{ backgroundColor: buddy.avatarBg, color: buddy.avatarFg }}
                          >
                            {buddy.initials}
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <h3 className="truncate text-[16.5px] font-extrabold tracking-tight text-[#1C1917]">
                                {buddy.name}
                              </h3>
                              {buddy.verified && (
                                <span
                                  title="Verified @siswa.um.edu.my student"
                                  className="inline-flex shrink-0 items-center gap-0.5 rounded-full bg-white/95 px-2 py-0.5 text-[11px] font-bold text-[#0F766E] shadow-xs"
                                >
                                  <ShieldCheck className="h-3 w-3" aria-hidden="true" />
                                  Verified
                                </span>
                              )}
                            </div>
                            <p className="mt-0.5 truncate text-[13px] font-medium text-[#57534E]">
                              {buddy.year} · {buddy.program} ·{' '}
                              <span className="font-bold text-[#1C1917]">{buddy.occ}</span>
                            </p>
                          </div>
                        </div>

                        {/* Spacious 72px Circular SVG Match Compatibility Ring (Landscape & Portrait) */}
                        <div
                          className="relative flex h-[72px] w-[72px] shrink-0 items-center justify-center rounded-full bg-white shadow-xs"
                          title={`${score.overall}% AI compatibility match`}
                        >
                          <svg
                            className="h-full w-full -rotate-90"
                            viewBox="0 0 72 72"
                            aria-hidden="true"
                          >
                            <circle
                              cx="36"
                              cy="36"
                              r={ringR}
                              fill="none"
                              stroke="#EDE5DC"
                              strokeWidth="5"
                            />
                            <circle
                              cx="36"
                              cy="36"
                              r={ringR}
                              fill="none"
                              stroke={score.overall >= 85 ? '#E85D3F' : '#0D9488'}
                              strokeWidth="5"
                              strokeLinecap="round"
                              strokeDasharray={ringCirc}
                              strokeDashoffset={ringOffset}
                              className="transition-[stroke-dashoffset] duration-500"
                            />
                          </svg>
                          <div className="absolute inset-0 flex flex-col items-center justify-center leading-none">
                            <span className="text-[17px] font-extrabold tabular-nums text-[#1C1917]">
                              {score.overall}%
                            </span>
                            <span className="mt-1 text-[10px] font-bold tracking-wider text-[#78716C] uppercase">
                              match
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Clean Scannable Card Body */}
                      <div className="space-y-3.5 p-5">
                        {/* Compact Campus Metadata Row */}
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[12.5px] text-[#78716C]">
                          <span className="inline-flex items-center gap-1 font-medium text-[#57534E]">
                            <Globe className="h-3.5 w-3.5 text-[#E85D3F]" aria-hidden="true" />
                            {buddy.country} ({buddy.languages.join('/')})
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="h-3.5 w-3.5 text-[#78716C]" aria-hidden="true" />
                            {buddy.residence}
                          </span>
                          <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11.5px] font-semibold text-[#57534E]">
                            {buddy.modality}
                          </span>
                        </div>

                        {/* Highlighted Key Match Insight + Clean Floating Why Sheet Trigger */}
                        <div className="flex items-center justify-between gap-3 rounded-2xl border-l-[3px] border-[#E85D3F] bg-orange-50/60 px-3.5 py-2.5">
                          <p className="text-[13.5px] leading-snug font-semibold text-[#292524]">
                            {score.headlineReason}
                          </p>
                          <button
                            type="button"
                            onClick={() => setWhyModalId(buddy.id)}
                            className="inline-flex shrink-0 items-center gap-1 rounded-full bg-white px-3 py-1 text-[12px] font-bold text-[#E85D3F] shadow-xs transition-colors hover:bg-[#E85D3F] hover:text-white"
                          >
                            Why
                            <ArrowRight className="h-3 w-3" aria-hidden="true" />
                          </button>
                        </div>

                        {/* Shared Hobbies & Course Pills */}
                        <div className="flex flex-wrap gap-1.5">
                          {buddy.hobbies.slice(0, 3).map((hobby) => {
                            const shared = score.sharedHobbies.includes(hobby)
                            return (
                              <span
                                key={hobby}
                                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[12px] font-semibold ${
                                  shared
                                    ? 'bg-orange-50 text-[#C2410C] ring-1 ring-orange-200/75'
                                    : 'bg-stone-100/90 text-[#57534E]'
                                }`}
                              >
                                {shared && <Check className="h-3 w-3" aria-hidden="true" />}
                                {hobby}
                              </span>
                            )
                          })}
                          {buddy.courses.slice(0, 1).map((c) => (
                            <span
                              key={c}
                              className="rounded-full bg-orange-50 px-2.5 py-1 text-[12px] font-bold text-[#C2410C] ring-1 ring-orange-200/60"
                            >
                              {c.split(' ')[0]}
                            </span>
                          ))}
                        </div>

                        {/* Consistent Full-Width Alignment Note (Keeps Every Row Flush & Equal Height) */}
                        {score.tradeoff ? (
                          <div className="flex min-h-[46px] items-center gap-2 rounded-xl border border-stone-200/80 bg-[#FAF4EC] px-3 py-2 text-[12px] leading-snug text-[#57534E]">
                            <Info
                              className="h-3.5 w-3.5 shrink-0 text-[#78716C]"
                              aria-hidden="true"
                            />
                            <span>
                              <strong className="font-semibold text-[#44403C]">Good to know:</strong>{' '}
                              {score.tradeoff}
                            </span>
                          </div>
                        ) : user.hobbies.length === 0 && user.courses.length === 0 ? (
                          <div className="flex min-h-[46px] items-center gap-2 rounded-xl border border-orange-200/70 bg-orange-50/45 px-3 py-2 text-[12px] leading-snug text-[#78716C]">
                            <Info
                              className="h-3.5 w-3.5 shrink-0 text-[#E85D3F]"
                              aria-hidden="true"
                            />
                            <span>
                              <strong className="font-semibold text-[#1C1917]">
                                {buddy.comfortStyle}:
                              </strong>{' '}
                              Pick your hobbies, OCC &amp; free slots in Profile to personalize
                              match ranking
                            </span>
                          </div>
                        ) : (
                          <div className="flex min-h-[46px] items-center gap-2 rounded-xl border border-teal-200/70 bg-teal-50/55 px-3 py-2 text-[12px] leading-snug text-[#0F766E]">
                            <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                            <span>
                              <strong className="font-semibold">Strong alignment:</strong> Same
                              study comfort pace ({buddy.comfortStyle}) and overlapping weekly free
                              slots
                            </span>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Clean Balanced Action Footer */}
                    <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-slate-100 bg-slate-50/45 px-5 py-3.5">
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          aria-pressed={isCompared}
                          onClick={() => onToggleCompare(buddy.id)}
                          className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[12.5px] font-semibold transition-colors ${
                            isCompared
                              ? 'border-[#E85D3F] bg-orange-50 text-[#C2410C]'
                              : 'border-slate-200 bg-white text-[#57534E] hover:border-orange-300 hover:text-[#C2410C]'
                          }`}
                        >
                          <GitCompareArrows className="h-3.5 w-3.5" aria-hidden="true" />
                          {isCompared ? 'Comparing' : 'Compare'}
                        </button>

                        <button
                          type="button"
                          onClick={() => onJumpToSchedule(buddy.id)}
                          className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-[12.5px] font-semibold text-[#57534E] transition-colors hover:border-teal-300 hover:text-[#0F766E]"
                        >
                          <CalendarClock className="h-3.5 w-3.5" aria-hidden="true" />
                          {score.mutualSlots.length} slots
                        </button>

                        <button
                          type="button"
                          aria-pressed={isSaved}
                          onClick={() => onToggleSave(buddy.id)}
                          aria-label={isSaved ? `Remove ${buddy.name} from saved` : `Save ${buddy.name}`}
                          className={`flex h-8 w-8 items-center justify-center rounded-full border transition-colors ${
                            isSaved
                              ? 'border-[#1C1917] bg-[#1C1917] text-white'
                              : 'border-slate-200 bg-white text-[#57534E] hover:border-slate-400'
                          }`}
                        >
                          <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>

                      {isPaired ? (
                        <button
                          type="button"
                          onClick={() => onNavigateTab('messages')}
                          className="inline-flex items-center gap-1.5 rounded-full bg-teal-50 px-4 py-2 text-[13px] font-bold text-[#0F766E] transition-colors hover:bg-teal-100"
                        >
                          <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
                          Open Chat
                        </button>
                      ) : isSent ? (
                        <button
                          type="button"
                          onClick={() => onNavigateTab('messages')}
                          className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-4 py-2 text-[13px] font-semibold text-[#57534E] hover:border-slate-400"
                        >
                          Icebreaker Sent · View
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onOpenPairModal(buddy)}
                          className="bm-btn-primary inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-[13px] font-bold text-white"
                        >
                          Start with Icebreaker
                          <ArrowRight
                            className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5"
                            aria-hidden="true"
                          />
                        </button>
                      )}
                    </div>
                  </article>
                </ScrollReveal>
              )
            })}
          </div>
        )}
      </section>

      {/* CATEGORIZED SECTION: Your Campus Study Plan (Sessions & Circles) */}
      <ScrollReveal>
        <section className="space-y-4 border-t border-stone-300/60 pt-9">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-orange-100/90 px-2.5 py-0.5 text-[11px] font-bold tracking-wide text-[#C2410C] uppercase">
                <Users className="h-3 w-3" aria-hidden="true" />
                Study Circles &amp; Sessions
              </span>
              <h2 className="mt-1.5 text-[20px] font-extrabold tracking-[-0.02em] text-[#1C1917] lg:text-[22px]">
                Your Campus Study Plan
              </h2>
              <p className="mt-0.5 text-[13.5px] text-[#57534E]">
                Confirm attendance for your next session or join a top-matched FSKTM study circle.
              </p>
            </div>

            <button
              type="button"
              onClick={() => onNavigateTab('study_groups')}
              className="inline-flex w-fit items-center gap-1.5 rounded-full border border-stone-300/90 bg-white px-4 py-2 text-[13px] font-bold text-[#1C1917] transition-colors hover:border-orange-300 hover:text-[#E85D3F]"
            >
              Open Study Circles
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            {upcomingJoinedCircle ? (
              <div className="bm-panel flex flex-col justify-between rounded-3xl p-5 sm:p-6">
                <div>
                  <div className="flex items-center justify-between gap-2 text-[12px]">
                    <span className="rounded-full bg-orange-50 px-2.5 py-0.5 font-bold text-[#C2410C]">
                      Upcoming Study Session
                    </span>
                    <span className="font-semibold text-[#78716C]">
                      {upcomingJoinedCircle.course.split(' ')[0]}
                    </span>
                  </div>
                  <h3 className="mt-2.5 text-[16px] font-bold text-[#1C1917]">
                    {upcomingJoinedCircle.name}
                  </h3>
                  <div className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1 text-[13.5px] text-[#57534E]">
                    <span className="inline-flex items-center gap-1.5">
                      <CalendarClock className="h-4 w-4 text-[#E85D3F]" aria-hidden="true" />
                      {upcomingJoinedCircle.nextSession}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <MapPin className="h-4 w-4 text-[#EA580C]" aria-hidden="true" />
                      {upcomingJoinedCircle.venue}
                    </span>
                  </div>
                </div>

                <div className="mt-4 flex items-center gap-2.5 border-t border-stone-100 pt-3.5">
                  <button
                    type="button"
                    aria-pressed={upcomingJoinedCircle.attendance === 'going'}
                    onClick={() => onSetAttendance(upcomingJoinedCircle.id, 'going')}
                    className={`rounded-full px-4 py-1.5 text-[13px] font-bold transition-colors ${
                      upcomingJoinedCircle.attendance === 'going'
                        ? 'bg-[#0F766E] text-white'
                        : 'border border-stone-200 bg-white text-[#44403C] hover:border-teal-300'
                    }`}
                  >
                    Going
                  </button>
                  <button
                    type="button"
                    aria-pressed={upcomingJoinedCircle.attendance === 'maybe'}
                    onClick={() => onSetAttendance(upcomingJoinedCircle.id, 'maybe')}
                    className={`rounded-full px-4 py-1.5 text-[13px] font-bold transition-colors ${
                      upcomingJoinedCircle.attendance === 'maybe'
                        ? 'border border-amber-300 bg-amber-50 text-[#92400E]'
                        : 'border border-stone-200 bg-white text-[#44403C] hover:border-amber-300'
                    }`}
                  >
                    Maybe
                  </button>
                </div>
              </div>
            ) : (
              <div className="bm-panel flex flex-col justify-between rounded-3xl p-5 sm:p-6">
                <div>
                  <span className="rounded-full bg-stone-100 px-2.5 py-0.5 text-[12px] font-bold text-[#57534E]">
                    Upcoming Study Session
                  </span>
                  <h3 className="mt-2.5 text-[16px] font-bold text-[#1C1917]">
                    No study session joined yet
                  </h3>
                  <p className="mt-1.5 text-[13.5px] text-[#57534E]">
                    Join a Study Circle or mark your free time on the Weekly Calendar to schedule
                    your first FSKTM meetup.
                  </p>
                </div>
                <div className="mt-4 flex flex-wrap items-center gap-2.5 border-t border-stone-100 pt-3.5">
                  <button
                    type="button"
                    onClick={() => onNavigateTab('study_groups')}
                    className="bm-btn-primary rounded-full px-4 py-1.5 text-[13px] font-bold text-white"
                  >
                    Explore Study Circles
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigateTab('schedule')}
                    className="rounded-full border border-stone-200 bg-white px-4 py-1.5 text-[13px] font-semibold text-[#44403C] hover:border-orange-300 hover:text-[#C2410C]"
                  >
                    Set Free Slots
                  </button>
                </div>
              </div>
            )}

            {recommendedCircle && (
              <div className="bm-panel flex flex-col justify-between rounded-3xl p-5 sm:p-6">
                <div>
                  <div className="flex items-center justify-between gap-2 text-[12px]">
                    <span className="rounded-full bg-teal-50 px-2.5 py-0.5 font-bold text-[#0F766E]">
                      Recommended Study Circle
                    </span>
                    <span className="font-bold tabular-nums text-[#0F766E]">
                      {recommendedCircle.fit.score}% match
                    </span>
                  </div>
                  <h3 className="mt-2.5 text-[16px] font-bold text-[#1C1917]">
                    {recommendedCircle.circle.name}
                  </h3>
                  <p className="mt-1.5 text-[13.5px] text-[#57534E]">
                    {recommendedCircle.circle.members.length}/{recommendedCircle.circle.maxMembers}{' '}
                    members · {recommendedCircle.circle.occ} · {recommendedCircle.circle.modality} ·{' '}
                    {recommendedCircle.circle.venue}
                  </p>
                </div>

                <div className="mt-4 flex items-center gap-2.5 border-t border-stone-100 pt-3.5">
                  <button
                    type="button"
                    onClick={() => onToggleJoinCircle(recommendedCircle.circle.id)}
                    className="bm-btn-primary rounded-full px-4 py-1.5 text-[13px] font-bold text-white"
                  >
                    {recommendedCircle.circle.joined ? 'Joined Circle' : 'Join Study Circle'}
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigateTab('study_groups')}
                    className="rounded-full border border-stone-200 bg-white px-4 py-1.5 text-[13px] font-semibold text-[#44403C] hover:border-orange-300 hover:text-[#C2410C]"
                  >
                    View all circles
                  </button>
                </div>
              </div>
            )}
          </div>
        </section>
      </ScrollReveal>
      {/* Floating "Why You Matched" Breakdown Sheet (Zero Grid Shift, Zero Blank Holes!) */}
      {whyModalItem && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-stone-950/50 p-0 sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="why-match-title"
          onClick={(e) => e.target === e.currentTarget && setWhyModalId(null)}
          onKeyDown={(e) => e.key === 'Escape' && setWhyModalId(null)}
        >
          <div className="bm-animate-enter flex max-h-[90vh] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl border border-stone-200 bg-white text-[#1C1917] shadow-2xl sm:rounded-3xl">
            {/* Sheet Header */}
            <div
              className="flex items-center justify-between gap-3 border-b border-stone-100 px-5 py-4 sm:px-6"
              style={{
                background: `linear-gradient(125deg, ${whyModalItem.buddy.avatarBg}88 0%, rgba(255,255,255,0.92) 65%, rgba(255,247,237,0.7) 100%)`,
              }}
            >
              <div className="flex min-w-0 items-center gap-3">
                <span
                  className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl text-[15px] font-extrabold shadow-sm ring-2 ring-white"
                  style={{
                    backgroundColor: whyModalItem.buddy.avatarBg,
                    color: whyModalItem.buddy.avatarFg,
                  }}
                >
                  {whyModalItem.buddy.initials}
                </span>
                <div className="min-w-0">
                  <h2 id="why-match-title" className="truncate text-[17px] font-extrabold text-[#1C1917]">
                    Why you matched with {whyModalItem.buddy.name}
                  </h2>
                  <p className="truncate text-[12.5px] font-medium text-[#57534E]">
                    {whyModalItem.score.overall}% AI match · {whyModalItem.buddy.year} ·{' '}
                    {whyModalItem.buddy.occ}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setWhyModalId(null)}
                aria-label="Close match breakdown"
                className="rounded-full bg-white/90 p-1.5 text-[#57534E] shadow-xs hover:text-[#1C1917]"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            {/* Sheet Body */}
            <div className="flex-1 space-y-4 overflow-y-auto px-5 py-5 sm:px-6">
              <p className="rounded-2xl bg-[#FAF4EC] p-3.5 text-[13.5px] leading-relaxed text-[#44403C]">
                {whyModalItem.buddy.bio}
              </p>

              {/* 4 Sub-Score Bars */}
              <div className="grid grid-cols-2 gap-x-5 gap-y-3 rounded-2xl border border-stone-200/80 bg-white p-4">
                {[
                  { label: 'Hobbies', value: whyModalItem.score.hobbies },
                  { label: 'Timetable', value: whyModalItem.score.timetable },
                  { label: 'Course / OCC', value: whyModalItem.score.courseOcc },
                  { label: 'Comfort & Area', value: whyModalItem.score.comfortLocation },
                ].map((metric) => (
                  <div key={metric.label}>
                    <div className="flex items-center justify-between text-[12.5px] text-[#57534E]">
                      <span className="font-medium">{metric.label}</span>
                      <span className="font-extrabold tabular-nums text-[#1C1917]">
                        {metric.value}%
                      </span>
                    </div>
                    <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-stone-200">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-[#E85D3F] to-[#F59E0B]"
                        style={{ width: `${metric.value}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>

              {/* Transparent Match Reasons */}
              <ul className="space-y-2 text-[13.5px] text-[#44403C]">
                {whyModalItem.score.reasons.map((r) => (
                  <li key={r} className="flex items-start gap-2">
                    <Check
                      className="mt-0.5 h-4 w-4 shrink-0 text-[#0F766E]"
                      aria-hidden="true"
                    />
                    <span>{r}</span>
                  </li>
                ))}
                {whyModalItem.score.mutualSlots[0] && (
                  <li className="flex items-start gap-2 font-medium text-[#1C1917]">
                    <CalendarClock
                      className="mt-0.5 h-4 w-4 shrink-0 text-[#E85D3F]"
                      aria-hidden="true"
                    />
                    <span>
                      Next mutual slot: {formatSlotLabel(whyModalItem.score.mutualSlots[0])}
                    </span>
                  </li>
                )}
              </ul>

              {whyModalItem.score.tradeoff && (
                <div className="flex items-start gap-2 rounded-xl border border-stone-200 bg-[#FAF4EC] px-3.5 py-2.5 text-[12.5px] text-[#57534E]">
                  <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#78716C]" aria-hidden="true" />
                  <span>
                    <strong className="font-semibold text-[#1C1917]">Good to know:</strong>{' '}
                    {whyModalItem.score.tradeoff}
                  </span>
                </div>
              )}
            </div>

            {/* Sheet Footer */}
            <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-stone-100 bg-[#FAF4EC] px-5 py-3.5 sm:px-6">
              <button
                type="button"
                onClick={() => {
                  const id = whyModalItem.buddy.id
                  setWhyModalId(null)
                  onJumpToSchedule(id)
                }}
                className="inline-flex items-center gap-1.5 rounded-full border border-stone-300 bg-white px-4 py-2 text-[13px] font-bold text-[#44403C] hover:border-teal-400 hover:text-[#0F766E]"
              >
                <CalendarClock className="h-3.5 w-3.5" aria-hidden="true" />
                Compare {whyModalItem.score.mutualSlots.length} Slots
              </button>

              <button
                type="button"
                onClick={() => {
                  const target = whyModalItem.buddy
                  setWhyModalId(null)
                  onOpenPairModal(target)
                }}
                className="bm-btn-primary inline-flex items-center gap-1.5 rounded-full px-5 py-2 text-[13px] font-bold text-white"
              >
                Start with Icebreaker
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
