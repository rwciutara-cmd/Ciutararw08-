-- Update08: resident status + UMKM submissions and video moderation.
-- Applied to Supabase project hanasphjctboofttewev.
alter table public.umkm_usaha
  add column if not exists author_id uuid references public.profiles(id) on delete set null;
alter table public.umkm_usaha alter column status set default 'pending';

drop policy if exists umkm_public_delete on public.umkm_usaha;
drop policy if exists umkm_public_submit on public.umkm_usaha;
drop policy if exists umkm_public_read on public.umkm_usaha;
create policy umkm_public_read on public.umkm_usaha for select to anon, authenticated
  using (status='approved' or is_rw());
create policy umkm_member_submit on public.umkm_usaha for insert to authenticated
  with check (status='pending' and author_id=auth.uid() and is_member());

create table if not exists public.update08_status (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references public.profiles(id) on delete cascade,
  author_name text not null default 'Warga Ciutara',
  body text not null check (length(trim(body)) between 1 and 3000),
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  created_at timestamptz not null default now()
);
alter table public.update08_status enable row level security;
grant select, insert, update, delete on public.update08_status to authenticated;
grant select on public.update08_status to anon;
drop policy if exists update08_status_read on public.update08_status;
drop policy if exists update08_status_submit on public.update08_status;
drop policy if exists update08_status_admin_update on public.update08_status;
drop policy if exists update08_status_admin_delete on public.update08_status;
create policy update08_status_read on public.update08_status for select to anon, authenticated
  using (status='approved' or is_rw());
create policy update08_status_submit on public.update08_status for insert to authenticated
  with check (author_id=auth.uid() and is_member() and status='pending');
create policy update08_status_admin_update on public.update08_status for update to authenticated
  using (is_rw()) with check (is_rw());
create policy update08_status_admin_delete on public.update08_status for delete to authenticated
  using (is_rw());

alter table public.rells_posts
  add column if not exists status text not null default 'approved'
  check (status in ('pending','approved','rejected'));
alter table public.rells_posts alter column status set default 'pending';
drop policy if exists "08rells posts public read" on public.rells_posts;
drop policy if exists "08rells approved residents post" on public.rells_posts;
drop policy if exists "08rells admin review videos" on public.rells_posts;
create policy "08rells posts public read" on public.rells_posts for select to anon, authenticated
  using (status='approved' or is_rw());
create policy "08rells approved residents post" on public.rells_posts for insert to authenticated
  with check (author_id=auth.uid() and status='pending' and is_member());
create policy "08rells admin review videos" on public.rells_posts for update to authenticated
  using (is_rw()) with check (is_rw());

drop policy if exists umkm_media_upload on storage.objects;
drop policy if exists umkm_media_delete on storage.objects;
create policy umkm_media_upload on storage.objects for insert to authenticated
  with check (bucket_id='umkm-media' and (storage.foldername(name))[1]=auth.uid()::text and is_member());
create policy umkm_media_delete on storage.objects for delete to authenticated
  using (bucket_id='umkm-media' and is_rw());
