/**
 * Thông báo luyện hóa Cổ trùng thành công & hình ảnh lĩnh ngộ sức mạnh mới.
 * Tự bật từ MainScreen khi bất kỳ Cổ nào chuyển từ chưa luyện hóa → đã luyện hóa.
 */
import tuLuyenArtUrl from "../../assets/art/tu-luyen.jpg";
import { PATHS } from "../../data/paths";
import { RANK_NAMES } from "../../data/gu";
import { ESSENCE_COLORS } from "../../data/realms";
import { guArtSrcs } from "../../data/art";
import type { GuGameDef } from "../../data/guGame";
import { fx, toDataUri } from "../../art/ink";
import CodexArt from "./CodexArt";

const ROLE_LABEL: Record<GuGameDef["role"], string> = {
  combat: "Chiến đấu",
  passive: "Bị động",
  cultivate: "Tu luyện",
  heal: "Trị liệu",
  enslave: "Nô đạo",
};

function powerLines(def: GuGameDef): string[] {
  const out: string[] = [];
  if (def.combat) {
    out.push(`Chiêu thức ${def.combat.skill} — ${def.combat.trait}`);
  }
  if (def.passive) {
    const ps: string[] = [];
    if (def.passive.hp) ps.push(`Khí huyết +${Math.round(def.passive.hp * 100)}%`);
    if (def.passive.atk) ps.push(`Công +${Math.round(def.passive.atk * 100)}%`);
    if (def.passive.def) ps.push(`Thủ +${Math.round(def.passive.def * 100)}%`);
    if (def.passive.speed) ps.push(`Tốc độ +${Math.round(def.passive.speed * 100)}%`);
    if (def.passive.moonBoost) ps.push(`Uy lực nguyệt nhận +${Math.round(def.passive.moonBoost * 100)}%`);
    if (ps.length) out.push(`Bị động: ${ps.join(" · ")}`);
  }
  if (def.guard) {
    out.push(`Phòng ngự: đỡ ${def.guard.block} sát thương mỗi đòn`);
  }
  if (def.cultivate) {
    out.push(`Ôn dưỡng khiếu bích +${Math.round(def.cultivate.nurture * 100)}%`);
  }
  if (def.heal) {
    const hs: string[] = [];
    if (def.heal.regen) hs.push(`Hồi khí huyết +${Math.round(def.heal.regen * 100)}%`);
    if (def.heal.leafPerHour) hs.push(`Mọc ${def.heal.leafPerHour} lá sinh cơ/giờ`);
    if (hs.length) out.push(hs.join(" · "));
  }
  if (def.enslave) {
    out.push(`Nô đạo: có thể nô dịch dã thú`);
  }
  return out;
}

export default function GuRefinedModal({
  def,
  left,
  onClose,
}: {
  def: GuGameDef;
  left: number;
  onClose: () => void;
}) {
  const path = def.path ? PATHS[def.path] : null;
  const color = path?.color ?? ESSENCE_COLORS[def.rank - 1] ?? "#3f8f6a";
  const powers = powerLines(def);

  return (
    <div className="modal-backdrop gu-awaken-backdrop" onClick={onClose}>
      <div
        className="modal gu-awaken-modal"
        role="dialog"
        aria-modal="true"
        aria-label={`Luyện hóa thành công ${def.name}`}
        onClick={(e) => e.stopPropagation()}
        style={{ ["--awaken-color" as string]: color }}
      >
        <div className="gu-awaken-eyebrow">Luyện hóa thành công · Lĩnh ngộ sức mạnh mới</div>

        {/* Hình ảnh lĩnh ngộ: nền thủy mặc Cổ sư ngồi thiền + vòng hào quang đạo ngân + hình Cổ trùng + ấn 成 */}
        <div className="gu-awaken-stage">
          <img className="gu-awaken-bg" src={tuLuyenArtUrl} alt="" draggable={false} />
          <svg className="gu-awaken-rays" viewBox="0 0 200 200" aria-hidden="true">
            <defs>
              <radialGradient id="awaken-glow">
                <stop offset="0%" stopColor={color} stopOpacity=".42" />
                <stop offset="55%" stopColor={color} stopOpacity=".12" />
                <stop offset="100%" stopColor={color} stopOpacity="0" />
              </radialGradient>
            </defs>
            <circle cx="100" cy="100" r="88" fill="url(#awaken-glow)" />
            <g className="gu-awaken-spin">
              {Array.from({ length: 12 }, (_, i) => (
                <line
                  key={i}
                  x1="100"
                  y1="14"
                  x2="100"
                  y2="34"
                  stroke={color}
                  strokeWidth={i % 2 === 0 ? "1.6" : "0.9"}
                  strokeLinecap="round"
                  opacity={i % 2 === 0 ? ".55" : ".3"}
                  transform={`rotate(${i * 30} 100 100)`}
                />
              ))}
              <circle
                cx="100"
                cy="100"
                r="64"
                fill="none"
                stroke={color}
                strokeWidth="1.4"
                strokeDasharray="18 8 4 8"
                opacity=".5"
              />
            </g>
            <circle cx="100" cy="100" r="52" fill="none" stroke="rgba(43,36,24,.28)" strokeWidth="1" />
          </svg>

          <div className="gu-awaken-medallion">
            <CodexArt src={guArtSrcs(def.id)} alt={def.name} glyph={def.name.split(" ")[0]} color={color} />
          </div>
          <img className="gu-awaken-seal" src={toDataUri(fx.seal("成"))} alt="" />
        </div>

        <h3 className="gu-awaken-title">{def.name}</h3>
        <div className="gu-awaken-tags">
          <span className="chip">{RANK_NAMES[def.rank]}</span>
          {path && (
            <span className="chip" style={{ borderColor: path.color, color: path.color }}>
              {path.name}
            </span>
          )}
          <span className="chip">{ROLE_LABEL[def.role]}</span>
        </div>

        <div className="gu-awaken-powers">
          <div className="gu-awaken-powers-head">Lĩnh ngộ thu được</div>
          {powers.map((line, i) => (
            <p key={i} className="gu-awaken-power-line">✦ {line}</p>
          ))}
          <p className="small muted" style={{ margin: powers.length ? "6px 0 0" : 0 }}>{def.desc}</p>
        </div>

        <div className="row-gap" style={{ justifyContent: "center", marginTop: 12 }}>
          <button type="button" className="btn btn-primary" onClick={onClose}>
            {left > 0 ? `Thu vào không khiếu (còn ${left})` : "Thu vào không khiếu"}
          </button>
        </div>
      </div>
    </div>
  );
}
