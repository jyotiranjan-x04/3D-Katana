"use client"
import { useFrame } from "@react-three/fiber"
import { useLayoutEffect, useMemo, useRef } from "react"
import * as THREE from "three"
import { KATANA_POS } from "@/lib/content"
import { rig } from "@/lib/store"

function petalGeometry() {
  // a five-petal blossom petal: rounded with a small notch at the tip
  const s = new THREE.Shape()
  s.moveTo(0, -0.5)
  s.bezierCurveTo(0.42, -0.25, 0.42, 0.32, 0.12, 0.5)
  s.lineTo(0, 0.38)
  s.lineTo(-0.12, 0.5)
  s.bezierCurveTo(-0.42, 0.32, -0.42, -0.25, 0, -0.5)
  const g = new THREE.ShapeGeometry(s, 6)
  // a slight cup so petals catch the light as they turn
  const p = g.attributes.position
  for (let i = 0; i < p.count; i++) p.setZ(i, (p.getX(i) ** 2) * 0.35)
  g.computeVertexNormals()
  g.scale(0.045, 0.045, 0.045)
  return g
}

type P = { x: number; y: number; z: number; vy: number; sway: number; phase: number; spin: THREE.Vector3; rot: THREE.Euler; s: number }

export function Petals({ count = 170 }: { count?: number }) {
  const ref = useRef<THREE.InstancedMesh>(null)
  const geo = useMemo(petalGeometry, [])
  const dummy = useMemo(() => new THREE.Object3D(), [])
  const petals = useMemo<P[]>(() => {
    let seed = 11
    const r = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
    return Array.from({ length: count }, () => ({
      x: (r() - 0.5) * 8,
      y: r() * 5.2,
      z: KATANA_POS[2] + (r() - 0.5) * 13,
      vy: 0.12 + r() * 0.18,
      sway: 0.15 + r() * 0.35,
      phase: r() * Math.PI * 2,
      spin: new THREE.Vector3((r() - 0.5) * 2, (r() - 0.5) * 2, (r() - 0.5) * 2),
      rot: new THREE.Euler(r() * 6, r() * 6, r() * 6),
      s: 0.7 + r() * 0.7,
    }))
  }, [count])

  useLayoutEffect(() => {
    const c = new THREE.Color()
    petals.forEach((_, i) => {
      c.setHSL(0.975 + Math.random() * 0.02, 0.55 + Math.random() * 0.2, 0.68 + Math.random() * 0.12)
      ref.current!.setColorAt(i, c)
    })
    ref.current!.instanceColor!.needsUpdate = true
  }, [petals])

  useFrame((state, dt) => {
    const m = ref.current
    if (!m) return
    const t = state.clock.elapsedTime
    const k = rig.reduced ? 0 : Math.min(dt, 0.05)
    // walking stirs the air: petals stream past the visitor and tumble faster
    const wind = THREE.MathUtils.clamp(rig.speed, -1.5, 1.5)
    const gust = 1 + Math.abs(wind) * 3
    const z0 = KATANA_POS[2] - 6.5,
      z1 = KATANA_POS[2] + 6.5
    petals.forEach((p, i) => {
      p.y -= p.vy * k * (1 + Math.abs(wind) * 0.6)
      if (p.y < 0.02) p.y = 5.2
      p.z += wind * k * (1.8 + p.sway * 2)
      if (p.z > z1) p.z = z0
      else if (p.z < z0) p.z = z1
      p.rot.x += p.spin.x * k * gust
      p.rot.y += p.spin.y * k * gust
      p.rot.z += p.spin.z * k * gust
      dummy.position.set(p.x + Math.sin(t * 0.5 + p.phase) * p.sway, p.y, p.z + Math.cos(t * 0.4 + p.phase) * p.sway * 0.6)
      dummy.rotation.copy(p.rot)
      dummy.scale.setScalar(p.s)
      dummy.updateMatrix()
      m.setMatrixAt(i, dummy.matrix)
    })
    m.instanceMatrix.needsUpdate = true
  })

  return (
    <instancedMesh ref={ref} args={[geo, undefined, count]} frustumCulled={false}>
      <meshStandardMaterial color="#ffffff" roughness={0.6} side={THREE.DoubleSide} emissive="#5a1e26" emissiveIntensity={0.35} />
    </instancedMesh>
  )
}
