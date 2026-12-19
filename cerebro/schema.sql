-- Segundo cérebro: um registro por linha, dono só vê os seus.
create table if not exists public.sc_registros (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  id text not null,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  primary key (user_id, id)
);
alter table public.sc_registros enable row level security;
drop policy if exists "sc_registros_dono" on public.sc_registros;
create policy "sc_registros_dono" on public.sc_registros for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
drop trigger if exists sc_registros_toque on public.sc_registros;
create trigger sc_registros_toque before insert or update on public.sc_registros for each row execute function public.rumo_toque();
