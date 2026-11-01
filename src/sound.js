// Everything is synthesised: a low console hum under soft menu tones. Browsers only allow it after the first tap or key.
const KEY = 'card-sound'
const read = () => { try { return localStorage.getItem(KEY) !== 'off' } catch { return true } }
const write = (on) => { try { localStorage.setItem(KEY, on ? 'on' : 'off') } catch {} }

export function createSound() {
  let ctx = null, master = null
  const state = { on: read() }

  function wake() {
    if (ctx || !state.on) return
    const AC = globalThis.AudioContext || globalThis.webkitAudioContext
    if (!AC) return
    ctx = new AC()
    master = ctx.createGain()
    master.gain.value = .9
    master.connect(ctx.destination)
    const lp = ctx.createBiquadFilter(), hum = ctx.createGain()
    lp.type = 'lowpass'; lp.frequency.value = 420
    hum.gain.value = 0
    hum.gain.linearRampToValueAtTime(.022, ctx.currentTime + 3)
    lp.connect(hum).connect(master)
    for (const f of [55, 82.4, 110.6, 164.8]) {
      const o = ctx.createOscillator()
      o.type = 'sine'; o.frequency.value = f
      o.connect(lp); o.start()
    }
  }
  for (const ev of ['pointerdown', 'keydown']) addEventListener(ev, wake, { passive: true })

  function tone(freq, at, len, gain, type = 'sine') {
    const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + at
    o.type = type; o.frequency.value = freq
    g.gain.setValueAtTime(0, t)
    g.gain.linearRampToValueAtTime(gain, t + .008)
    g.gain.exponentialRampToValueAtTime(.0001, t + len)
    o.connect(g).connect(master)
    o.start(t); o.stop(t + len + .02)
  }

  const SOUNDS = {
    tick() { tone(1320, 0, .05, .018) },
    open() { [523, 784, 1175].forEach((f, i) => tone(f, i * .06, .34, .03, 'triangle')) },
    back() { [784, 523].forEach((f, i) => tone(f, i * .06, .2, .024, 'triangle')) },
  }

  return {
    get on() { return state.on },
    play(name) { if (state.on && ctx) SOUNDS[name]() },
    toggle() {
      state.on = !state.on
      write(state.on)
      if (ctx) master.gain.value = state.on ? .9 : 0
      else wake()
    },
  }
}
