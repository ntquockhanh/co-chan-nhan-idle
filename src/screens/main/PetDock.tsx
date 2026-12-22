/**
 * Bầy thú nô dịch đang đi theo: huy hiệu tròn ở góc trái màn hình (người chơi chốt 2026-12-22, trước là danh sách chữ).
 * Vành đỏ quanh huy hiệu là khí huyết. Chạm để xem tên, khí huyết, độ no; thao tác (cho ăn, thả) vẫn ở Nô đạo trong tab Cổ trùng.
 */
import { useState, type CSSProperties } from "react";
import type { Progress } from "../../game/types";
import { ENEMIES } from "../../combat/battle";
import { BEAST_ART } from "../../data/beastArt";
import { petMaxHp, petName } from "../../game/noDao";

export default function PetDock({ p }: { p: Progress }) {
  const [open, setOpen] = useState<string | null>(null);
  if (!p.pets?.length) return null;
  const picked = p.pets.find((x) => x.uid === open);
  return (
    <aside className="pet-dock" aria-label="Thú nô dịch đang đi theo">
      <div className="pet-dock-list">
        {p.pets.map((pet) => {
          const name = petName(pet, ENEMIES), art = BEAST_ART[pet.enemyId]?.src;
          const hungry = pet.satiety < 25;
          const hp = Math.max(0, Math.min(100, (pet.hp / Math.max(1, petMaxHp(pet, ENEMIES))) * 100));
          return (
            <button key={pet.uid} type="button" className={`pet-badge${pet.hp <= 1 ? " is-down" : ""}`} style={{ "--hp": `${hp}%` } as CSSProperties}
              aria-expanded={open === pet.uid} aria-label={`${name}, khí huyết ${Math.round(hp)}%${hungry ? ", đang đói" : ""}`} title={name}
              onClick={() => setOpen(open === pet.uid ? null : pet.uid)}>
              <span className="pet-badge-ico">{art ? <img src={art} alt="" draggable={false} /> : name[0]}</span>
              {pet.king && <i className="pet-badge-king" aria-hidden="true">♛</i>}
              {hungry && <i className="pet-badge-hungry" aria-hidden="true">đói</i>}
            </button>
          );
        })}
      </div>
      {picked && (
        <div className="pet-dock-card" role="status">
          <b>{petName(picked, ENEMIES)}</b>
          <small>Khí huyết {Math.floor(picked.hp)}/{petMaxHp(picked, ENEMIES)}</small>
          <small>Độ no {Math.floor(picked.satiety)}/100</small>
        </div>
      )}
    </aside>
  );
}
