// =============================================================================
// Главная Mini App — выбор категории и типа проверки
// =============================================================================
'use client'

export const dynamic = 'force-dynamic'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useTelegramUser } from '@/components/miniapp/useTelegramUser'

const CATEGORIES = [
  { id: 'ielts', label: 'IELTS',  emoji: '🇬🇧', color: 'from-blue-600 to-blue-800' },
  { id: 'toefl', label: 'TOEFL',  emoji: '🇺🇸', color: 'from-purple-600 to-purple-800' },
  { id: 'ege',   label: 'ЕГЭ',    emoji: '📚', color: 'from-green-600 to-green-800' },
  { id: 'oge',   label: 'ОГЭ',    emoji: '✏️', color: 'from-orange-600 to-orange-800' },
]

const TYPES = [
  { id: 'writing',  label: 'Writing',  emoji: '✍️',  desc: 'Текст или фото' },
  { id: 'speaking', label: 'Speaking', emoji: '🎤', desc: 'Аудиозапись' },
]

export default function HomePage() {
  const router           = useRouter()
  const { user, initData } = useTelegramUser()
  const [balance, setBalance] = useState<number | null>(null)
  const [selectedCat, setSelectedCat] = useState<string | null>(null)

  useEffect(() => {
    if (!user) return
    fetch(`/api/user/balance?userId=${user.id}&initData=${encodeURIComponent(initData)}`)
      .then((r) => r.json())
      .then((d) => setBalance(d.balance ?? 0))
      .catch(() => setBalance(0))
  }, [user, initData])

  const handleSelect = (category: string, type: string) => {
    router.push(`/check?category=${category}&type=${type}`)
  }

  return (
    <div className="flex flex-col p-4 gap-4">
      {/* Шапка */}
      <div className="flex items-center justify-between pt-2">
        <div>
          <p className="text-gray-400 text-sm">Привет,</p>
          <h1 className="text-xl font-bold">{user?.first_name ?? 'Загрузка...'} 👋</h1>
        </div>
        <button
          onClick={() => router.push('/wallet')}
          className="flex items-center gap-2 bg-yellow-500/20 border border-yellow-500/40 rounded-xl px-3 py-2"
        >
          <span className="text-yellow-400">🪙</span>
          <span className="text-yellow-300 font-semibold">
            {balance === null ? '...' : balance}
          </span>
        </button>
      </div>

      {/* Выбор категории */}
      <div>
        <h2 className="text-sm text-gray-400 mb-2 uppercase tracking-wider">Формат экзамена</h2>
        <div className="grid grid-cols-2 gap-2">
          {CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              onClick={() => setSelectedCat(cat.id === selectedCat ? null : cat.id)}
              className={`bg-gradient-to-br ${cat.color} rounded-2xl p-4 text-left transition-all
                ${selectedCat === cat.id ? 'ring-2 ring-white scale-[0.97]' : 'hover:scale-[0.98]'}`}
            >
              <span className="text-3xl">{cat.emoji}</span>
              <p className="font-bold mt-1">{cat.label}</p>
            </button>
          ))}
        </div>
      </div>

      {/* Выбор типа — показывается после выбора категории */}
      {selectedCat && (
        <div className="animate-in fade-in slide-in-from-bottom-4 duration-200">
          <h2 className="text-sm text-gray-400 mb-2 uppercase tracking-wider">Тип проверки</h2>
          <div className="flex flex-col gap-2">
            {TYPES.map((t) => (
              <button
                key={t.id}
                onClick={() => handleSelect(selectedCat, t.id)}
                className="flex items-center gap-4 bg-white/10 hover:bg-white/15 rounded-2xl p-4 text-left transition-all"
              >
                <span className="text-3xl">{t.emoji}</span>
                <div>
                  <p className="font-semibold">{t.label}</p>
                  <p className="text-sm text-gray-400">{t.desc}</p>
                </div>
                <span className="ml-auto text-gray-400">→</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Нижняя навигация */}
      <div className="fixed bottom-0 left-0 right-0 bg-[#1a1a2e]/90 backdrop-blur border-t border-white/10">
        <div className="max-w-md mx-auto flex justify-around py-2">
          {[
            { icon: '🏠', label: 'Главная', path: '/' },
            { icon: '💰', label: 'Кошелёк', path: '/wallet' },
            { icon: '📋', label: 'Профиль', path: '/profile' },
          ].map((item) => (
            <button
              key={item.path}
              onClick={() => router.push(item.path)}
              className="flex flex-col items-center gap-1 px-4 py-2 text-gray-400 hover:text-white transition-colors"
            >
              <span className="text-xl">{item.icon}</span>
              <span className="text-xs">{item.label}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
