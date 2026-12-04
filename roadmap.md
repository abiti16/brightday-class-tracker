# Attendance periods
- [x] Store independent Morning and Afternoon records, preserving existing attendance as Morning.
- [x] Add period options to attendance, dashboard and reports, including QR marking and exports.
- [x] Test independent saves and corrections and verify signed-in desktop/mobile views.
- [x] Commit verified changes.

# Department privileges
- [x] Add two editable departments and enforce department-scoped attendance, student and report access.
- [x] Add department assignment for classes and manager/teacher access controls for staff.
- [x] Verify manager isolation, independent periods and signed-in desktop/mobile workflows.
- [x] Commit verified changes.

# Super-admin permissions and AI
- [x] Add department CRUD and explicit take/edit grants controlled only by the super admin.
- [x] Enforce saved-session corrections separately from initial attendance recording.
- [x] Add AI Gateway conflict review of saved permissions with no automatic grants.
- [x] Verify signed-in CRUD, permissions, AI output and tests; commit changes.
# Staff & roles saving
- [x] Verify department CRUD, permission rules and staff grants save and persist for the super admin.
- [x] Keep attendance grants when only a staff member's department role changes.
# Approvals, student accounts and department sessions
- [ ] Save unmarked (unscanned) students as absent when attendance is saved.
- [ ] Registration requests: super admin approves new accounts as student/teacher/admin or declines them.
- [ ] Student role linked to a student record; students see only their own attendance; can be promoted to teacher.
- [ ] Department-named attendance sessions (name + time) managed by the super admin, used on attendance, dashboard and reports.
- [x] Students page: filter by number of days attended.
- [ ] Verify signed-in, run tests, commit.

# Class schedule export
- [x] Export all classes with their department sessions (name, start time, student count) to PDF and Excel.
- [x] Embed an Ethiopic-capable font so Amharic class and session names print in PDFs.
- [x] Verify downloads signed-in and commit.

# Reports days filter
- [x] Finish days-attended / days-recorded comparisons using the selected report dates and session; keep totals and exports filtered.
- [x] Verify the signed-in empty state; test comparisons, reset, student selection and exports with isolated browser samples (the database currently has no students/attendance); run all tests and commit.

# Bulk deletion
- [ ] Add shared row selection and count-based confirmation; keep selection limited to the current visible list.
- [ ] Add selected/delete-all controls to students, classes/grades and department/session management with existing permission checks.
- [ ] Include saved attendance on Attendance/Reports and registered accounts on Staff; protect the current account and every super admin.
- [ ] Test selection safeguards and verify permitted deletion, cancellation and refresh in the app; commit.

# Flexible weekly class scheduling
- [x] Store teacher-owned weekly programs with scoped access and duplicate protection.
- [x] Add create/edit/delete forms and weekly timetable on Classes without changing attendance sessions.
- [x] Test validation/access and verify saved schedules, edits, deletion and mobile layout; commit.

# Admin-managed program types
- [x] Add persistent program types with admin-only management and active-type reads for staff.
- [x] Add Program Type Management to the dashboard with create, deactivate/reactivate and safe delete.
- [x] Load schedule form options from active program types while preserving historical schedules.
- [x] Test live database access/lifecycle rules; verify signed-in admin CRUD, custom schedule saves, inactive-option exclusion and historical editing; commit.
