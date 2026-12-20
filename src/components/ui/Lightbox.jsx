import { useEffect, useId, useLayoutEffect, useRef } from 'react'
import { flushSync } from 'react-dom'
import { categoryLabel } from '../../data/projects'
import { lockScroll, scrollToTarget, viewTransition } from '../../lib/motion'
import { preloadImage, responsive, SIZES } from '../../lib/images'

/**
 * Abre o lightbox com a foto "voando" da miniatura (View Transitions).
 * Garante que a imagem já está decodificada (no máx. 300 ms) antes da transição.
 */
export const openLightbox = async (thumb, image, open) => {
  await preloadImage(image, SIZES.lightbox)
  if (thumb) thumb.style.viewTransitionName = 'lightbox-img'
  viewTransition(() => {
    if (thumb) thumb.style.viewTransitionName = ''
    flushSync(open)
  })
}

/**
 * Lightbox baseado no <dialog> nativo: foco preso, ESC e top-layer sem portal.
 */
const Lightbox = ({ items, index, onClose, onChange }) => {
  const dialogRef = useRef(null)
  const lockId = useId()
  const isOpen = index !== null && index !== undefined
  const item = isOpen ? items[index] : null

  useLayoutEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    if (isOpen && !dialog.open) dialog.showModal()
    if (!isOpen && dialog.open) dialog.close()
    lockScroll(lockId, isOpen)
  }, [isOpen, lockId])

  const go = (step) => {
    const next = (index + step + items.length) % items.length
    preloadImage(items[next].image, SIZES.lightbox).then(() => viewTransition(() => flushSync(() => onChange(next))))
  }

  const requestSimilar = () => {
    if (item?.categoryLabel) {
      window.dispatchEvent(new CustomEvent('baracho:service', { detail: item.categoryLabel }))
    }
    onClose()
    requestAnimationFrame(() => scrollToTarget('#contact'))
  }

  useEffect(() => {
    if (!isOpen) return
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
      onClose={onClose}
      onClick={(e) => e.target === dialogRef.current && onClose()}
      aria-label={item ? item.title : 'Visualização do projeto'}
      className="m-0 h-dvh max-h-none w-screen max-w-none bg-transparent p-4 text-white backdrop:bg-ink-950/94 backdrop:backdrop-blur-md open:grid open:place-items-center sm:p-10"
    >
      {item && (
        <>
          <figure key={item.image} className="flex max-h-full w-full max-w-5xl flex-col items-center gap-5">
            <img
              {...responsive(item.image, SIZES.lightbox)}
              alt={item.title}
              style={{ viewTransitionName: 'lightbox-img' }}
              className="max-h-[68dvh] w-auto max-w-full rounded-[2px] border border-line-strong object-contain shadow-[0_40px_100px_-20px_rgb(0_0_0/0.95)]"
            />
            <figcaption className="w-full max-w-2xl text-center" style={{ viewTransitionName: 'lightbox-caption' }}>
              <span className="font-mono text-[0.68rem] tracking-[0.2em] text-brand-400 uppercase">
                {categoryLabel(item)}
                {item.client ? ` · ${item.client}` : ''}
                {item.location ? ` (${item.location})` : ''} · {String(index + 1).padStart(2, '0')}/
                {String(items.length).padStart(2, '0')}
              </span>
              <h3 className="mt-2 font-display text-3xl font-bold uppercase sm:text-4xl">{item.title}</h3>
              {item.description && <p className="mt-1.5 text-sm leading-relaxed text-zinc-400 sm:text-base">{item.description}</p>}

              <div className="mt-4 flex flex-wrap items-center justify-center gap-4">
                <button
                  type="button"
                  onClick={requestSimilar}
                  className="inline-flex items-center gap-2 border-b border-brand-500 pb-0.5 font-mono text-[0.68rem] tracking-[0.18em] text-white uppercase transition-colors hover:text-brand-400"
                >
                  Orçar projeto semelhante
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                    <path d="M7 17L17 7M17 7H8M17 7v9" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </button>
                <span className="hidden font-mono text-[0.6rem] tracking-[0.18em] text-zinc-600 uppercase sm:inline">
                  ← / → Navegar · ESC Fechar
                </span>
              </div>
            </figcaption>
          </figure>

          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar"
            className="fixed top-4 right-4 grid size-11 place-items-center rounded-[2px] border border-line-strong bg-ink-900/90 transition hover:border-brand-500 hover:bg-brand-500 sm:top-6 sm:right-6"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path d="M18 6L6 18M6 6l12 12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
          </button>

          {items.length > 1 && (
            <>
              <button
                type="button"
                onClick={() => go(-1)}
                aria-label="Anterior"
                className="fixed top-1/2 left-3 grid size-11 -translate-y-1/2 place-items-center rounded-[2px] border border-line-strong bg-ink-900/90 transition hover:border-brand-500 hover:bg-brand-500 sm:left-6 sm:size-12"
              >
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <path d="M15 18l-6-6 6-6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>
              <button
                type="button"
                onClick={() => go(1)}
                aria-label="Próximo"
                className="fixed top-1/2 right-3 grid size-11 -translate-y-1/2 place-items-center rounded-[2px] border border-line-strong bg-ink-900/90 transition hover:border-brand-500 hover:bg-brand-500 sm:right-6 sm:size-12"
              >
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <path d="M9 18l6-6-6-6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>
            </>
          )}
        </>
      )}
    </dialog>
  )
}

export default Lightbox
