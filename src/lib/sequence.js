/**
 * Player de sequência de imagens num <canvas> (técnica "scroll-scrub").
 *
 * Otimizado para dispositivos móveis:
 * - No celular (`variant === 'm'`) carrega 1 a cada 3 quadros (48 quadros em vez de 144),
 *   cortando ~67% da memória RAM decodificada e da banda sem perder fluidez no scroll.
 * - Fila com concorrência limitada (4 conexões no celular / 6 no desktop) evita
 *   disparar 144 requisições simultâneas que travam a thread principal.
 * - DPR limitado a 1.5 no celular para reduzir custo de preenchimento da GPU.
 */
export const createSequence = ({ name, frames, canvas, background = '#09090b' }) => {
  const ctx = canvas.getContext('2d', { alpha: false })
  const isMobile = Math.min(window.innerWidth, window.innerHeight * 1.2) < 700
  const variant = isMobile ? 'm' : 'd'
  const stride = isMobile ? 3 : 1
  const maxConcurrent = isMobile ? 4 : 6

  // Índices efetivos carregados (no mobile: 0, 3, 6, ..., 143)
  const activeIndices = []
  for (let i = 0; i < frames; i += stride) activeIndices.push(i)
  if (activeIndices.at(-1) !== frames - 1) activeIndices.push(frames - 1)

  const url = (i) => `/sequences/${name}/${variant}/${String(i + 1).padStart(4, '0')}.webp`
  const imgs = new Array(frames)
  let current = 0
  let started = false
  let destroyed = false
  let queue = []
  let inFlight = 0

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
    const s = Math.min(w / img.naturalWidth, h / img.naturalHeight)
    const dw = img.naturalWidth * s
    const dh = img.naturalHeight * s
    ctx.drawImage(img, (w - dw) / 2, (h - dh) / 2, dw, dh)
  }

  const resize = () => {
    const r = canvas.getBoundingClientRect()
    const maxDpr = isMobile ? 1.5 : 2
    const dpr = Math.min(window.devicePixelRatio || 1, maxDpr)
    const nextW = Math.max(1, Math.round(r.width * dpr))
    const nextH = Math.max(1, Math.round(r.height * dpr))
    if (canvas.width === nextW && canvas.height === nextH) return
    canvas.width = nextW
    canvas.height = nextH
    paint()
  }

  const order = () => {
    // Primeiro e último quadros, depois progressão 1/8, 1/4, 1/2 e restante
    const seen = new Set([activeIndices[0], activeIndices.at(-1)])
    const out = [activeIndices[0], activeIndices.at(-1)]
    for (const step of [8, 4, 2, 1]) {
      for (let k = 0; k < activeIndices.length; k += step) {
        const idx = activeIndices[k]
        if (seen.has(idx)) continue
        seen.add(idx)
        out.push(idx)
      }
    }
    return out
  }

  const pump = () => {
    if (destroyed) return
    while (inFlight < maxConcurrent && queue.length > 0) {
      const i = queue.shift()
      if (imgs[i]) continue
      const img = new Image()
      img.decoding = 'async'
      const entry = { img, ready: false }
      imgs[i] = entry
      inFlight++
      const done = (ok) => {
        inFlight--
        if (!destroyed && ok) {
          entry.ready = true
          if (Math.abs(i - current) <= stride * 4) paint()
        }
        pump()
      }
      img.onload = () => done(true)
      img.onerror = () => done(false)
      img.src = url(i)
    }
  }

  const load = (only) => {
    if (started && !only) return
    if (!only) started = true
    const list = only ?? order()
    for (const i of list) {
      if (!imgs[i]) queue.push(i)
    }
    pump()
  }

  const seek = (p) => {
    const clamped = Math.min(1, Math.max(0, p))
    const next = Math.round(clamped * (frames - 1))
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
      queue = []
      imgs.forEach((e) => {
        if (!e) return
        e.img.onload = null
        e.img.onerror = null
      })
    },
  }
}
