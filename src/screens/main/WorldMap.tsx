/**
 * Bản đồ lớn: tranh Ngũ Vực → tranh vực → tranh khu chồng lên nhau, phóng to tới đâu tranh chi tiết hiện tới đó.
 * Sương phủ nơi chưa tới (game/worldFog.ts). Địa danh nối nhau bằng đường mòn: chạm một nơi → thẻ xem trước tuyến
 * (thể lực / chân nguyên) → bấm Đi bộ hoặc Bay, dấu nhân vật chạy theo đường vài giây là tới (game/worldTravel.ts).
 */
import { useEffect, useMemo, useState, type CSSProperties } from "react";
import type { Character, Progress } from "../../game/types";
import { AREA_FADE, MAX_AREA_ZOOM, REGION_FADE, REGION_GATE_RANK, REGION_RECT, WORLD_ART, WORLD_H, WORLD_W, areaRegion, inRect } from "../../data/worldMap";
import { REGIONS, REGION_IDS, type RegionId } from "../../data/regions";
import { DANGER_LABEL, ROUTE_AREAS, SITE_AREA, SITE_AT, SITE_REGION, TRAVEL_STAMINA, ZONE_BY_ID, areaKeyOf, zonesOf } from "../../data/exploreZones";
import { WORLD_SITES } from "../../data/worldSites";
import { ZONE_MAPS } from "../../data/zoneMaps";
import { flyCost, herePos, planSec, planTravel, roadGraph, siteLock, startTravel, startWalk, travelBlock as roadBlock, type TravelPlan } from "../../game/worldTravel";
import { journeyLeft, journeyLeg, journeySec, tripTime } from "../../game/journey";
import { TRAVEL_SEC_PER_STAMINA } from "../../data/zoneLinks";
import { BOON_LOOT_MULT, BOON_LOOT_TURNS, BOON_NAME, BOON_WILD_MULT, NEST_WILD_MULT, lootBoonLeft, regionBoons, regionNests, type SiteBoon, type SiteNest } from "../../game/siteBoons";
import { actStatus } from "../../game/exploreHints";
import { formatDuration } from "../../game/progression";
import { ENEMIES } from "../../combat/battle";
import { GU_GAME } from "../../data/guGame";
import { lootName } from "../../data/exploreLoot";
import { LOCAL_AREAS } from "../../data/localAreas";
import { ZONE_ICON } from "../../data/zoneLinks";
import { ZONE_ICON_ART } from "../../art/zoneIcons";
import { PLACE_ART } from "../../data/placeArt";
import { CHAR_ART } from "../../data/charArt";
import { currentZone, travelBlock, travelTo } from "../../game/explore";
import { crossLeft, pathStamina, planWalk, walkBlock, walkPath } from "../../game/zoneWalk";
import { areaBox, fogPoints, knownZones, villagePos } from "../../game/worldFog";
import { updateProgress } from "../../game/gameStore";
import { UiIcon } from "../../art/uiIcons";
import QuestMarker from "./QuestMarker";
import WorldFog from "./WorldFog";
import WorldTiles from "./WorldTiles";
import { useWorldCamera } from "./useWorldCamera";
import { useStore } from "../../game/store";
import { debugNoFog } from "../../debug/debugState";

/** 0 → 1 mượt giữa hai mốc */
const smooth = ([a, b]: readonly [number, number], v: number) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
/** Tên ngắn của khu trên bản đồ (tên đầy đủ ở thẻ hỏi đường) */
const AREA_SHORT: Record<string, string> = { "thuong-doi": "Đường thương đội", "tam-xoa": "Tam Xoa sơn" };
/** Huy hiệu tranh thủy mặc tròn đại diện cho từng khu vực lớn (dùng ảnh có sẵn trong PLACE_ART) */
const AREA_BADGE: Record<string, string> = {
  "thanh-mao-son": "tms-dinh-nui",
  "thuong-doi": "st-thuong-doan",
  "tam-xoa": "tx-phuc-dia",
  "nam-cuong": "nc-van-thu",
  "trung-chau": "tc-thien-the-son",
  "bac-nguyen": "bn-thao-nguyen",
  "tay-mac": "tm-oc-dao",
  "dong-hai": "dh-ran-san-ho",
};
/** Màn dọc: khi đứng ở vùng, tranh khu phóng tới phần này của mức phủ kín khung */
const AREA_COVER = 0.6;
/** Tranh khu đang đứng hiện dần trong khoảng này (bội số của mức tranh khu vừa khung) */
const AREA_ART_FADE = [0.5, 0.8] as const;
/** Phóng mỗi lần bấm nút +/− */
const ZOOM_STEP = 1.6;
/** Mức phóng khi đứng ở một địa danh (pixel màn / pixel tranh Ngũ Vực) */
const SITE_ZOOM = 2.5;
/** Sơn trại cách dấu vùng gần nhất ít nhất bấy nhiêu pixel màn */
const VILLAGE_GAP = 104;
/** Từ mức phóng này mới hiện tên địa danh (dưới mức này chỉ hiện dấu cho đỡ chen chữ) */
const SITE_LABEL_Z = 1.5;
/** Hoạt động có dấu trên bản đồ (biểu tượng trùng id) */
type ActKey = "tide" | "lair" | "inherit";
const ACT_MARKS: { id: ActKey; name: string }[] = [{ id: "tide", name: "Thú triều" }, { id: "lair", name: "Sào huyệt" }, { id: "inherit", name: "Truyền thừa" }];

interface Props { c: Character; p: Progress; onMsg: (m: string) => void }

export default function WorldMap({ c, p, onMsg }: Props) {
  const home = areaKeyOf(c);
  const here = currentZone(p);
  const atSite = p.areaKey === SITE_AREA;
  // đứng ở địa danh: mốc phóng vẫn theo tranh khu nhà
  const box0 = areaBox(c, atSite ? home : p.areaKey);
  /** phóng vừa khít tranh khu: mốc để tính tranh nào hiện rõ */
  const fitArea = (s: { w: number; h: number }) => Math.min(s.w / box0.w, s.h / box0.h);
  /** phóng phủ kín khung bằng tranh khu (màn dọc: tranh khu rộng hơn màn, kéo ngang được) */
  const coverArea = (s: { w: number; h: number }) => Math.max(s.w / box0.w, s.h / box0.h);
  // khu đang đứng có tranh riêng: hiện khi phóng sát vào khu
  const deep = !atSite && !!ZONE_MAPS[p.areaKey];
  const { box, size, cam, setCam, flyTo, zoomTo, zMin, bind } = useWorldCamera((s) => Math.max(fitArea(s), coverArea(s)) * MAX_AREA_ZOOM);
  const zArea = size.w ? fitArea(size) : 1;
  /** độ phóng khi đứng ở một vùng: tranh khu vừa khung, màn dọc thì phóng thêm cho các vùng khỏi chen nhau */
  const zHere = !size.w ? 1 : atSite ? SITE_ZOOM : Math.max(zArea, coverArea(size) * AREA_COVER);
  const noFog = useStore(debugNoFog); // DEV: tắt sương
  const [pick, setPick] = useState<string | null>(null); // khu ở xa vừa chọn: hỏi có theo thương đội không
  const [site, setSite] = useState<string | null>(null); // địa danh vừa chạm: thẻ xem và hỏi có đi không
  const [hover, setHover] = useState<string | null>(null); // địa danh đang rê chuột (chuột thôi, chạm thì mở thẻ)
  const [act, setAct] = useState<ActKey | null>(null); // dấu hoạt động (thú triều, sào huyệt, truyền thừa) vừa chạm
  const now = Date.now();
  /** dấu biến cố đang có ở mọi vực (bốc theo khung giờ; tính lại mỗi phút) */
  const boons = useMemo(() => new Map<string, SiteBoon>(REGION_IDS.flatMap((r) => regionBoons(r, now)).map((b) => [b.site, b])), [Math.floor(now / 60_000)]); // eslint-disable-line react-hooks/exhaustive-deps
  const acts = actStatus(c, p, now);
  /** tổ dã Cổ ở mọi vực (dời chỗ theo khung vài ngày; tính lại mỗi phút) */
  const nests = useMemo(() => new Map<string, SiteNest>(REGION_IDS.flatMap((r) => regionNests(r, now)).map((n) => [n.site, n])), [Math.floor(now / 60_000)]); // eslint-disable-line react-hooks/exhaustive-deps

  const graph = roadGraph(c);
  const homeRegion = areaRegion(home, c.regionId);
  /** toạ độ Ngũ Vực của một chặng (vùng khu nhà không có trong mạng đường thì lấy theo tranh khu) */
  const nodeAt = (id: string, area: string): [number, number] => graph.nodes.get(id)?.at ?? inRect(areaBox(c, area), ZONE_BY_ID[id].pos);
  /** đang đi đường: dấu nhân vật ở đâu trên đoạn đang đi (vòng tick đẩy thời gian, mỗi lần vẽ lại tính lại) */
  const runAt: [number, number] | null = (() => {
    const j = p.travel;
    if (!j) return null;
    const { i, f } = journeyLeg(j), a = nodeAt(j.path[i], j.areas[i]), b = nodeAt(j.path[i + 1], j.areas[i + 1]);
    return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
  })();
  const hereAt = (): [number, number] => runAt ?? herePos(c, p);
  // mở lần đầu: đứng ở vùng hiện tại, tranh khu đầy khung
  useEffect(() => { if (size.w && !cam.z) { const [x, y] = hereAt(); setCam({ x, y, z: zHere }); } }, [size.w, zHere]); // eslint-disable-line react-hooks/exhaustive-deps
  // đổi khu (theo thương đội) hoặc dấu nhân vật nhảy sang vùng khác: khung nhìn bay theo
  useEffect(() => { if (cam.z) { const [x, y] = herePos(c, p); flyTo({ x, y, z: Math.max(cam.z, zHere) }); } }, [p.areaKey, p.exploreZone]); // eslint-disable-line react-hooks/exhaustive-deps

  const points = useMemo(() => fogPoints(c, p), [c, p.visitedZones, p.exploreZone, p.rank]); // eslint-disable-line react-hooks/exhaustive-deps
  const known = useMemo(() => knownZones(p), [p.visitedZones, p.exploreZone, p.rank]); // eslint-disable-line react-hooks/exhaustive-deps
  const areas = [...new Set([home, p.areaKey, ...Object.keys(ZONE_MAPS), ...Object.keys(ROUTE_AREAS)])].filter((k) => k !== SITE_AREA);

  const { w, h } = size;
  const S = (x: number, y: number): [number, number] => [w / 2 + (x - cam.x) * cam.z, h / 2 + (y - cam.y) * cam.z];
  const aArea = smooth(AREA_FADE, cam.z / zArea);
  const aAreaArt = smooth(AREA_ART_FADE, cam.z / zArea);
  const aRegion = (r: RegionId) => { const b = REGION_RECT[r]; return smooth(REGION_FADE, cam.z / Math.min(w / b.w, h / b.h)); };
  const areaName = (k: string) => AREA_SHORT[k] ?? ROUTE_AREAS[k]?.name ?? LOCAL_AREAS.find((a) => a.id === k)?.name ?? REGIONS[k as RegionId]?.name ?? k;

  /** Chạm một vùng trong khu đang ở: lên đường (tốn thể lực, mỗi thể lực một phút, có thể gặp biến cố giữa đường) */
  function go(id: string) {
    const block = walkBlock(p, id);
    if (block) { onMsg(block); return; }
    const plan = planWalk(p, id);
    if (plan) updateProgress((_cc, pp) => startWalk(pp, plan));
  }
  /** Bấm chỗ trống: đóng thẻ đang mở (không đi đâu cả) */
  function closeCards(e: React.MouseEvent<HTMLDivElement>) {
    if ((e.target as HTMLElement).closest("button, .wmap-pick, .wmap-hover, .wmap-zoom")) return;
    setSite(null); setPick(null); setAct(null);
  }
  /** Đi theo kế hoạch: khung nhìn ôm cả tuyến, rồi khởi hành (tới nơi theo thời gian thật) */
  function travel(to: string, mode: TravelPlan["mode"]) {
    const plan = planTravel(c, p, to, mode);
    if ("why" in plan) { onMsg(plan.why); return; }
    setSite(null);
    const pts = plan.path.slice(0, plan.stop + 1).map((id) => graph.nodes.get(id)!.at);
    const xs = pts.map((q) => q[0]), ys = pts.map((q) => q[1]);
    const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
    flyTo({ x: (x0 + x1) / 2, y: (y0 + y1) / 2, z: Math.min(cam.z, 0.7 * Math.min(w / Math.max(1, x1 - x0), h / Math.max(1, y1 - y0))) });
    updateProgress((cc, pp) => startTravel(cc, pp, plan));
  }
  /** Xem trước tuyến (không tung biến cố), giữ nguyên lý do chặn nếu không đi bộ được */
  const previewRes = (to: string) => planTravel(c, p, to, "bo", () => 1);
  const preview = (to: string) => { const pl = previewRes(to); return "why" in pl ? null : pl; };
  /** Chạm một khu: khu đang ở thì phóng vào; khu khác thì đưa vào giữa khung và mở thẻ hỏi đường (không ẩn huy hiệu) */
  function pickArea(k: string) {
    const b = areaBox(c, k);
    flyTo({ x: b.x + b.w / 2, y: b.y + b.h / 2, z: k === p.areaKey ? zArea * 0.9 : Math.min(Math.max(cam.z, zArea * 0.42), zArea * 0.65) });
    setPick(k === p.areaKey ? null : k);
    setSite(null);
  }
  /** Thông tin một địa danh: tên, vực, độ hiểm, dấu biến cố, dã thú, dã Cổ, sản vật, lời tả (thẻ chạm và bảng rê chuột dùng chung) */
  function siteInfo(id: string) {
    const z = ZONE_BY_ID[id], boon = boons.get(id), on = atSite && id === here.id;
    const beasts = Object.entries(z.beasts).sort((a, b) => b[1] - a[1]).map(([e]) => ENEMIES.find((x) => x.id === e)?.name).filter(Boolean).slice(0, 4) as string[];
    const guNames = z.wildGu.map((g) => GU_GAME[g]?.name ?? g);
    const mats = Object.entries(z.gather).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([m]) => lootName(m));
    const rankLow = p.rank < z.minRank;
    return <>
      <div className="wmap-info-head">
        <b>{z.name}</b>
        <div className="wmap-info-tags">
          <span className="wmap-tag">{REGIONS[SITE_REGION[id] ?? (areaRegion(p.areaKey, c.regionId) as RegionId)].name}</span>
          <span className={`wmap-tag d${z.danger}`}>{DANGER_LABEL[z.danger]}</span>
          <span className={`wmap-tag${rankLow ? " low" : ""}`}>từ {z.minRank} chuyển</span>
        </div>
      </div>
      {(boon || nests.get(id)) && (
        <div className="wmap-info-boons">
          {boon && <p className="wmap-card-boon"><UiIcon name={boon.kind === "da-co" ? "herb" : "fight"} /><span><b>{BOON_NAME[boon.kind]}</b>: {boon.kind === "da-co" ? `dễ gặp dã Cổ gấp ${BOON_WILD_MULT}` : `vật liệu ×${String(BOON_LOOT_MULT).replace(".", ",")} trong ${BOON_LOOT_TURNS} lượt săn${on ? ` (còn ${lootBoonLeft(p, now)})` : ""}`} · còn {formatDuration((boon.endsAt - now) / 1000)}</span></p>}
          {nests.get(id) && <p className="wmap-card-boon nest"><UiIcon name="herb" /><span><b>Tổ {GU_GAME[nests.get(id)!.gu]?.name ?? "dã Cổ"}</b>: gặp dã Cổ gấp {NEST_WILD_MULT}, đúng loài này · dời chỗ sau {formatDuration((nests.get(id)!.endsAt - now) / 1000)}</span></p>}
        </div>
      )}
      <dl className="wmap-hunt">
        <dt>Dã thú</dt>
        <dd>{beasts.length ? beasts.map((n) => <span key={n} className="wmap-pill">{n}</span>) : <span className="muted">—</span>}</dd>
        {guNames.length > 0 && <>
          <dt>Dã Cổ</dt>
          <dd>{guNames.map((n) => <span key={n} className="wmap-pill gu">{n}</span>)}</dd>
        </>}
        <dt>Sản vật</dt>
        <dd>{mats.length ? mats.map((n) => <span key={n} className="wmap-pill mat">{n}</span>) : <span className="muted">—</span>}</dd>
      </dl>
      <p className="wmap-info-desc">{z.desc}</p>
    </>;
  }
  /** Chạm vùng trong khu: luôn mở thẻ xem trước & nút đi (cả khu nhà lẫn khu thương đội / vực khác) */
  function pickPlace(id: string) {
    if (graph.nodes.has(id)) { pickSite(id); return; }
    const opening = id !== site;
    setSite(opening ? id : null);
    setPick(null);
  }
  /** Chạm một địa danh: mở thẻ (tên, lời tả, tuyến xem trước, nút đi); bị chặn (nhất là chưa đủ lượt) thì báo nổi bật ngay */
  function pickSite(id: string) {
    const opening = id !== site;
    setSite(opening ? id : null);
    setPick(null);
    if (opening && id !== here.id) {
      const why = roadBlock(c, p, id);
      if (why) { onMsg(why); return; }
      const pl = previewRes(id);
      if ("why" in pl && (crossLeft(p) > 0 || flyCost(c, p, id) === null)) onMsg(pl.why);
    }
  }

  const [bx, by] = S(box0.x, box0.y);
  const showZones = aArea > 0.35 && !atSite;
  const meSrc = CHAR_ART[c.gender]?.stand.src;
  const [vx, vy0] = S(...villagePos(c));
  // sơn trại trùng / sát dấu vùng (thế lực chưa đặt chỗ sơn trại riêng): đẩy lên trên vùng đó cho khỏi đè chữ
  const near = showZones ? zonesOf(p.areaKey).map((z) => [bx + z.pos[0] * box0.w * cam.z, by + z.pos[1] * box0.h * cam.z]).find(([x, y]) => Math.hypot(x - vx, y - vy0) < VILLAGE_GAP) : undefined;
  const vy = near ? near[1] - VILLAGE_GAP : vy0;

  return (
    <div ref={box} className="wmap" {...bind} onClick={closeCards} onPointerLeave={() => setHover(null)}>
      {cam.z > 0 && <>
        <div className="wmap-world" style={{ transform: `translate(${w / 2 - cam.x * cam.z}px, ${h / 2 - cam.y * cam.z}px) scale(${cam.z})` }}>
          {/* một tranh Ngũ Vực duy nhất (BD-NV-HD), không ghép tranh ô / tranh khu */}
          <img className="wmap-img" src={WORLD_ART} alt="" draggable={false} style={{ width: WORLD_W, height: WORLD_H }} />
          {/* phóng sát: ô tranh phóng nét (cùng bức tranh) tải dần theo khung nhìn */}
          <WorldTiles cam={cam} w={w} h={h} />
          {/* tranh riêng của khu đang đứng: chỉ hiện khi đã phóng sát vào khu */}
          {deep && aAreaArt > 0.01 && (
            <img className="wmap-img wmap-soft" src={ZONE_MAPS[p.areaKey]} alt="" draggable={false}
              style={{ left: box0.x, top: box0.y, width: box0.w, height: box0.h, opacity: aAreaArt }} />
          )}
          {!noFog && <WorldFog points={points} />}
        </div>

        <div className="wmap-ov">
          {/* tên vực: hiện khi nhìn cả Ngũ Vực */}
          {(Object.keys(REGION_RECT) as RegionId[]).map((r) => {
            const a = 1 - aRegion(r), b = REGION_RECT[r];
            if (a < 0.05) return null;
            const [x, y] = S(b.x + b.w / 2, b.y + b.h / 2);
            return <span key={r} className={`wmap-region${r === homeRegion ? " is-home" : ""}`} style={{ left: x, top: y, opacity: a }}>{REGIONS[r].name}</span>;
          })}
          {/* khu lớn: khu đang đứng mờ dần khi phóng sát (nhường chỗ cho vùng con); các khu khác luôn giữ huy hiệu */}
          {areas.filter((k) => (k !== p.areaKey || aArea < 0.6) && (aRegion(areaRegion(k, c.regionId)) > 0.2 || k === p.areaKey || k === pick)).map((k) => {
            const b = areaBox(c, k), [x, y] = S(b.x + b.w / 2, b.y + b.h / 2);
            const route = ROUTE_AREAS[k], reg = areaRegion(k, c.regionId);
            const locked = k !== home && k !== p.areaKey && ((reg !== c.regionId && p.rank < REGION_GATE_RANK) || (!!route && p.rank < route.minRank));
            const art = PLACE_ART[AREA_BADGE[k]];
            return (
              <button key={k} type="button" className={`wmap-area-node${k === p.areaKey ? " on" : ""}${locked ? " locked" : ""}${art ? " has-art" : ""}`}
                style={{ left: x, top: y, opacity: k === p.areaKey ? 1 - aArea : 1, pointerEvents: k === p.areaKey && aArea > 0.35 ? "none" : undefined, zIndex: k === p.areaKey || k === pick ? 3 : undefined }} onClick={() => pickArea(k)}>
                <span className="wmap-seal" aria-hidden="true">
                  {art ? <img src={art} alt="" draggable={false} /> : <UiIcon name={locked ? "lock" : k === home ? "clan" : "mountain"} />}
                  {art && locked && <i className="wmap-lock-badge"><UiIcon name="lock" /></i>}
                </span>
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
                const road = z.kind === "duong";
                const crossN = road && z.cross ? z.cross : 0;
                const crossDone = on && crossN > 0 ? Math.min(crossN, p.zoneTurns ?? 0) : 0;
                const label = on
                  ? (crossN > 0 ? `${z.name}: đang ở đây (${crossDone}/${crossN} lượt)` : `${z.name}: đang ở đây`)
                  : seen ? z.name : "Vùng chưa tới";
                const nodeStyle = {
                  left: `${z.pos[0] * 100}%`,
                  top: `${z.pos[1] * 100}%`,
                  ...(on && crossN > 0 ? { "--n": crossN, "--done": crossDone / crossN } : {}),
                } as CSSProperties;
                return (
                  <button key={z.id} type="button" className={`zmap-node d${z.danger}${road ? " is-road" : ""}${on ? " on" : ""}${seen ? " seen" : " fog"}`}
                    style={nodeStyle} aria-label={label} title={seen || on ? undefined : label} onClick={() => pickPlace(z.id)}
                    onPointerEnter={(e) => { if (e.pointerType === "mouse" && (seen || on)) setHover(z.id); }} onPointerLeave={() => setHover((v) => (v === z.id ? null : v))}>
                    {PLACE_ART[z.id] ? <img className="zmap-place" src={PLACE_ART[z.id]} alt="" draggable={false} /> : (
                      <svg viewBox="0 0 32 32" aria-hidden="true">
                        {ZONE_ICON_ART[ZONE_ICON[z.id] ?? "nui"].map((s, i) => <path key={i} d={s.d} className={s.fill ? "f" : ""} />)}
                      </svg>
                    )}
                    <span>{seen || on ? z.name : road ? `Đường · ${z.cross} lượt` : "Chưa tới"}</span>
                  </button>
                );
              })}
              <QuestMarker c={c} p={p} walking={false} onWalk={pickPlace} />
            </div>
          )}
          {/* địa danh nguyên tác: hiện khi phóng vào vực; khoá thì mờ, có ổ khoá */}
          {WORLD_SITES.map(([id, name, region]) => {
            const on = atSite && id === here.id, marked = boons.has(id) || nests.has(id) || site === id;
            const a = marked ? 1 : Math.min(1, aRegion(region) * 3);
            if (a < 0.05 && !on) return null;
            const [x, y] = S(...SITE_AT[id]);
            if (x < -40 || y < -40 || x > w + 40 || y > h + 40) return null;
            const seen = known.visited.has(id), locked = !on && !!siteLock(c, p.rank, id), boon = boons.get(id);
            return (
              <button key={id} type="button" className={`wmap-site${cam.z < SITE_LABEL_Z / 2 ? " sm" : ""}${on ? " on" : ""}${seen ? " seen" : ""}${locked ? " locked" : ""}${site === id ? " picked" : ""}${boon ? ` boon boon-${boon.kind}` : ""}`}
                style={{ left: x, top: y, opacity: on ? 1 : a }} aria-label={`${name}${on ? ": đang ở đây" : ""}${boon ? ` · ${BOON_NAME[boon.kind]}` : ""}${nests.has(id) ? ` · tổ ${GU_GAME[nests.get(id)!.gu]?.name ?? "dã Cổ"}` : ""}`} onClick={() => pickSite(id)}
                onPointerEnter={(e) => { if (e.pointerType === "mouse") setHover(id); }} onPointerLeave={() => setHover((v) => (v === id ? null : v))}>
                <i aria-hidden="true">{locked && <UiIcon name="lock" />}</i>
                {boon && <em className="wmap-boon" title={BOON_NAME[boon.kind]}><UiIcon name={boon.kind === "da-co" ? "herb" : "fight"} /></em>}
                {nests.has(id) && <em className="wmap-boon wmap-nest" title={`Tổ ${GU_GAME[nests.get(id)!.gu]?.name ?? "dã Cổ"}`}><UiIcon name="herb" /></em>}
                {(cam.z >= SITE_LABEL_Z || on || site === id) && <b>{name}</b>}
              </button>
            );
          })}
          {/* tuyến xem trước (rê chuột vào địa danh, hoặc thẻ đang mở): liền tới chỗ đủ sức, đứt đoạn phần còn thiếu thể lực */}
          {(hover ?? site) && !runAt && (() => {
            const pl = preview((hover ?? site)!);
            if (!pl) return null;
            const pt = (ids: string[]) => ids.map((id) => S(...graph.nodes.get(id)!.at).join(",")).join(" ");
            return (
              <svg className="wmap-route" width={w} height={h} aria-hidden="true">
                <polyline points={pt(pl.path.slice(0, pl.stop + 1))} />
                {pl.stop < pl.path.length - 1 && <polyline className="short" points={pt(pl.path.slice(pl.stop))} />}
              </svg>
            );
          })()}
          {/* dấu nhân vật: ghim phía trên huy hiệu nơi đang đứng (khỏi đè tranh); lúc đang chạy thì đi đúng tâm đường */}
          {meSrc && (() => {
            const [x, y] = S(...hereAt());
            return (
              <span className={`wmap-me${runAt ? " is-moving" : atSite ? " is-at-site" : ""}`} style={{ left: x, top: y }} aria-hidden="true">
                <span className="wmap-me-frame"><img src={meSrc} alt="" draggable={false} /></span>
              </span>
            );
          })()}
          {/* đang đi đường: nét tuyến còn lại, thẻ nơi đến + thời gian còn lại (Dừng chân ở thanh đáy) */}
          {p.travel && runAt && (() => {
            const j = p.travel, { i } = journeyLeg(j), end = j.path.length - 1;
            const pt = [runAt, ...j.path.slice(i + 1).map((id, k) => nodeAt(id, j.areas[i + 1 + k]))].map((q) => S(...q).join(",")).join(" ");
            const [x, y] = S(...runAt), total = journeySec(j);
            return <>
              <svg className="wmap-route" width={w} height={h} aria-hidden="true"><polyline points={pt} /></svg>
              <div className="wmap-pick wmap-trip" style={{ left: Math.min(Math.max(x, 110), w - 110), top: y - 40 }} role="status" aria-label="Đang đi đường">
                <b>{j.mode === "bay" ? "Bay" : "Đi"} tới {ZONE_BY_ID[j.path[end]]?.name ?? j.path[end]}</b>
                <small><UiIcon name="clock" />Còn {tripTime(journeyLeft(j))}</small>
                <div className="bar thin" style={{ width: "100%" }}><div className="bar-fill" style={{ width: `${Math.min(100, (j.t / total) * 100)}%` }} /></div>
              </div>
            </>;
          })()}
          {/* bẫy đã đặt: chín thì viền son; thú tới đó gặp sẽ sa bẫy mất máu */}
          {p.traps.map((t, i) => {
            const z = ZONE_BY_ID[t.zone];
            if (!z) return null;
            const [x, y] = S(...(t.area === SITE_AREA ? SITE_AT[t.zone] : inRect(areaBox(c, t.area), z.pos)));
            const ready = now >= t.readyAt;
            const label = `Bẫy ở ${z.name}: ${ready ? "đã chín, gặp thú ở đó sẽ sa bẫy" : `chín sau ${formatDuration((t.readyAt - now) / 1000)}`}`;
            return (
              <button key={i} type="button" className={`wmap-trap${ready ? " ready" : ""}`} style={{ left: x - 44, top: y - 4 }} aria-label={label} title={label}
                onClick={() => (graph.nodes.has(t.zone) && t.zone !== here.id ? pickSite(t.zone) : onMsg(label))}>
                <UiIcon name={ready ? "take" : "clock"} />
              </button>
            );
          })}
          {/* hoạt động đang mở (thú triều, sào huyệt, truyền thừa): dải huy hiệu gọn có tên phía trên sơn trại */}
          {(() => {
            const liveActs = ACT_MARKS.filter((m) => acts[m.id].live);
            if (!liveActs.length) return null;
            return (
              <div className="wmap-act-row" style={{ left: vx, top: vy - 46 }}>
                {liveActs.map((m) => {
                  const art = PLACE_ART[`act-${m.id}`];
                  return (
                    <button key={m.id} type="button" className={`wmap-act${act === m.id ? " picked" : ""}${art ? " has-art" : ""}`}
                      aria-label={`${m.name}: ${acts[m.id].text}`} title={acts[m.id].text} onClick={() => setAct(act === m.id ? null : m.id)}>
                      <span className="wmap-act-ico" aria-hidden="true">{art ? <img src={art} alt="" draggable={false} /> : <UiIcon name={m.id} />}</span>
                      <span className="wmap-act-name">{m.name}</span>
                    </button>
                  );
                })}
              </div>
            );
          })()}
          {act && acts[act].live && (
            <div className="wmap-pick" style={{ left: vx, top: vy - 56 }} role="dialog" aria-label={ACT_MARKS.find((m) => m.id === act)!.name}>
              <b>{ACT_MARKS.find((m) => m.id === act)!.name}</b>
              <small>{acts[act].text}</small>
              <small>Vào ở nút Hoạt động.</small>
            </div>
          )}
          {site && ZONE_BY_ID[site] && (graph.nodes.has(site) || zonesOf(p.areaKey).some((z) => z.id === site)) && (() => {
            const z = ZONE_BY_ID[site];
            const inGraph = graph.nodes.has(site);
            const [x, y] = inGraph
              ? S(...graph.nodes.get(site)!.at)
              : S(box0.x + z.pos[0] * box0.w, box0.y + z.pos[1] * box0.h);
            const on = site === here.id;
            const why = !on && (inGraph ? roadBlock(c, p, site) : walkBlock(p, site));
            const plRes = inGraph && !on && !why ? previewRes(site) : null;
            const pl = plRes && !("why" in plRes) ? plRes : null;
            const walkWhy = inGraph ? (plRes && "why" in plRes ? plRes.why : null) : null;
            const localPath = !inGraph && !on && !why ? walkPath(p, site) : null;
            const localCost = localPath ? pathStamina(localPath) : 0;
            const fly = inGraph && !on && !why ? flyCost(c, p, site) : null;
            const left = crossLeft(p), need = here.cross ?? 0, done = Math.max(0, need - left);
            const stuckTurns = left > 0 && ((!!walkWhy && walkWhy.includes("lượt")) || (typeof why === "string" && why.includes("lượt")));
            // thẻ rộng tối đa 270px / 86% màn: giữ trọn trong khung; địa danh ở nửa trên thì thẻ lật xuống dưới
            const cardHalf = Math.min(270, w * 0.86) / 2 + 8;
            return (
              <div className={`wmap-pick wmap-site-card${y < h / 2 ? " below" : ""}`} role="dialog" aria-label={z.name}
                style={{ left: Math.min(Math.max(x, cardHalf), w - cardHalf), top: y }}>
                <b>{z.name}</b>
                {/* chuột đã có bảng hover; máy cảm ứng không hover nên vẫn hiện thông tin trong thẻ */}
                <div className="wmap-site-more">{siteInfo(site)}</div>
                {on ? <small>Đang ở đây.</small> : why ? (
                  <div className="wmap-block-warn" role="alert">
                    <UiIcon name="lock" />
                    <div>
                      <b>{why}</b>
                      {stuckTurns && need > 0 && (
                        <div className="wmap-turn-prog">
                          <span>Đã đi {done}/{need} lượt ở {here.name}</span>
                          <div className="bar thin"><div className="bar-fill" style={{ width: `${Math.min(100, (done / need) * 100)}%` }} /></div>
                        </div>
                      )}
                    </div>
                  </div>
                ) : !inGraph ? (
                  <button type="button" className="btn btn-sm btn-primary" disabled={!!runAt || !localPath} onClick={() => { go(site); setSite(null); }}>
                    Đi bộ · <UiIcon name="stamina" />−{localCost} · {tripTime(localCost * TRAVEL_SEC_PER_STAMINA)}
                  </button>
                ) : <>
                  {pl ? <>
                    {pl.stop < pl.path.length - 1 && <small>Thể lực chỉ đủ tới {ZONE_BY_ID[pl.path[pl.stop]].name}</small>}
                    <button type="button" className="btn btn-sm btn-primary" disabled={!!runAt} onClick={() => travel(site, "bo")}>
                      Đi bộ · <UiIcon name="stamina" />−{pl.cost} · {tripTime(planSec(c, p, pl))}
                    </button>
                  </> : (
                    <div className="wmap-block-warn" role="alert">
                      <UiIcon name="lock" />
                      <div>
                        <b>{walkWhy ?? "Không đủ thể lực, hoặc không có đường bộ tới đây."}</b>
                        {stuckTurns && need > 0 && (
                          <div className="wmap-turn-prog">
                            <span>Đã đi {done}/{need} lượt ở {here.name}</span>
                            <div className="bar thin"><div className="bar-fill" style={{ width: `${Math.min(100, (done / need) * 100)}%` }} /></div>
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                  {fly !== null && (
                    <button type="button" className="btn btn-sm" disabled={!!runAt || p.chanNguyen < fly} onClick={() => travel(site, "bay")}>
                      Bay · −{fly} chân nguyên · {tripTime(planSec(c, p, { mode: "bay", path: [here.id, site], stop: 1, cost: fly, event: false }))}
                    </button>
                  )}
                </>}
              </div>
            );
          })()}
          {/* hỏi theo thương đội tới khu ở xa */}
          {pick && (() => {
            const b = areaBox(c, pick), [x, y] = S(b.x + b.w / 2, b.y + b.h / 2), why = travelBlock(c, p, pick);
            return (
              <div className="wmap-pick" style={{ left: x, top: y }} role="dialog" aria-label={areaName(pick)}>
                <b>{areaName(pick)}</b>
                {why ? <div className="wmap-block-warn" role="alert"><UiIcon name="lock" /><span>{why}</span></div> : (
                  <button type="button" className="btn btn-sm btn-primary" onClick={() => { updateProgress((cc, pp) => travelTo(cc, pp, pick)); setPick(null); }}>
                    {pick === home ? "Về núi nhà" : "Theo thương đội"} · <UiIcon name="stamina" />−{TRAVEL_STAMINA} · {tripTime(TRAVEL_STAMINA * TRAVEL_SEC_PER_STAMINA)}
                  </button>
                )}
              </div>
            );
          })()}
        </div>

        {/* rê chuột vào địa danh hoặc điểm trong khu đã tới: thông tin hiện ở góc trái (thẻ đang mở của chính nơi đó thì thôi) */}
        {hover && hover !== site && ZONE_BY_ID[hover] && (() => {
          const on = hover === here.id, inGraph = graph.nodes.has(hover);
          const why = !on && (inGraph ? roadBlock(c, p, hover) : walkBlock(p, hover));
          const plRes = inGraph && !on && !why ? previewRes(hover) : null;
          const pl = plRes && !("why" in plRes) ? plRes : null, walkWhy = plRes && "why" in plRes ? plRes.why : null;
          const local = !inGraph && !on && !why ? walkPath(p, hover) : null, localCost = local ? pathStamina(local) : 0;
          return (
            <aside className="wmap-hover" aria-live="polite">
              {siteInfo(hover)}
              <div className={`wmap-hover-go${why || walkWhy ? " is-blocked" : on ? " is-here" : ""}`}>
                {on ? <><UiIcon name="flag" /><span>Đang ở đây</span></>
                  : why ? <><UiIcon name="lock" /><span>{why}</span></>
                  : pl ? <><UiIcon name="stamina" /><span>Đi bộ {pl.stop} chặng · −{pl.cost} thể lực · {tripTime(planSec(c, p, pl))} · bấm để xem đường</span></>
                  : local ? <><UiIcon name="stamina" /><span>Đi bộ · −{localCost} thể lực · {tripTime(localCost * TRAVEL_SEC_PER_STAMINA)} · bấm để đi</span></>
                  : <><UiIcon name="lock" /><span>{walkWhy ?? "Chưa đủ thể lực đi bộ"}</span></>}
              </div>
            </aside>
          );
        })()}
        <div className="wmap-zoom" role="group" aria-label="Phóng bản đồ">
          <button type="button" aria-label="Phóng to" onClick={() => zoomTo(cam.z * ZOOM_STEP, w / 2, h / 2)}>+</button>
          <button type="button" aria-label="Thu nhỏ" onClick={() => zoomTo(cam.z / ZOOM_STEP, w / 2, h / 2)}>−</button>
          <button type="button" aria-label="Về chỗ đang đứng" title="Về chỗ đang đứng" onClick={() => { const [x, y] = hereAt(); flyTo({ x, y, z: zHere }); }}><UiIcon name="flag" /></button>
          <button type="button" aria-label="Xem cả Ngũ Vực" title="Xem cả Ngũ Vực" onClick={() => flyTo({ x: WORLD_W / 2, y: WORLD_H / 2, z: zMin })}><UiIcon name="mountain" /></button>
        </div>
      </>}
    </div>
  );
}

