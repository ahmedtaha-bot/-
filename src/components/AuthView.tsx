import { useState } from 'react';
import { signInWithPopup } from 'firebase/auth';
import { ArrowLeft, BookOpen, Compass, ShieldCheck, Star } from 'lucide-react';
import { auth, googleProvider } from '../lib/firebase';

export function AuthView() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [imgFailed, setImgFailed] = useState(false);

  const handleGoogleLogin = async () => {
    setError('');
    setLoading(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : '';
      if (msg.includes('popup-closed-by-user')) {
        setError('تم إغلاق نافذة تسجيل الدخول قبل إتمام العملية.');
      } else if (msg.includes('popup-blocked')) {
        setError('يرجى السماح بالنوافذ المنبثقة لإتمام تسجيل الدخول بحساب Google.');
      } else {
        setError('تعذر تسجيل الدخول حاليًا. يرجى المحاولة مرة أخرى.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div dir="rtl" className="min-h-screen bg-[#F6F8F9] flex flex-col">
      <header className="px-6 md:px-12 py-5 flex items-center justify-between border-b border-slate-200/80 bg-white">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-[#0F6E6E] text-white flex items-center justify-center shrink-0">
            <Compass className="w-5 h-5" />
          </div>
          <span className="text-lg font-bold text-slate-900 whitespace-nowrap font-display">
            مرصد السلوك الصفي
          </span>
        </div>
        <button
          type="button"
          onClick={handleGoogleLogin}
          disabled={loading}
          className="px-4 py-2 text-sm font-medium rounded-lg bg-[#0F6E6E] text-white hover:bg-[#0B5555] transition-colors disabled:opacity-60 whitespace-nowrap shrink-0 cursor-pointer"
        >
          {loading ? 'جارٍ الدخول...' : 'دخول المعلم'}
        </button>
      </header>

      <main className="flex-1 flex items-center justify-center px-6 py-10 md:py-16">
        <div className="max-w-5xl w-full grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-12 items-stretch">
          {/* Right (RTL first): Brand & Sign in */}
          <div className="flex flex-col justify-center">
            <p className="text-sm font-medium text-[#0F6E6E] mb-3">
              نرصد السلوك لننمي التميز
            </p>
            <h1 className="text-3xl md:text-4xl font-bold text-slate-900 leading-tight mb-5 font-display">
              مساعدك التربوي الذكي لإدارة الفصل وتعزيز التميز
            </h1>
            <p className="text-base text-slate-600 leading-relaxed mb-8 max-w-xl">
              «ليس هدفنا أن نكتشف من أخطأ فقط، بل أن نكتشف أيضًا من أحسن، ومن يحتاج إلى دعم، ومن لم يحصل بعد على فرصة ليظهر تميزه».
            </p>

            <div className="space-y-4 mb-9 text-sm text-slate-700">
              <div className="flex items-start gap-3">
                <BookOpen className="w-5 h-5 text-[#0F6E6E] shrink-0 mt-0.5" />
                <span>تسجيل سريع للسلوك أثناء الحصة مع تغذية راجعة تربوية فورية وعبارة مقترحة عملية.</span>
              </div>
              <div className="flex items-start gap-3">
                <Star className="w-5 h-5 text-[#0F6E6E] shrink-0 mt-0.5" />
                <span>اكتشاف نجوم الفصل ورصد الطلاب الهادئين الذين لم يحصلوا بعد على ملاحظة إيجابية.</span>
              </div>
              <div className="flex items-start gap-3">
                <ShieldCheck className="w-5 h-5 text-[#0F6E6E] shrink-0 mt-0.5" />
                <span>قاعدة بيانات سحابية دائمة ومعزولة بالكامل لكل معلم لضمان خصوصية بيانات الطلاب.</span>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center gap-4">
              <button
                type="button"
                onClick={handleGoogleLogin}
                disabled={loading}
                className="inline-flex items-center justify-center gap-3 px-6 py-3.5 rounded-lg bg-[#0F6E6E] text-white font-medium text-sm hover:bg-[#0B5555] transition-colors disabled:opacity-60 cursor-pointer"
              >
                <span>{loading ? 'جارٍ التحقق من الحساب...' : 'تسجيل الدخول بحساب Google'}</span>
                <ArrowLeft className="w-4 h-4" />
              </button>
              <span className="text-xs text-slate-500">
                بياناتك محفوظة وتظهر لك وحدك
              </span>
            </div>

            {error && (
              <p className="mt-4 text-sm text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-4 py-2.5">
                {error}
              </p>
            )}
          </div>

          {/* Left (RTL second): Serene classroom editorial image */}
          <div className="relative rounded-xl overflow-hidden border border-slate-200 bg-slate-100 min-h-[300px] lg:min-h-[420px]">
            {!imgFailed ? (
              <img
                src="/src/assets/images/classroom_observer_hero_1798648488443.jpg"
                alt="مكتب معلم هادئ ومشرق داخل فصل دراسي حديث"
                referrerPolicy="no-referrer"
                onError={() => setImgFailed(true)}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full bg-gradient-to-br from-[#E8F3F3] via-slate-50 to-slate-200 flex flex-col items-center justify-center p-8 text-center">
                <Compass className="w-12 h-12 text-[#0F6E6E] mb-4" />
                <p className="text-lg font-bold text-slate-800 font-display">مرصد السلوك الصفي</p>
                <p className="text-sm text-slate-600 mt-1">بيئة مدرسية هادئة وداعمة</p>
              </div>
            )}
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-900/75 via-slate-900/35 to-transparent p-6 text-white">
              <p className="text-sm font-medium leading-relaxed">
                متوافق مع الكمبيوتر والتابلت والهاتف لمتابعة سلسة داخل الحصة وخارجها
              </p>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
