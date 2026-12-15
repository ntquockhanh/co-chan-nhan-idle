/**
 * Màn lên đường dạng dọc (người chơi chốt 2026-12-15): nhân vật quay lưng đi lên, cảnh trôi xuống.
 *  - Nền: ảnh nền dọc theo loại vùng (data/pathArt.ts) hoặc ô cảnh vẽ bằng code (art/pathTile.ts), lặp liền mép.
 *    Hai bên (màn ngang) là tranh khu vực phóng to, mờ dần vào giữa.
 *  - Nhân vật là ảnh trọn người theo dáng (data/walkArt.ts): đi, thủ thế, leo / lội / chống gió vượt chướng ngại, nhặt đồ, bị thương, nghỉ.
 *  - Chướng ngại / dã thú hiện ở phía trên đường, tiến lại gần khi gặp; ngã rẽ: đường tách lối.
 *  - Mỗi sự kiện: chữ kết quả bay lên giữa màn, rung + loé đỏ khi mất máu, mưa khi gặp mưa rừng, ấn chữ Thắng / Bại / Thoát sau trận.
 */
import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import type { Character, Progress } from "../../game/types";
import { beastParts, fx, toDataUri } from "../../art/ink";
import { ENEMIES } from "../../combat/battle";
import { EVENT_BY_ID } from "../../data/exploreEvents";
import { DARK_ZONES, EVENT_ART } from "../../data/exploreArt";
import { ZONE_MAPS } from "../../data/zoneMaps";
import { zoneOf } from "../../data/exploreZones";
import { ZONE_ICON } from "../../data/zoneLinks";
import { PATH_ART, pathKind } from "../../data/pathArt";
import { OBSTACLE_ART } from "../../data/obstacleArt";
import { OBSTACLE_BY_ID } from "../../data/obstacles";
import { BEAST_ART } from "../../data/beastArt";

/** `w` trong BEAST_ART đo theo nhân vật cao HERO_REF_H px (cảnh cũ) → tỉ lệ bề rộng thú / chiều cao nhân vật */
const HERO_REF_H = 121;
/** hoành độ cuối lối thứ i (khung 300 ngang) */
const LANE_SIDE = ["Lối trái", "Lối giữa", "Lối phải"];
const laneX = (n: number, i: number) => (n === 1 ? 150 : 40 + (220 * i) / (n - 1));
/** Dáng vượt từng chướng ngại (nhìn từ sau): leo vách, lội nước, che mặt xông qua; còn lại dò dẫm bước chậm */
const OBSTACLE_POSE: Record<string, WalkPose> = {
  "vach-dung": "leo", "da-lo": "leo", "gai-xuong": "leo",
  "suoi-lu": "loi", "trieu-len": "loi", "dam-lun": "loi", "cau-treo": "loi",
  "bao-cat": "chong", "tuyet-lo": "chong", "giong-set": "chong", "gio-am": "chong", "chuong-khi": "chong",
};
const BEAST_W_DEFAULT = 120;
import { atFork, scoutSight } from "../../game/exploreForks";
import { chooseFork } from "../../game/progression";
import { updateProgress } from "../../game/gameStore";
import { crossLeft } from "../../game/zoneWalk";
import { pathTile } from "../../art/pathTile";
import { WALK_ART, WALK_FRAME, type WalkPose } from "../../data/walkArt";
import { UiIcon } from "../../art/uiIcons";
import { FOG_BADGE, FORK_SCENE, sceneLane } from "../../data/forkArt";

type Float = { key: number; title: string; text: string; tone: string };
/** Thời gian (ms) cảnh còn giữ chướng ngại / dã thú sau khi đã xử lý xong, để kịp xem hoạt ảnh vượt */
const AFTER_MS = 2600;
/** Thời gian (ms) giữ dáng cúi nhặt sau một sự kiện được đồ */
const PICKUP_MS = 1400;

export default function ExploreStage({ c, p }: { c: Character; p: Progress }) {
  void c;
  const zone = zoneOf(p.areaKey, p.exploreZone);
  const icon = ZONE_ICON[zone.id] ?? "duong";
  const fork = atFork(p);
  const walking = p.activity === "tham-hiem" && !p.pendingEvent && !fork;
  const resting = p.activity === "nghi" && p.resumeExplore;
  const pe = p.pendingEvent;
  const last = p.lastExplore ?? null;
  const now = Date.now();
  const recent = !!last && now - last.at < AFTER_MS;

  const tile = useMemo(() => PATH_ART[icon] ?? pathTile(icon, zone.id), [icon, zone.id]);

  // chướng ngại đang chờ chọn, hoặc vừa vượt (giữ thêm một lúc để diễn cảnh leo / lội)
  const obsId = pe && OBSTACLE_BY_ID[pe.id] ? pe.id : recent && last && OBSTACLE_BY_ID[last.id] ? last.id : null;
  // dã thú đang đối mặt (khi chờ chọn) hoặc vừa giao chiến
  const enemyId = pe?.enemyId ?? (last && last.id === "da-thu" && now - last.at < 4000 ? last.enemyId : undefined);
  const enemy = enemyId ? ENEMIES.find((e) => e.id === enemyId) : undefined;
  const beast = useMemo(() => {
    if (!enemy || BEAST_ART[enemy.id]) return null;
    const b = beastParts(enemy.art.kind, enemy.art.tone, enemy.color);
    return [b.tail, b.legsBack, b.body, b.legsFront, b.head].map((s) => toDataUri(s));
  }, [enemy]);

  // phát hoạt ảnh một lần cho mỗi sự kiện mới
  const [floats, setFloats] = useState<Float[]>([]);
  const [flash, setFlash] = useState<"" | "bad" | "good">("");
  const [rain, setRain] = useState(false);
  const [bubble, setBubble] = useState<string | null>(null);
  const [seal, setSeal] = useState<string | null>(null);
  const [, setTick] = useState(0);
  const seen = useRef<number>(last?.at ?? 0);
  useEffect(() => {
    if (!last || last.at <= seen.current) return;
    seen.current = last.at;
    const timers: number[] = [];
    const later = (ms: number, f: () => void) => timers.push(window.setTimeout(f, ms));
    if (!OBSTACLE_BY_ID[last.id]) setBubble(last.id);
    if (last.tone !== "wait") later(2600, () => setBubble(null));
    if (last.text) {
      const key = last.at;
      setFloats((f) => [...f.slice(-2), { key, title: EVENT_BY_ID[last.id]?.name ?? "", text: last.text, tone: last.tone }]);
      later(4000, () => setFloats((f) => f.filter((x) => x.key !== key)));
    }
    if (last.tone === "bad") { setFlash("bad"); later(700, () => setFlash("")); }
    if (last.tone === "good" && last.id !== "yen-binh") { setFlash("good"); later(700, () => setFlash("")); }
    if (last.id === "mua-rung") { setRain(true); later(3500, () => setRain(false)); }
    const SEAL: Record<string, string> = { win: "Thắng", death: "Bại", retreat: "Rút", draw: "Hoà", escape: "Thoát", caught: "Bị thương" };
    if (last.outcome) { setSeal(SEAL[last.outcome]); later(2400, () => setSeal(null)); }
    later(AFTER_MS + 50, () => setTick((t) => t + 1)); // hết thời gian giữ chướng ngại → vẽ lại
    return () => timers.forEach(clearTimeout);
  }, [last]);
  useEffect(() => { if (!pe) setBubble((b) => (b && last?.tone === "wait" ? null : b)); }, [pe, last]);

  // đang chờ chọn thì thẻ sự kiện đã ghi tên → không hiện bong bóng trùng; chướng ngại / thú tự có nhãn riêng
  const bubbleId = pe || obsId || enemy ? null : bubble;
  const ev = bubbleId ? EVENT_BY_ID[bubbleId] : null;
  const fighting = !!last?.outcome && last.id === "da-thu" && now - last.at < 2500;
  const pose: WalkPose = p.injured ? "thuong"
    : resting ? "nghi"
    : obsId && !pe ? OBSTACLE_POSE[obsId] ?? "do"
    : enemy ? "thu"
    : pe || fork ? "dung"
    : last?.tone === "good" && !last.outcome && now - last.at < PICKUP_MS ? "nhat"
    : walking ? "di" : "dung";
  const lanes = fork ? p.exploreForks?.steps[0] ?? [] : [];
  const sight = scoutSight(p);
  const scene = fork ? FORK_SCENE[pathKind(icon)] : undefined;
  // cuối mỗi lối: dấu tròn + tên việc ở cuối lối; bấm để chọn lối (đây là chỗ chọn lối duy nhất khi đứng ở ngã rẽ)
  const laneMark = (id: string, i: number, style: CSSProperties) => {
    const art = sight > 0 ? OBSTACLE_ART[id] ?? EVENT_ART[id] : undefined;
    const name = sight > 0 ? EVENT_BY_ID[id]?.name ?? "?" : "Sương mù";
    const side = LANE_SIDE[sceneLane(lanes.length, i)];
    return (
      <button key={i} type="button" className="xv-lane" style={style} aria-label={`${side}: ${name}`}
        onClick={() => updateProgress((cc, pp) => chooseFork(cc, pp, i))}>
        <span className="xv-fork-mark"><img src={art ?? FOG_BADGE} alt="" draggable={false} /></span>
        <span className="xv-lane-name">{name}</span>
      </button>
    );
  };
  const map = ZONE_MAPS[p.areaKey];
  const left = crossLeft(p);

  return (
    <div className={`xstage xstage-v ${walking ? "is-walking" : ""} ${pe || fork ? "has-wait" : ""} ${DARK_ZONES.has(zone.id) ? "is-dark" : ""} flash-${flash}`} aria-hidden={fork ? undefined : true}>
      {/* hai bên: tranh khu vực phóng to tại vùng đang đứng */}
      {map && <div className="xv-side" style={{ backgroundImage: `url("${map}")`, backgroundPosition: `${zone.pos[0] * 100}% ${zone.pos[1] * 100}%` }} />}
      <div className="xv-col">
        <div className="xv-track" style={{ backgroundImage: `url("${tile}")` }} />
        <div className="xv-mist" />
      </div>
      {rain && <div className="xstage-rain" />}
      {DARK_ZONES.has(zone.id) && <div className="xstage-torch" />}

      {/* ngã rẽ: đổi sang cảnh nhìn ngang tầm mắt cùng địa hình (DD-NGA-TRUC), cuối mỗi nhánh là dấu lối;
          có Cổ điều tra thì dấu là ảnh sự kiện, không thì sương mù. Địa hình chưa có cảnh → nét svg như cũ */}
      {fork && lanes.length > 0 && (scene ? (
        <>
          <div className="xv-scene" key={`${zone.id}-${lanes.join()}`}>
            <div className="xv-scene-box" style={{ "--ar": scene.ar } as CSSProperties}>
              <img className="xv-scene-art" src={scene.src} alt="" draggable={false} />
            </div>
          </div>
          {/* dấu lối ở lớp riêng trên nhân vật (cùng khung với tranh) để đầu nhân vật không che dấu giữa */}
          <div className="xv-scene xv-scene-marks">
            <div className="xv-scene-box" style={{ "--ar": scene.ar } as CSSProperties}>
              {lanes.map((id, i) => {
                const [x, y] = scene.ends[sceneLane(lanes.length, i)];
                return laneMark(id, i, { left: `${x}%`, top: `${y}%` });
              })}
            </div>
          </div>
        </>
      ) : (
        <div className="xv-fork">
          <svg viewBox="0 0 300 200" preserveAspectRatio="none">
            {lanes.map((_, i) => <path key={i} d={`M150 200 C150 140 ${laneX(lanes.length, i)} 120 ${laneX(lanes.length, i)} 30`} />)}
          </svg>
          {lanes.map((id, i) => laneMark(id, i, { left: `${laneX(lanes.length, i) / 3}%` }))}
        </div>
      ))}

      {/* chướng ngại phía trước */}
      {obsId && (
        <div className={`xv-obstacle ${pe ? "wait" : "passed"}`} key={obsId + String(last?.at ?? "")}>
          {OBSTACLE_ART[obsId] ? <img src={OBSTACLE_ART[obsId]} alt="" draggable={false} />
            : <span className="xv-obstacle-glyph">?</span>}
          <b className="xv-label">{OBSTACLE_BY_ID[obsId].name}</b>
        </div>
      )}

      {/* dã thú chặn đường phía trên */}
      {enemy && (
        <div className={`xv-beast ${pe ? "facing" : `after-${last?.outcome ?? ""}`} ${BEAST_ART[enemy.id]?.fly ? "fly" : ""}`}
          style={{ "--bw": (BEAST_ART[enemy.id]?.w ?? BEAST_W_DEFAULT) / HERO_REF_H } as CSSProperties}>
          {BEAST_ART[enemy.id] ? <img src={BEAST_ART[enemy.id].src} alt="" draggable={false} />
            : <span className="xv-beast-layers">{beast!.map((s, i) => <img key={i} src={s} alt="" />)}</span>}
          <b className="xv-label">{enemy.name}</b>
        </div>
      )}

      {/* nhân vật quay lưng, đi trên đường */}
      <div className={`xv-hero ${fighting ? `fight-${last!.outcome}` : ""}`} style={{ "--frame": WALK_FRAME } as CSSProperties}>
        {/* đi / leo: 2 khung thay phiên theo nhịp bước; key đổi theo dáng để chạy lại hiệu ứng chuyển dáng */}
        {WALK_ART[pose].map((src, i) => <img key={pose + i} className={`xv-pose pose-${pose} ${WALK_ART[pose].length > 1 ? `step-${i}` : ""}`} src={src} alt="" draggable={false} />)}
        {resting && <span className="xfig-zz">z z</span>}
      </div>

      {ev && (
        <div className={`xbubble ${pe ? "wait" : ""} ${EVENT_ART[ev.id] && !pe ? "has-art" : ""}`} key={bubbleId + String(last?.at ?? "")}>
          {EVENT_ART[ev.id] && !pe
            ? <img src={EVENT_ART[ev.id]} alt="" className="xbubble-art" />
            : <span className="xbubble-glyph">?</span>}
          <b>{ev.name}</b>
        </div>
      )}
      {seal && <b className="xseal xseal-word">{seal}</b>}
      {fighting && last?.outcome === "win" && <img className="xsplash" src={toDataUri(fx.inkSplash())} alt="" />}

      <div className="xfloats">
        {floats.map((f) => <span key={f.key} className={`xfloat ${f.tone}`}>{f.title && <b className="xfloat-title">{f.title}</b>}{f.text}</span>)}
      </div>
      {/* tiến độ vượt đường farm */}
      {zone.kind === "duong" && (
        <div className="xv-cross xctl-sta is-cross">
          <div className="xsta-head">
            <span className="xsta-seal" aria-hidden="true"><UiIcon name="mountain" /></span>
            <b className="xsta-name">Vượt đường</b>
            <span className="xsta-num"><b>{zone.cross! - left}</b>/{zone.cross}</span>
            <small className="xsta-turns">{left ? <><span className="xsta-con">còn </span>{left} lượt</> : "đã qua"}</small>
          </div>
          {/* mỗi ô = một lượt phải đi trong đường */}
          <div className="xsta-track" style={{ "--seg": `${100 / zone.cross!}%` } as CSSProperties}>
            <div className="xsta-fill" style={{ width: `${(1 - left / zone.cross!) * 100}%` }} />
          </div>
        </div>
      )}
      <span className="xstage-zone">{zone.name}</span>
    </div>
  );
}
