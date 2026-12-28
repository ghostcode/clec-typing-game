import type { Passage, SourceId } from '../types'
import corpus from './corpus.json'

export interface TermItem {
  text: string
  source: SourceId
  chapter: string
  page?: number
}

export const PASSAGES = corpus.passages as Passage[]
export const TERMS = corpus.terms as TermItem[]
export const TOTAL_SOURCE_CHARS = corpus.totalChars
