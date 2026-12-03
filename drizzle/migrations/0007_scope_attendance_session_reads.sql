ALTER POLICY "signed-in sessions read" ON public.attendance_sessions TO authenticated USING (
 public.can_access_department(auth.uid(), department_id)
 OR EXISTS (
  SELECT 1 FROM public.classes c
  WHERE c.department_id = attendance_sessions.department_id
   AND public.is_own_student_class(auth.uid(), c.id)
 )
);
COMMENT ON POLICY "signed-in sessions read" ON public.attendance_sessions IS 'School admins and department members see authorized sessions; students see sessions belonging to their linked class department.';