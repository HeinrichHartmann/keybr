import { atlasColumns, atlasRows, fragment, vertex } from "./material.ts";

export const stampFont = 'bold 186px "Special Elite", monospace';

export function createRenderer(
  canvas: HTMLCanvasElement,
  scan: HTMLImageElement,
) {
  const gl = canvas.getContext("webgl2", {
    alpha: false,
    antialias: false,
    depth: false,
  });
  if (!gl) throw new Error("The paper experiment requires WebGL 2.");
  const program = gl.createProgram()!;
  for (const [type, source] of [
    [gl.VERTEX_SHADER, vertex],
    [gl.FRAGMENT_SHADER, fragment],
  ] as const) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      throw new Error(
        gl.getShaderInfoLog(shader) || "Paper shader compilation failed.",
      );
    }
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    throw new Error(
      gl.getProgramInfoLog(program) || "Paper shader link failed.",
    );
  }
  gl.useProgram(program);
  const uniform = (name: string) => gl.getUniformLocation(program, name);
  const strikes = uniform("strikes[0]");
  const metadata = new Float32Array(atlasColumns * atlasRows * 2);
  const letters: { glyph: string; seed: number; start: number }[] = [];
  const stamp = document.createElement("canvas");
  const side = 256;
  stamp.width = atlasColumns * side;
  stamp.height = atlasRows * side;
  const ctx = stamp.getContext("2d")!;
  const textures = [scan, stamp].map((source, i) => {
    const texture = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0 + i);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    const wrap = i === 0 ? gl.REPEAT : gl.CLAMP_TO_EDGE;
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
    return texture;
  });
  gl.uniform1i(uniform("face"), 1);
  let frame = 0;
  let columns = atlasColumns;
  let capacity = atlasColumns * atlasRows;
  function pageStart() {
    return (
      Math.ceil(Math.max(0, letters.length - capacity) / columns) * columns
    );
  }
  function paintPage() {
    ctx.clearRect(0, 0, stamp.width, stamp.height);
    ctx.font = stampFont;
    ctx.textAlign = "center";
    letters.slice(pageStart()).forEach(({ glyph }, i) => {
      ctx.fillText(
        glyph,
        ((i % atlasColumns) + 0.5) * side,
        (Math.floor(i / atlasColumns) + 0.7) * side,
        side * 0.54,
      );
    });
    gl!.texSubImage2D(
      gl!.TEXTURE_2D,
      0,
      0,
      0,
      gl!.RGBA,
      gl!.UNSIGNED_BYTE,
      stamp,
    );
  }
  function draw(now: number) {
    cancelAnimationFrame(frame);
    let wet = false;
    const offset = pageStart();
    for (let i = 0; i < capacity; i++) {
      const letter = letters[offset + i];
      const t = letter
        ? Math.min(Math.max(0, now - letter.start) / 1000, 0.6)
        : -1;
      metadata[2 * i] = letter?.seed ?? 0;
      metadata[2 * i + 1] = t;
      wet ||= t >= 0 && t < 0.6;
    }
    gl!.uniform2fv(strikes, metadata);
    gl!.drawArrays(gl!.TRIANGLES, 0, 3);
    if (wet) frame = requestAnimationFrame(draw);
  }
  function resize() {
    const scale = Math.min(devicePixelRatio, 2);
    canvas.width = Math.round(canvas.clientWidth * scale);
    canvas.height = Math.round(canvas.clientHeight * scale);
    gl!.viewport(0, 0, canvas.width, canvas.height);
    gl!.uniform2f(uniform("viewport"), canvas.width, canvas.height);
    gl!.uniform1f(uniform("scale"), scale);
    const width = canvas.clientWidth * 0.92;
    const height = canvas.clientHeight * 0.88;
    const size = Math.min(175, width / (4 * 0.62), height / 2);
    columns = Math.max(
      1,
      Math.min(atlasColumns, Math.floor(width / (size * 0.62))),
    );
    const rows = Math.max(1, Math.min(atlasRows, Math.floor(height / size)));
    capacity = columns * rows;
    gl!.uniform1f(uniform("size"), size);
    gl!.uniform2f(uniform("gridSize"), columns, rows);
    paintPage();
    draw(performance.now());
  }
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  resize();
  return {
    setText(text: string) {
      const now = performance.now();
      const start = matchMedia("(prefers-reduced-motion: reduce)").matches
        ? -Infinity
        : now;
      let i = 0;
      for (const { segment } of new Intl.Segmenter().segment(text)) {
        if (letters[i]?.glyph !== segment) {
          letters[i] = { glyph: segment, seed: Math.random() * 8192, start };
        }
        i++;
      }
      letters.length = i;
      paintPage();
      draw(now);
    },
    dispose() {
      observer.disconnect();
      cancelAnimationFrame(frame);
      textures.forEach((texture) => gl.deleteTexture(texture));
      gl.deleteProgram(program);
    },
  };
}
