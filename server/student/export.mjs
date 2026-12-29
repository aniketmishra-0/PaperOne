import { readdirSync, rmSync, cpSync, writeFileSync, existsSync } from 'node:fs'
const dest = '../public/site'
if (!existsSync('out/study.html') || !existsSync('out/index.html')) throw Error('Incomplete Next export')
rmSync(dest, { recursive: true, force: true })
cpSync('out', dest, { recursive: true, filter: (path) => !path.endsWith('.map') && !path.endsWith('.txt') })
const files = readdirSync(dest, { recursive: true })
const assets = files
  .filter(
    (p) =>
      p.endsWith('.js') ||
      p.endsWith('.json') ||
      (p.endsWith('.html') && !['index.html', '404.html', 'study.html'].includes(p)),
  )
  .map(
    (p) =>
      '/' +
      p
        .replace(/\.html$/, '')
        .replaceAll('[', '%5B')
        .replaceAll(']', '%5D'),
  )
writeFileSync(dest + '/client-assets.js', 'self.nextAssets=' + JSON.stringify(assets))
