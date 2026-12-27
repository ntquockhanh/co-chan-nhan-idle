/**
 * Gọi các hàm admin_* trên máy chủ (docs/supabase-admin.sql). Quyền kiểm ở máy chủ, trang này chỉ là giao diện.
 * Phiên admin tách khỏi phiên chơi game và mất khi đóng tab.
 */
import { createClient } from "@supabase/supabase-js";
import type { AdminGift } from "../game/adminGift";
import { SUPABASE_ENABLED, SUPABASE_KEY, SUPABASE_URL } from "../game/supabase";

export const db = SUPABASE_ENABLED
  ? createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { storage: sessionStorage, storageKey: "ccn-admin-auth", detectSessionInUrl: false } })
  : null;

export interface Player {
  id: string; login: string; provider: string; joined: string; seen: string | null; saved: string | null;
  name: string | null; rank: number | null; stage: number | null; stones: number | null; is_admin: boolean; pid: number | null; total: number;
}
export interface SentGift { id: number; gift: AdminGift; note: string; created_at: string; got: boolean }
export interface News { id: number; title: string; message: string; tone: "info" | "buy" | "warn"; active: boolean; created_at: string }
export interface LogRow { id: number; at: string; who: string; action: string; target: string; detail: { qua?: AdminGift; loi_nhan?: string } | null }

const WHY: Record<string, string> = {
  khong_phai_admin: "Tài khoản này không có quyền quản trị.",
  la_admin: "Không làm được với tài khoản quản trị.",
  khong_dung_mat_khau: "Người này đăng nhập bằng Google hoặc Discord, không có mật khẩu trong game.",
  mat_khau_sai_do_dai: "Mật khẩu phải từ 8 ký tự và không quá dài.",
  thong_bao_sai_do_dai: "Tiêu đề từ 1 đến 80 ký tự, nội dung từ 1 đến 500 ký tự.",
  khong_co: "Tài khoản này không còn nữa.",
};

export async function call<T>(fn: string, args?: Record<string, unknown>): Promise<T> {
  const { data, error } = await db!.rpc(fn, args);
  if (error) throw new Error(WHY[error.message] ?? (error.code === "PGRST202" ? "Máy chủ chưa có phần quản trị (chưa chạy docs/supabase-admin.sql)." : `Chưa làm được: ${error.message}`));
  return data as T;
}
