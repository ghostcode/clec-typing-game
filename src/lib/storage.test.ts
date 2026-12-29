import { beforeEach, describe, expect, it } from 'vitest'
import {
  appendSession,
  DEFAULT_SETTINGS,
  EMPTY_STATS,
  isValidUserStats,
  loadSettings,
  loadStats,
  recordFuzzyMistakes,
  recordMistakes,
  saveSettings,
  saveStats,
} from './storage'
import type { KeyImprovement } from '../types'

const session: KeyImprovement = {
  date: '2026-12-29',
  mode: 'daily',
  passageId: 'p-1',
  title: '测试段落',
  source: 'bible',
  chapter: '复利',
  wpm: 55,
  kpm: 140,
  accuracy: 96,
  score: 320,
  durationMs: 12000,
  correctChars: 55,
  errorChars: 2,
  maxCombo: 18,
  grade: 'A',
  textLength: 57,
}

beforeEach(() => {
  localStorage.clear()
})

describe('storage 读写与默认值', () => {
  it('读写设置与统计，旧数据补齐新增默认字段', () => {
    expect(loadSettings()).toEqual(DEFAULT_SETTINGS)
    expect(loadStats()).toEqual(EMPTY_STATS)
    localStorage.setItem('clec-type:stats:v1', JSON.stringify({ totalChars: 10 }))
    const loaded = loadStats()
    expect(loaded.totalChars).toBe(10)
    expect(loaded.masteredTerms).toEqual([])
    expect(loaded.sessions).toEqual([])
    saveSettings({ ...DEFAULT_SETTINGS, dailyGoal: 10 })
    expect(loadSettings().dailyGoal).toBe(10)
    saveStats({ ...EMPTY_STATS, totalChars: 42 })
    expect(loadStats().totalChars).toBe(42)
  })

  it('校验导入备份结构', () => {
    expect(isValidUserStats(EMPTY_STATS)).toBe(true)
    expect(isValidUserStats({ totalChars: 1 })).toBe(false)
    expect(isValidUserStats(null)).toBe(false)
  })
})

describe('统计累计', () => {
  it('累计成绩并在每日模式标记今日完成', () => {
    const next = appendSession(EMPTY_STATS, session)
    expect(next.totalChars).toBe(55)
    expect(next.totalErrors).toBe(2)
    expect(next.bestWpm).toBe(55)
    expect(next.sessions).toHaveLength(1)
    expect(next.dailyCompleted['2026-12-29']).toBe(true)
  })

  it('累计错字与发音容错事件', () => {
    const m1 = recordMistakes({}, ['张', '张', '长'])
    expect(m1['张'].count).toBe(2)
    const m2 = recordMistakes(m1, ['张'])
    expect(m2['张'].count).toBe(3)
    expect(m2['长'].count).toBe(1)

    const ev = { char: '张', expected: 'zhang', typed: 'zang', category: '前后鼻音' as const }
    const f1 = recordFuzzyMistakes({}, [ev, ev])
    expect(Object.values(f1)[0].count).toBe(2)
    expect(recordFuzzyMistakes(f1, [])).toBe(f1)
  })
})
