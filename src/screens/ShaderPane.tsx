/**
 * Ô vẽ một shader (GPU) phủ kín khung: không khiếu, luyện hóa, hợp luyện. Chỉ cần một tấm phẳng nên gọi thẳng WebGL, không kéo PixiJS vào các màn này.
 * `uniforms`: số, mảng 2–4 số, hoặc tên kết thúc bằng "[]" cho mảng vec3. Số đổi thì chạy mượt tới số mới. Máy không có WebGL thì không vẽ gì (hình cũ ở dưới vẫn còn).
 */
import { useEffect, useRef } from "react";

export type Uniforms = Record<string, number | number[]>;
/** Số đuổi theo giá trị mới, mỗi giây rút ngắn khoảng cách theo hằng số này */
const FOLLOW = 7;
const VERT = `#version 300 es
in vec2 p; void main() { gl_Position = vec4(p, 0.0, 1.0); }`;
const HEAD = `#version 300 es
precision highp float; out vec4 outColor; uniform float uTime; uniform vec2 uRes;
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
float fbm(vec2 p) { return noise(p) * 0.55 + noise(p * 2.1 + 7.3) * 0.3 + noise(p * 4.3 + 3.1) * 0.15; }
`;

interface Props {
  frag: string; uniforms: Uniforms; className: string;
  /** các số đổi là nhảy ngay */ instant?: string[];
  /** thay FOLLOW khi muốn số chuyển chậm hơn */ follow?: number;
  /** độ nét tối đa; nền mờ ảo thì để thấp cho nhẹ máy */ maxDpr?: number;
  /** ảnh nền trong đưa vào shader: sampler2D uTex, gốc trên trái, đã nhân alpha */ tex?: string;
}

export default function ShaderPane({ frag, uniforms, className, instant = [], follow = FOLLOW, maxDpr = 2, tex }: Props) {
  const ref = useRef<HTMLCanvasElement>(null), want = useRef(uniforms), jump = useRef(instant);
  want.current = uniforms; jump.current = instant;
  useEffect(() => {
    const el = ref.current!, gl = el.getContext("webgl2", { alpha: true, premultipliedAlpha: true, antialias: false });
    if (!gl) return;
    const make = (type: number, src: string) => { const s = gl.createShader(type)!; gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) console.warn("Shader hỏng", gl.getShaderInfoLog(s)); return s; };
    const prog = gl.createProgram()!;
    gl.attachShader(prog, make(gl.VERTEX_SHADER, VERT)); gl.attachShader(prog, make(gl.FRAGMENT_SHADER, HEAD + frag)); gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
    gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const at = gl.getAttribLocation(prog, "p"); gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);
    const loc = (n: string) => gl.getUniformLocation(prog, n), locs: Record<string, WebGLUniformLocation | null> = {}, cur: Record<string, number[]> = {};
    if (tex) {
      gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)); // trong suốt trong lúc chờ ảnh
      const im = new Image();
      im.onload = () => { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im); gl.generateMipmap(gl.TEXTURE_2D); };
      im.src = tex;
    }
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches, t0 = performance.now();
    let raf = 0, last = t0;
    const draw = (now: number) => {
      raf = requestAnimationFrame(draw);
      const k = 1 - Math.exp(-Math.min(0.1, (now - last) / 1000) * follow), dpr = Math.min(maxDpr, devicePixelRatio), w = Math.round(el.clientWidth * dpr), h = Math.round(el.clientHeight * dpr);
      last = now;
      if (!w || !h) return;
      if (el.width !== w || el.height !== h) { el.width = w; el.height = h; }
      gl.viewport(0, 0, w, h);
      gl.uniform1f(locs.uTime ??= loc("uTime"), still ? 0 : (now - t0) / 1000); gl.uniform2f(locs.uRes ??= loc("uRes"), w, h);
      for (const [n, v] of Object.entries(want.current)) {
        const goal = typeof v === "number" ? [v] : v, c = cur[n]?.length === goal.length && !jump.current.includes(n) ? cur[n] : (cur[n] = [...goal]);
        goal.forEach((g, i) => { c[i] += (g - c[i]) * k; });
        const l = (locs[n] ??= loc(n.replace("[]", "")));
        if (n.endsWith("[]")) gl.uniform3fv(l, c); else if (c.length === 1) gl.uniform1f(l, c[0]); else if (c.length === 2) gl.uniform2fv(l, c); else if (c.length === 3) gl.uniform3fv(l, c); else gl.uniform4fv(l, c);
      }
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    raf = requestAnimationFrame(draw);
    // không gọi loseContext: StrictMode dựng hai lần trên cùng một canvas, mất ngữ cảnh là lần sau không vẽ được
    return () => { cancelAnimationFrame(raf); gl.deleteProgram(prog); };
  }, [frag, tex, follow, maxDpr]);
  return <canvas ref={ref} className={className} aria-hidden="true" />;
}
