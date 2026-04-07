/**
 * App.tsx — Корневой компонент.
 * Компонует SpriteDisplay + ChatWindow, использует хук useChat.
 */

import './i18n' // Импорт конфигурации i18n
import { useTranslation } from 'react-i18next'
import { AnimatePresence, motion } from 'framer-motion'
import { SpriteDisplay } from './components/SpriteDisplay'
import { ChatWindow }    from './components/ChatWindow'
import { useChat }       from './hooks/useChat'
import { getEmotionBoxShadow } from './configs/emotionConfig'

export default function App() {
  const { t } = useTranslation()
  
  const {
    messages,
    currentEmotion,
    inputValue,
    isLoading,
    error,
    setInputValue,
    sendMessage,
    clearHistory,
  } = useChat()

  const emotionShadow = getEmotionBoxShadow(currentEmotion)

  return (
    <div className="min-h-screen bg-shadow-bg flex items-center justify-center p-4">
      {/* Фоновые декоративные элементы */}
      <BackgroundDecor />

      <div className="w-full max-w-5xl h-[85vh] flex gap-6 relative z-10">

        {/* Левая колонка: спрайт персонажа */}
        <div
          className="
            w-80 flex-shrink-0 flex flex-col justify-between
            bg-shadow-surface border border-shadow-border rounded-2xl
            shadow-puppet p-10
          "
        >
          {/* Верхний блок: Заголовок */}
          <div className="text-center">
            <h1 className="font-display text-shadow-gold text-3xl font-bold tracking-[0.2em] mb-2 text-center">
              SHADOW MILK
            </h1>
            <p className="font-ui text-shadow-muted text-lg tracking-wider uppercase opacity-60">
              {t('app.subtitle')}
            </p>
          </div>

          {/* Центральный блок: Спрайт */}
          <div className="flex items-center justify-center flex-1">
            <SpriteDisplay emotion={currentEmotion} />
          </div>

          {/* Нижний блок: Цитата */}
          <div className="text-center pb-12">
            <div className="bg-gradient-to-r from-transparent via-purple-500/30 to-transparent h-px w-full mb-6"></div>
            <p className="font-serif italic text-xl text-purple-100/60 leading-relaxed"
               style={{ 
                 textShadow: 'drop-shadow(0 0 10px rgba(168, 85, 247, 0.2))'
               }}>
              {t('app.quote')}
            </p>
          </div>
        </div>

        {/* Правая колонка: окно чата */}
        <div
          className="
            flex-1 bg-shadow-surface border border-shadow-border rounded-2xl
            shadow-puppet flex flex-col overflow-hidden
          "
          style={{
            boxShadow: emotionShadow,
            transition: 'box-shadow 0.8s ease',
          }}
        >
          <ChatWindow
            messages={messages}
            isLoading={isLoading}
            inputValue={inputValue}
            onInputChange={setInputValue}
            onSend={sendMessage}
            onClear={clearHistory}
          />
        </div>
      </div>

      {/* Уведомление об ошибке */}
      <AnimatePresence>
        {error && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0  }}
            exit={{    opacity: 0, y: 20  }}
            className="
              fixed bottom-6 left-1/2 -translate-x-1/2
              bg-red-950/80 border border-red-800/50 text-red-300
              font-ui text-sm px-6 py-3 rounded-xl backdrop-blur-sm
            "
          >
            {error}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

/** Фоновые SVG-декорации: паутина нитей */
function BackgroundDecor() {
  return (
    <div className="fixed inset-0 pointer-events-none overflow-hidden opacity-[0.03]">
      <svg width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">
        {/* Вертикальные нити кукольника */}
        {Array.from({ length: 20 }, (_, i) => (
          <line
            key={i}
            x1={`${(i + 1) * 5}%`} y1="0"
            x2={`${(i + 1) * 5}%`} y2="100%"
            stroke="#c9a227"
            strokeWidth="0.5"
            strokeDasharray="4,8"
          />
        ))}
      </svg>
    </div>
  )
}