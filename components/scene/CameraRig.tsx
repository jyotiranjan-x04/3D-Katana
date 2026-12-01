"use client"
import { useFrame, useThree } from "@react-three/fiber"
import { useEffect, useMemo } from "react"
import * as THREE from "three"
import { stops } from "@/lib/content"
import { LAST, clampRoute, goTo, rig, step, useGallery } from "@/lib/store"

const SNAP_AFTER = 0.28 // seconds of quiet before the camera settles on the nearest stop

export function CameraRig() {
  const camera = useThree((s) => s.camera)
  const gl = useThree((s) => s.gl)
  const { posCurve, lookCurve } = useMemo(
    () => ({
      posCurve: new THREE.CatmullRomCurve3(stops.map((s) => new THREE.Vector3(...s.pos)), false, "centripetal", 0.5),
      lookCurve: new THREE.CatmullRomCurve3(stops.map((s) => new THREE.Vector3(...s.look)), false, "centripetal", 0.5),
    }),
    []
  )
  const tmp = useMemo(() => ({ p: new THREE.Vector3(), l: new THREE.Vector3(), e: new THREE.Euler(0, 0, 0, "YXZ") }), [])
  const intro = useMemo(() => ({ start: -1 }), [])

  // Input: wheel and trackpad walk, touch swipes walk, drag looks around, keys step between stops.
  useEffect(() => {
    const el = window
    const canvas = gl.domElement
    const blocked = () => !!useGallery.getState().panel || useGallery.getState().viewer
    let dragging = false,
      lx = 0,
      ly = 0,
      touchY = 0,
      touchX = 0,
      axis = ""
    const now = () => performance.now() / 1000

    const onWheel = (e: WheelEvent) => {
      if (blocked()) return
      e.preventDefault()
      const d = e.deltaY * (e.deltaMode === 1 ? 16 : 1)
      rig.target = clampRoute(rig.target + Math.max(-60, Math.min(60, d)) * 0.0042)
      rig.lastInput = now()
    }
    const onDown = (e: PointerEvent) => {
      if (e.pointerType === "touch" || blocked() || e.target !== canvas) return
      dragging = true
      lx = e.clientX
      ly = e.clientY
    }
    const onMove = (e: PointerEvent) => {
      rig.pointerX = (e.clientX / window.innerWidth) * 2 - 1
      rig.pointerY = (e.clientY / window.innerHeight) * 2 - 1
      if (!dragging) return
      rig.yaw = THREE.MathUtils.clamp(rig.yaw + (e.clientX - lx) * 0.0032, -1.3, 1.3)
      rig.pitch = THREE.MathUtils.clamp(rig.pitch + (e.clientY - ly) * 0.0022, -0.5, 0.5)
      lx = e.clientX
      ly = e.clientY
      document.body.classList.add("is-dragging")
    }
    const onUp = () => {
      dragging = false
      document.body.classList.remove("is-dragging")
    }
    const onTouchStart = (e: TouchEvent) => {
      if ((e.target as HTMLElement)?.closest?.("[data-scrolls]")) return
      touchY = e.touches[0].clientY
      touchX = e.touches[0].clientX
      axis = ""
    }
    const onTouchMove = (e: TouchEvent) => {
      if (blocked() || e.touches.length > 1 || (e.target as HTMLElement)?.closest?.("[data-scrolls]")) return
      e.preventDefault()
      const y = e.touches[0].clientY,
        x = e.touches[0].clientX
      if (!axis && Math.hypot(x - touchX, y - touchY) > 8) axis = Math.abs(x - touchX) > Math.abs(y - touchY) * 1.25 ? "look" : "walk"
      if (axis === "walk") {
        rig.target = clampRoute(rig.target + (touchY - y) * 0.009)
        rig.lastInput = now()
      } else if (axis === "look") rig.yaw = THREE.MathUtils.clamp(rig.yaw + (x - touchX) * 0.005, -1.3, 1.3)
      touchY = y
      touchX = x
    }
    const onKey = (e: KeyboardEvent) => {
      if (blocked()) return
      const tag = (e.target as HTMLElement)?.tagName
      if (tag === "INPUT" || tag === "TEXTAREA") return
      if (["ArrowDown", "ArrowRight", "PageDown", "s", "d"].includes(e.key) || (e.key === " " && !e.shiftKey && tag !== "BUTTON" && tag !== "A")) {
        e.preventDefault()
        step(1)
      } else if (["ArrowUp", "ArrowLeft", "PageUp", "w", "a"].includes(e.key) || (e.key === " " && e.shiftKey)) {
        e.preventDefault()
        step(-1)
      } else if (e.key === "Home") goTo(0)
      else if (e.key === "End") goTo(LAST)
    }
    el.addEventListener("wheel", onWheel, { passive: false })
    canvas.addEventListener("pointerdown", onDown)
    window.addEventListener("pointermove", onMove)
    window.addEventListener("pointerup", onUp)
    el.addEventListener("touchstart", onTouchStart, { passive: true })
    el.addEventListener("touchmove", onTouchMove, { passive: false })
    window.addEventListener("keydown", onKey)
    return () => {
      el.removeEventListener("wheel", onWheel)
      canvas.removeEventListener("pointerdown", onDown)
      window.removeEventListener("pointermove", onMove)
      window.removeEventListener("pointerup", onUp)
      el.removeEventListener("touchstart", onTouchStart)
      el.removeEventListener("touchmove", onTouchMove)
      window.removeEventListener("keydown", onKey)
    }
  }, [gl])

  useFrame((state, dt) => {
    const d = Math.min(dt, 0.05)
    // settle on the nearest stop once the visitor stops scrolling
    if (rig.lastInput && state.clock.elapsedTime >= 0 && performance.now() / 1000 - rig.lastInput > SNAP_AFTER) {
      rig.target = Math.round(rig.target)
      rig.lastInput = 0
    }
    const before = rig.progress
    rig.progress = rig.reduced ? rig.target : THREE.MathUtils.damp(rig.progress, rig.target, 2.6, d)
    if (Math.abs(rig.progress - rig.target) < 0.0005) rig.progress = rig.target
    rig.speed = THREE.MathUtils.damp(rig.speed, d > 0 ? (rig.progress - before) / d : 0, 5, d)

    // entrance: once loaded, the camera eases down from the dark skylight onto the katana
    const t = state.clock.elapsedTime
    if (useGallery.getState().ready) {
      if (intro.start < 0) intro.start = t
      const k = rig.reduced ? 1 : Math.min(1, (t - intro.start) / 3.6)
      rig.intro = k === 1 ? 1 : 1 - Math.pow(2, -10 * k)
    }
    const away = 1 - rig.intro

    // portrait screens see less of each wall, so widen the lens
    const cam = camera as THREE.PerspectiveCamera
    const fov = cam.aspect < 1 ? 66 : 52
    if (cam.fov !== fov) {
      cam.fov = fov
      cam.updateProjectionMatrix()
    }

    const u = rig.progress / LAST
    posCurve.getPoint(u, tmp.p)
    lookCurve.getPoint(u, tmp.l)
    tmp.p.y += away * 0.6
    tmp.p.z += away * 2.2
    tmp.l.y += away * 3.4
    // a slow breath so the camera never feels frozen
    if (!rig.reduced) tmp.p.y += Math.sin(t * 0.7) * 0.012
    camera.position.copy(tmp.p)
    camera.lookAt(tmp.l)

    // drag offsets ease back to centre; the pointer adds a little parallax
    const holding = document.body.classList.contains("is-dragging")
    if (!holding) {
      rig.yaw = THREE.MathUtils.damp(rig.yaw, 0, 1.4, d)
      rig.pitch = THREE.MathUtils.damp(rig.pitch, 0, 1.4, d)
    }
    const par = rig.reduced ? 0 : 1
    tmp.e.setFromQuaternion(camera.quaternion)
    tmp.e.y += rig.yaw + -rig.pointerX * 0.035 * par
    tmp.e.x += rig.pitch + -rig.pointerY * 0.02 * par
    camera.quaternion.setFromEuler(tmp.e)

    const nearest = Math.round(rig.progress)
    const settled = Math.abs(rig.progress - nearest) < 0.12
    const st = useGallery.getState()
    if (st.stop !== nearest || st.settled !== settled) st.setStop(nearest, settled)
  })

  return null
}
