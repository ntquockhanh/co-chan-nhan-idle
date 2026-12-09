/**
 * Trang thử bước đi (`/walk-test.html`, chỉ khi chạy dev): xem các khung WALK_IN_ART chạy tại chỗ,
 * cùng công thức đổi khung như Awakening.tsx, để soát tay chân mà không phải chơi lại từ đầu.
 */
import { WALK_IN_ART } from "../data/charArt";
import seaArt from "../assets/art/bien-hoa-nguyet-lan.jpg";
import type { Gender } from "../game/types";

const root = document.getElementById("walk-test")!;
root.innerHTML = `
<style>
  body { margin: 0; font: 15px/1.4 "Spectral", Georgia, serif; background: #f3ecdb; color: #17150f; }
  .wt { display: grid; grid-template-rows: auto 1fr auto; height: 100dvh; }
  .wt-bar { display: flex; flex-wrap: wrap; gap: 8px 14px; align-items: center; padding: 10px 14px; border-bottom: 1px solid #17150f24; }
  .wt-bar button, .wt-bar select { font: inherit; padding: 4px 12px; border: 1px solid #17150f60; background: #fffaf0; border-radius: 4px; cursor: pointer; }
  .wt-stage { position: relative; overflow: hidden; background: center / cover no-repeat; }
  .wt-walker { position: absolute; left: 50%; bottom: 8%; height: 70%; transform-origin: 50% 100%; }
  .wt-walker img { position: absolute; left: 0; top: 0; height: 100%; width: auto; opacity: 0; }
  .wt-walker img:first-child { position: relative; display: block; }
  .wt-info { position: absolute; left: 12px; top: 10px; background: #f3ecdbd0; padding: 2px 8px; border-radius: 4px; }
  .wt-strip { display: flex; gap: 6px; padding: 8px 14px; overflow-x: auto; border-top: 1px solid #17150f24; }
  .wt-strip figure { margin: 0; text-align: center; cursor: pointer; border: 2px solid transparent; border-radius: 4px; padding: 2px; }
  .wt-strip figure.on { border-color: #ad4336; }
  .wt-strip img { height: 110px; display: block; }
  .wt-strip figcaption { font-size: 12px; }
</style>
<div class="wt">
  <div class="wt-bar">
    <b>Thử bước đi</b>
    <select id="g"><option value="nam">Nam</option><option value="nu">Nữ</option></select>
    <button id="play">⏸ Dừng</button>
    <button id="prev">◀ Khung trước</button>
    <button id="next">Khung sau ▶</button>
    <label>Nhịp bước <input id="ms" type="range" min="150" max="1500" step="50" value="300" /> <span id="msv">300</span> ms</label>
    <label><input id="sea" type="checkbox" /> Nền biển hoa</label>
  </div>
  <div class="wt-stage" id="stage"><div class="wt-info" id="info"></div><div class="wt-walker" id="walker"></div></div>
  <div class="wt-strip" id="strip"></div>
</div>`;

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const walker = $("walker"), strip = $("strip"), info = $("info");
let gender: Gender = "nam", playing = true, phase = 0, last = performance.now();

function load() {
  const frames = WALK_IN_ART[gender];
  walker.innerHTML = frames.map((src) => `<img src="${src}" alt="" />`).join("");
  strip.innerHTML = frames.map((src, i) => `<figure data-i="${i}"><img src="${src}" alt="" /><figcaption>${i + 1}</figcaption></figure>`).join("");
  phase = 0;
}
const n = () => walker.children.length;
const frameAt = () => Math.floor((((phase / (2 * Math.PI)) * n()) % n() + n()) % n());
/** nhảy tới đầu khung i (pha của khung i) */
const jump = (i: number) => { phase = (((i % n()) + n()) % n()) * (2 * Math.PI) / n(); };

$("g").onchange = (e) => { gender = (e.target as HTMLSelectElement).value as Gender; load(); };
$("play").onclick = () => { playing = !playing; $("play").textContent = playing ? "⏸ Dừng" : "▶ Chạy"; };
$("prev").onclick = () => { playing = false; $("play").textContent = "▶ Chạy"; jump(frameAt() - 1); };
$("next").onclick = () => { playing = false; $("play").textContent = "▶ Chạy"; jump(frameAt() + 1); };
$("ms").oninput = (e) => { $("msv").textContent = (e.target as HTMLInputElement).value; };
$("sea").onchange = (e) => { $("stage").style.backgroundImage = (e.target as HTMLInputElement).checked ? `url("${seaArt}")` : ""; };
strip.onclick = (e) => {
  const f = (e.target as HTMLElement).closest("figure");
  if (!f) return;
  playing = false; $("play").textContent = "▶ Chạy"; jump(Number(f.dataset.i));
};

function frame(now: number) {
  const dt = Math.min(now - last, 100);
  last = now;
  // cùng nhịp với Awakening.tsx: mỗi bước cộng π vào pha, một chu kỳ khung = 2 bước
  if (playing) phase += (dt / Number(($("ms") as HTMLInputElement).value)) * Math.PI;
  walker.style.transform = "translateX(-50%)";
  const i = frameAt();
  [...walker.children].forEach((img, k) => ((img as HTMLElement).style.opacity = k === i ? "1" : "0"));
  [...strip.children].forEach((f, k) => f.classList.toggle("on", k === i));
  info.textContent = `Khung ${i + 1} / ${n()} · ${WALK_IN_ART[gender][i].split("/").pop()?.split("?")[0]}`;
  requestAnimationFrame(frame);
}
load();
requestAnimationFrame(frame);
