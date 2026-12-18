-- heviman site database (Neon Postgres). Already applied to the Neon project; kept here for reference.
create extension if not exists pgcrypto;
create table if not exists admins (id uuid primary key default gen_random_uuid(), name text not null, email text not null, password_hash text, role text not null default 'admin', active boolean not null default true, created_at timestamptz not null default now(), last_login_at timestamptz);
create unique index if not exists admins_email_key on admins (lower(email));
create table if not exists posts (id uuid primary key default gen_random_uuid(), slug text unique not null, title text not null, excerpt text not null default '', content text not null, published boolean not null default false, published_at timestamptz, created_at timestamptz not null default now(), updated_at timestamptz not null default now());
create table if not exists messages (id uuid primary key default gen_random_uuid(), name text not null, email text not null, country text not null default '', company text not null default '', message text not null, read boolean not null default false, replied boolean not null default false, created_at timestamptz not null default now());
create index if not exists messages_created_idx on messages (created_at desc);
create table if not exists settings (key text primary key, value jsonb not null, updated_at timestamptz not null default now());
create table if not exists media (id uuid primary key default gen_random_uuid(), filename text, mime text not null, size integer, data bytea not null, created_at timestamptz not null default now());
-- Add another admin by hand (they sign in with the password you hash; or leave password_hash null and set it via the owner flow):
-- insert into admins (name, email, role) values ('Name', 'person@example.com', 'admin');
