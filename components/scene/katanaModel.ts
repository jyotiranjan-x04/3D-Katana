"use client"
import { useGLTF } from "@react-three/drei"
import { useMemo } from "react"
import * as THREE from "three"

export const MODEL = "/models/katana.glb"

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

export type KatanaModel = {
  root: THREE.Object3D
  sword: THREE.Object3D | null // blade, tsuba and tsuka (one mesh group in the export)
  saya: THREE.Object3D | null
  stand: THREE.Object3D | null
  blade: ReturnType<typeof makeBladeMaterial>
  meshes: THREE.Mesh[]
}

// A ready-to-display copy of the Blender export. Each caller gets its own clone and blade material.
export function useKatanaModel(): KatanaModel {
  const { scene } = useGLTF(MODEL)
  return useMemo(() => {
    const blade = makeBladeMaterial()
    // The export also carries Blender's lights and a backdrop plane; the scenes supply their own.
    const root = scene.clone(true)
    const drop: THREE.Object3D[] = []
    root.traverse((o) => {
      if ((o as THREE.Light).isLight || o.name === "Plane") drop.push(o)
    })
    drop.forEach((o) => o.parent?.remove(o))
    const meshes: THREE.Mesh[] = []
    root.traverse((o) => {
      const mesh = o as THREE.Mesh
      if (!mesh.isMesh) return
      meshes.push(mesh)
      mesh.castShadow = true
      mesh.receiveShadow = true
      const mat = mesh.material as THREE.MeshStandardMaterial
      const name = (mat.name || "").toLowerCase()
      if (name === "steel") mesh.material = blade.material
      else if (name.includes("sakura")) {
        const l = lacquer(mat, 1, 0.06)
        // the painted branches glow faintly so they read in dark rooms
        l.emissiveMap = mat.map
        l.emissive.set("#ffffff")
        l.emissiveIntensity = 0.22
        mesh.material = l
      } else if (name.includes("hardwood")) mesh.material = lacquer(mat, 0.55, 0.2)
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
      mesh.userData.final = mesh.material
    })
    const part = (n: string) => {
      const o = root.getObjectByName(n) ?? null
      if (o) o.userData.base = o.position.clone()
      return o
    }
    return { root, sword: part("katana"), saya: part("sheet"), stand: part("stand"), blade, meshes }
  }, [scene])
}

useGLTF.preload(MODEL)
