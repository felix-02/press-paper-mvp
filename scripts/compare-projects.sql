-- Run with psql on each project during the write freeze. Compare the two
-- reports privately. Only counts, relation names and security flags are shown.
\set ON_ERROR_STOP on
begin transaction isolation level repeatable read read only;
select format('select %L as relation, count(*) as rows from %I.%I',
              schemaname || '.' || tablename, schemaname, tablename)
  from pg_tables
  where schemaname in ('public','auth','storage')
  order by schemaname,tablename
\gexec
select schemaname, tablename, rowsecurity
  from pg_tables
  where schemaname='public' and not rowsecurity
  order by tablename;
select bucket_id, count(*) as files from storage.objects group by bucket_id order by bucket_id;
select pubname, schemaname, tablename from pg_publication_tables
  where pubname='supabase_realtime' order by schemaname,tablename;
select extname, extversion from pg_extension order by extname;
commit;
