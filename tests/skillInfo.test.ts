// Phòng tập chiêu: chiêu nào cũng có tên dễ hiểu, thuộc một ô hình và có câu nói rõ nó làm gì, khớp với luật thật
const LS: Record<string, string> = {}; (globalThis as any).localStorage = { getItem: (k: string) => LS[k] ?? null, setItem: (k: string, v: string) => { LS[k] = v; }, removeItem: (k: string) => { delete LS[k]; } };
import "./imageStub";
import { LOOKS, SKILLS, USES, matches } from "../src/debug/skillInfo";
let fail = 0; const ok = (c: unknown, m: string) => { if (!c) { fail++; console.log("FAIL", m); } else console.log("ok", m); };
const by = (n: string) => SKILLS.find((s) => s.name === n)!;
ok(SKILLS.length > 300 && SKILLS.every((s) => s.title.length >= 2 && s.does.length > 8 && !/undefined|NaN|\bnull\b/.test(s.title + s.does + s.plus.join())), `${SKILLS.length} chiêu đều có tên dễ hiểu và câu mô tả`);
ok(SKILLS.every((s) => s.uses.length && s.uses.every((u) => USES.some((x) => x.id === u))) && USES.every((u) => SKILLS.some((s) => s.uses[0] === u.id)), "chiêu nào cũng có việc để dùng, việc nào cũng có chiêu");
ok(SKILLS.every((s) => s.looks.length) && LOOKS.every((l) => SKILLS.some((s) => s.name === l.like && s.looks.includes(l.id))), "chiêu nào cũng nằm trong một ô hình, hình mẫu của ô nào thuộc đúng ô đó");
ok(by("Hỏa Long").title === "Rồng lửa" && by("Hỏa Hải Song Long Sát").title === "Hai rồng lửa" && by("Kim Ngân Lôi Long").title === "Rồng sét" && by("Song Thỉ Hùng Quyền").title === "Hai heo rừng, gấu" && by("Cứ Xỉ Kim Ngô").title === "Rết vàng", "gọi tên bằng thứ nhìn thấy");
const top = (q: string) => SKILLS.filter((s) => matches(s, q)).map((s) => s.name);
ok(["rồng lửa", "rong lua", "RỒNG  LỬA"].every((q) => top(q).includes("Hỏa Long") && !top(q).includes("Hỏa Xà")) && top("hồi máu").includes("Thanh Diệp Liệu Thương") && top("choang").includes("Hạc Giao Cảnh") && top("hac").includes("Hạc Giao Cảnh") && top("hoa long").includes("Hỏa Long"), "gõ thứ nhìn thấy, công dụng hoặc tên đều ra, có dấu hay không dấu");
ok(!top("rắn").includes("Hỏa Long") && top("rắn").includes("Hỏa Xà") && !top("zzz").length, "gõ có dấu thì khớp đúng dấu");
ok(by("Nguyệt Quang").uses[0] === "dam" && by("Hùng Lực").uses[0] === "mot" && by("Băng Ti").uses[0] === "do" && by("Thanh Diệp Liệu Thương").uses[0] === "hoi" && by("Bách Lý Nhãn").uses[0] === "ngoai" && by("Hạc Giao Cảnh").uses.join() === "mot,khoa", "xếp đúng theo việc cần làm");
ok(/3 ô/.test(by("Nguyệt Quang").does) && by("Hạc Giao Cảnh").plus.includes("Choáng 1 lượt") && /3 nhát/.test(by("Hỏa Hải Song Long Sát").does) && /45%/.test(by("Băng Ti").does), "câu mô tả khớp số liệu");
console.log(fail ? `${fail} lỗi` : "skillInfo: qua hết"); if (fail) process.exit(1);
