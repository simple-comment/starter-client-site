import { createServer } from 'node:http'
import { existsSync, readFileSync, statSync } from 'node:fs'
import { extname, resolve, sep } from 'node:path'

const root = resolve('dist')
if (!existsSync(resolve(root, 'index.html'))) throw Error('Run npm run build first.')
const types = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.webp': 'image/webp', '.svg': 'image/svg+xml', '.woff2': 'font/woff2'
}

createServer((req, res) => {
  const url = new URL('http://127.0.0.1:8080' + req.url)
  let file = resolve(root, '.' + url.pathname)
  if (file !== root && !file.startsWith(root + sep)) return res.writeHead(404).end()
  if (statSync(file, { throwIfNoEntry: false })?.isDirectory()) {
    if (!url.pathname.endsWith('/')) {
      url.pathname += '/'
      return res.writeHead(301, { Location: url.href }).end()
    }
    file = resolve(file, 'index.html')
  }
  if (!statSync(file, { throwIfNoEntry: false })?.isFile()) return res.writeHead(404).end('Page not found.')
  res.writeHead(200, {
    'Content-Type': types[extname(file)] ?? 'text/plain; charset=utf-8',
    'Cache-Control': 'no-store'
  })
  res.end(readFileSync(file))
}).listen(8080, '127.0.0.1', () => console.log('Reading at http://127.0.0.1:8080/'))
