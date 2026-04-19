// =============================================================================
// EssayAI Bot — инициализация Telegraf
// Singleton: один экземпляр на всё приложение
// =============================================================================
import { Telegraf, session } from 'telegraf';
import type { Context } from 'telegraf';

import { registerStartHandler, registerLangCommand } from './handlers/start';
import { registerBalanceHandler } from './handlers/balance';
import { registerBuyHandler }     from './handlers/buy';
import { registerHelpHandler }    from './handlers/help';
import { registerCallbackHandler } from './handlers/callbacks';
import { registerPhotoHandler }   from './handlers/photo';

export interface SessionData {
  awaitingInput?: string;
}

export type BotContext = Context & {
  session: SessionData;
};

let botInstance: Telegraf<BotContext> | null = null;

export function getBot(): Telegraf<BotContext> {
  if (botInstance) return botInstance;

  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token) throw new Error('TELEGRAM_BOT_TOKEN is not set');

  const bot = new Telegraf<BotContext>(token);

  // Сессия (in-memory, для простых состояний)
  bot.use(session());

  // Middleware: логирование
  bot.use(async (ctx, next) => {
    const start = Date.now();
    await next();
    const ms = Date.now() - start;
    if (process.env.NODE_ENV !== 'production') {
      console.log(`[Bot] ${ctx.updateType} — ${ms}ms`);
    }
  });

  // Регистрация handlers
  registerStartHandler(bot);
  registerLangCommand(bot);
  registerBalanceHandler(bot);
  registerBuyHandler(bot);
  registerHelpHandler(bot);
  registerPhotoHandler(bot);
  registerCallbackHandler(bot);

  // Обработка ошибок
  bot.catch((err, ctx) => {
    console.error('[Bot Error]', err, ctx.updateType);
  });

  botInstance = bot;
  return bot;
}
