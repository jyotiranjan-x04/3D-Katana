"use client"
import { MeshReflectorMaterial, useTexture } from "@react-three/drei"
import { useFrame } from "@react-three/fiber"
import { useLayoutEffect, useMemo, useRef } from "react"
import * as THREE from "three"
import { CORRIDOR, KATANA_POS, OPENING, PARTITIONS } from "@/lib/content"
import { rig, useGallery } from "@/lib/store"
import { halls, hallAt, ink } from "@/lib/palette"
import { beamTexture, fontVar, plankTexture, plasterTexture, useCanvasTexture } from "./textures"

const W = CORRIDOR.halfWidth
const H = CORRIDOR.height
const LEN = CORRIDOR.start - CORRIDOR.end
const MID = (CORRIDOR.start + CORRIDOR.end) / 2
const WALL = "#1e1b1a"
const T = 0.3 // partition thickness

function Plaster({ repeat = [4, 2] as [number, number], color = WALL }) {
  const map = useMemo(() => {
    const t = plasterTexture().clone()
    t.repeat.set(repeat[0], repeat[1])
    t.needsUpdate = true
    return t
  }, [repeat])
  return <meshStandardMaterial color={color} roughness={0.92} metalness={0} bumpMap={map} bumpScale={0.6} />
}

export function Floor({ high }: { high: boolean }) {
  // polished dark walnut boards running down the hall, like a dojo floor
  const map = useMemo(() => {
    const t = plankTexture().clone()
    t.repeat.set((W * 2) / 1.6, LEN / 3.2)
    t.needsUpdate = true
    return t
  }, [])
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, MID]} receiveShadow>
      <planeGeometry args={[W * 2, LEN]} />
      {high ? (
        <MeshReflectorMaterial
          map={map}
          resolution={1024}
          blur={[500, 140]}
          mixBlur={1}
          mixStrength={3.2}
          mixContrast={1.05}
          roughness={0.7}
          depthScale={0.5}
          minDepthThreshold={0.3}
          maxDepthThreshold={1.3}
          color="#9a8f88"
          metalness={0.3}
          mirror={0.5}
        />
      ) : (
        <meshStandardMaterial map={map} color="#9a8f88" roughness={0.42} metalness={0.15} />
      )}
    </mesh>
  )
}

const SEGMENTS: { hall: 1 | 2 | 3; from: number; to: number }[] = [
  { hall: 1, from: CORRIDOR.start, to: PARTITIONS[0] },
  { hall: 2, from: PARTITIONS[0], to: PARTITIONS[1] },
  { hall: 3, from: PARTITIONS[1], to: CORRIDOR.end },
]

function Shell() {
  return (
    <group>
      {/* side walls, one tone per hall */}
      {SEGMENTS.flatMap(({ hall, from, to }) =>
        [-1, 1].map((side) => (
          <mesh
            key={`${hall}${side}`}
            position={[side * W, H / 2, (from + to) / 2]}
            rotation={[0, side * -Math.PI / 2, 0]}
            receiveShadow
          >
            <planeGeometry args={[from - to, H]} />
            <Plaster repeat={[(from - to) / 4.3, 1.4]} color={halls[hall].wall} />
          </mesh>
        ))
      )}
      {/* start and end walls */}
      <mesh position={[0, H / 2, CORRIDOR.start]} rotation={[0, Math.PI, 0]}>
        <planeGeometry args={[W * 2 + 0.3, H]} />
        <Plaster repeat={[2.4, 1.4]} color={halls[1].wall} />
      </mesh>
      <mesh position={[0, H / 2, CORRIDOR.end]}>
        <planeGeometry args={[W * 2 + 0.3, H]} />
        <Plaster repeat={[2.4, 1.4]} color={halls[3].wall} />
      </mesh>
      {/* ceiling */}
      <mesh position={[0, H, MID]} rotation={[Math.PI / 2, 0, 0]}>
        <planeGeometry args={[W * 2 + 0.3, LEN]} />
        <meshStandardMaterial color="#0d0c0c" roughness={1} />
      </mesh>
      {/* skirting */}
      {[-1, 1].map((side) => (
        <mesh key={side} position={[side * (W - 0.01), 0.06, MID]}>
          <boxGeometry args={[0.04, 0.12, LEN]} />
          <meshStandardMaterial color="#0a0909" roughness={0.6} />
        </mesh>
      ))}
    </group>
  )
}

function LightStrips() {
  // warm linear fixtures on the ceiling, broken at every doorway
  const segs: [number, number][] = []
  const cuts = [CORRIDOR.start - 0.6, ...PARTITIONS.flatMap((p) => [p + 0.6, p - 0.6]), CORRIDOR.end + 0.6]
  for (let i = 0; i < cuts.length; i += 2) segs.push([cuts[i], cuts[i + 1]])
  return (
    <group>
      {segs.flatMap(([a, b], i) =>
        [-2.6, 2.6].map((x) => (
          <mesh key={`${i}${x}`} position={[x, H - 0.02, (a + b) / 2]}>
            <boxGeometry args={[0.07, 0.02, a - b]} />
            <meshBasicMaterial color={halls[hallAt((a + b) / 2)].strip} toneMapped={false} />
          </mesh>
        ))
      )}
    </group>
  )
}

function Slats({ x0, x1, z }: { x0: number; x1: number; z: number }) {
  const ref = useRef<THREE.InstancedMesh>(null)
  const gap = 0.12
  const count = Math.floor((x1 - x0) / gap)
  useLayoutEffect(() => {
    const m = new THREE.Matrix4()
    for (let i = 0; i < count; i++) {
      m.makeTranslation(x0 + gap / 2 + i * gap, H / 2, z)
      ref.current!.setMatrixAt(i, m)
    }
    ref.current!.instanceMatrix.needsUpdate = true
  }, [count, x0, z])
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, count]} castShadow receiveShadow>
      <boxGeometry args={[0.05, H, 0.06]} />
      <meshStandardMaterial color="#5a3420" roughness={0.55} metalness={0.05} />
    </instancedMesh>
  )
}

function Partition({ z, slats, title, kanji, hall }: { z: number; slats?: boolean; title: string; kanji: string; hall: 1 | 2 }) {
  const segW = W - OPENING
  const header = useCanvasTexture(
    1024,
    600,
    (ctx, w, h) => {
      const display = fontVar("--font-display", "sans-serif")
      const jp = fontVar("--font-jp", "serif")
      ctx.textAlign = "center"
      ctx.textBaseline = "middle"
      ctx.fillStyle = ink.sakura
      ctx.font = `600 150px ${jp}`
      ctx.fillText(kanji, w / 2, h * 0.36)
      ctx.fillStyle = ink.washi
      ctx.font = `700 92px ${display}`
      ctx.fillText(title, w / 2, h * 0.74)
    },
    ["700 92px var(--font-display)", "600 150px var(--font-jp)"]
  )
  return (
    <group position={[0, 0, z]}>
      {[-1, 1].map((side) => (
        <mesh key={side} position={[side * (OPENING + segW / 2), H / 2, 0]} castShadow receiveShadow>
          <boxGeometry args={[segW, H, T]} />
          <Plaster repeat={[1.2, 1.4]} color={halls[hall].wall} />
        </mesh>
      ))}
      <mesh position={[0, 3.3 + (H - 3.3) / 2, 0]} receiveShadow>
        <boxGeometry args={[OPENING * 2, H - 3.3, T]} />
        <Plaster repeat={[1, 0.6]} color={halls[hall].wall} />
      </mesh>
      {/* door frame in hardwood */}
      {[-1, 1].map((side) => (
        <mesh key={side} position={[side * OPENING, 1.65, 0]}>
          <boxGeometry args={[0.08, 3.3, T + 0.04]} />
          <meshStandardMaterial color="#4a2a19" roughness={0.5} />
        </mesh>
      ))}
      <mesh position={[0, 3.3, 0]}>
        <boxGeometry args={[OPENING * 2 + 0.08, 0.08, T + 0.04]} />
        <meshStandardMaterial color="#4a2a19" roughness={0.5} />
      </mesh>
      <mesh position={[0, 4.35, T / 2 + 0.005]}>
        <planeGeometry args={[1.7, 1.0]} />
        <meshBasicMaterial map={header} transparent toneMapped={false} color="#bdb6b0" />
      </mesh>
      {slats && (
        <>
          <Slats x0={-W} x1={-OPENING - 0.1} z={T / 2 + 0.04} />
          <Slats x0={OPENING + 0.1} x1={W} z={T / 2 + 0.04} />
        </>
      )}
    </group>
  )
}

function HallOneWalls() {
  const enso = useTexture("/deco/enso.png")
  enso.colorSpace = THREE.SRGBColorSpace
  const title = useCanvasTexture(
    900,
    1400,
    (ctx, w) => {
      const display = fontVar("--font-display", "sans-serif")
      const body = fontVar("--font-body", "sans-serif")
      const jp = fontVar("--font-jp", "serif")
      ctx.fillStyle = ink.sakura
      ctx.textBaseline = "top"
      ctx.font = `600 300px ${jp}`
      ctx.fillText("風切", 30, 60)
      ctx.fillStyle = ink.washi
      ctx.font = `800 170px ${display}`
      ctx.fillText("KAZEKIRI", 40, 500)
      ctx.fillStyle = ink.sakura
      ctx.font = `700 96px ${display}`
      ctx.fillText("JAPANESE KATANA", 44, 690)
      ctx.fillStyle = ink.washi
      ctx.globalAlpha = 0.75
      ctx.font = `500 46px ${body}`
      const lines = ["“Wind-cutter” · 3D model in Blender", "SOM Project · Forged Weapon Design", "Subham Maharana · BVA, 4th year"]
      lines.forEach((l, i) => ctx.fillText(l, 44, 900 + i * 66))
      ctx.globalAlpha = 0.35
      ctx.fillRect(44, 1140, w - 120, 2)
    },
    ["800 170px var(--font-display)", "500 46px var(--font-body)", "600 360px var(--font-jp)"]
  )
  return (
    <group>
      {/* left: big ensō brushed onto the wall */}
      <mesh position={[-W + 0.02, 2.45, -2.6]} rotation={[0, Math.PI / 2, 0]}>
        <planeGeometry args={[2.6, (2.6 * 785) / 539]} />
        <meshBasicMaterial map={enso} transparent opacity={0.85} toneMapped={false} depthWrite={false} />
      </mesh>
      {/* right: the project title */}
      <mesh position={[W - 0.02, 2.3, -1.2]} rotation={[0, -Math.PI / 2, 0]}>
        <planeGeometry args={[2.25, 3.5]} />
        <meshBasicMaterial map={title} transparent toneMapped={false} color="#d8d1cb" />
      </mesh>
    </group>
  )
}

function EndWall() {
  const open = useGallery((s) => s.open)
  const enso = useTexture("/deco/enso.png")
  const text = useCanvasTexture(
    2048,
    900,
    (ctx, w) => {
      const display = fontVar("--font-display", "sans-serif")
      const body = fontVar("--font-body", "sans-serif")
      ctx.textAlign = "center"
      ctx.textBaseline = "top"
      ctx.fillStyle = ink.washi
      ctx.font = `800 230px ${display}`
      ctx.fillText("SUBHAM", w / 2, 120)
      ctx.fillStyle = ink.sakura
      ctx.fillText("MAHARANA", w / 2, 340)
      ctx.fillStyle = ink.washi
      ctx.globalAlpha = 0.78
      ctx.font = `500 60px ${body}`
      ctx.fillText("3D artist  ·  BVA, 4th year  ·  Blender", w / 2, 620)
      ctx.globalAlpha = 1
      ctx.font = `700 52px ${display}`
      ctx.fillStyle = ink.sakura
      const cta = "CLICK TO GET IN TOUCH"
      const tw = ctx.measureText(cta).width
      ctx.fillText(cta, w / 2 - 34, 740)
      // a drawn arrow rather than a glyph
      const ax = w / 2 + tw / 2 - 8,
        ay = 768
      ctx.strokeStyle = ink.sakura
      ctx.lineWidth = 5
      ctx.beginPath()
      ctx.moveTo(ax, ay)
      ctx.lineTo(ax + 52, ay)
      ctx.moveTo(ax + 34, ay - 18)
      ctx.lineTo(ax + 52, ay)
      ctx.lineTo(ax + 34, ay + 18)
      ctx.stroke()
    },
    ["800 230px var(--font-display)", "500 60px var(--font-body)"]
  )
  return (
    <group position={[0, 0, CORRIDOR.end + 0.02]}>
      <mesh position={[2.2, 2.6, 0.001]} rotation={[0, 0, -0.4]}>
        <planeGeometry args={[2.9, (2.9 * 785) / 539]} />
        <meshBasicMaterial map={enso} transparent opacity={0.5} toneMapped={false} depthWrite={false} />
      </mesh>
      <mesh
        position={[0, 2.45, 0.01]}
        onClick={(e) => {
          e.stopPropagation()
          if (e.delta < 6) open({ type: "contact" })
        }}
        onPointerOver={() => (document.body.style.cursor = "pointer")}
        onPointerOut={() => (document.body.style.cursor = "")}
      >
        <planeGeometry args={[6.4, 2.81]} />
        <meshBasicMaterial map={text} transparent toneMapped={false} color="#d8d1cb" />
      </mesh>
    </group>
  )
}

function LightShaft() {
  // a skylight over the katana with a soft volumetric cone falling onto the plinth
  const a = useRef<THREE.MeshBasicMaterial>(null)
  const b = useRef<THREE.MeshBasicMaterial>(null)
  const ring = useRef<THREE.MeshBasicMaterial>(null)
  const disc = useRef<THREE.MeshBasicMaterial>(null)
  useFrame((s) => {
    // the skylight comes up as the visitor enters, then breathes slowly
    const on = rig.intro
    const o = (0.075 + Math.sin(s.clock.elapsedTime * 0.6) * 0.012 + Math.max(0, 1 - rig.progress / 4) * 0.035) * on
    if (a.current) a.current.opacity = o
    if (b.current) b.current.opacity = o
    ring.current?.color.setRGB(2.6 * on, 2.0 * on, 1.75 * on)
    disc.current?.color.setRGB(0.55 * on, 0.42 * on, 0.4 * on)
  })
  const [x, , z] = KATANA_POS
  const top = H - 0.01
  const len = top - 0.9
  return (
    <group position={[x, 0, z]}>
      <mesh position={[0, top, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <ringGeometry args={[1.0, 1.06, 64]} />
        <meshBasicMaterial ref={ring} color={[0, 0, 0]} toneMapped={false} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0, top + 0.005, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <circleGeometry args={[1.0, 64]} />
        <meshBasicMaterial ref={disc} color={[0, 0, 0]} toneMapped={false} side={THREE.DoubleSide} />
      </mesh>
      {[0, Math.PI / 2].map((r, i) => (
        <mesh key={r} position={[0, top - len / 2, 0]} rotation={[0, r, Math.PI]}>
          <planeGeometry args={[2.3, len]} />
          <meshBasicMaterial
            ref={i ? b : a}
            map={beamTexture()}
            color="#ffd9c4"
            transparent
            opacity={0.07}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
            side={THREE.DoubleSide}
            toneMapped={false}
          />
        </mesh>
      ))}
    </group>
  )
}

export function Architecture({ high }: { high: boolean }) {
  return (
    <group>
      <Floor high={high} />
      <Shell />
      <LightStrips />
      <LightShaft />
      <Partition z={PARTITIONS[0]} slats title="II · RENDERS" kanji="影" hall={1} />
      <Partition z={PARTITIONS[1]} title="III · PROCESS" kanji="工" hall={2} />
      <HallOneWalls />
      <EndWall />
    </group>
  )
}
