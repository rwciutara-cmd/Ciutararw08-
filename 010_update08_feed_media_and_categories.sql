alter table public.update08_status add column if not exists media_url text, add column if not exists media_type text, add column if not exists post_type text not null default 'status';
alter table public.update08_status drop constraint if exists update08_status_media_type_check;
alter table public.update08_status add constraint update08_status_media_type_check check (media_type is null or media_type in ('image','video'));
alter table public.update08_status drop constraint if exists update08_status_post_type_check;
alter table public.update08_status add constraint update08_status_post_type_check check (post_type in ('status','umkm'));
