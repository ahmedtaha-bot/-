import { useMemo, useState } from 'react';
import { Award, Check, Eye, Star, TrendingUp, UserCheck } from 'lucide-react';
import { POSITIVE_CATEGORIES } from '../data/behaviors';
import { ClassInsights } from '../lib/analytics';
import {
  Classroom,
  PositiveCategoryKey,
  PositiveTrack,
  Student,
} from '../types';
import { PositiveIcon } from './BehaviorIcon';

interface StarsViewProps {
  classes: Classroom[];
  activeClassId: string;
  onChangeClass: (classId: string) => void;
  students: Student[];
  insights: ClassInsights;
  onRecordPositive: (input: {
    classId: string;
    studentIds: string[];
    track: PositiveTrack;
    categoryKey: PositiveCategoryKey;
    note: string;
  }) => Promise<void>;
  onOpenStudentProfile: (studentId: string) => void;
}

export function StarsView({
  classes,
  activeClassId,
  onChangeClass,
  students,
  insights,
  onRecordPositive,
  onOpenStudentProfile,
}: StarsViewProps) {
  const [selectedStudentId, setSelectedStudentId] = useState('');
  const [track, setTrack] = useState<PositiveTrack>('academic');
  const [categoryKey, setCategoryKey] = useState<PositiveCategoryKey>('excellent_answers');
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState('');
  const [comparisonFilter, setComparisonFilter] = useState<'all' | 'quiet' | 'recognized' | 'no_positive'>('all');

  const classStudents = useMemo(
    () => (activeClassId ? students.filter((s) => s.classId === activeClassId) : students),
    [students, activeClassId]
  );

  const trackCategories = POSITIVE_CATEGORIES.filter((c) => c.track === track);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetId = selectedStudentId || classStudents[0]?.id;
    const student = students.find((s) => s.id === targetId);
    if (!student) return;
    setSaving(true);
    setSavedNotice('');
    try {
      await onRecordPositive({
        classId: student.classId,
        studentIds: [student.id],
        track,
        categoryKey,
        note,
      });
      const cat = POSITIVE_CATEGORIES.find((c) => c.key === categoryKey);
      setSavedNotice(`تم توثيق «${cat?.label ?? ''}» للطالب ${student.name}.`);
      setNote('');
    } finally {
      setSaving(false);
    }
  };

  const filteredComparison = useMemo(() => {
    if (comparisonFilter === 'quiet') return insights.unrecognizedQuietStudents;
    if (comparisonFilter === 'recognized') return insights.topRecognizedStudents;
    if (comparisonFilter === 'no_positive') return insights.noPositiveStudents;
    return insights.studentStats;
  }, [insights, comparisonFilter]);

  return (
    <div className="space-y-6">
      {/* Banner header */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 font-display flex items-center gap-2">
            <Award className="w-5 h-5 text-emerald-700" />
            <span>نجوم الفصل – التميز العلمي والأخلاقي</span>
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            لا نعتبر غياب المخالفات دليلًا تلقائيًا على التفوق دون ملاحظة إيجابية فعلية. الهدف منع إغفال الطلاب الهادئين والمجتهدين.
          </p>
        </div>
        <select
          value={activeClassId}
          onChange={(e) => {
            onChangeClass(e.target.value);
            setSelectedStudentId('');
          }}
          className="px-3.5 py-2 rounded-lg border border-slate-200 bg-slate-50 text-sm font-medium text-slate-800"
        >
          <option value="">جميع الفصول</option>
          {classes.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name} — {c.grade}
            </option>
          ))}
        </select>
      </div>

      {/* Record positive observation */}
      <form onSubmit={handleSave} className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-base font-bold text-slate-900 font-display">
            تسجيل مظهر إيجابي موثّق
          </h3>
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
            <button
              type="button"
              onClick={() => {
                setTrack('academic');
                setCategoryKey('excellent_answers');
              }}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${
                track === 'academic' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
              }`}
            >
              أ. التميز العلمي
            </button>
            <button
              type="button"
              onClick={() => {
                setTrack('moral');
                setCategoryKey('respect_teacher');
              }}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${
                track === 'moral' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
              }`}
            >
              ب. التميز الأخلاقي
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">الطالب</label>
            <select
              value={selectedStudentId || classStudents[0]?.id || ''}
              onChange={(e) => setSelectedStudentId(e.target.value)}
              className="w-full px-3 py-2.5 text-sm rounded-lg border border-slate-200 bg-slate-50 focus:bg-white"
            >
              {classStudents.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.internalCode})
                </option>
              ))}
            </select>
          </div>
          <div className="md:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">ملاحظة / دليل فعلي (اختياري)</label>
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              maxLength={1000}
              placeholder="مثال: أجاب عن سؤال التحليل ووضّح الخطوات لزميله بهدوء..."
              className="w-full px-3 py-2.5 text-sm rounded-lg border border-slate-200 bg-slate-50 focus:bg-white"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2">
          {trackCategories.map((cat) => {
            const active = categoryKey === cat.key;
            return (
              <button
                key={cat.key}
                type="button"
                onClick={() => setCategoryKey(cat.key)}
                className={`text-right p-3 rounded-xl border transition-all flex items-center gap-2 cursor-pointer ${
                  active
                    ? 'bg-emerald-50 border-emerald-600 text-emerald-950'
                    : 'bg-white border-slate-200 hover:border-slate-300 text-slate-800'
                }`}
              >
                <PositiveIcon
                  categoryKey={cat.key}
                  className={`w-4 h-4 shrink-0 ${active ? 'text-emerald-700' : 'text-slate-400'}`}
                />
                <span className="text-xs font-semibold leading-snug">{cat.label}</span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          {savedNotice ? (
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-800">
              <Check className="w-4 h-4" />
              {savedNotice}
            </span>
          ) : (
            <span className="text-xs text-slate-500">
              سيُحفظ الدليل مباشرة ضمن الملف السلوكي للطالب.
            </span>
          )}
          <button
            type="submit"
            disabled={saving || classStudents.length === 0}
            className="px-5 py-2.5 rounded-lg bg-emerald-700 text-white text-sm font-semibold hover:bg-emerald-800 disabled:opacity-50 cursor-pointer"
          >
            {saving ? 'جارٍ التوثيق...' : 'تسجيل التميز الإيجابي'}
          </button>
        </div>
      </form>

      {/* Weekly Alert Summary (4 categories) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs text-slate-500 flex items-center gap-1.5 mb-2">
            <Star className="w-4 h-4 text-emerald-700" />
            <span>الأكثر تقديرًا إيجابيًا</span>
          </p>
          <p className="text-2xl font-bold text-slate-900 font-display tabular-nums">
            {insights.topRecognizedStudents.length}
          </p>
          <p className="text-xs text-slate-500 mt-1 truncate">
            {insights.topRecognizedStudents[0]?.student.name ?? 'لا يوجد بعد'}
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs text-slate-500 flex items-center gap-1.5 mb-2">
            <Eye className="w-4 h-4 text-amber-700" />
            <span>دون أي ملاحظة إيجابية</span>
          </p>
          <p className="text-2xl font-bold text-amber-700 font-display tabular-nums">
            {insights.noPositiveStudents.length}
          </p>
          <p className="text-xs text-slate-500 mt-1 tabular-nums">
            منهم {insights.unrecognizedQuietStudents.length} طلاب هادئون
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs text-slate-500 flex items-center gap-1.5 mb-2">
            <UserCheck className="w-4 h-4 text-rose-700" />
            <span>يحتاجون متابعة تربوية</span>
          </p>
          <p className="text-2xl font-bold text-rose-700 font-display tabular-nums">
            {insights.followUpStudents.length}
          </p>
          <p className="text-xs text-slate-500 mt-1 truncate">
            {insights.followUpStudents[0]?.student.name ?? 'لا يوجد حاليًا'}
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs text-slate-500 flex items-center gap-1.5 mb-2">
            <TrendingUp className="w-4 h-4 text-[#0F6E6E]" />
            <span>شهدوا تحسنًا ملحوظًا</span>
          </p>
          <p className="text-2xl font-bold text-[#0F6E6E] font-display tabular-nums">
            {insights.improvedStudents.length}
          </p>
          <p className="text-xs text-slate-500 mt-1 truncate">
            {insights.improvedStudents[0]?.student.name ?? 'بانتظار مقارنة الأسبوع القادم'}
          </p>
        </div>
      </div>

      {/* Smart Alert Table: طلاب يستحقون الانتباه والتقدير */}
      <section className="bg-white border border-slate-200 rounded-xl p-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-4">
          <div>
            <h3 className="text-base font-bold text-slate-900 font-display">
              طلاب يستحقون الانتباه والتقدير
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              يقارن النظام بين من سُجّلت لهم ملاحظات إيجابية ومن لم تُسجّل لهم أي ملاحظة إيجابية بعد
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg">
            {(
              [
                { key: 'all', label: `الكل (${insights.studentStats.length})` },
                { key: 'quiet', label: `طلاب يحتاجون ملاحظة إيجابية (${insights.unrecognizedQuietStudents.length})` },
                { key: 'no_positive', label: `بلا إيجابي (${insights.noPositiveStudents.length})` },
                { key: 'recognized', label: `متميزون موثقون (${insights.topRecognizedStudents.length})` },
              ] as const
            ).map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setComparisonFilter(tab.key)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  comparisonFilter === tab.key
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {filteredComparison.length === 0 ? (
          <p className="text-sm text-slate-500 py-8 text-center">
            لا يوجد طلاب ضمن هذا التصنيف حاليًا.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-right">
              <thead>
                <tr className="border-b border-slate-200 text-xs text-slate-500 font-semibold">
                  <th className="py-3 px-3">الطالب</th>
                  <th className="py-3 px-3">علمي</th>
                  <th className="py-3 px-3">أخلاقي</th>
                  <th className="py-3 px-3">سلبي</th>
                  <th className="py-3 px-3">التوجيه المقترح للمعلم</th>
                  <th className="py-3 px-3">إجراء</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredComparison.map((s) => (
                  <tr key={s.student.id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-3">
                      <button
                        type="button"
                        onClick={() => onOpenStudentProfile(s.student.id)}
                        className="font-semibold text-slate-900 hover:text-[#0F6E6E] hover:underline cursor-pointer"
                      >
                        {s.student.name}
                      </button>
                      <div className="text-[11px] text-slate-500 font-mono tabular-nums">
                        {s.student.internalCode}
                      </div>
                    </td>
                    <td className="py-3 px-3 tabular-nums text-emerald-700 font-medium">
                      {s.academicPositiveCount}
                    </td>
                    <td className="py-3 px-3 tabular-nums text-[#0F6E6E] font-medium">
                      {s.moralPositiveCount}
                    </td>
                    <td className="py-3 px-3 tabular-nums text-amber-700 font-medium">
                      {s.negativeCount}
                    </td>
                    <td className="py-3 px-3 text-xs text-slate-600 max-w-xs">
                      {s.needsPositiveObservation
                        ? 'راقب مشاركته وإنجازه خلال هذا الأسبوع وسجّل أول دليل إيجابي.'
                        : s.positiveCount > 0
                        ? 'موثق إيجابيًا؛ استمر في تعزيز نقاط قوته.'
                        : 'ابحث عن موقف إيجابي حقيقي لتعزيز التوازن والدافعية.'}
                    </td>
                    <td className="py-3 px-3">
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedStudentId(s.student.id);
                          window.scrollTo({ top: 0, behavior: 'smooth' });
                        }}
                        className="text-xs font-medium text-emerald-700 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        توثيق تميز
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
