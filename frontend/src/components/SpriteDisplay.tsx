/**
 * SpriteDisplay.tsx
 *
 * Компонент отображения спрайта персонажа.
 *
 * КАК РАБОТАЕТ СВЯЗКА «текст ответа -> смена эмоции»:
 *   1. Бэкенд возвращает JSON: { text: "...", emotion: "smug" }
 *   2. App.tsx сохраняет `emotion` в стейт `currentEmotion`
 *   3. SpriteDisplay получает `emotion` как пропс
 *   4. AnimatePresence следит за изменением `emotion`
 *   5. При смене — старый спрайт плавно исчезает (exit), новый появляется (animate)
 *   6. key={emotion} — это критично! Без смены key Framer Motion не знает,
 *      что нужно запустить анимацию перехода.
 *
 * СТРУКТУРА ФАЙЛОВ СПРАЙТОВ:
 *   src/assets/sprites/
 *     ├── joy.png
 *     ├── smug.png
 *     ├── madness.png
 *     └── boredom.png
 */

import { AnimatePresence, motion } from 'framer-motion'
import { useTranslation } from 'react-i18next'
import { EMOTION_META, type Emotion } from '../configs/emotionConfig'

// Динамический импорт спрайтов — Vite корректно обрабатывает glob
const spriteModules = import.meta.glob<{ default: string }>(
  '../assets/sprites/*.png',
  { eager: true }
)

function getSpriteUrl(emotion: Emotion): string {
  const key = `../assets/sprites/${emotion}.png`
  return spriteModules[key]?.default ?? ''
}

interface SpriteDisplayProps {
  emotion: Emotion
}

export function SpriteDisplay({ emotion }: SpriteDisplayProps) {
  const { t } = useTranslation()
  const meta = EMOTION_META[emotion]
  const spriteUrl = getSpriteUrl(emotion)

  return (
    <div className="relative flex flex-col items-center gap-6 select-none p-8">
      {/* Эллиптическое свечение под спрайтом - эффект сцены */}
      <div 
        className="absolute w-96 h-32 rounded-full blur-3xl opacity-30"
        style={{
          background: `radial-gradient(ellipse at center, ${meta.glowStrong}, transparent)`,
          top: '60%',
          left: '50%',
          transform: 'translate(-50%, -50%)',
          zIndex: -1,
        }}
      />
      
      {/* Контейнер спрайта с динамической подсветкой */}
      <div
        className="relative w-72 h-72 flex items-center justify-center"
        style={{
          filter: `drop-shadow(0 0 32px ${meta.glow}) drop-shadow(0 0 64px ${meta.glowWeak})`,
          transition: 'filter 1.2s ease',
        }}
      >
        {/* Слой движения - отдельный от изображения */}
        <AnimatePresence mode="wait">
          <motion.div
            key={emotion}
            initial={{ opacity: 0, scale: 0.9, y: 20, filter: 'blur(10px)' }}
            animate={{ opacity: 1, scale: 1, y: 0, filter: 'blur(0px)' }}
            exit={{ opacity: 0, scale: 0.9, y: -20, filter: 'blur(10px)' }}
            transition={{ duration: 0.5, ease: "circOut" }}
            className="w-full h-full flex items-center justify-center"
          >
            <div className="animate-float w-full h-full flex items-center justify-center">
              <img
                src={spriteUrl}
                alt={`Shadow Milk Cookie — ${t(`emotions.${emotion}`)}`}
                className="w-full h-full object-contain"
              />
            </div>
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Подпись эмоции */}
      <AnimatePresence mode="wait">
        <motion.span
          key={emotion}
          className="text-shadow-muted font-ui text-lg font-medium tracking-widest uppercase"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{    opacity: 0 }}
          transition={{ duration: 0.25 }}
        >
          {t(`emotions.${emotion}`)}
        </motion.span>
      </AnimatePresence>
    </div>
  )
}