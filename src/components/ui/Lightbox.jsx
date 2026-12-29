import { useEffect, useLayoutEffect, useRef } from 'preact/hooks'
import { transicao } from '../../lib/transicao'
import Arrow from './Arrow'
import './lightbox.css'

const arquivo = ({ id }) => `/images/campo/${id}.webp`

// Garante a foto pronta antes da troca, para não piscar vazia (no máximo 300 ms)
const carregar = (obra) => {
  const img = new Image()
  img.src = arquivo(obra)
  return Promise.race([img.decode().catch(() => {}), new Promise((r) => setTimeout(r, 300))])
}

/** Abre a partir da miniatura: a foto "voa" até o centro da tela. */
export const abrirFoto = async (miniatura, obra, abrir) => {
  await carregar(obra)
  if (!miniatura.isConnected || document.querySelector('dialog[open]')) return
  miniatura.style.viewTransitionName = 'foto'
  transicao(() => {
    miniatura.style.viewTransitionName = ''
    abrir()
  })
}

const Lightbox = ({ items, index, onChange, onClose }) => {
  const dialogo = useRef(null)
  const toque = useRef(null)
  const obra = items[index]

  useLayoutEffect(() => {
    const el = dialogo.current
    if (obra && !el.open) el.showModal()
    if (!obra && el.open) el.close()
  }, [obra])

  const ir = (passo) => {
    const proxima = (index + passo + items.length) % items.length
    carregar(items[proxima]).then(() => dialogo.current?.open && transicao(() => onChange(proxima)))
  }

  useEffect(() => {
    if (!obra) return
    const tecla = (e) => {
      if (e.key === 'ArrowLeft') ir(-1)
      if (e.key === 'ArrowRight') ir(1)
    }
    addEventListener('keydown', tecla)
    return () => removeEventListener('keydown', tecla)
  })

  const soltar = (e) => {
    const [t0, t1] = [toque.current, e.changedTouches[0]]
    toque.current = null
    if (!t0) return
    const [dx, dy] = [t1.clientX - t0.clientX, t1.clientY - t0.clientY]
    if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.5) ir(dx > 0 ? -1 : 1)
  }

  return (
    <dialog ref={dialogo} class="lightbox" aria-label={obra?.title ?? 'Foto da obra'} onClose={onClose}
      onClick={(e) => { if (e.target === dialogo.current) onClose() }}>
      {obra && (
        <>
          <figure onTouchStart={(e) => { toque.current = e.touches.length === 1 ? e.touches[0] : null }} onTouchEnd={soltar}>
            <img key={obra.id} src={arquivo(obra)} width={obra.w} height={obra.h} alt={obra.title} />
            <figcaption aria-live="polite">
              <strong>{obra.title}</strong>
              <span>{obra.location} · {obra.uf}</span>
              <p>{obra.description}</p>
            </figcaption>
          </figure>
          <div class="lightbox-botoes">
            <button type="button" onClick={() => ir(-1)} aria-label="Foto anterior"><Arrow direction="left" /></button>
            <button type="button" onClick={() => ir(1)} aria-label="Próxima foto"><Arrow /></button>
            <button type="button" onClick={onClose} autofocus>Fechar</button>
          </div>
        </>
      )}
    </dialog>
  )
}

export default Lightbox
