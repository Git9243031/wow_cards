// =============================================================================
// POST /api/bot — Telegram Webhook endpoint
// Vercel serverless function принимает updates от Telegram
// =============================================================================
import { NextRequest, NextResponse } from 'next/server';
import { getBot } from '@/lib/bot';

// Верификация webhook secret (защита от левых запросов)
function verifyWebhookSecret(request: NextRequest): boolean {
  const secret = request.headers.get('x-telegram-bot-api-secret-token');
  const expected = process.env.TELEGRAM_WEBHOOK_SECRET;
  console.log('[Webhook] secret received:', JSON.stringify(secret));
  console.log('[Webhook] expected:', JSON.stringify(expected));
  return secret === expected;
}

export async function POST(request: NextRequest) {
  // Проверка secret
  if (!verifyWebhookSecret(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await request.json();
    const bot  = getBot();

    // Обрабатываем update
    await bot.handleUpdate(body);

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('[Webhook] Error:', err);
    // Возвращаем 200 даже при ошибке — иначе Telegram будет ретраить
    return NextResponse.json({ ok: false });
  }
}

// GET — проверка что webhook работает
export async function GET() {
  return NextResponse.json({
    status: 'EssayAI Bot webhook is active',
    timestamp: new Date().toISOString(),
  });
}
