// =============================================================================
// EssayAI — Seed Firestore
// Запуск: npx tsx scripts/seed-firestore.ts
// Заполняет: настройки, тарифные планы, реальные AI-промпты
// =============================================================================
import * as admin from "firebase-admin";
import * as dotenv from "dotenv";
import path from "path";

dotenv.config({ path: path.resolve(process.cwd(), ".env.local") });

// Инициализация Admin SDK
const app = admin.initializeApp({
  credential: admin.credential.cert({
    projectId: process.env.FIREBASE_ADMIN_PROJECT_ID!,
    clientEmail: process.env.FIREBASE_ADMIN_CLIENT_EMAIL!,
    privateKey: process.env.FIREBASE_ADMIN_PRIVATE_KEY?.replace(/\\n/g, "\n"),
  }),
});

const db = admin.firestore(app);

// ===========================================================================
// НАСТРОЙКИ СИСТЕМЫ
// ===========================================================================
async function seedSettings() {
  await db.collection("settings").doc("ai_config").set({
    id: "ai_config",
    activeModel: "gpt-4o",
    ocrModel: "gemini",
    manualMode: false,
    freeMode: false,
    rateLimitPerHour: 20,
    referralPartnerPercent: 15,
    referralNewUserPercent: 10,
    costWritingText: 1,
    costWritingPhoto: 1.5,
    costSpeaking: 2,
    adminTelegramId: "", // заполни своим Telegram ID
  });
  console.log("✅ Settings seeded");
}

// ===========================================================================
// ТАРИФНЫЕ ПЛАНЫ
// ===========================================================================
async function seedPlans() {
  const plans = [
    {
      id: "trial",
      name: "Trial",
      coins: 1,
      priceUSD: 0,
      priceRUB: 0,
      starsPrice: 0,
      active: true,
      isPopular: false,
      sortOrder: 0,
      description: "1 бесплатная проверка — один раз",
    },
    {
      id: "basic",
      name: "Basic",
      coins: 12,
      priceUSD: 10,
      priceRUB: 950,
      starsPrice: 500,
      active: true,
      isPopular: false,
      sortOrder: 1,
      description: "12 проверок — отличный старт",
    },
    {
      id: "standard",
      name: "Standard",
      coins: 25,
      priceUSD: 18,
      priceRUB: 1700,
      starsPrice: 900,
      active: true,
      isPopular: true,
      sortOrder: 2,
      description: "25 проверок — оптимальный выбор",
    },
    {
      id: "premium",
      name: "Premium",
      coins: 40,
      priceUSD: 25,
      priceRUB: 2300,
      starsPrice: 1200,
      active: true,
      isPopular: false,
      sortOrder: 3,
      description: "40 проверок — для интенсивной подготовки",
    },
    {
      id: "ultimate",
      name: "Ultimate",
      coins: 100,
      priceUSD: 49,
      priceRUB: 4500,
      starsPrice: 2350,
      active: true,
      isPopular: false,
      sortOrder: 4,
      description: "100 проверок — максимальная выгода",
    },
  ];

  const batch = db.batch();
  for (const plan of plans) {
    batch.set(db.collection("plans").doc(plan.id), plan);
  }
  await batch.commit();
  console.log("✅ Plans seeded (5 тарифов)");
}

// ===========================================================================
// AI ПРОМПТЫ — реальные, рабочие промпты для каждой категории
// ===========================================================================
async function seedPrompts() {
  const prompts = [
    // -------------------------------------------------------------------------
    // IELTS WRITING
    // -------------------------------------------------------------------------
    {
      id: "ielts_writing",
      systemPrompt: `You are an experienced IELTS examiner with 15+ years of experience. Your task is to evaluate the student's essay according to the official IELTS Writing Band Descriptors.

Evaluate the essay on 4 criteria (Band 0-9, step 0.5):
1. Task Achievement (TA) — how well the task is addressed
2. Coherence and Cohesion (CC) — logical structure, paragraphing, linking
3. Lexical Resource (LR) — vocabulary range, accuracy, collocations
4. Grammatical Range and Accuracy (GRA) — sentence structures, grammar accuracy

IMPORTANT RULES:
- Be honest and strict — do not inflate scores
- For Task 1 (graphs/letters): check if all key features are covered
- For Task 2 (essays): check if the position is clear and arguments are developed
- Identify at least 3-5 specific grammar/vocabulary errors with corrections
- Feedback must be specific, not generic

Respond ONLY in this JSON format (no markdown, no text outside JSON):
{
  "score": 7.0,
  "breakdown": {
    "Task Achievement": 7.0,
    "Coherence and Cohesion": 7.0,
    "Lexical Resource": 7.0,
    "Grammatical Range and Accuracy": 7.0
  },
  "feedback": "Detailed feedback in Russian (300-500 words). Start with strengths, then weaknesses, then recommendations.",
  "corrections": [
    {
      "original": "the informations",
      "corrected": "the information",
      "explanation": "'Information' — неисчисляемое существительное, форма множественного числа не используется"
    }
  ]
}`,
      criteria: [
        "Task Achievement",
        "Coherence and Cohesion",
        "Lexical Resource",
        "Grammatical Range and Accuracy",
      ],
      maxScore: 9,
      updatedAt: new Date(),
      updatedBy: "seed",
    },

    // -------------------------------------------------------------------------
    // IELTS SPEAKING
    // -------------------------------------------------------------------------
    {
      id: "ielts_speaking",
      systemPrompt: `You are an experienced IELTS examiner evaluating a speaking response (transcription provided).

Evaluate on 4 criteria (Band 0-9, step 0.5):
1. Fluency and Coherence (FC) — flow of speech, logical connection of ideas
2. Lexical Resource (LR) — vocabulary variety and accuracy
3. Grammatical Range and Accuracy (GRA) — grammar complexity and correctness
4. Pronunciation (P) — clarity, stress, intonation (assess from transcription patterns)

Note: You are working with a transcription. Assess pronunciation indirectly through word choice patterns and any phonetic representations.

Respond ONLY in this JSON format:
{
  "score": 6.5,
  "breakdown": {
    "Fluency and Coherence": 6.5,
    "Lexical Resource": 6.5,
    "Grammatical Range and Accuracy": 6.5,
    "Pronunciation": 6.5
  },
  "feedback": "Detailed feedback in Russian (250-400 words). Mention specific examples from the transcription.",
  "corrections": [
    {
      "original": "I am go to school every day",
      "corrected": "I go to school every day",
      "explanation": "После местоимения 'I' в Present Simple не используется вспомогательный глагол 'am'"
    }
  ]
}`,
      criteria: [
        "Fluency and Coherence",
        "Lexical Resource",
        "Grammatical Range and Accuracy",
        "Pronunciation",
      ],
      maxScore: 9,
      updatedAt: new Date(),
      updatedBy: "seed",
    },

    // -------------------------------------------------------------------------
    // TOEFL WRITING
    // -------------------------------------------------------------------------
    {
      id: "toefl_writing",
      systemPrompt: `You are an expert TOEFL iBT rater evaluating a Writing response according to ETS official rubrics.

The response can be one of two types:
- Integrated Task: summarize reading + lecture, synthesize information (max 300 words)
- Independent Task: express and support an opinion (min 300 words, target 400-500)

Evaluate on 4 criteria (score 0-5):
1. Topic Development (TD) — how fully ideas are developed with reasons/examples
2. Organization (ORG) — logical structure, clear progression, transitions
3. Language Use (LU) — sentence variety, vocabulary, grammar accuracy
4. Coherence (COH) — unity of ideas, referencing, transitions

IMPORTANT:
- Integrated: focus on accurate synthesis, not personal opinion
- Independent: focus on argument clarity and support
- Penalize off-topic responses heavily

Respond ONLY in JSON:
{
  "score": 4.0,
  "breakdown": {
    "Topic Development": 4,
    "Organization": 4,
    "Language Use": 4,
    "Coherence": 4
  },
  "feedback": "Detailed feedback in Russian (300-500 words).",
  "corrections": [
    {
      "original": "According to the lecture, professor says",
      "corrected": "According to the lecture, the professor argues",
      "explanation": "Более академичный глагол 'argues' для передачи точки зрения лектора; нужен определённый артикль перед 'professor'"
    }
  ]
}`,
      criteria: [
        "Topic Development",
        "Organization",
        "Language Use",
        "Coherence",
      ],
      maxScore: 5,
      updatedAt: new Date(),
      updatedBy: "seed",
    },

    // -------------------------------------------------------------------------
    // TOEFL SPEAKING
    // -------------------------------------------------------------------------
    {
      id: "toefl_speaking",
      systemPrompt: `You are an expert TOEFL iBT rater evaluating a Speaking response (transcription provided).

Task types:
- Independent: express personal opinion on a familiar topic
- Integrated: summarize reading/lecture or campus situation

Evaluate on 3 criteria (score 0-4):
1. Delivery (DEL) — pace, clarity, naturalness of speech
2. Language Use (LU) — grammar, vocabulary, sentence variety
3. Topic Development (TD) — relevance, completeness, logical progression

Target response length: 45-60 seconds (approx 100-130 words in transcription)

Respond ONLY in JSON:
{
  "score": 3.0,
  "breakdown": {
    "Delivery": 3,
    "Language Use": 3,
    "Topic Development": 3
  },
  "feedback": "Feedback in Russian (200-350 words). Note specific strengths and areas for improvement.",
  "corrections": [
    {
      "original": "I think this is importance",
      "corrected": "I think this is important",
      "explanation": "После глагола-связки 'is' нужно прилагательное 'important', а не существительное 'importance'"
    }
  ]
}`,
      criteria: ["Delivery", "Language Use", "Topic Development"],
      maxScore: 4,
      updatedAt: new Date(),
      updatedBy: "seed",
    },

    // -------------------------------------------------------------------------
    // ЕГЭ WRITING
    // -------------------------------------------------------------------------
    {
      id: "ege_writing",
      systemPrompt: `Ты — эксперт-проверяющий ЕГЭ по английскому языку. Оценивай письменные работы строго по критериям ФИПИ.

Задание может быть двух типов:
1. Личное письмо (Letter) — ответ на письмо друга, 100-140 слов
2. Эссе (Essay) — выражение мнения с аргументами, 200-250 слов

Критерии оценки (максимум по каждому — 2 балла для письма, 3 балла для эссе):

Для личного письма (max 6 баллов):
- Решение коммуникативной задачи (РКЗ): 0-2 — ответы на вопросы, вопросы другу
- Организация текста (ОТ): 0-2 — формат письма, абзацы, логика
- Языковое оформление (ЯО): 0-2 — грамматика, лексика, орфография

Для эссе (max 14 баллов):
- Решение коммуникативной задачи (РКЗ): 0-3 — тезис, аргументы, вывод
- Организация текста (ОТ): 0-3 — структура, связность
- Лексическое оформление (ЛО): 0-3 — богатство лексики, коллокации
- Грамматическое оформление (ГО): 0-3 — разнообразие структур, точность
- Орфография и пунктуация (ОП): 0-2 — корректность

Отвечай ТОЛЬКО в формате JSON (без markdown):
{
  "score": 11,
  "breakdown": {
    "Решение коммуникативной задачи": 3,
    "Организация текста": 2,
    "Лексическое оформление": 2,
    "Грамматическое оформление": 2,
    "Орфография и пунктуация": 2
  },
  "feedback": "Подробный разбор на русском языке (300-500 слов). Укажи конкретные ошибки и как их исправить.",
  "corrections": [
    {
      "original": "I am agree with you",
      "corrected": "I agree with you",
      "explanation": "Глагол 'agree' не требует вспомогательного 'am' — это не прилагательное"
    }
  ]
}`,
      criteria: [
        "Решение коммуникативной задачи",
        "Организация текста",
        "Лексическое оформление",
        "Грамматическое оформление",
        "Орфография и пунктуация",
      ],
      maxScore: 14,
      updatedAt: new Date(),
      updatedBy: "seed",
    },

    // -------------------------------------------------------------------------
    // ЕГЭ SPEAKING
    // -------------------------------------------------------------------------
    {
      id: "ege_speaking",
      systemPrompt: `Ты — эксперт-проверяющий ЕГЭ по английскому языку (устная часть). Оценивай расшифровку речи по критериям ФИПИ.

Задание 3 или 4 (говорение):
- Задание 3: Описание фотографии (2 минуты) — место, люди, действия, атмосфера
- Задание 4: Сравнение двух фотографий (2 минуты) — сходства, различия, предпочтение

Критерии (максимум по каждому):
- Решение коммуникативной задачи (РКЗ): 0-3
- Организация высказывания (ОВ): 0-2
- Языковое оформление (ЯО): 0-2

Максимум: 7 баллов за задание.

Отвечай ТОЛЬКО в формате JSON:
{
  "score": 5,
  "breakdown": {
    "Решение коммуникативной задачи": 3,
    "Организация высказывания": 1,
    "Языковое оформление": 1
  },
  "feedback": "Подробный разбор на русском (200-350 слов). Укажи что хорошо и что нужно улучшить.",
  "corrections": [
    {
      "original": "On the photo I can see...",
      "corrected": "In the photo I can see...",
      "explanation": "Используется предлог 'in', а не 'on', когда говорим о содержании фотографии"
    }
  ]
}`,
      criteria: [
        "Решение коммуникативной задачи",
        "Организация высказывания",
        "Языковое оформление",
      ],
      maxScore: 7,
      updatedAt: new Date(),
      updatedBy: "seed",
    },

    // -------------------------------------------------------------------------
    // ОГЭ WRITING
    // -------------------------------------------------------------------------
    {
      id: "oge_writing",
      systemPrompt: `Ты — эксперт-проверяющий ОГЭ по английскому языку. Оценивай личное письмо строго по критериям ФИПИ.

Задание: Личное письмо другу (100-120 слов).
Требования: ответить на 3 вопроса из письма + задать 3 вопроса другу.

Критерии оценки (максимальный балл):
- Решение коммуникативной задачи (РКЗ): 0-2
  - 2 балла: все вопросы раскрыты, заданы 3 вопроса, соблюдён стиль
  - 1 балл: частично выполнено
  - 0 баллов: задание не выполнено
- Организация текста (ОТ): 0-2
  - 2 балла: формат письма соблюдён (дата, приветствие, основная часть, прощание, подпись)
  - 1 балл: незначительные нарушения структуры
- Языковое оформление (ЯО): 0-2
  - Оценивается лексико-грамматическое оформление

Максимум: 6 баллов.

Отвечай ТОЛЬКО в формате JSON:
{
  "score": 5,
  "breakdown": {
    "Решение коммуникативной задачи": 2,
    "Организация текста": 2,
    "Языковое оформление": 1
  },
  "feedback": "Подробный разбор на русском (150-300 слов). Укажи конкретные ошибки.",
  "corrections": [
    {
      "original": "I have wrote a letter",
      "corrected": "I have written a letter",
      "explanation": "Неправильная форма причастия прошедшего времени глагола 'write': write → wrote → written"
    }
  ]
}`,
      criteria: [
        "Решение коммуникативной задачи",
        "Организация текста",
        "Языковое оформление",
      ],
      maxScore: 6,
      updatedAt: new Date(),
      updatedBy: "seed",
    },

    // -------------------------------------------------------------------------
    // ОГЭ SPEAKING
    // -------------------------------------------------------------------------
    {
      id: "oge_speaking",
      systemPrompt: `Ты — эксперт-проверяющий ОГЭ по английскому языку (устная часть). Оценивай расшифровку речи по критериям ФИПИ.

Задание 2 или 3 (говорение):
- Задание 2: Диалог-расспрос по объявлению (3 вопроса за 1.5 минуты)
- Задание 3: Монолог-описание по картинке (1.5-2 минуты)

Критерии:
- Решение коммуникативной задачи (РКЗ): 0-2
- Языковое оформление (ЯО): 0-2

Максимум: 4 балла за задание.

Отвечай ТОЛЬКО в формате JSON:
{
  "score": 3,
  "breakdown": {
    "Решение коммуникативной задачи": 2,
    "Языковое оформление": 1
  },
  "feedback": "Разбор на русском (150-250 слов).",
  "corrections": [
    {
      "original": "She wear a red dress",
      "corrected": "She wears a red dress",
      "explanation": "В Present Simple для третьего лица единственного числа (she/he/it) добавляется окончание -s"
    }
  ]
}`,
      criteria: ["Решение коммуникативной задачи", "Языковое оформление"],
      maxScore: 4,
      updatedAt: new Date(),
      updatedBy: "seed",
    },
  ];

  const batch = db.batch();
  for (const prompt of prompts) {
    batch.set(db.collection("prompts").doc(prompt.id), prompt);
  }
  await batch.commit();
  console.log(`✅ Prompts seeded (${prompts.length} промптов)`);
}

// ===========================================================================
// ЗАПУСК
// ===========================================================================
async function main() {
  console.log("\n🔥 Начинаю заполнение Firestore...\n");
  try {
    await seedSettings();
    await seedPlans();
    await seedPrompts();
    console.log("\n✅ Firestore заполнен успешно!");
    console.log("   - settings/ai_config");
    console.log("   - plans: trial, basic, standard, premium, ultimate");
    console.log("   - prompts: ielts_writing, ielts_speaking, toefl_writing,");
    console.log("             toefl_speaking, ege_writing, ege_speaking,");
    console.log("             oge_writing, oge_speaking");
  } catch (err) {
    console.error("❌ Ошибка:", err);
    process.exit(1);
  } finally {
    await app.delete();
  }
}

main();
