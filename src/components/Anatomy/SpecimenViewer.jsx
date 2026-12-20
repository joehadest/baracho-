import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'

/**
 * Inspetor 3D WebGL em tempo real (carregado sob demanda via React.lazy).
 * Exibe a curva industrial isolada de 90° modelada no Blender (/models/baracho-assembly.glb)
 * com iluminação de estúdio calibrada (PMREM + luzes chave/recorte vermelho).
 */
const SpecimenViewer = ({ onExit }) => {
  const hostRef = useRef(null)
  const controlsRef = useRef(null)
  const cameraRef = useRef(null)
  const modelRef = useRef(null)
  const [status, setStatus] = useState('loading') // loading | ready | error
  const [wireframe, setWireframe] = useState(false)
  const [autoSpin, setAutoSpin] = useState(true)
  const autoSpinRef = useRef(true)

  useEffect(() => {
    autoSpinRef.current = autoSpin
  }, [autoSpin])

  useEffect(() => {
    const model = modelRef.current
    if (!model) return
    model.traverse((obj) => {
      if (obj.isMesh && obj.material) {
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material]
        mats.forEach((m) => {
          m.wireframe = wireframe
          m.needsUpdate = true
        })
      }
    })
  }, [wireframe])

  useEffect(() => {
    const host = hostRef.current
    if (!host) return

    let renderer
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' })
    } catch {
      setStatus('error')
      return
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
    renderer.toneMapping = THREE.ACESFilmicToneMapping
    renderer.toneMappingExposure = 1.15
    renderer.outputColorSpace = THREE.SRGBColorSpace
    renderer.domElement.className = 'block h-full w-full cursor-grab active:cursor-grabbing'
    host.appendChild(renderer.domElement)

    const scene = new THREE.Scene()

    // Ambiente metálico de estúdio sem HDR externo
    const pmrem = new THREE.PMREMGenerator(renderer)
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture
    scene.environment = envTex
    scene.environmentIntensity = 0.85

    // Iluminação arquitetônica calibrada para a paleta Baracho
    const key = new THREE.DirectionalLight(0xfff1e0, 2.4)
    key.position.set(-4, 5, 4)
    scene.add(key)

    const fill = new THREE.DirectionalLight(0xc4d8ff, 1.1)
    fill.position.set(5, 2, 3)
    scene.add(fill)

    const rim = new THREE.PointLight(0xe31e24, 14, 14, 1.8)
    rim.position.set(2.8, 1.2, -3.2)
    scene.add(rim)

    const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 50)
    camera.position.set(2.25, 1.45, 2.65)
    cameraRef.current = camera

    const controls = new OrbitControls(camera, renderer.domElement)
    controls.enableDamping = true
    controls.dampingFactor = 0.06
    controls.enablePan = false
    controls.minDistance = 1.65
    controls.maxDistance = 5.2
    controls.target.set(0, 0, 0)
    controls.update()
    controlsRef.current = controls

    const onStartInteract = () => {
      autoSpinRef.current = false
      setAutoSpin(false)
    }
    controls.addEventListener('start', onStartInteract)

    const resize = () => {
      const r = host.getBoundingClientRect()
      const w = Math.max(1, Math.round(r.width))
      const h = Math.max(1, Math.round(r.height))
      camera.aspect = w / h
      camera.updateProjectionMatrix()
      renderer.setSize(w, h, false)
    }
    resize()
    const ro = new ResizeObserver(resize)
    ro.observe(host)

    let cancelled = false
    const loader = new GLTFLoader()
    loader.load(
      '/models/baracho-assembly.glb',
      (gltf) => {
        if (cancelled) return
        const root = gltf.scene
        // Ajusta escala normalizada para caber perfeitamente no enquadramento
        const box = new THREE.Box3().setFromObject(root)
        const size = new THREE.Vector3()
        const center = new THREE.Vector3()
        box.getSize(size)
        box.getCenter(center)
        const maxDim = Math.max(size.x, size.y, size.z) || 1
        const scale = 2.05 / maxDim
        root.scale.setScalar(scale)
        root.position.sub(center.multiplyScalar(scale))
        root.rotation.set(0.35, -0.55, 0.18)

        // Calibra nitidez metálica para o WebGL
        root.traverse((obj) => {
          if (obj.isMesh && obj.material) {
            obj.material.envMapIntensity = 1.25
          }
        })

        modelRef.current = root
        scene.add(root)
        setStatus('ready')
      },
      undefined,
      () => {
        if (!cancelled) setStatus('error')
      }
    )

    let rafId = 0
    let lastTime = performance.now()
    const tick = (now) => {
      rafId = requestAnimationFrame(tick)
      const dt = Math.min((now - lastTime) / 1000, 0.05)
      lastTime = now
      if (modelRef.current && autoSpinRef.current) {
        modelRef.current.rotation.y += dt * 0.34
      }
      controls.update()
      renderer.render(scene, camera)
    }
    rafId = requestAnimationFrame(tick)

    return () => {
      cancelled = true
      cancelAnimationFrame(rafId)
      ro.disconnect()
      controls.removeEventListener('start', onStartInteract)
      controls.dispose()
      if (modelRef.current) {
        modelRef.current.traverse((obj) => {
          if (obj.isMesh) {
            obj.geometry?.dispose()
            const mats = Array.isArray(obj.material) ? obj.material : [obj.material]
            mats.forEach((m) => m?.dispose())
          }
        })
      }
      envTex.dispose()
      pmrem.dispose()
      renderer.dispose()
      renderer.domElement.remove()
    }
  }, [])

  const resetView = () => {
    const cam = cameraRef.current
    const ctrl = controlsRef.current
    if (cam && ctrl) {
      cam.position.set(2.25, 1.45, 2.65)
      ctrl.target.set(0, 0, 0)
      ctrl.update()
    }
    setAutoSpin(true)
  }

  return (
    <div className="relative h-full w-full overflow-hidden bg-ink-950">
      <div ref={hostRef} className="absolute inset-0" aria-label="Modelo 3D interativo de curva industrial isolada" />

      {status === 'loading' && (
        <div className="pointer-events-none absolute inset-0 grid place-items-center bg-ink-950/80">
          <p className="font-mono text-xs tracking-[0.22em] text-zinc-400 uppercase">Carregando peça 3D (GLB)…</p>
        </div>
      )}

      {status === 'error' && (
        <div className="absolute inset-0 grid place-items-center p-6 text-center">
          <div>
            <p className="font-mono text-xs tracking-[0.2em] text-brand-400 uppercase">WebGL indisponível</p>
            <button type="button" onClick={onExit} className="btn btn-ghost mt-4 text-xs uppercase">
              Voltar à sequência
            </button>
          </div>
        </div>
      )}

      {/* Controles técnicos flutuantes no rodapé do palco */}
      <div className="absolute inset-x-3 bottom-3 flex flex-wrap items-center justify-between gap-2">
        <span className="hidden border border-line bg-ink-950/85 px-2.5 py-1.5 font-mono text-[0.6rem] tracking-[0.18em] text-zinc-400 uppercase backdrop-blur-sm sm:inline-block">
          Arraste para orbitar · Scroll para aproximar
        </span>

        <div className="ml-auto flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setWireframe((w) => !w)}
            aria-pressed={wireframe}
            className={`rounded-[2px] border px-2.5 py-1.5 font-mono text-[0.62rem] tracking-[0.16em] uppercase backdrop-blur-sm transition ${
              wireframe
                ? 'border-brand-500 bg-brand-500 text-white'
                : 'border-line-strong bg-ink-950/85 text-zinc-300 hover:border-white/40 hover:text-white'
            }`}
          >
            Malha
          </button>
          <button
            type="button"
            onClick={resetView}
            className="rounded-[2px] border border-line-strong bg-ink-950/85 px-2.5 py-1.5 font-mono text-[0.62rem] tracking-[0.16em] text-zinc-300 uppercase backdrop-blur-sm transition hover:border-white/40 hover:text-white"
          >
            Resetar
          </button>
          <button
            type="button"
            onClick={onExit}
            className="rounded-[2px] border border-brand-500/70 bg-ink-950/90 px-2.5 py-1.5 font-mono text-[0.62rem] tracking-[0.16em] text-brand-400 uppercase backdrop-blur-sm transition hover:bg-brand-500 hover:text-white"
          >
            Sequência
          </button>
        </div>
      </div>
    </div>
  )
}

export default SpecimenViewer
