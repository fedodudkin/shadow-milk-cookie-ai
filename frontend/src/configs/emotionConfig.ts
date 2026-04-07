/**
 * emotionConfig.ts
 *
 * Центральная конфигурация эмоций персонажа.
 * Содержит метаданные для всех эмоций: цвета свечения и метки.
 *
 * Используется в:
 * - SpriteDisplay.tsx — для отображения спрайтов и эффектов свечения
 * - App.tsx — для динамических теней в зависимости от эмоции
 */

// Типы эмоций — должны совпадать с бэкендом
export type Emotion = 'joy' | 'smug' | 'madness' | 'boredom'

// Метаданные для каждой эмоции
export interface EmotionMeta {
  glow: string        // Основное свечение (drop-shadow)
  glowStrong: string  // Усиленное свечение (для эллипса под спрайтом)
  glowWeak: string     // Слабое свечение (вторичный эффект)
  label: string       // Ключ для i18n
}

export const EMOTION_META: Record<Emotion, EmotionMeta> = {
  joy: {
    glow: 'rgba(250, 204, 21, 0.3)',
    glowStrong: 'rgba(250, 204, 21, 0.5)',
    glowWeak: 'rgba(250, 204, 21, 0.2)',
    label: 'emotions.joy',
  },
  smug: {
    glow: 'rgba(124, 58, 237, 0.4)',
    glowStrong: 'rgba(124, 58, 237, 0.5)',
    glowWeak: 'rgba(124, 58, 237, 0.3)',
    label: 'emotions.smug',
  },
  madness: {
    glow: 'rgba(239, 68, 68, 0.35)',
    glowStrong: 'rgba(239, 68, 68, 0.45)',
    glowWeak: 'rgba(239, 68, 68, 0.25)',
    label: 'emotions.madness',
  },
  boredom: {
    glow: 'rgba(100, 116, 139, 0.3)',
    glowStrong: 'rgba(100, 116, 139, 0.4)',
    glowWeak: 'rgba(100, 116, 139, 0.2)',
    label: 'emotions.boredom',
  },
}

// CSS box-shadow значения для использования в App.tsx
export const getEmotionBoxShadow = (emotion: Emotion): string => {
  switch (emotion) {
    case 'joy':
      return '0 0 30px rgba(250, 204, 21, 0.25), 0 0 60px rgba(250, 204, 21, 0.08)'
    case 'smug':
      return '0 0 30px rgba(168, 85, 247, 0.3), 0 0 60px rgba(168, 85, 247, 0.1)'
    case 'madness':
      return '0 0 35px rgba(239, 68, 68, 0.35), 0 0 70px rgba(239, 68, 68, 0.15)'
    case 'boredom':
      return '0 0 20px rgba(148, 163, 184, 0.2), 0 0 40px rgba(148, 163, 184, 0.05)'
    default:
      return '0 0 20px rgba(124, 58, 237, 0.2), 0 0 40px rgba(124, 58, 237, 0.05)'
  }
}
