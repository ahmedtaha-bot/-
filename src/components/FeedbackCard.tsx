import { useState } from 'react';
import {
  Check,
  Copy,
  Lightbulb,
  MessageSquareQuote,
  ShieldAlert,
  UserCheck,
  Users,
} from 'lucide-react';
import { BEHAVIOR_MAP, FREQUENCY_LABELS, SEVERITY_LABELS } from '../data/behaviors';
import { BehaviorKey, FrequencyLevel, SeverityLevel } from '../types';

interface FeedbackCardProps {
  behaviorKey: BehaviorKey;
  frequency: FrequencyLevel;
  effectiveSeverity: SeverityLevel;
  studentNames?: string[];
  onAddFollowUp?: () => void;
  compact?: boolean;
}

export function FeedbackCard({
  behaviorKey,
  frequency,
  effectiveSeverity,
  studentNames = [],
  onAddFollowUp,
  compact = false,
}: FeedbackCardProps) {
  const [copied, setCopied] = useState(false);
  const def = BEHAVIOR_MAP[behaviorKey];
  if (!def) return null;

  const handleCopyPhrase = async () => {
    try {
      await navigator.clipboard.writeText(def.suggestedPhrase.replace(/[«»]/g, ''));
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  const severityTone =
    effectiveSeverity === 'high'
      ? 'text-rose-700 bg-rose-50 border-rose-200'
      : effectiveSeverity === 'medium'
      ? 'text-amber-800 bg-amber-50 border-amber-200'
      : 'text-[#0F6E6E] bg-[#E8F3F3] border-[#0F6E6E]/20';

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-5 animate-soft-reveal">
      <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-slate-100">
        <div>
          <div className="flex items-center gap-2 text-xs text-slate-500 mb-1">
            <span>بطاقة المساعد التربوي</span>
            <span aria-hidden="true">·</span>
            <span>{FREQUENCY_LABELS[frequency]}</span>
            <span aria-hidden="true">·</span>
            <span className={`font-medium ${effectiveSeverity === 'high' ? 'text-rose-700' : effectiveSeverity === 'medium' ? 'text-amber-700' : 'text-[#0F6E6E]'}`}>
              خطورة {SEVERITY_LABELS[effectiveSeverity]}
            </span>
          </div>
          <h3 className="text-lg font-bold text-slate-900 font-display">{def.label}</h3>
          {studentNames.length > 0 && (
            <p className="text-xs text-slate-500 mt-1">
              الطالب: {studentNames.join('، ')}
            </p>
          )}
        </div>
        {onAddFollowUp && (
          <button
            type="button"
            onClick={onAddFollowUp}
            className="px-3.5 py-2 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            تسجيل إجراء متابعة
          </button>
        )}
      </div>

      {/* Suggested teacher phrase highlighted cleanly without thick side stripe */}
      <div className={`mt-4 rounded-lg border p-4 flex items-start justify-between gap-3 ${severityTone}`}>
        <div className="flex items-start gap-2.5">
          <MessageSquareQuote className="w-5 h-5 shrink-0 mt-0.5" />
          <div>
            <p className="text-xs font-medium opacity-80 mb-1">العبارة التربوية المقترحة</p>
            <p className="text-sm font-semibold leading-relaxed">{def.suggestedPhrase}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={handleCopyPhrase}
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md bg-white/80 hover:bg-white text-slate-700 text-xs font-medium border border-slate-200/80 transition-colors shrink-0 cursor-pointer"
          title="نسخ العبارة"
        >
          {copied ? <Check className="w-3.5 h-3.5 text-emerald-700" /> : <Copy className="w-3.5 h-3.5" />}
          <span>{copied ? 'تم النسخ' : 'نسخ'}</span>
        </button>
      </div>

      <div className={`mt-4 grid grid-cols-1 ${compact ? 'md:grid-cols-2' : 'md:grid-cols-2 lg:grid-cols-3'} gap-4 text-sm`}>
        <div className="space-y-1">
          <p className="text-xs font-semibold text-slate-500 flex items-center gap-1.5">
            <Lightbulb className="w-3.5 h-3.5 text-[#0F6E6E]" />
            <span>تفسير تربوي محتمل</span>
          </p>
          <p className="text-slate-700 leading-relaxed text-[13px]">{def.interpretation}</p>
        </div>

        <div className="space-y-1">
          <p className="text-xs font-semibold text-slate-500 flex items-center gap-1.5">
            <UserCheck className="w-3.5 h-3.5 text-[#0F6E6E]" />
            <span>الإجراء الفوري داخل الحصة</span>
          </p>
          <p className="text-slate-700 leading-relaxed text-[13px]">{def.immediateAction}</p>
        </div>

        <div className="space-y-1">
          <p className="text-xs font-semibold text-slate-500 flex items-center gap-1.5">
            <ShieldAlert className="w-3.5 h-3.5 text-[#0F6E6E]" />
            <span>إجراء وقائي لتقليل التكرار</span>
          </p>
          <p className="text-slate-700 leading-relaxed text-[13px]">{def.preventiveAction}</p>
        </div>

        <div className="space-y-1">
          <p className="text-xs font-semibold text-slate-500 flex items-center gap-1.5">
            <UserCheck className="w-3.5 h-3.5 text-amber-700" />
            <span>متى نحتاج متابعة فردية؟</span>
          </p>
          <p className="text-slate-700 leading-relaxed text-[13px]">{def.followUpGuidance}</p>
        </div>

        <div className={`space-y-1 ${compact ? '' : 'lg:col-span-2'}`}>
          <p className="text-xs font-semibold text-slate-500 flex items-center gap-1.5">
            <Users className="w-3.5 h-3.5 text-rose-700" />
            <span>متى نتواصل مع ولي الأمر أو المرشد التربوي؟</span>
          </p>
          <p className="text-slate-700 leading-relaxed text-[13px]">{def.parentCounselorGuidance}</p>
        </div>
      </div>

      <p className="mt-4 pt-3 border-t border-slate-100 text-xs text-slate-500">
        إرشاد تربوي داعم لا يعتمد على التوبيخ أو الإهانة أو العقاب الجماعي؛ القرار التربوي النهائي يعود دائمًا لتقدير المعلم.
      </p>
    </div>
  );
}
