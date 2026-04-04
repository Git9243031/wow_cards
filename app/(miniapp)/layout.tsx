// =============================================================================
// Mini App Layout — инициализирует Telegram WebApp SDK
// =============================================================================
'use client'

import { useEffect, Suspense } from 'react'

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
        <Suspense fallback={
          <div className="flex items-center justify-center min-h-screen">
            <div className="w-10 h-10 border-4 border-blue-500 border-t-transparent rounded-full animate-spin" />
          </div>
        }>
          {children}
        </Suspense>
      </main>
    </div>
  )
}
