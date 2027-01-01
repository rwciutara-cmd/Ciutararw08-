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
