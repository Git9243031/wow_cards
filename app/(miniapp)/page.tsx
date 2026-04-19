'use client'

export const dynamic = 'force-dynamic'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useTelegramUser } from '@/components/miniapp/useTelegramUser'
import { useLang } from '@/components/miniapp/useLang'
import { miniappI18n } from '@/lib/miniapp/i18n'

export default function HomePage() {
  const router             = useRouter()
  const { user, initData } = useTelegramUser()
  const [lang]             = useLang()
  const t                  = miniappI18n[lang]

  const [balance, setBalance] = useState<number | null>(null)

  useEffect(() => {
    if (!user) return
    fetch(`/api/user/balance?userId=${user.id}&initData=${encodeURIComponent(initData)}`)
      .then((r) => r.json())
      .then((d) => setBalance(d.balance ?? 0))
      .catch(() => setBalance(0))
  }, [user, initData])

  return (
    <div className="flex flex-col p-4 gap-6 pb-6">
      {/* Шапка */}
      <div className="flex items-center justify-between pt-2">
        <div>
          <p className="text-gray-400 text-sm">{t.hello}</p>
          <h1 className="text-xl font-bold">{user?.first_name ?? '...'} 👋</h1>
        </div>
        <button
          onClick={() => router.push('/wallet')}
          className="flex items-center gap-2 bg-yellow-500/20 border border-yellow-500/40 rounded-xl px-3 py-2"
        >
          <span className="text-yellow-400">🪙</span>
          <span className="text-yellow-300 font-semibold">{balance === null ? '...' : balance}</span>
        </button>
      </div>

      {/* Hero */}
      <div className="bg-gradient-to-br from-blue-600 to-purple-700 rounded-3xl p-6 flex flex-col gap-3">
        <span className="text-5xl">🛍️</span>
        <h2 className="text-2xl font-black leading-tight">WowCard</h2>
        <p className="text-blue-100 text-sm leading-relaxed">{t.subtitle}</p>
      </div>

      {/* Как работает */}
      <div className="flex flex-col gap-3">
        {[
          { icon: '📷', text: lang === 'ru' ? 'Загрузите фото товара' : 'Upload a product photo' },
          { icon: '✍️', text: lang === 'ru' ? 'Опишите товар' : 'Describe your product' },
          { icon: '🪄', text: lang === 'ru' ? 'Получите готовую карточку для маркетплейса' : 'Get a ready-made marketplace card' },
        ].map((step, i) => (
          <div key={i} className="flex items-center gap-4 bg-white/10 rounded-2xl p-4">
            <span className="text-2xl shrink-0">{step.icon}</span>
            <p className="text-sm text-gray-200">{step.text}</p>
          </div>
        ))}
      </div>

      {/* CTA */}
      <button
        onClick={() => router.push('/check')}
        className="w-full py-4 rounded-2xl font-bold text-lg bg-blue-600 hover:bg-blue-500 transition-all"
      >
        {t.createCard}
      </button>

      {/* Бейдж первой генерации */}
      {balance === 0 && (
        <p className="text-center text-green-400 text-sm font-medium">{t.trialBadge}</p>
      )}
    </div>
  )
}
