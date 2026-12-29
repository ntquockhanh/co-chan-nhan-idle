// Hình ở sân đấu võ: ba học viên đủ sáu thế cùng khung, chân dung, nền; đối thủ nào có hình riêng thì dùng đúng hình
import { existsSync, readFileSync } from "node:fs";
import { EXAM_NAMES_CO_NGUYET, RIVAL_OF, SPAR_FOES_CO_NGUYET, SPAR_FOES_GENERIC, STANCE_NAME, type Rival, type Stance } from "../src/data/arena";
import { BOXER_POSES, STANCE_POSE } from "../src/data/arenaArt";
import { FIGHT_POSES } from "../src/data/fightArt";
import { examFoe } from "../src/game/arena";

let bad = 0;
const ok = (yes: boolean, what: string) => { if (!yes) { bad++; console.error("✗ " + what); } };
const at = (f: string) => `src/assets/art/arena/${f}.webp`;
ok(existsSync(at("san-dau")), "Thiếu nền sân đấu");
for (const r of ["mac-bac", "xich-thanh", "phuong-chinh"] as Rival[]) {
  ok(existsSync(at(`${r}/mat`)), `${r}: thiếu chân dung (chạy tools/cat-nhan-vat.py)`);
  for (const pose of BOXER_POSES) {
    const f = at(`${r}/${pose}`), b = existsSync(f) ? readFileSync(f) : null;
    // cùng khung thì đổi thế không nhảy chỗ (trục thân ở giữa, đế giày chạm đáy)
    ok(!!b && b.readUIntLE(24, 3) + 1 === 440 && b.readUIntLE(27, 3) + 1 === 490, `${r}: thế ${pose} phải có và nằm trong khung 440×490`);
  }
}
for (const p of BOXER_POSES) ok((FIGHT_POSES as readonly string[]).includes(p), `Bộ dáng chuẩn không có thế ${p}`);
for (const s of Object.keys(STANCE_NAME) as Stance[]) ok(!!STANCE_POSE[s], `Thế ${s} chưa có hình`);
for (const foes of [SPAR_FOES_CO_NGUYET, SPAR_FOES_GENERIC]) ok(new Set(foes.map((f) => f.look)).size === 3, "Ba đối thủ Giờ võ phải khác hình nhau");
// khảo hạch: người có hình riêng thì gắn đúng, người khác theo bộ dáng chuẩn
const seen = new Set<string>();
for (let week = 0; week < 40; week++) for (let round = 0; round < 3; round++) {
  const f = examFoe({ factionId: "co-nguyet", gender: "nam" }, week, 1, round);
  seen.add(f.name);
  ok(f.human?.look === RIVAL_OF[f.name], `${f.name}: sai hình`);
}
ok(seen.size === EXAM_NAMES_CO_NGUYET.length, "40 tuần phải gặp đủ các đối thủ khảo hạch");
ok(RIVAL_OF["Phương Chính"] === "phuong-chinh" && RIVAL_OF["Học viên họ Bạch"] === undefined, "Tên → hình riêng");
if (bad) process.exit(1);
console.log("OK hình sân đấu võ");
