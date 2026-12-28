import { useCallback, useEffect, useMemo, useState } from 'react'
import { TopBar } from './components/TopBar'
import { Sidebar, type ChapterItem } from './components/Sidebar'
import { TypingStage } from './components/TypingStage'
import { StatsPanel } from './components/StatsPanel'
import { ResultModal } from './components/ResultModal'
import { Dashboard } from './components/Dashboard'
import { useTypingEngine } from './hooks/useTypingEngine'
import type { EngineResult } from './hooks/types'
import { nextKey } from './lib/pinyin'
import { evaluateAchievements, todayKey } from './lib/metrics'
import {
  appendSession,
  EMPTY_STATS,
  loadSettings,
  loadStats,
  recordMistakes,
  saveSettings,
  saveStats,
} from './lib/storage'
import { hashString, mulberry32, pickBySeed } from './lib/seed'
import { PASSAGES, TERMS, TOTAL_SOURCE_CHARS } from './data/corpus'
import type { Difficulty, GameMode, KeyImprovement, SourceId, TypingSettings, UserStats } from './types'

function shuffleDeterministic<T>(items: T[], seed: string): T[] {
  const rand = mulberry32(hashString(seed))
  const arr = [...items]
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1))
    ;[arr[i], arr[j]] = [arr[j], arr[i]]
  }
  return arr
}

export default function App() {
  const [settings, setSettings] = useState<TypingSettings>(() => loadSettings())
  const [stats, setStats] = useState<UserStats>(() => loadStats())
  const [mode, setMode] = useState<GameMode>('pinyin')
  const [preferredInput, setPreferredInput] = useState<'pinyin' | 'raw'>('pinyin')
  const [source, setSource] = useState<SourceId | 'all'>('all')
  const [chapter, setChapter] = useState('all')
  const [difficulty, setDifficulty] = useState<Difficulty | 'all'>('all')
  const [round, setRound] = useState(0)
  const [result, setResult] = useState<EngineResult | null>(null)
  const [newAchievements, setNewAchievements] = useState<string[]>([])
  const [dashboardOpen, setDashboardOpen] = useState(false)

  const today = todayKey()

  useEffect(() => {
    document.documentElement.classList.toggle('dark', settings.theme === 'dark')
    saveSettings(settings)
  }, [settings])

  useEffect(() => {
    saveStats(stats)
  }, [stats])

  const patchSettings = useCallback((patch: Partial<TypingSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }))
  }, [])

  const chapters = useMemo<ChapterItem[]>(() => {
    const map = new Map<string, ChapterItem>()
    for (const p of PASSAGES) {
      const key = `${p.source}:${p.chapter}`
      const prev = map.get(key)
      if (prev) prev.count += 1
      else map.set(key, { name: p.chapter, source: p.source, count: 1 })
    }
    return [...map.values()].sort((a, b) => b.count - a.count)
  }, [])

  const counts = useMemo(
    () => ({
      baodian: PASSAGES.filter((p) => p.source === 'baodian').length,
      bible: PASSAGES.filter((p) => p.source === 'bible').length,
      terms: TERMS.length,
    }),
    [],
  )

  const basePool = useMemo(() => {
    return PASSAGES.filter((p) => {
      if (source !== 'all' && p.source !== source) return false
      if (chapter !== 'all' && `${p.source}:${p.chapter}` !== chapter) return false
      if (difficulty !== 'all' && p.difficulty !== difficulty) return false
      return true
    })
  }, [source, chapter, difficulty, today])

  const queue = useMemo(() => {
    const seed = `${today}-${mode}-${source}-${chapter}-${difficulty}-${round}`
    if (mode === 'blitz') {
      const short = [...PASSAGES.filter((p) => p.kind === 'term'), ...TERMS.map((t, i) => ({
        id: `term-${i}`,
        source: t.source,
        chapter: t.chapter,
        title: '核心术语',
        text: t.text,
        page: t.page,
        difficulty: 1 as Difficulty,
        kind: 'term' as const,
      }))]
      return shuffleDeterministic(short, seed).slice(0, 60)
    }
    if (mode === 'daily') {
      const pool = PASSAGES.length ? PASSAGES : basePool
      return pickBySeed(pool, `daily-${today}`, 3)
    }
    if (mode === 'mistakes') {
      const weak = Object.values(stats.mistakes)
        .sort((a, b) => b.count - a.count)
        .slice(0, 24)
        .map((m) => m.char)
      if (!weak.length) return shuffleDeterministic(basePool, seed).slice(0, 8)
      const scored = basePool
        .map((p) => ({
          p,
          hit: Array.from(p.text).filter((ch) => weak.includes(ch)).length,
        }))
        .sort((a, b) => b.hit - a.hit)
        .slice(0, 20)
        .map((x) => x.p)
      return shuffleDeterministic(scored, seed).slice(0, 10)
    }
    return shuffleDeterministic(basePool.length ? basePool : PASSAGES, seed)
  }, [mode, today, source, chapter, difficulty, round, stats.mistakes, basePool])

  const inputMode = mode === 'raw' ? 'raw' : preferredInput
  const timeLimitMs = mode === 'blitz' ? 60000 : undefined

  const handleFinish = useCallback(
    (res: EngineResult) => {
      const passage = res.passage
      const session: KeyImprovement = {
        date: today,
        mode,
        passageId: passage?.id ?? 'unknown',
        title: passage?.title ?? '限时冲刺',
        source: passage?.source ?? 'baodian',
        chapter: passage?.chapter ?? '综合',
        wpm: res.wpm,
        kpm: res.kpm,
        accuracy: res.accuracy,
        score: res.score,
        durationMs: res.durationMs,
        correctChars: res.correctChars,
        errorChars: res.errorChars,
        maxCombo: res.maxCombo,
        grade: res.grade,
        textLength: res.textLength,
      }
      setStats((prev) => {
        const next: UserStats = appendSession(prev, session)
        next.mistakes = recordMistakes(prev.mistakes, res.mistakes)
        const earned = evaluateAchievements(next, prev.achievements)
        next.achievements = [...prev.achievements, ...earned]
        setNewAchievements(earned)
        return next
      })
      setResult(res)
    },
    [mode, today],
  )

  const handleMistake = useCallback(() => {
    // 错字在结算时统一写入，避免高频 setState
  }, [])

  const engineKey = `${mode}-${inputMode}-${round}-${queue[0]?.id ?? 'empty'}`
  const engine = useTypingEngine({
    passages: queue,
    inputMode,
    strict: settings.strictPinyin,
    sound: settings.sound,
    timeLimitMs,
    loop: mode === 'blitz',
    sessionKey: engineKey,
    onFinish: handleFinish,
    onMistake: handleMistake,
  })

  const handleModeChange = useCallback((next: GameMode) => {
    if (next === 'pinyin' || next === 'raw') setPreferredInput(next)
    setMode(next)
    setResult(null)
    setRound((r) => r + 1)
  }, [])

  const startNextRound = useCallback(() => {
    setResult(null)
    setRound((r) => r + 1)
  }, [])

  // 全局快捷键：Esc 重开，Tab 换段
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.isComposing || dashboardOpen) return
      if (e.key === 'Escape') {
        if (result) {
          setResult(null)
          setRound((r) => r + 1)
        } else {
          engine.reset()
        }
      } else if (e.key === 'Tab' && !result) {
        e.preventDefault()
        engine.skip()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [dashboardOpen, result, engine.reset, engine.skip])

  const currentToken = engine.tokens[engine.state.tokenIndex]
  const hintKey = inputMode === 'pinyin' ? nextKey(currentToken, engine.state.tokenTyped) : ''
  const todayDone = Object.keys(stats.dailyCompleted).filter((d) => d.startsWith(today)).length
  const modeDesc: Record<GameMode, string> = {
    pinyin: '看汉字敲全拼 · 无需切换输入法，支持平翘舌与前后鼻音容错',
    raw: '切换中文输入法逐字对照原文 · 原汁原味的文档录入训练',
    blitz: '60 秒极限冲刺 · 高频金融术语连击得分',
    daily: '每日固定三段精选原文 · 每天 00:00 自动更新',
    mistakes: '自动汇总打错过的字 · 定向强化薄弱字词',
  }

  return (
    <div className="relative z-10 flex min-h-screen flex-col">
      <TopBar
        mode={mode}
        onModeChange={handleModeChange}
        settings={settings}
        onSettingsChange={patchSettings}
        onOpenDashboard={() => setDashboardOpen(true)}
      />

      <main className="mx-auto flex w-full max-w-[1560px] flex-1 flex-col gap-5 px-4 py-5 sm:px-6 lg:flex-row lg:px-8 lg:py-6">
        <Sidebar
          source={source}
          onSourceChange={setSource}
          chapter={chapter}
          onChapterChange={setChapter}
          difficulty={difficulty}
          onDifficultyChange={setDifficulty}
          chapters={chapters}
          counts={counts}
          settings={settings}
          onSettingsChange={patchSettings}
          todayDone={todayDone}
          className="order-3 lg:order-none"
        />

        <div className="order-1 flex min-w-0 flex-1 flex-col gap-4 lg:order-none">
          <div className="flex flex-wrap items-end justify-between gap-2 px-1">
            <div>
              <div className="flex items-center gap-2 text-[11px] tracking-[0.16em] text-accent uppercase">
                <span className="h-1 w-1 rounded-full bg-accent" />
                {modeDesc[mode]}
              </div>
              <h1 className="font-serif text-[22px] font-semibold text-ink sm:text-[25px]">
                {mode === 'blitz' ? '术语闪电战' : mode === 'daily' ? '每日一练' : mode === 'mistakes' ? '错字特训' : '沉浸式专业打字'}
              </h1>
            </div>
            <div className="tabular font-mono text-[11px] text-faint">
              {PASSAGES.length} 段原文 · {counts.terms} 条术语 · {TOTAL_SOURCE_CHARS.toLocaleString()} 字素材
            </div>
          </div>

          <TypingStage
            key={engineKey}
            passage={engine.passage}
            tokens={engine.tokens}
            tokenIndex={engine.state.tokenIndex}
            tokenTyped={engine.state.tokenTyped}
            inputValue={engine.inputValue}
            flashAt={engine.state.flashAt}
            status={engine.state.status}
            progress={engine.progress}
            inputMode={inputMode}
            settings={settings}
            queueIndex={engine.state.queueIndex}
            queueTotal={queue.length}
            onChange={engine.onChange}
            onCompositionStart={engine.onCompositionStart}
            onCompositionEnd={engine.onCompositionEnd}
            onReset={engine.reset}
            onSkip={engine.skip}
          />
        </div>

        <StatsPanel
          wpm={engine.wpm}
          kpm={Math.round((engine.state.correctKeys / Math.max(1500, engine.elapsed)) * 60000)}
          accuracy={engine.accuracy}
          combo={engine.state.combo}
          score={engine.state.score}
          elapsed={engine.elapsed}
          remainingMs={engine.remainingMs}
          nextKey={hintKey}
          recent={stats.sessions}
          className="order-2 lg:order-none"
        />
      </main>

      <footer className="border-t hairline px-6 py-3 text-center text-[11px] text-faint">
        语料源自《CLEC 宝典》与《理财圣经 CLEC 版》 · 仅用于打字技能训练，不构成任何投资建议
      </footer>

      {result && (
        <ResultModal
          result={result}
          newAchievements={newAchievements}
          onNext={startNextRound}
          onRetry={() => {
            setResult(null)
            engine.reset()
          }}
          onClose={() => setResult(null)}
        />
      )}

      {dashboardOpen && (
        <Dashboard
          stats={stats}
          onClose={() => setDashboardOpen(false)}
          onResetStats={() => setStats(EMPTY_STATS)}
        />
      )}
    </div>
  )
}
