// Bộ dáng sân đấu, cũng là nhân vật chuẩn của cả game: đủ 5 vực × 2 giới × 30 dáng, chỗ phát chiêu đo cho đủ mọi bộ và theo đúng nhân vật; ai cũng có chân dung
import { existsSync, readFileSync } from "node:fs";
import { REGIONS } from "../src/data/regions";
import { BODY_AT, FIGHT_BACK, FIGHT_POSES, MORE_POSES, drawnPose, fightRear, fightTip, wearFight } from "../src/data/fightArt";
import { onBody } from "../src/screens/main/PoseImg";
import { REFINE_K } from "../src/screens/main/RefineStage";
import TIPS from "../src/data/fightTips.json";

let bad = 0;
const ok = (yes: boolean, what: string) => { if (!yes) { bad++; console.error("✗ " + what); } };
ok(FIGHT_POSES.length === 30, "Phải có 30 dáng");
ok(MORE_POSES.length === 24 && MORE_POSES.every((p) => p.startsWith("s-") || FIGHT_BACK[p] === `s-${p}`), "12 dáng vẽ thêm, dáng nào cũng có bản nhìn từ sau lưng");
for (const r of Object.values(REGIONS)) for (const gender of ["nam", "nu"] as const) {
  const set = `${r.id}-${gender}`;
  ok(set in TIPS, `${set}: chưa đo chỗ phát chiêu`);
  wearFight({ regionId: r.id, gender });
  const sit = `src/assets/art/fight/${set}/ngoi.webp`, b = existsSync(sit) ? readFileSync(sit) : null;
  ok(!!b, `${set}: thiếu dáng ngồi tu luyện`);
  // mười khung cùng cỡ thì không khiếu (SIT_HANDS) mới nằm đúng giữa hai bàn tay
  ok(!!b && b.readUIntLE(24, 3) + 1 === 752 && b.readUIntLE(27, 3) + 1 === 840, `${set}: khung dáng ngồi phải là 752×840`);
  ok(existsSync(`src/assets/art/char/mat-${set}.webp`), `${set}: thiếu chân dung (chạy tools/cat-nhan-vat.py)`);
  for (const k of ["ban-the", "lao-quyen"]) ok(existsSync(`src/assets/art/van-nga/${set}/${k}.webp`), `${set}: thiếu hình phim Vạn Ngã ${k}`);
  for (const pose of FIGHT_POSES) {
    ok(existsSync(`src/assets/art/fight/${set}/${pose}.webp`), `${set}: thiếu ảnh ${pose}`);
    const [x, y] = fightTip(pose);
    ok(Math.abs(x) <= 300 && y >= 0 && y <= 520, `${set}: chỗ phát chiêu ${pose} nằm ngoài người`);
  }
  // dáng vẽ thêm: bộ nào có số đo thì phải có tranh, chưa có thì mượn được dáng cũ
  for (const pose of MORE_POSES) {
    const own = drawnPose(set, pose), drawn = own === pose;
    ok(drawn === pose in TIPS[set as keyof typeof TIPS] && existsSync(`src/assets/art/fight/${set}/${own}.webp`), `${set}: dáng ${pose} không có tranh để vẽ (${own})`);
    ok(own.startsWith("s-") === pose.startsWith("s-"), `${set}: dáng ${pose} mượn nhầm mặt trước, mặt sau (${own})`);
    for (const [x, y] of [fightTip(pose), fightRear(pose)]) ok(Math.abs(x) <= 300 && y >= 0 && y <= 520, `${set}: chỗ tay của ${pose} nằm ngoài người`);
    if (r.id === "nam-cuong") ok(drawn, `${set}: thiếu dáng vẽ thêm ${pose}`);
  }
}
for (const g of ["nam", "nu"]) for (let i = 1; i <= 8; i++) ok(existsSync(`src/assets/art/char/di-${g}-${i}.webp`), `Lễ khai khiếu: thiếu khung bước ${g} ${i}`);
// lòng bàn tay nằm trong khung luyện hóa
for (const at of [BODY_AT.tu.palmL, BODY_AT.tu.palmR]) {
  const { x, y } = onBody(at, REFINE_K);
  ok(x > 5 && x < 95 && y > 5 && y < 95, `Chỗ đặt hiệu ứng ra ngoài khung: ${x.toFixed(0)}, ${y.toFixed(0)}`);
}
const dam = (g: "nam" | "nu") => { wearFight({ regionId: "tay-mac", gender: g }); return fightTip("dam").join(); };
ok(dam("nam") !== dam("nu"), "Đổi nhân vật phải đổi bộ");
if (bad) process.exit(1);
console.log("OK bộ dáng sân đấu");
