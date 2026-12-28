import { REGION_MAP_W, REGION_MAPS } from "../data/regionMaps";
import { SOLO_MAP } from "../data/worldMap";

type Pt = [number, number];
/** Chỗ ba làng quanh Thanh Mao sơn trên bản đồ riêng, để thắp đèn ban đêm */
const VILLAGES = ["co-nguyet", "bach", "hung"];
export function mapHomes(): Pt[] {
  const solo = SOLO_MAP["nam-cuong"]!, k = solo.art.w / REGION_MAP_W;
  return VILLAGES.map((v) => { const [x, y] = REGION_MAPS["nam-cuong"].pins[v].at; return [solo.art.x + x * k, solo.art.y + y * k]; });
}
