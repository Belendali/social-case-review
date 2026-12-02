/* ------------------------------------------------------------------
   Fun Things — a horizontal wheel of 16:9 captures.
   Appended to Examples.tsx; reuses the file's existing imports
   (useRef, useState, useEffect, addPropertyControls, ControlType).
------------------------------------------------------------------ */

const FTW_FONT = "'Jost', 'Helvetica Neue', sans-serif"

const FTW_CSS = `
.ftw { position: relative; width: 100%; height: 100%; overflow: hidden; background: #09090b;
  color: #fff; font-family: ${FTW_FONT}; --card: 760px; --gap: 640px; }
.ftw * { box-sizing: border-box; }
.ftw-stars { position: absolute; inset: 0; z-index: 0; pointer-events: none; }
.ftw-shell { position: relative; z-index: 1; height: 100%; display: grid; grid-template-rows: auto 1fr auto; }

.ftw-top { display: flex; align-items: flex-start; justify-content: space-between; padding: 38px 48px 0; gap: 24px; }
.ftw-head { display: flex; align-items: flex-start; gap: 22px; }
.ftw-back { width: 44px; height: 44px; border-radius: 50%; border: 1px solid rgba(255,255,255,.18);
  display: grid; place-items: center; color: rgba(255,255,255,.46); font-size: 17px; text-decoration: none;
  flex: 0 0 auto; transition: color .3s, border-color .3s, transform .3s; }
.ftw-back:hover { color: #fff; border-color: rgba(255,255,255,.4); transform: translateX(-2px); }
.ftw h1 { margin: 0; font-size: 34px; font-weight: 500; letter-spacing: -.01em; line-height: 1.1; }
.ftw-sub { margin: 7px 0 0; font-style: italic; font-size: 18px; color: rgba(255,255,255,.46); }
.ftw-chips { display: flex; gap: 8px; margin-top: 14px; }
.ftw-chip { font-size: 12.5px; color: rgba(255,255,255,.46); border: 1px solid rgba(255,255,255,.18);
  border-radius: 999px; padding: 5px 13px; }
.ftw-soon { font-size: 12px; letter-spacing: .14em; color: rgba(255,255,255,.26); padding-top: 10px; white-space: nowrap; }

.ftw-stage { position: relative; perspective: 1500px; overflow: hidden; touch-action: none; cursor: grab; }
.ftw-stage.dragging { cursor: grabbing; }
.ftw-track { position: absolute; inset: 0; transform-style: preserve-3d; }

.ftw-cell { position: absolute; left: 50%; top: 50%; width: var(--card); height: calc(var(--card) * 9 / 16);
  margin-left: calc(var(--card) / -2); margin-top: calc(var(--card) * -9 / 32);
  transform-style: preserve-3d; will-change: transform, opacity; }
.ftw-card { position: absolute; inset: 0; border-radius: 18px; overflow: hidden;
  background: linear-gradient(165deg, rgba(255,255,255,.07) 0%, rgba(255,255,255,.022) 42%, rgba(255,255,255,.008) 100%), #0d0d11;
  box-shadow: inset 0 1px 0 rgba(255,255,255,.08), 0 44px 100px rgba(0,0,0,.6); transition: box-shadow .5s ease; }
.ftw-card::after { content: ""; position: absolute; inset: 0; border-radius: 18px;
  border: 1px solid rgba(255,255,255,.07); transition: border-color .5s ease; pointer-events: none; }
.ftw-cell.on .ftw-card { box-shadow: inset 0 1px 0 rgba(255,255,255,.14), 0 56px 130px rgba(0,0,0,.72), 0 0 100px rgba(255,255,255,.04); }
.ftw-cell.on .ftw-card::after { border-color: rgba(255,255,255,.15); }
.ftw-card img, .ftw-card video { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; display: block; }

.ftw-ph { position: absolute; inset: 0; display: grid; place-items: center; align-content: center; gap: 10px; text-align: center; }
.ftw-ph b { font-weight: 400; font-size: 44px; color: rgba(255,255,255,.22); line-height: 1; }
.ftw-ph span { font-size: 10.5px; letter-spacing: .2em; text-transform: uppercase; color: rgba(255,255,255,.2); }

.ftw-caption { position: relative; height: 96px; text-align: center; margin-top: 4px; }
.ftw-cap { position: absolute; inset: 0; opacity: 0; transform: translateY(8px);
  transition: opacity .4s ease, transform .4s cubic-bezier(.22,1,.36,1); }
.ftw-cap.on { opacity: 1; transform: none; }
.ftw-cap h2 { margin: 0; font-size: 23px; font-weight: 500; letter-spacing: -.01em; }
.ftw-cap p { margin: 7px 0 0; font-size: 13.6px; color: rgba(255,255,255,.46); }
.ftw-cap i { display: block; margin-top: 9px; font-style: normal; font-size: 11px; letter-spacing: .16em;
  text-transform: uppercase; color: rgba(255,255,255,.26); }

.ftw-dots { display: flex; justify-content: center; gap: 9px; padding: 6px 0 44px; }
.ftw-dot { width: 6px; height: 6px; border-radius: 50%; border: 0; padding: 0; background: rgba(255,255,255,.2);
  cursor: pointer; transition: background .3s, transform .3s; }
.ftw-dot:hover { background: rgba(255,255,255,.45); }
.ftw-dot.on { background: #fff; transform: scale(1.25); }
.ftw-hint { position: absolute; right: 48px; bottom: 46px; z-index: 2; font-size: 11.5px;
  letter-spacing: .12em; color: rgba(255,255,255,.26); }

@media (max-width: 1200px) { .ftw { --card: 600px; --gap: 520px; } }
@media (max-width: 900px) {
  .ftw { --card: 380px; --gap: 330px; }
  .ftw-top { padding: 24px 22px 0; }
  .ftw h1 { font-size: 26px; } .ftw-sub { font-size: 16px; }
  .ftw-soon { display: none; }
  .ftw-hint { right: 22px; bottom: 28px; }
}
`

/* a drifting starfield. On the Framer canvas it paints one frame and stops,
   so the canvas sandbox heartbeat never has a loop to fight. */
function FtwStars({ still }) {
    const ref = useRef(null)
    useEffect(() => {
        const c = ref.current
        if (!c) return
        const x = c.getContext("2d")
        const reduce = still || matchMedia("(prefers-reduced-motion: reduce)").matches
        let stars = [],
            w = 0,
            h = 0,
            raf = 0
        const dpr = window.devicePixelRatio || 1
        function build() {
            const r = c.getBoundingClientRect()
            w = c.width = Math.max(1, r.width * dpr)
            h = c.height = Math.max(1, r.height * dpr)
            const n = Math.min(260, Math.round((r.width * r.height) / 9000))
            stars = Array.from({ length: n }, () => ({
                x: Math.random() * w,
                y: Math.random() * h,
                r: (Math.random() * 1.3 + 0.25) * dpr,
                a: Math.random() * 0.5 + 0.08,
                v: (Math.random() * 0.12 + 0.02) * dpr,
            }))
        }
        function draw() {
            x.clearRect(0, 0, w, h)
            x.fillStyle = "#fff"
            for (const s of stars) {
                x.globalAlpha = s.a
                x.beginPath()
                x.arc(s.x, s.y, s.r, 0, 6.283)
                x.fill()
                if (!reduce) {
                    s.x -= s.v
                    if (s.x < -2) {
                        s.x = w + 2
                        s.y = Math.random() * h
                    }
                }
            }
            x.globalAlpha = 1
            if (!reduce) raf = requestAnimationFrame(draw)
        }
        build()
        draw()
        let ro = null
        if (!still) {
            ro = new ResizeObserver(() => {
                build()
                if (reduce) draw()
            })
            ro.observe(c)
        }
        return () => {
            cancelAnimationFrame(raf)
            if (ro) ro.disconnect()
        }
    }, [still])
    return <canvas ref={ref} className="ftw-stars" aria-hidden="true" />
}

/**
 * @framerSupportedLayoutWidth any
 * @framerSupportedLayoutHeight any
 * @framerIntrinsicWidth 1200
 * @framerIntrinsicHeight 800
 */
export function FunThingsWheel(props) {
    const {
        heading = "Fun Things",
        sub = "Little experiments, built for no reason.",
        chips = "AI, Figma, Code",
        soon = "MORE COMING SOON…",
        hint = "SCROLL OR DRAG",
        backHref = "/",
        items = [],
    } = props

    const onCanvas = RenderTarget.current() === RenderTarget.canvas

    const stageRef = useRef(null)
    const cellRefs = useRef([])
    const posRef = useRef(0)
    const targetRef = useRef(0)
    const rafRef = useRef(0)
    const [active, setActive] = useState(0)
    const n = items.length

    /* place every card for the current fractional position */
    const paint = () => {
        const stage = stageRef.current
        if (!stage) return
        const gap = parseFloat(getComputedStyle(stage).getPropertyValue("--gap")) || 640
        const pos = posRef.current
        cellRefs.current.forEach((cell, i) => {
            if (!cell) return
            const d = i - pos
            const ad = Math.abs(d)
            if (ad > 2.6) {
                cell.style.visibility = "hidden"
                return
            }
            cell.style.visibility = "visible"
            const scale = Math.max(0.34, 1 - ad * 0.18)
            cell.style.transform =
                "translate3d(" + d * gap + "px,0," + -ad * 150 + "px) rotateY(" + -d * 15 + "deg) scale(" + scale + ")"
            cell.style.opacity = String(Math.max(0, 1 - ad * 0.42))
            cell.style.zIndex = String(100 - Math.round(ad * 10))
            cell.classList.toggle("on", Math.round(pos) === i)
        })
        const near = Math.max(0, Math.min(n - 1, Math.round(pos)))
        setActive((prev) => (prev === near ? prev : near))
    }

    const tick = () => {
        posRef.current += (targetRef.current - posRef.current) * 0.12
        if (Math.abs(targetRef.current - posRef.current) < 0.0008) {
            posRef.current = targetRef.current
            paint()
            rafRef.current = 0
            return
        }
        paint()
        rafRef.current = requestAnimationFrame(tick)
    }
    const kick = () => {
        if (onCanvas) {
            posRef.current = targetRef.current
            paint()
            return
        }
        if (!rafRef.current) rafRef.current = requestAnimationFrame(tick)
    }
    const go = (i) => {
        targetRef.current = Math.max(0, Math.min(n - 1, i))
        kick()
    }

    useEffect(() => {
        paint()
        return () => cancelAnimationFrame(rafRef.current)
    }, [n])

    /* only the card in focus plays */
    useEffect(() => {
        cellRefs.current.forEach((cell, i) => {
            const v = cell && cell.querySelector("video")
            if (!v) return
            if (i === active) v.play().catch(() => {})
            else v.pause()
        })
    }, [active])

    /* wheel — either axis, landing on a whole card */
    useEffect(() => {
        const stage = stageRef.current
        if (!stage || onCanvas) return
        let settle = 0
        const onWheel = (e) => {
            e.preventDefault()
            const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY
            targetRef.current = Math.max(0, Math.min(n - 1, targetRef.current + d / 420))
            clearTimeout(settle)
            settle = setTimeout(() => go(Math.round(targetRef.current)), 110)
            kick()
        }
        stage.addEventListener("wheel", onWheel, { passive: false })
        return () => {
            stage.removeEventListener("wheel", onWheel)
            clearTimeout(settle)
        }
    }, [n])

    /* drag */
    const drag = useRef({ down: false, x: 0, from: 0, moved: false })
    const onDown = (e) => {
        drag.current = { down: true, x: e.clientX, from: targetRef.current, moved: false }
        stageRef.current.classList.add("dragging")
        e.currentTarget.setPointerCapture(e.pointerId)
    }
    const onMove = (e) => {
        const d = drag.current
        if (!d.down) return
        const stage = stageRef.current
        const gap = parseFloat(getComputedStyle(stage).getPropertyValue("--gap")) || 640
        const dx = e.clientX - d.x
        if (Math.abs(dx) > 4) d.moved = true
        targetRef.current = Math.max(0, Math.min(n - 1, d.from - dx / gap))
        kick()
    }
    const onUp = () => {
        const d = drag.current
        if (!d.down) return
        d.down = false
        stageRef.current.classList.remove("dragging")
        if (d.moved) go(Math.round(targetRef.current))
    }

    return (
        <div className="ftw">
            <style>{FTW_CSS}</style>
            <FtwStars still={onCanvas} />
            <div className="ftw-shell">
                <div className="ftw-top">
                    <div className="ftw-head">
                        <a className="ftw-back" href={backHref} aria-label="Back">
                            ‹
                        </a>
                        <div>
                            <h1>{heading}</h1>
                            <p className="ftw-sub">{sub}</p>
                            <div className="ftw-chips">
                                {String(chips)
                                    .split(",")
                                    .map((c) => c.trim())
                                    .filter(Boolean)
                                    .map((c, i) => (
                                        <span className="ftw-chip" key={i}>
                                            {c}
                                        </span>
                                    ))}
                            </div>
                        </div>
                    </div>
                    <div className="ftw-soon">{soon}</div>
                </div>

                <div
                    className="ftw-stage"
                    ref={stageRef}
                    onPointerDown={onDown}
                    onPointerMove={onMove}
                    onPointerUp={onUp}
                    onPointerCancel={onUp}
                >
                    <div className="ftw-track">
                        {items.map((it, i) => (
                            <div
                                className="ftw-cell"
                                key={i}
                                ref={(el) => (cellRefs.current[i] = el)}
                                onClick={() => {
                                    if (!drag.current.moved && Math.round(posRef.current) !== i) go(i)
                                }}
                            >
                                <div className="ftw-card">
                                    {it.video ? (
                                        <video src={it.video} muted loop playsInline preload="auto" />
                                    ) : it.image ? (
                                        <img src={it.image.src || it.image} alt={it.title || ""} />
                                    ) : (
                                        <div className="ftw-ph">
                                            <b>{String(i + 1).padStart(2, "0")}</b>
                                            <span>capture goes here</span>
                                        </div>
                                    )}
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                <div>
                    <div className="ftw-caption">
                        {items.map((it, i) => (
                            <div className={"ftw-cap" + (i === active ? " on" : "")} key={i}>
                                <h2>{it.title}</h2>
                                <p>{it.note}</p>
                                <i>{it.meta}</i>
                            </div>
                        ))}
                    </div>
                    <div className="ftw-dots">
                        {items.map((it, i) => (
                            <button
                                key={i}
                                type="button"
                                aria-label={it.title || "item " + (i + 1)}
                                className={"ftw-dot" + (i === active ? " on" : "")}
                                onClick={() => go(i)}
                            />
                        ))}
                    </div>
                </div>
            </div>
            <div className="ftw-hint">{hint}</div>
        </div>
    )
}

FunThingsWheel.displayName = "Fun Things Wheel"

addPropertyControls(FunThingsWheel, {
    heading: { type: ControlType.String, title: "Heading", defaultValue: "Fun Things" },
    sub: {
        type: ControlType.String,
        title: "Subtitle",
        defaultValue: "Little experiments, built for no reason.",
    },
    chips: { type: ControlType.String, title: "Chips", defaultValue: "AI, Figma, Code" },
    soon: { type: ControlType.String, title: "Top right", defaultValue: "MORE COMING SOON…" },
    hint: { type: ControlType.String, title: "Hint", defaultValue: "SCROLL OR DRAG" },
    backHref: { type: ControlType.String, title: "Back link", defaultValue: "/" },
    items: {
        type: ControlType.Array,
        title: "Items",
        control: {
            type: ControlType.Object,
            controls: {
                title: { type: ControlType.String, title: "Title", defaultValue: "Untitled" },
                note: { type: ControlType.String, title: "Note", defaultValue: "" },
                meta: { type: ControlType.String, title: "Meta", defaultValue: "" },
                video: { type: ControlType.File, title: "Video", allowedFileTypes: ["mp4", "webm", "mov"] },
                image: { type: ControlType.ResponsiveImage, title: "Image" },
            },
        },
        defaultValue: [
            { title: "Study Room", note: "A 3D room that remembers what you were working on.", meta: "Three.js · 2026" },
            { title: "NYC Coin Rush", note: "Night-time Manhattan, and a lot of coins to collect.", meta: "Three.js · 2026" },
            { title: "Wanaka Cover", note: "A skill that turns a player's game into a cover.", meta: "AI skill · 2026" },
            { title: "YOURSONG", note: "Tell it your story, it writes you a song.", meta: "Product · 2026" },
            { title: "Evella", note: "Three minutes of calm, written fresh every morning.", meta: "Product · 2026" },
            { title: "LiveStatus", note: "A light, always-on link between two people.", meta: "Shipped · 2026" },
            { title: "3D Traits", note: "Five shapes that add up to a personality.", meta: "Three.js · 2026" },
        ],
    },
})
