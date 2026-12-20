import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { Arrow } from './Identity'
import { categoryLabel } from '../../data/projects'
import { lockScroll, viewTransition } from '../../lib/motion'
import { preloadImage, responsive, SIZES } from '../../lib/images'

/**
 * Abre o lightbox com a foto "voando" da miniatura (View Transitions).
 * Antes, garante que a foto grande já está decodificada (no máx. 300 ms), para
 * que imagem e legenda apareçam juntas, sem quadro vazio no meio.
 */
let openRequest = 0
export const openLightbox = async (thumb, image, open) => {
  const request = ++openRequest
  await preloadImage(image, SIZES.lightbox)
  if (request !== openRequest || !thumb?.isConnected || document.querySelector("dialog[open]")) return
  if (thumb) thumb.style.viewTransitionName = 'lightbox-img'
  viewTransition(() => {
    if (thumb) thumb.style.viewTransitionName = ''
    flushSync(open)
  })
}

/**
 * Lightbox baseado no <dialog> nativo: foco preso, ESC e camada "top-layer"
 * sem precisar de portal. `index === null` mantém fechado.
 */
const Lightbox = ({ items, index, onClose, onChange }) => {
  const dialogRef = useRef(null)
  const lockId = useId()
  const [failed, setFailed] = useState(null)
  const item = items[index]
  const isOpen = Boolean(item)
  const request = useRef(0)
  const touch = useRef(null)

  // useLayoutEffect: o showModal() precisa acontecer dentro do flushSync da
  // View Transition, para que a foto "voe" da miniatura até o lightbox.
  useLayoutEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    if (isOpen && !dialog.open) dialog.showModal()
    if (!isOpen && dialog.open) dialog.close()
    if (!isOpen) return
    lockScroll(lockId, true)
    return () => {
      request.current++
      lockScroll(lockId, false)
    }
  }, [isOpen, lockId])

  // Trocar de foto também é uma transição: imagem e legenda trocam juntas
  const go = (step) => {
    const next = (index + step + items.length) % items.length
    const token = ++request.current
    preloadImage(items[next].image, SIZES.lightbox).then(() => {
      if (token !== request.current || !dialogRef.current?.open) return
      viewTransition(() => {
        if (token === request.current && dialogRef.current?.open) flushSync(() => onChange(next))
      })
    })
  }

  useEffect(() => {
    if (!isOpen || items.length < 2) return
    const onKey = (e) => {
      if (e.key === 'ArrowLeft') go(-1)
      if (e.key === 'ArrowRight') go(1)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  return (
    <dialog
      ref={dialogRef}
      data-lenis-prevent
      onClose={onClose}
      onClick={(e) => { if (e.target === dialogRef.current) onClose() }}
      aria-label={item ? item.title : 'Visualização do projeto'}
      className="lightbox"
    >
      {item && (
        <>
          <figure key={item.image}
            onTouchStart={(e) => { touch.current = e.touches.length === 1 ? e.touches[0] : null }}
            onTouchEnd={(e) => {
              if (!touch.current || items.length < 2) return
              const dx = e.changedTouches[0].clientX - touch.current.clientX
              const dy = e.changedTouches[0].clientY - touch.current.clientY
              if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.5) go(dx > 0 ? -1 : 1)
              touch.current = null
            }}>
            {failed === item.image ? (
              <div className="grid place-items-center gap-4 text-center">
                <p>Não foi possível carregar a foto.</p>
                <button className="btn btn-primary" onClick={() => setFailed(null)}>Tentar novamente</button>
              </div>
            ) : (
              <img {...responsive(item.image, SIZES.lightbox)} alt={item.title}
                onError={() => setFailed(item.image)} style={{ viewTransitionName: 'lightbox-img' }} />
            )}
            <figcaption aria-live="polite" style={{ viewTransitionName: 'lightbox-caption' }}>
              <span className="technical text-muted">{item.location || categoryLabel(item)}</span>
              <h3 className="mt-2 text-2xl leading-tight font-semibold sm:text-3xl">{item.title}</h3>
              {item.description && <p className="mt-2 text-zinc-300">{item.description}</p>}
            </figcaption>
          </figure>
          <div className="lightbox-controls">
            <span className="technical" aria-live="polite">{String(index + 1).padStart(2, '0')} / {String(items.length).padStart(2, '0')}</span>
            {items.length > 1 && (
              <>
                <button onClick={() => go(-1)} aria-label="Anterior" className="circle"><Arrow direction="left" /></button>
                <button onClick={() => go(1)} aria-label="Próximo" className="circle"><Arrow /></button>
              </>
            )}
            <button onClick={onClose} aria-label="Fechar" className="circle ml-4" autoFocus>
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path d="M18 6L6 18M6 6l12 12" stroke="currentColor" strokeWidth="1.6" />
              </svg>
            </button>
          </div>
        </>
      )}
    </dialog>
  )
}

export default Lightbox
