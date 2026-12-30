
-- WARGA RW 08
-- Modul Data Kartu Keluarga dan Anggota Keluarga
-- Akses hanya Super Owner dan Admin RW.
-- Tidak mengubah tabel atau data lama.

begin;

create table if not exists public.rw08_households (
  id uuid primary key default gen_random_uuid(),
  no_kk text,
  rt integer not null check (rt between 19 and 22),
  alamat text not null,
  kepala_keluarga text not null,
  status text not null default 'aktif'
    check (status in ('aktif', 'pindah_keluar')),
  tanggal_masuk date,
  tanggal_pindah date,
  catatan text not null default '',
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint rw08_no_kk_format
    check (no_kk is null or no_kk ~ '^[0-9]{16}$')
);

create unique index if not exists rw08_households_no_kk_unique
on public.rw08_households(no_kk)
where no_kk is not null;

create table if not exists public.rw08_family_members (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null
    references public.rw08_households(id) on delete cascade,
  nama text not null,
  nik text,
  jenis_kelamin text
    check (jenis_kelamin in ('L', 'P')),
  tanggal_lahir date,
  hubungan text not null default '',
  status text not null default 'aktif'
    check (status in ('aktif', 'pindah_keluar', 'meninggal')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint rw08_nik_format
    check (nik is null or nik ~ '^[0-9]{16}$')
);

create unique index if not exists rw08_family_members_nik_unique
on public.rw08_family_members(nik)
where nik is not null;

create table if not exists public.rw08_resident_movements (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null
    references public.rw08_households(id) on delete cascade,
  member_id uuid
    references public.rw08_family_members(id) on delete set null,
  jenis_perpindahan text not null
    check (jenis_perpindahan in ('masuk', 'keluar')),
  tanggal date not null,
  alamat_tujuan text not null default '',
  keterangan text not null default '',
  recorded_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

-- Keamanan: data kependudukan hanya untuk pengurus RW.
alter table public.rw08_households enable row level security;
alter table public.rw08_family_members enable row level security;
alter table public.rw08_resident_movements enable row level security;

revoke all on public.rw08_households from anon, authenticated;
revoke all on public.rw08_family_members from anon, authenticated;
revoke all on public.rw08_resident_movements from anon, authenticated;

grant select, insert, update, delete
on public.rw08_households to authenticated;

grant select, insert, update, delete
on public.rw08_family_members to authenticated;

grant select, insert, update, delete
on public.rw08_resident_movements to authenticated;

drop policy if exists rw08_households_admin
on public.rw08_households;

create policy rw08_households_admin
on public.rw08_households
for all to authenticated
using (public.is_rw())
with check (public.is_rw());

drop policy if exists rw08_family_members_admin
on public.rw08_family_members;

create policy rw08_family_members_admin
on public.rw08_family_members
for all to authenticated
using (
  public.is_rw()
  and exists (
    select 1 from public.rw08_households h
    where h.id = household_id
  )
)
with check (
  public.is_rw()
  and exists (
    select 1 from public.rw08_households h
    where h.id = household_id
  )
);

drop policy if exists rw08_movements_admin
on public.rw08_resident_movements;

create policy rw08_movements_admin
on public.rw08_resident_movements
for all to authenticated
using (
  public.is_rw()
  and exists (
    select 1 from public.rw08_households h
    where h.id = household_id
  )
)
with check (
  public.is_rw()
  and exists (
    select 1 from public.rw08_households h
    where h.id = household_id
  )
);

commit;
