// Every slot opens a real save, every save has what the page assumes, every file it points at exists.
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'

const html = readFileSync('index.html', 'utf8')
const towers = JSON.parse(readFileSync('src/towers.json', 'utf8'))
const slots = [...html.matchAll(/class="slot" href="#(\w+)"/g)].map((m) => m[1])
const saves = [...html.matchAll(/<section class="save" id="(\w+)"/g)].map((m) => m[1])
assert.deepEqual(slots.toSorted(), saves.toSorted(), 'slots and saves differ')

const icons = readFileSync('src/icons.js', 'utf8').match(/export const ICONS = \{(.+)\}/)[1].split(',').map((s) => s.trim())
assert.deepEqual(icons.toSorted(), slots.toSorted(), 'every slot needs an icon')

for (const [, repo] of html.matchAll(/data-repo="([^"]+)"/g)) assert.ok(towers[repo], `no tower for ${repo}`)
for (const [, id] of html.matchAll(/id="t-(\w+)"/g)) assert.ok(saves.includes(id), id)
for (const [, src] of html.matchAll(/(?:src|poster|href)="((?:media\/|app|keychain|style)[^"]+)"/g)) assert.ok(existsSync(src), `missing ${src}`)
assert.ok(html.includes('og:image'))
assert.equal(new Set(saves).size, saves.length, 'duplicate save id')
console.log(`ok: ${saves.length} saves, ${Object.keys(towers).length} towers`)
