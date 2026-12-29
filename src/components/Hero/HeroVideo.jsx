import { useEffect, useRef, useState } from 'react'
import { MQ, onIntroDone, reducedMotion } from '../../lib/motion'

const BASE = '/video/hero'
const isLarge = () => window.innerWidth >= 1024
export const heroPoster = () => `${BASE}/poster-${isLarge() ? 1920 : 960}.webp`
const saveData = () => navigator.connection?.saveData === true

// O pôster coincide com o primeiro quadro. Só reproduz na área visível e na aba ativa.
export const HeroVideo = ({ paused, onPlayingChange }) => {
  const videoRef = useRef(null)
  const [poster] = useState(heroPoster)

  useEffect(() => {
    const video = videoRef.current
    if (!video || paused) return
    const motion = window.matchMedia(MQ.motion)
    let inView = false
    let ready = false
    let disposed = false
    const sync = () => {
      if (disposed) return
      if (!ready || !inView || document.hidden || saveData() || reducedMotion()) {
        video.pause()
        return
      }
      if (!video.src) video.src = `${BASE}/hero-${isLarge() ? 1080 : 720}.mp4`
      video.play().catch(() => onPlayingChange(false))
    }
    onIntroDone(() => {
      ready = true
      sync()
    })
    const io = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting
      sync()
    })
    io.observe(video)
    document.addEventListener('visibilitychange', sync)
    motion.addEventListener('change', sync)
    return () => {
      disposed = true
      video.pause()
      io.disconnect()
      motion.removeEventListener('change', sync)
      document.removeEventListener('visibilitychange', sync)
    }
  }, [paused, onPlayingChange])

  return (
    <video ref={videoRef} data-hero-poster poster={poster} muted loop playsInline preload="none"
      onPlaying={() => onPlayingChange(true)} aria-hidden="true" className="hero-video" />
  )
}

export default HeroVideo
