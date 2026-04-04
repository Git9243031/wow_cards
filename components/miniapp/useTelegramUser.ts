// =============================================================================
// Хук — читает пользователя из Telegram WebApp initData
// =============================================================================
'use client'

import { useEffect, useState } from 'react'

export interface TgUser {
  id:         number
  first_name: string
  last_name?: string
  username?:  string
  photo_url?: string
}

export function useTelegramUser() {
  const [user, setUser]         = useState<TgUser | null>(null)
  const [initData, setInitData] = useState<string>('')

  useEffect(() => {
    if (typeof window !== 'undefined' && window.Telegram?.WebApp) {
      const tg = window.Telegram.WebApp
      setUser(tg.initDataUnsafe?.user ?? null)
      setInitData(tg.initData)
    }
  }, [])

  return { user, initData }
}
