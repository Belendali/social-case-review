/* ------------------------------------------------------------------
   Fun Things — a sliding reel. Cards travel left and right; the one in
   the middle grows and sharpens, the ones beside it shrink and blur.
   Drag, arrows and dots all drive the same position.
------------------------------------------------------------------ */

const FTW_FONT = "'Jost', 'Helvetica Neue', sans-serif"

/* a spare palette, kept for reference; the glow now takes its colour
   from the Glow colour control, or from a card's own Glow override */
const FTW_TINTS = ["#7b5cff", "#4b6bff", "#9a5cff", "#3f7fff", "#6a4bd6"]

/* a grain plate: static film noise, the texture the whole backdrop sits under */
const FTW_GRAIN =
    "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='180' height='180'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='3' stitchTiles='stitch'/><feColorMatrix type='saturate' values='0'/></filter><rect width='180' height='180' filter='url(%23n)'/></svg>\")"

const FTW_CSS = `
@import url('https://fonts.googleapis.com/css2?family=Pixelify+Sans:wght@400;500;600&display=swap');
.ftw { position: relative; width: 100%; height: 100%; min-height: 460px; overflow: hidden;
  background-color: #07070b; color: #fff; font-family: ${FTW_FONT};
  --mx: .5; --my: .42; --tint: #7b5cff;
  --gs: 1; --go: 1; --gb: 90; }
.ftw * { box-sizing: border-box; }

/* ---------- backdrop ---------- */
/* big soft pools of colour, drifting on their own and leaning towards
   the pointer; the tint follows whichever card is in the middle */
.ftw-bg { position: absolute; inset: 0; pointer-events: none; overflow: hidden; }
.ftw-bg i { position: absolute; display: block; border-radius: 50%;
  filter: blur(calc(var(--gb) * 1px)); will-change: transform;
  transition: background 1.1s ease, opacity 1.1s ease; }
.ftw-bg .b1 { width: calc(70% * var(--gs)); height: calc(86% * var(--gs));
  left: -20%; top: -30%; opacity: calc(.5 * var(--go));
  background: radial-gradient(circle at 50% 50%, var(--tint), transparent 68%);
  transform: translate(calc((var(--mx) - .5) * -46px), calc((var(--my) - .5) * -34px));
  animation: ftw-drift-a 19s ease-in-out infinite alternate; }
.ftw-bg .b2 { width: calc(62% * var(--gs)); height: calc(76% * var(--gs));
  right: -22%; bottom: -30%; opacity: calc(.4 * var(--go));
  background: radial-gradient(circle at 50% 50%, var(--tint), transparent 70%);
  transform: translate(calc((var(--mx) - .5) * 38px), calc((var(--my) - .5) * 28px));
  animation: ftw-drift-b 23s ease-in-out infinite alternate; }
/* the one that actually follows the cursor */
.ftw-bg .b3 { width: calc(46% * var(--gs)); height: calc(54% * var(--gs));
  opacity: calc(.34 * var(--go));
  left: calc(var(--mx) * 100%); top: calc(var(--my) * 100%);
  transform: translate(-50%, -50%);
  background: radial-gradient(circle at 50% 50%, var(--tint), transparent 66%);
  transition: background 1.1s ease, left .5s cubic-bezier(.22,1,.36,1), top .5s cubic-bezier(.22,1,.36,1); }
@keyframes ftw-drift-a {
  from { margin: 0 0 0 0; } to { margin: 5% 0 0 4%; } }
@keyframes ftw-drift-b {
  from { margin: 0 0 0 0; } to { margin: -4% 0 0 -5%; } }

/* a thin wash so the pools never read as flat colour */
.ftw-veil { position: absolute; inset: 0; pointer-events: none;
  background: radial-gradient(120% 90% at 50% 46%, rgba(7,7,11,0) 0%, rgba(7,7,11,.55) 62%, rgba(7,7,11,.86) 100%); }

/* the grain plate */
.ftw-grain { position: absolute; inset: 0; pointer-events: none; opacity: .14;
  mix-blend-mode: overlay;
  background-image: ${FTW_GRAIN}; background-size: 180px 180px; background-repeat: repeat; }

/* the star field that was already here */
.ftw-stars { position: absolute; inset: 0; pointer-events: none;
  background-image:
    radial-gradient(1px 1px at 12% 18%, rgba(255,255,255,.5), transparent),
    radial-gradient(1px 1px at 27% 62%, rgba(255,255,255,.35), transparent),
    radial-gradient(1px 1px at 41% 11%, rgba(255,255,255,.45), transparent),
    radial-gradient(1px 1px at 58% 78%, rgba(255,255,255,.3), transparent),
    radial-gradient(1px 1px at 73% 32%, rgba(255,255,255,.4), transparent),
    radial-gradient(1px 1px at 88% 67%, rgba(255,255,255,.3), transparent),
    radial-gradient(1.4px 1.4px at 7% 82%, rgba(255,255,255,.3), transparent),
    radial-gradient(1.4px 1.4px at 64% 14%, rgba(255,255,255,.28), transparent),
    radial-gradient(1px 1px at 95% 24%, rgba(255,255,255,.32), transparent),
    radial-gradient(1px 1px at 34% 91%, rgba(255,255,255,.26), transparent);
  background-repeat: repeat; background-size: 620px 520px;
  transform: translate(calc((var(--mx) - .5) * 14px), calc((var(--my) - .5) * 10px));
  transition: transform .6s cubic-bezier(.22,1,.36,1); }

/* ---------- layout ---------- */
.ftw-shell { position: relative; z-index: 1; height: 100%;
  display: flex; flex-direction: column; padding: 38px 48px 36px; }

.ftw-top { display: grid; grid-template-columns: 1fr auto 1fr; align-items: start; gap: 24px; }
.ftw-title { position: relative; text-align: center; }
.ftw-title h1 { cursor: default; }
.ftw-head { justify-self: start; }
.ftw-back { width: 44px; height: 44px; border-radius: 50%; border: 1px solid rgba(255,255,255,.18);
  display: grid; place-items: center; color: rgba(255,255,255,.46); font-size: 17px;
  text-decoration: none; flex: 0 0 auto; }
.ftw h1 { margin: 0; font-family: "Pixelify Sans", "Jost", monospace; font-size: 26px; font-weight: 500;
  letter-spacing: .04em; line-height: 1.15; color: rgba(255,255,255,.88); }
.ftw h1 span { display: inline-block; white-space: pre; will-change: transform, opacity, filter;
  transition: transform .5s cubic-bezier(.22,1,.36,1), opacity .5s ease, filter .5s ease, color .5s ease; }
.ftw-title:hover h1 { color: #fff; }
.ftw-title:hover h1 span {
  transform: translate(var(--dx), var(--dy)) rotate(var(--r));
  opacity: var(--o);
  filter: blur(var(--b)); }
.ftw-sub { margin: 7px 0 0; font-style: italic; font-size: 18px; color: rgba(255,255,255,.46); }
.ftw-soon { justify-self: end; font-size: 12px; letter-spacing: .14em; color: rgba(255,255,255,.26);
  padding-top: 10px; white-space: nowrap; }

/* ---------- the reel ---------- */
.ftw-stage { flex: 1 1 auto; min-height: 0; display: flex; align-items: center;
  justify-content: center; gap: 24px; padding: 46px 0 34px; container-type: size; }
.ftw-arrow { flex: 0 0 auto; width: 44px; height: 44px; border: 0; border-radius: 50%;
  background: transparent; color: rgba(255,255,255,.4);
  font-family: inherit; font-size: 26px; line-height: 1; display: grid; place-items: center;
  cursor: pointer; padding: 0; transition: color .3s, transform .3s; z-index: 3; }
.ftw-arrow:hover { color: #fff; }
.ftw-arrow.prev:hover { transform: translateX(-2px); }
.ftw-arrow.next:hover { transform: translateX(2px); }

.ftw-frame { position: relative; aspect-ratio: 16 / 9;
  width: min(800px, calc(100% - 150px));
  width: min(800px, calc(100cqw - 150px), calc(100cqh * 16 / 9));
  touch-action: pan-y; cursor: grab; }
.ftw-frame.grabbing { cursor: grabbing; }

.ftw-card { position: absolute; inset: 0; border-radius: 18px; overflow: hidden;
  display: block; color: inherit; text-decoration: none;
  border: 1px solid rgba(255,255,255,.09);
  background: linear-gradient(165deg, rgba(255,255,255,.055) 0%, rgba(255,255,255,.018) 42%, rgba(255,255,255,.006) 100%), #0d0d11;
  will-change: transform, filter, opacity;
  transition: transform .62s cubic-bezier(.22,1,.36,1), filter .62s ease,
              opacity .52s ease, box-shadow .45s ease; }
/* while a finger or the mouse is down the cards track it with no easing */
.ftw-frame.grabbing .ftw-card { transition: none; }

.ftw-card > img, .ftw-card > video, .ftw-ph {
  -webkit-mask-image:
    linear-gradient(90deg, transparent 0, #000 5%, #000 95%, transparent 100%),
    linear-gradient(180deg, transparent 0, #000 6%, #000 94%, transparent 100%);
  -webkit-mask-composite: source-in;
  mask-image:
    linear-gradient(90deg, transparent 0, #000 5%, #000 95%, transparent 100%),
    linear-gradient(180deg, transparent 0, #000 6%, #000 94%, transparent 100%);
  mask-composite: intersect; }
a.ftw-card.on { cursor: pointer; }
.ftw-card.on { box-shadow: 0 34px 90px rgba(0,0,0,.55); }
.ftw-frame:not(.grabbing) .ftw-card.on:hover {
  box-shadow: 0 34px 90px rgba(0,0,0,.55), 0 0 70px rgba(255,255,255,.06); }

/* a soft pool of light behind the middle card */
.ftw-frame::before { content: ""; position: absolute; inset: -9%; border-radius: 50%;
  background: radial-gradient(54% 54% at 50% 50%, rgba(255,255,255,.075), rgba(255,255,255,0) 74%);
  pointer-events: none; }
.ftw-card img, .ftw-card video { position: absolute; inset: 0; width: 100%; height: 100%;
  object-fit: cover; display: block; }

.ftw-ph { position: absolute; inset: 0; display: grid; place-items: center; align-content: center;
  gap: 10px; text-align: center; }
.ftw-ph b { font-weight: 400; font-size: 44px; color: rgba(255,255,255,.22); line-height: 1; }
.ftw-ph span { font-size: 10.5px; letter-spacing: .2em; text-transform: uppercase; color: rgba(255,255,255,.2); }

.ftw-caption { position: relative; height: 88px; flex: 0 0 auto; text-align: center; }
.ftw-cap { position: absolute; inset: 0; opacity: 0; transform: translateY(8px);
  transition: opacity .4s ease, transform .4s cubic-bezier(.22,1,.36,1); }
.ftw-cap.on { opacity: 1; transform: none; }
.ftw-cap h2 { margin: 0; font-size: 23px; font-weight: 500; letter-spacing: -.01em; color: #fff; }
.ftw-cap p { margin: 7px 0 0; font-size: 13.6px; color: rgba(255,255,255,.46); }
.ftw-cap i { display: block; margin-top: 9px; font-style: normal; font-size: 11px;
  letter-spacing: .16em; text-transform: uppercase; color: rgba(255,255,255,.26); }

.ftw-dots { display: flex; flex: 0 0 auto; justify-content: center; gap: 10px; }
.ftw-dot { width: 7px; height: 7px; border-radius: 50%; border: 0; padding: 0;
  background: rgba(255,255,255,.22); cursor: pointer; transition: background .3s, transform .3s; }
.ftw-dot.on { background: #fff; transform: scale(1.3); }

@media (max-width: 900px) {
  .ftw-shell { padding: 24px 22px 28px; }
  .ftw-stage { gap: 12px; }
  .ftw-arrow { width: 36px; height: 36px; font-size: 16px; }
  .ftw-frame { width: min(calc(100cqw - 96px), calc(100cqh * 16 / 9)); }
  .ftw h1 { font-size: 20px; } .ftw-sub { font-size: 16px; }
  .ftw-soon { display: none; }
  .ftw-caption { height: 108px; }
}
@media (prefers-reduced-motion: reduce) {
  .ftw-bg i { animation: none; }
  .ftw-card { transition: opacity .3s ease; }
}
`

/* how far a neighbour sits from the middle, as a share of the frame width */
const FTW_GAP = 0.86

/**
 * @framerSupportedLayoutWidth any
 * @framerSupportedLayoutHeight any
 * @framerIntrinsicWidth 1200
 * @framerIntrinsicHeight 800
 */
export function FunThingsWheel(props) {
    const {
        heading = "Fun Things",
        sub = "Little experiments, built for fun.",
        soon = "MORE COMING SOON…",
        backHref = "./",
        glowColor = "#7b5cff",
        glowSize = 100,
        glowOpacity = 100,
        glowBlur = 90,
        items = [],
    } = props

    const onCanvas = RenderTarget.current() === RenderTarget.canvas
    const [active, setActive] = useState(0)

    /* a small, stable drift per character — worked out once, animated by CSS */
    const driftRef = useRef({})
    function drift(i) {
        if (!driftRef.current[i]) {
            const r = (n) => (Math.random() - 0.5) * n
            driftRef.current[i] = {
                "--dx": r(14).toFixed(2) + "px",
                "--dy": r(12).toFixed(2) + "px",
                "--r": r(10).toFixed(2) + "deg",
                "--o": (0.28 + Math.random() * 0.45).toFixed(2),
                "--b": (Math.random() * 1.1).toFixed(2) + "px",
            }
        }
        return driftRef.current[i]
    }

    const n = items.length
    const current = Math.min(active, Math.max(0, n - 1))

    /* ---------- the backdrop follows the pointer ---------- */
    const rootRef = useRef(null)
    useEffect(() => {
        if (onCanvas) return
        const el = rootRef.current
        if (!el) return
        let frame = 0
        const move = (e) => {
            if (frame) return
            frame = requestAnimationFrame(() => {
                frame = 0
                const r = el.getBoundingClientRect()
                if (!r.width || !r.height) return
                el.style.setProperty("--mx", ((e.clientX - r.left) / r.width).toFixed(3))
                el.style.setProperty("--my", ((e.clientY - r.top) / r.height).toFixed(3))
            })
        }
        const leave = () => {
            el.style.setProperty("--mx", "0.5")
            el.style.setProperty("--my", "0.42")
        }
        el.addEventListener("pointermove", move)
        el.addEventListener("pointerleave", leave)
        return () => {
            if (frame) cancelAnimationFrame(frame)
            el.removeEventListener("pointermove", move)
            el.removeEventListener("pointerleave", leave)
        }
    }, [onCanvas])

    /* a bare "/" only resolves on the published site; "./" lands on the
       page above this one, which is home in both places */
    const backUrl = !backHref || backHref === "/" ? "./" : backHref

    /* the glow takes its colour from whichever card is in the middle */
    const picked = String((items[current] && items[current].tint) || "").trim()
    const blank = !picked || /^transparent$/i.test(picked) || /,\s*0\s*\)$/.test(picked)
    const tint = blank ? glowColor : picked

    /* ---------- drag to slide ---------- */
    const frameRef = useRef(null)
    const dragRef = useRef({ id: null, x0: 0, w: 1, moved: 0 })
    const [dx, setDx] = useState(0)
    const [grabbing, setGrabbing] = useState(false)

    function onDown(e) {
        if (onCanvas || n <= 1) return
        const el = frameRef.current
        if (!el) return
        dragRef.current = {
            id: e.pointerId,
            x0: e.clientX,
            w: el.offsetWidth || 1,
            moved: 0,
        }
        setGrabbing(true)
        try {
            el.setPointerCapture(e.pointerId)
        } catch (err) {}
    }
    function onMove(e) {
        const d = dragRef.current
        if (d.id !== e.pointerId) return
        const delta = e.clientX - d.x0
        d.moved = Math.max(d.moved, Math.abs(delta))
        setDx(delta)
    }
    function onUp(e) {
        const d = dragRef.current
        if (d.id !== e.pointerId) return
        const delta = e.clientX - d.x0
        dragRef.current = { id: null, x0: 0, w: 1, moved: d.moved }
        setGrabbing(false)
        setDx(0)
        if (Math.abs(delta) > d.w * 0.12) {
            setActive((p) => (delta < 0 ? (p + 1) % n : (p - 1 + n) % n))
        }
    }
    /* a drag that ends on a card must not count as a click through to it */
    function onCardClick(e) {
        if (dragRef.current.moved > 6) {
            e.preventDefault()
            e.stopPropagation()
        }
    }

    /* where a card sits right now, in cards away from the middle;
       fractional while a drag is in flight */
    function posOf(i) {
        let d = i - current
        if (n > 2) {
            const half = n / 2
            if (d > half) d -= n
            if (d < -half) d += n
        }
        const w = (frameRef.current && frameRef.current.offsetWidth) || dragRef.current.w || 1
        return d + dx / (w * FTW_GAP)
    }

    function cardStyle(p) {
        const a = Math.min(Math.abs(p), 1)
        return {
            transform: "translate3d(" + (p * FTW_GAP * 100).toFixed(2) + "%,0,0) scale(" + (1 - a * 0.22).toFixed(3) + ")",
            filter: "blur(" + (a * 2.6).toFixed(2) + "px) brightness(" + (1 - a * 0.4).toFixed(3) + ")",
            opacity: Math.abs(p) > 1.4 ? 0 : (1 - a * 0.55).toFixed(3),
            zIndex: 10 - Math.round(a * 9),
            pointerEvents: Math.abs(p) < 0.5 ? "auto" : "none",
        }
    }

    /* only the card on screen plays; when its video ends, move to the next one */
    const videoRefs = useRef({})
    useEffect(() => {
        Object.keys(videoRefs.current).forEach((k) => {
            const el = videoRefs.current[k]
            if (!el) return
            if (Number(k) === current) {
                try {
                    el.currentTime = 0
                } catch (e) {}
                const p = el.play()
                if (p && p.catch) p.catch(() => {})
            } else {
                el.pause()
            }
        })
    }, [current, n])

    function mediaFor(it, i) {
        const video = typeof it.video === "string" ? it.video : null
        const image =
            typeof it.image === "string" ? it.image : it.image && it.image.src ? it.image.src : null
        if (video)
            return (
                <video
                    ref={(el) => {
                        videoRefs.current[i] = el
                    }}
                    src={video}
                    muted
                    playsInline
                    autoPlay={i === current}
                    preload="auto"
                    /* on the canvas it just loops, so the editor never cycles on its own */
                    loop={onCanvas || n <= 1}
                    onEnded={() => {
                        if (onCanvas || n <= 1 || i !== current) return
                        setActive((prev) => (prev + 1) % n)
                    }}
                />
            )
        if (image) return <img src={image} alt={it.title || ""} draggable={false} />
        return (
            <div className="ftw-ph">
                <b>{String(i + 1).padStart(2, "0")}</b>
                <span>capture goes here</span>
            </div>
        )
    }

    return (
        <div
            className="ftw"
            ref={rootRef}
            style={{
                "--tint": tint,
                "--gs": (glowSize / 100).toFixed(3),
                "--go": (glowOpacity / 100).toFixed(3),
                "--gb": String(glowBlur),
            }}
        >
            <style>{FTW_CSS}</style>
            <div className="ftw-bg">
                <i className="b1" />
                <i className="b2" />
                <i className="b3" />
            </div>
            <div className="ftw-veil" />
            <div className="ftw-stars" />
            <div className="ftw-grain" />

            <div className="ftw-shell">
                <div className="ftw-top">
                    <div className="ftw-head">
                        <a
                            className="ftw-back"
                            href={backUrl}
                            aria-label="Back"
                            onClick={(e) => {
                                /* "/" is the site root on the published site,
                                   but Framer's preview serves the site under a
                                   path of its own, where "/" is a dead end — so
                                   step back through history whenever we arrived
                                   from somewhere on this same site, and keep the
                                   link itself as the fallback */
                                if (typeof window === "undefined") return
                                const ref = document.referrer || ""
                                const away = ref && ref.indexOf(location.origin) !== 0
                                if (!away && history.length > 1) {
                                    e.preventDefault()
                                    history.back()
                                }
                            }}
                        >
                            ‹
                        </a>
                    </div>
                    <div className="ftw-title">
                        <h1>
                            {String(heading)
                                .split("")
                                .map((ch, i) => (
                                    <span key={i} style={drift(i)}>
                                        {ch}
                                    </span>
                                ))}
                        </h1>
                        {sub ? <p className="ftw-sub">{sub}</p> : null}
                    </div>
                    <div className="ftw-soon">{soon}</div>
                </div>

                <div className="ftw-stage">
                    <button
                        type="button"
                        className="ftw-arrow prev"
                        aria-label="Previous"
                        onClick={() => setActive((p) => (p - 1 + n) % n)}
                    >
                        ‹
                    </button>
                    <div
                        className={"ftw-frame" + (grabbing ? " grabbing" : "")}
                        ref={frameRef}
                        onPointerDown={onDown}
                        onPointerMove={onMove}
                        onPointerUp={onUp}
                        onPointerCancel={onUp}
                    >
                        {items.map((it, i) => {
                            const p = posOf(i)
                            const cls = "ftw-card" + (i === current ? " on" : "")
                            const style = cardStyle(p)
                            const href = (it.href || "").trim()
                            if (!href)
                                return (
                                    <div className={cls} key={i} style={style}>
                                        {mediaFor(it, i)}
                                    </div>
                                )
                            const external = /^https?:\/\//i.test(href)
                            return (
                                <a
                                    className={cls}
                                    key={i}
                                    style={style}
                                    href={href}
                                    onClick={onCardClick}
                                    draggable={false}
                                    aria-label={it.title || "item " + (i + 1)}
                                    target={external ? "_blank" : undefined}
                                    rel={external ? "noopener noreferrer" : undefined}
                                >
                                    {mediaFor(it, i)}
                                </a>
                            )
                        })}
                    </div>
                    <button
                        type="button"
                        className="ftw-arrow next"
                        aria-label="Next"
                        onClick={() => setActive((p) => (p + 1) % n)}
                    >
                        ›
                    </button>
                </div>

                <div className="ftw-caption">
                    {items.map((it, i) => (
                        <div className={"ftw-cap" + (i === current ? " on" : "")} key={i}>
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
                            className={"ftw-dot" + (i === current ? " on" : "")}
                            onClick={() => setActive(i)}
                        />
                    ))}
                </div>
            </div>
        </div>
    )
}

FunThingsWheel.displayName = "Fun Things Wheel"

addPropertyControls(FunThingsWheel, {
    heading: { type: ControlType.String, title: "Heading", defaultValue: "Fun Things" },
    sub: {
        type: ControlType.String,
        title: "Subtitle",
        defaultValue: "Little experiments, built for fun.",
    },
    soon: { type: ControlType.String, title: "Top right", defaultValue: "MORE COMING SOON…" },
    backHref: { type: ControlType.String, title: "Back link", defaultValue: "./" },
    glowColor: {
        type: ControlType.Color,
        title: "Glow colour",
        defaultValue: "#7b5cff",
        description: "Backdrop glow. A card with its own Glow colour overrides this.",
    },
    glowSize: {
        type: ControlType.Number,
        title: "Glow size",
        defaultValue: 100,
        min: 20,
        max: 220,
        step: 5,
        unit: "%",
    },
    glowOpacity: {
        type: ControlType.Number,
        title: "Glow opacity",
        defaultValue: 100,
        min: 0,
        max: 200,
        step: 5,
        unit: "%",
    },
    glowBlur: {
        type: ControlType.Number,
        title: "Glow blur",
        defaultValue: 90,
        min: 0,
        max: 200,
        step: 5,
        unit: "px",
    },
    items: {
        type: ControlType.Array,
        title: "Items",
        control: {
            type: ControlType.Object,
            controls: {
                title: { type: ControlType.String, title: "Project name", defaultValue: "Untitled" },
                note: { type: ControlType.String, title: "Description", defaultValue: "", displayTextArea: true },
                meta: { type: ControlType.String, title: "Tag / year", defaultValue: "" },
                href: {
                    type: ControlType.String,
                    title: "Link",
                    defaultValue: "",
                    placeholder: "/page or https://…",
                },
                tint: {
                    type: ControlType.Color,
                    title: "Glow",
                    optional: true,
                    defaultValue: "#7b5cff",
                    description: "Backdrop colour while this card is in the middle",
                },
                video: { type: ControlType.File, title: "Video", allowedFileTypes: ["mp4", "webm", "mov"] },
                image: { type: ControlType.ResponsiveImage, title: "Image" },
            },
        },
        defaultValue: [
            { title: "Study Room", note: "A 3D room that remembers what you were working on.", meta: "Three.js · 2026" },
            { title: "NYC Coin Rush", note: "Night-time Manhattan, and a lot of coins to collect.", meta: "Three.js · 2026" },
            { title: "Wanaka Cover", note: "A skill that turns a player's game into a cover.", meta: "AI skill · 2026" },
        ],
    },
})

/* ------------------------------------------------------------------
   withEdgeGlow — turns a card's flat hover border into a light that
   runs clockwise around the edge. It reads whatever colour the card's
   own hover variant already sets, so each card keeps its own colour.
   Apply it to one layer per breakpoint; it decorates every card on
   the page.
------------------------------------------------------------------ */

const PF_EDGE_ID = "pf-edge-glow"

const PF_EDGE_CSS = `
@property --pf-edge-angle { syntax: "<angle>"; inherits: false; initial-value: 0deg; }
@keyframes pf-edge-orbit { to { --pf-edge-angle: 360deg; } }

/* the head of the light, masked down to the border ring itself.
   It sits on the card's own bounds, so nothing spills outside and no
   wrapper needs its clipping touched. */
.pf-edge-host::after {
  content: ""; position: absolute; pointer-events: none; opacity: 0;
  transition: opacity .4s ease;
  animation: pf-edge-orbit var(--pf-edge-speed, 10s) linear infinite;
  inset: 0; padding: 2px;
  border-radius: var(--pf-edge-radius, 16px);
  background: conic-gradient(from var(--pf-edge-angle),
    transparent 0 1%,
    color-mix(in srgb, var(--pf-edge-color, #fff) 50%, transparent) 3%,
    color-mix(in srgb, white 70%, var(--pf-edge-color, #fff)) 6%,
    var(--pf-edge-color, #fff) 9%,
    color-mix(in srgb, var(--pf-edge-color, #fff) 40%, transparent) 14%,
    transparent 22%);
  -webkit-mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0);
  -webkit-mask-composite: xor;
  mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0);
  mask-composite: exclude;
}
.pf-edge-host.pf-on::after { opacity: 1; }

/* Framer's own flat hover border stays, but drops back to a dim base ring
   so the travelling head reads as the bright part of the edge */
.pf-edge-host.pf-on .pf-dim::after {
  opacity: .3; transition: opacity .4s ease;
}
.pf-edge-host.pf-on .pf-dim-border {
  border-color: color-mix(in srgb, var(--pf-edge-color, #fff) 30%, transparent) !important;
  transition: border-color .4s ease;
}

@media (prefers-reduced-motion: reduce) {
  .pf-edge-host::after { animation: none; }
  .pf-edge-host.pf-on .pf-dim::after { opacity: 1; }
  .pf-edge-host.pf-on .pf-dim-border { border-color: var(--pf-edge-color, #fff) !important; }
}
`

function pfInstallEdgeGlow() {
    if (typeof document === "undefined") return
    if (document.getElementById(PF_EDGE_ID)) return

    const style = document.createElement("style")
    style.id = PF_EDGE_ID
    style.textContent = PF_EDGE_CSS
    document.head.appendChild(style)

    /* a project card: a Framer link big enough to be a card, sitting in
       its own layout container — that container carries the glow, because
       the card itself clips its own overflow */
    const isCard = (el) =>
        el &&
        el.tagName === "A" &&
        /(^|\s)framer-/.test(String(el.className)) &&
        el.offsetWidth > 200 &&
        el.offsetHeight > 120

    /* temporary: a readout in the corner saying what a hovered card
       actually exposes, so a card that stays dark can be explained */
    const PF_DEBUG = true
    let pfBadge = null
    const say = (text) => {
        if (!PF_DEBUG) return
        if (!pfBadge) {
            pfBadge = document.createElement("div")
            pfBadge.style.cssText =
                "position:fixed;left:8px;bottom:8px;z-index:2147483647;" +
                "font:11px/1.45 ui-monospace,monospace;color:#8f8;" +
                "background:rgba(0,0,0,.86);padding:6px 9px;border-radius:6px;" +
                "max-width:74vw;white-space:pre-wrap;pointer-events:none"
            document.body.appendChild(pfBadge)
        }
        pfBadge.textContent = text
    }
    const describe = (el) => {
        if (!el) return "none"
        const cs = getComputedStyle(el)
        return (
            el.tagName +
            " ." +
            String(el.className).slice(0, 46) +
            "\n  size " +
            Math.round(el.offsetWidth) +
            "x" +
            Math.round(el.offsetHeight) +
            "  --border-color " +
            (cs.getPropertyValue("--border-color").trim() || "-") +
            "\n  border " +
            cs.borderTopWidth +
            " " +
            cs.borderTopColor +
            "  outline " +
            cs.outlineWidth +
            " " +
            cs.outlineColor +
            "\n  shadow " +
            String(cs.boxShadow).slice(0, 60)
        )
    }

    const host = (card) => {
        const h = card.parentElement
        if (!h) return null
        if (!h.classList.contains("pf-edge-host")) {
            if (getComputedStyle(h).position === "static") h.style.position = "relative"
            h.classList.add("pf-edge-host")
        }
        return h
    }

    /* Framer tweens --border-color in from transparent, so the first
       non-transparent frame is a muddy near-black. Follow the value until
       it settles, and only light up once the real colour has arrived. */
    let pfToken = 0
    const alphaOf = (c) => {
        const m = /rgba?\(([^)]+)\)/.exec(c)
        if (!m) return 1
        const p = m[1].split(",").map((v) => parseFloat(v))
        return p.length > 3 ? p[3] : 1
    }

    /* the hover colour sits on the card on most cards, but on some it is
       an element inside the card that draws the border instead, so look at
       both and remember which one to dim while the head is travelling */
    const ringCandidates = (card) => {
        const out = [card]
        if (card.parentElement) out.push(card.parentElement)
        const r = card.getBoundingClientRect()
        const inner = card.querySelectorAll('[data-border="true"], [style*="border"]')
        for (let i = 0; i < inner.length && out.length < 6; i++) {
            const b = inner[i].getBoundingClientRect()
            if (Math.abs(b.width - r.width) < 8 && Math.abs(b.height - r.height) < 8)
                out.push(inner[i])
        }
        return out
    }

    const readRing = (card) => {
        const els = ringCandidates(card)
        for (let i = 0; i < els.length; i++) {
            const cs = getComputedStyle(els[i])
            const v = cs.getPropertyValue("--border-color").trim()
            if (v && v !== "transparent" && alphaOf(v) >= 0.5)
                return { c: v, el: els[i], plain: false }
            const b = cs.borderTopColor
            if (
                b &&
                b !== "transparent" &&
                alphaOf(b) >= 0.5 &&
                parseFloat(cs.borderTopWidth) > 0
            )
                return { c: b, el: els[i], plain: true }
            const o = cs.outlineColor
            if (
                o &&
                o !== "transparent" &&
                alphaOf(o) >= 0.5 &&
                parseFloat(cs.outlineWidth) > 0
            )
                return { c: o, el: els[i], plain: false }
            const sh = /(rgba?\([^)]+\))[^,]*inset/.exec(cs.boxShadow || "")
            if (sh && alphaOf(sh[1]) >= 0.5)
                return { c: sh[1], el: els[i], plain: false }
        }
        return null
    }

    const undim = (h) => {
        if (!h.pfDim) return
        h.pfDim.classList.remove("pf-dim", "pf-dim-border")
        h.pfDim = null
    }

    const sync = (card, h) => {
        const mine = ++pfToken
        h.pfToken = mine
        let last = null
        let stable = 0
        let frames = 0
        let lit = false
        const step = () => {
            if (h.pfToken !== mine) return
            const hit = readRing(card)
            const c = hit ? hit.c : ""
            h.style.setProperty(
                "--pf-edge-radius",
                getComputedStyle(card).borderTopLeftRadius || "16px"
            )
            if (hit) {
                h.style.setProperty("--pf-edge-color", hit.c)
                if (h.pfDim && h.pfDim !== hit.el) undim(h)
                hit.el.classList.add("pf-dim")
                if (hit.plain) hit.el.classList.add("pf-dim-border")
                h.pfDim = hit.el
                h.classList.add("pf-on")
                lit = true
            }
            if (c === last) stable++
            else {
                stable = 0
                last = c
            }
            frames++
            /* the value sits at transparent for a beat before Framer starts
               the tween, so a steady reading only ends the watch once the
               real colour has actually arrived */
            if (frames < 150 && (!lit || stable < 10)) requestAnimationFrame(step)
        }
        step()
    }

    document.addEventListener(
        "pointerover",
        (e) => {
            const card = e.target && e.target.closest ? e.target.closest("a") : null
            if (!isCard(card)) {
                let big = e.target
                while (big && !(big.offsetWidth > 200 && big.offsetHeight > 120))
                    big = big.parentElement
                say("no card under pointer\n" + describe(big))
                return
            }
            const h = host(card)
            if (h) sync(card, h)
            setTimeout(() => {
                const hit = readRing(card)
                say(
                    "card " +
                        describe(card) +
                        "\nparent " +
                        describe(card.parentElement) +
                        "\nring " +
                        (hit ? hit.c + " on " + hit.el.tagName : "NOT FOUND") +
                        "  on=" +
                        h.classList.contains("pf-on")
                )
            }, 700)
        },
        true
    )

    document.addEventListener(
        "pointerout",
        (e) => {
            const card = e.target && e.target.closest ? e.target.closest("a") : null
            if (!isCard(card)) return
            if (e.relatedTarget && card.contains(e.relatedTarget)) return
            const h = card.parentElement
            if (h) {
                h.pfToken = -1
                h.classList.remove("pf-on")
                undim(h)
            }
        },
        true
    )
}

export function withEdgeGlow(Component): ComponentType {
    return (props) => {
        useEffect(() => {
            if (RenderTarget.current() === RenderTarget.canvas) return
            pfInstallEdgeGlow()
        }, [])
        return <Component {...props} />
    }
}
