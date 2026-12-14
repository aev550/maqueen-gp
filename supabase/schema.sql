-- Autódromo Maqueen GP — PostgreSQL/Supabase schema
-- Run once in Supabase Dashboard > SQL Editor. All exposed tables use RLS.

create extension if not exists pgcrypto with schema extensions;

create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 80),
  owner_admin_id uuid references auth.users(id) on delete set null,
  parent_project_id uuid references public.projects(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  role text not null check (role in ('admin','student')),
  project_id uuid references public.projects(id) on delete cascade,
  username text unique,
  student_number text,
  name text not null default '',
  is_super boolean not null default false,
  created_at timestamptz not null default now(),
  check ((role = 'admin' and username is not null and student_number is null) or
         (role = 'student' and student_number is not null and username is null))
);
create unique index if not exists profiles_student_number_unique on public.profiles(student_number) where role = 'student';

create table if not exists public.students (
  id uuid primary key references public.profiles(id) on delete cascade,
  project_id uuid not null references public.projects(id) on delete cascade,
  owner_admin_id uuid references auth.users(id) on delete set null,
  number text not null check (char_length(number) between 1 and 20),
  name text not null default '',
  share text not null default 'private' check (share in ('private','all','some')),
  shared_with uuid[] not null default '{}',
  linked_projects uuid[] not null default '{}',
  created_at timestamptz not null default now(),
  unique(project_id, number)
);

create table if not exists public.quizzes (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  owner_admin_id uuid references auth.users(id) on delete set null,
  title text not null check (char_length(title) between 1 and 100),
  description text not null default '',
  race_name text not null default '',
  theme text not null default 'autodromo' check (theme in ('autodromo','escalada','espaco','regata')),
  questions jsonb not null default '[]'::jsonb check (jsonb_typeof(questions) = 'array'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.races (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  quiz_id uuid references public.quizzes(id) on delete set null,
  owner_admin_id uuid references auth.users(id) on delete set null,
  quiz_title text not null,
  race_name text not null default 'Grande Prémio',
  theme text not null default 'autodromo' check (theme in ('autodromo','escalada','espaco','regata')),
  questions jsonb not null check (jsonb_typeof(questions) = 'array'),
  status text not null default 'lobby' check (status in ('lobby','running','finished','closed')),
  created_at timestamptz not null default now(),
  started_at timestamptz,
  finished_at timestamptz
);

create table if not exists public.race_players (
  id uuid primary key default gen_random_uuid(),
  race_id uuid not null references public.races(id) on delete cascade,
  student_id uuid not null references public.students(id) on delete cascade,
  student_number text not null,
  display_name text not null check (char_length(display_name) between 1 and 20),
  color text not null check (color in ('red','blue','emerald','amber','purple','cyan','pink','orange')),
  score integer not null default 0,
  answered integer not null default 0,
  correct integer not null default 0,
  total_time double precision not null default 0,
  current_index integer not null default 0,
  question_started_at timestamptz,
  finished boolean not null default false,
  finished_at timestamptz,
  last_correct boolean,
  joined_at timestamptz not null default now(),
  unique(race_id, student_id)
);

create index if not exists students_project_idx on public.students(project_id);
create index if not exists quizzes_project_idx on public.quizzes(project_id, created_at desc);
create index if not exists races_owner_status_idx on public.races(owner_admin_id, status, created_at desc);
create index if not exists race_players_race_idx on public.race_players(race_id, joined_at);

create or replace function public.my_role() returns text
language sql stable security definer set search_path = public, auth, pg_temp
as $$ select role from public.profiles where id = auth.uid() $$;

create or replace function public.my_project_id() returns uuid
language sql stable security definer set search_path = public, auth, pg_temp
as $$ select project_id from public.profiles where id = auth.uid() $$;

create or replace function public.is_super_admin() returns boolean
language sql stable security definer set search_path = public, auth, pg_temp
as $$ select coalesce((select is_super from public.profiles where id = auth.uid()), false) $$;

create or replace function public.is_project_owner(p_project_id uuid) returns boolean
language sql stable security definer set search_path = public, auth, pg_temp
as $$ select exists(select 1 from public.projects where id = p_project_id and owner_admin_id = auth.uid()) $$;

create or replace function public.can_admin_see_student(p_student_id uuid) returns boolean
language sql stable security definer set search_path = public, auth, pg_temp
as $$
  select exists (
    select 1 from public.students s
    where s.id = p_student_id and public.my_role() = 'admin'
      and (s.project_id = public.my_project_id() and
           (s.owner_admin_id = auth.uid() or s.share = 'all' or
            (s.share = 'some' and auth.uid() = any(s.shared_with)))
           or public.my_project_id() = any(s.linked_projects))
  )
$$;

create or replace function public.can_student_join(p_student_id uuid, p_admin_id uuid) returns boolean
language sql stable security definer set search_path = public, auth, pg_temp
as $$
  select exists (
    select 1 from public.students s join public.profiles a on a.id = p_admin_id and a.role = 'admin'
    where s.id = p_student_id and s.project_id = a.project_id
      and (s.owner_admin_id = a.id or s.share = 'all' or
           (s.share = 'some' and a.id = any(s.shared_with)) or a.project_id = any(s.linked_projects))
  )
$$;

alter table public.projects enable row level security;
alter table public.profiles enable row level security;
alter table public.students enable row level security;
alter table public.quizzes enable row level security;
alter table public.races enable row level security;
alter table public.race_players enable row level security;

drop policy if exists projects_read on public.projects;
create policy projects_read on public.projects for select to authenticated
  using (id = public.my_project_id() or public.is_super_admin());

drop policy if exists profiles_read on public.profiles;
create policy profiles_read on public.profiles for select to authenticated
  using (id = auth.uid() or (public.my_role() = 'admin' and project_id = public.my_project_id()) or public.is_super_admin());

drop policy if exists students_read on public.students;
create policy students_read on public.students for select to authenticated
  using (id = auth.uid() or public.can_admin_see_student(id) or public.is_super_admin());
drop policy if exists students_update on public.students;
create policy students_update on public.students for update to authenticated
  using (owner_admin_id = auth.uid() or public.is_project_owner(project_id) or public.is_super_admin())
  with check (owner_admin_id = auth.uid() or public.is_project_owner(project_id) or public.is_super_admin());
drop policy if exists students_delete on public.students;
create policy students_delete on public.students for delete to authenticated
  using (owner_admin_id = auth.uid() or public.is_project_owner(project_id) or public.is_super_admin());

drop policy if exists quizzes_project_access on public.quizzes;
create policy quizzes_project_access on public.quizzes for all to authenticated
  using ((public.my_role() = 'admin' and project_id = public.my_project_id()) or public.is_super_admin())
  with check ((public.my_role() = 'admin' and project_id = public.my_project_id()) or public.is_super_admin());

-- Never expose race.questions directly to students: each question contains correct_index.
drop policy if exists races_admin_read on public.races;
create policy races_admin_read on public.races for select to authenticated
  using ((public.my_role() = 'admin' and owner_admin_id = auth.uid()) or public.is_super_admin());

drop policy if exists race_players_read on public.race_players;
create policy race_players_read on public.race_players for select to authenticated
  using (student_id = auth.uid() or exists (
    select 1 from public.races r where r.id = race_id and r.owner_admin_id = auth.uid()
  ) or public.is_super_admin());

create or replace function public.list_open_races()
returns table(race_id uuid, race_name text, quiz_title text, theme text, status text, admin_name text, joined boolean)
language plpgsql stable security definer set search_path = public, auth, pg_temp
as $$
begin
  if auth.uid() is null or public.my_role() <> 'student' then raise exception 'Apenas alunos autenticados'; end if;
  return query
    select r.id, r.race_name, r.quiz_title, r.theme, r.status, coalesce(a.name,''),
      exists(select 1 from public.race_players rp where rp.race_id=r.id and rp.student_id=auth.uid())
    from public.races r left join public.profiles a on a.id=r.owner_admin_id
    where r.status in ('lobby','running','finished')
      and (public.can_student_join(auth.uid(), r.owner_admin_id) or
           exists(select 1 from public.race_players rp where rp.race_id=r.id and rp.student_id=auth.uid()))
    order by r.created_at desc;
end $$;

create or replace function public.play_state(p_race_id uuid default null) returns jsonb
language plpgsql security definer set search_path = public, auth, pg_temp
as $$
declare r public.races%rowtype; p public.race_players%rowtype; q jsonb; elapsed numeric; joined_now boolean;
begin
  if auth.uid() is null or public.my_role() <> 'student' then raise exception 'Apenas alunos autenticados'; end if;
  select rr.* into r from public.races rr
    where (p_race_id is null or rr.id=p_race_id) and rr.status in ('lobby','running','finished')
      and (public.can_student_join(auth.uid(), rr.owner_admin_id) or exists(
        select 1 from public.race_players rp where rp.race_id=rr.id and rp.student_id=auth.uid()))
    order by rr.created_at desc limit 1;
  if r.id is null then return jsonb_build_object('race_status','none'); end if;
  select rp.* into p from public.race_players rp where rp.race_id=r.id and rp.student_id=auth.uid();
  joined_now := p.id is not null;
  if not joined_now and r.status='finished' then return jsonb_build_object('race_status','none'); end if;
  if joined_now and r.status='running' and not p.finished and p.question_started_at is null then
    update public.race_players set question_started_at=now() where id=p.id returning * into p;
  end if;
  elapsed := case when p.question_started_at is null then 0 else greatest(0,extract(epoch from (now()-p.question_started_at))) end;
  q := null;
  if joined_now and r.status='running' and not p.finished and p.current_index < jsonb_array_length(r.questions) then
    q := jsonb_build_object('index',p.current_index,
      'text',r.questions->p.current_index->>'text',
      'options',r.questions->p.current_index->'options',
      'time_left',greatest(0,20-elapsed), 'time_limit',20);
  end if;
  return jsonb_build_object(
    'race_id',r.id,'race_status',r.status,'race_name',r.race_name,'quiz_title',r.quiz_title,'theme',r.theme,
    'total_questions',jsonb_array_length(r.questions),'joined',joined_now,'question',q,
    'me',case when joined_now then jsonb_build_object('id',p.id,'display_name',p.display_name,'color',p.color,
      'score',p.score,'answered',p.answered,'correct',p.correct,'finished',p.finished) else null end,
    'cars',coalesce((select jsonb_agg(jsonb_build_object('id',rp.id,'display_name',rp.display_name,'color',rp.color,
      'score',rp.score,'progress',case when jsonb_array_length(r.questions)=0 then 0 else least(1,rp.score::numeric/(jsonb_array_length(r.questions)*200)) end,
      'finished',rp.finished,'is_me',rp.student_id=auth.uid(),'last_correct',rp.last_correct)
      order by rp.joined_at) from public.race_players rp where rp.race_id=r.id),'[]'::jsonb),
    'taken_colors',coalesce((select jsonb_agg(rp.color) from public.race_players rp where rp.race_id=r.id and rp.student_id<>auth.uid()),'[]'::jsonb)
  );
end $$;

create or replace function public.open_race(p_quiz_id uuid) returns uuid
language plpgsql security definer set search_path = public, auth, pg_temp
as $$
declare q public.quizzes%rowtype; new_race uuid;
begin
  if public.my_role()<>'admin' then raise exception 'Apenas administradores'; end if;
  select * into q from public.quizzes where id=p_quiz_id and project_id=public.my_project_id();
  if q.id is null then raise exception 'Jogo não encontrado'; end if;
  if jsonb_array_length(q.questions)=0 then raise exception 'Este jogo ainda não tem perguntas'; end if;
  update public.races set status='closed' where project_id=q.project_id and status in ('lobby','running','finished');
  insert into public.races(project_id,quiz_id,owner_admin_id,quiz_title,race_name,theme,questions,status)
  values(q.project_id,q.id,auth.uid(),q.title,coalesce(nullif(trim(q.race_name),''),'Grande Prémio'),q.theme,q.questions,'lobby') returning id into new_race;
  return new_race;
end $$;

create or replace function public.start_race(p_race_id uuid) returns void
language plpgsql security definer set search_path = public, auth, pg_temp
as $$
begin
  update public.races set status='running',started_at=now(),finished_at=null
  where id=p_race_id and owner_admin_id=auth.uid() and status='lobby';
  if not found then raise exception 'Não foi possível iniciar esta corrida'; end if;
end $$;

create or replace function public.finish_race(p_race_id uuid) returns void
language plpgsql security definer set search_path = public, auth, pg_temp
as $$
begin
  update public.races set status='finished',finished_at=now()
  where id=p_race_id and owner_admin_id=auth.uid() and status in ('lobby','running');
  if not found then raise exception 'Corrida não encontrada'; end if;
end $$;

create or replace function public.close_race(p_race_id uuid) returns void
language plpgsql security definer set search_path = public, auth, pg_temp
as $$
begin
  update public.races set status='closed' where id=p_race_id and owner_admin_id=auth.uid();
  if not found then raise exception 'Corrida não encontrada'; end if;
end $$;

create or replace function public.restart_race(p_race_id uuid) returns void
language plpgsql security definer set search_path = public, auth, pg_temp
as $$
declare r public.races%rowtype; q public.quizzes%rowtype;
begin
  select * into r from public.races where id=p_race_id and owner_admin_id=auth.uid();
  if r.id is null then raise exception 'Corrida não encontrada'; end if;
  select * into q from public.quizzes where id=r.quiz_id and project_id=r.project_id;
  if q.id is not null and jsonb_array_length(q.questions)>0 then
    update public.races set questions=q.questions,quiz_title=q.title,race_name=coalesce(nullif(trim(q.race_name),''),'Grande Prémio'),theme=q.theme where id=r.id;
  end if;
  update public.race_players set score=0,answered=0,correct=0,total_time=0,current_index=0,
    question_started_at=null,finished=false,finished_at=null,last_correct=null where race_id=r.id;
  update public.races set status='lobby',started_at=null,finished_at=null where id=r.id;
end $$;

create or replace function public.join_race(p_race_id uuid,p_display_name text,p_color text) returns void
language plpgsql security definer set search_path = public, auth, pg_temp
as $$
declare s public.students%rowtype; r public.races%rowtype; existing public.race_players%rowtype;
begin
  if public.my_role()<>'student' then raise exception 'Apenas alunos autenticados'; end if;
  if char_length(trim(p_display_name)) not between 1 and 20 then raise exception 'O nome deve ter entre 1 e 20 caracteres'; end if;
  if p_color not in ('red','blue','emerald','amber','purple','cyan','pink','orange') then raise exception 'Cor inválida'; end if;
  select * into s from public.students where id=auth.uid();
  select * into r from public.races where id=p_race_id and status in ('lobby','running');
  if r.id is null or not public.can_student_join(auth.uid(),r.owner_admin_id) then raise exception 'Corrida não disponível'; end if;
  if exists(select 1 from public.race_players where race_id=r.id and color=p_color and student_id<>auth.uid()) then raise exception 'Essa cor já foi escolhida'; end if;
  select * into existing from public.race_players where race_id=r.id and student_id=auth.uid();
  if existing.id is null then
    insert into public.race_players(race_id,student_id,student_number,display_name,color)
    values(r.id,auth.uid(),s.number,trim(p_display_name),p_color);
  else
    update public.race_players set display_name=trim(p_display_name),color=p_color where id=existing.id;
  end if;
end $$;

create or replace function public.answer_question(p_race_id uuid,p_question_index integer,p_option_index integer) returns jsonb
language plpgsql security definer set search_path = public, auth, pg_temp
as $$
declare r public.races%rowtype; p public.race_players%rowtype; q jsonb; elapsed numeric; is_correct boolean; points integer; did_finish boolean;
begin
  select * into r from public.races where id=p_race_id and status='running';
  if r.id is null then raise exception 'A corrida não está a decorrer'; end if;
  select * into p from public.race_players where race_id=r.id and student_id=auth.uid();
  if p.id is null then raise exception 'Ainda não entraste na corrida'; end if;
  if p.finished or p.current_index<>p_question_index then raise exception 'Pergunta já respondida'; end if;
  q := r.questions->p.current_index;
  if q is null then raise exception 'Pergunta não encontrada'; end if;
  elapsed := least(20,greatest(0,extract(epoch from (now()-coalesce(p.question_started_at,now())))));
  is_correct := p_option_index>=0 and p_option_index=(q->>'correct_index')::integer and elapsed<20;
  points := case when is_correct then 100+round(100*greatest(0,1-elapsed/20))::integer else 0 end;
  did_finish := p.current_index+1 >= jsonb_array_length(r.questions);
  update public.race_players set score=score+points,answered=answered+1,correct=correct+case when is_correct then 1 else 0 end,
    total_time=total_time+elapsed,current_index=current_index+1,question_started_at=null,
    finished=did_finish,finished_at=case when did_finish then now() else null end,last_correct=is_correct where id=p.id;
  if did_finish and not exists(select 1 from public.race_players where race_id=r.id and not finished) then
    update public.races set status='finished',finished_at=now() where id=r.id and status='running';
  end if;
  return jsonb_build_object('correct',is_correct,'correct_index',(q->>'correct_index')::integer,'points',points,
    'turbo',is_correct and elapsed<=3,'explanation',coalesce(q->>'explanation',''),'finished',did_finish);
end $$;

revoke all on function public.my_role() from public, anon;
revoke all on function public.my_project_id() from public, anon;
revoke all on function public.is_super_admin() from public, anon;
revoke all on function public.is_project_owner(uuid) from public, anon;
revoke all on function public.can_admin_see_student(uuid) from public, anon;
revoke all on function public.can_student_join(uuid,uuid) from public, anon;
revoke all on function public.list_open_races() from public, anon;
revoke all on function public.play_state(uuid) from public, anon;
revoke all on function public.open_race(uuid) from public, anon;
revoke all on function public.start_race(uuid) from public, anon;
revoke all on function public.finish_race(uuid) from public, anon;
revoke all on function public.close_race(uuid) from public, anon;
revoke all on function public.restart_race(uuid) from public, anon;
revoke all on function public.join_race(uuid,text,text) from public, anon;
revoke all on function public.answer_question(uuid,integer,integer) from public, anon;
grant execute on function public.my_role() to authenticated;
grant execute on function public.my_project_id() to authenticated;
grant execute on function public.is_super_admin() to authenticated;
grant execute on function public.is_project_owner(uuid) to authenticated;
grant execute on function public.can_admin_see_student(uuid) to authenticated;
grant execute on function public.can_student_join(uuid,uuid) to authenticated;
grant execute on function public.list_open_races() to authenticated;
grant execute on function public.play_state(uuid) to authenticated;
grant execute on function public.open_race(uuid) to authenticated;
grant execute on function public.start_race(uuid) to authenticated;
grant execute on function public.finish_race(uuid) to authenticated;
grant execute on function public.close_race(uuid) to authenticated;
grant execute on function public.restart_race(uuid) to authenticated;
grant execute on function public.join_race(uuid,text,text) to authenticated;
grant execute on function public.answer_question(uuid,integer,integer) to authenticated;

grant select on public.projects, public.profiles, public.students, public.quizzes, public.races, public.race_players to authenticated;
grant insert, update, delete on public.quizzes to authenticated;
grant update, delete on public.students to authenticated;

