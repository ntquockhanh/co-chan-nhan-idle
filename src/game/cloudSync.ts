/**
 * Đồng bộ ván chơi giữa máy này và máy chủ (docs/ke-hoach/DANG-NHAP-LUU-MAY-CHU.md). Không gọi mạng, không đụng React:
 * mạng đi qua `CloudPort`, máy đi qua `SyncIo` (nối thật ở game/cloud.ts, giả lập trong tests/cloud.test.ts).
 * Nguyên tắc: không bao giờ tự bỏ một ván đang chơi; lệch nhau thì hỏi người chơi.
 */

/** Lúc rời trang game có thể lưu thêm một lần sau khi gửi: lệch trong khoảng này coi như chưa chơi thêm (tự đặt) */
export const SAME_MS = 15_000;

/** Tóm tắt một ván để so và để hiện cho người chơi chọn */
export interface Brief { savedAt: number; epoch: number; name: string; rank: number; stage: number; stones: number }
/** Dòng trên máy chủ; `brief` null = nhân vật đã bị xoá */
export interface Head { rev: number; brief: Brief | null }
/** Dấu đồng bộ trên máy. `pending`: lastSaved của bản đã gửi mà chưa nhận trả lời. `deleted`: đã xoá nhân vật ở máy này, chờ báo máy chủ */
export interface Mark { user: string; rev: number; savedAt: number; pending: number | null; deleted?: boolean }

export type AskWhy = "khac-may" | "khac-tai-khoan" | "da-xoa";
export interface Ask { why: AskWhy; local: Brief; cloud: Brief | null }
export type Step = { do: "khong" | "tai" | "gui" } | { do: "hoi"; why: AskWhy };

export function briefOf(raw: string | null): Brief | null {
  if (!raw) return null;
  try {
    const d = JSON.parse(raw);
    if (!d?.character || !d.progress) return null;
    return { savedAt: d.lastSaved ?? 0, epoch: d.epoch ?? 0, name: d.character.name, rank: d.progress.rank, stage: d.progress.stage, stones: d.progress.nguyenThach };
  } catch { return null; }
}

export function decideSync(a: { user: string; epoch: number; local: Brief | null; mark: Mark | null; head: Head | null }): Step {
  const { local, head } = a;
  const mine = a.mark?.user === a.user ? a.mark : null;
  // ván của đợt chơi cũ trên máy chủ coi như không có
  const cloud = head?.brief && head.brief.epoch >= a.epoch ? head.brief : null;
  if (!local) {
    if (mine?.deleted && head?.rev === mine.rev) return { do: "gui" };
    return { do: cloud ? "tai" : "khong" };
  }
  if (a.mark && !mine) return { do: "hoi", why: "khac-tai-khoan" };
  if (!mine) return cloud && cloud.savedAt !== local.savedAt ? { do: "hoi", why: "khac-may" } : { do: "gui" };
  if (!head || head.rev === mine.rev) return { do: "gui" };
  if (cloud && mine.pending === cloud.savedAt) return { do: "gui" }; // chính bản mình gửi, chỉ mất câu trả lời
  if (!cloud) return head.brief || mine.deleted ? { do: "gui" } : { do: "hoi", why: "da-xoa" };
  return local.savedAt - mine.savedAt <= SAME_MS ? { do: "tai" } : { do: "hoi", why: "khac-may" };
}

export interface CloudPort {
  head(): Promise<Head | null>;
  read(): Promise<{ rev: number; raw: string | null } | null>;
  /** Ghi đè bản có đúng `rev` (0 = chưa có dòng nào). Trả rev mới; null = máy khác đã ghi trước */
  write(rev: number, raw: string | null): Promise<number | null>;
}
export interface SyncIo {
  user: string;
  epoch: number;
  raw(): string | null;
  /** Thay ván trên máy (null = bỏ ván). false = bản tải về không dùng được, ván cũ còn nguyên */
  load(raw: string | null): boolean;
  backup(raw: string): void;
  mark(): Mark | null;
  setMark(m: Mark): void;
  ask(a: Ask | null): void;
}

export function makeSync(port: CloudPort, io: SyncIo) {
  const usable = (raw: string | null | undefined) => { const b = briefOf(raw ?? null); return b && b.epoch >= io.epoch ? raw! : null; };

  async function takeCloud(keepOld: boolean) {
    const got = await port.read();
    const raw = usable(got?.raw), old = io.raw();
    if (keepOld && old) io.backup(old);
    if (!io.load(raw)) throw new Error("Ván tải từ máy chủ bị hỏng, đã giữ ván trên máy.");
    io.setMark({ user: io.user, rev: got?.rev ?? 0, savedAt: briefOf(raw)?.savedAt ?? 0, pending: null });
  }

  /** So hai bên rồi tải, gửi hoặc hỏi. `send` false: hai bên đang khớp thì thôi, không gửi */
  async function sync(send = true): Promise<void> {
    const head = await port.head();
    const local = briefOf(io.raw()), mark = io.mark();
    const step = decideSync({ user: io.user, epoch: io.epoch, local, mark, head });
    if (step.do === "hoi") {
      io.ask({ why: step.why, local: local!, cloud: head?.brief && head.brief.epoch >= io.epoch ? head.brief : null });
      return;
    }
    io.ask(null);
    if (step.do === "tai") return takeCloud(false);
    const mine = mark?.user === io.user ? mark : null, rev = head?.rev ?? 0;
    if (step.do === "khong") { io.setMark({ user: io.user, rev, savedAt: 0, pending: null }); return; }
    const arrived = mine?.pending != null && mine.pending === head?.brief?.savedAt;
    io.setMark({ user: io.user, rev, savedAt: arrived ? mine!.pending! : mine?.savedAt ?? 0, pending: null, deleted: mine?.deleted });
    if (send || !mine || mine.rev !== rev || mine.deleted) await push();
  }

  /** Gửi ván đang có (hoặc báo đã xoá nhân vật) */
  async function push(): Promise<void> {
    const m = io.mark();
    if (!m || m.user !== io.user || m.pending != null) return sync();
    const raw = io.raw();
    if (!raw && (!m.deleted || m.rev === 0)) return;
    const at = briefOf(raw)?.savedAt ?? 0;
    io.setMark({ ...m, pending: at });
    const rev = await port.write(m.rev, raw);
    if (rev == null) return sync();
    // người chơi có thể vừa xoá nhân vật trong lúc chờ trả lời: giữ dấu xoá cho lần gửi sau
    io.setMark({ user: io.user, rev, savedAt: at, pending: null, deleted: !!raw && io.mark()?.deleted && !io.raw() });
  }

  /** Người chơi đã chọn: giữ ván trên máy hay lấy theo máy chủ. Ván bị bỏ được cất một bản */
  async function choose(which: "may" | "may-chu"): Promise<void> {
    if (which === "may-chu") await takeCloud(true);
    else {
      const got = await port.read(), raw = usable(got?.raw);
      if (raw) io.backup(raw);
      io.setMark({ user: io.user, rev: got?.rev ?? 0, savedAt: 0, pending: null });
    }
    io.ask(null);
    if (which === "may") await push();
  }

  return { sync, push, choose };
}
