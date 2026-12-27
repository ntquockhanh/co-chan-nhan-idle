-- Bảng lưu ván chơi theo tài khoản. Chạy một lần trong Supabase Dashboard -> SQL Editor, sau docs/supabase-setup.sql.
-- Giải thích và bảng kiểm tra RLS: docs/ke-hoach/DANG-NHAP-LUU-MAY-CHU.md, mục 4.

begin;

create table public.saves (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  data       json,                      -- cả SaveData; null = đã xoá nhân vật
  rev        bigint not null default 1, -- tăng 1 mỗi lần ghi, dùng để phát hiện máy khác đã ghi
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint saves_size  check (data is null or octet_length(data::text) <= 262144),
  constraint saves_shape check (data is null or coalesce(
    json_typeof(data -> 'character') = 'object' and json_typeof(data -> 'progress') = 'object', false))
);

-- rev và giờ do máy chủ đặt; bản game cũ không được ghi đè save của đợt chơi mới
create function public.saves_stamp() returns trigger
language plpgsql set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    new.rev := 1;
    new.created_at := now();
  else
    if new.data is not null
       and coalesce((new.data ->> 'epoch')::int, 0) < coalesce((old.data ->> 'epoch')::int, 0) then
      raise exception 'epoch_cu';
    end if;
    new.rev := old.rev + 1;
  end if;
  new.updated_at := now();
  return new;
end $$;

create trigger saves_stamp before insert or update on public.saves
  for each row execute function public.saves_stamp();

alter table public.saves enable row level security;

create policy "Doc save cua minh" on public.saves for select to authenticated
  using ((select auth.uid()) = user_id);
create policy "Tao save cua minh" on public.saves for insert to authenticated
  with check ((select auth.uid()) = user_id);
create policy "Sua save cua minh" on public.saves for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- Quyền theo cột: người chơi không tự sửa được rev, giờ, user_id. Không ai có quyền xoá dòng.
revoke all on public.saves from anon, authenticated;
grant select on public.saves to authenticated;
grant insert (user_id, data), update (data) on public.saves to authenticated;

commit;
