# System Architecture — RAG Application

## 1. High-Level Overview

This application implements a **Retrieval-Augmented Generation (RAG)** architecture that combines vector similarity search with Large Language Models to provide accurate, source-grounded answers from uploaded documents.

### Architecture Layers

```
┌──────────────────────────────────────────────────────────────┐
│                   PRESENTATION LAYER                          │
│         Next.js 15 (App Router + React 19)                   │
│   Pages: Login, Register, Dashboard, Upload, Chat, History   │
│   Features: SSE Streaming, Drag-Drop, JWT Auth, Zinc Theme   │
│   Styling: Tailwind CSS + Lucide Icons                       │
├──────────────────────────────────────────────────────────────┤
│                     API LAYER                                 │
│              FastAPI (Python 3.10+)                           │
│   Routers: /auth, /documents, /chat, /health                │
│   Middleware: CORS, JWT Validation                           │
├──────────────────────────────────────────────────────────────┤
│                   SERVICE LAYER                               │
│   Auth Service   │ Document Processor │ RAG Pipeline         │
│   (JWT + bcrypt) │ (Extract + Chunk)  │ (Embed + Generate)   │
├─────────────┬────────────────────┬───────────────────────────┤
│  DATA LAYER │                    │                           │
│   SQLite    │     Pinecone       │      OpenAI              │
│  (metadata, │  (1536-dim vectors │   (text-embedding-       │
│   users,    │   with metadata    │    3-small + GPT-4o-     │
│   history)  │   per namespace)   │    mini)                 │
└─────────────┴────────────────────┴───────────────────────────┘
```

## 2. RAG Pipeline — Detailed Flow

### Document Ingestion

```
Upload (PDF/TXT/DOCX)
    │
    ▼
Text Extraction (PyPDF / python-docx / plain read)
    │
    ▼
Chunking (RecursiveCharacterTextSplitter)
    ├── chunk_size: 1000 characters
    ├── overlap: 200 characters
    └── separators: ["\n\n", "\n", ". ", " ", ""]
    │
    ▼
Embedding Generation (text-embedding-3-small → 1536 dimensions)
    │
    ▼
Vector Storage (Pinecone, namespace: user_{id})
    │
    ▼
Metadata Storage (SQLite: document + chunk records)
```

### Query Pipeline

```
User Question
    │
    ▼
Query Embedding (text-embedding-3-small)
    │
    ▼
Vector Similarity Search (Pinecone, top_k=5, cosine)
    │
    ▼
Context Assembly (retrieved chunks + metadata)
    │
    ▼
Prompt Construction (system prompt + context + question)
    │
    ▼
LLM Generation (GPT-4o-mini, temperature=0.3, streaming)
    │
    ▼
Response Streaming (SSE to frontend)
    │
    ▼
History Persistence (SQLite: message + sources)
```

## 3. Chunking Strategy Rationale

| Parameter | Value | Reasoning |
|-----------|-------|-----------|
| Chunk Size | 1000 chars | Balances context richness with embedding quality. Too small → missing context. Too large → diluted relevance. |
| Overlap | 200 chars | Prevents information loss at chunk boundaries. ~20% overlap catches sentences split across chunks. |
| Separators | `\n\n` → `\n` → `. ` → ` ` | Respects document structure: paragraphs first, then sentences, then words. |

## 4. Hallucination Prevention

1. **System Prompt Design**: Explicitly instructs the model to answer ONLY from provided context
2. **Low Temperature** (0.3): Reduces creative generation, favors factual output
3. **Source Attribution**: Every response includes source references for verification
4. **Explicit Uncertainty**: Model told to say "I don't have enough information" when context is insufficient
5. **Context Isolation**: Each user's documents are in separate Pinecone namespaces

## 5. Database Schema

### users
| Column | Type | Description |
|--------|------|-------------|
| id | INTEGER PK | Auto-increment ID |
| email | VARCHAR(255) UNIQUE | User email |
| hashed_password | VARCHAR(255) | bcrypt hash |
| full_name | VARCHAR(255) | Display name |
| created_at | DATETIME | Registration time |

### documents
| Column | Type | Description |
|--------|------|-------------|
| id | INTEGER PK | Auto-increment |
| user_id | FK → users.id | Document owner |
| filename | VARCHAR(500) | Original filename |
| file_type | VARCHAR(10) | pdf/txt/docx |
| file_size | INTEGER | Size in bytes |
| chunk_count | INTEGER | Chunks created |
| status | VARCHAR(20) | processing/completed/failed |
| uploaded_at | DATETIME | Upload time |

### document_chunks
| Column | Type | Description |
|--------|------|-------------|
| id | INTEGER PK | Auto-increment |
| document_id | FK → documents.id | Parent document |
| chunk_index | INTEGER | Position in document |
| chunk_text | TEXT | Actual chunk content |
| pinecone_vector_id | VARCHAR(255) | Pinecone vector reference |

### chat_sessions
| Column | Type | Description |
|--------|------|-------------|
| id | INTEGER PK | Auto-increment |
| user_id | FK → users.id | Session owner |
| title | VARCHAR(500) | Session title |
| created_at | DATETIME | Creation time |

### chat_messages
| Column | Type | Description |
|--------|------|-------------|
| id | INTEGER PK | Auto-increment |
| session_id | FK → chat_sessions.id | Parent session |
| role | VARCHAR(20) | user/assistant |
| content | TEXT | Message text |
| sources | JSON | Source references |
| created_at | DATETIME | Message time |

## 6. Pinecone Configuration

- **Index**: `rag-application`
- **Dimensions**: 1536 (text-embedding-3-small output)
- **Metric**: Cosine similarity
- **Namespaces**: `user_{id}` for multi-tenant isolation
- **Metadata**: `user_id`, `document_id`, `chunk_index`, `filename`, `text` (preview)

## 7. Why RAG Over Pure LLM?

RAG is superior for document Q&A because:

1. **Grounding**: Answers are anchored to actual document content, not parametric memory
2. **No Fine-Tuning**: Works with any documents without expensive model training
3. **Freshness**: New documents are instantly available for queries
4. **Privacy**: Documents stay in your vector DB, not sent to model training
5. **Traceability**: Source attribution lets users verify every answer
6. **Cost**: Embedding + retrieval is vastly cheaper than fine-tuning per document set
