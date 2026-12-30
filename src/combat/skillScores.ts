/**
 * Bản phối tiếng của trận: mỗi chiêu ghép từ vài bản thu thật (assets/audio/sfx, nguồn ở CREDITS.md), điểm nhấn rơi đúng lúc hình trúng đích (nhịp ở các file art/skill*, BoardStage).
 * Tiếng nào cho chiêu nào: người chơi chọn 2026-12-30 (docs/collab/QUYET-DINH.md). Hàm thuần; cách ghép, cao độ, độ to TỰ CHẾ, ý theo chỗ truyện tả (ghi chương).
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

const FULL = { gu: 1.55, big: 2 }; // độ to chung của một chiêu
const hash = (s: string) => { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) % 99991; return h; };
const bare = (name: string) => name.replace(/ Cổ$/, "");
/** Tiếng thú theo loài: bản thu nào, tốc độ phát. Báo dùng tiếng hổ, rùa dùng tiếng gỗ rên vì không có bản thu riêng */
const CRY: Record<Beast, [Clip, number]> = { gau: ["gau", 1], ho: ["hogam", 0.95], bao: ["hogam", 1.2], heo: ["heo", 0.9], trau: ["trau", 1], sau: ["casau", 1.1], soi: ["soi", 1.05], coc: ["coc", 0.75], khi: ["khi", 0.9], doi: ["doi", 1], ngua: ["ngua", 1], voi: ["voi", 1], rua: ["go", 0.7], ran: ["ran", 1], nguoi: ["gust", 1] };
/** Thú hoang vồ thì kêu gì (mã loài ở combat/battle.ts), tốc độ phát, tiếng kèm theo: điện, cánh, đá, gai. Thỏ không kêu, chỉ sột soạt; bọ cạp, cua là tiếng vỏ cứng */
export const FOE: Record<string, [Clip, number, Clip?]> = {
  "da-lang": ["cho", 0.95], "cho-hoang": ["cho", 1.15], "ac-khuyen": ["cho", 1], "soi-gio": ["cho", 0.85, "gust"], "soi-rau-doc": ["cho", 0.85, "xi"], "ung-minh": ["cho", 0.75], "ba-hoang": ["cho", 0.68],
  "dien-lang": ["cho", 0.95, "dien"], "dung-dien-lang": ["cho", 0.88, "dien"], "cuong-dien-lang": ["cho", 0.8, "dien"], "loi-quan-lang": ["cho", 0.72, "giat"],
  "heo-rung": ["heo", 1], "da-tru-vuong": ["heo", 0.75], "gau-nui": ["gau", 1], "phi-hung": ["gau", 0.85, "canh"], "da-nguu": ["trau", 1], "huou-nui": ["trau", 1.5], "tho-ma": ["ngua", 0.95], "ca-sau": ["casau", 1.15], "anh-bao": ["hogam", 1.2],
  "coc-dam": ["coc", 0.9], "ran-rung": ["ran", 1.1], "loi-man": ["ran", 0.8, "dien"], "thach-hau": ["khi", 0.95, "danut"], "doi-hang": ["doi", 1, "canh"], "dia-thu": ["doi", 0.65], "chim-ung": ["ung", 1, "canh"], "qua-anh": ["qua", 0.95, "canh"],
  "hong-cham-hat": ["xuong", 0.8, "camgo"], "cua-dam": ["xuong", 0.65, "khien"], "tho-nui": ["la", 1.3],
};
/** Tiếng của từng lưu phái, cho chiêu không có cảnh vẽ riêng */
const OF: Partial<Record<PathId, Clip>> = { luc: "dam", phong: "gust", thuy: "tung", viem: "luabung", bang: "bangvo", kim: "khien", tho: "danut", moc: "gogay", nguyet: "leng", tri: "chuong", hon: "hu", quang: "leng", am: "chuong", van: "gust", tru: "thoigian", huyet: "nhot", cot: "xuong", tinh: "leng", loi: "giat", khi: "khino", kiem: "chemgio", doc: "xi", binh: "kimloai", dao: "chemgio", anh: "hu", luyen: "gong" };
/** Tiếng lúc vận thứ gì lên mình, theo lưu phái */
const ON: Partial<Record<PathId, Clip>> = { luc: "tim", phong: "gust", thuy: "xiet", viem: "luachay", bang: "bangnut", kim: "giap", binh: "giap", tho: "daroi", moc: "go", hon: "thitham", van: "gust", tru: "thoigian", huyet: "tim", cot: "xuong", tinh: "leng", loi: "dien", khi: "khino", doc: "soibun", anh: "hu" };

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

/** Phim Vạn Ngã (art/vanNgaFilm): gió lên, ba hồi trống theo ba lần gọi bóng, một tiếng nổ lúc hạ lệnh, rồi đất rung theo bước đại quân */
export const FILM_SOUND: Layer[] = new Mix("Vạn Ngã", true, 2.3).play("loc", 0, 0.45, { r: 0.9, up: 0.5 }).hit("trong", 0.6, 0.8).hit("trong", 1.2, 0.9).hit("trong", 2.1, 1).play("loc", 2.4, 0.4, { r: 1, up: 0.8 }).hit("trong", 4.06, 1.1).hit("nolon", 4.1, 0.9, { r: 0.9 }).play("datrung", 4.5, 0.7, { up: 0.6 }).hit("trong", 5.6, 0.7).play("gust", 6, 0.7, { r: 0.9 }).play("datrung", 6.2, 0.8, { r: 1.1 }).hit("trong", 6.6, 0.9).out;

const side = (i: number, much = 0.35) => (i % 2 ? much : -much);
/** Tiếng ra đòn */
export function strikeSound(k: SoundOf): Layer[] {
  const F = k.form, name = bare(k.name), v = (F?.v ?? "").split(" "), is = (w: string) => v.includes(w), n = Math.max(1, F?.n ?? 1), s = F?.s ?? 1.6, { big, near } = k, cue = k.cue, act = cue?.act ?? "", m = new Mix(name, big, s, cue ? k.rate : 1), h = cue ? cue.land - (near ? CLOSE[k.motif ?? ""] ?? 0 : 0) : near ? 0.1 : 0.24, ice = F?.c === "#c9f1ff" || is("bang") || k.path === "bang";
  const heavy = (t: number, g = 1) => { m.hit("nen", t, 0.9 * g, { r: 0.85 }); if (big) m.hit("nolon", t, 0.6 * g); };
  const strikes = (t0: number, many: number, gap: number) => { const shown = Math.min(many, 4); for (let i = 0; i < shown; i++) m.hit("set", t0 + i * gap * (many / shown), i ? 0.6 : 1, { r: 1 + i * 0.09, pan: i ? side(i, 0.5) : 0, ...(i < shown - 1 ? { len: 0.9 } : {}) }); m.hit("giat", t0 + 0.01, 0.65, { r: 1.2, len: 0.7 }).play("sam", t0 + many * gap, big ? 0.7 : 0.45, { up: 0.2 }); };
  switch (k.motif) {
    case "nguyet": { const h = near ? 0.13 : 0.2, end = h + (n - 1) * 0.095, wind = k.path === "phong" || name.startsWith("Đao Phong"); for (let i = 0; i < n; i++) m.hit("chemgio", h + i * 0.095, i === n - 1 ? 0.95 : 0.7, { r: (wind ? 0.85 : 1) + i * 0.08, pan: n > 1 ? side(i) : 0 }); m.play("gust", 0, wind ? 0.75 : 0.3, { r: wind ? 1.15 : 1.5, len: wind ? 1.2 : 0.6 }).hit("catthit", end + 0.02, 0.5); if (ice) m.hit("bangvo", end + 0.02, 0.6).play("bangnut", end + 0.1, 0.3, { r: 1.2 }); else if (is("mau")) m.hit("nhot", end + 0.03, 0.5); else if (!wind) m.hit("leng", end, 0.25, { r: 1.2, len: 0.8 }); if (big || s > 2) m.hit("nen", end, 0.5); break; }
    case "chem": {
      if (F?.f === "tien") { const many = Math.min(n, 9); for (let i = 0; i < many; i += many > 5 ? 2 : 1) m.hit("chemgio", 0.17 + i * 0.048, 0.6, { r: 1.25 + (i % 3) * 0.12, pan: side(i, 0.4) }); m.hit("camgo", 0.17 + many * 0.048, 0.6); break; }
      if (name === "Đan Đao") { m.hit("chemgio", 0.175, 0.95, { r: 1.1 }).hit("nen", 0.33, 1, { r: 0.75 }).hit("catthit", 0.335, 0.7).hit("kimloai", 0.34, 0.4, { r: 0.8 }); break; } // ch. 519: một ánh đao, im một nhịp rồi cảnh mới tách
      if (name === "Đao Mang") { m.hit("vungnang", 0.11, 0.8, { r: 0.8 }); for (let i = 0; i < 5; i++) m.hit("chemgio", 0.11 + i * 0.08, 0.5 + i * 0.06, { r: 0.95 - i * 0.04, pan: i * 0.2 - 0.4 }); m.hit("nen", 0.43, 0.7).hit("catthit", 0.43, 0.6); break; } // ch. 300: đao khí trút như thác
      const storm = name === "Tốc Chiến Phong", twin = name === "Đao Quang" || name === "Băng Phong", many = storm ? 9 : name === "Thủ Đao" ? 3 : name === "Liên Trảm" ? 4 : n, gap = storm ? 0.062 : 0.125, blade: Clip = /Mã Đao|Liệt Đao/.test(name) ? "vungnang" : "chemgio";
      if (twin) m.hit(blade, 0.07, 0.9, { pan: -0.4 }).hit(blade, 0.13, 0.9, { r: 1.13, pan: 0.4 }); else for (let i = 0; i < many; i += storm && i < 8 ? 2 : 1) m.hit(blade, 0.09 + i * gap, i === many - 1 ? 1 : 0.65, { r: 1.1 - 0.2 * (i / many) + (i % 2) * 0.07, pan: many > 1 ? side(i, 0.4) : 0 });
      const end = twin ? 0.13 : 0.09 + (many - 1) * gap; m.play("gust", 0, storm ? 0.6 : 0.3, { r: 1.5, len: storm ? 1 : 0.5 }).hit("catthit", end + 0.02, 0.6); if (name.startsWith("Băng")) m.hit("bangvo", end + 0.04, 0.8).play("bangnut", end + 0.1, 0.4, { r: 1.2 }); if (k.path === "anh") m.play("hu", 0, 0.3, { r: 1.2, len: 0.9, low: 1500 }); if (k.path === "kim") m.hit("khien", end, 0.4); if (big || s >= 2) m.hit("nen", end, 0.6); break; }
    case "vuot": { const h = 0.11; if (/Trang/.test(name)) m.hit("khien", h, 0.8).hit("kimloai", h + 0.02, 0.5); else m.play(/Lang/.test(name) ? "cho" : "hogam", 0, 0.7, { len: 1 }); m.hit("chemgio", h, 0.7, { r: 0.85, pan: -0.25 }).hit("chemgio", h + 0.06, 0.6, { r: 0.95, pan: 0.25 }).hit("catthit", h + 0.04, 0.8); heavy(h, 0.5); break; }
    case "khidan": m.hit("khino", 0.06, 0.5, { r: 1.6, len: 0.4 }).hit("camgo", 0.105, 1, { r: 1.2 }).hit("dam", 0.11, 0.7, { r: 1.3 }).play("vut", 0.03, 0.35, { r: 1.9, len: 0.3 }); for (let i = 0; i < 7; i++) m.hit("camgo", 0.325 + i * 0.076, 0.42, { r: 1.7 + (i % 3) * 0.15, len: 0.12, pan: side(i, 0.45) }); break; // ch. 1040: búng một viên, rồi vô số viên
    case "setgiang": strikes(0.07, big ? 7 : Math.min(3, n), 0.105); m.hit("nogan", 0.075, 0.7); break;
    case "songvan": m.play("gust", 0, 0.6, { r: 0.8, len: 1 }); strikes(0.45, big ? 5 : 3, 0.13); break;
    case "muasao": { const many = big ? 6 : 3, fall = k.path === "tinh" || /Trần$/.test(name); for (let i = 0; i < many; i++) m.hit("leng", 0.26 + i * (big ? 0.147 : 0.12), 0.5, { r: 1 + ((i * 3) % 5) * 0.14, len: 0.7, pan: side(i, 0.55) }); if (fall) m.play("vut", 0, 0.35, { r: 1.4, len: 0.9 }).hit("saoroi", big ? 1.03 : 0.5, 0.75, { r: 1.2, len: 1.6 }); else m.play("chuong", 0, 0.45, { r: 1.2 }).hit("vai", 0.5, 0.35, { r: 1.2 }); if (ice) m.hit("bangvo", 0.5, 0.6); if (big) m.hit("nolon", 1.03, 0.5); break; }
    case "song": {
      if (F?.f === "giam") { const t = near ? 0.06 : 0.21; m.hit("tung", t, 0.7, { r: 1.25, len: 0.9 }).play("bongnuoc", t, 1, { r: 0.85, len: 1.7 }).play("xiet", t, 0.35, { r: 0.8, low: 900, len: 1.5 }).hit("tung", 1.58, 1, { r: 1.1 }).play("nuocrut", 1.62, 0.5, { len: 1.2 }); break; } // ch. 288: nhốt trong cầu nước, cuối cùng vỡ
      m.play("giobuot", 0, 0.9, { r: 1.15, len: 2 }).play("khino", 0, 0.4, { r: 1.2, len: 1 }).hit("bangvo", 0.28, 0.6).play("bangnut", 0.3, 0.6); break; } // hơi băng
    case "mau": switch (act) { // cầu máu: nhịp theo art/skillBlood
      case "trai": m.play("nhot", 0, 0.45, { r: 1.25, len: 0.5 }).play("vut", 0, 0.3, { r: 1.35, len: 0.5 }).hit("nhot", h, 1, { r: 0.95 }).hit("dam", h, 0.5, { r: 1.2 }).hit("catthit", h + 0.33, 0.85, { r: 0.85 }).hit("tung", h + 0.33, 0.5, { r: 1.5, len: 0.6 }).play("xiet", h + 0.36, 0.35, { r: 1.2, len: 0.55, pan: -0.3 }).hit("nhot", h + 1.06, 0.75, { r: 1.2, pan: -0.4 }); break; // chộp, giật ra, bóp nát trong tay
      case "nghich": m.play("bongnuoc", 0, 0.5, { r: 0.9, len: 1 }).play("xiet", 0, 0.55, { r: 1.2, up: 0.6, len: h }).play("hut", 0.1, 0.3, { from: 0.6, r: 1.1, len: h - 0.2 }).hit("song", h, 1, { r: 1.1 }).hit("tung", h + 0.02, 0.9, { r: 0.95 }).hit("nen", h, 0.7).play("nuocrut", h + 0.55, 0.35, { len: 1 }); break; // chảy ngược lên, im một nhịp rồi đổ ập
      case "ngung": m.play("vut", 0, 0.3, { r: 1.4, len: 0.5 }).hit("nhot", h, 1, { r: 0.85 }).hit("tung", h, 0.4, { r: 1.4, len: 0.5 }).play("bangnut", h + 0.25, 0.65, { r: 0.8 }).hit("leng", h + 0.62, 0.25, { r: 0.8, len: 0.8 }).hit("bangvo", h + 1.18, 1, { r: 0.85 }).hit("danut", h + 1.18, 0.55, { r: 1.25 }); break; // khô rạn, rồi vỡ
      case "phe": m.play("soibun", 0, 0.6, { r: 0.9, len: 0.8 }).play("xiet", 0, 0.3, { r: 0.9, len: 0.6 }).play("ran", h - 0.45, 0.55, { r: 0.9, len: 0.7 }).hit("ngoam", h, 1).hit("catthit", h + 0.105, 0.6, { pan: -0.3 }).hit("ngoam", h + 0.21, 0.7, { r: 1.18, pan: 0.3 }).play("nhai", h + 0.36, 0.5, { r: 1.1, len: 0.7 }).hit("nuot", h + 0.7, 0.55); break; // bốn cái đầu cắn lần lượt, giằng xé rồi nuốt
      case "chien": m.play("tim", 0, 0.5, { r: 1.3, len: 0.6 }).hit("vai", h - 0.18, 0.5, { r: 1.1 }).hit("dam", h, 0.95).hit("dam", h + 0.17, 0.85, { r: 1.14, pan: -0.25 }).hit("dam", h + 0.34, 0.9, { r: 1.05, pan: 0.25 }).hit("nen", h + 0.62, 1, { r: 0.9 }).hit("dam", h + 0.62, 0.9, { r: 0.82 }).hit("tung", h + 0.62, 0.6, { r: 1.3, len: 0.6 }); break; // ba đấm nhanh, một cú bổ
      default: m.play("bongnuoc", 0, 0.4, { r: 1.1, len: 0.7 }).play("vut", 0, 0.35, { r: 1.1, len: 0.6 }).hit("nhot", h, 1, { r: 0.85 }).hit("tung", h, 0.7, { r: 1.15 }).hit("nen", h, 0.4).hit("nhot", h + 0.3, 0.5, { r: 1.15, pan: 0.3 }).play("soibun", h + 0.12, 0.55, { len: 1.3 }).play("tim", h + 0.1, 0.45, { r: 1.2, len: 1.2 }); } break; // bám dính, sôi lục bục trên người
    case "nuoc": switch (act) {
      case "lang": m.hit("song", h, 1).play("gust", 0, 0.3, { r: 0.9, up: 0.4 }).hit("tung", h + 0.02, 0.7, { r: 1.15 }).play("xiet", h + 0.3, 0.35, { len: 1.3, pan: -0.3 }); break;
      case "quan": m.play("xiet", 0, 0.8, { r: 1.1, up: 0.1 }).play("bongnuoc", 0.25, 0.6).hit("tung", h, 0.8, { r: 1.3, len: 0.6 }).hit("tung", h + 0.69, 0.7, { r: 1.15 }); break; // quấn quanh, siết, rồi vỡ tung
      case "nguyet": m.play("xiet", 0, 0.6, { r: 1.1 }).play("chuong", 0.1, 0.4, { r: 1.1 }).hit("chemgio", 0.76, 0.7).hit("chemgio", h, 0.95, { r: 0.9 }).hit("catthit", h + 0.02, 0.6).hit("tung", h + 0.03, 0.8, { r: 1.2 }); break;
      default: m.play("xiet", 0, 0.95, { r: 1.1, len: 1.6 }).hit("tung", h, 0.75, { r: 1.3, len: 1.2 }).play("bongnuoc", h + 0.2, 0.4, { r: 1.1, len: 1.2 });
    } if (big) m.hit("nen", h, 0.5); break;
    case "anhsang": {
      if (F?.f === "cau") { const h = near ? 0.3 : 0.43; m.play("chuong", 0, 0.5, { r: 1.15 }).play("vut", 0, 0.35, { r: 1.7, len: 0.5 }).hit("nogan", h, 0.75, { r: 1.2 }).hit("leng", h + 0.03, 0.5, { len: 1 }).hit("nen", h, 0.4); break; }
      if (name === "Nhật Hạ Trường Hà" || name === "Bôn Quang Lưu") { const t0 = big ? 0.43 : 0.26, h = big ? 0.64 : 0.43; m.play("gust", 0, 0.45, { r: 0.9, up: t0 }).play("chuong", 0, 0.4, { r: 0.9 }).hit("nolon", h, 1).play("xiet", h, 0.9, { r: 0.85 }).play("song", h, 0.6, { from: 0.8, pan: 0.3 }).play("luachay", h, 0.4, { pan: -0.3, len: 2 }); if (big) m.hit("giat", 0.06, 0.45, { r: 1.3, len: 0.6 }); break; } // ch. 397: trời rách, cầu nắng nổ thành sông nắng đổ ập
      m.play("chuong", 0, 0.7, { r: name === "Tinh Hà" ? 1.2 : 0.95 }).hit("leng", 0.16, 0.7).play("vut", 0, 0.45, { r: 1.4, len: 1 }); if (name === "Tinh Hà") m.play("xiet", 0.05, 0.35, { r: 1.25, len: 1.4 }); break; }
    case "quy": switch (act) {
      case "dien": m.play("hu", 0, 0.7, { up: 0.5 }).play("ren", 0.1, 0.5, { r: 0.95 }).hit("thet", h, 1, { r: 0.9 }).hit("ngoam", h - 0.1, 0.5, { r: 0.8, len: 0.4 }).hit("nen", h, 0.5); break; // bầy mặt quỷ xô tới, khép lại quanh địch
      case "kiem": m.play("hu", 0, 0.5, { r: 1.1, up: 0.4 }).play("thitham", 0, 0.45).hit("thet", h, 1).hit("nuot", h - 0.09, 0.6, { r: 0.7 }).hit("nhot", h + 0.38, 0.5); break; // mặt quỷ lớn nuốt trọn rồi nhổ ra
      case "khoc": m.play("khoc", 0, 1).play("ren", 0.21, 0.5, { r: 1.15, pan: -0.3 }).play("hu", 0.43, 0.4, { r: 1.2, pan: 0.3 }).hit("thet", h, 0.5, { r: 0.8, len: 1.1 }).hit("nen", h, 0.35); break; // ba khuôn mặt cất tiếng lần lượt
      case "khieu": m.play("hu", 0, 0.6, { r: 1.15, up: 0.3 }).hit("quyrit", 0.1, 0.5, { r: 0.8, len: 0.6 }).hit("quyrit", h, 1).hit("nen", h, 0.35); break;
      case "bang": m.play("giobuot", 0, 0.5, { up: 0.3 }).play("hathoi", 0.2, 0.6).hit("bangvo", h, 1).play("bangnut", h + 0.05, 0.6).hit("bangvo", h + 0.52, 0.7, { r: 0.85 }); break;
      case "bao": m.play("hut", 0, 0.5, { from: 1.9, up: 0.3, len: h }).play("tim", 0, 0.4, { r: 1.4 }).hit("nolon", h, 0.8, { r: 1.15 }).hit("thet", h, 0.7, { r: 0.85 }).play("hu", h + 0.2, 0.5); break; // im lặng, hồn phồng lên rồi vỡ
      default: m.play("hu", 0, 0.7).play("thitham", 0, 0.4).hit("hathoi", h, 1).hit("quyrit", h + 0.06, 0.4, { r: 0.75, len: 1.2 }); // hồn bị giật khỏi xác
    } if (big) heavy(h, 0.6); break;
    case "rong": case "ran": { const bug = is("ret"), voice: Clip = bug ? "xich" : k.motif === "ran" ? "ran" : "rong"; m.play(voice, 0, bug ? 0.7 : 0.85, { r: bug ? 1.4 : 1 }).play("gust", Math.max(0, h - 0.6), 0.4, { r: 1, up: 0.3, len: 1 }).hit("ngoam", h, 0.7, { r: 0.85, len: 0.6 }); if (n > 1) m.play(voice, 0.15, 0.7, { r: 1.12, pan: 0.45 }); if (is("lua")) m.play("luachay", 0.05, 0.5, { len: h }).hit("luabung", h + 0.03, 1, { r: 0.9 }); else if (is("nuoc")) m.play("xiet", 0, 0.4, { len: h }).hit("tung", h, 1); else if (is("go")) m.play("go", 0, 0.4).hit("gogay", h, 0.9); else if (is("kim")) m.hit("khien", h, 0.7); else m.hit("nen", h, 0.8); if (is("set") || k.path === "loi") strikes(h + 0.02, 2, 0.14); if (is("bien")) m.play("luachay", h + 0.3, 0.9, { r: 0.85 }); break; }
    case "chim": { const crane = name === "Hạc Giao Cảnh"; m.play("canh", 0, 0.6, { r: 1.05, len: h }).play(crane ? "hac" : "ung", 0.05, crane ? 0.9 : 0.55, crane ? {} : { r: is("sang") ? 1.2 : 1, len: h }); if (crane) m.play("canh", h - 0.5, 0.5, { r: 1.3, len: 0.5 }).hit("camgo", h, 0.8, { r: 1.1 }).hit("catthit", h + 0.02, 0.7); else if (is("set")) strikes(h + 0.02, 4, 0.12); else if (ice) m.hit("bangvo", h, 1).play("bangnut", h + 0.05, 0.5); else m.hit("leng", h, 0.8).hit("camgo", h, 0.6); break; }
    case "bienlua": { const h = near ? 0.05 : 0.3; m.hit("luabung", h, 1).play("luachay", h + 0.1, 0.75, { len: 2.6 }); if (F?.f === "no") m.hit("nogan", h, 0.8); if (big) m.hit("nolon", h, 0.6); if (k.path === "hon") m.play("hu", 0, 0.5).play("ren", 0.1, 0.35, { r: 1.2 }); break; }
    case "datroi": m.play("datrung", 0, 0.5, { len: 1.6 }).hit("danut", near ? 0.2 : 0.3, 1.2).play("daroi", 0.32, 0.6, { len: 2.4 }).hit("danut", 0.52, 0.6, { r: 0.85, pan: 0.35 }); if (big) m.hit("nolon", 0.3, 0.6, { r: 0.9 }); break;
    case "thu": {
      const herd = [F?.beast ?? "gau"].flat(), pack = herd.slice(0, 4), lead = herd[0], many = pack.length, gap = cue?.gap ?? 0.07; pack.forEach((b, i) => m.play(CRY[b][0], i * 0.14, many > 1 ? (i ? 0.5 : 0.65) : 1, { r: CRY[b][1] * (1 + i * 0.07), pan: many > 1 ? i * 0.4 - 0.6 : 0, ...(many > 1 ? { len: 1.1 } : {}) }));
      for (let i = 0, t = 0.24; t < h - 0.42 && i < 6; i++, t += i % 2 ? 0.1 : 0.2) m.hit("nen", t, 0.22 + 0.04 * i, { r: 1.7 + (i % 2) * 0.2, len: 0.16, low: 900, pan: side(i, 0.2) }); // chân nện dồn dập
      m.play("gust", h - 0.35, 0.3, { r: 1.3, len: 0.5 }); pack.forEach((_, i) => m.hit("nen", h + i * gap * (herd.length / many), i ? 0.8 : 1.1, { r: 0.9 - i * 0.05, pan: i ? side(i, 0.3) : 0 }));
      if (["coc", "rua", "voi"].includes(lead)) m.hit("danut", h + 0.02, 0.9, { r: 0.9 }).hit("datrung", h, 0.5, { len: 1 }); else if (["soi", "bao", "ho"].includes(lead)) m.hit("chemgio", h - 0.03, 0.5, { r: 0.85 }).hit("catthit", h + 0.02, 0.9); else if (lead === "sau") m.hit("ngoam", h, 0.9, { r: 0.8 }); else m.hit("dam", h, 0.9, { r: 0.85 });
      if (is("no")) m.hit("nolon", h + 0.03, 1); if (is("lua")) m.hit("luabung", h + 0.03, 0.9); if (is("sat")) m.hit("khien", h, 0.5, { r: 0.9 }); if (k.path === "thuy") m.hit("tung", h, 0.7); if (k.path === "doc") m.play("xi", h + 0.04, 0.5, { len: 1.2 }); if (k.path === "hon") m.play("hu", 0, 0.4); break; }
    case "bay": {
      const many = cue?.n ?? n, gap = cue?.gap ?? 0.08, shown = Math.min(many, 4), last = h + (many - 1) * gap, each = (f: (t: number, i: number, pan: number) => void) => { for (let i = 0; i < shown; i++) f(h + i * gap * (many / shown), i, shown > 1 ? side(i) : 0); };
      switch (act) {
        case "tieu": each((t, i, pan) => m.hit("chemgio", t - 0.08, 0.5, { r: 1.5 + i * 0.1, pan }).hit("camgo", t, 0.9, { r: 1.35 + (i % 3) * 0.12, pan })); m.hit("leng", h, 0.35, { r: 1.5, len: 0.8 }); break; // vút, phập, ánh sao ngân
        case "khoan": m.play("xiet", 0, 0.5, { r: 1.3, len: 1 }); each((t, i, pan) => m.hit("tung", t, i ? 0.6 : 0.9, { r: 1.35 + i * 0.08, len: 1.1, pan })); m.hit("catthit", h, 0.5); break;
        case "hong": m.play("vut", 0, 0.7, { r: 1.25 }).play("chuong", 0, 0.4, { r: 1.25 }).hit("nolon", h, 0.9, { r: 1.1 }).hit("leng", h + 0.02, 0.45); if (big) m.hit("gong", h, 0.6); break;
        case "muckich": m.play("thitham", 0, 0.35, { r: 1.2, len: 0.7 }).hit("hathoi", h, 1, { r: 1.1 }).hit("chemgio", h, 0.55, { r: 1.4 }); break;
        case "chong": m.play("rutkiem", 0, 0.5); for (let i = 0; i < 3; i++) m.hit("vungnang", h - 0.24 + i * 0.12, 0.6 + i * 0.2, { r: 1.05 - i * 0.08, pan: [-0.3, 0.3, 0][i] }); m.hit("catthit", h + 0.02, 0.8).hit("nen", h, 0.6); break;
        case "giap": m.play("giap", 0, 0.6).hit("khien", 0.33, 0.7).play("giap", 0.76, 0.5, { r: 1.15 }); for (let i = 0; i < 4; i++) m.hit("camgo", h - (3 - i) * 0.127, 0.45 + i * 0.18, { r: 1.2 - i * 0.07, pan: i < 3 ? side(i) : 0 }); m.hit("kimloai", h, 0.6); break; // chịu một đòn, rồi mảnh giáp bắn trả từng mảnh
        case "chon": m.hit("danut", 0.12, 0.35, { r: 1.5, len: 0.4 }); for (let i = 0; i < 4; i++) m.hit("nogan", h + i * 0.15, 0.95 - i * 0.12, { r: 1 + i * 0.08, pan: i ? side(i) : 0 }); m.hit("giat", h, 0.55, { len: 1 }).hit("danut", h + 0.03, 0.5); break;
        case "kiem": m.play("rutkiem", 0, 0.35, { r: 1.2 }); each((t, i, pan) => m.hit("chemgio", t - 0.03, i ? 0.65 : 0.9, { r: 1.1 + i * 0.08, pan }).hit("catthit", t + 0.02, 0.5, { r: 1 + i * 0.06, pan })); if (/Lao/.test(name)) m.hit("kimloai", last, 0.6); break;
        case "daokhi": m.play("rutkiem", 0, 0.45).hit("vungnang", 0.56, 0.6).play("gust", 0.5, 0.4, { r: 1.2, len: 0.9 }).hit("vungnang", h - 0.06, 1, { r: 0.8 }).hit("catthit", h, 0.9).hit("nen", h, 0.6); break;
        case "phidao": [0.15, 0.43, 0.7].forEach((t, i) => m.hit("chemgio", t, 0.35, { r: 1.2 + i * 0.1, pan: side(i, 0.5) })); m.hit("camgo", h, 1).hit("camgo", h + 0.09, 0.6, { r: 1.2, pan: 0.3 }).hit("camgo", h + 0.17, 0.5, { r: 1.3, pan: -0.3 }).hit("kimloai", h, 0.35, { r: 1.4 }); break;
        case "kich": m.hit("vungnang", 0.43, 0.7, { r: 0.95 }).hit("vungnang", h - 0.1, 1, { r: 0.72 }).hit("catthit", h, 0.7).hit("nen", h, 0.7, { r: 0.85 }).play("daroi", h + 0.04, 0.45, { len: 1.4 }); break;
        case "songcau": m.hit("vungnang", 0.15, 0.7, { r: 1.1, pan: -0.35 }).hit("vungnang", 0.45, 0.7, { r: 1.18, pan: 0.35 }).hit("kimloai", 0.56, 0.5, { r: 1.1 }).hit("catthit", h, 1).hit("nen", h, 0.5); break;
        case "nganthuong": m.play("vai", 0.04, 0.4); for (let i = 0; i < 4; i++) m.hit("chemgio", 0.1 + i * 0.176, 0.5, { r: 1.25 + i * 0.06, pan: side(i, 0.3) }); m.hit("vungnang", h - 0.06, 0.8).hit("catthit", h, 0.9).hit("nen", h, 0.5); break;
        case "nhue": m.play("rutkiem", 0, 0.75, { r: 0.9 }).hit("kimloai", 0.03, 0.4, { r: 1.5 }).hit("chemgio", h, 0.9).hit("catthit", h + 0.02, 0.8).hit("leng", h, 0.3, { r: 1.3, len: 0.9 }); break;
        case "quanghop": m.play("la", 0, 0.8, { r: 1.05 }).play("chuong", 0.1, 0.45).hit("leng", h, 0.85).hit("nogan", h, 0.4, { r: 1.25 }); break;
        case "tinhmang": m.play("chuong", 0, 0.35, { r: 1.5 }).hit("leng", h, 0.95).hit("camgo", h, 0.6, { r: 1.2 }); break;
        case "minh": m.play("chuong", 0, 0.4).play("vut", 0.12, 0.7, { r: 1.4, len: 0.5 }).hit("nogan", h, 0.85).hit("leng", h, 0.45); break;
        case "vinh": m.play("chuong", 0, 0.4, { r: 0.9 }).play("vut", 0.1, 0.4, { r: 1.2, len: 0.45 }).hit("camgo", 0.39, 0.45).hit("nolon", h, 1).hit("gong", h, 0.85).hit("leng", h + 0.05, 0.35); break; // thương cắm vào, sững một nhịp rồi nổ như mặt trời
        case "toan": m.play("vut", 0, 0.6, { r: 1.3, len: 0.5 }).hit("camgo", 0.38, 0.7).play("gust", 0.42, 0.6, { r: 1.6, up: 0.3, len: 0.8 }).hit("nolon", h, 0.95, { r: 1.1 }).hit("leng", h, 0.6); break; // khoan sâu dần rồi vỡ
        case "luutinh": m.hit("saoroi", h, 1, { r: 1.15 }).hit("nolon", h, 0.6, { r: 1.1 }).play("daroi", h + 0.05, 0.4, { len: 1.2 }); break;
        case "loithuong": m.play("dien", 0, 0.5, { len: 0.5 }).hit("giat", h, 1).hit("set", h, 0.5, { len: 1.4 }); break;
        case "tutu": m.play("dien", 0, 0.5, { r: 1.2, up: 0.3, len: h }).hit("giat", 0.36, 0.35, { r: 1.6, len: 0.25, pan: -0.3 }).hit("giat", 0.69, 0.4, { r: 1.5, len: 0.25, pan: 0.3 }).hit("giat", h, 1).hit("set", h, 0.4, { len: 1.2 }); break;
        case "lua": m.play("luabung", 0, 0.4, { r: 1.3, len: 0.5 }); each((t, i, pan) => m.hit("nogan", t, i ? 0.55 : 0.8, { r: 1.2 + i * 0.1, pan })); m.hit("luabung", h + 0.04, 0.9); break;
        case "dung-nham": if (k.path === "huyet") { m.play("gust", 0, 0.3, { r: 1.5, len: 0.4 }); each((t, i, pan) => m.hit("nhot", t, i ? 0.7 : 1, { r: 0.95 + i * 0.08, pan }).hit("catthit", t, i ? 0.4 : 0.6, { r: 0.9 + i * 0.06, pan })); m.hit("nen", h, 0.6); } else m.play("dungnham", 0, 0.5, { len: 0.8 }).hit("nolon", h, 1).hit("danut", h + 0.04, 0.6).play("dungnham", h + 0.15, 0.6, { len: 2 }); break;
        case "tuyet": m.play("giobuot", 0, 0.35, { r: 1.2, len: 0.7 }); each((t, i, pan) => m.hit("nen", t, 0.5, { r: 1.3 + i * 0.06, len: 0.3, pan }).hit("bangvo", t, i ? 0.4 : 0.6, { r: 1.15 + i * 0.08, pan })); m.hit("banglo", h, 0.5, { from: 2, len: 1.5 }); break;
        case "cot": case "cot-xoan": if (act === "cot") m.play("vut", 0, 0.4, { r: 1.6, len: 0.5 }); else m.play("gust", 0, 0.5, { r: 1.7, len: 0.6 }); each((t, i, pan) => m.hit("camgo", t, i ? 0.6 : 0.95, { r: 0.85 + i * 0.07, pan }).hit("xuong", t + 0.01, 0.5, { r: 1 + i * 0.08, pan })); break;
        case "ten-bang": each((t, i, pan) => m.hit("cung", t, i ? 0.55 : 1, { r: 1.15 + i * 0.07, pan })); m.hit("camgo", h, 0.5, { r: 1.2 }); if (ice) m.hit("bangvo", h, 0.6, { r: 1.1 }); if (k.path === "tinh") m.hit("leng", h, 0.35, { r: 1.4, len: 0.7 }); break;
        default: m.play(k.path === "moc" ? "la" : "vut", 0, 0.4, { r: 1.6, len: 0.5 }); each((t, i, pan) => m.hit("camgo", t, i ? 0.55 : 0.9, { r: 1.25 + i * 0.09, pan })); if (ice) m.hit("bangvo", h, 0.7);
      }
      if (big || s > 2) m.hit("nen", last, 0.5); break; }
    case "tay": {
      const end = h + (cue ? cue.n * cue.gap : 0), smash = (t: number, g = 1) => { m.hit("dam", t, g).hit("nen", t, 0.9 * g, { r: 0.85 }).play("gust", t + 0.06, 0.35 * g, { r: 1.2, len: 0.7 }); if (big) m.hit("trong", t, 0.9 * g).hit("nolon", t, 0.45 * g, { r: 1.1 }); }; // kình lực: nắm đấm chạm thịt, thân nện xuống, gió bạt; sát chiêu thêm trống trận
      switch (act) {
        case "chuong": m.play("chuong", 0, 0.45, { r: 0.9 }).hit("khino", h, 0.6); smash(h, 0.85); break;
        case "nui": m.play("gong", 0, 0.5, { r: 0.9 }).play("loc", 0, 0.4, { up: 0.4, len: 1 }); smash(h, 1.1); m.play("sam", h + 0.1, 0.45); break;
        case "tay": for (let i = 0; i < 4; i++) m.hit("dam", h + i * 0.26, 0.75 + i * 0.05, { r: 1.05 + (i % 2) * 0.12, pan: side(i, 0.3) }).play("vai", h + i * 0.26 - 0.12, 0.4, { r: 1.2 }); smash(end); break;
        case "chop": m.hit("chemgio", h, 0.7, { r: 0.85, pan: -0.25 }).hit("chemgio", h + 0.06, 0.55, { r: 0.95, pan: 0.25 }).hit("catthit", h + 0.02, 0.6); if (is("lua")) m.play("luachay", 0, 0.4, { r: 1.2, len: 0.8 }).hit("luabung", h + 0.05, 0.95); else m.play("go", 0, 0.5, { r: 1.1, len: 0.7 }).hit("gogay", h + 0.05, 0.75); m.hit("nen", h + 0.33, 0.5).hit("nen", h + 0.64, 0.9).hit("xuong", h + 0.64, 0.6); break;
        case "vo": m.play("hu", 0, 0.7, { up: 0.4 }).hit("quyrit", h - 0.95, 0.6, { r: 0.85, len: 1 }).hit("nen", h - 0.78, 0.8).hit("danut", h - 0.77, 0.7, { r: 1.1 }).hit("xuong", h - 0.27, 0.6, { r: 0.9 }).hit("nen", h, 1, { r: 0.75 }).hit("danut", h + 0.02, 0.9, { r: 0.9 }).hit("nolon", h, 0.5); break; // vuốt cắm xuống, siết, nhấc lên rồi quật
        case "trom": m.play("vai", h * 0.4, 0.5).hit("vai", h, 0.9, { r: 1.3 }).hit("leng", h + 0.05, 0.35, { r: 1.5, len: 0.6 }).play("vai", h + 0.16, 0.5, { r: 1.1 }); break;
        case "nuot": m.play("hut", 0, 0.65, { from: 1.9, up: 0.3, len: h }).hit("ngoam", h, 1.1, { r: 0.85, len: 0.5 }).hit("ngoam", h + 0.25, 0.7, { r: 0.95, len: 0.4 }).hit("xuong", h + 0.48, 0.6).play("nhai", h + 0.1, 0.5, { len: 0.8 }).hit("nuot", h + 0.66, 1, { r: 0.75 }).hit("nhot", h + 0.98, 0.9); break; // hút, cắn ba cái, nuốt ực, nhè ra
        case "gam": m.play("nhai", 0.1, 0.4, { len: h }).hit("ngoam", h - 0.5, 0.45, { r: 1.25, len: 0.35, pan: -0.4 }).hit("ngoam", h - 0.25, 0.55, { r: 1.12, len: 0.35, pan: 0.4 }).hit("ngoam", h, 1, { r: 0.85 }).hit("xuong", h + 0.02, 0.6).play("nhai", h + 0.15, 0.6, { len: 1.3 }); break;
        case "doat": m.play("hut", 0, 0.9, { from: 1.7, up: 0.4, len: h }).hit("nuot", h, 0.8, { r: 0.65 }).hit("vai", h, 0.6).hit("nhot", h + 0.05, 0.5).hit("leng", h + 0.33, 0.4, { r: 1.3, len: 0.8 }); break; // ch. 131: lòng bàn tay hút, giật phăng Cổ của địch
        case "latsong": m.play("datrung", 0, 0.7, { up: 0.2, len: 1.1 }).play("nuocrut", 0.2, 0.4, { len: 0.8 }).hit("song", h, 1).hit("nen", h, 0.8, { r: 0.8 }).hit("tung", h + 0.03, 0.8).play("xiet", h + 0.35, 0.4, { len: 1.3 }); break;
        case "damcan": m.play("nuocrut", 0, 0.9, { len: 0.95 }).play("hut", 0, 0.35, { from: 1.7, len: 0.8 }).hit("danut", h - 0.38, 0.4, { r: 1.3 }).hit("tung", h, 1).hit("nen", h, 0.4); break; // nước rút khô, đáy nứt, rồi ném cả đầm vào địch
        case "lan": m.play("datrung", 0.05, 0.4, { up: 0.2, len: h }).play("nhot", 0.05, 0.4).hit("nen", h, 1, { r: 0.8 }).hit("nhot", h + 0.04, 0.6); if (is("dao")) for (let i = 0; i < 4; i++) m.hit("chemgio", h + 0.09 + i * 0.09, 0.55, { r: 1 + i * 0.07, pan: side(i) }); break;
        default: for (let i = 0; i < (cue?.n ?? 1); i++) { const t = h + i * (cue?.gap ?? 0); m.play("vai", t - 0.15, 0.5, { r: 1.1 + i * 0.08 }); if (i === (cue?.n ?? 1) - 1) smash(t); else m.hit("dam", t, 0.85, { r: 1.12 }); if (k.path === "kim" || k.path === "binh") m.hit("khien", t, 0.5, { r: 1.1, len: 0.4 }); if (k.path === "thuy") m.hit("tung", t, 0.6, { r: 1.3 }); }
      } break; }
    case "troi": switch (act) {
      case "moc": case "chan": case "co": m.play(act === "co" ? "la" : "go", 0, 0.6, { len: 1 }).play("la", 0.1, 0.35, { r: 1.2, len: 0.8, pan: -0.3 }).hit("roi", h - 0.2, 0.55, { r: 1.1, pan: 0.3 }).hit("roi", h, 0.95).hit("go", h + 0.35, 0.6, { r: 1.1 }); if (act === "co" || is("gai")) m.hit("gogay", h, 0.7); if (k.path === "hon") m.play("thitham", 0, 0.5); break; // dây trườn sột soạt, quất tới rồi siết
      case "suon": case "cau": m.hit("danut", h - 0.2, 0.45, { r: 1.2 }).hit("xuong", h, 1, { r: 0.85 }).hit("camgo", h + 0.02, 0.7, { r: 0.9 }).hit("nen", h, 0.5); break;
      case "rao": m.play("chuong", 0, 0.6, { r: 1.1 }).hit("leng", h, 0.85).hit("khien", h, 0.4, { r: 1.2 }); break;
      case "gai": m.play("bangnut", 0, 0.7, { r: 1.1 }).hit("danut", h - 0.16, 0.5, { r: 1.2 }).hit(ice ? "bangvo" : "camgo", h, 1, { r: 0.9 }).hit("nen", h, 0.4); break;
      case "luoi": m.play("dien", 0, 0.7, { up: 0.2, len: h }).hit("giat", h, 1).play("dien", h + 0.2, 0.6, { r: 1.15, len: 1.2 }); break;
      case "bang": m.play("bangnut", 0, 0.8).hit("bangvo", 0.26, 0.8, { r: 1.1 }).play("bangnut", 0.46, 0.6, { r: 1.2 }).hit("bangvo", h, 1, { r: 0.85 }).hit("banglo", h, 0.7, { from: 2, len: 1.7 }).hit("nogan", h, 0.7); break;
      default: m.play("xich", 0, 1, { r: 1.1, len: 0.9 }).hit("khien", h, 0.9, { r: 0.85 }).hit("nen", h, 0.4).play("xich", h + 0.25, 0.5, { r: 0.95, len: 0.8, pan: 0.3 }); if (k.path === "hon") m.play("thitham", 0, 0.5); if (k.path === "quang" || k.path === "tinh") m.hit("leng", h, 0.45); if (ice) m.play("bangnut", 0.05, 0.6); if (act === "hu") m.play("hu", 0, 0.4, { r: 0.9 }); // xích từ hư không
    } break;
    case "dan": switch (act) {
      case "doi": m.play("doi", 0, 0.6).play("canh", 0, 0.5, { r: 1.25 }); for (let i = 0; i < 4; i++) m.hit("catthit", h + i * 0.2, 0.85, { r: 1.1 + (i % 2) * 0.12, pan: side(i, 0.4) }); m.play("doi", h + 0.3, 0.4, { r: 1.15, pan: 0.4 }); break;
      case "chuot": m.play("doi", 0.05, 0.5, { r: 0.65, pan: -0.4 }).play("doi", 0.25, 0.5, { r: 0.75, pan: 0.4 }).play("la", 0, 0.4, { r: 1.3, len: h }).hit("ngoam", h, 0.6, { r: 1.3, len: 0.3 }).play("xi", h + 0.26, 0.8, { r: 0.85 }).play("soibun", h + 0.3, 0.4); break;
      default: m.play("ong", 0, 0.8, { r: act === "kien" ? 0.75 : 1.1, len: 1.7 }); if (act === "kien") m.play("la", 0, 0.35, { r: 1.5, len: 1 }); for (let i = 0; i < 4; i++) m.hit("camgo", h + i * 0.24, 0.75, { r: 1.7 + (i % 3) * 0.12, len: 0.2, pan: side(i, 0.4) });
    } break;
    case "khi": switch (act) {
      case "loc": m.play("loc", 0, 1, { r: ice ? 1.1 : 1, up: 0.3 }).play("gust", 0.05, 0.6, { r: 0.85 }).hit("nen", h, 0.95); if (ice) m.play("giobuot", 0.1, 0.6, { r: 1.1 }).play("bangnut", h - 0.3, 0.6).hit("bangvo", h, 1); if (big) heavy(h, 0.7); break;
      case "chong": m.play("loc", 0, 0.8, { r: 1.2, up: 0.3 }).hit("dam", h - 0.91, 0.6); for (let i = 0; i < 3; i++) m.hit("vungnang", h - 0.72 + i * 0.2, 0.6, { r: 0.8 + i * 0.08, pan: side(i, 0.4) }); m.hit("nen", h, 1.1, { r: 0.8 }).hit("danut", h + 0.01, 0.9).hit("nolon", h, 0.5); break; // ôm địch xoay chong chóng rồi cắm đầu xuống đất
      case "tuong": case "hop": m.play("khino", 0, 0.6, { r: 0.85 }).hit("khino", h, 0.9).hit("nen", h, 0.7).hit("nen", h + 0.32, 0.6, { r: 0.9 }); if (act === "hop") m.hit("khien", h, 0.6, { r: 0.8 }); break;
      case "mieng": m.play("loc", 0, 0.6, { r: 0.85, up: 0.4 }).play("hut", 0.2, 0.9, { from: 0.6, r: 1.1, len: h - 0.3 }).hit("nuot", h - 0.14, 0.8, { r: 0.6 }).hit("khino", h, 0.9).hit("nen", h, 0.6); if (big) m.hit("nolon", h, 0.45); break; // vòi mây hút lên, khép miệng, nuốt rồi phun ra
      case "lun": if (is("dat")) m.play("cat", 0, 1, { r: 0.95 }).play("datrung", 0, 0.4, { len: 1.6 }).hit("cat", h, 0.8, { r: 0.85 }).hit("nen", h, 0.35, { low: 900 }); else m.play("thoigian", 0, 1, { r: 0.85 }).hit("gong", h, 0.6, { r: 0.8 }).play("hut", 0, 0.3, { from: 0.3, r: 0.8 }); break; // cát lún · thời gian chậm lại
      case "cau": m.play("hut", 0, 0.9, { r: 1.2, len: h }).play("datrung", 0, 0.5, { len: h }).hit("nolon", h, 1, { r: 0.9 }).hit("danut", h + 0.05, 0.6, { r: 0.8 }).hit("gong", h, 0.5, { r: 0.8 }); break;
      case "khoi": case "trang": case "may": case "mat": {
        if (k.path === "hon") m.play("ren", 0, 0.5).play("thitham", 0.1, 0.7).play("hu", 0, 0.5, { r: 0.9 }); else if (ice) m.play("giobuot", 0, 0.9).play("bangnut", h, 0.4, { r: 1.2 }); else if (act === "may") m.play("gust", 0, 0.7, { r: 0.7, low: 2600 }).play("khino", 0.05, 0.35, { r: 0.8, low: 1800 }); else m.play("xi", 0, 0.85, { r: 0.95 }).play("gust", 0, 0.3, { r: 0.7, low: 2000 });
        if (k.path === "doc" || act === "trang") m.play("soibun", 0.1, 0.6); if (act === "trang") m.hit("chemgio", 0.12, 0.5); if (act === "mat") m.hit("cat", h, 0.6, { r: 1.2 }); if (k.path === "viem") m.play("luachay", 0, 0.4, { low: 2000 }); m.hit("nen", h, 0.35, { r: 1.2, low: 900 }); break; } // khói xì xì tuôn ra
      case "no": m.play("hut", 0, 0.5, { from: 1.9, r: 1.2, up: 0.15, len: h }).hit("khino", h, 1, { r: 1.05 }).hit("nogan", h, 0.6).hit("nen", h, 0.7); if (is("nao")) m.hit("xuong", h + 0.02, 0.6); break;
      case "gam": { const [c, r] = CRY[[F?.beast ?? "ho"].flat()[0]]; m.play(c, 0, 1, { r }).play("gust", 0.02, 0.4, { r: 0.9 }).hit("nen", h, 0.7, { r: 0.85 }).hit("khino", h, 0.4); break; }
      default:
        if (is("set")) { m.play("sam", 0, 0.7); strikes(h, 2, 0.14); break; }
        if (is("day")) { [0.03, 0.22, 0.41].forEach((t, i) => m.play("chuong", t, 0.55, { r: 1 + i * 0.25, len: 1, pan: side(i, 0.3) })); m.play("chuong", h - 0.25, 0.9, { r: 0.85 }); } // đàn: ba tiếng gảy rồi cả bảy dây, sóng tới địch sau 0,25 giây (nhịp ở art/skillSound)
        else if (is("tieu")) m.play("hu", 0, 0.8, { r: 1.5, up: 0.2, len: h + 0.4 }).play("chuong", 0.1, 0.3, { r: 1.5 }); else if (is("khoc")) m.play("khoc", 0, 0.95, { r: 1.25 }).play("tim", 0, 0.5, { r: 1.3 }).hit("nhot", h, 0.9); else if (is("hon")) m.play("hu", 0, 0.7).play("ren", 0, 0.6, { r: 1.1 }).hit("hathoi", h, 0.7); else if (is("than")) m.play("gong", 0, 0.7).play("chuong", 0.13, 0.4, { r: 0.85 }); else m.play("ren", 0, 0.5, { r: 1.3 }).play("khoc", 0.1, 0.6, { r: 0.9 }).play("chuong", 0, 0.4, { r: 0.85 });
        m.hit("nen", h, 0.55).hit("vai", h, 0.5);
    } break;
    default:
      if (is("nguoi")) { m.play("datrung", 0, 0.6, { len: 1.5 }); for (let i = 0; i < 5; i++) m.hit(i % 2 ? "nen" : "dam", 0.58 + i * 0.2, 0.7 + i * 0.08, { pan: side(i, 0.4), r: 1 + (i % 3) * 0.1 }); m.hit("trong", 0.58, 0.6).hit("trong", 1.38, 1).hit("nolon", 1.38, 0.6); break; } // từng tốp bóng ập tới (nhịp SELVES ở BoardStage)
      m.play("vai", 0, 0.4, { r: 1.1 }).hit(OF[k.path ?? "luc"] ?? "dam", near ? 0.08 : 0.24, 0.9).hit("nen", near ? 0.08 : 0.24, 0.6); if (big) m.hit("trong", near ? 0.08 : 0.24, 0.8);
  }
  const ls = thin(m.out), sum = Math.sqrt(ls.reduce((a, l) => a + l.g * l.g, 0)), even = Math.max(0.6, Math.min(1.5, (big ? FULL.big : FULL.gu) / sum)); return ls.map((l) => ({ ...l, g: l.g * even })); // ghép nhiều hay ít lớp thì vẫn to như nhau, sát chiêu to hơn một chút
}

/** Tiếng tụ lực (hoặc vận lên mình), ngân tới khi ra đòn thì nhả. Sát chiêu thêm nhịp tim */
export function chargeSound(k: SoundOf & { self?: boolean; heal?: boolean }): Layer[] {
  const m = new Mix(bare(k.name), k.big, 1.6), g = 0.45, up = 0.35, a = k.cue?.act ?? "", is = (w: string) => !!k.form?.v?.split(" ").includes(w);
  if (k.heal) return m.play("chuong", 0, 0.5, { r: 1.2 }).play("leng", 0.1, 0.35, { len: 1.6 }).out; if (k.self) return m.play(ON[k.path ?? "am"] ?? "chuong", 0, 0.55).play("gust", 0, 0.25, { r: 0.8, low: 1200 }).out;
  if (k.big) m.play("tim", 0, 0.5);
  const air = () => m.play("gust", 0, 0.25, { r: 0.85, up, low: 2400 });
  switch (k.motif) {
    case "chem": return m.play("rutkiem", 0, 0.5).out; // rút đao khỏi vỏ
    case "nguyet": return air().play("leng", 0, 0.3, { r: 1.2, len: 1 }).out;
    case "vuot": return m.play(/Lang/.test(k.name) ? "cho" : "hogam", 0, g, { r: 0.85, up, low: 1600 }).out;
    case "setgiang": case "songvan": return m.play("dien", 0, 0.35, { up }).play("sam", 0, 0.4, { up }).out;
    case "song": case "nuoc": return m.play(k.path === "bang" ? "giobuot" : "xiet", 0, g, { r: 0.9, up: 0.2 }).out;
    case "mau": if (a === "nghich") return m.play("xiet", 0, 0.4, { r: 0.8, up }).out; if (a === "phe") return m.play("soibun", 0, 0.5, { r: 0.85, up: 0.2 }).out; if (a === "chien") return m.play("tim", 0, 0.75, { r: 1.15 }).out; return m.play("nhot", 0, 0.35, { r: 0.8, up: 0.2 }).play(a === "ngung" ? "bangnut" : "bongnuoc", a === "ngung" ? 0.4 : 0, 0.28, { r: 0.85 }).out;
    case "anhsang": return m.play("chuong", 0, g, { r: 0.85 }).out;
    case "rong": case "ran": case "bienlua": return m.play(k.path === "thuy" ? "xiet" : k.path === "viem" || k.path === "hon" || is("lua") ? "luachay" : k.path === "loi" ? "dien" : "loc", 0, g, { r: 0.9, up }).out;
    case "chim": return m.play("canh", 0, g, { r: 0.85, up: 0.1 }).out;
    case "quy": return m.play("thitham", 0, 0.55, { up: 0.15 }).out;
    case "muasao": return m.play("leng", 0, 0.4, { r: 0.9 }).out;
    case "datroi": return m.play("datrung", 0, 0.5, { r: 0.9, up }).out;
    case "bay": if (["kiem", "chong", "nhue", "phidao", "daokhi", "kich", "songcau", "nganthuong"].includes(a)) return m.play("rutkiem", 0, 0.5).out; if (a === "tieu") return m.play("rutkiem", 0.05, 0.35, { r: 1.5 }).out; if (a === "giap") return m.play("giap", 0, g, { r: 0.9 }).out; if (["loithuong", "tutu", "chon"].includes(a)) return m.play("dien", 0, g, { up }).out; if (a === "lua" || (a === "dung-nham" && k.path !== "huyet")) return m.play(a === "lua" ? "luachay" : "dungnham", 0, g, { up }).out; if (["minh", "vinh", "toan", "tinhmang", "hong", "luutinh"].includes(a)) return air().play("chuong", 0, 0.4, { r: 0.9 }).out; if (a === "quanghop") return m.play("la", 0, g, { up }).out; if (a === "muckich") return m.play("thitham", 0, 0.4, { up: 0.2 }).out; if (a === "khoan") return m.play("xiet", 0, g, { up }).out; if (a === "tuyet") return m.play("giobuot", 0, g, { up }).out; if (a.startsWith("cot")) return air().play("xuong", 0.05, 0.4, { r: 0.8 }).out; if (k.path === "huyet") return m.play("tim", 0, 0.5, { r: 1.1 }).out; return air().play("go", 0, 0.35, { r: 1.5, len: 0.6 }).out; // dây cung kéo căng
    case "tay": if (a === "chop") return m.play(is("lua") ? "luachay" : "go", 0, g, { r: 0.9, up }).out; if (["nuot", "gam", "doat"].includes(a)) return m.play("hut", 0, 0.4).out; if (a === "vo") return m.play("hu", 0, g, { up }).out; if (a === "chuong" || a === "nui") return air().play("chuong", 0, 0.4, { r: 0.8 }).out; if (a === "latsong") return m.play("datrung", 0, g, { up }).out; if (a === "damcan") return m.play("nuocrut", 0, 0.35, { up }).out; if (a === "trom") return m.play("vai", 0, 0.45, { r: 0.85 }).out; return air().play("tim", 0.04, 0.45, { r: 1.05 }).out; // gồng: gió dồn, tim đập
    case "troi": if (a === "bang" || a === "gai") return m.play("bangnut", 0, g).out; if (a === "luoi") return m.play("dien", 0, g, { up }).out; if (["moc", "chan", "co"].includes(a)) return m.play("go", 0, 0.4, { r: 0.9, len: 1.2 }).play("la", 0, 0.3, { up }).out; if (a === "suon" || a === "cau") return m.play("xuong", 0, 0.4, { r: 0.8 }).play("danut", 0.1, 0.25, { r: 0.7, low: 900 }).out; if (a === "rao") return m.play("chuong", 0, g).out; return m.play("xich", 0, g, { r: 0.9 }).out;
    case "dan": return m.play(a === "ong" || a === "kien" ? "ong" : "doi", 0, 0.4, { r: a === "kien" ? 0.7 : 0.9, up }).out;
    case "khi": if (a === "gam") { const [c, r] = CRY[[k.form?.beast ?? "ho"].flat()[0]]; return m.play(c, 0, g, { r: r * 0.8, up: 0.3, low: 1400 }).out; } if (["khoi", "trang", "mat"].includes(a)) return m.play(k.path === "hon" ? "thitham" : k.path === "bang" ? "giobuot" : "xi", 0, 0.4, { r: 0.85, up }).out; if (a === "lun") return m.play(is("dat") ? "cat" : "thoigian", 0, g, { r: 0.9, up: 0.2 }).out; if (a === "cau" || a === "mieng" || a === "no") return m.play("hut", 0, 0.45).out; if (a === "loc" || a === "chong") return m.play("loc", 0, g, { r: 1.05, up: 0.5 }).out; if (a === "am") return is("set") ? m.play("sam", 0, g, { up }).out : m.play("chuong", 0, 0.35, { r: 0.8 }).out; return air().out;
    case "thu": { const [c, r] = CRY[[k.form?.beast ?? "gau"].flat()[0]]; return m.play(c, 0, g, { r: r * 0.85, up: 0.25, low: 1600 }).out; }
    default: return m.play("gust", 0, g, { r: 0.8, up }).out;
  }
}

/** Thú hoang vồ tới: kêu tiếng của loài mình. `hit`: trúng · `far`: phun từ xa */
export function foeSound(id: string, hit: boolean, far: boolean): Layer[] {
  const [c, r, more] = FOE[id] ?? (["cho", 1] as [Clip, number]), m = new Mix(id, false, 1.6); m.play(c, 0, 0.9, { r, len: 1.5 }); if (more) m.play(more, 0.03, 0.45, { len: 0.9 }); if (far) m.play("xi", 0.05, 0.6, { r: 1.1, len: 0.8 });
  if (hit) m.hit("nen", 0.12, 0.8).hit(far ? "nhot" : "catthit", 0.13, 0.6); else m.hit("vai", 0.12, 0.5); return m.out;
}

export type SfxKind = "gu" | "shield" | "impact" | "move" | "heal" | "victory" | "defeat";
const L = (c: Clip, at: number, g: number, o: Opt = {}): Layer => ({ c, at, g, r: 1, ...o });
/** Tiếng chung: đòn tay, đỡ đòn, trúng đòn, hồi phục, thắng, thua */
export const COMMON: Record<SfxKind, Layer[]> = {
  gu: [L("vai", 0, 0.5, { r: 1.1 }), L("dam", 0.06, 0.8)], move: [L("vai", 0, 0.7, { r: 0.9 }), L("nen", 0.05, 0.5, { r: 1.3, len: 0.3 })],
  shield: [L("giap", 0, 0.45, { len: 0.8 }), L("khien", 0, 0.45)], impact: [L("dam", 0, 0.8), L("nen", 0.02, 0.9)], heal: [L("leng", 0.1, 0.35, { len: 1.6 }), L("chuong", 0, 0.5, { r: 1.2 })],
  victory: [L("gong", 0, 0.9), L("trong", 0, 0.9), L("leng", 0.15, 0.4)], defeat: [L("gong", 0, 0.8, { r: 0.7 }), L("hu", 0.1, 0.5, { r: 0.8, len: 3 }), L("trong", 0, 0.7, { r: 0.8 })],
};
