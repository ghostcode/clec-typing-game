import { BookOpen, Check, Layers, SlidersHorizontal, Sparkles, Target } from 'lucide-react'
import type { Difficulty, SourceId, TypingSettings } from '../types'

export interface ChapterItem {
  name: string
  source: SourceId
  count: number
}

interface Props {
  source: SourceId | 'all'
  onSourceChange: (s: SourceId | 'all') => void
  chapter: string
  onChapterChange: (c: string) => void
  difficulty: Difficulty | 'all'
  onDifficultyChange: (d: Difficulty | 'all') => void
  chapters: ChapterItem[]
  counts: { baodian: number; bible: number; terms: number }
  settings: TypingSettings
  onSettingsChange: (patch: Partial<TypingSettings>) => void
  todayDone: number
  className?: string
}

const SOURCES: Array<{ id: SourceId; name: string; sub: string }> = [
  { id: 'baodian', name: 'CLEC 宝典', sub: '27 章 · 体系与实战' },
  { id: 'bible', name: '理财圣经 CLEC 版', sub: '八大铁律 · 投资哲学' },
]

export function Sidebar({
  source,
  onSourceChange,
  chapter,
  onChapterChange,
  difficulty,
  onDifficultyChange,
  chapters,
  counts,
  settings,
  onSettingsChange,
  todayDone,
  className = '',
}: Props) {
  const visibleChapters = chapters.filter((c) => source === 'all' || c.source === source)
  const goalPct = Math.min(100, Math.round((todayDone / Math.max(1, settings.dailyGoal)) * 100))

  return (
    <aside className={`flex w-full flex-col gap-4 lg:w-[258px] lg:shrink-0 ${className}`}>
      {/* 资料来源 */}
      <section className="glass rounded-2xl p-4">
        <div className="mb-3 flex items-center gap-2 text-[11px] font-semibold tracking-[0.14em] text-muted uppercase">
          <BookOpen className="h-3.5 w-3.5 text-accent" />
          题库来源
        </div>
        <div className="space-y-2">
          <button
            type="button"
            onClick={() => {
              onSourceChange('all')
              onChapterChange('all')
            }}
            className={`flex w-full items-center justify-between rounded-xl border px-3 py-2.5 text-left transition ${
              source === 'all'
                ? 'border-accent/40 bg-accent-soft'
                : 'hairline bg-surface/40 hover:bg-surface-2'
            }`}
          >
            <div>
              <div className="text-[13px] font-medium text-ink">全部资料</div>
              <div className="text-[11px] text-muted">两份原版教材</div>
            </div>
            <span className="tabular font-mono text-xs text-accent">
              {counts.baodian + counts.bible}
            </span>
          </button>
          {SOURCES.map((s) => {
            const active = source === s.id
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => {
                  onSourceChange(s.id)
                  onChapterChange('all')
                }}
                className={`flex w-full items-center justify-between rounded-xl border px-3 py-2.5 text-left transition ${
                  active
                    ? 'border-accent/40 bg-accent-soft'
                    : 'hairline bg-surface/40 hover:bg-surface-2'
                }`}
              >
                <div>
                  <div className="text-[13px] font-medium text-ink">{s.name}</div>
                  <div className="text-[11px] text-muted">{s.sub}</div>
                </div>
                <span className="tabular font-mono text-xs text-accent">
                  {s.id === 'baodian' ? counts.baodian : counts.bible}
                </span>
              </button>
            )
          })}
        </div>
      </section>

      {/* 章节筛选 */}
      <section className="glass rounded-2xl p-4">
        <div className="mb-2.5 flex items-center justify-between">
          <div className="flex items-center gap-2 text-[11px] font-semibold tracking-[0.14em] text-muted uppercase">
            <Layers className="h-3.5 w-3.5 text-accent" />
            章节主题
          </div>
          <span className="tabular font-mono text-[10px] text-faint">{visibleChapters.length}</span>
        </div>
        <div className="max-h-[240px] space-y-0.5 overflow-y-auto pr-1">
          <button
            type="button"
            onClick={() => onChapterChange('all')}
            className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-[12px] transition ${
              chapter === 'all' ? 'bg-accent-soft text-accent' : 'text-muted hover:bg-surface-2 hover:text-ink'
            }`}
          >
            <span>全部章节</span>
            {chapter === 'all' && <Check className="h-3.5 w-3.5" />}
          </button>
          {visibleChapters.map((c, idx) => {
            const key = `${c.source}:${c.name}`
            const active = chapter === key
            return (
              <button
                key={key}
                type="button"
                onClick={() => onChapterChange(key)}
                title={c.name}
                className={`flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-left text-[12px] transition ${
                  active ? 'bg-accent-soft text-accent' : 'text-muted hover:bg-surface-2 hover:text-ink'
                }`}
              >
                <span className="truncate">
                  <span className="mr-1.5 font-mono text-[10px] opacity-60">
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                  {c.name}
                </span>
                <span className="tabular shrink-0 font-mono text-[10px] opacity-60">{c.count}</span>
              </button>
            )
          })}
        </div>
      </section>

      {/* 难度与偏好 */}
      <section className="glass rounded-2xl p-4">
        <div className="mb-3 flex items-center gap-2 text-[11px] font-semibold tracking-[0.14em] text-muted uppercase">
          <SlidersHorizontal className="h-3.5 w-3.5 text-accent" />
          练习偏好
        </div>
        <div className="mb-3 grid grid-cols-4 gap-1 rounded-xl bg-surface-2/70 p-1">
          {(['all', 1, 2, 3] as const).map((d) => (
            <button
              key={String(d)}
              type="button"
              onClick={() => onDifficultyChange(d)}
              className={`rounded-lg py-1.5 text-[11px] font-medium transition ${
                difficulty === d ? 'bg-accent-soft text-accent' : 'text-muted hover:text-ink'
              }`}
            >
              {d === 'all' ? '全部' : d === 1 ? '短句' : d === 2 ? '中句' : '长段'}
            </button>
          ))}
        </div>
        <div className="space-y-2.5 text-[12px]">
          <label className="flex cursor-pointer items-center justify-between text-muted">
            <span>严格拼音（关闭容错）</span>
            <input
              type="checkbox"
              checked={settings.strictPinyin}
              onChange={(e) => onSettingsChange({ strictPinyin: e.target.checked })}
              className="h-3.5 w-3.5 accent-[var(--c-accent)]"
            />
          </label>
          <label className="flex cursor-pointer items-center justify-between text-muted">
            <span>显示拼音提示</span>
            <input
              type="checkbox"
              checked={settings.showHints}
              onChange={(e) => onSettingsChange({ showHints: e.target.checked })}
              className="h-3.5 w-3.5 accent-[var(--c-accent)]"
            />
          </label>
          <div className="flex items-center justify-between gap-2 pt-0.5">
            <span>字号</span>
            <div className="flex gap-1 rounded-lg bg-surface-2/70 p-0.5">
              {(['normal', 'large'] as const).map((v) => (
                <button
                  key={v}
                  type="button"
                  onClick={() => onSettingsChange({ fontScale: v })}
                  className={`rounded-md px-2 py-1 text-[11px] transition ${
                    settings.fontScale === v ? 'bg-accent-soft text-accent' : 'text-muted hover:text-ink'
                  }`}
                >
                  {v === 'normal' ? '标准' : '加大'}
                </button>
              ))}
            </div>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span>行距</span>
            <div className="flex gap-1 rounded-lg bg-surface-2/70 p-0.5">
              {(['normal', 'relaxed'] as const).map((v) => (
                <button
                  key={v}
                  type="button"
                  onClick={() => onSettingsChange({ lineSpacing: v })}
                  className={`rounded-md px-2 py-1 text-[11px] transition ${
                    settings.lineSpacing === v ? 'bg-accent-soft text-accent' : 'text-muted hover:text-ink'
                  }`}
                >
                  {v === 'normal' ? '标准' : '宽松'}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 今日目标 */}
      <section className="glass rounded-2xl p-4">
        <div className="mb-2 flex items-center justify-between text-[11px] font-semibold tracking-[0.14em] text-muted uppercase">
          <span className="flex items-center gap-2">
            <Target className="h-3.5 w-3.5 text-accent" />
            今日目标
          </span>
          <span className="tabular font-mono text-accent">
            {todayDone}/{settings.dailyGoal}
          </span>
        </div>
        <div className="h-1.5 overflow-hidden rounded-full bg-surface-2">
          <div
            className="h-full rounded-full bg-accent transition-all duration-500"
            style={{ width: `${goalPct}%` }}
          />
        </div>
        <div className="mt-2.5 flex items-center justify-between gap-2">
          <span className="text-[11px] text-muted">目标段数</span>
          <div className="flex gap-1">
            {[1, 3, 5, 10].map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => onSettingsChange({ dailyGoal: n })}
                className={`rounded-md px-2 py-0.5 font-mono text-[11px] transition ${
                  settings.dailyGoal === n
                    ? 'bg-accent-soft text-accent'
                    : 'text-muted hover:bg-surface-2 hover:text-ink'
                }`}
              >
                {n}
              </button>
            ))}
          </div>
        </div>
        <p className="mt-2 flex items-center gap-1.5 text-[11px] text-muted">
          <Sparkles className="h-3 w-3 text-accent" />
          每日挑战每天更新，完成即得徽章
        </p>
      </section>
    </aside>
  )
}
