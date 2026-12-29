import { BarChart3, Keyboard, Moon, Sun, Volume2, VolumeX } from 'lucide-react'
import type { GameMode, TypingSettings } from '../types'

const MODES: Array<{ id: GameMode; label: string; hint: string }> = [
  { id: 'pinyin', label: '拼音速打', hint: '无需输入法 · 全拼键位训练' },
  { id: 'raw', label: '原文速打', hint: '中文输入法 · 逐字对照' },
  { id: 'blitz', label: '术语闪电战', hint: '60 秒极限冲刺' },
  { id: 'daily', label: '每日一练', hint: '每日固定三题' },
  { id: 'mistakes', label: '错字特训', hint: '专攻薄弱字词' },
  { id: 'flashcards', label: '术语闪卡', hint: '看释义打字回想术语' },
]

interface Props {
  mode: GameMode
  onModeChange: (mode: GameMode) => void
  settings: TypingSettings
  onSettingsChange: (patch: Partial<TypingSettings>) => void
  onOpenDashboard: () => void
}

export function TopBar({ mode, onModeChange, settings, onSettingsChange, onOpenDashboard }: Props) {
  return (
    <header className="relative z-20 border-b hairline bg-canvas/80 backdrop-blur-xl">
      <div className="mx-auto flex max-w-[1560px] flex-wrap items-center gap-3 px-4 py-3 sm:px-6 lg:px-8">
        <div className="flex items-center gap-3 pr-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-accent/30 bg-accent-soft text-accent">
            <Keyboard className="h-[18px] w-[18px]" strokeWidth={1.8} />
          </div>
          <div className="leading-tight">
            <div className="font-serif text-[17px] font-semibold tracking-wide text-ink">
              CLEC 键韵
            </div>
            <div className="text-[10px] tracking-[0.18em] text-muted uppercase">
              Investment Typing Studio
            </div>
          </div>
        </div>

        <nav className="order-3 flex w-full items-center gap-1 overflow-x-auto rounded-xl border hairline bg-surface/70 p-1 lg:order-none lg:w-auto lg:flex-1 lg:justify-center">
          {MODES.map((m) => {
            const active = mode === m.id
            return (
              <button
                key={m.id}
                type="button"
                title={m.hint}
                onClick={() => onModeChange(m.id)}
                className={`shrink-0 rounded-lg px-3 py-1.5 text-[13px] font-medium transition-all duration-200 ${
                  active
                    ? 'bg-accent-soft text-accent shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--c-accent)_35%,transparent)]'
                    : 'text-muted hover:bg-surface-2 hover:text-ink'
                }`}
              >
                {m.label}
              </button>
            )
          })}
        </nav>

        <div className="ml-auto flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => onSettingsChange({ sound: !settings.sound })}
            title={settings.sound ? '关闭音效' : '开启音效'}
            className="flex h-9 w-9 items-center justify-center rounded-lg border hairline bg-surface/70 text-muted transition hover:text-ink"
          >
            {settings.sound ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
          </button>
          <button
            type="button"
            onClick={() => onSettingsChange({ theme: settings.theme === 'dark' ? 'light' : 'dark' })}
            title={settings.theme === 'dark' ? '切换浅色' : '切换深色'}
            className="flex h-9 w-9 items-center justify-center rounded-lg border hairline bg-surface/70 text-muted transition hover:text-ink"
          >
            {settings.theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
          <button
            type="button"
            onClick={onOpenDashboard}
            className="flex h-9 items-center gap-1.5 rounded-lg border hairline bg-surface/70 px-3 text-[13px] text-muted transition hover:text-ink"
          >
            <BarChart3 className="h-4 w-4" />
            <span className="hidden sm:inline">成长档案</span>
          </button>
        </div>
      </div>
    </header>
  )
}
