/**
 * Lang triều trên bản đồ: bầy Điện Lang chạy theo các dòng (game/tideShow.ts) tràn về ba làng, lúc cuối Lôi Quan Lang ra mặt.
 * Chỉ để nhìn: số sói, đợt sói và thắng thua vẫn do game/tide.ts tính. Nằm dưới sương nên phải mở chỗ đó mới thấy.
 */
import { Container, Graphics, Sprite, type Texture } from "pixi.js";
import { TIDE_ALARM_SHARE, TIDE_SPEED } from "../data/mapFx";
import { rnd, zap } from "./mapAir";

type Pt = [number, number];
export type TideShow = "bao-dong" | "trieu" | "boss";
/** Bề ngang sói (px tranh); thú vương to hơn hẳn. Sói tới cách làng ngần này thì tan (đánh ở chân tường) */
const WOLF = 11, BOSS = 34, WALL = 12, SPREAD = 13;
/** Tia điện đổi hình mỗi ngần này ms, mỗi lúc ngần này con loé điện */
const ARC_MS = 90, ARCS = 14;
interface Wolf { s: Sprite; r: number; off: number; side: number; v: number; w: number; at: Pt; shown: boolean }

export class MapTide {
  box = new Container();
  private pack = new Container(); private arcs = new Graphics(); private boss = new Container();
  private wolves: Wolf[] = []; private len: number[][];
  private lastArc = 0; private gen = 0; show: TideShow | null = null;

  constructor(private routes: Pt[][]) {
    this.len = routes.map((r) => { let sum = 0; return r.map((q, i) => (sum += i ? Math.hypot(q[0] - r[i - 1][0], q[1] - r[i - 1][1]) : 0)); });
    this.arcs.blendMode = "add";
    this.box.addChild(this.pack, this.boss, this.arcs);
  }

  /** `tex(id)`: hình thú đã nướng sẵn */
  async set(show: TideShow | null, count: number, tex: (id: string) => Promise<Texture>) {
    const gen = ++this.gen;
    this.show = show;
    this.pack.removeChildren().forEach((c) => c.destroy()); this.boss.removeChildren().forEach((c) => c.destroy()); this.wolves = []; this.arcs.clear();
    if (!show || !this.routes.length) return;
    // nguyên tác: Điện Lang thường, trên nữa là Hào / Cuồng Điện Lang, đầu đàn là Lôi Quan Lang
    const [lang, dung, cuong, vua] = await Promise.all(["dien-lang", "dung-dien-lang", "cuong-dien-lang", "loi-quan-lang"].map(tex));
    if (gen !== this.gen || this.box.destroyed) return;
    const n = Math.round(show === "bao-dong" ? count * TIDE_ALARM_SHARE : count);
    for (let i = 0; i < n; i++) {
      const big = i % 31 === 30 ? 1.6 : i % 9 === 8 ? 1.28 : 1, s = new Sprite(big > 1.5 ? cuong : big > 1 ? dung : lang), r = i % this.routes.length;
      s.anchor.set(0.5, 0.8); s.setSize(WOLF * big);
      this.pack.addChild(s);
      this.wolves.push({ s, r, off: rnd(i, 1), side: (rnd(i, 2) - 0.5) * 2 * SPREAD, v: TIDE_SPEED * (show === "bao-dong" ? 0.35 : 0.8 + rnd(i, 3) * 0.5), w: s.scale.x, at: [0, 0], shown: false });
    }
    if (show === "boss") { const s = new Sprite(vua); s.anchor.set(0.5, 0.85); s.setSize(BOSS); this.boss.addChild(s); }
  }

  private along(r: number, s: number): { at: Pt; dx: number; dy: number } {
    const L = this.len[r], R = this.routes[r], i = Math.max(1, L.findIndex((l) => l >= s)), a = R[i - 1], b = R[i], d = L[i] - L[i - 1] || 1, k = (s - L[i - 1]) / d;
    return { at: [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k], dx: (b[0] - a[0]) / d, dy: (b[1] - a[1]) / d };
  }

  draw(now: number, still: boolean) {
    if (!this.show) return;
    const sec = still ? 0 : now / 1000;
    this.wolves.forEach((o, i) => {
      const total = this.len[o.r][this.len[o.r].length - 1] - WALL, go = (o.off * total + sec * o.v) % total, p = this.along(o.r, go), wob = o.side * Math.min(1, (total - go) / 40 + 0.35) + Math.sin(sec * 1.1 + i) * 2;
      o.at = [p.at[0] - p.dy * wob, p.at[1] + p.dx * wob];
      const run = sec * o.v * 0.42 + i;
      o.s.position.set(o.at[0], o.at[1] - Math.abs(Math.sin(run)) * 2.2);
      o.s.rotation = Math.sin(run) * 0.09; o.s.scale.x = p.dx > 0 ? -o.w : o.w; // hình gốc quay sang trái
      o.s.alpha = Math.min(1, go / 30, (total - go) / 14); o.shown = o.s.alpha > 0.5;
    });
    const vua = this.boss.children[0];
    if (vua) { // Lôi Quan Lang đi đầu dòng thứ nhất, tới gần làng thì đi qua đi lại
      const total = this.len[0][this.len[0].length - 1], p = this.along(0, Math.max(0, total - 62 + Math.sin(sec * 0.5) * 26)), right = Math.cos(sec * 0.5) * p.dx > 0;
      this.boss.position.set(p.at[0], p.at[1]); vua.y = -Math.abs(Math.sin(sec * 3)) * 1.5; this.boss.scale.x = right ? -1 : 1;
    }
    if (now - this.lastArc < ARC_MS) return;
    this.lastArc = now; this.arcs.clear();
    const seed = Math.floor(now / ARC_MS), list = this.wolves.filter((o) => o.shown);
    for (let i = 0; i < Math.min(ARCS, list.length); i++) { const { at } = list[Math.floor(rnd(seed, i) * list.length)], a = rnd(seed, i + 30) * 6.28; zap(this.arcs, [at[0], at[1] - 5], [at[0] + Math.cos(a) * 9, at[1] - 5 + Math.sin(a) * 6], seed + i, 2.2, 0.8, 0xaebcff, 0.95); }
    if (vua) for (let i = 0; i < 6; i++) { const { x, y } = this.boss, a = rnd(seed, i + 60) * 6.28, b = a + 1 + rnd(seed, i + 70); zap(this.arcs, [x + Math.cos(a) * 9, y - 14 + Math.sin(a) * 7], [x + Math.cos(b) * 24, y - 14 + Math.sin(b) * 18], seed + i, 4, 1.1, i % 2 ? 0xffffff : 0x9db0ff, 0.95); }
  }
}
