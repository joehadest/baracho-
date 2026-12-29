/**
 * Lê o binário gravado por blender/linha.py.
 *
 * O arquivo chega em gzip e é aberto pelo próprio navegador (DecompressionStream),
 * então não há decodificador extra para baixar. Cada canal está em delta, com os
 * bytes baixos e altos separados; aqui isso é desfeito e intercalado para a GPU.
 *
 * Vértice de 20 bytes: posição u16×3 · (folga) · normal u16×2 · uv u16×2 · luz, calor, temperatura, material u8×4
 */
export const PASSO = 20

/** @param {Promise<Response>} pedido fetch já em andamento */
export const lerMalha = async (pedido) => {
  const resposta = await pedido
  if (!resposta.ok) throw new Error(`malha: ${resposta.status}`)
  const fluxo = resposta.body.pipeThrough(new DecompressionStream('gzip'))
  const dados = await new Response(fluxo).arrayBuffer()

  const cab = new DataView(dados)
  if (cab.getUint32(0, false) !== 0x42524c31) throw new Error('malha: formato desconhecido') // 'BRL1'
  const nV = cab.getUint32(4, true)
  const nI = cab.getUint32(8, true)
  const min = [0, 1, 2].map((i) => cab.getFloat32(12 + i * 4, true))
  const tam = [0, 1, 2].map((i) => cab.getFloat32(24 + i * 4, true))

  const b = new Uint8Array(dados)
  let p = 36
  const saida = new ArrayBuffer(nV * PASSO)
  const u8 = new Uint8Array(saida)
  const u16 = new Uint16Array(saida)

  const canal16 = (alvo, n, passo, inicio) => {
    let soma = 0
    for (let i = 0; i < n; i++) {
      const z = b[p + i] | (b[p + n + i] << 8)
      soma = (soma + ((z >> 1) ^ -(z & 1))) & 0xffff
      alvo[inicio + i * passo] = soma
    }
    p += n * 2
  }
  const canal8 = (inicio) => {
    let soma = 0
    for (let i = 0; i < nV; i++) {
      soma = (soma + b[p + i]) & 255
      u8[inicio + i * PASSO] = soma
    }
    p += nV
  }

  for (const i of [0, 1, 2]) canal16(u16, nV, PASSO / 2, i) // posição
  for (const i of [4, 5]) canal16(u16, nV, PASSO / 2, i) // normal octaédrica
  for (const i of [6, 7]) canal16(u16, nV, PASSO / 2, i) // uv
  for (const i of [16, 17, 18, 19]) canal8(i) // luz, calor, temperatura, material
  const indices = new Uint16Array(nI)
  canal16(indices, nI, 1, 0)

  return { vertices: saida, indices, min, tam }
}
