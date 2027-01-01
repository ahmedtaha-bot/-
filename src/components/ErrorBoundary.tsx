import React from 'react';
import { AlertCircle, RefreshCw } from 'lucide-react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error.message || 'حدث خطأ غير متوقع.',
    };
  }

  componentDidCatch(error: Error): void {
    console.error('App error boundary caught:', error);
  }

  render() {
    if (this.state.hasError) {
      let friendly = 'حدث خطأ أثناء تحميل الصفحة. يرجى إعادة المحاولة.';
      try {
        const parsed = JSON.parse(this.state.message);
        if (parsed?.error?.includes('permission') || parsed?.error?.includes('Missing')) {
          friendly = 'تعذر إتمام العملية بسبب قيود الصلاحيات. يرجى التأكد من تسجيل الدخول بحسابك المعتمد.';
        }
      } catch {
        // Keep default friendly message
      }

      return (
        <div
          dir="rtl"
          className="min-h-screen bg-[#F6F8F9] flex items-center justify-center p-6"
        >
          <div className="max-w-md w-full bg-white border border-slate-200 rounded-xl p-8 text-center">
            <div className="w-12 h-12 mx-auto mb-4 rounded-xl bg-rose-50 text-rose-700 flex items-center justify-center">
              <AlertCircle className="w-6 h-6" />
            </div>
            <h2 className="text-xl font-bold text-slate-900 mb-2">
              تعذر عرض المحتوى حاليًا
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed mb-6">{friendly}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#0F6E6E] text-white text-sm font-medium hover:bg-[#0B5555] transition-colors cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
              <span>إعادة تحميل التطبيق</span>
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
