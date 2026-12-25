import test from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { cpSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { comments } from '../comments.mjs'

const service = 'https://comments.example.org'
const html = file => readFileSync(file, 'utf8')

test('a publisher can add and retitle a page without configuring a discussion', t => {
  const dir = mkdtempSync('.test-publication-')
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  for (const file of ['build.mjs', 'comments.mjs', 'template.html', 'content', 'site.json', 'assets'])
    cpSync(file, join(dir, file), { recursive: true })
  const build = (overrides = {}) => execFileSync(process.execPath, ['build.mjs'], {
    cwd: dir, stdio: 'pipe', env: { ...process.env, COMMENT_SERVICE: '', NOTICEBOARD_ID: '', SITE_PATH: '', ...overrides }
  })
  const out = (...paths) => join(dir, 'dist', ...paths)
  const article = join(dir, 'content/blog/fixture-field-notes.md')
  writeFileSync(article, '# Early notes\n\nA *new* entry.\n')
  build()
  const page = () => html(out('blog/fixture-field-notes/index.html'))
  assert.match(page(), /<h1>Early notes<\/h1>/)
  assert.match(page(), /A <em>new<\/em> entry/)
  assert.match(html(out('blog/index.html')), /href="\/blog\/fixture-field-notes\/"/)

  for (const name of readdirSync(out(), { recursive: true }).filter(x => x.endsWith('.html'))) {
    const source = html(out(name))
    assert.equal(source.match(/<h1[ >]/g)?.length, 1, name)
    assert.doesNotMatch(source, /<script\b|\{\{\w+\}\}/)
    for (const [,url] of source.matchAll(/(?:href|src)="(\/(?!\/)[^"#?]*)/g)) {
      const file = out(url, url.endsWith('/') ? 'index.html' : '')
      assert.ok(statSync(file, { throwIfNoEntry: false })?.isFile(), `${name} links to missing ${url}`)
    }
  }

  writeFileSync(article, '# Revised notes\n\nNew title, same file.\n')
  build({ COMMENT_SERVICE: service, SITE_PATH: '/village' })
  assert.match(page(), /<h1>Revised notes<\/h1>/)
  assert.match(page(), /href="\/village\/assets\/site.css"/)
  assert.match(page(), /href="https:\/\/comments\.example\.org\/css\/simple-comment-style\.css"/)
  assert.match(page(), /<script type="module" src="https:\/\/comments\.example\.org\/js\/simple-comment\.js"><\/script>/)
  assert.doesNotMatch(page(), /setSimpleCommentDiscussion/)
  assert.throws(() => build({ COMMENT_SERVICE: service + '/private' }))
  assert.throws(() => build({ NOTICEBOARD_ID: 'not an ID' }))
})

test('only explicit selections add a second, ordered module', () => {
  const embed = (path, noticeboard = '') => comments(path, { service, noticeboard }).section
  assert.equal(embed('/about/'), '')
  assert.doesNotMatch(embed('/noticeboard/'), /simple-comment\.js/)
  for (const [path, id] of [
    ['/festival/', 'winter-festival'], ['/festival/visit/', 'winter-festival'],
    ['/noticeboard/', 'prepared-1abc']
  ]) {
    const markup = embed(path, 'prepared-1abc')
    assert.match(markup, /id="simple-comment"[\s\S]+simple-comment\.js"><\/script>\s*<script type="module">/)
    assert.ok(markup.includes(`window.setSimpleCommentDiscussion?.("${id}")`))
    assert.doesNotMatch(markup, /\basync\b/)
  }
})
