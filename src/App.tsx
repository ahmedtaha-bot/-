import { useCallback, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, signOut, User } from 'firebase/auth';
import {
  Award,
  Bot,
  Compass,
  FileBarChart2,
  LayoutDashboard,
  LogOut,
  Menu,
  RefreshCw,
  Undo2,
  Users,
  X,
  Zap,
} from 'lucide-react';
import { auth, isQuotaExceededError, testConnection } from './lib/firebase';
import {
  ActiveTab,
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
} from './types';
import {
  createClassroom,
  createFollowUpAction,
  createStudent,
  deleteBehaviorRecordsBatch,
  deleteClassroom,
  deleteFollowUpAction,
  deletePositiveRecordsBatch,
  deleteStudent,
  ensureTeacherProfile,
  importStudentsBatch,
  loadTeacherWorkspace,
  recordNegativeBehaviorsBatch,
  recordPositiveBehaviorsBatch,
  saveWeeklyReportSnapshot,
  seedSampleClassroom,
  updateClassroom,
  updateFollowUpAction,
  updateStudent,
} from './services/firestoreService';
import { computeClassInsights } from './lib/analytics';
import { ACTION_TYPE_LABELS } from './data/behaviors';
import { ImportedStudentRow } from './lib/excel';
import { AuthView } from './components/AuthView';
import { DashboardView } from './components/DashboardView';
import { QuickRecordView } from './components/QuickRecordView';
import { StudentsView } from './components/StudentsView';
import { StarsView } from './components/StarsView';
import { StudentProfileView } from './components/StudentProfileView';
import { ReportsView } from './components/ReportsView';
import { AiAssistantView } from './components/AiAssistantView';

const NAV_ITEMS: { key: ActiveTab; label: string; icon: typeof LayoutDashboard }[] = [
  { key: 'dashboard', label: 'لوحة التحكم', icon: LayoutDashboard },
  { key: 'quick', label: 'تسجيل سريع أثناء الحصة', icon: Zap },
  { key: 'stars', label: 'نجوم الفصل', icon: Award },
  { key: 'students', label: 'إدارة الطلاب', icon: Users },
  { key: 'reports', label: 'التقارير والتحليلات', icon: FileBarChart2 },
  { key: 'assistant', label: 'المساعد الذكي', icon: Bot },
];

export default function App() {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [teacherProfile, setTeacherProfile] = useState<TeacherProfile | null>(null);

  const [classes, setClasses] = useState<Classroom[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [behaviorRecords, setBehaviorRecords] = useState<BehaviorRecord[]>([]);
  const [positiveRecords, setPositiveRecords] = useState<PositiveRecord[]>([]);
  const [teacherFeedback, setTeacherFeedback] = useState<TeacherFeedback[]>([]);
  const [followUpActions, setFollowUpActions] = useState<FollowUpAction[]>([]);
  const [weeklyReports, setWeeklyReports] = useState<WeeklyReport[]>([]);

  const [loadingData, setLoadingData] = useState(false);
  const [dataError, setDataError] = useState('');
  const [seeding, setSeeding] = useState(false);

  const [activeTab, setActiveTab] = useState<ActiveTab>('dashboard');
  const [previousTab, setPreviousTab] = useState<ActiveTab>('students');
  const [activeClassId, setActiveClassId] = useState('');
  const [selectedStudentId, setSelectedStudentId] = useState<string | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [toast, setToast] = useState<{
    message: string;
    onUndo?: () => Promise<void>;
  } | null>(null);

  const [followUpModalStudentId, setFollowUpModalStudentId] = useState<string | null>(null);
  const [followUpType, setFollowUpType] = useState<FollowUpActionType>('individual');
  const [followUpDesc, setFollowUpDesc] = useState('');
  const [followUpSaving, setFollowUpSaving] = useState(false);

  const showToast = useCallback((message: string, onUndo?: () => Promise<void>) => {
    setToast({ message, onUndo });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), toast.onUndo ? 9000 : 3500);
    return () => window.clearTimeout(timer);
  }, [toast]);

  // Startup connectivity check + auth subscription
  useEffect(() => {
    void testConnection();
    const unsub = onAuthStateChanged(auth, (fbUser) => {
      setUser(fbUser);
      setAuthReady(true);
    });
    return unsub;
  }, []);

  const refreshWorkspace = useCallback(async (fbUser: User) => {
    setLoadingData(true);
    setDataError('');
    try {
      const profile = await ensureTeacherProfile({
        uid: fbUser.uid,
        displayName: fbUser.displayName,
        email: fbUser.email,
      });
      setTeacherProfile(profile);
      const data = await loadTeacherWorkspace(fbUser.uid);
      setClasses(data.classes);
      setStudents(data.students);
      setBehaviorRecords(data.behaviorRecords);
      setPositiveRecords(data.positiveRecords);
      setTeacherFeedback(data.teacherFeedback);
      setFollowUpActions(data.followUpActions);
      setWeeklyReports(data.weeklyReports);
    } catch (err) {
      if (isQuotaExceededError(err)) {
        setDataError('تم الوصول إلى الحد اليومي المجاني لقاعدة البيانات. يُعاد تفعيل الحد تلقائيًا غدًا.');
      } else {
        setDataError('تعذر تحميل بيانات الفصول حاليًا. يرجى التحقق من الاتصال وإعادة المحاولة.');
      }
    } finally {
      setLoadingData(false);
    }
  }, []);

  useEffect(() => {
    if (authReady && user) {
      void refreshWorkspace(user);
    } else if (authReady && !user) {
      setTeacherProfile(null);
      setClasses([]);
      setStudents([]);
      setBehaviorRecords([]);
      setPositiveRecords([]);
      setTeacherFeedback([]);
      setFollowUpActions([]);
      setWeeklyReports([]);
      setActiveClassId('');
      setSelectedStudentId(null);
    }
  }, [authReady, user, refreshWorkspace]);

  // Filtered data by selected classroom
  const scopedStudents = useMemo(
    () => (activeClassId ? students.filter((s) => s.classId === activeClassId) : students),
    [students, activeClassId]
  );
  const scopedBehaviors = useMemo(
    () => (activeClassId ? behaviorRecords.filter((r) => r.classId === activeClassId) : behaviorRecords),
    [behaviorRecords, activeClassId]
  );
  const scopedPositives = useMemo(
    () => (activeClassId ? positiveRecords.filter((r) => r.classId === activeClassId) : positiveRecords),
    [positiveRecords, activeClassId]
  );
  const scopedActions = useMemo(
    () => (activeClassId ? followUpActions.filter((a) => a.classId === activeClassId) : followUpActions),
    [followUpActions, activeClassId]
  );

  const insights = useMemo(
    () => computeClassInsights(scopedStudents, scopedBehaviors, scopedPositives, scopedActions),
    [scopedStudents, scopedBehaviors, scopedPositives, scopedActions]
  );

  // Navigation helpers
  const navigateTo = (tab: ActiveTab) => {
    setActiveTab(tab);
    setMobileMenuOpen(false);
  };

  const openStudentProfile = (studentId: string) => {
    if (activeTab !== 'profile') {
      setPreviousTab(activeTab);
    }
    setSelectedStudentId(studentId);
    setActiveTab('profile');
    setMobileMenuOpen(false);
  };

  // Handlers
  const handleSeedSample = async () => {
    if (!user) return;
    setSeeding(true);
    setDataError('');
    try {
      const seeded = await seedSampleClassroom(user.uid);
      if (seeded) {
        await refreshWorkspace(user);
        showToast('تم إنشاء فصل تجريبي مع 5 طلاب وملاحظات نموذجية للاستكشاف.');
      }
    } catch (err) {
      if (isQuotaExceededError(err)) {
        setDataError('تم الوصول إلى الحد اليومي المجاني لقاعدة البيانات. يُعاد تفعيل الحد تلقائيًا غدًا.');
      } else {
        setDataError('تعذر إضافة الفصل التجريبي حاليًا. يرجى إعادة المحاولة.');
      }
    } finally {
      setSeeding(false);
    }
  };

  const handleAddClass = async (input: {
    name: string;
    grade: string;
    section: string;
    academicYear?: string;
  }) => {
    if (!user) throw new Error('Not signed in');
    const created = await createClassroom(user.uid, input);
    setClasses((prev) => [...prev, created].sort((a, b) => a.name.localeCompare(b.name, 'ar')));
    showToast(`تمت إضافة فصل «${created.name}» بنجاح.`);
    return created;
  };

  const handleUpdateClass = async (
    classId: string,
    input: { name: string; grade: string; section: string; academicYear?: string }
  ) => {
    await updateClassroom(classId, input);
    setClasses((prev) =>
      prev
        .map((c) => (c.id === classId ? { ...c, ...input } : c))
        .sort((a, b) => a.name.localeCompare(b.name, 'ar'))
    );
    showToast('تم تحديث بيانات الفصل.');
  };

  const handleDeleteClass = async (classId: string) => {
    await deleteClassroom(classId);
    setClasses((prev) => prev.filter((c) => c.id !== classId));
    if (activeClassId === classId) setActiveClassId('');
    showToast('تم حذف الفصل.');
  };

  const handleAddStudent = async (input: {
    classId: string;
    name: string;
    grade: string;
    section: string;
    internalCode: string;
    pedagogicalNotes?: string;
  }) => {
    if (!user) return;
    const created = await createStudent(user.uid, input);
    setStudents((prev) => [...prev, created].sort((a, b) => a.name.localeCompare(b.name, 'ar')));
    showToast(`تمت إضافة الطالب «${created.name}».`);
  };

  const handleImportStudents = async (classroom: Classroom, rows: ImportedStudentRow[]) => {
    if (!user) return;
    const created = await importStudentsBatch(user.uid, classroom, rows, students.length);
    setStudents((prev) => [...prev, ...created].sort((a, b) => a.name.localeCompare(b.name, 'ar')));
    showToast(`تم استيراد ${created.length} طالبًا بنجاح.`);
  };

  const handleUpdateStudent = async (
    studentId: string,
    input: {
      classId: string;
      name: string;
      grade: string;
      section: string;
      internalCode: string;
      pedagogicalNotes?: string;
    }
  ) => {
    await updateStudent(studentId, input);
    setStudents((prev) =>
      prev
        .map((s) => (s.id === studentId ? { ...s, ...input } : s))
        .sort((a, b) => a.name.localeCompare(b.name, 'ar'))
    );
    showToast('تم تحديث بيانات الطالب.');
  };

  const handleDeleteStudent = async (studentId: string) => {
    await deleteStudent(studentId);
    setStudents((prev) => prev.filter((s) => s.id !== studentId));
    if (selectedStudentId === studentId) {
      setSelectedStudentId(null);
      setActiveTab('students');
    }
    showToast('تم حذف الطالب.');
  };

  const handleRecordNegative = async (input: {
    classId: string;
    studentIds: string[];
    behaviorKey: BehaviorKey;
    frequency: FrequencyLevel;
    note: string;
  }) => {
    if (!user) return;
    const { records, feedbacks } = await recordNegativeBehaviorsBatch(
      user.uid,
      input.classId,
      input.studentIds,
      input.behaviorKey,
      input.frequency,
      input.note
    );
    setBehaviorRecords((prev) => [...records, ...prev]);
    setTeacherFeedback((prev) => [...feedbacks, ...prev]);

    const recIds = records.map((r) => r.id);
    const fbIds = feedbacks.map((f) => f.id);
    showToast(
      `تم حفظ ${records.length} ملاحظة سلوكية وعرض الإرشاد التربوي.`,
      async () => {
        await deleteBehaviorRecordsBatch(recIds, fbIds);
        setBehaviorRecords((prev) => prev.filter((r) => !recIds.includes(r.id)));
        setTeacherFeedback((prev) => prev.filter((f) => !fbIds.includes(f.id)));
        showToast('تم التراجع عن التسجيل وحذف السجل.');
      }
    );
  };

  const handleRecordPositive = async (input: {
    classId: string;
    studentIds: string[];
    track: PositiveTrack;
    categoryKey: PositiveCategoryKey;
    note: string;
  }) => {
    if (!user) return;
    const created = await recordPositiveBehaviorsBatch(
      user.uid,
      input.classId,
      input.studentIds,
      input.track,
      input.categoryKey,
      input.note
    );
    setPositiveRecords((prev) => [...created, ...prev]);
    const ids = created.map((r) => r.id);
    showToast(
      `تم توثيق ${created.length} ملاحظة إيجابية بنجاح.`,
      async () => {
        await deletePositiveRecordsBatch(ids);
        setPositiveRecords((prev) => prev.filter((r) => !ids.includes(r.id)));
        showToast('تم التراجع عن الملاحظة الإيجابية.');
      }
    );
  };

  const handleAddFollowUp = async (input: {
    classId: string;
    studentId: string;
    actionType: FollowUpActionType;
    description: string;
    outcome?: string;
    status: FollowUpStatus;
  }) => {
    if (!user) return;
    const created = await createFollowUpAction(user.uid, input);
    setFollowUpActions((prev) => [created, ...prev]);
    showToast('تم حفظ إجراء المتابعة.');
  };

  const handleUpdateFollowUp = async (
    actionId: string,
    updates: {
      actionType: FollowUpActionType;
      description: string;
      outcome?: string;
      status: FollowUpStatus;
    }
  ) => {
    await updateFollowUpAction(actionId, updates);
    setFollowUpActions((prev) =>
      prev.map((a) => (a.id === actionId ? { ...a, ...updates } : a))
    );
    showToast('تم تحديث حالة المتابعة.');
  };

  const handleDeleteFollowUp = async (actionId: string) => {
    await deleteFollowUpAction(actionId);
    setFollowUpActions((prev) => prev.filter((a) => a.id !== actionId));
    showToast('تم حذف إجراء المتابعة.');
  };

  const handleDeleteBehaviorRecord = async (recordId: string) => {
    const linkedFbs = teacherFeedback
      .filter((f) => f.behaviorRecordId === recordId)
      .map((f) => f.id);
    await deleteBehaviorRecordsBatch([recordId], linkedFbs);
    setBehaviorRecords((prev) => prev.filter((r) => r.id !== recordId));
    setTeacherFeedback((prev) => prev.filter((f) => !linkedFbs.includes(f.id)));
    showToast('تم حذف الملاحظة السلوكية.');
  };

  const handleDeletePositiveRecord = async (recordId: string) => {
    await deletePositiveRecordsBatch([recordId]);
    setPositiveRecords((prev) => prev.filter((r) => r.id !== recordId));
    showToast('تم حذف الملاحظة الإيجابية.');
  };

  const handleSaveWeeklySnapshot = async (notes: string) => {
    if (!user || !activeClassId) return;
    const rep = await saveWeeklyReportSnapshot(user.uid, activeClassId, {
      totalStudents: insights.totalStudents,
      negativeCount: insights.weekNegativeCount,
      positiveCount: insights.weekPositiveCount,
      topRecognizedCount: insights.topRecognizedStudents.length,
      unrecognizedCount: insights.noPositiveStudents.length,
      followUpCount: insights.followUpStudents.length,
      improvedCount: insights.improvedStudents.length,
      notes,
    });
    setWeeklyReports((prev) => [rep, ...prev]);
  };

  const handleQuickFollowUpSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!followUpModalStudentId || !followUpDesc.trim()) return;
    const st = students.find((s) => s.id === followUpModalStudentId);
    if (!st) return;
    setFollowUpSaving(true);
    try {
      await handleAddFollowUp({
        classId: st.classId,
        studentId: st.id,
        actionType: followUpType,
        description: followUpDesc,
        status: 'planned',
      });
      setFollowUpModalStudentId(null);
      setFollowUpDesc('');
    } finally {
      setFollowUpSaving(false);
    }
  };

  if (!authReady) {
    return (
      <div dir="rtl" className="min-h-screen bg-[#F6F8F9] flex items-center justify-center">
        <div className="text-sm text-slate-500">جارٍ تجهيز مرصد السلوك الصفي...</div>
      </div>
    );
  }

  if (!user) {
    return <AuthView />;
  }

  const selectedStudent = selectedStudentId
    ? students.find((s) => s.id === selectedStudentId)
    : undefined;
  const activeTabMeta = NAV_ITEMS.find((n) => n.key === activeTab);
  const pageTitle =
    activeTab === 'profile'
      ? `الملف السلوكي · ${selectedStudent?.name ?? ''}`
      : activeTabMeta?.label ?? 'مرصد السلوك الصفي';

  return (
    <div dir="rtl" className="min-h-screen bg-[#F6F8F9] flex">
      {/* Desktop Sidebar (right side in RTL) */}
      <aside className="hidden lg:flex flex-col w-[260px] shrink-0 bg-white border-l border-slate-200 sticky top-0 h-screen no-print">
        <div className="px-5 py-5 border-b border-slate-100 flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-[#0F6E6E] text-white flex items-center justify-center shrink-0">
            <Compass className="w-5 h-5" />
          </div>
          <span className="text-base font-bold text-slate-900 font-display whitespace-nowrap">
            مرصد السلوك الصفي
          </span>
        </div>

        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => navigateTo(item.key)}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors text-right cursor-pointer ${
                  active
                    ? 'bg-[#E8F3F3] text-[#0F6E6E]'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                <Icon className="w-4.5 h-4.5 shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-100 space-y-3">
          <div className="text-xs">
            <p className="font-semibold text-slate-800 truncate">
              {teacherProfile?.displayName || user.displayName || 'المعلم'}
            </p>
            <p className="text-slate-500 truncate mt-0.5">{user.email}</p>
          </div>
          <button
            type="button"
            onClick={() => void signOut(auth)}
            className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>تسجيل الخروج</span>
          </button>
        </div>
      </aside>

      {/* Mobile / Tablet Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex no-print">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative z-10 w-72 max-w-[85vw] bg-white h-full flex flex-col border-l border-slate-200">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-[#0F6E6E] text-white flex items-center justify-center">
                  <Compass className="w-4.5 h-4.5" />
                </div>
                <span className="text-base font-bold text-slate-900 font-display">
                  مرصد السلوك الصفي
                </span>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="text-slate-500 p-1 cursor-pointer"
                aria-label="إغلاق القائمة"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 p-3 space-y-1">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.key;
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => navigateTo(item.key)}
                    className={`w-full flex items-center gap-3 px-3.5 py-3 rounded-lg text-sm font-medium text-right cursor-pointer ${
                      active
                        ? 'bg-[#E8F3F3] text-[#0F6E6E]'
                        : 'text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    <Icon className="w-4.5 h-4.5 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
            <div className="p-4 border-t border-slate-100 space-y-2">
              <p className="text-xs font-semibold text-slate-800 truncate">
                {teacherProfile?.displayName || user.displayName || 'المعلم'}
              </p>
              <button
                type="button"
                onClick={() => void signOut(auth)}
                className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>تسجيل الخروج</span>
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main content area */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="bg-white border-b border-slate-200 px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4 sticky top-0 z-30 no-print">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 -mr-2 text-slate-600 hover:text-slate-900 cursor-pointer"
              aria-label="فتح القائمة"
            >
              <Menu className="w-5 h-5" />
            </button>
            <h1 className="text-lg font-bold text-slate-900 font-display truncate">
              {pageTitle}
            </h1>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => void refreshWorkspace(user)}
              disabled={loadingData}
              className="p-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-50 cursor-pointer"
              aria-label="تحديث البيانات"
              title="تحديث البيانات"
            >
              <RefreshCw className={`w-4 h-4 ${loadingData ? 'animate-spin' : ''}`} />
            </button>
            <button
              type="button"
              onClick={() => navigateTo('quick')}
              className="hidden sm:inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0F6E6E] text-white text-xs font-semibold hover:bg-[#0B5555] whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Zap className="w-3.5 h-3.5" />
              <span>تسجيل سريع</span>
            </button>
          </div>
        </header>

        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 max-w-[1380px] w-full mx-auto">
          {dataError && (
            <div className="mb-5 bg-rose-50 border border-rose-200 text-rose-800 rounded-xl px-4 py-3 text-sm flex items-center justify-between gap-3 no-print">
              <span>{dataError}</span>
              <button
                type="button"
                onClick={() => void refreshWorkspace(user)}
                className="text-xs font-semibold underline shrink-0 cursor-pointer"
              >
                إعادة المحاولة
              </button>
            </div>
          )}

          {loadingData && classes.length === 0 ? (
            <div className="space-y-4">
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {[1, 2, 3, 4].map((i) => (
                  <div
                    key={i}
                    className="h-28 rounded-xl bg-white border border-slate-200 animate-pulse"
                  />
                ))}
              </div>
              <div className="h-64 rounded-xl bg-white border border-slate-200 animate-pulse" />
            </div>
          ) : (
            <>
              {activeTab === 'dashboard' && (
                <DashboardView
                  classes={classes}
                  activeClassId={activeClassId}
                  onChangeClass={setActiveClassId}
                  insights={insights}
                  onGoToQuick={() => navigateTo('quick')}
                  onGoToStudents={() => navigateTo('students')}
                  onGoToStars={() => navigateTo('stars')}
                  onOpenStudentProfile={openStudentProfile}
                  onSeedSample={handleSeedSample}
                  seeding={seeding}
                  demoAlreadySeeded={Boolean(teacherProfile?.demoSeeded)}
                />
              )}

              {activeTab === 'quick' && (
                <QuickRecordView
                  classes={classes}
                  activeClassId={activeClassId}
                  onChangeClass={setActiveClassId}
                  students={students}
                  onRecordNegative={handleRecordNegative}
                  onRecordPositive={handleRecordPositive}
                  onOpenStudentProfile={openStudentProfile}
                  onOpenFollowUpModal={(sid) => {
                    setFollowUpModalStudentId(sid);
                    setFollowUpType('individual');
                    setFollowUpDesc('');
                  }}
                  lastUndoAvailable={
                    toast?.onUndo
                      ? { label: toast.message, onUndo: toast.onUndo }
                      : null
                  }
                />
              )}

              {activeTab === 'students' && (
                <StudentsView
                  classes={classes}
                  students={students}
                  behaviorRecords={behaviorRecords}
                  positiveRecords={positiveRecords}
                  activeClassId={activeClassId}
                  onChangeClass={setActiveClassId}
                  onAddClass={handleAddClass}
                  onUpdateClass={handleUpdateClass}
                  onDeleteClass={handleDeleteClass}
                  onAddStudent={handleAddStudent}
                  onImportStudents={handleImportStudents}
                  onUpdateStudent={handleUpdateStudent}
                  onDeleteStudent={handleDeleteStudent}
                  onOpenStudentProfile={openStudentProfile}
                />
              )}

              {activeTab === 'stars' && (
                <StarsView
                  classes={classes}
                  activeClassId={activeClassId}
                  onChangeClass={setActiveClassId}
                  students={students}
                  insights={insights}
                  onRecordPositive={handleRecordPositive}
                  onOpenStudentProfile={openStudentProfile}
                />
              )}

              {activeTab === 'reports' && (
                <ReportsView
                  classes={classes}
                  activeClassId={activeClassId}
                  onChangeClass={setActiveClassId}
                  students={scopedStudents}
                  behaviorRecords={scopedBehaviors}
                  positiveRecords={scopedPositives}
                  followUpActions={scopedActions}
                  weeklyReports={weeklyReports}
                  insights={insights}
                  onSaveWeeklySnapshot={handleSaveWeeklySnapshot}
                />
              )}

              {activeTab === 'assistant' && (
                <AiAssistantView
                  classes={classes}
                  activeClassId={activeClassId}
                  onChangeClass={setActiveClassId}
                  students={scopedStudents}
                  behaviorRecords={scopedBehaviors}
                  positiveRecords={scopedPositives}
                  followUpActions={scopedActions}
                />
              )}

              {activeTab === 'profile' && selectedStudent && (
                <StudentProfileView
                  student={selectedStudent}
                  classroom={classes.find((c) => c.id === selectedStudent.classId)}
                  behaviorRecords={behaviorRecords}
                  positiveRecords={positiveRecords}
                  teacherFeedback={teacherFeedback}
                  followUpActions={followUpActions}
                  onBack={() => navigateTo(previousTab)}
                  onAddFollowUp={handleAddFollowUp}
                  onUpdateFollowUp={handleUpdateFollowUp}
                  onDeleteFollowUp={handleDeleteFollowUp}
                  onUpdateStudentNotes={async (s, newNotes) => {
                    await handleUpdateStudent(s.id, {
                      classId: s.classId,
                      name: s.name,
                      grade: s.grade,
                      section: s.section,
                      internalCode: s.internalCode,
                      pedagogicalNotes: newNotes,
                    });
                  }}
                  onDeleteBehaviorRecord={handleDeleteBehaviorRecord}
                  onDeletePositiveRecord={handleDeletePositiveRecord}
                />
              )}
            </>
          )}
        </main>
      </div>

      {/* Quick Follow-Up Modal */}
      {followUpModalStudentId && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4 no-print">
          <div className="bg-white border border-slate-200 rounded-xl w-full max-w-md p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-bold text-slate-900 font-display">
                تسجيل إجراء متابعة تربوية
              </h3>
              <button
                type="button"
                onClick={() => setFollowUpModalStudentId(null)}
                className="text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleQuickFollowUpSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  نوع الإجراء
                </label>
                <select
                  value={followUpType}
                  onChange={(e) => setFollowUpType(e.target.value as FollowUpActionType)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 bg-white"
                >
                  {(Object.keys(ACTION_TYPE_LABELS) as FollowUpActionType[]).map((k) => (
                    <option key={k} value={k}>
                      {ACTION_TYPE_LABELS[k]}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  وصف الإجراء
                </label>
                <textarea
                  rows={3}
                  required
                  value={followUpDesc}
                  onChange={(e) => setFollowUpDesc(e.target.value)}
                  maxLength={800}
                  placeholder="مثال: حديث فردي هادئ بعد الحصة لمراجعة سبب المقاطعة وتحديد إشارة متفق عليها..."
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 resize-none"
                />
              </div>
              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setFollowUpModalStudentId(null)}
                  className="px-4 py-2 text-xs rounded-lg border border-slate-200 text-slate-700 cursor-pointer"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  disabled={followUpSaving}
                  className="px-4 py-2 text-xs rounded-lg bg-[#0F6E6E] text-white font-semibold hover:bg-[#0B5555] disabled:opacity-60 cursor-pointer"
                >
                  {followUpSaving ? 'جارٍ الحفظ...' : 'حفظ الإجراء'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Undo / Status Toast */}
      {toast && (
        <div className="fixed bottom-5 left-5 z-50 bg-slate-900 text-white rounded-xl px-4 py-3 shadow-lg flex items-center gap-3 text-xs font-medium max-w-md no-print animate-soft-reveal">
          <span className="leading-relaxed">{toast.message}</span>
          {toast.onUndo && (
            <button
              type="button"
              onClick={async () => {
                const undoFn = toast.onUndo;
                setToast(null);
                if (undoFn) await undoFn();
              }}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-white/15 hover:bg-white/25 text-white font-semibold shrink-0 cursor-pointer"
            >
              <Undo2 className="w-3.5 h-3.5" />
              <span>تراجع</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setToast(null)}
            className="text-slate-400 hover:text-white shrink-0 cursor-pointer"
            aria-label="إغلاق"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
}
