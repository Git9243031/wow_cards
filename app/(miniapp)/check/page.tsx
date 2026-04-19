'use client'

export const dynamic = 'force-dynamic'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useTelegramUser } from '@/components/miniapp/useTelegramUser'
import { useLang } from '@/components/miniapp/useLang'
import { miniappI18n } from '@/lib/miniapp/i18n'

const GENERATION_COST = 1

export default function GeneratePage() {
  const router              = useRouter()
  const { user, initData }  = useTelegramUser()
  const [lang]              = useLang()
  const t                   = miniappI18n[lang]

  const [imageFile, setImageFile] = useState<File | null>(null)
  const [prompt,    setPrompt]    = useState('')
  const [loading,   setLoading]   = useState(false)
  const [error,     setError]     = useState('')

  async function toBase64(file: File): Promise<string> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader()
      reader.onload  = () => resolve((reader.result as string).split(',')[1])
      reader.onerror = reject
      reader.readAsDataURL(file)
    })
  }

  async function handleSubmit() {
    if (!user)            return setError(t.errorNoUser)
    if (!initData)        return setError(t.errorNoInitData)
    if (!imageFile)       return setError(t.photoRequired)
    if (!prompt.trim())   return setError(t.promptRequired)

    setLoading(true)
    setError('')

    try {
      const imageBase64 = await toBase64(imageFile)

      const res  = await fetch('/api/check', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ initData, prompt: prompt.trim(), imageBase64 }),
      })
      const data = await res.json()

      if (!res.ok) {
        if (res.status === 402) return setError(t.errorNoCoins)
        throw new Error(data.error ?? t.errorServer)
      }

      router.push(`/result?checkId=${data.checkId}&status=${data.status}`)
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : t.errorServer)
    } finally {
      setLoading(false)
    }
  }

  const costLabel = `${GENERATION_COST} ${t.coin}`
  const canSubmit = !loading && !!imageFile && prompt.trim().length > 0

  return (
    <div className="flex flex-col p-4 gap-4 pb-32">
      {/* Заголовок */}
      <div className="flex items-center gap-3 pt-2">
        <button onClick={() => router.back()} className="text-gray-400 hover:text-white text-xl">←</button>
        <div>
          <h1 className="font-bold text-lg">
            {lang === 'ru' ? 'Создать карточку товара' : 'Create product card'}
          </h1>
          <p className="text-gray-400 text-sm">{t.cost}: {costLabel}</p>
        </div>
      </div>

      {/* Фото товара */}
      <div className="flex flex-col gap-1">
        <label className="text-gray-400 text-xs font-medium uppercase tracking-wider">{t.photoLabel}</label>
        {imageFile ? (
          <div className="relative rounded-2xl overflow-hidden bg-white/10">
            <img
              src={URL.createObjectURL(imageFile)}
              alt="preview"
              className="w-full max-h-72 object-contain"
            />
            <button
              onClick={() => setImageFile(null)}
              className="absolute top-2 right-2 bg-black/60 hover:bg-black/80 text-white rounded-full w-8 h-8 flex items-center justify-center text-lg leading-none transition-colors"
            >✕</button>
          </div>
        ) : (
          <label className="flex flex-col items-center justify-center gap-3 bg-white/10 rounded-2xl p-8 border-2 border-dashed border-white/20 cursor-pointer hover:bg-white/15 transition-colors">
            <span className="text-5xl">📷</span>
            <p className="text-gray-300 text-sm text-center">{t.tapToUploadPhoto}</p>
            <p className="text-gray-500 text-xs text-center">{t.photoHint}</p>
            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => setImageFile(e.target.files?.[0] ?? null)}
            />
          </label>
        )}
      </div>

      {/* Описание товара */}
      <div className="flex flex-col gap-1">
        <label className="text-gray-400 text-xs font-medium uppercase tracking-wider">{t.promptLabel}</label>
        <textarea
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          placeholder={t.promptPlaceholder}
          rows={6}
          className="w-full bg-white/10 rounded-2xl p-4 text-white placeholder-gray-500 resize-none outline-none focus:ring-2 focus:ring-blue-500 text-sm leading-relaxed"
        />
        <p className="text-gray-600 text-xs text-right">{prompt.length} {lang === 'ru' ? 'симв.' : 'chars'}</p>
      </div>

      {/* Ошибка */}
      {error && (
        <div className="bg-red-500/20 border border-red-500/40 rounded-xl p-3 text-red-300 text-sm">
          {error}
          {error === t.errorNoCoins && (
            <a
              href={`https://t.me/smartcode?text=${encodeURIComponent(`Привет! Хочу пополнить баланс WowCard. Мой ID: ${user?.id}`)}`}
              className="block mt-2 text-blue-400 underline"
            >
              {t.contactAdmin}
            </a>
          )}
        </div>
      )}

      {/* Кнопка */}
      <div className="fixed bottom-0 left-0 right-0 p-4 bg-[#1a1a2e]/90 backdrop-blur border-t border-white/10">
        <div className="max-w-md mx-auto">
          <button
            onClick={handleSubmit}
            disabled={!canSubmit}
            className="w-full py-4 rounded-2xl font-bold text-lg bg-blue-600 hover:bg-blue-500 disabled:opacity-40 disabled:cursor-not-allowed transition-all"
          >
            {loading ? t.generating : `${t.generateBtn} ${costLabel}`}
          </button>
        </div>
      </div>
    </div>
  )
}
