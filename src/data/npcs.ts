/**
 * NPC đứng ngoài bản đồ riêng (kế hoạch "NPC theo từng điểm spawn", người chơi duyệt 2026-12-27). Đợt 1: Thanh Mao sơn.
 * Mỗi NPC đứng cố định ở một vùng (`at`), hoặc ghé vùng đó một phần khung giờ (`chance`), hoặc lưu động trong `roam`.
 * Mỗi ngày mỗi NPC nhờ một việc (chọn trong `jobs` theo hạt giống ngày, ai cũng thấy cùng việc); mỗi người chơi làm tối đa một lần.
 * Tên NPC tự chế: người chơi duyệt 2026-12-27. Vương lão hán là nhân vật nguyên tác (thợ săn phàm nhân ở Cổ Nguyệt sơn trại);
 * việc của ông là việc nhỏ tự chế (đổi thịt, da thú), không dựng lại cảnh trong truyện.
 */

export type NpcJob = { kind: "san-thu" | "giao"; target: string; n: number };

export interface NpcDef {
  id: string;
  name: string;
  /** Chức / nghề, hiện dưới tên */
  title: string;
  src: "nguyen-tac" | "tu-che";
  /** Chỉ giao việc cho người (chính đạo) của các gia tộc này; người khác chỉ được chào. Không có = ai cũng nhận việc */
  factions?: string[];
  /** Đứng ở vùng này */
  at?: string;
  /** Lưu động: mỗi khung NPC_ROAM_MS đứng ở một vùng trong danh sách (hạt giống chung cho mọi người chơi); chỉ vùng mở từ nhất chuyển */
  roam?: string[];
  /** Ghé: phần khung NPC_ROAM_MS có mặt ở `at` */
  chance?: number;
  /** Câu chào người được giao việc */
  greet: string;
  /** Câu chào người ngoài (không giao việc) */
  other?: string;
  jobs: NpcJob[];
}

/** Game (tự đặt, người chơi duyệt 2026-12-27): NPC lưu động / NPC ghé đổi chỗ mỗi 2 giờ, bằng khung dã thú (SPAWN_WINDOW_MS) */
export const NPC_ROAM_MS = 2 * 3600_000;
/** Game (tự đặt, người chơi duyệt 2026-12-27): mỗi NPC nhờ mỗi người chơi tối đa ngần này việc mỗi ngày */
export const NPC_JOBS_PER_DAY = 1;
/** Đứng cách NPC trong tầm này (pixel tranh) thì nói chuyện được, bằng tầm săn / nhặt (SPAWN_NEAR) */
export const NPC_NEAR = 40;
/** Hai NPC chung một vùng thì đứng lệch nhau ngần này (pixel tranh) để hình không đè nhau */
export const NPC_GAP = 22;

/** Thưởng việc nhờ: tính như bảng nhiệm vụ gia tộc (questBoard.ts) — săn: số con × thưởng trung bình của thú × hệ số; giao: số món × giá trị × hệ số × chuyển */
export const NPC_KILL_MULT = 1.2;
export const NPC_GIVE_MULT = 2;
export const NPC_FOOD_MULT = 1.5;

/** Ba gia tộc Thanh Mao sơn */
export const THANH_MAO_CLANS = ["co-nguyet", "bach", "hung"];

/** Dốc Liên Minh: chỗ ba nhà hội họp (nguyên tác). Mỗi ngày một tuần tra trong ba nhà ra đứng, treo thưởng chung săn Điện Lang cho người cả ba nhà */
export const LIEN_MINH = {
  at: "tms-doc-lien-minh",
  rotate: ["hung-thiet-tru", "bach-thuy-lien", "co-nguyet-thach-phong"],
  job: { kind: "san-thu", target: "dien-lang", n: 2 } as NpcJob,
  greet: "Bảng thưởng chung của ba nhà: Điện Lang lảng vảng quanh dốc, ai hạ được thì lĩnh thưởng.",
};

export const NPCS: NpcDef[] = [
  {
    id: "hung-thiet-tru", name: "Hùng Thiết Trụ", title: "Tuần tra Hùng gia", src: "tu-che", factions: ["hung"], at: "tms-rung-truc",
    greet: "Heo rừng với rắn độc phá nương rẫy quanh trại. Giúp một tay?", other: "Đất tuần tra của Hùng gia. Đi đường cẩn thận.",
    jobs: [{ kind: "san-thu", target: "heo-rung", n: 2 }, { kind: "san-thu", target: "ran-rung", n: 2 }],
  },
  {
    id: "bach-thuy-lien", name: "Bạch Thủy Liên", title: "Tuần tra Bạch gia", src: "tu-che", factions: ["bach"], at: "tms-thac-nuoc",
    greet: "Lòng suối dưới thác có ngọc thạch, cóc đầm thì chặn lối. Nhờ ngươi việc này.", other: "Suối này thuộc Bạch gia, người ngoài đừng nán lại lâu.",
    jobs: [{ kind: "giao", target: "jade-rock", n: 1 }, { kind: "san-thu", target: "coc-dam", n: 2 }],
  },
  {
    id: "co-nguyet-thach-phong", name: "Cổ Nguyệt Thạch Phong", title: "Tổ trưởng tổ diệt khỉ, Cổ Nguyệt gia", src: "tu-che", factions: ["co-nguyet"], at: "tms-vach-hau",
    greet: "Ngọc Nhãn Thạch Hầu lại xuống quấy. Đuổi bớt chúng đi, nhân tiện lượm ít Tiếu Thạch.", other: "Vách này khỉ dữ lắm, người ngoài đừng tới gần.",
    jobs: [{ kind: "san-thu", target: "thach-hau", n: 2 }, { kind: "giao", target: "laughter-stones", n: 2 }],
  },
  {
    id: "ly-lao-ung", name: "Lý Lão Ưng", title: "Phàm nhân bẫy chim ưng", src: "tu-che", at: "tms-dinh-nui",
    greet: "Già này leo không nổi nữa. Cổ Sư lấy hộ ít trứng ưng, Phong Kết Thảo, già trả nguyên thạch.",
    jobs: [{ kind: "giao", target: "eagle-egg", n: 1 }, { kind: "giao", target: "wind-knot-grass", n: 2 }],
  },
  {
    id: "vuong-lao-han", name: "Vương lão hán", title: "Thợ săn phàm nhân", src: "nguyen-tac", at: "tms-rung-truc", chance: 0.5,
    greet: "Có thịt thú, da thú dư thì để lão đổi nguyên thạch.",
    jobs: [{ kind: "giao", target: "fresh-beast-skins", n: 2 }, { kind: "giao", target: "thit-thu", n: 3 }],
  },
  {
    id: "a-thao", name: "A Thảo", title: "Phàm nhân hái thuốc", src: "tu-che",
    roam: ["tms-rung-truc", "tms-thac-nuoc", "tms-doc-lien-minh", "tms-loi-vach"],
    greet: "Cổ Sư đại nhân, tiểu nữ tìm mãi không đủ thuốc. Nhờ ngài hái giúp.",
    jobs: [{ kind: "giao", target: "blood-sickle-grass", n: 2 }, { kind: "giao", target: "moonlight-mushroom", n: 1 }, { kind: "giao", target: "ginseng-roots", n: 1 }, { kind: "giao", target: "upstream-grass", n: 1 }],
  },
];

export const NPC_BY_ID: Record<string, NpcDef> = Object.fromEntries(NPCS.map((n) => [n.id, n]));
