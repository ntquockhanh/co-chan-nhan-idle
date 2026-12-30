// Đổi thế theo khớp xương: đủ khớp cho mọi dáng, đi liền mạch, đầu và bàn tay không dài ra ngắn lại
import { PoseFlow, between, bonesOf, type Bones } from "../src/art/poseFlow";
import { FIGHT_POSES, MORE_POSES, fightBones, wearFight, type FightPose } from "../src/data/fightArt";

const ok = (c: unknown, m: string) => { if (!c) throw new Error("SAI: " + m); }, far = (a: Bones, b: Bones) => Math.max(...a.map((p, i) => Math.hypot(p[0] - b[i][0], p[1] - b[i][1])));
const SETS = ["bac-nguyen", "dong-hai", "nam-cuong", "tay-mac", "trung-chau"].flatMap((regionId) => (["nam", "nu"] as const).map((gender) => ({ regionId, gender }) as Parameters<typeof wearFight>[0]));
let pairs = 0;
for (const who of SETS) {
  wearFight(who); const rest = new Map<string, Bones>(); for (const p of [...FIGHT_POSES, ...MORE_POSES, "ban-the"] as (FightPose | "ban-the")[]) { const n = fightBones(p); ok(n?.length === 32 && n.every(Number.isFinite), `${who.regionId}-${who.gender}: dáng ${p} có đủ 16 khớp`); rest.set(p, bonesOf(n!)); }
  const A = rest.get("thu")!; for (const [p, B] of rest) {
    ok(far(between(A, B, 0), A) < 1.5 && far(between(A, B, 1), B) < 1.5, `thu → ${p}: đầu và cuối đúng hai thế`); pairs++;
    for (const u of [0.25, 0.5, 0.75]) { const S = between(A, B, u); for (const [a, b, L] of [[0, 1, 48], [4, 17, 38], [7, 18, 38]]) ok(Math.abs(Math.hypot(S[a][0] - S[b][0], S[a][1] - S[b][1]) - L) < 0.1, `thu → ${p}: đầu, bàn tay giữ nguyên cỡ`); }
  }
  // đang dở động tác mà đổi thế khác thì đi tiếp từ chỗ đang đứng, không nhảy
  const doll = (p: string) => ({ rest: rest.get(p)!, fore: 0, w: 1, h: 1, layers: [], hides: [0, 0] }) as unknown as Parameters<PoseFlow["go"]>[0], f = new PoseFlow(), hip = (t: number) => f.at(t)[16];
  f.go(doll("thu"), "ve", 0); f.go(doll("rut"), "lay", 100); const before = hip(200); f.go(doll("chem"), "danh", 200); const after = hip(200); ok(Math.hypot(before[0] - after[0], before[1] - after[1]) < 0.5, "đổi giữa chừng không nhảy chỗ"); f.go(doll("thu"), "ve", 600); ok(f.still(2000) && far(f.at(2000), rest.get("thu")!) < 1.5, "cuối cùng về đúng thế thủ");
}
console.log(`poseFlow: ${SETS.length} nhân vật, ${pairs} lượt đổi thế, qua hết`);
