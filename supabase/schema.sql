-- Run once in the Supabase SQL editor.
-- RLS is ON with NO policies: the public/anon key can read and write nothing.
-- Only the server (service-role key, after the Clerk role check) touches these tables.

create table if not exists people_sweat_vows (
  clerk_id   text primary key,
  name       text not null,
  start_kg   numeric(5,2),
  target_kg  numeric(5,2),
  created_at timestamptz not null default now()
);

create table if not exists app_settings_sweat_vows (
  id           int primary key default 1 check (id = 1),
  wedding_date date
);
insert into app_settings_sweat_vows (id) values (1) on conflict do nothing;

create table if not exists checkins_sweat_vows (
  id         uuid primary key default gen_random_uuid(),
  clerk_id   text not null references people_sweat_vows(clerk_id) on delete cascade,
  on_date    date not null,
  weight_kg  numeric(5,2) not null check (weight_kg between 20 and 400),
  measures   jsonb not null default '{}',
  created_at timestamptz not null default now(),
  unique (clerk_id, on_date)
);

alter table people_sweat_vows       enable row level security;
alter table app_settings_sweat_vows enable row level security;
alter table checkins_sweat_vows     enable row level security;
