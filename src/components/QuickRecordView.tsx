import { useMemo, useState } from 'react';
import {
  AlertCircle,
  Check,
  CheckSquare,
  Clock,
  Search,
  Star,
  Undo2,
  X,
} from 'lucide-react';
import {
  BEHAVIOR_DEFINITIONS,
  computeEffectiveSeverity,
  FREQUENCY_LABELS,
  POSITIVE_CATEGORIES,
  SEVERITY_LABELS,
} from '../data/behaviors';
import {
  BehaviorKey,
  Classroom,
  FrequencyLevel,
  PositiveCategoryKey,
  PositiveTrack,
  SeverityLevel,
  Student,
} from '../types';
import { BehaviorIcon, PositiveIcon } from './BehaviorIcon';
import { FeedbackCard } from './FeedbackCard';
import { formatArabicTime } from '../lib/dateUtils';

interface QuickRecordViewProps {
  classes: Classroom[];
  activeClassId: string;
  onChangeClass: (classId: string) => void;
  students: Student[];
  onRecordNegative: (input: {
    classId: string;
    studentIds: string[];
    behaviorKey: BehaviorKey;
    frequency: FrequencyLevel;
    note: string;
  }) => Promise<void>;
  onRecordPositive: (input: {
    classId: string;
    studentIds: string[];
    track: PositiveTrack;
    categoryKey: PositiveCategoryKey;
    note: string;
  }) => Promise<void>;
  onOpenStudentProfile: (studentId: string) => void;
  onOpenFollowUpModal: (studentId: string) => void;
  lastUndoAvailable?: { label: string; onUndo: () => Promise<void> } | null;
}

export function QuickRecordView({
  classes,
  activeClassId,
  onChangeClass,
  students,
  onRecordNegative,
  onRecordPositive,
  onOpenStudentProfile,
  onOpenFollowUpModal,
  lastUndoAvailable,
}: QuickRecordViewProps) {
  const [mode, setMode] = useState<'negative' | 'positive'>('negative');
  const [selectedStudentIds, setSelectedStudentIds] = useState<string[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedBehavior, setSelectedBehavior] = useState<BehaviorKey>('side_talk');
  const [frequency, setFrequency] = useState<FrequencyLevel>('once');
  const [positiveTrack, setPositiveTrack] = useState<PositiveTrack>('academic');
  const [selectedPositiveKey, setSelectedPositiveKey] =
    useState<PositiveCategoryKey>('excellent_answers');
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [lastFeedback, setLastFeedback] = useState<{
    behaviorKey: BehaviorKey;
    frequency: FrequencyLevel;
    severity: SeverityLevel;
    studentNames: string[];
    firstStudentId: string;
  } | null>(null);
  const [lastPositiveMsg, setLastPositiveMsg] = useState('');

  const classStudents = useMemo(() => {
    const list = activeClassId
      ? students.filter((s) => s.classId === activeClassId)
      : students;
    if (!searchTerm.trim()) return list;
    const q = searchTerm.trim().toLowerCase();
    return list.filter(
      (s) =>
        s.name.toLowerCase().includes(q) || s.internalCode.toLowerCase().includes(q)
    );
  }, [students, activeClassId, searchTerm]);

  const toggleStudent = (id: string) => {
    setSelectedStudentIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const selectAllVisible = () => {
    if (selectedStudentIds.length === classStudents.length && classStudents.length > 0) {
      setSelectedStudentIds([]);
    } else {
      setSelectedStudentIds(classStudents.map((s) => s.id));
    }
  };

  const currentClassId =
    activeClassId ||
    (selectedStudentIds.length > 0
      ? students.find((s) => s.id === selectedStudentIds[0])?.classId ?? ''
      : classes[0]?.id ?? '');

  const handleSave = async () => {
    setError('');
    if (selectedStudentIds.length === 0) {
      setError('يرجى تحديد طالب واحد على الأقل قبل الحفظ.');
      return;
    }
    if (!currentClassId) {
      setError('يرجى اختيار الفصل الدراسي أولًا.');
      return;
    }

    setSaving(true);
    try {
      const selectedStudents = students.filter((s) => selectedStudentIds.includes(s.id));
      const names = selectedStudents.map((s) => s.name);

      // Group by classId in case "all classes" view has students from multiple classes
      const byClass = new Map<string, string[]>();
      for (const s of selectedStudents) {
        const arr = byClass.get(s.classId) ?? [];
        arr.push(s.id);
        byClass.set(s.classId, arr);
      }

      if (mode === 'negative') {
        for (const [cid, ids] of byClass.entries()) {
          await onRecordNegative({
            classId: cid,
            studentIds: ids,
            behaviorKey: selectedBehavior,
            frequency,
            note,
          });
        }
        const def = BEHAVIOR_DEFINITIONS.find((b) => b.key === selectedBehavior)!;
        setLastFeedback({
          behaviorKey: selectedBehavior,
          frequency,
          severity: computeEffectiveSeverity(def.baseSeverity, frequency),
          studentNames: names,
          firstStudentId: selectedStudentIds[0],
        });
        setLastPositiveMsg('');
      } else {
        for (const [cid, ids] of byClass.entries()) {
          await onRecordPositive({
            classId: cid,
            studentIds: ids,
            track: positiveTrack,
            categoryKey: selectedPositiveKey,
            note,
          });
        }
        const cat = POSITIVE_CATEGORIES.find((c) => c.key === selectedPositiveKey);
        setLastPositiveMsg(
          `تم تسجيل تقدير إيجابي (${cat?.label ?? ''}) لـ ${names.join('، ')}`
        );
        setLastFeedback(null);
      }

      setNote('');
      setSelectedStudentIds([]);
      setFrequency('once');
    } catch {
      setError('تعذر حفظ الملاحظة حاليًا. يرجى التحقق من الاتصال والمحاولة مرة أخرى.');
    } finally {
      setSaving(false);
    }
  };

  const trackCategories = POSITIVE_CATEGORIES.filter((c) => c.track === positiveTrack);
  const nowTime = formatArabicTime(new Date().toISOString());

  if (classes.length === 0) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-10 text-center">
        <AlertCircle className="w-10 h-10 text-slate-400 mx-auto mb-3" />
        <h2 className="text-lg font-bold text-slate-900 mb-2 font-display">
          لا توجد فصول دراسية بعد
        </h2>
        <p className="text-sm text-slate-600">
          أضف فصلًا وطلابك أولًا من قسم «إدارة الطلاب» لاستخدام شاشة التسجيل السريع أثناء الحصة.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header Toolbar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <select
            value={activeClassId}
            onChange={(e) => {
              onChangeClass(e.target.value);
              setSelectedStudentIds([]);
            }}
            className="px-3.5 py-2 rounded-lg border border-slate-200 bg-slate-50 text-sm font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#0F6E6E]/25"
            aria-label="اختيار الفصل الدراسي"
          >
            <option value="">جميع الفصول ({students.length})</option>
            {classes.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} — {c.grade} ({c.section})
              </option>
            ))}
          </select>

          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
            <button
              type="button"
              onClick={() => setMode('negative')}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                mode === 'negative'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              تسجيل سلوك سلبي
            </button>
            <button
              type="button"
              onClick={() => setMode('positive')}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 cursor-pointer ${
                mode === 'positive'
                  ? 'bg-emerald-700 text-white shadow-xs'
                  : 'text-slate-600 hover:text-emerald-800'
              }`}
            >
              <Star className="w-3.5 h-3.5" />
              <span>ملاحظة إيجابية</span>
            </button>
          </div>
        </div>

        <div className="flex items-center gap-3 text-xs text-slate-500">
          <span className="inline-flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5" />
            <span>الوقت يُسجَّل تلقائيًا ({nowTime})</span>
          </span>
          {lastUndoAvailable && (
            <button
              type="button"
              onClick={lastUndoAvailable.onUndo}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 font-medium cursor-pointer"
            >
              <Undo2 className="w-3.5 h-3.5" />
              <span>تراجع</span>
            </button>
          )}
        </div>
      </div>

      {/* Main 2-column touch grid */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Students cards (7 cols) */}
        <section className="xl:col-span-7 bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div>
              <h2 className="text-base font-bold text-slate-900 font-display">
                1. اختر طالبًا أو أكثر
              </h2>
              <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                محدد الآن: {selectedStudentIds.length} من {classStudents.length} طالب
              </p>
            </div>
            <div className="flex items-center gap-2">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="بحث سريع..."
                  className="pr-9 pl-3 py-1.5 text-sm rounded-lg border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0F6E6E]/25 w-44 sm:w-52"
                />
              </div>
              <button
                type="button"
                onClick={selectAllVisible}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <CheckSquare className="w-3.5 h-3.5" />
                <span>
                  {selectedStudentIds.length === classStudents.length && classStudents.length > 0
                    ? 'إلغاء الكل'
                    : 'تحديد الكل'}
                </span>
              </button>
            </div>
          </div>

          {classStudents.length === 0 ? (
            <div className="py-12 text-center text-sm text-slate-500">
              لا يوجد طلاب مطابقون للبحث في هذا الفصل.
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {classStudents.map((student) => {
                const isSelected = selectedStudentIds.includes(student.id);
                return (
                  <div
                    key={student.id}
                    className={`rounded-xl border transition-all min-h-[68px] flex flex-col justify-between p-3 ${
                      isSelected
                        ? mode === 'positive'
                          ? 'bg-emerald-50 border-emerald-600 text-emerald-950'
                          : 'bg-[#E8F3F3] border-[#0F6E6E] text-slate-900'
                        : 'bg-white border-slate-200 hover:border-slate-300 text-slate-800'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => toggleStudent(student.id)}
                      className="text-right w-full flex items-start justify-between gap-2 cursor-pointer"
                    >
                      <span className="font-semibold text-sm leading-snug line-clamp-2">
                        {student.name}
                      </span>
                      <span
                        className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 mt-0.5 ${
                          isSelected
                            ? mode === 'positive'
                              ? 'bg-emerald-700 border-emerald-700 text-white'
                              : 'bg-[#0F6E6E] border-[#0F6E6E] text-white'
                            : 'border-slate-300 bg-white'
                        }`}
                      >
                        {isSelected && <Check className="w-3.5 h-3.5" />}
                      </span>
                    </button>
                    <div className="mt-2 flex items-center justify-between text-[11px] text-slate-500">
                      <span className="font-mono tabular-nums">{student.internalCode}</span>
                      <button
                        type="button"
                        onClick={() => onOpenStudentProfile(student.id)}
                        className="hover:text-[#0F6E6E] underline-offset-2 hover:underline cursor-pointer"
                      >
                        الملف
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Action selector panel (5 cols) */}
        <section className="xl:col-span-5 bg-white border border-slate-200 rounded-xl p-5 space-y-5">
          {mode === 'negative' ? (
            <>
              <div>
                <h2 className="text-base font-bold text-slate-900 font-display mb-1">
                  2. اختر السلوك الصفي
                </h2>
                <p className="text-xs text-slate-500">
                  تختلف درجة الخطورة والتدخل التربوي حسب نوع السلوك وتكراره
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-2 gap-2">
                {BEHAVIOR_DEFINITIONS.map((b) => {
                  const active = selectedBehavior === b.key;
                  const sevText =
                    b.baseSeverity === 'high'
                      ? 'text-rose-700'
                      : b.baseSeverity === 'medium'
                      ? 'text-amber-700'
                      : 'text-slate-500';
                  return (
                    <button
                      key={b.key}
                      type="button"
                      onClick={() => setSelectedBehavior(b.key)}
                      className={`text-right p-3 rounded-xl border transition-all flex items-start gap-2.5 min-h-[58px] cursor-pointer ${
                        active
                          ? b.baseSeverity === 'high'
                            ? 'bg-rose-50 border-rose-600 text-rose-950'
                            : 'bg-[#E8F3F3] border-[#0F6E6E] text-slate-900'
                          : 'bg-white border-slate-200 hover:border-slate-300 text-slate-800'
                      }`}
                    >
                      <BehaviorIcon
                        behaviorKey={b.key}
                        className={`w-4.5 h-4.5 shrink-0 mt-0.5 ${
                          active
                            ? b.baseSeverity === 'high'
                              ? 'text-rose-700'
                              : 'text-[#0F6E6E]'
                            : sevText
                        }`}
                      />
                      <div className="min-w-0">
                        <div className="text-xs font-bold leading-snug">{b.shortLabel}</div>
                        <div className={`text-[11px] mt-0.5 ${sevText}`}>
                          {SEVERITY_LABELS[b.baseSeverity]}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>

              <div>
                <p className="text-xs font-semibold text-slate-700 mb-2">درجة التكرار</p>
                <div className="grid grid-cols-3 gap-2">
                  {(['once', 'repeated', 'severe'] as FrequencyLevel[]).map((lvl) => (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() => setFrequency(lvl)}
                      className={`py-2.5 px-2 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
                        frequency === lvl
                          ? lvl === 'severe'
                            ? 'bg-rose-700 border-rose-700 text-white'
                            : lvl === 'repeated'
                            ? 'bg-amber-600 border-amber-600 text-white'
                            : 'bg-slate-900 border-slate-900 text-white'
                          : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      {FREQUENCY_LABELS[lvl]}
                    </button>
                  ))}
                </div>
              </div>
            </>
          ) : (
            <>
              <div>
                <h2 className="text-base font-bold text-slate-900 font-display mb-1">
                  2. اختر مظهر التميز الإيجابي
                </h2>
                <p className="text-xs text-slate-500">
                  سجّل دليلًا فعليًا على التميز العلمي أو الأخلاقي
                </p>
              </div>

              <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-lg">
                <button
                  type="button"
                  onClick={() => {
                    setPositiveTrack('academic');
                    setSelectedPositiveKey('excellent_answers');
                  }}
                  className={`py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                    positiveTrack === 'academic'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  التميز العلمي
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPositiveTrack('moral');
                    setSelectedPositiveKey('respect_peers');
                  }}
                  className={`py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                    positiveTrack === 'moral'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  التميز الأخلاقي
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {trackCategories.map((cat) => {
                  const active = selectedPositiveKey === cat.key;
                  return (
                    <button
                      key={cat.key}
                      type="button"
                      onClick={() => setSelectedPositiveKey(cat.key)}
                      className={`text-right p-3 rounded-xl border transition-all flex items-center gap-2.5 min-h-[50px] cursor-pointer ${
                        active
                          ? 'bg-emerald-50 border-emerald-600 text-emerald-950'
                          : 'bg-white border-slate-200 hover:border-slate-300 text-slate-800'
                      }`}
                    >
                      <PositiveIcon
                        categoryKey={cat.key}
                        className={`w-4 h-4 shrink-0 ${active ? 'text-emerald-700' : 'text-slate-400'}`}
                      />
                      <span className="text-xs font-bold leading-snug">{cat.label}</span>
                    </button>
                  );
                })}
              </div>
            </>
          )}

          <div>
            <label
              htmlFor="quick-note"
              className="block text-xs font-semibold text-slate-700 mb-1.5"
            >
              ملاحظة اختيارية
            </label>
            <textarea
              id="quick-note"
              rows={2}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              maxLength={1000}
              placeholder="اكتب وصفًا مختصرًا للموقف (اختياري)..."
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0F6E6E]/25 resize-none"
            />
          </div>

          {error && (
            <p className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2">
              {error}
            </p>
          )}

          <button
            type="button"
            onClick={handleSave}
            disabled={saving || selectedStudentIds.length === 0}
            className={`w-full py-3.5 rounded-xl font-bold text-sm text-white transition-colors disabled:opacity-50 cursor-pointer ${
              mode === 'positive'
                ? 'bg-emerald-700 hover:bg-emerald-800'
                : 'bg-[#0F6E6E] hover:bg-[#0B5555]'
            }`}
          >
            {saving
              ? 'جارٍ الحفظ الفوري...'
              : mode === 'positive'
              ? `حفظ الملاحظة الإيجابية (${selectedStudentIds.length})`
              : `حفظ السلوك وعرض الإرشاد (${selectedStudentIds.length})`}
          </button>
        </section>
      </div>

      {/* Inline Feedback Card or Positive Confirmation */}
      {lastPositiveMsg && (
        <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 flex items-center justify-between gap-3 animate-soft-reveal">
          <div className="flex items-center gap-2.5 text-emerald-900 text-sm font-medium">
            <Star className="w-5 h-5 text-emerald-700 shrink-0" />
            <span>{lastPositiveMsg}</span>
          </div>
          <button
            type="button"
            onClick={() => setLastPositiveMsg('')}
            className="text-emerald-700 hover:text-emerald-900 p-1 cursor-pointer"
            aria-label="إغلاق الرسالة"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {lastFeedback && (
        <FeedbackCard
          behaviorKey={lastFeedback.behaviorKey}
          frequency={lastFeedback.frequency}
          effectiveSeverity={lastFeedback.severity}
          studentNames={lastFeedback.studentNames}
          onAddFollowUp={() => onOpenFollowUpModal(lastFeedback.firstStudentId)}
        />
      )}
    </div>
  );
}
