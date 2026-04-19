// =============================================================================
// Callback query handlers — кнопки inline keyboard
// =============================================================================
import type { Telegraf } from 'telegraf';
import type { BotContext } from '../index';
import { handleBuy } from './buy';
import { getUserById, getAdminDb } from '@/lib/firebase/admin';
import { T } from '../i18n';

export function registerCallbackHandler(bot: Telegraf<BotContext>) {

  bot.on('callback_query', async (ctx) => {
    if (!('data' in ctx.callbackQuery)) return;
    const data = ctx.callbackQuery.data;

    await ctx.answerCbQuery(); // убираем "часики" на кнопке

    // --- balance ---
    if (data === 'balance') {
      const user = await getUserById(String(ctx.from?.id));
      const balance = user?.balance ?? 0;
      await ctx.reply(`💰 Твой баланс: ${balance} монет`);
      return;
    }

    // --- buy ---
    if (data === 'buy') {
      await handleBuy(ctx);
      return;
    }

    // --- help ---
    if (data === 'help') {
      await ctx.reply(
        'Команды: /start /balance /buy /help\n\nПо вопросам: @lingoaimanager'
      );
      return;
    }

    // --- referral ---
    if (data === 'referral') {
      await handleReferral(ctx);
      return;
    }

    // --- choose_lang — показать кнопки выбора ---
    if (data === 'choose_lang') {
      await ctx.reply(T.ru.chooseLanguage, {
        reply_markup: {
          inline_keyboard: [[
            { text: '🇷🇺 Русский', callback_data: 'lang:ru' },
            { text: '🇬🇧 English', callback_data: 'lang:en' },
          ]],
        },
      });
      return;
    }

    // --- lang:ru / lang:en ---
    if (data.startsWith('lang:')) {
      const langCode = data.slice(5) as 'ru' | 'en';
      await handleSetLang(ctx, langCode);
      return;
    }

    // --- pay_stripe_<planId> ---
    if (data.startsWith('pay_stripe_')) {
      const planId = data.replace('pay_stripe_', '');
      await handleStripePayment(ctx, planId);
      return;
    }

    // --- pay_ykassa_<planId> ---
    if (data.startsWith('pay_ykassa_')) {
      const planId = data.replace('pay_ykassa_', '');
      await handleYookassaPayment(ctx, planId);
      return;
    }

    // --- pay_stars_<planId> ---
    if (data.startsWith('pay_stars_')) {
      const planId = data.replace('pay_stars_', '');
      await handleStarsPayment(ctx, planId);
      return;
    }
  });
}

// --- Смена языка ---
async function handleSetLang(ctx: BotContext, lang: 'ru' | 'en') {
  const telegramId = String(ctx.from?.id);
  const db = getAdminDb();
  await db.collection('users').doc(telegramId).update({ languageCode: lang });
  await ctx.reply(T[lang].langSet);
}

// --- Реферальная программа ---
async function handleReferral(ctx: BotContext) {
  const telegramId = String(ctx.from?.id);
  const user       = await getUserById(telegramId);
  if (!user) return ctx.reply('Сначала запусти /start');

  const refCode = user.referralCode as string;
  const botName = process.env.NEXT_PUBLIC_TELEGRAM_BOT_USERNAME!;
  const refLink = `https://t.me/${botName}?start=ref_${refCode}`;

  // Считаем рефералов
  const db   = getAdminDb();
  const snap = await db
    .collection('referrals')
    .where('referrerId', '==', telegramId)
    .get();

  const totalRefs = snap.size;

  await ctx.replyWithMarkdownV2(
    `👥 *Реферальная программа*\n\n`
    + `Приглашай друзей и получай *15% монеток* с каждой их покупки\\!\n\n`
    + `🔗 Твоя ссылка:\n\`${refLink}\`\n\n`
    + `👤 Приглашено: ${totalRefs} чел\\.`,
    {
      reply_markup: {
        inline_keyboard: [[
          { text: '📤 Поделиться', switch_inline_query: `Попробуй TaskCheck — проверяет эссе за секунды! ${refLink}` },
        ]],
      },
    }
  );
}

// --- Создать платёж Stripe ($) ---
async function handleStripePayment(ctx: BotContext, planId: string) {
  const telegramId = String(ctx.from?.id);
  try {
    const response = await fetch(`${process.env.NEXT_PUBLIC_APP_URL}/api/payment`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId: telegramId, planId, method: 'stripe' }),
    });
    const data = await response.json();
    if (!data.url) throw new Error('No payment URL');

    await ctx.replyWithMarkdownV2(
      `💵 *Оплата в долларах*\n\nНажми кнопку ниже для оплаты:`,
      {
        reply_markup: {
          inline_keyboard: [[
            { text: '💵 Оплатить в $', url: data.url },
          ]],
        },
      }
    );
  } catch {
    await ctx.reply('Не удалось создать платёж. Попробуй позже или напиши @lingoaimanager');
  }
}

// --- Создать платёж ЮKassa ---
async function handleYookassaPayment(ctx: BotContext, planId: string) {
  const telegramId = String(ctx.from?.id);

  try {
    // Создаём платёж через наш API
    const response = await fetch(`${process.env.NEXT_PUBLIC_APP_URL}/api/payment`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId: telegramId, planId, method: 'yookassa' }),
    });

    const data = await response.json();
    if (!data.paymentUrl) throw new Error('No payment URL');

    await ctx.replyWithMarkdownV2(
      `💳 *Оплата картой*\n\nНажми кнопку ниже для оплаты:`,
      {
        reply_markup: {
          inline_keyboard: [[
            { text: '💳 Оплатить', url: data.paymentUrl },
          ]],
        },
      }
    );
  } catch {
    await ctx.reply(
      'Не удалось создать платёж. Попробуй позже или напиши @lingoaimanager'
    );
  }
}

// --- Оплата Telegram Stars ---
async function handleStarsPayment(ctx: BotContext, planId: string) {
  const db   = getAdminDb();
  const plan = (await db.collection('plans').doc(planId).get()).data();

  if (!plan) return ctx.reply('Тариф не найден');

  // Отправляем invoice через Telegram Bot API (Stars = currency XTR)
  if (!ctx.chat) return
  await ctx.telegram.sendInvoice(ctx.chat.id, {
    title:          `TaskCheck — ${plan.name}`,
    description:    `${plan.coins} монеток для проверки эссе и speaking`,
    payload:        JSON.stringify({ planId, userId: String(ctx.from?.id) }),
    provider_token: '',   // пустой для Telegram Stars
    currency:       'XTR',
    prices:         [{ label: plan.name as string, amount: plan.starsPrice as number }],
  });
}
