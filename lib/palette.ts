// The gallery's colour world, drawn from Japanese craft materials:
// sumi ink, urushi lacquer, washi paper, sakura, copper fittings and ai (indigo) dye.
// Each hall has its own light temperature so the walk reads as three rooms.

export const ink = {
  washi: "#ede6dc",
  sakura: "#e0828a",
  sakuraHi: "#f3b3b8",
  copper: "#c07a45",
  walnut: "#2a1a12",
}

export type Hall = {
  wall: string
  fog: string
  strip: [number, number, number] // HDR colour for ceiling fixtures (bloom)
  wash: string // picture-light tint
}

export const halls: Record<1 | 2 | 3, Hall> = {
  // Hall I · The Blade: plum dusk under a warm skylight
  1: { wall: "#241917", fog: "#140c0e", strip: [2.6, 1.85, 1.6], wash: "#ffd8cf" },
  // Hall II · Renders: neutral sumi gallery, warm white light
  2: { wall: "#1f1c1a", fog: "#0e0c0b", strip: [2.4, 2.1, 1.8], wash: "#ffe9d6" },
  // Hall III · Process: indigo workshop, cooler light
  3: { wall: "#191c27", fog: "#0a0c15", strip: [1.7, 1.95, 2.6], wash: "#dfe6ff" },
}

// hall boundaries along the corridor (z)
export const hallAt = (z: number): 1 | 2 | 3 => (z > -9.5 ? 1 : z > -24.5 ? 2 : 3)
