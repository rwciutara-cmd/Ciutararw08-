-- WARGA RW 08: kegiatan lintas bidang, dokumentasi foto, kas dan laporan cetak.
-- Jalankan setelah migration 005_cms_banner_admin.sql.

create table if not exists public.activities (
  id uuid primary key default gen_random_uuid(),
  title text not null check (length(trim(title)) between 3 and 180),
  category text not null default 'umum' check (length(trim(category)) between 1 and 80),
  organizer text,
  rt int check (rt between 19 and 22),
  event_date date not null,
  location text,
  description text not null default '',
  status text not null default 'draft' check (status in ('draft','published','completed')),
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table if not exists public.activity_transactions (
  id uuid primary key default gen_random_uuid(),
  activity_id uuid not null references public.activities(id) on delete cascade,
  transaction_date date not null,
  direction text not null check (direction in ('income','expense')),
  description text not null check (length(trim(description)) between 2 and 240),
  source_or_vendor text,
  amount numeric(14,2) not null check (amount > 0),
  proof_url text,
  recorded_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);
create table if not exists public.activity_photos (
  id uuid primary key default gen_random_uuid(),
  activity_id uuid not null references public.activities(id) on delete cascade,
  image_url text not null,
  caption text default '',
  uploaded_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

alter table public.activities enable row level security;
alter table public.activity_transactions enable row level security;
alter table public.activity_photos enable row level security;
grant select, insert, update, delete on public.activities, public.activity_transactions, public.activity_photos to authenticated;
grant select on public.activities, public.activity_transactions, public.activity_photos to anon;

create or replace function public.can_manage_activities() returns boolean
language sql stable security definer set search_path=public as $$
 select is_member() and (
   has_role('super_owner') or has_role('admin_rw') or has_role('admin_keuangan')
   or has_role('admin_dokumentasi') or has_role('admin_dkm') or has_role('admin_pemuda')
   or has_role('admin_rt')
 )
$$;
create or replace function public.can_manage_activity_finance() returns boolean
language sql stable security definer set search_path=public as $$
 select is_member() and (has_role('super_owner') or has_role('admin_rw') or has_role('admin_keuangan'))
$$;
create or replace function public.can_manage_activity_photos() returns boolean
language sql stable security definer set search_path=public as $$
 select is_member() and (has_role('super_owner') or has_role('admin_rw') or has_role('admin_dokumentasi')
   or has_role('admin_dkm') or has_role('admin_pemuda') or has_role('admin_rt'))
$$;

drop policy if exists activities_public_read on public.activities;
create policy activities_public_read on public.activities for select to anon, authenticated
 using (status in ('published','completed') or can_manage_activities());
drop policy if exists activities_insert on public.activities;
create policy activities_insert on public.activities for insert to authenticated
 with check (can_manage_activities() and created_by = auth.uid());
drop policy if exists activities_update on public.activities;
create policy activities_update on public.activities for update to authenticated
 using (can_manage_activities()) with check (can_manage_activities());
drop policy if exists activities_delete on public.activities;
create policy activities_delete on public.activities for delete to authenticated
 using (has_role('super_owner') or has_role('admin_rw'));

drop policy if exists activity_finance_read on public.activity_transactions;
create policy activity_finance_read on public.activity_transactions for select to anon, authenticated
 using (
   exists(select 1 from public.activities a where a.id=activity_id and a.status in ('published','completed'))
   or can_manage_activity_finance()
 );
drop policy if exists activity_finance_insert on public.activity_transactions;
create policy activity_finance_insert on public.activity_transactions for insert to authenticated
 with check (can_manage_activity_finance() and recorded_by = auth.uid());
drop policy if exists activity_finance_update on public.activity_transactions;
create policy activity_finance_update on public.activity_transactions for update to authenticated
 using (can_manage_activity_finance()) with check (can_manage_activity_finance());
drop policy if exists activity_finance_delete on public.activity_transactions;
create policy activity_finance_delete on public.activity_transactions for delete to authenticated
 using (has_role('super_owner') or has_role('admin_rw'));

drop policy if exists activity_photos_read on public.activity_photos;
create policy activity_photos_read on public.activity_photos for select to anon, authenticated
 using (
   exists(select 1 from public.activities a where a.id=activity_id and a.status in ('published','completed'))
   or can_manage_activities()
 );
drop policy if exists activity_photos_insert on public.activity_photos;
create policy activity_photos_insert on public.activity_photos for insert to authenticated
 with check (can_manage_activity_photos() and uploaded_by = auth.uid());
drop policy if exists activity_photos_delete on public.activity_photos;
create policy activity_photos_delete on public.activity_photos for delete to authenticated
 using (has_role('super_owner') or has_role('admin_rw') or has_role('admin_dokumentasi'));

insert into storage.buckets (id,name,public,file_size_limit,allowed_mime_types)
values ('activity-media','activity-media',true,10485760,array['image/jpeg','image/png','image/webp'])
on conflict (id) do update set public=true,file_size_limit=10485760,
 allowed_mime_types=array['image/jpeg','image/png','image/webp'];

drop policy if exists "Activity media public read" on storage.objects;
drop policy if exists "Activity media upload" on storage.objects;
drop policy if exists "Activity media delete" on storage.objects;
create policy "Activity media public read" on storage.objects for select to anon,authenticated
 using (bucket_id='activity-media');
create policy "Activity media upload" on storage.objects for insert to authenticated
 with check (bucket_id='activity-media' and can_manage_activity_photos());
create policy "Activity media delete" on storage.objects for delete to authenticated
 using (bucket_id='activity-media' and (has_role('super_owner') or has_role('admin_rw') or has_role('admin_dokumentasi')));

grant execute on function public.can_manage_activities(), public.can_manage_activity_finance(), public.can_manage_activity_photos() to anon, authenticated;
