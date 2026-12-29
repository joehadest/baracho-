import { options } from 'preact'

/** Muda o estado na hora e anima a troca com View Transitions, quando o navegador tem. */
export const transicao = (mudar) => {
  const agora = () => {
    const antes = options.debounceRendering
    options.debounceRendering = (desenhar) => desenhar()
    mudar()
    options.debounceRendering = antes
  }
  if (!document.startViewTransition || matchMedia('(prefers-reduced-motion: reduce)').matches) return agora()
  document.startViewTransition(agora).ready.catch(() => {}) // aba oculta ou troca interrompida
}
