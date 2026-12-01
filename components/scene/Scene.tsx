"use client"
import { Environment, Lightformer, PerformanceMonitor } from "@react-three/drei"
import { Canvas, useFrame, useThree } from "@react-three/fiber"
import { Bloom, EffectComposer, Noise, Vignette } from "@react-three/postprocessing"
import { Suspense, useEffect, useMemo, useRef, useState } from "react"
import * as THREE from "three"
import { KATANA_POS, PARTITIONS, works } from "@/lib/content"
import { halls } from "@/lib/palette"
import { rig, useGallery } from "@/lib/store"
import { Architecture } from "./Architecture"
import { CameraRig } from "./CameraRig"
import { Frame } from "./Frame"
import { Katana } from "./Katana"
import { Petals } from "./Petals"

function Ready() {
  const setReady = useGallery((s) => s.setReady)
  useEffect(() => {
    // the first frame after everything inside Suspense has resolved
    const id = requestAnimationFrame(() => setReady())
    return () => cancelAnimationFrame(id)
  }, [setReady])
  return null
}

// Fog and background drift between each hall's colour as the camera walks.
function Atmosphere() {
  const scene = useThree((s) => s.scene)
  const camera = useThree((s) => s.camera)
  const cols = useMemo(
    () => ({
      a: new THREE.Color(halls[1].fog),
      b: new THREE.Color(halls[2].fog),
      c: new THREE.Color(halls[3].fog),
      out: new THREE.Color(),
    }),
    []
  )
  useFrame(() => {
    const z = camera.position.z
    const ab = THREE.MathUtils.smoothstep(-z, -PARTITIONS[0] - 2.5, -PARTITIONS[0] + 2.5)
    const bc = THREE.MathUtils.smoothstep(-z, -PARTITIONS[1] - 2.5, -PARTITIONS[1] + 2.5)
    cols.out.copy(cols.a).lerp(cols.b, ab).lerp(cols.c, bc)
    ;(scene.background as THREE.Color | null)?.copy(cols.out)
    ;(scene.fog as THREE.Fog | null)?.color.copy(cols.out)
  })
  return null
}

function Lights() {
  const [kx, , kz] = KATANA_POS
  const key = useRef<THREE.SpotLight>(null)
  useFrame(() => {
    if (key.current) key.current.intensity = 20 + 110 * rig.intro
  })
  return (
    <>
      <hemisphereLight args={["#ffe6df", "#0b0909", 0.6]} />
      {/* key light from the skylight onto the katana */}
      <spotLight
        ref={key}
        position={[kx + 0.5, 5.2, kz + 0.9]}
        angle={0.36}
        penumbra={0.8}
        intensity={120}
        distance={12}
        decay={2}
        color="#fff1e6"
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.00015}
        shadow-normalBias={0.02}
      >
        <object3D attach="target" position={[kx, 1.1, kz]} />
      </spotLight>
      {/* sakura-tinted rim from behind to outline the blade */}
      <spotLight position={[kx - 1.5, 3.2, kz - 3]} angle={0.5} penumbra={1} intensity={28} distance={9} color="#ff9fa8">
        <object3D attach="target" position={[kx, 1.2, kz]} />
      </spotLight>
      {/* soft front fill so the saya's painted sakura reads */}
      <spotLight position={[kx + 0.3, 2.4, kz + 3]} angle={0.45} penumbra={1} intensity={40} distance={8} color="#ffe9e0">
        <object3D attach="target" position={[kx, 1.15, kz]} />
      </spotLight>
      {/* general fill for each hall */}
      <pointLight position={[0, 4.6, 3.5]} intensity={6} distance={10} color="#ffe2cc" />
      <pointLight position={[0, 4.6, -17]} intensity={10} distance={14} color="#ffe2cc" />
      <pointLight position={[0, 4.6, -32]} intensity={11} distance={14} color="#d6deff" />
      <pointLight position={[0, 3.2, -40]} intensity={9} distance={9} color="#ffd2d8" />
    </>
  )
}

export default function Scene() {
  const [high, setHigh] = useState(true)
  const [dpr, setDpr] = useState(1.5)
  // the gallery stops rendering while the 3D viewer has the screen
  const viewer = useGallery((s) => s.viewer)
  useEffect(() => {
    // phones and small screens skip the mirror floor and the heavier post effects
    const small = window.matchMedia("(max-width: 809px), (pointer: coarse)").matches
    if (small) {
      setHigh(false)
      setDpr(1.25)
    }
  }, [])

  return (
    <Canvas
      shadows
      frameloop={viewer ? "never" : "always"}
      dpr={[1, dpr]}
      gl={{ antialias: false, powerPreference: "high-performance" }}
      camera={{ fov: 52, near: 0.05, far: 80, position: [0, 1.75, 6.2] }}
      onCreated={({ gl }) => {
        gl.toneMapping = THREE.ACESFilmicToneMapping
        gl.toneMappingExposure = 1.05
      }}
    >
      <color attach="background" args={[halls[1].fog]} />
      <fog attach="fog" args={[halls[1].fog, 9, 34]} />
      <Atmosphere />
      <PerformanceMonitor onDecline={() => setDpr(1)} />
      <Lights />
      <Environment resolution={256} environmentIntensity={0.7}>
        <Lightformer form="rect" intensity={3} color="#fff4ea" position={[0, 5, -2]} rotation-x={Math.PI / 2} scale={[6, 2, 1]} />
        <Lightformer form="rect" intensity={1.6} color="#ffd9c8" position={[-5, 2, 0]} rotation-y={Math.PI / 2} scale={[8, 1.2, 1]} />
        <Lightformer form="rect" intensity={1.2} color="#ffc7cf" position={[5, 2.5, -2]} rotation-y={-Math.PI / 2} scale={[8, 1, 1]} />
        <Lightformer form="ring" intensity={2} color="#ffffff" position={[0, 2, 6]} scale={2} />
      </Environment>
      <CameraRig />
      <Suspense fallback={null}>
        <Architecture high={high} />
        <Katana />
        {works.map((w, i) => (
          <Frame key={w.id} work={w} index={i} />
        ))}
        <Petals count={high ? 180 : 90} />
        <Ready />
      </Suspense>
      <EffectComposer multisampling={high ? 4 : 0}>
        <Bloom mipmapBlur intensity={0.55} luminanceThreshold={0.85} luminanceSmoothing={0.2} />
        <Noise opacity={0.035} premultiply />
        <Vignette offset={0.28} darkness={0.72} />
      </EffectComposer>
    </Canvas>
  )
}
