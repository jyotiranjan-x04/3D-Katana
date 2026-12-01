"use client"
import { ContactShadows, Environment, Lightformer, OrbitControls } from "@react-three/drei"
import { Canvas, useFrame, useThree } from "@react-three/fiber"
import { Suspense, useEffect, useMemo, useRef, useState } from "react"
import * as THREE from "three"
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib"
import { artist, katana, modelStats, Part, parts } from "@/lib/content"
import { rig, useGallery } from "@/lib/store"
import { KatanaModel, useKatanaModel } from "../scene/katanaModel"

const S = 2.2 // display scale of the model in the viewer

type Look = "final" | "clay"
type Els = React.RefObject<Record<string, HTMLButtonElement | null>>

const clay = new THREE.MeshStandardMaterial({ color: "#a29d98", roughness: 0.62, metalness: 0, side: THREE.DoubleSide })

// On wide screens the info panel sits on the right, so the model is framed to its left; on phones it sits above the panel.
// The camera distance is worked out from the screen shape so the whole katana (≈2.4 m wide at this scale) fits.
const HALF_FOV = Math.tan(THREE.MathUtils.degToRad(35 / 2))
const wide = (aspect: number) => aspect >= 1.2
function homeDistance(aspect: number) {
  const usable = wide(aspect) ? 0.64 : 0.92 // share of the width left beside the info panel
  return 1.3 / (HALF_FOV * aspect * usable)
}
function homeTarget(aspect: number) {
  const d = homeDistance(aspect)
  // shift the framing so the model centres in the free space left of the panel (desktop) or above it (phones)
  return wide(aspect)
    ? new THREE.Vector3(0.26 * d * HALF_FOV * aspect, 0.55, 0)
    : new THREE.Vector3(0, 0.55 - 0.28 * d * HALF_FOV, 0)
}
function homeCamera(aspect: number) {
  const d = homeDistance(aspect)
  return homeTarget(aspect).add(new THREE.Vector3(0.18 * d, 0.17 * d, d))
}

/* the katana, the anchors its HTML markers follow, and the apart / clay states */
function Model({ model, look, apart, els }: { model: KatanaModel; look: Look; apart: boolean; els: Els }) {
  const markers = useRef<Record<string, THREE.Group | null>>({})
  const camera = useThree((s) => s.camera)
  const size = useThree((s) => s.size)
  const v = useMemo(() => new THREE.Vector3(), [])

  useEffect(() => {
    model.meshes.forEach((m) => (m.material = look === "clay" ? clay : (m.userData.final as THREE.Material)))
  }, [look, model])

  useFrame((state, dt) => {
    model.blade.uniforms.uTime.value = state.clock.elapsedTime
    model.blade.uniforms.uGlint.value = 0.7
    // pulled apart: the sword rises off the stand and the saya slides forward, so each component reads on its own
    const k = apart ? 1 : 0
    const move = (o: THREE.Object3D | null, dx: number, dy: number, dz: number) => {
      if (!o) return
      const b = o.userData.base as THREE.Vector3
      const r = rig.reduced ? 1 : 1 - Math.exp(-6 * dt)
      o.position.x += (b.x + dx * k - o.position.x) * r
      o.position.y += (b.y + dy * k - o.position.y) * r
      o.position.z += (b.z + dz * k - o.position.z) * r
    }
    move(model.sword, 0, 0.16, 0)
    move(model.saya, 0, -0.02, -0.2)
    // markers ride along with their part
    parts.forEach((p) => {
      const g = markers.current[p.id]
      const o = p.on === "sword" ? model.sword : p.on === "saya" ? model.saya : model.stand
      if (!g || !o) return
      const b = o.userData.base as THREE.Vector3
      g.position.set(p.at[0] + o.position.x - b.x, p.at[1] + o.position.y - b.y, p.at[2] + o.position.z - b.z)
      // project the anchor to the screen and move its HTML marker there
      const el = els.current?.[p.id]
      if (!el) return
      g.getWorldPosition(v).project(camera)
      const hidden = v.z > 1
      el.style.transform = `translate(${((v.x + 1) / 2) * size.width}px, ${((1 - v.y) / 2) * size.height}px)`
      el.dataset.on = hidden ? "0" : "1"
    })
  })

  return (
    <group rotation-y={Math.PI} scale={S}>
      <primitive object={model.root} />
      {parts.map((p) => (
        <group key={p.id} ref={(g) => void (markers.current[p.id] = g)} position={p.at} />
      ))}
    </group>
  )
}

/* eases the camera to a part, or home, until the visitor takes over */
function Focus({
  model,
  selected,
  home,
  controls,
}: {
  model: KatanaModel
  selected: string | null
  home: number
  controls: React.RefObject<OrbitControlsImpl | null>
}) {
  const camera = useThree((s) => s.camera)
  const goal = useRef<{ target: THREE.Vector3; pos: THREE.Vector3 } | null>(null)

  useEffect(() => {
    const c = controls.current
    if (!c) return
    if (!selected) {
      const a = (camera as THREE.PerspectiveCamera).aspect
      goal.current = { target: homeTarget(a), pos: homeCamera(a) }
      return
    }
    const p = parts.find((x) => x.id === selected)!
    const o = p.on === "sword" ? model.sword : p.on === "saya" ? model.saya : model.stand
    const off = o ? o.position.clone().sub(o.userData.base as THREE.Vector3) : new THREE.Vector3()
    // model space → world: rotate half a turn about y, then scale
    const t = new THREE.Vector3(...p.at).add(off).applyAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI).multiplyScalar(S)
    const dir = camera.position.clone().sub(c.target).normalize()
    if (dir.z < 0.2) dir.set(dir.x * 0.6, Math.max(dir.y, 0.25), 0.75).normalize()
    goal.current = { target: t, pos: t.clone().add(dir.multiplyScalar(0.95)) }
  }, [selected, home, camera, controls, model])

  useEffect(() => {
    const c = controls.current
    if (!c) return
    const stop = () => (goal.current = null)
    c.addEventListener("start", stop)
    return () => c.removeEventListener("start", stop)
  }, [controls])

  useFrame((_, dt) => {
    const g = goal.current,
      c = controls.current
    if (!g || !c) return
    const r = rig.reduced ? 1 : 1 - Math.exp(-4 * dt)
    c.target.lerp(g.target, r)
    camera.position.lerp(g.pos, r)
    c.update()
    if (camera.position.distanceTo(g.pos) < 0.005) goal.current = null
  })
  return null
}

function ViewerScene(props: {
  look: Look
  apart: boolean
  spin: boolean
  selected: string | null
  home: number
  els: Els
  onGrab: () => void
}) {
  const model = useKatanaModel()
  const controls = useRef<OrbitControlsImpl | null>(null)
  const camera = useThree((s) => s.camera)
  useEffect(() => {
    camera.position.copy(homeCamera((camera as THREE.PerspectiveCamera).aspect)).add(new THREE.Vector3(0.8, 0.4, 1.2))
  }, [camera])

  return (
    <>
      <hemisphereLight args={["#ffe9e2", "#120d0e", 0.55]} />
      <spotLight
        position={[1.2, 4, 2.4]}
        angle={0.45}
        penumbra={0.8}
        intensity={70}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.0002}
        color="#fff2e8"
      />
      <spotLight position={[-2.5, 2, -2.5]} angle={0.6} penumbra={1} intensity={40} color="#ff9aa6" />
      <spotLight position={[0, 1.2, 3.5]} angle={0.6} penumbra={1} intensity={18} color="#ffe6dc" />
      <Environment resolution={256} environmentIntensity={0.8}>
        <Lightformer form="rect" intensity={3} color="#fff4ea" position={[0, 5, 0]} rotation-x={Math.PI / 2} scale={[6, 2, 1]} />
        <Lightformer form="rect" intensity={1.8} color="#ffd9c8" position={[-5, 2, 1]} rotation-y={Math.PI / 2} scale={[8, 1.2, 1]} />
        <Lightformer form="rect" intensity={1.4} color="#ffc2cb" position={[5, 2.5, -1]} rotation-y={-Math.PI / 2} scale={[8, 1, 1]} />
        <Lightformer form="ring" intensity={2} color="#ffffff" position={[0, 2, 6]} scale={2} />
      </Environment>
      <Model model={model} look={props.look} apart={props.apart} els={props.els} />
      <ContactShadows position={[0, 0.001, 0]} scale={4} blur={2.4} opacity={0.7} far={1.5} color="#000000" />
      <OrbitControls
        ref={controls}
        makeDefault
        enableDamping
        dampingFactor={0.08}
        minDistance={0.35}
        maxDistance={12}
        maxPolarAngle={Math.PI / 2 - 0.02}
        autoRotate={props.spin && !rig.reduced}
        autoRotateSpeed={0.7}
        onStart={props.onGrab}
      />
      <Focus model={model} selected={props.selected} home={props.home} controls={controls} />
    </>
  )
}

function Ready({ onReady }: { onReady: () => void }) {
  useEffect(() => onReady(), [onReady])
  return null
}

const Arrow = ({ left }: { left?: boolean }) => (
  <svg viewBox="0 0 20 20" aria-hidden="true" className={left ? "arrow arrow-left" : "arrow"}>
    <path d="M4 10h11M11 5.5 15.5 10 11 14.5" fill="none" stroke="currentColor" strokeWidth="1.6" />
  </svg>
)

export default function Viewer() {
  const close = useGallery((s) => s.closeViewer)
  const [look, setLook] = useState<Look>("final")
  const [apart, setApart] = useState(false)
  const [spin, setSpin] = useState(true)
  const [selected, setSelected] = useState<string | null>(null)
  const [home, setHome] = useState(0)
  const [ready, setReady] = useState(false)
  const closeBtn = useRef<HTMLButtonElement>(null)
  const els = useRef<Record<string, HTMLButtonElement | null>>({})
  const part: Part | undefined = useMemo(() => parts.find((p) => p.id === selected), [selected])

  useEffect(() => {
    const back = document.activeElement as HTMLElement | null
    closeBtn.current?.focus({ preventScroll: true })
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (useGallery.getState().viewer) close()
      }
    }
    window.addEventListener("keydown", onKey)
    return () => {
      window.removeEventListener("keydown", onKey)
      back?.focus?.({ preventScroll: true })
    }
  }, [close])

  const select = (id: string | null) => {
    setSelected(id)
    if (id) setSpin(false)
  }
  const stepPart = (d: 1 | -1) => {
    const i = parts.findIndex((p) => p.id === selected)
    select(parts[(i + d + parts.length) % parts.length].id)
  }

  return (
    <div className={ready ? "viewer ready" : "viewer"} role="dialog" aria-modal="true" aria-label={`${katana.name} in 3D`}>
      <div className="viewer-stage" data-scrolls>
        <Canvas
          shadows
          dpr={[1, 1.75]}
          gl={{ antialias: true, alpha: true }}
          camera={{ fov: 35, near: 0.05, far: 40 }}
          onCreated={({ gl }) => {
            gl.toneMapping = THREE.ACESFilmicToneMapping
            gl.toneMappingExposure = 1.05
          }}
        >
          <Suspense fallback={null}>
            <ViewerScene
              look={look}
              apart={apart}
              spin={spin}
              selected={selected}
              home={home}
              els={els}
              onGrab={() => setSpin(false)}
            />
            <Ready onReady={() => setReady(true)} />
          </Suspense>
        </Canvas>
        {/* part markers: plain buttons, moved each frame to their anchor on the model */}
        <div className="markers" aria-label="Parts of the katana">
          {parts.map((p) => (
            <button
              key={p.id}
              ref={(b) => void (els.current[p.id] = b)}
              type="button"
              className={selected === p.id ? "marker on" : "marker"}
              onClick={() => select(selected === p.id ? null : p.id)}
              aria-pressed={selected === p.id}
            >
              <i aria-hidden="true" />
              <span>{p.name}</span>
            </button>
          ))}
        </div>
      </div>

      <header className="v-head">
        <h2>
          <span className="v-kanji" lang="ja">
            {katana.kanji}
          </span>
          {katana.name}
        </h2>
        <p>
          Japanese katana · modelled in Blender by {artist.name}
        </p>
      </header>

      <button ref={closeBtn} type="button" className="v-close" onClick={close} aria-label="Close 3D view">
        <svg viewBox="0 0 20 20" aria-hidden="true">
          <path d="M5 5l10 10M15 5 5 15" stroke="currentColor" strokeWidth="1.6" />
        </svg>
      </button>

      <aside className="v-info panel" aria-live="polite">
        {part ? (
          <div className="v-part" key={part.id}>
            <span className="v-jp" lang="ja">
              {part.jp}
            </span>
            <h3>{part.name}</h3>
            <p>{part.text}</p>
            <div className="v-steps">
              <button type="button" className="link step" onClick={() => stepPart(-1)}>
                <Arrow left /> Previous part
              </button>
              <button type="button" className="link step" onClick={() => stepPart(1)}>
                Next part <Arrow />
              </button>
            </div>
          </div>
        ) : (
          <div className="v-part" key="overview">
            <h3>The model</h3>
            <p>
              {katana.name}, {katana.kanji}, means <em>{katana.meaning}</em>. Built as three separate objects (the sword, its
              saya and the stand) so the construction stays legible. Pick a marker to read about each part.
            </p>
            <dl className="facts">
              {modelStats.map(([k, v]) => (
                <div key={k}>
                  <dt>{k}</dt>
                  <dd>{v}</dd>
                </div>
              ))}
            </dl>
            <button type="button" className="link step" onClick={() => select(parts[0].id)}>
              Start the tour <Arrow />
            </button>
          </div>
        )}
      </aside>

      <div className="v-bar panel" role="toolbar" aria-label="3D view controls">
        <div className="seg" role="group" aria-label="Surface">
          <button type="button" aria-pressed={look === "final"} onClick={() => setLook("final")}>
            Final
          </button>
          <button type="button" aria-pressed={look === "clay"} onClick={() => setLook("clay")}>
            Clay
          </button>
        </div>
        <div className="seg" role="group" aria-label="Assembly">
          <button type="button" aria-pressed={!apart} onClick={() => setApart(false)}>
            Assembled
          </button>
          <button type="button" aria-pressed={apart} onClick={() => setApart(true)}>
            Apart
          </button>
        </div>
        <button type="button" className="v-tool" aria-pressed={spin} onClick={() => setSpin((s) => !s)}>
          Turntable
        </button>
        <button
          type="button"
          className="v-tool"
          onClick={() => {
            setSelected(null)
            setHome((h) => h + 1)
          }}
        >
          Reset view
        </button>
      </div>

      <p className="v-hint">Drag to orbit · scroll or pinch to zoom · right-drag to pan</p>
      {!ready && (
        <div className="v-load" aria-hidden="true">
          <span lang="ja">{katana.kanji}</span>
        </div>
      )}
    </div>
  )
}
