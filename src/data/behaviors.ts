import {
  BehaviorKey,
  FollowUpActionType,
  FrequencyLevel,
  PositiveCategoryKey,
  PositiveTrack,
  SeverityLevel,
} from '../types';

export interface BehaviorDefinition {
  key: BehaviorKey;
  label: string;
  shortLabel: string;
  baseSeverity: SeverityLevel;
  severityLabel: string;
  description: string;
  interpretation: string;
  immediateAction: string;
  suggestedPhrase: string;
  preventiveAction: string;
  followUpGuidance: string;
  parentCounselorGuidance: string;
}

export const BEHAVIOR_DEFINITIONS: BehaviorDefinition[] = [
  {
    key: 'side_talk',
    label: 'الحديث الجانبي',
    shortLabel: 'حديث جانبي',
    baseSeverity: 'low',
    severityLabel: 'منخفض الخطورة',
    description: 'التحدث مع زميل أثناء الشرح أو النشاط دون استئذان.',
    interpretation:
      'قد يعكس السلوك حاجة الطالب للتفاعل الاجتماعي، أو شعوره بالملل المؤقت، أو صعوبة متابعة وتيرة الشرح الحالية.',
    immediateAction:
      'الاقتراب الهادئ من الطالب وإعادة توجيه انتباهه بنظرة مطمئنة أو سؤال خفيف دون قطع الدرس.',
    suggestedPhrase: '«أحتاج إلى تركيزك معنا، فمشاركتك مهمة.»',
    preventiveAction:
      'تكليفه بدور محدد داخل النشاط أو تغيير موضع الجلوس بهدوء عند تكرار التشتت.',
    followUpGuidance:
      'إذا تكرر السلوك أكثر من 3 مرات خلال الأسبوع، يُفضّل إجراء حديث فردي قصير لمعرفة ما يشتته.',
    parentCounselorGuidance:
      'لا يتطلب عادة تواصلًا مع ولي الأمر إلا إذا استمر رغم التنويع في الأنشطة وأثّر على تحصيله.',
  },
  {
    key: 'interrupting',
    label: 'مقاطعة المعلم',
    shortLabel: 'مقاطعة المعلم',
    baseSeverity: 'low',
    severityLabel: 'منخفض الخطورة',
    description: 'المبادرة بالكلام قبل استكمال المعلم أو الزميل لفكرته.',
    interpretation:
      'قد يدل على حماس عالٍ للمشاركة ورغبة في إثبات الذات، أو صعوبة مؤقتة في ضبط الاندفاع والانتظار.',
    immediateAction:
      'تذكير الطالب بهدوء بقاعدة انتظار دوره مع الإشادة برغبته في المشاركة.',
    suggestedPhrase:
      '«أقدّر رغبتك في المشاركة، دعنا نستمع للفكرة حتى نهايتها ثم نعطيك الفرصة.»',
    preventiveAction:
      'استخدام إشارة بصرية متفق عليها، وتخصيص ورقة صغيرة لتدوين الأفكار ريثما يأتي دوره.',
    followUpGuidance:
      'المتابعة الفردية مناسبة إذا لاحظت صعوبة متكررة في ضبط الدور خلال الحوارات الصفية.',
    parentCounselorGuidance:
      'يمكن استشارة المرشد التربوي فقط إذا رافقه اندفاع حاد يؤثر على علاقته بزملائه.',
  },
  {
    key: 'missing_tools',
    label: 'عدم إحضار الأدوات',
    shortLabel: 'أدوات ناقصة',
    baseSeverity: 'low',
    severityLabel: 'منخفض الخطورة',
    description: 'الحضور إلى الحصة دون الكتاب أو الدفتر أو الأدوات المطلوبة.',
    interpretation:
      'قد يرجع إلى ضعف تنظيم الحقيبة، أو ظروف منزلية عابرة، أو نسيان بسيط ولا يعني بالضرورة إهمالًا مقصودًا.',
    immediateAction:
      'توفير بديل مؤقت لضمان استمرار مشاركة الطالب في التعلم، ثم مراجعة السبب بهدوء بعد انتهاء الشرح.',
    suggestedPhrase:
      '«لنشارك الآن باستخدام هذه النسخة المؤقتة، وبعد الحصة نتأكد معًا كيف نضمن جاهزية أدواتك غدًا.»',
    preventiveAction:
      'مشاركة قائمة مختصرة للأدوات المطلوبة قبل الحصة وتشجيع الطالب على تجهيز حقيبته مساءً.',
    followUpGuidance:
      'إذا تكرر النسيان لثلاث حصص متتالية، اسأل الطالب بهدوء عن العائق التنظيمي أو المادي.',
    parentCounselorGuidance:
      'التواصل الهادئ مع ولي الأمر عند تكرار المشكلة لدعم الطفل في التنظيم أو التحقق من توفر الأدوات.',
  },
  {
    key: 'non_participation',
    label: 'عدم الاشتراك في الأنشطة',
    shortLabel: 'عدم المشاركة',
    baseSeverity: 'medium',
    severityLabel: 'متوسط الأهمية',
    description: 'الانعزال عن العمل الجماعي أو الامتناع عن تنفيذ المهمة الصفية.',
    interpretation:
      'قد يرتبط بخوف من الخطأ أمام الزملاء، أو عدم وضوح المطلوب، أو شعور بالخجل أو ضعف الثقة.',
    immediateAction:
      'تقديم مهمة صغيرة مناسبة لمستوى الطالب وتشجيعه على المشاركة التدريجية دون إحراج أمام الصف.',
    suggestedPhrase: '«ابدأ بخطوة بسيطة، وأريد أن أرى فكرتك.»',
    preventiveAction:
      'تقسيم المهام إلى خطوات واضحة، ومنح الطالب خيارات للعرض (كتابيًا أو ضمن مجموعة صغيرة).',
    followUpGuidance:
      'ينبغي الجلوس مع الطالب فرديًا لفهم إن كانت الصعوبة معرفية أم نفسية اجتماعية.',
    parentCounselorGuidance:
      'إذا استمر الانسحاب لأسبوعين أو رافقه حزن أو عزلة ظاهرة، يُستحسن التنسيق مع المرشد التربوي.',
  },
  {
    key: 'sleeping',
    label: 'النوم أثناء الحصة',
    shortLabel: 'النوم بالحصة',
    baseSeverity: 'medium',
    severityLabel: 'يحتاج رعاية',
    description: 'وضع الرأس على الطاولة أو الاستغراق في النعاس أثناء الدرس.',
    interpretation:
      'قد يعكس قلة نوم في المنزل، أو إرهاقًا جسديًا أو صحيًا، أو ظرفًا أسريًا يستدعي التفهم لا الافتراض بالإهمال.',
    immediateAction:
      'الاطمئنان على الطالب بصورة هادئة وغير محرجة، والتحقق من حالته الصحية ومدى قدرته على المتابعة.',
    suggestedPhrase: '«هل تشعر بإرهاق اليوم؟ خذ نفسًا عميقًا وإذا احتجت إلى راحة فأخبرني.»',
    preventiveAction:
      'إدماج نشاط حركي قصير داخل الحصة، وتوفير فرصة للشرب أو الحركة البسيطة عند الحاجة.',
    followUpGuidance:
      'المتابعة الفردية ضرورية عند تكرار النوم لفهم السبب الحقيقي دون إطلاق أحكام.',
    parentCounselorGuidance:
      'إذا تكرر الأمر خلال الأسبوع نفسه، يُنصح بالتواصل اللطيف مع ولي الأمر أو المرشد للاطمئنان على صحة الطالب.',
  },
  {
    key: 'playing',
    label: 'اللعب أثناء الشرح',
    shortLabel: 'لعب أثناء الشرح',
    baseSeverity: 'low',
    severityLabel: 'منخفض الخطورة',
    description: 'الانشغال بأشياء أو ألعاب أو أدوات غير مرتبطة بمحتوى الدرس.',
    interpretation:
      'قد ينشأ عن طاقة حركية مرتفعة، أو تشتت انتباه، أو شعور بأن الشرح أبطأ أو أسرع من مستوى الطالب.',
    immediateAction:
      'إعادة توجيه الانتباه بهدوء وطلب حفظ الأداة مؤقتًا، وتكليف الطالب بمهمة عملية مرتبطة بالشرح.',
    suggestedPhrase:
      '«لنضع هذه الأداة جانبًا الآن، وأحتاج مساعدتك في تنفيذ الجزء التالي من النشاط.»',
    preventiveAction:
      'تنويع الأنشطة كل 10 إلى 15 دقيقة ومنح الطالب أدوارًا تطبيقية ملموسة.',
    followUpGuidance:
      'المتابعة الفردية تفيد عند تكرار الانشغال رغم تنوع المهام، لمعرفة أسلوب التعلم الأنسب له.',
    parentCounselorGuidance:
      'يُتواصل مع ولي الأمر إذا أصبح التشتت عائقًا واضحًا ومستمرًا أمام استيعاب الدروس.',
  },
  {
    key: 'laughter_disruption',
    label: 'الضحك أو التشويش غير المرتبط بالنشاط',
    shortLabel: 'ضحك أو تشويش',
    baseSeverity: 'medium',
    severityLabel: 'متوسط الأهمية',
    description: 'إصدار أصوات أو ضحك متكرر يقطع تسلسل الحصة ويشتت الزملاء.',
    interpretation:
      'قد يكون محاولة للفت الانتباه الإيجابي، أو تفريغ توتر، أو استجابة لموقف عابر بين الزملاء.',
    immediateAction:
      'التذكير بهدوء بحدود الوقت المناسب للمرح والتعلم، مع تجنب الدخول في جدال أمام الصف.',
    suggestedPhrase:
      '«أقدّر روحك المرحة، والآن وقت التركيز لنجعل الجميع يستفيد من النشاط.»',
    preventiveAction:
      'تخصيص مساحة قصيرة للمرح الهادف ضمن الدرس، والاتفاق المسبق على إشارة العودة للهدوء.',
    followUpGuidance:
      'متابعة فردية لفهم المحفزات والمواقف التي يزداد فيها التشويش ومساعدة الطالب على إدارتها.',
    parentCounselorGuidance:
      'في حال تكرر التشويش بشدة وتعطيل الحصة رغم التوجيه، يُشرك المرشد التربوي في خطة دعم هادئة.',
  },
  {
    key: 'mockery',
    label: 'السخرية من الآخرين',
    shortLabel: 'سخرية من زميل',
    baseSeverity: 'high',
    severityLabel: 'مرتفع الخطورة',
    description: 'التقليل من شأن زميل أو السخرية من إجابته أو مظهره أو قدراته.',
    interpretation:
      'قد تعكس ضعف الوعي بأثر الكلمات في الآخرين، أو تقليدًا لبيئة أخرى، أو رغبة في الظهور على حساب زميل.',
    immediateAction:
      'إيقاف السلوك فورًا وحماية الطالب المستهدف وجدانيًا، وتوضيح أثر الكلمات بحزم وهدوء دون إهانة الفاعل.',
    suggestedPhrase: '«نختلف في الأفكار دون أن نقلل من قيمة الأشخاص.»',
    preventiveAction:
      'ترسيخ ميثاق الاحترام الصفي، وتدريب الطلاب على لغة الحوار الإيجابي والاعتذار البنّاء.',
    followUpGuidance:
      'يتطلب متابعة فردية فورية مع الطالب ومطمئنة الطالب المتأثر للتحقق من سلامة المناخ الصفي.',
    parentCounselorGuidance:
      'يجب إشراك المرشد التربوي وولي الأمر فورًا عند تكرار السخرية أو إذا تركت أثرًا نفسيًا واضحًا على الزميل.',
  },
  {
    key: 'missing_homework',
    label: 'عدم إحضار الواجبات',
    shortLabel: 'واجب غير منجز',
    baseSeverity: 'medium',
    severityLabel: 'متوسط الأهمية',
    description: 'الحضور دون إنجاز الواجب المنزلي المكلف به.',
    interpretation:
      'قد ينجم عن صعوبة في فهم المطلوب، أو غياب بيئة مناسبة للدراسة، أو ضعف إدارة الوقت لا عن اللامبالاة.',
    immediateAction:
      'التعرف بهدوء على السبب، وتحديد موعد واضح وقريب للاستكمال، ومتابعة التقدم خطوة بخطوة.',
    suggestedPhrase:
      '«ما الجزء الذي وجدت فيه صعوبة في الواجب؟ لنتفق على موعد واضح لإكماله وسأتابعك.»',
    preventiveAction:
      'التأكد من وضوح الواجب ومناسبته زمنيًا قبل نهاية الحصة، وتشجيع الملاحظات الصغيرة حول العوائق.',
    followUpGuidance:
      'مراجعة فردية إذا تكرر عدم الإنجاز مرتين متتاليتين لرصد الفجوات المهارية وتقديم الدعم.',
    parentCounselorGuidance:
      'التواصل مع ولي الأمر بعد التكرار للتعاون في تنظيم وقت الاستذكار وتوفير بيئة مساندة.',
  },
];

export const BEHAVIOR_MAP: Record<BehaviorKey, BehaviorDefinition> = BEHAVIOR_DEFINITIONS.reduce(
  (acc, item) => {
    acc[item.key] = item;
    return acc;
  },
  {} as Record<BehaviorKey, BehaviorDefinition>
);

export interface PositiveCategoryDefinition {
  key: PositiveCategoryKey;
  track: PositiveTrack;
  label: string;
  description: string;
}

export const POSITIVE_CATEGORIES: PositiveCategoryDefinition[] = [
  // التميز العلمي
  {
    key: 'excellent_answers',
    track: 'academic',
    label: 'التفوق في الإجابات',
    description: 'تقديم إجابات دقيقة ومعلّلة تعكس فهمًا عميقًا للدرس.',
  },
  {
    key: 'activity_quality',
    track: 'academic',
    label: 'جودة أداء الأنشطة',
    description: 'إتقان المهام الصفية وتنفيذها بعناية وترتيب.',
  },
  {
    key: 'homework_completion',
    track: 'academic',
    label: 'إنجاز الواجبات',
    description: 'الانتظام في تسليم الواجبات كاملة ومتقنة.',
  },
  {
    key: 'creative_thinking',
    track: 'academic',
    label: 'التفكير الإبداعي',
    description: 'اقتراح حلول أو أفكار جديدة ومبتكرة للمسائل المطروحة.',
  },
  {
    key: 'learning_initiative',
    track: 'academic',
    label: 'المبادرة في التعلم',
    description: 'طرح أسئلة عميقة أو البحث الذاتي وإثراء النقاش الصفي.',
  },
  {
    key: 'peer_academic_help',
    track: 'academic',
    label: 'مساعدة الزملاء علميًا',
    description: 'توضيح مفهوم أو مساعدة زميل على الفهم بصبر واحترام.',
  },
  // التميز الأخلاقي
  {
    key: 'respect_teacher',
    track: 'moral',
    label: 'احترام المعلم',
    description: 'حسن الإصغاء والتخاطب بأدب وتقدير أثناء الحصة.',
  },
  {
    key: 'respect_peers',
    track: 'moral',
    label: 'احترام الزملاء',
    description: 'الاستماع للآخرين وتقدير آرائهم دون سخرية أو مقاطعة.',
  },
  {
    key: 'cooperation',
    track: 'moral',
    label: 'التعاون',
    description: 'المشاركة الإيجابية والعمل بروح الفريق في المهام الجماعية.',
  },
  {
    key: 'commitment',
    track: 'moral',
    label: 'الالتزام',
    description: 'الانضباط بالوقت وقواعد الصف وتعليمات الأنشطة.',
  },
  {
    key: 'responsibility',
    track: 'moral',
    label: 'تحمل المسؤولية',
    description: 'الاعتراف بالخطأ أو المبادرة لتنظيم المهمة وإتمامها.',
  },
  {
    key: 'helping_others',
    track: 'moral',
    label: 'المبادرة إلى مساعدة الآخرين',
    description: 'مساندة الزملاء عند الحاجة بلطف ومبادرة ذاتية.',
  },
  {
    key: 'honesty',
    track: 'moral',
    label: 'الصدق والأمانة',
    description: 'قول الحقيقة والحفاظ على الممتلكات العامة والخاصة.',
  },
];

export const FREQUENCY_LABELS: Record<FrequencyLevel, string> = {
  once: 'مرة واحدة',
  repeated: 'متكرر',
  severe: 'متكرر بشدة',
};

export const SEVERITY_LABELS: Record<SeverityLevel, string> = {
  low: 'منخفض',
  medium: 'متوسط',
  high: 'مرتفع',
};

export const ACTION_TYPE_LABELS: Record<FollowUpActionType, string> = {
  in_class: 'إجراء داخل الحصة',
  individual: 'متابعة فردية',
  parent: 'تواصل مع ولي الأمر',
  counselor: 'إحالة للمرشد التربوي',
  positive_check: 'ملاحظة تعزيز إيجابي',
};

export function computeEffectiveSeverity(
  base: SeverityLevel,
  frequency: FrequencyLevel
): SeverityLevel {
  if (base === 'high') return 'high';
  if (frequency === 'severe') return 'high';
  if (frequency === 'repeated') {
    return base === 'low' ? 'medium' : 'high';
  }
  return base;
}

export function buildGuidanceFlags(
  behavior: BehaviorDefinition,
  frequency: FrequencyLevel
): { needsIndividualFollowUp: boolean; needsParentOrCounselor: boolean } {
  const effective = computeEffectiveSeverity(behavior.baseSeverity, frequency);
  const needsIndividualFollowUp =
    behavior.key === 'mockery' ||
    behavior.key === 'sleeping' ||
    frequency !== 'once' ||
    effective !== 'low';
  const needsParentOrCounselor =
    (behavior.key === 'mockery' && frequency !== 'once') ||
    effective === 'high';
  return { needsIndividualFollowUp, needsParentOrCounselor };
}
