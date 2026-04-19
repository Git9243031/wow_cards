// =============================================================================
// /balance — показать текущий баланс монеток
// =============================================================================
import type { Telegraf } from 'telegraf';
import type { BotContext } from '../index';
import { getUserById } from '@/lib/firebase/admin';
import { getAdminDb } from '@/lib/firebase/admin';
import { esc } from '@/lib/bot/i18n';

export function registerBalanceHandler(bot: Telegraf<BotContext>) {

  bot.command('balance', async (ctx) => {
    await handleBalance(ctx);
  });

  bot.hears(/баланс/i, async (ctx) => {
    await handleBalance(ctx);
  });
}

async function handleBalance(ctx: BotContext) {
  const telegramId = String(ctx.from?.id);
  if (!telegramId) return;

  const user = await getUserById(telegramId);
  if (!user) {
    return ctx.reply('Сначала запусти бота командой /start');
  }

  const balance = user.balance ?? 0;

  // Последние 5 транзакций
  const db   = getAdminDb();
  const snap = await db
    .collection('transactions')
    .where('userId', '==', telegramId)
    .orderBy('createdAt', 'desc')
    .limit(5)
    .get();

  let history = '';
  if (!snap.empty) {
    history = '\n\n📋 *Последние операции:*\n';
    snap.docs.forEach((doc) => {
      const tx     = doc.data();
      const sign   = tx.amount > 0 ? '\\+' : '';
      const emoji  = tx.amount > 0 ? '💚' : '🔴';
      history += `${emoji} ${sign}${esc(tx.amount)} — ${esc(tx.description)}\n`;
    });
  }

  const costText = '💡 *Стоимость проверок:*\n'
    + '• Writing \\(текст\\): 1 монетка\n'
    + '• Writing \\(фото/OCR\\): 1\\.5 монетки\n'
    + '• Speaking: 2 монетки';

  await ctx.replyWithMarkdownV2(
    `💰 *Баланс: ${esc(balance)} монет*${history}\n\n${costText}`,
    {
      reply_markup: {
        inline_keyboard: [[
          { text: '🛒 Купить монеты', callback_data: 'buy' },
          { text: '🚀 Открыть приложение', web_app: { url: process.env.NEXT_PUBLIC_APP_URL! } },
        ]],
      },
    }
  );
}
