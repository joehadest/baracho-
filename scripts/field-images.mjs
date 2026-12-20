// Pranchas de apresentação originais. Recortes normalizados da área fotográfica.
import sharp from 'sharp'
import { resolve } from 'node:path'
import { readdir, mkdir } from 'node:fs/promises'

const input = resolve('public/images/services')
const output = resolve('public/images/campo')
const photos = [
  ['reduc', 'alpinismo tratamento', .612],
  ['amonia', 'limpeza de tanques', .612],
  ['ventilacao', 'duto de ventilação', .56],
  ['equipamentos', 'em equipamento e tubulações', .517],
  ['estaleiro', 'em vaso de pressao', .615],
  ['natal', 'linha de vapor santana', .61],
  ['origem', 'linha de vapor.png', .61],
  ['maracana', 'tanque de maracanã', .57],
  ['turbina', 'térmico da turbina', .651, .566],
]

const sources = await readdir(input, { recursive: true })
await mkdir(output, { recursive: true })
for (const [name, part, right, bottom = .994] of photos) {
  const src = sources.find((path) => path.toLowerCase().includes(part))
  if (!src) throw Error('Foto ausente em ' + part)
  const file = sharp(resolve(input, src))
  const meta = await file.metadata()
  const width = Math.floor(meta.width * right) - 4
  const height = Math.floor(meta.height * bottom) - 4
  file.extract({ left: 4, top: 4, width, height })
  for (const size of [420, width]) {
    const suffix = size === width ? '' : '-sm'
    const info = await file.clone().resize({ width: size })
      .webp({ quality: 82, effort: 6 }).toFile(resolve(output, name + suffix + '.webp'))
    console.log(name, info.width, info.height, Math.round(info.size / 1024) + ' KB')
  }
}
