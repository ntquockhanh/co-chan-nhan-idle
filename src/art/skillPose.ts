/**
 * Động tác của người ra chiêu, hợp với thứ đang tung ra: ném xích thì ngả ra sau lấy đà, vung tay rồi giật về; gọi sét thì chỉ trời rồi bổ tay xuống; trâu húc thì người cũng húc vai…
 * Ba chặng: tụ lực → ra đòn, đổi thế đúng lúc hình chạm đích → thu về thế thủ. Thế lấy ở data/fightArt.ts. Cách ghép TỰ CHẾ (truyện không tả từng thế tay).
 * Cảnh có vật cầm tay hoặc nhiều nhịp (skillFly, skillArms, skillRay, skillPunch, skillSound…) tự đặt thế theo nhịp của nó, đè lên bảng này.
 */
import type { FightPose } from "../data/fightArt";
import type { AuraId, SkillForm } from "../data/skillForms";
import type { Motif, MotifStage } from "./skillMotif";

/** ready: các thế lúc tụ lực, thế cuối giữ lâu nhất · strike: [thế, giữ tới bao lâu SAU lúc chạm đích] (mili giây, âm là đổi thế trước lúc chạm); hết thì về thế thủ */
export interface Moves { ready: FightPose[]; strike: [FightPose, number][] }
const act = (ready: FightPose[], ...strike: Moves["strike"]): Moves => ({ ready, strike });
/** Lúc chạm đích của chiêu thường, không có cảnh dài (mili giây) */
export const PLAIN_LAND = 200;
/** Trong lúc tụ, các thế đầu chiếm chừng này phần thời gian; thế đầu là thủ thế (đang đứng sẵn) thì chỉ một thoáng rồi lấy đà ngay */
const LEAD = 0.4, STILL = 0.1;
/** Ra đòn từ chừng này mili giây trước khi hết lúc tụ, để hình chiêu rời tay đúng lúc tay vung tới */
const EARLY = 70;

const BEAST: Partial<Record<string, Moves>> = { // chỉ tay thả thú ra, thú chạm địch thì người cũng ra đúng đòn ấy
  gau: act(["tu", "gam"], ["thuong", -170], ["dam", 420]), khi: act(["tu", "gam"], ["thuong", -170], ["dam", 420]), heo: act(["thu", "giam"], ["thuong", -260], ["huc", 380]), trau: act(["thu", "giam"], ["thuong", -260], ["huc", 380]), ngua: act(["thu", "giam"], ["thuong", -200], ["da", 360]),
  soi: act(["thu", "vuot"], ["vuot", -150], ["bo", 360]), bao: act(["thu", "vuot"], ["vuot", -150], ["bo", 360]), ho: act(["thu", "vuot"], ["vuot", -150], ["bo", 360]), sau: act(["thu", "vuot"], ["vuot", -150], ["bo", 360]),
  voi: act(["nang", "giam"], ["giam", -110], ["dat", 520]), rua: act(["nang", "giam"], ["giam", -110], ["dat", 520]), coc: act(["nang", "giam"], ["giam", -110], ["dat", 520]), // thú nhảy lên thì co gối, thú giậm xuống thì ấn tay xuống đất
};
const HERD = act(["tu", "gam"], ["chieu", -170], ["dam", 700]); // cả bầy: gầm gọi rồi đẩy tay cho xông lên
const ROPE: Partial<Record<string, Moves>> = { // các chiêu trói: tên động tác ở skillBind. Trúng rồi thì giật về cho siết lại
  nem: act(["thu", "lay"], ["nem", -40], ["keo", 1080]), hu: act(["an", "vuot"], ["vuot", 30], ["keo", 1000]), moc: act(["thu", "dat"], ["dat", 60], ["keo", 720]), chan: act(["thu", "giam"], ["dat", 40], ["keo", 760]), co: act(["thu", "dat"], ["dat", -260], ["nang", 560]), gai: act(["thu", "giam"], ["dat", 560]),
  suon: act(["an", "om"], ["nang", -60], ["keo", 760]), cau: act(["an", "om"], ["nang", 560]), rao: act(["an"], ["chieu", -60], ["keo", 760]), luoi: act(["thu", "lay"], ["nem", 20], ["keo", 760]), bang: act(["an", "om"], ["chieu", -220], ["keo", 360]),
};
const SWARM: Partial<Record<string, Moves>> = { doi: act(["tu", "nang"], ["nem", 200]), kien: act(["om", "lay"], ["nem", 200]), ong: act(["an", "om"], ["chieu", 300]), chuot: act(["giam", "dat"], ["thuong", 300]) }; // bầy đàn: tên ở skillSwarm
const PLAIN: Partial<Record<Motif, Moves>> = {
  chem: act(["thu", "rut"], ["chem", 330]), nguyet: act(["thu", "rut"], ["chem", 330]), vuot: act(["thu", "vuot"], ["bo", 300]), khidan: act(["thu"], ["thuong", 640]), rong: act(["an", "nang"], ["chieu", 300]), ran: act(["tu", "om"], ["thuong", 200]), chim: act(["an", "nang"], ["nem", 120]),
  song: act(["tu", "thoi"], ["thoi", 520]), anhsang: act(["an", "om"], ["chieu", 520]), muasao: act(["an", "troi"], ["bo", 520]), bienlua: act(["thu", "om"], ["chieu", 400]), datroi: act(["thu", "giam"], ["dat", 460]), setgiang: act(["an", "troi"], ["bo", 380]),
  songvan: act(["tu"], ["tu", 60], ["an", 240], ["bo", 640]), // dang tay giữ hai đám mây, chập tay cho mây cuộn vào nhau, bổ tay cho sét giáng
};
/** Động tác cho một chiêu. `act0`: động tác con trong nhóm (cueOf) */
export function movesFor(m: Motif, form: SkillForm, act0: string, name = ""): Moves {
  const v = (form.v ?? "").split(" "), is = (w: string) => v.includes(w), pack = [form.beast ?? []].flat();
  switch (m) {
    case "thu": return new Set(pack).size > 1 || pack.length > 2 ? HERD : BEAST[pack[0] ?? ""] ?? HERD;
    case "troi": return ROPE[act0] ?? ROPE.nem!;
    case "dan": return SWARM[act0] ?? SWARM.ong!;
    case "khi": return act0 === "tuong" ? act(["tu"], ["tu", -240], ["an", 620]) : act0 === "hop" ? act(["tu"], ["tu", -200], ["keo", 760]) : act0 === "gam" ? act(["tu"], ["gam", 700]) : act(["tu"], ["chieu", 0]); // dang tay rồi chập lại đúng lúc vách khí ép vào · ngửa mặt lấy hơi rồi cùng con thú gầm lên
    case "ran": if (is("ret")) return act(["giam", "dat"], ["dat", 200]); break; // rết chui từ đất lên
    case "chim": if (!is("quan") && !is("set") && !is("sang")) return act(["an", "nang"], ["nem", -40], ["keo", 800]); break; // cổ hạc siết cổ địch
    case "song": if (form.f === "giam") return act(["tu", "thoi"], ["thoi", 60], ["keo", 560]); break; // nhổ ra cầu nước rồi siết lại (ch. 288)
    case "anhsang": if (form.f === "cau") return act(["an", "nang"], ["nang", -10], ["nem", 420]); if ((form.s ?? 1) < 1) return act(["an"], ["thuong", 460]); break; // cầu nắng tụ trên hai bàn tay (ch. 397) · tia nhỏ thì phóng từ ngón tay
    case "muasao": if (form.f === "niem") return act(["an", "niem"], ["thuong", 420]); break; // ý niệm phát ra từ trong đầu
    case "bienlua": if (/Đồng/.test(name)) return act(["thu", "niem"], ["niem", 420]); break; // nhìn đâu cháy đó
    case "nuoc": return act(["tu"], ["chieu", 0]);
    case "mau": return act0 === "trai" ? act(["thu", "om"], ["chieu", 60], ["keo", 1000]) : act0 === "nghich" ? act(["tu", "nang"], ["nang", -130], ["bo", 460]) : act0 === "ngung" ? act(["thu", "om"], ["chieu", 460]) : act0 === "phe" ? act(["tu", "dat"], ["dat", 620]) : act0 === "chien" ? act(["thu", "gam"]) : act(["an", "nang"], ["nem", 140]); // chộp rồi giật về · nâng máu lên trời rồi bổ xuống · gầm cho máu sôi, các cú đấm do cảnh tự đặt
    case "bay": case "tay": case "quy": return act(["thu"]); // cảnh tự đặt thế từ đầu tới cuối
  }
  return PLAIN[m] ?? act(["tu"], ["chieu", 320]);
}
/** Chiêu vận lên mình đứng thế nào. Giáp, vòng mây, tơ băng áp vào người đứng thẳng nên giữ thế kết ấn */
export function guardPose(f: AuraId, name: string, heal: boolean): FightPose {
  if (f === "canh") return "nang"; if (name === "Báo Xung") return "gam"; if (/Nhãn$|Họa Tâm/.test(name)) return "niem"; // dang tay bung cánh · gầm gọi bầy báo · nhìn xa, nghiền ngẫm
  return f === "tay" || heal || /Liệu Thương|Tụ Nguyên|Linh Biến|Khí Cầu|Thăng Thiên|Như Ý Thủ|Huyết Ngân/.test(name) ? "tu" : "an"; // hứng khí, phồng người, mọc tay thì mở rộng vòng tay
}
/** Áp các thế lúc tụ lực trong `ms` mili giây. `next`: thế ra đòn ngay sau đó */
export function getReady(S: Pick<MotifStage, "pose">, ms: number, ready: FightPose[], next?: FightPose) { const n = ready.length - 1, first = n ? (ms * (ready[0] === "thu" ? STILL : LEAD)) / n : 0; ready.forEach((p, i) => S.pose(first * i, (i < n ? first : ms - first * n + 260), p)); if (next) S.pose(ms - EARLY, EARLY + 260, next); }
/** Áp các thế lúc ra đòn: chạm đích ở `land`, cả cảnh dài `hold`. Hết cảnh vẫn giữ thế thủ thêm một chút, chờ trận chuyển sang nhịp sau */
export function goStrike(S: Pick<MotifStage, "pose">, land: number, hold: number, strike: Moves["strike"]) { S.pose(0, hold + 300, "thu"); let at = 0; for (const [p, to] of strike) { const end = Math.min(hold, Math.max(at, land + to)); S.pose(at, end - at, p); at = end; } }
