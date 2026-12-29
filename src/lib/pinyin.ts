import { pinyin } from 'pinyin-pro'
import type { FuzzyCategory } from '../types'

export interface Token {
  /** 目标原文字符 */
  char: string
  /** 该字符对应的可接受拼音/字面量（首选排第一） */
  candidates: string[]
  /** 该字符是否属于汉字拼音输入 */
  isHan: boolean
  /** 是否自动跳过（标点/空白，在拼音模式下不计入输入） */
  autoPass: boolean
  /** 展示用拼音提示 */
  hint: string
  /** 原始多音读音（不含容错变体），用于界面提示 */
  readings: string[]
}

const HAN_RE = /[\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff]/

/** 常见前后鼻音、平翘舌、n/l 混淆容错 */
const FUZZY_MAP: Array<[RegExp, string]> = [
  [/zh/g, 'z'],
  [/ch/g, 'c'],
  [/sh/g, 's'],
  [/ang/g, 'an'],
  [/eng/g, 'en'],
  [/ing/g, 'in'],
  [/n/g, 'l'],
]

function fuzzyVariants(syllables: string[]): string[] {
  const out = new Set<string>()
  for (const s of syllables) {
    out.add(s)
    for (const [re, replacement] of FUZZY_MAP) {
      const v = s.replace(re, replacement)
      if (v !== s) out.add(v)
    }
    // 组合容错：先 zh->z 再 ang->an 等
    let combo = s.replace(/zh|ch|sh/g, (m) => ({ zh: 'z', ch: 'c', sh: 's' })[m] ?? m)
    combo = combo.replace(/ang|eng|ing/g, (m) => ({ ang: 'an', eng: 'en', ing: 'in' })[m] ?? m)
    if (combo !== s) out.add(combo)
  }
  return [...out]
}

/** 汉字多音读音缓存：key = 字符 + 上下文首选读音 */
const READINGS_CACHE = new Map<string, string[]>()
/** 容错候选缓存：key = strict 标记 + 读音集合 */
const CANDIDATES_CACHE = new Map<string, string[]>()

function hanReadings(char: string, primary: string): string[] {
  const key = `${char}:${primary}`
  const cached = READINGS_CACHE.get(key)
  if (cached) return cached
  let result: string[]
  try {
    const multi = pinyin(char, {
      toneType: 'none',
      type: 'array',
      multiple: true,
    }) as unknown as Array<string | string[]>
    const raw = multi.flat().map((s) => s.trim().toLowerCase()).filter(Boolean)
    const all = [...new Set([primary, ...raw].filter(Boolean))]
    result = all.length ? all : [char]
  } catch {
    result = [primary || char]
  }
  READINGS_CACHE.set(key, result)
  return result
}

function tokenCandidates(readings: string[], strict: boolean): string[] {
  const key = `${strict ? '1' : '0'}:${readings.join('|')}`
  const cached = CANDIDATES_CACHE.get(key)
  if (cached) return cached
  const result = strict ? readings : fuzzyVariants(readings)
  CANDIDATES_CACHE.set(key, result)
  return result
}

const PUNCT_RE = /^[\s，。、；：？！“”‘’（）《》「」『』【】—…·,.!?;:'"()\[\]{}<>\/\\|+=\-_*~`@#$%^&]+$/

/** 将一段中文文本拆分为打字 token 序列 */
export function tokenize(text: string, strict = false): Token[] {
  const chars = Array.from(text)
  // 整句上下文读音，避免「银行」的「行」被误注为 xing
  let primaryArr: string[] = []
  try {
    primaryArr = pinyin(text, { toneType: 'none', type: 'array' }).map((s) => s.trim().toLowerCase())
  } catch {
    primaryArr = []
  }

  const tokens: Token[] = []
  for (let i = 0; i < chars.length; i++) {
    const char = chars[i]
    if (HAN_RE.test(char)) {
      const primary = primaryArr[i] || char
      const readings = hanReadings(char, primary)
      const candidates = tokenCandidates(readings, strict)
      tokens.push({
        char,
        candidates,
        isHan: true,
        autoPass: false,
        hint: readings[0],
        readings,
      })
    } else if (PUNCT_RE.test(char)) {
      const normalized = char.trim() === '' ? ' ' : char
      tokens.push({
        char,
        candidates: [normalized],
        isHan: false,
        autoPass: true,
        hint: '',
        readings: [],
      })
    } else {
      // 英文字母与数字：直接按字符输入（大小写不敏感）
      const lower = char.toLowerCase()
      tokens.push({
        char,
        candidates: char === lower ? [lower] : [lower, char],
        isHan: false,
        autoPass: false,
        hint: '',
        readings: [],
      })
    }
  }
  // 去掉首尾自动跳过的标点/空白
  while (tokens.length && tokens[0].autoPass) tokens.shift()
  while (tokens.length && tokens[tokens.length - 1].autoPass) tokens.pop()
  return tokens
}

const FULL_WIDTH_MAP: Record<string, string> = {
  '，': ',', '。': '.', '；': ';', '：': ':', '？': '?', '！': '!',
  '（': '(', '）': ')', '【': '[', '】': ']', '《': '<', '》': '>',
  '“': '"', '”': '"', '‘': "'", '’': "'", '、': ',',
}

const HALF_WIDTH_MAP: Record<string, string> = Object.fromEntries(
  Object.entries(FULL_WIDTH_MAP).map(([full, half]) => [half, full]),
)

/** 原文输入法模式：逐字符校对，标点需输入且全半角互通，仅空白自动跳过 */
export function tokenizeRaw(text: string): Token[] {
  return Array.from(text).map((char) => {
    const isSpace = /^\s$/.test(char)
    if (isSpace) {
      return {
        char,
        candidates: [char],
        isHan: false,
        autoPass: true,
        hint: '',
        readings: [],
      }
    }
    const isPunct = PUNCT_RE.test(char)
    if (isPunct) {
      const alts = [FULL_WIDTH_MAP[char], HALF_WIDTH_MAP[char]].filter(Boolean) as string[]
      return {
        char,
        candidates: [...new Set([char, ...alts])],
        isHan: false,
        autoPass: false,
        hint: '',
        readings: [],
      }
    }
    const lower = char.toLowerCase()
    const alt = FULL_WIDTH_MAP[char]
    return {
      char,
      candidates: [...new Set([char, lower, alt].filter(Boolean))],
      isHan: HAN_RE.test(char),
      autoPass: false,
      hint: '',
      readings: [],
    }
  })
}

/** 根据输入模式生成当前段落的 token 序列 */
export function buildTokens(text: string, mode: 'pinyin' | 'raw', strict: boolean): Token[] {
  return mode === 'raw' ? tokenizeRaw(text) : tokenize(text, strict)
}

/** 当前 token 是否已经完整输入 */
export function isTokenComplete(token: Token, typed: string): boolean {
  if (token.autoPass) return true
  return token.candidates.includes(typed.toLowerCase())
}

/** 当前已输入内容是否仍是某个候选读音的前缀 */
export function isTokenPrefix(token: Token, typed: string): boolean {
  const t = typed.toLowerCase()
  return token.candidates.some((c) => c.startsWith(t))
}

function viableCandidates(token: Token, typed: string): string[] {
  const t = typed.toLowerCase()
  return token.candidates.filter((c) => c.startsWith(t) && c.length > t.length)
}

/** 获取提示（下一个待输入字母）：从所有仍匹配当前前缀的候选中给出安全键位 */
export function nextKey(token: Token | undefined, typed: string): string {
  if (!token || token.autoPass) return ''
  const t = typed.toLowerCase()
  const viable = viableCandidates(token, t)
  if (!viable.length) return token.candidates[0]?.[t.length] ?? ''
  const nextChars = viable.map((c) => c[t.length])
  const common = nextChars.find((ch) => nextChars.every((x) => x === ch))
  if (common) return common
  // 无共同下一字符时选最短候选，避免把用户引向更长的首选读音
  const shortest = viable.reduce((a, b) => (a.length <= b.length ? a : b))
  return shortest[t.length] ?? ''
}

/** 与 nextKey 自洽的输入行剩余提示 */
export function hintTail(token: Token | undefined, typed: string): string {
  if (!token || token.autoPass) return ''
  const t = typed.toLowerCase()
  const viable = viableCandidates(token, t)
  if (!viable.length) return ''
  const next = nextKey(token, t)
  const matching = viable.filter((c) => c[t.length] === next)
  const shortest = matching.reduce((a, b) => (a.length <= b.length ? a : b))
  return shortest.slice(t.length)
}

/** 判断一次容错读音属于哪类发音混淆 */
export function classifyFuzzy(expected: string, typed: string): FuzzyCategory {
  if (expected === typed) return '其他'
  const norm = (s: string) =>
    s
      .replace(/zh|ch|sh/g, (m) => ({ zh: 'z', ch: 'c', sh: 's' })[m] ?? m)
      .replace(/ang|eng|ing/g, (m) => ({ ang: 'an', eng: 'en', ing: 'in' })[m] ?? m)
      .replace(/n/g, 'l')
  if (norm(expected) !== norm(typed)) return '其他'
  const tongue = /zh|ch|sh/.test(expected) !== /zh|ch|sh/.test(typed)
  const nasal = /ang|eng|ing/.test(expected) !== /ang|eng|ing/.test(typed)
  const nl =
    /n/.test(expected.replace(/ang|eng|ing/g, '')) !==
    /n/.test(typed.replace(/ang|eng|ing/g, ''))
  if (tongue) return '平翘舌'
  if (nasal) return '前后鼻音'
  if (nl) return 'nl混淆'
  return '其他'
}

/** 把一组句子分词组，提取常见术语/关键词 */
export function extractTerms(text: string, min = 2, max = 8): string[] {
  const chunks = text.split(/[，。、；：？！（）《》「」【】\s,.;:!?()]+/)
  const out: string[] = []
  for (const chunk of chunks) {
    const clean = chunk.trim()
    if (clean.length >= min && clean.length <= max) out.push(clean)
  }
  return out
}
