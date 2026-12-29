// Entra no <head> do site quando ele é filmado: troca o relógio do navegador por um que só anda quando mandam.
// Assim cada quadro do vídeo sai exato, por mais que demore para ser fotografado.
{
  const agora = performance.now.bind(performance)
  const [raf, caf, espera, cancela] = [requestAnimationFrame, cancelAnimationFrame, setTimeout, clearTimeout].map((f) => f.bind(window))
  const quadros = new Map()
  const esperas = new Map()
  const vistas = new WeakSet()
  let t = null // null: relógio de verdade
  let n = 0

  performance.now = () => t ?? agora()
  window.requestAnimationFrame = (f) => (t === null ? raf(f) : (quadros.set(++n, f), -n))
  window.cancelAnimationFrame = (i) => (i < 0 ? quadros.delete(-i) : caf(i))
  window.setTimeout = (f, ms = 0, ...a) => (t === null ? espera(f, ms, ...a) : (esperas.set(++n, [t + ms, () => f(...a)]), -n))
  window.clearTimeout = (i) => (i < 0 ? esperas.delete(-i) : cancela(i))

  window.relogio = {
    parar: () => { t = agora() + 60 },
    passo: (dt) => {
      t += dt
      for (const [i, [quando, f]] of [...esperas]) if (quando <= t && esperas.delete(i)) f()
      const lista = [...quadros.values()]
      quadros.clear()
      for (const f of lista) f(t)
      for (const a of document.getAnimations()) {
        if (a.timeline !== document.timeline) continue // as presas à rolagem andam com ela
        if (!vistas.has(a)) {
          vistas.add(a)
          a.pause()
          a.currentTime = 0
        }
        const fim = a.effect.getComputedTiming().endTime
        if (a.currentTime + dt >= fim) a.finish()
        else a.currentTime += dt
      }
    },
  }
}
