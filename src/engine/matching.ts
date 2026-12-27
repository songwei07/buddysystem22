import {
  AIWeights,
  BuddyCandidate,
  CompatibilityBreakdown,
  DayKey,
  SlotId,
  SlotKey,
  StudyCircle,
  UserProfile,
} from '../types'

export const DAYS: DayKey[] = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

export const SLOTS: { key: SlotKey; label: string; range: string }[] = [
  { key: 'morning', label: 'Morning', range: '9 AM – 12 PM' },
  { key: 'early_pm', label: 'Early PM', range: '12 PM – 3 PM' },
  { key: 'late_pm', label: 'Late PM', range: '3 PM – 6 PM' },
  { key: 'evening', label: 'Evening', range: '6 PM – 9 PM' },
  { key: 'night', label: 'Night', range: '9 PM – 12 AM' },
]

export function formatSlotLabel(slotId: SlotId): string {
  const [day, slotKey] = slotId.split('-') as [DayKey, SlotKey]
  const found = SLOTS.find((s) => s.key === slotKey)
  return found ? `${day} · ${found.label} (${found.range})` : slotId
}

export function normalizeWeights(weights: AIWeights) {
  const sum =
    weights.hobbies +
    weights.timetable +
    weights.courseOcc +
    weights.comfortLocation
  if (sum <= 0) {
    return { hobbies: 0.35, timetable: 0.25, courseOcc: 0.25, comfortLocation: 0.15 }
  }
  return {
    hobbies: weights.hobbies / sum,
    timetable: weights.timetable / sum,
    courseOcc: weights.courseOcc / sum,
    comfortLocation: weights.comfortLocation / sum,
  }
}

export function computeBuddyCompatibility(
  user: UserProfile,
  buddy: BuddyCandidate,
  weights: AIWeights,
  feedbackBoost = 0,
): CompatibilityBreakdown {
  // 1. Hobby similarity (Jaccard + shared bonus)
  const userHobbies = new Set(user.hobbies)
  const sharedHobbies = buddy.hobbies.filter((h) => userHobbies.has(h))
  const unionHobbies = new Set([...user.hobbies, ...buddy.hobbies]).size
  const hobbiesScore =
    user.hobbies.length === 0
      ? 50
      : Math.round(
          Math.min(
            100,
            Math.max(
              25,
              (unionHobbies === 0
                ? 0.5
                : Math.min(1, sharedHobbies.length / Math.min(3, Math.max(1, user.hobbies.length))) *
                    0.7 +
                  (sharedHobbies.length / unionHobbies) * 0.3) * 100,
            ),
          ),
        )

  // 2. Timetable overlap
  const userSlots = new Set(user.availability)
  const mutualSlots = buddy.availability.filter((s) => userSlots.has(s))
  const timetableRatio = Math.min(1, mutualSlots.length / 6)
  const timetableScore =
    user.availability.length === 0
      ? 45
      : Math.round(Math.min(100, Math.max(20, 18 + timetableRatio * 82)))

  // 3. Course & OCC compatibility
  const userCourses = new Set(user.courses)
  const sharedCourses = buddy.courses.filter((c) => userCourses.has(c))
  const sameOcc = Boolean(user.occ) && user.occ === buddy.occ
  let courseOccScore = 44
  courseOccScore += Math.min(42, sharedCourses.length * 22)
  if (user.occ) {
    if (weights.preferCrossOcc) {
      // Stakeholder Jeff Tiong insight: cross-OCC helps expand social circles
      courseOccScore += sameOcc ? 6 : 20
    } else {
      courseOccScore += sameOcc ? 20 : 8
    }
  }
  if (user.program && user.program === buddy.program) courseOccScore += 6
  courseOccScore = Math.min(100, courseOccScore)

  // 4. Comfort, modality & location compatibility
  let comfortLocationScore = 50
  const sameResidenceArea =
    Boolean(user.residence) &&
    (user.residence === buddy.residence || (user.offCampus && buddy.offCampus))
  if (sameResidenceArea) comfortLocationScore += 20
  if (user.comfortStyle) {
    if (user.comfortStyle === buddy.comfortStyle) {
      comfortLocationScore += 18
    } else if (
      (user.comfortStyle === 'Quiet 1-on-1' && buddy.comfortStyle === 'Small Circle (3-4)') ||
      (user.comfortStyle === 'Small Circle (3-4)' && buddy.comfortStyle === 'Quiet 1-on-1')
    ) {
      comfortLocationScore += 10
    }
  }
  if (user.modality) {
    if (
      user.modality === buddy.modality ||
      user.modality === 'Hybrid' ||
      buddy.modality === 'Hybrid'
    ) {
      comfortLocationScore += 12
    }
  }
  if (user.anonymousIntro && buddy.anonymousFriendly) {
    comfortLocationScore += 6
  }
  comfortLocationScore = Math.min(100, comfortLocationScore)

  const w = normalizeWeights(weights)
  const rawOverall =
    w.hobbies * hobbiesScore +
    w.timetable * timetableScore +
    w.courseOcc * courseOccScore +
    w.comfortLocation * comfortLocationScore +
    feedbackBoost

  const overall = Math.round(Math.min(99, Math.max(35, rawOverall)))

  // Plain-English AI reasoning
  const reasons: string[] = []
  if (sharedCourses.length > 0) {
    reasons.push(
      `Shares ${sharedCourses.join(', ')}${sameOcc ? ` in ${buddy.occ}` : weights.preferCrossOcc ? ` (Cross-OCC match: ${buddy.occ})` : ''}`,
    )
  } else if (weights.preferCrossOcc && !sameOcc) {
    reasons.push(`Cross-OCC match (${buddy.occ}) to help expand beyond your usual class`)
  }

  if (sharedHobbies.length > 0) {
    reasons.push(`Shared interests: ${sharedHobbies.slice(0, 3).join(', ')}`)
  }

  if (mutualSlots.length > 0) {
    reasons.push(
      `${mutualSlots.length} overlapping free ${mutualSlots.length === 1 ? 'block' : 'blocks'} this week`,
    )
  } else if (user.availability.length === 0) {
    reasons.push('Add your weekly free slots on Schedule to match study hours')
  } else {
    reasons.push('Flexible async/online coordination possible')
  }

  if (sameResidenceArea) {
    reasons.push(
      buddy.offCampus
        ? 'Both live off-campus (easy hybrid/online coordination)'
        : `Same residential area (${buddy.residence})`,
    )
  } else if (user.comfortStyle && user.comfortStyle === buddy.comfortStyle) {
    reasons.push(`Matching social pace: ${buddy.comfortStyle}`)
  }

  // 1-line human-readable summary for 2-second scannability (LINQ / EDSY principle)
  const summaryParts: string[] = []
  if (sharedCourses.length > 0) {
    summaryParts.push(sharedCourses[0].split(' ')[0])
  }
  if (mutualSlots.length > 0) {
    summaryParts.push(`${mutualSlots.length} shared free slots`)
  }
  if (sharedHobbies.length > 0) {
    summaryParts.push(sharedHobbies.slice(0, 2).join(' & '))
  }
  const headlineReason =
    summaryParts.length > 0
      ? `Matches your ${summaryParts.slice(0, 2).join(' and ')}`
      : `${buddy.program} peer in ${buddy.occ} · ${buddy.modality} study mode`

  // Honest AI uncertainty / trade-off disclosure (UXDA AI Trust & Responsibility principle)
  let tradeoff: string | null = null
  if (
    user.modality &&
    user.modality !== buddy.modality &&
    user.modality !== 'Hybrid' &&
    buddy.modality !== 'Hybrid'
  ) {
    tradeoff = `Different meetup mode (${buddy.modality} vs your ${user.modality}) — agree on online or campus first`
  } else if (user.comfortStyle && user.comfortStyle !== buddy.comfortStyle) {
    tradeoff = `Different social pace (${buddy.comfortStyle} vs your ${user.comfortStyle}) — start with a short text chat`
  } else if (user.occ && !sameOcc && !weights.preferCrossOcc) {
    tradeoff = `Different class section (${buddy.occ}) — great for new circles, check tutorial timings`
  } else if (user.availability.length > 0 && mutualSlots.length <= 2) {
    tradeoff = `Only ${mutualSlots.length} overlapping free slots this week — confirm timing early`
  } else if (!buddy.anonymousFriendly && user.anonymousIntro) {
    tradeoff = `Prefers named introductions rather than anonymous first chat`
  }

  return {
    overall,
    hobbies: hobbiesScore,
    timetable: timetableScore,
    courseOcc: courseOccScore,
    comfortLocation: comfortLocationScore,
    sharedHobbies,
    sharedCourses,
    mutualSlots,
    sameOcc,
    sameResidenceArea,
    headlineReason,
    tradeoff,
    reasons: reasons.slice(0, 3),
  }
}

export function computeCircleCompatibility(
  user: UserProfile,
  circle: StudyCircle,
): { score: number; mutualSlots: SlotId[]; courseMatch: boolean } {
  const courseMatch = user.courses.includes(circle.course)
  const userSlots = new Set(user.availability)
  const mutualSlots = circle.scheduleSlots.filter((s) => userSlots.has(s))

  let score = 46
  if (courseMatch) score += 26
  if ((user.occ && circle.occ === user.occ) || circle.occ === 'Cross-OCC') score += 10
  score += Math.min(14, mutualSlots.length * 5)
  if (
    user.modality &&
    (user.modality === circle.modality ||
      user.modality === 'Hybrid' ||
      circle.modality === 'Hybrid')
  ) {
    score += 4
  }

  return {
    score: Math.min(99, score),
    mutualSlots,
    courseMatch,
  }
}

export function generateIcebreakers(
  user: UserProfile,
  buddy: BuddyCandidate,
  breakdown: CompatibilityBreakdown,
): string[] {
  const firstName = buddy.name.split(' ')[0]
  const prompts: string[] = []

  if (breakdown.sharedCourses.length > 0 && breakdown.sharedHobbies.length > 0) {
    prompts.push(
      `Hey ${firstName}, noticed we are both taking ${breakdown.sharedCourses[0]} and enjoy ${breakdown.sharedHobbies[0]} — open to pairing up for revision or a study sprint this week?`,
    )
  } else if (breakdown.sharedCourses.length > 0) {
    prompts.push(
      `Hi ${firstName}, we are both in ${breakdown.sharedCourses[0]} (${buddy.occ}). Would you like to form a low-pressure study pair for upcoming labs?`,
    )
  }

  if (breakdown.sharedHobbies.length > 0) {
    prompts.push(
      `Hey ${firstName}, saw you also enjoy ${breakdown.sharedHobbies.slice(0, 2).join(' and ')}. No rush to meet right away — happy to chat here first.`,
    )
  }

  if (breakdown.mutualSlots.length > 0) {
    const slotText = formatSlotLabel(breakdown.mutualSlots[0])
    prompts.push(
      `Hi ${firstName}, BuddyMatch found a shared free slot on ${slotText}. Would a 45-minute cafe or library study sync work?`,
    )
  }

  if (user.anonymousIntro && buddy.anonymousFriendly) {
    prompts.push(
      `Hi ${firstName} (Anonymous Intro) — we matched at ${breakdown.overall}% compatibility. What course or hobby is keeping you busiest this week?`,
    )
  }

  if (prompts.length < 3) {
    prompts.push(
      `Hey ${firstName}, we matched at ${breakdown.overall}% in FSKTM. Open to connecting as study or campus buddies whenever you have time.`,
    )
  }

  return prompts.slice(0, 3)
}
