// A trilha do vídeo, inteira feita em código: nenhum som é gravado nem vem de banco, então não há direito autoral de terceiros.
// Os tempos são os mesmos da imagem (roteiro.js). Ouvir só a trilha:  node scripts/video/som.mjs trilha.wav
import { writeFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { cubica, DURACAO, entre, faixa, horaDaChapa, horaDaLa, limitar, suave, T } from './roteiro.js'

const SR = 48000
const N = DURACAO * SR
const TAU = Math.PI * 2
const { sin, cos, exp, tanh, tan, max, min, abs, round } = Math

/* ================================================================ ferramentas */
let semente = 7
const acaso = () => { // sempre a mesma sequência: a trilha sai igual toda vez
  semente = (semente + 0x6d2b79f5) | 0
  let x = Math.imul(semente ^ (semente >>> 15), 1 | semente)
  x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x
  return ((x ^ (x >>> 14)) >>> 0) / 4294967296
}
const chiado = () => acaso() * 2 - 1
const nota = (n) => 440 * 2 ** ((n - 69) / 12) // número MIDI → Hz

const canal = () => [new Float32Array(N), new Float32Array(N)]
const mesa = { bateria: canal(), grave: canal(), musica: canal(), filme: canal(), efeito: canal(), sala: canal(), eco: canal() }

/** Filtro de variável de estado: aguenta a frequência mudando a cada amostra. */
const filtro = () => {
  let a = 0
  let b = 0
  return (x, hz, q = 0.707, tipo = 'baixo') => {
    const g = tan(Math.PI * min(hz, SR * 0.45) / SR)
    const k = 1 / q
    const a1 = 1 / (1 + g * (g + k))
    const v3 = x - b
    const v1 = a1 * a + g * a1 * v3
    const v2 = b + g * a1 * a + g * g * a1 * v3
    a = 2 * v1 - a
    b = 2 * v2 - b
    return tipo === 'baixo' ? v2 : tipo === 'faixa' ? v1 * k : x - k * v1 - v2
  }
}
/** Dente de serra sem o chiado digital das quinas (polyBLEP). */
const serra = (f, d) => {
  let v = 2 * f - 1
  if (f < d) { const x = f / d; v -= x + x - x * x - 1 } else if (f > 1 - d) { const x = (f - 1) / d; v -= x * x + x + x + 1 }
  return v
}
/** Escreve um som na mesa. `som(t)` devolve um valor ou [esquerda, direita]; `lado` vai de -1 a 1 e pode mudar no tempo. */
const tocar = (quando, dura, som, { em = 'efeito', ganho = 1, lado = 0, sala = 0, eco = 0 } = {}) => {
  const i0 = round(quando * SR)
  const [L, R] = mesa[em]
  const total = round(dura * SR)
  const solta = round(0.004 * SR)
  for (let i = 0; i < total && i0 + i < N; i++) {
    if (i0 + i < 0) continue
    const t = i / SR
    const v = som(t)
    const p = ((typeof lado === 'function' ? lado(t) : lado) + 1) * Math.PI / 4
    const g = ganho * min(1, (total - i) / solta)
    const [l, r] = typeof v === 'number' ? [v * cos(p) * 1.414, v * sin(p) * 1.414] : v
    L[i0 + i] += l * g
    R[i0 + i] += r * g
    if (sala) { mesa.sala[0][i0 + i] += l * g * sala; mesa.sala[1][i0 + i] += r * g * sala }
    if (eco) { mesa.eco[0][i0 + i] += l * g * eco; mesa.eco[1][i0 + i] += r * g * eco }
  }
}

/* ================================================================ sons */
/** Tubo batido: parciais de barra livre, que não são harmônicos. É o que faz o ouvido reconhecer metal. */
const MODOS = [[1, 1, 1], [2.756, 0.62, 0.62], [5.404, 0.38, 0.4], [8.933, 0.2, 0.26], [13.34, 0.1, 0.16]]
const metal = (quando, hz, dura, opcoes, brilho = 1) => {
  const fases = MODOS.map(() => acaso() * TAU)
  const f = filtro()
  tocar(quando, dura * 1.6, (t) => {
    let v = 0
    MODOS.forEach(([r, g, d], i) => {
      const fr = hz * r
      if (fr < 15000) v += sin(TAU * fr * t + fases[i]) * g * (i ? brilho : 1) * exp(-t * 5.2 / (dura * d))
    })
    return (v * 0.5 + f(chiado(), 4200, 0.8, 'alto') * 0.5 * brilho * exp(-t * 260)) * (1 - exp(-t * 3000))
  }, opcoes)
}
/** Chapa de alumínio que se fecha: o estalo, o corpo e o tremor da folha fina. */
const chapa = (quando, hz, opcoes) => {
  metal(quando, hz, 0.42, opcoes, 0.9)
  const f = filtro()
  let fase = 0
  tocar(quando - 0.1, 0.34, (t) => {
    const u = t - 0.1
    const env = u < 0 ? exp(u * 30) * 0.5 : exp(-u * 13)
    fase += (hz * 1.5 * (1 + 0.05 * sin(TAU * 31 * t) * exp(-max(u, 0) * 7))) / SR
    return f(chiado() * 0.55 + sin(TAU * fase + 2.6 * sin(TAU * fase * 2.41)) * 0.4, 5200 - 2600 * faixa(t, 0.1, 0.3), 0.9, 'faixa') * env
  }, { ...opcoes, ganho: (opcoes.ganho ?? 1) * 0.8 })
}
/** Lã que encosta: um golpe surdo, quase sem agudos. */
const abafo = (quando, opcoes) => {
  const [f, g] = [filtro(), filtro()]
  let fase = 0
  tocar(quando - 0.03, 0.3, (t) => {
    const u = max(0, t - 0.03)
    fase += (84 + 90 * exp(-u * 40)) / SR
    return g(f(chiado(), 620 * exp(-u * 9) + 160, 0.9), 90, 0.7, 'alto') * 1.7 * min(1, t / 0.03) * exp(-u * 19) + sin(TAU * fase) * 0.5 * exp(-u * 20) * min(1, t / 0.03)
  }, opcoes)
}
/** Pancada que marca as viradas: queda de grave, massa de ar e um tubo ressoando longe. */
const impacto = (quando, forca, raiz, dura = 1.7) => {
  let fase = 0
  tocar(quando, dura, (t) => {
    fase += (nota(raiz) + 95 * exp(-t * 17)) / SR
    return tanh(sin(TAU * fase) * 1.7 * exp(-t * 2.6 / dura * 1.7)) * (1 - exp(-t * 900))
  }, { em: 'grave', ganho: 0.62 * forca })
  const [a, b] = [filtro(), filtro()]
  tocar(quando, dura, (t) => {
    const hz = 5200 * exp(-t * 5) + 240
    const e = exp(-t * 4.6) * (1 - exp(-t * 1600))
    return [a(chiado(), hz) * e, b(chiado(), hz) * e]
  }, { ganho: 0.42 * forca, sala: 0.5 })
  metal(quando, nota(raiz + 24), 1.5, { ganho: 0.17 * forca, sala: 0.9 }, 0.7)
}
/** Ar que passa. `alturas`: por onde anda o assobio, em Hz, do começo ao meio e ao fim. */
const vento = (quando, dura, alturas, { pico = 0.6, q = 1.3, ...opcoes }) => {
  const [a, b] = [filtro(), filtro()]
  tocar(quando, dura, (t) => {
    const k = t / dura
    const hz = k < pico ? alturas[0] * (alturas[1] / alturas[0]) ** (k / pico) : alturas[1] * (alturas[2] / alturas[1]) ** ((k - pico) / (1 - pico))
    const e = k < pico ? suave(k / pico) ** 1.4 : suave(1 - (k - pico) / (1 - pico))
    return [a(chiado(), hz, q, 'faixa') * e, b(chiado(), hz * 1.06, q, 'faixa') * e]
  }, opcoes)
}
/** Vapor escapando: agudo, com pequenas falhas. */
const vapor = (quando, dura, env, opcoes) => {
  const [a, b, c] = [filtro(), filtro(), filtro()]
  tocar(quando, dura, (t) => b(a(chiado(), 2600, 0.7, 'alto'), 7200, 0.9) * env(t / dura) * (0.72 + 1.6 * abs(c(chiado(), 24))), opcoes)
}
const bumbo = (quando, forca = 1) => {
  let fase = 0
  tocar(quando, 0.42, (t) => {
    fase += (47 + 118 * exp(-t * 34) + 420 * exp(-t * 260)) / SR
    return tanh(sin(TAU * fase) * 1.9) * exp(-t * 7.6) * (1 - exp(-t * 2600)) + chiado() * 0.22 * exp(-t * 420)
  }, { em: 'bateria', ganho: 0.6 * forca })
}
const palma = (quando, forca = 1) => {
  const [a, b, c, d] = [filtro(), filtro(), filtro(), filtro()]
  tocar(quando - 0.004, 0.32, (t) => {
    let e = exp(-max(0, t - 0.024) * 21) * (t > 0.024 ? 1 : 0)
    for (const s of [0, 0.011]) if (t >= s && t < s + 0.011) e = max(e, exp(-(t - s) * 240) * 0.9)
    return [b(a(chiado(), 1500, 0.9, 'faixa'), 700, 0.7, 'alto') * e, d(c(chiado(), 1620, 0.9, 'faixa'), 700, 0.7, 'alto') * e]
  }, { em: 'bateria', ganho: 0.7 * forca, sala: 0.24 })
}
const prato = (quando, forca = 1, aberto = false) => {
  const [f, g] = [filtro(), filtro()]
  const tons = [2.05, 3.04, 3.7, 5.23, 5.4, 8].map((x) => x * 1030)
  tocar(quando, aberto ? 0.26 : 0.09, (t) => {
    let m = 0
    for (const hz of tons) m += (t * hz) % 1 < 0.5 ? 1 : -1
    return g(f(m * 0.09 + chiado() * 0.6, 8200, 0.8, 'alto'), 13500) * exp(-t * (aberto ? 15 : 62)) * (1 - exp(-t * 4000))
  }, { em: 'bateria', ganho: 0.36 * forca, lado: 0.22 })
}
const baixo = (quando, n, dura, acento = 1) => {
  const f = filtro()
  let [a, b] = [0, 0]
  const hz = nota(n)
  tocar(quando, dura, (t) => {
    a = (a + hz / SR) % 1
    b = (b + (hz * 1.006) / SR) % 1
    const e = min(1, t * 400) * (0.62 + 0.38 * exp(-t * 9))
    const v = f(serra(a, hz / SR) * 0.6 + serra(b, hz / SR) * 0.4, 190 + (700 + 900 * acento) * exp(-t * 9), 1.5)
    return tanh((v * 1.7 + sin(TAU * a) * 0.55) * 0.95) * e
  }, { em: 'grave', ganho: 0.4 })
}
const dedilhado = (quando, n, forca, aberto, lado = 0) => {
  const f = filtro()
  let [a, b] = [acaso(), acaso()]
  const hz = nota(n)
  tocar(quando, 0.5, (t) => {
    a = (a + (hz * 1.003) / SR) % 1
    b = (b + (hz * 0.997) / SR) % 1
    return f(serra(a, hz / SR) + serra(b, hz / SR), 320 + aberto * exp(-t * 17), 1.7) * 0.5 * exp(-t * 8.5) * (1 - exp(-t * 1500))
  }, { em: 'musica', ganho: 0.27 * forca, lado, sala: 0.25, eco: 0.5 })
}
const colchao = (quando, dura, notas, ganho, hz, { ataque = 0.04, solta = 0.25, em = 'musica' } = {}) => {
  const vozes = notas.flatMap((n) => [-0.11, -0.045, 0.03, 0.12].map((d, i) => ({ f: acaso(), hz: nota(n + d), l: i % 2 ? 0.85 : 0.35, r: i % 2 ? 0.35 : 0.85 })))
  const [fl, fr] = [filtro(), filtro()]
  tocar(quando, dura + solta, (t) => {
    let [l, r] = [0, 0]
    for (const v of vozes) {
      v.f = (v.f + v.hz / SR) % 1
      const s = serra(v.f, v.hz / SR)
      l += s * v.l
      r += s * v.r
    }
    const e = min(1, t / ataque) * min(1, max(0, (dura + solta - t) / solta)) / Math.sqrt(vozes.length)
    const c = hz(quando + t)
    return [fl(l, c, 0.8) * e, fr(r, c, 0.8) * e]
  }, { em, ganho, sala: 0.3 })
}
const sino = (quando, n, ganho, dura = 1.4, opcoes = {}) => {
  const hz = nota(n)
  tocar(quando, dura, (t) => (sin(TAU * hz * t + 1.9 * exp(-t * 9) * sin(TAU * hz * 3.5 * t)) + 0.35 * sin(TAU * hz * 2 * t) * exp(-t * 5)) * exp(-t * 5 / dura) * (1 - exp(-t * 1800)),
    { ganho, sala: 0.55, eco: 0.25, ...opcoes })
}
/** Estalido curto e afinado: toque na tela, tecla, passo do controle. */
const estalo = (quando, hz, ganho, dura = 0.03, opcoes = {}) => {
  const f = filtro()
  tocar(quando, dura * 3, (t) => (sin(TAU * (hz * t - hz * 0.35 * (1 - exp(-t * 60)) / 60)) * exp(-t / dura * 2.4) + f(chiado(), hz * 2.2, 1.1, 'faixa') * 0.7 * exp(-t * 330)) * (1 - exp(-t * 5000)), { ganho, sala: 0.12, ...opcoes })
}
const toque = (quando) => { estalo(quando, 880, 0.34, 0.05); estalo(quando + 0.055, 1320, 0.2, 0.06); abafo(quando, { ganho: 0.35 }) }
const obturador = (quando) => {
  for (const [d, g] of [[0, 1], [0.052, 0.8]]) {
    const f = filtro()
    tocar(quando + d, 0.05, (t) => f(chiado(), 3300, 0.9, 'faixa') * exp(-t * 130), { ganho: 0.75 * g, sala: 0.15 })
    estalo(quando + d, 420, 0.22 * g, 0.02)
  }
}

/* ================================================================ arranjo · ré menor, uma batida = 0,5 s */
const [D1, F1, Bb1, C2] = [26, 29, 34, 36]
const PAUSA = T.enviar // o ritmo para no toque de enviar…
const FIM = T.nome[0] // …e a pancada final entra com o nome

const compor = () => {
  /* ---------- 0 a 4 s: a usina, a olho nu ---------- */
  metal(0, nota(D1 + 24), 2.6, { ganho: 0.34, sala: 0.9 }, 0.8)
  impacto(0, 0.62, D1, 1.5)
  colchao(0, 3.93, [D1 + 12, D1 + 19, D1 + 24], 0.2, (t) => 170 + 90 * sin(t * 1.7) + 1500 * faixa(t, 2.2, 3.93) ** 2.4, { ataque: 0.25, solta: 0.02, em: 'filme' })
  vapor(0, 3.93, (k) => 0.35 + 0.65 * k ** 3, { ganho: 0.05, lado: -0.35 })
  metal(T.naoVe, nota(D1 + 19), 2, { ganho: 0.26, sala: 0.9 }, 0.7)
  impacto(T.naoVe, 0.34, D1, 1)
  // o metal estala conforme aquece, cada vez mais depressa
  for (let t = 0.5, passo = 0.5; t < 3.9; t += passo) {
    passo = t < 2 ? 0.5 : t < 3 ? 0.25 : t < 3.5 ? 0.125 : 0.0625
    metal(t, 2300 + 500 * acaso(), 0.05, { ganho: 0.1 + 0.12 * faixa(t, 2, 3.9), lado: acaso() * 1.2 - 0.6, sala: 0.25 }, 0.6)
  }
  subida(2.3, 3.93, 0.3)

  /* ---------- 4 a 6 s: a câmera térmica ---------- */
  varredura(...T.desce, 1, 0.3)
  impacto(4, 1, D1, 1.9)
  colchao(4, 3.6, [D1 + 12, D1 + 24, D1 + 31, D1 + 36], 0.24, (t) => 420 + 900 * (0.5 + 0.5 * cos(TAU * 2 * t)) ** 2, { ataque: 0.01, solta: 0.05, em: 'filme' })
  for (let i = 0; i < 28; i++) if ([1, 0, 1, 1, 0, 1, 1, 0][i % 8]) baixo(4 + i * 0.125, i % 8 === 6 ? D1 + 24 : D1 + 12, 0.11, 0.7)
  for (const t of [T.mira, T.mira + 0.09]) sino(t, t === T.mira ? 81 : 86, 0.13, 0.3)
  vento(T.viagem[0] - 0.05, 1.05, [240, 1900, 300], { pico: 0.5, q: 0.9, ganho: 0.85, lado: (t) => entre(0.8, -0.8, suave(t / 1.05)), sala: 0.2 })

  /* ---------- 6 a 8 s: a lã abafa ---------- */
  const desce = [74, 72, 70, 69, 67, 65, 64, 62]
  for (let n = 0; n < 8; n++) {
    abafo(horaDaLa(n), { ganho: 0.95, lado: entre(-0.45, 0.35, n / 7), sala: 0.1 })
    dedilhado(horaDaLa(n), desce[n], 1.5 * (1 - n * 0.09), 2600 * exp(-n * 0.34), entre(-0.3, 0.3, n / 7))
  }

  /* ---------- 8 a 10 s: o alumínio ---------- */
  varredura(...T.sobe, -1, 0.26)
  impacto(8, 0.7, Bb1, 1.2)
  colchao(8, 2, [58, 62, 65, 69, 72], 0.31, () => 3600)
  for (let i = 0; i < 16; i++) if ([1, 0, 0, 1, 0, 0, 1, 0, 0, 0, 1, 0, 1, 0, 1, 0][i]) baixo(8 + i * 0.125, Bb1, 0.12, 1)
  const sobe = [74, 77, 79, 81, 84, 86]
  for (let n = 2; n < 8; n++) {
    chapa(horaDaChapa(n), nota(sobe[n - 2] - 12), { ganho: 0.42, lado: entre(-0.55, 0.45, (n - 2) / 5), sala: 0.35 })
    for (const d of [0.25, 0.375]) for (let k = 0; k < 3; k++) estalo(horaDaChapa(n) + d - k * 0.017, 2900, 0.07, 0.006, { lado: 0.3 })
  }
  abafo(T.jaqueta, { ganho: 0.8, sala: 0.3 })
  for (const d of [0.12, 0.2]) metal(T.jaqueta + d, 1750, 0.09, { ganho: 0.16, lado: 0.3, sala: 0.3 }, 0.7)

  /* ---------- 10 a 12 s: respira. O número pousa e vira o título do site ---------- */
  impacto(10, 0.42, C2, 1.4)
  colchao(10, 1.96, [60, 64, 67, 74], 0.3, (t) => 900 + 2600 * faixa(t, 10.4, 12) ** 2, { ataque: 0.02 })
  sino(10.6, 84, 0.17)
  sino(10.72, 79, 0.1)
  for (let i = 4; i < 16; i++) dedilhado(10 + i * 0.125, [60, 67, 72, 76][i % 4], 0.3 + 0.045 * i, 500 + i * 190, i % 2 ? 0.4 : -0.4)
  for (let i = 0; i < 8; i++) prato(11 + i * 0.125, 0.25 + i * 0.08)
  subida(11.1, 11.95, 0.2)

  /* ---------- 12 a 26 s: o site ---------- */
  impacto(12, 0.75, D1, 1.4)
  vento(11.9, 1, [2600, 700, 180], { pico: 0.22, q: 0.8, ganho: 0.8, sala: 0.2 })
  const acordes = [ // um compasso (2 s) cada: ré menor, si bemol, fá, dó, ré menor, si bemol, dó
    [12, D1 + 12, [62, 65, 69, 76]], [14, Bb1, [58, 62, 65, 72]], [16, F1 + 12, [60, 65, 69, 72]], [18, C2, [60, 64, 67, 74]],
    [20, D1 + 12, [62, 65, 69, 76]], [22, Bb1, [58, 62, 65, 74]], [24, C2, [60, 64, 67, 76]],
  ]
  const claro = (t) => entre(1100, 4800, suave(faixa(t, T.toque, T.toque + 0.8))) * (1 - 0.45 * faixa(t, PAUSA, FIM)) // liga a câmera, a música abre
  for (const [t0, raiz, notas] of acordes) {
    const dura = min(2, PAUSA - t0)
    const calmo = t0 === T.fotos[0] // nas obras, a música respira
    colchao(t0, dura, notas, calmo ? 0.36 : 0.29, claro, { solta: 0.08 })
    for (let i = 0; i < dura * 8; i++) {
      const t = t0 + i * 0.125
      if ([1, 0, 0, 1, 0, 0, 1, 0, 1, 0, 0, 1, 0, 1, 1, 0][i]) baixo(t, raiz + (i === 13 ? 12 : 0), 0.12, t > T.toque ? 1 : 0.4)
      const arpejo = [0, 2, 1, 3, 2, 0, 3, 1][i % 8]
      dedilhado(t, notas[arpejo] + (i % 16 > 11 ? 12 : 0), i % 4 === 0 ? 0.95 : 0.6, claro(t) * 0.9, i % 2 ? 0.5 : -0.5)
      if (!calmo || i % 4 === 2) prato(t, i % 4 === 2 ? 0.85 : i % 2 ? 0.28 : 0.42, i % 8 === 6)
    }
  }

  /* o que se ouve do site */
  vento(T.topo[0], 0.75, [500, 1700, 500], { pico: 0.55, ganho: 0.4 })
  toque(T.toque)
  varredura(T.toque + 0.02, T.toque + 0.82, 1, 0.16)
  vento(T.calculadora[0], 0.6, [400, 1900, 500], { pico: 0.6, ganho: 0.45 })
  for (let g = 185, antes = T.arrasto[0]; g <= 320; g += 5) { // um estalido a cada 5 °C, subindo com a temperatura
    let t = antes
    while (180 + 140 * suave(faixa(t, ...T.arrasto)) < g - 2.5 && t < T.arrasto[1]) t += 0.001
    antes = t
    estalo(t, entre(900, 2500, (g - 180) / 140), 0.15, 0.008, { lado: entre(-0.3, 0.3, (g - 180) / 140) })
  }
  vento(T.total[0], 0.36, [500, 2300, 700], { pico: 0.7, ganho: 0.42 })
  impacto(17.25, 0.4, F1, 0.8)
  sino(17.25, 84, 0.13)
  T.servicos.forEach((t, i) => {
    vento(t - 0.24, 0.36, [600, 2600, 700], { pico: 0.68, ganho: 0.46, lado: i % 2 ? 0.35 : -0.35 })
    abafo(t, { ganho: 0.42 })
    metal(t, nota([72, 74, 76, 79, 81, 86][i]), 0.2, { ganho: 0.11, sala: 0.4 }, 0.5)
  })
  vento(T.mapa[0] - 0.24, 0.36, [600, 2400, 700], { pico: 0.68, ganho: 0.4 })
  vapor(T.mapa[0], T.mapa[1] - T.mapa[0] + 0.1, (k) => sin(Math.PI * min(1, k)) ** 0.7, { ganho: 0.16, lado: (t) => entre(0.4, -0.2, limitar(t)) })
  for (const [i, n] of [74, 77, 81, 86, 89].entries()) sino(entre(...T.mapa, 0.06 + i * 0.21), n, 0.12, 0.7)
  for (const t of T.fotos) { vento(t - 0.24, 0.34, [600, 2400, 700], { pico: 0.68, ganho: 0.36 }); obturador(t) }
  vento(T.pedido - 0.36, 0.46, [500, 2100, 600], { pico: 0.7, ganho: 0.42 })
  T.campos.forEach((t, i) => { estalo(t, 1150 + i * 130, 0.24, 0.016); estalo(t, 260, 0.2, 0.02) })
  toque(T.enviar)
  { // o pedido sai voando
    let fase = 0
    tocar(T.enviar + 0.05, 0.24, (t) => { fase += entre(420, 1900, (t / 0.24) ** 1.6) / SR; return sin(TAU * fase) * sin(Math.PI * t / 0.24) }, { ganho: 0.16, sala: 0.4 })
  }
  sino(T.enviar + 0.25, 84, 0.14, 0.8)
  subida(FIM - 0.75, FIM - 0.04, 0.24)

  /* ---------- 26 a 30 s: o nome esquenta ---------- */
  impacto(FIM, 1, F1, 2.2)
  vapor(FIM, 1.7, (k) => min(1, k * 9) * (1 - k) ** 0.8, { ganho: 0.42, lado: (t) => entre(-0.85, 0.85, faixa(t, 0, T.nome[1] - T.nome[0])), sala: 0.3 })
  colchao(FIM, 3.1, [53, 60, 65, 69, 72, 79], 0.36, (t) => 5200 * exp(-(t - FIM) * 0.55) + 500, { ataque: 0.01, solta: 0.85 })
  baixo(FIM, F1 + 12, 0.9, 1)
  for (let i = 0; i < 10; i++) dedilhado(FIM + i * 0.125, [65, 69, 72, 77, 79, 77, 81, 84, 89, 91][i], 0.9 - i * 0.03, 4200, i % 2 ? 0.5 : -0.5)
  impacto(T.anuncio, 0.42, F1, 1.1)
  for (const n of [65, 69, 72]) dedilhado(T.anuncio, n, 1, 3600)
  bumbo(T.bio, 0.6)
  sino(T.bio, 84, 0.2, 2)
  sino(T.bio + 0.125, 89, 0.17, 2)
}

/** Ar e tom subindo até uma virada; corta um instante antes, e é esse silêncio que dá força à pancada. */
function subida(de, ate, ganho) {
  const dura = ate - de
  const [a, b, c] = [filtro(), filtro(), filtro()]
  let [f1, f2] = [0, 0]
  tocar(de, dura, (t) => {
    const k = t / dura
    const hz = nota(entre(50, 74, k ** 1.6))
    f1 = (f1 + hz / SR) % 1
    f2 = (f2 + (hz * 1.012) / SR) % 1
    const tom = c(serra(f1, hz / SR) + serra(f2, hz / SR), 300 + 3600 * k ** 2, 1.2) * 0.3
    const e = k ** 2.2
    return [(a(chiado(), 500 * 14 ** k, 0.9, 'alto') * 0.55 + tom) * e, (b(chiado(), 540 * 14 ** k, 0.9, 'alto') * 0.55 + tom) * e]
  }, { ganho, sala: 0.2 })
}
/** A linha da câmera: um zumbido elétrico que acompanha a altura dela na tela. sentido 1 desce, -1 sobe. */
function varredura(de, ate, sentido, ganho) {
  const dura = ate - de
  const f = filtro()
  let [a, b] = [0, 0]
  tocar(de, dura + 0.12, (t) => {
    const k = cubica(limitar(t / dura))
    const altura = sentido > 0 ? 1 - k : k
    const hz = 110 * 2 ** (altura * 1.6)
    a = (a + hz / SR) % 1
    b = (b + (hz * 2.005) / SR) % 1
    const e = min(1, t / 0.03) * (1 - faixa(t, dura - 0.05, dura + 0.12))
    return (f(serra(a, hz / SR) * 0.7 + serra(b, hz / SR) * 0.4 + chiado() * 0.9, 600 * 2 ** (altura * 3.6), 2.4, 'faixa') * (0.75 + 0.25 * sin(TAU * 60 * t))) * e
  }, { ganho: ganho * 2, sala: 0.3 })
}

const ritmo = () => {
  const bumbos = []
  const bate = (t, f) => { bumbos.push([t, f]); bumbo(t, f) }
  for (const t of [4, 4.5, 5, 5.5, 6, 6.5, 7]) bate(t, t < 6 ? 0.9 : 0.75)
  for (let t = 4.75; t < 6; t += 0.5) prato(t, 0.5, true)
  for (let t = 8; t < 10; t += 0.5) bate(t, 0.95)
  for (const t of [8.5, 9.5]) palma(t, 0.8)
  for (let t = 8.25; t < 10; t += 0.25) prato(t, 0.5, (t * 4) % 2 === 1)
  const calmo = (t) => t >= T.fotos[0] && t < T.pedido // nas obras, só o começo de cada tempo forte
  for (let t = 12; t < PAUSA; t += 0.5) if (!calmo(t) || t % 1 === 0) bate(t, 1)
  for (let t = 12.5; t < PAUSA; t += 1) palma(t, t < T.toque ? 0.6 : calmo(t) ? 0.7 : 0.95)
  for (const t of [15.875, 19.875, 23.75, 23.875]) palma(t, 0.5)
  for (let i = 0; i < 4; i++) palma(PAUSA + i * 0.125, 0.45 + i * 0.12) // virada para o final
  bate(FIM, 1)
  return bumbos
}

/* ================================================================ mixagem */
/** Transformada rápida de Fourier, no lugar. Serve só para a reverberação. */
const fourier = (re, im, volta = false) => {
  const n = re.length
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1
    for (; j & bit; bit >>= 1) j ^= bit
    j ^= bit
    if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]] }
  }
  for (let len = 2; len <= n; len <<= 1) {
    const meia = len >> 1
    const [c, s] = [new Float64Array(meia), new Float64Array(meia)]
    for (let k = 0; k < meia; k++) { const a = (volta ? TAU : -TAU) * k / len; c[k] = cos(a); s[k] = sin(a) }
    for (let i = 0; i < n; i += len) {
      for (let k = 0; k < meia; k++) {
        const [p, q] = [i + k, i + k + meia]
        const x = re[q] * c[k] - im[q] * s[k]
        const y = re[q] * s[k] + im[q] * c[k]
        re[q] = re[p] - x
        im[q] = im[p] - y
        re[p] += x
        im[p] += y
      }
    }
  }
  if (volta) for (let i = 0; i < n; i++) { re[i] /= n; im[i] /= n }
}
/** Um galpão de metal: 2,1 s de reverberação, com os agudos morrendo antes. */
const galpao = ([L, R]) => {
  let n = 1
  while (n < N + 2.4 * SR) n <<= 1
  // esquerda na parte real, direita na imaginária: um lado de cada vez no eco, os dois de uma vez na conta
  return [L, R].map((x) => {
    const [re, im, hr, hi] = Array.from({ length: 4 }, () => new Float64Array(n))
    re.set(x)
    const [f, g] = [filtro(), filtro()]
    const antes = round(0.016 * SR)
    for (let i = 0; i < 2.3 * SR; i++) {
      const t = i / SR
      hr[antes + i] = g(f(chiado(), 9500 * exp(-t * 1.9) + 900), 190, 0.7, 'alto') * exp(-t * 6.9 / 2.1) * min(1, t * 200) * 0.021
    }
    fourier(re, im)
    fourier(hr, hi)
    for (let i = 0; i < n; i++) { const a = re[i] * hr[i] - im[i] * hi[i]; im[i] = re[i] * hi[i] + im[i] * hr[i]; re[i] = a }
    fourier(re, im, true)
    return Float32Array.from(re.subarray(0, N))
  })
}
/** Eco de colcheia pontuada, que pula de um lado para o outro. */
const eco = ([L, R]) => {
  const d = round(0.375 * SR)
  const [oL, oR] = canal()
  const [a, b] = [filtro(), filtro()]
  for (let i = d; i < N; i++) {
    oL[i] = a(R[i - d] + oR[i - d] * 0.36, 3200)
    oR[i] = b(L[i - d] + oL[i - d] * 0.36, 3200)
  }
  return [oL, oR]
}
/** Volume percebido em LUFS (ITU-R BS.1770), o padrão das redes. */
const volume = (LR) => {
  const pesado = LR.map((x) => {
    const y = new Float32Array(N)
    let [x1, x2, y1, y2, u1, u2, v1, v2] = [0, 0, 0, 0, 0, 0, 0, 0]
    for (let i = 0; i < N; i++) {
      const s = 1.53512485958697 * x[i] - 2.69169618940638 * x1 + 1.19839281085285 * x2 + 1.69065929318241 * y1 - 0.73248077421585 * y2
      ;[x2, x1, y2, y1] = [x1, x[i], y1, s]
      const h = s - 2 * u1 + u2 + 1.99004745483398 * v1 - 0.99007225036621 * v2
      ;[u2, u1, v2, v1] = [u1, s, v1, h]
      y[i] = h
    }
    return y
  })
  const blocos = []
  for (let i = 0; i + 0.4 * SR <= N; i += 0.1 * SR) {
    let e = 0
    for (const y of pesado) for (let k = i; k < i + 0.4 * SR; k++) e += y[k] * y[k]
    blocos.push(e / (0.4 * SR))
  }
  const lufs = (l) => -0.691 + 10 * Math.log10(l.reduce((a, b) => a + b, 0) / l.length)
  const vivos = blocos.filter((e) => lufs([e]) > -70)
  const corte = lufs(vivos) - 10
  return lufs(vivos.filter((e) => lufs([e]) > corte))
}
/** Segura os picos antes que eles passem do teto, sem distorcer. */
const limitador = ([L, R], teto) => {
  const olha = round(0.004 * SR)
  const alvo = new Float32Array(N + olha).fill(1)
  for (let i = 0; i < N; i++) { const p = max(abs(L[i]), abs(R[i])); if (p > teto) alvo[i] = teto / p }
  // o menor ganho dentro da janela, alisado: chega antes do pico e solta devagar
  const janela = []
  let g = 1
  const ganho = new Float32Array(N)
  for (let i = 0; i < N + olha; i++) {
    while (janela.length && alvo[janela.at(-1)] >= alvo[i]) janela.pop()
    janela.push(i)
    if (janela[0] <= i - olha) janela.shift()
    const m = alvo[janela[0]]
    g = m < g ? g + (m - g) * 0.03 : g + (m - g) * 0.00012
    if (i >= olha) ganho[i - olha] = min(g, 1)
  }
  return [L, R].map((x) => x.map((v, i) => limitar(v * ganho[i], -teto, teto)))
}

export const gravarTrilha = (arquivo) => {
  compor()
  const bumbos = ritmo()

  // a música abre espaço para o bumbo
  const espaco = new Float32Array(N).fill(1)
  for (const [t, f] of bumbos) {
    for (let i = round(t * SR), u = 0; u < 0.36 && i < N; i++, u += 1 / SR) espaco[i] = min(espaco[i], 1 - 0.68 * f * min(1, u * 250) * exp(-u * 9.5))
  }
  // a música abafa conforme a lã se fecha e reabre quando a linha da câmera sobe
  const abre = (t) => (t < 7.6 ? 16000 * (280 / 16000) ** suave(faixa(t, 6, 7.4)) : 280 * (16000 / 280) ** suave(faixa(t, 7.6, 8)))
  const fecha = [filtro(), filtro()]
  const saida = canal()
  const [ambiente, repete] = [galpao(mesa.sala), eco(mesa.eco)]
  const graves = [filtro(), filtro()]
  for (let i = 0; i < N; i++) {
    const t = i / SR
    const fim = 1 - suave(faixa(t, DURACAO - 0.7, DURACAO - 0.02))
    for (let c = 0; c < 2; c++) {
      const musica = (mesa.musica[c][i] + mesa.filme[c][i] + repete[c][i] * 0.34) * espaco[i] + mesa.grave[c][i] * (0.35 + 0.65 * espaco[i])
      const v = fecha[c](musica, abre(t), 0.75) + mesa.bateria[c][i] + mesa.efeito[c][i] + ambiente[c][i] * (0.55 + 0.45 * espaco[i])
      saida[c][i] = graves[c](v, 32, 0.7, 'alto') * fim
    }
  }

  // volume das redes: -14 LUFS, picos abaixo de -1,5 dB
  const teto = 10 ** (-1.6 / 20)
  let ganho = 10 ** ((-14 - volume(saida)) / 20)
  let pronta
  for (let i = 0; i < 4; i++) {
    pronta = limitador(saida.map((x) => x.map((v) => tanh(v * ganho * 0.8) / 0.8)), teto)
    const falta = -14 - volume(pronta)
    if (abs(falta) < 0.05) break
    ganho *= 10 ** (falta / 20)
  }

  const b = Buffer.alloc(44 + N * 6)
  b.write('RIFF', 0); b.writeUInt32LE(36 + N * 6, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16)
  b.writeUInt16LE(1, 20); b.writeUInt16LE(2, 22); b.writeUInt32LE(SR, 24); b.writeUInt32LE(SR * 6, 28); b.writeUInt16LE(6, 32); b.writeUInt16LE(24, 34)
  b.write('data', 36); b.writeUInt32LE(N * 6, 40)
  for (let i = 0, p = 44; i < N; i++) for (let c = 0; c < 2; c++, p += 3) b.writeIntLE(round(limitar(pronta[c][i], -1, 1) * 8388607), p, 3)
  writeFileSync(arquivo, b)
  return { lufs: volume(pronta) }
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const inicio = Date.now()
  const { lufs } = gravarTrilha(process.argv[2] ?? 'trilha.wav')
  console.log(`${process.argv[2] ?? 'trilha.wav'}: ${lufs.toFixed(1)} LUFS, em ${((Date.now() - inicio) / 1000).toFixed(1)} s`)
}
