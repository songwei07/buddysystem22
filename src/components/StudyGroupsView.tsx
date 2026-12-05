import { useMemo, useState } from 'react'
import {
  CalendarClock,
  Check,
  CheckCircle2,
  MapPin,
  MessageSquare,
  Plus,
  Search,
  Sparkles,
  Users,
  X,
} from 'lucide-react'
import { Modality, OCC, StudyCircle, UserProfile } from '../types'
import { ALL_COURSES } from '../data/mockData'
import { computeCircleCompatibility } from '../engine/matching'
import { ScrollReveal } from './ScrollReveal'

interface StudyGroupsViewProps {
  user: UserProfile
  circles: StudyCircle[]
  onToggleJoinCircle: (circleId: string) => void
  onSetAttendance: (circleId: string, status: 'going' | 'maybe') => void
  onOpenCreateCircle: () => void
  onCheckSlotFit: (hostBuddyId: string) => void
  onOpenCircleChat: (circleId: string) => void
}

export function StudyGroupsView({
  user,
  circles,
  onToggleJoinCircle,
  onSetAttendance,
  onOpenCreateCircle,
  onCheckSlotFit,
  onOpenCircleChat,
}: StudyGroupsViewProps) {
  const [search, setSearch] = useState('')
  const [courseFilter, setCourseFilter] = useState<string>('All')
  const [occFilter, setOccFilter] = useState<'All' | OCC | 'Cross-OCC'>('All')
  const [goalFilter, setGoalFilter] = useState<
    'All' | 'Assignment Group' | 'Exam Revision' | 'Weekly Study Circle'
  >('All')
  const [modalityFilter, setModalityFilter] = useState<'All' | Modality>('All')

  const scoredCircles = useMemo(() => {
    const q = search.trim().toLowerCase()
    return circles
      .map((circle) => ({
        circle,
        fit: computeCircleCompatibility(user, circle),
      }))
      .filter(({ circle }) => {
        if (courseFilter !== 'All' && circle.course !== courseFilter) return false
        if (occFilter !== 'All' && circle.occ !== occFilter) return false
        if (goalFilter !== 'All' && circle.goal !== goalFilter) return false
        if (modalityFilter !== 'All' && circle.modality !== modalityFilter) return false
        if (q) {
          const hay = [
            circle.name,
            circle.course,
            circle.occ,
            circle.venue,
            circle.description,
            ...circle.tags,
          ]
            .join(' ')
            .toLowerCase()
          if (!hay.includes(q)) return false
        }
        return true
      })
      .sort((a, b) => b.fit.score - a.fit.score)
  }, [circles, user, search, courseFilter, occFilter, goalFilter, modalityFilter])

  const hasFilters =
    search.trim() !== '' ||
    courseFilter !== 'All' ||
    occFilter !== 'All' ||
    goalFilter !== 'All' ||
    modalityFilter !== 'All'

  const resetFilters = () => {
    setSearch('')
    setCourseFilter('All')
    setOccFilter('All')
    setGoalFilter('All')
    setModalityFilter('All')
  }

  return (
    <div className="bm-animate-enter space-y-8">
      <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div className="max-w-3xl">
          <h1 className="text-[26px] font-extrabold tracking-[-0.025em] text-[#1C1917] lg:text-[30px]">
            Study &amp; Assignment Circles
          </h1>
          <p className="mt-1.5 text-[14.5px] leading-relaxed text-[#57534E]">
            Small 3–4 person academic buddy circles matched by your FSKTM courses, OCC, and
            overlapping free time. Track completed sprints and confirm attendance in one click.
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenCreateCircle}
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-full bg-[#E85D3F] px-5 py-2.5 text-[14px] font-bold text-white shadow-[0_10px_22px_-8px_rgba(37,99,235,0.45)] transition-colors hover:bg-[#C2410C]"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Create Study Circle
        </button>
      </div>

      {/* Filter Bar */}
      <div className="bm-panel flex flex-wrap items-center gap-3 rounded-2xl p-4">
        <div className="relative min-w-[220px] flex-1">
          <Search
            className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#78716C]"
            aria-hidden="true"
          />
          <input
            aria-label="Search study circles"
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search WIA2010, Midterm, Library, Online..."
            className="w-full rounded-full border border-stone-200 bg-[#FAF4EC] py-2 pr-4 pl-10 text-[14px] text-[#1C1917] placeholder:text-[#A8A29E] focus:border-[#E85D3F] focus:bg-white focus:outline-none"
          />
        </div>

        <select
          aria-label="Course"
          value={courseFilter}
          onChange={(e) => setCourseFilter(e.target.value)}
          className="whitespace-nowrap rounded-full border border-stone-200 bg-[#FAF4EC] px-3.5 py-2 text-[13.5px] font-medium text-[#1C1917] focus:border-[#E85D3F] focus:outline-none"
        >
          <option value="All">All Courses</option>
          {ALL_COURSES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>

        <select
          aria-label="OCC"
          value={occFilter}
          onChange={(e) => setOccFilter(e.target.value as 'All' | OCC | 'Cross-OCC')}
          className="whitespace-nowrap rounded-xl border border-slate-200 bg-[#FAF4EC] px-3.5 py-3 text-[15px] font-medium text-[#1C1917] focus:border-[#E85D3F] focus:outline-none"
        >
          <option value="All">All OCCs</option>
          <option value="OCC 1">OCC 1</option>
          <option value="OCC 2">OCC 2</option>
          <option value="OCC 3">OCC 3</option>
          <option value="OCC 4">OCC 4</option>
          <option value="Cross-OCC">Cross-OCC</option>
        </select>

        <select
          aria-label="Goal"
          value={goalFilter}
          onChange={(e) =>
            setGoalFilter(
              e.target.value as
                | 'All'
                | 'Assignment Group'
                | 'Exam Revision'
                | 'Weekly Study Circle',
            )
          }
          className="whitespace-nowrap rounded-xl border border-slate-200 bg-[#FAF4EC] px-3.5 py-3 text-[15px] font-medium text-[#1C1917] focus:border-[#E85D3F] focus:outline-none"
        >
          <option value="All">All Goals</option>
          <option value="Assignment Group">Assignment Group</option>
          <option value="Exam Revision">Exam Revision</option>
          <option value="Weekly Study Circle">Weekly Study Circle</option>
        </select>

        <select
          aria-label="Modality"
          value={modalityFilter}
          onChange={(e) => setModalityFilter(e.target.value as 'All' | Modality)}
          className="whitespace-nowrap rounded-xl border border-slate-200 bg-[#FAF4EC] px-3.5 py-3 text-[15px] font-medium text-[#1C1917] focus:border-[#E85D3F] focus:outline-none"
        >
          <option value="All">Any Mode</option>
          <option value="In-Person">In-Person</option>
          <option value="Hybrid">Hybrid</option>
          <option value="Online">Online</option>
        </select>

        {hasFilters && (
          <button
            type="button"
            onClick={resetFilters}
            className="inline-flex items-center gap-1.5 rounded-xl px-3.5 py-3 text-[15px] font-semibold text-[#EA580C] hover:bg-orange-50"
          >
            <X className="h-4 w-4" aria-hidden="true" />
            Reset
          </button>
        )}
      </div>

      {/* Circle Cards */}
      {scoredCircles.length === 0 ? (
        <div className="bm-panel rounded-3xl p-12 text-center">
          <p className="text-[22px] font-bold text-[#1C1917]">No study circles match your filters</p>
          <p className="mt-2 text-[16px] text-[#78716C]">
            Reset filters or create a new circle for your course and OCC.
          </p>
          <div className="mt-5 flex items-center justify-center gap-3">
            <button
              type="button"
              onClick={resetFilters}
              className="rounded-xl border border-slate-200 bg-white px-5 py-3 text-[15px] font-semibold text-[#44403C]"
            >
              Reset filters
            </button>
            <button
              type="button"
              onClick={onOpenCreateCircle}
              className="rounded-xl bg-[#E85D3F] px-5 py-3 text-[15px] font-bold text-white"
            >
              Create Study Circle
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
          {scoredCircles.map(({ circle, fit }, idx) => {
            const spotsLeft = Math.max(0, circle.maxMembers - circle.members.length)
            const ringR = 30
            const ringCirc = 2 * Math.PI * ringR
            const ringOffset = ringCirc - (fit.score / 100) * ringCirc
            const isTopFit = fit.score >= 85

            return (
              <ScrollReveal key={circle.id} delayMs={(idx % 4) * 55} className="h-full">
                <article className="bm-card flex h-full flex-col justify-between overflow-hidden rounded-3xl">
                  <div>
                    {/* Tinted Visual Header Band + Spacious 64px Circular Fit Ring */}
                    <div
                      className="flex items-center justify-between gap-3.5 border-b border-stone-100 px-5 py-4"
                      style={{
                        background:
                          'linear-gradient(125deg, rgba(254, 215, 170, 0.35) 0%, rgba(255, 253, 249, 0.92) 60%, rgba(204, 251, 241, 0.3) 100%)',
                      }}
                    >
                      <div className="min-w-0 space-y-1.5">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="rounded-full bg-orange-100/90 px-2.5 py-0.5 text-[11.5px] font-bold text-[#C2410C]">
                            {circle.course.split(' ')[0]}
                          </span>
                          <span className="rounded-full bg-white/90 px-2.5 py-0.5 text-[11.5px] font-semibold text-[#44403C] ring-1 ring-stone-200/80">
                            {circle.occ}
                          </span>
                          <span className="rounded-full bg-white/90 px-2.5 py-0.5 text-[11.5px] font-medium text-[#57534E] ring-1 ring-stone-200/80">
                            {circle.goal}
                          </span>
                          <span className="rounded-full bg-teal-50 px-2.5 py-0.5 text-[11.5px] font-semibold text-[#0F766E]">
                            {circle.modality}
                          </span>
                        </div>
                        <h2 className="text-[16.5px] font-extrabold tracking-tight text-[#1C1917]">
                          {circle.name}
                        </h2>
                      </div>

                      {/* Spacious 72px Circular SVG Match Ring (Landscape & Portrait) */}
                      <div
                        className="relative flex h-[72px] w-[72px] shrink-0 items-center justify-center rounded-full bg-white shadow-xs"
                        title={`${fit.score}% AI circle match`}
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
                            stroke={isTopFit ? '#E85D3F' : '#0D9488'}
                            strokeWidth="5"
                            strokeLinecap="round"
                            strokeDasharray={ringCirc}
                            strokeDashoffset={ringOffset}
                            className="transition-[stroke-dashoffset] duration-500"
                          />
                        </svg>
                        <div className="absolute inset-0 flex flex-col items-center justify-center leading-none">
                          <span className="text-[17px] font-extrabold tabular-nums text-[#1C1917]">
                            {fit.score}%
                          </span>
                          <span className="mt-1 text-[10px] font-bold tracking-wider text-[#78716C] uppercase">
                            match
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Card Body */}
                    <div className="space-y-3.5 p-5">
                      <p className="text-[13.5px] leading-relaxed text-[#44403C]">
                        {circle.description}
                      </p>

                      {/* Logistics */}
                      <div className="flex flex-wrap gap-x-4 gap-y-1.5 text-[13px] text-[#57534E]">
                        <span className="inline-flex items-center gap-1.5">
                          <CalendarClock className="h-3.5 w-3.5 text-[#E85D3F]" aria-hidden="true" />
                          {circle.nextSession}
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <MapPin className="h-3.5 w-3.5 text-[#EA580C]" aria-hidden="true" />
                          {circle.venue}
                        </span>
                        <span className="inline-flex items-center gap-1.5 font-medium text-[#0F766E]">
                          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                          {circle.completedSessions} sessions done
                        </span>
                      </div>

                      {/* Roster + Consistent Bottom Row (Zero Blank Gap Between Sibling Cards) */}
                      <div className="rounded-2xl border border-stone-200/80 bg-[#FAF4EC] p-3.5">
                        <div className="flex items-center justify-between text-[13px]">
                          <span className="inline-flex items-center gap-1.5 font-bold text-[#1C1917]">
                            <Users className="h-3.5 w-3.5 text-[#E85D3F]" aria-hidden="true" />
                            Circle Roster ({circle.members.length}/{circle.maxMembers})
                          </span>
                          <span className="font-semibold tabular-nums text-[#0F766E]">
                            {spotsLeft > 0
                              ? `${spotsLeft} ${spotsLeft === 1 ? 'spot' : 'spots'} open`
                              : 'Circle full'}
                          </span>
                        </div>

                        <div className="mt-2.5 flex flex-wrap gap-1.5">
                          {circle.members.map((m) => (
                            <div
                              key={m.name}
                              className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200/80 bg-white px-2.5 py-1 text-[12px]"
                            >
                              <span
                                className="flex h-5 w-5 items-center justify-center rounded-md text-[10px] font-bold"
                                style={{ backgroundColor: m.avatarBg, color: m.avatarFg }}
                              >
                                {m.initials}
                              </span>
                              <span className="font-semibold text-[#1C1917]">{m.name}</span>
                              <span className="text-[11px] text-[#78716C]">· {m.role}</span>
                            </div>
                          ))}
                        </div>

                        {circle.joined ? (
                          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-stone-200/80 pt-2.5 text-[12.5px]">
                            <span className="font-medium text-[#57534E]">Next session RSVP:</span>
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                aria-pressed={circle.attendance === 'going'}
                                onClick={() => onSetAttendance(circle.id, 'going')}
                                className={`rounded-full px-3.5 py-1 text-[12px] font-bold transition-colors ${
                                  circle.attendance === 'going'
                                    ? 'bg-[#0F766E] text-white'
                                    : 'border border-stone-200 bg-white text-[#44403C] hover:border-teal-300'
                                }`}
                              >
                                Going
                              </button>
                              <button
                                type="button"
                                aria-pressed={circle.attendance === 'maybe'}
                                onClick={() => onSetAttendance(circle.id, 'maybe')}
                                className={`rounded-full px-3.5 py-1 text-[12px] font-bold transition-colors ${
                                  circle.attendance === 'maybe'
                                    ? 'border border-amber-300 bg-amber-50 text-[#92400E]'
                                    : 'border border-stone-200 bg-white text-[#44403C] hover:border-amber-300'
                                }`}
                              >
                                Maybe
                              </button>
                            </div>
                          </div>
                        ) : (
                          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-stone-200/80 pt-2.5 text-[12.5px]">
                            <span className="inline-flex items-center gap-1.5 font-medium text-[#57534E]">
                              <Sparkles className="h-3.5 w-3.5 text-[#E85D3F]" aria-hidden="true" />
                              {fit.mutualSlots.length} overlapping free{' '}
                              {fit.mutualSlots.length === 1 ? 'slot' : 'slots'} · {circle.occ}
                            </span>
                            <span className="rounded-full bg-white px-2.5 py-0.5 text-[11.5px] font-semibold text-[#0F766E] ring-1 ring-teal-200/80">
                              {spotsLeft > 0 ? 'Instant chat access' : 'Waitlist'}
                            </span>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Footer Actions */}
                  <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-stone-100 bg-stone-50/50 px-5 py-3.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onCheckSlotFit(circle.hostBuddyId)}
                        className="inline-flex items-center gap-1.5 rounded-full border border-stone-200 bg-white px-3.5 py-1.5 text-[13px] font-semibold text-[#57534E] transition-colors hover:border-orange-300 hover:text-[#C2410C]"
                      >
                        <CalendarClock className="h-3.5 w-3.5 text-[#E85D3F]" aria-hidden="true" />
                        Slot Match ({fit.mutualSlots.length})
                      </button>

                      {circle.joined && (
                        <button
                          type="button"
                          onClick={() => onOpenCircleChat(circle.id)}
                          className="inline-flex items-center gap-1.5 rounded-full bg-teal-50 px-3.5 py-1.5 text-[13px] font-bold text-[#0F766E] transition-colors hover:bg-teal-100"
                        >
                          <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
                          Circle Chat
                        </button>
                      )}
                    </div>

                    <button
                      type="button"
                      disabled={!circle.joined && spotsLeft === 0}
                      onClick={() => onToggleJoinCircle(circle.id)}
                      className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-[13px] font-bold transition-all ${
                        circle.joined
                          ? 'border border-teal-200 bg-teal-50 text-[#0F766E] hover:border-red-200 hover:bg-red-50 hover:text-red-700'
                          : spotsLeft === 0
                            ? 'cursor-not-allowed bg-stone-100 text-stone-400'
                            : 'bm-btn-primary text-white'
                      }`}
                    >
                      {circle.joined ? (
                        <>
                          <Check className="h-3.5 w-3.5" aria-hidden="true" />
                          Joined (Leave)
                        </>
                      ) : (
                        'Join Circle'
                      )}
                    </button>
                  </div>
                </article>
              </ScrollReveal>
            )
          })}
        </div>
      )}
    </div>
  )
}
