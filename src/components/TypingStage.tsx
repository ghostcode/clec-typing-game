import { useEffect, useRef } from 'react'
import { BookMarked, RotateCcw, SkipForward, Sparkles } from 'lucide-react'
import type { Passage, SourceId, TypingSettings } from '../types'
import { hintTail, type Token } from '../lib/pinyin'

const SOURCE_LABEL: Record<SourceId, string> = {
  baodian: 'CLEC 宝典',
  bible: '理财圣经 CLEC 版',
}

interface Props {
  passage: Passage | undefined
  tokens: Token[]
  tokenIndex: number
  tokenTyped: string
  inputValue: string
  flashAt: number
  status: 'idle' | 'running' | 'finished'
  progress: number
  inputMode: 'pinyin' | 'raw'
  settings: TypingSettings
  queueIndex: number
  queueTotal: number
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void
  onCompositionStart: () => void
  onCompositionEnd: (e: React.CompositionEvent<HTMLInputElement>) => void
  onReset: () => void
  onSkip: () => void
}

export function TypingStage({
  passage,
  tokens,
  tokenIndex,
  tokenTyped,
  inputValue,
  flashAt,
  status,
  progress,
  inputMode,
  settings,
  queueIndex,
  queueTotal,
  onChange,
  onCompositionStart,
  onCompositionEnd,
  onReset,
  onSkip,
}: Props) {
  const inputRef = useRef<HTMLInputElement>(null)
  const focus = () => inputRef.current?.focus()

  useEffect(() => {
    inputRef.current?.focus()
  }, [passage?.id, inputMode])

  const currentToken = tokens[tokenIndex]
  const hint = currentToken && !currentToken.autoPass ? currentToken.hint : ''
  const remainingHint = status === 'idle' ? hint : hintTail(currentToken, tokenTyped)
  const fontSize = settings.fontScale === 'large' ? 'text-[28px] sm:text-[36px]' : 'text-[25px] sm:text-[30px]'
  const leading = settings.lineSpacing === 'relaxed' ? 'leading-[3] sm:leading-[3.15]' : 'leading-[2.35] sm:leading-[2.5]'

  return (
    <section className="glass relative flex min-h-[420px] flex-col overflow-hidden rounded-2xl">
      {/* 顶部信息条 */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b hairline px-5 py-3.5 sm:px-7">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="inline-flex items-center gap-1.5 rounded-md border border-accent/30 bg-accent-soft px-2 py-0.5 text-[11px] font-medium text-accent">
            <BookMarked className="h-3 w-3" />
            {passage ? SOURCE_LABEL[passage.source] : '题库'}
          </span>
          <span className="truncate text-[12px] text-muted">
            {passage?.chapter ?? '—'}
          </span>
          {passage?.page && (
            <span className="shrink-0 font-mono text-[11px] text-faint">P.{passage.page}</span>
          )}
        </div>
        <div className="flex items-center gap-3 text-[11px] text-muted">
          {queueTotal > 1 && (
            <span className="tabular font-mono">
              {Math.min(queueIndex + 1, queueTotal)} / {queueTotal}
            </span>
          )}
          <span className="tabular font-mono text-accent">{Math.round(progress * 100)}%</span>
        </div>
      </div>

      {/* 进度条 */}
      <div className="h-[2px] w-full bg-surface-2">
        <div
          className="h-full bg-accent transition-[width] duration-150 ease-out"
          style={{ width: `${progress * 100}%` }}
        />
      </div>

      {/* 打字主区域 */}
      <div
        className="relative flex flex-1 cursor-text flex-col justify-center px-5 py-8 sm:px-9 sm:py-10"
        onClick={focus}
      >
        <div className="mb-4 flex items-center gap-2 text-[11px] tracking-[0.16em] text-faint uppercase">
          <span className="h-1 w-1 rounded-full bg-accent" />
          {passage?.title ?? '准备开始'}
          <span className="ml-auto hidden font-mono sm:inline">
            {inputMode === 'pinyin' ? 'PINYIN MODE' : 'IME MODE'}
          </span>
        </div>

        {passage ? (
          <div
            key={passage.id}
            className={`font-serif tracking-[0.06em] ${fontSize} ${leading}`}
          >
            {tokens.map((token, idx) => {
              const done = idx < tokenIndex || token.autoPass
              const active = idx === tokenIndex
              const showPinyin = inputMode === 'pinyin' && settings.showHints && token.isHan
              return (
                <span
                  key={active ? `${idx}-${flashAt}` : idx}
                  className={`relative inline-flex flex-col items-center align-middle transition-colors duration-100 ${
                    active && flashAt ? 'animate-shake' : ''
                  }`}
                >
                  {showPinyin && (
                    <span
                      className={`font-mono text-[11px] leading-none tracking-normal transition-colors ${
                        active
                          ? 'text-accent'
                          : done
                            ? 'text-good/45'
                            : 'text-faint/70'
                      }`}
                      style={{ height: 15 }}
                    >
                      {token.hint}
                    </span>
                  )}
                  <span
                    className={`relative rounded-md px-[2px] transition-colors duration-100 ${
                      done
                        ? token.autoPass
                          ? 'text-faint/60'
                          : 'text-good/75'
                        : active
                          ? 'bg-accent-soft text-ink'
                          : 'text-ink/85'
                    }`}
                  >
                    {token.char}
                    {active && (
                      <span className="animate-blink absolute -bottom-[3px] left-[2px] right-[2px] h-[2px] rounded-full bg-accent" />
                    )}
                  </span>
                </span>
              )
            })}
          </div>
        ) : (
          <div className="py-12 text-center text-sm text-muted">正在加载语料…</div>
        )}

        {/* 输入行 */}
        <div className="relative mt-8 max-w-[540px]">
          <div className="flex items-center gap-3 rounded-xl border hairline bg-canvas/60 px-4 py-3">
            <span className="shrink-0 rounded-md bg-surface-2 px-2 py-0.5 font-mono text-[10px] text-muted uppercase">
              {inputMode === 'pinyin' ? '拼音' : '输入法'}
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex h-6 items-center font-mono text-[17px] tracking-[0.08em]">
                <span className="text-ink">{tokenTyped}</span>
                <span className="animate-blink ml-[1px] inline-block h-[18px] w-[2px] bg-accent" />
                {inputMode === 'pinyin' && remainingHint && (
                  <span className="ml-2 truncate text-[12px] text-faint">
                    {status === 'idle' ? `输入「${hint}」` : remainingHint}
                  </span>
                )}
                {inputMode === 'raw' && status === 'idle' && (
                  <span className="ml-2 text-[12px] text-faint">切换中文输入法，直接打字</span>
                )}
              </div>
            </div>
            {currentToken && currentToken.readings.length > 1 && inputMode === 'pinyin' && (
              <span className="shrink-0 font-mono text-[10px] text-faint">
                多音：{currentToken.readings.slice(0, 3).join('/')}
              </span>
            )}
          </div>
          <input
            ref={inputRef}
            value={inputValue}
            onChange={onChange}
            onCompositionStart={onCompositionStart}
            onCompositionEnd={onCompositionEnd}
            autoFocus
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="off"
            spellCheck={false}
            aria-label="打字输入区"
            className="absolute inset-0 h-full w-full cursor-text bg-transparent text-transparent caret-transparent outline-none"
          />
        </div>
      </div>

      {/* 底部工具条 */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t hairline px-5 py-2.5 text-[11px] text-faint sm:px-7">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation()
              onReset()
            }}
            className="inline-flex items-center gap-1 rounded-md px-2 py-1 transition hover:bg-surface-2 hover:text-ink"
          >
            <RotateCcw className="h-3 w-3" />
            重开 <kbd className="ml-0.5 font-mono opacity-70">Esc</kbd>
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation()
              onSkip()
            }}
            className="inline-flex items-center gap-1 rounded-md px-2 py-1 transition hover:bg-surface-2 hover:text-ink"
          >
            <SkipForward className="h-3 w-3" />
            换一段 <kbd className="ml-0.5 font-mono opacity-70">Tab</kbd>
          </button>
        </div>
        <div className="flex items-center gap-1.5">
          <Sparkles className="h-3 w-3 text-accent" />
          <span>
            {inputMode === 'pinyin'
              ? '打错直接重打该字，无需退格 · 支持平翘舌 / 前后鼻音容错'
              : '标点也需对照输入（全半角互通），打错直接重打该字'}
          </span>
        </div>
      </div>
    </section>
  )
}
