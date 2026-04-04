// =============================================================================
// Mini App Layout — инициализирует Telegram WebApp SDK
// =============================================================================
'use client'

import { useEffect } from 'react'

export default function MiniAppLayout({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    if (typeof window !== 'undefined' && window.Telegram?.WebApp) {
      window.Telegram.WebApp.ready()
      window.Telegram.WebApp.expand()
    }
  }, [])

  return (
    <div className="bg-[#1a1a2e] text-white min-h-screen font-sans">
      <main className="max-w-md mx-auto min-h-screen flex flex-col">
        {children}
      </main>
    </div>
  )
}
