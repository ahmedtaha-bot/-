import { useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  AlertTriangle,
  ArrowUpLeft,
  Eye,
  Plus,
  Sparkles,
  Star,
  TrendingDown,
  TrendingUp,
  UserCheck,
  Users,
} from 'lucide-react';
import { ClassInsights } from '../lib/analytics';
import { Classroom } from '../types';
import { SEVERITY_LABELS } from '../data/behaviors';

interface DashboardViewProps {
  classes: Classroom[];
  activeClassId: string;
  onChangeClass: (classId: string) => void;
  insights: ClassInsights;
  onGoToQuick: () => void;
  onGoToStudents: () => void;
  onGoToStars: () => void;
  onOpenStudentProfile: (studentId: string) => void;
  onSeedSample?: () => Promise<void>;
  seeding?: boolean;
  demoAlreadySeeded?: boolean;
}

export function DashboardView({
  classes,
  activeClassId,
  onChangeClass,
  insights,
  onGoToQuick,
  onGoToStudents,
  onGoToStars,
  onOpenStudentProfile,
  onSeedSample,
  seeding = false,
  demoAlreadySeeded = false,
}: DashboardViewProps) {
  const [chartRange, setChartRange] = useState<'weekly' | 'monthly'>('weekly');

  if (classes.length === 0) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-10 md:p-14 text-center max-w-2xl mx-auto mt-6">
        <div className="w-12 h-12 rounded-xl bg-[#E8F3F3] text-[#0F6E6E] flex items-center justify-center mx-auto mb-5">
          <Users className="w-6 h-6" />
        </div>
        <h2 className="text-2xl font-bold text-slate-900 font-display mb-3">
          مرحبًا بك في مرصد السلوك الصفي
        </h2>
        <p className="text-sm text-slate-600 leading-relaxed mb-8">
          ابدأ بإضافة فصلك الدراسي الأول وقائمة الطلاب يدويًا أو عبر استيراد ملف Excel، أو أضف فصلًا تجريبيًا لاستكشاف كافة المزايا مباشرة.
        </p>
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
          <button
            type="button"
            onClick={onGoToStudents}
            className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-[#0F6E6E] text-white text-sm font-medium hover:bg-[#0B5555] transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>إضافة فصل وطلاب الآن</span>
          </button>
          {onSeedSample && !demoAlreadySeeded && (
            <button
              type="button"
              onClick={onSeedSample}
              disabled={seeding}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-lg border border-slate-200 bg-white text-slate-700 text-sm font-medium hover:bg-slate-50 transition-colors disabled:opacity-60 cursor-pointer"
            >
              <Sparkles className="w-4 h-4 text-[#0F6E6E]" />
              <span>{seeding ? 'جارٍ إضافة النموذج...' : 'إضافة فصل تجريبي للاستكشاف'}</span>
            </button>
          )}
        </div>
      </div>
    );
  }

  const kpis = [
    {
      label: 'عدد الطلاب',
      value: insights.totalStudents,
      sub: activeClassId ? 'في الفصل المحدد' : `عبر ${classes.length} فصول`,
      icon: Users,
      tone: 'text-slate-900',
    },
    {
      label: 'سلبية اليوم',
      value: insights.todayNegativeCount,
      sub: `هذا الأسبوع: ${insights.weekNegativeCount}`,
      icon: AlertTriangle,
      tone: insights.todayNegativeCount > 0 ? 'text-amber-700' : 'text-slate-900',
    },
    {
      label: 'إيجابية اليوم',
      value: insights.todayPositiveCount,
      sub: `هذا الأسبوع: ${insights.weekPositiveCount}`,
      icon: Star,
      tone: 'text-emerald-700',
    },
    {
      label: 'مؤشر التحسن',
      value:
        insights.improvementDeltaPercent !== null
          ? `${insights.improvementDeltaPercent >= 0 ? '+' : ''}${insights.improvementDeltaPercent}%`
          : '—',
      sub:
        insights.improvementDeltaPercent !== null
          ? 'مقارنة بالأسبوع السابق'
          : 'تُحسب بعد أسبوعين',
      icon:
        insights.improvementDeltaPercent !== null && insights.improvementDeltaPercent < 0
          ? TrendingDown
          : TrendingUp,
      tone:
        insights.improvementDeltaPercent !== null && insights.improvementDeltaPercent > 0
          ? 'text-emerald-700'
          : insights.improvementDeltaPercent !== null && insights.improvementDeltaPercent < 0
          ? 'text-rose-700'
          : 'text-slate-700',
    },
  ];

  const secondaryStats = [
    {
      label: 'طلاب يحتاجون متابعة',
      value: insights.followUpStudents.length,
      action: onGoToStars,
      accent: insights.followUpStudents.length > 0 ? 'text-rose-700' : 'text-slate-900',
    },
    {
      label: 'طلاب متميزون (بدليل مسجل)',
      value: insights.topRecognizedStudents.length,
      action: onGoToStars,
      accent: 'text-emerald-700',
    },
    {
      label: 'دون ملاحظة إيجابية بعد',
      value: insights.noPositiveStudents.length,
      action: onGoToStars,
      accent: insights.noPositiveStudents.length > 0 ? 'text-amber-700' : 'text-slate-900',
    },
    {
      label: 'أكثر سلوك تكرارًا',
      value: insights.topBehaviors[0]?.label ?? 'لا يوجد',
      action: onGoToQuick,
      accent: 'text-slate-900',
      isText: true,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <p className="text-xs text-slate-500">
            نرصد السلوك لننمي التميز · نظرة شاملة على توازن الفصل
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <select
            value={activeClassId}
            onChange={(e) => onChangeClass(e.target.value)}
            className="px-3.5 py-2 rounded-lg border border-slate-200 bg-white text-sm font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#0F6E6E]/25"
            aria-label="تصفية حسب الفصل"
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
            onClick={onGoToQuick}
            className="px-4 py-2 rounded-lg bg-[#0F6E6E] text-white text-sm font-medium hover:bg-[#0B5555] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            تسجيل سريع
          </button>
        </div>
      </div>

      {/* Primary KPI Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {kpis.map((item) => {
          const Icon = item.icon;
          return (
            <div
              key={item.label}
              className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between"
            >
              <div className="flex items-center justify-between gap-2 mb-3">
                <span className="text-xs font-medium text-slate-500">{item.label}</span>
                <Icon className="w-4 h-4 text-slate-400 shrink-0" />
              </div>
              <div className={`text-2xl md:text-3xl font-bold font-display tabular-nums ${item.tone}`}>
                {item.value}
              </div>
              <p className="text-xs text-slate-500 mt-1.5 tabular-nums">{item.sub}</p>
            </div>
          );
        })}
      </div>

      {/* Secondary summary strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {secondaryStats.map((s) => (
          <button
            key={s.label}
            type="button"
            onClick={s.action}
            className="bg-white border border-slate-200 hover:border-slate-300 rounded-xl px-5 py-4 text-right transition-colors flex items-center justify-between gap-2 cursor-pointer"
          >
            <div className="min-w-0">
              <p className="text-xs text-slate-500 truncate">{s.label}</p>
              <p
                className={`mt-1 font-bold ${
                  s.isText ? 'text-sm truncate' : 'text-xl tabular-nums font-display'
                } ${s.accent}`}
              >
                {s.value}
              </p>
            </div>
            <ArrowUpLeft className="w-4 h-4 text-slate-400 shrink-0" />
          </button>
        ))}
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
            <div>
              <h2 className="text-base font-bold text-slate-900 font-display">
                تطور السلوك الصفي (الإيجابي والسلبي)
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                {chartRange === 'weekly' ? 'آخر 7 أيام' : 'آخر 4 أسابيع'}
              </p>
            </div>
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
              <button
                type="button"
                onClick={() => setChartRange('weekly')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                  chartRange === 'weekly'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                أسبوعي
              </button>
              <button
                type="button"
                onClick={() => setChartRange('monthly')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                  chartRange === 'monthly'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                شهري
              </button>
            </div>
          </div>

          <div className="h-[280px] w-full" dir="ltr">
            <ResponsiveContainer width="100%" height="100%">
              {chartRange === 'weekly' ? (
                <LineChart data={insights.weeklySeries} margin={{ top: 10, right: 16, left: -12, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="label" tick={{ fontSize: 12, fill: '#64748B' }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#64748B' }} />
                  <Tooltip
                    contentStyle={{
                      borderRadius: '10px',
                      border: '1px solid #E2E8F0',
                      fontSize: '12px',
                      direction: 'rtl',
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                  <Line
                    type="monotone"
                    dataKey="positive"
                    name="إيجابي"
                    stroke="#15803D"
                    strokeWidth={2.5}
                    dot={{ r: 3.5 }}
                  />
                  <Line
                    type="monotone"
                    dataKey="negative"
                    name="سلبي"
                    stroke="#D97706"
                    strokeWidth={2.5}
                    dot={{ r: 3.5 }}
                  />
                </LineChart>
              ) : (
                <BarChart data={insights.monthlySeries} margin={{ top: 10, right: 16, left: -12, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="label" tick={{ fontSize: 12, fill: '#64748B' }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#64748B' }} />
                  <Tooltip
                    contentStyle={{
                      borderRadius: '10px',
                      border: '1px solid #E2E8F0',
                      fontSize: '12px',
                      direction: 'rtl',
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                  <Bar dataKey="positive" name="إيجابي" fill="#15803D" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="negative" name="سلبي" fill="#D97706" radius={[4, 4, 0, 0]} />
                </BarChart>
              )}
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-5 flex flex-col">
          <h2 className="text-base font-bold text-slate-900 font-display mb-1">
            أكثر السلوكيات تكرارًا
          </h2>
          <p className="text-xs text-slate-500 mb-4">مرتبة حسب عدد المرات المسجلة</p>

          {insights.topBehaviors.length === 0 ? (
            <div className="flex-1 flex items-center justify-center text-sm text-slate-500 py-8 text-center">
              لا توجد ملاحظات سلوكية سلبية مسجلة حتى الآن.
            </div>
          ) : (
            <div className="space-y-3.5">
              {insights.topBehaviors.slice(0, 6).map((b) => {
                const max = insights.topBehaviors[0].count || 1;
                const pct = Math.round((b.count / max) * 100);
                const barColor =
                  b.severity === 'high'
                    ? 'bg-rose-600'
                    : b.severity === 'medium'
                    ? 'bg-amber-500'
                    : 'bg-[#0F6E6E]';
                return (
                  <div key={b.key}>
                    <div className="flex items-center justify-between text-xs mb-1">
                      <span className="font-medium text-slate-800">{b.label}</span>
                      <span className="text-slate-500 tabular-nums">
                        {b.count} · {SEVERITY_LABELS[b.severity as 'low' | 'medium' | 'high']}
                      </span>
                    </div>
                    <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                      <div className={`h-full rounded-full ${barColor}`} style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Weekly Attention Alert Panels */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between gap-2 mb-3">
            <h2 className="text-base font-bold text-slate-900 font-display flex items-center gap-2">
              <Eye className="w-4.5 h-4.5 text-amber-700" />
              <span>طلاب يحتاجون إلى ملاحظة إيجابية</span>
            </h2>
            <button
              type="button"
              onClick={onGoToStars}
              className="text-xs font-medium text-[#0F6E6E] hover:underline cursor-pointer"
            >
              عرض الكل
            </button>
          </div>
          <p className="text-xs text-slate-500 leading-relaxed mb-4">
            طلاب هادئون لا توجد لهم مخالفات ولكن لم يُسجّل لهم تقدير إيجابي بعد. راقب مشاركتهم ثم سجّل التميز عند وجود دليل فعلي.
          </p>
          {insights.unrecognizedQuietStudents.length === 0 ? (
            <p className="text-sm text-slate-500 py-3">
              ممتاز! جميع الطلاب الهادئين لديهم ملاحظات إيجابية مسجلة أو قيد المتابعة.
            </p>
          ) : (
            <div className="divide-y divide-slate-100">
              {insights.unrecognizedQuietStudents.slice(0, 5).map((s) => (
                <div key={s.student.id} className="py-2.5 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-medium text-slate-900">{s.student.name}</p>
                    <p className="text-xs text-slate-500 tabular-nums">
                      {s.student.internalCode} · {s.student.grade} - {s.student.section}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onOpenStudentProfile(s.student.id)}
                    className="text-xs font-medium text-[#0F6E6E] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    فتح الملف
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between gap-2 mb-3">
            <h2 className="text-base font-bold text-slate-900 font-display flex items-center gap-2">
              <UserCheck className="w-4.5 h-4.5 text-rose-700" />
              <span>طلاب يحتاجون إلى متابعة تربوية</span>
            </h2>
            <button
              type="button"
              onClick={onGoToQuick}
              className="text-xs font-medium text-[#0F6E6E] hover:underline cursor-pointer"
            >
              تسجيل متابعة
            </button>
          </div>
          <p className="text-xs text-slate-500 leading-relaxed mb-4">
            بناءً على تكرار السلوك أو درجة خطورته، وليس على حكم دائم على شخصية الطالب.
          </p>
          {insights.followUpStudents.length === 0 ? (
            <p className="text-sm text-slate-500 py-3">
              لا يوجد طلاب ضمن قائمة المتابعة التربوية حاليًا.
            </p>
          ) : (
            <div className="divide-y divide-slate-100">
              {insights.followUpStudents.slice(0, 5).map((s) => (
                <div key={s.student.id} className="py-2.5 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-medium text-slate-900">{s.student.name}</p>
                    <p className="text-xs text-slate-500 tabular-nums">
                      سلبي: {s.negativeCount} · مرتفع الخطورة: {s.highSeverityCount} · إيجابي: {s.positiveCount}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onOpenStudentProfile(s.student.id)}
                    className="text-xs font-medium text-[#0F6E6E] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    عرض الملف
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
