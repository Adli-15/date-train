import sharp from 'sharp'
import { readdir, readFile, writeFile } from 'node:fs/promises'

for (const f of await readdir('public/img')) {
  const path = `public/img/${f}`
  const png = f.endsWith('.png'), jpg = /\.jpe?g$/.test(f)
  if (!png && !jpg) continue
  const width = f.startsWith('fx-') ? 300 : png ? 360 : 400
  const img = sharp(await readFile(path)).rotate().resize({ width, withoutEnlargement: true })
  const out = png ? img.png({ palette: true }) : img.jpeg({ quality: 80 })
  await writeFile(path, await out.toBuffer())
}
console.log('Done')