const EMULADO = /swiftshader|llvmpipe|softpipe|basic render/i

/** WebGL2, desde que seja na placa de vídeo: emulado no processador ele travaria a página, e as imagens prontas servem melhor. */
export const abrir = (canvas, opcoes) => {
  const gl = canvas.getContext('webgl2', {
    alpha: false, antialias: false, depth: false, stencil: false, failIfMajorPerformanceCaveat: true, ...opcoes,
  })
  if (!gl) return null
  // o Chrome esconde o nome atrás da extensão; o Firefox responde direto
  let nome = gl.getParameter(gl.RENDERER)
  if (/^webkit/i.test(nome)) nome = gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info')?.UNMASKED_RENDERER_WEBGL ?? gl.RENDERER)
  return EMULADO.test(nome) ? null : gl
}

/** Manda compilar e segue em frente. O programa só pode ser usado depois de `esperar`. */
export const compilar = (gl, vs, fs) => {
  const p = gl.createProgram()
  for (const [tipo, fonte] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
    const s = gl.createShader(tipo)
    gl.shaderSource(s, fonte)
    gl.compileShader(s)
    gl.attachShader(p, s)
  }
  gl.linkProgram(p)
  return p
}

const pausa = (ms) => new Promise((r) => setTimeout(r, ms))

/**
 * Espera a compilação sem travar a página e devolve cada programa com os seus uniforms.
 * Qualquer pergunta à GPU fica na fila atrás dos comandos já enviados e segura o JavaScript até lá;
 * a cerca é a única que se consulta sem esperar.
 */
export const esperar = async (gl, programas) => {
  const ext = gl.getExtension('KHR_parallel_shader_compile')
  const cerca = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0)
  gl.flush()
  const pronto = () => gl.clientWaitSync(cerca, 0, 0) !== gl.TIMEOUT_EXPIRED
  const compilado = () => !ext || programas.every((p) => gl.getProgramParameter(p, ext.COMPLETION_STATUS_KHR))
  for (const etapa of [pronto, compilado]) while (!gl.isContextLost() && !etapa()) await pausa(12)
  if (gl.isContextLost()) throw new Error('a placa de vídeo caiu durante a compilação')
  gl.deleteSync(cerca)
  return programas.map((p) => {
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
      const erros = gl.getAttachedShaders(p).map((s) => gl.getShaderInfoLog(s)).filter(Boolean).join('\n')
      throw new Error(`sombreador: ${gl.getProgramInfoLog(p)}\n${erros}`)
    }
    const u = {}
    const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS)
    for (let i = 0; i < n; i++) {
      const { name } = gl.getActiveUniform(p, i)
      u[name.replace('[0]', '')] = gl.getUniformLocation(p, name)
    }
    return { p, u }
  })
}
