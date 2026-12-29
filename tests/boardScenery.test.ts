// Cây và đá trên sân bàn cờ: sân nào cũng đủ rừng và núi, hình nằm gọn trong tờ ảnh và trong khung vẽ của ô
import { readFileSync } from "node:fs";
import { WOOD, type GroundId } from "../src/art/dodgeGround";
import CANH from "../src/assets/art/board/canh.json";

let bad = 0;
const ok = (yes: boolean, what: string) => { if (!yes) { bad++; console.error("✗ " + what); } };
const b = readFileSync("src/assets/art/board/canh.webp"), wide = b.readUIntLE(24, 3) + 1, tall = b.readUIntLE(27, 3) + 1; // khối VP8X: cỡ tờ ảnh
ok(b.toString("latin1", 12, 16) === "VP8X", "canh.webp phải có nền trong");
const grounds: Record<GroundId, true> = { co: true, truc: true, nui: true, vach: true, hoang: true, hang: true };
for (const id of Object.keys(grounds) as GroundId[]) for (const land of ["rung", "nui"] as const) {
  const set = CANH[id]?.[land] ?? []; ok(set.length >= 2, `${id}: ${land} cần ít nhất hai hình (chạy tools/cat-canh.py)`);
  for (const [x, y, w, h] of set) {
    ok(x >= 0 && y >= 0 && x + w <= wide && y + h <= tall, `${id} ${land}: hình lọt ra ngoài tờ ảnh`);
    const big = WOOD.size[1] / CANH.PU; ok(w * big + WOOD.drift * 2 <= WOOD.w && h * big <= WOOD.up + WOOD.foot, `${id} ${land}: hình ${w}×${h} to hơn khung vẽ của ô, sẽ bị xén`);
  }
}
console.log(bad ? `FAIL ${bad} lỗi` : "Sáu sân đủ cây và đá, qua hết"); if (bad) process.exit(1);
