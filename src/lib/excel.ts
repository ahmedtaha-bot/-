import * as XLSX from 'xlsx';
import {
  BehaviorRecord,
  Classroom,
  FollowUpAction,
  PositiveRecord,
  Student,
} from '../types';
import { ACTION_TYPE_LABELS, FREQUENCY_LABELS, SEVERITY_LABELS } from '../data/behaviors';
import { computeClassInsights } from './analytics';
import { formatArabicDateTime, getDateKey, getMonthKey, getWeekKey } from './dateUtils';

export interface ImportedStudentRow {
  name: string;
  grade?: string;
  section?: string;
  internalCode?: string;
  pedagogicalNotes?: string;
}

export async function parseStudentsExcelFile(file: File): Promise<ImportedStudentRow[]> {
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: 'array' });
  const firstSheet = workbook.Sheets[workbook.SheetNames[0]];
  if (!firstSheet) return [];
  const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(firstSheet, { defval: '' });

  const pick = (row: Record<string, unknown>, candidates: string[]): string => {
    for (const key of Object.keys(row)) {
      const normalized = key.trim().toLowerCase();
      if (candidates.some((c) => normalized.includes(c.toLowerCase()))) {
        const val = String(row[key] ?? '').trim();
        if (val) return val;
      }
    }
    return '';
  };

  const results: ImportedStudentRow[] = [];
  for (const row of rows) {
    const name = pick(row, ['اسم', 'الاسم', 'الطالب', 'name', 'student']);
    if (!name) continue;
    results.push({
      name: name.slice(0, 120),
      grade: pick(row, ['صف', 'الصف', 'grade']).slice(0, 60) || undefined,
      section: pick(row, ['فصل', 'الفصل', 'شعبة', 'section', 'class']).slice(0, 40) || undefined,
      internalCode: pick(row, ['رقم', 'الرقم', 'كود', 'id', 'code']).slice(0, 40) || undefined,
      pedagogicalNotes: pick(row, ['ملاحظ', 'note']).slice(0, 1000) || undefined,
    });
  }
  return results;
}

export function downloadStudentTemplateExcel(): void {
  const sample = [
    {
      'الاسم': 'محمد أحمد العلي',
      'الصف': 'السادس الابتدائي',
      'الفصل': 'أ',
      'الرقم التعريفي': 'S-101',
      'ملاحظات تربوية': '',
    },
    {
      'الاسم': 'يوسف خالد محمود',
      'الصف': 'السادس الابتدائي',
      'الفصل': 'أ',
      'الرقم التعريفي': 'S-102',
      'ملاحظات تربوية': 'يبدع في العمل الجماعي',
    },
  ];
  const ws = XLSX.utils.json_to_sheet(sample);
  ws['!dir'] = 'rtl';
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'الطلاب');
  XLSX.writeFile(wb, 'نموذج_استيراد_الطلاب.xlsx');
}

export type ReportType =
  | 'daily'
  | 'weekly'
  | 'monthly'
  | 'students'
  | 'common_behaviors'
  | 'stars'
  | 'unrecognized'
  | 'improvement'
  | 'full_backup';

export function exportReportToExcel(
  reportType: ReportType,
  classroom: Classroom | null,
  students: Student[],
  behaviorRecords: BehaviorRecord[],
  positiveRecords: PositiveRecord[],
  followUpActions: FollowUpAction[]
): void {
  const wb = XLSX.utils.book_new();
  const studentMap = new Map(students.map((s) => [s.id, s]));
  const today = getDateKey();
  const thisWeek = getWeekKey();
  const thisMonth = getMonthKey();
  const insights = computeClassInsights(students, behaviorRecords, positiveRecords, followUpActions);
  const classTag = classroom ? `${classroom.name}_${today}` : `جميع_الفصول_${today}`;

  const addSheet = (name: string, rows: Record<string, unknown>[]) => {
    const safeRows = rows.length > 0 ? rows : [{ 'ملاحظة': 'لا توجد بيانات مطابقة لهذا التقرير.' }];
    const ws = XLSX.utils.json_to_sheet(safeRows);
    XLSX.utils.book_append_sheet(wb, ws, name.slice(0, 31));
  };

  if (reportType === 'daily' || reportType === 'weekly' || reportType === 'monthly') {
    const matchDate = (r: { dateKey: string; weekKey: string }) =>
      reportType === 'daily'
        ? r.dateKey === today
        : reportType === 'weekly'
        ? r.weekKey === thisWeek
        : r.dateKey.startsWith(thisMonth);

    addSheet(
      'السلوكيات السلبية',
      behaviorRecords.filter(matchDate).map((r) => ({
        'الطالب': studentMap.get(r.studentId)?.name ?? '',
        'الرقم التعريفي': studentMap.get(r.studentId)?.internalCode ?? '',
        'السلوك': r.behaviorLabel,
        'الخطورة': SEVERITY_LABELS[r.severity],
        'التكرار': FREQUENCY_LABELS[r.frequency],
        'التوقيت': formatArabicDateTime(r.recordedAtIso),
        'ملاحظة المعلم': r.note ?? '',
        'الإجراء المقترح': r.immediateAction ?? '',
      }))
    );

    addSheet(
      'الملاحظات الإيجابية',
      positiveRecords.filter(matchDate).map((r) => ({
        'الطالب': studentMap.get(r.studentId)?.name ?? '',
        'الرقم التعريفي': studentMap.get(r.studentId)?.internalCode ?? '',
        'المسار': r.track === 'academic' ? 'علمي' : 'أخلاقي',
        'المجال': r.categoryLabel,
        'التوقيت': formatArabicDateTime(r.recordedAtIso),
        'ملاحظة المعلم': r.note ?? '',
      }))
    );
  } else if (reportType === 'students') {
    addSheet(
      'ملخص الطلاب',
      insights.studentStats.map((s) => ({
        'الاسم': s.student.name,
        'الصف': s.student.grade,
        'الفصل': s.student.section,
        'الرقم التعريفي': s.student.internalCode,
        'إجمالي الإيجابية': s.positiveCount,
        'إجمالي السلبية': s.negativeCount,
        'مرتفع الخطورة': s.highSeverityCount,
        'يحتاج ملاحظة إيجابية': s.needsPositiveObservation ? 'نعم' : 'لا',
        'يحتاج متابعة': s.needsFollowUp ? 'نعم' : 'لا',
      }))
    );
  } else if (reportType === 'common_behaviors') {
    addSheet(
      'السلوكيات الأكثر تكرارًا',
      insights.topBehaviors.map((b, idx) => ({
        'الترتيب': idx + 1,
        'السلوك': b.label,
        'عدد المرات': b.count,
        'الخطورة الأساسية': SEVERITY_LABELS[b.severity as 'low' | 'medium' | 'high'] ?? b.severity,
      }))
    );
  } else if (reportType === 'stars') {
    addSheet(
      'نجوم الفصل',
      insights.topRecognizedStudents.map((s) => ({
        'الطالب': s.student.name,
        'الرقم التعريفي': s.student.internalCode,
        'التميز العلمي': s.academicPositiveCount,
        'التميز الأخلاقي': s.moralPositiveCount,
        'إجمالي الإيجابية': s.positiveCount,
        'آخر ملاحظة إيجابية': s.lastPositiveDate ?? '',
      }))
    );
  } else if (reportType === 'unrecognized') {
    addSheet(
      'يحتاجون ملاحظة إيجابية',
      insights.noPositiveStudents.map((s) => ({
        'الطالب': s.student.name,
        'الرقم التعريفي': s.student.internalCode,
        'ملاحظات سلبية': s.negativeCount,
        'ملاحظات إيجابية': s.positiveCount,
        'التصنيف': s.needsPositiveObservation
          ? 'هادئ لم يحصل على ملاحظة إيجابية أو سلبية'
          : 'لديه ملاحظات سلبية دون تقدير إيجابي بعد',
      }))
    );
  } else if (reportType === 'improvement') {
    addSheet(
      'مقارنة التحسن الأسبوعي',
      insights.studentStats.map((s) => ({
        'الطالب': s.student.name,
        'سلبي الأسبوع السابق': s.prevWeekNegative,
        'سلبي الأسبوع الحالي': s.lastWeekNegative,
        'الفرق': s.prevWeekNegative - s.lastWeekNegative,
        'إيجابي مسجل': s.positiveCount,
        'تحسن ملحوظ': s.improvedRecently ? 'نعم' : 'لا',
      }))
    );
  } else if (reportType === 'full_backup') {
    addSheet(
      'الطلاب',
      students.map((s) => ({
        'المعرف': s.id,
        'الاسم': s.name,
        'الصف': s.grade,
        'الفصل': s.section,
        'الرقم التعريفي': s.internalCode,
        'ملاحظات تربوية': s.pedagogicalNotes ?? '',
      }))
    );
    addSheet(
      'السلوكيات السلبية',
      behaviorRecords.map((r) => ({
        'الطالب': studentMap.get(r.studentId)?.name ?? r.studentId,
        'السلوك': r.behaviorLabel,
        'الخطورة': SEVERITY_LABELS[r.severity],
        'التكرار': FREQUENCY_LABELS[r.frequency],
        'التاريخ': r.dateKey,
        'الملاحظة': r.note ?? '',
      }))
    );
    addSheet(
      'الملاحظات الإيجابية',
      positiveRecords.map((r) => ({
        'الطالب': studentMap.get(r.studentId)?.name ?? r.studentId,
        'المسار': r.track === 'academic' ? 'علمي' : 'أخلاقي',
        'المجال': r.categoryLabel,
        'التاريخ': r.dateKey,
        'الملاحظة': r.note ?? '',
      }))
    );
    addSheet(
      'إجراءات المتابعة',
      followUpActions.map((a) => ({
        'الطالب': studentMap.get(a.studentId)?.name ?? a.studentId,
        'نوع الإجراء': ACTION_TYPE_LABELS[a.actionType],
        'الوصف': a.description,
        'النتيجة': a.outcome ?? '',
        'الحالة': a.status === 'completed' ? 'مكتمل' : a.status === 'in_progress' ? 'قيد التنفيذ' : 'مخطط',
      }))
    );
  }

  XLSX.writeFile(wb, `مرصد_السلوك_${reportType}_${classTag}.xlsx`);
}

export function exportFullBackupJson(data: {
  classroom: Classroom | null;
  classes: Classroom[];
  students: Student[];
  behaviorRecords: BehaviorRecord[];
  positiveRecords: PositiveRecord[];
  followUpActions: FollowUpAction[];
}): void {
  const payload = {
    app: 'مرصد السلوك الصفي',
    exportedAt: new Date().toISOString(),
    ...data,
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `نسخة_احتياطية_مرصد_السلوك_${getDateKey()}.json`;
  a.click();
  URL.revokeObjectURL(url);
}
