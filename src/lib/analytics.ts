import {
  BehaviorKey,
  BehaviorRecord,
  Classroom,
  FollowUpAction,
  PositiveRecord,
  Student,
} from '../types';
import { BEHAVIOR_MAP, FREQUENCY_LABELS, SEVERITY_LABELS } from '../data/behaviors';
import { getDateKey, getRecentDays, getRecentWeeks, getWeekKey } from './dateUtils';

export interface StudentAnalytics {
  student: Student;
  negativeCount: number;
  positiveCount: number;
  academicPositiveCount: number;
  moralPositiveCount: number;
  highSeverityCount: number;
  repeatedNegativeCount: number;
  hasAnyPositive: boolean;
  hasAnyNegative: boolean;
  needsPositiveObservation: boolean; // Quiet students with 0 negative & 0 positive
  needsFollowUp: boolean;
  isStarStudent: boolean; // Strictly requires documented positive evidence
  improvedRecently: boolean;
  lastWeekNegative: number;
  prevWeekNegative: number;
  lastPositiveDate?: string;
  lastNegativeDate?: string;
}

export interface ClassInsights {
  totalStudents: number;
  todayNegativeCount: number;
  todayPositiveCount: number;
  weekNegativeCount: number;
  weekPositiveCount: number;
  topBehaviors: { key: BehaviorKey; label: string; count: number; severity: string }[];
  studentStats: StudentAnalytics[];
  topRecognizedStudents: StudentAnalytics[];
  unrecognizedQuietStudents: StudentAnalytics[]; // Zero negatives AND zero positives
  noPositiveStudents: StudentAnalytics[]; // All students with zero positives
  followUpStudents: StudentAnalytics[];
  improvedStudents: StudentAnalytics[];
  improvementDeltaPercent: number | null;
  positiveRatioPercent: number | null;
  weeklySeries: { label: string; negative: number; positive: number; dateKey: string }[];
  monthlySeries: { label: string; negative: number; positive: number; weekKey: string }[];
}

export function computeClassInsights(
  students: Student[],
  behaviorRecords: BehaviorRecord[],
  positiveRecords: PositiveRecord[],
  _followUpActions: FollowUpAction[] = []
): ClassInsights {
  const todayKey = getDateKey();
  const currentWeek = getWeekKey();
  const prevWeekDate = new Date();
  prevWeekDate.setDate(prevWeekDate.getDate() - 7);
  const prevWeek = getWeekKey(prevWeekDate);

  const todayNegativeCount = behaviorRecords.filter((r) => r.dateKey === todayKey).length;
  const todayPositiveCount = positiveRecords.filter((r) => r.dateKey === todayKey).length;
  const weekNegativeCount = behaviorRecords.filter((r) => r.weekKey === currentWeek).length;
  const weekPositiveCount = positiveRecords.filter((r) => r.weekKey === currentWeek).length;

  // Most common behaviors
  const behaviorCounts = new Map<BehaviorKey, number>();
  for (const r of behaviorRecords) {
    behaviorCounts.set(r.behaviorKey, (behaviorCounts.get(r.behaviorKey) ?? 0) + 1);
  }
  const topBehaviors = Array.from(behaviorCounts.entries())
    .map(([key, count]) => ({
      key,
      label: BEHAVIOR_MAP[key]?.label ?? key,
      count,
      severity: BEHAVIOR_MAP[key]?.baseSeverity ?? 'low',
    }))
    .sort((a, b) => b.count - a.count);

  // Per-student metrics (avoid simplistic single score judgment!)
  const negByStudent = new Map<string, BehaviorRecord[]>();
  const posByStudent = new Map<string, PositiveRecord[]>();
  for (const r of behaviorRecords) {
    const list = negByStudent.get(r.studentId) ?? [];
    list.push(r);
    negByStudent.set(r.studentId, list);
  }
  for (const r of positiveRecords) {
    const list = posByStudent.get(r.studentId) ?? [];
    list.push(r);
    posByStudent.set(r.studentId, list);
  }

  const studentStats: StudentAnalytics[] = students.map((student) => {
    const negs = negByStudent.get(student.id) ?? [];
    const poss = posByStudent.get(student.id) ?? [];
    const highSeverityCount = negs.filter((r) => r.severity === 'high').length;
    const repeatedNegativeCount = negs.filter(
      (r) => r.frequency === 'repeated' || r.frequency === 'severe'
    ).length;
    const lastWeekNegative = negs.filter((r) => r.weekKey === currentWeek).length;
    const prevWeekNegative = negs.filter((r) => r.weekKey === prevWeek).length;

    const hasAnyPositive = poss.length > 0;
    const hasAnyNegative = negs.length > 0;
    // Key rule: quiet students (no negatives) MUST NOT be labeled automatically excellent without positive evidence
    const needsPositiveObservation = !hasAnyNegative && !hasAnyPositive;
    const needsFollowUp =
      highSeverityCount > 0 || repeatedNegativeCount > 0 || negs.length >= 3;
    const isStarStudent = hasAnyPositive && (poss.length >= 2 || highSeverityCount === 0);
    const improvedRecently =
      (prevWeekNegative > 0 && lastWeekNegative < prevWeekNegative) ||
      (prevWeekNegative === 0 && negs.length > 0 && lastWeekNegative === 0 && poss.length > 0);

    const lastPositiveDate = poss.length
      ? [...poss].sort((a, b) => b.recordedAtIso.localeCompare(a.recordedAtIso))[0].dateKey
      : undefined;
    const lastNegativeDate = negs.length
      ? [...negs].sort((a, b) => b.recordedAtIso.localeCompare(a.recordedAtIso))[0].dateKey
      : undefined;

    return {
      student,
      negativeCount: negs.length,
      positiveCount: poss.length,
      academicPositiveCount: poss.filter((p) => p.track === 'academic').length,
      moralPositiveCount: poss.filter((p) => p.track === 'moral').length,
      highSeverityCount,
      repeatedNegativeCount,
      hasAnyPositive,
      hasAnyNegative,
      needsPositiveObservation,
      needsFollowUp,
      isStarStudent,
      improvedRecently,
      lastWeekNegative,
      prevWeekNegative,
      lastPositiveDate,
      lastNegativeDate,
    };
  });

  const topRecognizedStudents = studentStats
    .filter((s) => s.positiveCount > 0)
    .sort((a, b) => b.positiveCount - a.positiveCount);

  const unrecognizedQuietStudents = studentStats.filter((s) => s.needsPositiveObservation);
  const noPositiveStudents = studentStats.filter((s) => !s.hasAnyPositive);
  const followUpStudents = studentStats
    .filter((s) => s.needsFollowUp)
    .sort((a, b) => b.highSeverityCount - a.highSeverityCount || b.negativeCount - a.negativeCount);
  const improvedStudents = studentStats.filter((s) => s.improvedRecently);

  // Class improvement comparing current week vs previous week negative counts
  const prevWeekNegTotal = behaviorRecords.filter((r) => r.weekKey === prevWeek).length;
  let improvementDeltaPercent: number | null = null;
  if (prevWeekNegTotal > 0) {
    improvementDeltaPercent = Math.round(((prevWeekNegTotal - weekNegativeCount) / prevWeekNegTotal) * 100);
  }

  const totalAll = behaviorRecords.length + positiveRecords.length;
  const positiveRatioPercent =
    totalAll > 0 ? Math.round((positiveRecords.length / totalAll) * 100) : null;

  // Daily series (last 7 days)
  const weeklySeries = getRecentDays(7).map(({ dateKey, label }) => ({
    dateKey,
    label,
    negative: behaviorRecords.filter((r) => r.dateKey === dateKey).length,
    positive: positiveRecords.filter((r) => r.dateKey === dateKey).length,
  }));

  // Weekly series (last 4 weeks for monthly view)
  const monthlySeries = getRecentWeeks(4).map(({ weekKey, label }) => ({
    weekKey,
    label,
    negative: behaviorRecords.filter((r) => r.weekKey === weekKey).length,
    positive: positiveRecords.filter((r) => r.weekKey === weekKey).length,
  }));

  return {
    totalStudents: students.length,
    todayNegativeCount,
    todayPositiveCount,
    weekNegativeCount,
    weekPositiveCount,
    topBehaviors,
    studentStats,
    topRecognizedStudents,
    unrecognizedQuietStudents,
    noPositiveStudents,
    followUpStudents,
    improvedStudents,
    improvementDeltaPercent,
    positiveRatioPercent,
    weeklySeries,
    monthlySeries,
  };
}

export function buildAiClassContext(
  activeClass: Classroom | null,
  students: Student[],
  behaviorRecords: BehaviorRecord[],
  positiveRecords: PositiveRecord[],
  followUpActions: FollowUpAction[]
): string {
  const insights = computeClassInsights(students, behaviorRecords, positiveRecords, followUpActions);
  const studentNameMap = new Map(students.map((s) => [s.id, s.name]));

  const lines: string[] = [];
  lines.push(`الفصل المحدد: ${activeClass ? `${activeClass.name} (${activeClass.grade} - ${activeClass.section})` : 'جميع الفصول'}`);
  lines.push(`إجمالي الطلاب: ${insights.totalStudents}`);
  lines.push(`إجمالي الملاحظات السلبية: ${behaviorRecords.length} (اليوم: ${insights.todayNegativeCount}، هذا الأسبوع: ${insights.weekNegativeCount})`);
  lines.push(`إجمالي الملاحظات الإيجابية: ${positiveRecords.length} (اليوم: ${insights.todayPositiveCount}، هذا الأسبوع: ${insights.weekPositiveCount})`);

  if (insights.topBehaviors.length > 0) {
    lines.push(
      `أكثر السلوكيات السلبية تكرارًا: ${insights.topBehaviors
        .slice(0, 5)
        .map((b) => `${b.label} (${b.count})`)
        .join('، ')}`
    );
  } else {
    lines.push('أكثر السلوكيات السلبية تكرارًا: لا توجد ملاحظات سلبية مسجلة.');
  }

  lines.push(
    `الطلاب الأكثر حصولًا على تقدير إيجابي: ${
      insights.topRecognizedStudents.length > 0
        ? insights.topRecognizedStudents
            .slice(0, 8)
            .map((s) => `${s.student.name} (${s.positiveCount} إيجابي)`)
            .join('، ')
        : 'لا يوجد طلاب مسجل لهم تقدير إيجابي بعد.'
    }`
  );

  lines.push(
    `طلاب هادئون لم يحصلوا على أي ملاحظة إيجابية أو سلبية (يحتاجون إلى ملاحظة إيجابية): ${
      insights.unrecognizedQuietStudents.length > 0
        ? insights.unrecognizedQuietStudents.map((s) => s.student.name).join('، ')
        : 'لا يوجد.'
    }`
  );

  lines.push(
    `طلاب لم يحصلوا على أي تشجيع إيجابي إطلاقًا: ${
      insights.noPositiveStudents.length > 0
        ? insights.noPositiveStudents.map((s) => s.student.name).join('، ')
        : 'لا يوجد.'
    }`
  );

  lines.push(
    `طلاب يحتاجون إلى متابعة تربوية: ${
      insights.followUpStudents.length > 0
        ? insights.followUpStudents
            .map(
              (s) =>
                `${s.student.name} (سلبي: ${s.negativeCount}، مرتفع الخطورة: ${s.highSeverityCount}، إيجابي: ${s.positiveCount})`
            )
            .join('، ')
        : 'لا يوجد.'
    }`
  );

  lines.push(
    `طلاب شهدوا تحسنًا مقارنة بالأسبوع السابق: ${
      insights.improvedStudents.length > 0
        ? insights.improvedStudents.map((s) => s.student.name).join('، ')
        : 'لا توجد بيانات كافية لرصد تحسن أسبوعي بعد.'
    }`
  );

  if (behaviorRecords.length > 0) {
    lines.push('\nأحدث الملاحظات السلبية المسجلة:');
    behaviorRecords
      .slice()
      .sort((a, b) => b.recordedAtIso.localeCompare(a.recordedAtIso))
      .slice(0, 20)
      .forEach((r) => {
        lines.push(
          `- ${r.dateKey} | ${studentNameMap.get(r.studentId) ?? 'طالب'} | ${r.behaviorLabel} | الخطورة: ${SEVERITY_LABELS[r.severity]} | التكرار: ${FREQUENCY_LABELS[r.frequency]}${r.note ? ` | ملاحظة: ${r.note}` : ''}`
        );
      });
  }

  if (positiveRecords.length > 0) {
    lines.push('\nأحدث الملاحظات الإيجابية المسجلة:');
    positiveRecords
      .slice()
      .sort((a, b) => b.recordedAtIso.localeCompare(a.recordedAtIso))
      .slice(0, 20)
      .forEach((r) => {
        lines.push(
          `- ${r.dateKey} | ${studentNameMap.get(r.studentId) ?? 'طالب'} | ${r.track === 'academic' ? 'علمي' : 'أخلاقي'} - ${r.categoryLabel}${r.note ? ` | ملاحظة: ${r.note}` : ''}`
        );
      });
  }

  return lines.join('\n');
}
