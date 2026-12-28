import { pinyin } from 'pinyin-pro'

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

function hanReadings(char: string, primary: string): string[] {
  try {
    const multi = pinyin(char, {
      toneType: 'none',
      type: 'array',
      multiple: true,
    }) as unknown as Array<string | string[]>
    const raw = multi.flat().map((s) => s.trim().toLowerCase()).filter(Boolean)
    const all = [...new Set([primary, ...raw].filter(Boolean))]
    return all.length ? all : [char]
  } catch {
    return [primary || char]
  }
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
      const candidates = strict ? readings : fuzzyVariants(readings)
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

/** 原文输入法模式：逐字符匹配，标点自动跳过、全半角互通 */
export function tokenizeRaw(text: string): Token[] {
  return Array.from(text).map((char) => {
    const lower = char.toLowerCase()
    const alt = FULL_WIDTH_MAP[char]
    const isPunct = PUNCT_RE.test(char)
    return {
      char,
      candidates: isPunct ? [char] : [...new Set([char, lower, alt].filter(Boolean))],
      isHan: HAN_RE.test(char),
      autoPass: isPunct,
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

/** 获取提示（下一个待输入字母） */
export function nextKey(token: Token | undefined, typed: string): string {
  if (!token || token.autoPass) return ''
  const primary = token.candidates[0]
  if (!primary) return ''
  return primary[typed.length] ?? ''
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
