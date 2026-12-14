/** Hàng chip trạng thái chung cho ba cột Tam Vương (mùa / đợt, đếm ngược mở–đóng, chi phí vào, tiến độ) — thay mấy câu dài */
import type { ReactNode } from "react";
import { KV_ROUNDS } from "../../data/khuyenVuong";
import type { kvClock } from "../../game/khuyenVuong";
import { Countdown, Stat } from "./Help";

interface PillarProgress { round: number; checkpoint: number; best: number }

export default function PillarStatus({ s, clock, stamina, perDay, owner, children }: {
  s: PillarProgress; clock: ReturnType<typeof kvClock>; stamina: number; perDay: number; owner?: string; children?: ReactNode;
}) {
  return (
    <>
      <div className="chip-row">
        <span className="stat-chip" title="Mùa 4 tuần, 4 đợt">Mùa {clock.season + 1} · đợt {clock.wave}/4</span>
        {clock.open
          ? <Countdown to={clock.closesAt} label="Đang mở — đóng sau" prefix="đóng sau" />
          : <Countdown to={clock.opensAt} label="Đang đóng — mở sau" prefix="mở sau" />}
        <Stat icon="stamina" label="Thể lực mỗi lần vào">−{stamina}</Stat>
        <Stat icon="enter" label="Lượt vào mỗi ngày">{perDay}/ngày</Stat>
      </div>
      <div className="chip-row">
        <Stat icon="flag" label="Vòng đã qua">{s.round}/{KV_ROUNDS}</Stat>
        {s.checkpoint > 0 && <Stat icon="flag" label="Mốc lưu">mốc {s.checkpoint}</Stat>}
        <Stat icon="peak" label="Cao nhất">{s.best}</Stat>
        {children}
        {owner && <Stat icon="reward" label="Chân truyền mùa này đã có chủ" tone="warn">{owner}</Stat>}
      </div>
    </>
  );
}
