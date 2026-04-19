'use client'

import { useState, useEffect, useCallback } from 'react'
import type { Lang } from '@/lib/miniapp/i18n'

const STORAGE_KEY = 'essayai_lang'

export function useLang(): [Lang, (l: Lang) => void] {
  const [lang, setLangState] = useState<Lang>('en')

  useEffect(() => {
    // 1. localStorage
    const stored = localStorage.getItem(STORAGE_KEY) as Lang | null
    if (stored === 'ru' || stored === 'en') {
      setLangState(stored)
      return
    }
    // 2. Telegram language_code
    const tgLang = window.Telegram?.WebApp?.initDataUnsafe?.user?.language_code ?? ''
    setLangState(tgLang.startsWith('ru') ? 'ru' : 'en')
  }, [])

  const setLang = useCallback((l: Lang) => {
    localStorage.setItem(STORAGE_KEY, l)
    setLangState(l)
  }, [])

  return [lang, setLang]
}
