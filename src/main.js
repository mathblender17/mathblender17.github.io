import { createScene } from './scene.js'
import { createSound } from './sound.js'
import TOWERS from './towers.json'

const $ = (s, r = document) => r.querySelector(s)
const $$ = (s, r = document) => [...r.querySelectorAll(s)]
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
const slots = $$('.slot')
const ids = slots.map((a) => a.hash.slice(1))
const colorOf = Object.fromEntries(slots.map((a) => [a.hash.slice(1), a.dataset.color]))
const repoOf = Object.fromEntries(ids.map((id) => [id, document.getElementById(id)?.dataset.repo]))
const ctl = $('.ctl')
const sound = createSound()

let scene = null
try { scene = createScene($('#scene'), ids, reduced, repoOf) } catch {
  document.body.classList.add('no3d') // no WebGL: the page still works, slots fall back to a letter
  for (const a of slots) $('.ico', a).dataset.letter = $('.name', a).textContent[0]
}

const current = () => (ids.includes(location.hash.slice(1)) ? location.hash.slice(1) : null)

function layout() {
  if (!scene) return
  const id = current()
  slots.forEach((a, i) => scene.place(ids[i], $('.ico', a).getBoundingClientRect()))
  if (id) scene.place(id, $('.hold', document.getElementById(id)).getBoundingClientRect())
}

function sync(fromClick) {
  const id = current()
  document.body.classList.toggle('open', !!id)
  ctl.hidden = !id
  document.documentElement.style.setProperty('--tint', id ? (id === 'player' || id === 'empty' ? '#7fb6ff' : colorOf[id]) : '#4fb2ff')
  $$('video').forEach((v) => (v.closest('.save')?.id === id && !reduced ? v.play().catch(() => {}) : v.pause()))
  if (scene) { id ? scene.open(id, colorOf[id]) : scene.close() }
  layout()
  if (fromClick) {
    if (id) $('h2', document.getElementById(id)).focus({ preventScroll: true })
    else slots[Math.max(0, ids.indexOf(lastOpen))]?.focus({ preventScroll: true })
  }
  if (id) lastOpen = id
}
let lastOpen = null

addEventListener('hashchange', () => { sound.play(current() ? 'open' : 'back'); sync(true) })
new ResizeObserver(() => { scene?.resize(); layout() }).observe($('#scene'))
addEventListener('scroll', layout, { passive: true })
$$('.save').forEach((s) => s.addEventListener('scroll', layout, { passive: true }))

function step(by) {
  const i = ids.indexOf(current())
  if (i >= 0) location.replace(`#${ids[(i + by + ids.length) % ids.length]}`)
}
$$('.step').forEach((b) => b.addEventListener('click', () => step(+b.dataset.step)))

slots.forEach((a, i) => {
  const on = () => { scene?.hover(ids[i]); scene?.tint(colorOf[ids[i]]); sound.play('tick') }
  const off = () => { scene?.hover(null); if (!current()) scene?.tint('#4fb2ff') }
  a.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') on() })
  a.addEventListener('pointerleave', off)
  a.addEventListener('focus', on)
  a.addEventListener('blur', off)
})

addEventListener('keydown', (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey) return
  if (current()) {
    if (e.key === 'Escape') location.hash = ''
    if (e.key === 'ArrowRight') step(1)
    if (e.key === 'ArrowLeft') step(-1)
    return
  }
  const cols = getComputedStyle($('.slots')).gridTemplateColumns.split(' ').length
  const move = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: cols, ArrowUp: -cols }[e.key]
  if (!move) return
  e.preventDefault()
  const from = slots.indexOf(document.activeElement)
  slots[from < 0 ? 0 : Math.min(slots.length - 1, Math.max(0, from + move))].focus()
})

// drag the open icon to spin it, swipe the panel on a phone to change save
let drag = null
$$('.hold').forEach((h) => {
  h.style.touchAction = 'none'
  h.addEventListener('pointerdown', (e) => { drag = e.clientX; h.setPointerCapture(e.pointerId) })
  h.addEventListener('pointermove', (e) => { if (drag !== null) { scene?.drag(current(), e.clientX - drag); drag = e.clientX } })
  h.addEventListener('pointerup', () => { drag = null; scene?.drag(current(), null) })
})
let swipe = null
addEventListener('touchstart', (e) => { swipe = e.target.closest?.('.hold,.keychain') ? null : e.touches[0] }, { passive: true })
addEventListener('touchend', (e) => {
  const end = e.changedTouches[0]
  if (!swipe || !current()) return
  const dx = end.clientX - swipe.clientX, dy = end.clientY - swipe.clientY
  if (Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 2) step(dx < 0 ? 1 : -1)
})

// stats: baked, then refreshed live so "last saved" is true on the day you visit
const days = (iso) => Math.round((Date.parse(iso) - Date.now()) / 864e5)
const ago = (iso) => new Intl.RelativeTimeFormat('en', { numeric: 'auto' }).format(days(iso), 'day')
function stats(live = {}) {
  for (const s of $$('.save[data-repo]')) {
    const repo = s.dataset.repo, base = TOWERS[repo]
    if (!base) continue
    const p = $('.stats', s), pushed = live[repo]?.pushed_at ?? base.pushed
    $$('b', p).forEach((b) => b.remove())
    p.insertAdjacentHTML('beforeend', `<b>Last saved ${ago(pushed)}</b><b>${base.commits} commit${base.commits === 1 ? "" : "s"}</b>`)
  }
}
stats()
fetch('https://api.github.com/users/mathblender17/repos?per_page=100')
  .then((r) => (r.ok ? r.json() : []))
  .then((list) => stats(Object.fromEntries(list.map((r) => [r.name, r]))))
  .catch(() => {})

globalThis.Keychain?.mount($('.charm'))

const toggle = $('.sound')
const showSound = () => { toggle.textContent = sound.on ? 'Sound on' : 'Sound off'; toggle.setAttribute('aria-pressed', sound.on) }
toggle.addEventListener('click', () => { sound.toggle(); showSound() })
showSound()

sync(false)
document.fonts?.ready.then(layout)
