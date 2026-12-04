ALTER TABLE public.class_schedules DROP CONSTRAINT class_schedules_program_type_check;
ALTER TABLE public.class_schedules ADD CONSTRAINT class_schedules_program_type_name_length CHECK (char_length(btrim(program_type)) BETWEEN 1 AND 50) NOT VALID;
ALTER TABLE public.class_schedules VALIDATE CONSTRAINT class_schedules_program_type_name_length;