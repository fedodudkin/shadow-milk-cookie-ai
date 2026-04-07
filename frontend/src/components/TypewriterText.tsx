/**
 * TypewriterText.tsx
 *
 * Компонент эффекта печатной машинки с поддержкой стилизованных *действий*.
 *
 * Алгоритм:
 *  - Сначала считаем общую длину всего текста.
 *  - Затем постепенно показываем символы, применяя стили к нужным частям.
 *  - Когда символы заканчиваются, вызываем onComplete.
 */

import { useState, useEffect, useRef, memo } from 'react'
import type { Part } from './MessageText'

interface TypewriterTextProps {
  parts: Part[]
  className?: string
  speed?: number
  onComplete?: () => void
  onCharTyped?: () => void // callback на каждый символ
}

const TypewriterText = memo(function TypewriterText({
  parts,
  className = '',
  speed = 30,
  onComplete,
  onCharTyped,
}: TypewriterTextProps) {
  // Сколько символов из всего текста уже «напечатано»
  const [charCount, setCharCount] = useState(0)
  const [isComplete, setIsComplete] = useState(false)

  const onCompleteRef = useRef(onComplete)
  useEffect(() => { onCompleteRef.current = onComplete }, [onComplete])

  const onCharTypedRef = useRef(onCharTyped)
  useEffect(() => { onCharTypedRef.current = onCharTyped }, [onCharTyped])

  // Общая длина всего текста (сумма длин всех частей)
  const totalLength = parts.reduce((sum, p) => sum + p.text.length, 0)

  useEffect(() => {
    if (parts.length === 0 || totalLength === 0) {
      setIsComplete(true)
      return
    }

    // Сброс при смене текста
    setCharCount(0)
    setIsComplete(false)

    const indexRef = { current: 0 }
    let cancelled = false

    const interval = setInterval(() => {
      if (cancelled) return

      const i = indexRef.current

      if (i < totalLength) {
        indexRef.current = i + 1
        setCharCount(i + 1)
        // вызываем callback на каждый символ через RAF
        requestAnimationFrame(() => {
          onCharTypedRef.current?.()
        })
      } else {
        clearInterval(interval)
        setIsComplete(true)
        onCompleteRef.current?.()
      }
    }, speed)

    return () => {
      cancelled = true
      clearInterval(interval)
    }
  }, [parts, speed, totalLength])

  // Рендерим части, «обрезая» каждую по текущему charCount
  let remaining = charCount  // сколько символов ещё можно показать

  return (
    <span className={`${className} whitespace-pre-wrap`}>
      {parts.map((part, index) => {
        if (remaining <= 0) return null  // эта часть ещё не началась
        if (!part.text) return null  // защита: пустые части пропускаем

        // Сколько символов из этой части показываем
        const visibleChars = Math.min(remaining, part.text.length)
        remaining -= visibleChars

        const visibleText = part.text.slice(0, visibleChars)

        if (part.isAction) {
          return (
            <span key={index} className="italic text-shadow-accent opacity-80">
              {visibleText}
            </span>
          )
        }

        return <span key={index}>{visibleText}</span>
      })}

      {/* Мигающий курсор пока идёт печать */}
      {!isComplete && charCount > 0 && (
        <span
          className="inline-block w-0.5 h-[1em] bg-shadow-accent ml-0.5 animate-pulse align-middle"
          aria-hidden="true"
        />
      )}
    </span>
  )
})

export default TypewriterText