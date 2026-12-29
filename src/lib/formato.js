// Números no padrão brasileiro. O espaço entre valor e unidade nunca quebra de linha.
const formatadores = new Map()

export const numero = (v, casas = 0) => {
  if (!formatadores.has(casas)) {
    formatadores.set(casas, new Intl.NumberFormat('pt-BR', { minimumFractionDigits: casas, maximumFractionDigits: casas }))
  }
  return formatadores.get(casas).format(v)
}

export const grau = (v) => `${numero(v)}\u00a0°C`
export const watt = (v) => `${numero(v)}\u00a0W`
