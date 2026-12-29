/**
 * Peças que se movem: calhas de lã, chapas de alumínio, cintas e a jaqueta da válvula.
 *
 * São geradas aqui (não ocupam nada no download) e repetidas ao longo da linha.
 * Quem dobra a chapa em volta do tubo é o vertex shader; este arquivo só entrega a
 * geometria "aberta". Medidas em metros, iguais às de blender/linha.py.
 */
export const MEDIDA = {
  z: 1.42, // altura do eixo da linha
  tubo: 0.10955,
  la: 0.1595,
  chapa: 0.1601,
  cinta: 0.1618,
  passo: 0.9375, // comprimento de cada peça
  valvula: 2.2, // centro da válvula, em X
}

/** Onde começa cada peça, em X. As últimas ficam depois da válvula e só aparecem no fim. */
export const INICIO = -5.6
export const TRECHO = 8 // peças antes da válvula
export const DEPOIS = 4 // peças depois dela
export const posicoes = [
  ...Array.from({ length: TRECHO }, (_, i) => INICIO + i * MEDIDA.passo),
  ...Array.from({ length: DEPOIS }, (_, i) => 2.5 + i * MEDIDA.passo),
]

const malha = () => {
  const v = []
  const f = []
  return {
    v,
    f,
    /** grade nu×nv; `ponto` devolve [x, a, h, nx, na, nh, u, v] */
    grade(nu, nv, ponto) {
      const base = v.length / 8
      for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) v.push(...ponto(i / (nu - 1), j / (nv - 1)))
      for (let i = 0; i < nu - 1; i++)
        for (let j = 0; j < nv - 1; j++) {
          const a = base + i * nv + j
          f.push(a, a + 1, a + nv + 1, a, a + nv + 1, a + nv)
        }
    },
    pronta: () => ({ vertices: new Float32Array(v), indices: new Uint16Array(f) }),
  }
}

/** Meia calha de lã. Coordenadas (x, y, z) em relação ao eixo; o outro lado é espelhado. */
export const calha = () => {
  const m = malha()
  const { tubo, la, passo } = MEDIDA
  const [r0, r1] = [tubo + 0.0015, la]
  const L = passo - 0.004
  const N = 25
  const em = (t, r) => [-Math.sin(t * Math.PI) * r, Math.cos(t * Math.PI) * r]
  // u guarda a fração do raio (0 = junto ao tubo, 1 = lado de fora)
  m.grade(2, N, (i, t) => { const [y, z] = em(t, r1); return [i * L, y, z, 0, y / r1, z / r1, 1, i] })
  m.grade(2, N, (i, t) => { const [y, z] = em(t, r0); return [i * L, y, z, 0, -y / r0, -z / r0, 0, i] })
  for (const lado of [0, 1])
    m.grade(2, N, (i, t) => { const [y, z] = em(t, r0 + (r1 - r0) * i); return [lado * L, y, z, lado * 2 - 1, 0, 0, i, lado] })
  for (const t of [0, 1])
    m.grade(2, 2, (i, j) => { const [y, z] = em(t, r0 + (r1 - r0) * i); return [j * L, y, z, 0, 1, 0, i, j] })
  return m.pronta()
}

/** Chapa plana, já no comprimento da volta. Coordenadas (x, s, h): s corre em volta do tubo. */
export const chapa = () => {
  const m = malha()
  const { chapa: r, passo } = MEDIDA
  const meia = Math.PI * r + 0.012 // sobra para a costura
  m.grade(5, 73, (i, t) => [i * passo, (t * 2 - 1) * meia, t > 0.98 ? 0.0012 : 0, 0, 0, 1, i, t])
  return m.pronta()
}

/** Cinta inox com fecho. Mesmas coordenadas da chapa. */
export const cinta = () => {
  const m = malha()
  const meia = Math.PI * MEDIDA.cinta
  const [w, e] = [0.0095, 0.0014]
  m.grade(2, 65, (i, t) => [(i * 2 - 1) * w, (t * 2 - 1) * meia, e, 0, 0, 1, 0.5, t])
  for (const l of [-1, 1]) m.grade(2, 65, (i, t) => [l * w, (t * 2 - 1) * meia, i * e, l, 0, 0, 0.5, t])
  // fecho: uma caixinha voltada para a câmera, a uns 50° do topo
  const s = 0.86 * MEDIDA.cinta
  const c = [w * 1.7, 0.017, 0.007]
  m.grade(2, 2, (i, j) => [(i * 2 - 1) * c[0], -s + (j * 2 - 1) * c[1], c[2], 0, 0, 1, 0.5, 0.5])
  for (const l of [-1, 1]) {
    m.grade(2, 2, (i, j) => [l * c[0], -s + (j * 2 - 1) * c[1], i * c[2], l, 0, 0, 0.5, 0.5])
    m.grade(2, 2, (i, j) => [(j * 2 - 1) * c[0], -s + l * c[1], i * c[2], 0, l, 0, 0.5, 0.5])
  }
  return m.pronta()
}

/** Anel que fecha a ponta do isolamento ao lado da válvula. */
export const tampa = () => {
  const m = malha()
  const { tubo, chapa: r } = MEDIDA
  m.grade(2, 49, (i, t) => {
    const a = t * Math.PI * 2
    const q = tubo + (r + 0.0008 - tubo) * i
    return [0, -Math.sin(a) * q, Math.cos(a) * q, 1, 0, 0, 0.5, t]
  })
  return m.pronta()
}

/**
 * Jaqueta térmica removível: um corpo em volta da válvula e uma manga no castelo.
 * Coordenadas (u, ângulo, raio) no eixo de cada parte; o shader veste as duas.
 */
export const jaqueta = () => {
  const m = malha()
  const volta = (perfil, parte) => {
    const n = perfil.length
    m.grade(n, 49, (i, t) => {
      const k = Math.round(i * (n - 1))
      const [u, r] = perfil[k]
      const [a, b] = [perfil[Math.max(k - 1, 0)], perfil[Math.min(k + 1, n - 1)]]
      const l = Math.hypot(b[0] - a[0], b[1] - a[1])
      return [u, (t * 2 - 1) * Math.PI, r, -(b[1] - a[1]) / l, 0, (b[0] - a[0]) / l, parte, t]
    })
  }
  const meio = [[0.33, 0.161], [0.327, 0.17], [0.31, 0.18], [0.27, 0.197], [0.21, 0.216], [0.14, 0.226], [0.05, 0.229]]
  volta([...meio.map(([u, r]) => [-u, r]), ...meio.toReversed()], 0)
  volta([[0.1, 0.206], [0.2, 0.203], [0.28, 0.196], [0.318, 0.186], [0.34, 0.168], [0.349, 0.14], [0.351, 0.066]], 1)
  return m.pronta()
}
