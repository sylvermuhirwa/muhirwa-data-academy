CREATE OR REPLACE FUNCTION public.can_access_course_files(p_course uuid)
 RETURNS boolean
 LANGUAGE sql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select auth.uid() is not null
    and (
      public.is_instructor()
      or (
        not public.is_demo_user()
        and exists (
          select 1 from public.enrollments e
          where e.user_id = auth.uid()
            and e.course_id = p_course
            and e.status = 'active'
        )
      )
    );
$function$
;

CREATE OR REPLACE FUNCTION public.can_access_lesson(p_lesson uuid)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_user uuid := auth.uid();
  v_l record;
  v_first_course uuid;
  v_first_module uuid;
  v_first_lesson uuid;
  v_enrolled timestamptz;
begin
  if v_user is null then
    return false;
  end if;
  if public.is_instructor() then
    return true;
  end if;

  select l.id, l.course_id, l.module_id, l.item_type, l.is_published, l.release_week
    into v_l
  from public.lessons l
  where l.id = p_lesson;

  if not found or v_l.is_published is not true or v_l.module_id is null then
    return false;
  end if;

  if public.is_demo_user() then
    select c.id into v_first_course
    from public.courses c
    where c.is_published = true
    order by c.created_at, c.id
    limit 1;
    if v_first_course is null or v_l.course_id <> v_first_course then
      return false;
    end if;

    select m.id into v_first_module
    from public.modules m
    where m.course_id = v_l.course_id and m.is_published = true
    order by m.position, m.created_at
    limit 1;
    if v_first_module is null or v_l.module_id <> v_first_module then
      return false;
    end if;

    select x.id into v_first_lesson
    from public.lessons x
    where x.module_id = v_first_module
      and x.is_published = true
      and x.item_type <> 'exam'
    order by x.position, x.created_at
    limit 1;
    return v_first_lesson = p_lesson;
  end if;

  select coalesce(e.schedule_start, e.created_at) into v_enrolled
  from public.enrollments e
  where e.user_id = v_user and e.course_id = v_l.course_id and e.status = 'active';
  if v_enrolled is null then
    return false;
  end if;

  if now() < v_enrolled + make_interval(days => (coalesce(v_l.release_week, 1) - 1) * 7) then
    return false;
  end if;

  if not public.is_module_unlocked(v_l.module_id) then
    return false;
  end if;

  if v_l.item_type = 'exam' and exists (
    select 1 from public.lessons x
    where x.module_id = v_l.module_id
      and x.is_published = true
      and x.id <> p_lesson
      and x.item_type <> 'exam'
      and not exists (
        select 1 from public.lesson_progress p
        where p.user_id = v_user and p.lesson_id = x.id
      )
  ) then
    return false;
  end if;

  return true;
end;
$function$
;

CREATE OR REPLACE FUNCTION public.can_enroll(p_course uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_pre uuid;
  v_title text;
begin
  select c.prerequisite_course_id into v_pre
  from public.courses c
  where c.id = p_course and c.is_published = true;
  if not found then
    return jsonb_build_object('ok', false, 'reason', 'not_found');
  end if;
  if v_pre is null then
    return jsonb_build_object('ok', true);
  end if;
  select c.title into v_title from public.courses c where c.id = v_pre;
  if auth.uid() is not null
     and (public.is_instructor() or public.course_completed(auth.uid(), v_pre)) then
    return jsonb_build_object('ok', true);
  end if;
  return jsonb_build_object('ok', false, 'reason', 'prerequisite', 'title', v_title);
end;
$function$
;

CREATE OR REPLACE FUNCTION public.complete_lesson(p_lesson_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_user uuid := auth.uid();
  v_lesson record;
begin
  if v_user is null then
    return jsonb_build_object('ok', false, 'reason', 'login');
  end if;

  select l.id, l.course_id, l.module_id, l.item_type into v_lesson
  from public.lessons l
  where l.id = p_lesson_id and l.is_published = true;
  if not found then
    return jsonb_build_object('ok', false, 'reason', 'not_found');
  end if;

  if not public.can_access_lesson(p_lesson_id) then
    return jsonb_build_object('ok', false, 'reason', 'locked');
  end if;

  if public.is_demo_user() then
    return jsonb_build_object('ok', true, 'demo', true);
  end if;

  if not exists (
    select 1 from public.enrollments e
    where e.user_id = v_user and e.course_id = v_lesson.course_id and e.status = 'active'
  ) then
    return jsonb_build_object('ok', false, 'reason', 'not_enrolled');
  end if;

  if v_lesson.item_type = 'exam' then
    return jsonb_build_object('ok', false, 'reason', 'exam');
  end if;

  if exists (select 1 from public.quiz_questions q where q.lesson_id = p_lesson_id) then
    return jsonb_build_object('ok', false, 'reason', 'has_exercise');
  end if;

  insert into public.lesson_progress (user_id, lesson_id)
  values (v_user, p_lesson_id)
  on conflict do nothing;

  return jsonb_build_object('ok', true);
end;
$function$
;

CREATE OR REPLACE FUNCTION public.course_completed(p_user uuid, p_course uuid)
 RETURNS boolean
 LANGUAGE sql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select
    exists (select 1 from public.modules m where m.course_id = p_course and m.is_published)
    and not exists (
      select 1 from public.modules m
      where m.course_id = p_course and m.is_published
        and not (
          case
            when exists (
              select 1 from public.lessons l
              where l.module_id = m.id and l.item_type = 'exam' and l.is_published
            ) then exists (
              select 1 from public.exam_attempts a
              join public.lessons l on l.id = a.lesson_id
              where l.module_id = m.id and l.item_type = 'exam' and l.is_published
                and a.user_id = p_user and a.passed
            )
            else
              exists (select 1 from public.lessons l where l.module_id = m.id and l.is_published)
              and not exists (
                select 1 from public.lessons l
                where l.module_id = m.id and l.is_published
                  and not exists (
                    select 1 from public.lesson_progress p
                    where p.user_id = p_user and p.lesson_id = l.id
                  )
              )
          end
        )
    );
$function$
;

CREATE OR REPLACE FUNCTION public.delete_learner(p_user uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_email text;
begin
  if not public.is_instructor() then
    raise exception 'not allowed';
  end if;
  if p_user = auth.uid() then
    raise exception 'you cannot delete your own account here';
  end if;
  select email into v_email from auth.users where id = p_user;
  if v_email is null then
    raise exception 'learner not found';
  end if;
  if v_email = 'demo.learner@example.com' then
    raise exception 'the guest account cannot be deleted';
  end if;
  if exists (select 1 from public.user_roles r where r.user_id = p_user) then
    raise exception 'instructor accounts cannot be deleted here';
  end if;
  delete from auth.users where id = p_user;
end;
$function$
;

CREATE OR REPLACE FUNCTION public.delete_my_account()
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
  if auth.uid() is null then
    raise exception 'not signed in';
  end if;
  if public.is_demo_user() then
    raise exception 'the guest account cannot be deleted';
  end if;
  if public.is_instructor() then
    raise exception 'instructor accounts cannot be deleted here';
  end if;
  delete from auth.users where id = auth.uid();
end;
$function$
;

CREATE OR REPLACE FUNCTION public.grade_quiz(p_lesson_id uuid, p_answers jsonb)
 RETURNS jsonb
 LANGUAGE sql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select jsonb_build_object(
    'score',
      count(*) filter (
        where coalesce((p_answers ->> q.id::text) = a.correct_index::text, false)
      ),
    'total', count(*),
    'results', coalesce(
      jsonb_agg(
        jsonb_build_object(
          'question_id', q.id,
          'correct', coalesce((p_answers ->> q.id::text) = a.correct_index::text, false),
          'correct_index', a.correct_index,
          'explanation', a.explanation
        ) order by q.position
      ),
      '[]'::jsonb
    )
  )
  from public.quiz_questions q
  join public.quiz_answers a on a.question_id = q.id
  join public.lessons l
    on l.id = q.lesson_id and l.is_published = true and l.item_type <> 'exam'
  where q.lesson_id = p_lesson_id;
$function$
;

CREATE OR REPLACE FUNCTION public.handle_new_user()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_year integer;
  v_first text;
  v_last text;
  v_full text;
begin
  if (new.raw_user_meta_data ->> 'birth_year') ~ '^[0-9]{4}$' then
    v_year := (new.raw_user_meta_data ->> 'birth_year')::integer;
    if v_year < 1900 or v_year > 2100 then
      v_year := null;
    end if;
  end if;

  v_first := nullif(trim(coalesce(new.raw_user_meta_data ->> 'first_name', '')), '');
  v_last := nullif(trim(coalesce(new.raw_user_meta_data ->> 'last_name', '')), '');
  v_full := nullif(trim(coalesce(new.raw_user_meta_data ->> 'full_name', '')), '');
  if v_first is null and v_last is null and v_full is not null then
    v_first := split_part(v_full, ' ', 1);
    v_last := nullif(trim(substr(v_full, length(v_first) + 1)), '');
  end if;

  insert into public.profiles (user_id, first_name, last_name, full_name, birth_year, country, city, email)
  values (
    new.id,
    v_first,
    v_last,
    v_full,
    v_year,
    left(nullif(trim(coalesce(new.raw_user_meta_data ->> 'country', '')), ''), 80),
    left(nullif(trim(coalesce(new.raw_user_meta_data ->> 'city', '')), ''), 80),
    new.email
  )
  on conflict do nothing;

  return new;
end;
$function$
;

CREATE OR REPLACE FUNCTION public.is_demo_user()
 RETURNS boolean
 LANGUAGE sql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select coalesce((auth.jwt() ->> 'email') = 'demo.learner@example.com', false);
$function$
;

CREATE OR REPLACE FUNCTION public.is_instructor()
 RETURNS boolean
 LANGUAGE sql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select exists (
    select 1 from public.user_roles
    where user_id = auth.uid() and role = 'instructor'
  );
$function$
;

CREATE OR REPLACE FUNCTION public.is_module_unlocked(p_module uuid)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_user uuid := auth.uid();
  v_course uuid;
  v_pos integer;
  v_prev uuid;
  v_exam uuid;
begin
  select course_id, position into v_course, v_pos
  from public.modules where id = p_module;
  if v_course is null then
    return false;
  end if;

  select id into v_prev from public.modules
  where course_id = v_course and is_published = true and position < v_pos
  order by position desc limit 1;

  if v_prev is null then
    return true;
  end if;

  select l.id into v_exam from public.lessons l
  where l.module_id = v_prev and l.item_type = 'exam' and l.is_published = true
  limit 1;

  if v_exam is not null then
    return exists (
      select 1 from public.exam_attempts a
      where a.user_id = v_user and a.lesson_id = v_exam and a.passed
    );
  end if;

  return exists (
      select 1 from public.lessons l
      where l.module_id = v_prev and l.is_published = true
    )
    and not exists (
      select 1 from public.lessons l
      where l.module_id = v_prev and l.is_published = true
        and not exists (
          select 1 from public.lesson_progress p
          where p.user_id = v_user and p.lesson_id = l.id
        )
    );
end;
$function$
;

CREATE OR REPLACE FUNCTION public.reinstate_learner(p_user uuid, p_course uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
  if not public.is_instructor() then
    raise exception 'not allowed';
  end if;
  update public.enrollments
  set status = 'active'
  where user_id = p_user and course_id = p_course;
  delete from public.exam_attempts a
  using public.lessons l
  where a.user_id = p_user
    and a.lesson_id = l.id
    and l.course_id = p_course
    and a.passed = false;
end;
$function$
;

CREATE OR REPLACE FUNCTION public.set_full_name()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
begin
  new.first_name := nullif(left(trim(coalesce(new.first_name, '')), 50), '');
  new.last_name := nullif(left(trim(coalesce(new.last_name, '')), 50), '');
  if new.first_name is not null or new.last_name is not null then
    new.full_name := trim(coalesce(new.first_name, '') || ' ' || coalesce(new.last_name, ''));
  end if;
  return new;
end;
$function$
;

CREATE OR REPLACE FUNCTION public.submit_exam(p_lesson_id uuid, p_answers jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_user uuid := auth.uid();
  v_lesson record;
  v_status text;
  v_score integer;
  v_total integer;
  v_passed boolean;
  v_used integer;
begin
  if v_user is null then
    return jsonb_build_object('ok', false, 'reason', 'login');
  end if;

  select l.id, l.course_id, l.module_id, l.item_type into v_lesson
  from public.lessons l
  where l.id = p_lesson_id and l.is_published = true;
  if not found or v_lesson.item_type <> 'exam' then
    return jsonb_build_object('ok', false, 'reason', 'not_exam');
  end if;

  if not public.can_access_lesson(p_lesson_id) then
    return jsonb_build_object('ok', false, 'reason', 'locked');
  end if;

  select count(*) filter (
           where coalesce((p_answers ->> q.id::text) = a.correct_index::text, false)
         ),
         count(*)
    into v_score, v_total
  from public.quiz_questions q
  join public.quiz_answers a on a.question_id = q.id
  where q.lesson_id = p_lesson_id;

  if v_total = 0 then
    return jsonb_build_object('ok', false, 'reason', 'no_questions');
  end if;

  v_passed := (v_score * 100) >= (v_total * 70);

  if public.is_demo_user() then
    return jsonb_build_object(
      'ok', true, 'demo', true, 'score', v_score, 'total', v_total,
      'passed', v_passed, 'attempts_used', 0, 'attempts_left', 3, 'removed', false
    );
  end if;

  select e.status into v_status from public.enrollments e
  where e.user_id = v_user and e.course_id = v_lesson.course_id;
  if v_status is null then
    return jsonb_build_object('ok', false, 'reason', 'not_enrolled');
  end if;
  if v_status = 'removed' then
    return jsonb_build_object('ok', false, 'reason', 'removed');
  end if;

  if exists (
    select 1 from public.exam_attempts a
    where a.user_id = v_user and a.lesson_id = p_lesson_id and a.passed
  ) then
    return jsonb_build_object('ok', false, 'reason', 'already_passed');
  end if;

  select count(*) into v_used from public.exam_attempts a
  where a.user_id = v_user and a.lesson_id = p_lesson_id;
  if v_used >= 3 then
    return jsonb_build_object('ok', false, 'reason', 'no_attempts_left');
  end if;

  insert into public.exam_attempts (user_id, lesson_id, score, total, passed)
  values (v_user, p_lesson_id, v_score, v_total, v_passed);
  v_used := v_used + 1;

  if v_passed then
    insert into public.lesson_progress (user_id, lesson_id)
    values (v_user, p_lesson_id)
    on conflict do nothing;
  elsif v_used >= 3 then
    update public.enrollments
    set status = 'removed'
    where user_id = v_user and course_id = v_lesson.course_id;
  end if;

  return jsonb_build_object(
    'ok', true, 'score', v_score, 'total', v_total, 'passed', v_passed,
    'attempts_used', v_used, 'attempts_left', greatest(3 - v_used, 0),
    'removed', (not v_passed and v_used >= 3)
  );
end;
$function$
;

CREATE OR REPLACE FUNCTION public.submit_exercise(p_lesson_id uuid, p_answers jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_user uuid := auth.uid();
  v_lesson record;
  v_result jsonb;
  v_done boolean;
begin
  if v_user is null then
    return jsonb_build_object('ok', false, 'reason', 'login');
  end if;

  select l.id, l.course_id, l.module_id, l.item_type into v_lesson
  from public.lessons l
  where l.id = p_lesson_id and l.is_published = true;
  if not found then
    return jsonb_build_object('ok', false, 'reason', 'not_found');
  end if;

  if v_lesson.item_type = 'exam' then
    return jsonb_build_object('ok', false, 'reason', 'exam');
  end if;

  if not public.can_access_lesson(p_lesson_id) then
    return jsonb_build_object('ok', false, 'reason', 'locked');
  end if;

  v_result := public.grade_quiz(p_lesson_id, p_answers);
  v_done := coalesce((v_result ->> 'total')::int, 0) > 0
    and (v_result ->> 'score')::int = (v_result ->> 'total')::int;

  if public.is_demo_user() then
    return v_result || jsonb_build_object('ok', true, 'completed', false, 'demo', true);
  end if;

  if not exists (
    select 1 from public.enrollments e
    where e.user_id = v_user and e.course_id = v_lesson.course_id and e.status = 'active'
  ) then
    return jsonb_build_object('ok', false, 'reason', 'not_enrolled');
  end if;

  if v_done then
    insert into public.lesson_progress (user_id, lesson_id)
    values (v_user, p_lesson_id)
    on conflict do nothing;
  end if;

  return v_result || jsonb_build_object('ok', true, 'completed', v_done);
end;
$function$
;

CREATE OR REPLACE FUNCTION public.submit_feedback(p_kind text, p_message text, p_name text, p_email text, p_page text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_msg text := trim(coalesce(p_message, ''));
  v_email text := nullif(trim(coalesce(p_email, '')), '');
  v_recent integer;
begin
  if char_length(v_msg) < 5 or char_length(v_msg) > 2000 then
    return jsonb_build_object('ok', false, 'reason', 'length');
  end if;
  if v_email is not null
     and (char_length(v_email) > 200 or v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$') then
    return jsonb_build_object('ok', false, 'reason', 'email');
  end if;

  select count(*) into v_recent from public.feedback_messages
  where created_at > now() - interval '1 hour';
  if v_recent >= 40 then
    return jsonb_build_object('ok', false, 'reason', 'busy');
  end if;

  if v_email is not null then
    select count(*) into v_recent from public.feedback_messages
    where email = v_email and created_at > now() - interval '1 hour';
    if v_recent >= 5 then
      return jsonb_build_object('ok', false, 'reason', 'busy');
    end if;
  end if;

  insert into public.feedback_messages (user_id, kind, message, name, email, page)
  values (
    auth.uid(),
    case when p_kind in ('question', 'problem', 'suggestion', 'other') then p_kind else 'question' end,
    v_msg,
    left(nullif(trim(coalesce(p_name, '')), ''), 100),
    v_email,
    left(nullif(trim(coalesce(p_page, '')), ''), 200)
  );

  return jsonb_build_object('ok', true);
end;
$function$
;

CREATE OR REPLACE FUNCTION public.sync_profile_email()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
  update public.profiles set email = new.email where user_id = new.id;
  return new;
end;
$function$
;