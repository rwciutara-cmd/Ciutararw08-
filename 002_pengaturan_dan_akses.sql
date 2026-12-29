-- WARGA RW 08: pengaturan konten website dan akses bidang
-- Jalankan setelah 001_tahap1.sql.
alter table posts drop constraint if exists posts_section_check;
alter table posts add constraint posts_section_check
  check (section in ('umum','rt','phbn','phbi','dkm','pemuda','kebersihan','pembangunan','bansos','keuangan','dokumentasi','pelanggaran'));

create or replace function can_manage(s text, t int) returns boolean
language sql stable security definer set search_path = public as $$
  select is_rw()
    or (s = 'rt' and manages_rt(t))
    or (s in ('dkm','phbi') and has_role('admin_dkm'))
    or (s = 'pemuda' and has_role('admin_pemuda'))
    or (s = 'keuangan' and has_role('admin_keuangan'))
    or (s in ('dokumentasi','pelanggaran') and has_role('admin_dokumentasi'))
$$;

create table if not exists page_contents (
  slug text primary key check (slug in ('beranda_sambutan','profil','tentang','tata_tertib','privasi','footer')),
  title text not null check (length(title) between 1 and 150),
  body text not null default '' check (length(body) <= 12000),
  updated_at timestamptz not null default now(),
  updated_by uuid references profiles(id) on delete set null
);
alter table page_contents drop constraint if exists page_contents_slug_check;
alter table page_contents add constraint page_contents_slug_check
  check (slug in ('beranda_sambutan','profil','tentang','tata_tertib','privasi','catatan_khusus','footer'));
alter table page_contents enable row level security;
revoke all on page_contents from anon, authenticated;
grant select on page_contents to anon, authenticated;
grant insert, update, delete on page_contents to authenticated;
drop policy if exists page_contents_public_read on page_contents;
drop policy if exists page_contents_admin_insert on page_contents;
drop policy if exists page_contents_admin_update on page_contents;
drop policy if exists page_contents_admin_delete on page_contents;
create policy page_contents_public_read on page_contents for select to anon, authenticated using (true);
create policy page_contents_admin_insert on page_contents for insert to authenticated with check (is_rw() and (updated_by is null or updated_by = auth.uid()));
create policy page_contents_admin_update on page_contents for update to authenticated using (is_rw()) with check (is_rw() and (updated_by is null or updated_by = auth.uid()));
create policy page_contents_admin_delete on page_contents for delete to authenticated using (has_role('super_owner'));
grant execute on function can_manage(text,int) to anon, authenticated;
