"use client"
import { useGLTF } from "@react-three/drei"
import { useFrame } from "@react-three/fiber"
import { useMemo } from "react"
import * as THREE from "three"
import { KATANA_POS } from "@/lib/content"
import { rig } from "@/lib/store"
import { fontVar, useCanvasTexture } from "./textures"

const MODEL = "/models/katana.glb"
const SCALE = 1.75
const PLINTH = { w: 2.0, h: 0.86, d: 0.78 }

// Forged steel: dark folded metal with bright cloudy streaks, plus a travelling glint along the blade.
function makeBladeMaterial() {
  const uniforms = { uTime: { value: 0 }, uGlint: { value: 0 } }
  const m = new THREE.MeshPhysicalMaterial({
    color: "#ffffff",
    metalness: 1,
    roughness: 0.2,
    clearcoat: 0.6,
    clearcoatRoughness: 0.15,
    envMapIntensity: 1.35,
    side: THREE.DoubleSide,
  })
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uniforms)
    s.vertexShader = s.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vObj;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvObj = position;")
    s.fragmentShader = s.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
varying vec3 vObj;
uniform float uTime;
uniform float uGlint;
float h3(vec3 p){ p = fract(p*0.3183099+.1); p*=17.0; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float vnoise(vec3 x){ vec3 i=floor(x); vec3 f=fract(x); f=f*f*(3.0-2.0*f);
  return mix(mix(mix(h3(i+vec3(0,0,0)),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z); }
float fbm(vec3 p){ float a=.5, s=0.; for(int i=0;i<5;i++){ s+=a*vnoise(p); p*=2.03; a*=.5; } return s; }
float forge(){ return fbm(vec3(vObj.x*7.0, vObj.y*60.0, vObj.z*60.0)); }`
      )
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>
float fN = forge();
float cloud = smoothstep(0.46, 0.74, fN);
diffuseColor.rgb *= mix(vec3(0.07,0.075,0.085), vec3(0.86,0.88,0.92), cloud);`
      )
      .replace(
        "#include <roughnessmap_fragment>",
        `#include <roughnessmap_fragment>
roughnessFactor = mix(0.32, 0.12, cloud);`
      )
      .replace(
        "#include <emissivemap_fragment>",
        `#include <emissivemap_fragment>
float sweep = mod(uTime*0.42, 3.6) - 1.6;
float band = exp(-pow((vObj.x - sweep)*11.0, 2.0));
totalEmissiveRadiance += vec3(1.0,0.95,0.92) * band * (0.25 + cloud*0.9) * uGlint;`
      )
  }
  return { material: m, uniforms }
}

// Lacquer and varnished wood are dielectric: the export's metallic channel would hide their painted colour.
function lacquer(src: THREE.MeshStandardMaterial, coat: number, rough = 0.08) {
  return new THREE.MeshPhysicalMaterial({
    map: src.map,
    normalMap: src.normalMap,
    roughnessMap: src.roughnessMap,
    color: src.color,
    roughness: Math.min(src.roughness, 0.6),
    metalness: 0,
    clearcoat: coat,
    clearcoatRoughness: rough,
    envMapIntensity: 1.1,
    side: THREE.DoubleSide,
  })
}

export function Katana() {
  const { scene } = useGLTF(MODEL)
  const blade = useMemo(makeBladeMaterial, [])

  const display = useMemo(() => {
    // The export also carries Blender's lights and a backdrop plane; the gallery supplies its own.
    const root = scene.clone(true)
    const drop: THREE.Object3D[] = []
    root.traverse((o) => {
      if ((o as THREE.Light).isLight || o.name === "Plane") drop.push(o)
    })
    drop.forEach((o) => o.parent?.remove(o))
    root.traverse((o) => {
      const mesh = o as THREE.Mesh
      if (!mesh.isMesh) return
      mesh.castShadow = true
      mesh.receiveShadow = true
      const mat = mesh.material as THREE.MeshStandardMaterial
      const name = (mat.name || "").toLowerCase()
      if (name === "steel") mesh.material = blade.material
      else if (name.includes("sakura")) {
        const l = lacquer(mat, 1, 0.06)
        // the painted branches glow faintly so they read in the dark hall
        l.emissiveMap = mat.map
        l.emissive.set("#ffffff")
        l.emissiveIntensity = 0.22
        mesh.material = l
      }
      else if (name.includes("hardwood")) mesh.material = lacquer(mat, 0.55, 0.2)
      else if (name.includes("copper")) {
        mat.envMapIntensity = 1.5
      } else if (name === "fabric 3") {
        // the tsuka-ito cord: its plum colour lived in Blender nodes that the glTF export dropped
        mat.color.set("#3a2a33")
        mat.roughness = 0.85
      } else if (name === "fabric 2" || name === "handle") {
        // the samegawa underlay that shows through the wrap as gold diamonds
        mat.color.set("#c9b06e")
        mat.roughness = 0.6
      } else {
        mat.envMapIntensity = 0.6
      }
    })
    const s = root.getObjectByName("katana") ?? null
    if (s) s.userData.baseY = s.position.y
    return { root, sword: s }
  }, [scene, blade])

  useFrame((state, dt) => {
    const t = state.clock.elapsedTime
    blade.uniforms.uTime.value = t
    // the blade glints and lifts off the stand while the camera is close to it
    const near = 1 - Math.min(1, Math.max(0, rig.progress - 3.2))
    const lift = Math.max(0, Math.min(1, (rig.progress - 0.35) * 1.6)) * near
    blade.uniforms.uGlint.value = THREE.MathUtils.damp(blade.uniforms.uGlint.value, 0.35 + lift * 0.65, 3, dt)
    const s = display.sword
    if (s) {
      const base = s.userData.baseY as number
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
      ctx.fillStyle = "#d9727a"
      ctx.font = `600 84px ${jp}`
      ctx.textBaseline = "middle"
      ctx.fillText("刀", 40, h / 2 + 4)
      ctx.fillStyle = "#e9e2dc"
      ctx.font = `700 56px ${display}`
      ctx.fillText("JAPANESE KATANA", 150, h / 2 - 18)
      ctx.globalAlpha = 0.6
      ctx.font = `500 28px ${display}`
      ctx.fillText("SUBHAM MAHARANA  ·  BLENDER  ·  2026", 152, h / 2 + 34)
    },
    ["700 56px var(--font-display)"]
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
      <primitive object={display.root} position={[0, PLINTH.h + 0.012, 0]} rotation-y={Math.PI} scale={SCALE} />
      {/* turned around so the painted side of the saya faces the visitor */}
    </group>
  )
}

useGLTF.preload(MODEL)
