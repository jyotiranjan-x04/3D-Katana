"use client"
import { useProgress } from "@react-three/drei"
import dynamic from "next/dynamic"
import { useEffect, useRef, useState } from "react"
import { artist, CORRIDOR, katana, KATANA_POS, OPENING, PARTITIONS, project, stages, stops, works, workStopIndex } from "@/lib/content"
import { goTo, LAST, Panel, rig, step, useGallery } from "@/lib/store"

const Scene = dynamic(() => import("./scene/Scene"), { ssr: false })
const Viewer = dynamic(() => import("./viewer/Viewer"), { ssr: false })

const Arrow = ({ dir = "right" }: { dir?: "right" | "left" | "out" }) => (
  <svg viewBox="0 0 20 20" aria-hidden="true" className={`arrow arrow-${dir}`}>
    {dir === "out" ? (
      <path d="M6 14 14 6M7.5 6H14v6.5" fill="none" stroke="currentColor" strokeWidth="1.6" />
    ) : (
      <path d="M4 10h11M11 5.5 15.5 10 11 14.5" fill="none" stroke="currentColor" strokeWidth="1.6" />
    )}
  </svg>
)

/* ---------------- loader: the gallery opens with a single sword cut ---------------- */
function Loader() {
  const { progress } = useProgress()
  const ready = useGallery((s) => s.ready)
  const face = (hidden: boolean) => (
    <div className="load-in" aria-hidden={hidden || undefined}>
      <span className="load-kanji">刀</span>
      <div className="load-bar">
        <i style={{ transform: `scaleX(${Math.max(0.04, progress / 100)})` }} />
      </div>
      <p>
        Forging the gallery <span>{Math.round(progress)}%</span>
      </p>
    </div>
  )
  return (
    <div className={ready ? "load done" : "load"} aria-hidden={ready} role={ready ? undefined : "status"}>
      <div className="load-half load-a">{face(false)}</div>
      <div className="load-half load-b">{face(true)}</div>
      <i className="load-cut" />
    </div>
  )
}

/* ---------------- header ---------------- */
function Header() {
  const panel = useGallery((s) => s.panel)
  const open = useGallery((s) => s.open)
  const close = useGallery((s) => s.close)
  const openViewer = useGallery((s) => s.openViewer)
  const items: [string, Panel][] = [
    ["Works", { type: "works" }],
    ["About", { type: "about" }],
    ["Contact", { type: "contact" }],
  ]
  return (
    <header className="top">
      <button
        type="button"
        className="logo"
        onClick={() => {
          close()
          goTo(0)
        }}
      >
        <span className="logo-mark">刀</span>
        {artist.name}
      </button>
      <nav className="nav panel" aria-label="Main">
        <button type="button" className="nav-a" aria-current={!panel ? "page" : undefined} onClick={close}>
          Gallery
        </button>
        {items.map(([label, p]) => (
          <button
            key={label}
            type="button"
            className="nav-a"
            aria-current={panel?.type === p!.type ? "page" : undefined}
            onClick={() => open(p)}
          >
            {label}
          </button>
        ))}
        <button type="button" className="nav-a nav-3d" onClick={openViewer}>
          View in 3D
        </button>
      </nav>
      <button type="button" className="menu-btn panel" onClick={() => open({ type: "menu" })}>
        Menu
      </button>
    </header>
  )
}

/* ---------------- intro + stop card ---------------- */
function Intro() {
  const stop = useGallery((s) => s.stop)
  const ready = useGallery((s) => s.ready)
  const panel = useGallery((s) => s.panel)
  const openViewer = useGallery((s) => s.openViewer)
  const on = stop === 0 && ready && !panel
  // the first reveal waits for the cut and the camera; later returns are quick
  const [first, setFirst] = useState(true)
  useEffect(() => {
    if (!on && ready && first) setFirst(false)
  }, [on, ready, first])
  return (
    <section
      className={on ? "intro" : "intro off"}
      style={{ ["--d" as string]: first ? "1.15s" : "0.12s" }}
      aria-hidden={!on}
      {...(!on ? { inert: true } : {})}
    >
      <h1>
        <span className="ln">
          <span>{katana.name}</span>
        </span>
        <span className="ln ln-sub">
          <em>
            <span lang="ja">{katana.kanji}</span> Japanese katana
          </em>
        </span>
      </h1>
      <p className="lead">
        A walk-through gallery of {katana.name}, the &ldquo;{katana.meaning}&rdquo;, a katana I modelled, textured and rendered
        in Blender, from the first clay pass to the final image.
      </p>
      <p className="meta">
        <span>{artist.name}</span>
        <span>{artist.role}</span>
        <span>{project.kicker}</span>
      </p>
      <div className="intro-actions">
        <button type="button" className="btn" onClick={() => goTo(1)}>
          Enter the gallery <Arrow />
        </button>
        <button type="button" className="btn btn-ghost" onClick={openViewer}>
          View in 3D
        </button>
        <span className="hint">Scroll or swipe to walk · drag to look</span>
      </div>
    </section>
  )
}

function StopCard() {
  const stop = useGallery((s) => s.stop)
  const settled = useGallery((s) => s.settled)
  const panel = useGallery((s) => s.panel)
  const open = useGallery((s) => s.open)
  const openViewer = useGallery((s) => s.openViewer)
  const s = stops[stop]
  const on = stop > 0 && settled && !panel
  const action = () => {
    if (s.kind === "work") open({ type: "work", index: s.work! })
    else if (s.kind === "end") open({ type: "contact" })
    else if (s.kind === "katana") openViewer()
    else step(1)
  }
  const actionLabel = s.kind === "work" ? "View work" : s.kind === "end" ? "Get in touch" : s.kind === "katana" ? "View in 3D" : "Walk in"
  return (
    <div className={on ? "card panel" : "card panel off"} data-hall={s.hall} aria-live="polite" {...(!on ? { inert: true } : {})}>
      <div className="card-in" key={stop}>
        <span className="card-info">
          <strong>{s.title}</strong>
          <span>{s.sub}</span>
        </span>
        <button type="button" className="card-b" onClick={action}>
          {actionLabel} <Arrow />
        </button>
      </div>
    </div>
  )
}

/* ---------------- floor plan ---------------- */
const PW = 240,
  PH = 62
const px = (z: number) => 10 + ((CORRIDOR.start - z) / (CORRIDOR.start - CORRIDOR.end)) * (PW - 20)
const py = (x: number) => 8 + ((x + CORRIDOR.halfWidth) / (CORRIDOR.halfWidth * 2)) * (PH - 16)

// cumulative length of the route on the plan, so the walked part can be drawn exactly
const ROUTE = stops.map((s) => [px(s.pos[2]), py(s.pos[0])] as const)
const CUM = ROUTE.reduce<number[]>((acc, p, i) => {
  acc.push(i ? acc[i - 1] + Math.hypot(p[0] - ROUTE[i - 1][0], p[1] - ROUTE[i - 1][1]) : 0)
  return acc
}, [])
const ROUTE_LEN = CUM[CUM.length - 1]

function Plan() {
  const dot = useRef<SVGGElement>(null)
  const bar = useRef<HTMLDivElement>(null)
  const walked = useRef<SVGPolylineElement>(null)
  const stop = useGallery((s) => s.stop)
  const panel = useGallery((s) => s.panel)
  const ready = useGallery((s) => s.ready)

  useEffect(() => {
    let id = 0
    const tick = () => {
      // camera position and heading on the plan, read straight from the rig each frame
      const i = Math.min(LAST - 1, Math.floor(rig.progress))
      const f = rig.progress - i
      const a = stops[i],
        b = stops[i + 1] ?? a
      const cx = a.pos[0] + (b.pos[0] - a.pos[0]) * f
      const cz = a.pos[2] + (b.pos[2] - a.pos[2]) * f
      const lx = a.look[0] + (b.look[0] - a.look[0]) * f
      const lz = a.look[2] + (b.look[2] - a.look[2]) * f
      const ang = (Math.atan2(py(lx) - py(cx), px(lz) - px(cz)) * 180) / Math.PI - rig.yaw * 57.3
      dot.current?.setAttribute("transform", `translate(${px(cz)} ${py(cx)}) rotate(${ang})`)
      if (bar.current) bar.current.style.transform = `scaleX(${rig.progress / LAST})`
      const len = CUM[i] + (CUM[i + 1] - CUM[i]) * f
      walked.current?.setAttribute("stroke-dashoffset", String(ROUTE_LEN - len))
      id = requestAnimationFrame(tick)
    }
    id = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(id)
  }, [])

  const W = CORRIDOR.halfWidth
  const bands: [number, number, number][] = [
    [CORRIDOR.start, PARTITIONS[0], 1],
    [PARTITIONS[0], PARTITIONS[1], 2],
    [PARTITIONS[1], CORRIDOR.end, 3],
  ]
  return (
    <aside className={ready && !panel ? "plan panel" : "plan panel off"} aria-label="Gallery plan">
      <div className="plan-head">
        <span>Hall {["I", "II", "III"][stops[stop].hall - 1]}</span>
        <span>
          {stop} <i>of</i> {LAST}
        </span>
      </div>
      <div className="plan-map">
        <svg viewBox={`0 0 ${PW} ${PH}`} aria-hidden="true">
          {bands.map(([a, b, h]) => (
            <rect key={h} x={px(a)} y={py(-W)} width={px(b) - px(a)} height={py(W) - py(-W)} className={`p-band p-band-${h}`} />
          ))}
          <rect x={px(CORRIDOR.start)} y={py(-W)} width={px(CORRIDOR.end) - px(CORRIDOR.start)} height={py(W) - py(-W)} className="p-wall" />
          {PARTITIONS.map((z) => (
            <g key={z} className="p-solid">
              <line x1={px(z)} x2={px(z)} y1={py(-W)} y2={py(-OPENING)} />
              <line x1={px(z)} x2={px(z)} y1={py(OPENING)} y2={py(W)} />
            </g>
          ))}
          <rect x={px(KATANA_POS[2]) - 2} y={py(-1)} width={4} height={py(1) - py(-1)} className="p-plinth" />
          <polyline points={ROUTE.map((p) => p.join(",")).join(" ")} className="p-route" />
          <polyline
            ref={walked}
            points={ROUTE.map((p) => p.join(",")).join(" ")}
            className="p-walked"
            strokeDasharray={`${ROUTE_LEN} ${ROUTE_LEN}`}
            strokeDashoffset={ROUTE_LEN}
          />
          {works.map((w) => (
            <line key={w.id} x1={px(w.z + w.width / 2)} x2={px(w.z - w.width / 2)} y1={py(w.side * W)} y2={py(w.side * W)} className="p-work" />
          ))}
          <g ref={dot}>
            <path d="M0 0 L12 -6 A13 13 0 0 1 12 6 Z" className="p-cone" />
            <circle r="2.6" className="p-dot" />
          </g>
        </svg>
        <div className="ticks">
          {works.map((w, i) => {
            const si = workStopIndex(i)
            return (
              <button
                key={w.id}
                type="button"
                style={{ left: `${(px(w.z) / PW) * 100}%`, top: `${(py(w.side * W) / PH) * 100}%` }}
                aria-label={w.title}
                aria-current={stop === si ? "true" : undefined}
                onClick={() => goTo(si)}
              >
                <i />
              </button>
            )
          })}
        </div>
      </div>
      <div className="track">
        <div ref={bar} />
      </div>
      <div className="walk">
        <button type="button" className="link step" onClick={() => step(-1)} disabled={stop === 0}>
          <Arrow dir="left" /> Back
        </button>
        <button type="button" className="link step" onClick={() => step(1)} disabled={stop === LAST}>
          Next <Arrow />
        </button>
      </div>
    </aside>
  )
}

/* ---------------- drawer panels ---------------- */
function WorkPanel({ index }: { index: number }) {
  const open = useGallery((s) => s.open)
  const w = works[index]
  const prev = works[(index - 1 + works.length) % works.length]
  const next = works[(index + 1) % works.length]
  const go = (i: number) => {
    open({ type: "work", index: i })
    goTo(workStopIndex(i))
  }
  return (
    <article className="page" key={w.id}>
      <h2>{w.title}</h2>
      <p className="lead">
        {w.sub} <span className="lead-hall">· {w.hall === 2 ? "Hall II, Renders" : "Hall III, Process"}</span>
      </p>
      <figure className="fig">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={w.image} alt={`${w.title}: ${w.sub}`} />
      </figure>
      <div className="p-grid">
        <div className="story">
          <section>
            <h3>Brief</h3>
            <p>{w.brief}</p>
          </section>
          <section>
            <h3>Idea</h3>
            <p>{w.idea}</p>
          </section>
          <section>
            <h3>Result</h3>
            <p>{w.result}</p>
          </section>
        </div>
        <dl className="facts">
          <div>
            <dt>Project</dt>
            <dd>{project.title}</dd>
          </div>
          {w.facts.map(([k, v]) => (
            <div key={k}>
              <dt>{k}</dt>
              <dd>{v}</dd>
            </div>
          ))}
          <div>
            <dt>Year</dt>
            <dd>{project.year}</dd>
          </div>
        </dl>
      </div>
      <nav className="p-nav">
        <button type="button" onClick={() => go((index - 1 + works.length) % works.length)}>
          <small>Previous</small>
          <span>{prev.title}</span>
        </button>
        <button type="button" onClick={() => go((index + 1) % works.length)}>
          <small>Next</small>
          <span>{next.title}</span>
        </button>
      </nav>
    </article>
  )
}

function WorksPanel() {
  const close = useGallery((s) => s.close)
  const openViewer = useGallery((s) => s.openViewer)
  return (
    <div className="page">
      <h2>Works</h2>
      <p className="lead">
        Twelve pieces in two halls, plus {katana.name} itself in the first. Pick one to walk straight to it.
      </p>
      <ul className="rows">
        <li>
          <button type="button" onClick={openViewer}>
            <span className="row-k" lang="ja">
              {katana.kanji}
            </span>
            <strong>{katana.name} in 3D</strong>
            <span>Hall I · orbit the model</span>
            <Arrow />
          </button>
        </li>
        {works.map((w, i) => (
          <li key={w.id} style={{ ["--i" as string]: i + 1 }}>
            <button
              type="button"
              onClick={() => {
                close()
                goTo(workStopIndex(i))
              }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={w.thumb} alt="" loading="lazy" />
              <strong>{w.title}</strong>
              <span>{w.hall === 2 ? "Hall II" : "Hall III"} · {w.sub.split(" · ")[0]}</span>
              <Arrow />
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}

function AboutPanel() {
  const open = useGallery((s) => s.open)
  const openViewer = useGallery((s) => s.openViewer)
  return (
    <div className="page">
      <h2>{artist.name}</h2>
      <p className="lead">
        I&apos;m a 3D artist in the fourth year of a Bachelor of Visual Arts. I build objects in Blender, from the first
        blockout through UVs and shading to the final render.
      </p>
      <figure className="fig">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/works/hero.webp" alt={`${katana.name}, the finished katana, resting on its wooden stand`} />
      </figure>
      <div className="text">
        <p>
          <strong>{katana.name}</strong> (<span lang="ja">{katana.kanji}</span>, &ldquo;{katana.meaning}&rdquo;) is my SOM
          project in forged weapon design. It studies how the blade, handle, guard and saya relate to each other. Each component
          is modelled separately so the construction stays readable, and a display stand brings them together.
        </p>
      </div>
      <h3 className="sec">How it was made</h3>
      <ol className="stages">
        {stages.map((p) => (
          <li key={p.title}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={p.image} alt="" loading="lazy" />
            <div>
              <h4>{p.title}</h4>
              <ul>
                {p.points.map((t) => (
                  <li key={t}>{t}</li>
                ))}
              </ul>
            </div>
          </li>
        ))}
      </ol>
      <button type="button" className="btn btn-ghost" onClick={openViewer}>
        Orbit {katana.name} in 3D
      </button>
      <dl className="facts">
        <div>
          <dt>Discipline</dt>
          <dd>{project.discipline}</dd>
        </div>
        <div>
          <dt>Software</dt>
          <dd>{project.software}</dd>
        </div>
        <div>
          <dt>Workflow</dt>
          <dd>Modelling · UVs · Shading · Lighting · Rendering</dd>
        </div>
        <div>
          <dt>Programme</dt>
          <dd>BVA, 4th year</dd>
        </div>
      </dl>
      <button type="button" className="btn" onClick={() => open({ type: "contact" })}>
        Get in touch <Arrow />
      </button>
    </div>
  )
}

function ContactPanel() {
  return (
    <div className="page">
      <h2>Let&apos;s make something</h2>
      <p className="lead">
        For projects, collaborations or a conversation about the work, write to me directly.
      </p>
      <a className="mail" href={`mailto:${artist.email}`}>
        {artist.email}
      </a>
    </div>
  )
}

function MenuPanel() {
  const open = useGallery((s) => s.open)
  const close = useGallery((s) => s.close)
  const openViewer = useGallery((s) => s.openViewer)
  return (
    <div className="page">
      <nav className="menu-list" aria-label="Menu">
        <button type="button" onClick={close}>
          Gallery
        </button>
        <button type="button" onClick={openViewer}>
          View in 3D
        </button>
        <button type="button" onClick={() => open({ type: "works" })}>
          Works
        </button>
        <button type="button" onClick={() => open({ type: "about" })}>
          About
        </button>
        <button type="button" onClick={() => open({ type: "contact" })}>
          Contact
        </button>
      </nav>
    </div>
  )
}

function Drawer() {
  const panel = useGallery((s) => s.panel)
  const close = useGallery((s) => s.close)
  const [shown, setShown] = useState<Panel>(null)
  const sheet = useRef<HTMLDivElement>(null)
  const returnTo = useRef<HTMLElement | null>(null)

  useEffect(() => {
    if (panel) {
      if (!shown) returnTo.current = document.activeElement as HTMLElement
      setShown(panel)
      sheet.current?.scrollTo({ top: 0 })
      requestAnimationFrame(() => sheet.current?.focus({ preventScroll: true }))
      return
    }
    returnTo.current?.focus?.({ preventScroll: true })
    // keep the old content on screen while the drawer slides away
    const t = setTimeout(() => setShown(null), 700)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [panel])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && useGallery.getState().panel) close()
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [close])

  const name = shown ? (shown.type === "work" ? works[shown.index].title : shown.type[0].toUpperCase() + shown.type.slice(1)) : ""
  return (
    <div className={panel ? "layer open" : "layer"} {...(!panel ? { inert: true } : {})}>
      <button type="button" className="scrim" aria-label="Close panel" onClick={close} tabIndex={-1} />
      <div className="drawer" role="dialog" aria-modal="true" aria-label={name}>
        <button type="button" className="tab" aria-label="Close panel" onClick={close}>
          <svg viewBox="0 0 20 20" aria-hidden="true">
            <path d="M5 5l10 10M15 5 5 15" stroke="currentColor" strokeWidth="1.6" />
          </svg>
        </button>
        <div className="sheet" ref={sheet} tabIndex={-1} data-scrolls>
          {shown?.type === "work" && <WorkPanel index={shown.index} />}
          {shown?.type === "works" && <WorksPanel />}
          {shown?.type === "about" && <AboutPanel />}
          {shown?.type === "contact" && <ContactPanel />}
          {shown?.type === "menu" && <MenuPanel />}
        </div>
      </div>
    </div>
  )
}

/* ---------------- fallback without WebGL ---------------- */
function Fallback() {
  const open = useGallery((s) => s.open)
  return (
    <main className="fallback">
      <h1>
        {katana.name} <em>Japanese katana</em>
      </h1>
      <p className="lead">Your browser can&apos;t show the 3D gallery, so here are the works as a list.</p>
      <ul className="fb-grid">
        {works.map((w, i) => (
          <li key={w.id}>
            <button type="button" onClick={() => open({ type: "work", index: i })}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={w.thumb} alt="" loading="lazy" />
              <strong>{w.title}</strong>
              <span>{w.sub}</span>
            </button>
          </li>
        ))}
      </ul>
    </main>
  )
}

export default function Experience() {
  const [gl, setGl] = useState<boolean | null>(null)
  useEffect(() => {
    const c = document.createElement("canvas")
    setGl(!!(c.getContext("webgl2") || c.getContext("webgl")))
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)")
    rig.reduced = mq.matches
    const on = () => (rig.reduced = mq.matches)
    mq.addEventListener("change", on)
    return () => mq.removeEventListener("change", on)
  }, [])

  if (gl === false)
    return (
      <>
        <Header />
        <Fallback />
        <Drawer />
      </>
    )

  return (
    <div className="room">
      <div className="stage">{gl && <Scene />}</div>
      <Loader />
      <Header />
      <Intro />
      <StopCard />
      <Plan />
      <Drawer />
      <ViewerLayer />
    </div>
  )
}

function ViewerLayer() {
  const on = useGallery((s) => s.viewer)
  return on ? <Viewer /> : null
}
