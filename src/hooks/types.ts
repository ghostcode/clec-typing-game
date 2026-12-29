import type { FuzzyEvent, Grade, Passage } from '../types'

export interface EngineResult {
  wpm: number
  kpm: number
  accuracy: number
  score: number
  durationMs: number
  correctChars: number
  errorChars: number
  maxCombo: number
  grade: Grade
  mistakes: string[]
  fuzzyMistakes: FuzzyEvent[]
  history: Array<{ sec: number; wpm: number; accuracy: number }>
  passage: Passage | undefined
  textLength: number
}
