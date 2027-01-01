import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  BehaviorKey,
  BehaviorRecord,
  Classroom,
  FollowUpAction,
  FollowUpActionType,
  FollowUpStatus,
  FrequencyLevel,
  PositiveCategoryKey,
  PositiveRecord,
  PositiveTrack,
  Student,
  TeacherFeedback,
  TeacherProfile,
  WeeklyReport,
} from '../types';
import {
  BEHAVIOR_MAP,
  buildGuidanceFlags,
  computeEffectiveSeverity,
  POSITIVE_CATEGORIES,
} from '../data/behaviors';
import { getDateKey, getWeekBounds, getWeekKey } from '../lib/dateUtils';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { ImportedStudentRow } from '../lib/excel';

function genId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 9);
  return `${prefix}_${Date.now().toString(36)}_${rand}`;
}

function clamp(str: string | undefined, max: number): string {
  return (str ?? '').trim().slice(0, max);
}

// ---- Teacher Profile ----
export async function ensureTeacherProfile(user: {
  uid: string;
  displayName: string | null;
  email: string | null;
}): Promise<TeacherProfile> {
  const path = `teachers/${user.uid}`;
  const ref = doc(db, 'teachers', user.uid);
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      return snap.data() as TeacherProfile;
    }
    const profile = {
      uid: user.uid,
      displayName: clamp(user.displayName || user.email?.split('@')[0] || 'معلم', 120),
      email: clamp(user.email || '', 200),
      schoolName: '',
      subject: '',
      demoSeeded: false,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    await setDoc(ref, profile);
    return profile as TeacherProfile;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateTeacherProfile(
  uid: string,
  updates: { displayName?: string; schoolName?: string; subject?: string }
): Promise<void> {
  const path = `teachers/${uid}`;
  try {
    await updateDoc(doc(db, 'teachers', uid), {
      ...(updates.displayName !== undefined ? { displayName: clamp(updates.displayName, 120) || 'معلم' } : {}),
      ...(updates.schoolName !== undefined ? { schoolName: clamp(updates.schoolName, 160) } : {}),
      ...(updates.subject !== undefined ? { subject: clamp(updates.subject, 120) } : {}),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// ---- Load Teacher Data (Bounded Queries) ----
export interface LoadedWorkspaceData {
  classes: Classroom[];
  students: Student[];
  behaviorRecords: BehaviorRecord[];
  positiveRecords: PositiveRecord[];
  teacherFeedback: TeacherFeedback[];
  followUpActions: FollowUpAction[];
  weeklyReports: WeeklyReport[];
}

export async function loadTeacherWorkspace(teacherId: string): Promise<LoadedWorkspaceData> {
  const fetchCol = async <T>(name: string, maxItems: number): Promise<T[]> => {
    try {
      const q = query(collection(db, name), where('teacherId', '==', teacherId), limit(maxItems));
      const snap = await getDocs(q);
      return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Record<string, unknown>) }) as T);
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, name);
    }
  };

  const [classes, students, behaviorRecords, positiveRecords, teacherFeedback, followUpActions, weeklyReports] =
    await Promise.all([
      fetchCol<Classroom>('classes', 50),
      fetchCol<Student>('students', 400),
      fetchCol<BehaviorRecord>('behaviorRecords', 500),
      fetchCol<PositiveRecord>('positiveRecords', 500),
      fetchCol<TeacherFeedback>('teacherFeedback', 300),
      fetchCol<FollowUpAction>('followUpActions', 300),
      fetchCol<WeeklyReport>('weeklyReports', 60),
    ]);

  behaviorRecords.sort((a, b) => b.recordedAtIso.localeCompare(a.recordedAtIso));
  positiveRecords.sort((a, b) => b.recordedAtIso.localeCompare(a.recordedAtIso));
  students.sort((a, b) => a.name.localeCompare(b.name, 'ar'));
  classes.sort((a, b) => a.name.localeCompare(b.name, 'ar'));

  return {
    classes,
    students,
    behaviorRecords,
    positiveRecords,
    teacherFeedback,
    followUpActions,
    weeklyReports,
  };
}

// ---- Classes ----
export async function createClassroom(
  teacherId: string,
  input: { name: string; grade: string; section: string; academicYear?: string }
): Promise<Classroom> {
  const id = genId('cls');
  const path = `classes/${id}`;
  const data = {
    teacherId,
    name: clamp(input.name, 100),
    grade: clamp(input.grade, 60),
    section: clamp(input.section, 40),
    academicYear: clamp(input.academicYear || '2026-2027', 30),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  try {
    await setDoc(doc(db, 'classes', id), data);
    return { id, ...data };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateClassroom(
  classId: string,
  updates: { name: string; grade: string; section: string; academicYear?: string }
): Promise<void> {
  const path = `classes/${classId}`;
  try {
    await updateDoc(doc(db, 'classes', classId), {
      name: clamp(updates.name, 100),
      grade: clamp(updates.grade, 60),
      section: clamp(updates.section, 40),
      academicYear: clamp(updates.academicYear || '', 30),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteClassroom(classId: string): Promise<void> {
  const path = `classes/${classId}`;
  try {
    await deleteDoc(doc(db, 'classes', classId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ---- Students ----
export async function createStudent(
  teacherId: string,
  input: {
    classId: string;
    name: string;
    grade: string;
    section: string;
    internalCode: string;
    pedagogicalNotes?: string;
  }
): Promise<Student> {
  const id = genId('std');
  const path = `students/${id}`;
  const data = {
    teacherId,
    classId: input.classId,
    name: clamp(input.name, 120),
    grade: clamp(input.grade, 60),
    section: clamp(input.section, 40),
    internalCode: clamp(input.internalCode, 40),
    pedagogicalNotes: clamp(input.pedagogicalNotes, 1000),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  try {
    await setDoc(doc(db, 'students', id), data);
    return { id, ...data };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function importStudentsBatch(
  teacherId: string,
  classroom: Classroom,
  rows: ImportedStudentRow[],
  existingCount: number
): Promise<Student[]> {
  const created: Student[] = [];
  const chunkSize = 150;
  try {
    for (let i = 0; i < rows.length; i += chunkSize) {
      const chunk = rows.slice(i, i + chunkSize);
      const batch = writeBatch(db);
      chunk.forEach((row, idx) => {
        const id = genId('std');
        const seq = existingCount + i + idx + 1;
        const data = {
          teacherId,
          classId: classroom.id,
          name: clamp(row.name, 120),
          grade: clamp(row.grade || classroom.grade, 60),
          section: clamp(row.section || classroom.section, 40),
          internalCode: clamp(row.internalCode || `S-${String(seq).padStart(3, '0')}`, 40),
          pedagogicalNotes: clamp(row.pedagogicalNotes, 1000),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        };
        batch.set(doc(db, 'students', id), data);
        created.push({ id, ...data });
      });
      await batch.commit();
    }
    return created;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'students');
  }
}

export async function updateStudent(
  studentId: string,
  updates: {
    classId: string;
    name: string;
    grade: string;
    section: string;
    internalCode: string;
    pedagogicalNotes?: string;
  }
): Promise<void> {
  const path = `students/${studentId}`;
  try {
    await updateDoc(doc(db, 'students', studentId), {
      classId: updates.classId,
      name: clamp(updates.name, 120),
      grade: clamp(updates.grade, 60),
      section: clamp(updates.section, 40),
      internalCode: clamp(updates.internalCode, 40),
      pedagogicalNotes: clamp(updates.pedagogicalNotes, 1000),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteStudent(studentId: string): Promise<void> {
  const path = `students/${studentId}`;
  try {
    await deleteDoc(doc(db, 'students', studentId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ---- Behavior Records + Feedback (Atomic writeBatch) ----
export async function recordNegativeBehaviorsBatch(
  teacherId: string,
  classId: string,
  studentIds: string[],
  behaviorKey: BehaviorKey,
  frequency: FrequencyLevel,
  note?: string
): Promise<{ records: BehaviorRecord[]; feedbacks: TeacherFeedback[] }> {
  const def = BEHAVIOR_MAP[behaviorKey];
  const severity = computeEffectiveSeverity(def.baseSeverity, frequency);
  const flags = buildGuidanceFlags(def, frequency);
  const now = new Date();
  const recordedAtIso = now.toISOString();
  const dateKey = getDateKey(now);
  const weekKey = getWeekKey(now);

  const records: BehaviorRecord[] = [];
  const feedbacks: TeacherFeedback[] = [];
  const batch = writeBatch(db);

  for (const studentId of studentIds) {
    const recId = genId('bhv');
    const fbId = genId('fbk');
    const recData = {
      teacherId,
      classId,
      studentId,
      behaviorKey,
      behaviorLabel: clamp(def.label, 100),
      severity,
      frequency,
      note: clamp(note, 1000),
      recordedAtIso,
      dateKey,
      weekKey,
      immediateAction: clamp(def.immediateAction, 600),
      suggestedPhrase: clamp(def.suggestedPhrase, 400),
      preventiveAction: clamp(def.preventiveAction, 600),
      needsIndividualFollowUp: flags.needsIndividualFollowUp,
      needsParentOrCounselor: flags.needsParentOrCounselor,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    const fbData = {
      teacherId,
      classId,
      studentId,
      behaviorRecordId: recId,
      interpretation: clamp(def.interpretation, 1000),
      immediateAction: clamp(def.immediateAction, 600),
      suggestedPhrase: clamp(def.suggestedPhrase, 500),
      preventiveAction: clamp(def.preventiveAction, 600),
      followUpGuidance: clamp(def.followUpGuidance, 600),
      parentCounselorGuidance: clamp(def.parentCounselorGuidance, 600),
      createdAt: serverTimestamp(),
    };

    batch.set(doc(db, 'behaviorRecords', recId), recData);
    batch.set(doc(db, 'teacherFeedback', fbId), fbData);
    records.push({ id: recId, ...recData });
    feedbacks.push({ id: fbId, ...fbData });
  }

  try {
    await batch.commit();
    return { records, feedbacks };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'behaviorRecords');
  }
}

export async function deleteBehaviorRecordsBatch(recordIds: string[], feedbackIds: string[]): Promise<void> {
  const batch = writeBatch(db);
  for (const id of recordIds) {
    batch.delete(doc(db, 'behaviorRecords', id));
  }
  for (const id of feedbackIds) {
    batch.delete(doc(db, 'teacherFeedback', id));
  }
  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, 'behaviorRecords');
  }
}

// ---- Positive Records ----
export async function recordPositiveBehaviorsBatch(
  teacherId: string,
  classId: string,
  studentIds: string[],
  track: PositiveTrack,
  categoryKey: PositiveCategoryKey,
  note?: string
): Promise<PositiveRecord[]> {
  const def = POSITIVE_CATEGORIES.find((c) => c.key === categoryKey);
  const label = def?.label ?? 'تميز صفي';
  const now = new Date();
  const recordedAtIso = now.toISOString();
  const dateKey = getDateKey(now);
  const weekKey = getWeekKey(now);
  const created: PositiveRecord[] = [];
  const batch = writeBatch(db);

  for (const studentId of studentIds) {
    const id = genId('pos');
    const data = {
      teacherId,
      classId,
      studentId,
      track,
      categoryKey,
      categoryLabel: clamp(label, 100),
      note: clamp(note, 1000),
      recordedAtIso,
      dateKey,
      weekKey,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    batch.set(doc(db, 'positiveRecords', id), data);
    created.push({ id, ...data });
  }

  try {
    await batch.commit();
    return created;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'positiveRecords');
  }
}

export async function deletePositiveRecordsBatch(ids: string[]): Promise<void> {
  const batch = writeBatch(db);
  for (const id of ids) {
    batch.delete(doc(db, 'positiveRecords', id));
  }
  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, 'positiveRecords');
  }
}

// ---- Follow-Up Actions ----
export async function createFollowUpAction(
  teacherId: string,
  input: {
    classId: string;
    studentId: string;
    behaviorRecordId?: string;
    actionType: FollowUpActionType;
    description: string;
    outcome?: string;
    status: FollowUpStatus;
  }
): Promise<FollowUpAction> {
  const id = genId('act');
  const path = `followUpActions/${id}`;
  const data = {
    teacherId,
    classId: input.classId,
    studentId: input.studentId,
    ...(input.behaviorRecordId ? { behaviorRecordId: input.behaviorRecordId } : {}),
    actionType: input.actionType,
    description: clamp(input.description, 800),
    outcome: clamp(input.outcome, 800),
    status: input.status,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  try {
    await setDoc(doc(db, 'followUpActions', id), data);
    return { id, ...data };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateFollowUpAction(
  actionId: string,
  updates: {
    actionType: FollowUpActionType;
    description: string;
    outcome?: string;
    status: FollowUpStatus;
  }
): Promise<void> {
  const path = `followUpActions/${actionId}`;
  try {
    await updateDoc(doc(db, 'followUpActions', actionId), {
      actionType: updates.actionType,
      description: clamp(updates.description, 800),
      outcome: clamp(updates.outcome, 800),
      status: updates.status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteFollowUpAction(actionId: string): Promise<void> {
  const path = `followUpActions/${actionId}`;
  try {
    await deleteDoc(doc(db, 'followUpActions', actionId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ---- Weekly Report Snapshot ----
export async function saveWeeklyReportSnapshot(
  teacherId: string,
  classId: string,
  stats: {
    totalStudents: number;
    negativeCount: number;
    positiveCount: number;
    topRecognizedCount: number;
    unrecognizedCount: number;
    followUpCount: number;
    improvedCount: number;
    notes?: string;
  }
): Promise<WeeklyReport> {
  const id = genId('rep');
  const path = `weeklyReports/${id}`;
  const bounds = getWeekBounds();
  const data = {
    teacherId,
    classId,
    weekKey: getWeekKey(),
    weekStart: bounds.start,
    weekEnd: bounds.end,
    totalStudents: stats.totalStudents,
    negativeCount: stats.negativeCount,
    positiveCount: stats.positiveCount,
    topRecognizedCount: stats.topRecognizedCount,
    unrecognizedCount: stats.unrecognizedCount,
    followUpCount: stats.followUpCount,
    improvedCount: stats.improvedCount,
    notes: clamp(stats.notes, 1200),
    createdAt: serverTimestamp(),
  };
  try {
    await setDoc(doc(db, 'weeklyReports', id), data);
    return { id, ...data };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

// ---- Guarded One-Time Sample Classroom Seed (<= 10 docs total) ----
export async function seedSampleClassroom(teacherId: string): Promise<boolean> {
  const tRef = doc(db, 'teachers', teacherId);
  let stepPath = `teachers/${teacherId}`;
  try {
    const tSnap = await getDoc(tRef);
    if (tSnap.exists() && tSnap.data()?.demoSeeded === true) {
      return false;
    }

    const classId = genId('cls');
    const now = new Date();
    const prevDate = new Date(now);
    prevDate.setDate(now.getDate() - 7);

    // Step 1: Create classroom first so ownsClass(classId) passes on subsequent writes
    stepPath = `classes/${classId}`;
    await setDoc(doc(db, 'classes', classId), {
      teacherId,
      name: 'السادس أ',
      grade: 'السادس الابتدائي',
      section: 'أ',
      academicYear: '2026-2027',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    // Step 2: Create 5 students in a batch now that classes/{classId} exists on the server
    stepPath = 'students';
    const studentBatch = writeBatch(db);
    const sampleStudents = [
      { code: 'S-101', name: 'عمر طارق السالم', notes: 'متفاعل في المناقشات العلمية' },
      { code: 'S-102', name: 'مريم عبد الله حسن', notes: 'هادئة ومواظبة، تحتاج فرصًا لإبراز تميزها' },
      { code: 'S-103', name: 'يوسف كريم منصور', notes: 'طاقة عالية، يستجيب للأدوار القيادية' },
      { code: 'S-104', name: 'لينا سامي الشريف', notes: 'تساعد زميلاتها في حل الأنشطة' },
      { code: 'S-105', name: 'آدم فؤاد الناصر', notes: 'هادئ ومنظم' },
    ];

    const studentIds: string[] = [];
    for (const s of sampleStudents) {
      const sid = genId('std');
      studentIds.push(sid);
      studentBatch.set(doc(db, 'students', sid), {
        teacherId,
        classId,
        name: s.name,
        grade: 'السادس الابتدائي',
        section: 'أ',
        internalCode: s.code,
        pedagogicalNotes: s.notes,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    await studentBatch.commit();

    // Step 3: Commit sample observations and mark demoSeeded once class & students exist
    stepPath = 'positiveRecords/behaviorRecords';
    const obsBatch = writeBatch(db);
    obsBatch.set(doc(db, 'positiveRecords', genId('pos')), {
      teacherId,
      classId,
      studentId: studentIds[0],
      track: 'academic',
      categoryKey: 'excellent_answers',
      categoryLabel: 'التفوق في الإجابات',
      note: 'قدم شرحًا مميزًا للنشاط التطبيقي.',
      recordedAtIso: now.toISOString(),
      dateKey: getDateKey(now),
      weekKey: getWeekKey(now),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    obsBatch.set(doc(db, 'positiveRecords', genId('pos')), {
      teacherId,
      classId,
      studentId: studentIds[3],
      track: 'moral',
      categoryKey: 'helping_others',
      categoryLabel: 'المبادرة إلى مساعدة الآخرين',
      note: 'ساعدت زميلتها بهدوء أثناء النشاط الجماعي.',
      recordedAtIso: now.toISOString(),
      dateKey: getDateKey(now),
      weekKey: getWeekKey(now),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    const intDef = BEHAVIOR_MAP.interrupting;
    obsBatch.set(doc(db, 'behaviorRecords', genId('bhv')), {
      teacherId,
      classId,
      studentId: studentIds[2],
      behaviorKey: 'interrupting',
      behaviorLabel: intDef.label,
      severity: 'medium',
      frequency: 'repeated',
      note: 'حماس زائد للمشاركة قبل انتهاء السؤال.',
      recordedAtIso: prevDate.toISOString(),
      dateKey: getDateKey(prevDate),
      weekKey: getWeekKey(prevDate),
      immediateAction: intDef.immediateAction,
      suggestedPhrase: intDef.suggestedPhrase,
      preventiveAction: intDef.preventiveAction,
      needsIndividualFollowUp: true,
      needsParentOrCounselor: false,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    const hwDef = BEHAVIOR_MAP.missing_homework;
    obsBatch.set(doc(db, 'behaviorRecords', genId('bhv')), {
      teacherId,
      classId,
      studentId: studentIds[2],
      behaviorKey: 'missing_homework',
      behaviorLabel: hwDef.label,
      severity: 'medium',
      frequency: 'once',
      note: 'تم الاتفاق على التسليم غدًا.',
      recordedAtIso: now.toISOString(),
      dateKey: getDateKey(now),
      weekKey: getWeekKey(now),
      immediateAction: hwDef.immediateAction,
      suggestedPhrase: hwDef.suggestedPhrase,
      preventiveAction: hwDef.preventiveAction,
      needsIndividualFollowUp: true,
      needsParentOrCounselor: false,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    obsBatch.update(tRef, {
      demoSeeded: true,
      updatedAt: serverTimestamp(),
    });

    await obsBatch.commit();
    return true;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, stepPath);
  }
}
