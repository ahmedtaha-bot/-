import React, { useMemo, useRef, useState } from 'react';
import {
  Download,
  FileSpreadsheet,
  LayoutGrid,
  List,
  Pencil,
  Plus,
  Search,
  Trash2,
  UserPlus,
  X,
} from 'lucide-react';
import {
  Classroom,
  BehaviorRecord,
  PositiveRecord,
  Student,
} from '../types';
import {
  downloadStudentTemplateExcel,
  ImportedStudentRow,
  parseStudentsExcelFile,
} from '../lib/excel';

interface StudentsViewProps {
  classes: Classroom[];
  students: Student[];
  behaviorRecords: BehaviorRecord[];
  positiveRecords: PositiveRecord[];
  activeClassId: string;
  onChangeClass: (classId: string) => void;
  onAddClass: (input: {
    name: string;
    grade: string;
    section: string;
    academicYear?: string;
  }) => Promise<Classroom>;
  onUpdateClass: (
    classId: string,
    input: { name: string; grade: string; section: string; academicYear?: string }
  ) => Promise<void>;
  onDeleteClass: (classId: string) => Promise<void>;
  onAddStudent: (input: {
    classId: string;
    name: string;
    grade: string;
    section: string;
    internalCode: string;
    pedagogicalNotes?: string;
  }) => Promise<void>;
  onImportStudents: (classroom: Classroom, rows: ImportedStudentRow[]) => Promise<void>;
  onUpdateStudent: (
    studentId: string,
    input: {
      classId: string;
      name: string;
      grade: string;
      section: string;
      internalCode: string;
      pedagogicalNotes?: string;
    }
  ) => Promise<void>;
  onDeleteStudent: (studentId: string) => Promise<void>;
  onOpenStudentProfile: (studentId: string) => void;
}

export function StudentsView({
  classes,
  students,
  behaviorRecords,
  positiveRecords,
  activeClassId,
  onChangeClass,
  onAddClass,
  onUpdateClass,
  onDeleteClass,
  onAddStudent,
  onImportStudents,
  onUpdateStudent,
  onDeleteStudent,
  onOpenStudentProfile,
}: StudentsViewProps) {
  const [viewMode, setViewMode] = useState<'table' | 'cards'>('table');
  const [search, setSearch] = useState('');
  const [showClassModal, setShowClassModal] = useState(false);
  const [editingClass, setEditingClass] = useState<Classroom | null>(null);
  const [showStudentModal, setShowStudentModal] = useState(false);
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);
  const [importStatus, setImportStatus] = useState('');
  const [saving, setSaving] = useState(false);
  const [confirmDeleteStudent, setConfirmDeleteStudent] = useState<Student | null>(null);
  const [confirmDeleteClass, setConfirmDeleteClass] = useState<Classroom | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Class form state
  const [className, setClassName] = useState('');
  const [classGrade, setClassGrade] = useState('');
  const [classSection, setClassSection] = useState('');
  const [classYear, setClassYear] = useState('2026-2027');

  // Student form state
  const [stdName, setStdName] = useState('');
  const [stdClassId, setStdClassId] = useState('');
  const [stdGrade, setStdGrade] = useState('');
  const [stdSection, setStdSection] = useState('');
  const [stdCode, setStdCode] = useState('');
  const [stdNotes, setStdNotes] = useState('');
  const [formError, setFormError] = useState('');

  const classMap = useMemo(() => new Map(classes.map((c) => [c.id, c])), [classes]);

  const countsByStudent = useMemo(() => {
    const map = new Map<string, { neg: number; pos: number }>();
    for (const r of behaviorRecords) {
      const cur = map.get(r.studentId) ?? { neg: 0, pos: 0 };
      cur.neg += 1;
      map.set(r.studentId, cur);
    }
    for (const r of positiveRecords) {
      const cur = map.get(r.studentId) ?? { neg: 0, pos: 0 };
      cur.pos += 1;
      map.set(r.studentId, cur);
    }
    return map;
  }, [behaviorRecords, positiveRecords]);

  const filteredStudents = useMemo(() => {
    const base = activeClassId
      ? students.filter((s) => s.classId === activeClassId)
      : students;
    if (!search.trim()) return base;
    const q = search.trim().toLowerCase();
    return base.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        s.internalCode.toLowerCase().includes(q) ||
        s.grade.toLowerCase().includes(q)
    );
  }, [students, activeClassId, search]);

  const openCreateClass = () => {
    setEditingClass(null);
    setClassName('');
    setClassGrade('');
    setClassSection('');
    setClassYear('2026-2027');
    setFormError('');
    setShowClassModal(true);
  };

  const openEditClass = (c: Classroom) => {
    setEditingClass(c);
    setClassName(c.name);
    setClassGrade(c.grade);
    setClassSection(c.section);
    setClassYear(c.academicYear ?? '2026-2027');
    setFormError('');
    setShowClassModal(true);
  };

  const handleSaveClass = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!className.trim() || !classGrade.trim() || !classSection.trim()) {
      setFormError('يرجى إدخال اسم الفصل والصف والشعبة.');
      return;
    }
    setSaving(true);
    setFormError('');
    try {
      if (editingClass) {
        await onUpdateClass(editingClass.id, {
          name: className,
          grade: classGrade,
          section: classSection,
          academicYear: classYear,
        });
      } else {
        const created = await onAddClass({
          name: className,
          grade: classGrade,
          section: classSection,
          academicYear: classYear,
        });
        onChangeClass(created.id);
      }
      setShowClassModal(false);
    } catch {
      setFormError('تعذر حفظ بيانات الفصل الدراسي.');
    } finally {
      setSaving(false);
    }
  };

  const openCreateStudent = () => {
    const defaultClass = classMap.get(activeClassId) ?? classes[0];
    setEditingStudent(null);
    setStdName('');
    setStdClassId(defaultClass?.id ?? '');
    setStdGrade(defaultClass?.grade ?? '');
    setStdSection(defaultClass?.section ?? '');
    setStdCode(`S-${String(students.length + 101).padStart(3, '0')}`);
    setStdNotes('');
    setFormError('');
    setShowStudentModal(true);
  };

  const openEditStudent = (s: Student) => {
    setEditingStudent(s);
    setStdName(s.name);
    setStdClassId(s.classId);
    setStdGrade(s.grade);
    setStdSection(s.section);
    setStdCode(s.internalCode);
    setStdNotes(s.pedagogicalNotes ?? '');
    setFormError('');
    setShowStudentModal(true);
  };

  const handleSaveStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!stdName.trim() || !stdClassId || !stdCode.trim()) {
      setFormError('يرجى إدخال اسم الطالب واختيار الفصل والرقم التعريفي.');
      return;
    }
    const cls = classMap.get(stdClassId);
    setSaving(true);
    setFormError('');
    try {
      const payload = {
        classId: stdClassId,
        name: stdName,
        grade: stdGrade.trim() || cls?.grade || '',
        section: stdSection.trim() || cls?.section || '',
        internalCode: stdCode,
        pedagogicalNotes: stdNotes,
      };
      if (editingStudent) {
        await onUpdateStudent(editingStudent.id, payload);
      } else {
        await onAddStudent(payload);
      }
      setShowStudentModal(false);
    } catch {
      setFormError('تعذر حفظ بيانات الطالب.');
    } finally {
      setSaving(false);
    }
  };

  const handleExcelFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const targetClass = classMap.get(activeClassId) ?? classes[0];
    if (!targetClass) {
      setImportStatus('يرجى إضافة فصل دراسي أولًا قبل استيراد الطلاب.');
      return;
    }
    setImportStatus('جارٍ قراءة ملف Excel واستيراد الطلاب...');
    try {
      const rows = await parseStudentsExcelFile(file);
      if (rows.length === 0) {
        setImportStatus('لم يتم العثور على أسماء طلاب صالحة داخل الملف. استخدم النموذج الجاهز للتأكد من أسماء الأعمدة.');
        return;
      }
      await onImportStudents(targetClass, rows);
      setImportStatus(`تم استيراد ${rows.length} طالبًا إلى فصل «${targetClass.name}» بنجاح.`);
    } catch {
      setImportStatus('تعذر قراءة ملف Excel. تأكد من صيغة الملف (.xlsx أو .xls أو .csv).');
    }
  };

  const activeClass = classMap.get(activeClassId);

  return (
    <div className="space-y-6">
      {/* Classes strip */}
      <section className="bg-white border border-slate-200 rounded-xl p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div>
            <h2 className="text-base font-bold text-slate-900 font-display">الفصول الدراسية</h2>
            <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
              لديك {classes.length} فصول مسجلة
            </p>
          </div>
          <button
            type="button"
            onClick={openCreateClass}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0F6E6E] text-white text-xs font-semibold hover:bg-[#0B5555] transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>إضافة فصل</span>
          </button>
        </div>

        {classes.length === 0 ? (
          <p className="text-sm text-slate-500 py-4 text-center">
            لم تتم إضافة أي فصل دراسي بعد. اضغط على «إضافة فصل» للبدء.
          </p>
        ) : (
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => onChangeClass('')}
              className={`px-3.5 py-2 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
                activeClassId === ''
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
              }`}
            >
              جميع الفصول ({students.length})
            </button>
            {classes.map((c) => {
              const count = students.filter((s) => s.classId === c.id).length;
              const selected = activeClassId === c.id;
              return (
                <div
                  key={c.id}
                  className={`inline-flex items-center rounded-lg border text-xs transition-colors ${
                    selected
                      ? 'bg-[#E8F3F3] border-[#0F6E6E] text-slate-900'
                      : 'bg-white border-slate-200 text-slate-700 hover:border-slate-300'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => onChangeClass(c.id)}
                    className="px-3.5 py-2 font-semibold cursor-pointer"
                  >
                    {c.name} <span className="text-slate-500 font-normal tabular-nums">({count})</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => openEditClass(c)}
                    className="p-2 text-slate-400 hover:text-slate-700 cursor-pointer"
                    aria-label={`تعديل فصل ${c.name}`}
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteClass(c)}
                    className="pl-2.5 pr-1 py-2 text-slate-400 hover:text-rose-700 cursor-pointer"
                    aria-label={`حذف فصل ${c.name}`}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Students section */}
      <section className="bg-white border border-slate-200 rounded-xl p-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-5">
          <div>
            <h2 className="text-base font-bold text-slate-900 font-display">
              قائمة الطلاب {activeClass ? `— ${activeClass.name}` : ''}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
              المعروض: {filteredStudents.length} طالب
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="بحث بالاسم أو الرقم..."
                className="pr-9 pl-3 py-2 text-xs rounded-lg border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0F6E6E]/25 w-48"
              />
            </div>

            <div className="flex items-center gap-0.5 p-1 bg-slate-100 rounded-lg">
              <button
                type="button"
                onClick={() => setViewMode('table')}
                className={`p-1.5 rounded-md cursor-pointer ${
                  viewMode === 'table' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500'
                }`}
                aria-label="عرض جدول"
              >
                <List className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setViewMode('cards')}
                className={`p-1.5 rounded-md cursor-pointer ${
                  viewMode === 'cards' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500'
                }`}
                aria-label="عرض بطاقات"
              >
                <LayoutGrid className="w-4 h-4" />
              </button>
            </div>

            <button
              type="button"
              onClick={downloadStudentTemplateExcel}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>نموذج Excel</span>
            </button>

            <input
              ref={fileInputRef}
              type="file"
              accept=".xlsx,.xls,.csv"
              onChange={handleExcelFile}
              className="hidden"
            />
            <button
              type="button"
              disabled={classes.length === 0}
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50 cursor-pointer"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-700" />
              <span>استيراد Excel</span>
            </button>

            <button
              type="button"
              disabled={classes.length === 0}
              onClick={openCreateStudent}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#0F6E6E] text-white text-xs font-semibold hover:bg-[#0B5555] disabled:opacity-50 cursor-pointer"
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>إضافة طالب</span>
            </button>
          </div>
        </div>

        {importStatus && (
          <div className="mb-4 px-4 py-2.5 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-700 flex items-center justify-between gap-2">
            <span>{importStatus}</span>
            <button
              type="button"
              onClick={() => setImportStatus('')}
              className="text-slate-400 hover:text-slate-700 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {filteredStudents.length === 0 ? (
          <div className="py-12 text-center text-sm text-slate-500">
            {classes.length === 0
              ? 'أضف فصلًا دراسيًا أولًا ثم أضف الطلاب يدويًا أو من ملف Excel.'
              : 'لا يوجد طلاب في هذه القائمة بعد.'}
          </div>
        ) : viewMode === 'table' ? (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-right">
              <thead>
                <tr className="border-b border-slate-200 text-xs text-slate-500 font-semibold">
                  <th className="py-3 px-3">الرقم</th>
                  <th className="py-3 px-3">الاسم</th>
                  <th className="py-3 px-3">الصف والفصل</th>
                  <th className="py-3 px-3">إيجابي</th>
                  <th className="py-3 px-3">سلبي</th>
                  <th className="py-3 px-3">إجراءات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredStudents.map((s) => {
                  const counts = countsByStudent.get(s.id) ?? { neg: 0, pos: 0 };
                  return (
                    <tr key={s.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3 px-3 font-mono text-xs text-slate-500 tabular-nums">
                        {s.internalCode}
                      </td>
                      <td className="py-3 px-3 font-semibold text-slate-900">
                        <button
                          type="button"
                          onClick={() => onOpenStudentProfile(s.id)}
                          className="hover:text-[#0F6E6E] hover:underline text-right cursor-pointer"
                        >
                          {s.name}
                        </button>
                      </td>
                      <td className="py-3 px-3 text-xs text-slate-600">
                        {s.grade} · {s.section}
                      </td>
                      <td className="py-3 px-3 tabular-nums font-medium text-emerald-700">
                        {counts.pos}
                      </td>
                      <td className="py-3 px-3 tabular-nums font-medium text-amber-700">
                        {counts.neg}
                      </td>
                      <td className="py-3 px-3">
                        <div className="flex items-center gap-3 text-xs">
                          <button
                            type="button"
                            onClick={() => onOpenStudentProfile(s.id)}
                            className="text-[#0F6E6E] font-medium hover:underline cursor-pointer"
                          >
                            الملف
                          </button>
                          <button
                            type="button"
                            onClick={() => openEditStudent(s)}
                            className="text-slate-500 hover:text-slate-900 cursor-pointer"
                            aria-label={`تعديل ${s.name}`}
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteStudent(s)}
                            className="text-slate-400 hover:text-rose-700 cursor-pointer"
                            aria-label={`حذف ${s.name}`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredStudents.map((s) => {
              const counts = countsByStudent.get(s.id) ?? { neg: 0, pos: 0 };
              return (
                <div
                  key={s.id}
                  className="border border-slate-200 rounded-xl p-4 flex flex-col justify-between hover:border-slate-300 transition-colors"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 text-xs text-slate-500 mb-1">
                      <span className="font-mono tabular-nums">{s.internalCode}</span>
                      <span>
                        {s.grade} · {s.section}
                      </span>
                    </div>
                    <h3 className="text-base font-bold text-slate-900">{s.name}</h3>
                    {s.pedagogicalNotes && (
                      <p className="text-xs text-slate-600 mt-1.5 line-clamp-2">
                        {s.pedagogicalNotes}
                      </p>
                    )}
                  </div>
                  <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2 tabular-nums">
                      <span className="text-emerald-700 font-medium">إيجابي {counts.pos}</span>
                      <span className="text-slate-300">·</span>
                      <span className="text-amber-700 font-medium">سلبي {counts.neg}</span>
                    </div>
                    <div className="flex items-center gap-2.5">
                      <button
                        type="button"
                        onClick={() => onOpenStudentProfile(s.id)}
                        className="text-[#0F6E6E] font-medium hover:underline cursor-pointer"
                      >
                        الملف
                      </button>
                      <button
                        type="button"
                        onClick={() => openEditStudent(s)}
                        className="text-slate-500 hover:text-slate-900 cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteStudent(s)}
                        className="text-slate-400 hover:text-rose-700 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Class Modal */}
      {showClassModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-xl w-full max-w-md p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-slate-900 font-display">
                {editingClass ? 'تعديل الفصل الدراسي' : 'إضافة فصل دراسي جديد'}
              </h3>
              <button
                type="button"
                onClick={() => setShowClassModal(false)}
                className="text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSaveClass} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">اسم الفصل</label>
                <input
                  type="text"
                  required
                  value={className}
                  onChange={(e) => setClassName(e.target.value)}
                  placeholder="مثال: السادس أ"
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#0F6E6E]/25"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">الصف الدراسي</label>
                  <input
                    type="text"
                    required
                    value={classGrade}
                    onChange={(e) => setClassGrade(e.target.value)}
                    placeholder="مثال: السادس الابتدائي"
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#0F6E6E]/25"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">الشعبة</label>
                  <input
                    type="text"
                    required
                    value={classSection}
                    onChange={(e) => setClassSection(e.target.value)}
                    placeholder="مثال: أ"
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#0F6E6E]/25"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">العام الدراسي</label>
                <input
                  type="text"
                  value={classYear}
                  onChange={(e) => setClassYear(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#0F6E6E]/25"
                />
              </div>
              {formError && <p className="text-xs text-rose-700">{formError}</p>}
              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowClassModal(false)}
                  className="px-4 py-2 text-sm rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 text-sm rounded-lg bg-[#0F6E6E] text-white font-medium hover:bg-[#0B5555] disabled:opacity-60 cursor-pointer"
                >
                  {saving ? 'جارٍ الحفظ...' : 'حفظ الفصل'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Student Modal */}
      {showStudentModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-xl w-full max-w-md p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-slate-900 font-display">
                {editingStudent ? 'تعديل بيانات الطالب' : 'إضافة طالب جديد'}
              </h3>
              <button
                type="button"
                onClick={() => setShowStudentModal(false)}
                className="text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSaveStudent} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">اسم الطالب</label>
                <input
                  type="text"
                  required
                  value={stdName}
                  onChange={(e) => setStdName(e.target.value)}
                  maxLength={120}
                  placeholder="الاسم الثلاثي أو الكامل"
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#0F6E6E]/25"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">الفصل</label>
                  <select
                    required
                    value={stdClassId}
                    onChange={(e) => {
                      const cls = classMap.get(e.target.value);
                      setStdClassId(e.target.value);
                      if (cls) {
                        setStdGrade(cls.grade);
                        setStdSection(cls.section);
                      }
                    }}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-[#0F6E6E]/25"
                  >
                    {classes.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">الرقم التعريفي</label>
                  <input
                    type="text"
                    required
                    value={stdCode}
                    onChange={(e) => setStdCode(e.target.value)}
                    maxLength={40}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 font-mono focus:outline-none focus:ring-2 focus:ring-[#0F6E6E]/25"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  ملاحظات تربوية اختيارية
                </label>
                <textarea
                  rows={3}
                  value={stdNotes}
                  onChange={(e) => setStdNotes(e.target.value)}
                  maxLength={1000}
                  placeholder="نقاط قوة، أسلوب تعلم مفضل، أو ملاحظة مساندة..."
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#0F6E6E]/25 resize-none"
                />
              </div>
              {formError && <p className="text-xs text-rose-700">{formError}</p>}
              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowStudentModal(false)}
                  className="px-4 py-2 text-sm rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 text-sm rounded-lg bg-[#0F6E6E] text-white font-medium hover:bg-[#0B5555] disabled:opacity-60 cursor-pointer"
                >
                  {saving ? 'جارٍ الحفظ...' : 'حفظ البيانات'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Student Confirmation */}
      {confirmDeleteStudent && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-xl w-full max-w-sm p-6">
            <h3 className="text-base font-bold text-slate-900 mb-2">تأكيد حذف الطالب</h3>
            <p className="text-sm text-slate-600 mb-5">
              هل تريد حذف «{confirmDeleteStudent.name}» من قائمة الطلاب؟
            </p>
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmDeleteStudent(null)}
                className="px-4 py-2 text-xs rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                إلغاء
              </button>
              <button
                type="button"
                onClick={async () => {
                  const id = confirmDeleteStudent.id;
                  setConfirmDeleteStudent(null);
                  await onDeleteStudent(id);
                }}
                className="px-4 py-2 text-xs rounded-lg bg-rose-700 text-white font-medium hover:bg-rose-800 cursor-pointer"
              >
                حذف
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Class Confirmation */}
      {confirmDeleteClass && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-xl w-full max-w-sm p-6">
            <h3 className="text-base font-bold text-slate-900 mb-2">تأكيد حذف الفصل</h3>
            <p className="text-sm text-slate-600 mb-5">
              هل تريد حذف فصل «{confirmDeleteClass.name}»؟
            </p>
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmDeleteClass(null)}
                className="px-4 py-2 text-xs rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                إلغاء
              </button>
              <button
                type="button"
                onClick={async () => {
                  const id = confirmDeleteClass.id;
                  setConfirmDeleteClass(null);
                  await onDeleteClass(id);
                }}
                className="px-4 py-2 text-xs rounded-lg bg-rose-700 text-white font-medium hover:bg-rose-800 cursor-pointer"
              >
                حذف
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
