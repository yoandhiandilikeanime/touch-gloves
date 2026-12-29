begin;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  name text not null default '' check (char_length(name) <= 90),
  home_gym text not null default '' check (char_length(home_gym) <= 90),
  weight_kg numeric(5,1) check (weight_kg > 0),
  height integer check (height > 0),
  stance text check (stance in ('Orthodox', 'Southpaw')),
  experience_years integer not null default 0 check (experience_years >= 0),
  bjj_belt text not null default 'None' check (bjj_belt in ('None', 'White', 'Blue', 'Purple', 'Brown', 'Black')),
  bjj_stripes integer not null default 0 check (bjj_stripes between 0 and 4),
  records_by_discipline jsonb not null default '[]' check (jsonb_typeof(records_by_discipline) = 'array'),
  instagram text not null default '',
  phone text not null default '',
  facebook text not null default '',
  reliability_score numeric(5,2) check (reliability_score between 0 and 100),
  control_rating numeric(3,2) check (control_rating between 1 and 5),
  created_at timestamptz not null default now()
);

create table if not exists public.competition_history (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles(id) on delete cascade,
  event_name text not null check (char_length(btrim(event_name)) between 1 and 120),
  location text not null check (char_length(btrim(location)) between 1 and 120),
  date date not null,
  discipline text not null check (discipline in ('MMA', 'Muay Thai', 'Boxing', 'Wrestling', 'BJJ')),
  level text not null check (level in ('Amateur', 'Pro', 'Tournament')),
  result text not null check (result in ('Win', 'Loss', 'Draw', 'Gold', 'Silver', 'Bronze')),
  method text check (char_length(method) <= 120)
);

create table if not exists public.sessions (
  id uuid primary key default gen_random_uuid(),
  host_id uuid not null references public.profiles(id) on delete cascade,
  title text not null check (char_length(btrim(title)) between 1 and 90),
  session_type text not null check (session_type in ('Open Mat', 'Sparring', 'Seminar')),
  discipline text not null check (discipline in ('MMA', 'Muay Thai', 'Boxing', 'Wrestling', 'BJJ')),
  gym_name text not null check (char_length(btrim(gym_name)) between 1 and 90),
  address text not null check (char_length(btrim(address)) between 1 and 160),
  lat double precision not null check (lat between -90 and 90),
  lng double precision not null check (lng between -180 and 180),
  approximate_location boolean not null default false,
  date_time timestamptz not null,
  drop_in_fee numeric(9,2) not null default 0 check (drop_in_fee >= 0),
  notes text not null default '' check (char_length(notes) <= 400),
  contact_info jsonb not null default '{}' check (jsonb_typeof(contact_info) = 'object'),
  created_at timestamptz not null default now(),
  unique (id, host_id)
);

create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.sessions(id) on delete cascade,
  reviewer_id uuid not null references public.profiles(id) on delete cascade,
  target_user_id uuid not null references public.profiles(id) on delete cascade,
  reliability_status text not null check (reliability_status in ('On time', 'Late', 'No-show')),
  control_rating integer not null check (control_rating between 1 and 5),
  comment text not null default '' check (char_length(comment) <= 240),
  created_at timestamptz not null default now(),
  foreign key (session_id, target_user_id) references public.sessions(id, host_id) on delete cascade
);

create table if not exists public.follows (
  follower_id uuid not null references public.profiles(id) on delete cascade,
  following_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (follower_id, following_id),
  check (follower_id <> following_id)
);

create table if not exists public.training_logs (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references public.profiles(id) on delete cascade,
  discipline text not null check (discipline in ('MMA', 'Muay Thai', 'Boxing', 'Wrestling', 'BJJ')),
  gym_name text not null check (char_length(btrim(gym_name)) between 1 and 90),
  location text not null default 'Montréal' check (char_length(btrim(location)) between 1 and 80),
  duration_min integer not null check (duration_min > 0),
  rounds integer not null check (rounds >= 0),
  round_activity text not null default 'Sparring' check (round_activity in ('Sparring', 'Drilling', 'Padwork', 'Rolling')),
  intensity text not null check (intensity in ('Technical', 'Hard', 'Drilling')),
  caption text not null default '' check (char_length(caption) <= 400),
  tagged_partners text[] not null default '{}',
  created_at timestamptz not null default now()
);

create table if not exists public.log_kudos (
  log_id uuid not null references public.training_logs(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  primary key (log_id, user_id)
);

create table if not exists public.log_comments (
  id uuid primary key default gen_random_uuid(),
  log_id uuid not null references public.training_logs(id) on delete cascade,
  author_id uuid not null references public.profiles(id) on delete cascade,
  body text not null check (char_length(btrim(body)) between 1 and 240),
  created_at timestamptz not null default now()
);

create index if not exists competition_history_profile_idx on public.competition_history (profile_id);
create index if not exists sessions_host_idx on public.sessions (host_id);
create index if not exists reviews_session_idx on public.reviews (session_id);
create index if not exists reviews_reviewer_idx on public.reviews (reviewer_id);
create index if not exists reviews_target_idx on public.reviews (target_user_id);
create index if not exists follows_following_idx on public.follows (following_id);
create index if not exists training_logs_author_idx on public.training_logs (author_id);
create index if not exists log_kudos_user_idx on public.log_kudos (user_id);
create index if not exists log_comments_log_idx on public.log_comments (log_id);
create index if not exists log_comments_author_idx on public.log_comments (author_id);

-- Public browsing and writes restricted to the row's owner.
do $policies$
declare
  item record;
begin
  for item in select * from (values
    ('profiles', 'id'),
    ('competition_history', 'profile_id'),
    ('sessions', 'host_id'),
    ('reviews', 'reviewer_id'),
    ('follows', 'follower_id'),
    ('training_logs', 'author_id'),
    ('log_kudos', 'user_id'),
    ('log_comments', 'author_id')
  ) as tables(table_name, owner_column)
  loop
    execute format('alter table public.%I enable row level security', item.table_name);
    execute format('revoke all on public.%I from public, anon, authenticated', item.table_name);
    execute format('grant select on public.%I to anon, authenticated', item.table_name);
    execute format('grant insert, update, delete on public.%I to authenticated', item.table_name);
    execute format('drop policy if exists public_read on public.%I', item.table_name);
    execute format('drop policy if exists owner_write on public.%I', item.table_name);
    execute format('create policy public_read on public.%I for select to anon, authenticated using (true)', item.table_name);
    execute format(
      'create policy owner_write on public.%I for all to authenticated using ((select auth.uid()) = %I) with check ((select auth.uid()) = %I)',
      item.table_name, item.owner_column, item.owner_column
    );
  end loop;
end;
$policies$;

create or replace function public.create_fighter_profile()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id) values (new.id) on conflict (id) do nothing;
  return new;
end;
$$;

revoke all on function public.create_fighter_profile() from public, anon, authenticated;

drop trigger if exists fighter_profile_after_signup on auth.users;
create trigger fighter_profile_after_signup
after insert on auth.users
for each row execute function public.create_fighter_profile();

-- Also support accounts created before this schema was installed.
insert into public.profiles (id)
select id from auth.users
on conflict (id) do nothing;

-- A user can remove an incoming follow only when they are its target.
create or replace function public.remove_my_follower(p_follower_id uuid)
returns void
language sql
security definer
set search_path = ''
as $$
  delete from public.follows
  where follower_id = p_follower_id and following_id = (select auth.uid());
$$;

revoke all on function public.remove_my_follower(uuid) from public, anon, authenticated;
grant execute on function public.remove_my_follower(uuid) to authenticated;

commit;
