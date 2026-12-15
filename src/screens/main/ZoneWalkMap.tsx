/**
 * Bản đồ khu vực dạng icon: mỗi vùng một icon mực; không vẽ đường mòn, trỏ / chọn vùng nào thì hiện đường son tới đó.
 *  - Chạm vùng nào cũng được: nhân vật tự đi qua các điểm lớn ở giữa (đường ngắn nhất), tốn thể lực theo độ dài đường;
 *    gặp đường farm thì dừng trong đó, phải đi đủ lượt mới sang đầu bên kia (nút đường farm có vòng tiến độ).
 *  - Vùng chưa tới phủ sương (không hiện tên), vùng đã tới có ấn son, vùng đang đứng có vòng son.
 *  - Gặp biến cố giữa đường thì dừng ở vùng đó (logic ở game/zoneWalk.ts).
 *  - Dấu chính tuyến (cảnh / nhận thưởng) ở QuestMarker.
 *  - `inset`: khung nhỏ ở góc bản đồ (cảnh thám hiểm), tự chọn góc ít vùng nhất; chạm để phóng to / thu nhỏ.
 */
import { useEffect, useRef, useState, type ReactNode } from "react";
import type React from "react";
import type { Character, Progress } from "../../game/types";
import { ZONE_BY_ID, zonesOf, DANGER_LABEL, type ExploreZone } from "../../data/exploreZones";
import { MAP_ASPECT, ZONE_ICON, roadPts } from "../../data/zoneLinks";
import { ZONE_MAPS } from "../../data/zoneMaps";
import { ZONE_ICON_ART } from "../../art/zoneIcons";
import { PLACE_ART } from "../../data/placeArt";
import { landscapeUri } from "../../art/ui";
import { CHAR_ART, WALK_IN_ART } from "../../data/charArt";
import { currentZone } from "../../game/explore";
import { commitWalk, crossLeft, legSeconds, pathStamina, planWalk, walkBlock, walkPath } from "../../game/zoneWalk";
import { updateProgress } from "../../game/gameStore";
import QuestMarker from "./QuestMarker";
import { UiIcon } from "../../art/uiIcons";

/** Khung ảnh mỗi giây khi đi */
const WALK_FPS = 9;
/** Chỗ đặt khung nhỏ (toạ độ 0–1 của tranh: trái, trên); kích thước theo INSET_SIZE */
const INSET_SPOTS: [string, number, number][] = [["bc", 0.3, 0.6], ["bl", 0, 0.6], ["br", 0.6, 0.6], ["tl", 0, 0], ["tr", 0.6, 0]];
const INSET_SIZE: [number, number] = [0.4, 0.4];

/** Số điểm lấy mẫu cho mỗi khúc cong quanh một điểm uốn */
const CURVE_STEPS = 10;
type Pt = [number, number];
const mid = (a: Pt, b: Pt): Pt => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
/** Đường mượt của đoạn a → b theo lối vẽ trong tranh: bo cung bậc hai quanh mỗi điểm uốn, đi qua đúng hai đầu */
function legCurve(a: ExploreZone, b: ExploreZone): Pt[] {
  const P = roadPts(a, b), n = P.length, out: Pt[] = [P[0]];
  for (let i = 1; i < n - 1; i++) {
    const s = i > 1 ? mid(P[i - 1], P[i]) : P[0], e = i < n - 2 ? mid(P[i], P[i + 1]) : P[n - 1];
    for (let t = 1; t <= CURVE_STEPS; t++) {
      const k = t / CURVE_STEPS, u = 1 - k;
      out.push([u * u * s[0] + 2 * u * k * P[i][0] + k * k * e[0], u * u * s[1] + 2 * u * k * P[i][1] + k * k * e[1]]);
    }
  }
  if (n === 2) out.push(P[1]);
  return out;
}
/** Điểm ở tỉ lệ k (0–1) quãng đường dọc đường cong (đo theo tỉ lệ thật của tranh) */
function along(c: Pt[], k: number): Pt {
  const seg = c.slice(1).map((q, i) => Math.hypot((q[0] - c[i][0]) * MAP_ASPECT, q[1] - c[i][1]));
  let d = k * seg.reduce((x, y) => x + y, 0), i = 0;
  while (i < seg.length - 1 && d > seg[i]) d -= seg[i++];
  const r = seg[i] ? d / seg[i] : 0;
  return [c[i][0] + (c[i + 1][0] - c[i][0]) * r, c[i][1] + (c[i + 1][1] - c[i][1]) * r];
}

/** Góc có ít vùng (icon + tên) nằm trong khung nhỏ nhất */
function insetSpot(zones: ExploreZone[]) {
  const hits = ([, x, y]: [string, number, number]) =>
    zones.filter((z) => z.pos[0] > x - 0.08 && z.pos[0] < x + INSET_SIZE[0] + 0.08 && z.pos[1] > y - 0.1 && z.pos[1] < y + INSET_SIZE[1] + 0.05).length;
  return INSET_SPOTS.reduce((best, s) => (hits(s) < hits(best) ? s : best))[0];
}

/** `onMsg`: báo lý do không đi được ra ngoài (khung bản đồ cuộn được nên chữ trong bản đồ dễ khuất) */
export default function ZoneWalkMap({ c, p, inset, onMsg }: { c: Character; p: Progress; inset?: ReactNode; onMsg?: (m: string) => void }) {
  const zones = zonesOf(p.areaKey);
  const here = currentZone(p);
  const img = ZONE_MAPS[p.areaKey];
  const frames = WALK_IN_ART[c.gender];
  const standSrc = CHAR_ART[c.gender]?.stand.src ?? frames[0];
  const [bigInset, setBigInset] = useState(false);
  const visited = new Set([...p.visitedZones, here.id]);

  const [route, setRoute] = useState<string[] | null>(null);
  const [aim, setAim] = useState<string[] | null>(null); // đường son tới vùng đang trỏ / chọn (không vẽ đường mòn đen)
  const [msg, setMsg] = useState("");
  const layer = useRef<HTMLDivElement>(null);
  const sprite = useRef<HTMLImageElement>(null);
  const raf = useRef(0);

  // vị trí nhân vật khi đứng yên = vùng hiện tại
  useEffect(() => { if (!route) place(here.pos[0], here.pos[1]); });
  useEffect(() => () => cancelAnimationFrame(raf.current), []);
  useEffect(() => { if (!msg) return; const t = setTimeout(() => setMsg(""), 2200); return () => clearTimeout(t); }, [msg]);

  /** Đặt nhân vật tại toạ độ 0–1 của tranh (CSS đổi ra đơn vị khung bản đồ) */
  function place(x: number, y: number) {
    layer.current?.style.setProperty("--x", String(x));
    layer.current?.style.setProperty("--y", String(y));
  }

  /** Chạm một vùng: lên kế hoạch, chạy hoạt ảnh dọc đường, tới nơi thì ghi vào tiến trình */
  function go(id: string) {
    if (route) return;
    const block = walkBlock(p, id);
    if (block) { setAim(null); (onMsg ?? setMsg)(block); return; }
    const plan = planWalk(p, id);
    if (!plan) return;
    const pts = plan.path.slice(0, plan.stop + 1).map((z) => ZONE_BY_ID[z]);
    const secs = pts.slice(1).map((z, i) => legSeconds(pts[i], z));
    const curves = pts.slice(1).map((z, i) => legCurve(pts[i], z));
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const finish = () => {
      setRoute(null);
      updateProgress((cc, pp) => commitWalk(cc, pp, plan));
      // biến cố giữa đường: đưa thẻ sự kiện (đầu tab) vào tầm mắt
      if (plan.event) requestAnimationFrame(() => document.querySelector(".event-card")?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" }));
    };
    if (reduce) { finish(); return; }
    setAim(null);
    setRoute(plan.path.slice(0, plan.stop + 1));
    const total = secs.reduce((a, b) => a + b, 0);
    const t0 = performance.now();
    const step = (now: number) => {
      let t = (now - t0) / 1000;
      if (t >= total) { finish(); return; }
      if (sprite.current) sprite.current.src = frames[Math.floor(t * WALK_FPS) % frames.length];
      let i = 0;
      while (t > secs[i]) { t -= secs[i]; i++; }
      const k = t / secs[i];
      place(...along(curves[i], k));
      raf.current = requestAnimationFrame(step);
    };
    raf.current = requestAnimationFrame(step);
  }

  // đường son bám lối trong tranh: nối các đoạn cong (khung svg 150 × 100)
  const routeD = (route ?? aim)?.slice(1).flatMap((id, i, ids) => legCurve(ZONE_BY_ID[i ? ids[i - 1] : (route ?? aim)![0]], ZONE_BY_ID[id]).slice(i ? 1 : 0))
    .map(([x, y], i) => `${i ? "L" : "M"}${(x * 150).toFixed(2)} ${(y * 100).toFixed(2)}`).join(" ");

  return (
    <div className="zmap-wrap">
      <div className={`zmap ${img ? "" : "zmap-blank"}`}>
        <img className="zmap-bg" src={img ?? landscapeUri((p.areaKey.length % 3) + 1, false)} alt="" draggable={false} />
        <svg className="zmap-roads" viewBox="0 0 150 100" aria-hidden="true">
          {routeD && <path className="zmap-route" d={routeD} />}
        </svg>
        {zones.map((z) => {
          const seen = visited.has(z.id), locked = z.minRank > p.rank, on = z.id === here.id;
          const path = !on && !locked ? walkPath(p, z.id) : null;
          const road = z.kind === "duong";
          const done = on && road ? Math.min(z.cross!, p.zoneTurns ?? 0) : 0;
          const label = locked ? `${z.name}: cần ${z.minRank} chuyển`
            : on ? `${z.name}: đang ở đây${road ? `, đã đi ${done}/${z.cross} lượt` : ""}`
            : `${seen ? z.name : "Vùng chưa tới"}${road ? ` (đường ${z.cross} lượt)` : ""}${path ? `, đi tốn ${pathStamina(path)} thể lực` : ""}`;
          return (
            <button key={z.id} type="button" className={`zmap-node d${z.danger}${road ? " is-road" : ""}${on ? " on" : ""}${seen ? " seen" : " fog"}${locked ? " locked" : ""}`}
              style={{ left: `${z.pos[0] * 100}%`, top: `${z.pos[1] * 100}%`, ...(on && road ? { "--done": done / z.cross!, "--n": z.cross! } as React.CSSProperties : {}) }}
              aria-label={label} title={label} disabled={!!route} onClick={() => go(z.id)}
              onPointerEnter={() => setAim(path)} onPointerLeave={() => setAim(null)} onFocus={() => setAim(path)} onBlur={() => setAim(null)}>
              {PLACE_ART[z.id] ? <img className="zmap-place" src={PLACE_ART[z.id]} alt="" draggable={false} /> : (
                <svg viewBox="0 0 32 32" aria-hidden="true">
                  {ZONE_ICON_ART[ZONE_ICON[z.id] ?? "nui"].map((s, i) => <path key={i} d={s.d} className={s.fill ? "f" : ""} />)}
                </svg>
              )}
              {seen && !on && !road && <i className="zmap-seal" aria-hidden="true">✓</i>}
              {on && road && <i className="zmap-cross" aria-hidden="true">{done}/{z.cross}</i>}
              {/* vùng chưa tới / chưa đủ chuyển: chú thích thay cho tên */}
              {locked ? <span className="zmap-note"><UiIcon name="lock" />Cần {z.minRank} chuyển</span>
                : seen ? <span>{z.name}</span> : <span className="zmap-note">{road ? `Đường · ${z.cross} lượt` : "Chưa tới"}</span>}
            </button>
          );
        })}
        <div ref={layer} className={`zmap-walker${route ? " is-walking" : ""}`} aria-hidden="true">
          <img ref={sprite} src={route ? frames[0] : standSrc} alt="" draggable={false} />
        </div>
        {inset && (
          <button type="button" className={`zmap-inset at-${insetSpot(zones)} ${bigInset ? "big" : ""}`} aria-pressed={bigInset}
            aria-label={bigInset ? "Thu nhỏ cảnh đi đường" : "Phóng to cảnh đi đường"} onClick={() => setBigInset(!bigInset)}>{inset}</button>
        )}
        <QuestMarker c={c} p={p} walking={!!route} onWalk={go} />
        {msg && <p className="zmap-msg" role="status">{msg}</p>}
      </div>
      <p className="zmap-here small">
        <b>{here.name}</b>
        {/* mức nguy = số khiên (1–3), màu theo mức; chữ nằm ở title / aria-label */}
        <span className={`zone-danger d${here.danger}`} role="img" aria-label={DANGER_LABEL[here.danger]} title={DANGER_LABEL[here.danger]}>
          {Array.from({ length: here.danger }, (_, k) => <UiIcon key={k} name="shield" />)}
        </span>
        {here.kind === "duong" && (
          <span className="zmap-cross-line" title="Số lượt còn phải đi mới sang đầu bên kia">
            {crossLeft(p) ? `Còn ${crossLeft(p)} lượt mới vượt qua` : "Đã vượt qua"}
          </span>
        )}
        <span className="zmap-cost" title="Thể lực mỗi lượt"><UiIcon name="stamina" className="c-stamina" /><span className="sr-only">Thể lực mỗi lượt </span>−{here.stamina}</span>
      </p>
    </div>
  );
}
