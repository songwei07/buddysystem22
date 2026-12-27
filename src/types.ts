export type DayKey = 'Mon' | 'Tue' | 'Wed' | 'Thu' | 'Fri' | 'Sat' | 'Sun'

export type SlotKey = 'morning' | 'early_pm' | 'late_pm' | 'evening' | 'night'

export type SlotId = `${DayKey}-${SlotKey}`

export type Program =
  | 'Software Engineering'
  | 'Artificial Intelligence'
  | 'Computer Systems & Network'
  | 'Data Science'
  | 'Information Systems'

export type YearOfStudy = 'Year 1' | 'Year 2' | 'Year 3' | 'Year 4'

export type OCC = 'OCC 1' | 'OCC 2' | 'OCC 3' | 'OCC 4'

export type Modality = 'In-Person' | 'Online' | 'Hybrid'

export type ComfortStyle =
  | 'Quiet 1-on-1'
  | 'Small Circle (3-4)'
  | 'Active & Social'

export type TabId =
  | 'discover'
  | 'study_groups'
  | 'schedule'
  | 'activities'
  | 'messages'

export type ScheduleSubTab = 'overlap' | 'profile'

export interface UserProfile {
  id: string
  name: string
  initials: string
  avatarUrl?: string
  avatarColor?: string
  email: string
  verified: boolean
  country: string
  program: Program | ''
  year: YearOfStudy | ''
  occ: OCC | ''
  residence: string
  offCampus: boolean
  modality: Modality | ''
  comfortStyle: ComfortStyle | ''
  anonymousIntro: boolean
  visibility: 'Verified FSKTM Only' | 'Same OCC Priority' | 'All UM Students'
  courses: string[]
  hobbies: string[]
  studyGoals: string[]
  bio: string
  availability: SlotId[]
}

export interface BuddyCandidate {
  id: string
  name: string
  initials: string
  avatarBg: string
  avatarFg: string
  email: string
  verified: boolean
  country: string
  languages: string[]
  program: Program
  year: YearOfStudy
  occ: OCC
  residence: string
  offCampus: boolean
  modality: Modality
  comfortStyle: ComfortStyle
  anonymousFriendly: boolean
  courses: string[]
  hobbies: string[]
  studyGoals: string[]
  bio: string
  availability: SlotId[]
  activeStatus: string
  lookingFor: ('Study Buddy' | 'Assignment Group' | 'Interest Friend' | 'PEKOM Outing Buddy')[]
}

export interface AIWeights {
  hobbies: number
  timetable: number
  courseOcc: number
  comfortLocation: number
  preferCrossOcc: boolean
}

export interface CompatibilityBreakdown {
  overall: number
  hobbies: number
  timetable: number
  courseOcc: number
  comfortLocation: number
  sharedHobbies: string[]
  sharedCourses: string[]
  mutualSlots: SlotId[]
  sameOcc: boolean
  sameResidenceArea: boolean
  headlineReason: string
  tradeoff: string | null
  reasons: string[]
}

export interface StudyCircle {
  id: string
  name: string
  course: string
  occ: OCC | 'Cross-OCC'
  goal: 'Assignment Group' | 'Exam Revision' | 'Weekly Study Circle'
  modality: Modality
  venue: string
  description: string
  members: { name: string; initials: string; role: string; avatarBg: string; avatarFg: string }[]
  maxMembers: number
  joined: boolean
  attendance: 'going' | 'maybe' | 'none'
  completedSessions: number
  scheduleSlots: SlotId[]
  nextSession: string
  tags: string[]
  hostBuddyId: string
}

export interface ActivitySuggestion {
  id: string
  title: string
  category: 'Casual Hangout' | 'Study Spot' | 'PEKOM Partner Outing' | 'Online Hangout'
  modality: Modality
  dateLabel: string
  timeLabel: string
  venue: string
  description: string
  relatedHobbies: string[]
  idealGroupSize: string
  lowPressureTip: string
  isPekomPartner?: boolean
}

export interface PairRequest {
  id: string
  direction: 'incoming' | 'sent'
  buddyId: string
  buddyName: string
  buddyInitials: string
  buddyMeta: string
  purpose: string
  icebreaker: string
  proposedSlot?: SlotId
  proposedVenue?: string
  anonymousMode?: boolean
  timestamp: string
  status: 'pending' | 'accepted' | 'declined' | 'withdrawn'
}

export interface ChatPollProposal {
  title: string
  dateLabel: string
  venue: string
  modality: Modality
  votes: number
  userVoted: boolean
}

export interface ChatMessage {
  id: string
  sender: 'me' | 'peer' | 'system'
  senderName: string
  text: string
  translatedText?: string
  sourceLang?: string
  timestamp: string
  isIcebreaker?: boolean
  proposal?: ChatPollProposal
}

export interface ChatThread {
  id: string
  kind: 'buddy' | 'circle'
  targetId: string
  title: string
  subtitle: string
  initials: string
  avatarBg: string
  avatarFg: string
  verified?: boolean
  anonymousActive?: boolean
  unread: number
  messages: ChatMessage[]
  comfortRated?: number
}

export interface AppNotification {
  id: string
  title: string
  detail: string
  timestamp: string
  read: boolean
  targetTab: TabId
  targetThreadId?: string
}

export interface TelemetryEntry {
  participantId: string
  taskName: string
  durationSec: number
  errors: number
  path: string[]
  completedAt: string
}

export interface ToastItem {
  id: string
  message: string
  tone?: 'success' | 'info' | 'warning'
}
