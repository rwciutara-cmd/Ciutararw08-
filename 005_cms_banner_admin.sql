-- WARGA RW 08: CMS untuk banner dan identitas beranda.
-- Jalankan setelah migration 004.

alter table site_settings
  add column if not exists banner_url text not null default '/og.jpg',
  add column if not exists home_title text not null default 'WARGA RW 08',
  add column if not exists home_tagline text not null default 'Satu Website untuk Seluruh Warga';

alter table site_settings drop constraint if exists site_settings_banner_url_check;
alter table site_settings add constraint site_settings_banner_url_check
  check (length(banner_url) between 1 and 2048);
alter table site_settings drop constraint if exists site_settings_home_title_check;
alter table site_settings add constraint site_settings_home_title_check
  check (length(trim(home_title)) between 1 and 80);
alter table site_settings drop constraint if exists site_settings_home_tagline_check;
alter table site_settings add constraint site_settings_home_tagline_check
  check (length(trim(home_tagline)) between 1 and 180);

-- Admin RW dan Super Owner boleh mengelola identitas publik website.
drop policy if exists site_settings_owner_update on site_settings;
create policy site_settings_owner_update on site_settings
  for update to authenticated using (is_rw())
  with check (is_rw());

-- Bucket publik khusus gambar website. Upload dan penghapusan hanya pengurus RW.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('site-media', 'site-media', true, 8388608, array['image/jpeg','image/png','image/webp'])
on conflict (id) do update set public = true, file_size_limit = 8388608,
  allowed_mime_types = array['image/jpeg','image/png','image/webp'];

drop policy if exists "RW upload site media" on storage.objects;
drop policy if exists "RW update site media" on storage.objects;
drop policy if exists "RW delete site media" on storage.objects;
drop policy if exists "Public read site media" on storage.objects;
create policy "Public read site media" on storage.objects
  for select to anon, authenticated using (bucket_id = 'site-media');
create policy "RW upload site media" on storage.objects
  for insert to authenticated with check (bucket_id = 'site-media' and is_rw());
create policy "RW update site media" on storage.objects
  for update to authenticated using (bucket_id = 'site-media' and is_rw())
  with check (bucket_id = 'site-media' and is_rw());
create policy "RW delete site media" on storage.objects
  for delete to authenticated using (bucket_id = 'site-media' and is_rw());
