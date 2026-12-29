// Converte os renders de blender/amostras.py em WebP com transparência.
// node scripts/amostras.mjs [pasta dos PNG]
import { mkdir, stat } from 'node:fs/promises'
import path from 'node:path'
import sharp from 'sharp'

const origem = process.argv[2] ?? '.temp/amostras'
const destino = 'public/images/servicos'
const nomes = ['termico', 'acustico', 'protecao', 'alpinismo', 'pintura', 'solda']
const larguras = [720, 1400]
const TINTA = [21, 11, 46] // a sombra é anil, como a da cena 3D

/** A sombra do piso não termina exatamente em zero: tira o resíduo e a apaga antes das bordas. */
const limpar = async (arquivo) => {
  const { data, info: { width: w, height: h } } = await sharp(arquivo).ensureAlpha().raw().toBuffer({ resolveWithObject: true })
  const a = (x, y) => data[(y * w + x) * 4 + 3]
  let resto = 0
  for (let x = 0; x < w * 0.6; x++) resto = Math.max(resto, a(x, 0))
  for (let y = 0; y < h; y++) resto = Math.max(resto, a(0, y))
  const rampa = (d, t) => { const k = Math.min(1, Math.max(0, d / t)); return k * k * (3 - 2 * k) }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (y * w + x) * 4
    if (data[i + 3] > 250 || Math.max(data[i], data[i + 1], data[i + 2]) > 40) continue // peça
    const s = Math.max(0, data[i + 3] - resto) / (255 - resto)
    data[i + 3] = 255 * s * rampa(x, w * 0.1) * rampa(h - 1 - y, h * 0.1) * rampa(y, h * 0.06)
    ;[data[i], data[i + 1], data[i + 2]] = TINTA
  }
  return sharp(data, { raw: { width: w, height: h, channels: 4 } }).png({ compressionLevel: 1 }).toBuffer()
}

await mkdir(destino, { recursive: true })
await Promise.all(nomes.map(async (nome) => {
  const limpa = await limpar(path.join(origem, `${nome}.png`))
  await Promise.all(larguras.map(async (w) => {
    const saida = path.join(destino, `${nome}-${w}.webp`)
    await sharp(limpa).resize({ width: w }).webp({ quality: 78, alphaQuality: 78, effort: 6 }).toFile(saida)
    console.log(saida, Math.round((await stat(saida)).size / 1024), 'KB')
  }))
}))
