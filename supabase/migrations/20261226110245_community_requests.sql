-- Community lodging requests. Additive and disabled by default.
-- No data from existing places or suggestions is modified.
begin;
create schema if not exists levocao_community_private;
revoke all on schema levocao_community_private from public, anon, authenticated;
create table if not exists levocao_community_private.settings (
 id boolean primary key default true check(id), enabled boolean not null default false
);
insert into levocao_community_private.settings(id,enabled) values(true,false) on conflict do nothing;
create table if not exists levocao_community_private.requests (
 id uuid primary key default gen_random_uuid(),
 owner_id uuid not null references auth.users(id) on delete cascade,
 zone text not null check(length(btrim(zone)) between 1 and 100),
 dogs text not null check(length(btrim(dogs)) between 1 and 100),
 conditions text[] not null default '{}' check(cardinality(conditions)<=8),
 dates text not null default '' check(length(dates)<=100),
 note text not null default '' check(length(note)<=600),
 share_story boolean not null default false,
 email_notice boolean not null default false,
 state text not null default 'pending' check(state in ('pending','open','closed','rejected','withdrawn')),
 created_at timestamptz not null default now(), seen_at timestamptz not null default now()
);
create table if not exists levocao_community_private.replies (
 id uuid primary key default gen_random_uuid(),
 request_id uuid not null references levocao_community_private.requests(id) on delete cascade,
 author_id uuid not null references auth.users(id) on delete cascade,
 kind text not null check(kind in ('community','operator')),
 place_id bigint references public.places(id) on delete set null,
 place_name text not null check(length(btrim(place_name)) between 1 and 160),
 city text not null default '' check(length(city)<=100),
 note text not null check(length(btrim(note)) between 1 and 500),
 state text not null default 'pending' check(state in ('pending','approved','rejected')),
 created_at timestamptz not null default now(), approved_at timestamptz,
 email_handled_at timestamptz
);
create index if not exists community_request_owner_created on levocao_community_private.requests(owner_id,created_at desc);
create index if not exists community_request_state_created on levocao_community_private.requests(state,created_at desc);
create index if not exists community_reply_request_state on levocao_community_private.replies(request_id,state,created_at);
create index if not exists community_reply_author_created on levocao_community_private.replies(author_id,created_at desc);
create index if not exists community_reply_place on levocao_community_private.replies(place_id);
alter table levocao_community_private.settings enable row level security;
alter table levocao_community_private.requests enable row level security;
alter table levocao_community_private.replies enable row level security;
revoke all on all tables in schema levocao_community_private from public,anon,authenticated;

-- Helpers never expose authentication IDs or email in public results.
create or replace function levocao_community_private.request_json(r levocao_community_private.requests, include_private boolean default false)
returns jsonb language sql stable set search_path = '' as $$
 select jsonb_build_object('id',r.id,'zone',r.zone,'dogs',r.dogs,'conditions',r.conditions,'dates',r.dates,'note',r.note,
  'state',r.state,'created_at',r.created_at,'replies',(select count(*) from levocao_community_private.replies x where x.request_id=r.id and x.state='approved'))
  || case when include_private then jsonb_build_object('share_story',r.share_story,'email_notice',r.email_notice,
      'unread',(select count(*) from levocao_community_private.replies x where x.request_id=r.id and x.state='approved' and x.approved_at>r.seen_at)) else '{}'::jsonb end;
$$;
revoke all on function levocao_community_private.request_json(levocao_community_private.requests,boolean) from public, anon, authenticated;

-- One narrowly scoped RPC; all operations are static queries. The privileged
-- implementation is outside the exposed API schema. The public wrapper is invoker.
create or replace function levocao_community_private.dispatch(action text, payload jsonb default '{}'::jsonb)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
 uid uuid := auth.uid();
 admin boolean := coalesce(auth.jwt()->'app_metadata'->>'role','')='admin';
 req levocao_community_private.requests%rowtype;
 rep levocao_community_private.replies%rowtype;
 conditions_in text[];
 rid uuid;
 pid bigint;
 name_in text;
 city_in text;
 state_in text;
 search_in text;
 page_offset integer;
 result jsonb;
begin
 if action='status' then
   return jsonb_build_object('enabled',(select enabled from levocao_community_private.settings where id));
 end if;
 if not coalesce((select enabled from levocao_community_private.settings where id),false) then
   raise exception 'Pedidos ainda não ativados' using errcode='55000';
 end if;
 if action='list' then
   return coalesce((select jsonb_agg(levocao_community_private.request_json(r,false) order by r.created_at desc)
      from (select * from levocao_community_private.requests where state='open' order by created_at desc limit 200) r),'[]'::jsonb);
 end if;
 if action='detail' then
   select * into req from levocao_community_private.requests where id=(payload->>'id')::uuid;
   if not found or req.state='withdrawn' or (req.state not in('open','closed') and not (admin or coalesce(uid=req.owner_id,false))) then
      raise exception 'Pedido indisponível' using errcode='P0002';
   end if;
   result := levocao_community_private.request_json(req,admin or coalesce(uid=req.owner_id,false))
      || jsonb_build_object('mine',coalesce(uid=req.owner_id,false),'responses',
         coalesce((select jsonb_agg(jsonb_build_object('id',x.id,'kind',x.kind,'place_id',case when p.is_active then p.id else null end,
           'place_name',x.place_name,'city',x.city,'note',x.note) order by x.approved_at)
           from levocao_community_private.replies x left join public.places p on p.id=x.place_id
           where x.request_id=req.id and x.state='approved'),'[]'::jsonb));
   return result;
 end if;
 -- Every other operation requires a verified email on an authenticated account.
 if uid is null or not exists(select 1 from auth.users u where u.id=uid and u.email_confirmed_at is not null) then
   raise exception 'Confirma o teu email para continuar' using errcode='42501';
 end if;
 if action in ('create','respond') and exists (
   select 1 from jsonb_each_text(payload) kv
   where kv.key in ('zone','dogs','dates','note','place_name','city') and kv.value ~*
   '(https?://|[^[:space:]@]+@[^[:space:]@]+[.][^[:space:]@]+|[0-9]{9,})'
 ) then raise exception 'Não incluas contactos pessoais ou links nos campos públicos' using errcode='22023'; end if;
 if action='mine' then
   return coalesce((select jsonb_agg(levocao_community_private.request_json(r,true) order by r.created_at desc)
     from (select * from levocao_community_private.requests where owner_id=uid and state<>'withdrawn' order by created_at desc limit 100) r),'[]'::jsonb);
 elsif action='create' then
   perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(uid::text,0));
   if (select count(*) from levocao_community_private.requests where owner_id=uid and created_at>now()-interval '24 hours')>=5 then
      raise exception 'Limite diário de pedidos atingido' using errcode='22023';
   end if;
   select coalesce(array_agg(value), '{}'::text[]) into conditions_in from jsonb_array_elements_text(coalesce(payload->'conditions','[]'::jsonb)) value;
   if cardinality(conditions_in)>8 or exists(select 1 from unnest(conditions_in) v where v not in
      ('Pode ficar no quarto','Espaço exterior vedado','Jardim privado e vedado','Aceita cães grandes','Piscina privada','Cão pode nadar na piscina','Perto da praia','Perto de trilhos')) then
      raise exception 'Condições inválidas' using errcode='22023';
   end if;
   insert into levocao_community_private.requests(owner_id,zone,dogs,conditions,dates,note,share_story,email_notice)
   values(uid,btrim(payload->>'zone'),btrim(payload->>'dogs'),conditions_in,coalesce(btrim(payload->>'dates'),''),
          coalesce(btrim(payload->>'note'),''),coalesce((payload->>'share_story')::boolean,false),coalesce((payload->>'email_notice')::boolean,false))
   returning * into req;
   return levocao_community_private.request_json(req,true);
 elsif action='respond' then
   rid := (payload->>'request_id')::uuid;
   select * into req from levocao_community_private.requests where id=rid for update;
   if not found or req.state<>'open' then raise exception 'O pedido já não está em aberto' using errcode='22023'; end if;
   if req.owner_id=uid then raise exception 'Não podes responder ao teu próprio pedido' using errcode='22023'; end if;
   perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(uid::text,1));
   if (select count(*) from levocao_community_private.replies where author_id=uid and created_at>now()-interval '24 hours')>=15 then
      raise exception 'Limite diário de respostas atingido' using errcode='22023';
   end if;
   pid := nullif(payload->>'place_id','')::bigint;
   if pid is not null then
      select p.name,p.city into name_in,city_in from public.places p where p.id=pid and p.is_active=true and p.type='Alojamento';
      if not found then raise exception 'Escolhe um alojamento ativo do Levocão' using errcode='22023'; end if;
   else name_in := btrim(payload->>'place_name'); city_in := btrim(payload->>'city'); end if;
   if coalesce(length(city_in),0)=0 then raise exception 'Indica a localidade' using errcode='22023'; end if;
   insert into levocao_community_private.replies(request_id,author_id,kind,place_id,place_name,city,note)
     values(rid,uid,payload->>'kind',pid,name_in,city_in,btrim(payload->>'note')) returning * into rep;
   return jsonb_build_object('id',rep.id,'state',rep.state);
 elsif action in ('seen','close','withdraw') then
   rid := (payload->>'id')::uuid;
   select * into req from levocao_community_private.requests where id=rid and owner_id=uid for update;
   if not found then raise exception 'Sem acesso ao pedido' using errcode='42501'; end if;
   if action='seen' then
      update levocao_community_private.requests set seen_at=now() where id=rid;
   elsif action='close' and req.state='open' then
      update levocao_community_private.requests set state='closed' where id=rid;
   elsif action='withdraw' and req.state in ('pending','open','closed','rejected') then
      update levocao_community_private.requests set state='withdrawn' where id=rid;
   else raise exception 'Operação indisponível' using errcode='22023'; end if;
   return jsonb_build_object('ok',true);
 end if;
 if not admin then raise exception 'Acesso reservado à administração' using errcode='42501'; end if;
 if action='admin_history' then
   state_in := coalesce(payload->>'state','');
   search_in := lower(left(btrim(coalesce(payload->>'search','')),100));
   page_offset := greatest(0,coalesce((payload->>'offset')::integer,0));
   if state_in not in ('','pending','open','closed','rejected','withdrawn') then
     raise exception 'Filtro de estado inválido' using errcode='22023';
   end if;
   -- No email, owner ID or other account identifiers: this is a private moderation archive.
   return (with matching as (
     select r.* from levocao_community_private.requests r
     where (state_in='' or r.state=state_in)
       and (search_in='' or strpos(lower(concat_ws(' ',r.zone,r.dogs,array_to_string(r.conditions,' '))),search_in)>0)
   ), page as (
     select * from matching order by created_at desc,id desc limit 25 offset page_offset
   )
   select jsonb_build_object('total',(select count(*) from matching),
     'requests',coalesce((select jsonb_agg(levocao_community_private.request_json(r,false) order by r.created_at desc,r.id desc)
       from levocao_community_private.requests r join page p on p.id=r.id),'[]'::jsonb)));
 elsif action='admin_history_detail' then
   rid := (payload->>'id')::uuid;
   page_offset := greatest(0,coalesce((payload->>'offset')::integer,0));
   select * into req from levocao_community_private.requests where id=rid;
   if not found then raise exception 'Pedido indisponível' using errcode='P0002'; end if;
   return jsonb_build_object('request',levocao_community_private.request_json(req,false),
     'total',(select count(*) from levocao_community_private.replies x where x.request_id=rid),
     'responses',coalesce((select jsonb_agg(jsonb_build_object(
       'id',x.id,'kind',x.kind,'place_name',x.place_name,'city',x.city,'note',x.note,
       'state',x.state,'created_at',x.created_at,'approved_at',x.approved_at) order by x.created_at desc,x.id desc)
       from (select * from levocao_community_private.replies where request_id=rid
         order by created_at desc,id desc limit 50 offset page_offset) x),'[]'::jsonb));
 elsif action='admin' then
   return jsonb_build_object(
      'requests',coalesce((select jsonb_agg(levocao_community_private.request_json(r,true) order by r.created_at desc)
        from (select * from levocao_community_private.requests where state in('pending','open','closed') order by created_at desc limit 200) r),'[]'::jsonb),
      'replies',coalesce((select jsonb_agg(jsonb_build_object('id',x.id,'request_id',x.request_id,'zone',q.zone,'request_state',q.state,
         'kind',x.kind,'place_id',x.place_id,'place_name',x.place_name,'city',x.city,'note',x.note) order by x.created_at)
        from levocao_community_private.replies x join levocao_community_private.requests q on q.id=x.request_id
        where x.state='pending' and q.state='open'),'[]'::jsonb),
      'notices',coalesce((select jsonb_agg(jsonb_build_object('id',x.id,'request_id',q.id,'zone',q.zone,'email',u.email))
        from levocao_community_private.replies x join levocao_community_private.requests q on q.id=x.request_id join auth.users u on u.id=q.owner_id
        where x.state='approved' and x.email_handled_at is null and q.email_notice and q.state='open' and u.email is not null),'[]'::jsonb));
 elsif action='moderate_request' then
   rid := (payload->>'id')::uuid; state_in := payload->>'state';
   update levocao_community_private.requests set state=state_in where id=rid and
      ((state='pending' and state_in in('open','rejected')) or (state in('open','closed') and state_in='rejected'));
   if not found then raise exception 'O estado do pedido mudou' using errcode='22023'; end if;
   return jsonb_build_object('ok',true);
 elsif action='moderate_reply' then
   rid := (payload->>'id')::uuid; state_in := payload->>'state';
   if state_in not in('approved','rejected') then raise exception 'Estado inválido' using errcode='22023'; end if;
   select * into rep from levocao_community_private.replies where id=rid;
   if not found then raise exception 'Resposta indisponível' using errcode='P0002'; end if;
   select * into req from levocao_community_private.requests where id=rep.request_id for update;
   if state_in='approved' and req.state<>'open' then raise exception 'O pedido já não está em aberto' using errcode='22023'; end if;
   update levocao_community_private.replies set state=state_in,approved_at=case when state_in='approved' then now() else null end
      where id=rid and ((state='pending') or (state='approved' and state_in='rejected'));
   if not found then raise exception 'O estado da resposta mudou' using errcode='22023'; end if;
   return jsonb_build_object('ok',true);
 elsif action='email_handled' then
   update levocao_community_private.replies x set email_handled_at=now()
      from levocao_community_private.requests q where x.id=(payload->>'id')::uuid and x.request_id=q.id and q.email_notice and x.state='approved';
   if not found then raise exception 'Aviso indisponível' using errcode='22023'; end if;
   return jsonb_build_object('ok',true);
 end if;
 raise exception 'Operação desconhecida' using errcode='22023';
end;
$$;
revoke all on function levocao_community_private.dispatch(text,jsonb) from public,anon,authenticated;
grant usage on schema levocao_community_private to anon,authenticated;
grant execute on function levocao_community_private.dispatch(text,jsonb) to anon,authenticated;
create or replace function public.community_requests_dispatch(action text,payload jsonb default '{}'::jsonb)
returns jsonb language sql security invoker set search_path='' as $$
 select levocao_community_private.dispatch(action,payload)
$$;
revoke all on function public.community_requests_dispatch(text,jsonb) from public,anon,authenticated;
grant execute on function public.community_requests_dispatch(text,jsonb) to anon,authenticated;
commit;
