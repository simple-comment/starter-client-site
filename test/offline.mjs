// Make an optional, disconnected review copy that also works from file://.
import { readFile, readdir, writeFile } from 'node:fs/promises'
import { posix } from 'node:path'

for (const file of await readdir('dist', { recursive: true })) {
  if (!file.endsWith('.html')) continue
  const path = posix.join('dist', file.replaceAll('\\', '/'))
  const html = await readFile(path, 'utf8')
  if (html.includes('id="simple-comment"')) throw Error('Use an unconfigured build for offline review.')
  const local = html.replace(/(href|src)="(\/(?!\/)[^"]*)"/g, (_, attr, url) => {
    const target = posix.join('dist', url, url.endsWith('/') ? 'index.html' : '')
    return `${attr}="${posix.relative(posix.dirname(path), target)}"`
  })
  // A PR can be reviewed before its source exists on the default branch.
  const repo = process.env.GITHUB_REPOSITORY
  const sha = process.env.GITHUB_SHA
  const reviewed = repo && sha ? local
    .replaceAll('https://github.com/simple-comment/starter-client-site/blob/master/', `https://github.com/${repo}/blob/${sha}/`)
    .replaceAll('https://github.com/simple-comment/starter-client-site#', `https://github.com/${repo}/tree/${sha}#`) : local
  await writeFile(path, reviewed)
}
