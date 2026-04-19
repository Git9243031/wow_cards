// =============================================================================
// /start — приветствие + кнопка Mini App + реферальная логика
// =============================================================================
import type { Telegraf } from 'telegraf';
import type { BotContext } from '../index';
import { getAdminDb, adjustBalance, getUserById } from '@/lib/firebase/admin';
import { nanoid } from 'nanoid';
import { T, getLang } from '../i18n';

export function registerStartHandler(bot: Telegraf<BotContext>) {

  bot.start(async (ctx) => {
    try {
    const tgUser  = ctx.from;
    if (!tgUser) return;

    const telegramId  = String(tgUser.id);
    const firstName   = tgUser.first_name;
    const username    = tgUser.username;
    const db          = getAdminDb();

    // Реферальный код из deep link: /start REF_CODE
    const payload     = ctx.startPayload; // текст после /start
    const referredBy  = payload && payload.startsWith('ref_') ? payload.slice(4) : null;

    // --- Найти или создать пользователя ---
    const existing = await getUserById(telegramId);

    if (!existing) {
      const referralCode = nanoid(6).toUpperCase();

      await db.collection('users').doc(telegramId).set({
        telegramId,
        username:     username || null,
        firstName,
        lastName:     tgUser.last_name || null,
        balance:      0,
        totalSpent:   0,
        referralCode,
        referredBy:   referredBy || null,
        createdAt:    new Date(),
        trialUsed:    false,
        languageCode: tgUser.language_code || 'ru',
        isPremium:    tgUser.is_premium || false,
      });

      // Начислить пробный Trial (1 монетка)
      await adjustBalance({
        telegramId,
        amount:      1,
        type:        'trial',
        description: 'Бесплатная пробная проверка',
      });

      // Если пришёл по рефералке — начислить бонус рефереру
      if (referredBy) {
        const refSnap = await db
          .collection('users')
          .where('referralCode', '==', referredBy)
          .limit(1)
          .get();

        if (!refSnap.empty) {
          const refUser = refSnap.docs[0];
          const settings = (await db.collection('settings').doc('ai_config').get()).data();
          const percent  = settings?.referralPartnerPercent || 15;
          // Бонус: пропорционально первой покупке (пока 0, начислим при покупке)
          // Запишем факт реферала для дальнейшего расчёта
          await db.collection('referrals').add({
            referrerId:  refUser.id,
            newUserId:   telegramId,
            joinedAt:    new Date(),
            bonusPaid:   false,
            percent,
          });
        }
      }
    } else {
      // Обновить имя/юзернейм при повторном /start
      await db.collection('users').doc(telegramId).update({
        firstName,
        username: username || null,
      });
    }

    const user      = await getUserById(telegramId);
    const balance   = user?.balance ?? 0;
    const appUrl    = process.env.NEXT_PUBLIC_APP_URL || 'https://your-app.vercel.app';
    const isNew     = !existing;

    const lang = getLang(user?.languageCode ?? tgUser.language_code);
    const t    = T[lang];

    const safeName = firstName.replace(/([_*[\]()~`>#+\-=|{}.!])/g, '\\$1');
    const greeting = isNew ? t.welcomeNew(safeName) : t.welcomeBack(safeName, balance);

    await ctx.replyWithMarkdownV2(
      greeting,
      {
        reply_markup: {
          inline_keyboard: [
            [
              { text: t.btnOpenApp, web_app: { url: appUrl } },
            ],
            [
              { text: t.btnBalance,   callback_data: 'balance' },
              { text: t.btnBuy,       callback_data: 'buy' },
            ],
            [
              { text: t.btnHelp,      callback_data: 'help' },
              { text: t.btnReferrals, callback_data: 'referral' },
            ],
            [
              { text: t.btnLang,      callback_data: 'choose_lang' },
            ],
          ],
        },
      }
    );

    // Новый пользователь — сразу предложить выбор языка если не определён
    if (isNew && !tgUser.language_code?.startsWith('ru') && !tgUser.language_code?.startsWith('en')) {
      await ctx.reply(T.ru.chooseLanguage, {
        reply_markup: {
          inline_keyboard: [[
            { text: '🇷🇺 Русский', callback_data: 'lang:ru' },
            { text: '🇬🇧 English', callback_data: 'lang:en' },
          ]],
        },
      });
    }
    } catch (err: unknown) {
      console.error('[Start Handler Error]', err instanceof Error ? err.message : err);
      await ctx.reply('Ошибка: ' + (err instanceof Error ? err.message : String(err)));
    }
  });
}

export function registerLangCommand(bot: Telegraf<BotContext>) {
  bot.command('lang', async (ctx) => {
    await ctx.reply(T.ru.chooseLanguage, {
      reply_markup: {
        inline_keyboard: [[
          { text: '🇷🇺 Русский', callback_data: 'lang:ru' },
          { text: '🇬🇧 English', callback_data: 'lang:en' },
        ]],
      },
    });
  });
}
