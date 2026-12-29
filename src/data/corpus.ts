import type { Difficulty, Passage, SourceId } from '../types'
import corpus from './corpus.json'
import { TERM_DEFINITIONS } from './glossary'

export interface TermItem {
  text: string
  source: SourceId
  chapter: string
  page?: number
  definition: string
}

/** 紧凑题库格式：chapters / passages / terms 均为数组，加载时还原为领域对象 */
interface CompactCorpus {
  chapters: Array<[SourceId, string]>
  passages: Array<[number, number, Difficulty, string]>
  terms: Array<[string, SourceId, string, number]>
  totalChars: number
}

const raw = corpus as unknown as CompactCorpus

function titleOf(text: string): string {
  const chars = Array.from(text)
  return chars.length > 20 ? `${chars.slice(0, 20).join('')}…` : text
}

export const PASSAGES: Passage[] = raw.passages.map(([ci, page, difficulty, text], i) => {
  const [source, chapter] = raw.chapters[ci]
  return {
    id: `p-${i}`,
    source,
    chapter,
    title: titleOf(text),
    text,
    page: page || undefined,
    difficulty,
    kind: 'passage',
  }
})

export const TERMS: TermItem[] = raw.terms.map(([text, source, chapter, page]) => ({
  text,
  source,
  chapter,
  page: page || undefined,
  definition: TERM_DEFINITIONS[text] ?? '专业术语',
}))

export const TOTAL_SOURCE_CHARS = raw.totalChars
