import { useState } from 'react';
import {
  Archive,
  Database,
  FileSpreadsheet,
  FileText,
  Printer,
  Save,
} from 'lucide-react';
import { ClassInsights } from '../lib/analytics';
import {
  exportFullBackupJson,
  exportReportToExcel,
  ReportType,
} from '../lib/excel';
import {
  BehaviorRecord,
  Classroom,
  FollowUpAction,
  PositiveRecord,
  Student,
  WeeklyReport,
} from '../types';
import { formatArabicDate, getDateKey } from '../lib/dateUtils';
import { SEVERITY_LABELS } from '../data/behaviors';

interface ReportsViewProps {
  classes: Classroom[];
  activeClassId: string;
  onChangeClass: (classId: string) => void;
  students: Student[];
  behaviorRecords: BehaviorRecord[];
  positiveRecords: PositiveRecord[];
  followUpActions: FollowUpAction[];
  weeklyReports: WeeklyReport[];
  insights: ClassInsights;
  onSaveWeeklySnapshot: (notes: string) => Promise<void>;
}

const REPORT_CARDS: { key: ReportType; title: string; description: string }[] = [
  { key: 'daily', title: 'تقرير سلوك الفصل اليومي', description: 'جميع الملاحظات الإيجابية والسلبية المسجلة اليوم مع الإجراءات.' },
  { key: 'weekly', title: 'التقرير الأسبوعي', description: 'ملخص الأسبوع الدراسي الحالي واتجاهات الفصل.' },
  { key: 'monthly', title: 'التقرير الشهري', description: 'سجل شامل لملاحظات الشهر الحالي مقارنة بالأنماط.' },
  { key: 'students', title: 'تقرير كل طالب', description: 'بطاقة إحصائية موحدة لكل طالب دون أحكام رقمية مبسطة.' },
  { key: 'common_behaviors', title: 'تقرير السلوكيات الأكثر انتشارًا', description: 'ترتيب السلوكيات السلبية حسب عدد المرات ودرجة الخطورة.' },
  { key: 'stars', title: 'تقرير الطلاب المتميزين', description: 'الطلاب ذوو التميز العلمي والأخلاقي الموثّق بدليل.' },
  { key: 'unrecognized', title: 'الطلاب الذين لم يحصلوا على تقدير إيجابي', description: 'قائمة لضمان عدم إغفال الطلاب الهادئين والمجتهدين.' },
  { key: 'improvement', title: 'تقرير التحسن مقارنة بالفترات السابقة', description: 'مقارنة الأسبوع الحالي بالأسبوع السابق لكل طالب.' },
];

export function ReportsView({
  classes,
  activeClassId,
  onChangeClass,
  students,
  behaviorRecords,
  positiveRecords,
  followUpActions,
  weeklyReports,
  insights,
  onSaveWeeklySnapshot,
}: ReportsViewProps) {
  const [selectedReport, setSelectedReport] = useState<ReportType>('weekly');
  const [snapshotNote, setSnapshotNote] = useState('');
  const [savingSnap, setSavingSnap] = useState(false);
  const [snapMsg, setSnapMsg] = useState('');

  const activeClass = classes.find((c) => c.id === activeClassId) ?? null;

  const handleSaveSnapshot = async () => {
    if (!activeClass) {
      setSnapMsg('يرجى اختيار فصل محدد لحفظ لقطة التقرير الأسبوعي.');
      return;
    }
    setSavingSnap(true);
    setSnapMsg('');
    try {
      await onSaveWeeklySnapshot(snapshotNote);
      setSnapshotNote('');
      setSnapMsg('تم حفظ لقطة التقرير الأسبوعي في قاعدة البيانات.');
    } finally {
      setSavingSnap(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Toolbar */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 no-print">
        <div>
          <h2 className="text-lg font-bold text-slate-900 font-display">التقارير والتحليلات</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            تصدير منظم باللغة العربية إلى Excel أو PDF قابل للطباعة
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={activeClassId}
            onChange={(e) => onChangeClass(e.target.value)}
            className="px-3.5 py-2 rounded-lg border border-slate-200 bg-slate-50 text-sm font-medium text-slate-800"
          >
            <option value="">جميع الفصول</option>
            {classes.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} — {c.grade}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() =>
              exportReportToExcel(
                selectedReport,
                activeClass,
                students,
                behaviorRecords,
                positiveRecords,
                followUpActions
              )
            }
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0F6E6E] text-white text-xs font-semibold hover:bg-[#0B5555] cursor-pointer"
          >
            <FileSpreadsheet className="w-4 h-4" />
            <span>تصدير Excel</span>
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            <span>طباعة / PDF</span>
          </button>
        </div>
      </div>

      {/* Report Selector Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 no-print">
        {REPORT_CARDS.map((card) => {
          const active = selectedReport === card.key;
          return (
            <button
              key={card.key}
              type="button"
              onClick={() => setSelectedReport(card.key)}
              className={`text-right p-4 rounded-xl border transition-all flex flex-col justify-between cursor-pointer ${
                active
                  ? 'bg-[#E8F3F3] border-[#0F6E6E] text-slate-900'
                  : 'bg-white border-slate-200 hover:border-slate-300 text-slate-800'
              }`}
            >
              <div className="flex items-start justify-between gap-2 mb-1.5">
                <span className="text-xs font-bold leading-snug">{card.title}</span>
                <FileText
                  className={`w-4 h-4 shrink-0 ${active ? 'text-[#0F6E6E]' : 'text-slate-400'}`}
                />
              </div>
              <p className="text-[11px] text-slate-500 leading-relaxed">{card.description}</p>
            </button>
          );
        })}
      </div>

      {/* Printable Preview Area */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 print-area">
        <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-slate-200 mb-5">
          <div>
            <p className="text-xs text-[#0F6E6E] font-medium">مرصد السلوك الصفي · نرصد السلوك لننمي التميز</p>
            <h3 className="text-xl font-bold text-slate-900 font-display mt-1">
              {REPORT_CARDS.find((r) => r.key === selectedReport)?.title}
            </h3>
            <p className="text-xs text-slate-500 mt-1 tabular-nums">
              {activeClass ? `${activeClass.name} — ${activeClass.grade}` : 'جميع الفصول'} · تاريخ الإصدار: {formatArabicDate(getDateKey())}
            </p>
          </div>
          <div className="flex items-center gap-5 text-xs tabular-nums">
            <div>
              <span className="text-slate-500 block">الطلاب</span>
              <strong className="text-lg text-slate-900">{insights.totalStudents}</strong>
            </div>
            <div>
              <span className="text-slate-500 block">إيجابي</span>
              <strong className="text-lg text-emerald-700">{positiveRecords.length}</strong>
            </div>
            <div>
              <span className="text-slate-500 block">سلبي</span>
              <strong className="text-lg text-amber-700">{behaviorRecords.length}</strong>
            </div>
          </div>
        </div>

        {/* Dynamic report content */}
        {selectedReport === 'common_behaviors' ? (
          <table className="w-full text-sm text-right">
            <thead>
              <tr className="border-b border-slate-200 text-xs text-slate-500 font-semibold">
                <th className="py-2.5 px-3">#</th>
                <th className="py-2.5 px-3">السلوك</th>
                <th className="py-2.5 px-3">الخطورة الأساسية</th>
                <th className="py-2.5 px-3">عدد التكرار</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {insights.topBehaviors.length === 0 ? (
                <tr>
                  <td colSpan={4} className="py-6 text-center text-slate-500">
                    لا توجد بيانات سلوكية سلبية مسجلة.
                  </td>
                </tr>
              ) : (
                insights.topBehaviors.map((b, i) => (
                  <tr key={b.key}>
                    <td className="py-2.5 px-3 tabular-nums">{i + 1}</td>
                    <td className="py-2.5 px-3 font-medium">{b.label}</td>
                    <td className="py-2.5 px-3">
                      {SEVERITY_LABELS[b.severity as 'low' | 'medium' | 'high']}
                    </td>
                    <td className="py-2.5 px-3 tabular-nums font-bold">{b.count}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-right">
              <thead>
                <tr className="border-b border-slate-200 text-xs text-slate-500 font-semibold">
                  <th className="py-2.5 px-3">الرقم</th>
                  <th className="py-2.5 px-3">الطالب</th>
                  <th className="py-2.5 px-3">إيجابي</th>
                  <th className="py-2.5 px-3">سلبي</th>
                  <th className="py-2.5 px-3">حالة المتابعة والتقدير</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {(selectedReport === 'stars'
                  ? insights.topRecognizedStudents
                  : selectedReport === 'unrecognized'
                  ? insights.noPositiveStudents
                  : selectedReport === 'improvement'
                  ? insights.improvedStudents
                  : insights.studentStats
                ).map((s) => (
                  <tr key={s.student.id}>
                    <td className="py-2.5 px-3 font-mono text-xs text-slate-500 tabular-nums">
                      {s.student.internalCode}
                    </td>
                    <td className="py-2.5 px-3 font-semibold text-slate-900">{s.student.name}</td>
                    <td className="py-2.5 px-3 tabular-nums text-emerald-700 font-medium">
                      {s.positiveCount}
                    </td>
                    <td className="py-2.5 px-3 tabular-nums text-amber-700 font-medium">
                      {s.negativeCount}
                    </td>
                    <td className="py-2.5 px-3 text-xs text-slate-600">
                      {s.needsPositiveObservation
                        ? 'هادئ — يحتاج ملاحظة إيجابية'
                        : s.needsFollowUp
                        ? 'يحتاج متابعة تربوية'
                        : s.isStarStudent
                        ? 'تميز موثّق'
                        : s.improvedRecently
                        ? 'تحسن ملحوظ'
                        : 'متابعة اعتيادية'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Weekly Snapshot & Backup */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 no-print">
        <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
          <h3 className="text-base font-bold text-slate-900 font-display flex items-center gap-2">
            <Archive className="w-4.5 h-4.5 text-[#0F6E6E]" />
            <span>حفظ لقطة التقرير الأسبوعي</span>
          </h3>
          <textarea
            rows={2}
            value={snapshotNote}
            onChange={(e) => setSnapshotNote(e.target.value)}
            maxLength={1200}
            placeholder="ملاحظات المعلم لهذا الأسبوع (اختياري)..."
            className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 bg-slate-50 focus:bg-white resize-none"
          />
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs text-slate-500">{snapMsg || `عدد اللقطات المحفوظة: ${weeklyReports.length}`}</span>
            <button
              type="button"
              onClick={handleSaveSnapshot}
              disabled={savingSnap || !activeClass}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-slate-900 text-white text-xs font-medium hover:bg-slate-800 disabled:opacity-50 cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{savingSnap ? 'جارٍ الحفظ...' : 'حفظ اللقطة'}</span>
            </button>
          </div>
        </section>

        <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
          <h3 className="text-base font-bold text-slate-900 font-display flex items-center gap-2">
            <Database className="w-4.5 h-4.5 text-[#0F6E6E]" />
            <span>النسخ الاحتياطي وتصدير البيانات</span>
          </h3>
          <p className="text-xs text-slate-600 leading-relaxed">
            احتفظ بنسخة احتياطية كاملة من جميع بيانات الفصول والطلاب والملاحظات بصيغة Excel أو JSON في جهازك.
          </p>
          <div className="flex flex-wrap gap-2 pt-1">
            <button
              type="button"
              onClick={() =>
                exportReportToExcel(
                  'full_backup',
                  activeClass,
                  students,
                  behaviorRecords,
                  positiveRecords,
                  followUpActions
                )
              }
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              <FileSpreadsheet className="w-4 h-4 text-emerald-700" />
              <span>نسخة احتياطية Excel</span>
            </button>
            <button
              type="button"
              onClick={() =>
                exportFullBackupJson({
                  classroom: activeClass,
                  classes,
                  students,
                  behaviorRecords,
                  positiveRecords,
                  followUpActions,
                })
              }
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              <Database className="w-4 h-4 text-[#0F6E6E]" />
              <span>نسخة احتياطية JSON</span>
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}
