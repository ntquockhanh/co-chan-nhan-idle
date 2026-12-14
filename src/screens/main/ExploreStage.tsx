/**
 * Cảnh thám hiểm có hoạt ảnh (thay cho chữ):
 *  - Nền: ảnh bản đồ khu vực phóng to đúng chỗ vùng đang chọn (hoặc tranh núi vẽ bằng code), trôi chậm khi đi.
 *  - Mặt đất cuộn ngang, Cổ Sư nhún bước khi đi / ngồi nghỉ / ôm vết thương.
 *  - Mỗi sự kiện: bong bóng chữ ấn (hoặc tranh sự kiện nếu có), chữ kết quả bay lên,
 *    rung + loé đỏ khi mất máu, mưa khi gặp mưa rừng, dã thú lao vào khi gặp thú, ấn 勝/敗/逃 sau trận.
 * Ảnh thật (ev-*.jpg, vung-*.jpg, nhân vật) gắn qua data/exploreArt.ts.
 */
import { useEffect, useMemo, useRef, useState } from "react";
import type { Character, Progress } from "../../game/types";
import { beastParts, figureParts, fx, toDataUri, INK } from "../../art/ink";
import { landscapeUri } from "../../art/ui";
import { ENEMIES } from "../../combat/battle";
import { EVENT_BY_ID } from "../../data/exploreEvents";
import { DARK_ZONES, EVENT_ART, EVENT_GLYPH, STRIP_RATIO, ZONE_STRIP } from "../../data/exploreArt";
import { ZONE_MAPS } from "../../data/zoneMaps";
import { zoneOf } from "../../data/exploreZones";
import { PATHS } from "../../data/paths";
import { FACTIONS } from "../../data/factions";
import { CHAR_ART, type Pose } from "../../data/charArt";
import { BEAST_ART } from "../../data/beastArt";
import { atFork } from "../../game/exploreForks";

const uri = (s: string) => toDataUri(s);
const GROUND = uri(`<svg xmlns="http://www.w3.org/2000/svg" width="320" height="46" viewBox="0 0 320 46">
<path d="M0 22 C40 16 70 26 110 20 C150 14 190 24 230 19 C270 15 300 22 320 22 L320 46 L0 46 Z" fill="#cdbf9f" opacity=".85"/>
<path d="M0 22 C40 16 70 26 110 20 C150 14 190 24 230 19 C270 15 300 22 320 22" stroke="${INK}" stroke-width="1.6" fill="none" opacity=".55"/>
<g stroke="${INK}" stroke-width="1.1" opacity=".45" fill="none">
<path d="M30 20 l-3 -7 M33 20 l1 -8 M36 20 l4 -6"/><path d="M140 18 l-2 -6 M143 18 l2 -7"/><path d="M250 19 l-3 -6 M253 19 l0 -8 M256 19 l3 -6"/>
</g><g fill="${INK}" opacity=".35"><ellipse cx="80" cy="30" rx="6" ry="2.4"/><ellipse cx="200" cy="34" rx="9" ry="3"/><ellipse cx="290" cy="31" rx="4" ry="1.8"/></g></svg>`);

type Float = { key: number; title: string; text: string; tone: string };

export default function ExploreStage({ c, p }: { c: Character; p: Progress }) {
  const zone = zoneOf(p.areaKey, p.exploreZone);
  const fork = atFork(p);
  const walking = p.activity === "tham-hiem" && !p.pendingEvent && !fork;
  const resting = p.activity === "nghi" && p.resumeExplore;
  const pe = p.pendingEvent;
  const last = p.lastExplore ?? null;

  // nhân vật (tạo một lần theo giới tính / màu lưu phái)
  const accent = useMemo(() => {
    const f = FACTIONS.find((x) => x.id === c.factionId);
    const path = f?.paths[0];
    return path ? PATHS[path].color : "#4d6a5c";
  }, [c.factionId]);
  const fig = useMemo(() => {
    const parts = figureParts(c.gender, accent);
    return { body: uri(parts.body), head: uri(parts.head), armF: uri(parts.armFront), armB: uri(parts.armBack) };
  }, [c.gender, accent]);

  // dã thú đang đối mặt (khi chờ chọn) hoặc vừa giao chiến
  const enemyId = pe?.enemyId ?? (last && last.id === "da-thu" && Date.now() - last.at < 4000 ? last.enemyId : undefined);
  const enemy = enemyId ? ENEMIES.find((e) => e.id === enemyId) : undefined;
  const beast = useMemo(() => {
    if (!enemy) return null;
    const b = beastParts(enemy.art.kind, enemy.art.tone, enemy.color);
    return { scale: enemy.art.scale ?? 1, parts: [b.tail, b.legsBack, b.body, b.legsFront, b.head].map(uri) };
  }, [enemy]);

  // phát hoạt ảnh một lần cho mỗi sự kiện mới
  const [floats, setFloats] = useState<Float[]>([]);
  const [flash, setFlash] = useState<"" | "bad" | "good">("");
  const [rain, setRain] = useState(false);
  const [bubble, setBubble] = useState<string | null>(null);
  const [seal, setSeal] = useState<string | null>(null);
  const seen = useRef<number>(last?.at ?? 0);
  useEffect(() => {
    if (!last || last.at <= seen.current) return;
    seen.current = last.at;
    const timers: number[] = [];
    const later = (ms: number, f: () => void) => timers.push(window.setTimeout(f, ms));
    setBubble(last.id);
    if (last.tone !== "wait") later(2600, () => setBubble(null));
    if (last.text) {
      const key = last.at;
      // giữ nguyên câu đầy đủ; khung nhỏ (bản đồ) tự cắt bằng CSS
      setFloats((f) => [...f.slice(-2), { key, title: EVENT_BY_ID[last.id]?.name ?? "", text: last.text, tone: last.tone }]);
      later(4000, () => setFloats((f) => f.filter((x) => x.key !== key)));
    }
    if (last.tone === "bad") { setFlash("bad"); later(700, () => setFlash("")); }
    if (last.tone === "good" && last.id !== "yen-binh") { setFlash("good"); later(700, () => setFlash("")); }
    if (last.id === "mua-rung") { setRain(true); later(3500, () => setRain(false)); }
    const SEAL: Record<string, string> = { win: "勝", death: "敗", retreat: "退", draw: "和", escape: "逃", caught: "傷" };
    if (last.outcome) { setSeal(SEAL[last.outcome]); later(2400, () => setSeal(null)); }
    return () => timers.forEach(clearTimeout);
  }, [last]);
  useEffect(() => { if (!pe) setBubble((b) => (b && last?.tone === "wait" ? null : b)); }, [pe, last]);

  // nền: dải vùng (nếu có) → ảnh bản đồ khu vực phóng to tại vùng → tranh núi code
  const strip = ZONE_STRIP[zone.id];
  const map = ZONE_MAPS[p.areaKey];
  const bgStyle: React.CSSProperties = strip
    ? { backgroundImage: `url("${strip}")`, backgroundSize: "auto 100%", backgroundRepeat: "repeat-x",
        backgroundPositionX: `${-Math.round(200 * STRIP_RATIO * 0.5 - 120)}px`, ["--tile" as string]: `${Math.round(200 * STRIP_RATIO)}px` }
    : map
      ? { backgroundImage: `url("${map}")`, backgroundSize: "260% auto", backgroundPosition: `${zone.pos[0] * 100}% ${zone.pos[1] * 100}%` }
      : { backgroundImage: `url("${landscapeUri((zone.id.length % 3) + 1, false)}")`, backgroundSize: "cover", backgroundPosition: "center" };

  const bubbleId = pe ? pe.id : bubble;
  const ev = bubbleId ? EVENT_BY_ID[bubbleId] : null;
  const injured = p.injured;
  const fighting = !!last?.outcome && last.id === "da-thu" && Date.now() - last.at < 2500;
  const state = injured ? "injured" : walking ? "walking" : resting ? "resting" : pe ? "alert" : "idle";
  // ảnh nhân vật (nếu có bộ ảnh cho giới tính này)
  const art = CHAR_ART[c.gender];
  const lostFight = fighting && (last!.outcome === "death" || last!.outcome === "caught");
  const pose: Pose = injured || lostFight ? "hurt"
    : pe?.id === "da-thu" || pe?.id === "tan-tu" || (fighting && last!.outcome === "win") ? "fight"
    : walking ? "walk" : resting ? "rest" : "stand";

  return (
    <div className={`xstage ${walking ? "is-walking" : ""} ${strip ? "has-strip" : ""} ${DARK_ZONES.has(zone.id) ? "is-dark" : ""} flash-${flash}`} aria-hidden="true">
      <div className="xstage-bg" style={bgStyle} />
      <div className="xstage-mist" />
      <div className="xstage-ground" style={{ backgroundImage: `url("${GROUND}")` }} />
      {rain && <div className="xstage-rain" />}
      {DARK_ZONES.has(zone.id) && <div className="xstage-torch" />}

      {art ? (
        <div className={`xfig xfig-img ${state} ${fighting ? `fight-${last!.outcome}` : ""}`} style={{ height: `calc(${art[pose].h} * var(--fig-h, 132px))` }}>
          <img src={art[pose].src} alt="" draggable={false} />
          {resting && <span className="xfig-zz">z z</span>}
        </div>
      ) : (
        <div className={`xfig ${state} ${fighting ? `fight-${last!.outcome}` : ""}`}>
          <img src={fig.armB} className="xfig-armb" alt="" />
          <img src={fig.body} alt="" />
          <img src={fig.head} alt="" />
          <img src={fig.armF} className="xfig-armf" alt="" />
          {resting && <span className="xfig-zz">z z</span>}
        </div>
      )}

      {enemy && BEAST_ART[enemy.id] ? (
        <div className={`xbeast xbeast-img ${BEAST_ART[enemy.id].fly ? "fly" : ""} ${pe ? "facing" : `after-${last?.outcome ?? ""}`}`}
          style={{ width: `${BEAST_ART[enemy.id].w * Math.min(1.25, Math.max(0.85, enemy.art.scale ?? 1))}px` }}>
          <img src={BEAST_ART[enemy.id].src} alt="" draggable={false} />
          <span className="xbeast-name">{enemy.name}</span>
        </div>
      ) : beast && (
        <div className={`xbeast ${pe ? "facing" : `after-${last?.outcome ?? ""}`}`} style={{ ["--s" as string]: String(Math.min(1.3, beast.scale)) }}>
          {beast.parts.map((src, i) => <img key={i} src={src} alt="" />)}
          {enemy && <span className="xbeast-name">{enemy.name}</span>}
        </div>
      )}

      {ev && (
        <div className={`xbubble ${pe ? "wait" : ""} ${EVENT_ART[ev.id] && !pe ? "has-art" : ""}`} key={bubbleId + String(last?.at ?? "")}>
          {EVENT_ART[ev.id] && !pe
            ? <img src={EVENT_ART[ev.id]} alt="" className="xbubble-art" />
            : <span className="xbubble-glyph">{EVENT_GLYPH[ev.id] ?? "?"}</span>}
          <b>{ev.name}</b>
        </div>
      )}

      {/* ngã rẽ: đường tách lối trong sương, nhân vật đứng lại nhìn */}
      {fork && <div className="xstage-fork"><i /><i /><i /><b>岔</b></div>}
      {seal && <img className="xseal" src={uri(fx.seal(seal))} alt="" />}
      {fighting && last?.outcome === "win" && <img className="xsplash" src={uri(fx.inkSplash())} alt="" />}

      <div className="xfloats">
        {floats.map((f) => <span key={f.key} className={`xfloat ${f.tone}`}>{f.title && <b className="xfloat-title">{f.title}</b>}{f.text}</span>)}
      </div>
      <span className="xstage-zone">{zone.name}</span>
    </div>
  );
}
