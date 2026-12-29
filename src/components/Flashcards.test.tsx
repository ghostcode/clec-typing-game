import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { DEFAULT_SETTINGS } from '../lib/storage'
import type { TermItem } from '../data/corpus'
import { Flashcards } from './Flashcards'

const deck: TermItem[] = [
  {
    text: '复利',
    source: 'bible',
    chapter: '测试章节',
    page: 1,
    definition: '收益再投入产生新的收益',
  },
]

afterEach(cleanup)

describe('Flashcards：闪卡输入', () => {
  it('拼音模式逐字累积多字母音节并翻卡', () => {
    render(
      <Flashcards
        deck={deck}
        inputMode="pinyin"
        settings={{ ...DEFAULT_SETTINGS, strictPinyin: true }}
        masteredTerms={[]}
        onToggleMastered={() => {}}
        onStats={() => {}}
      />,
    )
    const input = screen.getByLabelText('闪卡输入区')
    // 每完成一个字，受控输入框会清空，后续输入从新前缀开始
    for (const value of ['f', 'fu', 'l', 'li']) {
      fireEvent.change(input, { target: { value } })
    }
    expect(screen.getByText('答对了')).toBeTruthy()
    expect(screen.getAllByText('复利').length).toBeGreaterThan(0)
  })

  it('拦截退格且不影响已输入前缀', () => {
    render(
      <Flashcards
        deck={deck}
        inputMode="pinyin"
        settings={{ ...DEFAULT_SETTINGS, strictPinyin: true }}
        masteredTerms={[]}
        onToggleMastered={() => {}}
        onStats={() => {}}
      />,
    )
    const input = screen.getByLabelText('闪卡输入区') as HTMLInputElement
    fireEvent.change(input, { target: { value: 'f' } })
    fireEvent.change(input, { target: { value: '' } })
    expect(input.value).toBe('f')
    expect(screen.queryByText('答对了')).toBeNull()
  })
})
