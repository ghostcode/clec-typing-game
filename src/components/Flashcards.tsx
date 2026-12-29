import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ArrowRight, Check, Eye, RotateCcw, Sparkles } from 'lucide-react'
import type { TermItem } from '../data/corpus'
import type { TypingSettings } from '../types'
import {
  isAmbiguousComplete,
  isTokenComplete,
  isTokenPrefix,
  nextKey,
  tokenize,
} from '../lib/pinyin'
import { computeWpm } from '../lib/metrics'
import { sfx } from '../lib/sound'

export interface FlashStats {
  wpm: number
  kpm: number
  accuracy: number
  combo: number
  score: number
  elapsed: number
  nextKey: string
}

interface Props {
  deck: TermItem[]
  settings: TypingSettings
  masteredTerms: string[]
  onToggleMastered: (term: string, mastered: boolean) => void
  onStats: (stats: FlashStats) => void
}

const SOURCE_NAME = { baodian: 'CLEC 宝典', bible: '理财圣经 CLEC 版' } as const
const AMBIGUOUS_SETTLE_MS = 260

interface RunState {
  tokenIndex: number
  typed: string
  errors: number
  correctKeys: number
  completedUnits: number
  combo: number
  score: number
}

export function Flashcards({
  deck,
  settings,
  masteredTerms,
  onToggleMastered,
  onStats,
}: Props) {
  const [index, setIndex] = useState(0)
  const [typed, setTyped] = useState('')
  const [tokenIndex, setTokenIndex] = useState(0)
  const [status, setStatus] = useState<'typing' | 'revealed'>('typing')
  const [flashAt, setFlashAt] = useState(0)
  const [errors, setErrors] = useState(0)
  const [correctKeys, setCorrectKeys] = useState(0)
  const [completedUnits, setCompletedUnits] = useState(0)
  const [combo, setCombo] = useState(0)
  const [score, setScore] = useState(0)
  const [elapsed, setElapsed] = useState(0)
  const [showFirstChar, setShowFirstChar] = useState(false)
  const startedAtRef = useRef(Date.now())
  const flashTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const pendingTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const runRef = useRef<RunState | null>(null)
  const composingRef = useRef(false)
  const compositionJustEndedRef = useRef(false)
  const inputRef = useRef<HTMLInputElement>(null)

  const card = deck.length ? deck[index % deck.length] : undefined
  const tokens = useMemo(
    () => (card ? tokenize(card.text, settings.strictPinyin) : []),
    [card, settings.strictPinyin],
  )

  const triggerFlash = useCallback(() => {
    setFlashAt(Date.now())
    if (flashTimerRef.current) clearTimeout(flashTimerRef.current)
    flashTimerRef.current = setTimeout(() => setFlashAt(0), 420)
  }, [])

  const clearPending = useCallback(() => {
    if (pendingTimerRef.current) {
      clearTimeout(pendingTimerRef.current)
      pendingTimerRef.current = null
    }
    runRef.current = null
  }, [])

  const resetCard = useCallback(() => {
    clearPending()
    setTyped('')
    setTokenIndex(0)
    setStatus('typing')
    composingRef.current = false
    compositionJustEndedRef.current = false
    setFlashAt(0)
    setCompletedUnits(0)
    startedAtRef.current = Date.now()
    setElapsed(0)
    requestAnimationFrame(() => inputRef.current?.focus())
  }, [])

  useEffect(() => {
    setErrors(0)
    setCorrectKeys(0)
    setCombo(0)
    setScore(0)
    resetCard()
  }, [index, deck, resetCard])

  useEffect(() => {
    if (status !== 'typing') return
    const id = setInterval(() => setElapsed(Date.now() - startedAtRef.current), 400)
    return () => clearInterval(id)
  }, [status, index])

  useEffect(() => () => {
    if (flashTimerRef.current) clearTimeout(flashTimerRef.current)
    if (pendingTimerRef.current) clearTimeout(pendingTimerRef.current)
  }, [])

  const applyRun = useCallback((run: RunState) => {
    setTokenIndex(run.tokenIndex)
    setTyped(run.typed)
    setErrors(run.errors)
    setCorrectKeys(run.correctKeys)
    setCompletedUnits(run.completedUnits)
    setCombo(run.combo)
    setScore(run.score)
    runRef.current = run
  }, [])

  /** 完成一个 token，返回当前卡片是否已全部打完 */
  const completeToken = useCallback(
    (run: RunState): boolean => {
      const token = tokens[run.tokenIndex]
      if (!token) return false
      run.correctKeys += 1
      if (token.isHan || !token.autoPass) run.completedUnits += 1
      run.combo += 1
      run.score += 10 + Math.min(run.combo, 20)
      run.typed = ''
      run.tokenIndex += 1
      while (run.tokenIndex < tokens.length && tokens[run.tokenIndex].autoPass) run.tokenIndex += 1
      return run.tokenIndex >= tokens.length
    },
    [tokens],
  )

  const revealIfDone = useCallback(
    (run: RunState, done: boolean) => {
      applyRun(run)
      if (done) {
        clearPending()
        setStatus('revealed')
        sfx.wordComplete()
      }
    },
    [applyRun, clearPending],
  )

  /** 歧义短候选停顿判定：期间继续输入则走更长候选，超时按短候选结算 */
  const settleAmbiguous = useCallback(
    (expected: RunState) => {
      clearPending()
      runRef.current = expected
      pendingTimerRef.current = setTimeout(() => {
        pendingTimerRef.current = null
        if (runRef.current !== expected) return
        const run = { ...expected }
        revealIfDone(run, completeToken(run))
      }, AMBIGUOUS_SETTLE_MS)
    },
    [clearPending, completeToken, revealIfDone],
  )

  const currentToken = tokens[tokenIndex]
  const activeToken = currentToken?.autoPass ? undefined : currentToken
  // 闪卡不展示完整拼音，避免直接泄露答案；敲对首个字母后才给出下一键位辅助
  const keyHint = settings.showHints && typed ? nextKey(activeToken, typed) : ''
  const totalKeys = correctKeys + errors
  const accuracy = totalKeys ? Math.round((correctKeys / totalKeys) * 100) : 100
  const wpm = computeWpm(completedUnits, elapsed, 1500)
  const kpm = computeWpm(correctKeys, elapsed, 1500)

  useEffect(() => {
    onStats({
      wpm,
      kpm,
      accuracy,
      combo,
      score,
      elapsed,
      nextKey: status === 'typing' ? keyHint : '',
    })
  }, [wpm, kpm, accuracy, combo, score, elapsed, keyHint, status, onStats])

  const handleChange = (raw: string) => {
    if (!card || status !== 'typing') return
    if (compositionJustEndedRef.current) {
      compositionJustEndedRef.current = false
      setTyped('')
      return
    }
    if (composingRef.current) {
      setTyped(raw)
      return
    }
    // 退格或覆盖已提交内容一律拦截，避免统计污染
    if (!raw.startsWith(typed)) {
      setTyped(typed)
      return
    }
    const added = raw.slice(typed.length)
    if (!added) return

    const run: RunState = {
      tokenIndex,
      typed,
      errors,
      correctKeys,
      completedUnits,
      combo,
      score,
    }
    let ambiguous = false

    // 上一字仍在歧义窗口且新按键无法延续更长候选时，先结算上一字
    if (pendingTimerRef.current) {
      const probe = (run.typed + Array.from(added)[0]).toLowerCase()
      const curTok = tokens[run.tokenIndex]
      const extendable = curTok?.candidates.some((c) => c.startsWith(probe)) ?? false
      if (!extendable) {
        if (completeToken(run)) {
          revealIfDone(run, true)
          return
        }
      }
      clearPending()
    }

    for (const ch of Array.from(added)) {
      while (run.tokenIndex < tokens.length && tokens[run.tokenIndex].autoPass) run.tokenIndex += 1
      const token = tokens[run.tokenIndex]
      if (!token) break
      const candidate = run.typed + ch.toLowerCase()
      if (isTokenComplete(token, candidate)) {
        if (isAmbiguousComplete(token, candidate)) {
          // 短候选已命中但仍是更长候选的前缀，等待继续输入或停顿后再结算
          run.typed = candidate
          run.correctKeys += 1
          run.combo += 1
          run.score += 2
          ambiguous = true
          if (settings.sound) sfx.key(true)
          continue
        }
        ambiguous = false
        const done = completeToken(run)
        if (done) {
          revealIfDone(run, true)
          return
        }
        continue
      } else if (isTokenPrefix(token, candidate)) {
        ambiguous = false
        run.typed = candidate
        run.correctKeys += 1
        run.combo += 1
        run.score += 2
      } else {
        ambiguous = false
        run.errors += 1
        run.combo = 0
        run.typed = ''
        applyRun(run)
        triggerFlash()
        if (settings.sound) sfx.error()
        return
      }
    }

    applyRun(run)
    if (ambiguous) {
      settleAmbiguous(run)
    } else {
      clearPending()
      if (settings.sound) sfx.key(true)
    }
  }

  const handleCompositionEnd = (value: string) => {
    composingRef.current = false
    compositionJustEndedRef.current = true
    handleChange(value)
  }

  const goNext = useCallback(() => {
    setIndex((i) => (i + 1) % Math.max(1, deck.length))
  }, [deck.length])

  useEffect(() => {
    if (status !== 'revealed') return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Enter') {
        e.preventDefault()
        goNext()
      } else if (e.key.toLowerCase() === 'm' && card) {
        const mastered = masteredTerms.includes(card.text)
        onToggleMastered(card.text, !mastered)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [status, goNext, card, masteredTerms, onToggleMastered])

  if (!card) return null

  const mastered = masteredTerms.includes(card.text)
  const progress = Math.round(((index + 1) / deck.length) * 100)
  const fontClass =
    settings.fontScale === 'large' ? 'text-[30px] sm:text-[36px]' : 'text-[25px] sm:text-[30px]'
  const leadClass = settings.lineSpacing === 'relaxed' ? 'leading-[2.8]' : 'leading-[2.2]'
  const firstCharHint = showFirstChar
    ? card.text.slice(0, 1) + '·'.repeat(Math.max(0, card.text.length - 1))
    : ''

  return (
    <div className="glass flex flex-col gap-5 rounded-2xl p-5 sm:p-7">
      {/* 顶部进度 */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-[11px] font-semibold tracking-[0.14em] text-muted uppercase">
          <Sparkles className="h-3.5 w-3.5 text-accent" />
          术语闪卡 · {index + 1} / {deck.length}
        </div>
        <div className="flex items-center gap-3 text-[11px] text-muted">
          <span className="tabular font-mono">已掌握 {masteredTerms.length}</span>
          <button
            type="button"
            onClick={() => setShowFirstChar((v) => !v)}
            className={`flex items-center gap-1 rounded-lg border px-2 py-1 transition ${
              showFirstChar
                ? 'border-accent/40 bg-accent-soft text-accent'
                : 'hairline bg-surface/60 text-muted hover:text-ink'
            }`}
          >
            <Eye className="h-3 w-3" />
            首字提示
          </button>
        </div>
      </div>
      <div className="h-1 overflow-hidden rounded-full bg-surface-2">
        <div
          className="h-full rounded-full bg-accent transition-all duration-300"
          style={{ width: `${progress}%` }}
        />
      </div>

      {/* 卡片主体 */}
      <div className="flex min-h-[280px] flex-col justify-between rounded-2xl border hairline bg-canvas/40 p-5 sm:p-7">
        <div>
          <div className="mb-3 flex items-center gap-2 text-[11px] text-faint">
            <span className="rounded-md bg-surface-2 px-2 py-0.5 font-mono">
              {SOURCE_NAME[card.source]}
            </span>
            <span className="truncate">{card.chapter}</span>
            {card.page ? <span className="font-mono">· P{card.page}</span> : null}
            {mastered && (
              <span className="ml-auto shrink-0 rounded-md bg-good/15 px-2 py-0.5 text-good">
                已掌握
              </span>
            )}
          </div>

          <div className="text-[11px] tracking-[0.16em] text-accent uppercase">根据释义打出术语</div>
          <p className={`font-serif mt-2 ${fontClass} ${leadClass} text-ink`}>
            {card.definition}
          </p>
        </div>

        {status === 'typing' ? (
          <div className="mt-6">
            <div className="mb-2 flex items-center justify-between text-[11px] text-faint">
              <span>
                {showFirstChar
                  ? `字数 ${card.text.length} · 首字 ${card.text.slice(0, 1)}`
                  : `共 ${card.text.length} 字 · 直接敲拼音，无需输入法`}
              </span>
              <span className="font-mono">
                已完成 {tokenIndex} / {tokens.length}
              </span>
            </div>
            <div
              key={`${card.text}-${flashAt ? 'f' : 'n'}`}
              className={`flex items-center gap-2 rounded-xl border bg-surface/70 px-4 py-3 ${
                flashAt ? 'animate-shake border-bad/50' : 'hairline focus-within:border-accent/50'
              }`}
              onClick={() => inputRef.current?.focus()}
            >
              <span className="font-serif text-[18px] tracking-[0.08em] text-muted">
                {firstCharHint || '·'.repeat(Math.min(card.text.length, 12))}
              </span>
              <input
                ref={inputRef}
                aria-label="闪卡输入区"
                autoFocus
                autoComplete="off"
                autoCorrect="off"
                spellCheck={false}
                value={typed}
                onChange={(e) => handleChange(e.target.value)}
                onCompositionStart={() => {
                  composingRef.current = true
                }}
                onCompositionEnd={(e) => handleCompositionEnd(e.currentTarget.value)}
                placeholder="输入全拼…"
                className="min-w-0 flex-1 bg-transparent font-mono text-[16px] text-ink outline-none placeholder:text-faint"
              />
              {keyHint && (
                <span className="shrink-0 font-mono text-[11px] text-faint">
                  下一键 <span className="text-accent">{keyHint.toUpperCase()}</span>
                </span>
              )}
            </div>
            <div className="mt-3 flex justify-end">
              <button
                type="button"
                onClick={goNext}
                className="flex items-center gap-1 text-[11px] text-faint transition hover:text-ink"
              >
                跳过这张 <ArrowRight className="h-3 w-3" />
              </button>
            </div>
          </div>
        ) : (
          <div className="animate-fade-up mt-6 border-t hairline pt-5">
            <div className="text-[11px] tracking-[0.16em] text-good uppercase">答对了</div>
            <div className="font-serif mt-1 text-[30px] font-semibold tracking-[0.08em] text-ink sm:text-[36px]">
              {card.text}
            </div>
            <div className="mt-1 text-[12px] text-muted">{card.definition}</div>
            <div className="mt-5 flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => onToggleMastered(card.text, !mastered)}
                className={`flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-[12px] font-medium transition ${
                  mastered
                    ? 'border-good/40 bg-good/15 text-good'
                    : 'hairline bg-surface/70 text-muted hover:text-ink'
                }`}
              >
                <Check className="h-3.5 w-3.5" />
                {mastered ? '已掌握（M 取消）' : '标记已掌握（M）'}
              </button>
              <button
                type="button"
                onClick={resetCard}
                className="flex items-center gap-1.5 rounded-xl border hairline bg-surface/70 px-3.5 py-2 text-[12px] text-muted transition hover:text-ink"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                再打一次
              </button>
              <button
                type="button"
                onClick={goNext}
                className="ml-auto flex items-center gap-1.5 rounded-xl bg-accent px-4 py-2 text-[12px] font-semibold text-canvas transition hover:opacity-90"
              >
                下一张 <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
            <div className="mt-2 text-right text-[10px] text-faint">Enter 进入下一张</div>
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-[11px] text-faint">
        <span>提示：先读释义回想术语，再打字验证；标记「已掌握」会保存在本地</span>
        <span className="tabular font-mono">
          本轮 {accuracy}% 准确率 · {combo} 连对
        </span>
      </div>
    </div>
  )
}
