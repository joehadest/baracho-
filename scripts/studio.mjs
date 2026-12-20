// Variantes transparentes para os três primeiros planos do hero.
import sharp from 'sharp'
import { mkdir } from 'node:fs/promises'
import { resolve } from 'node:path'

const [folder = '.temp/estudio', ...models] = process.argv.slice(2)
const dest = resolve('public/images/estudio')
await mkdir(dest, { recursive: true })

for (const name of models.length ? models : ['tubo', 'perfil', 'mosquetao']) {
  for (const width of [760, 1700]) {
    const file = resolve(dest, name + (width === 760 ? '-sm' : '') + '.webp')
    const { size } = await sharp(resolve(folder, name + '.png'))
      .resize({ width })
      .webp({ quality: 89, alphaQuality: 92, smartSubsample: true, effort: 6 })
      .toFile(file)
    console.log(name, width, Math.round(size / 1024) + ' KB')
  }
}
