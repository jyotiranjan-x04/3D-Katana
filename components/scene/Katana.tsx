"use client"
import { useFrame } from "@react-three/fiber"
import * as THREE from "three"
import { KATANA_POS, katana } from "@/lib/content"
import { ink } from "@/lib/palette"
import { rig, useGallery } from "@/lib/store"
import { useKatanaModel } from "./katanaModel"
import { fontVar, useCanvasTexture } from "./textures"

const SCALE = 1.75
const PLINTH = { w: 2.0, h: 0.86, d: 0.78 }

export function Katana() {
  const model = useKatanaModel()
  const openViewer = useGallery((s) => s.openViewer)

  useFrame((state, dt) => {
    const t = state.clock.elapsedTime
    model.blade.uniforms.uTime.value = t
    // the blade glints and lifts off the stand while the camera is close to it
    const near = 1 - Math.min(1, Math.max(0, rig.progress - 3.2))
    const lift = Math.max(0, Math.min(1, (rig.progress - 0.35) * 1.6)) * near
    const u = model.blade.uniforms.uGlint
    u.value = THREE.MathUtils.damp(u.value, 0.35 + lift * 0.65, 3, dt)
    const s = model.sword
    if (s) {
      const base = (s.userData.base as THREE.Vector3).y
      const goal = base + lift * (0.07 + Math.sin(t * 1.3) * 0.006)
      s.position.y = THREE.MathUtils.damp(s.position.y, rig.reduced ? base : goal, 2.4, dt)
      s.rotation.x = THREE.MathUtils.damp(s.rotation.x, rig.reduced ? 0 : lift * -0.12, 2.4, dt)
    }
  })

  const plate = useCanvasTexture(
    1024,
    160,
    (ctx, w, h) => {
      const display = fontVar("--font-display", "sans-serif")
      const jp = fontVar("--font-jp", "serif")
      ctx.fillStyle = "#141212"
      ctx.fillRect(0, 0, w, h)
      ctx.fillStyle = ink.sakura
      ctx.font = `600 76px ${jp}`
      ctx.textBaseline = "middle"
      ctx.fillText(katana.kanji, 36, h / 2 + 4)
      ctx.fillStyle = ink.washi
      ctx.font = `700 60px ${display}`
      ctx.fillText(katana.name.toUpperCase(), 230, h / 2 - 18)
      ctx.globalAlpha = 0.65
      ctx.font = `500 28px ${display}`
      ctx.fillText("JAPANESE KATANA  ·  SUBHAM MAHARANA  ·  BLENDER", 232, h / 2 + 34)
    },
    ["700 60px var(--font-display)", "600 76px var(--font-jp)"]
  )

  return (
    <group position={KATANA_POS}>
      {/* plinth */}
      <mesh position={[0, PLINTH.h / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[PLINTH.w, PLINTH.h, PLINTH.d]} />
        <meshStandardMaterial color="#151313" roughness={0.55} metalness={0.1} />
      </mesh>
      <mesh position={[0, PLINTH.h + 0.006, 0]} receiveShadow>
        <boxGeometry args={[PLINTH.w + 0.02, 0.012, PLINTH.d + 0.02]} />
        <meshStandardMaterial color="#1a1716" roughness={0.4} metalness={0.2} />
      </mesh>
      {/* thin copper inlay along the front edge */}
      <mesh position={[0, PLINTH.h - 0.03, PLINTH.d / 2 + 0.011]}>
        <boxGeometry args={[PLINTH.w + 0.02, 0.012, 0.004]} />
        <meshStandardMaterial color="#b8703f" roughness={0.3} metalness={1} />
      </mesh>
      <mesh position={[0, 0.5, PLINTH.d / 2 + 0.002]}>
        <planeGeometry args={[0.96, 0.15]} />
        <meshBasicMaterial map={plate} toneMapped={false} />
      </mesh>
      {/* turned around so the painted side of the saya faces the visitor; click to inspect in 3D */}
      <primitive
        object={model.root}
        position={[0, PLINTH.h + 0.012, 0]}
        rotation-y={Math.PI}
        scale={SCALE}
        onClick={(e: { stopPropagation: () => void; delta: number }) => {
          e.stopPropagation()
          if (e.delta < 6) openViewer()
        }}
        onPointerOver={() => (document.body.style.cursor = "zoom-in")}
        onPointerOut={() => (document.body.style.cursor = "")}
      />
    </group>
  )
}
