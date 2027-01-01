export type BehaviorKey =
  | 'side_talk'
  | 'interrupting'
  | 'missing_tools'
  | 'non_participation'
  | 'sleeping'
  | 'playing'
  | 'laughter_disruption'
  | 'mockery'
  | 'missing_homework';

export type SeverityLevel = 'low' | 'medium' | 'high';
export type FrequencyLevel = 'once' | 'repeated' | 'severe';
export type PositiveTrack = 'academic' | 'moral';

export type PositiveCategoryKey =
  | 'excellent_answers'
  | 'activity_quality'
  | 'homework_completion'
  | 'creative_thinking'
  | 'learning_initiative'
  | 'peer_academic_help'
  | 'respect_teacher'
  | 'respect_peers'
  | 'cooperation'
  | 'commitment'
  | 'responsibility'
  | 'helping_others'
  | 'honesty';

export type FollowUpActionType =
  | 'in_class'
  | 'individual'
  | 'parent'
  | 'counselor'
  | 'positive_check';

export type FollowUpStatus = 'planned' | 'in_progress' | 'completed';

export interface TeacherProfile {
  uid: string;
  displayName: string;
  email: string;
  schoolName?: string;
  subject?: string;
  demoSeeded?: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Classroom {
  id: string;
  teacherId: string;
  name: string;
  grade: string;
  section: string;
  academicYear?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Student {
  id: string;
  teacherId: string;
  classId: string;
  name: string;
  grade: string;
  section: string;
  internalCode: string;
  pedagogicalNotes?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface BehaviorRecord {
  id: string;
  teacherId: string;
  classId: string;
  studentId: string;
  behaviorKey: BehaviorKey;
  behaviorLabel: string;
  severity: SeverityLevel;
  frequency: FrequencyLevel;
  note?: string;
  recordedAtIso: string;
  dateKey: string;
  weekKey: string;
  immediateAction?: string;
  suggestedPhrase?: string;
  preventiveAction?: string;
  needsIndividualFollowUp?: boolean;
  needsParentOrCounselor?: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface PositiveRecord {
  id: string;
  teacherId: string;
  classId: string;
  studentId: string;
  track: PositiveTrack;
  categoryKey: PositiveCategoryKey;
  categoryLabel: string;
  note?: string;
  recordedAtIso: string;
  dateKey: string;
  weekKey: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface TeacherFeedback {
  id: string;
  teacherId: string;
  classId: string;
  studentId: string;
  behaviorRecordId: string;
  interpretation: string;
  immediateAction: string;
  suggestedPhrase: string;
  preventiveAction: string;
  followUpGuidance: string;
  parentCounselorGuidance: string;
  createdAt?: unknown;
}

export interface FollowUpAction {
  id: string;
  teacherId: string;
  classId: string;
  studentId: string;
  behaviorRecordId?: string;
  actionType: FollowUpActionType;
  description: string;
  outcome?: string;
  status: FollowUpStatus;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface WeeklyReport {
  id: string;
  teacherId: string;
  classId: string;
  weekKey: string;
  weekStart: string;
  weekEnd: string;
  totalStudents: number;
  negativeCount: number;
  positiveCount: number;
  topRecognizedCount?: number;
  unrecognizedCount?: number;
  followUpCount?: number;
  improvedCount?: number;
  notes?: string;
  createdAt?: unknown;
}

export type ActiveTab =
  | 'dashboard'
  | 'quick'
  | 'students'
  | 'stars'
  | 'reports'
  | 'assistant'
  | 'profile';

export interface UndoToastItem {
  id: string;
  message: string;
  undo: () => Promise<void>;
}
