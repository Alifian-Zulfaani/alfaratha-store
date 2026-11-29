-- Supabase Storage Bucket & Policies for Dynamic Store Images (Products & Hero Showcase)

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'store-media',
  'store-media',
  true,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp', 'image/gif']
)
on conflict (id) do update
set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'storage' and tablename = 'objects' and policyname = 'store_media_select_public'
  ) then
    create policy store_media_select_public
      on storage.objects for select
      to anon, authenticated
      using (bucket_id = 'store-media');
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'storage' and tablename = 'objects' and policyname = 'store_media_insert_staff'
  ) then
    create policy store_media_insert_staff
      on storage.objects for insert
      to authenticated
      with check (bucket_id = 'store-media' and (select private.is_staff()));
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'storage' and tablename = 'objects' and policyname = 'store_media_update_staff'
  ) then
    create policy store_media_update_staff
      on storage.objects for update
      to authenticated
      using (bucket_id = 'store-media' and (select private.is_staff()))
      with check (bucket_id = 'store-media' and (select private.is_staff()));
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'storage' and tablename = 'objects' and policyname = 'store_media_delete_staff'
  ) then
    create policy store_media_delete_staff
      on storage.objects for delete
      to authenticated
      using (bucket_id = 'store-media' and (select private.is_staff()));
  end if;
end $$;
