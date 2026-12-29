-- WARGA RW 08: kontak publik yang dapat dikelola Super Owner.
-- Jalankan setelah 001, 002, dan 003.
create table if not exists site_settings (
  id boolean primary key default true check (id = true),
  contact_name text not null default 'Agis' check (length(trim(contact_name)) between 2 and 100),
  contact_phone text not null default '081563131128' check (contact_phone ~ '^[0-9+() -]{8,24}$'),
  maps_url text not null default 'https://www.google.com/maps/search/?api=1&query=Kampung+Ciutara+RW+08+Pondokkaso+Landeuh+Parungkuda+Sukabumi'
    check (maps_url like 'https://www.google.com/maps/%' or maps_url like 'https://maps.app.goo.gl/%'),
  updated_at timestamptz not null default now()
);
insert into site_settings(id, contact_name, contact_phone, maps_url)
values (true, 'Agis', '081563131128',
  'https://www.google.com/maps/search/?api=1&query=Kampung+Ciutara+RW+08+Pondokkaso+Landeuh+Parungkuda+Sukabumi')
on conflict (id) do nothing;

alter table site_settings enable row level security;
revoke all on site_settings from anon, authenticated;
grant select on site_settings to anon, authenticated;
grant update on site_settings to authenticated;
drop policy if exists site_settings_public_read on site_settings;
drop policy if exists site_settings_owner_update on site_settings;
create policy site_settings_public_read on site_settings
  for select to anon, authenticated using (true);
create policy site_settings_owner_update on site_settings
  for update to authenticated using (has_role('super_owner'))
  with check (has_role('super_owner'));

-- Email/password login hanya disediakan untuk akun pemilik yang ditetapkan.
-- Pembuatan user dan kata sandi dilakukan lewat Supabase Dashboard, bukan SQL.
