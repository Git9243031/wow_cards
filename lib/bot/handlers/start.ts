// =============================================================================
// /start — приветствие + кнопка Mini App + реферальная логика
// =============================================================================
import type { Telegraf } from 'telegraf';
import type { BotContext } from '../index';
import { getAdminDb, adjustBalance, getUserById } from '@/lib/firebase/admin';
import { nanoid } from 'nanoid';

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
    const botName   = process.env.NEXT_PUBLIC_TELEGRAM_BOT_USERNAME || 'EssayAI_bot';
    const isNew     = !existing;

    const greeting = isNew
      ? `👋 Привет, ${firstName}! Добро пожаловать в *EssayAI*!\n\n`
        + `Я помогу тебе подготовиться к *IELTS, TOEFL, ЕГЭ и ОГЭ* — проверю твои эссе и speaking-ответы за секунды.\n\n`
        + `🎁 Тебе начислена *1 бесплатная монетка* — попробуй прямо сейчас!`
      : `👋 С возвращением, ${firstName}!\n\n💰 Твой баланс: *${balance} монет*`;

    await ctx.replyWithMarkdownV2(
      escapeMarkdown(greeting),
      {
        reply_markup: {
          inline_keyboard: [
            [
              {
                text: '🚀 Открыть EssayAI',
                web_app: { url: appUrl },
              },
            ],
            [
              { text: '💰 Баланс',     callback_data: 'balance' },
              { text: '🛒 Купить',     callback_data: 'buy' },
            ],
            [
              { text: '❓ Помощь',     callback_data: 'help' },
              { text: '👥 Рефералы',   callback_data: 'referral' },
            ],
          ],
        },
      }
    );
    } catch (err: unknown) {
      console.error('[Start Handler Error]', err instanceof Error ? err.message : err);
      await ctx.reply('Ошибка: ' + (err instanceof Error ? err.message : String(err)));
    }
  });
}

function escapeMarkdown(text: string): string {
  // Escaping для MarkdownV2 (кроме уже экранированных * и _)
  return text.replace(/([[\]()~`>#+\-=|{}.!])/g, '\\$1');
}
