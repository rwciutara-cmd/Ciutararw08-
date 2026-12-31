-- UMKM Usaha Warga Ciutara: kiriman gratis dari warga, tayang setelah persetujuan pengurus.
create table if not exists public.umkm_usaha (
  id uuid primary key default gen_random_uuid(),
  nama_usaha text not null check (length(trim(nama_usaha)) between 2 and 120),
  nama_pemilik text,
  whatsapp text,
  alamat text,
  deskripsi text not null check (length(trim(deskripsi)) between 1 and 5000),
  foto_url text,
  status text not null default 'pending' check (status in ('pending','approved')),
  created_at timestamptz not null default now()
);
alter table public.umkm_usaha enable row level security;
grant select, insert on public.umkm_usaha to anon, authenticated;
grant select, update, delete on public.umkm_usaha to authenticated;
drop policy if exists umkm_public_read on public.umkm_usaha;
drop policy if exists umkm_public_submit on public.umkm_usaha;
drop policy if exists umkm_admin_all on public.umkm_usaha;
create policy umkm_public_read on public.umkm_usaha for select to anon, authenticated
  using (status = 'approved' or is_rw());
create policy umkm_public_submit on public.umkm_usaha for insert to anon, authenticated
  with check (status = 'pending');
create policy umkm_admin_all on public.umkm_usaha for all to authenticated
  using (is_rw()) with check (is_rw());

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('umkm-media','umkm-media',true,8388608,array['image/jpeg','image/png','image/webp'])
on conflict (id) do update set public=true,file_size_limit=8388608,
  allowed_mime_types=array['image/jpeg','image/png','image/webp'];
drop policy if exists umkm_media_read on storage.objects;
drop policy if exists umkm_media_upload on storage.objects;
drop policy if exists umkm_media_delete on storage.objects;
create policy umkm_media_read on storage.objects for select to anon, authenticated
  using (bucket_id='umkm-media');
create policy umkm_media_upload on storage.objects for insert to anon, authenticated
  with check (bucket_id='umkm-media');
create policy umkm_media_delete on storage.objects for delete to authenticated
  using (bucket_id='umkm-media' and is_rw());
