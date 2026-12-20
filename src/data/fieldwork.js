// Legendas baseadas nas pranchas em public/images/services.
// scripts/field-images.mjs gera as variantes sem a moldura da apresentação.
const fieldwork = [
  ['reduc', 'Pintura por cordas', 'REDUC · RJ', 'Tratamento anticorrosivo e pintura do costado de um tanque.', 'alpinismo'],
  ['estaleiro', 'Vaso de pressão', 'Estaleiro EBR · RS', 'Revestimento metálico sobre o isolamento de um vaso de pressão.'],
  ['origem', 'Linha de vapor', 'Origem Energia · AL', 'Isolamento térmico nas curvas e nos trechos retos da tubulação.'],
  ['amonia', 'Tanques de amônia', 'Ambev · RJ', 'Limpeza externa dos tanques com acesso por cordas.', 'alpinismo'],
  ['equipamentos', 'Equipamentos e tubulações', 'ArcelorMittal · CE', 'Instalação de isolamento e chapas de acabamento em superfícies curvas.'],
  ['maracana', 'Tanque Maracanã', 'Guamaré · RN', 'Registro da montagem do isolamento térmico com a obra em andamento.'],
  ['natal', 'Rede de vapor', 'Santana Textiles · Natal, RN', 'Isolamento das tubulações de vapor entre os equipamentos.'],
  ['ventilacao', 'Duto de ventilação', 'ArcelorMittal · CE', 'Isolamento térmico de um duto no setor de sinterização.'],
  ['turbina', 'Turbina e linhas de processo', 'ArcelorMittal · CE', 'Instalação de isolamento na turbina da central de energia.'],
].map(([id, title, location, description, category = 'isolamento-termico']) => ({
  title, location, description, category,
  categoryLabel: category === 'alpinismo' ? 'Alpinismo industrial' : 'Isolamento térmico',
  image: `/images/campo/${id}.webp`,
}))

export const featured = fieldwork.slice(0, 6)
export default fieldwork
