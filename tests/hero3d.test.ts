// Người chơi 3D trên sân bàn cờ: mọi thế đều đứng trên đất, quay đúng hướng, ra đòn liền nhau thì đánh lại từ đầu
const pen = new Proxy({}, { get: () => () => {}, set: () => true }); (globalThis as any).document ??= { createElement: () => ({ getContext: () => pen }) }; // Node không có canvas
import * as THREE from "three";
import { Hero3D, type HeroPose } from "../src/art/hero3d";
let fail = 0; const ok = (c: unknown, m: string) => { if (!c) { fail++; console.log("FAIL", m); } else console.log("ok", m); };
const POSES: HeroPose[] = ["thu", "chay", "luot", "dam", "chuong", "da", "tu", "chieu", "xuyen", "quat", "no", "giang", "van", "ne", "do", "trung", "guc", "thang"], STILL = POSES.filter((p) => p !== "chay" && p !== "luot" && p !== "giang" && p !== "trung");
const where = (h: Hero3D, bone: string) => { h.root.updateMatrixWorld(true); return h.root.getObjectByName(bone)!.getWorldPosition(new THREE.Vector3()); };
const settle = (h: Hero3D, s = 1) => { let busy = true; for (let i = 0; i < s * 60; i++) busy = h.step(1 / 60); return busy; };

for (const pose of POSES) for (const aim of [Math.PI / 2, -Math.PI / 2, 0.4]) {
  const h = new Hero3D(0.012, 0.03); h.aim = aim; h.play(pose);
  let low = 9, high = -9, bad = false;
  for (let i = 0; i < 90; i++) { h.step(1 / 60); const f = Math.min(where(h, "chanT").y, where(h, "chanP").y); low = Math.min(low, f); high = Math.max(high, where(h, "dau").y); if (!Number.isFinite(f)) bad = true; }
  ok(!bad && low > 0 && high < 1.05, `${pose} hướng ${aim.toFixed(1)}: không lún đất, không vọt lên (${low.toFixed(3)} … ${high.toFixed(2)})`);
}
for (const pose of STILL) { const h = new Hero3D(0.012, 0.03); h.play(pose); settle(h); const a = where(h, "chanT").y, b = where(h, "chanP").y; ok(Math.abs(a - b) < 0.02, `${pose}: hai chân cùng chạm đất (${a.toFixed(3)}, ${b.toFixed(3)})`); }
for (const aim of [Math.PI / 2, -Math.PI / 2]) {
  const h = new Hero3D(0.012, 0.03); h.aim = aim; h.play("dam", "1"); settle(h);
  const reach = () => Math.max(...["banT", "banP"].map((b) => where(h, b).x * Math.sign(aim))), out = reach();
  ok(out > 0.25, `đấm về phía địch (${out.toFixed(2)})`);
  h.play("dam", "1"); h.step(1 / 60); ok(reach() > out - 0.02, "cùng nhịp: giữ thế"); h.play("dam", "2"); for (let i = 0; i < 6; i++) h.step(1 / 60); ok(reach() < out - 0.1, "nhịp sau: thu tay đấm lại"); settle(h); ok(reach() > out - 0.02, "rồi lại vươn hết");
}
{ const h = new Hero3D(0.012, 0.03); h.play("thu"); ok(settle(h) === false, "đứng yên lâu: báo chỉ còn thở để sân vẽ thưa lại"); h.play("chay"); ok(settle(h) === true, "đang chạy: vẽ đủ nhịp"); }
for (const aim of [Math.PI / 2, -Math.PI / 2]) { // trúng đòn: khuỵu xuống tại chỗ, không ngả ra sau
  const h = new Hero3D(0.012, 0.03), way = Math.sign(aim); h.aim = aim; h.play("thu"); settle(h); const tall = where(h, "dau").y;
  h.play("trung", "1"); let back = 9; for (let i = 0; i < 40; i++) { h.step(1 / 60); back = Math.min(back, (where(h, "dau").x - where(h, "hong").x) * way); }
  const knee = Math.min(where(h, "ongT").y, where(h, "ongP").y);
  ok(where(h, "dau").y < tall - 0.15 && knee < 0.09, `trúng đòn: thấp xuống, một gối chạm đất (đầu ${tall.toFixed(2)} → ${where(h, "dau").y.toFixed(2)}, gối ${knee.toFixed(3)})`); ok(back > -0.02, `trúng đòn: thân không ngả ra sau (${back.toFixed(3)})`);
  h.play("thu"); settle(h, 2); ok(where(h, "dau").y > tall - 0.03, "rồi đứng dậy lại");
}
for (const pose of POSES) { // vạt áo, tóc, dải đai không cắm xuống đất
  const h = new Hero3D(0.012, 0.03); h.aim = Math.PI / 2; h.play(pose); let low = 9;
  const m = h.root.children.filter((o): o is THREE.SkinnedMesh => o instanceof THREE.SkinnedMesh).at(-1)!, v = new THREE.Vector3(), n = m.geometry.attributes.position.count;
  for (let i = 0; i < 60; i++) { h.step(1 / 60); if (i % 6) continue; h.root.updateMatrixWorld(true); for (let k = 0; k < n; k += 3) low = Math.min(low, m.getVertexPosition(k, v).applyMatrix4(m.matrixWorld).y); }
  ok(low > -0.03, `${pose}: vải không cắm xuống đất (${low.toFixed(3)})`);
}
if (fail) { console.log(fail, "lỗi"); process.exit(1); }
