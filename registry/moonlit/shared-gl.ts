/*
 * One WebGL context for every small picture on the page.
 *
 * A clock, a card and a print each need a shader for a moment, not a graphics context for good. They hand
 * their shader to this, which draws it out of sight and copies the result into the part's own canvas. The
 * context is let go of a few seconds after the last part that needed it has gone or stopped asking.
 */

export type GlValue = number | readonly number[];
export type GlTexture = { source: TexImageSource | { width: number; height: number; data: Uint8Array }; smooth?: boolean };
export type GlJob = {
  /** Where the picture goes. */
  out: HTMLCanvasElement;
  width: number;
  height: number;
  /** A GLSL ES 3.00 fragment shader. `at` runs from 0,0 at the top left to 1,1; it writes `ink`, premultiplied. */
  shader: string;
  values: Record<string, GlValue>;
  /** Pictures the shader reads, by name. Each is sent once and kept while its object is. */
  pictures?: Record<string, GlTexture>;
};

const VERTEX = `#version 300 es
in vec2 p; out vec2 at; void main() { at = vec2(p.x * .5 + .5, .5 - p.y * .5); gl_Position = vec4(p, 0, 1); }`;
export const GL_HEAD = `#version 300 es
precision highp float;
in vec2 at; out vec4 ink;
`;

class SharedGl {
  readonly canvas = document.createElement("canvas");
  readonly gl: WebGL2RenderingContext;
  private programs = new Map<string, { program: WebGLProgram; where: Map<string, WebGLUniformLocation | null> }>();
  private sent = new Map<GlTexture, WebGLTexture>();
  constructor() {
    const gl = this.canvas.getContext("webgl2", { alpha: true, premultipliedAlpha: true, antialias: false });
    if (!gl) throw new Error("no WebGL");
    this.gl = gl;
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  }
  private program(shader: string) {
    let made = this.programs.get(shader);
    if (made) return made;
    const { gl } = this;
    const program = gl.createProgram();
    for (const [kind, text] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, shader]] as const) {
      const s = gl.createShader(kind)!;
      gl.shaderSource(s, text);
      gl.compileShader(s);
      gl.attachShader(program, s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) ?? "shader");
    }
    gl.bindAttribLocation(program, 0, "p");
    gl.linkProgram(program);
    made = { program, where: new Map() };
    this.programs.set(shader, made);
    return made;
  }
  private texture(t: GlTexture) {
    const { gl } = this;
    const had = this.sent.get(t);
    if (had) return had;
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    if ("data" in t.source && t.source.data instanceof Uint8Array) {
      const { width, height, data } = t.source as { width: number; height: number; data: Uint8Array };
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, width, height, 0, gl.RGBA, gl.UNSIGNED_BYTE, data);
    } else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, t.source as TexImageSource);
    const smooth = t.smooth !== false;
    if (smooth) gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, smooth ? gl.LINEAR_MIPMAP_LINEAR : gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, smooth ? gl.LINEAR : gl.NEAREST);
    this.sent.set(t, tex);
    return tex;
  }
  forget(t: GlTexture) {
    const tex = this.sent.get(t);
    if (tex) this.gl.deleteTexture(tex);
    this.sent.delete(t);
  }
  print({ out, width, height, shader, values, pictures }: GlJob) {
    const { gl, canvas } = this;
    if (width < 1 || height < 1) return;
    if (canvas.width < width || canvas.height < height) {
      canvas.width = Math.max(canvas.width, width);
      canvas.height = Math.max(canvas.height, height);
    }
    const { program, where } = this.program(shader);
    gl.useProgram(program);
    gl.viewport(0, 0, width, height);
    const find = (n: string) => {
      if (!where.has(n)) where.set(n, gl.getUniformLocation(program, n));
      return where.get(n)!;
    };
    for (const [n, v] of Object.entries(values)) {
      if (typeof v === "number") gl.uniform1f(find(n), v);
      else if (v.length === 2) gl.uniform2fv(find(n), v);
      else if (v.length === 3) gl.uniform3fv(find(n), v);
      else if (v.length === 4) gl.uniform4fv(find(n), v);
      else gl.uniform1fv(find(n), v);
    }
    Object.entries(pictures ?? {}).forEach(([n, t], i) => {
      gl.activeTexture(gl.TEXTURE0 + i);
      gl.bindTexture(gl.TEXTURE_2D, this.texture(t));
      gl.uniform1i(find(n), i);
    });
    gl.activeTexture(gl.TEXTURE0);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (out.width !== width || out.height !== height) {
      out.width = width;
      out.height = height;
    }
    const g = out.getContext("2d")!;
    g.clearRect(0, 0, width, height);
    g.drawImage(canvas, 0, canvas.height - height, width, height, 0, 0, width, height);
  }
}

let shared: SharedGl | null = null;
let none = false;
let idle: ReturnType<typeof setTimeout> | undefined;

/**
 * Draws a shader into a canvas. Returns false if there is no WebGL to be had, or the browser has just
 * taken it away: leave the plain version showing, and ask again when something changes.
 */
export function printGl(job: GlJob): boolean {
  if (none) return false;
  try {
    if (shared?.gl.isContextLost()) shared = null;
    shared ??= new SharedGl();
    shared.print(job);
  } catch (e) {
    if (/no WebGL/.test(String(e))) none = true;
    else console.warn(e);
    return false;
  }
  clearTimeout(idle);
  idle = setTimeout(() => {
    shared?.gl.getExtension("WEBGL_lose_context")?.loseContext();
    shared = null;
  }, 8000);
  return true;
}
/** A picture that won't be asked for again. */
export function dropGl(t: GlTexture) {
  shared?.forget(t);
}
