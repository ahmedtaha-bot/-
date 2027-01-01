import express from 'express';
import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI } from '@google/genai';
import { initializeApp, getApps, getApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Read projectId from firebase-applet-config.json for stateless ID token verification (no IAM needed)
const configPath = path.resolve(__dirname, 'firebase-applet-config.json');
let firebaseProjectId = '';
if (fs.existsSync(configPath)) {
  try {
    const raw = JSON.parse(fs.readFileSync(configPath, 'utf-8'));
    if (typeof raw?.projectId === 'string' && raw.projectId !== 'remixed-project-id') {
      firebaseProjectId = raw.projectId;
    }
  } catch {
    firebaseProjectId = '';
  }
}

const adminApp = firebaseProjectId
  ? getApps().length
    ? getApp()
    : initializeApp({ projectId: firebaseProjectId })
  : null;

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

const SYSTEM_INSTRUCTION = `أنت المساعد التربوي الذكي داخل تطبيق «مرصد السلوك الصفي» الذي شعاره «نرصد السلوك لننمي التميز».
مهمتك مساعدة المعلم باللغة العربية الفصحى البسيطة والواضحة والعملية، اعتمادًا **فقط** على البيانات الفعلية المرفقة في السياق، دون اختلاق أي أسماء أو أرقام أو أحداث غير موجودة في السياق.

قواعد تربوية وأخلاقية صارمة:
1. الفلسفة: «ليس هدفنا أن نكتشف من أخطأ فقط، بل أن نكتشف أيضًا من أحسن، ومن يحتاج إلى دعم، ومن لم يحصل بعد على فرصة ليظهر تميزه».
2. قدم اقتراحات تربوية عملية ومختصرة وقابلة للتطبيق فورًا داخل الحصة، ولا تعتمد أبدًا على التوبيخ أو الإهانة أو العقاب الجماعي أو الوصم.
3. لا تصدر أحكامًا نهائية على شخصية الطالب أو قيمته، ولا تتخذ قرارات عقابية نيابة عن المعلم.
4. عدم وجود ملاحظات سلبية لطالب لا يُعد دليلًا تلقائيًا على التفوق ما لم توجد ملاحظة إيجابية مسجلة.
5. عند تفسير أي سلوك، استخدم لغة احتمالية هادئة (مثل: قد يكون السبب... / من المحتمل...) دون الجزم.
6. احترم خصوصية الطلاب دائمًا، وأجب بصورة منظمة (نقاط موجزة واضحة وعملية).
7. إذا سأل المعلم عن معلومات غير متوفرة في السياق، صرّح بذلك بوضوح بدلًا من التخمين أو الاختلاق.`;

interface ChatMessageInput {
  role: 'user' | 'assistant';
  content: string;
}

const app = express();
app.set('trust proxy', 1);
app.use(express.json({ limit: '512kb' }));

// Verify Firebase ID token middleware for protected API routes
async function requireFirebaseUser(
  req: express.Request,
  res: express.Response,
  next: express.NextFunction
) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'يلزم تسجيل الدخول أولًا للوصول إلى المساعد الذكي.' });
    return;
  }
  if (!adminApp) {
    res.status(503).json({ error: 'تعذر التحقق من إعدادات المصادقة على الخادم.' });
    return;
  }
  const token = authHeader.slice(7).trim();
  if (!token) {
    res.status(401).json({ error: 'رمز الجلسة غير صالح.' });
    return;
  }
  try {
    await getAuth(adminApp).verifyIdToken(token);
    next();
  } catch {
    res.status(401).json({ error: 'انتهت صلاحية الجلسة، يرجى إعادة تسجيل الدخول.' });
  }
}

app.get('/api/health', (_req, res) => {
  res.json({ ok: true });
});

app.post('/api/ai-assistant', requireFirebaseUser, async (req, res) => {
  if (!process.env.GEMINI_API_KEY) {
    res.status(503).json({
      error: 'خدمة المساعد الذكي غير مهيأة حاليًا لأن مفتاح API غير متوفر في إعدادات البيئة.',
    });
    return;
  }

  const { question, classContext, history } = req.body as {
    question?: unknown;
    classContext?: unknown;
    history?: unknown;
  };

  if (typeof question !== 'string' || !question.trim() || question.length > 2000) {
    res.status(400).json({ error: 'يرجى كتابة سؤال واضح (بحد أقصى 2000 حرف).' });
    return;
  }

  const safeContext =
    typeof classContext === 'string' ? classContext.slice(0, 24000) : 'لا توجد سجلات مرسلة.';

  const safeHistory: ChatMessageInput[] = Array.isArray(history)
    ? history
        .slice(-6)
        .filter(
          (item): item is ChatMessageInput =>
            Boolean(item) &&
            (item.role === 'user' || item.role === 'assistant') &&
            typeof item.content === 'string'
        )
        .map((item) => ({
          role: item.role,
          content: item.content.slice(0, 2000),
        }))
    : [];

  const historyText =
    safeHistory.length > 0
      ? `\n\nسجل المحادثة السابقة:\n${safeHistory
          .map((m) => `${m.role === 'user' ? 'المعلم' : 'المساعد'}: ${m.content}`)
          .join('\n')}`
      : '';

  const prompt = `بيانات الفصل الحالية من قاعدة البيانات (مصدر الحقيقة الوحيد للإحصاءات والأسماء):
${safeContext}${historyText}

سؤال المعلم الحالي:
${question.trim()}`;

  try {
    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: prompt,
      system_instruction: SYSTEM_INSTRUCTION,
      store: false,
      generation_config: {
        thinking_level: 'low',
      },
    });

    const answer = interaction.output_text?.trim();
    if (!answer) {
      res.status(502).json({ error: 'لم يُرجع المساعد الذكي إجابة. يرجى المحاولة مرة أخرى.' });
      return;
    }

    res.json({ answer });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    console.error('Gemini assistant error:', message);
    if (message.includes('429') || message.includes('RESOURCE_EXHAUSTED')) {
      res.status(429).json({
        error: 'تم تجاوز حد الاستخدام المؤقت للمساعد الذكي. يرجى المحاولة بعد قليل.',
      });
      return;
    }
    res.status(502).json({
      error: 'حدث خطأ أثناء الاتصال بالمساعد التربوي الذكي. يرجى المحاولة مرة أخرى.',
    });
  }
});

async function start() {
  const port = Number(process.env.PORT) || 3000;
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`Server listening on http://localhost:${port}`);
  });
}

start().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
