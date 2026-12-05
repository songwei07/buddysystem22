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
    <div className="bm-animate-enter space-y-8">
      <div className="max-w-3xl">
        <h1 className="text-[26px] font-extrabold tracking-[-0.025em] text-[#1C1917] lg:text-[30px]">
          Buddy Outings &amp; Icebreaker Activities
        </h1>
        <p className="mt-1.5 text-[14.5px] leading-relaxed text-[#57534E]">
          Already paired with a buddy or study circle? Pick a relaxed first activity to reduce
          awkwardness — casual campus hangouts, quiet study spots, online co-study, or optional
          PEKOM partner outings you can attend together.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            aria-pressed={category === cat}
            onClick={() => setCategory(cat)}
            className={`rounded-full border px-3.5 py-1.5 text-[13.5px] font-semibold transition-colors ${
              category === cat
                ? 'border-[#E85D3F] bg-[#E85D3F] text-white'
                : 'border-slate-200 bg-white text-[#44403C] hover:border-orange-300 hover:text-[#C2410C]'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
        {filtered.map((act, idx) => {
          const matchingHobbies = act.relatedHobbies.filter((h) => userHobbies.includes(h))
          const primaryHobby = matchingHobbies[0] ?? act.relatedHobbies[0]

          return (
            <ScrollReveal key={act.id} delayMs={(idx % 4) * 55}>
              <article
                className="bm-card flex h-full flex-col justify-between rounded-3xl p-5 sm:p-6"
              >
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`rounded-full px-3 py-0.5 text-[13px] font-bold ${
                        act.isPekomPartner
                          ? 'bg-orange-50 text-[#C2410C]'
                          : act.category === 'Online Hangout'
                            ? 'bg-sky-50 text-[#0369A1]'
                            : 'bg-teal-50 text-[#0F766E]'
                      }`}
                    >
                      {act.category}
                    </span>
                    <span className="rounded-full bg-slate-100 px-3 py-0.5 text-[13px] font-semibold text-[#57534E]">
                      {act.modality}
                    </span>
                  </div>
                  <span className="inline-flex items-center gap-1.5 text-[14px] text-[#57534E]">
                    <Users className="h-4 w-4 text-[#E85D3F]" aria-hidden="true" />
                    {act.idealGroupSize}
                  </span>
                </div>

                <h2 className="mt-2.5 text-[18px] font-bold text-[#1C1917]">{act.title}</h2>
                <p className="mt-1.5 text-[14px] leading-relaxed text-[#44403C]">{act.description}</p>

                <div className="mt-3.5 flex flex-wrap gap-x-4 gap-y-1.5 text-[13.5px] text-[#57534E]">
                  <span className="inline-flex items-center gap-2">
                    <Calendar className="h-4 w-4 text-[#E85D3F]" aria-hidden="true" />
                    {act.dateLabel} · {act.timeLabel}
                  </span>
                  <span className="inline-flex items-center gap-2">
                    <MapPin className="h-4 w-4 text-[#EA580C]" aria-hidden="true" />
                    {act.venue}
                  </span>
                </div>

                <div className="mt-4 flex items-start gap-2.5 rounded-2xl border border-amber-200/70 bg-amber-50/60 p-4 text-[14px] text-[#78350F]">
                  <Lightbulb
                    className="mt-0.5 h-4 w-4 shrink-0 text-[#D97706]"
                    aria-hidden="true"
                  />
                  <span>
                    <strong className="font-bold">Low-pressure tip:</strong> {act.lowPressureTip}
                  </span>
                </div>

                <div className="mt-4 flex flex-wrap gap-2">
                  {act.relatedHobbies.map((h) => {
                    const isYours = userHobbies.includes(h)
                    return (
                      <span
                        key={h}
                        className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[14px] font-medium ${
                          isYours ? 'bg-orange-50 text-[#C2410C]' : 'bg-slate-100 text-[#57534E]'
                        }`}
                      >
                        {isYours && <Check className="h-3.5 w-3.5" aria-hidden="true" />}
                        {isYours ? `Shared hobby: ${h}` : h}
                      </span>
                    )
                  })}
                </div>
              </div>

              <div className="mt-5 flex flex-wrap items-center justify-between gap-2.5 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={() => onFindBuddyForHobby(primaryHobby)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3.5 py-2 text-[13px] font-semibold text-[#44403C] transition-colors hover:border-orange-300 hover:text-[#C2410C]"
                >
                  <Compass className="h-3.5 w-3.5 text-[#E85D3F]" aria-hidden="true" />
                  Find {primaryHobby} Buddies
                </button>

                <button
                  type="button"
                  onClick={() => onProposeActivity(act)}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#E85D3F] px-4 py-2 text-[13.5px] font-bold text-white transition-colors hover:bg-[#C2410C]"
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

      <div className="bm-panel flex items-start gap-3 rounded-2xl p-5 text-[15px] text-[#57534E]">
        <Sparkles className="mt-0.5 h-5 w-5 shrink-0 text-[#E85D3F]" aria-hidden="true" />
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
