/*
 * A WebGL context that is only held while somebody can see it.
 *
 * A browser allows a page about sixteen contexts and a phone feels every one of them. This lets go of a
 * canvas's context when it has been well out of sight for a few seconds, and takes it up again as it comes
 * back, before it can be seen. A context the browser takes away by itself, as phones do, comes back the
 * same way. Everything drawn with is made afresh by `make`, so keep nothing from the old one.
 */

/** How to give a context up, kept from when it was alive: a lost one can't be asked. */
const reins = new WeakMap<HTMLCanvasElement, WEBGL_lose_context>();
const AWAY = 5000;

export type KeptGl<T> = {
  /** What `make` made, or null while the context is away. */
  readonly made: T | null;
  /** The part has been taken down. */
  close: () => void;
};

/**
 * Throws if there is no WebGL to be had, or `make` does. `back` is called each time the context has
 * returned and `make` has run again: draw then.
 */
export function keepGl<T>(canvas: HTMLCanvasElement, wish: WebGLContextAttributes, make: (gl: WebGLRenderingContext) => T, back: () => void): KeptGl<T> {
  const gl = canvas.getContext("webgl", wish) as WebGLRenderingContext | null;
  if (!gl) throw new Error("no WebGL");
  const lose = gl.getExtension("WEBGL_lose_context");
  if (lose) reins.set(canvas, lose);
  let made: T | null = gl.isContextLost() ? null : make(gl);
  let near = true;
  let timer: ReturnType<typeof setTimeout> | undefined;

  const lost = (e: Event) => {
    e.preventDefault(); // or it may not come back
    made = null;
  };
  const restored = () => {
    made = make(gl);
    back();
  };
  const take = () => {
    if (gl.isContextLost()) reins.get(canvas)?.restoreContext();
  };
  canvas.addEventListener("webglcontextlost", lost);
  canvas.addEventListener("webglcontextrestored", restored);
  if (gl.isContextLost()) take();
  // a screen's height of warning, so it is drawn before it is seen
  const eye = new IntersectionObserver(
    ([e]) => {
      near = e.isIntersecting;
      clearTimeout(timer);
      if (near) take();
      else timer = setTimeout(() => !near && !gl.isContextLost() && reins.get(canvas)?.loseContext(), AWAY);
    },
    { rootMargin: "100% 0px" },
  );
  eye.observe(canvas);

  return {
    get made() {
      return made;
    },
    close() {
      eye.disconnect();
      clearTimeout(timer);
      canvas.removeEventListener("webglcontextlost", lost);
      canvas.removeEventListener("webglcontextrestored", restored);
      made = null;
      // while a page is being made, React takes a part away and puts it straight back on the same canvas: its context has to be there still
      setTimeout(() => !canvas.isConnected && !gl.isContextLost() && reins.get(canvas)?.loseContext());
    },
  };
}
