// Review-time harness for supabase/migrations/20261217203000_student_attempt_result.sql
//
//   npm i @electric-sql/pglite
//   node supabase/tests/student_attempt_result.test.mjs
//
// It runs on PGlite (Postgres compiled to WASM), not against the project. The
// tables below are a stand-in built from the client code and the PostgREST
// surface, so this proves the function's own logic: who may call it, what it
// returns, and that it stays locked down. It does not prove the real schema
// matches the stand-in.

import { PGlite } from '@electric-sql/pglite';
import fs from 'node:fs';

const here = new URL('.', import.meta.url).pathname;
const SQL = fs.readFileSync(here + '/../migrations/20261217203000_student_attempt_result.sql', 'utf8');
const db = new PGlite();
const results = [];
const check = (name, pass, detail = '') => { results.push({ name, pass, detail }); console.log((pass ? 'PASS ' : 'FAIL ') + name + (detail ? ' :: ' + detail : '')); };

// ---- stand-in schema built from what the client code and PostgREST surface reveal
await db.exec(`
create role anon;
create role authenticated;
create schema auth;
create or replace function auth.uid() returns uuid language sql stable
  as $f$ select nullif(current_setting('app.uid', true), '')::uuid $f$;

create table public.users (id uuid primary key, auth_id uuid, role text, name text);
create table public.exams (id uuid primary key, teacher_id uuid, title text, status text);
create table public.exam_attempts (
  id uuid primary key, exam_id uuid, student_id uuid, teacher_id uuid,
  started_at timestamptz, submitted_at timestamptz, expires_at timestamptz,
  total_marks numeric, obtained_marks numeric, percentage numeric, passed boolean);
create table public.attempt_questions (
  id uuid primary key, attempt_id uuid, question_id uuid, sort_order int,
  type text, text_snapshot text, options_snapshot jsonb, marks numeric);
create table public.attempt_question_keys (id uuid primary key, attempt_question_id uuid, correct jsonb);
create table public.exam_results (
  exam_id uuid, student_id uuid, teacher_id uuid, attempt_id uuid,
  percentage numeric, passed boolean, released_at timestamptz, is_visible boolean);
`);

await db.exec(SQL);

// ---- fixture
await db.exec(`
insert into public.users values
 ('11111111-1111-1111-1111-111111111111','aaaaaaaa-0000-0000-0000-000000000001','student','محمد أحمد'),
 ('22222222-2222-2222-2222-222222222222','aaaaaaaa-0000-0000-0000-000000000002','student','سارة علي'),
 ('33333333-3333-3333-3333-333333333333','aaaaaaaa-0000-0000-0000-000000000003','teacher','أ. مصطفى');

insert into public.exams values ('eeeeeeee-0000-0000-0000-000000000001','33333333-3333-3333-3333-333333333333','اختبار','published');

insert into public.exam_attempts values
 -- a1: the student's first attempt, submitted
 ('bbbbbbbb-0000-0000-0000-000000000001','eeeeeeee-0000-0000-0000-000000000001','11111111-1111-1111-1111-111111111111','33333333-3333-3333-3333-333333333333', now()-interval '20 min', now(), null, 3, 1, 33, false),
 -- a2: the SAME student's second attempt on the SAME exam, submitted but not released
 ('bbbbbbbb-0000-0000-0000-000000000002','eeeeeeee-0000-0000-0000-000000000001','11111111-1111-1111-1111-111111111111','33333333-3333-3333-3333-333333333333', now()-interval '9 min', now(), null, 3, 2, 66, false),
 -- a3: another student's attempt, submitted
 ('bbbbbbbb-0000-0000-0000-000000000003','eeeeeeee-0000-0000-0000-000000000001','22222222-2222-2222-2222-222222222222','33333333-3333-3333-3333-333333333333', now()-interval '9 min', now(), null, 3, 3, 100, true),
 -- a4: the first student's third attempt, never submitted
 ('bbbbbbbb-0000-0000-0000-000000000004','eeeeeeee-0000-0000-0000-000000000001','11111111-1111-1111-1111-111111111111','33333333-3333-3333-3333-333333333333', now(), null, null, 3, null, null, null);

insert into public.attempt_questions values
 ('cccccccc-0000-0000-0000-000000000001','bbbbbbbb-0000-0000-0000-000000000001','dddddddd-0000-0000-0000-000000000001',1,'mcq','ما ناتج 8 × 7 ؟','[{"id":"o1","text":"54"},{"id":"o2","text":"56"}]',1),
 ('cccccccc-0000-0000-0000-000000000002','bbbbbbbb-0000-0000-0000-000000000001','dddddddd-0000-0000-0000-000000000002',2,'essay','اشرح خطوات الحل.',null,2),
 ('cccccccc-0000-0000-0000-000000000003','bbbbbbbb-0000-0000-0000-000000000001','dddddddd-0000-0000-0000-000000000003',3,'short_answer','أكمل: 7 × 9 = ____',null,1);

insert into public.attempt_questions values
 ('cccccccc-0000-0000-0000-000000000011','bbbbbbbb-0000-0000-0000-000000000002','dddddddd-0000-0000-0000-000000000001',1,'mcq','ما ناتج 8 × 7 ؟','[{"id":"o1","text":"54"},{"id":"o2","text":"56"}]',1);

insert into public.attempt_question_keys values
 ('ffffffff-0000-0000-0000-000000000011','cccccccc-0000-0000-0000-000000000011','{"option_id":"o2"}'),
 ('ffffffff-0000-0000-0000-000000000001','cccccccc-0000-0000-0000-000000000001','{"option_id":"o2"}'),
 ('ffffffff-0000-0000-0000-000000000002','cccccccc-0000-0000-0000-000000000002','{"accepted":["س = 4"]}');
 -- no key row for the third question on purpose

insert into public.exam_results values
 -- a1 released and visible, a2 not released, a3 released and visible
 ('eeeeeeee-0000-0000-0000-000000000001','11111111-1111-1111-1111-111111111111','33333333-3333-3333-3333-333333333333','bbbbbbbb-0000-0000-0000-000000000001',33,false, now(), true),
 ('eeeeeeee-0000-0000-0000-000000000001','11111111-1111-1111-1111-111111111111','33333333-3333-3333-3333-333333333333','bbbbbbbb-0000-0000-0000-000000000002',66,false, null, true),
 ('eeeeeeee-0000-0000-0000-000000000001','22222222-2222-2222-2222-222222222222','33333333-3333-3333-3333-333333333333','bbbbbbbb-0000-0000-0000-000000000003',100,true, now(), true);
`);

const asUser = async (authId, fn) => {
  await db.exec(`select set_config('app.uid', '${authId ?? ''}', false)`);
  return fn();
};

// 1. owner of a submitted, published attempt gets the model answers
const owner = await asUser('aaaaaaaa-0000-0000-0000-000000000001', () =>
  db.query(`select public.student_attempt_result('bbbbbbbb-0000-0000-0000-000000000001') as r`));
const r1 = owner.rows[0].r;
check('owner gets a result', r1 && r1.attempt_id === 'bbbbbbbb-0000-0000-0000-000000000001', JSON.stringify(r1)?.slice(0, 120));
check('three questions, ordered', r1?.questions?.length === 3, String(r1?.questions?.length));
check('mcq model answer is the option id object',
  JSON.stringify(r1?.questions?.[0]?.correct_answer) === '{"option_id":"o2"}', JSON.stringify(r1?.questions?.[0]?.correct_answer));
check('essay model answer kept', JSON.stringify(r1?.questions?.[1]?.correct_answer) === '{"accepted":["س = 4"]}');
check('question without a key row still listed, key null',
  r1?.questions?.[2]?.correct_answer === null, JSON.stringify(r1?.questions?.[2]));
check('headline numbers returned', r1?.score === 1 && r1?.out_of === 3 && r1?.passed === false, `${r1?.score}/${r1?.out_of}`);

// 2. another student asking for someone else's attempt
const other = await asUser('aaaaaaaa-0000-0000-0000-000000000002', () =>
  db.query(`select public.student_attempt_result('bbbbbbbb-0000-0000-0000-000000000001') as r`));
check('other student gets null', other.rows[0].r === null, JSON.stringify(other.rows[0].r));

// 3. REGRESSION: the same student's other attempt on the same exam is not released.
// Releasing one attempt must not release the others.
const secondAttempt = await asUser('aaaaaaaa-0000-0000-0000-000000000001', () =>
  db.query(`select public.student_attempt_result('bbbbbbbb-0000-0000-0000-000000000002') as r`));
check('same student, second attempt not released: null', secondAttempt.rows[0].r === null, JSON.stringify(secondAttempt.rows[0].r));
const stillReleased = await asUser('aaaaaaaa-0000-0000-0000-000000000001', () =>
  db.query(`select public.student_attempt_result('bbbbbbbb-0000-0000-0000-000000000001') as r`));
check('the released attempt still returns a result', stillReleased.rows[0].r !== null);

// 4. own attempt, never submitted
const unsubmitted = await asUser('aaaaaaaa-0000-0000-0000-000000000001', () =>
  db.query(`select public.student_attempt_result('bbbbbbbb-0000-0000-0000-000000000004') as r`));
check('unsubmitted attempt gets null', unsubmitted.rows[0].r === null, JSON.stringify(unsubmitted.rows[0].r));

// 4b. release the second attempt too: now it answers, independently
await db.exec(`update public.exam_results set released_at = now(), is_visible = true where attempt_id = 'bbbbbbbb-0000-0000-0000-000000000002'`);
const secondReleased = await asUser('aaaaaaaa-0000-0000-0000-000000000001', () =>
  db.query(`select public.student_attempt_result('bbbbbbbb-0000-0000-0000-000000000002') as r`));
check('after releasing it, the second attempt answers', secondReleased.rows[0].r !== null);
await db.exec(`update public.exam_results set released_at = null where attempt_id = 'bbbbbbbb-0000-0000-0000-000000000002'`);

// 4c. an older release row with no attempt_id must not release anything
await db.exec(`update public.exam_results set released_at = null where attempt_id = 'bbbbbbbb-0000-0000-0000-000000000001'`);
await db.exec(`insert into public.exam_results values ('eeeeeeee-0000-0000-0000-000000000001','11111111-1111-1111-1111-111111111111','33333333-3333-3333-3333-333333333333',null,33,false, now(), true)`);
const legacyRow = await asUser('aaaaaaaa-0000-0000-0000-000000000001', () =>
  db.query(`select public.student_attempt_result('bbbbbbbb-0000-0000-0000-000000000001') as r`));
check('release row with a null attempt_id releases nothing (fails closed)', legacyRow.rows[0].r === null, JSON.stringify(legacyRow.rows[0].r));
await db.exec(`delete from public.exam_results where attempt_id is null`);
await db.exec(`update public.exam_results set released_at = now(), is_visible = true where attempt_id = 'bbbbbbbb-0000-0000-0000-000000000001'`);

// 4d. REGRESSION: released but not visible must return no model answers.
// Release time and visibility are recorded separately, so a timestamp alone is not
// publication.
await db.exec(`update public.exam_results set released_at = now(), is_visible = false where attempt_id = 'bbbbbbbb-0000-0000-0000-000000000001'`);
const hidden = await asUser('aaaaaaaa-0000-0000-0000-000000000001', () =>
  db.query(`select public.student_attempt_result('bbbbbbbb-0000-0000-0000-000000000001') as r`));
check('released but not visible gets null', hidden.rows[0].r === null, JSON.stringify(hidden.rows[0].r));

// 4e. same row, is_visible null instead of false: still null (fails closed)
await db.exec(`update public.exam_results set is_visible = null where attempt_id = 'bbbbbbbb-0000-0000-0000-000000000001'`);
const nullFlag = await asUser('aaaaaaaa-0000-0000-0000-000000000001', () =>
  db.query(`select public.student_attempt_result('bbbbbbbb-0000-0000-0000-000000000001') as r`));
check('null is_visible gets null', nullFlag.rows[0].r === null, JSON.stringify(nullFlag.rows[0].r));

await db.exec(`update public.exam_results set is_visible = true where attempt_id = 'bbbbbbbb-0000-0000-0000-000000000001'`);
const visibleAgain = await asUser('aaaaaaaa-0000-0000-0000-000000000001', () =>
  db.query(`select public.student_attempt_result('bbbbbbbb-0000-0000-0000-000000000001') as r`));
check('visible again returns a result', visibleAgain.rows[0].r !== null);

// 5. own submitted attempt with no exam_results row at all
await db.exec(`delete from public.exam_results where attempt_id = 'bbbbbbbb-0000-0000-0000-000000000001'`);
const noRow = await asUser('aaaaaaaa-0000-0000-0000-000000000001', () =>
  db.query(`select public.student_attempt_result('bbbbbbbb-0000-0000-0000-000000000001') as r`));
check('missing result row gets null', noRow.rows[0].r === null, JSON.stringify(noRow.rows[0].r));
await db.exec(`insert into public.exam_results values ('eeeeeeee-0000-0000-0000-000000000001','11111111-1111-1111-1111-111111111111','33333333-3333-3333-3333-333333333333','bbbbbbbb-0000-0000-0000-000000000001',33,false, now(), true)`);

// 6. anonymous caller
let anonErr = null;
try { await asUser(null, () => db.query(`select public.student_attempt_result('bbbbbbbb-0000-0000-0000-000000000001')`)); }
catch (e) { anonErr = String(e.message || e).slice(0, 80); }
check('anonymous caller is refused', /not authenticated/.test(anonErr ?? ''), anonErr ?? 'no error');

// 7. a signed-in teacher (not a student)
let teacherErr = null;
try { await asUser('aaaaaaaa-0000-0000-0000-000000000003', () => db.query(`select public.student_attempt_result('bbbbbbbb-0000-0000-0000-000000000001')`)); }
catch (e) { teacherErr = String(e.message || e).slice(0, 80); }
check('teacher caller is refused', /not a student/.test(teacherErr ?? ''), teacherErr ?? 'no error');

// 8. a random uuid
const missing = await asUser('aaaaaaaa-0000-0000-0000-000000000001', () =>
  db.query(`select public.student_attempt_result('00000000-0000-0000-0000-000000000000') as r`));
check('unknown attempt gets null', missing.rows[0].r === null);

// 9. function hardening
const meta = await db.query(`
  select prosecdef, provolatile, proconfig, pg_get_function_identity_arguments(oid) as args
  from pg_proc where proname = 'student_attempt_result'`);
const m = meta.rows[0];
check('security definer', m.prosecdef === true, String(m.prosecdef));
check('stable', m.provolatile === 's', m.provolatile);
check('empty search_path', Array.isArray(m.proconfig) && m.proconfig.some((c) => /^search_path=("")?$/.test(c)), JSON.stringify(m.proconfig));
check('single uuid argument', m.args === 'p_attempt_id uuid', m.args);

const priv = await db.query(`
  select has_function_privilege('anon','public.student_attempt_result(uuid)','execute') as anon_exec,
         has_function_privilege('authenticated','public.student_attempt_result(uuid)','execute') as auth_exec`);
check('anon cannot execute', priv.rows[0].anon_exec === false, String(priv.rows[0].anon_exec));
check('authenticated can execute', priv.rows[0].auth_exec === true, String(priv.rows[0].auth_exec));

const failed = results.filter((r) => !r.pass);
console.log(`\n${results.length - failed.length}/${results.length} checks passed`);
process.exit(failed.length ? 1 : 0);
