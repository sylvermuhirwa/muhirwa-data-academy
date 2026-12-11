create table public.courses (
  id uuid not null default gen_random_uuid(),
  title text not null,
  description text,
  price_rwf integer not null default 0,
  is_published boolean not null default false,
  created_at timestamp with time zone not null default now(),
  prerequisite_course_id uuid
);

create table public.enrollments (
  user_id uuid not null,
  course_id uuid not null,
  created_at timestamp with time zone not null default now(),
  status text not null default 'active'::text,
  schedule_start timestamp with time zone
);

create table public.exam_attempts (
  id uuid not null default gen_random_uuid(),
  user_id uuid not null,
  lesson_id uuid not null,
  score integer not null,
  total integer not null,
  passed boolean not null,
  created_at timestamp with time zone not null default now()
);

create table public.feedback_messages (
  id uuid not null default gen_random_uuid(),
  user_id uuid,
  kind text not null default 'question'::text,
  message text not null,
  name text,
  email text,
  page text,
  status text not null default 'new'::text,
  created_at timestamp with time zone not null default now()
);

create table public.lesson_content (
  lesson_id uuid not null,
  video_url text,
  slides_path text,
  transcript text,
  intro text
);

create table public.lesson_progress (
  user_id uuid not null,
  lesson_id uuid not null,
  completed_at timestamp with time zone not null default now()
);

create table public.lessons (
  id uuid not null default gen_random_uuid(),
  course_id uuid not null,
  title text not null,
  "position" integer not null default 1,
  video_url text,
  slides_path text,
  transcript text,
  is_free boolean not null default false,
  is_published boolean not null default false,
  created_at timestamp with time zone not null default now(),
  module_id uuid,
  item_type text not null default 'video'::text,
  release_week integer not null default 1
);

create table public.modules (
  id uuid not null default gen_random_uuid(),
  course_id uuid not null,
  title text not null,
  "position" integer not null default 1,
  is_published boolean not null default false,
  created_at timestamp with time zone not null default now(),
  description text
);

create table public.profiles (
  user_id uuid not null,
  full_name text,
  birth_year integer,
  country text,
  city text,
  created_at timestamp with time zone not null default now(),
  avatar_path text,
  email text,
  first_name text,
  last_name text
);

create table public.quiz_answers (
  question_id uuid not null,
  correct_index integer not null,
  explanation text
);

create table public.quiz_questions (
  id uuid not null default gen_random_uuid(),
  lesson_id uuid not null,
  "position" integer not null default 1,
  question text not null,
  options jsonb not null,
  created_at timestamp with time zone not null default now()
);

create table public.resources (
  id uuid not null default gen_random_uuid(),
  course_id uuid not null,
  lesson_id uuid,
  title text not null,
  kind text not null default 'dataset'::text,
  file_path text not null,
  is_published boolean not null default true,
  created_at timestamp with time zone not null default now()
);

create table public.site_settings (
  id integer not null default 1,
  maintenance_on boolean not null default false,
  maintenance_message text not null default 'We are improving the platform. Some features may not work for a short time.'::text,
  updated_at timestamp with time zone not null default now()
);

create table public.user_roles (
  user_id uuid not null,
  role text not null default 'instructor'::text
);

alter table public.courses add constraint courses_pkey PRIMARY KEY (id);
alter table public.courses add constraint courses_prerequisite_course_id_fkey FOREIGN KEY (prerequisite_course_id) REFERENCES courses(id) ON DELETE SET NULL;
alter table public.enrollments add constraint enrollments_course_id_fkey FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE;
alter table public.enrollments add constraint enrollments_pkey PRIMARY KEY (user_id, course_id);
alter table public.enrollments add constraint enrollments_status_check CHECK ((status = ANY (ARRAY['active'::text, 'removed'::text])));
alter table public.enrollments add constraint enrollments_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;
alter table public.exam_attempts add constraint exam_attempts_lesson_id_fkey FOREIGN KEY (lesson_id) REFERENCES lessons(id) ON DELETE CASCADE;
alter table public.exam_attempts add constraint exam_attempts_pkey PRIMARY KEY (id);
alter table public.exam_attempts add constraint exam_attempts_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;
alter table public.feedback_messages add constraint feedback_messages_email_check CHECK (((email IS NULL) OR (char_length(email) <= 200)));
alter table public.feedback_messages add constraint feedback_messages_kind_check CHECK ((kind = ANY (ARRAY['question'::text, 'problem'::text, 'suggestion'::text, 'other'::text])));
alter table public.feedback_messages add constraint feedback_messages_message_check CHECK (((char_length(message) >= 5) AND (char_length(message) <= 2000)));
alter table public.feedback_messages add constraint feedback_messages_name_check CHECK (((name IS NULL) OR (char_length(name) <= 100)));
alter table public.feedback_messages add constraint feedback_messages_page_check CHECK (((page IS NULL) OR (char_length(page) <= 200)));
alter table public.feedback_messages add constraint feedback_messages_pkey PRIMARY KEY (id);
alter table public.feedback_messages add constraint feedback_messages_status_check CHECK ((status = ANY (ARRAY['new'::text, 'read'::text, 'done'::text])));
alter table public.feedback_messages add constraint feedback_messages_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE SET NULL;
alter table public.lesson_content add constraint lesson_content_lesson_id_fkey FOREIGN KEY (lesson_id) REFERENCES lessons(id) ON DELETE CASCADE;
alter table public.lesson_content add constraint lesson_content_pkey PRIMARY KEY (lesson_id);
alter table public.lesson_progress add constraint lesson_progress_lesson_id_fkey FOREIGN KEY (lesson_id) REFERENCES lessons(id) ON DELETE CASCADE;
alter table public.lesson_progress add constraint lesson_progress_pkey PRIMARY KEY (user_id, lesson_id);
alter table public.lesson_progress add constraint lesson_progress_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;
alter table public.lessons add constraint lessons_course_id_fkey FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE;
alter table public.lessons add constraint lessons_item_type_check CHECK ((item_type = ANY (ARRAY['video'::text, 'slides'::text, 'reading'::text, 'exercise'::text, 'quiz'::text, 'exam'::text])));
alter table public.lessons add constraint lessons_module_id_fkey FOREIGN KEY (module_id) REFERENCES modules(id) ON DELETE SET NULL;
alter table public.lessons add constraint lessons_pkey PRIMARY KEY (id);
alter table public.lessons add constraint lessons_release_week_check CHECK (((release_week >= 1) AND (release_week <= 52)));
alter table public.modules add constraint modules_course_id_fkey FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE;
alter table public.modules add constraint modules_pkey PRIMARY KEY (id);
alter table public.profiles add constraint profiles_birth_year_check CHECK (((birth_year IS NULL) OR ((birth_year >= 1900) AND (birth_year <= 2100))));
alter table public.profiles add constraint profiles_pkey PRIMARY KEY (user_id);
alter table public.profiles add constraint profiles_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;
alter table public.quiz_answers add constraint quiz_answers_pkey PRIMARY KEY (question_id);
alter table public.quiz_answers add constraint quiz_answers_question_id_fkey FOREIGN KEY (question_id) REFERENCES quiz_questions(id) ON DELETE CASCADE;
alter table public.quiz_questions add constraint quiz_questions_lesson_id_fkey FOREIGN KEY (lesson_id) REFERENCES lessons(id) ON DELETE CASCADE;
alter table public.quiz_questions add constraint quiz_questions_pkey PRIMARY KEY (id);
alter table public.resources add constraint resources_course_id_fkey FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE;
alter table public.resources add constraint resources_kind_check CHECK ((kind = ANY (ARRAY['dataset'::text, 'notebook'::text, 'pdf'::text, 'other'::text])));
alter table public.resources add constraint resources_lesson_id_fkey FOREIGN KEY (lesson_id) REFERENCES lessons(id) ON DELETE CASCADE;
alter table public.resources add constraint resources_pkey PRIMARY KEY (id);
alter table public.site_settings add constraint site_settings_id_check CHECK ((id = 1));
alter table public.site_settings add constraint site_settings_pkey PRIMARY KEY (id);
alter table public.user_roles add constraint user_roles_pkey PRIMARY KEY (user_id);
alter table public.user_roles add constraint user_roles_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;