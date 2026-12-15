import { useState } from "react";
import type { Progress } from "../../game/types";
import { PATHS, type PathId } from "../../data/paths";
import { COUNTERS, MORTAL_REALM_CAP, NORMAL_REALM_CAP, PATH_TRAITS, STATUS_LABEL, XP_TO_QUASI_MASTER, pathTrait } from "../../data/pathTraits";
import { GU_GAME } from "../../data/guGame";
import { linkMult, mainPath, realmName, realmOf, xpOf } from "../../game/paths";

/** Lưu phái của nhân vật: lưu phái chính, đặc tính, khắc chế, cảnh giới lưu phái, bí pháp trộn */
export default function PathsCard({ p }: { p: Progress }) {
  const [open, setOpen] = useState(false);
  const main = mainPath(p);
  const owned = [...new Set(p.gu.filter((g) => g.refined).map((g) => GU_GAME[g.defId]?.path).filter((x): x is PathId => !!x))];
  const studied = [...new Set([...Object.keys(p.paths.realm), ...Object.keys(p.paths.xp ?? {})])].filter((k) => realmOf(p, k as PathId) > 0 || xpOf(p, k as PathId) > 0) as PathId[];
  const counteredBy = (x: PathId) => (Object.keys(COUNTERS) as PathId[]).filter((k) => COUNTERS[k]!.includes(x));
  const line = (x: PathId) => {
    const t = pathTrait(x);
    return (
      <li key={x}>
        <b style={{ color: PATHS[x].color }}>{PATHS[x].name}</b> · {realmName(realmOf(p, x))}
        {t && <> — <span className="ok-text">Mạnh:</span> {t.strengths}. <span className="danger-tag">Yếu:</span> {t.weaknesses}.
          {t.onHit && ` Hiệu ứng: ${STATUS_LABEL[t.onHit.status]} (${Math.round(t.onHit.chance * 100)}%).`}
          {t.utility && ` ${t.utility}.`}
          {COUNTERS[x]?.length ? ` Khắc: ${COUNTERS[x]!.map((y) => PATHS[y].name).join(", ")}.` : ""}
          {counteredBy(x).length ? ` Bị khắc bởi: ${counteredBy(x).map((y) => PATHS[y].name).join(", ")}.` : ""}</>}
      </li>
    );
  };
  return (
    <div className="card">
      <div className="row-between">
        <h4>Lưu phái</h4>
        <span className="small muted">Bí pháp trộn: {p.paths.mix > 1 ? `${p.paths.mix} lưu phái` : "chưa lĩnh ngộ"}</span>
      </div>
      <p className="small">Lưu phái chính: <b>{main ? PATHS[main].name : "chưa có"}</b> — quyết định khắc chế khi bị đánh.</p>
      <p className="small muted">
        Đạo ngân các lưu phái bài xích nhau nên kiêm tu rất khó: sát chiêu chỉ được dùng Cổ của một lưu phái (đồng nguyên như Nguyệt + Quang tính là một),
        trừ khi lĩnh ngộ bí pháp trộn 2 / 3 / 4 lưu phái từ bí cảnh và nhiệm vụ khó.
      </p>
      <h4 className="help-sub">Cảnh giới lưu phái</h4>
      {studied.length === 0 && <p className="small muted">Mọi lưu phái đều ở mức Bình thường.</p>}
      {studied.map((x) => {
        const lv = realmOf(p, x);
        const capped = lv >= NORMAL_REALM_CAP;
        return (
          <div key={x} className="path-stat">
            <div className="row-between">
              <span style={{ color: PATHS[x].color }}>{PATHS[x].name}</span>
              <b>{realmName(lv)}{!capped ? ` · ${Math.floor(xpOf(p, x))}/${XP_TO_QUASI_MASTER}` : ""}{linkMult(p, x) > 1 ? ` ×${linkMult(p, x).toFixed(1)}` : ""}</b>
            </div>
            <div className="bar thin"><div className="bar-fill" style={{ width: `${capped ? 100 : (xpOf(p, x) / XP_TO_QUASI_MASTER) * 100}%`, background: PATHS[x].color }} /></div>
          </div>
        );
      })}
      <p className="small muted">
        Lĩnh ngộ đến từ dùng, nuôi, luyện hóa, hợp luyện Cổ và thi triển sát chiêu của lưu phái đó; suy diễn ra sát chiêu được nhiều nhất.
        Lưu phái không phải lưu phái chính lĩnh ngộ chậm một nửa; lưu phái liên quan có cảnh giới cao hơn thì nhanh hơn.
        Đường này chỉ tới {realmName(NORMAL_REALM_CAP)}; cao hơn (tới {realmName(MORTAL_REALM_CAP)} ở phàm cấp) phải có chân truyền hoặc mộng cảnh.
      </p>
      <ul className="small path-list">{owned.map(line)}</ul>
      <button className="btn btn-sm" onClick={() => setOpen(!open)}>{open ? "Ẩn" : "Xem"} đặc tính mọi lưu phái</button>
      {open && <ul className="small path-list">{(Object.keys(PATH_TRAITS) as PathId[]).filter((x) => !owned.includes(x)).map(line)}</ul>}
    </div>
  );
}
