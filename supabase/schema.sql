-- =============================================================================
-- DapurPintar Supabase PostgreSQL Schema & History Tracking
-- Jalankan SQL ini di Supabase Dashboard -> SQL Editor -> New Query
-- =============================================================================

-- 1. PROFILES (Data & preferensi pengguna)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  name text not null default 'User Dapur',
  email text,
  role text not null default 'Pemula',
  avatar_id text not null default 'chef-budi',
  avatar_frame text not null default 'default',
  cooking_level text not null default 'Pemula',
  dietary_preferences text[] not null default '{}',
  favorite_cuisines text[] not null default '{}',
  location_context text not null default 'DKI Jakarta',
  is_onboarded boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. INGREDIENTS (Daftar bahan dapur + histori penambahan/penghapusan)
create table if not exists public.ingredients (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  source text not null default 'manual' check (source in ('manual', 'vision', 'voice')),
  is_active boolean not null default true,
  added_at timestamptz not null default now(),
  removed_at timestamptz
);

create index if not exists idx_ingredients_user_active
  on public.ingredients (user_id, is_active, added_at desc);

-- 3. FAVORITES (Resep tersimpan milik pengguna)
create table if not exists public.favorites (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  recipe_id text not null,
  recipe jsonb not null,
  saved_at timestamptz not null default now(),
  unique (user_id, recipe_id)
);

create index if not exists idx_favorites_user_saved
  on public.favorites (user_id, saved_at desc);

-- 4. MEAL PLANS (Rencana makan mingguan)
create table if not exists public.meal_plans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  week_id text not null,
  days jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, week_id)
);

-- 5. RECIPE HISTORY (Riwayat rekomendasi resep AI dari /api/gemini)
create table if not exists public.recipe_history (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  ingredients text[] not null default '{}',
  location_context text not null default 'DKI Jakarta',
  recipes jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_recipe_history_user_created
  on public.recipe_history (user_id, created_at desc);

-- 6. VISION SCANS (Riwayat pemindaian bahan via kamera /api/gemini/vision)
create table if not exists public.vision_scans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  detected_ingredients text[] not null default '{}',
  created_at timestamptz not null default now()
);

create index if not exists idx_vision_scans_user_created
  on public.vision_scans (user_id, created_at desc);

-- 7. COOKING SESSIONS (Riwayat sesi mode memasak & progres langkah)
create table if not exists public.cooking_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  recipe_id text not null,
  recipe_title text not null,
  total_steps integer not null default 0,
  completed_steps integer not null default 0,
  status text not null default 'in_progress' check (status in ('in_progress', 'completed', 'abandoned')),
  started_at timestamptz not null default now(),
  completed_at timestamptz
);

create index if not exists idx_cooking_sessions_user_started
  on public.cooking_sessions (user_id, started_at desc);

-- =============================================================================
-- ROW LEVEL SECURITY (RLS)
-- =============================================================================
alter table public.profiles enable row level security;
alter table public.ingredients enable row level security;
alter table public.favorites enable row level security;
alter table public.meal_plans enable row level security;
alter table public.recipe_history enable row level security;
alter table public.vision_scans enable row level security;
alter table public.cooking_sessions enable row level security;

-- Profiles policies
drop policy if exists "Users can view own profile" on public.profiles;
create policy "Users can view own profile" on public.profiles
  for select using (auth.uid() = id);

drop policy if exists "Users can insert own profile" on public.profiles;
create policy "Users can insert own profile" on public.profiles
  for insert with check (auth.uid() = id);

drop policy if exists "Users can update own profile" on public.profiles;
create policy "Users can update own profile" on public.profiles
  for update using (auth.uid() = id);

-- Ingredients policies
drop policy if exists "Users can manage own ingredients" on public.ingredients;
create policy "Users can manage own ingredients" on public.ingredients
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Favorites policies
drop policy if exists "Users can manage own favorites" on public.favorites;
create policy "Users can manage own favorites" on public.favorites
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Meal plans policies
drop policy if exists "Users can manage own meal plans" on public.meal_plans;
create policy "Users can manage own meal plans" on public.meal_plans
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Recipe history policies
drop policy if exists "Users can manage own recipe history" on public.recipe_history;
create policy "Users can manage own recipe history" on public.recipe_history
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Vision scans policies
drop policy if exists "Users can manage own vision scans" on public.vision_scans;
create policy "Users can manage own vision scans" on public.vision_scans
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Cooking sessions policies
drop policy if exists "Users can manage own cooking sessions" on public.cooking_sessions;
create policy "Users can manage own cooking sessions" on public.cooking_sessions
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- =============================================================================
-- TRIGGER: Otomatis membuat row di public.profiles saat user baru register
-- =============================================================================
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, name, email)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'name', new.raw_user_meta_data ->> 'full_name', 'User Dapur'),
    new.email
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();
