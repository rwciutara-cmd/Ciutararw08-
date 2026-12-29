-- WARGA RW 08 - tahap 1: akun, hak akses, konten, audit log
create type role_name as enum ('super_owner','admin_rw','admin_rt','admin_dkm','admin_pemuda','admin_keuangan','admin_dokumentasi');
create type account_status as enum ('pending','approved','rejected','disabled');

create table profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text, full_name text not null default '', phone text,
  rt int check (rt between 19 and 22),
  status account_status not null default 'pending',
  created_at timestamptz not null default now(),
  reviewed_by uuid, reviewed_at timestamptz
);
create table user_roles (
  user_id uuid not null references profiles(id) on delete cascade,
  role role_name not null,
  rt int check (rt between 19 and 22),
  primary key (user_id, role),
  check ((role = 'admin_rt') = (rt is not null))
);
create table posts (
  id uuid primary key default gen_random_uuid(),
  section text not null check (section in ('umum','rt','phbn','phbi','dkm','pemuda','kebersihan','pembangunan','bansos')),
  kind text not null check (kind in ('pengumuman','agenda')),
  rt int check (rt between 19 and 22),
  title text not null check (length(title) between 3 and 150),
  body text not null default '' check (length(body) <= 5000),
  event_at timestamptz, location text,
  is_public boolean not null default false,
  author uuid references profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  check ((section = 'rt') = (rt is not null)),
  check (kind <> 'agenda' or event_at is not null)
);
create table audit_logs (
  id bigint generated always as identity primary key,
  actor uuid, action text not null, target text, record_id text,
  detail jsonb, created_at timestamptz not null default now()
);

-- Fungsi pemeriksa hak akses. Akun yang tidak 'approved' kehilangan semua hak.
create function is_member() returns boolean language sql stable security definer set search_path = public as
$$ select exists(select 1 from profiles where id = auth.uid() and status = 'approved') $$;
create function my_rt() returns int language sql stable security definer set search_path = public as
$$ select rt from profiles where id = auth.uid() and status = 'approved' $$;
create function has_role(r role_name) returns boolean language sql stable security definer set search_path = public as
$$ select is_member() and exists(select 1 from user_roles where user_id = auth.uid() and role = r) $$;
create function is_rw() returns boolean language sql stable security definer set search_path = public as
$$ select has_role('super_owner') or has_role('admin_rw') $$;
create function manages_rt(t int) returns boolean language sql stable security definer set search_path = public as
$$ select is_member() and exists(select 1 from user_roles where user_id = auth.uid() and role = 'admin_rt' and rt = t) $$;
create function can_manage(s text, t int) returns boolean language sql stable security definer set search_path = public as
$$ select is_rw()
  or (s = 'rt' and manages_rt(t))
  or (s in ('dkm','phbi') and has_role('admin_dkm'))
  or (s = 'pemuda' and has_role('admin_pemuda')) $$;

alter table profiles enable row level security;
alter table user_roles enable row level security;
alter table posts enable row level security;
alter table audit_logs enable row level security;

revoke all on profiles, user_roles, posts, audit_logs from anon, authenticated;
grant select on profiles, user_roles, audit_logs to authenticated;
grant select on posts to anon, authenticated;
grant insert, update, delete on posts to authenticated;

create policy p_profiles on profiles for select to authenticated
  using (id = auth.uid() or is_rw() or manages_rt(rt));
create policy p_roles on user_roles for select to authenticated
  using (user_id = auth.uid() or has_role('super_owner'));
create policy p_audit on audit_logs for select to authenticated using (has_role('super_owner'));
create policy p_posts_read on posts for select to anon, authenticated using (
  is_public or (is_member() and (rt is null or rt = my_rt())) or can_manage(section, rt));
create policy p_posts_ins on posts for insert to authenticated with check (can_manage(section, rt) and author = auth.uid());
create policy p_posts_upd on posts for update to authenticated using (can_manage(section, rt)) with check (can_manage(section, rt));
create policy p_posts_del on posts for delete to authenticated using (can_manage(section, rt));

-- Profil otomatis saat login Google pertama
create function handle_new_user() returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into profiles(id, email, full_name) values (new.id, new.email, coalesce(new.raw_user_meta_data->>'full_name',''));
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function handle_new_user();

-- Semua perubahan akun lewat fungsi, bukan update langsung
create function update_my_profile(p_name text, p_phone text, p_rt int) returns void language plpgsql security definer set search_path = public as $$
declare me profiles;
begin
  select * into me from profiles where id = auth.uid();
  if not found or me.status = 'disabled' then raise exception 'Akun tidak dapat diubah'; end if;
  if length(trim(p_name)) < 3 or p_rt is null then raise exception 'Nama dan RT wajib diisi'; end if;
  if me.status = 'approved' and me.rt is distinct from p_rt then raise exception 'Perubahan RT harus melalui admin RW'; end if;
  update profiles set full_name = trim(p_name), phone = p_phone, rt = p_rt,
    status = case when status = 'rejected' then 'pending'::account_status else status end
    where id = auth.uid();
end $$;

create function set_account_status(p_user uuid, p_status account_status) returns void language plpgsql security definer set search_path = public as $$
begin
  if not is_rw() then raise exception 'Tidak berwenang'; end if;
  if p_user = auth.uid() then raise exception 'Tidak dapat mengubah status akun sendiri'; end if;
  if exists(select 1 from user_roles where user_id = p_user and role = 'super_owner') then raise exception 'Akun Super Owner dilindungi'; end if;
  if not has_role('super_owner') and exists(select 1 from user_roles where user_id = p_user) then raise exception 'Akun admin hanya dapat diubah Super Owner'; end if;
  if p_status = 'approved' and exists(select 1 from profiles where id = p_user and rt is null) then raise exception 'Profil belum lengkap'; end if;
  update profiles set status = p_status, reviewed_by = auth.uid(), reviewed_at = now() where id = p_user;
end $$;

create function set_role(p_user uuid, p_role role_name, p_rt int, p_grant boolean) returns void language plpgsql security definer set search_path = public as $$
begin
  if not has_role('super_owner') then raise exception 'Hanya Super Owner'; end if;
  if p_role = 'super_owner' then raise exception 'Super Owner hanya diatur lewat SQL Editor'; end if;
  if p_grant then
    if not exists(select 1 from profiles where id = p_user and status = 'approved') then raise exception 'Akun belum disetujui'; end if;
    insert into user_roles values (p_user, p_role, p_rt) on conflict (user_id, role) do update set rt = excluded.rt;
  else
    delete from user_roles where user_id = p_user and role = p_role;
  end if;
end $$;

create function delete_my_account() returns void language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'Belum login'; end if;
  if exists(select 1 from user_roles where user_id = auth.uid() and role = 'super_owner') then raise exception 'Super Owner tidak dapat menghapus akunnya dari website'; end if;
  insert into audit_logs(actor, action, target, record_id) values (auth.uid(), 'HAPUS_AKUN', 'profiles', auth.uid()::text);
  delete from auth.users where id = auth.uid();
end $$;

-- Audit log: hanya mencatat nama kolom yang berubah (bukan isi data pribadi)
create function audit() returns trigger language plpgsql security definer set search_path = public as $$
declare o jsonb := case when tg_op <> 'INSERT' then to_jsonb(old) else '{}' end;
        n jsonb := case when tg_op <> 'DELETE' then to_jsonb(new) else '{}' end;
        r jsonb := case when tg_op = 'DELETE' then o else n end;
begin
  insert into audit_logs(actor, action, target, record_id, detail) values (
    auth.uid(), tg_op, tg_table_name, coalesce(r->>'id', r->>'user_id'),
    jsonb_strip_nulls(jsonb_build_object(
      'kolom', (select jsonb_agg(k) from jsonb_object_keys(n) k where tg_op = 'UPDATE' and n->k is distinct from o->k),
      'status', r->'status', 'role', r->'role', 'rt', r->'rt')));
  return null;
end $$;
create trigger a_profiles after insert or update or delete on profiles for each row execute function audit();
create trigger a_roles after insert or update or delete on user_roles for each row execute function audit();
create trigger a_posts after insert or update or delete on posts for each row execute function audit();

create function audit_locked() returns trigger language plpgsql as $$ begin raise exception 'Audit log tidak dapat diubah atau dihapus'; end $$;
create trigger audit_no_change before update or delete or truncate on audit_logs for each statement execute function audit_locked();

create function log_auth_event(p_event text) returns void language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null or p_event not in ('LOGIN','LOGOUT') then raise exception 'Tidak valid'; end if;
  insert into audit_logs(actor, action) values (auth.uid(), p_event);
end $$;

create function public_stats() returns json language sql stable security definer set search_path = public as
$$ select json_build_object(
  'warga', (select count(*) from profiles where status='approved'),
  'pengumuman', (select count(*) from posts where is_public and kind='pengumuman'),
  'agenda', (select count(*) from posts where is_public and kind='agenda')) $$;

create function owner_stats(p_bucket text) returns json language plpgsql stable security definer set search_path = public as $$
begin
  if not has_role('super_owner') then raise exception 'Hanya Super Owner'; end if;
  if p_bucket not in ('day','week','month') then raise exception 'Tidak valid'; end if;
  return json_build_object(
    'pengguna', (select count(*) from profiles),
    'warga', (select count(*) from profiles where status='approved'),
    'menunggu', (select count(*) from profiles where status='pending'),
    'admin', (select count(distinct user_id) from user_roles),
    'aktif_30_hari', (select count(distinct actor) from audit_logs where action='LOGIN' and created_at > now() - interval '30 days'),
    'konten', (select count(*) from posts),
    'ukuran_db', pg_size_pretty(pg_database_size(current_database())),
    'grafik', (select coalesce(json_agg(x order by x.periode), '[]') from (
      select to_char(date_trunc(p_bucket, created_at at time zone 'Asia/Jakarta'),'YYYY-MM-DD') periode, count(*) jumlah
      from audit_logs group by 1 order by 1 desc limit 12) x));
end $$;

revoke execute on all functions in schema public from public, anon;
grant execute on function is_member(), my_rt(), has_role(role_name), is_rw(), manages_rt(int), can_manage(text,int), public_stats() to anon, authenticated;
grant execute on function update_my_profile(text,text,int), set_account_status(uuid,account_status), set_role(uuid,role_name,int,boolean),
  delete_my_account(), log_auth_event(text), owner_stats(text) to authenticated;
