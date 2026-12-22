/** Các shader của không khiếu, luyện hóa, hợp luyện (vẽ bằng screens/ShaderPane.tsx). Màu lấy từ data/realms.ts và lưu phái, ở đây chỉ có hình */

/** "#rrggbb" hoặc "r, g, b" → ba số 0–1 */
export function rgb01(c: string): [number, number, number] {
  const v = c.startsWith("#") ? [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)) : c.split(",").map(Number);
  return [v[0] / 255, v[1] / 255, v[2] / 255];
}

/**
 * Nguyên hải trong không khiếu. uLevel: cao mực nước 0–1 (đã tính theo diện tích), uLimit: mức tối đa theo tư chất, uAct: 1 = đang bế quan,
 * uCrack: tiến độ xung kích, uStage: 0 quang bích · 1 thủy bích · 2 thạch bích · 3 tinh bích.
 */
export const SEA_FRAG = `
uniform float uLevel, uLimit, uAct, uCrack, uStage; uniform vec3 uColor, uLuster;
void main() {
  vec2 p = (gl_FragCoord.xy * 2.0 - uRes) / min(uRes.x, uRes.y); float r = length(p), t = uTime, R = 0.88;
  float amp = mix(0.014, 0.04, uAct), lv = (uLevel * 2.0 - 1.0) * R;
  float front = lv + amp * (sin(p.x * 5.0 + t * 1.5) + 0.6 * sin(p.x * 9.0 - t * 2.2) + 0.35 * sin(p.x * 17.0 + t * 3.1));
  float back = lv + 0.05 + amp * 1.3 * (sin(p.x * 4.0 - t * 1.1 + 1.0) + 0.5 * sin(p.x * 8.0 + t * 1.7));
  float vault = fbm(p * 2.4 + vec2(0.0, t * 0.05));
  vec3 c = vec3(0.05, 0.045, 0.045) + uLuster * 0.10 * vault * smoothstep(-0.2, 1.0, p.y - lv) + uColor * 0.25 * exp(-max(0.0, p.y - lv) * 3.0);
  if (p.y < back) c = mix(uColor * 0.62, uLuster, 0.12 * smoothstep(0.03, 0.0, back - p.y));
  if (p.y < front) {
    float d = front - p.y;
    vec2 q = p * vec2(5.0, 7.0); q += vec2(fbm(q + t * 0.25), fbm(q - t * 0.2)) * 1.6;
    float web = pow(1.0 - abs(2.0 * noise(q) - 1.0), 6.0);
    c = mix(uColor * 1.12, uColor * 0.26, clamp(d * 1.05, 0.0, 1.0)) + uLuster * web * 0.32 * exp(-d * 1.8);
    c = mix(c, uLuster, smoothstep(0.028, 0.0, d) * 0.85);
    float spark = step(0.988, hash(floor((p + vec2(0.0, t * 0.05)) * 34.0))); c += uLuster * spark * (0.5 + 0.5 * sin(t * 4.0 + p.x * 40.0)) * 0.8;
  }
  float dash = step(0.5, fract(p.x * 9.0)) * smoothstep(0.012, 0.004, abs(p.y - (uLimit * 2.0 - 1.0) * R)); if (uLimit < 0.995) c = mix(c, vec3(1.0, 0.98, 0.92), dash * 0.7);
  float a = atan(p.y, p.x), ray = 0.0;
  for (int i = 0; i < 6; i++) { float fi = float(i), ca = fi * 1.047 + 0.35 + 0.18 * sin(r * 9.0 + fi * 2.0) + 0.08 * sin(r * 23.0 + fi); float da = abs(mod(a - ca + 3.1416, 6.2832) - 3.1416) * r; ray += smoothstep(0.022, 0.0, da) * smoothstep(1.0 - uCrack * 1.05, 1.06 - uCrack * 1.05, r); }
  c = mix(c, mix(uLuster, vec3(1.0), 0.6), clamp(ray, 0.0, 1.0) * step(0.001, uCrack) * (0.75 + 0.25 * sin(t * 6.0)));
  c *= 1.0 - 0.45 * smoothstep(0.55, R, r);
  float edge = abs(r - R), wall; vec3 wc;
  if (uStage < 0.5) { wall = exp(-edge * 26.0); wc = vec3(1.0, 0.97, 0.86); }
  else if (uStage < 1.5) { wall = smoothstep(0.045, 0.02, abs(edge + 0.012 * sin(a * 14.0 + t * 2.0))); wc = mix(vec3(0.45, 0.68, 0.82), vec3(0.93, 0.98, 1.0), 0.5 + 0.5 * sin(a * 10.0 - t * 1.5)); }
  else if (uStage < 2.5) { float n = fbm(vec2(a * 5.0, r * 16.0)); wall = smoothstep(0.075, 0.045, edge + 0.03 * n); wc = vec3(0.30, 0.285, 0.26) + 0.36 * n; }
  else { float f = abs(fract(a * 12.0 / 6.2832) - 0.5); wall = smoothstep(0.06, 0.04, edge); wc = mix(vec3(0.62, 0.7, 0.8), vec3(1.0), smoothstep(0.1, 0.5, f)) + uLuster * 0.35 * pow(0.5 + 0.5 * sin(a * 6.0 + t * 1.3), 12.0); }
  c = mix(c, wc, clamp(wall, 0.0, 1.0));
  float alpha = max(smoothstep(R + 0.02, R, r), clamp(wall, 0.0, 1.0)); vec3 halo = uColor * exp(-max(0.0, r - R) * 16.0) * (0.35 + 0.35 * uAct) * step(R, r) * (1.0 - alpha);
  outColor = vec4(c * alpha + halo, max(alpha, max(halo.r, max(halo.g, halo.b)) * smoothstep(1.0, 0.96, r)));
}`;

/**
 * Luyện hóa: chân nguyên quấn quanh con Cổ, ý chí Cổ đẩy ra. uAt: tâm (0–1, gốc trên trái), uUnit: bán kính vòng quấn (phần bề ngang),
 * uDone: phần đã luyện, uWill: ý chí còn lại, uPour: đang rót, uWarn: sắp phản kích, uWin: 0→1 lúc luyện xong.
 */
export const REFINE_FRAG = `
uniform vec2 uAt; uniform float uUnit, uDone, uWill, uPour, uWarn, uWin; uniform vec3 uColor, uLuster;
void main() {
  vec2 p = (gl_FragCoord.xy - vec2(uAt.x, 1.0 - uAt.y) * uRes) / (uUnit * uRes.x); float r = length(p), a = atan(p.y, p.x), t = uTime;
  float push = uWill * (0.10 + 0.16 * noise(vec2(a * 2.0 + 9.0, t * (1.2 + uWarn * 4.0))) + 0.10 * uWarn), R = 1.0 + push - 0.22 * uDone;
  float swirl = a * 3.0 + log(max(r, 0.05)) * 4.0 + t * (1.0 + 2.6 * uPour), th = pow(0.5 + 0.5 * sin(swirl + fbm(p * 3.0 + t * 0.4) * 5.0), 3.0), fine = pow(0.5 + 0.5 * sin(swirl * 2.0 - t * 2.0 + fbm(p * 5.0) * 6.0), 5.0);
  float shell = exp(-pow((r - R) / mix(0.13, 0.24, uDone), 2.0)), cover = smoothstep(-0.12, 0.12, uDone * 1.12 - 0.06 - abs(a) / 3.1416);
  float veil = shell * (0.25 + 0.75 * th + 0.6 * fine) * mix(0.35, 1.0, max(cover, uPour * 0.6));
  float feed = uPour * smoothstep(2.3, 1.1, r) * smoothstep(0.75, 1.1, r) * smoothstep(0.42, 0.0, abs(p.y + 0.10 * sin(p.x * 6.0))) * (0.4 + 0.6 * pow(0.5 + 0.5 * sin(abs(p.x) * 9.0 + t * 9.0), 2.0));
  vec3 c = mix(uColor * 1.25, uLuster, clamp(fine * 0.6 + th * 0.25, 0.0, 1.0)) * veil + mix(uColor, uLuster, 0.4) * feed;
  float al = clamp(veil * 0.9 + feed * 0.8, 0.0, 0.95);
  float spike = noise(vec2(a * 5.0, t * (2.0 + 4.0 * uWarn))), will = uWill * exp(-pow((r - (0.42 + 0.42 * spike * (0.6 + 0.6 * uWarn))) / 0.16, 2.0)) * (0.3 + 0.5 * uWarn);
  c = c * (1.0 - will * 0.5) + mix(vec3(0.30, 0.10, 0.12), vec3(0.92, 0.18, 0.10), uWarn) * will; al = max(al, will);
  float wave = uWin * 2.6, ring = (1.0 - uWin) * step(0.001, uWin); c += mix(uLuster, vec3(1.0), 0.5) * ring * (exp(-pow((r - wave) / 0.12, 2.0)) + exp(-r * 2.4)); al = max(al, ring * (exp(-pow((r - wave) / 0.14, 2.0)) + exp(-r * 2.4)));
  outColor = vec4(min(c, vec3(1.0)) * step(0.004, al), clamp(al, 0.0, 1.0));
}`;

/**
 * Hợp luyện: mỗi Cổ là một khối sáng màu lưu phái, xoay quanh nhau và tan dần thành một. uN: số Cổ (tối đa 6), uProg: dung hợp 0–1,
 * uLight: luồng sáng 0–1, uWin / uBreak: 0→1 lúc thành / hỏng.
 */
export const FUSE_MAX = 6;
export const FUSE_FRAG = `
uniform float uN, uProg, uLight, uWin, uBreak; uniform vec3 uCol[6];
void main() {
  vec2 p = (gl_FragCoord.xy * 2.0 - uRes) / uRes.y; float t = uTime, r0 = length(p);
  float cell = floor((atan(p.y, p.x) + 3.1416) / 6.2832 * 11.0), ca = (cell + 0.5) / 11.0 * 6.2832 - 3.1416, go = uBreak * (0.9 + 1.1 * hash(vec2(cell, 3.0)));
  vec2 q = p - vec2(cos(ca), sin(ca)) * go; q.y += uBreak * uBreak * 0.6;
  float inCell = 1.0 - step(0.5, abs(floor((atan(q.y, q.x) + 3.1416) / 6.2832 * 11.0) - cell)) ; inCell = mix(1.0, inCell, step(0.001, uBreak));
  float f = 0.0; vec3 c = vec3(0.0); float spread = (1.0 - smoothstep(0.0, 1.0, uProg)) * 0.62;
  for (int i = 0; i < 6; i++) {
    if (float(i) >= uN) break;
    float a = float(i) / uN * 6.2832 + t * (0.5 + uProg * 1.6), rad = 0.20 + 0.05 * sin(t * 2.0 + float(i) * 2.0) + 0.07 * uProg;
    vec2 d = q - vec2(cos(a) * 1.5, sin(a)) * spread * (1.0 + 0.08 * sin(t * 1.7 + float(i)));
    float w = rad * rad / (dot(d, d) + 0.004); f += w; c += uCol[i] * w;
  }
  c /= max(f, 0.001);
  float nz = fbm(q * 4.0 + vec2(t * 0.5, -t * 0.4)), body = smoothstep(0.85, 1.15, f + (nz - 0.5) * 0.5), glow = clamp(f * 0.42, 0.0, 1.0), L = 0.45 + 0.9 * uLight;
  vec3 col = c * (0.55 + 0.7 * nz) * L + vec3(1.0, 0.97, 0.88) * pow(clamp((f - 1.4) * 0.35, 0.0, 1.0), 1.5) * L * (1.0 - 0.7 * uBreak);
  float al = max(body, glow * 0.75 * (0.6 + 0.6 * uLight)) * inCell * (1.0 - smoothstep(0.45, 1.0, uBreak));
  vec3 o = mix(c * L, col, body) * al;
  float beam = exp(-abs(p.x) * 5.0) * uLight * 0.30 * (0.7 + 0.3 * noise(vec2(p.x * 9.0, p.y * 3.0 - t * 5.0))) * (1.0 - uBreak); o += vec3(1.0, 0.93, 0.74) * beam; al = max(al, beam);
  float ring = (1.0 - uWin) * step(0.001, uWin), w = exp(-pow((r0 - uWin * 2.4) / 0.13, 2.0)) * ring + exp(-r0 * 2.0) * ring; o += mix(c, vec3(1.0, 0.98, 0.9), 0.6) * w; al = max(al, w);
  float crack = step(0.001, uBreak) * (1.0 - uBreak) * exp(-r0 * 3.0) * 0.9; o += vec3(0.75, 0.12, 0.08) * crack; al = max(al, crack);
  outColor = vec4(min(o, vec3(1.0)), clamp(al, 0.0, 1.0));
}`;
