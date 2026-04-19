'use client'

export const dynamic = 'force-dynamic'

import { useEffect, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { useTelegramUser } from '@/components/miniapp/useTelegramUser'
import { useLang } from '@/components/miniapp/useLang'
import { miniappI18n } from '@/lib/miniapp/i18n'

interface GenerationData {
  id:     string
  status: string
  result: { content: string } | null
}

export default function ResultPage() {
  const router  = useRouter()
  const params  = useSearchParams()
  const checkId = params.get('checkId')

  const { initData } = useTelegramUser()
  const [lang] = useLang()
  const t = miniappI18n[lang]

  const [generation, setGeneration] = useState<GenerationData | null>(null)
  const [loading,    setLoading]    = useState(true)

  useEffect(() => {
    if (!checkId || !initData) return

    async function fetchResult() {
      const res  = await fetch(`/api/check/${checkId}?initData=${encodeURIComponent(initData)}`)
      const data = await res.json()
      setGeneration(data)
      setLoading(false)
    }
    fetchResult()
  }, [checkId, initData])

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center flex-1 gap-4">
        <div className="w-16 h-16 border-4 border-blue-500 border-t-transparent rounded-full animate-spin" />
      </div>
    )
  }

  const isDone = generation?.status === 'done' && generation?.result?.content

  return (
    <div className="flex flex-col p-4 gap-5 pb-24">
      <div className="flex items-center gap-3 pt-2">
        <button onClick={() => router.push('/')} className="text-gray-400 text-xl">←</button>
        <h1 className="font-bold text-lg">{t.resultTitle}</h1>
      </div>

      {isDone ? (
        <>
          {/* Карточка готова */}
          <div className="bg-green-500/20 border border-green-500/40 rounded-2xl p-5 flex flex-col gap-2 text-center">
            <span className="text-4xl">✅</span>
            <h2 className="font-bold text-lg text-green-300">{t.doneTitle}</h2>
            <p className="text-green-200 text-sm">{t.doneDesc}</p>
          </div>

          {/* Текст карточки */}
          <div className="flex flex-col gap-2">
            <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wider">{t.cardContent}</h3>
            <div className="bg-white/10 rounded-2xl p-4 text-gray-200 text-sm whitespace-pre-wrap leading-relaxed">
              {generation!.result!.content}
            </div>
          </div>
        </>
      ) : (
        /* В работе */
        <div className="bg-blue-500/20 border border-blue-500/40 rounded-2xl p-6 flex flex-col gap-4 text-center">
          <div className="w-14 h-14 border-4 border-blue-400 border-t-transparent rounded-full animate-spin mx-auto" />
          <h2 className="font-bold text-lg">{t.pendingTitle}</h2>
          <p className="text-blue-200 text-sm leading-relaxed">{t.pendingDesc}</p>
        </div>
      )}

      <div className="fixed bottom-0 left-0 right-0 p-4 bg-[#1a1a2e]/90 backdrop-blur border-t border-white/10">
        <div className="max-w-md mx-auto">
          <button
            onClick={() => router.push('/check')}
            className="w-full py-4 rounded-2xl font-bold bg-blue-600 hover:bg-blue-500 transition-all"
          >
            {t.newGeneration}
          </button>
        </div>
      </div>
    </div>
  )
}
