import { describe, expect, it } from 'vitest'
import {
  computeGrade,
  computeStreak,
  computeWpm,
  evaluateAchievements,
  formatDuration,
} from './metrics'

describe('computeWpm / computeGrade', () => {
  it('使用最小时长下限，避免开头瞬间速度爆炸', () => {
    expect(computeWpm(10, 0, 1500)).toBe(400)
    expect(computeWpm(10, 3000, 1500)).toBe(200)
    expect(computeWpm(0, 3000, 1500)).toBe(0)
  })

  it('按速度与准确率综合评级', () => {
    expect(computeGrade(100, 99)).toBe('S')
    expect(computeGrade(70, 95)).toBe('A')
    expect(computeGrade(45, 90)).toBe('B')
    expect(computeGrade(25, 80)).toBe('C')
    expect(computeGrade(10, 60)).toBe('D')
  })

  it('格式化时长', () => {
    expect(formatDuration(0)).toBe('00:00')
    expect(formatDuration(65000)).toBe('01:05')
  })
})

describe('computeStreak：连续打卡', () => {
  it('今天已完成时从今天回溯', () => {
    expect(computeStreak({ '2026-12-27': true, '2026-12-28': true, '2026-12-29': true }, '2026-12-29')).toBe(3)
  })

  it('今天未完成时从昨天回溯', () => {
    expect(computeStreak({ '2026-12-27': true, '2026-12-28': true }, '2026-12-29')).toBe(2)
    expect(computeStreak({ '2026-12-27': true, '2026-12-29': true }, '2026-12-29')).toBe(1)
    expect(computeStreak({}, '2026-12-29')).toBe(0)
  })
})

describe('evaluateAchievements：成就判定', () => {
  it('只返回新获得且符合条件的徽章', () => {
    const stats = {
      totalChars: 1200,
      sessions: [
        {
          wpm: 72,
          accuracy: 100,
          maxCombo: 55,
          score: 600,
          mode: 'blitz',
          source: 'bible',
          date: '2026-12-29',
        },
        {
          wpm: 40,
          accuracy: 90,
          maxCombo: 10,
          score: 100,
          mode: 'pinyin',
          source: 'baodian',
          date: '2026-12-29',
        },
      ],
      dailyCompleted: { '2026-12-27': true, '2026-12-28': true, '2026-12-29': true },
    }
    const earned = evaluateAchievements(stats, ['first'])
    expect(earned).not.toContain('first')
    expect(earned).toEqual(
      expect.arrayContaining(['wpm40', 'wpm70', 'perfect', 'combo50', 'chars1000', 'daily3', 'blitz500', 'bothSources']),
    )
    expect(earned).not.toContain('chars5000')
  })
})
