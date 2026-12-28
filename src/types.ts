export type SourceId = 'baodian' | 'bible'

export type Difficulty = 1 | 2 | 3

export interface Passage {
  id: string
  source: SourceId
  chapter: string
  title: string
  text: string
  page?: number
  difficulty: Difficulty
  kind: 'passage' | 'term'
}

export interface CorpusMeta {
  source: SourceId
  name: string
  subtitle: string
  chapters: string[]
  passageCount: number
  termCount: number
}

export type GameMode = 'pinyin' | 'raw' | 'blitz' | 'mistakes' | 'daily'

export interface KeyImprovement {
  date: string
  mode: GameMode
  passageId: string
  title: string
  source: SourceId
  chapter: string
  wpm: number
  kpm: number
  accuracy: number
  score: number
  durationMs: number
  correctChars: number
  errorChars: number
  maxCombo: number
  grade: Grade
  textLength: number
}

export type Grade = 'S' | 'A' | 'B' | 'C' | 'D'

export interface TypingSettings {
  theme: 'dark' | 'light'
  sound: boolean
  strictPinyin: boolean
  showHints: boolean
  dailyGoal: number
}

export interface MistakeEntry {
  char: string
  count: number
  lastAt: number
}

export interface UserStats {
  totalChars: number
  totalErrors: number
  sessions: KeyImprovement[]
  mistakes: Record<string, MistakeEntry>
  achievements: string[]
  dailyCompleted: Record<string, boolean>
  bestWpm: number
  bestAccuracy: number
  bestCombo: number
}
