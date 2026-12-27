/**
 * Tên đăng nhập và mật khẩu (người chơi chốt 2026-12-27).
 * Supabase chỉ nhận email + mật khẩu nên tên được ghép thành một địa chỉ nội bộ; game không gửi thư tới đó.
 */
export const LOGIN_MIN = 3, LOGIN_MAX = 20; // tự đặt
/** Mật khẩu từ 8 ký tự (người chơi chốt); trên máy chủ cũng phải đặt cùng mức */
export const PASS_MIN = 8;
const PASS_MAX = 72; // bcrypt chỉ dùng 72 byte đầu
const HOST = "co-chan-nhan-game.pages.dev";

/** Không phân biệt hoa thường: "Phuong" và "phuong" là một tài khoản */
export const loginOf = (raw: string) => raw.trim().toLowerCase();
export const emailOf = (raw: string) => `${loginOf(raw)}@${HOST}`;

export function loginError(raw: string): string | null {
  const n = loginOf(raw);
  if (n.length < LOGIN_MIN || n.length > LOGIN_MAX) return `Tên đăng nhập dài ${LOGIN_MIN}–${LOGIN_MAX} ký tự.`;
  if (!/^[a-z0-9_]+$/.test(n)) return "Tên đăng nhập chỉ gồm chữ không dấu, số và dấu gạch dưới.";
  return null;
}

export function passError(pass: string): string | null {
  if ([...pass].length < PASS_MIN) return `Mật khẩu cần ít nhất ${PASS_MIN} ký tự.`;
  if (new TextEncoder().encode(pass).length > PASS_MAX) return "Mật khẩu quá dài.";
  return null;
}
