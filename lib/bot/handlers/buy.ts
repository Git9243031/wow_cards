// =============================================================================
// /buy — список тарифных планов с кнопками оплаты
// =============================================================================
import type { Telegraf } from "telegraf";
import type { BotContext } from "../index";
import { getAdminDb } from "@/lib/firebase/admin";
import type { Plan } from "@/lib/types";

export function registerBuyHandler(bot: Telegraf<BotContext>) {
  bot.command("buy", async (ctx) => {
    await handleBuy(ctx);
  });
}

export async function handleBuy(ctx: BotContext) {
  try {
    const db = getAdminDb();
    const snap = await db.collection("plans").where("active", "==", true).get();

    if (snap.empty) {
      return ctx.reply("Тарифы временно недоступны. Попробуй позже.");
    }

    const plans = snap.docs
      .map((d) => ({ id: d.id, ...d.data() }) as Plan)
      .sort((a, b) => a.priceUSD - b.priceUSD);

    // Формируем текст с тарифами
    let text = "🛒 *Выбери пакет монеток:*\n\n";
    for (const p of plans) {
      if (p.id === "trial") continue;
      const popular = p.isPopular ? " ⭐" : "";
      text += `*${p.name}${popular}* — ${p.coins} монет\n`;
      text += `💵 $${p.priceUSD} \\| 💳 ${p.priceRUB}₽ \\| ⭐ ${p.starsPrice} Stars\n\n`;
    }

    // Кнопки: каждый тариф — 3 кнопки ($, ₽, Stars)
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const keyboard: any[][] = plans
      .filter((p) => p.id !== "trial")
      .map((p) => [
        // Скрываем временно (пока не подключим платежи)
        // { text: `💵 $${p.priceUSD}`, callback_data: `pay_stripe_${p.id}` },
        // { text: `💳 ${p.priceRUB}₽`, callback_data: `pay_ykassa_${p.id}` },
        { text: `⭐ ${p.starsPrice}★`, callback_data: `pay_stars_${p.id}` },
      ]);

    // Кнопка "Не могу оплатить"
    keyboard.push([
      {
        text: "❓ Не могу оплатить — написать админу",
        url: `https://t.me/lingoaimanager?text=${encodeURIComponent("ХЕЛОУ! Хочу приобрести монеты, но не могу оплатить онлайн.")}`,
      },
    ]);

    await ctx.replyWithMarkdownV2(text, {
      reply_markup: { inline_keyboard: keyboard },
    });
  } catch (err: unknown) {
    console.error(
      "[Buy Handler Error]",
      err instanceof Error ? err.message : err,
    );
    await ctx.reply(
      "Ошибка: " + (err instanceof Error ? err.message : String(err)),
    );
  }
}
