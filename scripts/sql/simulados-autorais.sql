-- Simulados autorais e painel do administrador (aplicado no Neon em 2026-12-16).
-- Alunos logados leem só simulados publicados; só contas em public.admins enviam, publicam ou apagam.

create table if not exists public.admins (user_id text primary key, criado_em timestamptz not null default now());
alter table public.admins enable row level security;
create policy admins_ver_propria on public.admins for select to authenticated using (user_id = auth.user_id());
grant select on public.admins to authenticated;

create or replace function public.eh_admin() returns boolean language sql stable security definer set search_path = ''
as $$ select exists (select 1 from public.admins a where a.user_id = auth.user_id()) $$;
revoke all on function public.eh_admin() from public;
grant execute on function public.eh_admin() to authenticated;

create table if not exists public.simulados_autorais (
  id text primary key check (id ~ '^[a-z0-9][a-z0-9-]{2,59}$'),
  titulo text not null check (length(titulo) between 3 and 120),
  banca text not null default 'enem',
  ano int,
  descricao text,
  dados jsonb not null,               -- pacote "selfenem-simulado/1" (questões + redação)
  publicado boolean not null default false,
  enviado_por text not null default auth.user_id(),
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);
alter table public.simulados_autorais enable row level security;
create policy simulados_ler on public.simulados_autorais for select to authenticated using (publicado or public.eh_admin());
create policy simulados_inserir on public.simulados_autorais for insert to authenticated with check (public.eh_admin());
create policy simulados_editar on public.simulados_autorais for update to authenticated using (public.eh_admin()) with check (public.eh_admin());
create policy simulados_apagar on public.simulados_autorais for delete to authenticated using (public.eh_admin());
grant select, insert, update, delete on public.simulados_autorais to authenticated;

-- Administrador: a conta do Victor (id da tabela neon_auth."user").
-- insert into public.admins (user_id) values ('<id da conta>');
