/* A one-second curtain for the first visit of a session.

   The page is already painted underneath; this just sits on top in the page's
   own background colour and then opens, as a loose grid of rounded tiles that
   grow until they have eaten the whole cover. Nothing is preloaded and nothing
   is counted — the wait is the animation, not the other way round. */

const ER_EASE = (t) => 1 - Math.pow(1 - t, 3)

/* nothing should be able to leave the page under a sheet for good */
const ER_SAFETY = "@keyframes er-safety{to{opacity:0;visibility:hidden}}"

/* a fixed shuffle, so the server and the browser lay out the same tiles */
const ER_RAND = (seed) => {
    let s = (seed * 1103515245 + 12345) & 0x7fffffff
    return () => {
        s = (s * 1103515245 + 12345) & 0x7fffffff
        return s / 0x7fffffff
    }
}

/**
 * A curtain for the first visit of a session. Drop one anywhere on the page.
 *
 * @framerSupportedLayoutWidth auto
 * @framerSupportedLayoutHeight auto
 * @framerIntrinsicWidth 220
 * @framerIntrinsicHeight 40
 * @framerDisableUnlink
 */
export function EntryReveal(props) {
    const {
        colour = "#121212",
        duration = 1000,
        hold = 120,
        columns = 6,
        radius = 18,
        oncePerSession = true,
        storageKey = "er-seen",
        seed = 7,
        style,
    } = props

    const onCanvas =
        typeof RenderTarget !== "undefined" &&
        RenderTarget.current() === RenderTarget.canvas

    /* pre: the plain cover, rendered on the server too, so nothing shows
       through before the browser has caught up. run: the cover being eaten.
       done: gone. */
    const [phase, setPhase] = useState("pre")
    const coverRef = useRef(null)
    const tileRefs = useRef([])
    const maskId = useRef(
        "er-mask-" + Math.random().toString(36).slice(2, 9)
    ).current

    /* the grid is worked out once, on the client, where the viewport is known */
    const [grid, setGrid] = useState(null)

    useEffect(() => {
        if (onCanvas) return
        if (typeof window === "undefined") return

        if (oncePerSession) {
            let seen = null
            try {
                seen = window.sessionStorage.getItem(storageKey)
            } catch (e) {}
            if (seen) {
                setPhase("done")
                return
            }
            try {
                window.sessionStorage.setItem(storageKey, "1")
            } catch (e) {}
        }

        /* how long the sheet has actually been on screen: the gap between the
           first paint and this code running. If someone has been looking at it
           for over a beat already, an opening animation is just a second
           helping of waiting, so hand the page straight over. */
        let stared = 0
        try {
            const paint = performance.getEntriesByType("paint")
            for (let i = 0; i < paint.length; i++)
                if (paint[i].name === "first-contentful-paint")
                    stared = performance.now() - paint[i].startTime
        } catch (e) {}
        if (stared > 1200) {
            setPhase("done")
            return
        }

        /* someone who asked for less motion gets a plain fade */
        const calm =
            window.matchMedia &&
            window.matchMedia("(prefers-reduced-motion: reduce)").matches

        const W = window.innerWidth
        const H = window.innerHeight
        /* a phone gets fewer, larger tiles — the same count would read as fuss */
        const cols = Math.max(
            2,
            Math.round(W < 700 ? Math.max(3, columns * 0.62) : columns)
        )
        const rows = Math.max(2, Math.round((cols * H) / W))
        const cw = W / cols
        const ch = H / rows
        const rnd = ER_RAND(seed)
        const tiles = []
        for (let r = 0; r < rows; r++) {
            for (let c = 0; c < cols; c++) {
                const jx = (rnd() - 0.5) * cw * 0.3
                const jy = (rnd() - 0.5) * ch * 0.3
                tiles.push({
                    cx: (c + 0.5) * cw + jx,
                    cy: (r + 0.5) * ch + jy,
                    w: cw * (1.62 + rnd() * 0.5),
                    h: ch * (1.62 + rnd() * 0.5),
                    /* most of the order is luck, with a slight pull to the middle */
                    t0: rnd() * 0.76 + Math.hypot(
                        (c + 0.5) / cols - 0.5,
                        (r + 0.5) / rows - 0.48
                    ) * 0.24,
                })
            }
        }
        const late = tiles.reduce((m, t) => Math.max(m, t.t0), 0) || 1
        for (let i = 0; i < tiles.length; i++) tiles[i].t0 /= late

        setGrid({ tiles, calm })
        setPhase("run")
    }, [onCanvas])

    /* the run itself: attributes are written straight onto the rects, so React
       is not asked to re-render sixty times a second */
    useEffect(() => {
        if (!grid || phase !== "run") return
        const { tiles, calm } = grid
        const D = Math.max(240, Number(duration) || 1000)
        const STAGGER = 0.46
        const GROW = 1 - STAGGER
        let raf = 0
        let start = 0

        const frame = (now) => {
            if (!start) start = now
            const p = Math.min(1, (now - start - hold) / D)
            if (p < 0) {
                raf = requestAnimationFrame(frame)
                return
            }
            if (calm) {
                if (coverRef.current)
                    coverRef.current.style.opacity = String(1 - ER_EASE(p))
            } else {
                for (let i = 0; i < tiles.length; i++) {
                    const el = tileRefs.current[i]
                    if (!el) continue
                    const t = tiles[i]
                    const k = ER_EASE(
                        Math.min(1, Math.max(0, (p - t.t0 * STAGGER) / GROW))
                    )
                    const w = t.w * k
                    const h = t.h * k
                    el.setAttribute("x", String(t.cx - w / 2))
                    el.setAttribute("y", String(t.cy - h / 2))
                    el.setAttribute("width", String(w))
                    el.setAttribute("height", String(h))
                    el.setAttribute(
                        "rx",
                        String(Math.min(radius, w / 2, h / 2))
                    )
                }
                /* a short dissolve at the end, so no sliver can survive */
                if (coverRef.current)
                    coverRef.current.style.opacity =
                        p > 0.84 ? String(1 - (p - 0.84) / 0.16) : "1"
            }
            if (p < 1) raf = requestAnimationFrame(frame)
            else setPhase("done")
        }
        raf = requestAnimationFrame(frame)
        return () => cancelAnimationFrame(raf)
    }, [grid, phase])

    if (onCanvas)
        return (
            <div
                style={Object.assign(
                    {
                        display: "flex",
                        alignItems: "center",
                        gap: 10,
                        padding: "10px 14px",
                        borderRadius: 10,
                        border: "1px dashed rgba(255,255,255,.22)",
                        background: "rgba(255,255,255,.04)",
                        color: "rgba(255,255,255,.55)",
                        font: "500 12px/1 Inter, system-ui, sans-serif",
                        letterSpacing: ".06em",
                        whiteSpace: "nowrap",
                    },
                    style
                )}
            >
                <span
                    style={{
                        width: 10,
                        height: 10,
                        borderRadius: 3,
                        background: colour,
                        boxShadow: "0 0 0 1px rgba(255,255,255,.2)",
                    }}
                />
                ENTRY REVEAL · {Math.round(duration)}ms
            </div>
        )

    if (phase === "done") return null

    /* the first paint, server side included: a plain sheet in the page's own
       colour. The safety fade means a browser that never runs the rest of
       this still gets its page back. */
    if (phase === "pre")
        return (
            <>
                <style>{ER_SAFETY}</style>
                <div
                    aria-hidden="true"
                    style={{
                        position: "fixed",
                        inset: 0,
                        width: "100vw",
                        height: "100vh",
                        zIndex: 2147483000,
                        background: colour,
                        pointerEvents: "none",
                        animation: "er-safety 1ms linear 2.6s forwards",
                    }}
                />
            </>
        )

    if (!grid) return null

    const curtain = (
        <div
            ref={coverRef}
            aria-hidden="true"
            style={{
                position: "fixed",
                inset: 0,
                zIndex: 2147483000,
                pointerEvents: "none",
            }}
        >
            <svg
                width="100%"
                height="100%"
                style={{ position: "absolute", inset: 0, display: "block" }}
            >
                <defs>
                    <mask id={maskId}>
                        <rect
                            x="0"
                            y="0"
                            width="100%"
                            height="100%"
                            fill="#fff"
                        />
                        {grid.tiles.map((t, i) => (
                            <rect
                                key={i}
                                ref={(el) => (tileRefs.current[i] = el)}
                                x={t.cx}
                                y={t.cy}
                                width="0"
                                height="0"
                                rx="0"
                                fill="#000"
                            />
                        ))}
                    </mask>
                </defs>
                <rect
                    x="0"
                    y="0"
                    width="100%"
                    height="100%"
                    fill={colour}
                    mask={"url(#" + maskId + ")"}
                />
            </svg>
        </div>
    )

    return typeof document !== "undefined"
        ? createPortal(curtain, document.body)
        : null
}

addPropertyControls(EntryReveal, {
    colour: {
        type: ControlType.Color,
        title: "Cover",
        defaultValue: "#121212",
        description: "Match the page background, so only the content appears.",
    },
    duration: {
        type: ControlType.Number,
        title: "Duration",
        defaultValue: 1000,
        min: 300,
        max: 2500,
        step: 50,
        unit: "ms",
    },
    hold: {
        type: ControlType.Number,
        title: "Hold",
        defaultValue: 120,
        min: 0,
        max: 1200,
        step: 20,
        unit: "ms",
        description: "A beat before it opens, so the page behind has settled.",
    },
    columns: {
        type: ControlType.Number,
        title: "Tiles across",
        defaultValue: 6,
        min: 3,
        max: 14,
        step: 1,
        displayStepper: true,
    },
    radius: {
        type: ControlType.Number,
        title: "Corner",
        defaultValue: 18,
        min: 0,
        max: 60,
        step: 1,
    },
    seed: {
        type: ControlType.Number,
        title: "Shuffle",
        defaultValue: 7,
        min: 1,
        max: 99,
        step: 1,
        displayStepper: true,
        description: "Any other number gives a different arrangement.",
    },
    oncePerSession: {
        type: ControlType.Boolean,
        title: "Once a visit",
        defaultValue: true,
        description: "Off, it runs on every page load.",
    },
    storageKey: {
        type: ControlType.String,
        title: "Key",
        defaultValue: "er-seen",
        hidden: (p) => !p.oncePerSession,
    },
})
/* The same curtain, as an override, so it can be dropped onto any layer that
   renders once on the page rather than placed on the canvas. */
export function withEntryReveal(Component): ComponentType {
    return (props) => (
        <>
            <Component {...props} />
            <EntryReveal />
        </>
    )
}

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
/* the same back button the case pages use */
.ftw-back { width: 44px; height: 44px; border-radius: 50%;
  border: 1px solid rgba(255,255,255,.25); background: rgba(10,10,10,.55);
  -webkit-backdrop-filter: blur(8px); backdrop-filter: blur(8px);
  display: flex; align-items: center; justify-content: center;
  color: #fff; text-decoration: none; flex: 0 0 auto;
  transition: background .28s ease, border-color .28s ease,
              transform .28s ease, box-shadow .28s ease; }
.ftw-back:hover { background: rgba(255,255,255,.14); border-color: rgba(255,255,255,.5);
  transform: translateX(-3px); box-shadow: 0 0 28px -8px rgba(255,255,255,.55); }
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
/* out of the header row and down into the far corner */
.ftw-soon { position: absolute; right: 48px; bottom: 36px; font-size: 12px;
  letter-spacing: .14em; color: rgba(255,255,255,.26); white-space: nowrap; }

/* the shelves, top right */
.ftw-tabs { justify-self: end; display: flex; flex-wrap: wrap; justify-content: flex-end;
  gap: 6px; padding-top: 6px; }
.ftw-tab { display: inline-flex; align-items: center; gap: 6px;
  padding: 6px 11px; border-radius: 999px; border: 1px solid rgba(255,255,255,.12);
  background: transparent; color: rgba(255,255,255,.44);
  font-family: inherit; font-size: 11.5px; letter-spacing: .08em; text-transform: uppercase;
  white-space: nowrap; cursor: pointer;
  transition: color .3s ease, border-color .3s ease, background .3s ease; }
.ftw-tab:hover { color: rgba(255,255,255,.72); border-color: rgba(255,255,255,.24); }
.ftw-tab em { font-style: normal; font-size: 10.5px; color: rgba(255,255,255,.3); }
.ftw-tab.on { color: #fff; border-color: rgba(255,255,255,.34);
  background: rgba(255,255,255,.07); }
.ftw-tab.on em { color: rgba(255,255,255,.55); }

/* a shelf with nothing on it yet */
.ftw-none { position: absolute; inset: 0; display: grid; place-items: center;
  font-size: 12px; letter-spacing: .16em; text-transform: uppercase;
  color: rgba(255,255,255,.22); }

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

/* a project running inside the card itself */
.ftw-embed { position: absolute; inset: 0; width: 100%; height: 100%; border: 0;
  display: block; background: #0b0b10; }
.ftw-embed.idle { pointer-events: none; }
.ftw-card.playable.on { cursor: pointer; }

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

/* ---------- the phone: no reel, just a column you scroll ---------- */
.ftw.is-phone { height: auto; min-height: 0; }
.ftw.is-phone .ftw-shell { display: block; height: auto; padding: 22px 16px 42px; }
.ftw.is-phone h1 { font-size: 22px; }
.ftw.is-phone .ftw-sub { font-size: 14px; margin-top: 6px; }
.ftw-ptitle { margin-top: 20px; }
.ftw.is-phone .ftw-tabs { justify-self: auto; justify-content: flex-start;
  flex-wrap: nowrap; overflow-x: auto; margin: 16px -16px 0; padding: 0 16px;
  -webkit-overflow-scrolling: touch; scrollbar-width: none; }
.ftw.is-phone .ftw-tabs::-webkit-scrollbar { display: none; }
.ftw.is-phone .ftw-none { position: static; padding: 70px 0; }

.ftw-list { display: flex; flex-direction: column; gap: 30px; margin-top: 22px; }
.ftw-shot { position: relative; display: block; width: 100%; aspect-ratio: 16 / 9;
  border-radius: 16px; overflow: hidden; text-decoration: none; color: inherit;
  border: 1px solid rgba(255,255,255,.09);
  background: linear-gradient(165deg, rgba(255,255,255,.055) 0%, rgba(255,255,255,.018) 42%, rgba(255,255,255,.006) 100%), #0d0d11;
  box-shadow: 0 18px 48px rgba(0,0,0,.45); }
.ftw-shot img, .ftw-shot video, .ftw-shot iframe {
  position: absolute; inset: 0; width: 100%; height: 100%; display: block; border: 0; }
.ftw-shot img, .ftw-shot video { object-fit: cover; }
/* the page has to keep scrolling over an embedded project */
.ftw-shot iframe { pointer-events: none; }
.ftw-item h2 { margin: 14px 0 0; font-size: 18px; font-weight: 500;
  letter-spacing: -.01em; color: #fff; }
.ftw-item p { margin: 6px 0 0; font-size: 13.2px; line-height: 1.55; color: rgba(255,255,255,.46); }
.ftw-item i { display: block; margin-top: 9px; font-style: normal; font-size: 10.5px;
  letter-spacing: .16em; text-transform: uppercase; color: rgba(255,255,255,.26); }
.ftw-psoon { margin-top: 36px; text-align: center; font-size: 11px;
  letter-spacing: .14em; color: rgba(255,255,255,.26); }

@media (max-width: 900px) {
  .ftw-shell { padding: 24px 22px 28px; }
  .ftw-stage { gap: 12px; }
  .ftw-arrow { width: 36px; height: 36px; font-size: 16px; }
  .ftw-frame { width: min(calc(100cqw - 96px), calc(100cqh * 16 / 9)); }
  .ftw h1 { font-size: 20px; } .ftw-sub { font-size: 16px; }
  .ftw-soon { display: none; }
  .ftw-tab { padding: 5px 9px; font-size: 10.5px; letter-spacing: .06em; }
  .ftw-caption { height: 108px; }
}
@media (prefers-reduced-motion: reduce) {
  .ftw-bg i { animation: none; }
  .ftw-card { transition: opacity .3s ease; }
}
`

/* the shelves a card can sit on. A card may sit on more than one */
const FTW_CATS = [
    { key: "idea", label: "Small ideas" },
    { key: "game", label: "AI game" },
    { key: "app", label: "App" },
]
const FTW_TABS = [{ key: "all", label: "All" }].concat(FTW_CATS)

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
        backHref = "/",
        glowColor = "#7b5cff",
        glowSize = 100,
        glowOpacity = 100,
        glowBlur = 90,
        items: allItems = [],
    } = props

    const onCanvas = RenderTarget.current() === RenderTarget.canvas
    const [active, setActive] = useState(0)
    /* which card, if any, is running its project inside the frame */
    const [live, setLive] = useState(-1)
    /* which shelf is being shown; everything below works off the
       filtered list, so the reel, the captions and the dots all agree */
    const [cat, setCat] = useState("all")
    const onShelf = (it, k) =>
        k === "all" || (Array.isArray(it.cats) ? it.cats : []).indexOf(k) >= 0
    const countOf = (k) => allItems.filter((it) => onShelf(it, k)).length
    const items =
        cat === "all" ? allItems : allItems.filter((it) => onShelf(it, cat))
    useEffect(() => {
        setActive(0)
        setLive(-1)
    }, [cat])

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

    /* the reel needs room to work; below that the whole thing becomes a
       column, the way the phone home page is built */
    const [narrow, setNarrow] = useState(false)
    useEffect(() => {
        const el = rootRef.current
        if (!el) return
        const read = () => {
            const w = el.offsetWidth
            if (w) setNarrow(w < 700)
        }
        read()
        if (typeof ResizeObserver === "undefined") {
            window.addEventListener("resize", read)
            return () => window.removeEventListener("resize", read)
        }
        const ro = new ResizeObserver(read)
        ro.observe(el)
        return () => ro.disconnect()
    }, [])

    /* on the phone only what is near the screen is allowed to run */
    const listRef = useRef(null)
    const [vis, setVis] = useState({})
    useEffect(() => {
        if (!narrow) return
        const root = listRef.current
        if (!root || typeof IntersectionObserver === "undefined") return
        const io = new IntersectionObserver(
            (es) => {
                setVis((prev) => {
                    const next = Object.assign({}, prev)
                    for (let i = 0; i < es.length; i++)
                        next[es[i].target.getAttribute("data-i")] = es[i].isIntersecting
                    return next
                })
            },
            { rootMargin: "300px 0px" }
        )
        const els = root.querySelectorAll("[data-i]")
        for (let i = 0; i < els.length; i++) io.observe(els[i])
        return () => io.disconnect()
    }, [narrow, items.length, cat])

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
            return
        }
        /* the frame captures the pointer while a drag is in flight, so a click
           on a card is delivered here rather than to the card itself — which is
           why starting the middle card's project is handled from here */
        if (d.moved <= 6) {
            const it = items[current]
            const em = it && typeof it.embed === "string" ? it.embed.trim() : ""
            if (em && live !== current) setLive(current)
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

    /* sliding away from a card closes whatever it was running */
    useEffect(() => {
        setLive((p) => (p === current ? p : -1))
    }, [current])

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

    const rootStyle = {
        "--tint": tint,
        "--gs": (glowSize / 100).toFixed(3),
        "--go": (glowOpacity / 100).toFixed(3),
        "--gb": String(glowBlur),
    }

    const backLink = (
        <a
            className="ftw-back"
            href={backHref}
            aria-label="Back"
            onClick={(e) => {
                /* "/" is the site root on the published site, but Framer's
                   preview serves the site under a path of its own, where "/"
                   is a dead end — so step back through history whenever we
                   arrived from somewhere on this same site, and keep the link
                   itself as the fallback */
                if (typeof window === "undefined") return
                const ref = document.referrer || ""
                const away = ref && ref.indexOf(location.origin) !== 0
                if (!away && history.length > 1) {
                    e.preventDefault()
                    history.back()
                }
            }}
        >
            <svg width="16" height="16" viewBox="0 0 20 20">
                <path
                    d="M12.5 4 L6.5 10 L12.5 16"
                    fill="none"
                    stroke="#FFFFFF"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                />
            </svg>
        </a>
    )

    const shelves = (
        <div className="ftw-tabs">
            {FTW_TABS.map((c) => (
                <button
                    key={c.key}
                    type="button"
                    className={"ftw-tab" + (cat === c.key ? " on" : "")}
                    onClick={() => setCat(c.key)}
                >
                    {c.label}
                    <em>{countOf(c.key)}</em>
                </button>
            ))}
        </div>
    )

    /* ---------- the phone: a column, not a reel ---------- */
    if (narrow)
        return (
            <div className="ftw is-phone" ref={rootRef} style={rootStyle}>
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
                    {backLink}
                    <div className="ftw-ptitle">
                        <h1>{heading}</h1>
                        {sub ? <p className="ftw-sub">{sub}</p> : null}
                    </div>
                    {shelves}

                    {n === 0 ? (
                        <div className="ftw-none">Nothing here yet</div>
                    ) : null}

                    <div className="ftw-list" ref={listRef}>
                        {items.map((it, i) => {
                            const embed =
                                typeof it.embed === "string" ? it.embed.trim() : ""
                            const video =
                                typeof it.video === "string" ? it.video : null
                            const image =
                                typeof it.image === "string"
                                    ? it.image
                                    : it.image && it.image.src
                                      ? it.image.src
                                      : null
                            const href = (it.href || "").trim() || embed
                            const near = vis[String(i)]
                            let shot
                            if (embed)
                                shot = near ? (
                                    <iframe
                                        src={embed}
                                        title={it.title || "project"}
                                        scrolling="no"
                                        loading="lazy"
                                        allow="autoplay; accelerometer; gyroscope"
                                    />
                                ) : null
                            else if (video)
                                shot = near ? (
                                    <video
                                        src={video}
                                        muted
                                        playsInline
                                        loop
                                        autoPlay
                                        preload="none"
                                    />
                                ) : null
                            else if (image)
                                shot = <img src={image} alt={it.title || ""} />
                            else
                                shot = (
                                    <div className="ftw-ph">
                                        <b>{String(i + 1).padStart(2, "0")}</b>
                                        <span>capture goes here</span>
                                    </div>
                                )
                            return (
                                <article className="ftw-item" key={i}>
                                    {href ? (
                                        <a
                                            className="ftw-shot"
                                            data-i={i}
                                            href={href}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                        >
                                            {shot}
                                        </a>
                                    ) : (
                                        <div className="ftw-shot" data-i={i}>
                                            {shot}
                                        </div>
                                    )}
                                    <h2>{it.title}</h2>
                                    {it.note ? <p>{it.note}</p> : null}
                                    {it.meta ? <i>{it.meta}</i> : null}
                                </article>
                            )
                        })}
                    </div>

                    {soon ? <div className="ftw-psoon">{soon}</div> : null}
                </div>
            </div>
        )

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
                            href={backHref}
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
                            <svg width="16" height="16" viewBox="0 0 20 20">
                                <path
                                    d="M12.5 4 L6.5 10 L12.5 16"
                                    fill="none"
                                    stroke="#FFFFFF"
                                    strokeWidth="2"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                />
                            </svg>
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
                    <div className="ftw-tabs">
                        {FTW_TABS.map((c) => (
                            <button
                                key={c.key}
                                type="button"
                                className={"ftw-tab" + (cat === c.key ? " on" : "")}
                                onClick={() => setCat(c.key)}
                            >
                                {c.label}
                                <em>{countOf(c.key)}</em>
                            </button>
                        ))}
                    </div>
                </div>

                <div className="ftw-stage">
                    <button
                        type="button"
                        className="ftw-arrow prev"
                        aria-label="Previous"
                        onClick={() => n && setActive((p) => (p - 1 + n) % n)}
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
                        {n === 0 ? (
                            <div className="ftw-none">Nothing here yet</div>
                        ) : null}
                        {items.map((it, i) => {
                            const p = posOf(i)
                            const cls = "ftw-card" + (i === current ? " on" : "")
                            const style = cardStyle(p)
                            const embed =
                                typeof it.embed === "string" ? it.embed.trim() : ""
                            /* a page inside sizes itself to the window it is
                               given, so scaling that window changes nothing.
                               Giving it a taller window and cropping back to the
                               card does: the page lays out for a narrower shape
                               and draws itself larger */
                            const z = Number(it.zoom) > 0 ? Number(it.zoom) : 1
                            const embedStyle =
                                z === 1
                                    ? undefined
                                    : {
                                          inset: "auto",
                                          left: 0,
                                          top: "50%",
                                          width: "100%",
                                          height: 100 * z + "%",
                                          transform: "translateY(-50%)",
                                      }
                            /* a card with a project attached plays it where it
                               stands instead of sending anyone away */
                            if (embed && !onCanvas)
                                return (
                                    <div
                                        className={cls + " playable"}
                                        key={i}
                                        style={style}
                                        onClick={() => {
                                            if (dragRef.current.moved > 6) return
                                            if (i === current && live !== i) setLive(i)
                                        }}
                                    >
                                        {Math.abs(p) < 1.6 || live === i ? (
                                            /* the project is its own cover: it runs
                                               the whole time the card is on screen,
                                               so it is already there as the reel
                                               slides past, and takes the pointer
                                               only once someone clicks it */
                                            <iframe
                                                className={
                                                    "ftw-embed" +
                                                    (live === i ? "" : " idle")
                                                }
                                                style={embedStyle}
                                                src={embed}
                                                title={it.title || "project"}
                                                scrolling="no"
                                                allow="autoplay; fullscreen; accelerometer; gyroscope; xr-spatial-tracking"
                                            />
                                        ) : (
                                            mediaFor(it, i)
                                        )}
                                    </div>
                                )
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
                        onClick={() => n && setActive((p) => (p + 1) % n)}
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

                {soon ? <div className="ftw-soon">{soon}</div> : null}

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
    backHref: { type: ControlType.String, title: "Back link", defaultValue: "/" },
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
                cats: {
                    type: ControlType.Array,
                    title: "Categories",
                    control: {
                        type: ControlType.Enum,
                        options: FTW_CATS.map((c) => c.key),
                        optionTitles: FTW_CATS.map((c) => c.label),
                    },
                    defaultValue: [],
                    description: "Which shelves this card shows up on",
                },
                href: {
                    type: ControlType.String,
                    title: "Link",
                    defaultValue: "",
                    placeholder: "/page or https://…",
                },
                embed: {
                    type: ControlType.String,
                    title: "Play here",
                    defaultValue: "",
                    placeholder: "https://…",
                    description:
                        "A page to run inside the card. Set, it wins over Link.",
                },
                zoom: {
                    type: ControlType.Number,
                    title: "Zoom",
                    defaultValue: 1,
                    min: 0.5,
                    max: 3,
                    step: 0.05,
                    displayStepper: true,
                    description:
                        "Taller window, cropped to the card. Most pages draw themselves larger for it.",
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
    const alphaOf = (c) => {
        const m = /rgba?\(([^)]+)\)/.exec(c)
        if (!m) return 1
        const p = m[1].split(",").map((v) => parseFloat(v))
        return p.length > 3 ? p[3] : 1
    }

    /* the hover ring can be Framer's own border variable, a real border,
       an outline or an inset shadow — take whichever the card uses */
    const colorOf = (el) => {
        const cs = getComputedStyle(el)
        const radius = cs.borderTopLeftRadius || "16px"
        const v = cs.getPropertyValue("--border-color").trim()
        if (v && v !== "transparent" && alphaOf(v) >= 0.5)
            return { c: v, plain: false, radius: radius }
        const b = cs.borderTopColor
        if (
            b &&
            b !== "transparent" &&
            alphaOf(b) >= 0.5 &&
            parseFloat(cs.borderTopWidth) > 0 &&
            cs.borderTopStyle &&
            cs.borderTopStyle !== "none"
        )
            return { c: b, plain: true, radius: radius }
        /* a width on its own means nothing: an outline that is styled
           "none" still reports one, and its colour is plain black */
        const o = cs.outlineColor
        if (
            o &&
            o !== "transparent" &&
            alphaOf(o) >= 0.5 &&
            parseFloat(cs.outlineWidth) > 0 &&
            cs.outlineStyle &&
            cs.outlineStyle !== "none"
        )
            return { c: o, plain: false, radius: radius }
        const sh = /(rgba?\([^)]+\))[^,]*inset/.exec(cs.boxShadow || "")
        if (sh && alphaOf(sh[1]) >= 0.5)
            return { c: sh[1], plain: false, radius: radius }
        return null
    }

    /* a card is a box under the pointer big enough to be one and narrower
       than the page itself; which box in that chain carries the hover ring
       only shows once Framer has started tweening the colour in */
    const chainOf = (start) => {
        const out = []
        let el = start
        for (let i = 0; el && i < 16 && out.length < 6; i++, el = el.parentElement) {
            if (!el.offsetWidth) continue
            const w = el.offsetWidth
            const h = el.offsetHeight
            if (w > 200 && h > 120 && w < window.innerWidth * 0.98) out.push(el)
        }
        return out
    }

    const hostOf = (card) => {
        const h = card.parentElement
        if (!h) return null
        if (!h.classList.contains("pf-edge-host")) {
            if (getComputedStyle(h).position === "static")
                h.style.position = "relative"
            h.classList.add("pf-edge-host")
        }
        return h
    }

    let active = null
    const clear = () => {
        if (!active) return
        active.host.classList.remove("pf-on")
        if (active.dim) active.dim.classList.remove("pf-dim", "pf-dim-border")
        active = null
    }

    let token = 0
    const watch = (chain) => {
        const mine = ++token
        let frames = 0
        let lit = false
        let last = null
        let stable = 0
        const step = () => {
            if (token !== mine) return
            /* --border-color is a plain custom property, so it inherits
               down into the card's own children. Walk the chain from the
               outside in, and the first box that reports a colour is the
               one that actually draws the ring, not a picture inside it. */
            let found = null
            for (let i = chain.length - 1; i >= 0 && !found; i--) {
                const hit = colorOf(chain[i])
                if (hit) found = { el: chain[i], hit: hit }
            }
            if (found) {
                const h = hostOf(found.el)
                if (h) {
                    /* a ring left lit on another box would keep glowing in a
                       place the pointer has already left */
                    const lit0 = document.querySelectorAll(".pf-edge-host.pf-on")
                    for (let i = 0; i < lit0.length; i++)
                        if (lit0[i] !== h) lit0[i].classList.remove("pf-on")
                    const dim0 = document.querySelectorAll(".pf-dim")
                    for (let i = 0; i < dim0.length; i++)
                        if (dim0[i] !== found.el)
                            dim0[i].classList.remove("pf-dim", "pf-dim-border")
                    h.style.setProperty("--pf-edge-color", found.hit.c)
                    h.style.setProperty("--pf-edge-radius", found.hit.radius)
                    found.el.classList.add("pf-dim")
                    if (found.hit.plain) found.el.classList.add("pf-dim-border")
                    h.classList.add("pf-on")
                    active = { card: found.el, host: h, dim: found.el }
                    lit = true
                }
            }
            const now = found ? found.hit.c : ""
            if (now === last) stable++
            else {
                stable = 0
                last = now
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
            const chain = chainOf(e.target)
            if (!chain.length) return
            if (active && chain.indexOf(active.card) >= 0) return
            token++
            clear()
            watch(chain)
        },
        true
    )

    document.addEventListener(
        "pointerout",
        (e) => {
            if (!active) return
            if (e.relatedTarget && active.card.contains(e.relatedTarget)) return
            token++
            clear()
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
