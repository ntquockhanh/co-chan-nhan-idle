import { useEffect } from "react";
import type { Character, Progress } from "../../game/types";
import { updateProgress } from "../../game/gameStore";
import { playerTag, worldStore } from "../../game/worldStore";
import type { Pillar } from "../../game/khuyenVuong";
import { GU_GAME } from "../../data/guGame";
import { claimTrue, settleTrueClaim, trueClaimOf } from "../../game/tamVuongTrue";

/** Qua vòng 100: báo kho chung, người đầu tiên của mùa nhận chân truyền (thử lại mỗi lần mở thẻ nếu chưa chốt được) */
export function useTrueClaim(c: Character, p: Progress, pillar: Pillar, season: number, onMsg: (m: string) => void) {
  const claim = trueClaimOf(p, pillar);
  useEffect(() => {
    if (claim !== "cho") return;
    let off = false;
    void worldStore()
      .then((st) => claimTrue(st, season, pillar, playerTag(c.name), c.name))
      .then((won) => {
        if (off) return;
        let reward: string | null = null;
        updateProgress((_c, pp) => { const r = settleTrueClaim(pp, pillar, won); reward = r.reward; return r.progress; });
        const rw = reward as string | null;
        onMsg(won ? `Người đầu tiên mùa này qua vòng 100 — nhận chân truyền: ${rw && GU_GAME[rw] ? GU_GAME[rw].name : rw}!` : "Qua vòng 100, nhưng chân truyền mùa này đã có người lấy trước.");
      })
      .catch(() => {});
    return () => { off = true; };
  }, [claim, season, pillar, c.name, onMsg]);
}

export const trueClaimText = (p: Progress, pillar: Pillar) => {
  const cl = trueClaimOf(p, pillar);
  return cl === "nhan" ? "Đã nhận chân truyền mùa này." : cl === "truot" ? "Chân truyền mùa này đã về tay người khác." : cl === "cho" ? "Đang chốt chân truyền…" : "";
};
