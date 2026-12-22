import type { PathId } from "./paths";

export type RegionId = "trung-chau" | "bac-nguyen" | "nam-cuong" | "dong-hai" | "tay-mac";

export interface RegionDef {
  id: RegionId;
  name: string;
  factionLabel: string;  // "Môn phái" / "Gia tộc" / "Bộ tộc"
  desc: string;
  color: string;
  /** Trọng số tài nguyên theo lưu phái khi thám hiểm trong vực (mặc định 1) */
  resourceWeights: Partial<Record<PathId, number>>;
}

export const REGIONS: Record<RegionId, RegionDef> = {
  "trung-chau": {
    id: "trung-chau",
    name: "Trung Châu",
    factionLabel: "Môn phái",
    desc: "Vực ở giữa Ngũ Vực, tổng thực lực mạnh nhất. Tu luyện theo môn phái, quan hệ sư đồ thay cho huyết thống; Thập Đại Cổ Phái nắm tài nguyên tốt nhất và cùng chịu sự dẫn dắt của Thiên Đình.",
    color: "#8c7236",
    resourceWeights: { tri: 2, luyen: 2, quang: 1.5, hon: 1.5 },
  },
  "bac-nguyen": {
    id: "bac-nguyen",
    name: "Bắc Nguyên",
    factionLabel: "Bộ tộc",
    desc: "Thảo nguyên lạnh lẽo, mênh mông, do các bộ tộc chứ không phải gia tộc nắm giữ. Các bộ tộc huyết mạch Hoàng Kim tranh nhau Vương Đình.",
    color: "#3d7f78",
    resourceWeights: { phong: 3, no: 3, luc: 2, bang: 1.5 },
  },
  "nam-cuong": {
    id: "nam-cuong",
    name: "Nam Cương",
    factionLabel: "Gia tộc",
    desc: "Núi non hiểm trở, rừng rậm phủ kín, các gia tộc dựng sơn trại. Chính đạo có mười ba siêu gia tộc, đứng đầu là Võ gia.",
    color: "#4f7a3a",
    resourceWeights: { tho: 3, moc: 3, nguyet: 2, luc: 1.5 },
  },
  "dong-hai": {
    id: "dong-hai",
    name: "Đông Hải",
    factionLabel: "Gia tộc",
    desc: "Một vùng biển mênh mông chia thành nhiều hải vực, đảo nằm rải rác như quân cờ. Các siêu gia tộc chiếm đảo làm căn cơ.",
    color: "#2f5f9a",
    resourceWeights: { thuy: 4, bang: 2, tin: 1.5, am: 1.5, van: 1.5 },
  },
  "tay-mac": {
    id: "tay-mac",
    name: "Tây Mạc",
    factionLabel: "Gia tộc",
    desc: "Sa mạc cát vàng bất tận, cồn cát di chuyển không ngừng. Con người sống dựa vào các ốc đảo.",
    color: "#a5502f",
    resourceWeights: { viem: 3, tho: 3, phong: 2, kim: 2, mong: 1.3 },
  },
};

/** Vực duy nhất nhân vật mới được bắt đầu (người chơi chốt 2026-12-22) */
export const START_REGION: RegionId = "nam-cuong";
export const REGION_IDS = Object.keys(REGIONS) as RegionId[];
