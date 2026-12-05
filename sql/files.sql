-- My Life 1.0 — private file storage for ONE account only. Run once in Supabase > SQL Editor.
-- Files from the File Manager go to this bucket, in a folder named after the user id.
insert into storage.buckets (id, name, public, file_size_limit)
values ('my-files', 'my-files', false, 20971520)
on conflict (id) do update set public = false, file_size_limit = 20971520, allowed_mime_types = null;

drop policy if exists "my-files read" on storage.objects;
drop policy if exists "my-files insert" on storage.objects;
drop policy if exists "my-files update" on storage.objects;
drop policy if exists "my-files delete" on storage.objects;

create policy "my-files read" on storage.objects for select to authenticated
  using (bucket_id = 'my-files' and lower(auth.jwt() ->> 'email') = 'adlisyahmi324@gmail.com' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "my-files insert" on storage.objects for insert to authenticated
  with check (bucket_id = 'my-files' and lower(auth.jwt() ->> 'email') = 'adlisyahmi324@gmail.com' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "my-files update" on storage.objects for update to authenticated
  using (bucket_id = 'my-files' and lower(auth.jwt() ->> 'email') = 'adlisyahmi324@gmail.com' and (storage.foldername(name))[1] = auth.uid()::text)
  with check (bucket_id = 'my-files' and lower(auth.jwt() ->> 'email') = 'adlisyahmi324@gmail.com' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "my-files delete" on storage.objects for delete to authenticated
  using (bucket_id = 'my-files' and lower(auth.jwt() ->> 'email') = 'adlisyahmi324@gmail.com' and (storage.foldername(name))[1] = auth.uid()::text);
