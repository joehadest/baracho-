import { useEffect } from 'react'
import Lenis from 'lenis'
import 'lenis/dist/lenis.css'
import { gsap, ScrollTrigger, reducedMotion, scrollToTarget, setLenis } from '../../lib/motion'

/**
 * Scroll suave com Lenis apenas em dispositivos com ponteiro fino (mouse/trackpad).
 * Em mobile/touch, mantemos a rolagem nativa acelerada por hardware (120Hz) sem
 * disputar gestos ou travar a thread principal.
 * Recalcula ScrollTriggers apenas quando a LARGURA muda (ignora barra de URL mobile).
 */
const SmoothScroll = () => {
  useEffect(() => {
    let lenis = null
    const isFinePointer = window.matchMedia('(pointer: fine)').matches

    if (!reducedMotion() && isFinePointer) {
      lenis = new Lenis({ lerp: 0.09, wheelMultiplier: 1, anchors: false })
      setLenis(lenis)
      lenis.on('scroll', ScrollTrigger.update)
      const raf = (time) => lenis.raf(time * 1000)
      gsap.ticker.add(raf)
      gsap.ticker.lagSmoothing(0)
      lenis.__raf = raf
    }

    const onClick = (e) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey) return
      const link = e.target.closest('a[href^="#"]')
      if (!link) return
      const hash = link.getAttribute('href')
      const target = hash === '#' || hash === '#home' ? 0 : document.querySelector(hash)
      if (target === null) return
      e.preventDefault()
      scrollToTarget(target)
      history.replaceState(null, '', hash)
    }
    document.addEventListener('click', onClick)

    document.fonts?.ready.then(() => ScrollTrigger.refresh())
    const onLoad = () => ScrollTrigger.refresh()

    // Só refaz cálculos de pin quando a largura realmente muda (rotação/resize desktop).
    // Mudanças apenas de altura no celular vêm da barra de endereço e causavam flicks.
    let lastWidth = window.innerWidth
    let resizeTimer = null
    const onResize = () => {
      const nextWidth = window.innerWidth
      if (nextWidth === lastWidth) return
      lastWidth = nextWidth
      clearTimeout(resizeTimer)
      resizeTimer = setTimeout(() => {
        lenis?.resize()
        ScrollTrigger.refresh()
      }, 220)
    }
    window.addEventListener('load', onLoad)
    window.addEventListener('resize', onResize, { passive: true })

    return () => {
      clearTimeout(resizeTimer)
      document.removeEventListener('click', onClick)
      window.removeEventListener('load', onLoad)
      window.removeEventListener('resize', onResize)
      if (lenis) {
        gsap.ticker.remove(lenis.__raf)
        lenis.destroy()
        setLenis(null)
      }
    }
  }, [])

  return null
}

export default SmoothScroll
