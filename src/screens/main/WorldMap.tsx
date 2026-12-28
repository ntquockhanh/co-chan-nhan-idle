/**
 * Bản đồ lớn: tranh Ngũ Vực → tranh vực → tranh khu chồng lên nhau, phóng to tới đâu tranh chi tiết hiện tới đó.
 * Sương phủ nơi chưa tới (game/worldFog.ts). Địa danh nối nhau bằng đường mòn: chạm một nơi → thẻ xem trước tuyến
 * (thể lực / chân nguyên) → bấm Đi bộ hoặc Bay, dấu nhân vật chạy theo đường vài giây là tới (game/worldTravel.ts).
 */
import { Suspense, lazy, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import type { Character, Progress } from "../../game/types";
import { AREA_FADE, MAX_AREA_ZOOM, REGION_FADE, REGION_GATE_RANK, REGION_RECT, SOLO_MAP, SOLO_SIGHT, WORLD_ART, siteAt, WORLD_H, WORLD_W, areaRegion, zoneAt } from "../../data/worldMap";
import { REGIONS, REGION_IDS, type RegionId } from "../../data/regions";
import { DANGER_LABEL, ROUTE_AREAS, SITE_AREA, SITE_REGION, ZONE_BY_ID, areaKeyOf, defaultZoneId, zonesOf } from "../../data/exploreZones";
import { factionById } from "../../data/factions";
import { WORLD_SITES } from "../../data/worldSites";
import { REGION_LABELS } from "../../data/regionLabels";
import { REGION_MAP_W } from "../../data/regionMaps";
import { ZONE_MAPS } from "../../data/zoneMaps";
import { TERRAIN } from "../../data/hexTerrain";
import { HUNT_SIGHT, HUNT_SIGHT_WOODS, PREY_SIGHT, beastThreats, hexSettle, hexStep } from "../../game/hexWalk";
import { hexAt, hexGrid, hexRoute } from "../../game/hexMap";
import { activeHint, flyCost, herePos, hexHere, walkMult, spotTarget, soloDone, soloSight, soloUnknown, soloView, planSec, planTravel, roadGraph, siteLock, startTravel, startVillageTrip, startWalk, travelBlock as roadBlock, villageEnterBlock, villageLegCost, type TravelPlan } from "../../game/worldTravel";
import { FirstScene, HelpTip } from "./Help";
import { hasSeenHelp, markHelpSeen } from "../../game/help";
import { VILLAGE_NODE, journeyLeg, journeySec, tripTime } from "../../game/journey";
import { TRAVEL_SEC_PER_STAMINA } from "../../data/zoneLinks";
import { BOON_LOOT_MULT, BOON_LOOT_TURNS, BOON_NAME, BOON_WILD_MULT, NEST_WILD_MULT, lootBoonLeft, regionBoons, regionNests, type SiteBoon, type SiteNest } from "../../game/siteBoons";
import { actStatus } from "../../game/exploreHints";
import { formatDuration } from "../../game/progression";
import { ENEMIES } from "../../combat/battle";
import { KING_MULT, beastTrait, dangerOf } from "../../data/beastTraits";
import { GU_GAME } from "../../data/guGame";
import { lootName } from "../../data/exploreLoot";
import { LOCAL_AREAS } from "../../data/localAreas";
import { ZONE_ICON } from "../../data/zoneLinks";
import { ZONE_ICON_ART } from "../../art/zoneIcons";
import { PLACE_ART } from "../../data/placeArt";
import { faceArt } from "../../data/charArt";
import { currentZone, encounterEnemy, villageBlock } from "../../game/explore";
import { crossLeft, pathStamina, planWalk, walkBlock, walkPath } from "../../game/zoneWalk";
import { areaBox, fogPoints, knownZones, villagePos } from "../../game/worldFog";
import { updateProgress } from "../../game/gameStore";
import { BEAST_SLOT_MS, INTEL_SIMS, INTEL_WIN_EASY, INTEL_WIN_RISKY, SPAWN_ACT_STAMINA, beastIntel, itemIntel, kingGu, SPAWN_WINDOW_MS, claimSpawn, spawnHere, spawnName, spawnPlace, spawnWindow, type Spawn } from "../../game/spawns";
import { BEAST_ART } from "../../data/beastArt";
import { guArtOf } from "../../data/guArt";
import { materialArtOf } from "../../data/itemArt";
import { UiIcon } from "../../art/uiIcons";
import QuestMarker from "./QuestMarker";
import NpcLayer from "./NpcLayer";
import HexLayer from "./HexLayer";
import { rumor, spotInfo } from "../../game/soloHint";
import SolidFog from "./SolidFog";
import WorldFog from "./WorldFog";
import WorldTiles from "./WorldTiles";
import { PAN_COMMIT, useWorldCamera, type Cam } from "./useWorldCamera";
import { useStore } from "../../game/store";
import { debugMapFps, debugNoFog, debugPixiCrowd, debugSpeed } from "../../debug/debugState";
import MapFps from "./MapFps";
import type { BeastMark, GlintMark } from "./PixiMapLayer";
import { glowOf } from "../../art/dodgeFx";
import { rarityMeta } from "../../data/itemRarity";
import { useFx } from "../../game/fxLevel";
import { mapHomes } from "../../game/mapHomes";

/** Bản thử PixiJS (bật ở bảng debug): tải riêng khi bật */
const PixiMapLayer = lazy(() => import("./PixiMapLayer"));
/** Bản thử: thương đội đi lại giữa sơn trại nhà và cổng thành Thương gia (chỉ là hình) */
const CARAVAN_TO = "tgt-cong-thanh";

/** 0 → 1 mượt giữa hai mốc */
const smooth = ([a, b]: readonly [number, number], v: number) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
/** Cắt bớt hai đầu đoạn đường theo bán kính huy hiệu để dây chỉ đỏ bắt đầu/kết thúc ngay viền ngoài vòng tròn */
function trimRouteEnds(pts: [number, number][], startPad: number, endPad: number): [number, number][] {
  if (pts.length < 2) return pts;
  const out = pts.map(([x, y]): [number, number] => [x, y]);
  const shift = (from: [number, number], toward: [number, number], pad: number): [number, number] => {
    const dx = toward[0] - from[0], dy = toward[1] - from[1], len = Math.hypot(dx, dy);
    if (len <= 1 || pad <= 0) return from;
    const d = Math.min(pad, len * 0.42);
    return [from[0] + (dx / len) * d, from[1] + (dy / len) * d];
  };
  if (out.length === 2) {
    const [a, b] = out;
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const scale = len > 0 && startPad + endPad > len * 0.84 ? (len * 0.84) / (startPad + endPad) : 1;
    out[0] = shift(a, b, startPad * scale);
    out[1] = shift(b, a, endPad * scale);
  } else {
    out[0] = shift(out[0], out[1], startPad);
    const n = out.length - 1;
    out[n] = shift(out[n], out[n - 1], endPad);
  }
  return out;
}
/** Độ căng đường chỉ đỏ: 6 = Catmull-Rom chuẩn; số lớn hơn thì đoạn giữa hai điểm thẳng hơn, ôm sát điểm hơn */
const ROUTE_TENSION = 6;
/** Huy hiệu khu lớn (.wmap-area-node.has-art): tâm tranh tròn nằm trên tâm nút chừng ấy px (vì có tên bên dưới), bán kính viền */
const AREA_SEAL_DY = -10, AREA_SEAL_R = 30;
type Pt = [number, number];
/** Đoạn thứ i của đường chỉ đỏ (Catmull-Rom → Bézier bậc ba, đi qua đúng từng điểm): [đầu, kéo 1, kéo 2, cuối] */
function routeSeg(pts: Pt[], i: number): [Pt, Pt, Pt, Pt] {
  const n = pts.length - 1, p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(n, i + 2)];
  return [p1, [p1[0] + (p2[0] - p0[0]) / ROUTE_TENSION, p1[1] + (p2[1] - p0[1]) / ROUTE_TENSION],
    [p2[0] - (p3[0] - p1[0]) / ROUTE_TENSION, p2[1] - (p3[1] - p1[1]) / ROUTE_TENSION], p2];
}
const lerp = (a: Pt, b: Pt, t: number): Pt => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
/** Cắt đoạn Bézier tại t (de Casteljau), giữ nửa sau: điểm đầu của nửa sau chính là điểm trên đường tại t */
function segTail([a, b, c, d]: [Pt, Pt, Pt, Pt], t: number): [Pt, Pt, Pt, Pt] {
  const ab = lerp(a, b, t), bc = lerp(b, c, t), cd = lerp(c, d, t), abc = lerp(ab, bc, t), bcd = lerp(bc, cd, t);
  return [lerp(abc, bcd, t), bcd, cd, d];
}
/** Điểm trên đường chỉ đỏ ở đoạn i, phần f (nhân vật đang đi chạy đúng trên đường đã xem trước) */
const routeAt = (pts: Pt[], i: number, f: number): Pt => segTail(routeSeg(pts, i), f)[0];
/** Đường cong qua mọi điểm (từ đoạn i, phần f trở đi) + toạ độ và góc tiếp tuyến tại điểm cuối */
function routePathGeom(pts: Pt[], i0 = 0, f0 = 0): { d: string; tip: Pt; angle: number } | null {
  if (pts.length < 2) return null;
  const n = pts.length - 1, fx = (v: number) => v.toFixed(1);
  let d = "", prev: Pt = pts[0];
  for (let i = i0; i < n; i++) {
    const [a, b, c, e] = i === i0 && f0 > 0 ? segTail(routeSeg(pts, i), f0) : routeSeg(pts, i);
    if (i === i0) d = `M${fx(a[0])},${fx(a[1])}`;
    d += ` C${fx(b[0])},${fx(b[1])} ${fx(c[0])},${fx(c[1])} ${fx(e[0])},${fx(e[1])}`;
    prev = c;
  }
  const last = pts[n];
  return { d, tip: last, angle: (Math.atan2(last[1] - prev[1], last[0] - prev[0]) * 180) / Math.PI };
}
/** Dấu chân mực (người chơi chốt 2026-12-18 thay đường chỉ đỏ): cách nhau ngần này px màn hình, lệch trái / phải ngần này */
const STEP_GAP = 24, STEP_SIDE = 5.5;
/** Cỡ dấu chân (người chơi chốt 2026-12-18: to hơn) */
const STEP_SCALE = 1.6;
/** Vệt dấu chân sau lưng khi đang đi: nhạt hết sau ngần này dấu */
const STEP_TRAIL = 10;
/** Dấu chân trên tuyến: lấy mẫu dọc đường cong (từ đoạn i0, phần f0), mỗi STEP_GAP px một dấu, kèm góc hướng đi */
function routeSteps(pts: Pt[], i0 = 0, f0 = 0): { at: Pt; ang: number }[] {
  if (pts.length < 2) return [];
  const out: { at: Pt; ang: number }[] = [], bez = ([a, b, c, d]: [Pt, Pt, Pt, Pt], t: number): Pt => {
    const u = 1 - t;
    return [u * u * u * a[0] + 3 * u * u * t * b[0] + 3 * u * t * t * c[0] + t * t * t * d[0], u * u * u * a[1] + 3 * u * u * t * b[1] + 3 * u * t * t * c[1] + t * t * t * d[1]];
  };
  // dấu đầu tiên đặt ngay điểm đầu tuyến
  let prev: Pt | null = null, run = STEP_GAP;
  for (let i = i0; i < pts.length - 1; i++) {
    const seg = i === i0 && f0 > 0 ? segTail(routeSeg(pts, i), f0) : routeSeg(pts, i);
    for (let k = 0; k <= 24; k++) {
      const q = bez(seg, k / 24);
      if (prev) {
        const dx = q[0] - prev[0], dy = q[1] - prev[1], len = Math.hypot(dx, dy);
        run += len;
        if (run >= STEP_GAP && len > 0) { run = 0; out.push({ at: q, ang: Math.atan2(dy, dx) }); }
      }
      prev = q;
    }
  }
  return out;
}
/** Vẽ dấu chân mực (bàn chân hướng theo đường, so le trái / phải); `cls` theo kiểu (xem trước, thiếu thể lực, đã đi, sắp đi), `fade` cho từng dấu */
function InkSteps({ steps, cls, from = 0, fade }: { steps: { at: Pt; ang: number }[]; cls: string; from?: number; fade?: (k: number) => number }) {
  return <g className={`ink-steps ${cls}`}>
    {steps.map(({ at, ang }, k) => {
      const side = (from + k) % 2 ? STEP_SIDE : -STEP_SIDE, deg = (ang * 180) / Math.PI;
      const x = at[0] - Math.sin(ang) * side, y = at[1] + Math.cos(ang) * side;
      return (
        <g key={from + k} transform={`translate(${x.toFixed(1)},${y.toFixed(1)}) rotate(${deg.toFixed(1)}) scale(${STEP_SCALE})`} style={{ "--k": k, opacity: fade?.(k) } as CSSProperties}>
          <ellipse className="step-sole" cx={0.6} cy={0} rx={3.6} ry={1.9} />
          <ellipse className="step-heel" cx={-3.9} cy={0} rx={1.5} ry={1.4} />
        </g>
      );
    })}
  </g>;
}
/** Tên ngắn của khu trên bản đồ (tên đầy đủ ở thẻ hỏi đường) */
const AREA_SHORT: Record<string, string> = { "thuong-doi": "Đường thương đội", "tam-xoa": "Tam Xoa sơn", "ho-tien": "Hồ Tiên" };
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
  // khu lớn thêm 2026-12-16: huy hiệu cắt tròn từ tranh khu
  "thuong-gia-thanh": "khu-thuong-gia-thanh",
  "nghia-thien": "khu-nghia-thien",
  "thiet-gia-thanh": "khu-thiet-gia-thanh",
  "ho-tien": "khu-ho-tien",
  "vuong-dinh": "khu-vuong-dinh",
};
/** Màn dọc: khi đứng ở vùng, tranh khu phóng tới phần này của mức phủ kín khung */
const AREA_COVER = 0.6;
/** Tranh khu đang đứng hiện dần trong khoảng này (bội số của mức tranh khu vừa khung) */
const AREA_ART_FADE = [0.5, 0.8] as const;
/** Phóng mỗi lần bấm nút +/− */
const ZOOM_STEP = 1.6;
/** Bốn cạnh tranh vực riêng mờ dần vào nền giấy ngần này px (toạ độ tranh, không phải màn hình) */
const SOLO_EDGE_FADE = 60;
/** Thẻ đi tới chỗ trống: đặt phía xa nhân vật cho khỏi che; điểm chạm sát mép trên hơn ngần này px thì buộc đặt dưới */
const CARD_EDGE_ROOM = 110;
/** Hình nhân vật nổi trên chỗ đứng ngần này px (khớp translate của .wmap-me / .wmap-me.is-at-site), đuôi nhọn dài ngần này */
const ME_LIFT = 34, ME_LIFT_SITE = 14, ME_TAIL = 6;
/** Bàn tay chỉ chạm (gợi ý đi bằng chạm chỗ trống): tắt hẳn sau lần đầu đi bằng cách này (lưu seenHelp) */
const SPOT_HAND_ID = "tay-buoc-o";
/** Đi theo ô: mỗi bước cách nhau ngần này ms; hình nhân vật trượt sang ô mới trong STEP_GLIDE_MS */
const STEP_MS = 270, STEP_GLIDE_MS = 220;
/** Đang đi đường: dấu nhân vật nhích mỗi ngần này ms (một chặng dài cả phút nên không cần đủ từng khung hình) */
const TRAVEL_DRAW_MS = 50;
/** Nhảy xa hơn ngần này px tranh (bay tới, chết về trại) thì hiện luôn ở chỗ mới, không trượt */
const HEX_JUMP = 60;
/** Thẻ của ô vừa chạm cách tâm ô ngần này px tranh (không đè lên ô) */
const HEX_CARD_GAP = 16;
/** Đang đi theo ô: các ô còn lại, đích (địa điểm / món cần lấy / vào trại), và có phải chỉ đi được một đoạn không */
interface HexTrip { cells: number[]; goal?: string; claim?: string; village?: boolean; short?: boolean }
/** Mức phóng khi đứng ở một địa danh (pixel màn / pixel tranh Ngũ Vực) */
const SITE_ZOOM = 2.5;
/** Từ mức phóng này mới hiện tên địa danh (dưới mức này chỉ hiện dấu cho đỡ chen chữ) */
const SITE_LABEL_Z = 1.5;
/** Hoạt động có dấu trên bản đồ (biểu tượng trùng id) */
type ActKey = "tide" | "lair";
const ACT_MARKS: { id: ActKey; name: string }[] = [{ id: "tide", name: "Thú triều" }, { id: "lair", name: "Sào huyệt" }];
/** Dấu trên bản đồ ở ngoài khung quá ngần này px thì khỏi vẽ (chừa phần kéo chưa vẽ lại) */
const OUT = PAN_COMMIT + 40;
/** Huy hiệu hoạt động nằm dưới tâm sơn trại ngần này px (chừa tên trại); cao ngần này, thẻ thông tin mở ngay dưới */
const ACT_BADGE_DY = 42, ACT_BADGE_H = 74;

/** Chỗ Cổ Sư qua đường vừa chỉ: khung nhìn dừng ở đó ngần này rồi về; quá HINT_FRESH_MS thì không lướt nữa */
const HINT_LOOK_MS = 2600, HINT_FRESH_MS = 5000;
/** Thẻ Cổ Sư kể tối đa ngần này món hay gặp */
const HINT_FINDS = 5;
/** Nút chỉ hướng tới chỗ đó cách mép màn hình ngần này px (chừa thanh trên, thanh dưới) */
const HINT_EDGE = { x: 72, top: 205, bottom: 230 };

/** Tên trên tranh chỉ hiện khi nằm trong phần này của vòng tan sương (sát viền sương đã che) */
const LABEL_CLEAR = 0.85;
/** Huy hiệu "?" cách mép trên chưa tới ngần này px thì thẻ gợi ý nằm phía dưới; nửa bề ngang thẻ, để giữ thẻ trong khung */
const UNKNOWN_CARD_ROOM = 250, UNKNOWN_CARD_HALF = 128;

/** Chỗ của một hình trên bản đồ riêng (toạ độ tranh, cỡ, lệch theo px màn), để lúc phóng dời thẳng mà không qua React (xem `place`) */
const pin = (at: Pt, { size = [0, 0], off = [0, 0] }: { size?: Pt; off?: Pt } = {}) => ({ "data-pin": [...at, ...size, ...off].join() });

interface Props { c: Character; p: Progress; onMsg: (m: string, tone?: "buy" | "warn") => void; /** bản đồ đang bị khóa chạm (gặp chuyện, đang đánh): đừng mở cảnh thoại, không bấm được */ locked?: boolean }

export default function WorldMap({ c, p, onMsg, locked }: Props) {
  const home = areaKeyOf(c);
  const homeGateId = defaultZoneId(home);
  const homeGate = ZONE_BY_ID[homeGateId];
  const faction = factionById(c.factionId);
  const villageWhy = villageBlock(c, p);
  const vCost = villageLegCost(c);
  // chỗ ấn sơn trại trong khung khu nhà (0–1), tính từ đúng chỗ sơn trại trên bản đồ lớn (bản đồ riêng đặt tay từng vùng)
  const vBox = areaBox(c, home), vAt = villagePos(c), vLocal = [(vAt[0] - vBox.x) / vBox.w, (vAt[1] - vBox.y) / vBox.h];
  const here = currentZone(p);
  const atSite = p.areaKey === SITE_AREA;
  // đứng ở địa danh: mốc phóng vẫn theo tranh khu nhà
  const box0 = areaBox(c, atSite ? home : p.areaKey);
  /** phóng vừa khít tranh khu: mốc để tính tranh nào hiện rõ */
  const fitArea = (s: { w: number; h: number }) => Math.min(s.w / box0.w, s.h / box0.h);
  /** phóng phủ kín khung bằng tranh khu (màn dọc: tranh khu rộng hơn màn, kéo ngang được) */
  const coverArea = (s: { w: number; h: number }) => Math.max(s.w / box0.w, s.h / box0.h);
  /** thử nghiệm: vực có tranh riêng làm bản đồ lớn (chỉ thấy vực nhà, không tranh Ngũ Vực / tranh khu) */
  const solo = SOLO_MAP[c.regionId];
  // khu đang đứng có tranh riêng: hiện khi phóng sát vào khu
  const deep = !solo && !atSite && !!ZONE_MAPS[p.areaKey];
  // bản đồ riêng: phóng to nhất chỉ tới mức tranh khu vừa khung (người chơi chốt 2026-12-18), thu nhỏ thì được
  const { box, size, cam, setCam, flyTo, zoomTo, zMin, bind, live, rig } = useWorldCamera(
    (s) => (solo ? Math.max(fitArea(s), coverArea(s) * AREA_COVER) : Math.max(fitArea(s), coverArea(s)) * MAX_AREA_ZOOM), solo?.view);
  const zArea = size.w ? fitArea(size) : 1;
  /** độ phóng khi đứng ở một vùng: tranh khu vừa khung, màn dọc thì phóng thêm cho các vùng khỏi chen nhau */
  const zHere = !size.w ? 1 : atSite ? SITE_ZOOM : Math.max(zArea, coverArea(size) * AREA_COVER);
  const noFog = useStore(debugNoFog); // DEV: tắt sương
  const fxLevel = useFx();
  const pixiWant = fxLevel !== "tat" && !!solo && !!hexGrid(c.regionId), pixiCrowd = useStore(debugPixiCrowd), showFps = useStore(debugMapFps);
  /** PixiJS đã vẽ xong khung đầu: lúc đó mới bỏ sương và hình thú bản cũ */
  const [pixiReady, setPixiReady] = useState(false);
  useEffect(() => { if (!pixiWant) setPixiReady(false); }, [pixiWant]);
  const pixiOn = pixiWant && pixiReady;
  const [pick, setPick] = useState<string | null>(null); // khu ở xa vừa chọn: hỏi có theo thương đội không
  const [site, setSite] = useState<string | null>(null); // địa danh vừa chạm: thẻ xem và hỏi có đi không
  const [hover, setHover] = useState<string | null>(null); // địa danh đang rê chuột (chuột thôi, chạm thì mở thẻ)
  const [villagePick, setVillagePick] = useState(false); // chạm huy hiệu sơn trại khi đang ở xa: mở thẻ đường về
  const [villageHover, setVillageHover] = useState(false); // rê chuột vào huy hiệu sơn trại
  const [areaHover, setAreaHover] = useState<string | null>(null); // rê chuột vào huy hiệu khu lớn (khu khác)
  const [act, setAct] = useState<ActKey | null>(null); // dấu hoạt động (thú triều, sào huyệt) vừa chạm
  /** bản đồ riêng: chuyến đi theo ô đang chạy (người chơi chốt 2026-12-22). Mỗi bước lưu ngay nên rời màn giữa chừng thì đứng lại ở ô đang tới */
  const [walk, setWalk] = useState<HexTrip | null>(null);
  const [spawnHover, setSpawnHover] = useState<Spawn | null>(null); // rê chuột qua: hiện tên, loại, chỗ
  const [spotPick, setSpotPick] = useState<{ at: [number, number]; to: string } | null>(null); // bản đồ riêng: chỗ trống vừa chạm trong vòng tầm nhìn
  const now = Date.now();
  /** dấu biến cố đang có ở mọi vực (bốc theo khung giờ; tính lại mỗi phút) */
  const boons = useMemo(() => new Map<string, SiteBoon>(REGION_IDS.flatMap((r) => regionBoons(r, now)).map((b) => [b.site, b])), [Math.floor(now / 60_000)]); // eslint-disable-line react-hooks/exhaustive-deps
  const acts = actStatus(c, p, now);
  /** tổ dã Cổ ở mọi vực (dời chỗ theo khung vài ngày; tính lại mỗi phút) */
  const nests = useMemo(() => new Map<string, SiteNest>(REGION_IDS.flatMap((r) => regionNests(r, now)).map((n) => [n.site, n])), [Math.floor(now / 60_000)]); // eslint-disable-line react-hooks/exhaustive-deps
  /** bản đồ riêng: thú / Cổ đang hiện quanh các chỗ (đổi theo khung giờ, chuyển, đã lấy) */
  /** ảnh dã thú / Cổ / vật liệu trên bản đồ (thiếu ảnh thì dùng biểu tượng) */
  const spawnArt = (s: Spawn) => s.kind === "thu" ? BEAST_ART[s.def]?.src : s.kind === "co" ? guArtOf(s.def, GU_GAME[s.def]?.path) : materialArtOf(s.def);
  /** thú / vật phẩm chưa lấy trong khung, chỉ ở chỗ đã hết sương và đủ điều kiện (người chơi chốt 2026-12-18: chưa tới / chưa đủ thì không hiện) */
  const sight = useMemo(() => (solo ? soloSight(c, p) : null), [solo, c, p.visitedZones, p.exploreZone, p.rank, p.soloAt, p.soloSeen, p.soloHint]); // eslint-disable-line react-hooks/exhaustive-deps
  /** thú / vật phẩm đang hiện: tự sinh ngẫu nhiên quanh chỗ đứng (người chơi chốt 2026-12-18, vật phẩm 2026-12-22) */
  const spawns = useMemo(() => (solo ? soloView(c, p, now) : []), [solo, sight, spawnWindow(now), Math.floor(now / BEAST_SLOT_MS), p.rank, p.spawnClaims, p.exploreZone, p.soloAt, p.soloBeasts, c.regionId]); // eslint-disable-line react-hooks/exhaustive-deps
  /** các nút hình, chỉ dựng lại khi bộ thú / vật phẩm hay món đang chọn đổi (không theo máy quay) */
  const spawnEls = useMemo(() => spawns.map((s) => {
    const foe = s.kind === "thu" ? encounterEnemy({ enemyId: s.def, pack: s.pack, king: s.king }) : null, danger = foe && dangerOf(foe, p.rank); // cả bầy có thể tính chuyển cao hơn con lẻ
    return (
    <button key={s.id} type="button" className={`wmap-spawn k-${s.kind}${s.pack ? " is-pack" : ""}${danger ? ` dg-${danger}` : ""}`}
      style={{ "--x": s.at[0], "--y": s.at[1] } as CSSProperties} aria-label={`${spawnName(s)} ở ${spawnPlace(s)}`}
      onMouseEnter={() => setSpawnHover(s)} onMouseLeave={() => setSpawnHover((cur) => (cur?.id === s.id ? null : cur))}
      onClick={() => { setSite(null); setPick(null); setVillagePick(false); setAct(null); setSpotPick(null); pickRef.current(s); }}>
      {spawnArt(s) ? <>
          {/* bầy: hai bóng cùng loài phía sau và số con (người chơi chốt 2026-12-18) */}
          {s.pack ? <><img className="pack-ghost g1" src={spawnArt(s)} alt="" draggable={false} /><img className="pack-ghost g2" src={spawnArt(s)} alt="" draggable={false} /></> : null}
          <img src={spawnArt(s)} alt="" draggable={false} />
          {s.pack ? <b className="pack-count">{s.pack + 1}</b> : null}
          {danger ? <b className="danger-mark">{s.king ? "♛" : `${foe!.rank} chuyển`}</b> : null}
        </> : <UiIcon name={s.kind === "thu" ? "fight" : s.kind === "co" ? "herb" : "take"} />}
    </button>
    );
  }), [spawns]); // eslint-disable-line react-hooks/exhaustive-deps

  const hex = solo ? hexGrid(c.regionId) : null, hexMe = hex ? hexHere(c, p) : -1;
  const threats = useMemo(() => (hex && !p.travel ? beastThreats(c, p, now) : []), [spawns, hexMe]); // eslint-disable-line react-hooks/exhaustive-deps
  /** lớp PixiJS: thú cần vẽ, và đường thương đội từ sơn trại tới thành Thương gia */
  const pixiBeasts = useMemo((): BeastMark[] => (!pixiWant ? [] : spawns.flatMap((s) => {
    const src = s.kind === "thu" && spawnArt(s);
    if (!src) return [];
    const foe = encounterEnemy({ enemyId: s.def, pack: s.pack, king: s.king }), danger = dangerOf(foe, p.rank);
    return [{ id: s.id, at: s.at, src, loi: beastTrait(s.def).path === "loi", lead: s.def === "loi-quan-lang", fly: !!BEAST_ART[s.def]?.fly, pack: s.pack ?? 0, danger, label: danger === "vuong" ? "♛" : danger ? `${foe.rank} chuyển` : "" }];
  })), [pixiWant, spawns]); // eslint-disable-line react-hooks/exhaustive-deps
  /** ánh dã Cổ (màu lưu phái) và vật liệu (màu bậc hiếm) */
  const pixiGlints = useMemo((): GlintMark[] => (!pixiWant ? [] : spawns.flatMap((s) => {
    if (s.kind === "thu") return [];
    const { tier, color } = rarityMeta(s.kind === "co" ? "gu" : "mat", s.def), path = s.kind === "co" ? GU_GAME[s.def]?.path : undefined;
    return [{ id: s.id, at: s.at, color: path ? `rgb(${glowOf(path)})` : color, tier }];
  })), [pixiWant, spawns]);
  const pixiHomes = useMemo(mapHomes, []);
  const pixiRoad = useMemo((): [number, number][] => {
    if (!pixiWant || !hex) return [];
    const from = hexAt(hex, villagePos(c), true);
    return [from, ...(hexRoute(hex, from, hexAt(hex, roadGraph(c).nodes.get(CARAVAN_TO)?.at ?? villagePos(c), true)) ?? [])].map((n) => hex.at[n]);
  }, [pixiWant, hex, c.regionId, c.factionId]); // eslint-disable-line react-hooks/exhaustive-deps
  /** hình nhân vật trên bản đồ riêng: đặt ở ô mới rồi trượt tới từ ô cũ (trình duyệt tự chạy, React không vẽ lại từng khung) */
  const meEl = useRef<HTMLSpanElement>(null), glideFrom = useRef<Pt | null>(null);
  useLayoutEffect(() => {
    if (!hex) return;
    const to = hex.at[hexMe], from = glideFrom.current;
    glideFrom.current = to;
    if (!from || Math.hypot(from[0] - to[0], from[1] - to[1]) > HEX_JUMP || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    meEl.current?.animate([{ transform: `translate(${(from[0] - to[0]) * cam.z}px, ${(from[1] - to[1]) * cam.z}px)` }, { transform: "none" }], STEP_GLIDE_MS);
  }, [hex, hexMe]); // eslint-disable-line react-hooks/exhaustive-deps
  /** chỗ nhân vật đang đứng (toạ độ tranh) */
  const mePos = (): Pt => (hex ? hex.at[hexMe] : herePos(c, p));

  const graph = roadGraph(c);
  const homeRegion = areaRegion(home, c.regionId);
  /** toạ độ Ngũ Vực của một chặng (vùng khu nhà không có trong mạng đường thì lấy theo tranh khu) */
  const nodeAt = (id: string, area: string): [number, number] =>
    id === VILLAGE_NODE ? villagePos(c) : (graph.nodes.get(id)?.at ?? zoneAt(c, area, id));
  /** vùng trong khu khác (không phải khu đang đứng) bị ẩn trên bản đồ: đường chỉ đỏ đi tới huy hiệu khu đó thay cho vùng */
  const inBadge = (id: string, area: string) => !solo && id !== VILLAGE_NODE && area !== SITE_AREA && area !== p.areaKey;
  const routeNodeAt = (id: string, area: string): [number, number] => {
    if (!inBadge(id, area)) return nodeAt(id, area);
    const b = areaBox(c, area);
    return [b.x + b.w / 2, b.y + b.h / 2];
  };
  // Nội suy mượt thời gian chuyến đi (mỗi TRAVEL_DRAW_MS) thay vì nhảy bậc mỗi 1 giây
  const [liveT, setLiveT] = useState(0);
  const travelRef = useRef<{ baseT: number; at: number } | null>(null);
  const travelT = p.travel?.t ?? -1;
  const travelTotal = p.travel ? journeySec(p.travel) : 0;
  useEffect(() => {
    if (travelT < 0 || travelTotal <= 0) { travelRef.current = null; setLiveT(0); return; }
    travelRef.current = { baseT: travelT, at: performance.now() };
    setLiveT(travelT);
    let raf = 0, drawn = 0;
    const step = (now: number) => {
      const ref = travelRef.current;
      if (!ref) return;
      const spd = Math.max(1, debugSpeed.get());
      const nextT = Math.min(travelTotal, ref.baseT + ((now - ref.at) / 1000) * spd);
      if (now - drawn >= TRAVEL_DRAW_MS || nextT >= travelTotal) { drawn = now; setLiveT(nextT); }
      if (nextT < travelTotal) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [travelT, travelTotal]);

  /** các điểm của chuyến đang đi (toạ độ tranh); bản đồ riêng: hai đầu là chỗ đứng / hình thú, vật phẩm nếu có */
  const tripAt = (j: NonNullable<typeof p.travel>): [number, number][] =>
    j.path.map((id, k) => (k === 0 && j.from) ? j.from : (k === j.path.length - 1 && j.to) ? j.to : routeNodeAt(id, j.areas[k]));
  /** đang đi đường: dấu nhân vật ở đâu trên đoạn đang đi (toạ độ Ngũ Vực cho nút "Về chỗ đang đứng") */
  const runAt: [number, number] | null = (() => {
    const j = p.travel;
    if (!j) return null;
    const { i, f } = journeyLeg({ ...j, t: Math.max(j.t, liveT) });
    return routeAt(tripAt(j), i, f);
  })();
  const hereAt = (): [number, number] => runAt ?? (hex ? hex.at[hexMe] : herePos(c, p));
  // mở lần đầu: đứng ở vùng hiện tại, tranh khu đầy khung
  useEffect(() => { if (size.w && !cam.z) { const [x, y] = hereAt(); setCam({ x, y, z: zHere }); } }, [size.w, zHere]); // eslint-disable-line react-hooks/exhaustive-deps
  // đổi khu (theo thương đội) hoặc dấu nhân vật nhảy sang vùng khác: khung nhìn bay theo
  useEffect(() => { if (cam.z && !hex) { const [x, y] = herePos(c, p); flyTo({ x, y, z: Math.max(cam.z, zHere) }); } }, [p.areaKey, p.exploreZone]); // eslint-disable-line react-hooks/exhaustive-deps
  // đi theo ô: khung nhìn theo từng bước, giữ mức phóng đang xem
  useEffect(() => { if (hex && cam.z) { const [x, y] = hex.at[hexMe]; flyTo({ x, y, z: cam.z }); } }, [hexMe]); // eslint-disable-line react-hooks/exhaustive-deps

  // vừa được Cổ Sư qua đường chỉ chỗ: khung nhìn lướt tới đó rồi về lại chỗ đứng (thẻ sự kiện vừa đóng nên bản đồ có thể mới dựng lại)
  const hint = activeHint(c, p), hintShown = useRef(0), hintBack = useRef(0);
  useEffect(() => {
    if (!hint || !cam.z || hintShown.current === hint.t || Date.now() - hint.t > HINT_FRESH_MS) return;
    hintShown.current = hint.t;
    const z = cam.z, [x, y] = herePos(c, p);
    flyTo({ x: hint.at[0], y: hint.at[1], z });
    hintBack.current = window.setTimeout(() => flyTo({ x, y, z }), HINT_LOOK_MS);
  }, [hint?.t, !cam.z]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => clearTimeout(hintBack.current), []);
  const hintCard = useMemo(() => (hint ? spotInfo(c, p, { at: hint.at, ids: [hint.id] }) : null), [hint?.t, hexMe, spawns, p.gu]); // eslint-disable-line react-hooks/exhaustive-deps

  /** chỗ chưa tới gần nhất, còn trong sương: huy hiệu "?" kèm gợi ý (người chơi yêu cầu 2026-12-22) */
  const unknown = useMemo(() => (hex && !noFog ? soloUnknown(c, p).flatMap((u) => { const info = spotInfo(c, p, u); return info ? [{ ...u, tale: rumor(p, u.ids, info) }] : []; }) : []), [sight, noFog, spawns, p.gu, p.materials, p.quests, p.mainQuest]); // eslint-disable-line react-hooks/exhaustive-deps
  const [unkOpen, setUnkOpen] = useState<string | null>(null); // huy hiệu "?" đang mở gợi ý
  // gặp chuyện / vào trận: bản đồ nằm dưới lớp phủ, dừng đi và đóng mọi thẻ đang mở
  useEffect(() => {
    if (!locked) return;
    setWalk(null); setSite(null); setPick(null); setAct(null); setVillagePick(false); setSpotPick(null); setUnkOpen(null);
    setSpawnHover(null); setHover(null); setVillageHover(false); setAreaHover(null);
  }, [locked]);

  const points = useMemo(() => sight?.points ?? fogPoints(c, p), [sight, c, p.visitedZones, p.exploreZone, p.rank]); // eslint-disable-line react-hooks/exhaustive-deps
  const inFog = (at: Pt) => !!solo && !noFog && !points.some((q) => Math.hypot(q.at[0] - at[0], q.at[1] - at[1]) <= q.r * LABEL_CLEAR);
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
    if ((e.target as HTMLElement).closest("button, dialog, .wmap-pick, .wmap-hover, .wmap-zoom, .wmap-help, .wmap-unknown")) return;
    if (walk) { setWalk(null); return; } // đang đi: chạm là dừng
    const hadCard = !!(site || pick || act || villagePick || spotPick || unkOpen);
    setSite(null); setPick(null); setAct(null); setVillagePick(false); setSpotPick(null); setUnkOpen(null);
    if (!hex || p.travel) return;
    const r = e.currentTarget.getBoundingClientRect();
    const at: [number, number] = [cam.x + (e.clientX - r.left - w / 2) / cam.z, cam.y + (e.clientY - r.top - h / 2) / cam.z];
    // bản đồ riêng: chạm ô kề thì bước luôn; ô xa hơn trong tầm nhìn thì mở thẻ xem đường (chạm lần nữa vào ô đó là đi)
    const n = hexAt(hex, at);
    if (hex.next[hexMe].includes(n)) { startWalkHex({ cells: [n] }); return; }
    if (spotPick && hexAt(hex, spotPick.at) === n) { travel(spotPick.to, "bo", spotPick.at); return; }
    if (hadCard) return;
    const to = spotTarget(c, p, hex.at[n]);
    if (!to) return;
    if (hex.terrain[n] === "vuc") { onMsg("Chỗ này không bước vào được."); return; }
    setSpotPick({ at: hex.at[n], to });
  }
  /** Đi theo kế hoạch: khung nhìn ôm cả tuyến, rồi khởi hành (tới nơi theo thời gian thật) */
  function travel(to: string, mode: TravelPlan["mode"], toAt?: [number, number], then?: Pick<HexTrip, "claim" | "village">) {
    const plan = planTravel(c, p, to, mode, Math.random, mode === "bo" ? toAt : undefined);
    if ("why" in plan) { onMsg(plan.why); return; }
    setSite(null);
    if (plan.cells) {
      if (plan.cells.length) startWalkHex({ cells: plan.cells, goal: toAt ? undefined : to, short: !!plan.aim, ...then });
      else updateProgress((cc, pp) => hexSettle(cc, pp, to));
      return;
    }
    const pts = plan.path.slice(0, plan.stop + 1).map((id) => graph.nodes.get(id)!.at);
    const xs = pts.map((q) => q[0]), ys = pts.map((q) => q[1]);
    const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
    flyTo({ x: (x0 + x1) / 2, y: (y0 + y1) / 2, z: Math.min(cam.z, 0.7 * Math.min(w / Math.max(1, x1 - x0), h / Math.max(1, y1 - y0))) });
    updateProgress((cc, pp) => startTravel(cc, pp, plan));
  }
  /** Đi theo ô: bước đầu đi ngay, các bước sau cách nhau STEP_MS (useEffect bên dưới) */
  function startWalkHex(w: HexTrip) {
    clearTimeout(hintBack.current); // đi rồi thì khung nhìn theo người, khỏi quay về chỗ cũ
    setSpotPick(null);
    updateProgress((_cc, pp) => markHelpSeen(pp, SPOT_HAND_ID));
    stepWalk(w);
  }
  /** Bước một ô rồi xét có đi tiếp không: dừng khi chạm trán, có chuyện, hết sức, thú dữ mới nhắm mình, hoặc đã với tới món cần lấy */
  function stepWalk(w: HexTrip) {
    let res = { stop: undefined as string | undefined, shown: false, got: undefined as Spawn | undefined, hunter: undefined as string | undefined };
    updateProgress((cc, pp) => {
      const t = Date.now(), old = new Set(beastThreats(cc, pp, t).map((x) => x.beast.id)), r = hexStep(cc, pp, w.cells[0], { goal: w.goal, now: t });
      const next = r.progress, hunter = r.stop ? undefined : beastThreats(cc, next, t).find((x) => !old.has(x.beast.id));
      // gặp chuyện thì thẻ sự kiện tự mở, hoặc kết quả được báo riêng (ExploreTab): khỏi báo thêm "Chạm trán…", "Có chuyện trên đường"
      const shown = !!next.pendingEvent || (next.autoExplore && next.exploreLog[0] !== pp.exploreLog[0]);
      res = { stop: r.stop, shown, hunter: hunter && spawnName(hunter.beast), got: !r.stop && w.claim ? soloView(cc, next, t).find((x) => x.id === w.claim && spawnHere(next, x)) : undefined };
      return next;
    });
    const cells = w.cells.slice(1);
    setWalk(null);
    if (res.stop) { if (!res.shown) onMsg(res.stop, "warn"); return; }
    if (res.got) { claimNow(res.got); return; }
    if (!cells.length) {
      if (w.short) onMsg("Hết sức, dừng lại nghỉ.", "warn");
      else if (w.claim) onMsg("Tới nơi thì không còn gì ở đó.", "warn");
      else if (w.village) updateProgress((cc, pp) => startVillageTrip(cc, pp));
      return;
    }
    if (res.hunter) { onMsg(`${res.hunter} đang nhắm mình, dừng lại xem đã.`, "warn"); return; }
    setWalk({ ...w, cells });
  }
  const stepRef = useRef(stepWalk);
  stepRef.current = stepWalk;
  useEffect(() => { if (!walk) return; const t = setTimeout(() => stepRef.current(walk), STEP_MS); return () => clearTimeout(t); }, [walk]);
  /** Săn / nhặt thú, vật phẩm đang đứng tại chỗ; báo kết quả */
  function claimNow(s: Spawn) {
    let msg = "", got = false;
    updateProgress((cc, pp) => {
      const r = claimSpawn(pp, s, Date.now());
      msg = r.message; got = r.progress !== pp;
      return got && s.kind !== "thu" ? soloDone(cc, r.progress, s.at, SOLO_SIGHT.near.r * 2) : r.progress;
    });
    if (msg && !(got && s.kind === "thu")) onMsg(msg, got ? "buy" : "warn"); // đuổi kịp thú thì thẻ sự kiện đã mở
  }
  /** Chạm thú / vật phẩm: đứng tại đó thì săn / nhặt luôn; ở xa thì đi thẳng tới, tới nơi tự săn / nhặt (không còn thẻ, người chơi chốt 2026-12-21) */
  function pickSpawn(s: Spawn) {
    if (walk) { setWalk(null); return; }
    if (p.travel) { onMsg("Đang đi đường."); return; }
    if (spawnHere(p, s)) { claimNow(s); return; }
    travel(s.anchor, "bo", s.at, { claim: s.id });
  }
  /** Chạm NPC ở xa: đi tới chỗ họ đứng */
  function walkToNpc(zone: string, at: [number, number]) {
    if (walk) { setWalk(null); return; }
    if (p.travel) { onMsg("Đang đi đường."); return; }
    travel(zone, "bo", at);
  }
  /** nút hình gọi qua ref để luôn dùng bản pickSpawn mới nhất mà không dựng lại nút theo máy quay */
  const pickRef = useRef(pickSpawn);
  pickRef.current = pickSpawn;
  /** Xem trước tuyến (không tung biến cố), giữ nguyên lý do chặn nếu không đi bộ được */
  const previewRes = (to: string, toAt?: [number, number]) => planTravel(c, p, to, "bo", () => 1, toAt);
  /** quãng đường của kế hoạch đi bộ cho nút / thẻ: đi theo ô thì tới ngay nên ghi số ô, còn lại ghi thời gian */
  const planLen = (pl: TravelPlan) => (pl.cells ? `${pl.cells.length} ô` : tripTime(planSec(c, p, pl)));
  const preview = (to: string) => { const pl = previewRes(to); return "why" in pl ? null : pl; };
  /** rê chuột lên thú / vật phẩm: đi tới tốn bao nhiêu thể lực, mất bao lâu (người chơi chốt 2026-12-21); tính theo món đang rê, không theo máy quay */
  const hoverTrip = useMemo(() => {
    const s = spawnHover;
    if (!s) return null;
    if (spawnHere(p, s)) return { here: true as const };
    const pl = previewRes(s.anchor, s.at);
    return "why" in pl ? { why: pl.why } : { cost: pl.cost, len: planLen(pl), aim: !!pl.aim };
  }, [spawnHover, p]); // eslint-disable-line react-hooks/exhaustive-deps
  /** Chạm một khu: khu đang ở thì phóng vào; khu khác thì đưa vào giữa khung và mở thẻ hỏi đường (không ẩn huy hiệu) */
  function pickArea(k: string) {
    const b = areaBox(c, k);
    flyTo({ x: b.x + b.w / 2, y: b.y + b.h / 2, z: k === p.areaKey ? zArea * 0.9 : Math.min(Math.max(cam.z, zArea * 0.42), zArea * 0.65) });
    setPick(k === p.areaKey ? null : k);
    setSite(null);
    setVillagePick(false);
  }
  /** Kiểm tra đã khám phá / chạm trán / thu thập được chưa (DEV tắt sương thì mở hết) */
  const isVisited = (id: string) => noFog || id === here.id || known.visited.has(id);
  const seenBeast = (enemyId: string) => noFog || (p.beastLore?.[enemyId] ?? 0) > 0 || p.pets.some((pt) => pt.enemyId === enemyId);
  const seenGu = (guId: string) => noFog || p.gu.some((g) => g.defId === guId);
  const seenMat = (matId: string) => noFog || matId in p.materials || matId in p.home.materials || matId in p.items || matId in p.home.items;
  const areaVisited = (k: string) => noFog || k === home || k === p.areaKey || zonesOf(k).some((z) => known.visited.has(z.id));
  /** Ẩn con số chuyển / vực bích cụ thể ở nơi chưa đặt chân tới để giữ nét bí ẩn */
  const maskLock = (why: string | null | false, visited: boolean): string | null => {
    if (!why) return null;
    if (visited) return why;
    if (why.includes("Vực bích")) return "Vực bích mờ mịt ngăn lối — cảnh giới hiện tại chưa thể vượt qua.";
    if (why.includes("chuyển")) return "Khí tức nơi này quá đỗi thâm sâu — tu vi hiện tại chưa thể đặt chân.";
    return why;
  };
  /** Thông tin một địa danh: nơi chưa tới giữ bí ẩn (ẩn độ hiểm, điều kiện chuyển, thú/Cổ/sản vật); đã tới thì chỉ lộ loài/vật đã gặp hoặc lượm được */
  function siteInfo(id: string) {
    const z = ZONE_BY_ID[id], boon = boons.get(id), nest = nests.get(id), on = atSite && id === here.id;
    const visited = isVisited(id), isSite = !!SITE_REGION[id] || !!solo;
    const regionName = REGIONS[SITE_REGION[id] ?? (areaRegion(p.areaKey, c.regionId) as RegionId)].name;
    const beastEntries = Object.entries(z.beasts).sort((a, b) => b[1] - a[1]).slice(0, 4);
    const matEntries = Object.entries(z.gather).sort((a, b) => b[1] - a[1]).slice(0, 4);
    if (!visited) {
      return <>
        <div className="wmap-info-head">
          <b>{isSite ? z.name : "Vùng đất chưa khai phá"}</b>
          <div className="wmap-info-tags">
            <span className="wmap-tag">{regionName}</span>
            <span className="wmap-tag mystery">Chưa rõ hung hiểm</span>
          </div>
        </div>
        {(boon || nest) && (
          <div className="wmap-info-boons">
            <p className="wmap-card-boon mystery"><UiIcon name="herb" /><span><b>Khí cơ dị động</b>: dường như có dị tượng trong sương — tới nơi mới rõ thực hư.</span></p>
          </div>
        )}
        <dl className="wmap-hunt is-mystery">
          <dt>Dã thú</dt>
          <dd><span className="wmap-pill mystery">???</span></dd>
          {z.wildGu.length > 0 && <>
            <dt>Dã Cổ</dt>
            <dd><span className="wmap-pill mystery">???</span></dd>
          </>}
          <dt>Sản vật</dt>
          <dd><span className="wmap-pill mystery">???</span></dd>
        </dl>
        <p className="wmap-info-desc is-mystery">Sương mù che phủ lối đi. Tự mình đặt chân tới mới biết nơi đây ẩn giấu hung hiểm hay cơ duyên gì.</p>
      </>;
    }
    const rankLow = p.rank < z.minRank;
    return <>
      <div className="wmap-info-head">
        <b>{z.name}</b>
        <div className="wmap-info-tags">
          <span className="wmap-tag">{regionName}</span>
          <span className={`wmap-tag d${z.danger}`}>{DANGER_LABEL[z.danger]}</span>
          <span className={`wmap-tag${rankLow ? " low" : ""}`}>từ {z.minRank} chuyển</span>
        </div>
      </div>
      {(boon || nest) && (
        <div className="wmap-info-boons">
          {boon && <p className="wmap-card-boon"><UiIcon name={boon.kind === "da-co" ? "herb" : "fight"} /><span><b>{BOON_NAME[boon.kind]}</b>: {boon.kind === "da-co" ? `dễ gặp dã Cổ gấp ${BOON_WILD_MULT}` : `vật liệu ×${String(BOON_LOOT_MULT).replace(".", ",")} trong ${BOON_LOOT_TURNS} lượt săn${on ? ` (còn ${lootBoonLeft(p, now)})` : ""}`} · còn {formatDuration((boon.endsAt - now) / 1000)}</span></p>}
          {nest && <p className="wmap-card-boon nest"><UiIcon name="herb" /><span><b>Tổ {seenGu(nest.gu) ? (GU_GAME[nest.gu]?.name ?? "dã Cổ") : "dã Cổ bí ẩn"}</b>: gặp dã Cổ gấp {NEST_WILD_MULT}, đúng loài này · dời chỗ sau {formatDuration((nest.endsAt - now) / 1000)}</span></p>}
        </div>
      )}
      <dl className="wmap-hunt">
        <dt>Dã thú</dt>
        <dd>{beastEntries.length ? beastEntries.map(([e]) => {
          const name = ENEMIES.find((x) => x.id === e)?.name;
          if (!name) return null;
          return seenBeast(e)
            ? <span key={e} className="wmap-pill">{name}</span>
            : <span key={e} className="wmap-pill mystery" title="Chưa từng chạm trán loài thú này">???</span>;
        }) : <span className="muted">—</span>}</dd>
        {z.wildGu.length > 0 && <>
          <dt>Dã Cổ</dt>
          <dd>{z.wildGu.map((g) => (seenGu(g)
            ? <span key={g} className="wmap-pill gu">{GU_GAME[g]?.name ?? g}</span>
            : <span key={g} className="wmap-pill mystery" title="Chưa từng bắt gặp dã Cổ này">???</span>
          ))}</dd>
        </>}
        <dt>Sản vật</dt>
        <dd>{matEntries.length ? matEntries.map(([m]) => (seenMat(m)
          ? <span key={m} className="wmap-pill mat">{lootName(m)}</span>
          : <span key={m} className="wmap-pill mystery" title="Chưa từng nhặt được sản vật này">???</span>
        )) : <span className="muted">—</span>}</dd>
      </dl>
      <p className="wmap-info-desc">{z.desc}</p>
    </>;
  }
  /** Chạm vùng trong khu: luôn mở thẻ xem trước & nút đi (cả khu nhà lẫn khu thương đội / vực khác) */
  function pickPlace(id: string) {
    setVillagePick(false);
    if (graph.nodes.has(id)) { pickSite(id); return; }
    const opening = id !== site;
    setSite(opening ? id : null);
    setPick(null);
  }
  /** Chạm một địa danh: mở thẻ (tên, lời tả, tuyến xem trước, nút đi); bị chặn (nhất là chưa đủ lượt) thì báo nổi bật ngay */
  function pickSite(id: string) {
    setVillagePick(false);
    const opening = id !== site;
    setSite(opening ? id : null);
    setPick(null);
    if (opening && id !== here.id) {
      const why = roadBlock(c, p, id);
      if (why) { onMsg(maskLock(why, isVisited(id)) ?? why); return; }
      const pl = previewRes(id);
      if ("why" in pl && (crossLeft(p) > 0 || flyCost(c, p, id) === null)) onMsg(maskLock(pl.why, isVisited(id)) ?? pl.why);
    }
  }

  const [bx, by] = S(box0.x, box0.y);
  const showZones = !solo && aArea > 0.35 && !atSite;
  /** chấm điểm đến (bản đồ riêng: không còn chấm nhỏ, chỉ còn thú / Cổ quanh các chỗ) */
  const places: (readonly [string, string, RegionId])[] = solo
    ? []
    : WORLD_SITES.map((s) => [s[0], s[1], s[2]] as const);
  /** khoá chuyển của một điểm (địa danh: cả vực bích) */
  const placeLock = (id: string) => SITE_REGION[id] ? siteLock(c, p.rank, id) : p.rank < ZONE_BY_ID[id].minRank ? `Cần đạt ${ZONE_BY_ID[id].minRank} chuyển.` : null;
  /** chấm nhỏ như địa danh (bản đồ riêng: mọi điểm) */
  const dotLike = (id: string) => !!solo || !!SITE_REGION[id];
  const villageBtn = (
    <button type="button" className={`zmap-node zmap-village seen${villageWhy ? " is-away" : " is-ready"}${villagePick ? " picked" : ""}`}
      style={{ left: `${vLocal[0] * 100}%`, top: `${vLocal[1] * 100}%` }}
      aria-label={`${faction?.name ?? "Sơn trại"}: bấm để xem đường đi`}
      onPointerEnter={(e) => { if (e.pointerType === "mouse") { setHover(null); setVillageHover(true); } }}
      onPointerLeave={() => setVillageHover(false)}
      onClick={() => {
        setSite(null); setPick(null); setAct(null);
        // bản đồ riêng, đang ở cổng trại: chạm là vào trại luôn, không mở thẻ (người chơi chốt 2026-12-18)
        if (solo && !villageWhy && !villageEnterBlock(c, p)) { setVillagePick(false); updateProgress((cc, pp) => startVillageTrip(cc, pp)); return; }
        setVillagePick((v) => !v);
      }}>
      {PLACE_ART["st-gia-toc"] ? <img className="zmap-place" src={PLACE_ART["st-gia-toc"]} alt="" draggable={false} /> : <UiIcon name="home" />}
      <span>{faction?.name ?? "Sơn trại"}</span>
    </button>
  );
  const [vx, vy0] = S(...villagePos(c));
  const worldAt = { transform: `translate(${w / 2 - cam.x * cam.z}px, ${h / 2 - cam.y * cam.z}px) scale(${cam.z})` };
  /** Đang phóng trên bản đồ riêng: đặt mọi lớp theo máy quay `v` mà không qua React. Công thức phải khớp với phần vẽ bên dưới */
  function place(v: Cam) {
    const ox = w / 2 - v.x * v.z, oy = h / 2 - v.y * v.z, all = (q: string) => box.current?.querySelectorAll<HTMLElement>(q) ?? [];
    for (const el of all(":scope > .wmap-world")) el.style.transform = `translate(${ox}px, ${oy}px) scale(${v.z})`;
    for (const el of all(".wmap-spawns")) { el.style.transform = `translate(${ox}px, ${oy}px)`; el.style.setProperty("--z", String(v.z)); }
    for (const el of all("[data-pin]")) {
      const [x, y, bw, bh, dx, dy] = el.dataset.pin!.split(",").map(Number);
      el.style.left = `${ox + x * v.z + dx}px`; el.style.top = `${oy + y * v.z + dy}px`;
      if (bw) { el.style.width = `${bw * v.z}px`; el.style.height = `${bh * v.z}px`; }
    }
  }
  // thẻ và tuyến đường tự canh theo mép màn, không ghim được: đang mở thì lúc phóng để React vẽ như cũ
  rig.current = { place, ok: !!solo && !site && !pick && !act && !villagePick && !villageHover && !areaHover && !hover && !spotPick && !spawnHover && !unkOpen && !walk && !p.travel };
  const hexLayer = hex && !p.travel && <HexLayer g={hex} me={hexMe} mult={walkMult(p)} threats={threats} picked={spotPick ? hexAt(hex, spotPick.at) : null} />;

  return (
    <div ref={box} className={`wmap${solo ? " is-dark" : ""}${pixiOn ? " is-pixi" : ""}`} {...bind} onClick={closeCards} onPointerLeave={() => { setHover(null); setVillageHover(false); setAreaHover(null); }}>
      {cam.z > 0 && <>
        <div className="wmap-world" style={worldAt}>
          {/* một tranh Ngũ Vực duy nhất (BD-NV-HD), không ghép tranh ô / tranh khu */}
          {solo ? (
            // tranh vực riêng + sương gói trong khung `view` (bỏ dải mây tối trên / dưới tranh), bốn cạnh mờ dần vào nền giấy
            <div className="wmap-solo" style={{ left: solo.view.x, top: solo.view.y, width: solo.view.w, height: solo.view.h, "--fade": `${SOLO_EDGE_FADE}px` } as CSSProperties}>
              <img className="wmap-img" src={solo.img} alt="" draggable={false}
                style={{ left: solo.art.x - solo.view.x, top: solo.art.y - solo.view.y, width: solo.art.w, height: solo.art.h }} />
              {!noFog && !pixiOn && <div className="wmap-solo-fog" style={{ left: -solo.view.x, top: -solo.view.y }}><SolidFog points={points} /></div>}
            </div>
          ) : <>
            <img className="wmap-img" src={WORLD_ART} alt="" draggable={false} style={{ width: WORLD_W, height: WORLD_H }} />
            {/* phóng sát: ô tranh phóng nét (cùng bức tranh) tải dần theo khung nhìn */}
            <WorldTiles cam={cam} w={w} h={h} />
          </>}
          {/* tranh riêng của khu đang đứng: chỉ hiện khi đã phóng sát vào khu */}
          {deep && aAreaArt > 0.01 && (
            <img className="wmap-img wmap-soft" src={ZONE_MAPS[p.areaKey]} alt="" draggable={false}
              style={{ left: box0.x, top: box0.y, width: box0.w, height: box0.h, opacity: aAreaArt }} />
          )}
          {!solo && !noFog && <WorldFog points={points} />}
          {!pixiOn && hexLayer}
        </div>

        {solo && hex && pixiWant && (
          <Suspense fallback={null}>
            <PixiMapLayer key={fxLevel} level={fxLevel} region={c.regionId} grid={hex} live={live} glints={pixiGlints} homes={pixiHomes} cam={cam} w={w} h={h} view={solo.view} edge={SOLO_EDGE_FADE} fog={noFog ? null : points} beasts={pixiBeasts} road={pixiRoad} me={hereAt()} crowd={pixiCrowd} paused={!!locked} onReady={setPixiReady} />
          </Suspense>
        )}
        {/* lớp GPU vẽ lại sông, rừng (nước chảy, cây lay): lưới ô phải nằm trên nó, không thì sông che mất ô */}
        {pixiOn && hexLayer && <div className="wmap-world" style={worldAt}>{hexLayer}</div>}
        {showFps && <MapFps label={pixiOn ? "PixiJS" : "Bản cũ"} />}

        <div className="wmap-ov">
          {/* tên vực: hiện khi nhìn cả Ngũ Vực */}
          {/* bản đồ riêng: tên trên tranh (sông, núi, thế lực) chưa có điểm đến tự ghi tên */}
          {solo && REGION_LABELS[c.regionId]?.filter((l) => !l.on).map((l) => {
            const k = solo.art.w / REGION_MAP_W, at: Pt = [solo.art.x + l.at[0] * k, solo.art.y + l.at[1] * k], [x, y] = S(...at);
            if (inFog(at)) return null; // còn sương thì chưa biết tên (người chơi chốt 2026-12-22)
            return <span key={l.name} className="wmap-place-name" {...pin(at)} style={{ left: x, top: y }}>{l.name}</span>;
          })}
          {!solo && (Object.keys(REGION_RECT) as RegionId[]).map((r) => {
            const a = 1 - aRegion(r), b = REGION_RECT[r];
            if (a < 0.05) return null;
            const [x, y] = S(b.x + b.w / 2, b.y + b.h / 2);
            return <span key={r} className={`wmap-region${r === homeRegion ? " is-home" : ""}`} style={{ left: x, top: y, opacity: a }}>{REGIONS[r].name}</span>;
          })}
          {/* khu lớn: khu đang đứng mờ dần khi phóng sát (nhường chỗ cho vùng con); các khu khác luôn giữ huy hiệu */}
          {solo && (() => {
            const hb = areaBox(c, home), [hx, hy] = S(hb.x, hb.y);
            return <div className="wmap-area" {...pin([hb.x, hb.y], { size: [hb.w, hb.h] })} style={{ left: hx, top: hy, width: hb.w * cam.z, height: hb.h * cam.z }}>{villageBtn}</div>;
          })()}
          {solo && !atSite && (
            <div className="wmap-area" {...pin([box0.x, box0.y], { size: [box0.w, box0.h] })} style={{ left: bx, top: by, width: box0.w * cam.z, height: box0.h * cam.z }}>
              <QuestMarker c={c} p={p} walking={false} onWalk={pickPlace} />
            </div>
          )}
          {areas.filter((k) => !solo && (k !== p.areaKey || aArea < 0.6) && (!!solo || aRegion(areaRegion(k, c.regionId)) > 0.2 || k === p.areaKey || k === pick)).map((k) => {
            const b = areaBox(c, k), [x, y] = S(b.x + b.w / 2, b.y + b.h / 2);
            const route = ROUTE_AREAS[k], reg = areaRegion(k, c.regionId);
            const locked = k !== home && k !== p.areaKey && ((reg !== c.regionId && p.rank < REGION_GATE_RANK) || (!!route && p.rank < route.minRank));
            const art = PLACE_ART[AREA_BADGE[k]];
            return (
              <button key={k} type="button" className={`wmap-area-node${k === p.areaKey ? " on" : ""}${locked ? " locked" : ""}${art ? " has-art" : ""}`}
                style={{ left: x, top: y, opacity: k === p.areaKey ? 1 - aArea : 1, pointerEvents: k === p.areaKey && aArea > 0.35 ? "none" : undefined, zIndex: k === p.areaKey || k === pick ? 3 : undefined }} onClick={() => pickArea(k)}
                onPointerEnter={(e) => { if (e.pointerType === "mouse" && k !== p.areaKey) setAreaHover(k); }} onPointerLeave={() => setAreaHover((v) => (v === k ? null : v))}>
                <span className="wmap-seal" aria-hidden="true">
                  {art ? <img src={art} alt="" draggable={false} /> : <UiIcon name={locked ? "lock" : k === home ? "clan" : "mountain"} />}
                  {art && locked && <i className="wmap-lock-badge"><UiIcon name="lock" /></i>}
                </span>
                <b>{areaName(k)}</b>
              </button>
            );
          })}
          {/* khu đang ở: huy hiệu sơn trại (khu nhà), các vùng (đã tới, kề vùng đã tới) và dấu nhân vật */}
          {showZones && (
            <div className="wmap-area" style={{ left: bx, top: by, width: box0.w * cam.z, height: box0.h * cam.z, opacity: aArea }}>
              {p.areaKey === home && villageBtn}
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
                    onPointerEnter={(e) => { if (e.pointerType === "mouse") setHover(z.id); }} onPointerLeave={() => setHover((v) => (v === z.id ? null : v))}>
                    {PLACE_ART[z.id] ? <img className="zmap-place" src={PLACE_ART[z.id]} alt="" draggable={false} /> : (
                      <svg viewBox="0 0 32 32" aria-hidden="true">
                        {ZONE_ICON_ART[ZONE_ICON[z.id] ?? "nui"].map((s, i) => <path key={i} d={s.d} className={s.fill ? "f" : ""} />)}
                      </svg>
                    )}
                    <span>{seen || on ? z.name : "Chưa tới"}</span>
                  </button>
                );
              })}
              <QuestMarker c={c} p={p} walking={false} onWalk={pickPlace} />
            </div>
          )}
          {/* địa danh nguyên tác: hiện khi phóng vào vực; khoá thì mờ, có ổ khoá */}
          {places.map(([id, name, region]) => {
            const on = (atSite || !!solo) && id === here.id, marked = boons.has(id) || nests.has(id) || site === id;
            const a = marked || solo ? 1 : Math.min(1, aRegion(region) * 3);
            if (a < 0.05 && !on) return null;
            const [x, y] = S(...(graph.nodes.get(id)?.at ?? siteAt(c.regionId, id)));
            if (x < -OUT || y < -OUT || x > w + OUT || y > h + OUT) return null;
            const seen = known.visited.has(id), visited = seen || on || noFog, locked = !on && !!placeLock(id), boon = boons.get(id), nest = nests.get(id);
            const boonLabel = boon ? (visited ? BOON_NAME[boon.kind] : "Khí cơ dị động") : "";
            const nestLabel = nest ? (visited && seenGu(nest.gu) ? `Tổ ${GU_GAME[nest.gu]?.name ?? "dã Cổ"}` : "Khí cơ dã Cổ bí ẩn") : "";
            return (
              <button key={id} type="button" className={`wmap-site${cam.z < SITE_LABEL_Z / 2 ? " sm" : ""}${on ? " on" : ""}${seen ? " seen" : ""}${locked ? " locked" : ""}${site === id ? " picked" : ""}${boon ? ` boon boon-${boon.kind}` : ""}`}
                style={{ left: x, top: y, opacity: on ? 1 : a }} aria-label={`${name}${on ? ": đang ở đây" : ""}${boonLabel ? ` · ${boonLabel}` : ""}${nestLabel ? ` · ${nestLabel}` : ""}`} onClick={() => pickSite(id)}
                onPointerEnter={(e) => { if (e.pointerType === "mouse") setHover(id); }} onPointerLeave={() => setHover((v) => (v === id ? null : v))}>
                <i aria-hidden="true">{locked && <UiIcon name="lock" />}</i>
                {boon && <em className="wmap-boon" title={boonLabel}><UiIcon name={boon.kind === "da-co" ? "herb" : "fight"} /></em>}
                {nest && <em className="wmap-boon wmap-nest" title={nestLabel}><UiIcon name="herb" /></em>}
                {(cam.z >= SITE_LABEL_Z || on || site === id) && <b>{name}</b>}
              </button>
            );
          })}
          {/* thú / Cổ trên bản đồ riêng: chạm để xem, đi tới rồi săn / nhặt. Lớp chỉ dời theo máy quay; mỗi hình tự đặt chỗ
              bằng transform theo --z (toạ độ tranh × phóng): kéo / cuộn phóng chỉ dời hình, không vẽ lại */}
          {spawns.length > 0 && (
            <div className="wmap-spawns" style={{ transform: `translate(${w / 2 - cam.x * cam.z}px, ${h / 2 - cam.y * cam.z}px)`, "--z": cam.z } as CSSProperties}>
              {spawnEls}
            </div>
          )}
          {/* NPC đứng ngoài bản đồ (data/npcs.ts): chạm để đi tới, đứng cạnh thì nói chuyện */}
          {solo && !p.travel && <NpcLayer c={c} p={p} now={now} onWalk={walkToNpc}
            style={{ transform: `translate(${w / 2 - cam.x * cam.z}px, ${h / 2 - cam.y * cam.z}px)`, "--z": cam.z } as CSSProperties} />}
          {/* rê chuột qua thú / vật phẩm: thông tin (chạm thì chỉ còn nút đi / săn, người chơi chốt 2026-12-18) */}
          {spawnHover && (() => {
            const s = spawnHover, [x, y] = S(...s.at), intel = s.kind === "thu" ? beastIntel(c, p, s.def, s.pack, kingGu(s)) : null;
            const item = itemIntel(p, s), tipHalf = Math.min(260, w * 0.86) / 2 + 8; // giữ thẻ trong khung khi hình sát mép
            const verb = s.kind === "thu" ? "Săn" : s.kind === "co" ? "Bắt" : "Nhặt", t = hoverTrip;
            // dòng đường đi: thể lực đi bộ + thời gian, cộng thể lực săn / nhặt khi tới nơi
            const tripLine = !t ? null : "here" in t ? `Đang ở đây · ${verb} −${SPAWN_ACT_STAMINA} thể lực`
              : "why" in t ? t.why
              : `Đi bộ −${t.cost} thể lực · ${t.len}${t.aim ? " · thiếu thể lực, chỉ đi được một đoạn" : ` · ${verb} thêm −${SPAWN_ACT_STAMINA}`}`;
            return (
              <div className="wmap-spawn-tip" style={{ left: Math.min(Math.max(x, tipHalf), w - tipHalf), top: y }} aria-hidden="true">
                <b>{spawnName(s)}</b>
                <small>{s.kind === "thu" ? "Dã thú" : s.kind === "co" ? "Dã Cổ" : "Vật liệu"} · {spawnPlace(s)}</small>
                {/* mạnh / yếu so với mình và cách đối phó (người chơi chốt 2026-12-18) */}
                {intel && <>
                  <span className={`wmap-tip-danger t-${intel.tier}`}>{intel.rank} chuyển · {intel.label}</span>
                  <small className="wmap-tip-stats">Khí huyết {intel.enemy.hp} · Công {intel.enemy.atk} · Thủ {intel.enemy.def} · Tốc {intel.enemy.speed}</small>
                  {intel.tips.map((t) => <small key={t} className="wmap-tip-hint">{t}</small>)}
                </>}
                {/* vật liệu / dã Cổ: bậc hiếm, đang có, có phải vật phẩm giới hạn không, dùng vào đâu */}
                {item && <>
                  <span className={`wmap-tip-danger r-${item.tier}`}>{item.note ? `${item.note} · ` : ""}{item.tierLabel} · đang có {item.have}</span>
                  {item.limited && <small className="wmap-tip-hint">Vật phẩm giới hạn: lấy rồi thì phải chờ khung giờ mới</small>}
                  {item.useCount > 0 && <small className="wmap-tip-stats">Dùng luyện: {item.uses.join(", ")}{item.useCount > item.uses.length ? ` và ${item.useCount - item.uses.length} cổ phương khác` : ""}</small>}
                </>}
                {tripLine && <small className={`wmap-tip-trip${t && "why" in t ? " is-block" : ""}`}>{tripLine}</small>}
              </div>
            );
          })()}
          {/* chỗ chưa tới, còn trong sương: huy hiệu "?"; rê chuột / chạm thì hiện lời đồn mơ hồ, không có nút đi: phải tự bước tới (người chơi chốt 2026-12-22) */}
          {!p.travel && !walk && unknown.map(({ at, ids: [id], tale }) => {
            const [x, y] = S(...at), open = unkOpen === id;
            if (x < -OUT || y < -OUT || x > w + OUT || y > h + OUT) return null;
            return (
              <div key={id} className={`wmap-unknown${open ? " is-open" : ""}`} {...pin(at)} style={{ left: x, top: y }}
                onPointerEnter={(e) => { if (e.pointerType === "mouse") setUnkOpen(id); }} onPointerLeave={(e) => { if (e.pointerType === "mouse") setUnkOpen(null); }}>
                <button type="button" className="wmap-unknown-seal" aria-label="Nơi chưa tới: xem gợi ý" aria-expanded={open} onClick={() => { setSpotPick(null); setUnkOpen(id); }}>?</button>
                {open && (
                  <div className={`wmap-hint-card${y < UNKNOWN_CARD_ROOM ? " below" : ""}`} style={{ marginLeft: Math.min(Math.max(x, UNKNOWN_CARD_HALF), w - UNKNOWN_CARD_HALF) - x }}>
                    <b>Nơi chưa tới</b>
                    {tale.what.map((t) => <small key={t}>{t}…</small>)}
                    <small className="wmap-unknown-why">{tale.why}.</small>
                  </div>
                )}
              </div>
            );
          })}
          {/* chỗ Cổ Sư qua đường chỉ cho: vòng dấu và thẻ thông tin, chạm để đi tới; tới gần thì tự mất (người chơi chốt 2026-12-22) */}
          {hint && hintCard && (() => {
            const [x, y] = S(...hint.at);
            // ngoài khung: nút nhỏ ở mép màn hình chỉ hướng, bấm để xem chỗ đó
            if (x < 0 || x > w || y < 0 || y > h) return (
              <button type="button" className="wmap-hint-far" onClick={() => flyTo({ x: hint.at[0], y: hint.at[1], z: cam.z })}
                style={{ left: Math.min(Math.max(x, HINT_EDGE.x), w - HINT_EDGE.x), top: Math.min(Math.max(y, HINT_EDGE.top), h - HINT_EDGE.bottom) }}>
                <i style={{ rotate: `${Math.atan2(y - h / 2, x - w / 2)}rad` }} aria-hidden="true">➤</i> Chỗ Cổ Sư chỉ
              </button>
            );
            return (
              <button type="button" className="wmap-hint" {...pin(hint.at)} style={{ left: x, top: y }} disabled={!!p.travel || !!walk} onClick={() => { setSpotPick(null); travel(hint.id, "bo", hint.at); }}>
                <span className="wmap-hint-card">
                  <b>Cổ Sư chỉ chỗ này</b>
                  <small>{ZONE_BY_ID[hint.id].name} · {hintCard.terrain}</small>
                  <small>Hay có: {[...hintCard.mats.map(lootName), ...hintCard.gu.map((g) => GU_GAME[g]?.name ?? g)].slice(0, HINT_FINDS).join(", ")}</small>
                  {hintCard.beasts.length > 0 && <small>Thú hay gặp: {hintCard.beasts.map((b) => b.name).join(", ")}</small>}
                  <small className="wmap-hint-go">Chạm để đi tới · {hintCard.cells} ô · −{hintCard.cost} thể lực{hintCard.cost > p.stamina ? " (phải nghỉ giữa đường)" : ""}</small>
                </span>
                <i className="wmap-hint-ring" aria-hidden="true" />
              </button>
            );
          })()}
          {/* bàn tay mực gõ xuống một chỗ trống trong vùng sáng, gợn mực loang: chỉ cách đi (tắt sau lần đầu đi bằng chạm chỗ trống) */}
          {solo && !noFog && !p.travel && !walk && !runAt && !spotPick && !site && !pick && !villagePick && !act && !hasSeenHelp(p, SPOT_HAND_ID) && (() => {
            const at = hex && hex.at[hex.next[hexMe].filter((n) => !threats.some((t) => t.to === n)).sort((a, b) => hex.at[b][1] - hex.at[a][1])[0]];
            if (!at) return null;
            const [x, y] = S(...at);
            return (
              <div className="wmap-hand" {...pin(at)} style={{ left: x, top: y }} aria-hidden="true">
                <i className="wmap-hand-ripple" />
                <svg className="wmap-hand-svg" viewBox="0 0 32 40" width="30" height="38">
                  <path d="M9 18V5a3 3 0 0 1 6 0v11a3 3 0 0 1 5 .5a3 3 0 0 1 5 1a3 3 0 0 1 4.5 1.5V28c0 6-4 10-10 10h-3c-4 0-6-2-8-5L3 24a2.6 2.6 0 0 1 4-3z" />
                </svg>
                <small>Chạm ô kề để bước</small>
              </div>
            );
          })()}
          {/* chỗ trống vừa chạm trong vòng tầm nhìn: dấu chân và thẻ đi tới (không bao giờ bí vì hết điểm để đi) */}
          {spotPick && !site && !pick && !villagePick && !act && (() => {
            const [x, y] = S(...spotPick.at), pl = previewRes(spotPick.to, spotPick.at), cardHalf = Math.min(270, w * 0.86) / 2 + 8;
            const below = y >= S(...mePos())[1] || y < CARD_EDGE_ROOM;
            return <>
              <div className={`wmap-pick wmap-site-card${below ? " below" : ""}`} role="dialog" aria-label="Đi tới chỗ này"
                style={{ left: Math.min(Math.max(x, cardHalf), w - cardHalf), top: y + (below ? 1 : -1) * HEX_CARD_GAP * cam.z }}>
                {!("why" in pl) ? (
                  <button type="button" className="btn btn-sm btn-primary" disabled={!!runAt} onClick={() => travel(spotPick.to, "bo", spotPick.at)}>
                    {pl.aim ? "Đi một đoạn (hết thể lực)" : "Đi tới đây"} · <UiIcon name="stamina" />−{pl.cost} · {planLen(pl)}
                  </button>
                ) : <small>{pl.why}</small>}
                {!("why" in pl) && pl.detour && <small>{pl.detour}</small>}
              </div>
            </>;
          })()}
          {/* tuyến xem trước (rê chuột vào địa danh / sơn trại, hoặc thẻ đang mở): bắt đầu và kết thúc ngay viền ngoài huy hiệu */}
          {(hover ?? site ?? spotPick?.to ?? areaHover ?? pick ?? (villageHover || villagePick ? "__village__" : null)) && !runAt && (() => {
            // khu lớn: đi bộ theo đường mòn qua các địa danh tới cổng khu; điểm cuối vẽ ở huy hiệu khu (vùng trong khu đang ẩn)
            const toArea = !hover && !site ? (areaHover ?? (pick !== p.areaKey ? pick : null)) : null;
            const toVillage = !hover && !site && !toArea && (villageHover || villagePick);
            if (!hover && !site && !spotPick && !toArea && !toVillage) return null;
            const areaW = box0.w * cam.z;
            const cl = (lo: number, v: number, hi: number) => Math.min(hi, Math.max(lo, v));
            const radiusOf = (id: string) => {
              if (id === "__village__") return cl(46, areaW * 0.076, 68) / 2 + 5;
              if (id === "__area__") return AREA_SEAL_R;
              if (id === "__spot__") return 4;
              if (id === "__me__") return -2;
              if (dotLike(id)) return 10;
              return (ZONE_BY_ID[id]?.kind === "duong" ? cl(32, areaW * 0.054, 50) : cl(40, areaW * 0.07, 64)) / 2 + 4;
            };
            const centerOf = (id: string): [number, number] => {
              if (id === "__village__") return [vx, vy0 - 8];
              if (id === "__area__") { const b = areaBox(c, toArea!), [ax, ay] = S(b.x + b.w / 2, b.y + b.h / 2); return [ax, ay + AREA_SEAL_DY]; }
              const pt = S(...(graph.nodes.get(id)?.at ?? nodeAt(id, p.areaKey)));
              return dotLike(id) ? pt : [pt[0], pt[1] - 8];
            };
            let okPts: [number, number][] = [];
            let shortPts: [number, number][] = [];
            let startId = here.id;
            let endOkId = "";
            let endShortId = "";
            if (toVillage && !villageWhy) {
              // Đang đứng ngay Cổng trại: vẽ đường chỉ đỏ thẳng từ viền Cổng trại về viền Sơn trại
              okPts = [centerOf(homeGateId), centerOf("__village__")];
              startId = homeGateId;
              endOkId = "__village__";
            } else if (spotPick && !hover && !site && !toArea && !toVillage) {
              // chỗ trống vừa chạm: dấu chân thẳng tới điểm đó (thiếu thể lực thì đoạn sau mờ)
              const pl = previewRes(spotPick.to, spotPick.at);
              if ("why" in pl) return null;
              okPts = [S(...mePos()), ...(pl.cells ?? []).map((n) => S(...hex!.at[n]))];
              if (pl.aim) shortPts = [S(...(pl.to ?? spotPick.at)), S(...spotPick.at)];
              endOkId = "__spot__";
            } else {
              const targetId = toVillage ? homeGateId : toArea ? zonesOf(toArea)[0].id : (hover ?? site)!;
              const pl = preview(targetId);
              if (!pl) return null;
              if (pl.cells) return pl.cells.length ? (
                <svg key={targetId} className="wmap-route" width={w} height={h} aria-hidden="true">
                  <InkSteps steps={routeSteps([S(...mePos()), ...pl.cells.map((n) => S(...hex!.at[n]))])} cls="is-preview" />
                </svg>
              ) : null;
              const reachedGate = pl.stop === pl.path.length - 1;
              const okIds = pl.path.slice(0, pl.stop + 1);
              okPts = okIds.map(centerOf);
              startId = okIds[0];
              endOkId = okIds[okIds.length - 1];
              if (toVillage && reachedGate) {
                okPts.push(centerOf("__village__"));
                endOkId = "__village__";
              }
              if (toArea && reachedGate) {
                okPts[okPts.length - 1] = centerOf("__area__");
                endOkId = "__area__";
              }
              if (pl.stop < pl.path.length - 1) {
                const sIds = pl.path.slice(pl.stop);
                shortPts = sIds.map(centerOf);
                endShortId = sIds[sIds.length - 1];
                if (toVillage) {
                  shortPts.push(centerOf("__village__"));
                  endShortId = "__village__";
                }
                if (toArea) {
                  shortPts[shortPts.length - 1] = centerOf("__area__");
                  endShortId = "__area__";
                }
              }
            }
            // dấu chân luôn bắt đầu ngay dưới hình nhân vật (đầu đuôi nhọn), không từ viền huy hiệu chỗ đứng
            if (okPts.length >= 2) {
              const [mx, my] = S(...mePos());
              okPts[0] = hex ? [mx, my] : [mx, my - (atSite ? ME_LIFT_SITE : ME_LIFT) + ME_TAIL];
              startId = "__me__";
            }
            const trimmedOk = trimRouteEnds(okPts, radiusOf(startId) + 2, radiusOf(endOkId) + 6);
            const trimmedShort = shortPts.length >= 2 ? trimRouteEnds(shortPts, 4, radiusOf(endShortId) + 4) : [];
            // đổi đích thì vẽ lại từ đầu (key theo đích trên tranh, không theo máy quay)
            const okSteps = routeSteps(trimmedOk), shortSteps = routeSteps(trimmedShort);
            return (
              // dấu chân mực hiện dần từ chỗ đứng tới đích; đoạn thiếu thể lực mờ
              <svg key={hover ?? site ?? spotPick?.at.join(",") ?? toArea ?? "trai"} className="wmap-route" width={w} height={h} aria-hidden="true">
                <InkSteps steps={shortSteps} cls="is-short" />
                <InkSteps steps={okSteps} cls="is-preview" />
                {trimmedOk.slice(1, -1).map(([px, py], idx) => (
                  <circle key={idx} className="route-dot" cx={px} cy={py} r={3} />
                ))}
              </svg>
            );
          })()}
          {/* đang đi đường: tính chung 1 bộ điểm màn hình cho cả đường chỉ son lẫn huy hiệu nhân vật để bám sát 100% */}
          {(() => {
            const j = p.travel;
            let activeTrip: {
              j: typeof j & object;
              pts: Pt[];
              i: number;
              f: number;
              g: ReturnType<typeof routePathGeom>;
              pos: Pt;
              total: number;
              tNow: number;
              endName: string;
            } | null = null;
            if (j) {
              const tNow = Math.min(journeySec(j), Math.max(j.t, liveT));
              const { i, f } = journeyLeg({ ...j, t: tNow });
              const end = j.path.length - 1, endId = j.path[end];
              const areaW = box0.w * cam.z;
              const cl = (lo: number, v: number, hi: number) => Math.min(hi, Math.max(lo, v));
              const endPad = inBadge(endId, j.areas[end]) ? AREA_SEAL_R : endId === VILLAGE_NODE
                ? cl(46, areaW * 0.076, 68) / 2 + 11
                : dotLike(endId) ? 10 : (ZONE_BY_ID[endId]?.kind === "duong" ? cl(32, areaW * 0.054, 50) : cl(40, areaW * 0.07, 64)) / 2 + 10;
              const rawPts = j.path.map((id, k): Pt => {
                if ((k === 0 && j.from) || (k === end && j.to)) return S(...(k === 0 ? j.from! : j.to!));
                const pt = S(...routeNodeAt(id, j.areas[k]));
                return dotLike(id) ? pt : [pt[0], pt[1] + (inBadge(id, j.areas[k]) ? AREA_SEAL_DY : -8)];
              });
              const pts = trimRouteEnds(rawPts, 0, endPad);
              const g = routePathGeom(pts, i, f);
              const pos = routeAt(pts, i, f);
              const total = journeySec(j);
              const endName = endId === VILLAGE_NODE ? (faction?.name ?? "Sơn trại") : (ZONE_BY_ID[endId]?.name ?? endId);
              activeTrip = { j, pts, i, f, g, pos, total, tNow, endName };
            }
            const [meX, meY] = activeTrip ? activeTrip.pos : S(...mePos());
            return <>
              {walk && hex && (
                <svg className="wmap-route is-active" width={w} height={h} aria-hidden="true">
                  <InkSteps steps={routeSteps([hexMe, ...walk.cells].map((n) => S(...hex.at[n])))} cls="is-ahead" />
                </svg>
              )}
              {activeTrip && (
                <svg className="wmap-route is-active" width={w} height={h} aria-hidden="true">
                  {(() => {
                    // dấu chân đặt cố định theo cả tuyến; đã đi qua thì đậm, nhạt dần về phía sau; phía trước mờ
                    const all = routeSteps(activeTrip.pts), ahead = routeSteps(activeTrip.pts, activeTrip.i, activeTrip.f).length, done = Math.max(0, all.length - ahead);
                    return <>
                      <InkSteps steps={all.slice(0, done)} cls="is-walked" fade={(k) => Math.max(0, 1 - (done - 1 - k) / STEP_TRAIL)} />
                      <InkSteps steps={all.slice(done)} cls="is-ahead" from={done} />
                    </>;
                  })()}
                  {activeTrip.pts.slice(activeTrip.i + 1, -1).map(([px, py], idx) => (
                    <circle key={idx} className="route-dot" cx={px} cy={py} r={3} />
                  ))}
                </svg>
              )}
              <span ref={meEl} {...pin(mePos())} className={`wmap-me${activeTrip ? " is-moving" : hex ? (hexMe === hexAt(hex, graph.nodes.get(homeGateId)!.at, true) ? " is-at-site" : " is-hex") : atSite ? " is-at-site" : ""}`} style={{ left: meX, top: meY }} aria-hidden="true">
                <span className="wmap-me-frame"><img src={faceArt(c)} alt="" draggable={false} /></span>
              </span>
              {activeTrip && (
                <div className="wmap-pick wmap-trip" style={{ left: Math.min(Math.max(activeTrip.pos[0], 110), w - 110), top: activeTrip.pos[1] - 40 }} role="status" aria-label="Đang đi đường">
                  <b>{activeTrip.j.mode === "bay" ? "Bay" : "Đi"} tới {activeTrip.endName}</b>
                  <small><UiIcon name="clock" />Còn {tripTime(Math.max(0, activeTrip.total - activeTrip.tNow))}</small>
                </div>
              )}
            </>;
          })()}
          {/* bẫy đã đặt: chín thì viền son; thú tới đó gặp sẽ sa bẫy mất máu */}
          {p.traps.map((t, i) => {
            const z = ZONE_BY_ID[t.zone];
            if (!z) return null;
            const [x, y] = S(...(t.area === SITE_AREA ? siteAt(c.regionId, t.zone) : zoneAt(c, t.area, t.zone)));
            const ready = now >= t.readyAt;
            const label = `Bẫy ở ${z.name}: ${ready ? "đã chín, gặp thú ở đó sẽ sa bẫy" : `chín sau ${formatDuration((t.readyAt - now) / 1000)}`}`;
            return (
              <button key={i} type="button" className={`wmap-trap${ready ? " ready" : ""}`} {...pin(t.area === SITE_AREA ? siteAt(c.regionId, t.zone) : zoneAt(c, t.area, t.zone), { off: [-44, -4] })} style={{ left: x - 44, top: y - 4 }} aria-label={label} title={label}
                onClick={() => (graph.nodes.has(t.zone) && t.zone !== here.id ? pickSite(t.zone) : onMsg(label))}>
                <UiIcon name={ready ? "take" : "clock"} />
              </button>
            );
          })}
          {/* hoạt động đang mở (thú triều, sào huyệt, truyền thừa): huy hiệu tròn đặt dưới huy hiệu sơn trại cho khỏi đè */}
          {(() => {
            const liveActs = ACT_MARKS.filter((m) => acts[m.id].live);
            if (!liveActs.length) return null;
            return (
              <div className="wmap-act-row" {...pin(villagePos(c), { off: [0, ACT_BADGE_DY] })} style={{ left: vx, top: vy0 + ACT_BADGE_DY }}>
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
            <div className="wmap-pick is-under" style={{ left: vx, top: vy0 + ACT_BADGE_DY + ACT_BADGE_H }} role="dialog" aria-label={ACT_MARKS.find((m) => m.id === act)!.name}>
              <b>{ACT_MARKS.find((m) => m.id === act)!.name}</b>
              <small>{acts[act].text}</small>
              <small>Vào ở nút Hoạt động.</small>
            </div>
          )}
          {/* thẻ đường đi vào/về sơn trại khi bấm huy hiệu sơn trại (tốn thể lực & thời gian thật) */}
          {villagePick && homeGate && (() => {
            const atGate = !villageWhy;
            const enterWhy = atGate ? villageEnterBlock(c, p) : null;
            const inGraph = graph.nodes.has(homeGateId);
            const rawWhy = atGate ? enterWhy : (inGraph ? roadBlock(c, p, homeGateId) : walkBlock(p, homeGateId));
            const plRes = !atGate && inGraph && !rawWhy ? previewRes(homeGateId) : null;
            const pl = plRes && !("why" in plRes) ? plRes : null;
            const walkWhy = !atGate && inGraph ? (plRes && "why" in plRes ? plRes.why : null) : null;
            const localPath = !atGate && !inGraph && !rawWhy ? walkPath(p, homeGateId) : null;
            const localCost = localPath ? pathStamina(localPath) : 0;
            const fly = !atGate && inGraph && !rawWhy ? flyCost(c, p, homeGateId) : null;
            const reachesGate = !!pl && !pl.aim && pl.stop === pl.path.length - 1;
            const totalBoCost = pl ? (reachesGate && p.stamina >= pl.cost + vCost ? pl.cost + vCost : pl.cost) : 0;
            const totalBoLen = !pl ? "" : pl.cells || !(reachesGate && p.stamina >= pl.cost + vCost) ? planLen(pl) : tripTime(planSec(c, p, pl) + vCost * TRAVEL_SEC_PER_STAMINA);
            const left = crossLeft(p), need = here.cross ?? 0, done = Math.max(0, need - left);
            const stuckTurns = left > 0 && ((!!walkWhy && walkWhy.includes("lượt")) || (typeof rawWhy === "string" && rawWhy.includes("lượt")));
            const cardHalf = Math.min(270, w * 0.86) / 2 + 8;
            return (
              <div className={`wmap-pick wmap-site-card${vy0 < h / 2 ? " below" : ""}`} role="dialog" aria-label={`Đường về ${faction?.name ?? "Sơn trại"}`}
                style={{ left: Math.min(Math.max(vx, cardHalf), w - cardHalf), top: vy0 }}>
                <b>{faction?.name ?? "Sơn trại"}</b>
                <small className="muted">{atGate ? "Vào sơn trại gia tộc" : solo ? "Đường về sơn trại" : `Đường về sơn trại (qua ${homeGate.name})`}</small>
                {rawWhy ? (
                  <div className="wmap-block-warn" role="alert">
                    <UiIcon name="lock" />
                    <div>
                      <b>{rawWhy}</b>
                      {stuckTurns && need > 0 && (
                        <div className="wmap-turn-prog">
                          <span>Đã đi {done}/{need} lượt ở {here.name}</span>
                          <div className="bar thin"><div className="bar-fill" style={{ width: `${Math.min(100, (done / need) * 100)}%` }} /></div>
                        </div>
                      )}
                    </div>
                  </div>
                ) : atGate ? (
                  <button type="button" className="btn btn-sm btn-primary" disabled={!!runAt} onClick={() => {
                    updateProgress((cc, pp) => startVillageTrip(cc, pp));
                    setVillagePick(false);
                  }}>
                    {vCost ? <>Đi bộ vào trại · <UiIcon name="stamina" />−{vCost} · {tripTime(vCost * TRAVEL_SEC_PER_STAMINA)}</> : "Vào trại"}
                  </button>
                ) : !inGraph ? (
                  <button type="button" className="btn btn-sm btn-primary" disabled={!!runAt || !localPath} onClick={() => { go(homeGateId); setVillagePick(false); }}>
                    Đi bộ về trại · <UiIcon name="stamina" />−{localCost} · {tripTime(localCost * TRAVEL_SEC_PER_STAMINA)}
                  </button>
                ) : <>
                  {pl ? <>
                    {(!reachesGate || p.stamina < pl.cost + vCost) && (
                      <small>{pl.aim ? "Thể lực chỉ đủ đi một đoạn" : `Thể lực chỉ đủ tới ${ZONE_BY_ID[pl.path[pl.stop]].name}`}</small>
                    )}
                    <button type="button" className="btn btn-sm btn-primary" disabled={!!runAt} onClick={() => {
                      if (hex) { travel(homeGateId, "bo", undefined, { village: true }); setVillagePick(false); return; }
                      const fullPlan = planTravel(c, p, homeGateId, "bo");
                      if ("why" in fullPlan) { onMsg(fullPlan.why); return; }
                      updateProgress((cc, pp) => startVillageTrip(cc, pp, fullPlan));
                      setVillagePick(false);
                    }}>
                      Đi bộ về trại · <UiIcon name="stamina" />−{totalBoCost} · {totalBoLen}
                    </button>
                  </> : (
                    <div className="wmap-block-warn" role="alert">
                      <UiIcon name="lock" />
                      <div>
                        <b>{walkWhy ?? "Không đủ thể lực, hoặc không có đường bộ về trại."}</b>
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
                    <button type="button" className="btn btn-sm" disabled={!!runAt || p.chanNguyen < fly} onClick={() => { travel(homeGateId, "bay"); setVillagePick(false); }}>
                      Bay về cửa trại · −{fly} chân nguyên · {tripTime(planSec(c, p, { mode: "bay", path: [here.id, homeGateId], stop: 1, cost: fly, event: false }))}
                    </button>
                  )}
                </>}
              </div>
            );
          })()}
          {site && ZONE_BY_ID[site] && (graph.nodes.has(site) || zonesOf(p.areaKey).some((z) => z.id === site)) && (() => {
            const z = ZONE_BY_ID[site];
            const inGraph = graph.nodes.has(site);
            const [x, y] = inGraph
              ? S(...graph.nodes.get(site)!.at)
              : S(box0.x + z.pos[0] * box0.w, box0.y + z.pos[1] * box0.h);
            const on = site === here.id;
            const visited = isVisited(site);
            const title = visited || SITE_REGION[site] || solo ? z.name : "Vùng đất chưa khai phá";
            const why = !on && (inGraph ? roadBlock(c, p, site) : walkBlock(p, site));
            const shownWhy = maskLock(why, visited);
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
              <div className={`wmap-pick wmap-site-card${y < h / 2 ? " below" : ""}`} role="dialog" aria-label={title}
                style={{ left: Math.min(Math.max(x, cardHalf), w - cardHalf), top: y }}>
                <b>{title}</b>
                {/* chuột đã có bảng hover; máy cảm ứng không hover nên vẫn hiện thông tin trong thẻ */}
                <div className="wmap-site-more">{siteInfo(site)}</div>
                {on ? <small>Đang ở đây.</small> : shownWhy ? (
                  <div className="wmap-block-warn" role="alert">
                    <UiIcon name="lock" />
                    <div>
                      <b>{shownWhy}</b>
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
                    {pl.stop < pl.path.length - 1
                      ? <small>Thể lực chỉ đủ tới {ZONE_BY_ID[pl.path[pl.stop]].name}</small>
                      : pl.path[pl.stop] !== site && (
                        <small>Dừng tại {ZONE_BY_ID[pl.path[pl.stop]].name} (cần vượt lối này trước)</small>
                      )}
                    {pl.aim && <small>Thể lực chỉ đủ đi một đoạn</small>}
                    <button type="button" className="btn btn-sm btn-primary" disabled={!!runAt} onClick={() => travel(site, "bo")}>
                      Đi bộ · <UiIcon name="stamina" />−{pl.cost} · {planLen(pl)}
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
            // đi bộ theo đường mòn tới cổng khu (không còn đi thẳng một mạch theo thương đội)
            const b = areaBox(c, pick), [x, y] = S(b.x + b.w / 2, b.y + b.h / 2), gate = zonesOf(pick)[0].id;
            const reg = areaRegion(pick, c.regionId), route = pick !== home ? ROUTE_AREAS[pick] : undefined;
            const areaWhy = reg !== c.regionId && pick !== home && p.rank < REGION_GATE_RANK ? `Vực bích ngăn đường sang ${REGIONS[reg].name}: cần đạt ${REGION_GATE_RANK} chuyển.`
              : route && p.rank < route.minRank ? `Cần đạt ${route.minRank} chuyển.` : null;
            const plRes = areaWhy ? null : previewRes(gate);
            const rawWhy = areaWhy ?? (plRes && "why" in plRes ? plRes.why : null);
            const why = maskLock(rawWhy, areaVisited(pick));
            const pl = plRes && !("why" in plRes) ? plRes : null;
            return (
              <div className="wmap-pick" style={{ left: x, top: y }} role="dialog" aria-label={areaName(pick)}>
                <b>{areaName(pick)}</b>
                {why || !pl ? <div className="wmap-block-warn" role="alert"><UiIcon name="lock" /><span>{why ?? "Không có đường tới nơi này."}</span></div> : <>
                  <button type="button" className="btn btn-sm btn-primary" disabled={!!runAt} onClick={() => { travel(gate, "bo"); setPick(null); }}>
                    {pick === home ? "Về núi nhà" : "Đi bộ"} · {pl.stop} chặng · <UiIcon name="stamina" />−{pl.cost} · {planLen(pl)}
                  </button>
                  {pl.stop < pl.path.length - 1 && <small>Thể lực chỉ đủ tới {ZONE_BY_ID[pl.path[pl.stop]].name}</small>}
                </>}
              </div>
            );
          })()}
        </div>

        {/* rê chuột vào huy hiệu sơn trại */}
        {villageHover && !villagePick && !hover && homeGate && (() => {
          const atGate = !villageWhy;
          const enterWhy = atGate ? villageEnterBlock(c, p) : null;
          const inGraph = graph.nodes.has(homeGateId);
          const rawWhy = atGate ? enterWhy : (inGraph ? roadBlock(c, p, homeGateId) : walkBlock(p, homeGateId));
          const plRes = !atGate && inGraph && !rawWhy ? previewRes(homeGateId) : null;
          const pl = plRes && !("why" in plRes) ? plRes : null, walkWhy = plRes && "why" in plRes ? plRes.why : null;
          const local = !atGate && !inGraph && !rawWhy ? walkPath(p, homeGateId) : null, localCost = local ? pathStamina(local) : 0;
          const reachesGate = !!pl && !pl.aim && pl.stop === pl.path.length - 1;
          const totalBoCost = pl ? (reachesGate && p.stamina >= pl.cost + vCost ? pl.cost + vCost : pl.cost) : 0;
          const totalBoLen = !pl ? "" : pl.cells || !(reachesGate && p.stamina >= pl.cost + vCost) ? planLen(pl) : tripTime(planSec(c, p, pl) + vCost * TRAVEL_SEC_PER_STAMINA);
          return (
            <aside className="wmap-hover" aria-live="polite">
              <div className="wmap-info-head">
                <b>{faction?.name ?? "Sơn trại"}</b>
                <div className="wmap-info-tags">
                  <span className="wmap-tag">{REGIONS[homeRegion].name}</span>
                  <span className="wmap-tag d1">Sơn trại gia tộc</span>
                </div>
              </div>
              <p className="wmap-info-desc">Nơi an toàn để nghỉ ngơi, cất đồ, luyện Cổ, giao dịch và làm việc gia tộc.</p>
              <div className={`wmap-hover-go${rawWhy || walkWhy ? " is-blocked" : ""}`}>
                {rawWhy ? <><UiIcon name="lock" /><span>{rawWhy}</span></>
                  : atGate ? (vCost ? <><UiIcon name="stamina" /><span>Đi bộ vào trại · −{vCost} thể lực · {tripTime(vCost * TRAVEL_SEC_PER_STAMINA)} · bấm để vào</span></> : <span>Bấm để vào trại</span>)
                  : pl ? <><UiIcon name="stamina" /><span>Đi bộ về trại {pl.cells ? "" : `${pl.stop + (reachesGate && p.stamina >= pl.cost + vCost ? 1 : 0)} chặng · `} −{totalBoCost} thể lực · {totalBoLen} · bấm để về</span></>
                  : local ? <><UiIcon name="stamina" /><span>Đi bộ về trại · −{localCost} thể lực · {tripTime(localCost * TRAVEL_SEC_PER_STAMINA)} · bấm để về</span></>
                  : <><UiIcon name="lock" /><span>{walkWhy ?? "Chưa đủ thể lực đi bộ về trại"}</span></>}
              </div>
            </aside>
          );
        })()}
        {/* rê chuột vào địa danh hoặc điểm trong khu: thông tin hiện ở góc phải (nơi chưa tới sẽ ẩn chi tiết) */}
        {hover && hover !== site && ZONE_BY_ID[hover] && (() => {
          const on = hover === here.id, inGraph = graph.nodes.has(hover), visited = isVisited(hover);
          const rawWhy = !on && (inGraph ? roadBlock(c, p, hover) : walkBlock(p, hover));
          const why = maskLock(rawWhy, visited);
          const plRes = inGraph && !on && !rawWhy ? previewRes(hover) : null;
          const pl = plRes && !("why" in plRes) ? plRes : null, walkWhy = plRes && "why" in plRes ? plRes.why : null;
          const local = !inGraph && !on && !rawWhy ? walkPath(p, hover) : null, localCost = local ? pathStamina(local) : 0;
          return (
            <aside className="wmap-hover" aria-live="polite">
              {siteInfo(hover)}
              <div className={`wmap-hover-go${why || walkWhy ? " is-blocked" : on ? " is-here" : ""}`}>
                {on ? <><UiIcon name="flag" /><span>Đang ở đây</span></>
                  : why ? <><UiIcon name="lock" /><span>{why}</span></>
                  : pl ? <><UiIcon name="stamina" /><span>Đi bộ {pl.cells ? "" : `${pl.stop} chặng · `} −{pl.cost} thể lực · {planLen(pl)} · bấm để xem đường</span></>
                  : local ? <><UiIcon name="stamina" /><span>Đi bộ · −{localCost} thể lực · {tripTime(localCost * TRAVEL_SEC_PER_STAMINA)} · bấm để đi</span></>
                  : <><UiIcon name="lock" /><span>{walkWhy ?? "Chưa đủ thể lực đi bộ"}</span></>}
              </div>
            </aside>
          );
        })()}
        {/* đã vét sạch quanh chỗ đứng: báo giờ ra lượt mới, khỏi tưởng hết đường */}
        {solo && !noFog && !p.travel && spawns.length === 0 && (
          <div className="wmap-empty" role="status">
            Quanh đây đã vét sạch. Đi chỗ khác, hoặc chờ lượt mới sau {tripTime((BEAST_SLOT_MS - (now % BEAST_SLOT_MS)) / 1000)}.
          </div>
        )}
        {/* nút hướng dẫn bản đồ và cảnh thoại lần đầu (góc trên phải) */}
        <div className="wmap-help" onPointerDown={(e) => e.stopPropagation()}>
          {solo && !noFog && !locked && <FirstScene c={c} p={p} id="di-theo-o" />}
          {solo && <HelpTip id="thu-co-ban-do" vars={{ road: TERRAIN.duong.cost, plain: TERRAIN.dat.cost, woods: TERRAIN.rung.cost, marsh: TERRAIN.dam.cost, hill: TERRAIN.nui.cost, hunt: HUNT_SIGHT, huntWoods: HUNT_SIGHT_WOODS, prey: PREY_SIGHT, act: SPAWN_ACT_STAMINA, window: SPAWN_WINDOW_MS / 3600_000, slot: BEAST_SLOT_MS / 60_000, sims: INTEL_SIMS, easy: Math.ceil(INTEL_SIMS * INTEL_WIN_EASY), risky: Math.ceil(INTEL_SIMS * INTEL_WIN_RISKY), kingHp: String(KING_MULT.hp).replace(".", ","), kingAtk: String(KING_MULT.atk).replace(".", ","), kingReward: KING_MULT.reward }} />}
        </div>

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

