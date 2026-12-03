CREATE TABLE public.class_schedules (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 teacher_id uuid NOT NULL DEFAULT auth.uid() REFERENCES public.profiles(id) ON DELETE CASCADE,
 class_id uuid NOT NULL REFERENCES public.classes(id) ON DELETE CASCADE,
 weekday integer NOT NULL CHECK (weekday BETWEEN 1 AND 7),
 start_time time NOT NULL,
 program_type text NOT NULL CHECK (program_type IN ('Lesson','Prayer','Bible Study','Meeting','Exam','Other')),
 description text NOT NULL DEFAULT '' CHECK (char_length(description) <= 1000),
 created_at timestamptz NOT NULL DEFAULT now(),
 UNIQUE (teacher_id,class_id,weekday,start_time,program_type)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.class_schedules TO authenticated;
GRANT ALL ON public.class_schedules TO service_role;
ALTER TABLE public.class_schedules ENABLE ROW LEVEL SECURITY;
CREATE POLICY "schedule owner or school admin read" ON public.class_schedules FOR SELECT TO authenticated USING (public.has_role(auth.uid(),'admin') OR (teacher_id=auth.uid() AND public.is_staff(auth.uid())));
CREATE POLICY "staff create own accessible schedules" ON public.class_schedules FOR INSERT TO authenticated WITH CHECK (teacher_id=auth.uid() AND public.is_staff(auth.uid()) AND public.can_access_class(auth.uid(),class_id));
CREATE POLICY "staff edit own schedules" ON public.class_schedules FOR UPDATE TO authenticated USING (teacher_id=auth.uid() AND public.is_staff(auth.uid())) WITH CHECK (teacher_id=auth.uid() AND public.is_staff(auth.uid()) AND public.can_access_class(auth.uid(),class_id));
CREATE POLICY "staff delete own schedules" ON public.class_schedules FOR DELETE TO authenticated USING (teacher_id=auth.uid() AND public.is_staff(auth.uid()));
CREATE INDEX class_schedules_week_order ON public.class_schedules(weekday,start_time);
COMMENT ON TABLE public.class_schedules IS 'Teacher-owned recurring weekly programs; independent from attendance session definitions.';