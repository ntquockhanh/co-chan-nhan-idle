import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type { Character, Progress } from "../../game/types";
import { confirmSpend, updateProgress } from "../../game/gameStore";
import { RENTS, rentActive, rentRoom } from "../../game/home";
import { maxStaminaOf, staminaRegenOf } from "../../game/vitality";
import { INN_ACTION_LABEL, recordInnClick, watchInnLogs, type InnClickEntry } from "../../game/innLog";
import { UiIcon } from "../../art/uiIcons";
import { HelpTip } from "./Help";
import innBeautyAudio from "../../assets/audio/meduko-healed.mp3";
import myNu1 from "../../assets/art/inn/my-nu-1.png";
import myNu2 from "../../assets/art/inn/my-nu-2.png";
import myNu3 from "../../assets/art/inn/my-nu-3.png";
import myNu4 from "../../assets/art/inn/my-nu-4.png";
import myNu5 from "../../assets/art/inn/my-nu-5.png";
import myNu6 from "../../assets/art/inn/my-nu-6.png";

const INN = "khach-diem";

const INN_BEAUTIES = [
  { id: "hong-lang", name: "Hồng Lăng", title: "Phiến vũ hồng sa", src: myNu1, line: "“Công tử đi đường xa vất vả, mời vào nhã gian dùng chén trà nóng nghỉ chân.”", tease: "“Công tử đừng vội… để thiếp khép rèm hồng sa lại đã…”" },
  { id: "thanh-loan", name: "Thanh Loan", title: "Ngọc bích châm trà", src: myNu2, line: "“Hương trà thanh đạm giúp tĩnh tâm hồi sức, thiếp xin châm một chén.”", tease: "“Đèn nến hơi sáng quá… công tử chạm thêm lần nữa để thiếp hạ mành nhé…”" },
  { id: "tu-yen", name: "Tử Yên", title: "Bích tiêu tử vụ", src: myNu3, line: "“Đêm sơn trại tĩnh lặng, để thiếp thổi một khúc tiêu dịu bớt mỏi mệt.”", tease: "“Khúc tiêu sắp dứt rồi… công tử thực sự muốn xem tiếp sao?”" },
  { id: "ho-diep", name: "Hồ Điệp", title: "Kim lộ ấm tửu", src: myNu4, line: "“Rượu ấm vừa hâm xong, mời khách quan nhấp một ngụm xua sương gió.”", tease: "“Uống thêm chén nữa là thiếp không giữ kẽ đâu đấy… bấm tiếp thử xem…”" },
  { id: "bach-nguyet", name: "Bạch Nguyệt", title: "Tố sa nghê thường", src: myNu5, line: "“Phòng trên lầu đã đốt trầm hương, nghỉ một khắc là tinh thần sung mãn.”", tease: "“Màn sương đã buông xuống… công tử chắc chắn muốn vén màn chứ?”" },
  { id: "mac-huong", name: "Mặc Hương", title: "Hàn mai mặc ảnh", src: myNu6, line: "“Ngoài kia thú triều sương lạnh, trong khách điếm chỉ có ấm áp và yên bình.”", tease: "“Ánh mắt công tử thật không an phận… thêm một bước nữa là khóa cửa nhã gian đấy…”" },
] as const;

const TROLL_ROASTS = (name: string) => [
  "Trong túi có mấy viên nguyên thạch lẻ mà đòi mở Nhã Gian VIP 9 à đạo hữu?",
  `Tâm ma nặng quá rồi! Hệ thống đã ghi nhận hành vi bấm liên tục vào ${name} để báo cáo cả sơn trại.`,
  "Đừng cố bấm nút nạp nữa, ra ngoài săn dã lang thanh tâm dưỡng tính đi!",
  "Bị troll rồi bạn ơi! Chuyển khoản thật cũng không có cảnh nào phía sau đâu haha!",
];

const pad2 = (n: number) => String(n).padStart(2, "0");
function fmtTime(at: number) {
  const d = new Date(at);
  return `${pad2(d.getHours())}:${pad2(d.getMinutes())} ${pad2(d.getDate())}/${pad2(d.getMonth() + 1)}`;
}

/** Khách điếm: thuê phòng để thể lực hồi nhanh hơn (không cất đồ) */
export default function InnCard({ c, p }: { c: Character; p: Progress }) {
  const [pick, setPick] = useState(0);
  const [taps, setTaps] = useState(0); // 0: bình thường · 1: đang khép rèm (dụ) · 2: bật popup troll
  const [trollOpen, setTrollOpen] = useState(false);
  const [roastIdx, setRoastIdx] = useState(-1);
  const [logsOpen, setLogsOpen] = useState(false);
  const [logs, setLogs] = useState<InnClickEntry[]>([]);
  const [sharedLog, setSharedLog] = useState(false);
  const secretTap = useRef<{ n: number; at: number }>({ n: 0, at: 0 });
  const audioRef = useRef<HTMLAudioElement | null>(null);
  useEffect(() => () => { audioRef.current?.pause(); }, []);
  useEffect(() => watchInnLogs((entries, isShared) => { setLogs(entries); setSharedLog(isShared); }), []);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.shiftKey && e.key.toLowerCase() === "l") {
        e.preventDefault();
        setLogsOpen((o) => !o);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const tapTitle = () => {
    const now = Date.now();
    const n = now - secretTap.current.at < 1500 ? secretTap.current.n + 1 : 1;
    secretTap.current = { n, at: now };
    if (n >= 5) {
      secretTap.current = { n: 0, at: 0 };
      setLogsOpen((o) => !o);
    }
  };

  const playBeautyVoice = () => {
    const a = audioRef.current ?? (audioRef.current = new Audio(innBeautyAudio));
    a.currentTime = 0;
    void a.play().catch(() => {});
  };

  const handleBeautyClick = (i: number) => {
    const b = INN_BEAUTIES[i];
    if (i !== pick) {
      setPick(i);
      setTaps(1);
      setRoastIdx(-1);
      void recordInnClick(c, p, b.name, "xem");
      return;
    }
    if (taps < 2) {
      setTaps(2);
      void recordInnClick(c, p, b.name, "ven-man");
      return;
    }
    // Lần bấm thứ 3: phát audio, ghi sổ & bật popup đòi nạp tiền troll
    playBeautyVoice();
    setRoastIdx(-1);
    setTrollOpen(true);
    void recordInnClick(c, p, b.name, "nha-gian");
  };

  const closeTroll = () => {
    setTrollOpen(false);
    setTaps(0);
    setRoastIdx(-1);
  };

  const r = RENTS[INN];
  const rent = rentActive(p);
  const left = rent ? Math.max(1, Math.round((rent.until - Date.now()) / 60000)) : 0;
  const max = maxStaminaOf(p);
  const active = INN_BEAUTIES[pick] ?? INN_BEAUTIES[0];
  const roasts = TROLL_ROASTS(active.name);

  return (
    <div className="card inn-card">
      <div className="row-between">
        <h4 className="inn-secret-title" onClick={tapTitle}>Khách điếm <HelpTip id="khach-diem" /></h4>
        <span className="stat-chip"><UiIcon name="stamina" /> {Math.floor(p.stamina)}/{max} · +{(staminaRegenOf(p) * 60).toFixed(0)}/phút</span>
      </div>
      <div className="home-top-bar" style={{ marginTop: 8 }}>
        <div className="chip-row" style={{ margin: 0 }}>
          <span className="stat-chip"><UiIcon name="stamina" /> ×{r.staminaMult}</span>
          <span className="stat-chip"><UiIcon name="clock" /> {r.hours} giờ</span>
          {rent && <span className="stat-chip"><UiIcon name="clock" /> còn {left} phút</span>}
        </div>
        <button className="btn btn-primary btn-sm" disabled={p.nguyenThach < r.price} onClick={() => confirmSpend(r.price, `${rent ? "Thuê thêm" : "Thuê phòng"} ${r.hours} giờ`, () => updateProgress((_c, pp) => rentRoom(pp, INN)))}>
          {rent ? "Thuê thêm" : "Thuê phòng"} · ◆ {r.price}
        </button>
      </div>

      {/* Sáu mỹ nữ che mặt áo yếm tiếp khách trong Khách điếm */}
      <div className="inn-beauties-wrap">
        <div className="inn-beauties-grid" role="tablist" aria-label="Mỹ nữ khách điếm">
          {INN_BEAUTIES.map((b, i) => {
            const isTeasing = pick === i && taps === 2;
            return (
              <button
                key={b.id}
                type="button"
                role="tab"
                aria-selected={pick === i}
                className={`inn-beauty-card${pick === i ? " on" : ""}${isTeasing ? " is-tease" : ""}`}
                onClick={() => handleBeautyClick(i)}
              >
                <div className="inn-beauty-pic">
                  <img src={b.src} alt={b.name} draggable={false} />
                  {isTeasing && <span className="inn-tease-veil">Vén màn…</span>}
                </div>
                <div className="inn-beauty-meta">
                  <b>{b.name}</b>
                  <small>{isTeasing ? "Bấm lần nữa…" : b.title}</small>
                </div>
              </button>
            );
          })}
        </div>
        <p className={`inn-beauty-quote${taps === 2 ? " is-tease" : ""}`}>
          <b>{active.name}:</b> <span>{taps === 2 ? active.tease : active.line}</span>
        </p>
      </div>

      {logsOpen && createPortal(
        <div className="modal-backdrop inn-troll-backdrop" onClick={() => setLogsOpen(false)}>
          <div className="modal inn-log-modal" role="dialog" aria-modal="true" aria-label="Sổ khách Nhã Gian" onClick={(e) => e.stopPropagation()}>
            <div className="row-between">
              <h3 style={{ margin: 0 }}>Sổ khách Nhã Gian ({logs.length})</h3>
              <button type="button" className="icon-btn" aria-label="Đóng" onClick={() => setLogsOpen(false)}>✕</button>
            </div>
            <div className="inn-log-meta small muted">
              {sharedLog ? "Đồng bộ toàn máy chủ" : "Lưu cục bộ trên trình duyệt này"} · Tối đa 120 lượt gần nhất
            </div>
            <div className="inn-log-box">
              {logs.length === 0 ? (
                <p className="small muted" style={{ margin: "6px 0 0" }}>Chưa có ai ghé thăm mỹ nữ nào.</p>
              ) : (
                <ul className="inn-log-list">
                  {logs.map((l, idx) => (
                    <li key={`${l.at}-${idx}`} className={l.action === "nha-gian" || l.action === "nap-vip" ? "is-caught" : undefined}>
                      <time>{fmtTime(l.at)}</time>
                      <span>
                        <b>{l.who}</b> <small className="muted">(Chuyển {l.rank})</small> {INN_ACTION_LABEL[l.action]} <b>{l.beauty}</b>
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>,
        document.body,
      )}

      {trollOpen && createPortal(
        <div className="modal-backdrop inn-troll-backdrop" onClick={closeTroll}>
          <div className="modal inn-troll-modal" role="dialog" aria-modal="true" aria-label="Khóa Nhã Gian VIP" onClick={(e) => e.stopPropagation()}>
            <div className="inn-troll-seal" aria-hidden="true">禁</div>
            <h3>Phát hiện tà niệm · Khóa Nhã Gian VIP</h3>
            <div className="inn-troll-preview">
              <img src={active.src} alt="" draggable={false} />
              <div className="inn-troll-lock">
                <UiIcon name="lock" />
                <b>Nội dung Cổ Tiên VIP 9</b>
                <small>Đang che sương mù bảo vệ tâm cảnh</small>
              </div>
            </div>
            <p className="inn-troll-desc">
              Đạo hữu bấm hơi vội rồi đấy! Để vén màn xem tiếp cảnh đặc biệt của <b>{active.name}</b>, vui lòng kích hoạt <b>Gói Nhã Gian Chí Tôn</b>:
            </p>
            <div className="inn-troll-price">
              <b>◆ 999.999.999 nguyên thạch</b>
              <small>Hoặc chuyển khoản nóng cho chủ game để nhận mật mã mở khóa</small>
            </div>
            {roastIdx >= 0 && (
              <p className="inn-troll-roast" role="status">
                {roasts[roastIdx % roasts.length]}
              </p>
            )}
            <div className="inn-troll-acts">
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => {
                  playBeautyVoice();
                  setRoastIdx((n) => n + 1);
                  void recordInnClick(c, p, active.name, "nap-vip");
                }}
              >
                {roastIdx < 0 ? "Nạp ngay · ◆ 999.999.999" : "Thử nạp lại lần nữa"}
              </button>
              <button type="button" className="btn btn-sm" onClick={closeTroll}>
                Tỉnh ngộ quay đầu
              </button>
            </div>
          </div>
        </div>,
        document.body,
      )}
    </div>
  );
}
