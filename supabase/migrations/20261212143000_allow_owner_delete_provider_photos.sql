-- Allow each authenticated owner to remove only files inside their own provider-photos folder.
create policy "Users can delete their own PawStay business photos"
on storage.objects
for delete
to authenticated
using (
  bucket_id = 'provider-photos'
  and (storage.foldername(name))[1] = (select auth.uid()::text)
);
