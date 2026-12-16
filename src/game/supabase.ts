/**
 * Kết nối Supabase nhẹ (dùng PostgREST fetch sẵn có, không cần cài thêm thư viện).
 * Cấu hình bằng biến môi trường `VITE_SUPABASE_URL` và `VITE_SUPABASE_ANON_KEY`.
 * Khi chưa cấu hình: mọi tính năng tự lui về chế độ cục bộ, không gây lỗi.
 */
const env = (import.meta as { env?: Record<string, string | undefined> }).env ?? {};
const rawUrl = (env.VITE_SUPABASE_URL ?? "").trim().replace(/\/+$/, "");
const URL = rawUrl && !/^https?:\/\//i.test(rawUrl)
  ? (rawUrl.includes(".") ? `https://${rawUrl}` : `https://${rawUrl}.supabase.co`)
  : rawUrl;
const KEY = (env.VITE_SUPABASE_ANON_KEY ?? "").trim();

export const SUPABASE_ENABLED = Boolean(URL && KEY);

function headers(extra?: Record<string, string>): Record<string, string> {
  return {
    apikey: KEY,
    Authorization: `Bearer ${KEY}`,
    "Content-Type": "application/json",
    ...extra,
  };
}

/** Truy vấn SELECT từ một bảng Supabase */
export async function sbSelect<T>(table: string, query: string): Promise<T[] | null> {
  if (!SUPABASE_ENABLED) return null;
  try {
    const res = await fetch(`${URL}/rest/v1/${table}?${query}`, {
      headers: headers(),
      cache: "no-store",
    });
    if (!res.ok) return null;
    const data = await res.json();
    return Array.isArray(data) ? (data as T[]) : null;
  } catch {
    return null;
  }
}

/** Ghi 1 bản ghi INSERT vào bảng Supabase */
export async function sbInsert(table: string, row: Record<string, unknown>): Promise<boolean> {
  if (!SUPABASE_ENABLED) return false;
  try {
    const res = await fetch(`${URL}/rest/v1/${table}`, {
      method: "POST",
      headers: headers({ Prefer: "return=minimal" }),
      body: JSON.stringify(row),
    });
    return res.ok;
  } catch {
    return false;
  }
}
