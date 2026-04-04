// =============================================================================
// Профиль — история проверок, реферальная программа
// =============================================================================
'use client'

export const dynamic = 'force-dynamic'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useTelegramUser } from '@/components/miniapp/useTelegramUser'

interface Check {
  id:        string
  category:  string
  type:      string
  status:    string
  createdAt: string
  result:    { score: number; maxScore: number } | null
  coinsSpent: number
}

interface UserData {
  balance:      number
  totalSpent:   number
  referralCode: string
}

export default function ProfilePage() {
  const router             = useRouter()
  const { user, initData } = useTelegramUser()
  const [userData, setUserData] = useState<UserData | null>(null)
  const [checks, setChecks]     = useState<Check[]>([])
  const [tab, setTab]           = useState<'history' | 'referral'>('history')

  useEffect(() => {
    if (!user) return
    Promise.all([
      fetch(`/api/user/profile?initData=${encodeURIComponent(initData)}`).then((r) => r.json()),
      fetch(`/api/user/checks?initData=${encodeURIComponent(initData)}&limit=20`).then((r) => r.json()),
    ]).then(([profile, checksData]) => {
      setUserData(profile)
      setChecks(checksData.checks ?? [])
    })
  }, [user, initData])

  const referralLink = userData ? `https://t.me/${process.env.NEXT_PUBLIC_TELEGRAM_BOT_USERNAME}?start=ref_${userData.referralCode}` : ''

  return (
    <div className="flex flex-col p-4 gap-4 pb-24">
      <div className="flex items-center gap-3 pt-2">
        <button onClick={() => router.back()} className="text-gray-400 text-xl">←</button>
        <h1 className="font-bold text-xl">Профиль</h1>
      </div>

      {/* Аватар */}
      <div className="flex items-center gap-4 bg-white/10 rounded-2xl p-4">
        {user?.photo_url
          ? <img src={user.photo_url} className="w-14 h-14 rounded-full" alt="avatar" />
          : <div className="w-14 h-14 rounded-full bg-blue-600 flex items-center justify-center text-2xl font-bold">{user?.first_name?.[0]}</div>
        }
        <div>
          <p className="font-bold text-lg">{user?.first_name} {user?.last_name ?? ''}</p>
          {user?.username && <p className="text-gray-400 text-sm">@{user.username}</p>}
        </div>
      </div>

      {/* Статистика */}
      {userData && (
        <div className="grid grid-cols-2 gap-2">
          <div className="bg-white/10 rounded-2xl p-4 text-center">
            <p className="text-2xl font-bold text-yellow-400">{userData.balance}</p>
            <p className="text-gray-400 text-xs mt-1">Монеток</p>
          </div>
          <div className="bg-white/10 rounded-2xl p-4 text-center">
            <p className="text-2xl font-bold text-blue-400">{checks.length}</p>
            <p className="text-gray-400 text-xs mt-1">Проверок</p>
          </div>
        </div>
      )}

      {/* Табы */}
      <div className="flex gap-2">
        {(['history', 'referral'] as const).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`flex-1 py-2 rounded-xl text-sm font-medium transition-colors
              ${tab === t ? 'bg-white text-black' : 'bg-white/10 text-gray-300'}`}
          >
            {t === 'history' ? '📋 История' : '👥 Рефералы'}
          </button>
        ))}
      </div>

      {/* История проверок */}
      {tab === 'history' && (
        <div className="flex flex-col gap-2">
          {checks.length === 0 && <p className="text-center text-gray-500 py-8">Нет проверок</p>}
          {checks.map((c) => (
            <button
              key={c.id}
              onClick={() => router.push(`/result?checkId=${c.id}&status=${c.status}`)}
              className="flex items-center justify-between bg-white/10 rounded-2xl p-4 text-left hover:bg-white/15 transition-colors"
            >
              <div>
                <p className="font-semibold">{c.category.toUpperCase()} {c.type}</p>
                <p className="text-gray-400 text-xs">{new Date(c.createdAt).toLocaleDateString('ru-RU')}</p>
              </div>
              <div className="text-right">
                {c.result
                  ? <p className="font-bold text-green-400">{c.result.score}/{c.result.maxScore}</p>
                  : <p className="text-yellow-400 text-sm">{c.status}</p>
                }
                <p className="text-gray-400 text-xs">{c.coinsSpent}🪙</p>
              </div>
            </button>
          ))}
        </div>
      )}

      {/* Реферальная программа */}
      {tab === 'referral' && userData && (
        <div className="flex flex-col gap-4">
          <div className="bg-white/10 rounded-2xl p-4">
            <h3 className="font-semibold mb-2">🎁 Ваша реферальная ссылка</h3>
            <p className="text-gray-400 text-sm mb-3">Приглашайте друзей и получайте 15% от их покупок в монетках</p>
            <div className="bg-white/10 rounded-xl p-3 break-all text-blue-300 text-sm">
              {referralLink}
            </div>
            <button
              onClick={() => navigator.clipboard.writeText(referralLink)}
              className="mt-2 w-full py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-sm font-medium transition-colors"
            >
              📋 Скопировать ссылку
            </button>
          </div>
          <div className="bg-white/10 rounded-2xl p-4">
            <h3 className="font-semibold mb-2">Как работает</h3>
            <ul className="text-gray-400 text-sm space-y-2">
              <li>✅ Ваш друг регистрируется по ссылке</li>
              <li>✅ При первой покупке он получает +10% монеток бонусом</li>
              <li>✅ Вы получаете 15% от суммы его покупки в монетках</li>
              <li>✅ Максимум 500 монеток/месяц с партнёрского кабинета</li>
            </ul>
          </div>
        </div>
      )}
    </div>
  )
}
