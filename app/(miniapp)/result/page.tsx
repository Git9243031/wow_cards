// =============================================================================
// Результат проверки эссе / speaking
// =============================================================================
'use client'

export const dynamic = 'force-dynamic'

import { useEffect, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { useTelegramUser } from '@/components/miniapp/useTelegramUser'

interface CheckResult {
  score:       number
  maxScore:    number
  breakdown:   Record<string, number>
  feedback:    string
  corrections: Array<{ original: string; corrected: string; explanation: string }>
}

interface CheckData {
  id:       string
  status:   string
  result:   CheckResult | null
  category: string
  type:     string
}

export default function ResultPage() {
  const router   = useRouter()
  const params   = useSearchParams()
  const checkId  = params.get('checkId')
  const status   = params.get('status')

  const { initData } = useTelegramUser()
  const [check, setCheck]       = useState<CheckData | null>(null)
  const [loading, setLoading]   = useState(true)
  const [polling, setPolling]   = useState(false)

  useEffect(() => {
    if (!checkId || !initData) return

    if (status === 'manual_review') {
      setLoading(false)
      return
    }

    async function fetchResult() {
      const res  = await fetch(`/api/check/${checkId}?initData=${encodeURIComponent(initData)}`)
      const data = await res.json()
      setCheck(data)

      if (data.status === 'processing' || data.status === 'pending') {
        setPolling(true)
      } else {
        setPolling(false)
        setLoading(false)
      }
    }

    fetchResult()
  }, [checkId, initData, status])

  // Полинг пока статус pending/processing
  useEffect(() => {
    if (!polling) return
    const interval = setInterval(async () => {
      const res  = await fetch(`/api/check/${checkId}?initData=${encodeURIComponent(initData)}`)
      const data = await res.json()
      setCheck(data)
      if (data.status !== 'processing' && data.status !== 'pending') {
        setPolling(false)
        setLoading(false)
        clearInterval(interval)
      }
    }, 3000)
    return () => clearInterval(interval)
  }, [polling, checkId, initData])

  if (status === 'manual_review') {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen p-6 text-center gap-4">
        <span className="text-6xl">📋</span>
        <h1 className="text-xl font-bold">Ручная проверка</h1>
        <p className="text-gray-400">Ваша работа отправлена на проверку преподавателю. Результат придёт в боте.</p>
        <button onClick={() => router.push('/')} className="mt-4 bg-blue-600 px-6 py-3 rounded-2xl font-semibold">На главную</button>
      </div>
    )
  }

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen gap-4">
        <div className="w-16 h-16 border-4 border-blue-500 border-t-transparent rounded-full animate-spin" />
        <p className="text-gray-400">Анализируем вашу работу...</p>
      </div>
    )
  }

  if (!check?.result) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen p-6 text-center gap-4">
        <span className="text-6xl">⚠️</span>
        <h1 className="font-bold text-lg">Результат не найден</h1>
        <button onClick={() => router.push('/')} className="bg-blue-600 px-6 py-3 rounded-2xl">На главную</button>
      </div>
    )
  }

  const { score, maxScore, breakdown, feedback, corrections } = check.result
  const percent = Math.round((score / maxScore) * 100)
  const color = percent >= 70 ? 'text-green-400' : percent >= 50 ? 'text-yellow-400' : 'text-red-400'

  return (
    <div className="flex flex-col p-4 gap-4 pb-24">
      <div className="flex items-center gap-3 pt-2">
        <button onClick={() => router.push('/')} className="text-gray-400 text-xl">←</button>
        <h1 className="font-bold text-lg">Результат проверки</h1>
      </div>

      {/* Основной балл */}
      <div className="bg-white/10 rounded-2xl p-6 text-center">
        <p className={`text-6xl font-black ${color}`}>{score}</p>
        <p className="text-gray-400 mt-1">из {maxScore} баллов</p>
        <div className="mt-4 h-3 bg-white/10 rounded-full overflow-hidden">
          <div className={`h-full rounded-full transition-all ${percent >= 70 ? 'bg-green-500' : percent >= 50 ? 'bg-yellow-500' : 'bg-red-500'}`} style={{ width: `${percent}%` }} />
        </div>
      </div>

      {/* Разбивка по критериям */}
      {Object.keys(breakdown).length > 0 && (
        <div className="bg-white/10 rounded-2xl p-4">
          <h2 className="font-semibold mb-3">Критерии</h2>
          <div className="flex flex-col gap-2">
            {Object.entries(breakdown).map(([criterion, pts]) => (
              <div key={criterion} className="flex justify-between items-center">
                <span className="text-gray-300 text-sm">{criterion}</span>
                <span className="font-semibold text-white">{pts}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Фидбек */}
      <div className="bg-white/10 rounded-2xl p-4">
        <h2 className="font-semibold mb-3">📝 Анализ</h2>
        <p className="text-gray-300 text-sm leading-relaxed whitespace-pre-line">{feedback}</p>
      </div>

      {/* Исправления */}
      {corrections.length > 0 && (
        <div className="bg-white/10 rounded-2xl p-4">
          <h2 className="font-semibold mb-3">🔧 Исправления</h2>
          <div className="flex flex-col gap-3">
            {corrections.slice(0, 5).map((c, i) => (
              <div key={i} className="border-l-2 border-blue-500 pl-3">
                <p className="text-red-400 text-sm line-through">{c.original}</p>
                <p className="text-green-400 text-sm">{c.corrected}</p>
                <p className="text-gray-400 text-xs mt-1">{c.explanation}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Кнопка новой проверки */}
      <div className="fixed bottom-0 left-0 right-0 p-4 bg-[#1a1a2e]/90 backdrop-blur border-t border-white/10">
        <div className="max-w-md mx-auto">
          <button onClick={() => router.push('/')} className="w-full py-4 rounded-2xl font-bold bg-blue-600 hover:bg-blue-500 transition-all">
            Новая проверка
          </button>
        </div>
      </div>
    </div>
  )
}
