// Rồng, rắn, rết, hạc, chim ghép từ bộ phận rời: tờ hình đúng khung, đường bay không ngoặt gãy thân, lưng luôn ở trên, đớp đúng đích
import { readFileSync } from "node:fs";
import "./imageStub";
import { planBird } from "../src/art/skillBird";
import { motifOf, stageOf, type MotifCast } from "../src/art/skillMotif";
import { plan, track, type Dot } from "../src/art/skillSerpent";
import { GU_FORMS, MOVE_FORMS } from "../src/data/skillForms";
let fail = 0; const ok = (c: unknown, m: string) => { if (!c) { fail++; console.log("FAIL", m); } else console.log("ok", m); };
const b = readFileSync("src/assets/art/fx/xuong.webp"), W = b.readUIntLE(24, 3) + 1, H = b.readUIntLE(27, 3) + 1, meta = JSON.parse(readFileSync("src/assets/art/fx/xuong.json", "utf8")) as Record<string, number[]>;
ok(b.toString("ascii", 12, 16) === "VP8X" && Object.values(meta).every(([x, y, w, h, px, py]) => x + w <= W && y + h <= H && px >= -2 && px <= w + 2 && py >= -2 && py <= h + 2), "mọi bộ phận và khớp nằm trong tờ hình");
ok(["rong", "ran", "ret"].every((k) => meta[`${k}-than`] && meta[`${k}-dau`]) && ["truoc-tren", "truoc-duoi", "sau-tren", "sau-duoi", "hac-canh", "hac-minh", "hac-co", "hac-dau", "hac-chan", "chim-minh"].every((k) => meta[k]), "đủ thân, đầu, bốn khúc chân rồng, cánh cổ chân hạc");

const U = 58, dirs = Array.from({ length: 6 }, (_, i) => (i * Math.PI) / 3), forms = { ...GU_FORMS, ...MOVE_FORMS };
const cast = (name: string, a: number, far: number): MotifCast => { const from = { x: 500, y: 300 }, form = forms[name]; return { m: motifOf(form, null)!, form, color: form.c, rgb: "1, 2, 3", hand: from, from, to: { x: from.x + Math.cos(a) * U * far, y: from.y + Math.sin(a) * U * far * 0.74 }, cells: [], near: far === 1, big: name in MOVE_FORMS, line: false, lite: false, unit: U, squash: 0.74 }; };
const long = Object.keys(forms).filter((n) => forms[n].f === "rong"), birds = Object.keys(forms).filter((n) => forms[n].f === "chim");
ok(long.length >= 11 && birds.length === 4, `${long.length} chiêu thân dài, ${birds.length} chiêu chim`);
{ let sharp = 0, belly = 0, miss = 0, bad = 0, n = 0; // thử mọi chiêu, sáu hướng, xa gần
  for (const name of long) for (const a of dirs) for (const far of [1, 3, 5]) { const q = cast(name, a, far), many = Math.min(2, q.form!.n ?? 1), kind = q.m === "rong" ? "rong" : (q.form!.v ?? "").includes("ret") ? "ret" : "ran";
    for (let i = 0; i < many; i++) { const c = plan(q, kind, i, many), at = c.way.at(c.bite); n++;
      if (!(c.start > 0 && c.start < c.bite && c.bite <= c.end && Number.isFinite(c.long) && c.long > U * 3)) bad++;
      if (Math.hypot(at.x - q.to.x, at.y - q.to.y + U * 0.5) > U * 0.75 + c.half * 0.5) miss++;
      let old: number | null = null; for (let s = 6; s < c.end - 6; s += 6) { const p = c.way.at(s - 5), e = c.way.at(s + 5), dir = Math.atan2(e.y - p.y, e.x - p.x), d = c.way.at(s); if (![d.x, d.y, d.roll].every(Number.isFinite) || d.roll < 0 || d.roll > 1) bad++;
        if (old != null) { const turn = Math.abs(((dir - old + Math.PI * 3) % (Math.PI * 2)) - Math.PI); if (turn > 0.75) sharp++; } old = dir; if (s > c.end * 0.04 && Math.cos(dir) * (1 - 2 * d.roll) < -0.62) belly++; } } }
  ok(!bad, `đường bay hợp lệ (${n} lần thử)`); ok(!miss, `đầu luôn đi trúng chỗ con thú đứng (lệch ${miss})`); ok(!sharp, `không chỗ nào ngoặt gãy thân (${sharp})`); ok(!belly, `lưng luôn ở trên, không con nào bay ngửa bụng (${belly})`); }
{ const line = (pts: [number, number][]) => pts.map(([x, y]): Dot => ({ x, y, z: 1, w: 0 })), t = track(line([[0, 0], [100, 0], [100, 100], [0, 100]]), 10); ok(t.mark.length === 4 && t.mark.every((m, i) => !i || m > t.mark[i - 1]) && Math.abs(t.mark[3] - t.len) < 1e-6, "mốc trên đường xếp đúng thứ tự"); ok(t.at(20).roll < 0.02 && t.at(t.len - 20).roll > 0.98, "quay đầu bay ngược lại thì thân lật cho lưng ở trên"); const far = t.at(t.len + 50); ok(far.x < -30, "quá cuối đường thì đi thẳng tiếp"); }
{ let off = 0; for (const name of birds) for (const a of dirs) for (const far of [1, 3, 5]) { const q = cast(name, a, far), kind = name === "Hạc Giao Cảnh" ? "hac" : name === "Lôi Điểu" ? "loi" : name === "Cực Quang Điểu" ? "quang" : "bang", pl = planBird(q, kind), end = pl.way.at(pl.way.len); if (kind === "hac" ? Math.abs(Math.abs(end.x - q.to.x) - U * 1.55) > 12 : Math.hypot(end.x - q.to.x, end.y - q.to.y) > U * 1.4) off++; } ok(!off, "chim lao trúng đích, hạc đậu ngay bên cạnh địch để vươn cổ"); }
{ const all = [...long, ...birds].map((n) => stageOf(forms[n], null)); ok(all.every((t) => t && t.gather >= 800 && t.land >= 500 && t.hold > t.land + 400 && t.hold < 4000) && stageOf(forms["Nguyệt Quang"], "nguyet") === null, "chiêu có con vật diễn đủ lâu để nhìn rõ, chiêu thường thì như cũ"); }
console.log(fail ? `${fail} lỗi` : "skillRig: qua hết"); if (fail) process.exit(1);
