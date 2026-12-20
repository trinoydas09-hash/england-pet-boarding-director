-- Require a fresh AAL2 session for every RLS branch granting administrator access.
do $$
declare
  p record;
  new_qual text;
  new_check text;
  clause text;
begin
  for p in
    select schemaname, tablename, policyname, qual, with_check
    from pg_policies
    where schemaname = 'public'
      and (coalesce(qual, '') like '%app_metadata%'
        or coalesce(with_check, '') like '%app_metadata%')
  loop
    new_qual := case when p.qual is null then null
      else replace(p.qual, '= ''admin''::text',
        '= ''admin''::text AND (auth.jwt() ->> ''aal'') = ''aal2''')
      end;
    new_check := case when p.with_check is null then null
      else replace(p.with_check, '= ''admin''::text',
        '= ''admin''::text AND (auth.jwt() ->> ''aal'') = ''aal2''')
      end;

    clause := '';
    if new_qual is not null then
      clause := clause || format(' USING (%s)', new_qual);
    end if;
    if new_check is not null then
      clause := clause || format(' WITH CHECK (%s)', new_check);
    end if;
    execute format('ALTER POLICY %I ON %I.%I%s',
      p.policyname, p.schemaname, p.tablename, clause);
  end loop;
end;
$$;
