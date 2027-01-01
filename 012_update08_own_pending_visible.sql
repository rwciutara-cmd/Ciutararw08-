-- Let residents see their own pending Update08 submissions while keeping them private from other residents.
drop policy if exists update08_status_read on public.update08_status;
create policy update08_status_read
on public.update08_status
for select
to anon, authenticated
using (
  status = 'approved'
  or (auth.uid() is not null and author_id = auth.uid())
  or is_rw()
);
