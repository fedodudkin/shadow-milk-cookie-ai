/**
 * useChat.ts — Хук, инкапсулирующий всю логику чата.
 */

import { useState, useCallback, useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import axios from 'axios'
import type { ChatMessage } from '../components/ChatWindow'
import type { Emotion } from '../configs/emotionConfig'

// Строгие интерфейсы для API ответов
interface HistoryRecord {
  role: string
  text: string
  content?: string // Для совместимости со старой базой
  emotion?: string
  created_at: string
}

interface ChatResponse {
  text: string
  content?: string // Для совместимости со старым API
  emotion: Emotion
}

const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000'

export function useChat() {
  const { i18n } = useTranslation()
  const [messages,       setMessages]       = useState<ChatMessage[]>([])
  const [currentEmotion, setCurrentEmotion] = useState<Emotion>('smug')
  const [inputValue,     setInputValue]     = useState('')
  const [isLoading,      setIsLoading]      = useState(false)
  const [error,          setError]          = useState<string | null>(null)

  useEffect(() => {
    loadHistory()
  }, [])

  const loadHistory = async () => {
    try {
      const { data } = await axios.get<HistoryRecord[]>(`${API_BASE}/history`)

      const mapped: ChatMessage[] = data.map((m: HistoryRecord) => {
        // Страховка: бэкенд должен отдавать поле "text",
        // но на случай рассинхрона пробуем оба варианта
        const text = String(m.text ?? m.content ?? '').trim()

        return {
          id:      String(m.created_at) + m.role,
          role:    m.role as 'user' | 'assistant',
          text,
          emotion: m.emotion as Emotion | undefined,
          isNew:   false, // история никогда не анимируется typewriter'ом
        }
      })

      setMessages(mapped)

      const lastAssistant = [...mapped].reverse().find(m => m.role === 'assistant')
      if (lastAssistant?.emotion) {
        setCurrentEmotion(lastAssistant.emotion as Emotion)
      }
    } catch (e) {
      // История недоступна — начинаем с пустого чата
      // Молча продолжаем без истории
    }
  }

  const sendMessage = useCallback(async () => {
    const text = inputValue.trim()
    if (!text || isLoading) return

    const userMsg: ChatMessage = {
      id:    Date.now().toString(),
      role:  'user',
      text,
      isNew: true,
    }
    setMessages(prev => [...prev, userMsg])
    setInputValue('')
    setIsLoading(true)
    setError(null)

    try {
      const { data } = await axios.post<ChatResponse>(
        `${API_BASE}/chat`,
        { 
          message: text,
          lng: i18n.language.split('-')[0].toLowerCase() // 'ru-RU' → 'ru', 'en-US' → 'en'
        }
      )

      const assistantMsg: ChatMessage = {
        id:      Date.now().toString() + '_assistant',
        role:    'assistant',
        // Защита: гарантируем строку, даже если бэкенд вернул null/undefined
        text:    String(data.text ?? data.content ?? '').trim(),
        emotion: data.emotion ?? 'smug', // Защита: fallback эмоция
        isNew:   true,
      }

      // Сначала устанавливаем эмоцию для плавности анимации спрайта
      setCurrentEmotion(data.emotion)
      // Затем добавляем сообщение
      setMessages(prev => [...prev, assistantMsg])

    } catch (err: unknown) {
      const apiError = err as { response?: { data?: { detail?: string } } }
      setError(apiError.response?.data?.detail ?? 'Нити оборвались... Ошибка соединения.')
    } finally {
      setIsLoading(false)
    }
  }, [inputValue, isLoading, i18n.language])

  const clearHistory = async () => {
    try {
      await axios.delete(`${API_BASE}/history`)
      setMessages([])
      setCurrentEmotion('smug')
    } catch {
      setError('Не удалось завершить представление.')
    }
  }

  return {
    messages,
    currentEmotion,
    inputValue,
    isLoading,
    error,
    setInputValue,
    sendMessage,
    clearHistory,
  }
}