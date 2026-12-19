-- Rumo: tabelas próprias, separadas das da loja e do Finanças do Paulo.
-- Cole no Supabase (SQL Editor → New query) e clique em Run. Pode rodar de novo sem problema.

-- Tarefas, listas, hábitos e configurações (um registro por item)
create table if not exists public.rumo_itens (
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  id text not null,
  k text not null,                 -- tarefa, lista, habito, cfg
  data jsonb not null,
  apagado boolean not null default false,
  updated_at timestamptz not null default now(),
  primary key (user_id, id)
);
create index if not exists rumo_itens_upd on public.rumo_itens (user_id, updated_at);
-- a hora da alteração vem sempre do servidor (assim o celular e o computador não se perdem)
create or replace function public.rumo_toque() returns trigger language plpgsql as $$ begin new.updated_at = now(); return new; end $$;
drop trigger if exists rumo_itens_toque on public.rumo_itens;
create trigger rumo_itens_toque before insert or update on public.rumo_itens for each row execute function public.rumo_toque();

-- Avisos que vão para o celular na hora certa
create table if not exists public.rumo_avisos (
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  id text not null,                -- t-<tarefa>, h-<hábito>-<dia>, manha-<dia>, noite-<dia>
  quando timestamptz not null,
  titulo text not null,
  corpo text,
  url text,
  token text not null default gen_random_uuid()::text,
  enviado boolean not null default false,
  primary key (user_id, id)
);
create index if not exists rumo_avisos_hora on public.rumo_avisos (enviado, quando);

-- Celulares e computadores que recebem avisos
create table if not exists public.rumo_push (
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  endpoint text primary key,
  sub jsonb not null,
  aparelho text,
  criado timestamptz not null default now()
);

-- Chaves de envio (criadas pelo próprio app) e horários do resumo
create table if not exists public.rumo_vapid (
  user_id uuid primary key default auth.uid() references auth.users on delete cascade,
  pub text not null,
  priv text not null,
  cfg jsonb not null default '{}'::jsonb
);

alter table public.rumo_itens enable row level security;
alter table public.rumo_avisos enable row level security;
alter table public.rumo_push enable row level security;
alter table public.rumo_vapid enable row level security;
drop policy if exists "rumo_itens_dono" on public.rumo_itens;
create policy "rumo_itens_dono" on public.rumo_itens for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists "rumo_avisos_dono" on public.rumo_avisos;
create policy "rumo_avisos_dono" on public.rumo_avisos for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists "rumo_push_dono" on public.rumo_push;
create policy "rumo_push_dono" on public.rumo_push for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists "rumo_vapid_dono" on public.rumo_vapid;
create policy "rumo_vapid_dono" on public.rumo_vapid for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Relógio: chama o envio de avisos a cada minuto
create extension if not exists pg_cron with schema pg_catalog;
create extension if not exists pg_net with schema extensions;
select cron.unschedule('rumo-push') where exists (select 1 from cron.job where jobname = 'rumo-push');
select cron.schedule('rumo-push', '* * * * *', $$
  select net.http_post(
    url := 'https://oggbfkdmbuwadoafnncd.supabase.co/functions/v1/rumo-push',
    headers := '{"Content-Type":"application/json"}'::jsonb,
    body := '{}'::jsonb
  );
$$);
