/**
 * Tư thế của người ra chiêu, hợp với thứ đang tung ra: gọi hổ thì thủ thế vuốt, dây leo thì chống tay xuống đất, sét thì chỉ lên trời, đẩy nước thì đẩy hai chưởng…
 * Dùng 30 thế có sẵn của mười bộ nhân vật (data/fightArt.ts). Cách ghép TỰ CHẾ. Cảnh nào tự lo tư thế theo từng nhịp (đấm, ném, phun khói: skillPunch, skillFly, skillAir) thì đè lên bảng này.
 */
import type { FightPose } from "../data/fightArt";
import type { PathId } from "../data/paths";
import type { SkillForm } from "../data/skillForms";
import type { Motif } from "./skillMotif";

/** [lúc tụ lực, lúc ra đòn] */
type Pair = [FightPose, FightPose];
const BEAST: Partial<Record<string, Pair>> = {
  gau: ["tu", "dam"], khi: ["tu", "dam"], heo: ["thu", "thuong"], trau: ["thu", "thuong"], ngua: ["tu", "thuong"], // nện tới · chỉ tay cho lao thẳng
  soi: ["vuot", "vuot"], bao: ["vuot", "vuot"], ho: ["vuot", "vuot"], sau: ["vuot", "vuot"], // thế vuốt
  voi: ["troi", "dat"], rua: ["troi", "dat"], coc: ["troi", "dat"], // giơ tay rồi ấn xuống theo con vật giậm đất
};
const WIND: Partial<Record<string, Pair>> = { // các chiêu khí, âm thanh: tên động tác ở skillAir
  loc: ["tu", "chem"], chong: ["thu", "nhay"], tuong: ["tu", "chieu"], hop: ["tu", "do"], mieng: ["troi", "vuot"], lun: ["dat", "dat"], cau: ["troi", "dat"], am: ["an", "chieu"], gam: ["tu", "tu"], no: ["tu", "chieu"],
};
const ROPE: Partial<Record<string, Pair>> = { // các chiêu trói: tên động tác ở skillBind
  nem: ["thu", "nem"], hu: ["vuot", "vuot"], moc: ["dat", "dat"], chan: ["dat", "dat"], co: ["dat", "dat"], gai: ["dat", "dat"], suon: ["an", "troi"], cau: ["an", "troi"], rao: ["an", "chieu"], luoi: ["troi", "nem"], bang: ["an", "chieu"],
};
const PLAIN: Partial<Record<Motif, Pair>> = {
  chem: ["thu", "chem"], nguyet: ["thu", "chem"], vuot: ["vuot", "vuot"], khidan: ["thu", "thuong"], rong: ["troi", "chieu"], ran: ["tu", "thuong"], chim: ["an", "nem"], dan: ["tu", "thuong"],
  song: ["tu", "chieu"], anhsang: ["an", "thuong"], muasao: ["troi", "troi"], quy: ["an", "chieu"], bienlua: ["tu", "chieu"], datroi: ["dat", "dat"], setgiang: ["troi", "troi"], songvan: ["an", "chieu"], hoacau: ["thu", "nem"], xich: ["thu", "nem"], bangmoc: ["dat", "dat"], daygai: ["dat", "dat"], baotuyet: ["tu", "chem"], locgio: ["tu", "chem"],
};
/** Tư thế cho một chiêu. act: động tác con trong nhóm (cueOf) */
export function poseFor(m: Motif, form: SkillForm, path: PathId | null, act: string): Pair {
  const v = (form.v ?? "").split(" "), is = (w: string) => v.includes(w), lead = [form.beast ?? []].flat()[0];
  if (m === "thu") return BEAST[lead ?? ""] ?? ["tu", "chieu"]; if (m === "khi") return WIND[act] ?? ["tu", "chieu"]; if (m === "troi") return ROPE[act] ?? ["thu", "nem"];
  if (m === "ran" && is("ret")) return ["dat", "dat"]; if (m === "dan" && act === "chuot") return ["dat", "thuong"]; // rết, chuột chui từ đất lên
  if (m === "song" && form.f === "giam") return ["tu", "vuot"]; if (m === "song" && is("quan")) return ["an", "an"]; if (m === "anhsang" && form.f === "cau") return ["an", "chieu"];
  if (m === "bienlua" && path === "viem" && form.f === "no") return ["an", "tu"];
  return PLAIN[m] ?? ["tu", "chieu"];
}
