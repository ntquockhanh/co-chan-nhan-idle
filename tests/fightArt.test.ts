// Bộ dáng sân đấu: đủ 5 vực × 2 giới × 30 dáng, chỗ phát chiêu đo cho đủ mọi bộ và theo đúng nhân vật
import { existsSync } from "node:fs";
import { REGIONS } from "../src/data/regions";
import { FIGHT_POSES, fightTip, wearFight } from "../src/data/fightArt";
import TIPS from "../src/data/fightTips.json";

let bad = 0;
const ok = (yes: boolean, what: string) => { if (!yes) { bad++; console.error("✗ " + what); } };
ok(FIGHT_POSES.length === 30, "Phải có 30 dáng");
for (const r of Object.values(REGIONS)) for (const gender of ["nam", "nu"] as const) {
  const set = `${r.id}-${gender}`;
  ok(set in TIPS, `${set}: chưa đo chỗ phát chiêu`);
  wearFight({ regionId: r.id, gender });
  for (const k of ["ban-the", "lao-quyen"]) ok(existsSync(`src/assets/art/van-nga/${set}/${k}.webp`), `${set}: thiếu hình phim Vạn Ngã ${k}`);
  for (const pose of FIGHT_POSES) {
    ok(existsSync(`src/assets/art/fight/${set}/${pose}.webp`), `${set}: thiếu ảnh ${pose}`);
    const [x, y] = fightTip(pose);
    ok(Math.abs(x) <= 300 && y >= 0 && y <= 520, `${set}: chỗ phát chiêu ${pose} nằm ngoài người`);
  }
}
const dam = (g: "nam" | "nu") => { wearFight({ regionId: "tay-mac", gender: g }); return fightTip("dam").join(); };
ok(dam("nam") !== dam("nu"), "Đổi nhân vật phải đổi bộ");
if (bad) process.exit(1);
console.log("OK bộ dáng sân đấu");
