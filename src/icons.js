// One low-poly save icon per project, built from primitives so they share a look and weigh nothing.
import * as T from 'three'

const SNAP = 90 // shortcut: vertex grid is fixed, raise it if big icons look too wobbly on 4K
function ps1(mat) {
  mat.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
      gl_Position.xy = floor(gl_Position.xy / gl_Position.w * ${SNAP.toFixed(1)}) / ${SNAP.toFixed(1)} * gl_Position.w;`)
  }
  return mat
}
const mats = new Map()
const m = (color, glow = 0) => {
  const key = `${color}|${glow}`
  if (!mats.has(key)) mats.set(key, ps1(new T.MeshLambertMaterial({ color, flatShading: true, emissive: color, emissiveIntensity: glow })))
  return mats.get(key)
}
const mesh = (geo, mat, x = 0, y = 0, z = 0) => { const o = new T.Mesh(geo, mat); o.position.set(x, y, z); return o }
const box = (w, h, d, mat, x, y, z) => mesh(new T.BoxGeometry(w, h, d), mat, x, y, z)
const ball = (r, mat, x, y, z, d = 1) => mesh(new T.IcosahedronGeometry(r, d), mat, x, y, z)
const cyl = (r1, r2, h, mat, x, y, z, seg = 8) => mesh(new T.CylinderGeometry(r1, r2, h, seg), mat, x, y, z)
const group = (...kids) => { const g = new T.Group(); g.add(...kids); return g }
const rod = (a, b, r, mat) => {
  const A = new T.Vector3(...a), B = new T.Vector3(...b), o = cyl(r, r, A.distanceTo(B), mat, 0, 0, 0, 5)
  o.position.copy(A).lerp(B, .5)
  o.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), B.sub(A).normalize())
  return o
}

function cardeck() {
  const seg = 16, disc = new T.CylinderGeometry(.82, .82, .05, seg, 1), pos = disc.getAttribute('position')
  const cols = new Float32Array(pos.count * 3), c = new T.Color()
  for (let i = 0; i < pos.count; i++) { // iridescent sectors, the way a CD-R catches dash light
    const a = Math.atan2(pos.getZ(i), pos.getX(i)) / (Math.PI * 2) + .5
    c.setHSL((a * 3) % 1, .75, Math.hypot(pos.getX(i), pos.getZ(i)) > .1 ? .78 : .92).toArray(cols, i * 3)
  }
  disc.setAttribute('color', new T.BufferAttribute(cols, 3))
  const cd = new T.Mesh(disc, ps1(new T.MeshLambertMaterial({ vertexColors: true, flatShading: true, emissive: '#ffffff', emissiveIntensity: .12 })))
  cd.add(cyl(.17, .17, .07, m('#0a1030')), cyl(.26, .26, .06, m('#dfe6f0')))
  cd.rotation.x = Math.PI / 2 - .3
  cd.position.y = .22
  const unit = box(1.5, .42, .5, m('#20242e'), 0, -.62, 0)
  unit.add(box(1.16, .22, .04, m('#4fb2ff', .95), 0, .02, .26), box(.3, .3, .05, m('#3a404e'), -.58, 0, .25))
  const g = group(cd, unit)
  g.userData.tick = (t) => { cd.rotation.z = t * 2.4 }
  return g
}

function ongaku() {
  const white = m('#eef2f7'), blue = m('#1d57c9'), red = m('#ff4a3d', .25)
  const body = box(1.5, .46, .5, white, -.1, 0, 0)
  const nose = mesh(new T.ConeGeometry(.33, .95, 4), white, .96, -.04, 0)
  nose.rotation.set(0, Math.PI / 4, -Math.PI / 2)
  nose.scale.set(1, 1, .8)
  const stripe = box(1.52, .08, .52, blue, -.1, -.12, 0)
  const windows = box(1.22, .13, .53, m('#10213f', .3), -.1, .09, 0)
  const train = group(body, nose, stripe, windows)
  const torii = group(
    box(.09, 1.25, .09, red, -.72, .14, -.42), box(.09, 1.25, .09, red, .62, .14, -.42),
    box(1.75, .1, .12, red, -.05, .8, -.42), box(1.5, .07, .1, red, -.05, .62, -.42))
  const g = group(torii, train)
  g.userData.tick = (t) => { train.position.y = -.24 + Math.sin(t * 9) * .012 }
  return g
}

function smallfigures() {
  const white = m('#f3f4ee', .45), ink = m('#161a20'), cap = m('#e8be3d', .25)
  const limb = (a, b) => rod(a, b, .08, white)
  const head = ball(.34, white, 0, .62, 0, 2)
  const dome = mesh(new T.SphereGeometry(.36, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2), cap, 0, .68, 0)
  const bill = box(.42, .05, .3, cap, .26, .69, .08)
  bill.rotation.y = -.3
  const armL = limb([0, .1, 0], [-.42, -.34, 0]), armR = limb([0, .1, 0], [.42, -.34, 0])
  const g = group(head, dome, bill, ball(.04, ink, .14, .58, .31, 0), ball(.04, ink, -.08, .58, .33, 0),
    limb([0, .3, 0], [0, -.42, 0]), armL, armR, limb([0, -.42, 0], [-.3, -1, 0]), limb([0, -.42, 0], [.3, -1, 0]))
  g.userData.tick = (t) => { armL.rotation.z = Math.sin(t * 3) * .1; armR.rotation.z = -Math.sin(t * 3) * .1 }
  return g
}

function kin() {
  const pts = [[0, -.72], [.34, -.66], [.56, -.38], [.54, -.04], [.34, .3], [.12, .66], [0, 1]].map(([x, y]) => new T.Vector2(x, y))
  const flame = mesh(new T.LatheGeometry(pts, 8), m('#ffb43c', .6))
  const inner = mesh(new T.LatheGeometry(pts, 6), m('#fff0b8', .9), 0, -.3, .18)
  inner.scale.setScalar(.45)
  const eye = m('#14161d')
  const g = group(flame, inner, ball(.1, eye, -.2, -.1, .5, 0), ball(.1, eye, .2, -.1, .5, 0))
  g.userData.tick = (t) => { const s = 1 + Math.sin(t * 4) * .04; flame.scale.set(1 / s, s, 1 / s); g.position.y = Math.sin(t * 1.6) * .05 }
  return g
}

function ronin() {
  const line = m('#c8bda6'), node = m('#c8bda6', .15), root = m('#e0805a', .5)
  const pts = [[-.78, -.2, 0], [0, .46, .28], [.04, -.56, -.3], [.8, .78, 0], [.86, .08, .3], [.74, -.84, .1]]
  const g = group(ball(.25, root, ...pts[0]))
  for (const [a, b] of [[0, 1], [0, 2], [1, 3], [1, 4], [2, 5]]) g.add(rod(pts[a], pts[b], .03, line))
  for (const p of pts.slice(1)) g.add(ball(.14, node, ...p, 0))
  return g
}

function deepwater() {
  const teal = m('#3fd4c7', .2), belly = m('#d7fff8'), dark = m('#0c5560')
  const body = mesh(new T.ConeGeometry(.42, 1.7, 7), teal, .1, 0, 0)
  body.rotation.z = Math.PI / 2
  const under = mesh(new T.ConeGeometry(.3, 1.3, 6), belly, -.02, -.13, 0)
  under.rotation.z = Math.PI / 2
  const fin = mesh(new T.ConeGeometry(.24, .56, 3), dark, .3, .44, 0)
  fin.rotation.z = -.3
  fin.scale.z = .25
  const tail = mesh(new T.ConeGeometry(.42, .55, 3), dark, 1.1, .04, 0)
  tail.rotation.z = Math.PI / 2
  tail.scale.z = .25
  const g = group(body, under, fin, tail, ball(.06, m('#05121a'), -.34, .08, .25, 0))
  g.userData.tick = (t) => { tail.rotation.y = Math.sin(t * 7) * .55 }
  return g
}

function samplespace() {
  const side = 1.1, pip = m('#0d1211'), die = box(side, side, side, m('#8dffb0', .18))
  const dot = (x, y, z) => die.add(ball(.1, pip, x, y, z, 0))
  const f = side / 2
  for (const [x, y] of [[0, 0], [-.27, -.27], [.27, .27], [-.27, .27], [.27, -.27]]) dot(x, y, f)
  for (const [y, z] of [[-.27, -.27], [.27, .27]]) dot(f, y, z)
  for (const [x, z] of [[-.27, -.27], [.27, .27], [0, 0]]) dot(x, f, z)
  const g = group(die, cyl(.34, .34, .08, m('#ff5a1f', .4), .86, .78, 0, 10))
  g.children[1].rotation.x = 1.1
  die.rotation.set(.42, .5, 0)
  g.userData.tick = (t) => { g.children[1].rotation.z = t * 3 }
  g.userData.turns = true
  return g
}

function chapterstash() {
  // an open book with a red ribbon bookmark that dips into it
  const page = m('#f2efe6'), cover = m('#2a2f3a')
  const left = group(box(.78, .06, 1.1, cover, -.4, -.04, 0), box(.72, .1, 1.02, page, -.38, .04, 0))
  const right = group(box(.78, .06, 1.1, cover, .4, -.04, 0), box(.72, .1, 1.02, page, .38, .04, 0))
  left.rotation.z = .16; right.rotation.z = -.16
  const ribbon = group(box(.22, .9, .03, m('#e53935', .5), 0, .45, 0))
  ribbon.position.set(.18, .06, .2)
  const g = group(left, right, ribbon)
  g.rotation.set(.55, -.35, 0)
  g.userData.tick = (t) => { ribbon.rotation.x = -.25 + Math.sin(t * 2) * .2 }
  return g
}

function summon() {
  const gold = m('#ff9a3c', .85), ring = mesh(new T.TorusGeometry(.92, .055, 5, 24), gold)
  const inner = mesh(new T.TorusGeometry(.7, .02, 4, 24), gold)
  const g = group(ring, inner)
  for (let i = 0; i < 5; i++) {
    const p = (k) => { const a = Math.PI / 2 + k * Math.PI * 2 * 2 / 5; return [Math.cos(a) * .72, Math.sin(a) * .72, 0] }
    g.add(rod(p(i), p(i + 1), .024, gold))
  }
  g.add(ball(.13, m('#fff0d0', 1), 0, 0, 0))
  g.rotation.x = -.5
  return g
}

function yttinker() {
  const red = m('#ff5a5a', .3)
  const arrow = group(box(.34, .62, .2, red, 0, .28, 0), mesh(new T.ConeGeometry(.56, .52, 4), red, 0, -.28, 0))
  arrow.children[1].rotation.set(Math.PI, Math.PI / 4, 0)
  arrow.children[1].scale.z = .5
  const tray = group(box(1.5, .14, .46, m('#e8ecf3'), 0, -.82, 0), box(.14, .32, .46, m('#e8ecf3'), -.72, -.68, 0), box(.14, .32, .46, m('#e8ecf3'), .72, -.68, 0))
  const g = group(arrow, tray)
  g.userData.tick = (t) => { arrow.position.y = .18 + Math.abs(Math.sin(t * 2.2)) * -.16 }
  return g
}

function oldsaves() {
  const wood = m('#8a5a30'), band = m('#d9b24a', .35), lid = mesh(new T.CylinderGeometry(.56, .56, 1.5, 7, 1, false, 0, Math.PI), wood, 0, .24, 0)
  lid.rotation.z = Math.PI / 2
  const g = group(box(1.5, .72, 1.1, wood, 0, -.3, 0), box(.16, .76, 1.14, band, -.46, -.3, 0), box(.16, .76, 1.14, band, .46, -.3, 0), box(.22, .26, .1, band, 0, .02, .58), lid)
  return g
}

function player() {
  const gold = m('#b08d4f', .1), steel = m('#c9ced6')
  const rim = cyl(.72, .72, .16, gold, 0, -.2, 0, 14), lens = cyl(.62, .62, .18, m('#2a5fc4'), 0, -.2, 0, 14)
  const peak = mesh(new T.ConeGeometry(.42, .6, 5), m('#4a5a8c'), -.1, -.14, .1)
  const snow = mesh(new T.ConeGeometry(.15, .22, 5), m('#f4f7fc', .2), -.1, .05, .1)
  const field = box(1.04, .16, .1, m('#7fa83c'), 0, -.66, .1), sea = box(1.2, .14, .1, m('#1f6fb8', .2), 0, -.5, .1)
  const disc = group(rim, lens)
  disc.rotation.x = Math.PI / 2
  disc.position.y = -.2
  disc.children.forEach((o) => { o.position.y = 0 })
  const g = group(disc, peak, snow, sea, field)
  for (let i = 0; i < 4; i++) { const l = mesh(new T.TorusGeometry(.09, .025, 4, 8), steel, 0, .6 + i * .15, 0); l.scale.y = 1.2; if (i % 2) l.rotation.y = Math.PI / 2; g.add(l) }
  return g
}

function empty() {
  const geo = new T.EdgesGeometry(new T.BoxGeometry(1.2, 1.2, 1.2))
  const g = group(new T.LineSegments(geo, new T.LineBasicMaterial({ color: '#5a7fd0' })))
  g.children[0].rotation.set(.5, .4, 0)
  g.userData.turns = true
  return g
}

function bounty() {
  const phone = box(.9, 1.6, .12, m('#1b1e26'))
  const screen = box(.76, 1.36, .02, ps1(new T.MeshLambertMaterial({ color: '#ffd23c', flatShading: true, emissive: '#ffd23c', emissiveIntensity: .8 })), 0, 0, .07)
  const red = m('#ff3b30', .8), cross = group(mesh(new T.TorusGeometry(.26, .035, 4, 16), red), box(.62, .04, .02, red), box(.04, .62, .02, red))
  cross.position.set(0, .12, .1)
  const g = group(phone, screen, cross)
  g.userData.tick = (t) => { screen.material.emissiveIntensity = .6 + Math.abs(Math.sin(t * 3)) * .4; cross.rotation.z = t * .8 }
  return g
}

function fatake() {
  const body = cyl(.2, .2, 1.1, m('#e83a3a', .25), 0, 0, 0, 8)
  const tip = mesh(new T.ConeGeometry(.24, .38, 8), m('#f2f2f2'), 0, .74, 0)
  const stick = rod([0, -.5, 0], [0, -1.15, 0], .03, m('#c9a46a'))
  const fins = group(...[0, 1, 2].map((i) => { const f = box(.04, .32, .3, m('#ffb52e', .3), Math.cos(i * 2.1) * .2, -.45, Math.sin(i * 2.1) * .2); f.rotation.y = -i * 2.1; return f }))
  const spark = ball(.17, m('#fff0a0', 1), 0, -.66, 0)
  const g = group(body, tip, stick, fins, spark)
  g.rotation.z = -.5
  g.userData.tick = (t) => { spark.scale.setScalar(.7 + Math.abs(Math.sin(t * 23)) * .6); g.position.y = Math.sin(t * 2) * .06 }
  return g
}

function postcards() {
  const card = box(1.7, 1.14, .05, m('#fbf6ea'))
  const bands = ['#1f4fc4', '#5b8be8', '#ff8fa8', '#ffc46b'].map((c, i) => box(1.5, .2, .02, m(c, .35), 0, .34 - i * .2, .04))
  const sun = cyl(.18, .18, .02, m('#fff3b0', .9), .3, .12, .055, 10)
  sun.rotation.x = Math.PI / 2
  const g = group(card, ...bands, sun, box(1.5, .18, .02, m('#e8cf98', .2), 0, -.42, .04), box(.26, .3, .03, m('#e84a5f', .4), .62, .38, .06))
  g.rotation.z = .08
  return g
}

function vasa() {
  const sail = (x, h) => group(cyl(.03, .03, h, m('#5a3a20'), x, h / 2 - .1, 0, 5), box(.04, h * .55, .44, m('#f3ecd8'), x + .03, h * .5, 0))
  const ship = group(box(1.6, .42, .5, m('#8a4b22'), 0, -.32, 0), box(.36, .62, .52, m('#c8902e', .2), -.66, -.12, 0), box(1.62, .08, .52, m('#e2b23c', .35), 0, -.14, 0), sail(-.25, 1.1), sail(.3, 1.25), sail(.7, .8))
  const g = group(ship, box(2, .08, .9, m('#3f9be8', .4), 0, -.62, 0))
  // it heels and rights itself, the way it did for a few minutes in 1628
  g.userData.tick = (t) => { ship.rotation.x = Math.sin(t * .9) * .18; ship.position.y = Math.sin(t * 1.3) * .03 }
  return g
}

export const ICONS = { chapterstash, bounty, fatake, postcards, vasa, cardeck, ongaku, smallfigures, kin, ronin, deepwater, samplespace, summon, yttinker, oldsaves, player, empty }
