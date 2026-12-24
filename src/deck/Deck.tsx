import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { line } from "../shared/data";
import { Sentence, type WordState } from "../shared/ink";
import { StageContext } from "./kit";
import { SLIDES } from "./slides";

const reduce = matchMedia("(prefers-reduced-motion: reduce)");
const slim = matchMedia("(max-width: 820px), (max-aspect-ratio: 1/1)");

function useMedia(q: MediaQueryList) {
  const [on, set] = useState(q.matches);
  useEffect(() => {
    const f = () => set(q.matches);
    q.addEventListener("change", f);
    return () => q.removeEventListener("change", f);
  }, [q]);
  return on;
}

const fromHash = () => {
  const i = SLIDES.findIndex((s) => `#${s.id}` === location.hash);
  return i < 0 ? 0 : i;
};

export function Deck() {
  const narrow = useMedia(slim);
  const still = useMedia(reduce);
  const [at, setAt] = useState(fromHash);
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const touch = useRef<[number, number] | null>(null);

  const go = useCallback((i: number) => {
    const n = Math.max(0, Math.min(SLIDES.length - 1, i));
    setAt(n);
    setOpen(false);
    history.replaceState(null, "", `#${SLIDES[n].id}`);
  }, []);

  useEffect(() => {
    const fit = () => {
      const s = document.documentElement.style;
      if (narrow) {
        s.setProperty("--u", `${innerWidth / 780}px`);
        return;
      }
      const d = 15 * Math.min(2, devicePixelRatio || 1);
      s.setProperty("--u", `${Math.floor(Math.min(innerWidth / 1920, innerHeight / 1080) * d) / d}px`);
    };
    fit();
    addEventListener("resize", fit);
    return () => removeEventListener("resize", fit);
  }, [narrow]);

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || narrow) return;
      const onButton = (e.target as HTMLElement).closest?.("button, a");
      if (["ArrowRight", "ArrowDown", "PageDown"].includes(e.key) || (e.key === " " && !onButton)) go(at + (e.shiftKey ? -1 : 1));
      else if (["ArrowLeft", "ArrowUp", "PageUp"].includes(e.key)) go(at - 1);
      else if (e.key === "Home") go(0);
      else if (e.key === "End") go(SLIDES.length - 1);
      else if (e.key === "o") setOpen((v) => !v);
      else if (e.key === "Escape") setOpen(false);
      else if (e.key === "f") document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen();
      else return;
      e.preventDefault();
    };
    addEventListener("keydown", key);
    const hash = () => setAt(fromHash());
    addEventListener("hashchange", hash);
    return () => {
      removeEventListener("keydown", key);
      removeEventListener("hashchange", hash);
    };
  }, [at, go, narrow]);

  useEffect(() => {
    if (!narrow) return;
    const show = () => document.getElementById(location.hash.slice(1))?.scrollIntoView();
    show();
    document.fonts.ready.then(show);
  }, [narrow]);

  useEffect(() => {
    if (!narrow || !root.current) return;
    const seen = new IntersectionObserver(
      (es) => {
        for (const e of es) if (e.isIntersecting) setAt((v) => Math.max(v, Number((e.target as HTMLElement).dataset.i)));
      },
      { rootMargin: "0px 0px -25% 0px" },
    );
    for (const el of root.current.querySelectorAll("section")) seen.observe(el);
    return () => seen.disconnect();
  }, [narrow]);

  const slide = SLIDES[at];
  const state = useMemo(() => {
    const on = new Set(slide.lit);
    const marked = new Set(slide.marked ?? []);
    return (k: number): WordState => (marked.has(k) ? "marked" : on.has(k) ? "ink" : "pencil");
  }, [slide]);

  return (
    <div
      ref={root}
      className={`deck ${narrow ? "narrow" : "wide"} ${slide.tone}`}
      onTouchStart={(e) => {
        touch.current = [e.touches[0].clientX, e.touches[0].clientY];
      }}
      onTouchEnd={(e) => {
        const s = touch.current;
        if (narrow || !s) return;
        const dx = e.changedTouches[0].clientX - s[0];
        if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(e.changedTouches[0].clientY - s[1])) go(at + (dx < 0 ? 1 : -1));
      }}
    >
      <main className="track" style={narrow ? undefined : { transform: `translateX(${-at * 100}vw)` }}>
        {SLIDES.map((s, i) => (
          <section key={s.id} id={narrow ? s.id : undefined} data-i={i} className={`slide ${s.tone} ${s.className ?? ""}`} aria-label={s.name} aria-hidden={!narrow && i !== at} inert={!narrow && i !== at}>
            <div className="sheet" />
            <div className="stage">
              <div className="edge" />
              <StageContext.Provider value={{ active: narrow ? i <= at : i === at, narrow, still }}>{(narrow || Math.abs(i - at) < 2) && <s.Body />}</StageContext.Provider>
            </div>
          </section>
        ))}
      </main>

      {!narrow && (
        <footer className={`bar ${slide.tone}`}>
          <button type="button" className="thread" onClick={() => setOpen((v) => !v)} aria-label="Open the contents">
            {slide.bare ? <span className="open-contents">Contents</span> : <Sentence state={state} size={0.152} />}
          </button>
          <nav aria-label="Slides">
            <button type="button" onClick={() => go(at - 1)} disabled={at === 0} aria-label="Previous slide">
              <svg viewBox="0 0 45 45"><path d="M30 7 14 22.500 30 38" /></svg>
            </button>
            <span className="count">
              {at + 1} / {SLIDES.length}
            </span>
            <button type="button" onClick={() => go(at + 1)} disabled={at === SLIDES.length - 1} aria-label="Next slide">
              <svg viewBox="0 0 45 45"><path d="M15 7 31 22.500 15 38" /></svg>
            </button>
          </nav>
        </footer>
      )}

      {open && (
        <div className="contents paper" role="dialog" aria-label="Contents">
          <div className="ruled" />
          <ol>
            {SLIDES.map((s, i) => (
              <li key={s.id}>
                <button type="button" onClick={() => go(i)} aria-current={i === at}>
                  <span>{i + 1}</span>
                  {s.name}
                </button>
              </li>
            ))}
          </ol>
        </div>
      )}
      <p className="hidden">{line.words.map((w) => w.word).join(" ")}</p>
    </div>
  );
}
