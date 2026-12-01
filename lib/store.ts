import { create } from "zustand"
import { stops } from "./content"

export type Panel = null | { type: "work"; index: number } | { type: "works" } | { type: "about" } | { type: "contact" } | { type: "menu" }

type State = {
  stop: number // nearest resting stop, updated only when it changes
  settled: boolean // camera is resting on that stop
  panel: Panel
  ready: boolean
  hovered: number // work index under the pointer, -1 when none
  viewer: boolean // the full-screen 3D view of the katana
  openViewer: () => void
  closeViewer: () => void
  setStop: (s: number, settled: boolean) => void
  open: (p: Panel) => void
  close: () => void
  setReady: () => void
  setHovered: (i: number) => void
}

export const useGallery = create<State>((set) => ({
  stop: 0,
  settled: true,
  panel: null,
  ready: false,
  hovered: -1,
  viewer: false,
  openViewer: () => set({ viewer: true, panel: null, hovered: -1 }),
  closeViewer: () => set({ viewer: false }),
  setStop: (stop, settled) => set({ stop, settled }),
  open: (panel) => set({ panel }),
  close: () => set({ panel: null }),
  setReady: () => set({ ready: true }),
  setHovered: (hovered) => set({ hovered }),
}))

// Per-frame camera state. Mutated by input handlers and the camera rig, read by the HUD without re-rendering React.
export const LAST = stops.length - 1
export const rig = {
  progress: 0, // where the camera is along the route (0 … LAST)
  target: 0, // where it is heading
  yaw: 0, // drag-to-look offsets, eased back to zero
  pitch: 0,
  pointerX: 0,
  pointerY: 0,
  lastInput: 0,
  reduced: false,
  intro: 0, // 0 → 1 as the camera dollies in and the skylight comes up after loading
  speed: 0, // how fast the visitor is walking (route units per second), drives the petal wind
}

export const clampRoute = (v: number) => Math.min(LAST, Math.max(0, v))

export function goTo(stop: number) {
  rig.target = clampRoute(Math.round(stop))
  rig.lastInput = 0
}

export function step(dir: 1 | -1) {
  const base = Math.round(rig.target)
  goTo(base + dir)
}
