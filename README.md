# 🧠 RAG Application — AI-Powered Document Q&A

A full-stack **Retrieval-Augmented Generation (RAG)** application that lets users upload documents, ask natural language questions, and receive AI-generated answers grounded in their uploaded content.

> **Final Year Engineering Project** — Demonstrating end-to-end RAG pipeline with production-grade architecture.

---

## 🏗️ Tech Stack

| Layer | Technology |
|---|---|
| **Backend** | Python, FastAPI, SQLAlchemy, LangChain |
| **Frontend** | Next.js 15, React 19, TypeScript, Tailwind CSS |
| **AI/ML** | OpenAI (GPT-4o-mini + text-embedding-3-small) |
| **Vector DB** | Pinecone |
| **Relational DB** | SQLite |
| **Auth** | JWT (JSON Web Tokens) + bcrypt |

---

## 📐 System Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                     FRONTEND (Next.js)                          │
│   Login │ Register │ Dashboard │ Upload │ Chat │ History        │
└───────────────────────────┬─────────────────────────────────────┘
                            │ REST API + SSE Streaming
┌───────────────────────────▼─────────────────────────────────────┐
│                    BACKEND (FastAPI)                             │
│   Auth │ Documents │ RAG Pipeline │ Chat │ History              │
├────────────┬──────────────────┬──────────────────────────────────┤
│  SQLite    │   Pinecone       │   OpenAI API                    │
│ (metadata) │ (vector search)  │ (embed + generate)              │
└────────────┴──────────────────┴──────────────────────────────────┘
```

### Data Flow

1. **Upload** → Extract text (PDF/DOCX/TXT) → Chunk (1000 chars, 200 overlap) → Embed via OpenAI → Store in Pinecone
2. **Query** → Embed question → Similarity search (top-5) → Build context prompt → GPT-4o-mini generates answer → Stream to frontend

---

## 🚀 Quick Start

### Prerequisites

- **Python 3.10+**
- **Node.js 18+** and npm
- **OpenAI API Key** — [Get one](https://platform.openai.com/api-keys)
- **Pinecone Account** — [Sign up](https://www.pinecone.io/) (free tier works)

### 1. Clone & Setup Backend

```bash
cd backend

# Create virtual environment
python -m venv venv
source venv/bin/activate  # macOS/Linux

# Install dependencies
pip install -r requirements.txt

# Configure environment
cp .env .env.local  # Edit with your API keys
```

Edit `backend/.env` with your keys:
```
OPENAI_API_KEY=sk-...
PINECONE_API_KEY=pcsk_...
PINECONE_INDEX_NAME=rag-application
SECRET_KEY=your-random-secret-key
```

> **Pinecone Setup**: Create an index named `rag-application` with dimension `1536` and `cosine` metric in the Pinecone console.

```bash
# Run the backend
uvicorn app.main:app --reload --port 8000
```

### 2. Setup Frontend

```bash
cd frontend

# Install dependencies
npm install

# Run the frontend
npm run dev
```

### 3. Open the App

Visit **http://localhost:3000** — Register an account, upload documents, and start chatting!

---

## 📁 Project Structure

```
├── backend/
│   ├── app/
│   │   ├── main.py              # FastAPI entry point
│   │   ├── config.py            # Environment configuration
│   │   ├── database.py          # SQLite setup
│   │   ├── models.py            # ORM models (5 tables)
│   │   ├── schemas.py           # Request/response schemas
│   │   ├── auth/                # JWT authentication
│   │   ├── documents/           # Upload, process, embed
│   │   └── chat/                # RAG pipeline + streaming
│   ├── requirements.txt
│   └── .env
├── frontend/
│   ├── src/
│   │   ├── app/                 # Next.js pages
│   │   ├── components/          # Reusable components
│   │   └── lib/                 # API client + auth utils
│   └── package.json
├── docs/                        # Documentation
└── README.md
```

---

## 📚 API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/auth/register` | Register new user |
| POST | `/auth/login` | Login, get JWT |
| GET | `/auth/me` | Get current user |
| POST | `/documents/upload` | Upload document |
| GET | `/documents/list` | List user's documents |
| DELETE | `/documents/{id}` | Delete document |
| POST | `/chat/query` | RAG query (streaming) |
| POST | `/chat/sessions` | Create chat session |
| GET | `/chat/history` | List chat sessions |
| GET | `/chat/history/{id}` | Get session messages |
| GET | `/health` | Health check |

---

## 🧠 Why RAG?

| Feature | Pure LLM | RAG-Enhanced |
|---------|----------|--------------|
| Private data access | ❌ | ✅ |
| Source attribution | ❌ | ✅ |
| Hallucination control | Low | High |
| Up-to-date answers | ❌ | ✅ |
| Cost efficiency | Expensive (fine-tuning) | Affordable |

---

## 🔐 Security

- JWT token authentication with bcrypt password hashing
- API keys stored in `.env` (never committed)
- File upload validation (type + size limits)
- User-namespaced vector isolation in Pinecone
- Prompt injection prevention via system prompt design
- CORS restricted to frontend origin

---

## 📄 Documentation

- [Architecture Guide](docs/ARCHITECTURE.md)
- [API Documentation](docs/API_DOCS.md)
- [Setup Guide](docs/SETUP.md)
- [Viva Q&A Guide](docs/VIVA_QA.md)

---

## 📜 License

This project is created as a Final Year Engineering Project for academic purposes.
