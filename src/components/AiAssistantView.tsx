import { useState } from 'react';
import { Bot, Check, Copy, Send, Trash2 } from 'lucide-react';
import { auth } from '../lib/firebase';
import { buildAiClassContext } from '../lib/analytics';
import {
  BehaviorRecord,
  Classroom,
  FollowUpAction,
  PositiveRecord,
  Student,
} from '../types';

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
}

interface AiAssistantViewProps {
  classes: Classroom[];
  activeClassId: string;
  onChangeClass: (classId: string) => void;
  students: Student[];
  behaviorRecords: BehaviorRecord[];
  positiveRecords: PositiveRecord[];
  followUpActions: FollowUpAction[];
}

const STARTER_QUESTIONS = [
  'كيف أتعامل مع طالب يقاطعني باستمرار؟',
  'ما الحل التربوي لتكرار عدم إحضار الواجب؟',
  'من الطلاب الذين لم يحصلوا على تشجيع خلال الأسبوع؟',
  'ما السلوك الأكثر تكرارًا في الفصل؟',
  'ما الطلاب الذين تحسن سلوكهم؟',
  'كيف أوازن بين معالجة السلوك السلبي وتعزيز السلوك الإيجابي؟',
];

export function AiAssistantView({
  classes,
  activeClassId,
  onChangeClass,
  students,
  behaviorRecords,
  positiveRecords,
  followUpActions,
}: AiAssistantViewProps) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const activeClass = classes.find((c) => c.id === activeClassId) ?? null;

  const sendQuestion = async (rawQuestion: string) => {
    const question = rawQuestion.trim();
    if (!question || loading) return;

    setError('');
    const userMsg: Message = { id: `u_${Date.now()}`, role: 'user', content: question };
    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInput('');
    setLoading(true);

    try {
      const token = await auth.currentUser?.getIdToken();
      if (!token) {
        throw new Error('يرجى إعادة تسجيل الدخول لاستخدام المساعد الذكي.');
      }

      const classContext = buildAiClassContext(
        activeClass,
        students,
        behaviorRecords,
        positiveRecords,
        followUpActions
      );

      const res = await fetch('/api/ai-assistant', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          question,
          classContext,
          history: messages.slice(-6).map((m) => ({ role: m.role, content: m.content })),
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data?.error || 'تعذر الحصول على إجابة من المساعد الذكي.');
      }

      const assistantMsg: Message = {
        id: `a_${Date.now()}`,
        role: 'assistant',
        content: data.answer,
      };
      setMessages([...nextHistory, assistantMsg]);
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : 'حدث خطأ أثناء الاتصال بالمساعد الذكي. يرجى المحاولة مرة أخرى.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1800);
    } catch {
      setCopiedId(null);
    }
  };

  return (
    <div className="space-y-5">
      <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-slate-900 font-display flex items-center gap-2">
            <Bot className="w-5 h-5 text-[#0F6E6E]" />
            <span>المساعد التربوي الذكي</span>
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            يعتمد في إجاباته على سجلات فصلك الفعلية فقط، ويقدم اقتراحات تربوية عملية دون إصدار أحكام أو قرارات عقابية.
          </p>
        </div>
        <div className="flex items-center gap-2">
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
          {messages.length > 0 && (
            <button
              type="button"
              onClick={() => setMessages([])}
              className="p-2 rounded-lg border border-slate-200 text-slate-500 hover:text-slate-900 hover:bg-slate-50 cursor-pointer"
              aria-label="مسح المحادثة"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Chat panel */}
      <div className="bg-white border border-slate-200 rounded-xl flex flex-col min-h-[460px]">
        <div className="flex-1 p-5 space-y-4 overflow-y-auto max-h-[540px]">
          {messages.length === 0 ? (
            <div className="py-6">
              <p className="text-sm font-semibold text-slate-800 mb-3">
                أسئلة سريعة مبنية على سجلات فصلك:
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                {STARTER_QUESTIONS.map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => sendQuestion(q)}
                    className="text-right px-4 py-3 rounded-xl border border-slate-200 hover:border-[#0F6E6E] hover:bg-[#E8F3F3]/40 text-sm text-slate-700 transition-colors cursor-pointer"
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            messages.map((m) => (
              <div
                key={m.id}
                className={`flex ${m.role === 'user' ? 'justify-start' : 'justify-end'}`}
              >
                <div
                  className={`max-w-[88%] md:max-w-[78%] rounded-xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                    m.role === 'user'
                      ? 'bg-[#0F6E6E] text-white'
                      : 'bg-slate-50 border border-slate-200 text-slate-800'
                  }`}
                >
                  <p>{m.content}</p>
                  {m.role === 'assistant' && (
                    <div className="mt-2 pt-2 border-t border-slate-200/70 flex justify-end">
                      <button
                        type="button"
                        onClick={() => handleCopy(m.id, m.content)}
                        className="inline-flex items-center gap-1 text-[11px] text-slate-500 hover:text-slate-800 cursor-pointer"
                      >
                        {copiedId === m.id ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-emerald-700" />
                            <span>تم النسخ</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" />
                            <span>نسخ الإجابة</span>
                          </>
                        )}
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ))
          )}

          {loading && (
            <div className="flex justify-end">
              <div className="bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm text-slate-500">
                جارٍ تحليل سجلات الفصل وإعداد الاقتراحات التربوية...
              </div>
            </div>
          )}

          {error && (
            <div className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-4 py-2.5">
              {error}
            </div>
          )}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendQuestion(input);
          }}
          className="p-4 border-t border-slate-200 flex items-center gap-2.5"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            maxLength={2000}
            placeholder="اسأل عن أنماط الفصل أو أفضل طريقة تربوية للتعامل مع موقف..."
            className="flex-1 px-4 py-2.5 text-sm rounded-lg border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0F6E6E]/25"
          />
          <button
            type="submit"
            disabled={loading || !input.trim()}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#0F6E6E] text-white text-sm font-medium hover:bg-[#0B5555] disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Send className="w-4 h-4 rotate-180" />
            <span>إرسال</span>
          </button>
        </form>
      </div>
    </div>
  );
}
