create extension if not exists "pgcrypto";

create table if not exists public.todos (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 1 and 160),
  due_date date,
  priority text not null default 'normal' check (priority in ('low', 'normal', 'high')),
  is_complete boolean not null default false,
  created_at timestamptz not null default now()
);

alter table public.todos enable row level security;

drop policy if exists "Anyone can read todos" on public.todos;
drop policy if exists "Anyone can create todos" on public.todos;
drop policy if exists "Anyone can update todos" on public.todos;
drop policy if exists "Anyone can delete todos" on public.todos;

create policy "Anyone can read todos"
  on public.todos for select
  using (true);

create policy "Anyone can create todos"
  on public.todos for insert
  with check (true);

create policy "Anyone can update todos"
  on public.todos for update
  using (true)
  with check (true);

create policy "Anyone can delete todos"
  on public.todos for delete
  using (true);

create index if not exists todos_created_at_idx on public.todos (created_at desc);
create index if not exists todos_is_complete_idx on public.todos (is_complete);
