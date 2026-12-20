import { responsive } from '../lib/images'

export const services = [
  {
    id: 'termico',
    title: 'Isolamento térmico',
    description: 'Instalamos mantas, calhas e revestimentos metálicos em linhas de vapor, tanques e vasos de pressão.',
    image: { src: '/images/servicos/isolamento-termico.webp' },
  },
  {
    id: 'acustico',
    title: 'Isolamento acústico',
    description: 'Tratamos dutos, equipamentos e ambientes industriais para reduzir a propagação de ruído.',
    image: { src: '/images/servicos/isolamento-acustico.webp' },
  },
  {
    id: 'protecao',
    title: 'Proteção passiva',
    description: 'Aplicamos revestimentos que retardam o aquecimento de estruturas metálicas em caso de incêndio.',
    image: { src: '/images/servicos/protecao-passiva.webp' },
  },
  {
    id: 'alpinismo',
    title: 'Alpinismo industrial',
    description: 'Fazemos inspeção, limpeza, pintura e isolamento por cordas em áreas de difícil acesso.',
    image: responsive('/images/projects/alphinismo/alphinismo 2.jpg', '(max-width: 639px) 90vw, 320px'),
  },
  {
    id: 'pintura',
    title: 'Pintura industrial',
    description: 'Preparamos a superfície com jateamento abrasivo e aplicamos pintura anticorrosiva em estruturas e equipamentos.',
    image: responsive('/images/projects/pintura industrial/pintura industrial 2.jpg', '(max-width: 639px) 90vw, 320px'),
  },
  {
    id: 'solda',
    title: 'Solda e caldeiraria',
    description: 'Soldamos componentes e fazemos a montagem e a manutenção de caldeiras, fornos e chaminés.',
    image: responsive('/images/projects/solda e caldeira/serviço de solda e caldeira.jpg', '(max-width: 639px) 90vw, 320px'),
  },
]

export const serviceOptions = [...services.map((service) => service.title), 'Outro']
