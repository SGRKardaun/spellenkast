-- Spellenkast: scores per spel. Voegt alleen iets toe; ganzenbord blijft ongewijzigd.
-- Veilig om meerdere keren te draaien.
create table if not exists ganzenbord.potjes (
  id        uuid primary key,
  spel      text not null check (char_length(spel) between 1 and 40),
  geeindigd timestamptz not null default now(),
  resultaat jsonb not null check (pg_column_size(resultaat) < 20000)
);
alter table ganzenbord.potjes enable row level security;

create or replace function public.sk_bewaar_potje(p_sleutel text, p_potje jsonb) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  perform ganzenbord.eis(p_sleutel);
  insert into ganzenbord.potjes (id, spel, geeindigd, resultaat)
  values ((p_potje->>'id')::uuid, p_potje->>'spel', coalesce((p_potje->>'geeindigd')::timestamptz, now()), p_potje)
  on conflict (id) do nothing;
  return found;
end $$;

create or replace function public.sk_potjes(p_sleutel text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  perform ganzenbord.eis(p_sleutel);
  return coalesce((select jsonb_agg(x.resultaat order by x.geeindigd desc)
    from (select * from ganzenbord.potjes order by geeindigd desc limit 500) x), '[]'::jsonb);
end $$;

revoke all on function public.sk_bewaar_potje(text, jsonb), public.sk_potjes(text) from public;
grant execute on function public.sk_bewaar_potje(text, jsonb), public.sk_potjes(text) to anon, authenticated;
