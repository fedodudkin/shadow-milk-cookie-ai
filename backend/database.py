"""
database.py — Настройка базы данных и модели.
Используем асинхронный SQLite через aiosqlite для неблокирующих операций.
"""

from datetime import datetime
from sqlalchemy import String, Text, DateTime
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column
from sqlalchemy.ext.asyncio import AsyncSession, create_async_engine, async_sessionmaker
from dotenv import load_dotenv
import os

load_dotenv()

DATABASE_URL = os.getenv("DATABASE_URL")

# Проверка обязательной переменной окружения
if not DATABASE_URL:
    raise ValueError("DATABASE_URL is not set in environment variables")

# Создаём асинхронный движок SQLite
engine = create_async_engine(DATABASE_URL, echo=False)

# Фабрика сессий — используется в эндпоинтах как зависимость FastAPI
AsyncSessionLocal = async_sessionmaker(engine, expire_on_commit=False)


class Base(DeclarativeBase):
    pass


class Message(Base):
    """Модель одного сообщения в диалоге."""
    __tablename__ = "messages"

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)
    # "user" или "assistant"
    role: Mapped[str] = mapped_column(String(16), nullable=False)
    # Текст сообщения
    content: Mapped[str] = mapped_column(Text, nullable=False)
    # Эмоция — только для роли "assistant"
    emotion: Mapped[str | None] = mapped_column(String(32), nullable=True)
    # Время создания
    created_at: Mapped[datetime] = mapped_column(
        DateTime, default=datetime.utcnow, nullable=False
    )


async def init_db():
    """Создаёт таблицы при первом запуске приложения."""
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)


async def get_session() -> AsyncSession:
    """Генератор сессий для Dependency Injection в FastAPI."""
    async with AsyncSessionLocal() as session:
        yield session