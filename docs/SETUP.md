# Setup Guide — RAG Application

## Prerequisites

| Requirement | Version | Purpose |
|------------|---------|---------|
| Python | 3.10+ | Backend runtime |
| Node.js | 18+ | Frontend runtime |
| npm | 9+ | Package management |
| OpenAI API Key | — | Embeddings + LLM |
| Pinecone Account | — | Vector database |

---

## Step 1: Create Pinecone Index

1. Go to [Pinecone Console](https://app.pinecone.io/)
2. Create a new index:
   - **Name**: `rag-application`
   - **Dimensions**: `1536`
   - **Metric**: `cosine`
   - **Cloud**: Choose any (AWS us-east-1 recommended for free tier)
3. Copy your API key from the dashboard

---

## Step 2: Backend Setup

```bash
# Navigate to backend
cd backend

# Create Python virtual environment
python3 -m venv venv
source venv/bin/activate      # macOS/Linux
# venv\Scripts\activate       # Windows

# Install dependencies
pip install -r requirements.txt

# Configure environment variables
# Edit .env file with your actual keys:
```

Edit `backend/.env`:
```env
OPENAI_API_KEY=sk-your-actual-key
PINECONE_API_KEY=pcsk_your-actual-key
PINECONE_INDEX_NAME=rag-application
SECRET_KEY=generate-a-random-string-here
```

**Generate a secret key:**
```bash
python -c "import secrets; print(secrets.token_hex(32))"
```

**Start the backend:**
```bash
uvicorn app.main:app --reload --port 8000
```

Verify at: http://localhost:8000/health

You should see: `{"status":"healthy","version":"1.0.0",...}`

---

## Step 3: Frontend Setup

```bash
# Open a new terminal
cd frontend

# Install dependencies
npm install

# Start development server
npm run dev
```

Open: http://localhost:3000

---

## Step 4: Test the Application

1. **Register** — Create an account at `/register`
2. **Upload** — Go to `/upload`, drag-and-drop a PDF/TXT/DOCX file
3. **Wait** — Document status changes from "processing" → "completed"
4. **Chat** — Go to `/chat`, ask a question about your document
5. **History** — View past conversations at `/history`

---

## Troubleshooting

| Issue | Solution |
|-------|----------|
| `OPENAI_API_KEY` error | Check `.env` file has valid key |
| Pinecone connection error | Verify index name and API key |
| CORS error in browser | Make sure backend runs on port 8000 |
| File upload fails | Check file is PDF/TXT/DOCX and under 10MB |
| Empty chat responses | Upload and process at least one document first |

---

## Production Deployment (Optional)

### Backend (e.g., Railway / Render)
```bash
pip freeze > requirements.txt
# Deploy with: uvicorn app.main:app --host 0.0.0.0 --port $PORT
```

### Frontend (Vercel)
```bash
cd frontend
npx vercel deploy
```

Set `NEXT_PUBLIC_API_URL` to your deployed backend URL.
