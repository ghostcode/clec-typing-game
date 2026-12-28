import { useState } from 'react'
import { Award, History, RotateCcw, Trash2, X } from 'lucide-react'
import type { UserStats } from '../types'
import { ACHIEVEMENTS, formatDuration } from '../lib/metrics'

interface Props {
  stats: UserStats
  onClose: () => void
  onResetStats: () => void
}

export function Dashboard({ stats, onClose, onResetStats }: Props) {
  const [confirmReset, setConfirmReset] = useState(false)
  const topMistakes = Object.values(stats.mistakes).sort((a, b) => b.count - a.count).slice(0, 30)
  const avgAcc = stats.sessions.length
    ? Math.round(stats.sessions.reduce((s, x) => s + x.accuracy, 0) / stats.sessions.length)
    : 0
  const avgWpm = stats.sessions.length
    ? Math.round(stats.sessions.reduce((s, x) => s + x.wpm, 0) / stats.sessions.length)
    : 0
  const totalTime = stats.sessions.reduce((s, x) => s + x.durationMs, 0)

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
      <div className="animate-fade-up glass relative max-h-[92vh] w-full max-w-[760px] overflow-y-auto rounded-2xl p-6 shadow-2xl sm:p-7">
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 rounded-lg p-1.5 text-muted transition hover:bg-surface-2 hover:text-ink"
          aria-label="关闭"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="mb-5">
          <div className="text-[11px] tracking-[0.16em] text-accent uppercase">Growth Archive</div>
          <h2 className="font-serif text-[26px] font-semibold text-ink">成长档案</h2>
          <p className="mt-1 text-[12px] text-muted">所有记录仅保存在本机浏览器，不上传任何数据</p>
        </div>

        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          {[
            { label: '累计正确字符', value: stats.totalChars.toLocaleString() },
            { label: '练习次数', value: String(stats.sessions.length) },
            { label: '最佳速度', value: `${stats.bestWpm} 字/分` },
            { label: '平均准确率', value: `${avgAcc}%` },
            { label: '平均速度', value: `${avgWpm} 字/分` },
            { label: '最高连击', value: String(stats.bestCombo) },
            { label: '累计练习时长', value: formatDuration(totalTime) },
            { label: '获得徽章', value: `${stats.achievements.length} / ${ACHIEVEMENTS.length}` },
          ].map((item) => (
            <div key={item.label} className="rounded-xl bg-surface-2/70 p-3">
              <div className="text-[10px] text-muted">{item.label}</div>
              <div className="tabular mt-1 font-mono text-[18px] font-medium text-ink">{item.value}</div>
            </div>
          ))}
        </div>

        {/* 成就墙 */}
        <section className="mt-6">
          <div className="mb-3 flex items-center gap-2 text-[12px] font-semibold text-ink">
            <Award className="h-4 w-4 text-accent" /> 徽章墙
          </div>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
            {ACHIEVEMENTS.map((a) => {
              const earned = stats.achievements.includes(a.id)
              return (
                <div
                  key={a.id}
                  title={a.desc}
                  className={`rounded-xl border p-3 text-center transition ${
                    earned
                      ? 'border-accent/35 bg-accent-soft'
                      : 'hairline bg-surface/40 opacity-45'
                  }`}
                >
                  <div className={`text-[22px] ${earned ? 'text-accent' : 'text-faint'}`}>{a.icon}</div>
                  <div className="mt-1 text-[11px] font-medium text-ink">{a.name}</div>
                  <div className="mt-0.5 text-[9px] text-muted">{a.desc}</div>
                </div>
              )
            })}
          </div>
        </section>

        {/* 错字本 */}
        <section className="mt-6">
          <div className="mb-3 flex items-center justify-between">
            <div className="text-[12px] font-semibold text-ink">错字本 · 高频薄弱字</div>
            <span className="font-mono text-[10px] text-faint">{topMistakes.length} 字</span>
          </div>
          {topMistakes.length ? (
            <div className="flex flex-wrap gap-1.5">
              {topMistakes.map((m) => (
                <span
                  key={m.char}
                  className="flex items-center gap-1 rounded-lg border border-bad/25 bg-bad/10 px-2.5 py-1 font-serif text-[15px] text-bad"
                  title={`打错 ${m.count} 次`}
                >
                  {m.char}
                  <sup className="font-mono text-[9px]">{m.count}</sup>
                </span>
              ))}
            </div>
          ) : (
            <p className="rounded-xl bg-surface-2/60 p-3 text-[12px] text-muted">
              还没有错字记录，保持这个状态。
            </p>
          )}
        </section>

        {/* 历史记录 */}
        <section className="mt-6">
          <div className="mb-3 flex items-center gap-2 text-[12px] font-semibold text-ink">
            <History className="h-4 w-4 text-accent" /> 最近 12 次成绩
          </div>
          {stats.sessions.length ? (
            <div className="overflow-hidden rounded-xl border hairline">
              <table className="w-full text-left text-[11px]">
                <thead className="bg-surface-2/70 text-muted">
                  <tr>
                    <th className="px-3 py-2 font-medium">语段</th>
                    <th className="px-3 py-2 font-medium">速度</th>
                    <th className="px-3 py-2 font-medium">准确率</th>
                    <th className="px-3 py-2 font-medium">得分</th>
                    <th className="px-3 py-2 font-medium">评级</th>
                  </tr>
                </thead>
                <tbody>
                  {stats.sessions.slice(0, 12).map((s, i) => (
                    <tr key={`${s.date}-${i}`} className="border-t hairline">
                      <td className="max-w-[220px] truncate px-3 py-2 text-ink">
                        {s.title}
                        <span className="ml-1.5 text-[10px] text-faint">{s.date}</span>
                      </td>
                      <td className="tabular px-3 py-2 font-mono text-ink">{s.wpm} 字/分</td>
                      <td className="tabular px-3 py-2 font-mono text-good">{s.accuracy}%</td>
                      <td className="tabular px-3 py-2 font-mono text-ink">{s.score}</td>
                      <td className="px-3 py-2 font-serif font-bold text-accent">{s.grade}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="rounded-xl bg-surface-2/60 p-3 text-[12px] text-muted">完成一段练习后显示记录。</p>
          )}
        </section>

        <div className="mt-6 flex items-center justify-end border-t hairline pt-4">
          {confirmReset ? (
            <div className="flex items-center gap-2">
              <span className="text-[12px] text-bad">确定清空所有本地记录？不可恢复</span>
              <button
                type="button"
                onClick={() => {
                  onResetStats()
                  setConfirmReset(false)
                }}
                className="rounded-lg bg-bad px-3 py-1.5 text-[12px] font-medium text-canvas"
              >
                确认清空
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="inline-flex items-center gap-1 rounded-lg border hairline px-3 py-1.5 text-[12px] text-muted"
              >
                <RotateCcw className="h-3 w-3" /> 取消
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="inline-flex items-center gap-1.5 text-[11px] text-faint transition hover:text-bad"
            >
              <Trash2 className="h-3.5 w-3.5" /> 清空本地数据
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
