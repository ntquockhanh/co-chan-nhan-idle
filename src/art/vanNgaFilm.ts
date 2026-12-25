/**
 * Đoạn phim của sát chiêu Vạn Ngã, dựng theo clip người chơi gửi (Van-Nga.html, 2026-12-25): người chơi lơ lửng giữa trời, đại quân hư ảnh của chính mình hiện ra khắp nơi rồi ùa tới như sóng.
 * Nguyên tác ch. 649: đại quân bóng của chính mình. Bố cục, nhịp và màu theo clip. Người trong phim là bộ hình riêng theo vực và giới tính (filmArt). Chỉ vẽ; màn chiếu ở screens/main/VanNgaFilm.tsx.
 */
import SKY from "../assets/art/scenes/van-nga-troi.webp";
import { filmArt, type FilmPose } from "../data/fightArt";
import { image, ready } from "./fightImages";

/** Phim dài mấy giây: dừng lúc đại quân ùa hết qua màn, bỏ đoạn clip quay về đầu */
export const FILM_SEC = 8.3;
const FADE_SEC = 0.35;                      // cuối phim loá sáng để nối sang sân
export const FILM_W = 1600, FILM_H = 900;   // hệ toạ độ của clip
const SIZES = [68, 170, 450];               // bóng vẽ sẵn ba cỡ (cạnh dài), xa gần dùng cỡ vừa để khỏi thu nhỏ mỗi khung
const { PI, sin, cos, min, max, atan2 } = Math, TAU = 2 * PI;
const clamp = (x: number) => max(0, min(1, x)), ease = (x: number) => { const u = clamp(x); return u * u * (3 - 2 * u); };

interface Trooper { dx: number; dy: number; z: number; h: number; r: number; birth: number; start: number; near: boolean; phase: number }
/** Đội hình 23 vòng quanh người chơi; mức nhẹ thì lấy một nửa. Hạt ngẫu nhiên cố định như clip nên lần nào cũng giống nhau */
function muster(lite: boolean) {
  let seed = 88; const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647, men: Trooper[] = [];
  for (let j = 0; j < 23; j++) {
    const n = 12 + j * 3;
    for (let i = 0; i < n; i++) {
      const a = ((i + rand() * 0.7) * TAU) / n + j * 2.4, r = 1.85 + j * 0.55 + rand() * 0.44, dx = cos(a) * r * 112, dy = sin(a) * r * 69, z = rand();
      men.push({ dx, dy, z, r, h: (41 + z * 61) / (1 + 0.059 * j), birth: 0.55 + j * 0.117 + rand() * 0.24, start: 4.25 + (1 - dx / 1580) * 1.35 + 0.34 * sin(dy * 0.013) + rand() * 0.46 + z * 0.3, near: j < 6 && i % 4 === 0, phase: rand() * TAU });
    }
  }
  const dust = Array.from({ length: lite ? 160 : 430 }, () => [rand() * FILM_W, rand() * FILM_H, rand(), rand() * TAU] as const);
  return { men: men.filter((_, i) => !lite || i % 2 === 0).sort((a, b) => a.h - b.h), dust };
}

const layer = (w: number, h: number) => { const el = document.createElement("canvas"); el.width = max(1, Math.round(w)); el.height = max(1, Math.round(h)); return el; };
/** Bóng hư ảnh của một dáng, nhuộm xanh ngọc như clip, ở ba cỡ. Ảnh chưa tải xong thì trả null */
function shadow(pose: FilmPose): HTMLCanvasElement[] | null {
  const img = image(filmArt(pose)); if (!ready(img)) return null;
  return SIZES.map((size) => {
    const k = size / max(img.naturalWidth, img.naturalHeight), el = layer(img.naturalWidth * k + 12, img.naturalHeight * k + 12), g = el.getContext("2d")!; g.imageSmoothingQuality = "high";
    g.shadowColor = "#c9fff6"; g.shadowBlur = 4; g.drawImage(img, 6, 6, img.naturalWidth * k, img.naturalHeight * k);
    g.shadowBlur = 0; g.globalCompositeOperation = "source-atop"; const q = g.createLinearGradient(0, 0, 0, el.height); q.addColorStop(0, "#033d4366"); q.addColorStop(0.52, "#0d505988"); q.addColorStop(1, "#77cacdda"); g.fillStyle = q; g.fillRect(0, 0, el.width, el.height);
    return el;
  });
}
/** Quầng sáng vàng, vẽ một lần */
function halo() {
  const el = layer(320, 320), g = el.getContext("2d")!, q = g.createRadialGradient(160, 160, 0, 160, 160, 160);
  for (const [at, c] of [[0, "#ffffed"], [0.13, "#fff1bbaa"], [0.48, "#ffde8d32"], [1, "#ffde8d00"]] as const) q.addColorStop(at, c);
  g.fillStyle = q; g.fillRect(0, 0, 320, 320); return el;
}

const ghosts = new Map<string, HTMLCanvasElement[]>(); // bóng đã dựng, theo ảnh
/** Bóng của một dáng, dựng một lần rồi dùng lại */
function ghostOf(p: FilmPose) { const key = filmArt(p); let s = ghosts.get(key); if (!s) { const made = shadow(p); if (!made) return null; ghosts.set(key, (s = made)); } return s; }
/** Tải nền trời, hình bản thể, phân thân và dựng sẵn bóng; gọi từ lúc vào trận để khi tung chiêu không khựng */
export const warmFilm = () => Promise.all([SKY, filmArt("ban-the"), filmArt("lao-quyen")].map((src) => image(src).decode().catch(() => {}))).then(() => { ghostOf("ban-the"); ghostOf("lao-quyen"); });

/** Dựng phim; trả về hàm vẽ cảnh ở giây `t` lên khung FILM_W × FILM_H */
export function createFilm(lite: boolean): (g: CanvasRenderingContext2D, t: number) => void {
  const { men, dust } = muster(lite), glow = halo();
  return (g, t) => {
    const light = (x: number, y: number, w: number, h: number, a: number) => { g.globalAlpha = clamp(a); g.drawImage(glow, x - w / 2, y - h / 2, w, h); };
    /** `size`: cạnh dài của hình, (x, y): giữa hình */
    const draw = (im: CanvasImageSource, w: number, h: number, x: number, y: number, size: number, angle: number, alpha: number) => { const k = size / max(w, h); g.save(); g.translate(x, y); g.rotate(angle); g.globalAlpha = clamp(alpha); g.drawImage(im, (-w * k) / 2, (-h * k) / 2, w * k, h * k); g.restore(); };
    const ghost = (p: FilmPose, x: number, y: number, size: number, angle: number, alpha: number) => { const s = ghostOf(p)?.[size < 57 ? 0 : size < 150 ? 1 : 2]; if (s) draw(s, s.width, s.height, x, y, size, angle, alpha); };

    const out = ease((t - 0.5) / 3.25), push = ease((t - 4) / 4), zoom = 3.4 - 2.4 * out + 0.22 * push; // máy quay lùi ra cho thấy cả đại quân
    const X = 800 - 190 * out - 180 * push, Y = 456 + 21 * sin(t * PI * 0.6), H = 192 * zoom, sky = image(SKY);
    g.globalAlpha = 1; g.fillStyle = "#b9d0cb"; g.fillRect(0, 0, FILM_W, FILM_H);
    if (ready(sky)) { const w = max(FILM_W, (FILM_H * sky.naturalWidth) / sky.naturalHeight) * (1.22 - 0.19 * out + 0.14 * push), h = (w * sky.naturalHeight) / sky.naturalWidth; g.drawImage(sky, 800 - w / 2 - 115 * push, 450 - h / 2, w, h); }
    const cast = ease((t - 3.86) / 0.21), charge = ease((t - 3.4) / 0.7) * (1 - ease((t - 4.13) / 0.45));
    light(X, Y, H * 1.9, H * 1.9, 0.68);
    // vành khí lan ra mỗi lần gọi bóng, lần cuối là lúc hạ lệnh
    [0.48, 1.15, 2.08, 4.06].forEach((at, a) => { const u = clamp((t - at) / (a === 3 ? 0.72 : 1.52)); if (u <= 0 || u >= 1) return; for (let j = 0; j < 15; j++) { const r = H * (0.11 + u * 3.9) + j * 1.3, p = j * 0.45 + t * 0.5; g.beginPath(); g.ellipse(X, Y, r, r * 0.59, -0.13, p, p + 0.17 + j * 0.022); g.lineWidth = (1 - u) * ((j % 4) + 1); g.strokeStyle = j % 3 ? "#ffffdc" : "#316362"; g.globalAlpha = (1 - u) * 0.8; g.stroke(); } });
    for (const front of [false, true]) {
      if (front) { // bản thể ở giữa hai lớp bóng: vận khí, rồi rướn người hạ lệnh
        const fx = X + H * (0.37 + 0.09 * cast), fy = Y - H * 0.26, me = image(filmArt("ban-the"));
        if (ready(me)) draw(me, me.naturalWidth, me.naturalHeight, X + H * 0.084 * cast, Y, H, -0.04 * cast, 1);
        light(fx, fy, H * (0.43 + charge * 1.8), H * (0.43 + charge * 1.8), charge); light(fx, fy, 1500, 22, charge);
      }
      for (const m of men) {
        const dt = t - m.start; if ((m.near && dt > 0.15) !== front || t < m.birth || dt > 2.6) continue;
        const u = clamp((t - m.birth) / 0.65), f = 1 - (1 - u) ** 3, v = max(0, dt), d = v * v * (0.72 + 0.35 * m.z), tilt = ease((dt + 0.12) / 0.31), wave = sin(m.phase) * 148;
        const tall = m.h * zoom * (0.48 + 0.52 * f) * (1 + (m.near ? 4.6 : 0.78) * d), x = X + zoom * (m.dx * f + 1150 * d - 28 * sin(PI * tilt)), y = Y + zoom * (m.dy * f + 8 * sin(m.phase + t * 2.6) + d * (180 + m.dy * 0.45 + wave) - 65 * sin(v * 3));
        if (x > FILM_W + 50 + tall || x < -tall || y < -tall || y > FILM_H + tall) continue;
        const alpha = (1 - 0.48 * (1 - tilt) * (1 - ease((m.r - 1.8) / 1.2))) * ease(u * 3) * (0.52 + 0.36 * m.z + 0.13 * tilt) * (1 - 0.48 * ease((m.r - 6) / 7) * (1 - tilt)), angle = atan2(180 + m.dy * 0.45 + wave - 95 * cos(v * 3), 1150);
        if (u < 1) light(x, y, tall * 0.75, tall * 2.8, sin(u * PI) * 0.86);
        if (tilt > 0.01) { // vệt gió sau lưng rồi tới bóng đang lao
          const L = tall * (0.55 + v * 1.95); g.save(); g.translate(x, y); g.rotate(angle); g.globalAlpha = clamp(alpha * 0.23 * tilt);
          g.fillStyle = "#427c7d"; g.beginPath(); g.moveTo(-L, -tall * 0.12); g.lineTo(0, -tall * 0.17); g.lineTo(0, tall * 0.13); g.fill(); g.strokeStyle = "#fff4c6"; g.lineWidth = max(0.65, tall * 0.012); g.beginPath(); g.moveTo(-L * 1.25, tall * 0.15); g.lineTo(0, tall * 0.06); g.stroke(); g.restore();
          ghost("lao-quyen", x, y, tall * 1.29, angle, alpha * tilt);
        }
        if (tilt < 1) ghost("ban-the", x, y, tall, 0.03 * sin(t * 3 + m.phase) + tilt * 0.6, alpha * (1 - tilt));
      }
    }
    for (const [x, y, z, p] of dust) { g.globalAlpha = clamp(0.35 + 0.34 * sin(p + 3 * t)); g.fillStyle = z > 0.42 ? "#fff5c8" : "#143338"; g.fillRect((x + t * 28 * z + push * 4800 * z) % FILM_W, (y + 900 - t * 23 * z + 16 * sin(p + t)) % FILM_H, z * (3 + 26 * sin(PI * push)), z * 3); }
    const fade = ease((t - FILM_SEC + FADE_SEC) / FADE_SEC); if (fade > 0) { g.globalAlpha = fade; g.fillStyle = "#fff6d6"; g.fillRect(0, 0, FILM_W, FILM_H); }
    g.globalAlpha = 1;
  };
}
