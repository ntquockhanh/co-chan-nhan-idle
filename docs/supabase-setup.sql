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

-- 2. Bảng Sổ khách Nhã Gian (lưu chung mọi người chơi đã bấm vào 6 mỹ nữ)
create table if not exists public.inn_logs (
  id bigint generated always as identity primary key,
  who text not null check (char_length(who) <= 40),
  tag text not null check (char_length(tag) <= 60),
  rank int not null default 1,
  beauty text not null check (char_length(beauty) <= 40),
  action text not null check (action in ('xem', 'ven-man', 'nha-gian', 'nap-vip')),
  created_at timestamptz not null default now()
);

alter table public.inn_logs enable row level security;

create policy "Anyone can read inn logs"
  on public.inn_logs for select
  using (true);

create policy "Anyone can insert inn logs"
  on public.inn_logs for insert
  with check (true);

-- Cấp quyền truy cập bảng cho role anon (bắt buộc trên các bản Supabase mới)
grant usage on schema public to anon, authenticated;
grant select on public.announcements to anon, authenticated;
grant select, insert on public.inn_logs to anon, authenticated;
grant usage, select on all sequences in schema public to anon, authenticated;

-- 3. Ví dụ gửi 1 thông báo chung tới TẤT CẢ người đang chơi (chạy khi cần phát thông báo):
-- insert into public.announcements (title, message, tone)
-- values ('Thông báo từ Sơn Trại', 'Khách điếm vừa đón 6 vị mỹ nữ mới — nghe đồn chạm tới lần thứ 3 sẽ có bí mật Nhã Gian!', 'info');
