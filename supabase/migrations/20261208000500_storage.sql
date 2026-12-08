-- =============================================================================
-- Storage buckets
--   product-images: public read, admin write (also holds logo/favicon/hero under site/)
--   print-files:    private; read only through signed URLs created server-side
-- =============================================================================

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('product-images', 'product-images', true, 10485760,
    array['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'image/svg+xml', 'image/x-icon', 'image/vnd.microsoft.icon']),
  ('print-files', 'print-files', false, 52428800,
    array['image/png', 'application/pdf'])
on conflict (id) do nothing;

-- product-images: public bucket, so files are served via their public URL without a
-- SELECT policy. Only admins may list the bucket (needed for uploads with upsert).
create policy "product-images: admin read"
  on storage.objects for select
  to authenticated
  using (bucket_id = 'product-images' and (select public.is_admin()));

create policy "product-images: admin insert"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'product-images' and (select public.is_admin()));

create policy "product-images: admin update"
  on storage.objects for update
  to authenticated
  using (bucket_id = 'product-images' and (select public.is_admin()))
  with check (bucket_id = 'product-images' and (select public.is_admin()));

create policy "product-images: admin delete"
  on storage.objects for delete
  to authenticated
  using (bucket_id = 'product-images' and (select public.is_admin()));

-- print-files: intentionally no policies for anon/authenticated.
-- The server (service role) uploads files and creates short-lived signed URLs for admins.
