import { useEffect } from 'react'
import Lenis from 'lenis'
import 'lenis/dist/lenis.css'
import { gsap, MQ, ScrollTrigger, scrollToTarget, setLenis } from '../../lib/motion'

const visit = (hash, immediate = false) => {
  const section = document.getElementById(hash.slice(1) || 'home')
  if (!section) return false
  // Com o pin ativo, o espaçador ocupa a posição original da seção no documento.
  const target = section.parentElement.classList.contains('pin-spacer') ? section.parentElement : section
  const focus = () => {
    if (!section.hasAttribute('tabindex')) section.tabIndex = -1
    section.focus({ preventScroll: true })
  }
  scrollToTarget(section.id === 'home' ? 0 : target, { immediate, onComplete: focus })
  return true
}

const SmoothScroll = () => {
  useEffect(() => {
    const mm = gsap.matchMedia()
    mm.add(MQ.motion, () => {
      const lenis = new Lenis({ lerp: 0.1, wheelMultiplier: 1, anchors: false })
      setLenis(lenis)
      lenis.on('scroll', ScrollTrigger.update)
      const raf = (time) => lenis.raf(time * 1000)
      gsap.ticker.add(raf)
      gsap.ticker.lagSmoothing(0)
      return () => {
        gsap.ticker.remove(raf)
        lenis.destroy()
        setLenis(null)
      }
    })

    const onClick = (event) => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
      const hash = event.target.closest('a[href^="#"]')?.hash
      if (!hash || !visit(hash)) return
      event.preventDefault()
      if (location.hash !== hash) history.pushState(null, '', hash)
    }

    const onHistory = () => visit(location.hash, true)
    const onLoad = () => ScrollTrigger.refresh()
    const initial = requestAnimationFrame(() => {
      onLoad()
      if (location.hash) onHistory()
    })
    document.addEventListener('click', onClick)
    window.addEventListener('popstate', onHistory)
    window.addEventListener('load', onLoad)
    document.fonts?.ready.then(onLoad)
    return () => {
      cancelAnimationFrame(initial)
      document.removeEventListener('click', onClick)
      window.removeEventListener('popstate', onHistory)
      window.removeEventListener('load', onLoad)
      mm.revert()
    }
  }, [])
  return null
}

export default SmoothScroll
