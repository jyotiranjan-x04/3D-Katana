// Everything the gallery shows lives here. Edit text, swap images or contact details in this file.

export const artist = {
  name: "Subham Maharana",
  role: "3D artist · BVA, 4th year",
  email: "subhammaharana676@gmail.com",
}

export const katana = {
  name: "Kazekiri",
  kanji: "風切",
  meaning: "wind-cutter", // 風 kaze, wind · 切 kiri, cut
}

export const project = {
  title: "Kazekiri",
  kind: "Japanese katana",
  kicker: "SOM Project · Forged Weapon Design",
  discipline: "3D modelling & visualization",
  software: "Blender",
  year: "2026",
}

// Facts read from the exported model itself.
export const modelStats: [string, string][] = [
  ["Objects", "3: sword, saya, stand"],
  ["Vertices", "≈ 84,000 as exported"],
  ["Materials", "7: steel, copper, cord, underlay, grip, lacquer, hardwood"],
  ["Textures", "9 maps, 1K"],
  ["Software", "Blender"],
]

// The five stages of the project, as Subham presented them.
export const stages: { title: string; image: string; points: string[] }[] = [
  {
    title: "Form and proportion",
    image: "/works/clay-form-sm.webp",
    points: [
      "The model studies the relationship between blade, handle, guard and saya.",
      "Separate components make the object's construction legible.",
      "A display stand presents the assembled forms together.",
    ],
  },
  {
    title: "Why katana?",
    image: "/works/inspiration-sm.webp",
    points: [
      "It balances simplicity, functionality and craftsmanship.",
      "It allows material exploration: forged steel, wood, leather and cord wrapping, and metal fittings.",
      "I'm an otaku, and the katana has always been an emotion for me. Its simple yet powerful form and precision made it the subject to explore in Blender.",
    ],
  },
  {
    title: "UV mapping",
    image: "/works/uv-islands-sm.webp",
    points: [
      "UV islands organise the model's surfaces for texturing.",
      "The Blender workspace shows the map alongside the selected model.",
      "Mapping prepares the individual forms for material and surface detail.",
    ],
  },
  {
    title: "Material nodes",
    image: "/works/material-nodes-sm.webp",
    points: [
      "The node setup defines the handle's surface appearance.",
      "Connected shader nodes control how material properties combine.",
      "The Blender view links the modelled object with its material graph.",
    ],
  },
  {
    title: "Final output",
    image: "/works/final-sm.webp",
    points: [
      "The finished render brings the modelled components together.",
      "Material and lighting choices reveal the object's surface details.",
      "The result presents a traditional form as a contemporary digital design study.",
    ],
  },
]

// Anatomy markers for the 3D viewer. Positions are in the model's own space (metres, before display scale).
export type Part = {
  id: string
  name: string
  jp: string
  on: "sword" | "saya" | "stand"
  at: [number, number, number]
  text: string
}

export const parts: Part[] = [
  {
    id: "kissaki",
    name: "Kissaki",
    jp: "切先",
    on: "sword",
    at: [-0.49, 0.352, -0.06],
    text: "The tip. The blade's curve carries all the way out to here.",
  },
  {
    id: "hamon",
    name: "Hamon",
    jp: "刃文",
    on: "sword",
    at: [-0.18, 0.356, -0.06],
    text: "The temper line. On Kazekiri it is a cloudy band of light across dark forged steel, built as a procedural material.",
  },
  {
    id: "tsuba",
    name: "Tsuba",
    jp: "鍔",
    on: "sword",
    at: [0.2, 0.349, -0.06],
    text: "The guard: a pierced copper ring with polished silver cherry branches threaded through the openings.",
  },
  {
    id: "tsuka",
    name: "Tsuka",
    jp: "柄",
    on: "sword",
    at: [0.36, 0.352, -0.06],
    text: "The grip: plum tsuka-ito cord wrapped over a gold underlay, which leaves the diamond pattern. Its surface comes from the material-node setup.",
  },
  {
    id: "saya",
    name: "Saya",
    jp: "鞘",
    on: "saya",
    at: [-0.12, 0.2, 0],
    text: "The scabbard: dark lacquer with hand-drawn sakura branches in pink, finished with a copper end cap.",
  },
  {
    id: "sageo",
    name: "Sageo",
    jp: "下緒",
    on: "saya",
    at: [0.24, 0.235, 0],
    text: "The black cord knotted around the saya near its mouth.",
  },
  {
    id: "kake",
    name: "Katana-kake",
    jp: "刀掛け",
    on: "stand",
    at: [0.0, 0.07, 0.03],
    text: "The display stand in varnished hardwood. It presents the assembled forms together, the way the project set out to.",
  },
]

export type Work = {
  id: string
  title: string
  sub: string
  image: string
  thumb: string
  aspect: number // width / height
  hall: 2 | 3
  side: -1 | 1 // -1 left wall, 1 right wall
  z: number
  width: number // metres on the wall
  brief: string
  idea: string
  result: string
  facts: [string, string][]
}

const w = (id: string) => ({ image: `/works/${id}.webp`, thumb: `/works/${id}-sm.webp` })

export const works: Work[] = [
  // Hall II · Renders
  {
    id: "hero",
    ...w("hero"),
    title: "Kazekiri on its stand",
    sub: "Final render · three-quarter view",
    aspect: 16 / 9,
    hall: 2,
    side: -1,
    z: -12,
    width: 2.7,
    brief: "Present the finished katana as one object: blade, tsuka, tsuba and saya resting together on a display stand.",
    idea: "A low three-quarter camera and a single soft key light let the blade's curve lead the eye from the kissaki to the copper kashira.",
    result: "The hero image of the project and the cover of the presentation.",
    facts: [["Stage", "Final output"], ["Software", "Blender"], ["Format", "1920 × 1080"]],
  },
  {
    id: "final",
    ...w("final"),
    title: "Studio side view",
    sub: "Final render · orthographic feel",
    aspect: 16 / 9,
    hall: 2,
    side: 1,
    z: -13.6,
    width: 2.7,
    brief: "Show the full silhouette and proportion of the sword, the saya and the stand in one clean read.",
    idea: "A side-on camera under a spotlight, with the floor falling away into black, the way a museum would light a single piece.",
    result: "The finished render brings the modelled components together and shows the whole silhouette.",
    facts: [["Stage", "Final output"], ["Software", "Blender"], ["Lighting", "Three area lights"]],
  },
  {
    id: "hamon",
    ...w("hamon"),
    title: "Forged blade",
    sub: "Detail · hamon and habaki",
    aspect: 16 / 9,
    hall: 2,
    side: -1,
    z: -16.4,
    width: 2.7,
    brief: "Make the steel read as forged and folded, not as a flat grey surface.",
    idea: "A cloudy hamon pattern runs along the edge so that the light breaks across the blade.",
    result: "The material and lighting choices bring out the surface detail of the forged steel.",
    facts: [["Stage", "Materials"], ["Surface", "Forged steel"], ["Software", "Blender"]],
  },
  {
    id: "saya",
    ...w("saya"),
    title: "Sakura saya",
    sub: "Detail · lacquered scabbard",
    aspect: 16 / 9,
    hall: 2,
    side: 1,
    z: -18,
    width: 2.7,
    brief: "Give the saya its own identity while keeping it in the same family as the blade and fittings.",
    idea: "Hand-drawn cherry branches in sakura pink on dark lacquer, finished with a copper kojiri and a black sageo cord.",
    result: "A glossy lacquer read with a painted motif that wraps around the curve.",
    facts: [["Stage", "Texturing"], ["Motif", "Sakura branch"], ["Fitting", "Copper kojiri"]],
  },
  {
    id: "tsuba",
    ...w("tsuba"),
    title: "Tsuba",
    sub: "Detail · cherry-branch fretwork",
    aspect: 16 / 9,
    hall: 2,
    side: -1,
    z: -20.8,
    width: 2.7,
    brief: "Design a guard that carries the sakura theme in metal.",
    idea: "A pierced copper ring with polished silver cherry blossoms and branches threaded through the openings.",
    result: "The tsuba becomes the focal detail where blade, handle and stand meet.",
    facts: [["Stage", "Modelling"], ["Metals", "Copper · silver"], ["Software", "Blender"]],
  },
  {
    id: "final-tsuba",
    ...w("final-tsuba"),
    title: "Guard and grip",
    sub: "Detail · tsuka-ito wrap",
    aspect: 936 / 491,
    hall: 2,
    side: 1,
    z: -22.4,
    width: 2.6,
    brief: "Show how the components fit together at the guard.",
    idea: "A close, low camera across the stand: the blade, the tsuba and the diamond pattern of the wrapped grip in one frame.",
    result: "Material and lighting choices bring out the surface detail of the object.",
    facts: [["Stage", "Final output"], ["Surfaces", "Steel · copper · cord"], ["Software", "Blender"]],
  },
  // Hall III · Process
  {
    id: "clay-form",
    ...w("clay-form"),
    title: "Form and proportion",
    sub: "Clay render · full assembly",
    aspect: 917 / 412,
    hall: 3,
    side: -1,
    z: -27,
    width: 2.8,
    brief: "Study how the blade, handle, guard and saya relate before any colour is added.",
    idea: "Separate components make the object's construction legible. A display stand presents the assembled forms together.",
    result: "A clay pass that locks proportions before texturing begins.",
    facts: [["Stage", "Modelling"], ["Pass", "Clay / matcap"], ["Software", "Blender"]],
  },
  {
    id: "clay-tsuka",
    ...w("clay-tsuka"),
    title: "Tsuka in clay",
    sub: "Clay render · handle and guard",
    aspect: 917 / 452,
    hall: 3,
    side: 1,
    z: -28.6,
    width: 2.7,
    brief: "Get the wrapped handle and pierced guard right as pure geometry.",
    idea: "The ridges of the cord wrap and the fretwork of the tsuba are modelled, not painted, so they hold up in close-ups.",
    result: "Geometry ready for UVs and materials.",
    facts: [["Stage", "Modelling"], ["Detail", "Tsuka-ito · tsuba"], ["Software", "Blender"]],
  },
  {
    id: "uv-islands",
    ...w("uv-islands"),
    title: "UV mapping",
    sub: "Process · islands laid out",
    aspect: 1600 / 818,
    hall: 3,
    side: -1,
    z: -31.4,
    width: 2.7,
    brief: "Prepare every surface for texturing.",
    idea: "UV islands organise the model's surfaces. The UV editor sits beside the selected model in the workspace.",
    result: "Mapping prepares the individual forms for material and surface detail.",
    facts: [["Stage", "UV mapping"], ["Workspace", "UV Editing"], ["Software", "Blender"]],
  },
  {
    id: "uv-workspace",
    ...w("uv-workspace"),
    title: "The workspace",
    sub: "Process · edit mode",
    aspect: 1588 / 990,
    hall: 3,
    side: 1,
    z: -33,
    width: 2.5,
    brief: "Keep the map and the model readable side by side.",
    idea: "The Blender workspace shows the map next to the selected mesh, with vertex groups for each part of the wrap.",
    result: "A clean layout that made the texturing pass faster.",
    facts: [["Stage", "UV mapping"], ["Mode", "Edit mode"], ["Vertex groups", "Left upper · Upper right · Down right · Down left"]],
  },
  {
    id: "material-nodes",
    ...w("material-nodes"),
    title: "Material nodes",
    sub: "Process · handle shader",
    aspect: 1600 / 1324,
    hall: 3,
    side: -1,
    z: -35.8,
    width: 2.1,
    brief: "Build the handle's surface procedurally.",
    idea: "Texture coordinates, mapping, noise, colour ramps and a bump node feed a Principled BSDF.",
    result: "The node setup controls how the material properties combine on the handle.",
    facts: [["Stage", "Shading"], ["Shader", "Principled BSDF"], ["Software", "Blender"]],
  },
  {
    id: "inspiration",
    ...w("inspiration"),
    title: "Why katana?",
    sub: "Reference · mood board",
    aspect: 1229 / 820,
    hall: 3,
    side: 1,
    z: -37.4,
    width: 2.5,
    brief: "Choose a subject worth weeks of modelling.",
    idea: "The katana balances simplicity, function and craft. It also let me study forged steel, wood, cord wrapping and metal fittings in one object.",
    result: "I'm an otaku, and the katana has always meant a lot to me. Its simple, powerful form and its precision made it the right subject to explore in Blender.",
    facts: [["Stage", "Research"], ["Materials studied", "Steel · wood · cord · metal"], ["Type", "Reference board"]],
  },
]

// Camera route. Integer positions are the resting stops.
export type Stop = {
  kind: "intro" | "katana" | "gate" | "work" | "end"
  pos: [number, number, number]
  look: [number, number, number]
  title: string
  sub: string
  work?: number
  hall: 1 | 2 | 3
}

// The katana sits on a plinth at the centre of Hall I.
export const KATANA_POS: [number, number, number] = [0, 0, -2]
export const CORRIDOR = { halfWidth: 4.5, height: 5.4, start: 8, end: -44 }
export const PARTITIONS = [-9.5, -24.5]
export const OPENING = 1.7 // half-width of the doorway in each partition

function workStop(i: number): Stop {
  const it = works[i]
  const wallX = it.side * CORRIDOR.halfWidth
  const dist = Math.max(2.6, it.width * 1.15)
  return {
    kind: "work",
    pos: [wallX - it.side * dist, 1.62, it.z + 0.35],
    look: [wallX, 1.68, it.z],
    title: it.title,
    sub: it.sub,
    work: i,
    hall: it.hall,
  }
}

export const stops: Stop[] = [
  {
    kind: "intro",
    pos: [0, 1.68, 4.4],
    look: [0, 1.3, -2],
    title: "Kazekiri",
    sub: "Hall I · The Blade",
    hall: 1,
  },
  {
    kind: "katana",
    pos: [-0.25, 1.52, -0.3],
    look: [0.0, 1.36, -2],
    title: "The blade",
    sub: "Forged steel with a cloudy hamon along the edge",
    hall: 1,
  },
  {
    kind: "katana",
    pos: [-1.05, 1.66, -1.2],
    look: [-0.38, 1.48, -2],
    title: "Tsuba & tsuka",
    sub: "Copper guard, silver sakura, diamond-wrapped grip",
    hall: 1,
  },
  {
    kind: "katana",
    pos: [1.3, 1.32, -0.95],
    look: [-0.15, 1.17, -2.0],
    title: "The saya",
    sub: "Dark lacquer, painted sakura, copper kojiri",
    hall: 1,
  },
  {
    kind: "gate",
    pos: [1.1, 1.65, -7.2],
    look: [0, 1.65, -16],
    title: "Hall II · Renders",
    sub: "Six final images of the finished model",
    hall: 2,
  },
  ...works.slice(0, 6).map((_, i) => workStop(i)),
  {
    kind: "gate",
    pos: [0, 1.65, -23.4],
    look: [0, 1.65, -32],
    title: "Hall III · Process",
    sub: "Clay, UVs, shading and the reason for it all",
    hall: 3,
  },
  ...works.slice(6).map((_, i) => workStop(i + 6)),
  {
    kind: "end",
    pos: [0, 1.7, -37.6],
    look: [0, 2.35, -44],
    title: "Subham Maharana",
    sub: "Thanks for walking through",
    hall: 3,
  },
]

export const workStopIndex = (workIndex: number) => stops.findIndex((s) => s.work === workIndex)
