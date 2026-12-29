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

export type GameMode = 'pinyin' | 'raw' | 'blitz' | 'mistakes' | 'daily' | 'flashcards'

export type FuzzyCategory = '平翘舌' | '前后鼻音' | 'nl混淆' | '其他'

export interface FuzzyEvent {
  char: string
  expected: string
  typed: string
  category: FuzzyCategory
}

export interface FuzzyMistakeEntry extends FuzzyEvent {
  count: number
  lastAt: number
}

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
  fontScale: 'normal' | 'large'
  lineSpacing: 'normal' | 'relaxed'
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
  fuzzyMistakes: Record<string, FuzzyMistakeEntry>
  achievements: string[]
  masteredTerms: string[]
  dailyCompleted: Record<string, boolean>
  bestWpm: number
  bestAccuracy: number
  bestCombo: number
}
