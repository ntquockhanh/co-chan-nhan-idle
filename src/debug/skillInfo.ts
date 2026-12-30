/**
 * Nói rõ từng chiêu bằng lời thường, để người chưa đọc truyện, không nhớ tên cũng tìm được: nhìn thấy gì (LOOKS), dùng để làm gì (USES), một câu công dụng.
 * Dùng cho phòng tập chiêu. Tên gọi dễ hiểu suy từ bảng hình (data/skillForms), số liệu lấy đúng từ luật trận bàn cờ nên thêm chiêu mới là tự có.
 */
import { GU_GAME, type GuGameDef } from "../data/guGame";
import { guArtOf } from "../data/guArt";
import { MID, NEAR, guRange } from "../data/guRange";
import { SHAPES, guShape, moveShape, shapeRange, type Shape } from "../data/guShape";
import { KILLER_MOVES, type KillerMoveDef, type MoveEffect } from "../data/killerMoves";
import { PATHS, type PathId } from "../data/paths";
import { auraForm, guForm, moveForm, type AuraForm, type Beast, type SkillForm } from "../data/skillForms";
import { effectText } from "../screens/main/KillerMovesCard";

export type Use = "mot" | "dam" | "khoa" | "do" | "hoi" | "ngoai";
/** Dùng để làm gì, theo thứ tự hiện trong danh sách */
export const USES: { id: Use; name: string; tell: string }[] = [
  { id: "mot", name: "Đánh một con", tell: "Chỉ trúng con mình nhắm" },
  { id: "dam", name: "Đánh cả đám", tell: "Trúng nhiều con một lúc" },
  { id: "khoa", name: "Làm choáng, trói chân", tell: "Khiến địch đứng im" },
  { id: "do", name: "Đỡ đòn, né đòn", tell: "Vận lên mình cho đỡ mất máu" },
  { id: "hoi", name: "Hồi máu, tăng sức", tell: "Vận lên mình hoặc cho cả nhóm" },
  { id: "ngoai", name: "Dùng ngoài trận", tell: "Không dùng để đánh" },
];
export type Look = "rong" | "ran" | "chim" | "thu" | "lua" | "bang" | "set" | "nuoc" | "gio" | "dat" | "cay" | "trang" | "sao" | "sang" | "mau" | "doc" | "xuong" | "ma" | "dao" | "ten" | "tay" | "am" | "troi" | "giap";
/** Nhìn thấy gì trên sân. `like`: lấy hình của chiêu nào làm mẫu · `also`: gõ mấy chữ này cũng ra */
export const LOOKS: { id: Look; name: string; like: string; also?: string }[] = [
  { id: "rong", name: "Rồng", like: "Hỏa Long" }, { id: "ran", name: "Rắn, rết", like: "Hỏa Xà" }, { id: "chim", name: "Chim, hạc", like: "Hạc Giao Cảnh" }, { id: "thu", name: "Thú dữ", like: "Hùng Lực", also: "con vật động vật" },
  { id: "lua", name: "Lửa", like: "Phần Thân", also: "cháy nóng dung nham hỏa" }, { id: "bang", name: "Băng tuyết", like: "Băng Bạo", also: "lạnh giá đóng băng" }, { id: "set", name: "Sấm sét", like: "Tạc Lôi", also: "điện lôi" }, { id: "nuoc", name: "Nước", like: "Khê Lưu", also: "sông biển thủy" },
  { id: "gio", name: "Gió, mây", like: "Toàn Phong", also: "lốc bão khí phong" }, { id: "dat", name: "Đất đá", like: "Nham Thứ", also: "núi cát động đất" }, { id: "cay", name: "Cây, gai", like: "Kinh Cức", also: "lá gỗ cỏ dây leo rễ mộc" }, { id: "trang", name: "Trăng", like: "Nguyệt Quang", also: "lưỡi liềm nguyệt" },
  { id: "sao", name: "Sao", like: "Tinh Xạ", also: "tinh tú sao băng" }, { id: "sang", name: "Ánh sáng", like: "Quang Mang", also: "tia sáng quang" }, { id: "mau", name: "Máu", like: "Huyết Trái", also: "huyết đỏ" }, { id: "doc", name: "Độc, khói", like: "Độc Vân", also: "sương mù bụi" },
  { id: "xuong", name: "Xương", like: "Cốt Thương", also: "cốt" }, { id: "ma", name: "Ma, hồn", like: "Quỷ Diện", also: "quỷ linh hồn" }, { id: "dao", name: "Đao, kiếm", like: "Liên Trảm", also: "chém kiếm giáo thương vũ khí" }, { id: "ten", name: "Tên, kim", like: "Hàn Băng Tiễn", also: "phi tiêu bắn" },
  { id: "tay", name: "Nắm đấm, vuốt", like: "Cự Linh Thân", also: "tay quyền cào" }, { id: "am", name: "Âm thanh", like: "Hổ Khiếu", also: "tiếng gầm đàn hát khóc" }, { id: "troi", name: "Dây, lồng", like: "Thiết Tỏa", also: "xích trói nhốt lưới" }, { id: "giap", name: "Giáp, hào quang", like: "Băng Ti", also: "áo khiên hộ thể" },
];
export interface Skill { id: string; name: string; /** gọi bằng thứ nhìn thấy, vd "Rồng lửa" */ title: string; big: boolean; rank: number; icon: string; shape: Shape; range: number; near: boolean; self: boolean; path: PathId | null; form: SkillForm; aura: AuraForm; looks: Look[]; /** việc chính đứng đầu */ uses: Use[]; /** một câu: chiêu làm gì */ does: string; /** tác dụng kèm theo */ plus: string[]; desc: string }

const cap = (s: string) => s.slice(0, 1).toUpperCase() + s.slice(1), bare = (n: string) => n.replace(/ Cổ$/, "");
const NUM = ["", "", "Hai", "Ba", "Bốn", "Năm", "Sáu", "Bảy", "Tám", "Chín"];
const BEASTS: Record<Beast, string> = { gau: "gấu", ho: "hổ", heo: "heo rừng", trau: "trâu", sau: "cá sấu", bao: "báo", soi: "sói", coc: "cóc khổng lồ", khi: "vượn lửa có sừng", doi: "dơi", ngua: "ngựa", voi: "voi", rua: "rùa", ran: "rắn", nguoi: "bóng người" };
/** Lưu phái nào thì chất liệu trông như gì */
const STUFF: Partial<Record<PathId, { of: string; look?: Look }>> = {
  viem: { of: "lửa", look: "lua" }, bang: { of: "băng", look: "bang" }, loi: { of: "sét", look: "set" }, thuy: { of: "nước", look: "nuoc" }, phong: { of: "gió", look: "gio" }, khi: { of: "khí", look: "gio" }, van: { of: "mây", look: "gio" }, tho: { of: "đá", look: "dat" }, moc: { of: "cây", look: "cay" }, nguyet: { of: "trăng", look: "trang" },
  tinh: { of: "sao", look: "sao" }, quang: { of: "ánh sáng", look: "sang" }, huyet: { of: "máu", look: "mau" }, doc: { of: "độc", look: "doc" }, cot: { of: "xương", look: "xuong" }, hon: { of: "hồn ma", look: "ma" }, anh: { of: "bóng tối" }, kim: { of: "vàng" }, dao: { of: "" }, kiem: { of: "" }, binh: { of: "sắt" },
};
/** Gọi tên thứ sẽ hiện trên sân, và nó thuộc những ô hình nào */
function seen(F: SkillForm, path: PathId | null): { title: string; looks: Look[] } {
  const v = (F.v ?? "").split(" "), is = (w: string) => v.includes(w), n = F.n ?? 1, stuff = path ? STUFF[path] : undefined, of = stuff?.of ?? "", many = (noun: string, k = n) => (k > 1 ? `${NUM[k] ?? "Loạt"} ${noun}` : cap(noun)), gold = F.c === "#ffc93c";
  const say = (title: string, ...looks: Look[]) => ({ title: title.trim(), looks: [...new Set([...looks, ...(stuff?.look ? [stuff.look] : [])])] });
  switch (F.f) {
    case "rong": return is("ret") ? say(`Rết ${of || "răng cưa"}`, "ran") : is("lua") && !is("vuot") ? say(many("rắn lửa"), "ran") : say(is("dau") ? "Rồng dầu đen" : path === "bien" ? "Rồng con" : many(`rồng ${of}`), "rong");
    case "chim": return say(is("quan") ? "Chim băng hóa quan tài" : is("set") ? "Chim sét" : is("sang") ? "Chim cực quang" : "Hạc trắng quấn cổ", "chim");
    case "thu": { const all = [F.beast ?? []].flat(), kinds = [...new Set(all)]; if (is("nguoi")) return say("Cả đội quân bóng người", "thu"); return say((kinds.length > 3 ? `${NUM[all.length] ?? "Nhiều"} con thú` : cap(kinds.map((b) => { const k = all.filter((x) => x === b).length; return k > 1 ? `${NUM[k].toLowerCase()} ${BEASTS[b]}` : BEASTS[b]; }).join(", "))) + (["viem", "huyet", "hon", "doc"].includes(path ?? "") ? ` ${of}` : ""), "thu"); }
    case "nguyet": return path === "phong" || path === "dao" ? say(many("lưỡi gió"), "gio") : say(is("tron") ? "Vầng trăng tròn" : is("cong") ? "Lưỡi trăng bay vòng" : many(`lưỡi trăng ${is("mau") ? "máu" : is("bang") ? "băng" : gold ? "vàng" : "xanh"}`), "trang", ...(is("bang") ? ["bang" as const] : []));
    case "dao": return n > 1 ? say(`Chém liền ${NUM[n]?.toLowerCase() ?? "nhiều"} nhát`, "dao") : say(`Nhát đao ${of}`, "dao");
    case "giao": { const own: [string, ...Look[]] | null = is("kich") ? ["Múa kích rồi nhảy bổ xuống", "dao"] : is("tua") ? ["Thương bạc đâm liên hồi", "dao"] : is("kiem") ? ["Chín bóng kiếm chồng làm một", "dao"] : path === "binh" && is("sang") ? ["Một sợi sáng, trăm vết cắt", "dao"] : path === "hon" ? ["Con mắt lớn đánh vào hồn", "sang"] : path === "loi" ? (is("y") ? ["Ý nghĩ hoá tia sét"] : ["Phóng thương sét", "dao"]) : path === "tinh" ? (is("xoan") ? ["Mũi khoan sao", "dao"] : ["Tia sao mảnh như kim"]) : path === "quang" && !is("canh") ? (is("vinh") ? ["Thân hoá ánh sáng, một thương", "dao"] : is("to") ? ["Phóng thương ánh sáng", "dao"] : ["Lá hứng nắng, các tia hợp một điểm"]) : null; if (own) return say(...own); } return is("daurong") ? say("Mũi khoan đầu rồng", "dao", "rong") : is("sang") ? say(path === "hon" ? "Tia mắt" : `Giáo ${of || "ánh sáng"}`, path === "hon" ? "sang" : "dao") : is("kiem") ? say("Bóng kiếm", "dao") : say(many(`giáo ${of}${is("xoan") ? " xoắn" : ""}`), "dao");
    case "khoan": return say("Mũi khoan nước", "ten");
    case "tien": return is("kiem") ? say(many(`thanh kiếm ${path === "tri" ? "ý nghĩ" : "bay"}`), "dao") : is("dao") ? say(is("khi") ? "Thác đao khí đen" : "Phi đao đuổi theo cái bóng", "dao") : is("mua") ? say("Mưa sao", "sao") : is("kim") ? say(path === "moc" ? "Loạt lá thông" : "Loạt kim vàng", "ten") : is("sao") ? say(many("phi tiêu sao"), "ten") : gold ? say("Loạt vảy vàng", "ten") : say(many(path === "tri" ? "gai ý nghĩ" : `mũi tên ${of}`), "ten");
    case "dan": return is("bung") ? say("Búng tay bắn viên khí", "tay") : is("nghi") ? say("Đàn kiến vàng", "thu") : is("sao") ? say("Sao băng") : say(is("dungnham") ? "Cầu dung nham" : many(`cầu ${is("tuyet") ? "tuyết" : of}`));
    case "dong": return is("lat") ? say("Cả dòng sông bị lật úp", "nuoc") : is("can") ? say("Đầm nước bị hút cạn", "nuoc") : is("lua") ? say("Cột lửa") : is("hoi") ? say("Hơi băng") : is("song") ? say("Cưỡi sóng lớn xô tới", "nuoc") : is("trang") ? say("Suối soi trăng, trăng chém xuống", "nuoc", "trang") : is("sang") ? say(path === "tinh" ? "Dòng sông sao" : "Luồng sáng", "sang") : say(is("quan") ? "Dòng nước cuốn quanh" : "Dòng nước", "nuoc");
    case "giam": return say("Quả cầu nước nhốt địch", "troi");
    case "loc": return say(is("bang") ? "Người xoay thành lốc lưỡi băng" : path === "luc" ? "Ôm địch xoay như chong chóng" : `Vòi rồng${gold ? " vàng" : ""} cuốn địch lên`, "gio");
    case "xoay": return say(is("dat") ? "Hố cát lún" : path === "van" ? "Miệng mây nuốt địch" : "Vòng xoáy thời gian", "gio");
    case "ep": return say("Tường khí ép", "gio");
    case "lao": return is("luoi") ? say("Lưới điện", "troi") : is("suon") ? say("Lồng xương", "troi") : is("kiem") ? say("Lồng kiếm", "troi", "dao") : is("thanh") ? say("Rào ánh sáng", "troi") : say(path === "moc" ? "Bụi gai mọc lên" : `Gai ${of} mọc lên`);
    case "day": return say(is("xich") ? `Dây xích ${of}` : path === "moc" ? (F.c === "#7a5a34" ? "Rễ cây" : "Dây leo") : `Dây ${of}`, "troi");
    case "may": return say(F.c2 === "#ffffff" ? "Mây đen, mây trắng" : "Mây sét", "gio", "set");
    case "doc": return say(is("trang") ? "Khói trăng độc" : path === "bang" ? "Sương tuyết" : path === "van" ? "Mây trắng" : path === "hon" ? "Khói ma" : path === "viem" ? "Khói đuổi theo" : path === "thuc" ? "Hơi men say" : path === "tho" ? "Bụi che mắt" : "Khói độc", "doc");
    case "am": return is("quy") ? say(is("hu") ? "Hú gọi bầy ma" : "Ba mặt quỷ than khóc", "am", "ma") : say(F.beast ? ([F.beast].flat()[0] === "soi" ? "Sói tru dưới trăng" : is("gan") ? "Hổ gầm sát mặt" : "Hổ gầm tung bụi đất") : is("day") ? "Tiếng đàn hoá lưỡi khí" : is("tieu") ? "Tiếng tiêu luồn vào tai" : is("ca") ? "Khúc hát buồn gọi mưa" : is("khoc") ? "Tiếng khóc làm trào máu tim" : is("hon") ? "Tiếng gọi giật hồn khỏi xác" : is("than") ? "Tiếng nói từ trời" : path === "loi" ? "Tiếng sấm gầm" : "Sóng âm", "am");
    case "no": return is("am") ? say(path === "hon" ? "Hồn nổ, không màu không hình" : is("nao") ? "Nổ trong đầu" : "Khí nén nổ tung", "am") : say(is("set") ? "Sét nổ" : is("bang") ? "Băng nổ" : "Lửa bùng nổ");
    case "lua": return say(path === "hon" ? "Lửa ma xanh" : "Biển lửa", "lua");
    case "quyen": return say(is("sang") ? "Nắm đấm ánh sáng" : path === "thau" ? "Bàn tay trộm" : path === "kim" || path === "binh" ? "Nắm đấm sắt" : "Nắm đấm khổng lồ", "tay");
    case "trao": return say(path === "thau" ? (is("doat") ? "Bàn tay ma cướp chân nguyên" : "Bàn tay giật đồ") : path === "thuc" ? (is("gam") ? "Bầy miệng rỉa từng miếng" : "Cái miệng khổng lồ nuốt chửng") : path === "binh" ? "Hai móc sắt xé toạc" : path === "moc" ? "Vuốt dây leo" : `Vuốt ${is("lua") ? "lửa" : is("hon") ? "ma" : "thú"}`, "tay");
    case "lan": return say(is("dao") ? "Cục thịt gắn đao lăn" : "Cục thịt lăn", "tay");
    case "dat": return say("Đất nứt, đá trồi", "dat");
    case "cau": return is("nem") ? say("Quả cầu sáng", "sang") : say("Xoáy đen đè xuống");
    case "mau": return say(is("trai") ? "Bàn tay máu đòi nợ" : is("nghich") ? "Máu chảy ngược lên trời" : is("ngung") ? "Máu đông thành vảy đá" : is("phe") ? "Vũng máu mọc đầu cắn xé" : is("chien") ? "Máu sôi, lao tới đấm dồn" : "Cầu máu bám lấy địch", ...(is("chien") ? ["tay" as const] : []));
    case "bui": return say("Mưa bụi sao", "sao");
    case "niem": return say(F.c === "#8fb8ff" ? "Chùm sao" : "Đốm ý nghĩ", "sao");
    case "mat": return say(path === "bang" ? "Hồn băng" : is("than") ? "Hồn xuất khiếu" : is("lon") ? "Mặt quỷ khổng lồ" : "Vô số mặt quỷ", "ma");
    default: return say("Đòn tay", "tay");
  }
}
/** Chiêu vận lên mình thì gọi theo thứ khoác lên người */
function worn(A: AuraForm, path: PathId | null, e: MoveEffect | null): { title: string; looks: Look[] } {
  const el = path ? STUFF[path] : undefined, looks: Look[] = ["giap", ...(el?.look ? [el.look] : [])];
  return { looks, title: A.f === "giap" ? (A.n === 1 ? "Mặt nạ sắt" : `Áo giáp ${el?.of || "lông"}`) : A.f === "canh" ? "Đôi cánh ánh sáng" : A.f === "tay" ? "Ba đầu sáu tay" : A.f === "vong" ? "Chín vòng mây" : A.f === "chuong" ? "Chuông vàng" : e?.heal ? "Luồng khí hồi máu" : e?.costCut ? "Hơi rượu dồn sức" : e?.shield ? "Luồng khí đỡ đòn" : e?.evade || !e ? "Bóng mờ né đòn" : "Luồng khí quanh người" };
}

const pc = (v: number) => `${Math.round(v * 100)}%`, rim = (s: Shape) => pc(SHAPES[s].rim);
/** Cách đòn trúng trên sân */
const strike = (s: Shape, range: number): string =>
  s === "xuyen" ? `Đâm thẳng ${range} ô, trúng mọi con trên đường.` : s === "quat" ? `Quét hình quạt dài ${range} ô trước mặt, trúng mọi con trong đó.`
  : s === "no" ? `Nổ ở chỗ nhắm, xa tới ${range} ô. Lan ra 6 ô quanh đó, ở rìa còn ${rim(s)}.` : s === "lon" ? `Nổ lớn ở chỗ nhắm, xa tới ${range} ô. Phủ 19 ô, ở rìa còn ${rim(s)}.`
  : s === "giang" ? `Phủ xuống 7 ô quanh chỗ nhắm, xa tới ${range} ô, ở rìa còn ${rim(s)}.` : range <= NEAR ? "Áp sát đánh một con đứng ngay cạnh." : `Đánh một con, xa tới ${range} ô.`;
/** Chiêu vận lên mình: nói thành câu */
const care = (e: MoveEffect): string => {
  const out: string[] = [];
  if (e.shield) out.push(`Dựng lớp giáp đỡ thay ${pc(e.shield)} máu.`);
  if (e.heal) out.push(`Hồi ${pc(e.heal)} máu.`);
  if (e.evade) out.push(`Né hẳn ${e.evade} đòn kế tiếp.`);
  if (e.flee) out.push("Bỏ chạy thì chắc chắn thoát.");
  if (e.costCut) out.push(`${e.costCut.casts} sát chiêu kế tiếp đỡ tốn ${pc(e.costCut.ratio)} sức.`);
  if (e.petBuff) out.push(`Thú nuôi đánh đau hơn ${pc(e.petBuff.mult - 1)} trong ${e.petBuff.turns} lượt.`);
  if (e.teamBuff) out.push(`Cả nhóm đánh đau hơn ${pc(e.teamBuff.mult - 1)} trong ${e.teamBuff.turns} lượt.`);
  return out.join(" ") || "Vận lên mình.";
};

function ofGu(g: GuGameDef): Skill {
  const c = g.combat!, shape = guShape(g), range = shapeRange(guRange(g), shape), path = g.path ?? null, form = guForm(g.name, path), self = !!c.ctrl && !c.ctrl.slow, t = c.ctrl, aura = auraForm(g.name, path);
  return { id: g.id, name: bare(g.name), ...(self ? worn(aura, path, null) : seen(form, path)), big: false, rank: g.rank, icon: guArtOf(g.id, path), shape, range, near: guRange(g) === NEAR, self, path, form, aura, desc: g.desc,
    uses: [self ? "do" : t ? "khoa" : shape === "don" ? "mot" : "dam"],
    does: self ? `Né thêm ${pc(t!.dodge ?? 0)} đòn trong ${t!.turns} lượt.` : t ? `Trói chân ${t.turns} lượt, xa tới ${range} ô. Không gây sát thương.` : strike(shape, range), plus: c.crit ? [`+${pc(c.crit)} bạo kích`] : [] };
}
function ofMove(m: KillerMoveDef): Skill {
  const core = m.core ? GU_GAME[m.core] : undefined, e = m.effect, shape = moveShape(m.name, core), self = !e.hits && !e.stun && !e.slow, path = core?.path ?? null, form = moveForm(m.name, core), aura = auraForm(m.name, path), range = shapeRange(core?.combat ? guRange(core) : MID, shape); // self: cùng luật với combat/board.ts
  const plus = effectText(e).split(" · ").filter((x) => x && !/uy lực$/.test(x)).map((x) => cap(x.replace(/khí huyết/g, "máu"))), first = plus.join(", ").toLowerCase(), uses: Use[] = m.field ? ["ngoai"] : [];
  if (!m.field) { if (e.hits) uses.push(shape === "don" ? "mot" : "dam"); if (e.stun || e.slow) uses.push("khoa"); if (e.shield || e.evade || e.flee) uses.push("do"); if (e.heal || e.costCut || e.petBuff || e.teamBuff || !uses.length) uses.push("hoi"); }
  return { id: m.id, name: m.name, ...(self ? worn(aura, path, e) : seen(form, path)), big: true, rank: m.minRank, icon: guArtOf(m.core, path), shape, range, near: shape === "don" && !!core?.combat && guRange(core) === NEAR, self, path, form, aura, desc: m.desc, uses,
    does: m.field ? m.field.text : self ? care(e) : !e.hits ? `${cap(first)}. Không gây sát thương.` : `${e.hits > 1 ? `Đánh liền ${e.hits} nhát. ` : ""}${strike(shape, range)}`, plus: m.field || self || !e.hits ? [] : plus };
}
export const SKILLS: Skill[] = [...Object.values(GU_GAME).filter((g) => g.combat).map(ofGu), ...KILLER_MOVES.map(ofMove)];

const plain = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/gi, "d").toLowerCase(), words = (s: string) => s.toLowerCase().normalize("NFC").split(/[^\p{L}\p{N}%+]+/u).filter(Boolean);
const BOOK = new Map(SKILLS.map((s) => { const w = words([s.title, s.name, s.big ? "sát chiêu" : "cổ", s.path ? PATHS[s.path].name : "", s.does, ...s.plus, ...s.uses.map((u) => USES.find((x) => x.id === u)!.name), ...s.looks.flatMap((l) => { const x = LOOKS.find((y) => y.id === l)!; return [x.name, x.also ?? ""]; })].join(" ")); return [s.id, { real: w, flat: w.map(plain) }] as const; }));
/** Gõ gì cũng tìm: thứ nhìn thấy, công dụng, tên. Có dấu thì khớp đúng dấu, không dấu cũng được */
export function matches(s: Skill, text: string): boolean { const b = BOOK.get(s.id)!; return words(text).every((q) => { const flat = plain(q); return (flat === q ? b.flat : b.real).some((w) => w.startsWith(q)); }); }
