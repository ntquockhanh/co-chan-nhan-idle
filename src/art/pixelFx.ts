/**
 * Kho hiệu ứng pixelfx tuyển chọn riêng cho Cổ Chân Nhân Idle:
 * - Chiến đấu theo lưu phái (Nguyệt/Kiếm/Kim, Lôi, Viêm, Băng, Thủy, Mộc, Thổ, Độc, Ám/Hồn/Huyết, Tinh/Quang, Hộ thể, Trị liệu)
 * - Hiệu ứng trạng thái trực tiếp lên nhân vật / dã thú (bỏng, chảy máu, đóng băng, choáng, trúng độc/hồn chấn)
 * - Tu luyện, luyện hóa, đột phá cảnh giới
 * - Thời tiết Ngũ Vực trên bản đồ lớn
 * - Nhặt chiến lợi phẩm / đột phá
 */
import type { PixelFxModule } from "pixelfx";
import type { PathId } from "../data/paths";
import type { StatusId } from "../data/pathTraits";
import type { RegionId } from "../data/regions";

import * as doubleSlash from "pixelfx/fx/melee/double-slash";
import * as clawSwipe from "pixelfx/fx/melee/claw-swipe";
import * as critHit from "pixelfx/fx/impacts/crit-hit";
import * as bluntHit from "pixelfx/fx/impacts/blunt-hit";
import * as lightningStrike from "pixelfx/fx/lightning/lightning-strike";
import * as fireRing from "pixelfx/fx/fire/fire-ring";
import * as frostNova from "pixelfx/fx/ice/frost-nova";
import * as geyser from "pixelfx/fx/water/geyser";
import * as leafStorm from "pixelfx/fx/nature/leaf-storm";
import * as earthSpike from "pixelfx/fx/nature/earth-spike";
import * as acidSplash from "pixelfx/fx/nature/acid-splash";
import * as darkExplosion from "pixelfx/fx/shadow/dark-explosion";
import * as arcaneMissiles from "pixelfx/fx/arcane/arcane-missiles";
import * as divineShield from "pixelfx/fx/holy/divine-shield";
import * as healingBloom from "pixelfx/fx/nature/healing-bloom";

import * as statusBurning from "pixelfx/fx/status/burning";
import * as statusBleeding from "pixelfx/fx/status/bleeding";
import * as statusFrozen from "pixelfx/fx/status/frozen";
import * as statusElectrified from "pixelfx/fx/lightning/electrified";
import * as statusCursed from "pixelfx/fx/status/cursed";

import * as fallingLeaves from "pixelfx/fx/weather/falling-leaves";
import * as snow from "pixelfx/fx/weather/snow";
import * as cherryBlossoms from "pixelfx/fx/weather/cherry-blossoms";
import * as rain from "pixelfx/fx/weather/rain";
import * as fireflies from "pixelfx/fx/weather/fireflies";

import * as collectBurst from "pixelfx/fx/pickups/collect-burst";

export const FX_CATALOG = {
  "double-slash": doubleSlash,
  "claw-swipe": clawSwipe,
  "crit-hit": critHit,
  "blunt-hit": bluntHit,
  "lightning-strike": lightningStrike,
  "fire-ring": fireRing,
  "frost-nova": frostNova,
  geyser,
  "leaf-storm": leafStorm,
  "earth-spike": earthSpike,
  "acid-splash": acidSplash,
  "dark-explosion": darkExplosion,
  "arcane-missiles": arcaneMissiles,
  "divine-shield": divineShield,
  "healing-bloom": healingBloom,
  burning: statusBurning,
  bleeding: statusBleeding,
  frozen: statusFrozen,
  electrified: statusElectrified,
  cursed: statusCursed,
  "falling-leaves": fallingLeaves,
  snow,
  "cherry-blossoms": cherryBlossoms,
  rain,
  fireflies,
  "collect-burst": collectBurst,
} as const satisfies Record<string, PixelFxModule>;

export type FxId = keyof typeof FX_CATALOG;

/** Chọn hiệu ứng chiêu thức theo lưu phái / tên chiêu */
export function battleAttackFx(path?: PathId | null, skillName?: string, crit?: boolean, isEnemy?: boolean): FxId {
  if (crit) return "crit-hit";
  if (isEnemy) {
    if (path === "loi") return "lightning-strike";
    if (path === "viem") return "fire-ring";
    if (path === "bang") return "frost-nova";
    if (path === "doc") return "acid-splash";
    return "claw-swipe";
  }
  switch (path) {
    case "nguyet":
    case "kim":
      return "double-slash";
    case "loi":
      return "lightning-strike";
    case "viem":
      return "fire-ring";
    case "bang":
      return "frost-nova";
    case "thuy":
      return "geyser";
    case "moc":
      return "leaf-storm";
    case "tho":
    case "cot":
      return "earth-spike";
    case "doc":
      return "acid-splash";
    case "am":
    case "anh":
    case "hon":
    case "huyet":
      return "dark-explosion";
    case "tinh":
    case "quang":
    case "vu":
    case "phong":
      return "arcane-missiles";
    default:
      if (skillName && /nguyệt|kiếm|đao|trảm/i.test(skillName)) return "double-slash";
      if (skillName && /lôi|sét|điện/i.test(skillName)) return "lightning-strike";
      if (skillName && /hỏa|viêm|lửa/i.test(skillName)) return "fire-ring";
      if (skillName && /băng|tuyết|sương/i.test(skillName)) return "frost-nova";
      if (skillName && /thủy|nước|toản/i.test(skillName)) return "geyser";
      return "blunt-hit";
  }
}

/** Chọn hiệu ứng trạng thái hoạt họa trên sân đấu */
export function statusFxOf(st: Partial<Record<StatusId, { turns: number }>> | undefined): FxId | null {
  if (!st) return null;
  if ((st.stun?.turns ?? 0) > 0) return "electrified";
  if ((st.freeze?.turns ?? 0) > 0) return "frozen";
  if ((st.burn?.turns ?? 0) > 0) return "burning";
  if ((st.bleed?.turns ?? 0) > 0) return "bleeding";
  if ((st.poison?.turns ?? 0) > 0 || (st.soulShock?.turns ?? 0) > 0 || (st.defDown?.turns ?? 0) > 0 || (st.slow?.turns ?? 0) > 0) return "cursed";
  return null;
}

/** Thông tin thời tiết từng vực cho La bàn Thiên Cơ trên bản đồ */
export const REGION_WEATHER_INFO: Record<RegionId, { fx: FxId; seal: string; label: string; desc: string; deg: number }> = {
  "nam-cuong": { fx: "falling-leaves", seal: "Phong", label: "Lá rừng rơi", desc: "Thập vạn đại sơn u trầm, lá rừng bay theo gió núi.", deg: 180 },
  "bac-nguyen": { fx: "snow", seal: "Tuyết", label: "Tuyết bay", desc: "Thảo nguyên băng giá, gió bắc cuốn bông tuyết trắng.", deg: 0 },
  "trung-chau": { fx: "cherry-blossoms", seal: "Hoa", label: "Hoa đào bay", desc: "Linh khí ôn hòa, cánh hoa theo gió xuân phất phơ.", deg: 45 },
  "dong-hai": { fx: "rain", seal: "Vũ", label: "Mưa biển", desc: "Hải vực mây giăng, mưa xiên theo triều gió Đông Hải.", deg: 90 },
  "tay-mac": { fx: "fireflies", seal: "Tinh", label: "Đom đóm cát", desc: "Đêm sa mạc tĩnh lặng, tinh điểm linh quang lập lòe.", deg: 270 },
};

/** Chọn thời tiết bản đồ theo Ngũ Vực */
export function regionWeatherFx(region: RegionId): FxId {
  return REGION_WEATHER_INFO[region]?.fx ?? "falling-leaves";
}
