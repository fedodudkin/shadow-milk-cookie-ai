# 🐳 Shadow Milk Cookie Theater - Docker Deployment

Complete Docker setup guide for the Shadow Milk Cookie Interactive Theater project.

---

## � Requirements

- **Docker** and **Docker Compose**
- **Node.js 18+** (for local development)
- **Python 3.11+** (for local development)

---

## 🚀 Quick Start

```bash
# Clone the repository
git clone <repository-url>
cd shadow-milk-cookie

# Start all services
docker-compose up --build
```

The application will be available at:
- **Frontend**: http://localhost:5173
- **Backend**: http://localhost:8000
- **API Docs**: http://localhost:8000/docs

---

## 📁 Project Structure

```
shadow-milk-cookie/
├── backend/
│   ├── Dockerfile          # FastAPI Docker configuration
│   ├── requirements.txt     # Python dependencies
│   └── main.py           # FastAPI application
├── frontend/
│   ├── Dockerfile          # Vite Docker configuration
│   ├── package.json        # Node.js dependencies
│   └── vite.config.ts     # Vite configuration
├── docker-compose.yml      # Services orchestration
├── .env.example           # Environment variables template
└── .dockerignore          # Docker exclusions
```

---

## ⚙️ Environment Variables

Create a `.env` file in the project root using `.env.example` as template:

```env
# Backend Configuration
DATABASE_URL=sqlite+aiosqlite:///./data/shadow_milk.db
LLM_BASE_URL=http://localhost:11434/v1
LLM_API_KEY=ollama
LLM_MODEL=gemma2:2b

# Frontend Configuration
VITE_API_BASE_URL=http://localhost:8000

# CORS Configuration (comma-separated origins)
ALLOWED_ORIGINS=http://localhost:5173,http://localhost:3000

# Alternative for OpenAI (comment out above and uncomment these)
# DATABASE_URL=sqlite+aiosqlite:///./data/shadow_milk.db
# LLM_BASE_URL=https://api.openai.com/v1
# LLM_API_KEY=your_openai_api_key_here
# LLM_MODEL=gpt-3.5-turbo
# VITE_API_BASE_URL=http://localhost:8000
# ALLOWED_ORIGINS=http://localhost:5173,http://localhost:3000
```

⚠️ **Note for Windows/macOS users**: If Ollama runs locally on your host machine (outside Docker), use `http://docker.internal:11434/v1` as `LLM_BASE_URL` to allow the backend container to reach the service on the host.

---

## 🗄️ Database Volume

SQLite database is persisted in the `data` volume:
- **Container path**: `/app/data`
- **Host path**: `./data` (created automatically)

This ensures message history persistence between container restarts.

---

## 🔧 Development

### Backend Only
```bash
# Start backend only
docker-compose up --build backend

# Or run locally
cd backend
pip install -r requirements.txt
uvicorn main:app --reload --host 0.0.0.0 --port 8000
```

### Frontend Only
```bash
# Start frontend only
docker-compose up --build frontend

# Or run locally
cd frontend
npm install
npm run dev
```

---

## 📦 Building Images

```bash
# Build backend only
docker build -t shadow-milk-backend ./backend

# Build frontend only
docker build -t shadow-milk-frontend ./frontend

# Build all via docker-compose
docker-compose build
```

---

## 🐛 Debugging

### View Logs
```bash
# All services logs
docker-compose logs

# Specific service logs
docker-compose logs backend
docker-compose logs frontend
```

### Restart Services
```bash
# Restart all
docker-compose restart

# Restart specific service
docker-compose restart backend
docker-compose restart frontend
```

---

## ⛔ Shutdown

```bash
# Stop all services
docker-compose down

# Stop and remove volumes (data loss!)
docker-compose down -v
```

---

## 🌐 API Proxying

Vite is configured to proxy requests to the backend:
- Requests `/api/*` are forwarded to `http://localhost:8000`
- This allows the frontend to work with the backend through a single port (5173)

---

## 📝 Hot Reload

Frontend is configured for hot reload in Docker:
- `usePolling: true` in `vite.config.ts`
- Source code mounted via volume
- Automatic reload on file changes

---

## 🏥 Health Check

Backend includes health check:
- Endpoint: `/health`
- Check every 30 seconds
- Automatic restart on failure

---

## 🐛 Troubleshooting

### Issue: Infinite loading
**Symptoms**: Loading indicator doesn't disappear, no backend errors in logs.
**Solution**: 
- Check if model is downloaded: `ollama pull gemma2:2b`
- Check API availability: `curl http://localhost:11434/api/tags`
- View logs: `docker-compose logs backend`

### Issue: `undefined` errors in interface
**Symptoms**: Text "undefined" appears in messages.
**Solution**:
- Clear browser cache (Ctrl+F5)
- Ensure correct URLs in `.env` file
- Check backend logs for parsing errors

### Issue: Database permissions error
**Symptoms**: `sqlite3.OperationalError: attempt to write a readonly database` in logs.
**Solution**:
- Ensure `data/` folder exists before starting: `mkdir data`
- Check folder permissions: `chmod 755 data`

### Issue: Container can't reach Ollama
**Symptoms**: `Connection refused` or `timeout` in logs.
**Solution**:
- Use `http://docker.internal:11434/v1` instead of `localhost:11434/v1` for Windows/macOS
- Ensure Ollama is running: `ollama list`

### Issue: Language switching visual bugs
**Symptoms**: Interface elements don't update correctly after language change.
**Solution**:
- Clear browser cache and localStorage
- Perform hard refresh (Ctrl+F5)
- Check browser console for localization errors

---

## 📚 Additional Documentation

For project overview and features, see the main README:

📖 **[README.md](./README.md)** - Project overview and features

---

*The show must go on! 🎭*

