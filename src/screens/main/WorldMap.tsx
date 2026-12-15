/**
 * Bản đồ lớn: tranh Ngũ Vực → tranh vực → tranh khu chồng lên nhau, phóng to tới đâu tranh chi tiết hiện tới đó.
 * Sương phủ nơi chưa tới (game/worldFog.ts). Nhân vật chỉ là dấu ấn đứng ở vùng đang ở: chạm vùng khác thì dấu nhảy tới
 * (tốn thể lực, có thể gặp biến cố giữa đường — game/zoneWalk.ts), không còn cảnh đi bộ.
 */
import { useEffect, useMemo, useState } from "react";
import type { Character, Progress } from "../../game/types";
import { AREA_FADE, MAX_AREA_ZOOM, REGION_FADE, REGION_RECT, WORLD_ART, WORLD_H, WORLD_W, areaRegion } from "../../data/worldMap";
import { REGION_MAPS } from "../../data/regionMaps";
import { REGIONS, REGION_IDS, type RegionId } from "../../data/regions";
import { DANGER_LABEL, ROUTE_AREAS, SITE_AREA, SITE_AT, SITE_REGION, TRAVEL_STAMINA, ZONE_BY_ID, areaKeyOf, zonesOf } from "../../data/exploreZones";
import { WORLD_SITES } from "../../data/worldSites";
import { siteBlock, siteCost, siteLock, travelToSite } from "../../game/worldTravel";
import { LOCAL_AREAS } from "../../data/localAreas";
import { ZONE_MAPS } from "../../data/zoneMaps";
import { SITE_TILES } from "../../data/vienDiaArt";
import { WORLD_SHAPES } from "../worldMapShapes";
import { ZONE_ICON } from "../../data/zoneLinks";
import { ZONE_ICON_ART } from "../../art/zoneIcons";
import { PLACE_ART } from "../../data/placeArt";
import { CHAR_ART } from "../../data/charArt";
import { factionById } from "../../data/factions";
import { currentZone, travelBlock, travelTo } from "../../game/explore";
import { commitWalk, pathStamina, planWalk, walkBlock, walkPath } from "../../game/zoneWalk";
import { areaBox, fogPoints, knownZones, villagePos } from "../../game/worldFog";
import { updateProgress } from "../../game/gameStore";
import { UiIcon } from "../../art/uiIcons";
import QuestMarker from "./QuestMarker";
import WorldFog from "./WorldFog";
import { useWorldCamera } from "./useWorldCamera";
import { useStore } from "../../game/store";
import { debugNoFog } from "../../debug/debugState";

/** 0 → 1 mượt giữa hai mốc */
const smooth = ([a, b]: readonly [number, number], v: number) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
/** Tên ngắn của khu trên bản đồ (tên đầy đủ ở thẻ hỏi đường) */
const AREA_SHORT: Record<string, string> = { "thuong-doi": "Đường thương đội", "tam-xoa": "Tam Xoa sơn" };
/** Màn dọc: khi đứng ở vùng, tranh khu phóng tới phần này của mức phủ kín khung */
const AREA_COVER = 0.6;
/** Phóng mỗi lần bấm nút +/− */
const ZOOM_STEP = 1.6;
/** Mức phóng khi đứng ở một địa danh (pixel màn / pixel tranh Ngũ Vực) */
const SITE_ZOOM = 2.5;
/** Từ mức phóng này mới hiện tên địa danh (dưới mức này chỉ hiện dấu cho đỡ chen chữ) */
const SITE_LABEL_Z = 1.5;
/** Độ loang mép tranh ô địa danh ở ranh giới vực (pixel tranh Ngũ Vực) */
const REGION_EDGE_BLUR = 6;
/** Mặt nạ theo ranh giới từng vực, mép loang: tranh ô địa danh không lấn sang vực bên cạnh */
const REGION_MASK = Object.fromEntries(REGION_IDS.map((r) => [r, `url("data:image/svg+xml,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="${WORLD_W}" height="${WORLD_H}" viewBox="0 0 ${WORLD_W} ${WORLD_H}"><filter id="b"><feGaussianBlur stdDeviation="${REGION_EDGE_BLUR}"/></filter><path d="${WORLD_SHAPES[r].path}" filter="url(#b)"/></svg>`,
)}")`])) as Record<RegionId, string>;

interface Props { c: Character; p: Progress; onVillage: () => void; onMsg: (m: string) => void }

export default function WorldMap({ c, p, onVillage, onMsg }: Props) {
  const home = areaKeyOf(c);
  const here = currentZone(p);
  const atSite = p.areaKey === SITE_AREA;
  // đứng ở địa danh: mốc phóng vẫn theo tranh khu nhà
  const box0 = areaBox(c, atSite ? home : p.areaKey);
  /** phóng vừa khít tranh khu: mốc để tính tranh nào hiện rõ */
  const fitArea = (s: { w: number; h: number }) => Math.min(s.w / box0.w, s.h / box0.h);
  /** phóng phủ kín khung bằng tranh khu (màn dọc: tranh khu rộng hơn màn, kéo ngang được) */
  const coverArea = (s: { w: number; h: number }) => Math.max(s.w / box0.w, s.h / box0.h);
  const { box, size, cam, setCam, flyTo, zoomAt, zMin, bind } = useWorldCamera((s) => Math.max(fitArea(s), coverArea(s)) * MAX_AREA_ZOOM);
  const zArea = size.w ? fitArea(size) : 1;
  /** độ phóng khi đứng ở một vùng: tranh khu vừa khung, màn dọc thì phóng thêm cho các vùng khỏi chen nhau */
  const zHere = !size.w ? 1 : atSite ? SITE_ZOOM : Math.max(zArea, coverArea(size) * AREA_COVER);
  const noFog = useStore(debugNoFog); // DEV: tắt sương
  const [pick, setPick] = useState<string | null>(null); // khu ở xa vừa chọn: hỏi có theo thương đội không
  const [site, setSite] = useState<string | null>(null); // địa danh vừa chạm: thẻ xem và hỏi có đi không

  const hereAt = (): [number, number] => atSite ? SITE_AT[here.id] : [box0.x + here.pos[0] * box0.w, box0.y + here.pos[1] * box0.h];
  // mở lần đầu: đứng ở vùng hiện tại, tranh khu đầy khung
  useEffect(() => { if (size.w && !cam.z) { const [x, y] = hereAt(); setCam({ x, y, z: zHere }); } }, [size.w, zHere]); // eslint-disable-line react-hooks/exhaustive-deps
  // đổi khu (theo thương đội) hoặc dấu nhân vật nhảy sang vùng khác: khung nhìn bay theo
  useEffect(() => { if (cam.z) { const [x, y] = hereAt(); flyTo({ x, y, z: Math.max(cam.z, zHere) }); } }, [p.areaKey, p.exploreZone]); // eslint-disable-line react-hooks/exhaustive-deps

  const points = useMemo(() => fogPoints(c, p), [c, p.visitedZones, p.exploreZone, p.rank]); // eslint-disable-line react-hooks/exhaustive-deps
  const known = useMemo(() => knownZones(p), [p.visitedZones, p.exploreZone, p.rank]); // eslint-disable-line react-hooks/exhaustive-deps
  const areas = [...new Set([home, p.areaKey, ...Object.keys(ROUTE_AREAS)])].filter((k) => k !== SITE_AREA);

  const { w, h } = size;
  const S = (x: number, y: number): [number, number] => [w / 2 + (x - cam.x) * cam.z, h / 2 + (y - cam.y) * cam.z];
  const aArea = smooth(AREA_FADE, cam.z / zArea);
  const aRegion = (r: RegionId) => { const b = REGION_RECT[r]; return smooth(REGION_FADE, cam.z / Math.min(w / b.w, h / b.h)); };
  /** Độ rõ của tranh ô địa danh: hiện dần khi phóng tới gần mức ô vừa khung; ngoài khung nhìn thì không vẽ */
  const tileAlpha = (t: { x: number; y: number; w: number; h: number }) => {
    const [x0, y0] = S(t.x, t.y), [x1, y1] = S(t.x + t.w, t.y + t.h);
    return x1 < 0 || y1 < 0 || x0 > w || y0 > h ? 0 : smooth(AREA_FADE, cam.z / Math.min(w / t.w, h / t.h));
  };
  const areaName = (k: string) => AREA_SHORT[k] ?? ROUTE_AREAS[k]?.name ?? LOCAL_AREAS.find((a) => a.id === k)?.name ?? REGIONS[k as RegionId]?.name ?? k;

  /** Chạm một vùng trong khu đang ở: dấu nhân vật nhảy tới ngay (tốn thể lực, có thể gặp biến cố giữa đường) */
  function go(id: string) {
    const block = walkBlock(p, id);
    if (block) { onMsg(block); return; }
    const plan = planWalk(p, id);
    if (plan) updateProgress((cc, pp) => commitWalk(cc, pp, plan));
  }
  /** Chạm một khu: khu đang ở thì phóng vào; khu khác thì bay tới và hỏi có theo thương đội không */
  function pickArea(k: string) {
    const b = areaBox(c, k);
    flyTo({ x: b.x + b.w / 2, y: b.y + b.h / 2, z: zArea * 0.9 });
    setPick(k === p.areaKey ? null : k);
    setSite(null);
  }
  /** Chạm một địa danh: mở thẻ (tên, lời tả, đi được không) */
  function pickSite(id: string) {
    setSite(id === site ? null : id);
    setPick(null);
  }

  const [bx, by] = S(box0.x, box0.y);
  const showZones = aArea > 0.35 && !atSite;
  const meSrc = CHAR_ART[c.gender]?.stand.src;
  const [vx, vy] = S(...villagePos(c));
  const homeRegion = areaRegion(home, c.regionId);

  return (
    <div ref={box} className="wmap" {...bind}>
      {cam.z > 0 && <>
        <div className="wmap-world" style={{ transform: `translate(${w / 2 - cam.x * cam.z}px, ${h / 2 - cam.y * cam.z}px) scale(${cam.z})` }}>
          <img className="wmap-img" src={WORLD_ART} alt="" draggable={false} style={{ width: WORLD_W, height: WORLD_H }} />
          {(Object.keys(REGION_RECT) as RegionId[]).map((r) => {
            const a = aRegion(r), b = REGION_RECT[r];
            return a > 0.01 && <img key={r} className="wmap-img wmap-soft" src={REGION_MAPS[r].img} alt="" draggable={false}
              style={{ left: b.x, top: b.y, width: b.w, height: b.h, opacity: a }} />;
          })}
          {/* tranh ô địa danh, cắt theo ranh giới vực, dưới tranh khu */}
          {REGION_IDS.map((r) => {
            const tiles = SITE_TILES.filter((t) => t.region === r).map((t) => [t, tileAlpha(t)] as const).filter(([, a]) => a > 0.01);
            return tiles.length > 0 && (
              <div key={r} className="wmap-vd" style={{ width: WORLD_W, height: WORLD_H, maskImage: REGION_MASK[r], WebkitMaskImage: REGION_MASK[r] }}>
                {tiles.map(([t, a]) => <img key={t.img} className="wmap-img wmap-vd-tile" src={t.img} alt="" draggable={false}
                  style={{ left: t.x, top: t.y, width: t.w, height: t.h, opacity: a }} />)}
              </div>
            );
          })}
          {aArea > 0.01 && areas.map((k) => {
            const b = areaBox(c, k);
            return ZONE_MAPS[k] && <img key={k} className="wmap-img wmap-soft" src={ZONE_MAPS[k]} alt="" draggable={false}
              style={{ left: b.x, top: b.y, width: b.w, height: b.h, opacity: aArea }} />;
          })}
        </div>
        {!noFog && <WorldFog cam={cam} w={w} h={h} points={points} />}

        <div className="wmap-ov">
          {/* tên vực: hiện khi nhìn cả Ngũ Vực */}
          {(Object.keys(REGION_RECT) as RegionId[]).map((r) => {
            const a = 1 - aRegion(r), b = REGION_RECT[r];
            if (a < 0.05) return null;
            const [x, y] = S(b.x + b.w / 2, b.y + b.h / 2);
            return <span key={r} className={`wmap-region${r === homeRegion ? " is-home" : ""}`} style={{ left: x, top: y, opacity: a }}>{REGIONS[r].name}</span>;
          })}
          {/* khu: một dấu mỗi khu khi chưa phóng tới tầng khu */}
          {aArea < 0.6 && areas.filter((k) => aRegion(homeRegion) > 0.3 || k === p.areaKey).map((k) => {
            const b = areaBox(c, k), [x, y] = S(b.x + b.w / 2, b.y + b.h / 2);
            const route = ROUTE_AREAS[k], locked = !!route && p.rank < route.minRank;
            return (
              <button key={k} type="button" className={`wmap-area-node${k === p.areaKey ? " on" : ""}${locked ? " locked" : ""}`}
                style={{ left: x, top: y, opacity: 1 - aArea, zIndex: k === p.areaKey ? 3 : undefined }} onClick={() => pickArea(k)}>
                <span className="wmap-seal" aria-hidden="true"><UiIcon name={locked ? "lock" : k === home ? "clan" : "mountain"} /></span>
                <b>{areaName(k)}</b>
              </button>
            );
          })}
          {/* khu đang ở: các vùng (đã tới, kề vùng đã tới) và dấu nhân vật */}
          {showZones && (
            <div className="wmap-area" style={{ left: bx, top: by, width: box0.w * cam.z, height: box0.h * cam.z, opacity: aArea }}>
              {zonesOf(p.areaKey).map((z) => {
                const on = z.id === here.id, seen = known.visited.has(z.id), near = known.near.has(z.id);
                if (!on && !seen && !near) return null;
                const path = !on ? walkPath(p, z.id) : null;
                const road = z.kind === "duong";
                const label = on ? `${z.name}: đang ở đây` : `${seen ? z.name : "Vùng chưa tới"}${path ? `, tốn ${pathStamina(path)} thể lực` : ""}`;
                return (
                  <button key={z.id} type="button" className={`zmap-node d${z.danger}${road ? " is-road" : ""}${on ? " on" : ""}${seen ? " seen" : " fog"}`}
                    style={{ left: `${z.pos[0] * 100}%`, top: `${z.pos[1] * 100}%` }} aria-label={label} title={label} onClick={() => go(z.id)}>
                    {PLACE_ART[z.id] ? <img className="zmap-place" src={PLACE_ART[z.id]} alt="" draggable={false} /> : (
                      <svg viewBox="0 0 32 32" aria-hidden="true">
                        {ZONE_ICON_ART[ZONE_ICON[z.id] ?? "nui"].map((s, i) => <path key={i} d={s.d} className={s.fill ? "f" : ""} />)}
                      </svg>
                    )}
                    <span>{seen || on ? z.name : road ? `Đường · ${z.cross} lượt` : "Chưa tới"}</span>
                  </button>
                );
              })}
              {meSrc && <span className="wmap-me" style={{ left: `${here.pos[0] * 100}%`, top: `${here.pos[1] * 100}%` }} aria-hidden="true"><img src={meSrc} alt="" draggable={false} /></span>}
              <QuestMarker c={c} p={p} walking={false} onWalk={go} />
            </div>
          )}
          {/* địa danh nguyên tác: hiện khi phóng vào vực; khoá thì mờ, có ổ khoá */}
          {WORLD_SITES.map(([id, name, region]) => {
            const a = Math.min(1, aRegion(region) * 3);
            const on = atSite && id === here.id;
            if (a < 0.05 && !on) return null;
            const [x, y] = S(...SITE_AT[id]);
            if (x < -40 || y < -40 || x > w + 40 || y > h + 40) return null;
            const seen = known.visited.has(id), locked = !on && !!siteLock(c, p.rank, id);
            return (
              <button key={id} type="button" className={`wmap-site${cam.z < SITE_LABEL_Z / 2 ? " sm" : ""}${on ? " on" : ""}${seen ? " seen" : ""}${locked ? " locked" : ""}${site === id ? " picked" : ""}`}
                style={{ left: x, top: y, opacity: on ? 1 : a }} aria-label={on ? `${name}: đang ở đây` : name} onClick={() => pickSite(id)}>
                {on && meSrc ? <span className="wmap-me" aria-hidden="true"><img src={meSrc} alt="" draggable={false} /></span>
                  : <i aria-hidden="true">{locked && <UiIcon name="lock" />}</i>}
                {(cam.z >= SITE_LABEL_Z || on || site === id) && <b>{name}</b>}
              </button>
            );
          })}
          {/* sơn trại nhà mình */}
          {aArea > 0.3 && (
            <button type="button" className="wmap-village" style={{ left: vx, top: vy }} onClick={onVillage}>
              <span className="wmap-seal" aria-hidden="true"><UiIcon name="home" /></span>
              <b>{factionById(c.factionId)?.name ?? "Sơn trại"}</b>
            </button>
          )}
          {site && (() => {
            const z = ZONE_BY_ID[site], [x, y] = S(...SITE_AT[site]), why = siteBlock(c, p, site);
            const on = atSite && site === here.id;
            return (
              <div className="wmap-pick wmap-site-card" style={{ left: x, top: y }} role="dialog" aria-label={z.name}>
                <b>{z.name}</b>
                <small>{REGIONS[SITE_REGION[site]].name} · {DANGER_LABEL[z.danger]} · từ {z.minRank} chuyển</small>
                <p>{z.desc}</p>
                {on ? <small>Đang ở đây.</small> : why ? <small><UiIcon name="lock" /> {why}</small> : (
                  <button type="button" className="btn btn-sm btn-primary" onClick={() => { updateProgress((cc, pp) => travelToSite(cc, pp, site)); setSite(null); }}>
                    Đi tới · <UiIcon name="stamina" />−{siteCost(c, p, site)}
                  </button>
                )}
                <button type="button" className="btn btn-sm" onClick={() => setSite(null)}>Thôi</button>
              </div>
            );
          })()}
          {/* hỏi theo thương đội tới khu ở xa */}
          {pick && (() => {
            const b = areaBox(c, pick), [x, y] = S(b.x + b.w / 2, b.y + b.h / 2), why = travelBlock(c, p, pick);
            return (
              <div className="wmap-pick" style={{ left: x, top: y }} role="dialog" aria-label={areaName(pick)}>
                <b>{areaName(pick)}</b>
                {why ? <small><UiIcon name="lock" /> {why}</small> : (
                  <button type="button" className="btn btn-sm btn-primary" onClick={() => { updateProgress((cc, pp) => travelTo(cc, pp, pick)); setPick(null); }}>
                    {pick === home ? "Về núi nhà" : "Theo thương đội"} · <UiIcon name="stamina" />−{TRAVEL_STAMINA}
                  </button>
                )}
                <button type="button" className="btn btn-sm" onClick={() => setPick(null)}>Thôi</button>
              </div>
            );
          })()}
        </div>

        <div className="wmap-zoom" role="group" aria-label="Phóng bản đồ">
          <button type="button" aria-label="Phóng to" onClick={() => zoomAt(ZOOM_STEP, w / 2, h / 2)}>+</button>
          <button type="button" aria-label="Thu nhỏ" onClick={() => zoomAt(1 / ZOOM_STEP, w / 2, h / 2)}>−</button>
          <button type="button" aria-label="Về chỗ đang đứng" title="Về chỗ đang đứng" onClick={() => { const [x, y] = hereAt(); flyTo({ x, y, z: zHere }); }}><UiIcon name="flag" /></button>
          <button type="button" aria-label="Xem cả Ngũ Vực" title="Xem cả Ngũ Vực" onClick={() => flyTo({ x: WORLD_W / 2, y: WORLD_H / 2, z: zMin })}><UiIcon name="mountain" /></button>
        </div>
      </>}
    </div>
  );
}

