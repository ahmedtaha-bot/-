import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  Printer,
  Star,
  Trash2,
} from 'lucide-react';
import {
  BehaviorRecord,
  Classroom,
  FollowUpAction,
  FollowUpActionType,
  FollowUpStatus,
  PositiveRecord,
  Student,
  TeacherFeedback,
} from '../types';
import {
  ACTION_TYPE_LABELS,
  FREQUENCY_LABELS,
  SEVERITY_LABELS,
} from '../data/behaviors';
import { formatArabicDateTime } from '../lib/dateUtils';
import { FeedbackCard } from './FeedbackCard';

interface StudentProfileViewProps {
  student: Student;
  classroom?: Classroom;
  behaviorRecords: BehaviorRecord[];
  positiveRecords: PositiveRecord[];
  teacherFeedback: TeacherFeedback[];
  followUpActions: FollowUpAction[];
  onBack: () => void;
  onAddFollowUp: (input: {
    classId: string;
    studentId: string;
    actionType: FollowUpActionType;
    description: string;
    outcome?: string;
    status: FollowUpStatus;
  }) => Promise<void>;
  onUpdateFollowUp: (
    actionId: string,
    updates: {
      actionType: FollowUpActionType;
      description: string;
      outcome?: string;
      status: FollowUpStatus;
    }
  ) => Promise<void>;
  onDeleteFollowUp: (actionId: string) => Promise<void>;
  onUpdateStudentNotes: (student: Student, newNotes: string) => Promise<void>;
  onDeleteBehaviorRecord: (recordId: string) => Promise<void>;
  onDeletePositiveRecord: (recordId: string) => Promise<void>;
}

export function StudentProfileView({
  student,
  classroom,
  behaviorRecords,
  positiveRecords,
  teacherFeedback,
  followUpActions,
  onBack,
  onAddFollowUp,
  onUpdateFollowUp,
  onDeleteFollowUp,
  onUpdateStudentNotes,
  onDeleteBehaviorRecord,
  onDeletePositiveRecord,
}: StudentProfileViewProps) {
  const [actionType, setActionType] = useState<FollowUpActionType>('individual');
  const [actionDesc, setActionDesc] = useState('');
  const [actionOutcome, setActionOutcome] = useState('');
  const [actionStatus, setActionStatus] = useState<FollowUpStatus>('planned');
  const [savingAction, setSavingAction] = useState(false);

  const [teacherNotes, setTeacherNotes] = useState(student.pedagogicalNotes ?? '');
  const [savingNotes, setSavingNotes] = useState(false);
  const [notesSaved, setNotesSaved] = useState(false);
  const [expandedFeedbackId, setExpandedFeedbackId] = useState<string | null>(null);

  const studentBehaviors = useMemo(
    () =>
      behaviorRecords
        .filter((r) => r.studentId === student.id)
        .sort((a, b) => b.recordedAtIso.localeCompare(a.recordedAtIso)),
    [behaviorRecords, student.id]
  );

  const studentPositives = useMemo(
    () =>
      positiveRecords
        .filter((r) => r.studentId === student.id)
        .sort((a, b) => b.recordedAtIso.localeCompare(a.recordedAtIso)),
    [positiveRecords, student.id]
  );

  const studentActions = useMemo(
    () => followUpActions.filter((a) => a.studentId === student.id),
    [followUpActions, student.id]
  );

  const feedbackByRecord = useMemo(
    () => new Map(teacherFeedback.map((f) => [f.behaviorRecordId, f])),
    [teacherFeedback]
  );

  const timeline = useMemo(() => {
    const items: {
      id: string;
      kind: 'negative' | 'positive';
      dateIso: string;
      title: string;
      subtitle: string;
      note?: string;
      severity?: string;
      behaviorRecord?: BehaviorRecord;
    }[] = [];

    for (const r of studentBehaviors) {
      items.push({
        id: r.id,
        kind: 'negative',
        dateIso: r.recordedAtIso,
        title: r.behaviorLabel,
        subtitle: `${FREQUENCY_LABELS[r.frequency]} · خطورة ${SEVERITY_LABELS[r.severity]}`,
        note: r.note,
        severity: r.severity,
        behaviorRecord: r,
      });
    }
    for (const p of studentPositives) {
      items.push({
        id: p.id,
        kind: 'positive',
        dateIso: p.recordedAtIso,
        title: p.categoryLabel,
        subtitle: p.track === 'academic' ? 'تميز علمي' : 'تميز أخلاقي',
        note: p.note,
      });
    }
    return items.sort((a, b) => b.dateIso.localeCompare(a.dateIso));
  }, [studentBehaviors, studentPositives]);

  const behaviorBreakdown = useMemo(() => {
    const map = new Map<string, number>();
    for (const r of studentBehaviors) {
      map.set(r.behaviorLabel, (map.get(r.behaviorLabel) ?? 0) + 1);
    }
    return Array.from(map.entries()).sort((a, b) => b[1] - a[1]);
  }, [studentBehaviors]);

  const handleAddAction = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!actionDesc.trim()) return;
    setSavingAction(true);
    try {
      await onAddFollowUp({
        classId: student.classId,
        studentId: student.id,
        actionType,
        description: actionDesc,
        outcome: actionOutcome,
        status: actionStatus,
      });
      setActionDesc('');
      setActionOutcome('');
      setActionStatus('planned');
    } finally {
      setSavingAction(false);
    }
  };

  const handleSaveNotes = async () => {
    setSavingNotes(true);
    setNotesSaved(false);
    try {
      await onUpdateStudentNotes(student, teacherNotes);
      setNotesSaved(true);
      setTimeout(() => setNotesSaved(false), 2000);
    } finally {
      setSavingNotes(false);
    }
  };

  // Qualitative progress summary — never labels the student with a simplistic numeric judgment score
  const progressText =
    studentPositives.length === 0 && studentBehaviors.length === 0
      ? 'لا توجد ملاحظات مسجلة لهذا الطالب بعد؛ يُنصح بملاحظة مشاركته لتسجيل أول دليل إيجابي.'
      : studentPositives.length > studentBehaviors.length
      ? 'يظهر السجل توازنًا إيجابيًا واضحًا ومشاركة بناءة قابلة للتعزيز المستمر.'
      : studentBehaviors.length > 0 && studentPositives.length === 0
      ? 'توجد ملاحظات سلوكية تحتاج دعمًا دون توثيق نقاط قوة بعد؛ احرص على رصد المواقف الإيجابية.'
      : 'سجل متنوع يتطلب متابعة هادئة تجمع بين دعم السلوك الإيجابي ومعالجة المواقف المتكررة.';

  return (
    <div className="space-y-6 print-area">
      {/* Top action bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 no-print">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 text-sm font-medium text-slate-700 hover:text-slate-900 cursor-pointer"
        >
          <ArrowRight className="w-4 h-4" />
          <span>العودة إلى القائمة</span>
        </button>
        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-200 bg-white text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
        >
          <Printer className="w-4 h-4" />
          <span>طباعة / تصدير PDF</span>
        </button>
      </div>

      {/* Print Header */}
      <div className="print-only border-b border-slate-300 pb-4 mb-4">
        <h1 className="text-xl font-bold">مرصد السلوك الصفي — الملف السلوكي للطالب</h1>
        <p className="text-xs text-slate-600 mt-1">نرصد السلوك لننمي التميز</p>
      </div>

      {/* Student summary header */}
      <section className="bg-white border border-slate-200 rounded-xl p-6">
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
          <div>
            <p className="text-xs text-slate-500 font-mono tabular-nums mb-1">
              {student.internalCode} · {classroom?.name ?? `${student.grade} - ${student.section}`}
            </p>
            <h2 className="text-2xl font-bold text-slate-900 font-display">{student.name}</h2>
            <p className="text-sm text-slate-600 mt-2 max-w-2xl leading-relaxed">
              {progressText}
            </p>
          </div>
          <div className="flex items-center gap-6 shrink-0 pt-2 md:pt-0">
            <div>
              <p className="text-xs text-slate-500">إجمالي الإيجابية</p>
              <p className="text-2xl font-bold text-emerald-700 font-display tabular-nums mt-0.5">
                {studentPositives.length}
              </p>
            </div>
            <div className="h-10 w-px bg-slate-200" />
            <div>
              <p className="text-xs text-slate-500">إجمالي السلبية</p>
              <p className="text-2xl font-bold text-amber-700 font-display tabular-nums mt-0.5">
                {studentBehaviors.length}
              </p>
            </div>
          </div>
        </div>

        {behaviorBreakdown.length > 0 && (
          <div className="mt-5 pt-4 border-t border-slate-100">
            <p className="text-xs font-semibold text-slate-500 mb-2">أنواع السلوكيات المسجلة</p>
            <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-700">
              {behaviorBreakdown.map(([label, count]) => (
                <span key={label} className="tabular-nums">
                  {label} ({count})
                </span>
              ))}
            </div>
          </div>
        )}
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Timeline (7 cols) */}
        <section className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-5">
          <h3 className="text-base font-bold text-slate-900 font-display mb-4">
            الخط الزمني لتطور السلوك
          </h3>

          {timeline.length === 0 ? (
            <p className="text-sm text-slate-500 py-8 text-center">
              لا توجد ملاحظات مسجلة لهذا الطالب حتى الآن.
            </p>
          ) : (
            <div className="space-y-4">
              {timeline.map((item) => {
                const fb = item.behaviorRecord ? feedbackByRecord.get(item.behaviorRecord.id) : undefined;
                const isExpanded = expandedFeedbackId === item.id;
                return (
                  <div
                    key={item.id}
                    className="border border-slate-200 rounded-xl p-4"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-3">
                        <div
                          className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 mt-0.5 ${
                            item.kind === 'positive'
                              ? 'bg-emerald-50 text-emerald-700'
                              : item.severity === 'high'
                              ? 'bg-rose-50 text-rose-700'
                              : 'bg-amber-50 text-amber-700'
                          }`}
                        >
                          {item.kind === 'positive' ? (
                            <Star className="w-4 h-4" />
                          ) : (
                            <AlertTriangle className="w-4 h-4" />
                          )}
                        </div>
                        <div>
                          <p className="text-sm font-bold text-slate-900">{item.title}</p>
                          <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                            {item.subtitle} · {formatArabicDateTime(item.dateIso)}
                          </p>
                          {item.note && (
                            <p className="text-xs text-slate-700 mt-2 leading-relaxed">
                              ملاحظة المعلم: {item.note}
                            </p>
                          )}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          item.kind === 'positive'
                            ? onDeletePositiveRecord(item.id)
                            : onDeleteBehaviorRecord(item.id)
                        }
                        className="text-slate-400 hover:text-rose-700 p-1 no-print cursor-pointer"
                        aria-label="حذف السجل"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    {item.kind === 'negative' && item.behaviorRecord && (
                      <div className="mt-3 pt-3 border-t border-slate-100">
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedFeedbackId(isExpanded ? null : item.id)
                          }
                          className="text-xs font-medium text-[#0F6E6E] hover:underline no-print cursor-pointer"
                        >
                          {isExpanded ? 'إخفاء التغذية الراجعة' : 'عرض التغذية الراجعة التربوية'}
                        </button>
                        {(isExpanded || fb) && isExpanded && (
                          <div className="mt-3">
                            <FeedbackCard
                              behaviorKey={item.behaviorRecord.behaviorKey}
                              frequency={item.behaviorRecord.frequency}
                              effectiveSeverity={item.behaviorRecord.severity}
                              compact
                            />
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Teacher notes & Follow-up actions (5 cols) */}
        <div className="lg:col-span-5 space-y-6">
          <section className="bg-white border border-slate-200 rounded-xl p-5">
            <h3 className="text-base font-bold text-slate-900 font-display mb-3">
              ملاحظات المعلم التربوية
            </h3>
            <textarea
              rows={3}
              value={teacherNotes}
              onChange={(e) => setTeacherNotes(e.target.value)}
              maxLength={1000}
              placeholder="دوّن ملاحظات مساندة عن نقاط القوة أو ظروف الدعم..."
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0F6E6E]/25 resize-none"
            />
            <div className="mt-2.5 flex items-center justify-between no-print">
              <span className="text-xs text-emerald-700">
                {notesSaved ? 'تم حفظ الملاحظات' : ''}
              </span>
              <button
                type="button"
                onClick={handleSaveNotes}
                disabled={savingNotes}
                className="px-4 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-medium hover:bg-slate-800 disabled:opacity-60 cursor-pointer"
              >
                {savingNotes ? 'جارٍ الحفظ...' : 'حفظ الملاحظات'}
              </button>
            </div>
          </section>

          <section className="bg-white border border-slate-200 rounded-xl p-5">
            <h3 className="text-base font-bold text-slate-900 font-display mb-3 flex items-center gap-2">
              <ClipboardCheck className="w-4.5 h-4.5 text-[#0F6E6E]" />
              <span>الإجراءات التي اتخذها المعلم</span>
            </h3>

            <form onSubmit={handleAddAction} className="space-y-3 mb-5 pb-5 border-b border-slate-100 no-print">
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={actionType}
                  onChange={(e) => setActionType(e.target.value as FollowUpActionType)}
                  className="px-2.5 py-2 text-xs rounded-lg border border-slate-200 bg-slate-50"
                >
                  {(Object.keys(ACTION_TYPE_LABELS) as FollowUpActionType[]).map((k) => (
                    <option key={k} value={k}>
                      {ACTION_TYPE_LABELS[k]}
                    </option>
                  ))}
                </select>
                <select
                  value={actionStatus}
                  onChange={(e) => setActionStatus(e.target.value as FollowUpStatus)}
                  className="px-2.5 py-2 text-xs rounded-lg border border-slate-200 bg-slate-50"
                >
                  <option value="planned">مخطط</option>
                  <option value="in_progress">قيد التنفيذ</option>
                  <option value="completed">مكتمل</option>
                </select>
              </div>
              <input
                type="text"
                required
                value={actionDesc}
                onChange={(e) => setActionDesc(e.target.value)}
                maxLength={800}
                placeholder="وصف الإجراء المتخذ..."
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 bg-slate-50 focus:bg-white"
              />
              <input
                type="text"
                value={actionOutcome}
                onChange={(e) => setActionOutcome(e.target.value)}
                maxLength={800}
                placeholder="النتيجة أو الملاحظة اللاحقة (اختياري)..."
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 bg-slate-50 focus:bg-white"
              />
              <button
                type="submit"
                disabled={savingAction}
                className="w-full py-2 rounded-lg bg-[#0F6E6E] text-white text-xs font-semibold hover:bg-[#0B5555] disabled:opacity-60 cursor-pointer"
              >
                {savingAction ? 'جارٍ الإضافة...' : 'إضافة إجراء متابعة'}
              </button>
            </form>

            {studentActions.length === 0 ? (
              <p className="text-xs text-slate-500 py-3 text-center">
                لم تُسجّل إجراءات متابعة بعد.
              </p>
            ) : (
              <div className="space-y-3">
                {studentActions.map((act) => (
                  <div
                    key={act.id}
                    className="rounded-lg border border-slate-200 p-3 text-xs space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-slate-900">
                        {ACTION_TYPE_LABELS[act.actionType]}
                      </span>
                      <div className="flex items-center gap-2">
                        <span
                          className={
                            act.status === 'completed'
                              ? 'text-emerald-700 font-medium inline-flex items-center gap-1'
                              : act.status === 'in_progress'
                              ? 'text-amber-700 font-medium'
                              : 'text-slate-500'
                          }
                        >
                          {act.status === 'completed' && <CheckCircle2 className="w-3.5 h-3.5" />}
                          {act.status === 'completed'
                            ? 'مكتمل'
                            : act.status === 'in_progress'
                            ? 'قيد التنفيذ'
                            : 'مخطط'}
                        </span>
                        <button
                          type="button"
                          onClick={() => onDeleteFollowUp(act.id)}
                          className="text-slate-400 hover:text-rose-700 no-print cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                    <p className="text-slate-700 leading-relaxed">{act.description}</p>
                    {act.outcome && (
                      <p className="text-slate-500">النتيجة: {act.outcome}</p>
                    )}
                    {act.status !== 'completed' && (
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateFollowUp(act.id, {
                            actionType: act.actionType,
                            description: act.description,
                            outcome: act.outcome,
                            status: 'completed',
                          })
                        }
                        className="text-[#0F6E6E] font-medium hover:underline no-print cursor-pointer"
                      >
                        تحديد كمكتمل
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
