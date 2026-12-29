/**
 * Quadros WebP com uma amostra fixa a cada 12 imagens e uma janela móvel.
 * Limita downloads simultâneos e referências a imagens decodificadas mesmo
 * quando se atravessa a seção de uma vez, por exemplo, pelo menu.
 */
export const createSequence = ({ name, frames, canvas, background = '#0b0b0d', still = false }) => {
  const ctx = canvas.getContext('2d', { alpha: false })
  const mobile = Math.min(window.innerWidth, window.innerHeight * 1.2) < 700
  const variant = mobile ? 'm' : 'd'
  const url = (i) => `/sequences/${name}/${variant}/${String(i + 1).padStart(4, '0')}.webp`
  const images = new Map()
  const loading = new Map()
  const failed = new Set()
  const anchors = Array.from({ length: Math.ceil(frames / 12) }, (_, i) => i * 12)
  anchors.push(frames - 1)
  let frame = 0
  let direction = 1
  let active = false
  let destroyed = false
  let wanted = new Set()
  let painted = -1
  let raf = 0

  const paint = () => {
    raf = 0
    if (destroyed || !ctx) return
    let nearest = -1
    for (const i of images.keys()) {
      if (nearest < 0 || Math.abs(i - frame) < Math.abs(nearest - frame)) nearest = i
    }
    if (nearest < 0 || nearest === painted) return
    const img = images.get(nearest)
    const { width, height } = canvas
    const size = Math.min(width, height)
    ctx.fillStyle = background
    ctx.fillRect(0, 0, width, height)
    ctx.drawImage(img, (width - size) / 2, (height - size) / 2, size, size)
    painted = nearest
  }

  const schedulePaint = () => { if (!raf) raf = requestAnimationFrame(paint) }

  const pump = () => {
    if (!active || destroyed) return
    for (const i of wanted) {
      if (loading.size >= 4) break
      if (images.has(i) || loading.has(i) || failed.has(i)) continue
      const img = new Image()
      img.decoding = 'async'
      loading.set(i, img)
      img.onload = () => {
        loading.delete(i)
        if (wanted.has(i)) {
          images.set(i, img)
          schedulePaint()
        }
        pump()
      }
      img.onerror = () => {
        failed.add(i)
        loading.delete(i)
        pump()
      }
      img.src = url(i)
    }
  }

  const request = () => {
    if (!active) return
    wanted = new Set([frame])
    if (!still) {
      const include = (i) => { if (i >= 0 && i < frames) wanted.add(i) }
      include(frame + direction)
      anchors.forEach(include)
      for (let d = 1; d <= 12; d++) {
        include(frame + d * direction)
        if (d <= 5) include(frame - d * direction)
      }
    }
    for (const i of images.keys()) {
      if (!wanted.has(i)) images.delete(i)
    }
    pump()
    schedulePaint()
  }

  return {
    load() {
      if (active || destroyed) return
      active = true
      request()
    },
    resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      const size = Math.min(mobile ? 600 : 960, Math.round(canvas.clientWidth * dpr))
      if (!size || (canvas.width === size && canvas.height === size)) return
      canvas.width = canvas.height = size
      painted = -1
      schedulePaint()
    },
    seek(progress) {
      const next = Math.round(Math.min(1, Math.max(0, progress)) * (frames - 1))
      if (next === frame) return
      direction = Math.sign(next - frame)
      frame = next
      request()
    },
    get frame() { return frame },
    destroy() {
      destroyed = true
      cancelAnimationFrame(raf)
      loading.forEach((img) => { img.onload = img.onerror = null })
      loading.clear()
      images.clear()
    },
  }
}
