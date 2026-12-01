"use client"
import { useTexture } from "@react-three/drei"
import { ThreeEvent, useFrame } from "@react-three/fiber"
import { useMemo, useRef } from "react"
import * as THREE from "three"
import { CORRIDOR, Work, workStopIndex } from "@/lib/content"
import { halls, ink } from "@/lib/palette"
import { goTo, rig, useGallery } from "@/lib/store"
import { fontVar, glowTexture, useCanvasTexture } from "./textures"

const CENTER_Y = 1.72
const DEPTH = 0.06
const BORDER = 0.04
const MAT = 0.1 // washi mat around each print

export function Frame({ work, index }: { work: Work; index: number }) {
  const tex = useTexture(work.image)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 8
  const w = work.width
  const h = w / work.aspect
  const x = work.side * (CORRIDOR.halfWidth - 0.02)
  // left wall faces +x, right wall faces -x
  const rotY = work.side === -1 ? Math.PI / 2 : -Math.PI / 2
  const img = useRef<THREE.MeshBasicMaterial>(null)
  const wash = useRef<THREE.MeshBasicMaterial>(null)
  const mat = useRef<THREE.MeshBasicMaterial>(null)
  const rim = useRef<THREE.Mesh>(null)
  const lift = useRef<THREE.Group>(null)
  const washi = useMemo(() => new THREE.Color(ink.washi), [])
  const stopIndex = useMemo(() => workStopIndex(index), [index])
  const hovered = useGallery((s) => s.hovered === index)
  const setHovered = useGallery((s) => s.setHovered)
  const open = useGallery((s) => s.open)

  useFrame((_, dt) => {
    // works brighten as the visitor arrives in front of them
    const near = Math.max(0, 1 - Math.abs(rig.progress - stopIndex) * 0.9)
    const lit = 0.6 + near * 0.32 + (hovered ? 0.08 : 0)
    if (img.current) img.current.color.setScalar(THREE.MathUtils.damp(img.current.color.r, lit, 4, dt))
    if (mat.current) mat.current.color.copy(washi).multiplyScalar(img.current ? img.current.color.r * 0.5 : 0.4)
    if (wash.current) wash.current.opacity = THREE.MathUtils.damp(wash.current.opacity, 0.07 + near * 0.14, 4, dt)
    // hover: the print rises off the mat and a sakura rim draws in behind the frame
    if (rim.current) {
      const s = THREE.MathUtils.damp(rim.current.scale.x, hovered ? 1 : 0.94, 9, dt)
      rim.current.scale.setScalar(s)
      rim.current.visible = s > 0.945
    }
    if (lift.current) lift.current.position.z = THREE.MathUtils.damp(lift.current.position.z, hovered && !rig.reduced ? 0.025 : 0, 8, dt)
  })

  const onClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation()
    if (e.delta > 6) return
    if (Math.abs(rig.progress - stopIndex) > 0.35) goTo(stopIndex)
    else open({ type: "work", index })
  }

  const label = useCanvasTexture(
    640,
    200,
    (ctx, cw, ch) => {
      const display = fontVar("--font-display", "sans-serif")
      const body = fontVar("--font-body", "sans-serif")
      ctx.fillStyle = ink.washi
      ctx.fillRect(0, 0, cw, ch)
      ctx.fillStyle = "#171211"
      ctx.textBaseline = "top"
      ctx.font = `700 50px ${display}`
      ctx.fillText(work.title.toUpperCase(), 32, 26)
      // a short sakura rule under the title, like a seal line on a museum card
      ctx.fillStyle = "#b8505b"
      ctx.fillRect(34, 86, 56, 4)
      ctx.fillStyle = "#171211"
      ctx.globalAlpha = 0.74
      ctx.font = `500 28px ${body}`
      ctx.fillText(work.sub, 32, 104)
      ctx.fillText(`Subham Maharana · ${work.facts[0]?.[1] ?? ""}`, 32, 144)
    },
    ["700 50px var(--font-display)", "500 28px var(--font-body)"]
  )

  const outerW = w + (MAT + BORDER) * 2
  const outerH = h + (MAT + BORDER) * 2
  return (
    <group position={[x, CENTER_Y, work.z]} rotation={[0, rotY, 0]}>
      {/* picture-light wash on the wall */}
      <mesh position={[0, 0.25, 0.004]} renderOrder={1}>
        <planeGeometry args={[w * 2.1, h * 2.6]} />
        <meshBasicMaterial
          ref={wash}
          map={glowTexture()}
          color={halls[work.hall].wash}
          transparent
          opacity={0.1}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          toneMapped={false}
        />
      </mesh>
      {/* frame */}
      <mesh
        position={[0, 0, DEPTH / 2]}
        castShadow
        onClick={onClick}
        onPointerOver={(e) => {
          e.stopPropagation()
          setHovered(index)
          document.body.style.cursor = "pointer"
        }}
        onPointerOut={() => {
          setHovered(-1)
          document.body.style.cursor = ""
        }}
      >
        <boxGeometry args={[outerW, outerH, DEPTH]} />
        <meshStandardMaterial color="#0d0b0b" roughness={0.28} metalness={0.5} />
      </mesh>
      {/* washi mat */}
      <mesh position={[0, 0, DEPTH + 0.0005]}>
        <planeGeometry args={[w + MAT * 2, h + MAT * 2]} />
        <meshBasicMaterial ref={mat} toneMapped={false} color="#5e5a55" />
      </mesh>
      <group ref={lift}>
        <mesh position={[0, 0, DEPTH + 0.002]}>
          <planeGeometry args={[w, h]} />
          <meshBasicMaterial ref={img} map={tex} toneMapped={false} color="#9e9e9e" />
        </mesh>
      </group>
      {/* sakura rim that draws in on hover */}
      <mesh ref={rim} position={[0, 0, DEPTH - 0.004]} scale={0.0001}>
        <planeGeometry args={[outerW + 0.04, outerH + 0.04]} />
        <meshBasicMaterial color={[1.25, 0.55, 0.6]} toneMapped={false} />
      </mesh>
      {/* museum label */}
      <mesh position={[outerW / 2 + 0.36, -outerH / 2 + 0.1, 0.012]}>
        <planeGeometry args={[0.64, 0.2]} />
        <meshBasicMaterial map={label} toneMapped={false} color="#c9c2bb" />
      </mesh>
    </group>
  )
}
