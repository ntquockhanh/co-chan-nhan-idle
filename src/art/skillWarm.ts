/**
 * Cắt sẵn con rối của các thế sắp dùng (poseFlow) và diễn nháp trước các chiêu người chơi mang theo, trên một tấm vẽ tí hon, rải vào lúc máy rảnh đầu trận: mảnh thú, tay, vảy rồng, khói… được nhuộm màu sẵn, để lần đầu tung chiêu không bị khựng.
 */
import type { PathId } from "../data/paths";
import type { SkillForm } from "../data/skillForms";
import { fightArt, type FightPose } from "../data/fightArt";
import { glowOf } from "./dodgeFx";
import { image } from "./fightImages";
import { drawMotif } from "./inkVfx";
import { art } from "./motifSheet";
import { piecesReady } from "./pieceSheet";
import { castMotif, cueOf, gatherMotif, motifOf, stageOf, type MotifCast, type MotifStage } from "./skillMotif";
import { movesFor } from "./skillPose";

export interface Kit { name: string; form?: SkillForm; path: PathId | null; big: boolean }
const REST = 26, BUDGET = 5, KEYS = [0.08, 0.3, 0.55, 0.85]; // nghỉ giữa hai đợt và mỗi đợt làm tối đa (mili giây) · diễn thử ở mấy điểm của mỗi hình (TỰ ĐẶT)

/** Trả về hàm dừng. `unit`: bề ngang một ô · `squash`: sân dẹt bao nhiêu · `cut`: cắt sẵn con rối của một thế, hướng đang quay hoặc hướng kia (`other`) */
export function rehearse(kit: Kit[], unit: number, squash: number, cut: (pose: FightPose, other: boolean) => void): () => void {
  let off = false, wait = 0; const el = document.createElement("canvas"); el.width = el.height = 32; const g = el.getContext("2d")!, todo: (() => void)[] = [], poses = new Set<FightPose>(["thu", "an", "tu", "chay", "trung", "do"]), from = { x: 0, y: 0 }, hand = { x: 20, y: -60 };
  const ghost = kit.some((k) => motifOf(k.form, k.path) === "quy" || k.path === "hon"); for (const { name, form, path, big } of kit) {
    const m = motifOf(form, path); if (!m || !form) continue; const { ready, strike } = movesFor(m, form, cueOf(form, path)?.act ?? "", name); for (const p of [...ready, ...strike.map(([q]) => q)]) poses.add(p); if (!stageOf(form, path)) continue; const rgb = [1, 3, 5].map((i) => parseInt(form.c.slice(i, i + 2), 16)).join(", ");
    for (const near of m === "tay" ? [true, false] : [false]) {
      const q: MotifCast = { name, m, form, path, color: form.c, rgb, hand, from, to: { x: unit * (near ? 1 : 3), y: 0 }, cells: [], near, big, line: false, lite: false, unit, squash }, nil = () => {};
      const S: Omit<MotifStage, "more"> = { add: (_, __, draw) => { for (const k of KEYS) todo.push(() => { g.save(); draw(g, k); g.restore(); }); }, hit: nil, glow: nil, bit: nil, at: nil, slice: nil, body: nil, me: nil, shove: nil, foe: nil, soul: nil, bulk: () => ({ w: 70, h: 56 }), room: () => ({ w: 900, h: 660 }), look: (pose) => { if (pose) void image(fightArt(pose)).decode().catch(() => {}); return null; }, onBody: nil, pose: (_, __, p) => { poses.add(p); }, palm: () => hand, reach: nil, bare: nil, stand: () => ({ tip: hand, rear: hand, face: 1, back: false }), dusk: nil, flash: nil, quake: nil, warp: nil };
      try { gatherMotif(q, S, 900); castMotif(q, S); } catch { /* diễn nháp hỏng thì thôi, lúc đánh thật vẫn vẽ như thường */ }
      if (big) todo.push(() => drawMotif(g, "tran", glowOf(path), 20, 20, 0.5)); // trận đồ dưới chân của sát chiêu
      if (form.v?.includes("lua")) todo.push(() => { art("bienlua", form.c); });
    }
  }
  todo.unshift(...[false, true].flatMap((other) => [...poses].map((p) => () => cut(p, other)))); // thế của các chiêu mang theo: cắt trước tiên
  const run = () => { if (off) return; if (!piecesReady(ghost)) { wait = window.setTimeout(run, 120); return; } const t0 = performance.now(); while (todo.length && performance.now() - t0 < BUDGET) { try { todo.shift()!(); } catch { /* như trên */ } } if (todo.length) wait = window.setTimeout(run, REST); };
  wait = window.setTimeout(run, 350); return () => { off = true; clearTimeout(wait); };
}
