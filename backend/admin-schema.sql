-- All writes go through the authenticated Edge Function; no direct client access.
create table public.ganlu_admin_credentials (id boolean primary key default true check(id), password_hash text not null);
create table public.ganlu_admin_sessions (token_hash text primary key, expires_at timestamptz not null);
create table public.ganlu_admin_attempts (bucket text primary key, started_at timestamptz not null, attempts integer not null);
create table public.ganlu_admin_catalog (id boolean primary key default true check(id), revision integer not null default 0, routes jsonb not null default '[]', updated_at timestamptz not null default now());
insert into public.ganlu_admin_catalog(id) values(true);
create table public.ganlu_admin_versions (revision integer primary key, routes jsonb not null, summary text not null, created_at timestamptz not null default now());
insert into public.ganlu_admin_versions(revision,routes,summary) values(0,'[]','后台启用前的原始版本');
create table public.ganlu_admin_documents (id uuid primary key default gen_random_uuid(), name text not null, mime text not null, size integer not null, body text not null, extracted_text text not null, created_at timestamptz not null default now());
create table public.ganlu_admin_drafts (id text primary key, payload jsonb not null, updated_at timestamptz not null default now());
alter table public.ganlu_admin_credentials enable row level security;
alter table public.ganlu_admin_sessions enable row level security;
alter table public.ganlu_admin_attempts enable row level security;
alter table public.ganlu_admin_catalog enable row level security;
alter table public.ganlu_admin_versions enable row level security;
alter table public.ganlu_admin_documents enable row level security;
alter table public.ganlu_admin_drafts enable row level security;
revoke all on public.ganlu_admin_credentials,public.ganlu_admin_sessions,public.ganlu_admin_attempts,public.ganlu_admin_catalog,public.ganlu_admin_versions,public.ganlu_admin_documents,public.ganlu_admin_drafts from public,anon,authenticated;
grant all on public.ganlu_admin_credentials,public.ganlu_admin_sessions,public.ganlu_admin_attempts,public.ganlu_admin_catalog,public.ganlu_admin_versions,public.ganlu_admin_documents,public.ganlu_admin_drafts to service_role;
create or replace function public.ganlu_admin_login(pass text, ip_hash text) returns jsonb language plpgsql security invoker set search_path = public, extensions as $$
declare k text; a public.ganlu_admin_attempts; tok text; hash text;
begin
 -- Serialize login attempts to prevent concurrent brute-force bypass.
 perform pg_advisory_xact_lock(1943150315);
 delete from public.ganlu_admin_sessions where expires_at < now();
 delete from public.ganlu_admin_attempts where started_at < now()-interval '1 day';
 foreach k in array array['global',ip_hash] loop
  insert into public.ganlu_admin_attempts values(k,now(),0) on conflict do nothing;
  select * into a from public.ganlu_admin_attempts where bucket=k for update;
  if a.started_at < now()-interval '15 minutes' then update public.ganlu_admin_attempts set started_at=now(),attempts=0 where bucket=k; a.attempts:=0; end if;
  if a.attempts >= (case when k='global' then 30 else 5 end) then return jsonb_build_object('error','尝试次数过多，请15分钟后再试','status',429); end if;
 end loop;
 update public.ganlu_admin_attempts set attempts=attempts+1 where bucket in ('global',ip_hash);
 select password_hash into hash from public.ganlu_admin_credentials where id=true;
 if hash is null or length(pass)>128 or crypt(pass,hash)<>hash then return jsonb_build_object('error','密码不正确','status',401); end if;
 tok:=encode(gen_random_bytes(32),'hex');
 insert into public.ganlu_admin_sessions values(encode(digest(tok,'sha256'),'hex'),now()+interval '8 hours');
 return jsonb_build_object('token',tok,'expiresAt',now()+interval '8 hours');
end $$;
revoke all on function public.ganlu_admin_login(text,text) from public,anon,authenticated;
grant execute on function public.ganlu_admin_login(text,text) to service_role;
create or replace function public.ganlu_admin_publish(expected_revision integer, next_routes jsonb, change_summary text) returns jsonb language plpgsql security invoker set search_path = public as $$
declare c public.ganlu_admin_catalog;
begin
 select * into c from public.ganlu_admin_catalog where id=true for update;
 if c.revision<>expected_revision then return jsonb_build_object('error','其他管理员已更新，请重新加载后核对再发布','status',409); end if;
 if jsonb_typeof(next_routes)<>'array' or jsonb_array_length(next_routes)>300 then raise exception 'invalid routes'; end if;
 update public.ganlu_admin_catalog set revision=c.revision+1,routes=next_routes,updated_at=now() where id=true;
 insert into public.ganlu_admin_versions(revision,routes,summary) values(c.revision+1,next_routes,left(change_summary,200));
 return jsonb_build_object('revision',c.revision+1,'routes',next_routes);
end $$;
revoke all on function public.ganlu_admin_publish(integer,jsonb,text) from public,anon,authenticated;
grant execute on function public.ganlu_admin_publish(integer,jsonb,text) to service_role;
