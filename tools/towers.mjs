// Bakes one tower per public repo: height is its commit count. Run when you want the towers to catch up.
import { writeFileSync } from 'node:fs'

const USER = 'mathblender17'
const LOCAL = { Companion: 26 } // not on GitHub yet, count from `git rev-list --count kin-v1`
const api = (p) => fetch(`https://api.github.com/${p}`, { headers: { 'User-Agent': USER } })

const repos = await (await api(`users/${USER}/repos?per_page=100`)).json()
if (!Array.isArray(repos)) throw new Error(JSON.stringify(repos))
const out = {}
for (const r of repos.filter((r) => !r.fork)) {
  const res = await api(`repos/${USER}/${r.name}/commits?per_page=1`)
  const last = res.headers.get('link')?.match(/[?&]page=(\d+)>; rel="last"/)?.[1]
  out[r.name] = { commits: last ? +last : (await res.json()).length || 1, pushed: r.pushed_at.slice(0, 10), kb: r.size }
}
for (const [name, commits] of Object.entries(LOCAL)) out[name] = { commits, pushed: '2026-11-01', kb: 0 }
writeFileSync(new URL('../src/towers.json', import.meta.url), JSON.stringify(out, null, 1))
console.log(Object.keys(out).length, 'towers')
