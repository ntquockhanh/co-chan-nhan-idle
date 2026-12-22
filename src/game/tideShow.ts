/** Đường sói tràn về ba làng lúc lang triều, để vẽ trên bản đồ (hàm thuần; không đụng luật lang triều trong tide.ts) */
import { TIDE_FAR, TIDE_STREAMS } from "../data/mapFx";
import { REGION_MAP_W, REGION_MAPS } from "../data/regionMaps";
import { SOLO_MAP } from "../data/worldMap";
import { hexAt, hexRoute, type HexGrid } from "./hexMap";

type Pt = [number, number];
/** Ba làng quanh Thanh Mao sơn cùng chịu lang triều (nguyên tác: liên minh Cổ Nguyệt, Bạch, Hùng) */
const VILLAGES = ["co-nguyet", "bach", "hung"];
export function tideVillages(): Pt[] {
  const solo = SOLO_MAP["nam-cuong"]!, k = solo.art.w / REGION_MAP_W;
  return VILLAGES.map((v) => { const [x, y] = REGION_MAPS["nam-cuong"].pins[v].at; return [solo.art.x + x * k, solo.art.y + y * k]; });
}
/** Mỗi làng TIDE_STREAMS dòng từ các hướng, theo đường đi được trên lưới ô; điểm cuối là đúng chỗ làng */
export function tideRoutes(g: HexGrid): Pt[][] {
  return tideVillages().flatMap((v, i) => {
    const goal = hexAt(g, v, true);
    return Array.from({ length: TIDE_STREAMS }, (_, k): Pt[] => {
      const a = ((k + i / 3) / TIDE_STREAMS) * Math.PI * 2, from = hexAt(g, [v[0] + Math.cos(a) * TIDE_FAR, v[1] + Math.sin(a) * TIDE_FAR], true);
      const cells = hexRoute(g, from, goal);
      return cells?.length ? [...[from, ...cells].map((n) => g.at[n]), v] : [];
    }).filter((r) => r.length > 3);
  });
}
