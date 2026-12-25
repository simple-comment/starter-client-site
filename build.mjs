import { cp, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { marked } from 'marked'
import { comments } from './comments.mjs'

const read = file => readFile(file, 'utf8')
const site = JSON.parse(await read('site.json'))
// A subdirectory keeps the service dashboard at / on a shared origin.
const prefix = process.env.SITE_PATH ?? ''
if (prefix && !/^\/[a-z0-9-]+$/.test(prefix)) throw Error('Use a path like /village for SITE_PATH.')
const photos = JSON.parse(await read('content/photos.json'))
const template = await read('template.html')
const settings = {
  service: process.env.COMMENT_SERVICE ?? site.comments.service,
  noticeboard: process.env.NOTICEBOARD_ID ?? site.comments.noticeboard
}
if (settings.service) {
  const url = new URL(settings.service)
  const local = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname)
  if (settings.service !== url.origin || !(url.protocol === 'https:' || (local && url.protocol === 'http:')))
    throw Error('Use an HTTPS comment service origin without a path or trailing slash.')
}
if (settings.noticeboard && !/^[a-z0-9-]+$/.test(settings.noticeboard))
  throw Error('Copy the noticeboard ID from Use on website, including any suffix.')

const escape = text => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;')
  .replaceAll('>', '&gt;').replaceAll('"', '&quot;')
const pages = new Map()

// Trusted Markdown by the site author. Keep the title independent of the filename.
for (const file of await readdir('content', { recursive: true })) {
  if (!file.endsWith('.md')) continue
  const slug = file.slice(0, -3).replaceAll('\\', '/')
  if (!/^[a-z0-9-]+(\/[a-z0-9-]+)*$/.test(slug) || slug === 'blog')
    throw Error(`Use lowercase names with hyphens. The journal index is generated. Check ${file}`)
  const path = slug === 'index' ? '/' : `/${slug}/`
  const md = (await read(join('content', file))).trim()
  const heading = md.match(/^# +(.+)\r?\n/)
  if (!heading) throw Error(`Start ${file} with # followed by a title, then write the page body.`)
  const title = escape(heading[1].trim())
  const body = marked.parse(md.slice(heading[0].length).trim())
  pages.set(path, { path, title, body, name: slug.split('/').at(-1) })
}

const posts = [...pages.values()].filter(p => p.path.startsWith('/blog/'))
  .sort((a, b) => b.name.localeCompare(a.name, 'en'))
const dateFormat = new Intl.DateTimeFormat('en-US', { dateStyle: 'medium', timeZone: 'UTC' })
function byline({ name }) {
  const date = name.match(/^\d{4}-\d\d-\d\d-/)?.[0].slice(0, 10)
  const stamp = date ? `<time datetime="${date}">${dateFormat.format(new Date(date))}</time>` : ''
  return `<p class="meta">${escape(photos[name]?.category ?? 'Journal')}${stamp}</p>`
}

function picture({ name }, full = false) {
  const photo = photos[name]
  if (!photo) return ''
  const image = `<img class="photo" src="/assets/${photo.file}.webp" alt="${full ? escape(photo.alt) : ''}">`
  if (!full) return image
  return `<figure>${image}<figcaption>Photo by <a href="https://unsplash.com/photos/${photo.photo}?utm_source=the_common_ground&amp;utm_medium=referral">${escape(photo.artist)}</a> on <a href="https://unsplash.com/?utm_source=the_common_ground&amp;utm_medium=referral">Unsplash</a></figcaption></figure>`
}

function stories(list, tag = 'h3') {
  return `<div class="stories">${list.map(post => `
    <article>
      <a href="${post.path}">${picture(post)}${byline(post)}<${tag}>${post.title}</${tag}></a>
      ${post.body.match(/^<p>.*?<\/p>/s)?.[0] ?? ''}
    </article>`).join('')}
  </div>`
}

function home(page) {
  return `<section class="intro">
    <div>
      <p class="kicker">${escape(site.place)} Community Journal</p>
      <h1>${marked.parseInline(page.title)}</h1>
      ${page.body}
      <a class="button" href="/blog/">Read the journal <span aria-hidden="true">→</span></a>
    </div>
    <img src="/assets/village.webp" width="1290" height="860" alt="">
  </section>
  <section class="journal">
    <div class="section-head"><h2>From the journal</h2><a href="/blog/">All stories →</a></div>
    ${stories(posts.slice(0, 3))}
  </section>`
}

function reading(page) {
  const article = page.path.startsWith('/blog/')
  return `<article class="reading">
    ${article ? `<a class="return" href="/blog/">← Journal</a>${byline(page)}` : ''}
    <h1>${page.title}</h1>
    ${article ? `<p class="author">By ${escape(site.author)}</p>${picture(page, true)}` : ''}
    ${page.body}
  </article>`
}

await rm('dist', { recursive: true, force: true })
await cp('assets', 'dist/assets', { recursive: true })
pages.set('/blog/', { path: '/blog/', title: 'Journal' })
for (const [path, page] of pages) {
  const body = path === '/' ? home(page) : path === '/blog/'
    ? `<section class="journal archive"><h1>Journal</h1>${stories(posts, 'h2')}</section>`
    : reading(page)
  const navigation = Object.entries(site.navigation).map(([name, href]) => {
    const current = path === href ? 'page' : href !== '/' && path.startsWith(href) ? 'location' : ''
    return `<a href="${escape(href)}"${current ? ` aria-current="${current}"` : ''}>${escape(name)}</a>`
  }).join('\n      ')
  const values = {
    site: escape(site.title), place: escape(site.place), navigation, body,
    title: path === '/' ? escape(site.title) : `${page.title} · ${escape(site.title)}`,
    ...comments(path, settings)
  }
  const html = template.replace(/\{\{(\w+)\}\}/g, (_, key) => values[key])
    .replace(/(href|src)="\/(?!\/)/g, `$1="${prefix}/`)
  await mkdir(join('dist', path), { recursive: true })
  await writeFile(join('dist', path, 'index.html'), html)
}
console.log(`Wrote ${pages.size} pages, including ${posts.length} journal entries.`)
