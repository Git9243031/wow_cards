// =============================================================================
// /help — справка по командам
// =============================================================================
import type { Telegraf } from 'telegraf';
import type { BotContext } from '../index';

export function registerHelpHandler(bot: Telegraf<BotContext>) {

  bot.command('help', async (ctx) => {
    const text = `
📚 *TaskCheck — Справка*

*Команды:*
/start — запустить бота
/balance — посмотреть баланс монеток
/buy — купить монетки
/help — эта справка

*Как пользоваться:*
1\\. Нажми "🚀 Открыть TaskCheck"
2\\. Выбери формат \\(IELTS / TOEFL / ЕГЭ / ОГЭ\\)
3\\. Выбери тип \\(Writing или Speaking\\)
4\\. Загрузи текст, фото или запиши аудио
5\\. Получи подробный разбор с баллами\\!

*Стоимость:*
• Writing \\(текст\\): 1 монетка
• Writing \\(фото\\): 1\\.5 монетки
• Speaking: 2 монетки

По вопросам: @lingoaimanager
`.trim();

    await ctx.replyWithMarkdownV2(text, {
      reply_markup: {
        inline_keyboard: [[
          {
            text: '🚀 Открыть приложение',
            web_app: { url: process.env.NEXT_PUBLIC_APP_URL! },
          },
        ]],
      },
    });
  });
}
