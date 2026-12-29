// Obras com foto, de norte a sul. Legendas das pranchas em public/images/services;
// scripts/field-images.mjs gera as versões sem a moldura da apresentação.
const foto = (id, title, location, description, w, h) => ({ id, title, location, description, w, h })

export const estados = [
  {
    uf: 'CE',
    nome: 'Ceará',
    fotos: [
      foto('turbina', 'Turbina e linhas de processo', 'ArcelorMittal', 'Isolamento da turbina na central de energia.', 953, 464),
      foto('equipamentos', 'Equipamentos e tubulações', 'ArcelorMittal', 'Isolamento e chapas de acabamento em superfícies curvas.', 750, 811),
      foto('ventilacao', 'Duto de ventilação', 'ArcelorMittal', 'Isolamento térmico de um duto no setor de sinterização.', 817, 816),
    ],
  },
  {
    uf: 'RN',
    nome: 'Rio Grande do Norte',
    fotos: [
      foto('maracana', 'Tanque Maracanã', 'Guamaré', 'Montagem do isolamento térmico, com a obra em andamento.', 831, 811),
      foto('natal', 'Rede de vapor', 'Santana Textiles, Natal', 'Isolamento das linhas de vapor entre os equipamentos.', 886, 813),
    ],
  },
  {
    uf: 'AL',
    nome: 'Alagoas',
    fotos: [
      foto('origem', 'Linha de vapor', 'Origem Energia', 'Isolamento térmico nas curvas e nos trechos retos da tubulação.', 891, 811),
    ],
  },
  {
    uf: 'RJ',
    nome: 'Rio de Janeiro',
    fotos: [
      foto('reduc', 'Pintura por cordas', 'REDUC', 'Tratamento anticorrosivo e pintura do costado de um tanque.', 921, 819),
      foto('amonia', 'Tanques de amônia', 'Ambev', 'Limpeza externa dos tanques com acesso por cordas.', 917, 826),
    ],
  },
  {
    uf: 'RS',
    nome: 'Rio Grande do Sul',
    fotos: [
      foto('estaleiro', 'Vaso de pressão', 'Estaleiro EBR', 'Revestimento metálico sobre o isolamento de um vaso de pressão.', 888, 808),
    ],
  },
]

export const obras = estados.flatMap(({ uf, fotos }) => fotos.map((f) => ({ ...f, uf })))
