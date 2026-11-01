// The card's world: real repo towers far behind, save icons pinned to DOM rects at z=0, where one unit is one CSS pixel.
import * as T from 'three'
import { ICONS } from './icons.js'
import TOWERS from './towers.json'

const FOV = 30
const MAX_W = 1000 // shortcut: fixed render width for the crunchy look, make it dpr-aware if 4K screens complain
const ease = (t) => 1 - (1 - t) ** 3
const towerH = (commits) => 260 + Math.sqrt(commits) * 150

export function createScene(canvas, ids, reduced, repoOf) {
  const renderer = new T.WebGLRenderer({ canvas, antialias: false, powerPreference: 'low-power' })
  const scene = new T.Scene(), bg = new T.Color('#030718')
  scene.background = bg
  scene.fog = new T.Fog(bg, 1500, 6200)
  const camera = new T.PerspectiveCamera(FOV, 1, 10, 8000)
  scene.add(new T.HemisphereLight('#dfe9ff', '#26304f', 1.9))
  const sun = new T.DirectionalLight('#ffffff', 2.4)
  sun.position.set(-.5, 1, 1)
  scene.add(sun)

  // one tower per repo; deterministic layout so the skyline is the same for everyone
  const names = Object.keys(TOWERS)
  const towerGroup = new T.Group()
  scene.add(towerGroup)
  const count = names.length
  const towerMat = new T.MeshLambertMaterial({ color: '#ffffff' })
  const towers = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), towerMat, count)
  const caps = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), new T.MeshBasicMaterial({ color: '#ffffff' }), count)
  towers.frustumCulled = caps.frustumCulled = false
  const slots = names.map((name, i) => {
    const col = i % 10, row = Math.floor(i / 10)
    return { name, x: (col - 4.5) * 470 + (row % 2) * 230, z: -1000 - row * 720, h: towerH(TOWERS[name].commits), w: 170, rise: 0, lit: 0 }
  })
  towerGroup.add(towers, caps)
  const dummy = new T.Object3D(), bodyCol = new T.Color('#0d2053'), capCol = new T.Color('#3f8cff'), tint = new T.Color('#4fb2ff'), tmp = new T.Color()
  const WHITE = new T.Color('#ffffff')
  let floorY = 0, dim = 1

  function drawTowers(t) {
    for (let i = 0; i < count; i++) {
      const s = slots[i]
      s.rise = reduced ? 1 : ease(Math.min(1, Math.max(0, (t - i * .022) / 1.3)))
      const h = Math.max(1, s.h * s.rise)
      dummy.scale.set(s.w, h, s.w)
      dummy.position.set(s.x, floorY + h / 2, s.z)
      dummy.updateMatrix()
      towers.setMatrixAt(i, dummy.matrix)
      towers.setColorAt(i, tmp.copy(bodyCol).multiplyScalar(dim).lerp(tint, s.lit * .7))
      dummy.scale.set(s.w, 10, s.w)
      dummy.position.y = floorY + h + 5
      dummy.updateMatrix()
      caps.setMatrixAt(i, dummy.matrix)
      caps.setColorAt(i, tmp.copy(capCol).lerp(tint, .6).multiplyScalar(dim).lerp(WHITE, s.lit))
    }
    for (const m of [towers, caps]) { m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true }
  }

  const items = new Map(ids.map((id, i) => {
    const pivot = new T.Group()
    const model = ICONS[id]()
    pivot.add(model)
    pivot.visible = false
    scene.add(pivot)
    return [id, { id, i, pivot, model, x: 0, y: 0, size: 0, tx: 0, ty: 0, ts: 0, spin: .5 + i * .9, vel: 0, hot: 0 }]
  }))

  let W = 1, H = 1
  function resize() {
    W = innerWidth; H = innerHeight
    renderer.setPixelRatio(Math.min(1, MAX_W / W))
    renderer.setSize(W, H, false)
    camera.aspect = W / H
    camera.position.z = H / 2 / Math.tan(T.MathUtils.degToRad(FOV / 2))
    camera.updateProjectionMatrix()
    floorY = -H * 1.1
    towerGroup.scale.x = Math.max(1, W / H * .62)
  }
  resize()

  // pixel rect to world: y flips, origin is the centre of the screen
  function place(id, rect) {
    const it = items.get(id)
    if (!it) return
    it.tx = rect.left + rect.width / 2 - W / 2
    it.ty = H / 2 - rect.top - rect.height / 2
    it.ts = Math.min(rect.width, rect.height) / 2.4
    if (!it.placed) { it.placed = true; it.x = it.tx; it.y = it.ty }
  }

  let hover = null, open = null, dragging = null, wantTint = new T.Color('#4fb2ff'), start = performance.now()
  const clock = { last: start }

  function frame(now) {
    const dt = Math.min(.25, (now - clock.last) / 1000), t = (now - start) / 1000
    clock.last = now
    tint.lerp(wantTint, 1 - Math.exp(-dt * 5))
    dim += ((open ? .3 : .75) - dim) * (1 - Math.exp(-dt * 6))
    for (const s of slots) {
      const on = s.name === repoOf[open ?? hover]
      s.lit += ((on ? 1 : 0) - s.lit) * (1 - Math.exp(-dt * 7))
    }
    drawTowers(t)
    towerGroup.position.x = reduced ? 0 : Math.sin(t * .05) * 70
    for (const it of items.values()) {
      const late = reduced ? 1 : ease(Math.min(1, Math.max(0, (t - .35 - it.i * .07) / .5)))
      const hide = open && open !== it.id ? 0 : 1
      const k = 1 - Math.exp(-dt * 11)
      it.x += (it.tx - it.x) * k
      it.y += (it.ty - it.y) * k
      it.size += (it.ts * late * hide - it.size) * k
      it.hot += ((hover === it.id ? 1 : 0) - it.hot) * k
      const p = it.pivot
      p.visible = it.size > .5
      if (!p.visible) continue
      const bob = reduced ? 0 : Math.sin(t * 1.3 + it.i) * 3
      p.position.set(it.x, it.y + bob + it.hot * 7, 0)
      p.scale.setScalar(it.size * (1 + it.hot * .12))
      if (dragging !== it.id) {
        it.vel *= Math.exp(-dt * 2.5)
        if (!reduced) it.spin += dt * (it.id === open ? .9 : .45 + it.hot * 1.4) + it.vel * dt
      }
      // most shapes have a front, so they sway; the die and the empty cube read from any side
      p.rotation.y = it.model.userData.turns ? it.spin : Math.sin(it.spin) * .6
      if (!reduced) it.model.userData.tick?.(t)
    }
    renderer.render(scene, camera)
  }
  renderer.setAnimationLoop(frame)

  return {
    resize, place,
    hover(id) { hover = id },
    open(id, color) { open = id; if (color) wantTint.set(color) },
    close() { open = null; wantTint.set('#4fb2ff') },
    tint(color) { wantTint.set(color) },
    drag(id, dx) { const it = items.get(id); if (!it) return; dragging = dx === null ? null : id; if (dx !== null) { it.spin += dx * .012; it.vel = dx * .35 } },
  }
}
