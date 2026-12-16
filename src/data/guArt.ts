/**
 * Kho ảnh Cổ trùng nội bộ (vẽ mới theo nguyên tác Cổ Chân Nhân: không bàn tay, không chữ, nền trong suốt).
 * - 35 Cổ cốt lõi có ảnh riêng từng con.
 * - Các Cổ còn lại trong Cổ phổ lấy ảnh Cổ linh theo đúng lưu phái (12 lưu phái + mặc định).
 */
const RAW = import.meta.glob("../assets/art/gu/*.png", { eager: true, import: "default" }) as Record<string, string>;

const BY_NAME: Record<string, string> = Object.fromEntries(
  Object.entries(RAW).map(([p, url]) => [p.split("/").pop()!.replace(/\.png$/, ""), url]),
);

const PATH_TO_ART: Record<string, string> = {
  kim: "path-kim", kiem: "path-kim", dao: "path-kim", binh: "path-kim",
  viem: "path-viem",
  phong: "path-phong", van: "path-phong",
  loi: "path-loi",
  bang: "path-bang",
  doc: "path-doc",
  huyet: "path-huyet",
  am: "path-am", huyen: "path-am", mong: "path-am",
  tho: "path-tho",
  moc: "path-moc", luong: "path-moc",
  tri: "path-tri", thong: "path-tri",
  vu: "path-vu", tru: "path-vu", luat: "path-vu", thau: "path-vu", bien: "path-vu",
  thuy: "stream-gu",
  nguyet: "moonlight-gu",
  quang: "little-light-gu",
  tinh: "star-dart-gu",
  luc: "bear-strength-gu",
  cot: "bone-spear-gu",
  hon: "soul-combination-gu",
  no: "wolf-enslave-gu",
  "am-thanh": "heart-sound-gu",
};

function guessArtById(id: string): string {
  const s = id.toLowerCase();
  if (/moon|nguyet/.test(s)) return "moonlight-gu";
  if (/light|sun|quang|flash|glow/.test(s)) return "little-light-gu";
  if (/star|tinh/.test(s)) return "star-dart-gu";
  if (/water|stream|river|sea|rain|thuy|tide/.test(s)) return "stream-gu";
  if (/fire|flame|ember|burn|heat|viem|hoa/.test(s)) return "path-viem";
  if (/wind|breeze|gale|cloud|phong|van/.test(s)) return "path-phong";
  if (/thunder|lightning|electric|loi|set/.test(s)) return "path-loi";
  if (/ice|frost|snow|cold|bang|tuyet/.test(s)) return "path-bang";
  if (/poison|venom|toxic|rot|doc/.test(s)) return "path-doc";
  if (/blood|crimson|huyet/.test(s)) return "path-huyet";
  if (/dark|shadow|night|phantom|dream|am|mong/.test(s)) return "path-am";
  if (/earth|stone|rock|mud|sand|mountain|tho/.test(s)) return "path-tho";
  if (/wood|grass|leaf|tree|flower|herb|vitality|moc|thao/.test(s)) return "path-moc";
  if (/soul|spirit|ghost|hon/.test(s)) return "soul-combination-gu";
  if (/bone|skull|ivory|cot/.test(s)) return "bone-spear-gu";
  if (/sword|blade|metal|gold|silver|iron|steel|copper|kim|kiem/.test(s)) return "path-kim";
  if (/bear|boar|ox|bull|strength|force|power|luc/.test(s)) return "bear-strength-gu";
  if (/wolf|dog|enslave|tame|beast|no-|ngu-/.test(s)) return "wolf-enslave-gu";
  if (/sound|voice|bell|music|flute|echo|am-thanh/.test(s)) return "heart-sound-gu";
  if (/wisdom|thought|mind|brain|tri/.test(s)) return "path-tri";
  if (/space|time|rule|steal|change|vu|tru|luat/.test(s)) return "path-vu";
  return "path-default";
}

/** Luôn trả về URL ảnh Cổ trùng nội bộ (không bàn tay, không chữ) */
export function guArtOf(id: string, path?: string | null): string {
  if (BY_NAME[id]) return BY_NAME[id];
  if (path && PATH_TO_ART[path] && BY_NAME[PATH_TO_ART[path]]) {
    return BY_NAME[PATH_TO_ART[path]];
  }
  const guessed = guessArtById(id);
  return BY_NAME[guessed] ?? BY_NAME["path-default"];
}

export const GU_ART_COUNT = Object.keys(BY_NAME).length;
