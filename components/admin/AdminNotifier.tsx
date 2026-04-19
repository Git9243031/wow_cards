'use client'

import { useEffect, useRef, useState } from 'react'

const POLL_INTERVAL = 20_000 // 20 секунд

export default function AdminNotifier() {
  const [soundEnabled, setSoundEnabled] = useState(false)
  const [newCount,     setNewCount]     = useState(0)
  const audioCtxRef = useRef<AudioContext | null>(null)
  const prevCount   = useRef<number | null>(null)

  function enableSound() {
    if (!audioCtxRef.current) {
      audioCtxRef.current = new AudioContext()
    }
    if (audioCtxRef.current.state === 'suspended') {
      audioCtxRef.current.resume()
    }
    setSoundEnabled(true)
  }

  function playBeep() {
    const ctx = audioCtxRef.current
    if (!ctx || !soundEnabled) return
    try {
      const beep = (freq: number, start: number, duration: number) => {
        const osc  = ctx.createOscillator()
        const gain = ctx.createGain()
        osc.connect(gain)
        gain.connect(ctx.destination)
        osc.type = 'sine'
        osc.frequency.value = freq
        gain.gain.setValueAtTime(0.4, ctx.currentTime + start)
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + start + duration)
        osc.start(ctx.currentTime + start)
        osc.stop(ctx.currentTime + start + duration)
      }
      beep(880,  0,    0.15)
      beep(1100, 0.18, 0.15)
      beep(880,  0.36, 0.25)
    } catch (e) {
      console.warn('[AdminNotifier] playBeep error:', e)
    }
  }

  useEffect(() => {
    async function poll() {
      try {
        const res = await fetch('/api/admin/checks?status=manual_review&limit=100', { credentials: 'include' })
        if (!res.ok) return
        const data  = await res.json()
        const count = (data.checks ?? []).length

        if (prevCount.current !== null && count > prevCount.current) {
          const diff = count - prevCount.current
          setNewCount((n) => n + diff)
          playBeep()
        }
        prevCount.current = count
      } catch {
        // сеть недоступна
      }
    }

    poll()
    const id = setInterval(poll, POLL_INTERVAL)
    return () => clearInterval(id)
  }, [soundEnabled]) // перезапускаем при включении звука

  return (
    <div className="fixed bottom-4 right-4 z-50 flex flex-col items-end gap-2">
      {/* Бейдж новых заданий */}
      {newCount > 0 && (
        <div className="bg-yellow-500 text-black text-xs font-bold px-3 py-1.5 rounded-full shadow-lg animate-bounce">
          🔔 {newCount} новых задани{newCount === 1 ? 'е' : 'я'}
        </div>
      )}

      {/* Кнопка включения звука */}
      {!soundEnabled && (
        <button
          onClick={enableSound}
          className="bg-gray-800 border border-gray-600 hover:bg-gray-700 text-gray-300 text-xs px-3 py-2 rounded-xl shadow-lg transition-colors"
        >
          🔕 Включить звук
        </button>
      )}
      {soundEnabled && (
        <div className="bg-gray-900 border border-gray-700 text-gray-500 text-xs px-3 py-1.5 rounded-xl">
          🔔 Звук включён
        </div>
      )}
    </div>
  )
}
