// Static build: src/ -> dist/. No framework. Run with `bun build.ts`.
// 1. refresh GitHub stats (never fails the build if a committed file exists)
// 2. copy src/public as is, hash-name css/js/images under /assets
// 3. render index.html, 404.html, index.md, robots, sitemap, _headers
// 4. render agent skills and compute sha256 digests for index.json
import { createHash } from 'node:crypto'
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { basename, extname, join } from 'node:path'
import * as C from './src/content.ts'

const ROOT = import.meta.dir
const SRC = join(ROOT, 'src')
const DIST = join(ROOT, 'dist')
const STATS_FILE = join(SRC, 'data', 'github-stats.json')
const PEOPLE_FILE = join(SRC, 'data', 'contributors.json')
const AVATAR_DIR = join(SRC, 'data', 'avatars')
const { SITE } = C

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const sha256 = (b: string | Uint8Array) => createHash('sha256').update(b).digest('hex')
const nyDate = (d = new Date()) =>
  new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York', year: 'numeric', month: '2-digit', day: '2-digit' }).format(d)
const longDate = (iso: string) =>
  new Intl.DateTimeFormat('en-US', { timeZone: 'UTC', year: 'numeric', month: 'long', day: 'numeric' }).format(new Date(iso + 'T12:00:00Z'))

/* ---------------------------------------------------------------- stats */
type Stats = { stars: number; forks: number; contributors: number; fetched: string }

async function fetchStats(): Promise<Stats> {
  const headers: Record<string, string> = { accept: 'application/vnd.github+json', 'user-agent': 'infomarchy.io-build' }
  if (process.env.GITHUB_TOKEN) headers.authorization = `Bearer ${process.env.GITHUB_TOKEN}`
  const api = `https://api.github.com/repos/${SITE.repoSlug}`
  const repo = await fetch(api, { headers, signal: AbortSignal.timeout(15000) })
  if (!repo.ok) throw new Error(`repo ${repo.status}`)
  const r = (await repo.json()) as { stargazers_count: number; forks_count: number }
  const con = await fetch(`${api}/contributors?per_page=1`, { headers, signal: AbortSignal.timeout(15000) })
  if (!con.ok) throw new Error(`contributors ${con.status}`)
  const link = con.headers.get('link') ?? ''
  const last = link.match(/<[^>]*[?&]page=(\d+)[^>]*>;\s*rel="last"/)
  const contributors = last ? Number(last[1]) : ((await con.json()) as unknown[]).length
  if (![r.stargazers_count, r.forks_count, contributors].every((n) => Number.isInteger(n) && n >= 0)) throw new Error('bad numbers')
  return { stars: r.stargazers_count, forks: r.forks_count, contributors, fetched: nyDate() }
}

async function loadStats(): Promise<Stats> {
  try {
    const s = await fetchStats()
    mkdirSync(join(SRC, 'data'), { recursive: true })
    writeFileSync(STATS_FILE, JSON.stringify(s, null, 2) + '\n')
    console.log('stats: fetched', s)
    return s
  } catch (e) {
    if (!existsSync(STATS_FILE)) throw new Error(`stats fetch failed (${e}) and no committed ${STATS_FILE}`)
    const s = JSON.parse(readFileSync(STATS_FILE, 'utf8')) as Stats
    console.warn(`stats: fetch failed (${e}); using committed numbers from ${s.fetched}`)
    return s
  }
}

/* --------------------------------------------------------- contributors */
type MergedPr = { number: number; title: string; url: string }
type Person = { login: string; name: string; url: string; avatar: string; merged: MergedPr[] }
type People = { fetched: string; people: Person[] }

const ghHeaders = () => {
  const h: Record<string, string> = { accept: 'application/vnd.github+json', 'user-agent': 'infomarchy.io-build' }
  const t = process.env.GITHUB_TOKEN || process.env.GH_TOKEN
  if (t) h.authorization = `Bearer ${t}`
  return h
}
async function ghPages<T>(url: string): Promise<T[]> {
  const out: T[] = []
  for (let page = 1; page <= 20; page++) {
    const res = await fetch(`${url}${url.includes('?') ? '&' : '?'}per_page=100&page=${page}`, { headers: ghHeaders(), signal: AbortSignal.timeout(20000) })
    if (!res.ok) throw new Error(`${url} ${res.status}`)
    const rows = (await res.json()) as T[]
    out.push(...rows)
    if (rows.length < 100) break
  }
  return out
}
const imgExt = (b: Uint8Array) => (b[0] === 0x89 && b[1] === 0x50 ? 'png' : b[0] === 0xff && b[1] === 0xd8 ? 'jpg' : b[0] === 0x52 && b[1] === 0x49 ? 'webp' : b[0] === 0x47 && b[1] === 0x49 ? 'gif' : '')

// Everyone with a merged pull request or a line in GitHub's contributor list,
// minus bots. Co-authored-by trailers in this repo name only AI tools, which are excluded.
async function fetchPeople(): Promise<People> {
  const api = `https://api.github.com/repos/${SITE.repoSlug}`
  const contributors = await ghPages<{ login: string; type: string }>(`${api}/contributors`)
  const pulls = await ghPages<{ number: number; title: string; html_url: string; merged_at: string | null; user: { login: string; type: string } | null }>(
    `${api}/pulls?state=closed&sort=created&direction=asc`,
  )
  const logins = new Map<string, string>() // lowercase -> canonical
  const keep = (u: { login: string; type: string } | null) => !!u && u.type === 'User' && !C.CONTRIBUTOR_EXCLUDE.test(u.login)
  for (const u of contributors) if (keep(u)) logins.set(u.login.toLowerCase(), u.login)
  const merged = new Map<string, MergedPr[]>()
  for (const pr of pulls) {
    if (!pr.merged_at || !keep(pr.user)) continue
    const l = pr.user!.login
    logins.set(l.toLowerCase(), l)
    const list = merged.get(l.toLowerCase()) ?? []
    list.push({ number: pr.number, title: pr.title.replace(/\s*[\u2013\u2014]\s*/g, ', '), url: pr.html_url })
    merged.set(l.toLowerCase(), list)
  }
  if (!logins.size) throw new Error('no contributors found')
  mkdirSync(AVATAR_DIR, { recursive: true })
  const people: Person[] = []
  for (const [low, login] of logins) {
    const ur = await fetch(`https://api.github.com/users/${login}`, { headers: ghHeaders(), signal: AbortSignal.timeout(20000) })
    if (!ur.ok) throw new Error(`user ${login} ${ur.status}`)
    const u = (await ur.json()) as { login: string; name: string | null; html_url: string; avatar_url: string; type: string }
    if (u.type !== 'User') continue
    const av = await fetch(`${u.avatar_url}${u.avatar_url.includes('?') ? '&' : '?'}s=96`, { signal: AbortSignal.timeout(20000) })
    if (!av.ok) throw new Error(`avatar ${login} ${av.status}`)
    const bytes = new Uint8Array(await av.arrayBuffer())
    const ext = imgExt(bytes)
    if (!ext || bytes.length > 60000) throw new Error(`avatar ${login} unusable`)
    for (const f of existsSync(AVATAR_DIR) ? readdirSync(AVATAR_DIR) : []) if (f.startsWith(u.login + '.')) rmSync(join(AVATAR_DIR, f))
    writeFileSync(join(AVATAR_DIR, `${u.login}.${ext}`), bytes)
    people.push({
      login: u.login,
      name: (u.name ?? '').trim(),
      url: u.html_url,
      avatar: `${u.login}.${ext}`,
      merged: (merged.get(low) ?? []).sort((a, b) => a.number - b.number),
    })
  }
  const maintainer = SITE.repoSlug.split('/')[0].toLowerCase()
  people.sort((a, b) => (a.login.toLowerCase() === maintainer ? -1 : b.login.toLowerCase() === maintainer ? 1 : b.merged.length - a.merged.length || a.login.localeCompare(b.login)))
  return { fetched: nyDate(), people }
}

async function loadPeople(): Promise<People> {
  const committed = (): People => JSON.parse(readFileSync(PEOPLE_FILE, 'utf8')) as People
  try {
    const p = await fetchPeople()
    const old = existsSync(PEOPLE_FILE) ? committed() : null
    if (old && p.people.length < old.people.length) throw new Error(`only ${p.people.length} found, ${old.people.length} committed`)
    writeFileSync(PEOPLE_FILE, JSON.stringify(p, null, 2) + '\n')
    console.log('contributors: fetched', p.people.length)
    return p
  } catch (e) {
    if (!existsSync(PEOPLE_FILE)) throw new Error(`contributors fetch failed (${e}) and no committed ${PEOPLE_FILE}`)
    const p = committed()
    console.warn(`contributors: fetch failed (${e}); using committed list from ${p.fetched}`)
    return p
  }
}

type Card = { login: string; name: string; handle: string; url: string; avatar: string; role: string; text: string; prs: MergedPr[]; mergedCount: number }
function peopleCards(p: People): Card[] {
  return p.people.map((x) => {
    const w = C.CONTRIBUTOR_WRITEUPS[x.login]
    const byNum = new Map(x.merged.map((m) => [m.number, m]))
    let prs = (w?.featured ?? []).map((n) => byNum.get(n)).filter((m): m is MergedPr => !!m)
    if (!prs.length && !w) prs = x.merged.slice(-2).reverse()
    const text = w?.text ?? (x.merged.length ? `Merged pull requests: ${x.merged.slice(-2).map((m) => m.title).join('; ')}.` : 'Contributed to the repository.')
    return {
      login: x.login,
      name: w?.name ?? (x.name || x.login),
      handle: x.login,
      url: x.url,
      avatar: x.avatar,
      role: w?.role ?? (x.merged.length ? `${x.merged.length} merged pull request${x.merged.length === 1 ? '' : 's'}` : 'Contributor'),
      text,
      prs,
      mergedCount: x.merged.length,
    }
  })
}

/* ------------------------------------------------- README install check */
async function checkReadme() {
  try {
    const res = await fetch(SITE.readmeRaw, { signal: AbortSignal.timeout(15000) })
    if (!res.ok) throw new Error(String(res.status))
    const md = await res.text()
    const block = md.match(/## Install\s+```bash\n([\s\S]*?)\n```/)?.[1]
    if (!block) return console.warn('readme check: install block not found')
    if (block.trim() !== C.INSTALL.trim()) {
      console.warn('readme check: INSTALL DIFFERS from the live README. Update src/content.ts.\n--- README ---\n' + block + '\n--- site ---\n' + C.INSTALL)
    } else console.log('readme check: install block matches the README')
  } catch (e) {
    console.warn(`readme check skipped (${e})`)
  }
}

/* --------------------------------------------------------------- assets */
const assetMap = new Map<string, string>() // "assets/site.css" -> "/assets/site.<hash>.css"
function emitAsset(name: string, bytes: Uint8Array) {
  const ext = extname(name)
  const hashed = `${basename(name, ext)}.${sha256(bytes).slice(0, 10)}${ext}`
  writeFileSync(join(DIST, 'assets', hashed), bytes)
  assetMap.set(name, `/assets/${hashed}`)
}
const A = (name: string) => assetMap.get(name) ?? (() => { throw new Error('missing asset ' + name) })()

/* ----------------------------------------------------------------- html */
function head(o: { title: string; desc: string; path: string; index: boolean }) {
  const url = SITE.origin + o.path
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(o.title)}</title>
<meta name="description" content="${esc(o.desc)}">
<meta name="theme-color" content="#0c0b0a">
<meta name="color-scheme" content="dark">
${o.index ? '' : '<meta name="robots" content="noindex">\n'}<link rel="canonical" href="${url}">
<meta property="og:site_name" content="Infomarchy">
<meta property="og:title" content="${esc(o.title)}">
<meta property="og:description" content="${esc(o.desc)}">
<meta property="og:type" content="website">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${SITE.origin}/og.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="nixfred logo">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(o.title)}">
<meta name="twitter:description" content="${esc(o.desc)}">
<meta name="twitter:image" content="${SITE.origin}/og.png">
<link rel="icon" href="/favicon.ico" sizes="any">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="icon" href="/favicon-32.png" type="image/png" sizes="32x32">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
${o.index ? `<link rel="alternate" type="text/markdown" href="/index.md">\n` : ''}<link rel="preload" href="/fonts/bricolage-grotesque-latin.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="/fonts/schibsted-grotesk-latin.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${A('site.css')}">
<script src="${A('site.js')}" defer></script>
${o.index ? jsonLd() : ''}</head>
`
}

function jsonLd() {
  const data = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'SoftwareApplication',
        name: 'Infomarchy',
        url: SITE.origin + '/',
        description: C.SUB,
        applicationCategory: 'DeveloperApplication',
        operatingSystem: 'Omarchy (Arch linux)',
        license: 'https://opensource.org/licenses/MIT',
        codeRepository: SITE.repo,
        isAccessibleForFree: true,
        author: [{ '@type': 'Person', name: 'Fred Nix', url: SITE.home }],
        award: `${C.WIN.place} place, Omarchy Plugin Contest #2 (${C.WIN.announced})`,
      },
      { '@type': 'WebSite', name: 'Infomarchy', url: SITE.origin + '/', publisher: { '@type': 'Person', name: 'Fred Nix', url: SITE.home } },
    ],
  }
  return `<script type="application/ld+json">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>\n`
}

const header = `<a class="skip" href="#main">Skip to content</a>
<header class="top">
<div class="wrap top-in">
<a class="logo" href="${SITE.home}" aria-label="nixfred, home"><img src="/nixfred-logo.svg" width="114" height="44" alt=""></a>
<nav class="nav" aria-label="Primary">
<a href="/#install">Install</a>
<a href="/#win">Results</a>
<a class="nav-more" href="/#features">Features</a>
<a class="nav-more" href="/#contributors">Credits</a>
<a href="${SITE.repo}">GitHub</a>
</nav>
</div>
</header>
`

const footer = `<footer class="foot">
<div class="wrap foot-in">
<p class="foot-name">Infomarchy</p>
<p>An Omarchy plugin by Fred Nix and Larry. Open source under the MIT license. <a href="${SITE.repo}">Source on GitHub</a>.</p>
<p>Fred Nix, Atlanta, GA${SITE.email ? ` · <a href="mailto:${SITE.email}">${SITE.email}</a>` : ''} · <a href="${SITE.home}">nixfred.com</a></p>
</div>
</footer>
`

const marks = `<span class="reg reg-tl" aria-hidden="true"></span><span class="reg reg-tr" aria-hidden="true"></span><span class="reg reg-bl" aria-hidden="true"></span><span class="reg reg-br" aria-hidden="true"></span>`

function installHtml() {
  return C.INSTALL_LINES.map((l, n) => {
    const i = l.indexOf('#')
    const nl = n < C.INSTALL_LINES.length - 1 ? '\n' : ''
    return `<span class="ln">${i < 0 ? esc(l) : `${esc(l.slice(0, i))}<span class="cm">${esc(l.slice(i))}</span>`}${nl}</span>`
  }).join('')
}

function lineupHtml() {
  let n = 0
  return C.LINEUP.map(
    (row, r) =>
      `<li class="bill-row bill-${r + 1}">${row
        .map((name) => `<span class="act"><i class="dot d${(n++ % 6) + 1}" aria-hidden="true"></i>${esc(name)}</span>`)
        .join('')}</li>`,
  ).join('\n')
}

function indexHtml(s: Stats, people: People) {
  const date = longDate(s.fetched)
  const nf = new Intl.NumberFormat('en-US')
  const program = C.FEATURES.map(
    (f) => `<li class="act-row">
<h3>${esc(f.title)}</h3>
<p class="long">${esc(f.body)}</p>
<p class="short">${esc(f.short)}</p>
</li>`,
  ).join('\n')
  const cs = peopleCards(people)
  const lead = cs[0]
  const rest = cs.slice(1)
  const personHtml = (c: Card, cls = 'person') => `<li class="${cls}">
<a class="p-head" href="${esc(c.url)}"><img class="av" src="${A('av-' + c.avatar)}" width="44" height="44" loading="lazy" decoding="async" alt=""><span class="p-id"><span class="p-name">${esc(c.name)}</span><span class="p-handle">@${esc(c.handle)} · ${esc(c.role)}</span></span></a>
<p class="p-what">${esc(c.text)}</p>${c.prs.length ? `\n<p class="p-prs">${c.prs.map((m) => `<a href="${esc(m.url)}" title="${esc(m.title)}">PR #${m.number}</a>`).join(' ')}</p>` : ''}
</li>`
  const quotesHtml = C.QUOTES.map(
    (q) => `<li><figure class="quote">
<blockquote><p>${esc(q.text)}</p></blockquote>
<figcaption><a href="${esc(q.url)}">${esc(q.who)}<span> @${esc(q.handle)} on X</span></a></figcaption>
</figure></li>`,
  ).join('\n')
  return (
    head({ title: SITE.title, desc: SITE.description, path: '/', index: true }) +
    `<body>
${header}<main id="main">
<section class="poster" aria-labelledby="title">
<div class="wrap poster-frame">
${marks}
<div class="poster-top">
<div class="title-block">
<h1 id="title" class="poster-title">Infomarchy</h1>
<p class="poster-tag">${esc(C.TAGLINE)}</p>
</div>
<div class="bill-wrap">
<p class="bill-head">Live on your wallpaper</p>
<ul class="bill" aria-label="Agents Infomarchy detects">
${lineupHtml()}
</ul>
<p class="bill-note">${esc(C.LINEUP_NOTE)}</p>
</div>
</div>
<a class="snipe" href="#win"><span>${esc(C.WIN.snipe)}</span></a>
<div class="admit" id="install">
<div class="admit-copy">
<h2 class="admit-h">Install in three commands</h2>
<p class="admit-note">Copied from the project README. Needs Omarchy Quattro and bun. <a href="#requirements">Full requirements</a></p>
<p class="admit-links"><a class="btn" href="${SITE.repo}">Source on GitHub</a><span class="admit-stat">${nf.format(s.stars)} stars · MIT</span></p>
</div>
<div class="code">
<div class="code-bar"><span>Terminal</span><button class="copy" id="copy-install" type="button" aria-label="Copy the install commands">Copy</button></div>
<pre><code id="install-code">${installHtml()}</code></pre>
</div>
</div>
</div>
</section>

<section class="win" id="win" aria-labelledby="win-h">
<div class="wrap win-in">
<h2 id="win-h" class="win-h">${esc(C.WIN.headline)}</h2>
<p class="win-results">${esc(C.WIN.results)}</p>
<div class="win-side">
<p>${esc(C.WIN.body)}</p>
<p class="win-links"><a class="btn" href="${esc(C.WIN.announcementUrl)}">${esc(C.WIN.announcementLabel)}</a><a class="btn btn-line" href="${esc(C.WIN.resultsUrl)}">${esc(C.WIN.resultsLabel)}</a></p>
</div>
</div>
</section>

<section class="sec" id="demo" aria-labelledby="demo-h">
<div class="wrap">
<div class="sec-head"><h2 id="demo-h">What it looks like</h2><p>The real plugin on an empty Omarchy desktop, rendered with its built-in demo mode.</p></div>
<figure class="shot">
<img src="${A('preview-1600.webp')}" srcset="${A('preview-800.webp')} 800w, ${A('preview-1600.webp')} 1600w" sizes="(max-width: 1240px) 100vw, 1200px" width="1600" height="900" loading="lazy" decoding="async" alt="${esc(C.DEMO_ALT)}">
<figcaption><strong>Demo data.</strong> ${esc(C.DEMO_CAPTION.replace(/^Demo data\. /, ''))}</figcaption>
</figure>
</div>
</section>

<section class="sec" id="features" aria-labelledby="features-h">
<div class="wrap">
<div class="sec-head"><h2 id="features-h">What is on the desk</h2><p>Nine things it does, from the cards on the wallpaper to the desk in your browser. All of it is drawn in your current Omarchy theme.</p></div>
<ul class="program">
${program}
</ul>
</div>
</section>

<section class="sec" id="requirements" aria-labelledby="req-h">
<div class="wrap req-in">
<div class="sec-head"><h2 id="req-h">Before you install</h2><p>${esc(C.COMPAT)}</p></div>
<div class="req-cols">
<ul class="reqs" id="install-reqs">
${C.REQUIREMENTS.map((r) => `<li>${esc(r)}</li>`).join('\n')}
</ul>
<div class="req-notes">
<p>${esc(C.REQUIREMENTS_OPTIONAL)}</p>
<p>${esc(C.INSTALL_NOTE)}</p>
<p><a href="${C.SHORTCUTS_URL}">Set up the SUPER + I shortcut</a></p>
</div>
</div>
</div>
</section>

<section class="sec" id="proof" aria-labelledby="proof-h">
<div class="wrap">
<div class="sec-head"><h2 id="proof-h">What people say</h2><p>Public posts on X, quoted word for word. A few are excerpts of a longer post.</p></div>
<ul class="quotes">
${quotesHtml}
</ul>
</div>
</section>

<section class="sec" id="contributors" aria-labelledby="credits-h">
<div class="wrap">
<div class="sec-head"><h2 id="credits-h">Credits</h2><p>${cs.length} people have contributed to Infomarchy. ${nf.format(s.stars)} stars and ${nf.format(s.forks)} forks on GitHub. Here is what each person added, from their merged pull requests.</p></div>
<ul class="people">
${personHtml(lead, 'person person-lead')}
${rest.map((c) => personHtml(c)).join('\n')}
</ul>
<p class="note">Stars and forks from GitHub, ${date}. Contributor list and pull requests from GitHub, ${longDate(people.fetched)}. Bots are not listed.</p>
</div>
</section>
</main>
${footer}<noscript><!-- Everything on this page is plain HTML. JavaScript only adds the Copy button. --></noscript>
</body>
</html>
`
  )
}

function notFoundHtml() {
  return (
    head({ title: 'Page not found | Infomarchy', desc: 'That page does not exist.', path: '/404.html', index: false }) +
    `<body>
${header}<main id="main">
<section class="poster poster-nf">
<div class="wrap poster-frame">
${marks}
<h1 class="poster-title nf-title">404: not on the bill</h1>
<p class="poster-tag">That page does not exist.</p>
<p class="admit-links"><a class="btn" href="/">Infomarchy home</a><a class="btn btn-line" href="${SITE.home}">nixfred.com</a></p>
</div>
</section>
</main>
${footer}</body>
</html>
`
  )
}

/* ------------------------------------------------------------- markdown */
function indexMd(s: Stats, people: People) {
  const cs = peopleCards(people)
  return `# Infomarchy

${C.TAGLINE}

${C.SUB}

- Source: ${SITE.repo}
- Site: ${SITE.origin}/
- Back to nixfred.com: ${SITE.home}

## ${C.WIN.headline}

${C.WIN.body}

- ${C.WIN.announcementLabel}: ${C.WIN.announcementUrl}
- ${C.WIN.resultsLabel}: ${C.WIN.resultsUrl}

## Install

Three commands, copied from the project README.

\`\`\`bash
${C.INSTALL}
\`\`\`

Requirements:

${C.REQUIREMENTS.map((r) => `- ${r}`).join('\n')}

${C.REQUIREMENTS_OPTIONAL}

${C.INSTALL_NOTE}

${C.COMPAT}

## What it looks like

![${C.DEMO_ALT}](${SITE.origin}${A('preview-1600.webp')})

${C.DEMO_CAPTION}

## Features

${C.FEATURES.map((f) => `### ${f.title}\n\n${f.body}`).join('\n\n')}

## On GitHub

${s.stars} stars, ${s.forks} forks, ${cs.length} contributors. MIT license.

Star counts and the contributor count are from GitHub, ${longDate(s.fetched)}.

## Contributors

${cs.length} people have contributed to Infomarchy. Here is what each of them added, from their merged pull requests.

${cs.map((c) => `### ${c.name} (@${c.handle})\n\n${c.role}. ${c.text}\n\nGitHub: ${c.url}${c.prs.length ? '\n\nPull requests: ' + c.prs.map((m) => `${m.url}`).join(' ') : ''}`).join('\n\n')}

Contributor list and pull requests from GitHub, ${longDate(people.fetched)}. Bots are not listed.

## In the wild

Public posts on X from people who use it, quoted word for word. A few are excerpts of a longer post.

${C.QUOTES.map((q) => `> ${q.text}\n\n${q.who} (@${q.handle}) on X, about ${q.about}: ${q.url}`).join('\n\n')}

## Part of nixfred.com

Infomarchy is one of Fred Nix's projects. See the rest at ${SITE.home}

---

nixfred.com: ${SITE.home}
Fred Nix, Atlanta, GA${SITE.email ? `, ${SITE.email}` : ''}
`
}

/* ------------------------------------------------------------- llms.txt */
function llmsTxt() {
  return `# Infomarchy

> ${C.SUB} ${C.WIN.headline}: ${C.WIN.results}

Infomarchy is by Fred Nix and Larry. It is an Omarchy plugin; Omarchy itself is a separate project. Plugin facts come from the public README at ${SITE.repo}.

## Docs

- [Full page as markdown](${SITE.origin}/index.md): install, requirements, features, contest result, contributors and quotes
- [Install skill for agents](${SITE.origin}/.well-known/agent-skills/install-infomarchy/SKILL.md): requirements and the three install commands
- [Source and README](${SITE.repo}): the plugin itself, MIT licensed

## Contest

- [${C.WIN.announcementLabel}](${C.WIN.announcementUrl}): @omarchy, ${C.WIN.announced}
- [${C.WIN.resultsLabel}](${C.WIN.resultsUrl})

## Optional

- [nixfred.com](${SITE.home}): Fred Nix's other projects
`
}

/* --------------------------------------------------------------- skills */
function renderSkills() {
  const dir = join(SRC, 'skills')
  const vars: Record<string, string> = {
    REPO: SITE.repo,
    ORIGIN: SITE.origin,
    INSTALL: C.INSTALL,
    INSTALL_NOTE: C.INSTALL_NOTE,
    REQUIREMENTS: C.REQUIREMENTS.map((r) => `- ${r}`).join('\n'),
    REQUIREMENTS_OPTIONAL: C.REQUIREMENTS_OPTIONAL,
    SHORTCUTS_URL: C.SHORTCUTS_URL,
  }
  const skills: { name: string; type: 'skill-md'; description: string; url: string; digest: string }[] = []
  for (const name of readdirSync(dir).sort()) {
    if (!statSync(join(dir, name)).isDirectory()) continue
    const raw = readFileSync(join(dir, name, 'SKILL.md'), 'utf8')
    const out = raw.replace(/\{\{(\w+)\}\}/g, (_, k) => {
      if (!(k in vars)) throw new Error(`unknown placeholder ${k} in ${name}/SKILL.md`)
      return vars[k]
    })
    const fm = out.match(/^---\nname: (.+)\ndescription: (.+)\n---\n/)
    if (!fm || fm[1] !== name) throw new Error(`bad frontmatter in ${name}/SKILL.md`)
    const target = join(DIST, '.well-known', 'agent-skills', name)
    mkdirSync(target, { recursive: true })
    writeFileSync(join(target, 'SKILL.md'), out)
    skills.push({
      name,
      type: 'skill-md',
      description: fm[2],
      url: `${SITE.origin}/.well-known/agent-skills/${name}/SKILL.md`,
      digest: `sha256:${sha256(out)}`,
    })
  }
  if (!skills.length) throw new Error('no skills found')
  const index = { $schema: 'https://schemas.agentskills.io/discovery/0.2.0/schema.json', skills }
  writeFileSync(join(DIST, '.well-known', 'agent-skills', 'index.json'), JSON.stringify(index, null, 2) + '\n')
  // every folder in dist/.well-known/agent-skills must be listed
  const listed = new Set(skills.map((x) => x.name))
  for (const d of readdirSync(join(DIST, '.well-known', 'agent-skills'))) {
    if (statSync(join(DIST, '.well-known', 'agent-skills', d)).isDirectory() && !listed.has(d)) throw new Error(`unlisted skill ${d}`)
  }
}

/* ----------------------------------------------------------------- main */
const statsOnly = process.argv.includes('--stats-only')
const stats = await loadStats()
const people = await loadPeople()
if (statsOnly) process.exit(0)
await checkReadme()

rmSync(DIST, { recursive: true, force: true })
mkdirSync(join(DIST, 'assets'), { recursive: true })
const PUB_ASSETS = join(SRC, 'public', 'assets')
cpSync(join(SRC, 'public'), DIST, { recursive: true, filter: (p) => p !== PUB_ASSETS })
mkdirSync(join(DIST, 'assets'), { recursive: true })

for (const f of ['site.css', 'site.js']) emitAsset(f, readFileSync(join(SRC, f)))
for (const f of readdirSync(PUB_ASSETS)) emitAsset(f, readFileSync(join(PUB_ASSETS, f)))
for (const x of people.people) emitAsset('av-' + x.avatar, readFileSync(join(AVATAR_DIR, x.avatar)))

writeFileSync(join(DIST, 'index.html'), indexHtml(stats, people))
writeFileSync(join(DIST, '404.html'), notFoundHtml())
writeFileSync(join(DIST, 'index.md'), indexMd(stats, people))
writeFileSync(join(DIST, 'llms.txt'), llmsTxt())
writeFileSync(
  join(DIST, 'robots.txt'),
  `User-agent: *\nContent-Signal: ai-train=no, search=yes, ai-input=yes\nAllow: /\n\nSitemap: ${SITE.origin}/sitemap.xml\n`,
)
writeFileSync(
  join(DIST, 'sitemap.xml'),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <url>\n    <loc>${SITE.origin}/</loc>\n    <lastmod>${stats.fetched}</lastmod>\n  </url>\n</urlset>\n`,
)
writeFileSync(
  join(DIST, '_headers'),
  `/*
  X-Content-Type-Options: nosniff
  X-Frame-Options: DENY
  Referrer-Policy: strict-origin-when-cross-origin
  Permissions-Policy: camera=(), microphone=(), geolocation=()
  Content-Security-Policy: default-src 'self'; img-src 'self' data:; style-src 'self'; script-src 'self' https://static.cloudflareinsights.com; font-src 'self'; connect-src 'self' https://cloudflareinsights.com; base-uri 'self'; form-action 'none'; frame-ancestors 'none'

/assets/*
  Cache-Control: public, max-age=31536000, immutable

/fonts/*
  Cache-Control: public, max-age=31536000, immutable

/
  Link: </.well-known/agent-skills/index.json>; rel="describedby"; type="application/json"
  Link: </.well-known/agent-skills/install-infomarchy/SKILL.md>; rel="service-doc"; type="text/markdown"
  Link: </index.md>; rel="alternate"; type="text/markdown"
  Link: </llms.txt>; rel="describedby"; type="text/plain"

/.well-known/*
  Access-Control-Allow-Origin: *

/.well-known/agent-skills/index.json
  Content-Type: application/json; charset=utf-8

/.well-known/agent-skills/*/SKILL.md
  Content-Type: text/markdown; charset=utf-8

/index.md
  Content-Type: text/markdown; charset=utf-8

/llms.txt
  Content-Type: text/plain; charset=utf-8
`,
)
renderSkills()
console.log('built dist/ ·', stats.stars, 'stars,', stats.forks, 'forks,', people.people.length, 'contributors, fetched', stats.fetched)
