import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // Turbopack включён по умолчанию в Next.js 16 — ничего не нужно добавлять

  // Лимит тела запроса для аудио (speaking) и фото (OCR)
  experimental: {
    serverActions: {
      bodySizeLimit: '10mb',
    },
  },

  // Логирование ошибок браузера в терминал (новое в Next.js 16.2)
  // Удобно для отладки Telegram Mini App
  logging: {
    browserToTerminal: 'error',
  },

  // Заголовки для работы внутри iframe Telegram
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          {
            key: 'X-Frame-Options',
            value: 'ALLOWALL',
          },
          {
            key: 'Content-Security-Policy',
            value:
              "frame-ancestors 'self' https://web.telegram.org https://telegram.org;",
          },
        ],
      },
    ];
  },
};

export default nextConfig;
