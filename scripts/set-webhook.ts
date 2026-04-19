// =============================================================================
// Установить Telegram Webhook
// Запуск: npx tsx scripts/set-webhook.ts
// =============================================================================
import * as dotenv from 'dotenv';
import path from 'path';
import axios from 'axios';

dotenv.config({ path: path.resolve(process.cwd(), '.env.local') });

const BOT_TOKEN  = process.env.TELEGRAM_BOT_TOKEN!;
const APP_URL    = process.env.NEXT_PUBLIC_APP_URL!;
const WH_SECRET  = process.env.TELEGRAM_WEBHOOK_SECRET!;

if (!BOT_TOKEN || !APP_URL || !WH_SECRET) {
  console.error('❌ Заполни TELEGRAM_BOT_TOKEN, NEXT_PUBLIC_APP_URL и TELEGRAM_WEBHOOK_SECRET в .env.local');
  process.exit(1);
}

const WEBHOOK_URL = `${APP_URL}/api/bot`;
const API_BASE    = `https://api.telegram.org/bot${BOT_TOKEN}`;

async function run() {
  console.log(`\n🤖 Устанавливаю webhook...\n   URL: ${WEBHOOK_URL}\n`);

  // 1. Удалить старый webhook
  await axios.post(`${API_BASE}/deleteWebhook`, { drop_pending_updates: true });
  console.log('✅ Старый webhook удалён');

  // 2. Установить новый webhook
  const res = await axios.post(`${API_BASE}/setWebhook`, {
    url:          WEBHOOK_URL,
    secret_token: WH_SECRET,
    allowed_updates: [
      'message', 'callback_query', 'pre_checkout_query', 'successful_payment',
    ],
    max_connections: 40,
  });

  if (res.data.ok) {
    console.log('✅ Webhook установлен успешно!');
  } else {
    console.error('❌ Ошибка:', res.data);
    process.exit(1);
  }

  // 3. Установить команды бота
  await axios.post(`${API_BASE}/setMyCommands`, {
    commands: [
      { command: 'start',   description: '🚀 Запустить бота' },
      { command: 'balance', description: '💰 Мой баланс монеток' },
      { command: 'buy',     description: '🛒 Купить монетки' },
      { command: 'help',    description: '❓ Помощь' },
      { command: 'lang',    description: '🌐 Сменить язык / Change language' },
    ],
  });
  console.log('✅ Команды бота установлены');

  // 4. Проверить webhook info
  const info = await axios.get(`${API_BASE}/getWebhookInfo`);
  console.log('\n📋 Webhook Info:');
  console.log(JSON.stringify(info.data.result, null, 2));
}

run().catch((err) => {
  console.error('❌ Ошибка:', err.response?.data || err.message);
  process.exit(1);
});
