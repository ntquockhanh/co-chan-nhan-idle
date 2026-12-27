-- Trang admin (admin.html). Chạy một lần trong Supabase Dashboard -> SQL Editor, sau docs/supabase-saves.sql.
-- Quyền kiểm ở máy chủ: mọi hàm admin_* đều gọi private.need_admin() trước, trang web chỉ là giao diện.
-- Cấp quyền admin (chạy riêng, thay ten_admin bằng tên đăng nhập đã đăng ký trong game):
--   insert into public.admins (user_id) select id from auth.users where email = 'ten_admin@co-chan-nhan-game.pages.dev';
-- Thu quyền: delete from public.admins where user_id = '...';

begin;

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

create table public.admins (
  user_id  uuid primary key references auth.users (id) on delete cascade,
  added_at timestamptz not null default now()
);
-- Nhật ký: chỉ hàm admin_* ghi được, không ai sửa hay xoá qua trang
create table public.admin_log (
  id     bigint generated always as identity primary key,
  at     timestamptz not null default now(),
  admin  uuid not null,
  action text not null,
  target text not null default '',
  detail json
);
-- Thư quà: game của người chơi tự nhận (src/game/adminGift.ts), mỗi thư một lần
create table public.gifts (
  id         bigint generated always as identity primary key,
  user_id    uuid not null references auth.users (id) on delete cascade,
  gift       json not null check (json_typeof(gift) = 'object' and octet_length(gift::text) <= 4096),
  note       text not null default '' check (char_length(note) <= 200),
  created_at timestamptz not null default now()
);
create index gifts_user on public.gifts (user_id, id);

alter table public.admins enable row level security;
alter table public.admin_log enable row level security;
alter table public.gifts enable row level security;
revoke all on public.admins, public.admin_log, public.gifts from anon, authenticated;
create policy "Doc qua cua minh" on public.gifts for select to authenticated using ((select auth.uid()) = user_id);
grant select on public.gifts to authenticated;

create function private.need_admin() returns uuid
language plpgsql stable security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.admins where user_id = auth.uid()) then
    raise exception 'khong_phai_admin' using errcode = '42501';
  end if;
  return auth.uid();
end $$;

create function private.login_of(u auth.users) returns text
language sql immutable set search_path = '' as $$
  select case when u.email like '%@co-chan-nhan-game.pages.dev' then split_part(u.email, '@', 1) else coalesce(u.email, '') end
$$;

-- Ván do trình duyệt gửi lên nên có thể chứa dữ liệu lạ: đọc hỏng thì trả null, không làm hỏng cả danh sách
create function private.peek(d json, path text[]) returns text
language plpgsql immutable set search_path = '' as $$
begin return left(d #>> path, 200); exception when others then return null; end $$;
create function private.peek_num(d json, path text[]) returns numeric
language plpgsql immutable set search_path = '' as $$
begin return (d #>> path)::numeric; exception when others then return null; end $$;
create function private.got_gift(d json, gift bigint) returns boolean
language plpgsql immutable set search_path = '' as $$
begin return coalesce((d #> '{progress,giftsGot}')::jsonb @> to_jsonb(gift), false); exception when others then return false; end $$;

create function public.admin_me() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.admins where user_id = auth.uid())
$$;

create function public.admin_players(q text default '', skip int default 0)
returns table (id uuid, login text, provider text, joined timestamptz, seen timestamptz, saved timestamptz,
               name text, rank numeric, stage numeric, stones numeric, is_admin boolean, total bigint)
language plpgsql stable security definer set search_path = '' as $$
declare k text := lower(trim(coalesce(q, '')));
begin
  perform private.need_admin();
  return query
    select u.id, private.login_of(u), coalesce(u.raw_app_meta_data ->> 'provider', ''), u.created_at, u.last_sign_in_at, s.updated_at,
           private.peek(s.data, '{character,name}'), private.peek_num(s.data, '{progress,rank}'), private.peek_num(s.data, '{progress,stage}'),
           private.peek_num(s.data, '{progress,nguyenThach}'), a.user_id is not null, count(*) over ()
    from auth.users u
    left join public.saves s on s.user_id = u.id
    left join public.admins a on a.user_id = u.id
    where k = '' or strpos(lower(private.login_of(u)), k) > 0 or strpos(lower(coalesce(private.peek(s.data, '{character,name}'), '')), k) > 0
    order by s.updated_at desc nulls last, u.created_at desc
    limit 50 offset greatest(skip, 0);
end $$;

create function public.admin_gifts(target uuid)
returns table (id bigint, gift json, note text, created_at timestamptz, got boolean)
language plpgsql stable security definer set search_path = '' as $$
begin
  perform private.need_admin();
  return query
    select g.id, g.gift, g.note, g.created_at,
           private.got_gift(s.data, g.id)
    from public.gifts g left join public.saves s on s.user_id = g.user_id
    where g.user_id = target order by g.id desc limit 30;
end $$;

create function public.admin_send_gift(target uuid, gift json, note text default '') returns bigint
language plpgsql security definer set search_path = '' as $$
declare me uuid := private.need_admin(); new_id bigint;
begin
  insert into public.gifts (user_id, gift, note) values (target, admin_send_gift.gift, admin_send_gift.note) returning gifts.id into new_id;
  insert into public.admin_log (admin, action, target, detail)
    select me, 'thu-qua', private.login_of(u), json_build_object('thu', new_id, 'qua', admin_send_gift.gift, 'loi_nhan', admin_send_gift.note)
    from auth.users u where u.id = admin_send_gift.target;
  return new_id;
end $$;

create function public.admin_set_password(target uuid, pass text) returns void
language plpgsql security definer set search_path = '' as $$
declare me uuid := private.need_admin(); u auth.users;
begin
  select * into u from auth.users where id = target;
  if u.id is null or u.email not like '%@co-chan-nhan-game.pages.dev' then raise exception 'khong_dung_mat_khau'; end if;
  if char_length(pass) < 8 or octet_length(pass) > 72 then raise exception 'mat_khau_sai_do_dai'; end if;
  if target <> me and exists (select 1 from public.admins where user_id = target) then raise exception 'la_admin'; end if;
  update auth.users set encrypted_password = extensions.crypt(pass, extensions.gen_salt('bf', 10)), updated_at = now() where id = target;
  delete from auth.sessions where user_id = target; -- máy đang đăng nhập phải đăng nhập lại
  insert into public.admin_log (admin, action, target) values (me, 'dat-lai-mat-khau', private.login_of(u));
end $$;

create function public.admin_delete_user(target uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare me uuid := private.need_admin(); u auth.users;
begin
  if exists (select 1 from public.admins where user_id = target) then raise exception 'la_admin'; end if;
  select * into u from auth.users where id = target;
  if u.id is null then raise exception 'khong_co'; end if;
  insert into public.admin_log (admin, action, target, detail)
    values (me, 'xoa-tai-khoan', private.login_of(u), json_build_object('id', target));
  delete from auth.users where id = target; -- ván chơi và thư quà xoá theo
end $$;

create function public.admin_news() returns setof public.announcements
language plpgsql stable security definer set search_path = '' as $$
begin
  perform private.need_admin();
  return query select * from public.announcements order by id desc limit 30;
end $$;

create function public.admin_post_news(title text, message text, tone text default 'info') returns bigint
language plpgsql security definer set search_path = '' as $$
declare me uuid := private.need_admin(); new_id bigint;
begin
  if char_length(trim(title)) not between 1 and 80 or char_length(trim(message)) not between 1 and 500 then raise exception 'thong_bao_sai_do_dai'; end if;
  insert into public.announcements (title, message, tone)
    values (trim(admin_post_news.title), trim(admin_post_news.message), admin_post_news.tone) returning announcements.id into new_id;
  insert into public.admin_log (admin, action, target) values (me, 'dang-thong-bao', admin_post_news.title);
  return new_id;
end $$;

create function public.admin_toggle_news(news bigint, is_on boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare me uuid := private.need_admin(); t text;
begin
  update public.announcements set active = is_on where id = news returning announcements.title into t;
  insert into public.admin_log (admin, action, target) values (me, case when is_on then 'bat-thong-bao' else 'tat-thong-bao' end, coalesce(t, ''));
end $$;

create function public.admin_logs()
returns table (id bigint, at timestamptz, who text, action text, target text, detail json)
language plpgsql stable security definer set search_path = '' as $$
begin
  perform private.need_admin();
  return query
    select l.id, l.at, coalesce(private.login_of(u), ''), l.action, l.target, l.detail
    from public.admin_log l left join auth.users u on u.id = l.admin order by l.id desc limit 100;
end $$;

-- Chỉ người đã đăng nhập gọi được; không phải admin thì bị need_admin() chặn
do $$
declare f regprocedure;
begin
  for f in select p.oid::regprocedure from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname like 'admin\_%' loop
    execute format('revoke all on function %s from public, anon', f);
    execute format('grant execute on function %s to authenticated', f);
  end loop;
end $$;
revoke all on all functions in schema private from public, anon, authenticated;

commit;
