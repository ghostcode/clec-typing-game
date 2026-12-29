import type { FuzzyCategory, Grade } from '../types'

export const FUZZY_CATEGORY_LABEL: Record<FuzzyCategory, string> = {
  平翘舌: '平翘舌（zh/z · ch/c · sh/s）',
  前后鼻音: '前后鼻音（ang/an · eng/en · ing/in）',
  nl混淆: 'n / l 声母混淆',
  其他: '其他容错读音',
}

/** 计算截至今日（未完成今天则从昨天起算）的每日挑战连续天数 */
export function computeStreak(dailyCompleted: Record<string, boolean>, today: string): number {
  const d = new Date(`${today}T00:00:00`)
  if (Number.isNaN(d.getTime())) return 0
  if (!dailyCompleted[today]) d.setDate(d.getDate() - 1)
  let streak = 0
  while (true) {
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
    if (!dailyCompleted[key]) break
    streak += 1
    d.setDate(d.getDate() - 1)
  }
  return streak
}

export function computeWpm(correctChars: number, elapsedMs: number, minElapsedMs = 0): number {
  const d = Math.max(elapsedMs, minElapsedMs)
  if (d <= 0) return 0
  return Math.round((correctChars / d) * 60000)
}

export function computeGrade(wpm: number, accuracy: number): Grade {
  const s = wpm * (accuracy / 100)
  if (s >= 85 && accuracy >= 97) return 'S'
  if (s >= 60 && accuracy >= 93) return 'A'
  if (s >= 38 && accuracy >= 88) return 'B'
  if (s >= 20) return 'C'
  return 'D'
}

export const GRADE_TITLE: Record<Grade, string> = {
  S: '行云流水',
  A: '运指如飞',
  B: '渐入佳境',
  C: '稳扎稳打',
  D: '初露锋芒',
}

export const GRADE_COLOR: Record<Grade, string> = {
  S: 'text-amber-400',
  A: 'text-emerald-400',
  B: 'text-sky-400',
  C: 'text-violet-400',
  D: 'text-slate-400',
}

export function formatDuration(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000))
  const m = Math.floor(total / 60)
  const s = total % 60
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}

export function todayKey(): string {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

export interface AchievementDef {
  id: string
  name: string
  desc: string
  icon: string
}

export const ACHIEVEMENTS: AchievementDef[] = [
  { id: 'first', name: '初执键盘', desc: '完成第一次练习', icon: '⌨' },
  { id: 'wpm40', name: '渐入佳境', desc: '单次速度达到 40 字/分', icon: '⚡' },
  { id: 'wpm70', name: '运指如飞', desc: '单次速度达到 70 字/分', icon: '🔥' },
  { id: 'perfect', name: '一字不差', desc: '100% 准确率完成一段', icon: '◎' },
  { id: 'combo50', name: '连击大师', desc: '达成 50 连击', icon: '✦' },
  { id: 'chars1000', name: '千字符', desc: '累计正确输入 1000 字符', icon: '◆' },
  { id: 'chars5000', name: '万里挑一', desc: '累计正确输入 5000 字符', icon: '❖' },
  { id: 'daily3', name: '三日不辍', desc: '完成 3 次每日挑战', icon: '☀' },
  { id: 'blitz500', name: '闪电手', desc: '闪电战单次得分 500+', icon: '✧' },
  { id: 'bothSources', name: '博观约取', desc: '两份资料均有练习记录', icon: '◈' },
]

export function evaluateAchievements(
  stats: {
    totalChars: number
    sessions: Array<{
      wpm: number
      accuracy: number
      maxCombo: number
      score: number
      mode: string
      source: string
      date: string
    }>
    dailyCompleted: Record<string, boolean>
  },
  earned: string[],
): string[] {
  const has = (id: string) => earned.includes(id)
  const add: string[] = []
  const s = stats.sessions
  const check = (id: string, ok: boolean) => {
    if (ok && !has(id)) add.push(id)
  }

  check('first', s.length >= 1)
  check('wpm40', s.some((x) => x.wpm >= 40))
  check('wpm70', s.some((x) => x.wpm >= 70))
  check('perfect', s.some((x) => x.accuracy === 100))
  check('combo50', s.some((x) => x.maxCombo >= 50))
  check('chars1000', stats.totalChars >= 1000)
  check('chars5000', stats.totalChars >= 5000)
  check('daily3', Object.keys(stats.dailyCompleted).length >= 3)
  check('blitz500', s.some((x) => x.mode === 'blitz' && x.score >= 500))
  check('bothSources', new Set(s.map((x) => x.source)).size >= 2)
  return add
}
