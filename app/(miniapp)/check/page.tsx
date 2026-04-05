// =============================================================================
// Форма проверки Writing / Speaking
// =============================================================================
'use client'

export const dynamic = 'force-dynamic'

import { useState, useRef } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { useTelegramUser } from '@/components/miniapp/useTelegramUser'

type InputMode = 'text' | 'photo' | 'audio'

const INPUT_COSTS: Record<string, string> = {
  writing_text:  '1 монетка',
  writing_photo: '1.5 монетки',
  speaking:      '2 монетки',
}

export default function CheckPage() {
  const router       = useRouter()
  const params       = useSearchParams()
  const category     = params.get('category') ?? 'ielts'
  const type         = params.get('type')     ?? 'writing'

  const { user, initData } = useTelegramUser()

  const [inputMode, setInputMode]   = useState<InputMode>(type === 'speaking' ? 'audio' : 'text')
  const [text, setText]             = useState('')
  const [imageFile, setImageFile]   = useState<File | null>(null)
  const [recording, setRecording]   = useState(false)
  const [audioBlob, setAudioBlob]   = useState<Blob | null>(null)
  const [loading, setLoading]       = useState(false)
  const [error, setError]           = useState('')

  const mediaRef = useRef<MediaRecorder | null>(null)
  const chunksRef = useRef<Blob[]>([])

  const costKey = type === 'speaking' ? 'speaking' : `writing_${inputMode}`
  const costLabel = INPUT_COSTS[costKey] ?? '1 монетка'

  async function startRecording() {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
    const mr     = new MediaRecorder(stream)
    chunksRef.current = []
    mr.ondataavailable = (e) => chunksRef.current.push(e.data)
    mr.onstop = () => {
      const blob = new Blob(chunksRef.current, { type: 'audio/webm' })
      setAudioBlob(blob)
    }
    mr.start()
    mediaRef.current = mr
    setRecording(true)
  }

  function stopRecording() {
    mediaRef.current?.stop()
    setRecording(false)
  }

  async function toBase64(file: File | Blob): Promise<string> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader()
      reader.onload  = () => resolve((reader.result as string).split(',')[1])
      reader.onerror = reject
      reader.readAsDataURL(file)
    })
  }

  async function handleSubmit() {
    if (!user) return setError('Не удалось получить данные пользователя')
    if (!initData) return setError('initData отсутствует')

    setLoading(true)
    setError('')

    try {
      const body: Record<string, unknown> = {
        initData,
        category,
        type,
        inputType: inputMode,
      }

      if (inputMode === 'text')  body.text        = text
      if (inputMode === 'photo' && imageFile) body.imageBase64 = await toBase64(imageFile)
      if (inputMode === 'audio' && audioBlob) {
        body.audioBase64   = await toBase64(audioBlob)
        body.audioFilename = `audio_${user.id}_${Date.now()}.webm`
      }

      const res  = await fetch('/api/check', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
      const data = await res.json()

      if (!res.ok) {
        if (res.status === 402) {
          setError('Недостаточно монеток')
          return
        }
        throw new Error(data.error ?? 'Ошибка сервера')
      }

      router.push(`/result?checkId=${data.checkId}&status=${data.status}`)
    } catch (e: any) {
      setError(e.message ?? 'Что-то пошло не так')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex flex-col p-4 gap-4 pb-32">
      {/* Заголовок */}
      <div className="flex items-center gap-3 pt-2">
        <button onClick={() => router.back()} className="text-gray-400 hover:text-white text-xl">←</button>
        <div>
          <h1 className="font-bold text-lg capitalize">{category.toUpperCase()} {type}</h1>
          <p className="text-gray-400 text-sm">Стоимость: {costLabel}</p>
        </div>
      </div>

      {/* Выбор способа ввода (только для writing) */}
      {type === 'writing' && (
        <div className="flex gap-2">
          {(['text', 'photo'] as InputMode[]).map((mode) => (
            <button
              key={mode}
              onClick={() => setInputMode(mode)}
              className={`flex-1 py-2 rounded-xl text-sm font-medium transition-colors
                ${inputMode === mode ? 'bg-white text-black' : 'bg-white/10 text-gray-300'}`}
            >
              {mode === 'text' ? '✍️ Текст' : '📷 Фото'}
            </button>
          ))}
        </div>
      )}

      {/* Ввод текста */}
      {inputMode === 'text' && (
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Вставьте или введите текст эссе..."
          rows={12}
          className="w-full bg-white/10 rounded-2xl p-4 text-white placeholder-gray-500 resize-none outline-none focus:ring-2 focus:ring-blue-500"
        />
      )}

      {/* Загрузка фото */}
      {inputMode === 'photo' && (
        imageFile ? (
          <div className="relative rounded-2xl overflow-hidden bg-white/10">
            <img
              src={URL.createObjectURL(imageFile)}
              alt="preview"
              className="w-full max-h-72 object-contain"
            />
            <button
              onClick={() => setImageFile(null)}
              className="absolute top-2 right-2 bg-black/60 hover:bg-black/80 text-white rounded-full w-8 h-8 flex items-center justify-center text-lg leading-none transition-colors"
            >
              ✕
            </button>
          </div>
        ) : (
          <label className="flex flex-col items-center justify-center gap-3 bg-white/10 rounded-2xl p-8 border-2 border-dashed border-white/20 cursor-pointer hover:bg-white/15 transition-colors">
            <span className="text-4xl">📷</span>
            <p className="text-gray-300">Нажмите для загрузки фото</p>
            <input type="file" accept="image/*" className="hidden" onChange={(e) => setImageFile(e.target.files?.[0] ?? null)} />
          </label>
        )
      )}

      {/* Запись аудио */}
      {inputMode === 'audio' && (
        <div className="flex flex-col items-center gap-4 py-6">
          <button
            onMouseDown={startRecording}
            onMouseUp={stopRecording}
            onTouchStart={startRecording}
            onTouchEnd={stopRecording}
            className={`w-24 h-24 rounded-full flex items-center justify-center text-4xl transition-all
              ${recording ? 'bg-red-500 scale-110 animate-pulse' : 'bg-blue-600 hover:bg-blue-500'}`}
          >
            {recording ? '⏹' : '🎤'}
          </button>
          <p className="text-gray-400 text-sm text-center">
            {recording ? 'Запись... отпустите чтобы остановить' : audioBlob ? '✅ Аудио записано' : 'Удерживайте для записи'}
          </p>
        </div>
      )}

      {/* Ошибка */}
      {error && (
        <div className="bg-red-500/20 border border-red-500/40 rounded-xl p-3 text-red-300 text-sm">
          {error}
          {error.includes('монеток') && (
            <a
              href={`https://t.me/smartcode?text=${encodeURIComponent(`Привет! Хочу пополнить баланс EssayAI, не могу оплатить онлайн. Мой ID: ${user?.id}`)}`}
              className="block mt-2 text-blue-400 underline"
            >
              Написать администратору →
            </a>
          )}
        </div>
      )}

      {/* Кнопка отправки */}
      <div className="fixed bottom-0 left-0 right-0 p-4 bg-[#1a1a2e]/90 backdrop-blur border-t border-white/10">
        <div className="max-w-md mx-auto">
          <button
            onClick={handleSubmit}
            disabled={loading || (inputMode === 'text' && !text.trim()) || (inputMode === 'photo' && !imageFile) || (inputMode === 'audio' && !audioBlob)}
            className="w-full py-4 rounded-2xl font-bold text-lg bg-blue-600 hover:bg-blue-500 disabled:opacity-40 disabled:cursor-not-allowed transition-all"
          >
            {loading ? '⏳ Отправляем...' : `Проверить — ${costLabel}`}
          </button>
        </div>
      </div>
    </div>
  )
}
