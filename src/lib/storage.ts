import type {
  FuzzyEvent,
  FuzzyMistakeEntry,
  KeyImprovement,
  MistakeEntry,
  TypingSettings,
  UserStats,
} from '../types'

const SETTINGS_KEY = 'clec-type:settings:v1'
const STATS_KEY = 'clec-type:stats:v1'

export const DEFAULT_SETTINGS: TypingSettings = {
  theme: 'dark',
  sound: true,
  strictPinyin: false,
  showHints: true,
  dailyGoal: 3,
  fontScale: 'normal',
  lineSpacing: 'normal',
}

export const EMPTY_STATS: UserStats = {
  totalChars: 0,
  totalErrors: 0,
  sessions: [],
  mistakes: {},
  fuzzyMistakes: {},
  achievements: [],
  masteredTerms: [],
  dailyCompleted: {},
  bestWpm: 0,
  bestAccuracy: 0,
  bestCombo: 0,
}

/** 导入备份前做基本结构校验，避免坏数据污染本地统计 */
export function isValidUserStats(data: unknown): data is UserStats {
  if (!data || typeof data !== 'object') return false
  const d = data as Partial<UserStats>
  return (
    typeof d.totalChars === 'number' &&
    typeof d.totalErrors === 'number' &&
    Array.isArray(d.sessions) &&
    typeof d.mistakes === 'object' &&
    d.mistakes !== null &&
    typeof d.dailyCompleted === 'object' &&
    d.dailyCompleted !== null &&
    Array.isArray(d.achievements)
  )
}

function safeRead<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key)
    return raw ? ({ ...fallback, ...JSON.parse(raw) } as T) : fallback
  } catch {
    return fallback
  }
}

export function loadSettings(): TypingSettings {
  return safeRead(SETTINGS_KEY, DEFAULT_SETTINGS)
}

export function saveSettings(settings: TypingSettings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings))
  } catch {
    /* storage unavailable */
  }
}

export function loadStats(): UserStats {
  return safeRead(STATS_KEY, EMPTY_STATS)
}

export function saveStats(stats: UserStats): void {
  try {
    localStorage.setItem(STATS_KEY, JSON.stringify(stats))
  } catch {
    /* storage unavailable */
  }
}

export function recordMistakes(
  mistakes: Record<string, MistakeEntry>,
  chars: string[],
): Record<string, MistakeEntry> {
  const next = { ...mistakes }
  const now = Date.now()
  for (const char of chars) {
    const prev = next[char]
    next[char] = {
      char,
      count: (prev?.count ?? 0) + 1,
      lastAt: now,
    }
  }
  return next
}

export function recordFuzzyMistakes(
  mistakes: Record<string, FuzzyMistakeEntry>,
  events: FuzzyEvent[],
): Record<string, FuzzyMistakeEntry> {
  if (!events.length) return mistakes
  const next = { ...mistakes }
  const now = Date.now()
  for (const ev of events) {
    const key = `${ev.expected}|${ev.typed}|${ev.category}`
    const prev = next[key]
    next[key] = {
      ...ev,
      count: (prev?.count ?? 0) + 1,
      lastAt: now,
    }
  }
  return next
}

export function appendSession(stats: UserStats, session: KeyImprovement): UserStats {
  return {
    ...stats,
    totalChars: stats.totalChars + session.correctChars,
    totalErrors: stats.totalErrors + session.errorChars,
    sessions: [session, ...stats.sessions].slice(0, 400),
    bestWpm: Math.max(stats.bestWpm, session.wpm),
    bestAccuracy: Math.max(stats.bestAccuracy, session.accuracy),
    bestCombo: Math.max(stats.bestCombo, session.maxCombo),
    dailyCompleted:
      session.mode === 'daily'
        ? { ...stats.dailyCompleted, [session.date]: true }
        : stats.dailyCompleted,
  }
}
