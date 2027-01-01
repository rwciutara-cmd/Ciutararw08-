-- Allow residents to publish a photo/video without writing a caption.
-- Keep the 1-3000 character limit whenever a caption is supplied.
alter table public.update08_status
  drop constraint if exists update08_status_body_check;

alter table public.update08_status
  add constraint update08_status_body_check
  check (
    (length(trim(body)) between 1 and 3000)
    or (length(trim(body)) = 0 and media_url is not null)
  );

-- Match the client upload limit and permit common phone photo/video formats.
update storage.buckets
set file_size_limit = 52428800,
    allowed_mime_types = array[
      'image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/heic', 'image/heif',
      'video/mp4', 'video/webm', 'video/quicktime'
    ]
where id = 'umkm-media';
