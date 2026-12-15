/** Trang thử InkRig (rig-test.html): mọi động tác của một góc nhìn, khung lớn, có lưới khớp */
import { createRoot } from "react-dom/client";
import "../styles.css";
import InkRig, { type RigPose, type RigView } from "../art/inkRig";

const q = new URLSearchParams(location.search);
const view = (q.get("view") ?? "side") as RigView;
const poses = (q.get("pose") ?? "idle,walk,atk,cast,hit,dodge,win,down").split(",") as RigPose[];
const h = Number(q.get("h") ?? 360);
createRoot(document.getElementById("rig-test")!).render(
  <div style={{ display: "flex", flexWrap: "wrap", gap: 8, padding: 8 }}>
    {poses.map((p) => (
      <figure key={p} style={{ margin: 0, height: h, aspectRatio: "120/160", border: "1px solid #ccb", position: "relative" }}>
        <InkRig view={view} pose={p} />
        <figcaption style={{ position: "absolute", top: 2, left: 4, font: "12px sans-serif" }}>{p}</figcaption>
      </figure>
    ))}
  </div>,
);
