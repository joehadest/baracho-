import manifest from '../data/image-manifest.json'

/**
 * Props responsivas para <img>: o navegador escolhe a versão WebP com a largura
 * certa para a tela (gerada por `npm run images`). Fotos sem versão otimizada
 * continuam funcionando com o arquivo original.
 *
 *   <img {...responsive(project.image, '(min-width: 1024px) 25vw, 50vw')} alt="…" />
 */
export const responsive = (src, sizes = '100vw') => {
  if (src.startsWith('/images/campo/')) {
    return { src, srcSet: `${src.replace('.webp', '-sm.webp')} 420w, ${src} 840w`, sizes }
  }
  const variants = manifest[decodeURI(src)]
  if (!variants) return { src }
  return {
    src: variants.at(-1)[1],
    srcSet: variants.map(([w, url]) => `${url} ${w}w`).join(', '),
    sizes,
  }
}

/**
 * Baixa e decodifica a mesma versão que o <img> responsivo escolheria (cache
 * compartilhado), com limite de tempo para nunca segurar a interface.
 */
export const preloadImage = (src, sizes, timeout = 300) => {
  const { src: url, srcSet, sizes: s } = responsive(src, sizes)
  const img = new Image()
  if (s) img.sizes = s
  if (srcSet) img.srcset = srcSet
  img.src = url
  return Promise.race([img.decode().catch(() => {}), new Promise((r) => setTimeout(r, timeout))])
}

/** Tamanhos de exibição (CSS) usados em cada lugar do site */
export const SIZES = {
  hero: '100vw',
  featured: '(min-width: 1024px) 43vw, (min-width: 640px) 65vw, 90vw', // +zoom do parallax (scale 1.22)
  grid: '(min-width: 1024px) 36vw, (min-width: 640px) 48vw, 90vw',
  about: '(min-width: 1024px) 44vw, 100vw',
  lightbox: '(min-width: 1024px) 60vw, 100vw',
}
