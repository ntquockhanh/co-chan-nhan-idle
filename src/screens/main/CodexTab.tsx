import { useState } from "react";
import GuCodexTab from "./GuCodexTab";
import MaterialCodex from "./MaterialCodex";
import MoveCodex from "./MoveCodex";

/** Cẩm nang: Cổ phổ + Sát chiêu phổ + Vật liệu phổ */
export default function CodexTab() {
  const [book, setBook] = useState<"co" | "sat-chieu" | "vat-lieu">("co");
  return (
    <div className="codex-tab">
      <div className="segmented codex-switch">
        <button className={book === "co" ? "on" : ""} onClick={() => setBook("co")}>Cổ phổ</button>
        <button className={book === "sat-chieu" ? "on" : ""} onClick={() => setBook("sat-chieu")}>Sát chiêu phổ</button>
        <button className={book === "vat-lieu" ? "on" : ""} onClick={() => setBook("vat-lieu")}>Vật liệu phổ</button>
      </div>
      {book === "co" ? <GuCodexTab /> : book === "sat-chieu" ? <MoveCodex /> : <MaterialCodex />}
    </div>
  );
}
