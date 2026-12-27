-- ID người chơi (Tên#ID). Chạy một lần trong Supabase Dashboard -> SQL Editor, sau docs/supabase-admin.sql.
-- ID là số 6 chữ số do máy chủ cấp ngẫu nhiên, mỗi tài khoản một số, không đổi. Xoá tài khoản thì số đó bỏ luôn, không cấp lại cho ai.

begin;

create table public.players (
  pid        int primary key check (pid between 100000 and 999999),
  user_id    uuid unique references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);
alter table public.players enable row level security;
revoke all on public.players from anon, authenticated; -- chỉ đọc qua my_pid() và admin_players()

create function private.give_pid(who uuid) returns int
language plpgsql security definer set search_path = '' as $$
declare p int;
begin
  for i in 1..100 loop
    select pid into p from public.players where user_id = who;
    if p is not null then return p; end if;
    -- trùng số, hoặc hai máy cùng xin một lúc: không ghi gì, quay lại đọc / bốc số khác
    insert into public.players (pid, user_id) values (100000 + floor(random() * 900000)::int, who) on conflict do nothing;
  end loop;
  raise exception 'het_so';
end $$;
revoke all on function private.give_pid(uuid) from public, anon, authenticated;

create function public.my_pid() returns int
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'chua_dang_nhap' using errcode = '42501'; end if;
  return private.give_pid(auth.uid());
end $$;
revoke all on function public.my_pid() from public, anon;
grant execute on function public.my_pid() to authenticated;

-- người đã có tài khoản: cấp luôn
do $$ begin perform private.give_pid(id) from auth.users; end $$;

-- danh sách của admin thêm cột ID, tìm được theo "123456" hoặc "Tên#123456"
drop function public.admin_players(text, int);
create function public.admin_players(q text default '', skip int default 0)
returns table (id uuid, login text, provider text, joined timestamptz, seen timestamptz, saved timestamptz,
               name text, rank numeric, stage numeric, stones numeric, is_admin boolean, pid int, total bigint)
language plpgsql stable security definer set search_path = '' as $$
declare k text := lower(trim(coalesce(q, '')));
begin
  perform private.need_admin();
  return query
    select u.id, private.login_of(u), coalesce(u.raw_app_meta_data ->> 'provider', ''), u.created_at, u.last_sign_in_at, s.updated_at,
           private.peek(s.data, '{character,name}'), private.peek_num(s.data, '{progress,rank}'), private.peek_num(s.data, '{progress,stage}'),
           private.peek_num(s.data, '{progress,nguyenThach}'), a.user_id is not null, p.pid, count(*) over ()
    from auth.users u
    left join public.saves s on s.user_id = u.id
    left join public.admins a on a.user_id = u.id
    left join public.players p on p.user_id = u.id
    where k = '' or strpos(lower(private.login_of(u)), k) > 0 or strpos(lower(coalesce(private.peek(s.data, '{character,name}'), '')), k) > 0
       or p.pid::text = substring(k from '(?:^|#)([0-9]{6})$')
    order by s.updated_at desc nulls last, u.created_at desc
    limit 50 offset greatest(skip, 0);
end $$;
revoke all on function public.admin_players(text, int) from public, anon;
grant execute on function public.admin_players(text, int) to authenticated;

commit;
