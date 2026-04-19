export type Lang = 'ru' | 'en'

export const miniappI18n = {
  en: {
    // Main page
    hello:          'Hello,',
    subtitle:       'Product card generator for marketplaces',
    createCard:     '🪄 Create product card',
    nav: {
      home:    'Home',
      wallet:  'Wallet',
      profile: 'Profile',
    },

    // Generate page
    cost:                'Cost',
    coin:                'coin',
    coins:               'coins',
    photoLabel:          'Product photo *',
    tapToUploadPhoto:    'Tap to upload product photo',
    photoHint:           'Clear photo on white or neutral background works best',
    promptLabel:         'Product description *',
    promptPlaceholder:   'Describe your product: name, material, size, features, target audience...',
    promptRequired:      'Please describe your product',
    photoRequired:       'Please upload a product photo',
    generateBtn:         'Generate card —',
    generating:          '⏳ Sending...',
    errorNoUser:         'Failed to get user data',
    errorNoInitData:     'initData missing',
    errorNoCoins:        'Not enough coins',
    errorServer:         'Something went wrong',
    contactAdmin:        'Contact admin →',
    trialBadge:          '🎁 First generation is free!',

    // Result page
    resultTitle:      'Your card is being prepared',
    pendingTitle:     'Request sent!',
    pendingDesc:      'Our specialist is preparing your product card. You will receive it in the bot shortly.',
    doneTitle:        'Card ready!',
    doneDesc:         'Your product card has been sent to you in the bot.',
    cardContent:      '📋 Card content',
    newGeneration:    'New card',
    goHome:           'Go home',
    notFound:         'Result not found',

    // Wallet page
    wallet:           'Wallet',
    currentBalance:   'Current balance',
    topUp:            'Top up balance',
    payUSD:           '💵 Pay in $',
    payRUB:           '💳 Pay in ₽',
    payStars:         '⭐ Stars',
    cantPay:          '💬 Can\'t pay — write to us',
    payError:         '⚠️ Payment error. Please write to us.',
    payErrorBtn:      '💬 Write to us',
    paySuccess:       '✅ Payment successful! Coins credited.',

    // Profile page
    profileTitle:     'Profile',
    coinsLabel:       'Coins',
    checksLabel:      'Generations',
    historyTab:       '📋 History',
    referralTab:      '👥 Referrals',
    noChecks:         'No generations yet',
    referralTitle:    '🎁 Your referral link',
    referralDesc:     'Invite friends and earn 15% of their purchases in coins',
    copyLink:         '📋 Copy link',
    howItWorks:       'How it works',
    referralStep1:    '✅ Your friend signs up via your link',
    referralStep2:    '✅ On first purchase they get +10% bonus coins',
    referralStep3:    '✅ You get 15% of their purchase in coins',
    referralStep4:    '✅ Max 500 coins/month',

    // Statuses
    statusDone:       'Done',
    statusPending:    'In queue',
    statusManual:     'In progress',
    statusError:      'Error',

    // Language
    language:         '🌐 Language',
  },

  ru: {
    // Main page
    hello:          'Привет,',
    subtitle:       'Генератор карточек товаров для маркетплейсов',
    createCard:     '🪄 Создать карточку товара',
    nav: {
      home:    'Главная',
      wallet:  'Кошелёк',
      profile: 'Профиль',
    },

    // Generate page
    cost:                'Стоимость',
    coin:                'монетка',
    coins:               'монетки',
    photoLabel:          'Фото товара *',
    tapToUploadPhoto:    'Нажмите для загрузки фото товара',
    photoHint:           'Лучше всего подходит чёткое фото на белом или нейтральном фоне',
    promptLabel:         'Описание товара *',
    promptPlaceholder:   'Опишите товар: название, материал, размер, особенности, целевая аудитория...',
    promptRequired:      'Опишите ваш товар',
    photoRequired:       'Загрузите фото товара',
    generateBtn:         'Сгенерировать —',
    generating:          '⏳ Отправляем...',
    errorNoUser:         'Не удалось получить данные пользователя',
    errorNoInitData:     'initData отсутствует',
    errorNoCoins:        'Недостаточно монеток',
    errorServer:         'Что-то пошло не так',
    contactAdmin:        'Написать администратору →',
    trialBadge:          '🎁 Первая генерация бесплатно!',

    // Result page
    resultTitle:      'Ваша карточка готовится',
    pendingTitle:     'Заявка принята!',
    pendingDesc:      'Наш специалист готовит карточку вашего товара. Она придёт в боте совсем скоро.',
    doneTitle:        'Карточка готова!',
    doneDesc:         'Карточка вашего товара отправлена вам в бот.',
    cardContent:      '📋 Текст карточки',
    newGeneration:    'Новая карточка',
    goHome:           'На главную',
    notFound:         'Результат не найден',

    // Wallet page
    wallet:           'Кошелёк',
    currentBalance:   'Текущий баланс',
    topUp:            'Пополнить баланс',
    payUSD:           '💵 Оплата в $',
    payRUB:           '💳 Рублями',
    payStars:         '⭐ Stars',
    cantPay:          '💬 Не могу оплатить — написать нам',
    payError:         '⚠️ Возникла ошибка. Напишите нам для оплаты.',
    payErrorBtn:      '💬 Написать нам',
    paySuccess:       '✅ Оплата прошла! Монетки начислены.',

    // Profile page
    profileTitle:     'Профиль',
    coinsLabel:       'Монеток',
    checksLabel:      'Генераций',
    historyTab:       '📋 История',
    referralTab:      '👥 Рефералы',
    noChecks:         'Нет генераций',
    referralTitle:    '🎁 Ваша реферальная ссылка',
    referralDesc:     'Приглашайте друзей и получайте 15% от их покупок в монетках',
    copyLink:         '📋 Скопировать ссылку',
    howItWorks:       'Как работает',
    referralStep1:    '✅ Ваш друг регистрируется по ссылке',
    referralStep2:    '✅ При первой покупке он получает +10% монеток бонусом',
    referralStep3:    '✅ Вы получаете 15% от суммы его покупки в монетках',
    referralStep4:    '✅ Максимум 500 монеток/месяц',

    // Statuses
    statusDone:       'Готово',
    statusPending:    'В очереди',
    statusManual:     'В работе',
    statusError:      'Ошибка',

    // Language
    language:         '🌐 Язык',
  },
} as const
