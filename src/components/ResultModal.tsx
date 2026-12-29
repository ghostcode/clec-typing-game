import { useRef } from 'react'
import { ArrowRight, Award, RotateCcw, Sparkles, X } from 'lucide-react'
import type { EngineResult } from '../hooks/types'
import { useDialogA11y } from '../hooks/useDialogA11y'
import { ACHIEVEMENTS, formatDuration, GRADE_COLOR, GRADE_TITLE } from '../lib/metrics'

interface Props {
  result: EngineResult
  newAchievements: string[]
  onNext: () => void
  onRetry: () => void
  onClose: () => void
}

function SpeedChart({ history }: { history: EngineResult['history'] }) {
  const w = 420
  const h = 110
  const pad = 12
  const data = history.length > 1 ? history : [{ sec: 0, wpm: 0, accuracy: 100 }, ...history]
  const maxWpm = Math.max(30, ...data.map((d) => d.wpm))
  const x = (i: number) => pad + (i / Math.max(1, data.length - 1)) * (w - pad * 2)
  const y = (v: number) => h - pad - (v / maxWpm) * (h - pad * 2)
  const line = data.map((d, i) => `${x(i)},${y(d.wpm)}`).join(' ')
  const area = `${pad},${h - pad} ${line} ${x(data.length - 1)},${h - pad}`

  return (
    <div className="rounded-xl border hairline bg-canvas/50 p-3">
      <div className="mb-1 flex items-center justify-between text-[10px] text-faint">
        <span>速度曲线 · 字/分</span>
        <span className="tabular font-mono">峰值 {Math.round(maxWpm)}</span>
      </div>
      <svg viewBox={`0 0 ${w} ${h}`} className="h-[110px] w-full">
        <defs>
          <linearGradient id="speedFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--c-accent)" stopOpacity="0.28" />
            <stop offset="100%" stopColor="var(--c-accent)" stopOpacity="0" />
          </linearGradient>
        </defs>
        {[0.25, 0.5, 0.75].map((p) => (
          <line
            key={p}
            x1={pad}
            x2={w - pad}
            y1={pad + (h - pad * 2) * p}
            y2={pad + (h - pad * 2) * p}
            stroke="var(--c-line)"
            strokeDasharray="3 4"
          />
        ))}
        <polygon points={area} fill="url(#speedFill)" />
        <polyline
          points={line}
          fill="none"
          stroke="var(--c-accent)"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {data.map((d, i) => (
          <circle
            key={i}
            cx={x(i)}
            cy={y(d.wpm)}
            r={i === data.length - 1 ? 3.5 : 2}
            fill="var(--c-accent)"
          />
        ))}
      </svg>
    </div>
  )
}

export function ResultModal({ result, newAchievements, onNext, onRetry, onClose }: Props) {
  const panelRef = useRef<HTMLDivElement>(null)
  useDialogA11y(panelRef, onClose)
  const mistakes = Object.entries(
    result.mistakes.reduce<Record<string, number>>((acc, ch) => {
      acc[ch] = (acc[ch] ?? 0) + 1
      return acc
    }, {}),
  ).sort((a, b) => b[1] - a[1])

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
      <div
        ref={panelRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby="result-title"
        className="animate-fade-up glass relative max-h-[92vh] w-full max-w-[540px] overflow-y-auto rounded-2xl p-6 shadow-2xl sm:p-7 outline-none"
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 rounded-lg p-1.5 text-muted transition hover:bg-surface-2 hover:text-ink"
          aria-label="关闭"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="flex items-center gap-5">
          <div className="flex h-[86px] w-[86px] shrink-0 flex-col items-center justify-center rounded-2xl border border-accent/30 bg-accent-soft">
            <span className={`font-serif text-[46px] leading-none font-bold ${GRADE_COLOR[result.grade]}`}>
              {result.grade}
            </span>
            <span className="mt-0.5 text-[10px] text-muted">评级</span>
          </div>
          <div>
            <div className="flex items-center gap-1.5 text-[11px] tracking-[0.14em] text-accent uppercase">
              <Sparkles className="h-3 w-3" /> 本段完成
            </div>
            <h2 id="result-title" className="font-serif text-[26px] font-semibold text-ink">
              {GRADE_TITLE[result.grade]}
            </h2>
            <p className="mt-1 truncate text-[12px] text-muted">
              {result.passage?.title ?? '练习结束'} · {result.passage?.chapter ?? ''}
            </p>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-4 gap-2">
          {[
            { label: '速度', value: `${result.wpm}`, unit: '字/分' },
            { label: '准确率', value: `${result.accuracy}%`, unit: '' },
            { label: '得分', value: `${result.score}`, unit: '' },
            { label: '用时', value: formatDuration(result.durationMs), unit: '' },
          ].map((stat) => (
            <div key={stat.label} className="rounded-xl bg-surface-2/70 p-3 text-center">
              <div className="text-[10px] text-muted">{stat.label}</div>
              <div className="tabular mt-1 font-mono text-[19px] font-medium text-ink">
                {stat.value}
              </div>
              {stat.unit && <div className="text-[9px] text-faint">{stat.unit}</div>}
            </div>
          ))}
        </div>

        <div className="mt-4">
          <SpeedChart history={result.history} />
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted">
          <span>
            正确字符 <b className="font-mono text-good">{result.correctChars}</b> · 失误{' '}
            <b className="font-mono text-bad">{result.errorChars}</b> · 最高连击{' '}
            <b className="font-mono text-accent">{result.maxCombo}</b>
          </span>
        </div>

        {mistakes.length > 0 && (
          <div className="mt-4 rounded-xl border hairline bg-canvas/40 p-3">
            <div className="mb-2 text-[11px] text-muted">需加强的字符（已加入错字本）</div>
            <div className="flex flex-wrap gap-1.5">
              {mistakes.slice(0, 18).map(([ch, n]) => (
                <span
                  key={ch}
                  className="rounded-md border border-bad/25 bg-bad/10 px-2 py-0.5 font-serif text-[14px] text-bad"
                  title={`错误 ${n} 次`}
                >
                  {ch}
                  <sup className="ml-0.5 font-mono text-[9px]">{n}</sup>
                </span>
              ))}
            </div>
          </div>
        )}

        {newAchievements.length > 0 && (
          <div className="mt-4 rounded-xl border border-accent/30 bg-accent-soft p-3">
            <div className="mb-1.5 flex items-center gap-1.5 text-[11px] font-medium text-accent">
              <Award className="h-3.5 w-3.5" /> 解锁新徽章
            </div>
            <div className="flex flex-wrap gap-2">
              {newAchievements.map((id) => {
                const a = ACHIEVEMENTS.find((x) => x.id === id)
                return a ? (
                  <span key={id} className="text-[12px] text-ink">
                    {a.icon} {a.name}
                  </span>
                ) : null
              })}
            </div>
          </div>
        )}

        <div className="mt-6 flex gap-2.5">
          <button
            type="button"
            onClick={onRetry}
            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border hairline bg-surface-2 py-2.5 text-[13px] font-medium text-ink transition hover:bg-surface"
          >
            <RotateCcw className="h-4 w-4" />
            再练一次
          </button>
          <button
            type="button"
            onClick={onNext}
            className="inline-flex flex-[1.4] items-center justify-center gap-1.5 rounded-xl bg-accent py-2.5 text-[13px] font-semibold text-canvas transition hover:brightness-110"
          >
            下一段
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  )
}
