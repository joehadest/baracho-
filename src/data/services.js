// `imagem` sai de blender/amostras.py + scripts/amostras.mjs (public/images/servicos)
export const services = [
  {
    id: 'termico',
    title: ['Isolamento', 'térmico'],
    description: 'Instalamos mantas, calhas e revestimentos metálicos em linhas de vapor, tanques e vasos de pressão.',
    alt: 'Tubo flangeado em corte: aço, lã de rocha e chapa de alumínio com cintas.',
  },
  {
    id: 'acustico',
    title: ['Isolamento', 'acústico'],
    description: 'Tratamos dutos, equipamentos e ambientes industriais para reduzir a propagação de ruído.',
    alt: 'Painel acústico aberto: chapa de fundo, lã e chapa perfurada.',
  },
  {
    id: 'protecao',
    title: ['Proteção', 'passiva'],
    description: 'Aplicamos revestimentos que retardam o aquecimento de estruturas metálicas em caso de incêndio.',
    alt: 'Viga de aço com as camadas da proteção contra fogo expostas.',
  },
  {
    id: 'alpinismo',
    title: ['Alpinismo', 'industrial'],
    description: 'Fazemos inspeção, limpeza, pintura e isolamento por cordas em áreas de difícil acesso.',
    alt: 'Mosquetão com trava de rosca preso a uma corda vermelha.',
  },
  {
    id: 'pintura',
    title: ['Pintura', 'industrial'],
    description: 'Preparamos a superfície com jateamento abrasivo e aplicamos pintura anticorrosiva em estruturas e equipamentos.',
    alt: 'Costado de aço em faixas: ferrugem, metal jateado, fundo, intermediário e acabamento amarelo.',
  },
  {
    id: 'solda',
    title: ['Solda e', 'caldeiraria'],
    description: 'Soldamos componentes e fazemos a montagem e a manutenção de caldeiras, fornos e chaminés.',
    alt: 'Dois tubos de aço inox unidos por solda, com as cores do calor ao redor do cordão.',
  },
].map((s) => ({ ...s, nome: s.title.join(' ') }))

export const serviceOptions = [...services.map((s) => s.nome), 'Outro']

/** Frentes que a Baracho também atende, sem página própria. */
export const outros = [
  'Refratário em fornos, caldeiras e chaminés',
  'Isolamento frio',
  'Jaquetas térmicas',
  'Estruturas metálicas',
  'Montagem de andaimes',
  'Limpeza industrial em altura',
  'Medição de espessura por cordas',
  'Laminação e impermeabilização de pisos',
  'Construção civil e concretagem',
]
