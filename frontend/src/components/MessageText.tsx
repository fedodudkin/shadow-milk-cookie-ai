/**
 * MessageText.tsx
 *
 * Отображает текст сообщения с поддержкой *действий* в звёздочках.
 *
 */

import { useMemo, memo } from 'react'
import TypewriterText from './TypewriterText'

// Экспортируем тип для использования в TypewriterText
export interface Part {
  text: string
  isAction: boolean
}

export interface MessageTextProps {
  text: string
  className?: string
  isAssistant?: boolean
  typewriterSpeed?: number
  isNew?: boolean
  onCharTyped?: () => void // callback на каждый символ для скролла
}

export function parseActionParts(text: string): Array<{ text: string; isAction: boolean }> {
  const parts: Array<{ text: string; isAction: boolean }> = []
  const actionRegex = /\*([^*]+)\*/g
  let lastIndex = 0

  for (const match of text.matchAll(actionRegex)) {
    if (match.index !== undefined && match.index > lastIndex) {
      parts.push({ text: text.slice(lastIndex, match.index), isAction: false })
    }
    parts.push({ text: `*${match[1]}*`, isAction: true })
    lastIndex = match.index + match[0].length
  }

  if (lastIndex < text.length) {
    parts.push({ text: text.slice(lastIndex), isAction: false })
  }

  return parts
}

// Оборачиваем в React.memo для оптимизации
const MessageText = memo(function MessageText({
  text,
  className = '',
  isAssistant = false,
  typewriterSpeed = 30,
  isNew = false,
  onCharTyped,
}: MessageTextProps) {
  const cleanContent = String(text ?? '').trim()

  // parsedParts используется в ОБЕИХ ветках — и typewriter, и статика
  const parsedParts = useMemo(
    () => parseActionParts(cleanContent),
    [cleanContent]
  )

  if (!cleanContent || cleanContent === 'undefined' || cleanContent === 'null') {
    return <p className={className}>…</p>
  }

  const shouldUseTypewriter = isAssistant && isNew

  if (shouldUseTypewriter) {
    // Передаём parsedParts — TypewriterText рендерит части с нужными стилями
    // по мере того как символы «печатаются»
    return (
      <p className={className}>
        <TypewriterText parts={parsedParts} speed={typewriterSpeed} onCharTyped={onCharTyped} />
      </p>
    )
  }

  // Статический рендер из истории
  return (
    <p className={className}>
      {parsedParts.map((part, index) =>
        part.isAction ? (
          // "italic" — правильный Tailwind-класс (был "font-italic" — не существует)
          <span key={index} className="italic text-shadow-accent opacity-80">
            *{part.text}*
          </span>
        ) : (
          <span key={index}>{part.text}</span>
        )
      )}
    </p>
  )
})

export default MessageText