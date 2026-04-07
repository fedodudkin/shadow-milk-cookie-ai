/**
 * ChatWindow.tsx
 *
 * Стилизованное окно чата в «театральном» стиле.
 * Содержит список сообщений и форму ввода.
 */

import { useEffect, useRef, useCallback, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useTranslation } from 'react-i18next'
import { Globe, Send } from 'lucide-react'
import type { Emotion } from '../configs/emotionConfig'
import MessageText from './MessageText'

export interface ChatMessage {
  id: string
  role: 'user' | 'assistant'
  text: string
  emotion?: Emotion
  isNew?: boolean // новое сообщение или из истории
}

interface ChatWindowProps {
  messages:    ChatMessage[]
  isLoading:   boolean
  inputValue:  string
  onInputChange: (value: string) => void
  onSend:      () => void
  onClear:     () => void
}

export function ChatWindow({
  messages,
  isLoading,
  inputValue,
  onInputChange,
  onSend,
  onClear,
}: ChatWindowProps) {
  const { t, i18n } = useTranslation()
  
  // Refs для автоскролла
  const messagesContainerRef = useRef<HTMLDivElement>(null)
  const bottomRef = useRef<HTMLDivElement>(null)
  const [isUserScrolling, setIsUserScrolling] = useState(false)
  const scrollTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const rafScrollRef = useRef<number | null>(null) // RAF ID для отмены

  // Гарантированный скролл через RAF — вызывается на КАЖДЫЙ символ typewriter
  const scrollToBottomRAF = useCallback(() => {
    if (isUserScrolling) return // Пользователь скроллит вручную — не мешаем
    
    // Отменяем предыдущий RAF, если он есть
    if (rafScrollRef.current) {
      cancelAnimationFrame(rafScrollRef.current)
    }
    
    rafScrollRef.current = requestAnimationFrame(() => {
      const container = messagesContainerRef.current
      if (!container) return
      
      // Проверяем, что пользователь всё ещё внизу
      const isAtBottom = container.scrollHeight - container.scrollTop - container.clientHeight < 200
      
      if (isAtBottom) {
        // Используем scrollTop вместо scrollIntoView для точного контроля
        container.scrollTop = container.scrollHeight
      }
    })
  }, [isUserScrolling])
  const scrollToBottom = useCallback((force = false, instant = false) => {
    const container = messagesContainerRef.current
    if (!container) return

    // Увеличенный допуск для определения "пользователь внизу" (200px)
    const isAtBottom = container.scrollHeight - container.scrollTop - container.clientHeight < 200

    // Скроллим только если пользователь внизу или force=true
    if (force || isAtBottom) {
      // instant=true используется во время печати для избежания дрожания
      bottomRef.current?.scrollIntoView({ behavior: instant ? 'auto' : 'smooth' })
    }
  }, [])

  // Обработчик скролла - определяет, когда пользователь вручную скроллит
  const handleScroll = useCallback(() => {
    const container = messagesContainerRef.current
    if (!container) return

    const isAtBottom = container.scrollHeight - container.scrollTop - container.clientHeight < 200

    // Если пользователь прокрутил вверх (не внизу), устанавливаем флаг
    if (!isAtBottom) {
      setIsUserScrolling(true)
    } else {
      setIsUserScrolling(false)
    }

    // Сбрасываем таймаут при новом скролле
    if (scrollTimeoutRef.current) {
      clearTimeout(scrollTimeoutRef.current)
    }

    // Через 2 секунды без скролла сбрасываем флаг
    scrollTimeoutRef.current = setTimeout(() => {
      setIsUserScrolling(false)
    }, 2000)
  }, [])

  // ResizeObserver для отслеживания изменения высоты контейнера сообщений
  useEffect(() => {
    const container = messagesContainerRef.current
    if (!container) return

    const resizeObserver = new ResizeObserver(() => {
      // Скроллим только если пользователь не прокрутил вручную вверх
      // instant=true для плавности во время печати
      if (!isUserScrolling) {
        scrollToBottom(false, true)
      }
    })

    resizeObserver.observe(container)

    return () => {
      resizeObserver.disconnect()
    }
  }, [scrollToBottom, isUserScrolling])

  // Автоскролл при изменении messages или isLoading
  useEffect(() => {
    scrollToBottom(true) // force scroll на новые сообщения
  }, [messages, isLoading, scrollToBottom])

  // Очистка RAF при размонтировании
  useEffect(() => {
    return () => {
      if (scrollTimeoutRef.current) {
        clearTimeout(scrollTimeoutRef.current)
      }
      if (rafScrollRef.current) {
        cancelAnimationFrame(rafScrollRef.current)
      }
    }
  }, [])

  const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      onSend()
    }
  }, [onSend])

  const toggleLanguage = useCallback(() => {
    const newLang = i18n.language === 'ru' ? 'en' : 'ru'
    i18n.changeLanguage(newLang)
  }, [i18n.language])

  return (
    <div className="flex flex-col h-full">
      {/* Заголовок окна */}
      <div className="flex items-center justify-between px-6 py-4 border-b border-shadow-border">
        <div className="flex items-center gap-3">
          {/* Театральные «огни рампы» */}
          <div className="flex gap-1.5">
            {['#ef4444', '#f59e0b', '#22c55e'].map((c, i) => (
              <div key={i} className="w-2.5 h-2.5 rounded-full" style={{ background: c, opacity: 0.7 }} />
            ))}
          </div>
          <span className="font-display text-amber-200/80 text-base tracking-widest"
                style={{ 
                  textShadow: 'drop-shadow(0 0 5px rgba(251, 191, 36, 0.2))',
                  color: 'rgba(251, 191, 36, 0.9)',
                  letterSpacing: '0.1em'
                }}>
            {t('app.title')}
          </span>
        </div>
        <div className="flex items-center gap-4">
          {/* Кнопка переключения языка */}
          <button
            onClick={toggleLanguage}
            className="flex items-center justify-center gap-2 px-3 py-1.5 w-18 rounded-full border border-white/10 
                     bg-white/5 hover:bg-white/10 text-shadow-muted hover:text-shadow-accent 
                     font-ui text-xs font-bold tracking-wider uppercase transition-all duration-200"
            title={i18n.language === 'ru' ? 'Switch to English' : 'Переключить на русский'}
          >
            <Globe className="w-3.5 h-3.5 flex-shrink-0" />
            <span className="text-shadow-accent/80">
              {i18n.language === 'ru' ? 'EN' : 'RU'}
            </span>
          </button>
          
          {/* Вертикальный разделитель */}
          <div className="w-px h-4 bg-white/10" />
          
          <button
            onClick={onClear}
            className="text-shadow-muted hover:text-shadow-gold font-ui text-sm font-bold tracking-wider 
                       transition-colors duration-200 uppercase"
            title={i18n.language === 'ru' ? 'Завершить представление (очистить историю)' : 'End the performance (clear history)'}
          >
            {t('app.endPerformance')}
          </button>
        </div>
      </div>

      {/* Список сообщений */}
      <div 
        ref={messagesContainerRef}
        onScroll={handleScroll}
        className="flex-1 overflow-y-auto px-6 space-y-4 scrollbar-thin relative"
      >
        <AnimatePresence initial={false}>
          {/* Защита от рендеринга при пустом массиве или загрузке */}
          {messages.length === 0 && !isLoading && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="absolute inset-0 flex flex-col items-center justify-center"
              style={{
                background: 'radial-gradient(circle at center, rgba(88, 28, 135, 0.1), transparent)'
              }}
            >
              <div className="flex flex-col items-center justify-center gap-4">
                {/* Верхняя линия */}
                <div className="w-48 h-px bg-gradient-to-r from-transparent via-amber-500/40 to-transparent"></div>
                
                {/* Верхняя строка */}
                <p className="font-cinzel text-3xl uppercase tracking-widest text-amber-200"
                   style={{ 
                     textShadow: 'drop-shadow(0 0 15px rgba(168, 85, 247, 0.4))',
                     color: 'rgba(251, 191, 36, 0.9)'
                   }}>
                  {t('app.welcome_top')}
                </p>
                
                {/* Центральная линия */}
                <div className="w-64 h-px bg-gradient-to-r from-transparent via-amber-500/40 to-transparent"></div>
                
                {/* Центральная строка */}
                <p className="font-cinzel text-4xl uppercase tracking-widest text-purple-300"
                   style={{ 
                     textShadow: 'drop-shadow(0 0 20px rgba(99, 102, 241, 0.4))',
                     color: 'rgba(196, 181, 253, 0.9)'
                   }}>
                  {t('app.welcome_bottom')}
                </p>
                
                {/* Нижняя линия */}
                <div className="w-48 h-px bg-gradient-to-r from-transparent via-amber-500/40 to-transparent"></div>
                
                {/* Подзаголовок */}
                <p className="font-cormorant italic text-lg text-purple-200/50 tracking-wide mt-4 text-center">
                  {t('app.welcome_sub')}
                </p>
              </div>
            </motion.div>
          )}

          {/* Рендерим сообщения только если массив не пустой */}
          {messages.length > 0 && messages.map((msg) => (
            <motion.div
              key={msg.id}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0  }}
              transition={{ duration: 0.3, ease: 'easeOut' }}
              className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-[78%] font-body ${msg.role === 'user' ? 'bubble-user' : 'bubble-assistant'}`}
                data-emotion={msg.role === 'assistant' ? msg.emotion : undefined}
              >
                {/* Бейдж эмоции — цвет задаётся через data-emotion в CSS */}
                {msg.role === 'assistant' && msg.emotion && (
                  <div
                    className="emotion-badge"
                    data-emotion={msg.emotion}
                  >
                    ✦ {t(`emotions.${msg.emotion}`)}
                  </div>
                )}
                <MessageText 
                  text={msg.text ?? ""} 
                  className="message-text whitespace-pre-wrap" 
                  isAssistant={msg.role === 'assistant'}
                  isNew={msg.isNew}
                  typewriterSpeed={25}
                  onCharTyped={msg.role === 'assistant' && msg.isNew ? scrollToBottomRAF : undefined}
                />
              </div>
            </motion.div>
          ))}

        {/* Индикатор загрузки — «кукла думает» */}
        {isLoading && (
          <motion.div
            key="global-loader"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{    opacity: 0 }}
            className="flex justify-start"
          >
            <div className="bubble-assistant">
              <ThinkingDots />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      <div ref={bottomRef} />
    </div>

    {/* Поле ввода */}
    <div className="px-6 py-4 border-t border-shadow-border">
      <div className="flex gap-3 items-end">
        <textarea
          value={inputValue}
          onChange={(e) => onInputChange(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={t('app.placeholder')}
          rows={2}
          disabled={isLoading}
          className="flex-1 p-4 bg-white/5 border border-white/10 rounded-xl font-body text-white/80 placeholder-white/40 focus:outline-none focus:border-amber-200/40 focus:bg-white/10 transition-all resize-none"
        />
        <button
          onClick={onSend}
          disabled={isLoading || !inputValue.trim()}
          className={`
            px-5 py-3 rounded-xl font-ui text-sm font-bold tracking-wider uppercase
            transition-all whitespace-nowrap relative overflow-hidden
            ${inputValue.trim() && !isLoading 
              ? 'bg-gradient-to-br from-purple-600/20 via-fuchsia-500/10 to-amber-400/20 text-amber-200 border border-amber-200/40 shadow-[0_0_15px_rgba(251,191,36,0.2)]' 
              : 'bg-white/5 text-shadow-accent/60 border border-white/5 opacity-30'
            }
          `}
          style={
            inputValue.trim() && !isLoading ? {
              transition: 'all 0.5s ease-in-out',
              boxShadow: '0 0 25px rgba(251, 191, 36, 0.3), 0 0 40px rgba(168, 85, 247, 0.3), inset 0 0 20px rgba(168, 85, 247, 0.1)',
            } : {
              transition: 'all 0.5s ease-in-out'
            }
          }
        >
          {isLoading ? (
            <motion.div
              animate={{ rotate: 360 }}
              transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
              className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full"
            />
          ) : (
            <div className="flex items-center gap-2">
              <motion.span
                animate={inputValue.trim() && !isLoading ? {
                  textShadow: [
                    '0 0 15px rgba(251, 191, 36, 0.9), 0 0 25px rgba(168, 85, 247, 0.7)',
                    '0 0 20px rgba(251, 191, 36, 1), 0 0 35px rgba(168, 85, 247, 0.9)',
                    '0 0 15px rgba(251, 191, 36, 0.9), 0 0 25px rgba(168, 85, 247, 0.7)'
                  ]
                } : {}}
                transition={{ duration: 2, repeat: Infinity }}
              >
                {t('app.send')}
              </motion.span>
              <motion.div
                animate={inputValue.trim() && !isLoading ? {
                  scale: [1, 1.1, 1],
                  opacity: [0.8, 1, 0.8],
                  filter: ['brightness(1)', 'brightness(1.2)', 'brightness(1)']
                } : {
                  scale: 1,
                  opacity: 0.3,
                  filter: 'brightness(0.6)'
                }}
                transition={{ 
                  duration: inputValue.trim() && !isLoading ? 1.5 : 0.3, 
                  repeat: inputValue.trim() && !isLoading ? Infinity : 0 
                }}
              >
                <Send className="w-4 h-4" />
              </motion.div>
            </div>
          )}
        </button>
      </div>
      <p className="text-purple-200/40 font-ui text-[11px] mt-2 text-center font-medium tracking-wide">
        {t('app.keyboardHint')}
      </p>
    </div>
  </div>
)}

/** Анимированные точки «печатает...» */
function ThinkingDots() {
  return (
    <div className="flex gap-1.5 items-center py-1">
      {[0, 1, 2].map((i) => (
        <motion.div
          key={i}
          className="w-2 h-2 rounded-full bg-shadow-accent/60"
          initial={{ opacity: 0.3, scale: 0.8 }}
          animate={{ opacity: [0.3, 1, 0.3], scale: [0.8, 1.1, 0.8] }}
          transition={{ duration: 1.2, repeat: Infinity, delay: i * 0.2 }}
        />
      ))}
    </div>
  )
}