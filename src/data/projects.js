import { barachoProjects } from './barachoProjects'
import fieldwork from './fieldwork'

const fieldProjects = [
  {
    title: 'Acesso em fachada',
    category: 'alpinismo',
    categoryLabel: 'Alpinismo',
    description: 'Profissional em acesso por cordas no exterior de uma instalação.',
    image: '/images/projects/alphinismo/alphinismo 1.jpg'
  },
  {
    title: 'Inspeção em altura',
    category: 'alpinismo',
    categoryLabel: 'Alpinismo',
    description: 'Acesso por cordas para manutenção na face externa de uma estrutura.',
    image: '/images/projects/alphinismo/alphinismo 2.jpg'
  },
  {
    title: 'Tratamento de vigas',
    category: 'pintura-industrial',
    categoryLabel: 'Pintura Industrial',
    description: 'Acabamento de pintura em estruturas industriais.',
    image: '/images/projects/pintura industrial/pintura industrial 1.jpg'
  },
  {
    title: 'Preparação de superfícies',
    category: 'pintura-industrial',
    categoryLabel: 'Pintura Industrial',
    description: 'Tratamento de peças metálicas antes da pintura.',
    image: '/images/projects/pintura industrial/pintura industrial 2.jpg'
  },
  {
    title: 'Soldagem de tubulação',
    category: 'solda',
    categoryLabel: 'Solda e caldeiraria',
    description: 'Trabalho de solda na extremidade de um tubo de aço.',
    image: '/images/projects/solda e caldeira/serviço de solda e caldeira.jpg'
  },
  {
    title: 'União de componentes',
    category: 'solda',
    categoryLabel: 'Solda e caldeiraria',
    description: 'Manutenção e reparo de caldeiras industriais.',
    image: '/images/projects/solda e caldeira/serviço de solda e caldeira 2.jpg'
  }
]

// A primeira página intercala as frentes de trabalho. As pranchas com texto
// impresso são exibidas inteiras no arquivo, sem recorte das informações.
export const allProjects = [
  fieldwork[6], fieldProjects[1], fieldProjects[4],
  fieldProjects[3], fieldwork[7], fieldwork[8],
  fieldProjects[0], fieldwork[3], fieldwork[2],
  fieldwork[1], fieldwork[4], fieldProjects[2],
  fieldwork[5], fieldProjects[5], fieldwork[0],
  ...barachoProjects.map((project) => ({ ...project, sheet: true })),
]

export const projectFilters = [
  { id: 'all', label: 'Todos' },
  { id: 'isolamento-termico', label: 'Isolamento Térmico' },
  { id: 'refratario', label: 'Refratário' },
  { id: 'pintura-industrial', label: 'Pintura Industrial' },
  { id: 'estrutura-metalica', label: 'Estrutura Metálica' },
  { id: 'alpinismo', label: 'Alpinismo' },
  { id: 'montagem-andaime', label: 'Montagem de Andaime' },
  { id: 'laminacao-piso', label: 'Laminação de Piso' },
  { id: 'construcao-civil', label: 'Construção Civil' },
  { id: 'concretagem-civil', label: 'Concretagem Civil' },
  { id: 'solda', label: 'Solda e caldeiraria' }
]

export const categoryLabel = (project) => project.categoryLabel || project.category
