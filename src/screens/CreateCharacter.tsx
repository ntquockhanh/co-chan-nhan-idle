import { useState } from "react";
import type { Gender } from "../game/types";
import type { Draft } from "../App";
import { faceArt } from "../data/charArt";
import { START_REGION } from "../data/regions";
import StepScreen, { StepDots } from "./StepScreen";
import squareArt from "../assets/art/nen-tao-nhan-vat.jpg";

const NAME_MIN = 2;
export const NAME_MAX = 16;
// Chữ cái (kể cả tiếng Việt có dấu) và khoảng trắng
const NAME_RE = /^[\p{L}][\p{L}\s]*$/u;

export const tidyName = (raw: string) => raw.trim().replace(/\s+/g, " ");

export function validateName(raw: string): string | null {
  const name = tidyName(raw);
  if (name.length < NAME_MIN) return `Tên cần ít nhất ${NAME_MIN} ký tự.`;
  if (name.length > NAME_MAX) return `Tên tối đa ${NAME_MAX} ký tự.`;
  if (!NAME_RE.test(name)) return "Tên chỉ gồm chữ cái và khoảng trắng.";
  return null;
}

interface Props {
  initial: Draft;
  onBack: () => void;
  onNext: (name: string, gender: Gender) => void;
}

export default function CreateCharacter({ initial, onBack, onNext }: Props) {
  const [name, setName] = useState(initial.name);
  const [gender, setGender] = useState<Gender>(initial.gender);
  const [touched, setTouched] = useState(false);
  const error = validateName(name);

  const submit = () => {
    setTouched(true);
    if (!error) onNext(tidyName(name), gender);
  };

  return (
    // TN-01: quảng trường trước lầu gia tộc ngày khai khiếu (ch. 4)
    <StepScreen className="step-create" bg={squareArt} bgPos="50% 50%">
      <header className="screen-head">
        <button className="btn-link" onClick={onBack}>‹ Quay lại</button>
        <h2>Tạo nhân vật</h2>
        <StepDots at={1} />
      </header>
      <div className="step-body">

      <div className="card">
        <label className="field-label">Giới tính</label>
        <div className="gender-row">
          {(["nam", "nu"] as Gender[]).map((g) => (
            <button
              key={g}
              className={`gender-btn ${gender === g ? "active" : ""}`}
              onClick={() => setGender(g)}
            >
              <img className="gender-face" src={faceArt({ regionId: START_REGION, gender: g })} alt="" draggable={false} />
              {g === "nam" ? "Nam" : "Nữ"}
            </button>
          ))}
        </div>

        <label className="field-label" htmlFor="name">Danh tính</label>
        <input
          id="name"
          className={`input ${touched && error ? "invalid" : ""}`}
          value={name}
          maxLength={NAME_MAX + 4}
          placeholder="Nhập tên nhân vật…"
          onChange={(e) => setName(e.target.value)}
          onBlur={() => setTouched(true)}
          onKeyDown={(e) => e.key === "Enter" && submit()}
          autoComplete="off"
        />
        <div className="field-foot">
          <span className="error">{touched && error ? error : ""}</span>
          <span className="counter">{name.trim().length}/{NAME_MAX}</span>
        </div>
      </div>

      <div className="card soft">
        <p>Mười lăm tuổi, đến ngày khai khiếu. Ngươi sẽ bước vào biển hoa nguyệt lan — đi được bao xa, tư chất bấy nhiêu.</p>
      </div>

      <button className="btn btn-primary btn-block" onClick={submit}>Chọn nơi xuất phát</button>
      </div>
    </StepScreen>
  );
}
