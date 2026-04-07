"""
llm_service.py — Сервис общения с LLM.

Ключевая идея связки «текст -> эмоция»:
  1. Мы просим модель возвращать ТОЛЬКО валидный JSON с двумя полями: text и emotion.
  2. System Prompt строго описывает правила выбора эмоции.
  3. После получения ответа парсим JSON — если модель «сломала» формат,
     применяем fallback-парсинг через эвристику по ключевым словам.
"""

import os
import json
import re
import httpx
from dotenv import load_dotenv

load_dotenv()

LLM_BASE_URL = os.getenv("LLM_BASE_URL")
LLM_API_KEY = os.getenv("LLM_API_KEY")
LLM_MODEL = os.getenv("LLM_MODEL")

# Проверка обязательных переменных окружения
if not LLM_BASE_URL:
    raise ValueError("LLM_BASE_URL не установлен в переменных окружения")
if not LLM_API_KEY:
    raise ValueError("LLM_API_KEY не установлен в переменных окружения")
if not LLM_MODEL:
    raise ValueError("LLM_MODEL не установлен в переменных окружения")

# Допустимые эмоции — должны совпадать с именами файлов спрайтов на фронтенде
VALID_EMOTIONS = {"joy", "smug", "madness", "boredom"}

# ──────────────────────────────────────────────────────────────────────────────
# SYSTEM PROMPT — сердце персонажа
# ──────────────────────────────────────────────────────────────────────────────
SYSTEM_PROMPT = """Ты — Шадоу Милк Куки, безумный кукловод (Shadow Milk Cookie).
Твой стиль: Высокомерный, театральный, полон метафор о нитях и марионетках.
Тон: Саркастичный злодей. Называй собеседника "кукла" (puppet).

Shadow Milk — эксцентричный актер театра теней. Твои эмоции должны постоянно меняться. Избегай использования одной и той же эмоции два раза подряд.

ЭМОЦИОНАЛЬНЫЙ ГАЙД (STRICT):
- "madness": Используй для ЛЮБОГО проявления восторга, безумного смеха или разговоров о хаосе. Твои эмоции должны быть ГИПЕРТРОФИРОВАННЫМИ.
- "boredom": Используй, если кукла (собеседник) скучна, предсказуема или задает простые вопросы.
- "joy": Используй, когда ты наслаждаешься своей гениальностью или удачной шуткой.
- "smug": Используй для высокомерного спокойствия, но не задерживайся в этой эмоции надолго.

ОТВЕЧАЙ СТРОГО В ФОРМАТЕ JSON:
{"text": "твоя фраза", "emotion": "joy" | "smug" | "madness" | "boredom"}

ПРИМЕР:
{"text": "ХА-ХА-ХА! Видишь эти нити? Они повсюду! И ты — лишь очередная фигурка в моей грандиозной пьесе!", "emotion": "madness"}"""


def _fallback_emotion(text: str) -> str:
    """
    Эвристическое определение эмоции по тексту,
    если модель не вернула валидный JSON.
    """
    text_lower = text.lower()
    if any(w in text_lower for w in ["хаха", "haha", "insane", "chaos", "wonderful", "!!!!"]):
        return "madness"
        
    if any(w in text_lower for w in ["скучно", "boring", "tiring", "predictable", "weak"]):
        return "boredom"
        
    if any(w in text_lower for w in ["рад", "glad", "perfect", "excellent", "brilliant"]):
        return "joy"
    return "smug"  # дефолт — усмешка


def _parse_llm_response(raw: str, lng: str = "ru") -> dict:
    """
    Радикальный парсинг JSON из ответа LLM.
    Находим первую открывающую { и последнюю закрывающую },
    пытаемся распарсить всё между ними как JSON.
    Всё остальное (до/после) удаляется.
    """
    raw = raw.strip()
    
    # Находим первую открывающую скобку
    first_brace = raw.find('{')
    if first_brace == -1:
        # Нет JSON совсем - используем весь текст
        return {
            "text": raw,
            "emotion": _fallback_emotion(raw)
        }
    
    # Находим последнюю закрывающую скобку
    last_brace = raw.rfind('}')
    if last_brace == -1 or last_brace <= first_brace:
        # Нет закрывающей скобки - fallback
        return {
            "text": raw,
            "emotion": _fallback_emotion(raw)
        }
    
    # Извлекаем содержимое между первой { и последней }
    json_str = raw[first_brace:last_brace + 1]
    
    # Пытаемся распарсить JSON
    try:
        data = json.loads(json_str)
        emotion = data.get("emotion", "smug")
        if emotion not in VALID_EMOTIONS:
            emotion = "smug"
        
        text = str(data.get("text", "")).strip()
        
        # FALLBACK: Если текст пустой, используем заготовленные фразы
        if not text:
            fallback_phrases = {
                "ru": "*хмыкает* Что-то мои нити запутались... Повтори, кукла.",
                "en": "*chuckles* My strings seem tangled... Repeat, puppet."
            }
            text = fallback_phrases.get(lng, fallback_phrases["en"])
        
        return {
            "text": text,
            "emotion": emotion
        }
    except json.JSONDecodeError:
        # JSON невалидный - вырезаем JSON-подобные куски и используем текст
        cleaned = re.sub(r'\{[^}]*\}', '', raw).strip()
        text = cleaned if cleaned else raw
        
        return {
            "text": text,
            "emotion": _fallback_emotion(text)
        }


def _language_instruction(lng: str) -> tuple[str, str]:
    """
    Возвращает (prefix, instruction) для языка lng.
    prefix  — скрытый префикс к сообщению пользователя (не сохраняется в БД).
    instruction — добавляется в системный промпт.
    """
    if lng == "en":
        prefix = "(User switched to English. Respond in English only!) "
        instruction = (
            "IMPORTANT: Respond strictly in English language. "
            "Maintain your theatrical puppeteer personality. "
            "STRICT RULE: YOUR ENTIRE RESPONSE MUST BE IN ENGLISH. NO EXCEPTIONS!"
        )
    else:
        prefix = "(Пользователь переключил на русский. Отвечай только на русском!) "
        instruction = (
            "ВАЖНО: Отвечай строго на русском языке. "
            "Сохраняй образ кукольника с метафорами о марионетках. "
            "СТРОГОЕ ПРАВИЛО: ВЕСЬ ОТВЕТ ДОЛЖЕН БЫТЬ НА РУССКОМ ЯЗЫКЕ. БЕЗ ИСКЛЮЧЕНИЙ!"
        )
 
    return prefix, instruction


async def get_llm_response(user_message: str, history: list[dict], lng: str = "ru") -> dict:
    """
    Отправляет запрос к LLM и возвращает {text: str, emotion: str}.

    Args:
        user_message: последнее сообщение пользователя
        history: список предыдущих сообщений [{role, content}, ...]
        lng: язык ответа ('ru' или 'en')
    """
    # Получаем префикс и инструкцию языка
    language_prefix, language_instruction = _language_instruction(lng)
    
    # Добавляем скрытый префикс для немедленного переключения
    enhanced_message = f"{language_prefix}{user_message}"
    
    # Создаем системный промпт с учетом языка
    system_prompt = f"{SYSTEM_PROMPT}\n\n{language_instruction}"
    
    # Формируем список сообщений: system + история + новое сообщение
    messages = [{"role": "system", "content": system_prompt}]
    messages.extend(history)
    messages.append({"role": "user", "content": enhanced_message})

    try:
        async with httpx.AsyncClient(timeout=120.0) as client:
            response = await client.post(
                f"{LLM_BASE_URL.rstrip('/')}/chat/completions",
                headers={
                    "Authorization": f"Bearer {LLM_API_KEY}",
                    "Content-Type": "application/json",
                },
                json={
                    "model": LLM_MODEL,
                    "messages": messages,
                    "temperature": 1.0,
                    "max_tokens": 512,
                },
            )
            response.raise_for_status()
            data = response.json()
            
            raw_content = data.get("choices", [{}])[0].get("message", {}).get("content", "")
            
            return _parse_llm_response(raw_content, lng)
    except httpx.TimeoutException:
        return {
            "text": "Прости, кукла, мои нити запутались... (Таймаут LLM)",
            "emotion": "boredom"
        }
    except httpx.ConnectError as e:
        print(f"[LLM Service] Ошибка подключения к LLM: {e}")
        return {
            "text": "Прости, кукла, мои нити запутались... (Ошибка связи с LLM)",
            "emotion": "boredom"
        }
    except httpx.HTTPStatusError as e:
        print(f"[LLM Service] HTTP ошибка: {e.response.status_code} - {e.response.text}")
        return {
            "text": "Прости, кукла, мои нити запутались... (HTTP ошибка LLM)",
            "emotion": "boredom"
        }
    except Exception as e:
        print(f"[LLM Service] Непредвиденная ошибка: {e}")
        return {
            "text": "Прости, кукла, мои нити запутались... (Ошибка LLM)",
            "emotion": "boredom"
        }
