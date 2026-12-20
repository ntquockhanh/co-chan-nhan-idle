// Giảng đường: nghe giảng (hoạt động "nghe-giang"), vấn đáp bằng hình, đọc Cổ kinh. Hàm thuần nhận now; số liệu ở data/academyLecture.ts.
import { BOOK_COST, BOOK_PER_WEEK, BOOK_XP, LECTURE_MAIN_WEIGHT, LECTURE_S, LECTURE_XP, QUIZ_ALL_BONUS, QUIZ_N, QUIZ_XP } from "../data/academyLecture";
import { WEEK_MS } from "../data/clanVault";
import { GU_GAME, ITEMS } from "../data/guGame";
import { PATHS, type PathId } from "../data/paths";
import { gainPathXp, mainPath, pathXpGain } from "./paths";
import { seeded } from "./trade";
import type { LectureState, Progress } from "./types";

export const newLectureState = (): LectureState => ({ day: "", path: null, left: LECTURE_S, heard: false, answers: [], bookWeek: 0, books: 0 });
const dayKey = (now: number) => new Date(now).toDateString();
const weekKey = (now: number) => Math.floor(now / WEEK_MS);
const log = (p: Progress, m: string) => { p.log = [m, ...p.log].slice(0, 40); };

/** Cổ dùng ra đề: Cổ nguyên tác (bỏ Cổ chỉ có ở wiki Cổ Tiên Lộ), có lưu phái, tới chuyển người chơi biết được */
const quizGu = (rank: number) => Object.values(GU_GAME).filter((g) => g.path && g.rank <= Math.max(2, rank) && !g.desc.includes("Cổ Tiên Lộ"));

/** Lưu phái được giảng hôm nay: theo seed ngày, lưu phái chính nặng ký hơn; chỉ lưu phái đủ Cổ để ra đề */
export function lecturePath(p: Progress, now = Date.now()): PathId {
  const pool = quizGu(p.rank);
  const paths = (Object.keys(PATHS) as PathId[]).filter((id) => pool.filter((g) => g.path === id).length >= 2);
  const main = mainPath(p);
  const w = (id: PathId) => (id === main ? LECTURE_MAIN_WEIGHT : 1);
  const r = seeded(`giang:${dayKey(now)}:${main ?? "-"}`);
  let v = r() * paths.reduce((s, id) => s + w(id), 0);
  for (const id of paths) { v -= w(id); if (v <= 0) return id; }
  return paths[0];
}

/** Trạng thái buổi giảng hôm nay (qua ngày thì làm mới; Cổ kinh tính theo tuần) */
export function lectureToday(p: Progress, now = Date.now()): LectureState {
  const l = p.lecture ?? newLectureState();
  const d = dayKey(now);
  const fresh = l.day === d ? l : { ...l, day: d, path: lecturePath(p, now), left: LECTURE_S, heard: false, answers: [] };
  return fresh.bookWeek === weekKey(now) ? fresh : { ...fresh, bookWeek: weekKey(now), books: 0 };
}

/** Bắt đầu (hoặc nghe tiếp) buổi giảng: p phải đã chuyển sang hoạt động "nghe-giang" (gọi setActivity trước) */
export function startLecture(p: Progress, now = Date.now()): Progress {
  const l = lectureToday(p, now);
  if (l.heard || p.activity !== "nghe-giang") return p;
  return { ...p, lecture: l };
}

/** Đếm giờ nghe giảng (đột biến p — bản sao trong vòng tick); nghe đủ thì nhận lĩnh ngộ và tan buổi */
export function tickLecture(p: Progress, dt: number, now = Date.now()) {
  if (p.activity !== "nghe-giang") return;
  const l = lectureToday(p, now);
  if (l.heard) { p.activity = "nghi"; return; }
  const left = l.left - dt;
  if (left > 0) { p.lecture = { ...l, left }; return; }
  p.lecture = { ...l, left: 0, heard: true };
  p.activity = "nghi";
  const got = pathXpGain(p, l.path as PathId, LECTURE_XP); // số thực nhận (lưu phái phụ ½) — tính trước khi cộng
  gainPathXp(p, l.path as PathId, LECTURE_XP);
  log(p, `Nghe xong buổi giảng ${PATHS[l.path as PathId].name}: lĩnh ngộ +${got}. Còn vấn đáp.`);
}

// ── Vấn đáp ──
export interface QuizQuestion {
  kind: "path" | "food" | "rank";
  /** Cổ được hỏi (food / rank) */
  gu?: string;
  /** các lựa chọn: id Cổ (path), id vật phẩm (food), số chuyển (rank) */
  options: (string | number)[];
  answer: number;
}
const shuffle = <T,>(r: () => number, a: T[]) => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };

/** Đề vấn đáp hôm nay (cùng ngày, cùng lưu phái thì như nhau) */
export function quizFor(p: Progress, now = Date.now()): QuizQuestion[] {
  const l = lectureToday(p, now);
  const path = l.path as PathId;
  const pool = quizGu(p.rank);
  const mine = pool.filter((g) => g.path === path).sort((a, b) => a.id.localeCompare(b.id));
  const others = pool.filter((g) => g.path !== path).sort((a, b) => a.id.localeCompare(b.id));
  const r = seeded(`van-dap:${l.day}:${path}`);
  const pick = <T,>(arr: T[]) => arr[Math.floor(r() * arr.length)];
  const qs: QuizQuestion[] = [];
  // 1. Cổ nào thuộc lưu phái được giảng?
  const right = pick(mine).id;
  const opts1 = shuffle(r, [right, ...shuffle(r, others).slice(0, 3).map((g) => g.id)]);
  qs.push({ kind: "path", options: opts1, answer: opts1.indexOf(right) });
  // 2. Cổ này ăn gì?
  const g2 = pick(mine);
  const foods = [...new Set(pool.map((g) => g.food.item))].filter((f) => f !== g2.food.item && ITEMS[f]);
  const opts2 = shuffle(r, [g2.food.item, ...shuffle(r, foods).slice(0, 3)]);
  qs.push({ kind: "food", gu: g2.id, options: opts2, answer: opts2.indexOf(g2.food.item) });
  // 3. Cổ này mấy chuyển?
  const g3 = pick(mine);
  const opts3 = [1, 2, 3, 4];
  qs.push({ kind: "rank", gu: g3.id, options: opts3, answer: opts3.indexOf(g3.rank) });
  return qs.slice(0, QUIZ_N);
}

/** Trả lời câu thứ i (lần lượt, mỗi câu một lần); đúng thì cộng lĩnh ngộ lưu phái được giảng */
export function answerQuiz(p: Progress, i: number, choice: number, now = Date.now()): Progress {
  const l = lectureToday(p, now);
  const qs = quizFor(p, now);
  if (!l.heard || l.answers.length !== i || i >= qs.length) return p;
  const next: Progress = { ...p, lecture: { ...l, answers: [...l.answers, choice] } };
  const path = l.path as PathId;
  const ok = qs[i].answer === choice;
  const got = pathXpGain(next, path, QUIZ_XP), bonus = pathXpGain(next, path, QUIZ_ALL_BONUS);
  if (ok) gainPathXp(next, path, QUIZ_XP, false);
  const all = next.lecture.answers.length === qs.length && next.lecture.answers.every((a, k) => a === qs[k].answer);
  if (all) gainPathXp(next, path, QUIZ_ALL_BONUS, false);
  log(next, ok ? `Vấn đáp: đúng, lĩnh ngộ ${PATHS[path].name} +${got}${all ? ` (đúng hết, thêm +${bonus})` : ""}.` : "Vấn đáp: sai.");
  return next;
}

// ── Cổ kinh ──
export const booksLeft = (p: Progress, now = Date.now()) => Math.max(0, BOOK_PER_WEEK - lectureToday(p, now).books);
/** Đọc Cổ kinh một lưu phái tự chọn (trả cống hiến) */
export function readBook(p: Progress, path: PathId, now = Date.now()): Progress {
  const l = lectureToday(p, now);
  if (!PATHS[path] || p.clan.contrib < BOOK_COST || l.books >= BOOK_PER_WEEK) return p;
  const next: Progress = { ...p, clan: { ...p.clan, contrib: p.clan.contrib - BOOK_COST }, lecture: { ...l, books: l.books + 1 } };
  const got = pathXpGain(next, path, BOOK_XP);
  gainPathXp(next, path, BOOK_XP, false);
  log(next, `Đọc Cổ kinh ${PATHS[path].name} (−${BOOK_COST} cống hiến): lĩnh ngộ +${got}.`);
  return next;
}
