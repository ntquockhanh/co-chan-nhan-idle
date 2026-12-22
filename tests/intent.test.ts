// Đánh theo lượt: ý định của địch, ngắt đòn nặng, thủ thế, Cổ trinh sát
const LS: Record<string, string> = {}; (globalThis as any).localStorage = { getItem: (k: string) => LS[k] ?? null, setItem: (k: string, v: string) => { LS[k] = v; }, removeItem: (k: string) => { delete LS[k]; } };
import { BRACE_CUT, ENEMIES, INTENT_HIT, createBattle, createPartyBattle } from "../src/combat/battle";
import { GU_GAME } from "../src/data/guGame";
import { newProgress } from "../src/game/progression";
import { newGu } from "../src/game/guSystem";
let fail = 0; const ok = (c: unknown, m: string) => { if (!c) { fail++; console.log("FAIL", m); } else console.log("ok", m); };
const rng = (s: number) => () => { s |= 0; s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const c: any = { name: "T", gender: "nam", regionId: "nam-cuong", factionId: "co-nguyet", aptitude: { percent: 60 }, createdAt: 0 };
const slowGu = Object.values(GU_GAME).find((g) => g.combat?.ctrl?.slow)!.id;
const scoutGu = Object.values(GU_GAME).find((g) => g.util?.scout)!.id;
const mk = (ids: string[]) => { const p: any = { ...newProgress(c), rank: 5, chanNguyen: 1e9 }; p.gu = ids.map((id) => ({ ...newGu(id, "mua", 5), refined: true, will: 0 })); return p; };
const foe: any = { ...ENEMIES[0], hp: 1e7, atk: 40, speed: 1, rank: 5 };
/** Đánh tay không tới khi địch dồn đòn nặng */
const toHeavy = (p: any, e: any = foe) => {
  for (let seed = 1; seed < 400; seed++) {
    const s = createBattle(c, p, e, rng(seed * 7919), true);
    for (let i = 0; i < 12 && !s.done(); i++) { if (s.view().enemy.intent?.kind === "nang" && !s.view().enemy.st.slow) return s; s.act({ type: "fist" }); }
  }
  throw new Error("không gặp đòn nặng");
};
const foeHits = (s: any, from: number) => s.view().events.slice(from).filter((e: any) => e.type === "attack" && e.actor === "enemy");
const fast = { ...foe, speed: 10, atk: 4 };

ok(Array.from({ length: 60 }, (_, i) => createBattle(c, mk([]), foe, rng(i * 104729 + 7), true).view().enemy.intent!.kind).every((k) => k === "thuong"), "lượt đầu trận luôn là đòn thường");
{ // không ra đòn nặng hai lượt liền
  let twice = false, seen = 0;
  for (let k = 1; k < 30; k++) { const s = createBattle(c, mk([scoutGu]), foe, rng(k * 7919), true); for (let i = 0; i < 40 && !s.done(); i++) { const it = s.view().enemy.intent!; if (it.kind === "nang") { seen++; if (it.next === "nang") twice = true; } s.act({ type: "fist" }); } }
  ok(seen > 5 && !twice, `không dồn đòn nặng hai lượt liền (${seen} lần gặp)`);
}
{ // khống chế ngắt đòn nặng: địch lộ sơ hở, mất lượt
  const s = toHeavy(mk([slowGu]), fast), n = s.view().events.length;
  ok(s.view().gus[0].breaks, "thẻ Cổ trói chân ghi ngắt được");
  s.act({ type: "gu", uid: s.view().gus[0].uid });
  const text = s.view().events.slice(n).map((e: any) => e.text ?? "").join("|");
  ok(/Ngắt đòn nặng/.test(text), "trói chân lúc dồn đòn nặng thì ngắt được");
  while (!s.done() && s.view().enemy.intent!.kind === "ho") s.act({ type: "fist" });
  const after = s.view().events.slice(n); const lost = after.findIndex((e: any) => /mất lượt/.test(e.text ?? ""));
  ok(lost >= 0 && !after.slice(0, lost).some((e: any) => e.type === "attack" && e.actor === "enemy"), "địch mất lượt đó");
}
{ // thú vương chỉ hụt đà
  const s = toHeavy(mk([slowGu]), { ...fast, king: true }), n = s.view().events.length;
  s.act({ type: "gu", uid: s.view().gus[0].uid });
  const text = s.view().events.slice(n).map((e: any) => e.text ?? "").join("|");
  ok(/hụt đà/.test(text) && !/mất lượt|lộ sơ hở/.test(text), "thú vương không mất lượt");
}
{ // thủ thế: đỡ đòn nặng nhẹ hẳn, địch hụt đà; chỉ có tác dụng một lượt địch
  const dmg = (brace: boolean) => { let sum = 0, n = 0; for (let k = 1; k < 60; k++) { const p = mk([]); p.hp = 1e6; const s = createBattle(c, p, { ...fast, atk: 12 }, rng(k * 7919), true); for (let i = 0; i < 25 && !s.done(); i++) { const heavy = s.view().enemy.intent!.kind === "nang", at = s.view().events.length; s.act({ type: heavy && brace ? "brace" : "fist" } as any); if (heavy) for (const h of foeHits(s, at)) if (/đòn nặng/.test(h.skill) && !h.dodged && !h.crit) { sum += h.damage; n++; } } } return sum / n; };
  const a = dmg(false), b = dmg(true);
  ok(Math.abs(b / a - (1 - BRACE_CUT)) < 0.12, `thủ thế bớt sát thương đòn nặng (${a.toFixed(1)} → ${b.toFixed(1)})`);
  const s = toHeavy(mk([]), fast); let guard = 0;
  s.act({ type: "brace" }); ok(!s.done(), "thủ thế xong trận vẫn tiếp");
  while (!s.done() && !s.view().events.some((e: any) => /Đỡ được/.test(e.text ?? "")) && guard++ < 12) s.act({ type: "fist" });
  ok(s.view().enemy.intent!.open && !s.view().brace!.on, "đỡ xong: địch lộ sơ hở, thế thủ hết");
}
{ // Cổ trinh sát thấy rõ hơn
  const no = createBattle(c, mk([]), foe, rng(5), true).view().enemy.intent!, yes = createBattle(c, mk([scoutGu]), foe, rng(5), true).view().enemy.intent!;
  ok(no.hit === null && no.next === null && yes.hit! > 0 && yes.next !== null, "có Cổ trinh sát mới thấy sát thương và lượt sau nữa");
}
{ // tổ đội và tự né đòn không dùng luật này
  const pb = createPartyBattle([{ c, p: mk([]) }], foe, rng(3), true);
  ok(pb.view(0).enemy.intent === null && pb.view(0).brace === null, "tổ đội không có ý định");
  ok(createBattle(c, mk([]), foe, rng(3), true, undefined, true).view().enemy.intent === null, "tự né đòn không có ý định");
}
{ // thú rất nhanh: đòn nặng nào cũng đã hiện trong một lượt của ta
  let bad = 0, n = 0;
  for (let k = 1; k < 80; k++) { const s = createBattle(c, mk([]), { ...foe, speed: 60, atk: 4 }, rng(k * 7919), true); let had = false, at = 0; for (let i = 0; i < 40; i++) { for (const h of foeHits(s, at)) if (/đòn nặng/.test(h.skill)) { n++; if (!had) bad++; had = false; } at = s.view().events.length; if (s.done()) break; had = s.view().enemy.intent!.kind === "nang"; s.act({ type: "fist" }); } }
  ok(n > 5 && bad === 0, `đòn nặng luôn được báo trước (${n} đòn, ${bad} đòn không báo)`);
}
ok(INTENT_HIT.nang > INTENT_HIT.thuong && INTENT_HIT.thu < INTENT_HIT.thuong, "thứ tự nặng nhẹ");
if (fail) process.exit(1); console.log("intent: qua hết");
