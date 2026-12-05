import { useMemo, useState } from 'react'
import {
  Calendar,
  Check,
  Compass,
  Lightbulb,
  MapPin,
  Send,
  Sparkles,
  Users,
} from 'lucide-react'
import { ActivitySuggestion } from '../types'
import { ScrollReveal } from './ScrollReveal'

interface ActivitiesViewProps {
  activities: ActivitySuggestion[]
  userHobbies: string[]
  onProposeActivity: (activity: ActivitySuggestion) => void
  onFindBuddyForHobby: (hobby: string) => void
}

const CATEGORIES: ('All' | ActivitySuggestion['category'])[] = [
  'All',
  'Casual Hangout',
  'Study Spot',
  'PEKOM Partner Outing',
  'Online Hangout',
]

export function ActivitiesView({
  activities,
  userHobbies,
  onProposeActivity,
  onFindBuddyForHobby,
}: ActivitiesViewProps) {
  const [category, setCategory] = useState<'All' | ActivitySuggestion['category']>('All')

  const filtered = useMemo(() => {
    if (category === 'All') return activities
    return activities.filter((a) => a.category === category)
  }, [activities, category])

  return (
    <div className="bm-animate-enter space-y-6">
      <div className="max-w-3xl">
        <h1 className="text-[24px] font-extrabold tracking-[-0.02em] text-[#1C1917] lg:text-[28px]">
          Buddy Outings &amp; Icebreaker Activities
        </h1>
        <p className="mt-1 text-[14px] leading-relaxed text-[#57534E]">
          Pick a relaxed first meetup to reduce awkwardness — casual campus hangouts, quiet study
          spots, online co-study, or optional PEKOM partner outings you can attend together.
        </p>
      </div>

      {/* Compact Category Filter Pills */}
      <div className="flex flex-wrap items-center gap-2">
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            aria-pressed={category === cat}
            onClick={() => setCategory(cat)}
            className={`rounded-full border px-3.5 py-1.5 text-[13px] font-semibold transition-colors ${
              category === cat
                ? 'border-[#E85D3F] bg-[#E85D3F] text-white shadow-xs'
                : 'border-stone-200 bg-white text-[#44403C] hover:border-orange-300 hover:text-[#C2410C]'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Compact Cards Matching Study Circles Proportions (Landscape & Portrait) */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
        {filtered.map((act, idx) => {
          const matchingHobbies = act.relatedHobbies.filter((h) => userHobbies.includes(h))
          const primaryHobby = matchingHobbies[0] ?? act.relatedHobbies[0]

          return (
            <ScrollReveal key={act.id} delayMs={(idx % 4) * 55} className="h-full">
              <article className="bm-card flex h-full flex-col justify-between overflow-hidden rounded-3xl">
                <div>
                  {/* Tinted Visual Header Band */}
                  <div
                    className="border-b border-stone-100 px-5 py-3.5"
                    style={{
                      background: act.isPekomPartner
                        ? 'linear-gradient(125deg, rgba(254, 215, 170, 0.42) 0%, rgba(255, 253, 249, 0.92) 65%, rgba(254, 226, 226, 0.35) 100%)'
                        : 'linear-gradient(125deg, rgba(204, 251, 241, 0.34) 0%, rgba(255, 253, 249, 0.92) 65%, rgba(254, 243, 199, 0.32) 100%)',
                    }}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11.5px] font-bold ${
                            act.isPekomPartner
                              ? 'bg-orange-100/90 text-[#C2410C]'
                              : act.category === 'Online Hangout'
                                ? 'bg-amber-100/80 text-[#92400E]'
                                : 'bg-teal-50 text-[#0F766E]'
                          }`}
                        >
                          {act.category}
                        </span>
                        <span className="rounded-full bg-white/90 px-2.5 py-0.5 text-[11.5px] font-semibold text-[#57534E] ring-1 ring-stone-200/80">
                          {act.modality}
                        </span>
                      </div>

                      <span className="inline-flex items-center gap-1 rounded-full bg-white/90 px-2.5 py-0.5 text-[11.5px] font-semibold text-[#57534E] ring-1 ring-stone-200/80">
                        <Users className="h-3 w-3 text-[#E85D3F]" aria-hidden="true" />
                        {act.idealGroupSize}
                      </span>
                    </div>

                    <h2 className="mt-2 text-[16px] font-extrabold tracking-tight text-[#1C1917]">
                      {act.title}
                    </h2>
                  </div>

                  {/* Compact Card Body */}
                  <div className="space-y-3 p-5">
                    <p className="text-[13.5px] leading-relaxed text-[#44403C]">
                      {act.description}
                    </p>

                    <div className="flex flex-wrap gap-x-4 gap-y-1.5 text-[13px] text-[#57534E]">
                      <span className="inline-flex items-center gap-1.5">
                        <Calendar className="h-3.5 w-3.5 text-[#E85D3F]" aria-hidden="true" />
                        {act.dateLabel} · {act.timeLabel}
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <MapPin className="h-3.5 w-3.5 text-[#EA580C]" aria-hidden="true" />
                        {act.venue}
                      </span>
                    </div>

                    <div className="flex items-start gap-2 rounded-2xl border border-amber-200/70 bg-amber-50/55 px-3 py-2 text-[12.5px] leading-snug text-[#78350F]">
                      <Lightbulb
                        className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#D97706]"
                        aria-hidden="true"
                      />
                      <span>
                        <strong className="font-bold">Low-pressure tip:</strong>{' '}
                        {act.lowPressureTip}
                      </span>
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                      {act.relatedHobbies.map((h) => {
                        const isYours = userHobbies.includes(h)
                        return (
                          <span
                            key={h}
                            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[12px] font-semibold ${
                              isYours
                                ? 'bg-orange-50 text-[#C2410C] ring-1 ring-orange-200/70'
                                : 'bg-stone-100 text-[#57534E]'
                            }`}
                          >
                            {isYours && <Check className="h-3 w-3" aria-hidden="true" />}
                            {isYours ? `Shared: ${h}` : h}
                          </span>
                        )
                      })}
                    </div>
                  </div>
                </div>

                {/* Compact Footer Actions */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-stone-100 bg-stone-50/50 px-5 py-3.5">
                  <button
                    type="button"
                    onClick={() => onFindBuddyForHobby(primaryHobby)}
                    className="inline-flex items-center gap-1.5 rounded-full border border-stone-200 bg-white px-3.5 py-1.5 text-[12.5px] font-semibold text-[#44403C] transition-colors hover:border-orange-300 hover:text-[#C2410C]"
                  >
                    <Compass className="h-3.5 w-3.5 text-[#E85D3F]" aria-hidden="true" />
                    Find {primaryHobby} Buddies
                  </button>

                  <button
                    type="button"
                    onClick={() => onProposeActivity(act)}
                    className="bm-btn-primary inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-[13px] font-bold text-white"
                  >
                    <Send className="h-3.5 w-3.5" aria-hidden="true" />
                    Propose to Buddy / Circle
                  </button>
                </div>
              </article>
            </ScrollReveal>
          )
        })}
      </div>

      <div className="bm-panel flex items-start gap-3 rounded-2xl p-4 text-[13.5px] text-[#57534E]">
        <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-[#E85D3F]" aria-hidden="true" />
        <p>
          <strong className="font-bold text-[#1C1917]">Supported by PEKOM (FSKTM):</strong> Outings
          marked PEKOM Partner Outing are optional faculty activities surfaced as easy group plans
          for matched Buddy Circles, so students who feel nervous attending alone can arrive
          together.
        </p>
      </div>
    </div>
  )
}
