// Converte uma sequência renderizada no Blender (PNG com fundo transparente)
// em quadros WebP leves para o site, em dois tamanhos (desktop e celular).
//
//   node scripts/build-sequence.mjs <pasta-dos-png> <nome> [--step 1]
//
// Saída: public/sequences/<nome>/{d,m}/0001.webp … e manifest.json
// O fundo é aplicado aqui com a cor exata do site (#0b0b0d), assim o quadro
// se funde com a página e o arquivo fica menor (sem canal alfa).
import sharp from 'sharp'
import fs from 'node:fs/promises'
import path from 'node:path'

const [srcDir, name, ...rest] = process.argv.slice(2)
if (!srcDir || !name) {
  console.error('uso: node scripts/build-sequence.mjs <pasta-dos-png> <nome> [--step N]')
  process.exit(1)
}
const step = rest.includes('--step') ? Number(rest[rest.indexOf('--step') + 1]) : 1
const BG = '#0b0b0d'
const SIZES = { d: { width: 960, quality: 72 }, m: { width: 600, quality: 70 } }

const ROOT = path.resolve(import.meta.dirname, '..')
const outDir = path.join(ROOT, 'public', 'sequences', name)
const files = (await fs.readdir(srcDir)).filter((f) => f.endsWith('.png')).sort().filter((_, i) => i % step === 0)

const totals = {}
for (const [key, { width, quality }] of Object.entries(SIZES)) {
  const dir = path.join(outDir, key)
  await fs.rm(dir, { recursive: true, force: true })
  await fs.mkdir(dir, { recursive: true })
  totals[key] = 0
  for (let i = 0; i < files.length; i++) {
    const target = path.join(dir, `${String(i + 1).padStart(4, '0')}.webp`)
    await sharp(path.join(srcDir, files[i]))
      .resize({ width })
      .flatten({ background: BG })
      .webp({ quality, effort: 6, smartSubsample: true })
      .toFile(target)
    totals[key] += (await fs.stat(target)).size
  }
}

const manifest = { frames: files.length, width: SIZES.d.width, background: BG, sizes: Object.keys(SIZES) }
await fs.writeFile(path.join(outDir, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n')
console.log(`${name}: ${files.length} quadros · desktop ${(totals.d / 1024).toFixed(0)} KB · celular ${(totals.m / 1024).toFixed(0)} KB`)
