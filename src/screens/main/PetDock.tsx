/**
 * Bầy thú nô dịch đang đi theo: danh sách gọn ở góc trái màn hình (người chơi chốt 2026-12-20).
 * Chỉ để xem nhanh khí huyết, độ no; thao tác (cho ăn, thả) vẫn ở Nô đạo trong tab Cổ trùng.
 */
import type { Progress } from "../../game/types";
import { ENEMIES } from "../../combat/battle";
import { petMaxHp, petName } from "../../game/noDao";

export default function PetDock({ p }: { p: Progress }) {
  if (!p.pets?.length) return null;
  return (
    <aside className="pet-dock" aria-label="Thú nô dịch đang đi theo">
      {p.pets.map((pet) => {
        const max = petMaxHp(pet, ENEMIES);
        const hp = Math.max(0, Math.min(1, pet.hp / Math.max(1, max)));
        return (
          <div key={pet.uid} className={`pet-dock-row${pet.hp <= 1 ? " is-down" : ""}${pet.satiety < 25 ? " is-hungry" : ""}`}
            title={`${petName(pet, ENEMIES)} · khí huyết ${Math.floor(pet.hp)}/${max} · no ${Math.floor(pet.satiety)}`}>
            <b>{pet.king ? "♛ " : ""}{petName(pet, ENEMIES)}</b>
            <i className="pet-dock-bar"><i style={{ width: `${hp * 100}%` }} /></i>
            <i className="pet-dock-bar is-food"><i style={{ width: `${Math.max(0, Math.min(100, pet.satiety))}%` }} /></i>
          </div>
        );
      })}
    </aside>
  );
}
