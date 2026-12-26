const assert=require('node:assert/strict');
const fs=require('node:fs');
(async()=>{
 const {PGlite}=await import(process.env.COMMUNITY_TEST_DEPS?process.env.COMMUNITY_TEST_DEPS+'/@electric-sql/pglite/dist/index.js':'@electric-sql/pglite');
 const db=new PGlite();await db.waitReady;
 await db.exec(`create role anon; create role authenticated; create schema auth;
 create table auth.users(id uuid primary key,email text,email_confirmed_at timestamptz);
 create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('app.uid',true),'')::uuid $$;
 create function auth.jwt() returns jsonb language sql stable as $$ select coalesce(nullif(current_setting('app.jwt',true),''),'{}')::jsonb $$;
 create table public.places(id bigint primary key,name text,city text,type text,is_active boolean);
 insert into public.places values(1,'Casa de teste','Porto','Alojamento',true),(2,'Café','Lisboa','Comer & Beber',true),(3,'Inativo','Porto','Alojamento',false);
 insert into auth.users values ('00000000-0000-0000-0000-000000000001','author@example.invalid',now()),('00000000-0000-0000-0000-000000000002','responder@example.invalid',now()),('00000000-0000-0000-0000-000000000003','admin@example.invalid',now()),('00000000-0000-0000-0000-000000000004','unverified@example.invalid',null);`);
 const uid=n=>'00000000-0000-0000-0000-00000000000'+n;
 async function who(n,admin=false){await db.exec('reset role'); await db.query("select set_config('app.uid',$1,false),set_config('app.jwt',$2,false)",[n?uid(n):'',JSON.stringify(admin?{app_metadata:{role:'admin'}}:{})]);await db.exec('set role '+(n?'authenticated':'anon'));}
 async function rpc(action,payload={}){return (await db.query('select public.community_requests_dispatch($1,$2::jsonb) as result',[action,JSON.stringify(payload)])).rows[0].result;}
 await db.exec(fs.readFileSync(__dirname+'/../supabase/migrations/20261226110245_community_requests.sql','utf8'));
 await who(0);assert.deepEqual(await rpc('status'),{enabled:false});await assert.rejects(rpc('list'));
 await db.exec('reset role; update levocao_community_private.settings set enabled=true');
 await who(0);assert.deepEqual(await rpc('list'),[]);await assert.rejects(rpc('create',{zone:'x',dogs:'x'}));await assert.rejects(db.query('select * from levocao_community_private.requests'));
 await who(4);await assert.rejects(rpc('create',{zone:'x',dogs:'x'}));
 await who(1);await assert.rejects(rpc('create',{zone:'Porto',dogs:'2 cães',note:'nome@example.invalid'}));const request=await rpc('create',{zone:'Porto',dogs:'2 cães',conditions:['Jardim privado e vedado'],dates:'janeiro',share_story:true,email_notice:true});
 assert.equal(request.state,'pending');const id=request.id;assert.equal((await rpc('mine')).length,1);await assert.rejects(rpc('admin'));await assert.rejects(rpc('moderate_request',{id,state:'open'}));
 await who(0);assert.deepEqual(await rpc('list'),[]);await assert.rejects(rpc('detail',{id}));
 await who(3,true);const queue=await rpc('admin');assert.equal(queue.requests.length,1);await rpc('moderate_request',{id,state:'open'});
 await who(0);const list=await rpc('list');assert.equal(list.length,1);assert.equal(list[0].email_notice,undefined);assert.equal(list[0].owner_id,undefined);assert.equal(list[0].share_story,undefined);
 await who(2);await assert.rejects(rpc('close',{id}));await assert.rejects(rpc('respond',{request_id:id,kind:'operator',place_id:2,note:'Wrong category'}));await assert.rejects(rpc('respond',{request_id:id,kind:'operator',place_id:3,note:'Inactive'}));
 const reply=await rpc('respond',{request_id:id,kind:'operator',place_id:1,note:'Recebemos dois cães.'});assert.equal(reply.state,'pending');await assert.rejects(rpc('moderate_reply',{id:reply.id,state:'approved'}));
 await who(0);assert.equal((await rpc('detail',{id})).responses.length,0);
 await who(3,true);assert.equal((await rpc('admin')).replies.length,1);await rpc('moderate_reply',{id:reply.id,state:'approved'});assert.equal((await rpc('admin')).notices[0].email,'author@example.invalid');await rpc('email_handled',{id:reply.id});assert.deepEqual((await rpc('admin')).notices,[]);
 await who(0);const detail=await rpc('detail',{id});assert.equal(detail.responses.length,1);assert.equal(detail.responses[0].place_name,'Casa de teste');assert.equal(detail.responses[0].author_id,undefined);assert.equal(detail.mine,false);
 await who(1);assert.equal((await rpc('mine'))[0].unread,1);await rpc('seen',{id});assert.equal((await rpc('mine'))[0].unread,0);await rpc('close',{id});
 await who(2);await assert.rejects(rpc('respond',{request_id:id,kind:'operator',place_id:1,note:'Closed'}));
 await who(0);assert.deepEqual(await rpc('list'),[]);assert.equal((await rpc('detail',{id})).state,'closed');
 await who(1);await rpc('withdraw',{id});await who(0);await assert.rejects(rpc('detail',{id}));
 console.log('SQL: migrated locally; auth, moderation, data minimisation, notices, closing, withdrawing and table permissions PASS');await db.close();
})().catch(e=>{console.error(e);process.exit(1)});
