create table if not exists public.memes (
  id bigint generated always as identity primary key,
  title text not null,
  caption text default '',
  category text not null check (
    category in ('Funny', 'Hindi Jokes', 'Animal Memes', 'Viral', 'Golden Sheru')
  ),
  image_url text not null,
  storage_path text not null,
  slug text unique not null,
  likes integer not null default 0,
  created_at timestamptz not null default now()
);

alter table public.memes enable row level security;

drop policy if exists "Public can view memes" on public.memes;

create policy "Public can view memes"
on public.memes for select
to anon, authenticated
using (true);
