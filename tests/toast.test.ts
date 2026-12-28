// Thông báo nổi (người chơi chốt 2026-12-28: không hiện quá nhiều): gộp cái trùng, giới hạn số lượng, câu ngắn tắt sớm.
import { TOAST_MAX, TOAST_READ, addToast, toastMs, toastParts, type ToastItem } from "../src/game/toast";
let fail = 0; const ok = (cnd: unknown, m: string) => { if (!cnd) { fail++; console.log("FAIL", m); } else console.log("ok", m); };
let id = 0; const t = (text: string, items?: string[]): ToastItem => ({ id: ++id, text, items, tone: "info" });
const push = (...all: ToastItem[]) => all.reduce(addToast, [] as ToastItem[]);

{ // gộp
  const same = push(t("Đang bế quan"), t("Đang bế quan"), t("Đang bế quan"));
  ok(same.length === 1 && same[0].id === id, "bấm ba lần cùng một câu: chỉ một thông báo, tính giờ lại từ lần sau cùng");
  const mix = push(t("A"), t("B"), t("A"));
  ok(mix.map((x) => x.text).join() === "B,A", "câu cũ hiện lại thì dời xuống cuối, không nhân đôi");
  ok(push(t("Thư của quản trị", ["100 nguyên thạch"]), t("Thư của quản trị", ["Nguyệt Quang Cổ"])).length === 2, "cùng lời nhắn nhưng quà khác nhau: không gộp");
}
{ // giới hạn
  const many = push(...["A", "B", "C", "D", "E"].map((x) => t(x)));
  ok(many.length === TOAST_MAX && many.at(-1)!.text === "E" && many[0].text === "D", `tới tấp năm câu: chỉ còn ${TOAST_MAX} câu mới nhất`);
  const list = [t("A")], frozen = JSON.stringify(list); addToast(list, t("B"));
  ok(JSON.stringify(list) === frozen, "không sửa danh sách cũ");
}
{ // tách tiêu đề và phần sau
  const p = (s: string, items?: string[]) => { const r = toastParts(t(s, items)); return `${r.title}|${r.more.join(";")}`; };
  ok(p("Nhặt vật liệu — Địa căn ×1, Nguyên thạch ×3") === "Nhặt vật liệu|Địa căn ×1;Nguyên thạch ×3", "câu có gạch ngang: tiêu đề và từng món");
  ok(p("Đang bế quan tu luyện — bấm Xuất quan ở thanh dưới rồi hãy đi.") === "Đang bế quan tu luyện|bấm Xuất quan ở thanh dưới rồi hãy đi", "bỏ dấu chấm cuối");
  ok(p("Trọng thương: nghỉ ~12 phút cho khí huyết hồi 50%, hoặc ăn đồ trị thương.") === "Trọng thương|nghỉ ~12 phút cho khí huyết hồi 50%;hoặc ăn đồ trị thương", "câu có dấu hai chấm: phần trước là tiêu đề");
  ok(p("Hang động — Trong hang có di vật: +12 nguyên thạch, Địa căn ×1.") === "Hang động|Trong hang có di vật: +12 nguyên thạch;Địa căn ×1", "có cả hai thì tách ở dấu đầu tiên");
  ok(p("Đang đi đường.") === "Đang đi đường.|", "câu thường: chỉ có tiêu đề");
  ok(p("Quản trị gửi thư cho bạn", ["100 nguyên thạch", "Nguyệt Quang Cổ"]) === "Quản trị gửi thư cho bạn|100 nguyên thạch;Nguyệt Quang Cổ", "có danh sách kèm theo thì dùng danh sách đó");
}
{ // thời gian hiện theo độ dài
  const short = toastMs(t("Đang đi đường.")), mid = toastMs(t("Đang bế quan tu luyện — bấm Xuất quan ở thanh dưới rồi hãy đi.")), long = toastMs(t("x".repeat(400)));
  ok(short === TOAST_READ.min && long === TOAST_READ.max && short < mid && mid < long, `câu ngắn ${short / 1000} giây, câu vừa ${(mid / 1000).toFixed(1)} giây, dài nhất ${long / 1000} giây`);
  ok(toastMs(t("Thư", ["y".repeat(200)])) === TOAST_READ.max, "danh sách kèm theo cũng được tính vào thời gian đọc");
}
console.log(fail ? `${fail} LỖI` : "toast: qua hết"); if (fail) process.exit(1);
