/**
 * Màn trận tự né đòn: kéo trên sân (hoặc phím mũi tên / WASD) để chạy, đứng yên thì tự thôi động Cổ; nút dưới sân: sát chiêu, Cổ khống chế, hồi máu, túi (mở túi thì trận dừng); góc trên: bỏ chạy, dừng.
 * Luật và mô phỏng nằm ở combat/dodge.ts; ở đây chỉ vẽ và nhận thao tác. Kết quả trả về như ManualBattle.
 */
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type { Character, Progress } from "../../game/types";
import type { BattleResult, EnemyDef, PlayerAction } from "../../combat/battle";
import { createDodge, DASH_CD, FAR_MULT, GUARD_CD, GUARD_PIERCED, GUARD_TIME, HIDE_CD, HIDE_ESCAPE, HIDE_TIME, PANIC, SCOUT_EARLY, fieldFor, INTERRUPT_CD, LEAD_CD, NEAR, NEAR_MULT, OPEN_MULT, FOE_R, HERO_R, HIT_RATE, LOCK_AT, LOW_HP, FOLLOW_CHANCE, STAND_LONG, spitAngles, SPIT_R, STAGGER, STEP, TIME_LIMIT, type Actor, type DodgeSession, type Field, type Tool } from "../../combat/dodge";
import { playBattleSfx } from "../../combat/battleSfx";
import { counterMult, pathTrait, STATUS_LABEL } from "../../data/pathTraits";
import { beastTrait, dangerOf, type Danger } from "../../data/beastTraits";
import { BEAST_ART } from "../../data/beastArt";
import { createFx, type DodgeFx } from "../../art/dodgeFx";
import { iceOf } from "../../art/dodgeRich";
import { moveIcons } from "../../art/moveIcons";
import { useFx } from "../../game/fxLevel";
import { drawMotes, groundOf, paintGround, stripOf, type GroundId } from "../../art/dodgeGround";
import { FRAME_H, HERO_H, HIP, stanceOf } from "../../art/dodgePose";
import { FIGHT_ART } from "../../data/fightArt";
import { image, ready, warmFight } from "../../art/fightImages";
import { guArtOf } from "../../data/guArt";
import { itemArtOf } from "../../data/itemArt";
import { UiIcon, type UiIconName } from "../../art/uiIcons";
import { FirstScene, HelpTip } from "./Help";
import { HpBar, statusText } from "./ManualBattle";

const STICK = 46;        // kéo chừng này điểm ảnh là chạy hết tốc độ
const HUD_EVERY = 6;     // số khung hình giữa hai lần vẽ lại thanh máu, nút
const WIN_WAIT_MS = 1300;
const RED = "196, 40, 28";
const BEAST_ZOOM = 0.8;   // cỡ thú so với hình trên bản đồ
const SEE_THROUGH = 0.45; // thú che nhân vật đứng phía sau thì mờ còn chừng này
const FALL_TIME = 0.6;    // giây thú gục tan dần
const SLOTS = 6, SLOTS_WIDE = 10, WIDE_PX = 760; // số ô ở hàng nút (kể cả nút Túi): điện thoại, màn hình rộng
const TOOLS: { kind: Tool; label: string; key: string; hot: string }[] = [ // cụm nút nổi ở góc phải: Cổ di chuyển, phòng thủ, ẩn thân
  { kind: "an", label: "Ẩn thân", key: "g", hot: "G" }, { kind: "ho", label: "Hộ thể", key: "f", hot: "F" }, { kind: "luot", label: "Lướt", key: " ", hot: "␣" },
];
const HEAD_PX = 84, FOOT_PX = 86; // chỗ thanh khí huyết, hàng nút đè lên sân
const KEYS: Record<string, [number, number]> = { ArrowLeft: [-1, 0], a: [-1, 0], ArrowRight: [1, 0], d: [1, 0], ArrowUp: [0, -1], w: [0, -1], ArrowDown: [0, 1], s: [0, 1] };

/** Bóng trắng của một hình (chớp sáng lúc trúng đòn), làm một lần cho mỗi hình */
const whites = new Map<HTMLImageElement, HTMLCanvasElement>();
function whiteOf(img: HTMLImageElement) {
  let el = whites.get(img);
  if (!el) {
    el = document.createElement("canvas"); el.width = img.naturalWidth; el.height = img.naturalHeight;
    const g = el.getContext("2d")!;
    g.drawImage(img, 0, 0); g.globalCompositeOperation = "source-in"; g.fillStyle = "#fffdf0"; g.fillRect(0, 0, el.width, el.height);
    whites.set(img, el);
  }
  return el;
}

/** Chiều cao hình con thú trên sân */
function heightOf(f: Actor) {
  const art = BEAST_ART[f.id], img = art && image(art.src);
  return img && ready(img) ? (art.w * BEAST_ZOOM * img.naturalHeight) / img.naturalWidth : 127;
}
/** Giữa thân con thú trên hình: chiêu nhắm vào đây (thú cao thấp khác nhau) */
const bodyY = (f: Actor) => f.y + FOE_R * 0.6 - heightOf(f) * 0.48;

/** Vùng đỏ báo trước đòn: đậm dần, khoá hướng thì viền sáng, mũi tên chạy theo hướng lao */
function drawTelegraph(g: CanvasRenderingContext2D, f: Actor, time: number) {
  if (f.phase !== "ngam" || f.t < 0 || f.slide) return; // đang vọt sang sườn thì chưa có hướng
  const k = f.t / f.dur, locked = k > LOCK_AT;
  const lane = (len: number, half: number, round = false) => {
    const area = () => { g.beginPath(); g.moveTo(0, -half); g.lineTo(len, -half); if (round) g.arc(len, 0, half, -Math.PI / 2, Math.PI / 2); else g.moveTo(len, half); g.lineTo(0, half); };
    const q = g.createLinearGradient(0, 0, len, 0);
    q.addColorStop(0, `rgba(${RED}, ${locked ? 0.62 : 0.34})`); q.addColorStop(1, `rgba(${RED}, ${locked ? 0.34 : 0.1})`);
    g.fillStyle = q; if (round) { area(); g.fill(); } else g.fillRect(0, -half, len, half * 2);
    g.fillStyle = `rgba(${RED}, .4)`; g.fillRect(0, -half, len * k, half * 2);
    g.strokeStyle = locked ? "rgba(255, 214, 180, .95)" : `rgba(${RED}, .8)`; g.lineWidth = locked ? 4 : 2.5;
    area(); g.stroke();
    g.strokeStyle = `rgba(255, 226, 200, ${locked ? 0.75 : 0.35})`; g.lineWidth = half * 0.13;
    for (let x = ((time * 260) % 110) + 30; x < len; x += 110) { g.beginPath(); g.moveTo(x - half * 0.35, -half * 0.55); g.lineTo(x, 0); g.lineTo(x - half * 0.35, half * 0.55); g.stroke(); }
  };
  g.save(); g.translate(f.x, f.y); g.rotate(f.ang);
  if (f.attack === "lao") lane(f.reach, FOE_R, f.reach < 1000);
  else if (f.attack === "vo") lane(f.reach, FOE_R, true); // cuối vệt tròn đúng bằng thân thú lúc dừng
  else if (f.attack === "phun") for (const a of spitAngles(f)) { g.save(); g.rotate(a); lane(1000 * k, SPIT_R); g.restore(); }
  g.restore();
}

interface Scene { d: DodgeSession; fx: DodgeFx; ground: HTMLCanvasElement | null; groundId: GroundId; won: boolean; end: number; shield: boolean; stick: { x: number; y: number } | null; danger: Danger | null }
function draw(g: CanvasRenderingContext2D, { d, fx, ground, groundId, won, end, shield, stick, danger }: Scene) {
  const { w, field } = d, h = w.hero, st = stanceOf(w, won, bodyY(w.aim));
  if (ground) g.drawImage(ground, 0, 0, field.w, field.h);
  g.save();
  const sh = fx.shake();
  if (sh) g.translate(sh[0], sh[1]);
  g.save(); g.beginPath(); g.rect(0, field.top - 26, field.w, field.h); g.clip();
  if (!end) for (const f of w.foes) drawTelegraph(g, f, w.time);
  if (!end) for (const k of w.circles) if (k.t > 0) {
    const q = Math.min(1, k.t / k.dur);
    g.fillStyle = `rgba(${RED}, .3)`; g.beginPath(); g.arc(k.x, k.y, k.r, 0, 7); g.fill();
    g.fillStyle = `rgba(${RED}, .42)`; g.beginPath(); g.arc(k.x, k.y, k.r * q, 0, 7); g.fill();
    g.strokeStyle = q > LOCK_AT ? "rgba(255, 214, 180, .95)" : `rgba(${RED}, .85)`; g.lineWidth = 4; g.beginPath(); g.arc(k.x, k.y, k.r, 0, 7); g.stroke();
    g.setLineDash([16, 12]); g.lineDashOffset = -w.time * 60; g.lineWidth = 2.5; g.beginPath(); g.arc(k.x, k.y, k.r * 0.72, 0, 7); g.stroke(); g.setLineDash([]);
  }
  g.restore();
  // vòng áp sát quanh con thú: đứng trong vòng thì đánh đau hơn
  if (!end) {
    const f = w.foes[0], inside = d.range() === "gan";
    g.save(); g.setLineDash([10, 14]); g.lineWidth = inside ? 4 : 2.5; g.strokeStyle = inside ? "rgba(255, 212, 94, .9)" : "rgba(255, 240, 205, .38)";
    g.beginPath(); g.arc(f.x, f.y, NEAR, 0, 7); g.stroke(); g.restore();
  }
  fx.under(g, h, field);
  fx.light(g, w.shots);
  // vòng chân: chỗ này chạm vùng đỏ là trúng đòn
  if (!end) for (const f of w.foes) if (f.phase === "lao" || (f.phase === "ngam" && f.t > 0 && (f.attack === "lao" || f.attack === "vo"))) { g.fillStyle = `rgba(${RED}, .22)`; g.strokeStyle = `rgba(${RED}, .9)`; g.lineWidth = 3.5; g.beginPath(); g.arc(f.x, f.y, FOE_R, 0, 7); g.fill(); g.stroke(); } // thân thú lúc lao: hai vòng đụng nhau là trúng
  g.fillStyle = "rgba(20, 60, 58, .28)"; g.strokeStyle = "rgba(170, 246, 226, .95)"; g.lineWidth = 3.5; g.beginPath(); g.arc(h.x, h.y, HERO_R, 0, 7); g.fill(); g.stroke();

  const fall = won ? Math.min(1, end / FALL_TIME) : 0; // thú gục: chớp trắng, xẹp xuống rồi tan
  const foe = (f: Actor) => {
    if (fall >= 1) return;
    const art = BEAST_ART[f.id], img = art && image(art.src);
    if (!img || !ready(img)) return;
    const wd = art.w * BEAST_ZOOM, ht = (wd * img.naturalHeight) / img.naturalWidth, aim = f.phase === "ngam" && f.t > 0 ? Math.min(1, f.t / f.dur) : 0;
    // lùi lấy đà lúc ngắm, vươn dài lúc lao, thở nhẹ lúc đi
    const sx = f.phase === "lao" ? 1.14 : 1 + aim * 0.08, sy = f.phase === "lao" ? 0.92 : 1 - aim * 0.1 + (f.phase === "di" ? Math.sin(w.time * 5 + f.y) * 0.018 : 0) - fall * 0.35;
    const hitNow = f === w.aim, sway = fx.beast.sway(f, w.time);
    const bx = f.x - Math.cos(f.ang) * aim * 18 + (aim > LOCK_AT ? Math.sin(w.time * 70) * 2.5 : 0), by = f.y - Math.sin(f.ang) * aim * 18 + FOE_R * 0.6;
    const put = (x: number, y: number, a: number, src: HTMLImageElement | HTMLCanvasElement = img) => { g.save(); g.globalAlpha = a; g.translate(x, y - sway.lift); g.rotate(sway.rot); if (hitNow) { g.rotate(fx.knock()); g.scale(1, 1 - fx.squash() * 0.3); } g.scale(f.face > 0 ? -sx : sx, sy); g.drawImage(src, -wd / 2, -ht, wd, ht); g.restore(); };
    if (danger && !fall) fx.beast.menace(g, f, ht, danger, w.time);
    if (f.phase === "lao") for (const n of [3, 2, 1]) put(bx - Math.cos(f.ang) * n * 42, by - Math.sin(f.ang) * n * 42, 0.36 - n * 0.09);
    const hides = h.y < f.y && f.y - h.y < ht && Math.abs(h.x - f.x) < wd / 2 + HERO_R;
    put(bx, by, (hides ? SEE_THROUGH : f.phase === "choang" || w.foeStun > 0 ? 0.7 : 1) * (1 - fall));
    const ice = fx.frost(f);
    if (ice > 0.02 && !fall) { // băng bám từ chân lên
      const top = by - sway.lift - ht * Math.min(1, ice * 1.1);
      g.save(); g.beginPath(); g.rect(bx - wd, top, wd * 2, by - top + 30); g.clip(); put(bx, by, 0.9, iceOf(img)); g.restore();
      for (let i = 0; i < 7; i++) { const x = bx + (i / 6 - 0.5) * wd * 0.8, z = (16 + ((i * 29) % 22)) * ice; g.fillStyle = i % 2 ? "rgba(214, 244, 255, .92)" : "rgba(150, 212, 248, .92)"; g.beginPath(); g.moveTo(x - z * 0.32, by + 4); g.lineTo(x + (i - 3) * 2, by - z * 1.5); g.lineTo(x + z * 0.32, by + 4); g.fill(); }
    }
    if (fall) { put(bx, by, 0.7 * (1 - fall), whiteOf(img)); return; }
    if (f === w.aim && fx.foeFlash()) put(bx, by, 0.75, whiteOf(img));
    if (f.phase === "choang" || w.foeStun > 0) {
      for (let i = 0; i < 4; i++) { const a = w.time * 5 + i * 1.57; g.fillStyle = "#ffe38a"; g.beginPath(); g.arc(f.x + Math.cos(a) * 38, by - ht - 6 + Math.sin(a) * 11, 5, 0, 7); g.fill(); }
      text(g, field, "Choáng", f.x, by - ht - 26, 26, "#ffe38a");
    }
  };
  const hero = () => {
    const img = image(FIGHT_ART[st.pose]);
    if (!ready(img)) return;
    const z = HERO_H / FRAME_H, wd = img.naturalWidth * z, ht = img.naturalHeight * z, run = st.pose === "chay" || st.pose === "s-chay";
    g.save(); g.translate(st.x, st.y + (run ? Math.abs(Math.sin(w.time * 14)) * -6 : 0)); g.scale(st.face, run || h.cast > 0 ? 1 : 1 + Math.sin(w.time * 3.4) * 0.012); g.translate(0, -HIP); g.rotate(st.lean); g.translate(0, HIP);
    if (h.dash > 0) for (const n of [3, 2, 1]) { g.globalAlpha = 0.34 - n * 0.08; g.drawImage(img, -wd / 2 - st.face * Math.cos(h.go) * n * 26, -ht - Math.sin(h.go) * n * 26, wd, ht); } // bóng kéo theo lúc lướt
    g.globalAlpha = w.hide > 0 ? 0.35 : 1;
    g.drawImage(img, -wd / 2, -ht, wd, ht);
    if (h.hurt > 0.24) { g.globalAlpha = 0.6; g.drawImage(whiteOf(img), -wd / 2, -ht, wd, ht); }
    g.restore();
    if (h.stun > 0) text(g, field, "Choáng", h.x, h.y - 130, 26, "#ffb09a");
  };
  [...w.foes.map((f) => ({ y: f.y, go: () => foe(f) })), { y: h.y, go: hero }].sort((a, b) => a.y - b.y).forEach((x) => x.go());
  if (shield) fx.dome(g, h, w.time);
  for (const b of w.shots) if (b.delay <= 0) fx.shot(g, b, st.tip, st.to.x, st.to.y, w.aim.y - 30, w.time);
  if (!end) for (const k of w.spits) fx.beast.spit(g, k, w.foes[0].id, SPIT_R, w.time);
  if (!end) for (const c of w.circles) if (c.t > 0) fx.beast.falling(g, c, w.foes[0], heightOf(w.foes[0]), w.time);
  drawMotes(g, groundId, field, w.time);
  fx.over(g, field);
  if (!end) fx.beast.names(g, heightOf, (t, x, y, size, color) => text(g, field, t, x, y, size, color));
  const TONE = { foe: "#fff8e4", crit: "#ffd45e", hurt: "#ff8b74", good: "#9df5dc", note: "#efe2c2" };
  for (const f of w.floats) {
    const pop = f.t < 0.12 ? 1.5 - f.t * 4.2 : 1; // bật to rồi thu lại
    g.globalAlpha = Math.min(1, (1.1 - f.t) * 2.5);
    text(g, field, f.text, f.x, f.y - f.t * 46, (f.tone === "note" ? 24 : f.tone === "crit" ? 54 : 38) * (f.tone === "note" ? 1 : pop), TONE[f.tone]);
  }
  g.globalAlpha = 1;
  g.restore();
  if (stick) { g.strokeStyle = "rgba(255, 250, 230, .5)"; g.fillStyle = "rgba(20, 16, 14, .18)"; g.lineWidth = 4; g.beginPath(); g.arc(stick.x, stick.y, 62, 0, 7); g.fill(); g.stroke(); }
}
/** Chữ viền tối, không tràn khỏi sân */
function text(g: CanvasRenderingContext2D, field: Field, t: string, x: number, y: number, size: number, color: string) {
  g.font = `800 ${size}px "Be Vietnam Pro", system-ui, sans-serif`; g.textAlign = "center";
  const half = Math.min(field.w / 2 - 16, g.measureText(t).width / 2 + 10), cx = Math.max(half, Math.min(field.w - half, x)), cy = Math.max(field.top - 60, y);
  g.lineWidth = Math.max(5, size * 0.17); g.lineJoin = "round"; g.strokeStyle = "rgba(28, 18, 14, .9)";
  g.strokeText(t, cx, cy, field.w - 32); g.fillStyle = color; g.fillText(t, cx, cy, field.w - 32);
}

export default function DodgeBattle({ c, p, enemy, onFinish, onCancel }: { c: Character; p: Progress; enemy: EnemyDef; onFinish: (r: BattleResult) => void; onCancel: () => void }) {
  const ref = useRef<DodgeSession | null>(null);
  // sân phủ kín màn hình lúc vào trận; xoay máy giữa trận thì cả sân thu lại cho vừa
  const danger = dangerOf(enemy, p.rank);
  if (!ref.current) ref.current = createDodge(c, p, enemy, Math.random, fieldFor(window.innerWidth, window.innerHeight, HEAD_PX, FOOT_PX));
  const d = ref.current, F = d.field;
  const [groundId] = useState(() => groundOf(c, p, enemy.id));
  const level = useFx(), [fx] = useState(() => createFx(matchMedia("(prefers-reduced-motion: reduce)").matches, level));
  const canvas = useRef<HTMLCanvasElement>(null);
  const drag = useRef<{ id: number; x: number; y: number; dx: number; dy: number } | null>(null);
  const keys = useRef(new Set<string>());
  const dir = useRef({ x: 0, y: 0 }); // hướng đang chạy, để lướt theo
  const [state, setState] = useState<"cho" | "danh" | "dung" | "tui" | "chu">("cho"); // chờ vào trận · đang đánh · tạm dừng · đang mở túi · đang chọn Cổ chủ công (trận cũng dừng)
  const [food, setFood] = useState<string | null>(null); // món hồi máu đã chọn cho ô nhanh
  const [front, setFront] = useState<string | null>(null); // chiêu / Cổ vừa chọn trong túi, đưa ra hàng nút
  const [, setTick] = useState(0);
  const v = d.view(), done = d.done(), r = done ? d.result() : null;
  const won = r?.outcome === "win";

  useEffect(() => { warmFight(stripOf(groundId), enemy.id); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const ground = useRef<{ key: string; el: HTMLCanvasElement } | null>(null); // nền đã vẽ, giữ qua các lần dừng / mở túi

  useEffect(() => {
    let raf = 0, last = performance.now(), acc = 0, end = 0, frame = 0, shots = 0, taken = 0;
    const strip = image(stripOf(groundId));
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      const el = canvas.current, g = el?.getContext("2d");
      if (!el || !g) return;
      const dt = Math.min(0.1, (now - last) / 1000); last = now;
      acc = state === "danh" && !fx.frozen() ? acc + dt : 0;
      const k = drag.current;
      let x = k ? k.dx / STICK : 0, y = k ? k.dy / STICK : 0;
      for (const q of keys.current) { x += KEYS[q][0]; y += KEYS[q][1]; }
      dir.current = { x, y };
      for (; acc >= STEP && !d.done(); acc -= STEP) d.step({ x, y });
      if (state === "danh" && !d.done()) fx.beast.watch(d.w, dt, heightOf, danger);
      if (d.w.cues.length) { const st = stanceOf(d.w, false, bodyY(d.w.aim)); for (const cue of d.w.cues) fx.onCue(cue, st, d.w.aim, d.w.foes, cue.type === "cast" && !cue.fail ? moveIcons(p, cue.name) : []); }
      d.w.cues.length = 0;
      if (d.done()) {
        if (!end && d.result().outcome === "win") fx.fall(d.w.foes[0].x, d.w.foes[0].y - 30);
        end += dt;
        for (const f of d.w.floats) f.t += dt;
        d.w.floats = d.w.floats.filter((f) => f.t < 1.1);
      }
      if (state === "danh") {
        fx.tick(dt, d.w.hero);
        if (d.w.hero.moving && !end) fx.dust(d.w.hero.x, d.w.hero.y, false, d.w.hero.go);
        if (!end) for (const f of d.w.foes) if (f.phase === "lao") fx.dust(f.x, f.y + 20, true, f.ang);
      }
      if (d.w.shots.length > shots) playBattleSfx("gu");
      if (d.w.taken > taken) playBattleSfx("impact");
      shots = d.w.shots.length; taken = d.w.taken;
      const scale = Math.min(1.7, (el.clientWidth * (window.devicePixelRatio || 1)) / F.w) || 1, wd = Math.round(F.w * scale);
      if (el.width !== wd) { el.width = wd; el.height = Math.round(F.h * scale); }
      const key = `${wd} ${ready(strip)}`;
      if (ground.current?.key !== key) ground.current = { key, el: paintGround(groundId, F, scale, ready(strip) ? strip : null) };
      g.setTransform(scale, 0, 0, scale, 0, 0);
      const box = el.getBoundingClientRect(), z = F.w / Math.max(1, box.width);
      draw(g, { d, fx, ground: ground.current.el, groundId, danger, won: d.done() && d.result().outcome === "win", end, shield: d.view().player.shield > 0 || d.w.guard > 0, stick: k ? { x: (k.x - box.left) * z, y: (k.y - box.top) * z } : null });
      if (++frame % HUD_EVERY === 0 && state === "danh") setTick((n) => n + 1);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [d, state, fx, groundId]); // eslint-disable-line react-hooks/exhaustive-deps

  const act = (a: PlayerAction) => { if (state !== "danh" && state !== "tui") return; if (d.act(a) && a.type === "move") playBattleSfx("move"); setTick((n) => n + 1); };
  const useTool = (k: Tool) => { if (state !== "danh") return; if (d.tool(k, dir.current)) playBattleSfx("gu"); setTick((n) => n + 1); };
  type Btn = { key: string; kind: "chieu" | "co" | "do"; label: string; name?: string; sub: string; ok: boolean; cd?: number; cost?: boolean; cuts?: boolean; art?: string; icon?: UiIconName; act: PlayerAction };
  const moves: Btn[] = [...v.moves].sort((x, y) => Number(y.cat === "cong") - Number(x.cat === "cong") || y.cost - x.cost).map((m) => ({ key: m.id, kind: "chieu", cuts: m.breaks, label: m.name, sub: m.cd > 0 ? `chờ ${m.cd}` : `${m.cost}`, cost: m.cd <= 0, cd: m.cd, ok: m.cd <= 1 && v.essence >= m.cost, icon: m.cat === "thu" ? "shield" : "fight", act: { type: "move", id: m.id } }));
  const gus: Btn[] = v.gus.filter((g) => g.cat !== "cong").map((g) => ({ key: g.uid, kind: "co", label: g.skill, sub: `${g.cost}`, cost: true, ok: v.essence >= g.cost && g.wearLeft > 0, art: guArtOf(g.defId, g.path), act: { type: "gu", uid: g.uid } }));
  const foods: Btn[] = [...v.items].sort((x, y) => y.heal - x.heal).map((i) => ({ key: i.id, kind: "do", label: i.name, sub: `+${i.heal} · còn ${i.left}`, ok: v.player.hp < v.player.maxHp, art: itemArtOf(i.id), icon: "bag", act: { type: "item", id: i.id } }));
  // ô hồi máu nhanh: món vừa chọn trong túi; chưa chọn thì món nhỏ nhất đủ bù phần máu đã mất, không món nào đủ thì món mạnh nhất
  // Cổ chủ công: mỗi loại Cổ công kích một lựa chọn; chỉ có một loại thì không cần nút
  const attackGu = v.gus.filter((g, i, all) => g.cat === "cong" && all.findIndex((x) => x.defId === g.defId) === i), leadId = d.lead(), leadGu = attackGu.find((g) => g.defId === leadId);
  const foePath = beastTrait(enemy.id).path;
  const noteOf = (g: (typeof attackGu)[number]) => { const cm = counterMult(g.path, foePath), hit = pathTrait(g.path)?.onHit; return [cm > 1 ? "Khắc" : cm < 1 ? "Bị khắc" : "", hit ? STATUS_LABEL[hit.status] : ""].filter(Boolean).join(" · "); };
  const lack = v.player.maxHp - v.player.hp, healOf = (k: string) => v.items.find((i) => i.id === k)!.heal;
  const quick = foods.find((x) => x.key === food) ?? [...foods].reverse().find((x) => healOf(x.key) >= lack) ?? foods[0];
  // hàng nút luôn vừa màn hình: sát chiêu (chiêu đánh trước, tốn nhiều chân nguyên trước), ít nhất một Cổ khống chế, hồi máu; phần dư nằm trong túi
  const skills = [...moves, ...gus], base = (window.innerWidth >= WIDE_PX ? SLOTS_WIDE : SLOTS) - (quick ? 1 : 0) - (attackGu.length > 1 ? 1 : 0), more = skills.length > base || foods.length > 1;
  const cap = base - (more ? 1 : 0), nGu = Math.min(gus.length, Math.max(1, cap - moves.length)), row = [...moves.slice(0, cap - nGu), ...gus.slice(0, nGu)];
  const extra = skills.find((x) => x.key === front && !row.includes(x)); // vừa chọn trong túi: ra thay ô cùng loại cuối cùng
  if (extra) { const i = row.map((x) => x.kind).lastIndexOf(extra.kind); row[i < 0 ? row.length - 1 : i] = extra; }
  const bag = [...skills.filter((x) => !row.includes(x)), ...foods];
  const buttons: Btn[] = [...row, ...(quick ? [{ ...quick, label: `Hồi +${healOf(quick.key)}`, sub: `còn ${v.items.find((i) => i.id === quick.key)!.left}`, name: quick.label }] : [])]; // ô nhỏ: ghi số hồi thay cho tên món
  const flee: PlayerAction = { type: "escape" };
  const isQueued = (a: PlayerAction) => !!d.queued() && JSON.stringify(d.queued()) === JSON.stringify(a);
  const pickBag = (b: Btn) => { if (!b.ok) return; if (b.kind === "do") setFood(b.key); else setFront(b.key); setState("danh"); act(b.act); };
  const toggleBag = () => setState((s) => (s === "danh" ? "tui" : s === "tui" ? "danh" : s));
  const pickLead = (defId: string) => { d.setLead(defId); setState("danh"); setTick((n) => n + 1); };
  // có hai loại thì bấm là đổi qua lại; nhiều hơn thì mở bảng chọn (trận dừng)
  const tapLead = () => {
    if (state === "chu") { setState("danh"); return; }
    if (state !== "danh" || done || attackGu.length < 2 || d.w.swap > 0) return;
    if (attackGu.length === 2) pickLead(attackGu.find((g) => g.defId !== leadId)!.defId); else setState("chu");
  };
  const live = useRef({ useTool, act, buttons, bag, pickBag, toggleBag, more, state, tapLead, attackGu, pickLead }); live.current = { useTool, act, buttons, bag, pickBag, toggleBag, more, state, tapLead, attackGu, pickLead };

  useEffect(() => {
    const name = (e: KeyboardEvent) => (e.key.length === 1 ? e.key.toLowerCase() : e.key);
    const down = (e: KeyboardEvent) => {
      const k = name(e);
      if (KEYS[k]) { keys.current.add(k); e.preventDefault(); }
      else if (e.repeat) return;
      else if (/^[1-9]$/.test(k)) { const L = live.current; if (L.state === "chu") { const g = L.attackGu[Number(k) - 1]; if (g) L.pickLead(g.defId); return; } const b = (L.state === "tui" ? L.bag : L.buttons)[Number(k) - 1]; if (b?.ok) (L.state === "tui" ? L.pickBag(b) : L.act(b.act)); }
      else if (k === "0") live.current.act({ type: "escape" });
      else if (TOOLS.some((t) => t.key === k)) { e.preventDefault(); live.current.useTool(TOOLS.find((t) => t.key === k)!.kind); }
      else if (k === "q") live.current.tapLead();
      else if (k === "e" && live.current.more) live.current.toggleBag();
    };
    const up = (e: KeyboardEvent) => { keys.current.delete(name(e)); };
    const stop = () => { keys.current.clear(); drag.current = null; setState((s) => (s === "danh" ? "dung" : s)); };
    const hide = () => { if (document.hidden) stop(); };
    window.addEventListener("keydown", down); window.addEventListener("keyup", up); window.addEventListener("blur", stop); document.addEventListener("visibilitychange", hide);
    return () => { window.removeEventListener("keydown", down); window.removeEventListener("keyup", up); window.removeEventListener("blur", stop); document.removeEventListener("visibilitychange", hide); };
  }, []);

  // thắng: tự thu đồ sau một nhịp, như trận tự thao tác
  const sent = useRef(false);
  const finish = () => { if (r && !sent.current) { sent.current = true; onFinish(r); } };
  useEffect(() => {
    if (!done) return;
    playBattleSfx(won ? "victory" : "defeat");
    if (!won) return;
    const t = setTimeout(finish, WIN_WAIT_MS);
    return () => clearTimeout(t);
  }, [done]); // eslint-disable-line react-hooks/exhaustive-deps

  const foeSt = statusText(v.enemy.st), mySt = [statusText(v.player.st), { gan: `Áp sát: đòn +${Math.round((NEAR_MULT - 1) * 100)}%`, vua: "", xa: `Đứng xa: đòn −${Math.round((1 - FAR_MULT) * 100)}%` }[d.range()]].filter(Boolean).join(" · ");
  return createPortal(
    <div className="modal-backdrop bdark-backdrop dodge-backdrop">
      <div className="modal dodge" role="dialog" aria-label={`Tự né đòn với ${enemy.name}`}>
        <header className="dodge-head">
          <div className="dodge-side">
            <b>{c.name}</b>
            <HpBar hp={v.player.hp} max={v.player.maxHp} shield={v.player.shield} color="#a3392b" />
            <HpBar hp={v.essence} max={Math.round(v.cap)} color="#2f7d74" />
            <small className="dodge-st">{mySt}</small>
          </div>
          <div className="dodge-side">
            <b>{enemy.king ? "♛ " : ""}{enemy.name}</b>
            <HpBar hp={d.w.foeHp} max={v.enemy.maxHp} shield={v.enemy.shield} color="#5a4632" />
            <small className="dodge-st">{foeSt}</small>
          </div>
        </header>
        <div className="dodge-field">
          <canvas ref={canvas} aria-label="Sân đấu" style={{ aspectRatio: `${F.w} / ${F.h}`, width: `min(100cqw, ${(F.w / F.h) * 100}cqh)` }}
            onPointerDown={(e) => { if (state !== "danh") return; e.currentTarget.setPointerCapture(e.pointerId); drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, dy: 0 }; }}
            onPointerMove={(e) => { const k = drag.current; if (k?.id === e.pointerId) { k.dx = e.clientX - k.x; k.dy = e.clientY - k.y; } }}
            onPointerUp={() => { drag.current = null; }} onPointerCancel={() => { drag.current = null; }} />
          {!done && state === "danh" && <button type="button" className="bskill-mini-btn dodge-pause" onClick={() => setState("dung")}>Dừng</button>}
          {!done && state === "danh" && <button type="button" className={`bskill-mini-btn dodge-flee${isQueued(flee) ? " on" : ""}`} onClick={() => act(flee)}>Bỏ chạy {v.escape}%</button>}
          {!done && state === "danh" && (
            <div className="dodge-tools">{TOOLS.map(({ kind, label, hot }) => {
              const t = d.toolView(kind);
              return t && (
                <button key={kind} type="button" className={`dodge-tool${(kind === "ho" ? d.w.guard : kind === "an" ? d.w.hide : 0) > 0 ? " on" : ""}`} disabled={!t.ok} title={`${t.name}: ${t.cost} chân nguyên`} aria-label={`${label} bằng ${t.name}, ${t.cost} chân nguyên`}
                  onPointerDown={(e) => { if (e.button === 0) useTool(kind); }} onClick={(e) => { if (e.detail === 0) useTool(kind); }}>
                  <i className="dodge-key">{hot}</i>
                  <img src={guArtOf(t.defId, t.path)} alt="" draggable={false} />
                  <b>{label}</b><small className="is-cost">{t.cost}</small>
                  {t.cd > 0 && <span className="dodge-tool-cd" aria-hidden="true">{Math.ceil(t.cd)}</span>}
                </button>
              );
            })}</div>
          )}
          {!done && (state === "cho" || state === "dung") && (
            <div className="dodge-cover">
              <h3>{state === "cho" ? enemy.name : "Tạm dừng"} <HelpTip id="ne-don" vars={{ open: String(OPEN_MULT).replace(".", ","), cutCd: INTERRUPT_CD, leadCd: LEAD_CD, near: Math.round((NEAR_MULT - 1) * 100), far: Math.round((1 - FAR_MULT) * 100), rate: Math.round((HIT_RATE - 1) * 100), limit: TIME_LIMIT, dashCd: String(DASH_CD).replace(".", ","), guardSec: String(GUARD_TIME).replace(".", ","), guardCd: GUARD_CD, pierced: Math.round((1 - GUARD_PIERCED) * 100), hideSec: String(HIDE_TIME).replace(".", ","), hideCd: HIDE_CD, hideEsc: Math.round(HIDE_ESCAPE * 100), early: String(SCOUT_EARLY).replace(".", ","), panic: String(PANIC).replace(".", ","), stand: STAND_LONG, follow: Math.round(FOLLOW_CHANCE * 100), low: Math.round(LOW_HP * 100), stagger: String(STAGGER).replace(".", ",") }} /></h3>
              <p>Kéo trên sân để chạy. Đứng yên thì tự thôi động Cổ.</p>
              <button type="button" className="btn btn-primary" onClick={() => setState("danh")}>{state === "cho" ? "Vào trận" : "Đánh tiếp"}</button>
              {state === "cho" && <button type="button" className="btn btn-sm" onClick={onCancel}>Quay lại</button>}
            </div>
          )}
          {r && (
            <div className="dodge-cover end">
              <h3>{{ win: `Trảm sát ${enemy.name}!`, retreat: "Đã thoát thân an toàn", draw: "Bất phân thắng bại", death: "Thân tử đạo tiêu…" }[r.outcome]}</h3>
              <p>Né {d.w.dodged} đòn, {d.w.blocked > 0 && `đỡ ${d.w.blocked} đòn, `}trúng {d.w.taken} đòn.</p>
              {!won && <button type="button" className="btn btn-primary" onClick={finish}>Xong</button>}
            </div>
          )}
        </div>
        {(state === "tui" || state === "chu") && !done && <div className="dodge-bag-veil" onClick={() => setState("danh")} />}
        {state === "chu" && !done && (
          <div className="dodge-bag" role="group" aria-label="Cổ chủ công">
            <p>Trận đang dừng. Chọn Cổ tự thôi động khi đứng yên.</p>
            <div className="dodge-bag-grid">{attackGu.map((g, i) => (
              <button key={g.defId} type="button" className={`dodge-act k-chu${g.defId === leadId ? " on" : ""}`} onClick={() => pickLead(g.defId)}>
                {i < 9 && <i className="dodge-key">{i + 1}</i>}
                <img src={guArtOf(g.defId, g.path)} alt="" draggable={false} />
                <b>{g.skill}</b><small>{g.mods[0]?.text}</small><small className="is-cost" aria-label={`${g.cost} chân nguyên`}>{g.cost}</small>
                <small className="dodge-note">{noteOf(g)}</small>
              </button>
            ))}</div>
          </div>
        )}
        {state === "tui" && !done && (
          <div className="dodge-bag" role="group" aria-label="Túi">
            <p>Trận đang dừng. Chọn một món để dùng.</p>
            <div className="dodge-bag-grid">{bag.map((b, i) => (
              <button key={b.key} type="button" className={`dodge-act k-${b.kind}`} disabled={!b.ok} onClick={() => pickBag(b)}>
                {i < 9 && <i className="dodge-key">{i + 1}</i>}
                {b.art ? <img src={b.art} alt="" draggable={false} /> : <UiIcon name={b.icon!} />}
                <b>{b.label}</b><small className={b.cost ? "is-cost" : undefined} aria-label={b.cost ? `${b.sub} chân nguyên` : undefined}>{b.sub}</small>
              </button>
            ))}</div>
          </div>
        )}
        <div className="dodge-acts">
          {attackGu.length > 1 && leadGu && (
            <button type="button" className={`dodge-act k-chu${state === "chu" ? " on" : ""}`} disabled={(state !== "danh" && state !== "chu") || done || d.w.swap > 0} aria-label={`Cổ chủ công: ${leadGu.skill}. Bấm để đổi`} onClick={tapLead}>
              <i className="dodge-key">Q</i>
              <img src={guArtOf(leadGu.defId, leadGu.path)} alt="" draggable={false} />
              <b>{leadGu.skill}</b><small className="is-cost">{leadGu.cost}</small>
              <span className="dodge-swap" aria-hidden="true">⇄</span>
              {d.w.swap > 0 && <span className="dodge-cd" aria-hidden="true">{Math.ceil(d.w.swap)}</span>}
            </button>
          )}
          {buttons.map((b, i) => (
            <button key={b.kind === "do" ? "hoi-mau" : b.key} type="button" className={`dodge-act k-${b.kind}${isQueued(b.act) ? " on" : ""}${(b.kind === "co" || b.cuts) && b.ok && d.ready() && d.canCut() ? " cut" : ""}`} disabled={!b.ok || state !== "danh" || done} title={b.name} onClick={() => act(b.act)}>
              <i className="dodge-key">{i + 1}</i>
              {b.art ? <img src={b.art} alt="" draggable={false} /> : <UiIcon name={b.icon!} />}
              <b>{b.label}</b><small className={b.cost ? "is-cost" : undefined} aria-label={b.cost ? `${b.sub} chân nguyên` : undefined}>{b.sub}</small>
              {!!b.cd && b.cd > 1 && <span className="dodge-cd" aria-hidden="true">{b.cd}</span>}
            </button>
          ))}
          {more && (
            <button type="button" className={`dodge-act k-tui${state === "tui" ? " on" : ""}`} disabled={(state !== "danh" && state !== "tui") || done} aria-expanded={state === "tui"} onClick={toggleBag}>
              <i className="dodge-key">E</i><UiIcon name="bag" /><b>{state === "tui" ? "Đóng" : "Túi"}</b><small>{bag.length} món</small>
            </button>
          )}
        </div>
      </div>
      <FirstScene c={c} p={p} id="ne-don" />
    </div>,
    document.body,
  );
}
