-- student_attempt_result(p_attempt_id uuid)
--
-- The published result of one attempt, returned to the student who owns it:
-- the per-question model answers plus the headline numbers. Students never get
-- SELECT on the answer-key table; this function is the only path to the key,
-- and only for the caller's own attempt, once it is submitted and its result
-- has been published.
--
-- Assumptions about the existing schema are marked UNVERIFIED: we do not have
-- the project's migrations, so every table and column name below was read from
-- the client code or from the live PostgREST surface, not from a schema dump.
-- The publication link itself is attempt-level: exam_results.attempt_id, and the
-- visibility flag exam_results.is_visible. Both were confirmed by probing the live
-- table.

create or replace function public.student_attempt_result(p_attempt_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_uid     uuid := auth.uid();
  v_student uuid;
  v_result  jsonb;
begin
  if v_uid is null then
    raise exception 'not authenticated' using errcode = '42501';
  end if;

  -- UNVERIFIED: public.users.auth_id holds auth.users.id, and a student's row has role = 'student'
  select u.id into v_student
  from public.users u
  where u.auth_id = v_uid
    and u.role = 'student'
  limit 1;

  if v_student is null then
    raise exception 'not a student' using errcode = '42501';
  end if;

  select jsonb_build_object(
           'attempt_id', a.id,
           'exam_id',    a.exam_id,
           'score',      a.obtained_marks,
           'out_of',     a.total_marks,
           'percentage', a.percentage,
           'passed',     a.passed,
           'questions',  coalesce(
             (select jsonb_agg(jsonb_build_object(
                       'attempt_question_id', q.id,
                       'correct_answer',      k.correct
                     ) order by q.sort_order)
              from public.attempt_questions q
              left join public.attempt_question_keys k
                     on k.attempt_question_id = q.id
              where q.attempt_id = a.id),
             '[]'::jsonb)
         )
  into v_result
  from public.exam_attempts a
  where a.id = p_attempt_id
    and a.student_id = v_student          -- the caller owns the attempt
    and a.submitted_at is not null        -- and has submitted it
    -- Publication is per attempt, not per student and exam: a student can sit the
    -- same exam more than once, and releasing one attempt must not release the
    -- others. The link is exam_results.attempt_id, which submit_attempt writes with
    -- the submitted attempt id.
    --
    -- Releasing and showing are recorded separately, so a release timestamp alone
    -- is not enough: the row must also be marked visible. is_visible is compared
    -- with "is true", so a null flag fails closed and shows no model answers.
    -- A row with a null attempt_id (older rows) cannot release anything either.
    and exists (
      select 1
      from public.exam_results r
      where r.attempt_id = a.id
        and r.student_id = a.student_id
        and r.released_at is not null
        and r.is_visible is true
    );

  -- null means: not yours, not submitted, or not published. The screen treats
  -- null as "no model answers" and keeps working.
  return v_result;
end;
$$;

revoke all on function public.student_attempt_result(uuid) from public;
do $$
begin
  if exists (select 1 from pg_roles where rolname = 'anon') then
    revoke all on function public.student_attempt_result(uuid) from anon;
  end if;
  if exists (select 1 from pg_roles where rolname = 'authenticated') then
    grant execute on function public.student_attempt_result(uuid) to authenticated;
  end if;
end;
$$;

comment on function public.student_attempt_result(uuid) is
  'Published result for one attempt, for the signed-in student who owns it. Security definer: students have no direct access to attempt_question_keys.';
