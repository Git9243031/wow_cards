// =============================================================================
// Bot i18n — RU / EN strings
// =============================================================================

export type Lang = 'ru' | 'en'

export function getLang(languageCode?: string | null): Lang {
  if (!languageCode) return 'en'
  return languageCode.startsWith('ru') ? 'ru' : 'en'
}

/** Экранирует спецсимволы MarkdownV2 в динамических значениях */
export function esc(value: string | number): string {
  return String(value).replace(/([_*[\]()~`>#+\-=|{}.!])/g, '\\$1')
}

export const T = {
  ru: {
    chooseLanguage:     '🌐 Выберите язык интерфейса:',
    langSet:            '🇷🇺 Язык изменён на русский',

    welcomeNew: (name: string) =>
      `👋 Привет, ${name}\\! *Бот для генериции карточек товаров для маркетплейсов*\\.\n\n`
      + `Я помогу тебе подготовиться к *IELTS, TOEFL, ЕГЭ и ОГЭ* — проверю твои эссе и speaking\\-ответы за секунды\\.\n\n`
      + `🎁 Тебе начислена *1 бесплатная монетка* — попробуй прямо сейчас\\!`,
    welcomeBack: (name: string, balance: number) =>
      `👋 С возвращением, ${name}\\!\n\n💰 Твой баланс: *${esc(balance)} монет*`,

    btnOpenApp:   '🚀 Открыть TaskCheck',
    btnBalance:   '💰 Баланс',
    btnBuy:       '🛒 Купить',
    btnHelp:      '❓ Помощь',
    btnReferrals: '👥 Рефералы',
    btnLang:      '🌐 Язык',

    checkDone: (score: number, maxScore: number) =>
      `✅ Твоя работа проверена\\!\n\n`
      + `📊 Результат: *${esc(score)}/${esc(maxScore)}* баллов\n\n`
      + `Открой приложение и перейди в *Профиль → История*, чтобы увидеть подробный разбор\\.`,
    btnViewHistory: '📋 Профиль → История',

    manualReview:
      '⏳ Работа отправлена на ручную проверку\\. Мы уведомим тебя, когда будет готово\\.',
    insufficientBalance: (cost: number) =>
      `❌ Недостаточно монеток\\. Стоимость проверки: *${esc(cost)} монетки*`,
    btnBuyCoins:     '🛒 Купить монетки',
    btnCantPay:      '❓ Не могу оплатить',
    errorProcessing: '❌ Не удалось обработать файл\\. Попробуй ещё раз\\.',
    processingPhoto: '📷 Получил фото, обрабатываю\\.\\.\\.',
    processingDoc:   '📄 Получил документ, обрабатываю\\.\\.\\.',
    extracting:      '🤖 Извлекаю текст и проверяю работу\\.\\.\\.',
    chooseCategory:  '📚 Выбери категорию экзамена:',
    unsupportedFile: '📄 Поддерживаются только PDF, DOC, DOCX и TXT файлы\\.',
  },

  en: {
    chooseLanguage:     '🌐 Choose interface language:',
    langSet:            '🇬🇧 Language changed to English',

    welcomeNew: (name: string) =>
      `👋 Hello, ${name}\\! Welcome to *TaskCheck*\\!\n\n`
      + `I'll help you prepare for *IELTS, TOEFL* and other exams — I check your essays and speaking responses in seconds\\.\n\n`
      + `🎁 You've been credited *1 free coin* — try it right now\\!`,
    welcomeBack: (name: string, balance: number) =>
      `👋 Welcome back, ${name}\\!\n\n💰 Your balance: *${esc(balance)} coins*`,

    btnOpenApp:   '🚀 Open TaskCheck',
    btnBalance:   '💰 Balance',
    btnBuy:       '🛒 Buy',
    btnHelp:      '❓ Help',
    btnReferrals: '👥 Referrals',
    btnLang:      '🌐 Language',

    checkDone: (score: number, maxScore: number) =>
      `✅ Your essay has been checked\\!\n\n`
      + `📊 Result: *${esc(score)}/${esc(maxScore)}* points\n\n`
      + `Open the app and go to *Profile → History* to see the detailed breakdown\\.`,
    btnViewHistory: '📋 Profile → History',

    manualReview:
      '⏳ Your work has been sent for manual review\\. We will notify you when it\'s ready\\.',
    insufficientBalance: (cost: number) =>
      `❌ Not enough coins\\. Check cost: *${esc(cost)} coins*`,
    btnBuyCoins:     '🛒 Buy coins',
    btnCantPay:      '❓ Can\'t pay online',
    errorProcessing: '❌ Failed to process the file\\. Please try again\\.',
    processingPhoto: '📷 Got the photo, processing\\.\\.\\.',
    processingDoc:   '📄 Got the document, processing\\.\\.\\.',
    extracting:      '🤖 Extracting text and checking your work\\.\\.\\.',
    chooseCategory:  '📚 Choose exam category:',
    unsupportedFile: '📄 Only PDF, DOC, DOCX and TXT files are supported\\.',
  },
} as const
