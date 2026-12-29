/**
 * Bản phối tiếng của trận: mỗi chiêu ghép từ vài bản thu thật (assets/audio/sfx, nguồn ở CREDITS.md), điểm nhấn rơi đúng lúc hình trúng đích (nhịp ở art/skillEdge, skillTide, skillMotif, BoardStage).
 * Quyền và lực dùng tiếng trống, đất đá dùng tiếng dựng: người chơi chọn 2026-12-24. Hàm thuần; cách ghép, cao độ, độ to TỰ CHẾ, ý theo chỗ truyện tả (ghi chương).
 */
import META from "../assets/audio/sfx/sfx.json";
import type { Motif } from "../art/skillMotif";
import type { PathId } from "../data/paths";
import type { Beast, SkillForm } from "../data/skillForms";

export type Clip = keyof typeof META;
/** at: bắt đầu ở giây nào · r: tốc độ phát, nhỏ hơn 1 là trầm và to lớn hơn · from: bỏ mấy giây đầu của bản thu · len: chỉ lấy ngần ấy giây · low: lọc bớt tiếng cao trên ngần này Hz · up: dồn to dần trong mấy giây */
export interface Layer { c: Clip; at: number; g: number; r: number; from?: number; len?: number; low?: number; pan?: number; up?: number }
/** Nhịp của cảnh diễn dài (art/skillMotif `cueOf`). act: con gì, vật gì, động tác gì · land: chạm đích ở giây nào khi địch cách chừng ba ô · n, gap: chạm mấy lần, cách nhau mấy giây */
export interface Cue { act: string; land: number; n: number; gap: number }
/** rate: trận đang tua nhanh mấy lần, chỉ cảnh diễn dài mới nhanh theo */
export interface SoundOf { name: string; form?: SkillForm; motif: Motif | null; path: PathId | null; big: boolean; near: boolean; cue?: Cue | null; rate?: number }
type Opt = Omit<Partial<Layer>, "c" | "at" | "g">;

const FULL = { gu: 1.4, big: 1.8 }; // độ to chung của một chiêu
const hash = (s: string) => { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) % 99991; return h; };
const bare = (name: string) => name.replace(/ Cổ$/, "");
/** Tiếng thú theo loài: bản thu nào, tốc độ phát */
const CRY: Record<Beast, [Clip, number]> = { gau: ["gu", 0.95], heo: ["gu", 1.5], trau: ["gu", 0.8], sau: ["gu", 0.7], bao: ["gam", 1.05], ho: ["gam", 1.05], soi: ["gam", 1.35], coc: ["sui2", 0.6], khi: ["gam", 1.7], doi: ["gam", 2.2], ngua: ["gam", 1.5], voi: ["rong", 0.8], rua: ["dat", 0.8], ran: ["thi", 1.3], nguoi: ["gio", 1] };

class Mix {
  readonly out: Layer[] = []; private tune: number;
  constructor(name: string, big: boolean, size: number, private rate = 1) { this.tune = 2 ** (((hash(name) % 7) - 3) / 24) * (big ? 0.9 : 1) * 2 ** ((1.7 - Math.min(4, size)) / 14); } // chiêu nào cũng có cao độ riêng, chiêu càng lớn càng trầm
  /** phát từ giây `at` */
  play(c: Clip, at: number, g: number, o: Opt = {}) { const r = (o.r ?? 1) * this.tune; this.out.push({ ...o, c, at: Math.max(0, at / this.rate), g, r }); return this; }
  /** lúc bản thu bật to lên rơi đúng giây `t` */
  hit(c: Clip, t: number, g: number, o: Opt = {}) { const r = (o.r ?? 1) * this.tune, peak = Math.max(0, META[c][1] - (o.from ?? 0)) / r, at = t / this.rate - peak; if (at >= 0) this.out.push({ ...o, c, at, g, r }); else this.out.push({ ...o, c, at: 0, g, r, from: (o.from ?? 0) - at * r }); return this; }
}

/** Địch đứng sát thì con thú, vật bay tới sớm hơn mấy giây */
const CLOSE: Record<string, number> = { thu: 0.18, bay: 0.11 };
const CROWD = 5, SAME_GAP = 0.05; // cùng lúc nhiều nhất mấy lớp; cùng một bản thu thì phải cách nhau ngần này giây (TỰ ĐẶT)
/** Bỏ lớp nhỏ khi quá đông, để tiếng nào cũng nghe ra: giữ lớp to trước */
function thin(all: Layer[]): Layer[] {
  const keep: Layer[] = [], end = (l: Layer) => l.at + Math.min(l.len ?? 9, (META[l.c][0] - (l.from ?? 0)) / l.r, 0.9); // quá 0,9 giây thì chỉ còn phần đuôi nhỏ
  for (const l of all.filter((x) => x.g > 0).sort((a, b) => b.g - a.g)) { if (keep.some((k) => k.c === l.c && Math.abs(k.at - l.at) < SAME_GAP)) continue; if (keep.filter((k) => k.at < l.at + 0.05 && end(k) > l.at + 0.05).length >= CROWD || keep.filter((k) => l.at < k.at + 0.05 && end(l) > k.at + 0.05).some((k) => keep.filter((q) => q.at <= k.at && end(q) > k.at + 0.05).length >= CROWD)) continue; keep.push(l); }
  return keep;
}

/** Phim Vạn Ngã (art/vanNgaFilm): gió lên, ba hồi trống theo ba lần gọi bóng, một tiếng nổ lúc hạ lệnh, rồi gió cuốn theo đại quân */
export const FILM_SOUND: Layer[] = new Mix("Vạn Ngã", true, 2.3).play("gio", 0, 0.4, { r: 0.8, up: 0.5 }).hit("trong", 0.6, 0.8).hit("trong", 1.2, 0.9).hit("trong", 2.1, 1).play("gio", 2.4, 0.5, { r: 0.75, up: 0.8 }).hit("trong", 4.06, 1.1).hit("no", 4.1, 0.9, { r: 0.85 }).play("gio", 4.6, 0.7, { r: 0.9, up: 0.6 }).play("gio", 6, 0.9, { r: 1.05, up: 0.5 }).hit("trong", 5.6, 0.7).hit("trong", 6.6, 0.9).out;

/** Tiếng ra đòn */
export function strikeSound(k: SoundOf): Layer[] {
  const F = k.form, name = bare(k.name), v = (F?.v ?? "").split(" "), is = (w: string) => v.includes(w), n = Math.max(1, F?.n ?? 1), s = F?.s ?? 1.6, { big, near } = k, cue = k.cue, m = new Mix(name, big, s, cue ? k.rate : 1), h = cue ? cue.land - (near ? CLOSE[k.motif ?? ""] ?? 0 : 0) : near ? 0.1 : 0.24, ice = F?.c === "#c9f1ff" || is("bang") || k.path === "bang", hot = is("lua") || is("dungnham") || k.path === "viem";
  const heavy = (t: number, g = 1) => { m.hit("trong", t, 0.8 * g); if (big) m.hit("no", t, 0.5 * g, { r: 0.9 }); };
  const strikes = (t0: number, many: number, gap: number) => { for (let i = 0; i < Math.min(many, 4); i++) m.hit("set", t0 + i * gap * (many / Math.min(many, 4)), i ? 0.6 : 1, { r: 1 + i * 0.09, pan: i ? (i % 2 ? 0.5 : -0.5) : 0 }); m.hit("sam", t0 + (many - 1) * gap, big ? 1.1 : 0.85); if (big) m.play("ren", t0 + many * gap, 0.6); };
  switch (k.motif) {
    case "nguyet": { const h = near ? 0.13 : 0.2; for (let i = 0; i < n; i++) m.hit("chem", h + i * 0.095, i === n - 1 ? 0.95 : 0.7, { r: 1.12 + i * 0.08, pan: n > 1 ? (i % 2 ? 0.35 : -0.35) : 0 }); m.play("gio", 0, 0.35, { r: 1.5, len: 0.6 }); if (ice) m.hit("bangvo", h + 0.02, 0.6); if (is("mau")) m.hit("nuoc2", h + 0.03, 0.4, { r: 0.8, low: 1800 }); if (big || s > 2) m.hit("trong", h, 0.45); break; }
    case "chem": {
      if (F?.f === "tien") { const many = Math.min(n, 9); for (let i = 0; i < many; i += many > 5 ? 2 : 1) m.hit("chem", 0.17 + i * 0.048, 0.6, { r: 1.45 + (i % 3) * 0.12, len: 0.5, pan: i % 2 ? 0.4 : -0.4 }); m.hit("cam", 0.17 + many * 0.048, 0.6); break; }
      if (name === "Đan Đao") { m.hit("chem", 0.175, 0.95, { r: 1.25, len: 0.3 }); m.hit("chem", 0.34, 0.75, { r: 0.55 }); m.hit("trong", 0.33, 1); m.play("no", 0.33, 0.5, { r: 0.85 }); break; } // ch. 519: một ánh đao, im một nhịp rồi cảnh mới tách
      if (name === "Đao Mang") { for (let i = 0; i < 5; i++) m.hit("chem", 0.11 + i * 0.08, 0.6 + i * 0.06, { r: 0.85 - i * 0.04, pan: i * 0.2 - 0.4 }); m.hit("trong", 0.43, 0.7); break; } // ch. 300: đao khí trút như thác
      const storm = name === "Tốc Chiến Phong", twin = name === "Đao Quang" || name === "Băng Phong", many = storm ? 9 : name === "Thủ Đao" ? 3 : name === "Liên Trảm" ? 4 : n, gap = storm ? 0.062 : 0.125;
      if (twin) { m.hit("chem", 0.09, 0.9, { pan: -0.4 }).hit("chem", 0.12, 0.9, { r: 1.13, pan: 0.4 }); } else for (let i = 0; i < many; i += storm && i < 8 ? 2 : 1) m.hit("chem", 0.09 + i * gap, i === many - 1 ? 1 : 0.65, { r: 1.2 - 0.25 * (i / many) + (i % 2) * 0.07, pan: many > 1 ? (i % 2 ? 0.4 : -0.4) : 0 });
      const end = twin ? 0.12 : 0.09 + (many - 1) * gap; m.play("gio", 0, 0.3, { r: 1.6, len: 0.5 }); if (name.startsWith("Băng")) m.hit("bangvo", end + 0.04, 0.8).play("bangvun", end + 0.1, 0.4, { r: 1.2 }); if (big || s >= 2) m.hit("trong", end, 0.6); break; }
    case "vuot": { const sky = is("troi"), h = sky ? 0.21 : 0.11; m.hit("chem", h, 0.8, { r: 0.8, pan: -0.25 }).hit("chem", h + 0.03, 0.7, { r: 0.92, pan: 0.25 }); if (is("lua")) m.hit("lua", h + 0.05, 0.9, { from: 0.55 }); else m.hit("gam", h - 0.03, is("go") ? 0 : 0.6, { r: sky ? 0.6 : 1 }); if (sky || is("hon")) m.play("hon", 0, 0.6, { r: 0.8 }); if (sky) m.hit("dat", h + 0.05, 1).hit("no", h, 0.6); else heavy(h, 0.5); break; }
    case "khidan": m.hit("cung", 0.045, 0.7, { r: 1.7, len: 0.2 }).hit("cam", 0.105, 0.9, { r: 1.2 }).hit("trong", 0.105, 0.6, { r: 1.5 }).play("gio", 0.03, 0.4, { r: 2, len: 0.35 }); for (let i = 0; i < 7; i++) m.hit("cam", 0.325 + i * 0.076, 0.42, { r: 1.7 + (i % 3) * 0.15, len: 0.12, pan: i % 2 ? 0.45 : -0.45 }); break; // ch. 1040: búng một viên, rồi vô số viên
    case "setgiang": strikes(0.07, big ? 7 : is("luoi") ? 3 : Math.min(3, n), 0.105); if (F?.f === "chim") m.play("gam", 0, 0.5, { r: 2 }); break;
    case "songvan": m.play("loc", 0, 0.5, { r: 1.1, len: 0.7 }); strikes(0.45, big ? 5 : 3, 0.13); break;
    case "loithuong": m.play("gio", 0, 0.35, { r: 1.8, len: 0.4 }).hit("set", near ? 0.1 : 0.23, 1, { r: 1.15 }).hit("sam", near ? 0.12 : 0.25, 0.6); break;
    case "bangtien": case "cotthuong": { const many = Math.min(n, 12), gap = n > 8 ? 0.034 : 0.08, fly = near ? 0.09 : 0.23, light = is("sang"), drill = F?.f === "khoan"; for (let i = 0; i < Math.min(many, 4); i++) { const t = i * gap * (many / Math.min(many, 4)), p = many > 1 ? (i % 2 ? 0.35 : -0.35) : 0; if (!drill && !light) m.hit("cung", t + 0.03, 0.5, { r: 1.25, len: 0.35, pan: p }); m.hit(drill ? "nuoc2" : ice ? "bangvo" : light ? "chem" : "cam", t + fly, i ? 0.55 : 0.9, { r: 1 + i * 0.07, pan: p }); } if (light) m.hit("chuong", fly, 0.6, { r: 1.2 }).hit("no", fly, big ? 0.7 : 0.35); if (drill) m.play("gio", 0, 0.4, { r: 1.3 }); if (big || s > 2) m.hit("trong", fly, 0.55); if (ice) m.play("bangvun", fly + 0.05, 0.35, { r: 1.2 }); break; }
    case "muasao": { const many = big ? 6 : Math.min(3, Math.ceil(n / 3)); for (let i = 0; i < many; i++) m.hit("chuong", 0.26 + i * (big ? 0.147 : 0.12), 0.5, { r: 1.3 + ((i * 3) % 5) * 0.17, len: 0.9, pan: i % 2 ? 0.55 : -0.55 }); m.play("gio", 0, 0.35, { r: 1.5 }).hit("cam", 0.26 + (many - 1) * 0.12, 0.5); if (big) m.hit("no", 1.03, 0.5); break; }
    case "bangmoc": { const t = near ? 0.06 : 0.15, life = big ? 1.35 : 0.95; if (F?.f === "lao" && !ice) { m.hit("dat", t + 0.1, 0.7, { r: 1.2 }).hit("cam", t, 0.8, { r: 0.8 }); break; } if (!near) m.play("bangran", 0, 0.6, { r: 1.25, len: 0.4 }); m.hit("bangvo", t, 1, { r: 0.85 }).hit("bangran", t + 0.08, 0.8, { r: 0.9 }).hit("trong", t, 0.5); m.hit("bangvo", t + life * 0.8, 1).play("bangvun", t + life * 0.8, 0.95, { r: 1.1 }).play("bangran", t + life * 0.8 + 0.08, 0.5, { r: 1.5, pan: 0.4 }); if (big) m.hit("no", t + life * 0.8, 0.4); break; }
    case "daygai": m.play("tenrut", 0, 0.7, { r: 0.55, pan: -0.3 }).play("tenrut", 0.12, 0.7, { r: 0.65, pan: 0.3 }).hit("dat", 0.3, 0.45, { r: 1.3 }).play("gio", 0, 0.3, { r: 0.8, low: 1500 }); break; // dây trườn sột soạt
    case "baotuyet": m.play("loc", 0, 1, { r: 1.15, up: 0.2 }).play("gio", 0.05, 0.6).play("bangvun", 0.35, 0.6, { r: 1.25, pan: -0.4 }).play("bangran", 0.7, 0.6, { r: 1.1, pan: 0.4 }).hit("bangvo", big ? 1.35 : 0.95, 0.9); if (big) heavy(1.35, 0.7); break;
    case "locgio": m.play("loc", 0, 1, { up: 0.15 }).play("gio", 0, 0.75, { r: 0.85 }); if (big) m.play("loc", 0.2, 0.6, { r: 0.7, pan: 0.3 }).hit("dat", 0.8, 0.5); break;
    case "docvu": if (k.path === "doc" || /Độc|Ôn|Khí/.test(name)) m.play("sui", 0.05, 0.9, { r: 0.75 }).play("sui2", 0.1, 0.4, { r: 0.8, pan: -0.3 }); m.play("loc", 0, 0.6, { r: 0.8, low: 1800, len: 2 }).play("gio", 0.05, 0.6, { r: 0.7, low: 2400 }); if (name === "Thử Ôn") m.play("gam", 0.05, 0.4, { r: 2.6, pan: -0.4 }).play("gam", 0.2, 0.4, { r: 2.9, pan: 0.4 }); break;
    case "song": {
      if (F?.f === "giam") { const t = near ? 0.06 : 0.21; m.hit("nuoc2", t, 0.8, { r: 0.9 }).play("sui", t, 1, { r: 0.7, low: 2200, len: 1.5 }).play("nuoc1", t, 0.4, { r: 0.6, low: 900 }).hit("nuoc1", 1.58, 1).hit("nuoc2", 1.6, 0.7, { r: 1.1 }); break; } // ch. 288: nhốt trong cầu nước, cuối cùng vỡ
      if (is("hoi")) { m.play("gio", 0, 1, { r: 1.25 }).play("loc", 0, 0.5, { r: 1.4, len: 0.9 }).hit("bangvo", 0.28, 0.7).play("bangran", 0.3, 0.6); break; }
      if (is("quan")) { m.play("nuoc2", 0, 0.7, { r: 1.15 }).play("sui", 0.2, 0.9, { r: 0.95 }).hit("nuoc1", 0.64, 0.9); break; }
      const h = near ? 0.38 : 0.5; m.play("nuoc1", 0, 0.5, { r: 0.75, up: h, len: h + 0.3, low: 2600 }).play("gio", 0, 0.45, { r: 0.9, up: 0.3 }).hit("nuoc1", h, 1, { r: 0.9 }).hit("nuoc2", h + 0.03, 0.9, { r: 0.8, pan: 0.35 }).play("nuoc1", h + 0.22, 0.45, { r: 1.1, pan: -0.4 }).hit("trong", h, big || s > 1 ? 0.7 : 0.4); break; }
    case "anhsang": {
      if (F?.f === "cau") { const h = near ? 0.3 : 0.43; m.play("chuong", 0, 0.6, { r: 1.1 }).play("gio", 0.15, 0.5, { r: 1.5, len: 0.5 }).hit("no", h, 0.9, { r: 1.05 }).hit("trong", h, 0.7).play("lua", h, 0.4, { from: 0.6, r: 1.1 }); break; }
      if (name === "Nhật Hạ Trường Hà" || name === "Bôn Quang Lưu") { const t0 = big ? 0.43 : 0.26, h = big ? 0.64 : 0.43; m.play("loc", 0, 0.6, { r: 1.2, up: t0, len: h }).play("chuong", 0, 0.5, { r: 0.8 }).hit("no", h, 1, { r: 0.95 }).hit("trong", h, 0.9).play("nuoc1", h, 0.9, { r: 0.65 }).play("nuoc1", h + 0.2, 0.6, { r: 0.8, pan: 0.4 }).play("lua", h, 0.6, { r: 0.8, from: 0.6, pan: -0.3 }); if (big) m.hit("set", 0.06, 0.45, { r: 1.3 }); break; } // ch. 397: trời rách, cầu nắng nổ thành sông nắng đổ ập
      m.play("gio", 0, 0.7, { r: 1.25 }).play("chuong", 0, 0.8, { r: name === "Tinh Hà" ? 1.35 : 0.95 }).hit(name === "Tinh Hà" ? "chuong" : "no", 0.16, 0.6, { r: 1.25 }).play("loc", 0.05, 0.5, { r: 1.35, len: 1.1 }); break; }
    case "quyen": if (F?.f === "lan") { m.hit("dat", 0.4, 1).hit("trong", 0.25, 0.8); break; } { const h = near ? 0.09 : 0.23; m.play("gio", 0, 0.35, { r: 1.7, len: 0.4 }).hit("trong", h, 1.15); if (big || s > 1.8) m.hit("trong", h + 0.09, 0.6, { r: 0.8 }).hit("dat", h + 0.05, 0.4); break; }
    case "quy": m.play("hon", 0, 0.8, { r: 0.85, from: 0.4 }).play("thi", 0.05, 0.6, { r: 0.9, pan: -0.4 }).hit("hon", 0.5, 0.7, { r: 1.15, pan: 0.3 }).hit("trong", 0.47, big ? 0.7 : 0.4); break;
    case "rong": case "ran": { const bug = is("ret"); m.play(bug ? "xich" : "rong", 0, bug ? 0.7 : 1, { r: bug ? 1.6 : k.motif === "ran" ? 1.35 : 0.95 }).play("gio", Math.max(0, h - 0.7), 0.5, { r: 0.9, up: 0.4, len: 1 }); if (h > 1.1) m.play(bug ? "xich" : "rong", h - 0.5, 0.5, { r: bug ? 1.8 : 1.25, len: 0.8 }); if (n > 1) m.play("rong", 0.15, 0.75, { r: 1.12, pan: 0.45 }); if (is("lua")) m.play("lua", 0.05, 0.7, { r: 0.95 }).hit("lua", h + 0.05, 1, { from: 0.5, r: 0.85 }).hit("no", h, 0.55); else if (is("nuoc")) m.hit("nuoc1", h, 1).hit("nuoc2", h, 0.7); else m.hit("trong", h, 0.8); if (is("set")) strikes(h, 2, 0.14); if (is("bien")) m.play("lua", h + 0.3, 0.9, { r: 0.75 }); break; }
    case "chim": for (let i = 0, t = 0; t < h - 0.15 && i < 5; i++, t += 0.29) m.play("gio", t, 0.75 - i * 0.06, { r: 1.3 + (i % 2) * 0.15, len: 0.45 }); m.play("gam", 0.05, 0.45, { r: 2.4 }).hit("cam", h, 0.8).hit(is("sang") ? "chuong" : "trong", h, 0.7); if (is("set")) strikes(h + 0.02, 4, 0.12); break;
    case "hoacau": { const h = near ? 0.09 : 0.23, fire = hot || F?.c2 === "#c43206"; m.play(fire ? "lua" : "gio", 0, 0.6, { r: 1.35, len: 0.7 }); if (fire) m.hit("no", h, 0.75, { r: 1.15 }).hit("lua", h + 0.06, 1, { from: 0.6 }); else m.hit(k.path === "huyet" ? "nuoc2" : "no", h, 0.7, { r: k.path === "huyet" ? 0.75 : 1.25 }).hit("trong", h, 0.7); break; }
    case "bienlua": { const h = near ? 0.05 : 0.3; m.hit("lua", h, 1, { r: 0.95 }).play("lua", h + 0.2, 0.7, { r: 0.75, pan: 0.3 }); if (F?.f === "no") m.hit("no", h, 0.8, { r: 1.1 }); if (big) m.hit("no", h, 0.6); if (k.path === "hon") m.play("hon", 0, 0.5); break; }
    case "datroi": m.hit("dat", near ? 0.2 : 0.3, 1.2).play("dat", 0.35, 0.6, { r: 0.8, pan: 0.35 }).hit("trong", 0.17, 0.7); if (big) m.hit("no", 0.2, 0.6, { r: 0.8 }); break;
    case "songam": if (F?.f === "no") { m.hit("no", 0.06, 0.6, { r: 1.2 }).hit("trong", 0.06, 1).play("gio", 0, 0.5, { r: 1.6 }); break; } if (/Cầm|Tiêu|Thần Thanh|Bi Ca/.test(name)) m.play("chuong", 0, 0.9).play("chuong", 0.14, 0.7, { r: 1.25, pan: 0.3 }).play("hon", 0.05, 0.5, { r: 1.2 }); else if (/Hồn|Anh|Khấp|Hào Đoạt/.test(name)) m.play("hon", 0, 1).play("thi", 0, 0.6); else m.play(/Lang/.test(name) ? "gam" : "gu", 0, 1, { r: /Lang/.test(name) ? 1.25 : 1.05, from: /Lang/.test(name) ? 0 : 0.3 }).play("gam", 0.03, 0.8, { r: 0.85 }); m.hit("trong", 0.16, 0.5).play("gio", 0.05, 0.4, { r: 1.2 }); break;
    case "haccau": { const life = big ? 1.7 : 1.2; m.play("loc", 0, 0.9, { r: 0.75, up: life * 0.8 }).play("hon", 0, 0.4, { r: 0.6 }).hit("no", life * 0.94, 1, { r: 0.8 }).hit("trong", life * 0.94, 1); break; }
    case "xich": m.play("xich", 0, 1, { r: 1.15, from: 0.9, len: 0.9 }).hit("khoa", near ? 0.19 : 0.28, 1).hit("trong", near ? 0.19 : 0.28, 0.5).play("xich", 0.55, 0.5, { r: 0.95, len: 0.8, pan: 0.3 }); if (k.path === "hon") m.play("hon", 0, 0.5); if (ice) m.hit("bangvo", 0.28, 0.6); break;
    case "thu": {
      if (is("nguoi")) { m.play("gio", 0, 0.7, { r: 1.1 }); for (let i = 0; i < 5; i++) m.hit(i % 2 ? "trong" : "cam", 0.58 + i * 0.2, 0.7 + i * 0.07, { pan: i % 2 ? 0.4 : -0.4, r: 1 + (i % 3) * 0.1 }); m.hit("no", 1.38, 0.6); break; } // từng tốp bóng ập tới
      const herd = [F?.beast ?? "gau"].flat(), pack = herd.slice(0, 4), lead = herd[0], gap = cue?.gap ?? 0.07; pack.forEach((b, i) => m.play(CRY[b][0], i * 0.12, (pack.length > 1 ? 0.6 : 0.9) * (i ? 0.85 : 1), { r: CRY[b][1], pan: pack.length > 1 ? i * 0.4 - 0.6 : 0, from: CRY[b][0] === "gu" ? 0.4 : 0 }));
      for (let i = 0, t = 0.24; t < h - 0.42 && i < 6; i++, t += i % 2 ? 0.1 : 0.2) m.hit("trong", t, 0.24 + 0.04 * i, { r: 1.75 + (i % 2) * 0.2, low: 700, pan: i % 2 ? 0.2 : -0.2 }); // vó chân dồn dập
      m.play("gio", h - 0.35, 0.4, { r: 1.3, len: 0.5 }); pack.forEach((_, i) => m.hit("trong", h + i * gap * (herd.length / pack.length), i ? 0.85 : 1.15, { r: 1 - i * 0.05, pan: i ? (i % 2 ? 0.3 : -0.3) : 0 }));
      if (["coc", "rua", "voi"].includes(lead)) m.hit("dat", h + 0.02, 1.1, { r: 0.85 }).hit("no", h, 0.5, { r: 0.8 }); else if (["soi", "bao", "ho"].includes(lead)) m.hit("gam", h - 0.1, 0.7, { r: 1.25 }).hit("cam", h, 0.6, { r: 0.8 }); else m.hit("dat", h + 0.03, 0.7, { r: lead === "gau" || lead === "khi" ? 0.95 : 1.25 });
      if (is("no")) m.hit("no", h + 0.03, 1); if (is("lua")) m.hit("lua", h + 0.05, 0.8); if (is("sat")) m.hit("khoa", h, 0.5, { r: 0.8 }); break; }
    case "bay": {
      const a = cue?.act ?? "", many = cue?.n ?? n, gap = cue?.gap ?? 0.08, shown = Math.min(many, 4), each = (f: (t: number, i: number, pan: number) => void) => { for (let i = 0; i < shown; i++) f(h + i * gap * (many / shown), i, shown > 1 ? (i % 2 ? 0.35 : -0.35) : 0); };
      switch (a) {
        case "tieu": each((t, i, pan) => m.play("gio", t - h, 0.4, { r: 2.2 + i * 0.12, len: 0.24, pan }).hit("cam", t, 0.8, { r: 1.5 + (i % 3) * 0.14, pan }).hit("khoa", t + 0.02, 0.2, { r: 2.2, len: 0.18 })); break; // vút, phập, ánh thép ngân
        case "khoan": m.play("loc", 0, 0.6, { r: 1.6, len: 1.2 }).play("nuoc2", 0, 0.6, { r: 1.25 }).hit("cam", h, 0.8, { r: 0.9 }); for (let i = 0; i < 3; i++) m.hit("nuoc1", h + 0.17 + i * 0.18, 0.6 + i * 0.12, { r: 1.2 - i * 0.1 }); break;
        case "hong": m.play("gio", 0, 0.8, { r: 1.25, up: 0.3 }).play("chuong", 0, 0.6, { r: 1.3 }).hit("no", h, 1).hit("trong", h, 0.8); break;
        case "nhin": m.play("chuong", 0, 0.5, { r: 1.7, len: 0.5 }).hit("chem", h, 0.7, { r: 1.7, len: 0.4 }).hit("hon", h, 0.45, { r: 1.2 }); break;
        case "chong": m.play("rut", 0, 0.6, { r: 0.85 }).hit("chem", h, 1, { r: 0.75 }).hit("cam", h + 0.02, 0.8, { r: 0.75 }).hit("trong", h, 0.7); break;
        case "giap": for (let i = 0; i < 3; i++) m.hit("khoa", 0.05 + i * 0.09, 0.5, { r: 1.2 + i * 0.15 }); m.hit("cung", h - 0.18, 0.6).hit("cam", h, 0.9).hit("set", h + 0.02, 0.7).hit("sam", h + 0.12, 0.5); break;
        case "chon": m.hit("dat", 0.12, 0.5, { r: 1.4 }); for (let i = 0; i < 4; i++) m.hit("no", h + i * 0.15, 0.95 - i * 0.12, { r: 1.1 + i * 0.08, pan: i % 2 ? 0.35 : -0.35 }); m.hit("set", h, 0.6); break;
        case "kiem": case "dao": case "cau": case "kich": each((t, i, pan) => m.hit("chem", t - 0.04, i ? 0.6 : 0.9, { r: (a === "cau" ? 0.85 : a === "kich" ? 0.7 : 1.2) + i * 0.08, pan }).hit("cam", t, 0.5, { r: 1.1 + i * 0.06, pan })); m.play("gio", 0, 0.3, { r: 1.6, len: 0.5 }); break;
        case "sang": m.play("chuong", 0, 0.5, { r: 1.1 }).play("gio", 0, 0.35, { r: 1.6, len: 0.5 }).hit("no", h, 0.9).hit("chuong", h, 0.6, { r: 1.4 }).hit("trong", h, 0.6); break;
        case "set": m.play("gio", 0, 0.35, { r: 1.8, len: 0.4 }); each((t, i, pan) => m.hit("set", t, i ? 0.7 : 1, { r: 1.1 + i * 0.1, pan })); m.hit("sam", h + (many - 1) * gap + 0.02, 0.7); break;
        case "lua": m.play("lua", 0, 0.5, { r: 1.4, len: 0.6 }); each((t, i, pan) => m.hit("no", t, i ? 0.55 : 0.75, { r: 1.2 + i * 0.1, pan })); m.hit("lua", h + 0.06, 0.9, { from: 0.6 }); break;
        case "dung-nham": if (k.path === "huyet") { m.play("gio", 0, 0.35, { r: 1.5, len: 0.4 }); each((t, i, pan) => m.hit("nuoc2", t, i ? 0.6 : 0.9, { r: 0.75 + i * 0.08, pan })); m.hit("trong", h, 0.6); } else m.play(is("sao") ? "chuong" : "lua", 0, 0.5, { r: 0.9, len: 0.9 }).hit("no", h, 1, { r: 0.85 }).hit("dat", h + 0.04, 0.8).hit("trong", h, 0.7); break;
        case "tuyet": m.play("gio", 0, 0.35, { r: 1.5, len: 0.5 }); each((t, i, pan) => m.hit("bangvun", t, i ? 0.55 : 0.8, { r: 1.2 + i * 0.1, len: 0.6, pan }).hit("trong", t, 0.4, { r: 1.5, pan })); break;
        default: each((t, i, pan) => m.hit("cung", t - h + 0.05, 0.5, { r: 1.2 + i * 0.05, len: 0.35, pan }).hit(ice ? "bangvo" : "cam", t, i ? 0.6 : 0.95, { r: (a.startsWith("cot") || a === "thuong" ? 0.85 : 1.15) + i * 0.07, pan })); m.play("tenrut", 0, 0.3, { r: 1.3, len: 0.4 }); if (ice) m.play("bangvun", h + 0.05, 0.35, { r: 1.2 });
      }
      if (big || s > 2) m.hit("trong", h + (many - 1) * gap, 0.6); break; }
    case "tay": {
      const end = h + (cue ? cue.n * cue.gap : 0), smash = (t: number, g = 1) => m.hit("trong", t, 1.25 * g, { r: 0.88 }).hit("no", t, 0.8 * g, { r: 0.82 }).hit("dat", t + 0.06, 0.8 * g, { r: 0.9 }).play("gio", t + 0.06, 0.5 * g, { r: 1.05, len: 0.7 }); // kình lực: trống trầm, tiếng nổ đục, đất vỡ, gió bạt
      switch (cue?.act) {
        case "chuong": m.play("chuong", 0, 0.55, { r: 0.9 }).play("gio", 0.1, 0.5, { r: 1.2, up: 0.2 }); smash(h, 0.85); break;
        case "nui": m.play("loc", 0, 0.7, { r: 0.8, up: 0.4 }).play("chuong", 0, 0.45, { r: 0.7 }); smash(h, 1.1); m.hit("sam", h + 0.15, 0.5, { r: 0.7 }); break;
        case "tay": for (let i = 0; i < 4; i++) m.hit(i % 2 ? "dat" : "trong", h + i * 0.26, 0.7 + i * 0.05, { r: 1.15 + (i % 2) * 0.2, len: i % 2 ? 0.5 : 0.3, pan: i % 2 ? 0.3 : -0.3 }); m.play("gio", end - 0.22, 0.5, { r: 1.3, len: 0.4 }); smash(end); break;
        case "chop": m.hit("chem", h, 0.8, { r: 0.8, pan: -0.25 }).hit("chem", h + 0.05, 0.6, { r: 0.92, pan: 0.25 }); if (is("lua")) m.play("lua", 0, 0.5, { r: 1.2, len: 0.8 }).hit("lua", h + 0.06, 0.9, { from: 0.55 }); else m.play("tenrut", h, 0.6, { r: 0.6 }); m.hit("trong", h + 0.33, 0.5).hit("trong", h + 0.64, 1).hit("no", h + 0.64, 0.4); break;
        case "vo": m.play("hon", 0, 0.7, { r: 0.8, up: 0.3 }).hit("gam", h - 0.05, 0.6, { r: 0.6 }).hit("dat", h + 0.03, 1).hit("trong", h + 0.64, 1).hit("no", h + 0.64, 0.6); break;
        case "trom": m.play("gio", h * 0.4, 0.45, { r: 1.8, len: 0.35 }).hit("cam", h, 0.5, { r: 1.7, len: 0.3 }).hit("chuong", h + 0.05, 0.5, { r: 1.8, len: 0.6 }).play("gio", h + 0.16, 0.35, { r: 1.5, len: 0.4 }); break;
        case "nuot": m.play("gam", 0, 0.6, { r: 0.8 }).hit("cam", h, 0.9, { r: 0.7 }).hit("trong", h, 0.7).hit("cam", h + 0.42, 1, { r: 0.62 }).hit("trong", h + 0.42, 1); break;
        case "lan": m.play("dat", 0.05, 0.6, { r: 1.2, low: 900, up: 0.3 }).hit("dat", h, 1.1).hit("trong", h, 0.9); if (is("dao")) for (let i = 0; i < 4; i++) m.hit("chem", h + 0.09 + i * 0.09, 0.55, { r: 1.1 + i * 0.07, pan: i % 2 ? 0.35 : -0.35 }); break;
        default: for (let i = 0; i < (cue?.n ?? 1); i++) { const t = h + i * (cue?.gap ?? 0), last = i === (cue?.n ?? 1) - 1; m.play("gio", t - 0.15, 0.55, { r: 1.5, len: 0.28 }); if (last) smash(t); else m.hit("trong", t, 0.85, { r: 1.12 }); if (k.path === "kim" || k.path === "binh") m.hit("khoa", t, 0.5, { r: 1.25 }); }
      } break; }
    case "troi": switch (cue?.act) {
      case "moc": case "chan": case "co": m.play("tenrut", 0, 0.7, { r: 0.55, pan: -0.3 }).play("tenrut", 0.14, 0.7, { r: 0.65, pan: 0.3 }).hit("dat", h - 0.18, 0.5, { r: 1.3 }).hit("trong", h, 0.6, { r: 1.2 }).play("tenrut", h + 0.1, 0.6, { r: 0.5 }).hit("trong", h + 0.35, 0.7); if (k.path === "hon") m.play("hon", 0, 0.5); break; // dây trườn sột soạt rồi siết
      case "suon": case "cau": m.hit("dat", h - 0.2, 0.6, { r: 1.1 }).hit("cam", h, 0.9, { r: 0.75 }).hit("khoa", h + 0.05, 0.8, { r: 0.85 }).hit("trong", h, 0.7); break;
      case "rao": m.play("chuong", 0, 0.6, { r: 1.1 }).hit("khoa", h, 0.6, { r: 1.5 }).hit("chuong", h + 0.1, 0.5, { r: 1.6 }); break;
      case "gai": m.hit("dat", h - 0.16, 0.8, { r: 1.2 }).hit(ice ? "bangvo" : "cam", h, 0.95, { r: 0.8 }).hit("trong", h, 0.6); if (ice) m.play("bangran", 0, 0.6, { r: 1.2, len: 0.5 }); break;
      case "luoi": m.play("ren", 0, 0.7, { up: 0.2 }).hit("set", h, 1).hit("sam", h + 0.12, 0.5).play("ren", h + 0.2, 0.6, { r: 1.2 }); break;
      case "bang": m.play("bangran", 0, 0.7, { r: 1.1 }).hit("bangvo", 0.26, 0.8).play("bangran", 0.46, 0.6, { r: 1.3 }).hit("bangvo", h, 1, { r: 0.85 }).play("bangvun", h, 1, { r: 1.1 }).hit("no", h, 0.8).hit("trong", h, 0.6); break;
      default: m.play("xich", 0, 1, { r: 1.15, from: 0.9, len: 0.9 }).hit("khoa", h, 1).hit("trong", h, 0.5).play("xich", h + 0.25, 0.5, { r: 0.95, len: 0.8, pan: 0.3 }); if (cue?.act === "hu") m.play("gam", 0, 0.6, { r: 0.7 }); if (k.path === "hon") m.play("hon", 0, 0.5); if (k.path === "quang") m.play("chuong", 0, 0.5, { r: 1.3 });
    } break;
    case "dan": switch (cue?.act) {
      case "doi": m.play("gam", 0, 0.45, { r: 2.2 }).play("gio", 0, 0.6, { r: 1.7 }).play("gio", 0.3, 0.5, { r: 1.9 }); for (let i = 0; i < 4; i++) m.hit("chem", h + i * 0.2, 0.6, { r: 1.45 + (i % 2) * 0.15, pan: i % 2 ? 0.4 : -0.4 }); break;
      case "chuot": m.play("gam", 0.05, 0.4, { r: 2.6, pan: -0.4 }).play("gam", 0.22, 0.4, { r: 2.9, pan: 0.4 }).play("dat", 0.1, 0.35, { r: 1.8, low: 900 }).hit("cam", h, 0.6, { r: 1.4 }).play("sui", h + 0.26, 0.9, { r: 0.75 }).hit("no", h + 0.3, 0.5, { r: 1.3 }); break;
      default: m.play("ren", 0, 0.55, { r: cue?.act === "kien" ? 2.2 : 1.7, low: 2200, len: 1.4 }); for (let i = 0; i < 4; i++) m.hit("cam", h + i * 0.24, 0.55, { r: 1.7 + (i % 3) * 0.12, len: 0.2, pan: i % 2 ? 0.4 : -0.4 }); m.hit("trong", h + 0.76, 0.6);
    } break;
    case "khi": switch (cue?.act) {
      case "loc": m.play("loc", 0, 1, { r: ice ? 1.15 : 1, up: 0.3 }).play("gio", 0.05, 0.7, { r: 0.85 }).hit("trong", h, 0.5, { r: 1.15 }); if (ice) m.play("bangvun", h, 0.6, { r: 1.25, pan: -0.4 }).play("bangran", h + 0.4, 0.6, { r: 1.1, pan: 0.4 }).hit("bangvo", 1.65, 1); if (big) heavy(1.65, 0.8); else m.hit("trong", 1.65, 0.6); break;
      case "chong": m.play("loc", 0, 0.8, { r: 1.3, up: 0.3 }).play("gio", 0.2, 0.6, { r: 1.5 }).hit("trong", 0.34, 0.6).hit("dat", h, 1.2).hit("no", h, 0.7).hit("trong", h, 1); break;
      case "tuong": case "hop": m.play("gio", 0, 0.8, { r: 0.8, up: 0.5 }).play("loc", 0, 0.5, { r: 0.7, up: 0.5 }).hit("trong", h, 1).hit("trong", h + 0.32, 0.8, { r: 0.9 }).hit("no", h + 0.64, 0.6); if (cue.act === "hop") m.hit("khoa", h, 0.7, { r: 0.8 }).play("bangran", h, 0.4, { r: 1.3 }); break;
      case "mieng": m.play("loc", 0, 1, { r: 0.7, up: 0.5 }).play("gam", 0.2, 0.4, { r: 0.6 }).hit("trong", h, 0.6).hit("trong", h + 0.86, 1.1).hit("no", h + 0.86, 0.6); break;
      case "lun": if (is("dat")) m.play("dat", 0.05, 0.8, { r: 0.8, low: 1200 }).play("sui", 0.1, 0.5, { r: 0.7, low: 1500 }); else m.play("chuong", 0, 0.45, { r: 0.7 }).play("loc", 0, 0.6, { r: 0.7 }); m.hit("trong", h, 0.6).hit("trong", h + 0.38, 0.6, { r: 0.9 }); break;
      case "cau": m.play("loc", 0, 0.9, { r: 0.75, up: 0.6 }).play("hon", 0, 0.4, { r: 0.6 }).hit("no", h, 1, { r: 0.8 }).hit("trong", h, 1).hit("dat", h + 0.05, 0.7).hit("no", 1.74, 0.8, { r: 0.7 }); break;
      case "khoi": case "trang": case "may": case "mat": m.play("gio", 0, 0.7, { r: 0.75, low: 2400, up: 0.15 }).play("loc", 0.05, 0.5, { r: 0.8, low: 1600, len: 1.8 }).hit("trong", h, 0.45, { r: 1.35, low: 900 }); if (k.path === "doc" || cue.act === "trang" || /Độc|Khí/.test(name)) m.play("sui", 0.1, 0.8, { r: 0.75 }).play("sui2", h, 0.45, { r: 0.8, pan: -0.3 }); if (cue.act === "trang") m.hit("chem", 0.12, 0.5, { r: 1.3 }); if (cue.act === "mat") m.hit("dat", h, 0.4, { r: 1.7, low: 1400 }); if (ice) m.play("bangran", h, 0.4, { r: 1.4 }); break; // khói xì xì tuôn ra
      case "no": m.play("gio", 0, 0.5, { r: 1.6, up: 0.15 }).hit("no", h, 0.9, { r: 1.1 }).hit("trong", h, 1).hit("trong", h + 0.18, 0.8, { r: 0.9 }); break;
      default: if (cue?.act === "gam") { const [c, r] = CRY[[F?.beast ?? "ho"].flat()[0]]; m.play(c, 0, 1, { r, from: c === "gu" ? 0.3 : 0 }).play("gam", 0.05, 0.7, { r: 0.85 }); } else if (/Cầm|Tiêu|Thần Thanh|Bi Ca/.test(name)) m.play("chuong", 0, 0.9).play("chuong", 0.16, 0.7, { r: 1.25, pan: 0.3 }).play("chuong", 0.34, 0.6, { r: 1.5, pan: -0.3 }).play("hon", 0.05, 0.4, { r: 1.2 }); else if (/Hồn|Anh|Khấp|Hào Đoạt/.test(name)) m.play("hon", 0, 1).play("thi", 0, 0.6); else m.play("gu", 0, 1, { r: 1.05, from: 0.3 }).play("gam", 0.03, 0.8, { r: 0.85 }); m.hit("trong", h, 0.6).hit("trong", h + 0.26, 0.45, { r: 1.1 }).hit("trong", h + 0.52, 0.7, { r: 0.9 });
    } break;
    default:
      m.play("gio", 0, 0.3, { r: 1.8, len: 0.35 }).hit("trong", near ? 0.08 : 0.24, 0.9);
  }
  const ls = thin(m.out), sum = Math.sqrt(ls.reduce((a, l) => a + l.g * l.g, 0)), even = Math.max(0.6, Math.min(1.5, (big ? FULL.big : FULL.gu) / sum)); return ls.map((l) => ({ ...l, g: l.g * even })); // ghép nhiều hay ít lớp thì vẫn to như nhau, sát chiêu to hơn một chút
}

/** Tiếng tụ lực (hoặc vận lên mình), ngân tới khi ra đòn thì nhả */
export function chargeSound(k: SoundOf & { self?: boolean; heal?: boolean }): Layer[] {
  const m = new Mix(bare(k.name), k.big, 1.6); if (k.heal) return m.play("hoi", 0, 0.8).out; if (k.self) return m.play("ho", 0, 0.75).play("gio", 0, 0.25, { r: 0.8, low: 1200 }).out;
  const g = 0.45, up = 0.35; switch (k.motif) {
    case "chem": case "nguyet": return m.play("rut", 0, 0.5, { r: 0.95 }).out; // rút đao khỏi vỏ
    case "vuot": return m.play("gu", 0, g, { r: 1.2, up }).out;
    case "setgiang": case "loithuong": case "songvan": return m.play("ren", 0, g, { up, from: 0.6 }).out;
    case "bangtien": case "cotthuong": return m.play("tenrut", 0.05, 0.6, { r: 0.8 }).play("gio", 0, 0.25, { up }).out;
    case "bangmoc": case "baotuyet": return m.play("bangvun", 0, g, { r: 0.8 }).play("gio", 0, 0.25, { r: 1.3, up }).out;
    case "song": return m.play("sui", 0, g, { r: 0.9, up: 0.2 }).out;
    case "anhsang": return m.play("chuong", 0, g, { r: 0.85 }).play("gio", 0, 0.25, { up }).out;
    case "docvu": return m.play("sui2", 0, g, { r: 0.9, up }).out;
    case "rong": case "ran": case "hoacau": case "bienlua": return m.play("lua", 0.0, g, { r: 0.75, up, from: 1 }).out;
    case "quy": return m.play("thi", 0, 0.5, { up: 0.15 }).out;
    case "muasao": return m.play("chuong", 0, 0.4, { r: 1.2 }).out;
    case "datroi": return m.play("dat", 0, g, { r: 0.7, up, low: 700 }).out;
    case "xich": return m.play("xich", 0, g, { r: 0.9 }).out;
    case "bay": { const a = k.cue?.act ?? ""; if (["kiem", "dao", "cau", "kich", "chong"].includes(a)) return m.play("rut", 0, 0.5, { r: 0.95 }).out; if (a === "tieu") return m.play("rut", 0.05, 0.35, { r: 1.7 }).play("khoa", 0.4, 0.25, { r: 2, len: 0.2 }).out; if (a === "set" || a === "chon") return m.play("ren", 0, g, { up, from: 0.6 }).out; if (a === "lua" || a === "dung-nham") return m.play("lua", 0, g, { r: 0.8, up, from: 1 }).out; if (a === "sang" || a === "hong" || a === "nhin") return m.play("chuong", 0, g, { r: 0.85 }).play("gio", 0, 0.25, { up }).out; if (a === "khoan" || a === "tuyet") return m.play(a === "khoan" ? "sui" : "bangvun", 0, g, { r: 0.9, up: 0.2 }).out; return m.play("tenrut", 0.05, 0.6, { r: 0.8 }).play("gio", 0, 0.25, { up }).out; }
    case "tay": if (k.cue?.act === "chop" && k.form?.v?.includes("lua")) return m.play("lua", 0, g, { r: 0.75, up, from: 1 }).out; if (k.cue?.act === "nuot" || k.cue?.act === "vo") return m.play("gu", 0, g, { r: 0.8, up }).out; if (k.cue?.act === "chuong" || k.cue?.act === "nui") return m.play("chuong", 0, 0.4, { r: 0.7 }).play("gio", 0, 0.35, { r: 0.8, up: 0.6 }).out; return m.play("gio", 0, 0.4, { r: 0.75, up: 0.6 }).play("dat", 0.15, 0.3, { r: 0.7, low: 600, up: 0.4 }).out; // gồng: gió dồn, đất rung khẽ
    case "troi": if (k.cue?.act === "bang") return m.play("bangvun", 0, g, { r: 0.8 }).play("gio", 0, 0.25, { r: 1.3, up }).out; if (k.cue?.act === "luoi") return m.play("ren", 0, g, { up, from: 0.6 }).out; if (["moc", "chan", "co"].includes(k.cue?.act ?? "")) return m.play("tenrut", 0, 0.5, { r: 0.6 }).play("dat", 0, 0.25, { r: 0.8, low: 700, up }).out; return m.play("xich", 0, g, { r: 0.9 }).out;
    case "dan": if (k.cue?.act === "doi" || k.cue?.act === "chuot") return m.play("gam", 0, 0.3, { r: 2.3 }).play("gio", 0, 0.25, { up }).out; return m.play("ren", 0, 0.35, { r: 1.8, low: 1800, up }).out;
    case "khi": { const a = k.cue?.act; if (a === "gam") { const [c, r] = CRY[[k.form?.beast ?? "ho"].flat()[0]]; return m.play(c, 0, g, { r: r * 0.8, up: 0.3, low: 1400 }).out; } if (a === "khoi" || a === "trang") return m.play("sui2", 0, g, { r: 0.9, up }).out; if (a === "loc" || a === "chong" || a === "cau" || a === "mieng") return m.play("loc", 0, g, { r: 1.1, up: 0.6 }).out; if (a === "am") return m.play("chuong", 0, 0.35, { r: 0.8 }).out; return m.play("gio", 0, g, { r: 0.8, up }).out; }
    default: if (k.form?.f === "thu" && k.form.beast && !k.form.v?.includes("nguoi")) { const [c, r] = CRY[[k.form.beast].flat()[0]]; return m.play(c, 0, g, { r: r * 0.85, up: 0.25, low: 1600 }).out; } return m.play("gio", 0, g, { r: 0.8, up }).out;
  }
}

export type SfxKind = "gu" | "shield" | "impact" | "move" | "heal" | "victory" | "defeat";
const L = (c: Clip, at: number, g: number, o: Opt = {}): Layer => ({ c, at, g, r: 1, ...o });
/** Tiếng chung: đòn tay, đỡ đòn, thú vồ trúng, hồi phục, thắng, thua */
export const COMMON: Record<SfxKind, Layer[]> = {
  gu: [L("gio", 0, 0.3, { r: 1.8, len: 0.35 }), L("trong", 0.08, 0.7, { r: 1.25 })], move: [L("gio", 0, 0.4, { r: 1.3 }), L("trong", 0.05, 0.8)],
  shield: [L("ho", 0, 0.6), L("khoa", 0, 0.35, { r: 0.8 })], impact: [L("gam", 0, 0.75, { r: 1.05 }), L("trong", 0.02, 0.8, { r: 1.1 })], heal: [L("hoi", 0, 0.8)],
  victory: [L("trong", 0, 1, { r: 0.9 }), L("chuong", 0.05, 0.9, { r: 0.75 }), L("hoi", 0.15, 0.7)], defeat: [L("trong", 0, 0.9, { r: 0.7 }), L("loc", 0, 0.6, { r: 0.7, len: 3 }), L("hon", 0.3, 0.35, { r: 0.7 })],
};
