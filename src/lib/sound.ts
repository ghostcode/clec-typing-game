let ctx: AudioContext | null = null

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null
  try {
    if (!ctx) {
      const Ctor = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
      if (!Ctor) return null
      ctx = new Ctor()
    }
    if (ctx.state === 'suspended') void ctx.resume()
    return ctx
  } catch {
    return null
  }
}

function tone(freq: number, duration: number, gain = 0.05, type: OscillatorType = 'sine') {
  const c = getCtx()
  if (!c) return
  const osc = c.createOscillator()
  const amp = c.createGain()
  osc.type = type
  osc.frequency.setValueAtTime(freq, c.currentTime)
  amp.gain.setValueAtTime(0.0001, c.currentTime)
  amp.gain.exponentialRampToValueAtTime(gain, c.currentTime + 0.005)
  amp.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + duration)
  osc.connect(amp)
  amp.connect(c.destination)
  osc.start()
  osc.stop(c.currentTime + duration + 0.01)
}

export const sfx = {
  key(perfect: boolean) {
    tone(perfect ? 660 + Math.random() * 80 : 210, 0.045, 0.025, 'triangle')
  },
  error() {
    tone(160, 0.11, 0.06, 'sawtooth')
  },
  wordComplete() {
    tone(880, 0.06, 0.03, 'sine')
    setTimeout(() => tone(1174, 0.08, 0.028, 'sine'), 45)
  },
  finish() {
    ;[523, 659, 784, 1046].forEach((f, i) => {
      setTimeout(() => tone(f, 0.22, 0.05, 'sine'), i * 90)
    })
  },
}
