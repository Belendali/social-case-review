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
                        animation: "er-safety 1ms linear 3s forwards",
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
