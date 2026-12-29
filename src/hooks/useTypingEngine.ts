import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { FuzzyEvent, Passage } from '../types'
import { buildTokens, classifyFuzzy, isTokenComplete, isTokenPrefix, type Token } from '../lib/pinyin'
import { computeGrade, computeWpm } from '../lib/metrics'
import { sfx } from '../lib/sound'
import type { EngineResult } from './types'

interface EngineState {
  status: 'idle' | 'running' | 'finished'
  queueIndex: number
  tokenIndex: number
  tokenTyped: string
  startedAt: number | null
  elapsedMs: number
  correctUnits: number
  correctKeys: number
  errorKeys: number
  mistakes: string[]
  fuzzyMistakes: FuzzyEvent[]
  combo: number
  maxCombo: number
  score: number
  flashAt: number
  history: Array<{ sec: number; wpm: number; accuracy: number }>
}

const INITIAL: EngineState = {
  status: 'idle',
  queueIndex: 0,
  tokenIndex: 0,
  tokenTyped: '',
  startedAt: null,
  elapsedMs: 0,
  correctUnits: 0,
  correctKeys: 0,
  errorKeys: 0,
  mistakes: [],
  fuzzyMistakes: [],
  combo: 0,
  maxCombo: 0,
  score: 0,
  flashAt: 0,
  history: [],
}

interface Options {
  passages: Passage[]
  inputMode: 'pinyin' | 'raw'
  strict: boolean
  sound: boolean
  timeLimitMs?: number
  loop?: boolean
  sessionKey?: string | number
  onFinish: (result: EngineResult) => void
  /** 每完成一段（或限时结束）触发，用于即时持久化进度 */
  onSegmentComplete?: (result: EngineResult) => void
}

function firstNonAutoPass(tokens: Token[], from: number): number {
  let i = from
  while (i < tokens.length && tokens[i].autoPass) i++
  return i
}

const FLASH_DURATION_MS = 420

export function useTypingEngine({
  passages,
  inputMode,
  strict,
  sound,
  timeLimitMs,
  loop = false,
  sessionKey,
  onFinish,
  onSegmentComplete,
}: Options) {
  const [state, setState] = useState<EngineState>(INITIAL)
  const [inputValue, setInputValue] = useState('')
  const stateRef = useRef<EngineState>(INITIAL)
  const composingRef = useRef(false)
  const compositionJustEndedRef = useRef(false)
  const finishedRef = useRef(false)
  const flashTimerRef = useRef<number | undefined>(undefined)
  const callbacksRef = useRef({ onFinish, onSegmentComplete })
  callbacksRef.current = { onFinish, onSegmentComplete }

  const update = useCallback((next: EngineState) => {
    stateRef.current = next
    setState(next)
  }, [])

  const clearFlashTimer = useCallback(() => {
    if (flashTimerRef.current !== undefined) {
      window.clearTimeout(flashTimerRef.current)
      flashTimerRef.current = undefined
    }
  }, [])

  /** 触发错误抖动并在短暂时间后清除，避免 flashAt 永久残留 */
  const triggerFlash = useCallback(
    (at: number) => {
      clearFlashTimer()
      flashTimerRef.current = window.setTimeout(() => {
        flashTimerRef.current = undefined
        const cur = stateRef.current
        if (cur.flashAt === at) update({ ...cur, flashAt: 0 })
      }, FLASH_DURATION_MS)
    },
    [clearFlashTimer, update],
  )

  useEffect(() => clearFlashTimer, [clearFlashTimer])

  const passage = passages[state.queueIndex] ?? passages[0]
  const tokens = useMemo(
    () => (passage ? buildTokens(passage.text, inputMode, strict) : []),
    [passage, inputMode, strict],
  )
  const tokensRef = useRef(tokens)
  tokensRef.current = tokens
  const passagesRef = useRef(passages)
  passagesRef.current = passages

  const buildResult = useCallback((finalState: EngineState): EngineResult => {
    const elapsed = finalState.startedAt ? Math.max(1, Date.now() - finalState.startedAt) : 1
    const wpm = computeWpm(finalState.correctUnits, elapsed)
    const kpm = computeWpm(finalState.correctKeys, elapsed)
    const totalKeys = finalState.correctKeys + finalState.errorKeys
    const accuracy = totalKeys > 0 ? Math.round((finalState.correctKeys / totalKeys) * 1000) / 10 : 100
    const last = passagesRef.current[finalState.queueIndex] ?? passagesRef.current[0]
    return {
      wpm,
      kpm,
      accuracy,
      score: finalState.score,
      durationMs: elapsed,
      correctChars: finalState.correctUnits,
      errorChars: finalState.errorKeys,
      maxCombo: finalState.maxCombo,
      grade: computeGrade(wpm, accuracy),
      mistakes: finalState.mistakes,
      fuzzyMistakes: finalState.fuzzyMistakes,
      history: finalState.history,
      passage: last,
      textLength: tokensRef.current.length,
    }
  }, [])

  const finish = useCallback(
    (finalState: EngineState) => {
      if (finishedRef.current) return
      finishedRef.current = true
      clearFlashTimer()
      const result = buildResult(finalState)
      update({ ...finalState, status: 'finished', elapsedMs: result.durationMs, flashAt: 0 })
      setInputValue('')
      if (sound) sfx.finish()
      callbacksRef.current.onSegmentComplete?.(result)
      callbacksRef.current.onFinish(result)
    },
    [buildResult, clearFlashTimer, sound, update],
  )

  // 实时计时 & 速度曲线采样
  useEffect(() => {
    if (state.status !== 'running') return
    const timer = window.setInterval(() => {
      const st = stateRef.current
      if (st.status !== 'running' || !st.startedAt) return
      const elapsed = Date.now() - st.startedAt
      if (timeLimitMs && elapsed >= timeLimitMs) {
        finish({ ...st, elapsedMs: timeLimitMs })
        return
      }
      const sec = Math.floor(elapsed / 1000)
      const prev = st.history[st.history.length - 1]
      if (!prev || prev.sec !== sec) {
        const wpm = computeWpm(st.correctUnits, elapsed, 1500)
        const total = st.correctKeys + st.errorKeys
        const accuracy = total > 0 ? Math.round((st.correctKeys / total) * 100) : 100
        update({ ...st, elapsedMs: elapsed, history: [...st.history, { sec, wpm, accuracy }] })
      } else {
        update({ ...st, elapsedMs: elapsed })
      }
    }, 120)
    return () => window.clearInterval(timer)
  }, [state.status, timeLimitMs, finish, update])

  const commit = useCallback(
    (raw: string) => {
      const st = stateRef.current
      const toks = tokensRef.current
      if (st.status === 'finished' || finishedRef.current || !toks.length) return

      const now = Date.now()
      const next: EngineState = {
        ...st,
        status: 'running',
        startedAt: st.startedAt ?? now,
        mistakes: [...st.mistakes],
        fuzzyMistakes: [...st.fuzzyMistakes],
        history: [...st.history],
      }
      let typed = st.tokenTyped
      let tokenIndex = firstNonAutoPass(toks, st.tokenIndex)
      const added = raw.startsWith(typed) ? raw.slice(typed.length) : raw

      for (const ch of Array.from(added)) {
        const token = toks[tokenIndex]
        if (!token) break
        const candidate = typed + ch
        if (isTokenComplete(token, candidate)) {
          // 通过容错读音完成的汉字，记录为发音混淆用于短板分析
          if (token.isHan && candidate !== token.hint && !token.readings.includes(candidate)) {
            next.fuzzyMistakes.push({
              char: token.char,
              expected: token.hint,
              typed: candidate,
              category: classifyFuzzy(token.hint, candidate),
            })
          }
          next.correctKeys += candidate.length
          if (token.isHan || !token.autoPass) next.correctUnits += 1
          next.combo += 1
          next.maxCombo = Math.max(next.maxCombo, next.combo)
          const multiplier = 1 + Math.min(next.combo, 50) / 25
          next.score += Math.round((token.isHan ? 14 : 10) * multiplier)
          if (sound) sfx.wordComplete()
          tokenIndex = firstNonAutoPass(toks, tokenIndex + 1)
          typed = ''
        } else if (isTokenPrefix(token, candidate)) {
          typed = candidate
          next.correctKeys += 1
          if (sound) sfx.key(true)
        } else {
          next.errorKeys += 1
          next.combo = 0
          next.score = Math.max(0, next.score - 5)
          next.flashAt = now
          triggerFlash(now)
          if (!token.autoPass && token.isHan) next.mistakes.push(token.char)
          if (sound) sfx.error()
          typed = ''
          break
        }
      }

      next.tokenIndex = tokenIndex
      next.tokenTyped = typed
      next.elapsedMs = st.startedAt ? now - st.startedAt : 0

      if (tokenIndex >= toks.length) {
        const list = passagesRef.current
        const hasNext = loop || st.queueIndex + 1 < list.length
        if (hasNext) {
          // 每段完成即写入一次统计，避免长队列中途关闭页面丢失记录
          callbacksRef.current.onSegmentComplete?.(
            buildResult({ ...next, queueIndex: st.queueIndex }),
          )
          next.queueIndex = (st.queueIndex + 1) % list.length
          next.tokenIndex = 0
          next.tokenTyped = ''
          next.flashAt = 0
          update(next)
          setInputValue('')
        } else {
          finish(next)
        }
      } else {
        update(next)
        setInputValue(typed)
      }
    },
    [buildResult, finish, loop, sound, triggerFlash, update],
  )

  const onChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const value = e.currentTarget.value
      if (compositionJustEndedRef.current) {
        compositionJustEndedRef.current = false
        setInputValue('')
        return
      }
      if (composingRef.current) {
        setInputValue(value)
        return
      }
      // 拦截退格/删除/覆盖已确认输入：恢复到已提交前缀，避免重复计分与污染统计
      const typed = stateRef.current.tokenTyped
      if (typed && !value.startsWith(typed)) {
        setInputValue(typed)
        return
      }
      commit(value)
    },
    [commit],
  )

  const onCompositionStart = useCallback(() => {
    composingRef.current = true
  }, [])

  const onCompositionEnd = useCallback(
    (e: React.CompositionEvent<HTMLInputElement>) => {
      composingRef.current = false
      compositionJustEndedRef.current = true
      commit(e.currentTarget.value)
    },
    [commit],
  )

  const reset = useCallback(() => {
    clearFlashTimer()
    finishedRef.current = false
    composingRef.current = false
    compositionJustEndedRef.current = false
    update(INITIAL)
    setInputValue('')
  }, [clearFlashTimer, update])

  useEffect(() => {
    reset()
  }, [sessionKey, reset])

  const skip = useCallback(() => {
    const st = stateRef.current
    if (st.status === 'finished') return
    const list = passagesRef.current
    const hasNext = loop || st.queueIndex + 1 < list.length
    if (hasNext) {
      update({
        ...st,
        queueIndex: (st.queueIndex + 1) % list.length,
        tokenIndex: 0,
        tokenTyped: '',
        elapsedMs: st.startedAt ? Date.now() - st.startedAt : 0,
      })
      setInputValue('')
    } else {
      finish(st)
    }
  }, [finish, loop, update])

  const elapsed = state.startedAt
    ? state.status === 'finished'
      ? state.elapsedMs
      : Math.min(timeLimitMs ?? Infinity, Date.now() - state.startedAt)
    : 0
  const wpm = computeWpm(state.correctUnits, elapsed, 1500)
  const totalKeys = state.correctKeys + state.errorKeys
  const accuracy = totalKeys > 0 ? Math.round((state.correctKeys / totalKeys) * 1000) / 10 : 100
  const progress = tokens.length ? Math.min(1, state.tokenIndex / tokens.length) : 0

  return {
    state,
    passage,
    tokens,
    inputValue,
    setInputValue,
    onChange,
    onCompositionStart,
    onCompositionEnd,
    reset,
    skip,
    wpm,
    accuracy,
    progress,
    elapsed,
    remainingMs: timeLimitMs ? Math.max(0, timeLimitMs - elapsed) : undefined,
  }
}
