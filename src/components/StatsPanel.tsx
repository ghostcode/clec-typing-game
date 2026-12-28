import { Activity, Flame, Gauge, Timer, Trophy, Zap } from 'lucide-react'
import type { KeyImprovement } from '../types'
import { formatDuration } from '../lib/metrics'

const KEY_ROWS = ['qwertyuiop', 'asdfghjkl', 'zxcvbnm']

interface Props {
  wpm: number
  kpm: number
  accuracy: number
  combo: number
  score: number
  elapsed: number
  remainingMs?: number
  nextKey: string
  recent: KeyImprovement[]
  className?: string
}

export function StatsPanel({
  wpm,
  kpm,
  accuracy,
  combo,
  score,
  elapsed,
  remainingMs,
  nextKey,
  recent,
  className = '',
}: Props) {
  const target = nextKey.toLowerCase()
  const circumference = 2 * Math.PI * 30
  const dash = circumference * (1 - accuracy / 100)

  return (
    <aside className={`flex w-full flex-col gap-4 lg:w-[256px] lg:shrink-0 ${className}`}>
      {/* 核心实时指标 */}
      <section className="glass rounded-2xl p-4">
        <div className="mb-3 flex items-center gap-2 text-[11px] font-semibold tracking-[0.14em] text-muted uppercase">
          <Activity className="h-3.5 w-3.5 text-accent" />
          实时表现
        </div>

        <div className="flex items-end justify-between border-b hairline pb-4">
          <div>
            <div className="flex items-baseline gap-1.5">
              <span className="tabular font-mono text-[44px] leading-none font-medium text-ink">
                {wpm}
              </span>
              <span className="text-[11px] text-muted">字/分</span>
            </div>
            <div className="tabular mt-1 font-mono text-[11px] text-faint">
              {kpm} 键/分 · {formatDuration(elapsed)}
            </div>
          </div>
          <div className="relative h-[74px] w-[74px]">
            <svg viewBox="0 0 72 72" className="h-full w-full -rotate-90">
              <circle cx="36" cy="36" r="30" fill="none" stroke="var(--c-surface-2)" strokeWidth="5" />
              <circle
                cx="36"
                cy="36"
                r="30"
                fill="none"
                stroke={accuracy >= 95 ? 'var(--c-good)' : accuracy >= 85 ? 'var(--c-accent)' : 'var(--c-bad)'}
                strokeWidth="5"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={dash}
                className="transition-[stroke-dashoffset] duration-300"
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="tabular font-mono text-[15px] font-medium text-ink">{accuracy}%</span>
              <span className="text-[9px] text-faint">准确率</span>
            </div>
          </div>
        </div>

        <div className="mt-3 grid grid-cols-3 gap-2">
          <div className="rounded-xl bg-surface-2/60 p-2.5 text-center">
            <div className="flex items-center justify-center gap-1 text-[10px] text-muted">
              <Flame className="h-3 w-3 text-accent" /> 连击
            </div>
            <div
              key={combo}
              className="tabular animate-pop font-mono text-[17px] font-medium text-accent"
            >
              {combo}
            </div>
          </div>
          <div className="rounded-xl bg-surface-2/60 p-2.5 text-center">
            <div className="flex items-center justify-center gap-1 text-[10px] text-muted">
              <Zap className="h-3 w-3 text-accent" /> 得分
            </div>
            <div className="tabular font-mono text-[17px] font-medium text-ink">{score}</div>
          </div>
          <div className="rounded-xl bg-surface-2/60 p-2.5 text-center">
            <div className="flex items-center justify-center gap-1 text-[10px] text-muted">
              <Timer className="h-3 w-3 text-accent" /> {remainingMs !== undefined ? '剩余' : '用时'}
            </div>
            <div
              className={`tabular font-mono text-[17px] font-medium ${
                remainingMs !== undefined && remainingMs <= 10000 ? 'text-bad' : 'text-ink'
              }`}
            >
              {remainingMs !== undefined
                ? `${Math.ceil(remainingMs / 1000)}s`
                : formatDuration(elapsed)}
            </div>
          </div>
        </div>
      </section>

      {/* 键位提示 */}
      <section className="glass rounded-2xl p-4">
        <div className="mb-3 flex items-center gap-2 text-[11px] font-semibold tracking-[0.14em] text-muted uppercase">
          <Gauge className="h-3.5 w-3.5 text-accent" />
          下一键位
        </div>
        <div className="space-y-1.5 rounded-xl bg-canvas/50 p-2.5">
          {KEY_ROWS.map((row, r) => (
            <div key={r} className="flex justify-center gap-1">
              {Array.from(row).map((k) => {
                const active = k === target
                return (
                  <div
                    key={k}
                    className={`flex h-6 w-6 items-center justify-center rounded-[5px] border font-mono text-[10px] transition-all duration-100 ${
                      active
                        ? 'scale-110 border-accent bg-accent text-canvas font-semibold shadow-[0_0_14px_var(--c-accent-soft)]'
                        : 'hairline bg-surface text-faint'
                    }`}
                  >
                    {k.toUpperCase()}
                  </div>
                )
              })}
            </div>
          ))}
        </div>
        <div className="mt-2.5 text-center font-mono text-[11px] text-faint">
          {target ? (
            <>
              按下 <span className="text-accent">{target.toUpperCase()}</span>
            </>
          ) : (
            '使用中文输入法上屏'
          )}
        </div>
      </section>

      {/* 最近成绩 */}
      {recent.length > 0 && (
        <section className="glass rounded-2xl p-4">
          <div className="mb-3 flex items-center gap-2 text-[11px] font-semibold tracking-[0.14em] text-muted uppercase">
            <Trophy className="h-3.5 w-3.5 text-accent" />
            最近记录
          </div>
          <div className="space-y-2">
            {recent.slice(0, 5).map((s, i) => (
              <div key={`${s.date}-${i}`} className="flex items-center justify-between gap-2 text-[11px]">
                <span className="truncate text-muted">{s.title}</span>
                <span className="tabular shrink-0 font-mono text-ink">
                  {s.wpm} <span className="text-faint">字/分</span>
                  <span className="ml-1.5 text-good">{s.accuracy}%</span>
                </span>
              </div>
            ))}
          </div>
        </section>
      )}
    </aside>
  )
}
