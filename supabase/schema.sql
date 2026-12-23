-- Veste — esquema Postgres + Storage + RLS para Supabase Auth
-- Execute no SQL Editor do projeto https://nukbrrjyfleyyjketwhx.supabase.co

create extension if not exists "pgcrypto";

create table if not exists public.usuarias (
  id uuid primary key references auth.users(id) on delete cascade,
  nome text not null default 'Você',
  foto_perfil text,
  foto_base text,
  estilo text not null default '',
  cidade text not null default 'São Paulo',
  latitude double precision not null default -23.55,
  longitude double precision not null default -46.63,
  medidas jsonb not null default '{}'::jsonb,
  plano text not null default 'gratuito' check (plano in ('gratuito', 'premium')),
  montagens_usadas integer not null default 0,
  mes_cota text,
  onboarding_concluido boolean not null default false,
  updated_at timestamptz not null default now()
);

create table if not exists public.pecas (
  id text primary key,
  usuaria_id uuid not null references public.usuarias(id) on delete cascade,
  foto_original text not null,
  foto_sem_fundo text not null,
  nome text not null,
  categoria text not null,
  posicao text not null,
  subcategoria text,
  cor text not null,
  cor_hex text not null default '#B9A9B4',
  cores_secundarias text[] not null default '{}',
  estacao text not null default 'Todas',
  ocasioes text[] not null default '{}',
  marca text,
  tamanho text,
  preco numeric,
  data_compra date,
  favorita boolean not null default false,
  vezes_usada integer not null default 0,
  ultimo_uso date,
  criada_em timestamptz not null default now(),
  fundo_removido boolean not null default false
);

create table if not exists public.looks (
  id text primary key,
  usuaria_id uuid not null references public.usuarias(id) on delete cascade,
  nome text not null,
  ocasiao text not null,
  foto_montada text,
  favorito boolean not null default false,
  criado_em timestamptz not null default now(),
  gerado_com_ia boolean not null default false
);

create table if not exists public.look_pecas (
  look_id text not null references public.looks(id) on delete cascade,
  peca_id text not null references public.pecas(id) on delete cascade,
  posicao text not null,
  primary key (look_id, peca_id, posicao)
);

create table if not exists public.uso_looks (
  id text primary key,
  usuaria_id uuid not null references public.usuarias(id) on delete cascade,
  look_id text not null references public.looks(id) on delete cascade,
  data date not null,
  planejado boolean not null default false
);

create index if not exists idx_pecas_usuaria on public.pecas(usuaria_id);
create index if not exists idx_looks_usuaria on public.looks(usuaria_id);
create index if not exists idx_uso_looks_usuaria_data on public.uso_looks(usuaria_id, data);

-- Row Level Security: cada usuária acessa somente os próprios dados
alter table public.usuarias enable row level security;
alter table public.pecas enable row level security;
alter table public.looks enable row level security;
alter table public.look_pecas enable row level security;
alter table public.uso_looks enable row level security;

drop policy if exists "usuaria propr" on public.usuarias;
create policy "usuaria propr" on public.usuarias
  for all to authenticated using (auth.uid() = id) with check (auth.uid() = id);

drop policy if exists "pecas propr" on public.pecas;
create policy "pecas propr" on public.pecas
  for all to authenticated using (auth.uid() = usuaria_id) with check (auth.uid() = usuaria_id);

drop policy if exists "looks propr" on public.looks;
create policy "looks propr" on public.looks
  for all to authenticated using (auth.uid() = usuaria_id) with check (auth.uid() = usuaria_id);

drop policy if exists "look_pecas propr" on public.look_pecas;
create policy "look_pecas propr" on public.look_pecas
  for all to authenticated
  using (exists (select 1 from public.looks l where l.id = look_id and l.usuaria_id = auth.uid()))
  with check (exists (select 1 from public.looks l where l.id = look_id and l.usuaria_id = auth.uid()));

drop policy if exists "uso_looks propr" on public.uso_looks;
create policy "uso_looks propr" on public.uso_looks
  for all to authenticated using (auth.uid() = usuaria_id) with check (auth.uid() = usuaria_id);

-- Cria a pasta pública de fotos (as imagens ficam em <uid>/pecas/... e <uid>/perfil/...)
insert into storage.buckets (id, name, public)
values ('fotos', 'fotos', true)
on conflict (id) do update set public = true;

drop policy if exists "fotos leitura publica" on storage.objects;
create policy "fotos leitura publica" on storage.objects
  for select to public using (bucket_id = 'fotos');

drop policy if exists "fotos upload propr" on storage.objects;
create policy "fotos upload propr" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'fotos' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "fotos update propr" on storage.objects;
create policy "fotos update propr" on storage.objects
  for update to authenticated
  using (bucket_id = 'fotos' and (storage.foldername(name))[1] = auth.uid()::text)
  with check (bucket_id = 'fotos' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "fotos delete propr" on storage.objects;
create policy "fotos delete propr" on storage.objects
  for delete to authenticated
  using (bucket_id = 'fotos' and (storage.foldername(name))[1] = auth.uid()::text);
