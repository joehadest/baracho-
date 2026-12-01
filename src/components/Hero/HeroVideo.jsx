import { useEffect, useRef, useState } from 'react'
import { onIntroDone, reducedMotion } from '../../lib/motion'

// Loop 3D renderizado no Blender (ver blender/README.md)
const BASE = '/video/hero'

// Celular/tablet: 720p e pôster menor; notebook para cima: 1080p
const isLarge = () => window.innerWidth >= 1024
const pickSource = () => (isLarge() ? `${BASE}/hero-1080.mp4` : `${BASE}/hero-720.mp4`)
export const heroPoster = () => (isLarge() ? `${BASE}/poster-1920.webp` : `${BASE}/poster-960.webp`)

const saveData = () => navigator.connection?.saveData === true

/**
 * Fundo do hero: um único <video> cujo pôster é o primeiro quadro do loop.
 * O pôster aparece na hora; o vídeo só é baixado depois da abertura e começa
 * exatamente na mesma imagem, sem transição visível. Com "reduzir movimento"
 * ou economia de dados, fica só o pôster.
 */
const HeroVideo = () => {
  const videoRef = useRef(null)
  const [poster] = useState(heroPoster)

  useEffect(() => {
    const video = videoRef.current
    if (!video || reducedMotion() || saveData()) return
    let cancelled = false

    // Só baixa o vídeo depois da abertura: não disputa banda com o pôster e as fontes
    onIntroDone(() => {
      if (cancelled) return
      video.src = pickSource()
      video.play().catch(() => {}) // autoplay bloqueado: segue o pôster
    })

    // pausa quando o hero sai da tela (economiza bateria)
    const io = new IntersectionObserver(([e]) => {
      if (!video.currentSrc) return
      if (e.isIntersecting) video.play().catch(() => {})
      else video.pause()
    })
    io.observe(video)
    return () => {
      cancelled = true
      io.disconnect()
    }
  }, [])

  return (
    <video
      ref={videoRef}
      data-hero-poster
      poster={poster}
      muted
      loop
      playsInline
      preload="none"
      aria-hidden="true"
      className="absolute inset-0 h-full w-full object-cover"
    />
  )
}

export default HeroVideo
