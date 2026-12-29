import { useRef, useState } from 'react'
import { Award, Download, History, RotateCcw, Trash2, Upload, X } from 'lucide-react'
import type { FuzzyCategory, UserStats } from '../types'
import { useDialogA11y } from '../hooks/useDialogA11y'
import { ACHIEVEMENTS, computeStreak, formatDuration, FUZZY_CATEGORY_LABEL, todayKey } from '../lib/metrics'
import { EMPTY_STATS, isValidUserStats } from '../lib/storage'

interface Props {
  stats: UserStats
  onClose: () => void
  onResetStats: () => void
  onImportStats: (stats: UserStats) => void
}

export function Dashboard({ stats, onClose, onResetStats, onImportStats }: Props) {
  const panelRef = useRef<HTMLDivElement>(null)
  const fileRef = useRef<HTMLInputElement>(null)
  useDialogA11y(panelRef, onClose)

  const [confirmReset, setConfirmReset] = useState(false)
  const [pendingImport, setPendingImport] = useState<UserStats | null>(null)
  const [importError, setImportError] = useState('')

  const topMistakes = Object.values(stats.mistakes).sort((a, b) => b.count - a.count).slice(0, 30)
  const fuzzyEntries = Object.values(stats.fuzzyMistakes)

  // 按发音类别聚合，并列出高频对照
  const byCategory = fuzzyEntries.reduce<Record<FuzzyCategory, number>>(
    (acc, e) => {
      acc[e.category] = (acc[e.category] ?? 0) + e.count
      return acc
    },
    { 平翘舌: 0, 前后鼻音: 0, nl混淆: 0, 其他: 0 },
  )
  const topFuzzyPairs = [...fuzzyEntries]
    .sort((a, b) => b.count - a.count)
    .slice(0, 8)
  const fuzzyTotal = fuzzyEntries.reduce((s, e) => s + e.count, 0)

  const avgAcc = stats.sessions.length
    ? Math.round(stats.sessions.reduce((s, x) => s + x.accuracy, 0) / stats.sessions.length)
    : 0
  const avgWpm = stats.sessions.length
    ? Math.round(stats.sessions.reduce((s, x) => s + x.wpm, 0) / stats.sessions.length)
    : 0
  const totalTime = stats.sessions.reduce((s, x) => s + x.durationMs, 0)
  const streak = computeStreak(stats.dailyCompleted, todayKey())

  const exportData = () => {
    const blob = new Blob([JSON.stringify(stats, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `clec-type-backup-${todayKey()}.json`
    a.click()
    URL.revokeObjectURL(url)
  }

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.currentTarget.value = ''
    if (!file) return
    setImportError('')
    try {
      const parsed: unknown = JSON.parse(await file.text())
      if (isValidUserStats(parsed)) setPendingImport(parsed)
      else setImportError('备份文件结构不正确，未导入')
    } catch {
      setImportError('无法解析 JSON 文件，未导入')
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
      <div
        ref={panelRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby="dashboard-title"
        className="animate-fade-up glass relative max-h-[92vh] w-full max-w-[760px] overflow-y-auto rounded-2xl p-6 shadow-2xl sm:p-7 outline-none"
      >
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
          <h2 id="dashboard-title" className="font-serif text-[26px] font-semibold text-ink">
            成长档案
          </h2>
          <p className="mt-1 text-[12px] text-muted">所有记录仅保存在本机浏览器，可导出 JSON 备份</p>
        </div>

        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-5">
          {[
            { label: '累计正确字符', value: stats.totalChars.toLocaleString() },
            { label: '练习次数', value: String(stats.sessions.length) },
            { label: '最佳速度', value: `${stats.bestWpm} 字/分` },
            { label: '平均准确率', value: `${avgAcc}%` },
            { label: '平均速度', value: `${avgWpm} 字/分` },
            { label: '最高连击', value: String(stats.bestCombo) },
            { label: '累计练习时长', value: formatDuration(totalTime) },
            { label: '获得徽章', value: `${stats.achievements.length} / ${ACHIEVEMENTS.length}` },
            { label: '连续打卡', value: `${streak} 天` },
            { label: '发音容错', value: `${fuzzyTotal} 次` },
          ].map((item) => (
            <div key={item.label} className="rounded-xl bg-surface-2/70 p-3">
              <div className="text-[10px] text-muted">{item.label}</div>
              <div className="tabular mt-1 font-mono text-[17px] font-medium text-ink">{item.value}</div>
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

        {/* 发音短板 */}
        <section className="mt-6">
          <div className="mb-3 flex items-center justify-between">
            <div className="text-[12px] font-semibold text-ink">发音短板 · 容错读音分析</div>
            <span className="font-mono text-[10px] text-faint">{fuzzyTotal} 次</span>
          </div>
          {fuzzyEntries.length ? (
            <div className="space-y-2.5 rounded-xl border hairline bg-canvas/40 p-3">
              <div className="flex flex-wrap gap-2">
                {(Object.keys(byCategory) as FuzzyCategory[])
                  .filter((c) => byCategory[c] > 0)
                  .map((c) => (
                    <span
                      key={c}
                      className="rounded-lg border border-accent/25 bg-accent-soft px-2.5 py-1 text-[11px] text-ink"
                      title={FUZZY_CATEGORY_LABEL[c]}
                    >
                      {c} <b className="ml-1 font-mono text-accent">{byCategory[c]}</b>
                    </span>
                  ))}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {topFuzzyPairs.map((e) => (
                  <span
                    key={`${e.expected}|${e.typed}|${e.category}`}
                    className="rounded-md bg-surface-2/80 px-2 py-0.5 font-mono text-[11px] text-muted"
                    title={`${FUZZY_CATEGORY_LABEL[e.category]} · 例字「${e.char}」`}
                  >
                    {e.expected} → {e.typed}
                    <sup className="ml-0.5 text-[9px] text-accent">×{e.count}</sup>
                  </span>
                ))}
              </div>
            </div>
          ) : (
            <p className="rounded-xl bg-surface-2/60 p-3 text-[12px] text-muted">
              暂无容错读音记录；关闭「严格拼音」后若习惯用平翘舌/前后鼻音近似读音，将在此归类。
            </p>
          )}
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

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t hairline pt-4">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={exportData}
              className="inline-flex items-center gap-1.5 rounded-lg border hairline px-3 py-1.5 text-[11px] text-muted transition hover:text-ink"
            >
              <Download className="h-3.5 w-3.5" /> 导出备份
            </button>
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-lg border hairline px-3 py-1.5 text-[11px] text-muted transition hover:text-ink"
            >
              <Upload className="h-3.5 w-3.5" /> 导入备份
            </button>
            <input
              ref={fileRef}
              type="file"
              accept=".json,application/json"
              className="hidden"
              onChange={handleFileChange}
            />
          </div>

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

        {importError && <p className="mt-2 text-right text-[11px] text-bad">{importError}</p>}

        {pendingImport && (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-accent/30 bg-accent-soft p-3 text-[12px] text-ink">
            <span>检测到 {pendingImport.sessions.length} 次练习记录，导入将覆盖当前数据</span>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  onImportStats({ ...EMPTY_STATS, ...pendingImport })
                  setPendingImport(null)
                }}
                className="rounded-lg bg-accent px-3 py-1 text-[11px] font-medium text-canvas"
              >
                确认导入
              </button>
              <button
                type="button"
                onClick={() => setPendingImport(null)}
                className="rounded-lg border hairline px-3 py-1 text-[11px] text-muted"
              >
                取消
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
