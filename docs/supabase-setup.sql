-- Chạy toàn bộ file này trong Supabase Dashboard -> SQL Editor (1 lần duy nhất)

-- 1. Bảng thông báo chung toàn máy chủ
create table if not exists public.announcements (
  id bigint generated always as identity primary key,
  title text not null,
  message text not null,
  tone text not null default 'info' check (tone in ('info', 'buy', 'warn')),
  active boolean not null default true,
  created_at timestamptz not null default now()
);

alter table public.announcements enable row level security;

create policy "Anyone can read active announcements"
  on public.announcements for select
  using (active = true);

-- Cấp quyền truy cập bảng cho role anon (bắt buộc trên các bản Supabase mới)
grant usage on schema public to anon, authenticated;
grant select on public.announcements to anon, authenticated;

-- 2. Ví dụ gửi 1 thông báo chung tới TẤT CẢ người đang chơi (chạy khi cần phát thông báo):
-- insert into public.announcements (title, message, tone)
-- values ('Thông báo từ Sơn Trại', 'Khách điếm vừa đón 6 vị mỹ nữ mới — nghe đồn chạm tới lần thứ 3 sẽ có bí mật Nhã Gian!', 'info');
