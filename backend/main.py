"""
main.py — Точка входа FastAPI приложения Shadow Milk Cookie.
"""

from contextlib import asynccontextmanager
from fastapi import FastAPI, Depends
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, field_validator, Field
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from database import init_db, get_session, Message
from llm_service import get_llm_response
import os

# CORS настройки из переменных окружения
# Origins читаются из .env: ALLOWED_ORIGINS=http://localhost:5173,https://example.com
ALLOWED_ORIGINS = [
    o.strip() for o in
    os.getenv("ALLOWED_ORIGINS", "http://localhost:5173").split(",")
    if o.strip()
]


# ──────────────────────────────────────────────────────────────────────────────
# Lifecycle: создаём таблицы при старте
# ──────────────────────────────────────────────────────────────────────────────
@asynccontextmanager
async def lifespan(app: FastAPI):
    await init_db()
    yield


app = FastAPI(
    title="Shadow Milk Cookie API",
    description="Кукольный театр в API-формате",
    lifespan=lifespan,
)

# CORS — разрешаем фронту обращаться к бэкенду
app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ──────────────────────────────────────────────────────────────────────────────
# Схемы запроса/ответа
# ──────────────────────────────────────────────────────────────────────────────
class ChatRequest(BaseModel):
    message: str = Field(..., max_length=2000, description="Сообщение пользователя")
    lng: str = Field(default="ru", pattern=r"^(ru|en)$", description="Язык ответа: 'ru' или 'en'")


class ChatResponse(BaseModel):
    text: str
    emotion: str  # "joy" | "smug" | "madness" | "boredom"


class HistoryMessage(BaseModel):
    role: str
    text: str
    emotion: str | None
    created_at: str


# ──────────────────────────────────────────────────────────────────────────────
# Эндпоинты
# ──────────────────────────────────────────────────────────────────────────────
@app.post("/chat", response_model=ChatResponse)
async def chat(
    body: ChatRequest,
    session: AsyncSession = Depends(get_session),
):
    """
    Главный эндпоинт.
    Сохраняет сообщение пользователя, получает ответ от LLM,
    сохраняет ответ ассистента и возвращает {text, emotion}.
    """
    # Достаём последние 20 сообщений для контекста (не грузим всю историю)
    result = await session.execute(
        select(Message).order_by(Message.created_at.desc()).limit(20)
    )
    recent = list(reversed(result.scalars().all()))

    # Формируем историю в формате OpenAI
    history = [{"role": m.role, "content": m.content} for m in recent]

    # Сохраняем сообщение пользователя
    user_msg = Message(role="user", content=body.message)
    session.add(user_msg)
    await session.commit()

    # Получаем ответ от LLM
    llm_result = await get_llm_response(body.message, history, body.lng)

    # Сохраняем ответ ассистента с эмоцией
    assistant_msg = Message(
        role="assistant",
        content=llm_result["text"],
        emotion=llm_result["emotion"],
    )
    session.add(assistant_msg)
    await session.commit()

    return ChatResponse(**llm_result)


@app.get("/history", response_model=list[HistoryMessage])
async def get_history(session: AsyncSession = Depends(get_session)):
    """Возвращает всю историю диалога для отображения при загрузке страницы."""
    result = await session.execute(
        select(Message).order_by(Message.created_at.asc())
    )
    messages = result.scalars().all()
    
    # Sanity check: всегда возвращаем массив, даже если история пуста
    return [
        HistoryMessage(
            role=m.role,
            text=m.content,
            emotion=m.emotion,
            created_at=m.created_at.isoformat(),
        )
        for m in messages
    ] if messages else []


@app.delete("/history")
async def clear_history(session: AsyncSession = Depends(get_session)):
    """Очищает историю диалога (кнопка 'завершить представление')."""
    await session.execute(Message.__table__.delete())
    await session.commit()
    return {"status": "История стёрта. Представление окончено."}


@app.get("/health")
async def health():
    return {"status": "ok", "character": "Shadow Milk Cookie"}