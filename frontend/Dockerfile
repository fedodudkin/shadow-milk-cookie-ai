# Frontend Dockerfile - Vite + React
FROM node:18-alpine

# Устанавливаем рабочую директорию
WORKDIR /app

# Копируем package.json и package-lock.json
COPY package*.json ./

# Устанавливаем зависимости
RUN npm ci

# Копируем исходный код
COPY . .

# Пробрасываем порт 5173
EXPOSE 5173

# Запускаем приложение с polling для разработки
CMD ["npm", "run", "dev", "--", "--host", "0.0.0.0"]
