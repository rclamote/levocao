begin;

-- Keep contact values outside the publicly readable suggestions table.
-- The two incoming columns are scrubbed by a BEFORE INSERT trigger;
-- the CHECK constraints also prevent storing them via an update.
alter table public.suggestions
  add column contact_email text,
  add column contact_whatsapp text,
  add constraint suggestions_no_inline_contact check (contact_email is null and contact_whatsapp is null);
alter table public.place_change_reports
  add column contact_email text,
  add column contact_whatsapp text,
  add constraint change_reports_no_inline_contact check (contact_email is null and contact_whatsapp is null);

create table public.contribution_contacts (
  suggestion_id bigint unique references public.suggestions(id)
    on delete cascade deferrable initially deferred,
  change_report_id bigint unique references public.place_change_reports(id)
    on delete cascade deferrable initially deferred,
  email text,
  whatsapp text,
  constraint contribution_contact_has_parent check (num_nonnulls(suggestion_id, change_report_id) = 1),
  constraint contribution_contact_has_value check (num_nonnulls(email, whatsapp) > 0),
  constraint contribution_contact_valid_email check (
    email is null or (char_length(email) between 3 and 254 and email ~ '^[^[:space:]@]+@[^[:space:]@]+$')
  ),
  constraint contribution_contact_valid_whatsapp check (whatsapp is null or whatsapp ~ '^[+][1-9][0-9]{7,14}$')
);
alter table public.contribution_contacts enable row level security;
revoke all on public.contribution_contacts from public, anon, authenticated;
grant select on public.contribution_contacts to authenticated;
create policy contribution_contacts_admin_read on public.contribution_contacts
  for select to authenticated
  using ((select auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

-- A non-exposed schema and no EXECUTE grants: only these two named triggers
-- can transfer contact data. The original submitter's RLS/constraints still
-- govern the parent insert. If it fails, its contact insert rolls back too.
create schema if not exists levocao_private;
revoke all on schema levocao_private from public, anon, authenticated;

create function levocao_private.capture_contribution_contact()
returns trigger language plpgsql security definer set search_path = ''
as $$
declare
  addr text;
  phone text;
begin
  if tg_table_schema <> 'public' or tg_op <> 'INSERT' or tg_when <> 'BEFORE'
    or tg_table_name not in ('suggestions', 'place_change_reports') then
    raise exception 'Invalid contribution trigger';
  end if;
  addr := nullif(pg_catalog.btrim(new.contact_email), '');
  phone := nullif(pg_catalog.btrim(new.contact_whatsapp), '');
  new.contact_email := null;
  new.contact_whatsapp := null;

  if addr is null and phone is null then
    return new;
  end if;
  if new.status is distinct from 'pending' or new.id is null then
    raise exception 'Contact requires a new pending contribution';
  end if;

  if tg_table_name = 'suggestions' then
    insert into public.contribution_contacts (suggestion_id, email, whatsapp) values (new.id, addr, phone);
  else
    insert into public.contribution_contacts (change_report_id, email, whatsapp) values (new.id, addr, phone);
  end if;
  return new;
end;
$$;
revoke all on function levocao_private.capture_contribution_contact() from public, anon, authenticated;

create trigger capture_suggestion_contact before insert on public.suggestions
  for each row execute function levocao_private.capture_contribution_contact();
create trigger capture_change_report_contact before insert on public.place_change_reports
  for each row execute function levocao_private.capture_contribution_contact();

-- The preview can display the optional fields without collecting contacts
-- unless the database containing these protections is actually connected.
create function public.contribution_contacts_enabled()
returns boolean language sql stable security invoker set search_path = ''
as $$ select true $$;
revoke all on function public.contribution_contacts_enabled() from public;
grant execute on function public.contribution_contacts_enabled() to anon, authenticated;

commit;
