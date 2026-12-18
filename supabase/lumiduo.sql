-- Tables isolées. Les clients n'ont aucun droit direct, y compris en lecture.
create table public.lumiduo_rooms(
 code text primary key check(code ~ '^[A-Z2-9]{6}$'),
 topic uuid not null default gen_random_uuid(),
 host_key bytea not null, guest_key bytea,
 avatar integer not null check(avatar in(0,1)),
 current_level integer not null default 1,
 unlocked integer not null default 1
);
create table public.lumiduo_scores(
 room text references public.lumiduo_rooms(code) on delete cascade,
 stage integer not null check(stage>0),
 star boolean not null,
 seconds real not null check(seconds>0 and seconds<864000),
 primary key(room,stage)
);
alter table public.lumiduo_rooms enable row level security;
alter table public.lumiduo_scores enable row level security;
revoke all on public.lumiduo_rooms,public.lumiduo_scores from public,anon,authenticated;

-- Le secret individuel de 256 bits reste sur l'appareil. Le code donne
-- le droit de prendre la seconde place une seule fois.
create function public.lumiduo_enter(pin text,secret text,creating boolean,skin integer)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
 r public.lumiduo_rooms;
 k bytea:=sha256(convert_to(secret,'UTF8'));
 scores jsonb;
begin
 if secret is null or secret !~ '^[a-f0-9]{64}$' then raise exception 'Secret invalide'; end if;
 if creating then
  insert into public.lumiduo_rooms(code,host_key,avatar) values(pin,k,skin);
 end if;
 select * into r from public.lumiduo_rooms where code=pin for update;
 if not found then raise exception 'Salon introuvable'; end if;
 if r.host_key<>k then
   if r.guest_key is null then
     update public.lumiduo_rooms set guest_key=k where code=pin;
   elsif r.guest_key<>k then raise exception 'Salon complet'; end if;
 end if;
 select jsonb_object_agg(stage,jsonb_build_object('star',star,'seconds',seconds)) into scores
 from public.lumiduo_scores where room=pin;
 return jsonb_build_object('host',r.host_key=k,'topic',r.topic,'avatar',r.avatar,
 'level',r.current_level,'unlocked',r.unlocked,'scores',coalesce(scores,'{}'::jsonb));
end $$;

create function public.lumiduo_save(pin text,secret text,stage_id integer,won boolean,bonus boolean,duration real)
returns void language plpgsql security definer set search_path='' as $$
declare r public.lumiduo_rooms;
begin
 select * into r from public.lumiduo_rooms where code=pin and host_key=sha256(convert_to(secret,'UTF8')) for update;
 if not found or stage_id<1 or stage_id>r.unlocked or stage_id>20 then raise exception 'Niveau non autorisé'; end if;
 if won then
   if r.guest_key is null then raise exception 'Duo incomplet'; end if;
   insert into public.lumiduo_scores as s values(pin,stage_id,bonus,duration)
   on conflict(room,stage) do update set star=s.star or excluded.star,seconds=least(s.seconds,excluded.seconds);
 end if;
 update public.lumiduo_rooms set current_level=least(20,stage_id+case when won then 1 else 0 end),
 unlocked=greatest(unlocked,least(20,stage_id+case when won then 1 else 0 end)) where code=pin;
end $$;
revoke execute on function public.lumiduo_enter(text,text,boolean,integer),public.lumiduo_save(text,text,integer,boolean,boolean,real) from public;
grant execute on function public.lumiduo_enter(text,text,boolean,integer),public.lumiduo_save(text,text,integer,boolean,boolean,real) to anon,authenticated;
