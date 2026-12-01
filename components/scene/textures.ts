"use client"
import { useEffect, useMemo } from "react"
import * as THREE from "three"

export const fontVar = (name: string, fallback: string) => {
  if (typeof document === "undefined") return fallback
  const v = getComputedStyle(document.documentElement).getPropertyValue(name).trim()
  return v || fallback
}

type Draw = (ctx: CanvasRenderingContext2D, w: number, h: number) => void

// A canvas texture that redraws once the page fonts have loaded, so wall text uses the same type as the HTML.
export function useCanvasTexture(w: number, h: number, draw: Draw, fonts: string[] = []) {
  const tex = useMemo(() => {
    const c = document.createElement("canvas")
    c.width = w
    c.height = h
    const t = new THREE.CanvasTexture(c)
    t.colorSpace = THREE.SRGBColorSpace
    t.anisotropy = 8
    return t
  }, [w, h])

  useEffect(() => {
    let live = true
    const paint = () => {
      if (!live) return
      const c = tex.image as HTMLCanvasElement
      const ctx = c.getContext("2d")!
      ctx.clearRect(0, 0, w, h)
      draw(ctx, w, h)
      tex.needsUpdate = true
    }
    paint()
    Promise.all(fonts.map((f) => document.fonts.load(f).catch(() => null)))
      .then(() => document.fonts.ready)
      .then(paint)
    return () => {
      live = false
    }
    // draw is recreated each render; the texture only needs one paint per font load
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tex])

  useEffect(() => () => tex.dispose(), [tex])
  return tex
}

// Soft radial pool of light, used for picture-light washes on the walls and the floor.
let glow: THREE.Texture | null = null
export function glowTexture() {
  if (glow) return glow
  const c = document.createElement("canvas")
  c.width = c.height = 256
  const ctx = c.getContext("2d")!
  const g = ctx.createRadialGradient(128, 128, 0, 128, 128, 128)
  g.addColorStop(0, "rgba(255,255,255,1)")
  g.addColorStop(0.35, "rgba(255,255,255,0.45)")
  g.addColorStop(0.7, "rgba(255,255,255,0.08)")
  g.addColorStop(1, "rgba(255,255,255,0)")
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 256, 256)
  glow = new THREE.CanvasTexture(c)
  glow.colorSpace = THREE.SRGBColorSpace
  return glow
}

// Tall cone of light falling from a ceiling fixture, faded at the top and the edges.
let beam: THREE.Texture | null = null
export function beamTexture() {
  if (beam) return beam
  const c = document.createElement("canvas")
  c.width = 128
  c.height = 256
  const ctx = c.getContext("2d")!
  const img = ctx.createImageData(128, 256)
  for (let y = 0; y < 256; y++)
    for (let x = 0; x < 128; x++) {
      const u = Math.abs(x / 127 - 0.5) * 2
      const v = y / 255
      const a = Math.pow(1 - u, 2.2) * Math.pow(v, 0.6) * (1 - Math.pow(v, 6) * 0.6)
      const i = (y * 128 + x) * 4
      img.data[i] = img.data[i + 1] = img.data[i + 2] = 255
      img.data[i + 3] = Math.round(a * 255)
    }
  ctx.putImageData(img, 0, 0)
  beam = new THREE.CanvasTexture(c)
  beam.colorSpace = THREE.SRGBColorSpace
  return beam
}

// Dark walnut floorboards with staggered butt joints and fine grain. One tile is 1.6 m × 3.2 m.
let planks: THREE.Texture | null = null
export function plankTexture() {
  if (planks) return planks
  const W = 1024,
    H = 2048,
    N = 8 // boards across one tile
  const c = document.createElement("canvas")
  c.width = W
  c.height = H
  const ctx = c.getContext("2d")!
  let seed = 23
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
  const bw = W / N
  for (let i = 0; i < N; i++) {
    const x = i * bw
    const joint = rnd() * H
    for (const [y0, y1] of [
      [0, joint],
      [joint, H],
    ]) {
      const l = 15 + rnd() * 7
      ctx.fillStyle = `hsl(${18 + rnd() * 8}, ${32 + rnd() * 12}%, ${l}%)`
      ctx.fillRect(x, y0, bw, y1 - y0)
      // long grain lines
      for (let g = 0; g < 28; g++) {
        const gx = x + rnd() * bw
        ctx.strokeStyle = rnd() > 0.5 ? "rgba(0,0,0,0.22)" : "rgba(255,210,170,0.06)"
        ctx.lineWidth = 0.6 + rnd() * 1.6
        ctx.beginPath()
        ctx.moveTo(gx, y0)
        for (let y = y0; y < y1; y += 64) ctx.lineTo(gx + Math.sin(y * 0.004 + g) * (2 + rnd() * 3), y)
        ctx.stroke()
      }
      // butt joint
      ctx.fillStyle = "rgba(0,0,0,0.6)"
      ctx.fillRect(x, y1 - 2, bw, 3)
    }
    // seam between boards
    ctx.fillStyle = "rgba(0,0,0,0.7)"
    ctx.fillRect(x, 0, 3, H)
  }
  planks = new THREE.CanvasTexture(c)
  planks.colorSpace = THREE.SRGBColorSpace
  planks.wrapS = planks.wrapT = THREE.RepeatWrapping
  planks.anisotropy = 8
  return planks
}

// Fine plaster grain for the walls.
let plaster: THREE.Texture | null = null
export function plasterTexture() {
  if (plaster) return plaster
  const s = 512
  const c = document.createElement("canvas")
  c.width = c.height = s
  const ctx = c.getContext("2d")!
  const img = ctx.createImageData(s, s)
  let seed = 7
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
  for (let i = 0; i < s * s; i++) {
    const n = 128 + (rnd() - 0.5) * 34
    img.data[i * 4] = img.data[i * 4 + 1] = img.data[i * 4 + 2] = n
    img.data[i * 4 + 3] = 255
  }
  ctx.putImageData(img, 0, 0)
  // a few long soft strokes like trowel marks
  ctx.globalAlpha = 0.05
  for (let i = 0; i < 90; i++) {
    ctx.fillStyle = rnd() > 0.5 ? "#fff" : "#000"
    ctx.beginPath()
    ctx.ellipse(rnd() * s, rnd() * s, 40 + rnd() * 120, 6 + rnd() * 16, rnd() * Math.PI, 0, Math.PI * 2)
    ctx.fill()
  }
  plaster = new THREE.CanvasTexture(c)
  plaster.wrapS = plaster.wrapT = THREE.RepeatWrapping
  return plaster
}
