import type { Progress } from "../../game/types";
import { updateProgress } from "../../game/gameStore";
import { ENEMIES } from "../../combat/battle";
import { GU_GAME } from "../../data/guGame";
import { PATHS } from "../../data/paths";
import { SPECIES_LABEL, beastTrait } from "../../data/beastTraits";
import { RANK_NAMES } from "../../data/gu";
import { BYPASS_BASE, PET_FOOD, PET_FOOD_NAME, feedPet, maxTamLuc, petActCost, petMaxHp, petName, releasePet, soulCap, soulUsed } from "../../game/noDao";
import { ItemLink } from "./ItemHelpModal";
import { usableCount } from "../../game/home";

/** Nô đạo: bầy thú đã nô dịch và Nô đạo Cổ chưa dùng */
export default function PetsCard({ p }: { p: Progress }) {
  const enslaveGu = p.gu.filter((g) => g.refined && GU_GAME[g.defId]?.enslave);
  if (!p.pets.length && !enslaveGu.length) return null;
  const food = usableCount(p, PET_FOOD);
  return (
    <div className="card">
      <div className="row-between">
        <h4>Bầy thú · Nô đạo</h4>
        <span className="small muted">Hồn lực {soulUsed(p, ENEMIES)}/{soulCap(p)}</span>
      </div>
      <div className="gu-stat"><span>Tâm lực</span><div className="bar thin"><div className="bar-fill" style={{ width: `${(p.tamLuc / maxTamLuc(p)) * 100}%`, background: "#8a4a5f" }} /></div><b>{Math.floor(p.tamLuc)}/{maxTamLuc(p)}</b></div>
      <p className="muted small">
        Một mình cũng như một đạo quân: thú nô dịch cùng chiến đấu, không tốn chân nguyên mà tốn <b>tâm lực</b> mỗi lần ra đòn. Cổ Sư Nô đạo sợ nhất bị chém đầu:
        kẻ địch lách qua được {BYPASS_BASE} con để đánh thẳng vào chủ (nhiều hơn nếu nó nhanh hơn chủ, thuộc Phong / Ảnh đạo hay cao chuyển hơn bầy thú;
        ít hơn nếu bầy có thú vương hoặc có thú nhanh hơn nó), bầy đông hơn thế mới che chắn được. Hồn đạo làm bầy thú mất kiểm soát.
        Mỗi con trói buộc một Nô đạo Cổ, thú tử trận thì Cổ chết theo.
        Thú cần ăn <ItemLink kind="item" id={PET_FOOD} short={food < 1}>{PET_FOOD_NAME()}</ItemLink> (còn {food}); đói lả thì bỏ đi. Hồn lực tăng theo chuyển.
      </p>
      {p.pets.map((pet) => {
        const t = beastTrait(pet.enemyId);
        const max = petMaxHp(pet, ENEMIES);
        const e = ENEMIES.find((x) => x.id === pet.enemyId);
        return (
          <div key={pet.uid} className="gu-row">
            <div className="gu-row-main">
              <div className="gu-title"><b>{petName(pet, ENEMIES)}</b>{pet.king && <span className="chip vital">Thú vương</span>}</div>
              <small className="muted">{e ? RANK_NAMES[e.rank] : ""} · {SPECIES_LABEL[t.species]}{t.path ? ` · ${PATHS[t.path].name}` : ""} · đòn {t.skill} · trói buộc {GU_GAME[pet.gu.defId].name} · {e ? petActCost(e.rank, pet.king) : 0} tâm lực / đòn</small>
              <div className="gu-stat"><span>Khí huyết</span><div className="bar thin"><div className="bar-fill" style={{ width: `${(pet.hp / max) * 100}%`, background: "#b8382a" }} /></div><b>{Math.floor(pet.hp)}</b></div>
              <div className="gu-stat"><span>No</span><div className="bar thin"><div className="bar-fill" style={{ width: `${pet.satiety}%`, background: "#3f7a4a" }} /></div><b>{Math.floor(pet.satiety)}</b></div>
            </div>
            <div className="pet-actions">
              <button className="btn btn-sm" disabled={food < 1 || pet.satiety >= 100} onClick={() => updateProgress((_c, pp) => feedPet(pp, pet.uid))}>Cho ăn</button>
              <button className="btn btn-sm" onClick={() => updateProgress((_c, pp) => releasePet(pp, pet.uid, ENEMIES))}>Thả</button>
            </div>
          </div>
        );
      })}
      {enslaveGu.length > 0 && (
        <p className="small">
          Nô đạo Cổ sẵn sàng: {enslaveGu.map((g, i) => (
            <span key={g.uid}>{i > 0 && ", "}<ItemLink kind="gu" id={g.defId} /> (thú {GU_GAME[g.defId].enslave!.species.map((s) => SPECIES_LABEL[s]).join("/")} đến chuyển {GU_GAME[g.defId].rank}{GU_GAME[g.defId].rank > 1 ? `, thú vương đến chuyển ${GU_GAME[g.defId].rank - 1}` : ""})</span>
          ))}. Gặp dã thú hợp loài khi thám hiểm thì chọn <b>Thu phục</b>.
        </p>
      )}
    </div>
  );
}
