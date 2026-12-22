/**
 * Hiệu ứng của dã thú trong trận tự né đòn: dấu chân và khí quanh thân lúc đi, tụ lực lúc ngắm, vệt kéo sau lưng lúc lao, vuốt / nanh / sừng lúc đánh, đạn và vật rơi theo lưu phái.
 * Lưu phái, loài, tên đòn lấy từ data/beastTraits.ts. Chỉ đọc trạng thái trận để vẽ: không đụng luật, và mọi hình có vùng chạm giữ đúng bán kính của luật.
 */
import { FOE_R, LOCK_AT, TRICK_LABEL, type Actor, type Circle, type DodgeSession } from "../combat/dodge";
import { BEAST_ART } from "../data/beastArt";
import { DANGER_LABEL, beastTrait, type Danger, type Species } from "../data/beastTraits";
import { crescent, glowOf, lookOf, type FxTools, type Look } from "./dodgeFx";

/** Kiểu đòn cận thân: vuốt cào, nanh ngoạm, húc bằng đầu / sừng / móng */
type Blow = "vuot" | "nanh" | "huc";
const BLOW: Record<Species, Blow> = {
  lang: "vuot", khuyen: "nanh", bao: "vuot", hung: "vuot", hau: "vuot", chuot: "vuot", dieu: "vuot", doi: "nanh", xa: "nanh", ngac: "nanh", hat: "nanh", thiem: "nanh",
  man: "huc", tru: "huc", nguu: "huc", huou: "huc", ma: "huc", tho: "huc", giai: "nanh",
};
const HEAVY = new Set<Species>(["tru", "nguu", "hung", "ma", "ngac"]); // nặng: bước đi rung đất
const CRAWL = new Set<Species>(["xa", "ngac", "man"]);                  // trườn: để lại vệt thay cho dấu chân
const STRIDE = 44, TRAIL = 46;      // quãng giữa hai dấu chân / hai khúc vệt lao
const PRINT_LIFE = 1.8, NAME_LIFE = 0.9;
const MOUTH = 0.55;                 // miệng ở chừng này chiều cao thân
const PLAIN = "236, 226, 204";      // thú không có lưu phái
const rnd = (a: number, b: number) => a + Math.random() * (b - a);

const lookOfBeast = (id: string): Look | null => { const p = beastTrait(id).path; return p ? lookOf(p) : null; };
export const beastRgb = (id: string) => { const p = beastTrait(id).path; return p ? glowOf(p) : PLAIN; };

interface Mem { phase: Actor["phase"]; x: number; y: number; walked: number; side: number; locked: boolean; ran: number; t: number }
interface Print { x: number; y: number; a: number; t: number; big: boolean; crawl: boolean }

export function createBeastFx(k: FxTools) {
  const mem = new WeakMap<Actor, Mem>(), prints: Print[] = [], names: { f: Actor; text: string; rgb: string; t: number }[] = [];

  /** Hiện chữ trên đầu thú; mỗi con một dòng, chữ mới thay chữ cũ */
  const say = (f: Actor, text: string, rgb: string) => { const i = names.findIndex((n) => n.f === f); if (i >= 0) names.splice(i, 1); names.push({ f, text, rgb, t: 0 }); };
  /** Khí của lưu phái tỏa quanh thân; `n` hạt */
  const aura = (f: Actor, look: Look | null, rgb: string, n: number, h: number) => {
    for (let i = 0; i < n; i++) {
      const x = f.x + rnd(-FOE_R, FOE_R), y = f.y + 20 - rnd(0, h);
      if (look === "set") k.jet("xich", x, y, rnd(0, 7), rnd(26, 60), 0.12, rgb, 0.35);
      else if (look === "la") k.bit({ x, y, vy: 20, g: 130, life: 0.6, r: 4, rgb });                                      // nọc nhỏ giọt
      else if (look === "nuoc") k.bit({ x, y: f.y + 24, vx: rnd(-60, 60), vy: -rnd(40, 110), g: 320, life: 0.5, r: 4, rgb });
      else if (look === "gio") k.bit({ x, y, vx: -Math.cos(f.ang) * 170, vy: -Math.sin(f.ang) * 90, life: 0.3, r: 2.5, rgb, shape: "tia" });
      else if (look === "nut") k.bit({ x, y, vy: -26, life: 0.7, r: 16, rgb: "46, 26, 66", shape: "khoi" });               // bóng tối bám thân
      else if (look === "quyen") k.bit({ x, y: f.y + 26, vx: rnd(-30, 30), vy: -rnd(50, 120), g: 420, life: 0.45, r: 4, rgb: "120, 98, 70", shape: "manh" });
    }
  };
  /** Đòn cận thân bung ra trước mặt thú */
  const swipe = (f: Actor, h: number, rgb: string, m = 1) => {
    const kind = BLOW[beastTrait(f.id).species], x = f.x, y = f.y - h * 0.35;
    if (kind === "vuot") for (const q of [0.75, 1, 1.25]) k.jet("vung", x, y, f.ang, 74 * q * m, 0.32, rgb, 0.4);
    else if (kind === "nanh") k.jet("ngoam", x + Math.cos(f.ang) * 44, y + Math.sin(f.ang) * 44, f.ang, 60 * m, 0.34, rgb);
    else { k.jet("quyen", x, y, f.ang, 110 * m, 0.36, rgb, m); k.cone(x + Math.cos(f.ang) * 50, f.y + 10, f.ang, 0.7, 10, 300, { rgb: "206, 184, 146", shape: "khoi", life: 0.45, r: 18 }); }
  };
  const mouth = (f: Actor, h: number) => ({ x: f.x + Math.cos(f.ang) * 30, y: f.y + FOE_R * 0.6 - h * MOUTH + Math.sin(f.ang) * 14 });

  let roared = false;
  return {
    /** Mỗi khung hình: so pha cũ với pha mới của từng con để biết lúc nào bắt đầu ngắm, khoá hướng, tung chiêu, dừng lao. `heightOf`: chiều cao hình */
    watch(w: DodgeSession["w"], dt: number, heightOf: (f: Actor) => number, danger: Danger | null) {
      for (const f of w.foes) {
        const tr = beastTrait(f.id), look = lookOfBeast(f.id), rgb = beastRgb(f.id), h = heightOf(f), fly = !!BEAST_ART[f.id]?.fly;
        let m = mem.get(f);
        if (!m) mem.set(f, m = { phase: f.phase, x: f.x, y: f.y, walked: 0, side: 1, locked: false, ran: 0, t: 0 });
        if (danger && w.time < 0.2 && !roared) { // vào trận: thú mạnh gầm lên
          roared = true; say(f, DANGER_LABEL[danger], "255, 96, 72"); k.jolt(danger === "vuong" ? 14 : 7, 0);
          for (let i = 0; i < (danger === "vuong" ? 3 : 1); i++) k.rings.push({ x: f.x, y: f.y - h * 0.4, t: -i * 0.14, life: 0.7, r: 260, w: 12, rgb: "214, 52, 34", flat: 0.6 });
        }
        if (danger && Math.random() < dt * (danger === "vuong" ? 34 : 16)) { // khói đen và tàn đỏ bốc lên từ thân
          const x = f.x + rnd(-60, 60), y = f.y + 26 - rnd(0, h * 0.5);
          k.bit({ x, y, vx: rnd(-14, 14), vy: -rnd(50, 110), life: 0.9, r: 22, rgb: "38, 12, 14", shape: "khoi" });
          k.bit({ x, y, vx: rnd(-26, 26), vy: -rnd(90, 190), life: 0.8, r: 3.5, rgb: "255, 92, 48" });
        }
        const dx = f.x - m.x, dy = f.y - m.y, d = Math.hypot(dx, dy), go = Math.atan2(dy, dx);
        if (f.phase !== "lao" && d > 0) {
          m.walked += d;
          if (m.walked > STRIDE) {
            m.walked = 0; m.side = -m.side;
            const px = f.x - Math.sin(go) * 16 * m.side, py = f.y + 24 + Math.cos(go) * 8 * m.side;
            if (fly) k.cone(f.x, f.y - h * 0.4, Math.PI / 2, 0.9, 3, 110, { rgb: "236, 236, 226", shape: "khoi", life: 0.4, r: 11 }); // vỗ cánh
            else { prints.push({ x: px, y: py, a: go, t: 0, big: HEAVY.has(tr.species), crawl: CRAWL.has(tr.species) }); k.cone(px, py, go + Math.PI, 0.7, HEAVY.has(tr.species) ? 4 : 2, 60, { rgb: "206, 186, 150", shape: "khoi", life: 0.45, r: HEAVY.has(tr.species) ? 17 : 10 }); }
          }
        }
        if (Math.random() < dt * (f.phase === "di" ? 5 : 16)) aura(f, look, rgb, 1, h);

        if (f.phase === "ngam" && f.t > 0) {
          if (m.phase !== "ngam" || !m.ran) { // bắt đầu tụ lực
            m.ran = 1; m.locked = false;
            if (f.trick || f.second) say(f, f.second ? "Nối đòn" : TRICK_LABEL[f.trick!], "255, 214, 120");
            k.rings.push({ x: f.x, y: f.y + 22, t: 0, life: 0.4, r: 96, w: 7, rgb, flat: 0.4 });
          }
          if (f.slide && d > 0) { k.cone(f.x, f.y + 20, go + Math.PI, 0.5, 3, 260, { rgb: "206, 184, 146", shape: "khoi", life: 0.4, r: 20 }); k.bit({ x: f.x, y: f.y - rnd(0, h * 0.7), vx: -Math.cos(go) * 300, vy: -Math.sin(go) * 300, life: 0.25, r: 4, rgb, shape: "tia" }); } // vọt sang sườn
          const c = f.attack === "phun" ? mouth(f, h) : { x: f.x, y: f.y - h * 0.3 };
          if (Math.random() < dt * 60) { const a = rnd(0, 7), r = rnd(60, 110); k.bit({ x: c.x + Math.cos(a) * r, y: c.y + Math.sin(a) * r, vx: -Math.cos(a) * r * 3.2, vy: -Math.sin(a) * r * 3.2, life: 0.3, r: 4.5, rgb }); }
          if (HEAVY.has(tr.species) && Math.random() < dt * 14) k.cone(f.x, f.y + 26, f.ang + Math.PI, 0.5, 3, 190, { rgb: "196, 172, 132", shape: "khoi", life: 0.45, r: 15 }); // cào đất lấy đà
          if (!m.locked && f.t / f.dur >= LOCK_AT) { // khoá hướng: gầm lên, tên đòn hiện ra
            m.locked = true;
            say(f, tr.skill, rgb);
            k.jet("quyen", c.x, c.y, f.ang, 90, 0.34, rgb, 0.8); k.bit({ x: c.x, y: c.y, life: 0.16, r: 34, rgb });
          }
        }
        if (m.phase === "ngam" && (f.phase !== "ngam" || f.t < m.t)) { // phun loạt nối thì vẫn ở pha ngắm, chỉ đồng hồ quay lại // tung chiêu
          m.ran = 0;
          if (f.phase === "lao") {
            k.jolt(HEAVY.has(tr.species) ? 5 : 2, 0);
            k.cone(f.x, f.y + 24, f.ang + Math.PI, 0.6, 14, 340, { rgb: "206, 184, 146", shape: "khoi", life: 0.55, r: 24 });
            k.rings.push({ x: f.x, y: f.y, t: 0, life: 0.3, r: 92, w: 9, rgb, flat: 0.34, a: f.ang + Math.PI / 2 });
            if (look === "gio") k.jet("xoan", f.x, f.y - 20, f.ang + Math.PI, 150, 0.4, rgb, 1);
          } else if (f.attack === "phun") {
            const c = mouth(f, h);
            k.cone(c.x, c.y, f.ang, 0.45, 16, 380, { rgb, life: 0.4, r: 6 }); k.rings.push({ x: c.x, y: c.y, t: 0, life: 0.3, r: 52, w: 8, rgb, flat: 0.4, a: f.ang + Math.PI / 2 });
            if (tr.path === "am") k.jet("quyen", c.x, c.y, f.ang, 200, 0.45, rgb, 1.3);
          } else { // giáng xuống từ xa: vung tay ném hoặc gọi sét
            k.cone(f.x, f.y - h * 0.6, -Math.PI / 2, 0.5, 14, 360, { rgb, shape: "tia", life: 0.35, r: 3.5 });
            if (look === "set") k.jet("xich", f.x, f.y - h * 0.8, -Math.PI / 2, 260, 0.3, rgb, 0.9);
            swipe(f, h, rgb, 0.8);
          }
        }
        if (f.phase === "lao") { // vệt kéo sau lưng, nối từ chỗ cũ tới chỗ mới
          m.walked += d;
          if (m.walked > TRAIL) {
            m.walked = 0;
            const bx = f.x - Math.cos(f.ang) * TRAIL, by = f.y - Math.sin(f.ang) * TRAIL, body = h * 0.35;
            if (look === "set") k.jet("xich", bx, by - body + 20, f.ang, TRAIL * 1.6, 0.26, rgb, 0.7);
            else if (look === "la") k.cone(bx, by, f.ang + Math.PI, 0.6, 5, 120, { rgb, g: 160, life: 0.6, r: 6 });
            else if (look === "nut") for (let i = 0; i < 3; i++) k.bit({ x: bx + rnd(-20, 20), y: by - rnd(0, h * 0.7), life: 0.6, r: 28, rgb: "40, 22, 62", shape: "khoi" });
            else if (look === "nuoc") k.cone(bx, by + 16, f.ang + Math.PI, 0.8, 8, 260, { rgb, g: 620, life: 0.5, r: 5 });
            if (HEAVY.has(tr.species)) k.jet("nut", bx, by + 20, f.ang, TRAIL, 0.9, rgb, 0.55); // đất nứt theo bước chạy
            for (let i = 0; i < 2; i++) k.bit({ x: bx + rnd(-10, 10) - Math.sin(f.ang) * rnd(-40, 40), y: by - rnd(0, h * 0.6), vx: -Math.cos(f.ang) * 260, vy: -Math.sin(f.ang) * 260, life: 0.22, r: 3, rgb, shape: "tia" });
          }
        } else if (m.phase === "lao") { swipe(f, h, rgb); m.ran = 0; if (f.phase !== "choang") k.cone(f.x, f.y + 24, f.ang, 0.8, 8, 220, { rgb: "206, 184, 146", shape: "khoi", life: 0.5, r: 20 }); } // cú đánh cuối đà rồi phanh lại
        m.phase = f.phase; m.t = f.t; m.x = f.x; m.y = f.y;
      }
      for (const p of prints) p.t += dt;
      for (const n of names) n.t += dt;
      while (prints[0]?.t > PRINT_LIFE) prints.shift();
      while (names[0]?.t > NAME_LIFE) names.shift();
    },
    /** Đòn chạm người: vết theo loài, thêm khí của lưu phái */
    bite(f: Actor, x: number, y: number, ang: number) {
      const rgb = beastRgb(f.id), kind = BLOW[beastTrait(f.id).species], far = f.attack === "phun" || f.attack === "vong";
      if (far) return;
      if (kind === "nanh") k.jet("ngoam", x, y, ang, 74, 0.36, rgb);
      else if (kind === "huc") k.jet("quyen", x - Math.cos(ang) * 40, y - Math.sin(ang) * 40, ang, 150, 0.4, rgb, 1.3);
      else for (const q of [0.8, 1.1]) k.jet("vung", x - Math.cos(ang) * 60, y - Math.sin(ang) * 60, ang, 76 * q, 0.32, rgb, 0.45);
    },
    /** Dấu chân trên đất, vẽ dưới mọi thứ */
    under(g: CanvasRenderingContext2D) {
      for (const p of prints) {
        g.save(); g.translate(p.x, p.y); g.scale(1, 0.7); g.rotate(p.a); g.fillStyle = `rgba(44, 34, 28, ${0.42 * (1 - p.t / PRINT_LIFE)})`; g.beginPath();
        if (p.crawl) g.ellipse(0, 0, 24, 7, 0, 0, 7);
        else { const s = p.big ? 1.6 : 1; g.ellipse(-2 * s, 0, 5 * s, 4.4 * s, 0, 0, 7); for (const o of [-1, 0, 1]) { g.moveTo(7 * s, o * 5 * s); g.arc((o ? 5 : 7) * s, o * 5 * s, 2.2 * s, 0, 7); } }
        g.fill(); g.restore();
      }
    },
    /** Sát khí sau lưng thú mạnh: ôm theo thân, không trải ra đất để khỏi lẫn với vùng đỏ báo đòn */
    menace(g: CanvasRenderingContext2D, f: Actor, h: number, danger: Danger, time: number) {
      const beat = 0.5 + 0.5 * Math.sin(time * 5), y = f.y - h * 0.4, r = h * (danger === "vuong" ? 0.95 : 0.75);
      k.glow(g, f.x, y, r * (1 + beat * 0.1), "196, 30, 22", (danger === "vuong" ? 0.6 : 0.4) + beat * 0.2);
      if (danger !== "vuong") return;
      g.save(); g.translate(f.x, y); g.fillStyle = `rgba(120, 12, 14, ${0.3 + beat * 0.15})`; // tia sát khí của thú vương
      for (let i = 0; i < 9; i++) { const a = -Math.PI + ((i + 0.5) / 9) * Math.PI, l = r * (1 + 0.22 * Math.sin(time * 4 + i * 1.9)); g.beginPath(); g.moveTo(Math.cos(a - 0.1) * r * 0.4, Math.sin(a - 0.1) * r * 0.4); g.lineTo(Math.cos(a) * l, Math.sin(a) * l); g.lineTo(Math.cos(a + 0.1) * r * 0.4, Math.sin(a + 0.1) * r * 0.4); g.fill(); }
      g.restore();
    },
    /** Nhịp thân của thú: đi thì nhún theo bước, bay thì lượn, lao thì chúi đầu. Xoay quanh chân nên không lệch vùng chạm */
    sway(f: Actor, time: number) {
      const fly = !!BEAST_ART[f.id]?.fly;
      if (f.phase === "di") return { rot: Math.sin(time * (fly ? 3 : 8) + f.x * 0.01) * (fly ? 0.05 : 0.03), lift: fly ? 5 + Math.sin(time * 4) * 5 : Math.abs(Math.sin(time * 8)) * 3 };
      if (f.phase === "lao") return { rot: Math.cos(f.ang) * 0.12, lift: 0 };
      return { rot: 0, lift: 0 };
    },
    /** Đạn phun: thân đạn đúng bán kính `r` của luật, hình bên trong theo lưu phái */
    spit(g: CanvasRenderingContext2D, s: { x: number; y: number; vx: number; vy: number }, id: string, r: number, time: number) {
      const rgb = beastRgb(id), sound = beastTrait(id).path === "am", a = Math.atan2(s.vy, s.vx);
      if (Math.random() < 0.5) k.bit({ x: s.x, y: s.y, vx: -Math.cos(a) * 60 + rnd(-20, 20), vy: -Math.sin(a) * 60 + rnd(-20, 20), g: sound ? 0 : 200, life: 0.4, r: 4, rgb });
      g.save(); g.translate(s.x, s.y); g.rotate(a);
      const q = g.createLinearGradient(-84, 0, 10, 0); q.addColorStop(0, `rgba(${rgb}, 0)`); q.addColorStop(1, `rgba(${rgb}, .8)`);
      g.fillStyle = q; g.beginPath(); g.moveTo(-84, 0); g.quadraticCurveTo(-16, -r, 4, -r * 0.9); g.lineTo(4, r * 0.9); g.quadraticCurveTo(-16, r, -84, 0); g.fill();
      g.fillStyle = sound ? "rgba(52, 28, 78, .9)" : `rgb(${rgb})`; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill();
      if (sound) for (let i = 0; i < 3; i++) { const z = ((i / 3 + time * 1.6) % 1) * r; g.strokeStyle = `rgba(226, 190, 255, ${1 - z / r})`; g.lineWidth = 3; g.beginPath(); g.arc(0, 0, z, 0, 7); g.stroke(); } // vòng âm lan ra
      else { g.fillStyle = "rgba(24, 48, 10, .35)"; for (let i = 0; i < 3; i++) { const b = time * 5 + i * 2.1; g.beginPath(); g.arc(Math.cos(b) * r * 0.45, Math.sin(b) * r * 0.45, r * 0.24, 0, 7); g.fill(); } g.fillStyle = "rgba(248, 255, 214, .9)"; g.beginPath(); g.arc(r * 0.25, -r * 0.32, r * 0.25, 0, 7); g.fill(); }
      g.strokeStyle = "rgb(196, 40, 28)"; g.lineWidth = 4; g.beginPath(); g.arc(0, 0, r, 0, 7); g.stroke();
      g.restore();
    },
    /** Vật đang rơi xuống vòng đỏ, chạm đất đúng lúc vòng nổ: đá ném từ tay thú, hay mây sét tụ trên cao */
    falling(g: CanvasRenderingContext2D, c: Circle, f: Actor, h: number, time: number) {
      const u = Math.min(1, c.t / c.dur), rgb = beastRgb(f.id);
      if (lookOfBeast(f.id) === "set") {
        k.glow(g, c.x, c.y - 210, 60 * u + 20, rgb, 0.7 * u);
        if (Math.random() < 0.25 * u) k.jet("xich", c.x + rnd(-30, 30), c.y - 210, Math.PI / 2 + rnd(-0.5, 0.5), rnd(60, 190), 0.12, rgb, 0.45);
        return;
      }
      const sx = f.x, sy = f.y - h * 0.7, x = sx + (c.x - sx) * u, y = sy + (c.y - sy) * u - Math.sin(Math.PI * u) * 190, s = 17 + 9 * u;
      if (Math.random() < 0.5) k.bit({ x, y, life: 0.35, r: 9, rgb: "196, 176, 140", shape: "khoi" });
      g.save(); g.translate(x, y); g.rotate(time * 6 + c.x); g.beginPath(); for (let i = 0; i < 7; i++) { const a = (i / 7) * Math.PI * 2, r = s * (0.78 + 0.3 * Math.abs(Math.sin(i * 2.3 + c.y))); g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath();
      g.fillStyle = "#7d7364"; g.fill(); g.strokeStyle = "#2a2420"; g.lineWidth = 3; g.stroke(); g.fillStyle = "rgba(236, 226, 204, .45)"; crescent(g, s * 0.7, -2.4, -0.8, s * 0.3); g.restore();
    },
    /** Tên đòn đặc trưng bật lên trên đầu thú lúc khoá hướng */
    names(g: CanvasRenderingContext2D, heightOf: (f: Actor) => number, write: (t: string, x: number, y: number, size: number, color: string) => void) {
      for (const n of names) { const u = n.t / NAME_LIFE; g.save(); g.globalAlpha = Math.min(1, (1 - u) * 3); write(n.text, n.f.x, n.f.y - heightOf(n.f) - 2 - 14 * u, 27 * (1 + 0.35 * Math.max(0, 1 - n.t * 9)), `rgb(${n.rgb.split(",").map((v) => Math.round(+v + (255 - +v) * 0.45)).join(",")})`); g.restore(); }
    },
  };
}
