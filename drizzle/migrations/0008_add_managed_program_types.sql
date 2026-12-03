CREATE TABLE public.program_types (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  description text NOT NULL DEFAULT '',
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.program_types TO authenticated;
GRANT ALL ON public.program_types TO service_role;

ALTER TABLE public.program_types ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.program_types
  ADD CONSTRAINT program_types_name_length CHECK (char_length(btrim(name)) BETWEEN 1 AND 50),
  ADD CONSTRAINT program_types_description_length CHECK (char_length(description) <= 500);

CREATE UNIQUE INDEX program_types_name_unique ON public.program_types (lower(btrim(name)));

CREATE POLICY "active program types or admin read"
ON public.program_types FOR SELECT TO authenticated
USING ((active AND public.is_staff(auth.uid())) OR public.has_role(auth.uid(), 'admin'::public.app_role) OR public.is_super_admin(auth.uid()));

CREATE POLICY "admin program type insert"
ON public.program_types FOR INSERT TO authenticated
WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role) OR public.is_super_admin(auth.uid()));

CREATE POLICY "admin program type update"
ON public.program_types FOR UPDATE TO authenticated
USING (public.has_role(auth.uid(), 'admin'::public.app_role) OR public.is_super_admin(auth.uid()))
WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role) OR public.is_super_admin(auth.uid()));

CREATE POLICY "admin program type delete"
ON public.program_types FOR DELETE TO authenticated
USING (public.has_role(auth.uid(), 'admin'::public.app_role) OR public.is_super_admin(auth.uid()));

INSERT INTO public.program_types (name)
VALUES ('Lesson'), ('Prayer'), ('Bible Study'), ('Meeting'), ('Exam'), ('Other')
ON CONFLICT DO NOTHING;

INSERT INTO public.program_types (name)
SELECT DISTINCT btrim(program_type)
FROM public.class_schedules
WHERE btrim(program_type) <> ''
ON CONFLICT DO NOTHING;

CREATE OR REPLACE FUNCTION public.guard_program_type_lifecycle()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF (TG_OP = 'DELETE' OR OLD.name IS DISTINCT FROM NEW.name)
    AND EXISTS (SELECT 1 FROM public.class_schedules WHERE program_type = OLD.name) THEN
    RAISE EXCEPTION 'Program type "%" is used by existing schedules. Deactivate it instead.', OLD.name;
  END IF;
  IF TG_OP = 'DELETE' THEN
    RETURN OLD;
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER guard_program_type_lifecycle
BEFORE UPDATE OF name OR DELETE ON public.program_types
FOR EACH ROW EXECUTE FUNCTION public.guard_program_type_lifecycle();

CREATE OR REPLACE FUNCTION public.validate_class_schedule_program_type()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF EXISTS (SELECT 1 FROM public.program_types WHERE name = NEW.program_type AND active) THEN
    RETURN NEW;
  END IF;
  IF TG_OP = 'UPDATE' AND NEW.program_type = OLD.program_type
    AND EXISTS (SELECT 1 FROM public.program_types WHERE name = OLD.program_type) THEN
    RETURN NEW;
  END IF;
  RAISE EXCEPTION 'Select an active program type.';
END;
$$;

CREATE TRIGGER validate_class_schedule_program_type
BEFORE INSERT OR UPDATE OF program_type ON public.class_schedules
FOR EACH ROW EXECUTE FUNCTION public.validate_class_schedule_program_type();