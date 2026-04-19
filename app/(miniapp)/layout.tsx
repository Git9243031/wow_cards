'use client'

import { useEffect, Suspense } from 'react'
import { useRouter, usePathname } from 'next/navigation'
import { useLang } from '@/components/miniapp/useLang'
import { miniappI18n } from '@/lib/miniapp/i18n'

const NAV = [
  { icon: '🏠', key: 'home'    as const, path: '/'        },
  { icon: '💰', key: 'wallet'  as const, path: '/wallet'  },
  { icon: '📋', key: 'profile' as const, path: '/profile' },
]

function TopNav() {
  const router   = useRouter()
  const pathname = usePathname()
  const [lang, setLang] = useLang()
  const t = miniappI18n[lang]

  return (
    <nav className="sticky top-0 z-40 bg-[#1a1a2e]/95 backdrop-blur border-b border-white/10">
      <div className="max-w-md mx-auto flex items-center justify-between px-4 py-2">
        {/* Навигация */}
        <div className="flex gap-1">
          {NAV.map((item) => {
            const active = pathname === item.path
            return (
              <button
                key={item.path}
                onClick={() => router.push(item.path)}
                className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium transition-colors
                  ${active ? 'bg-white/15 text-white' : 'text-gray-400 hover:text-white'}`}
              >
                <span>{item.icon}</span>
                <span>{t.nav[item.key]}</span>
              </button>
            )
          })}
        </div>

        {/* Переключатель языка */}
        <button
          onClick={() => setLang(lang === 'en' ? 'ru' : 'en')}
          className="px-3 py-1.5 rounded-xl bg-white/10 text-xs font-medium text-gray-300 hover:bg-white/20 transition-colors"
        >
          {lang === 'en' ? '🇷🇺 RU' : '🇬🇧 EN'}
        </button>
      </div>
    </nav>
  )
}

export default function MiniAppLayout({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    if (typeof window !== 'undefined' && window.Telegram?.WebApp) {
      window.Telegram.WebApp.ready()
      window.Telegram.WebApp.expand()
    }
  }, [])

  return (
    <div className="bg-[#1a1a2e] text-white min-h-screen font-sans">
      <div className="max-w-md mx-auto min-h-screen flex flex-col">
        <TopNav />
        <Suspense fallback={
          <div className="flex items-center justify-center flex-1">
            <div className="w-10 h-10 border-4 border-blue-500 border-t-transparent rounded-full animate-spin" />
          </div>
        }>
          {children}
        </Suspense>
      </div>
    </div>
  )
}
