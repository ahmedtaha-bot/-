# Security Specification — مرصد السلوك الصفي

## 1. Data Invariants
- Every document in `teachers`, `classes`, `students`, `behaviorRecords`, `positiveRecords`, `teacherFeedback`, `followUpActions`, and `weeklyReports` belongs strictly to a single authenticated and email-verified teacher (`teacherId == request.auth.uid`).
- A teacher can never read, list, create, update, or delete any document belonging to another teacher.
- A `Student` cannot be created unless its referenced `classId` exists and is owned by `request.auth.uid`.
- A `BehaviorRecord`, `PositiveRecord`, `FollowUpAction`, `TeacherFeedback`, or `WeeklyReport` cannot be created unless its referenced `classId` exists and is owned by `request.auth.uid` (and `studentId` exists and is owned by `request.auth.uid` when applicable).
- All server-managed timestamps (`createdAt`, `updatedAt`) must equal `request.time`.
- Ownership fields (`teacherId`, `uid`) and creation timestamps (`createdAt`) are immutable after creation.
- A `FollowUpAction` whose `status` is `'completed'` is terminally locked against further updates.

## 2. The "Dirty Dozen" Attack Payloads (All Must Return `PERMISSION_DENIED`)
1. Unauthenticated read of `/students` or `/behaviorRecords`.
2. Unverified email user attempting to create a `/classes` document.
3. Teacher A reading Teacher B's `/teachers/{teacherB}` profile (PII leak).
4. Teacher A listing `/students` without `where('teacherId', '==', teacherA.uid)` (blanket query).
5. Teacher A creating a `/students` document with `teacherId: teacherB.uid` (identity spoofing).
6. Teacher A creating a `/students` document referencing Teacher B's `classId` (cross-tenant orphan).
7. Shadow field injection: creating a `/classes` document with an extra field `isAdmin: true`.
8. Resource poisoning: creating a document with ID longer than 128 chars or containing invalid symbols.
9. Value poisoning on update: updating `/students/{id}.name` to a boolean or 2000-char string.
10. Timestamp tampering: creating a `/behaviorRecords` doc with a client-supplied past `createdAt`.
11. Immutable field tampering: updating `/students/{id}` to change `teacherId` or `createdAt`.
12. Terminal state bypass: updating a `/followUpActions/{id}` document that already has `status: 'completed'`.
