import { act, cleanup, renderHook } from '@testing-library/react'
import type { ChangeEvent, CompositionEvent } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { Passage } from '../types'
import { useTypingEngine } from './useTypingEngine'
import type { EngineResult } from './types'

const makePassage = (text: string, id = 'test-1'): Passage => ({
  id,
  source: 'bible',
  chapter: '测试章节',
  title: text,
  text,
  page: 1,
  difficulty: 1,
  kind: 'passage',
})

const changeEvent = (value: string) =>
  ({ currentTarget: { value } }) as ChangeEvent<HTMLInputElement>
const compositionEvent = (value: string) =>
  ({ currentTarget: { value } }) as CompositionEvent<HTMLInputElement>

afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

describe('useTypingEngine：匹配、IME 与结算口径', () => {
  it('逐字提交并在单段完成后同时触发按段落盘与结算', () => {
    const onSegmentComplete = vi.fn<(r: EngineResult) => void>()
    const onFinish = vi.fn<(r: EngineResult) => void>()
    const { result } = renderHook(() =>
      useTypingEngine({
        passages: [makePassage('资产')],
        inputMode: 'pinyin',
        strict: true,
        sound: false,
        sessionKey: 's1',
        onFinish,
        onSegmentComplete,
      }),
    )

    act(() => result.current.onChange(changeEvent('z')))
    expect(result.current.state.tokenTyped).toBe('z')
    expect(result.current.state.status).toBe('running')

    act(() => result.current.onChange(changeEvent('zi')))
    expect(result.current.state.tokenIndex).toBe(1)
    expect(result.current.state.tokenTyped).toBe('')

    act(() => result.current.onChange(changeEvent('chan')))
    expect(onSegmentComplete).toHaveBeenCalledTimes(1)
    expect(onFinish).toHaveBeenCalledTimes(1)
    const res = onFinish.mock.calls[0][0]
    expect(res.accuracy).toBe(100)
    expect(res.correctChars).toBe(2)
    expect(res.errorChars).toBe(0)
    expect(res.mistakes).toEqual([])
    expect(result.current.state.status).toBe('finished')
  })

  it('拦截退格与覆盖，不虚增正确按键', () => {
    const onFinish = vi.fn()
    const { result } = renderHook(() =>
      useTypingEngine({
        passages: [makePassage('资产')],
        inputMode: 'pinyin',
        strict: true,
        sound: false,
        sessionKey: 's2',
        onFinish,
      }),
    )
    act(() => result.current.onChange(changeEvent('z')))
    expect(result.current.state.correctKeys).toBe(1)
    act(() => result.current.onChange(changeEvent('')))
    expect(result.current.inputValue).toBe('z')
    expect(result.current.state.correctKeys).toBe(1)
    expect(result.current.state.tokenTyped).toBe('z')
  })

  it('容错读音完成时记录发音混淆事件', () => {
    const onFinish = vi.fn<(r: EngineResult) => void>()
    const { result } = renderHook(() =>
      useTypingEngine({
        passages: [makePassage('张')],
        inputMode: 'pinyin',
        strict: false,
        sound: false,
        sessionKey: 's3',
        onFinish,
      }),
    )
    // 逐字提交时最短容错候选 zan 先完成，记为平翘舌混淆
    act(() => result.current.onChange(changeEvent('zang')))
    expect(onFinish).toHaveBeenCalledTimes(1)
    expect(onFinish.mock.calls[0][0].fuzzyMistakes).toEqual([
      expect.objectContaining({ char: '张', expected: 'zhang', typed: 'zan', category: '平翘舌' }),
    ])
  })

  it('原文模式正确处理 IME 组合输入与上屏后的重复 change', () => {
    const onFinish = vi.fn()
    const { result } = renderHook(() =>
      useTypingEngine({
        passages: [makePassage('资产')],
        inputMode: 'raw',
        strict: false,
        sound: false,
        sessionKey: 's4',
        onFinish,
      }),
    )
    act(() => result.current.onCompositionStart())
    act(() => result.current.onChange(changeEvent('zi')))
    expect(result.current.state.tokenIndex).toBe(0)
    expect(result.current.inputValue).toBe('zi')

    act(() => result.current.onCompositionEnd(compositionEvent('资')))
    expect(result.current.state.tokenIndex).toBe(1)
    expect(result.current.inputValue).toBe('')

    // 浏览器在 compositionend 后常再触发一次 onChange，应被忽略
    act(() => result.current.onChange(changeEvent('资')))
    expect(result.current.state.tokenIndex).toBe(1)
    expect(result.current.state.errorKeys).toBe(0)
  })

  it('打错计入错字本与准确率，限时结束触发结算', () => {
    vi.useFakeTimers()
    const onSegmentComplete = vi.fn()
    const onFinish = vi.fn<(r: EngineResult) => void>()
    const { result } = renderHook(() =>
      useTypingEngine({
        passages: [makePassage('资产'), makePassage('配置', 'test-2')],
        inputMode: 'pinyin',
        strict: true,
        sound: false,
        timeLimitMs: 1000,
        loop: true,
        sessionKey: 's5',
        onFinish,
        onSegmentComplete,
      }),
    )
    act(() => result.current.onChange(changeEvent('x')))
    expect(result.current.state.errorKeys).toBe(1)
    expect(result.current.state.mistakes).toEqual(['资'])
    expect(result.current.accuracy).toBe(0)

    act(() => {
      vi.advanceTimersByTime(1100)
    })
    expect(onSegmentComplete).toHaveBeenCalledTimes(1)
    expect(onFinish).toHaveBeenCalledTimes(1)
    expect(result.current.state.status).toBe('finished')
  })
})
