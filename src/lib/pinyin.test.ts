import { describe, expect, it } from 'vitest'
import {
  buildTokens,
  classifyFuzzy,
  hintTail,
  isTokenComplete,
  isTokenPrefix,
  nextKey,
  tokenize,
  tokenizeRaw,
} from './pinyin'

describe('tokenize：上下文注音与多音字', () => {
  it('按词组上下文标注多音字', () => {
    const bank = tokenize('银行风险控制')
    expect(bank[1].hint).toBe('hang')
    const longTerm = tokenize('长期持有')
    expect(longTerm[0].hint).toBe('chang')
  })

  it('默认模式包含平翘舌与前后鼻音容错，严格模式不包含', () => {
    const [fuzzy] = tokenize('张', false)
    expect(fuzzy.candidates).toContain('zhang')
    expect(fuzzy.candidates).toContain('zang')
    expect(fuzzy.candidates).toContain('zhan')
    const [strict] = tokenize('张', true)
    expect(strict.candidates).toContain('zhang')
    expect(strict.candidates).not.toContain('zang')
    expect(strict.candidates).not.toContain('zhan')
  })

  it('拼音模式跳过标点与空白，但保留汉字与字母数字', () => {
    const tokens = tokenize('风险，控制。ABC 123')
    expect(tokens.filter((t) => !t.autoPass).map((t) => t.char).join('')).toBe('风险控制ABC123')
    expect(tokens.filter((t) => t.autoPass).map((t) => t.char).join('')).toBe('，。 ')
  })

  it('相同字符在不同上下文与严格设置下缓存互不污染', () => {
    const a = tokenize('银行', true)
    const b = tokenize('行动', true)
    const c = tokenize('银行', false)
    expect(a[1].hint).toBe('hang')
    expect(b[0].hint).toBe('xing')
    expect(c[1].candidates).toContain('hang')
    expect(c[1].candidates.length).toBeGreaterThan(a[1].candidates.length)
  })
})

describe('tokenizeRaw：原文输入法模式', () => {
  it('标点需输入且全半角互通，仅空白自动跳过', () => {
    const tokens = tokenizeRaw('风险，控制。 A')
    expect(tokens[2].char).toBe('，')
    expect(tokens[2].autoPass).toBe(false)
    expect(isTokenComplete(tokens[2], ',')).toBe(true)
    expect(isTokenComplete(tokens[2], '，')).toBe(true)
    expect(isTokenComplete(tokens[2], ';')).toBe(false)
    expect(tokens[6].char).toBe(' ')
    expect(tokens[6].autoPass).toBe(true)
  })
})

describe('候选匹配与下一键提示', () => {
  it('前缀判定与完成判定区分进行中与已完成', () => {
    const [token] = tokenize('张', false)
    expect(isTokenPrefix(token, 'zh')).toBe(true)
    expect(isTokenComplete(token, 'zh')).toBe(false)
    expect(isTokenComplete(token, 'zhang')).toBe(true)
    expect(isTokenComplete(token, 'zang')).toBe(true)
  })

  it('走容错路径时给出安全键位，不误导到更长的首选读音', () => {
    const [token] = tokenize('场', false)
    // 「场」首选 chang，容错含 can / cang / chan 等；输入 c 后不应强行提示 h
    expect(isTokenPrefix(token, 'c')).toBe(true)
    expect(nextKey(token, 'c')).toBe('a')
    expect(hintTail(token, 'c')).toBe('an')
  })

  it('buildTokens 按输入模式分派', () => {
    const raw = buildTokens('资产，配置', 'raw', false)
    const py = buildTokens('资产，配置', 'pinyin', false)
    expect(raw).toHaveLength(5)
    expect(py).toHaveLength(5)
    expect(py.filter((t) => !t.autoPass)).toHaveLength(4)
  })
})

describe('classifyFuzzy：发音混淆归类', () => {
  it('区分平翘舌、前后鼻音与 n/l 混淆', () => {
    expect(classifyFuzzy('zhi', 'zi')).toBe('平翘舌')
    expect(classifyFuzzy('dang', 'dan')).toBe('前后鼻音')
    expect(classifyFuzzy('na', 'la')).toBe('nl混淆')
    expect(classifyFuzzy('zhang', 'zhang')).toBe('其他')
  })
})
