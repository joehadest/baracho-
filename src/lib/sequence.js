/**
 * Player de sequência de imagens num <canvas> (técnica "scroll-scrub" da Apple).
 *
 * - Escolhe a versão do quadro pelo tamanho da tela (d = desktop, m = celular).
 * - Carrega em ordem progressiva (1 a cada 8, depois 4, 2, 1): com poucos
 *   quadros baixados a animação já funciona, e vai ficando mais fluida.
 * - Se o quadro pedido ainda não chegou, desenha o mais próximo disponível.
 */
export const createSequence = ({ name, frames, canvas, background = '#0b0b0d' }) => {
  const ctx = canvas.getContext('2d', { alpha: false })
  const variant = Math.min(window.innerWidth, window.innerHeight * 1.2) < 700 ? 'm' : 'd'
  const url = (i) => `/sequences/${name}/${variant}/${String(i + 1).padStart(4, '0')}.webp`
  const imgs = new Array(frames)
  let current = 0
  let started = false
  let destroyed = false

  const nearest = (i) => {
    for (let d = 0; d < frames; d++) {
      if (imgs[i - d]?.ready) return imgs[i - d]
      if (imgs[i + d]?.ready) return imgs[i + d]
    }
    return null
  }

  const paint = () => {
    const entry = nearest(current)
    const { width: w, height: h } = canvas
    ctx.fillStyle = background
    ctx.fillRect(0, 0, w, h)
    if (!entry) return
    const { img } = entry
    const s = Math.min(w / img.naturalWidth, h / img.naturalHeight) // "contain"
    const dw = img.naturalWidth * s
    const dh = img.naturalHeight * s
    ctx.drawImage(img, (w - dw) / 2, (h - dh) / 2, dw, dh)
  }

  const resize = () => {
    const r = canvas.getBoundingClientRect()
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    canvas.width = Math.max(1, Math.round(r.width * dpr))
    canvas.height = Math.max(1, Math.round(r.height * dpr))
    paint()
  }

  const order = () => {
    // primeiro e último quadros, depois 1 a cada 8, 4, 2 e o resto
    const seen = new Set([0, frames - 1])
    const out = [0, frames - 1]
    for (const stride of [8, 4, 2, 1]) {
      for (let i = 0; i < frames; i += stride) {
        if (seen.has(i)) continue
        seen.add(i)
        out.push(i)
      }
    }
    return out
  }

  const load = (only) => {
    if (started && !only) return
    started = true
    for (const i of only ?? order()) {
      if (imgs[i]) continue
      const img = new Image()
      img.decoding = 'async'
      const entry = { img, ready: false }
      imgs[i] = entry
      img.onload = () => {
        if (destroyed) return
        entry.ready = true
        // redesenha se este quadro está mais perto do pedido do que o atual
        if (Math.abs(i - current) <= 8) paint()
      }
      img.src = url(i)
    }
  }

  /** p de 0 a 1 */
  const seek = (p) => {
    const next = Math.round(Math.min(1, Math.max(0, p)) * (frames - 1))
    if (next === current) return
    current = next
    paint()
  }

  return {
    load,
    seek,
    resize,
    get frame() {
      return current
    },
    destroy: () => {
      destroyed = true
      imgs.forEach((e) => e && (e.img.onload = null))
    },
  }
}
