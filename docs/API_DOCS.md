# API Documentation — RAG Application

**Base URL**: `http://localhost:8000`

All authenticated endpoints require `Authorization: Bearer <token>` header.

---

## Authentication

### POST /auth/register

Create a new user account.

**Request Body:**
```json
{
  "email": "user@example.com",
  "password": "securepassword123",
  "full_name": "John Doe"
}
```

**Response (201):**
```json
{
  "access_token": "eyJhbGciOiJIUzI1NiIs...",
  "token_type": "bearer",
  "user": {
    "id": 1,
    "email": "user@example.com",
    "full_name": "John Doe",
    "created_at": "2024-01-15T10:30:00"
  }
}
```

**Errors:** `400` — Email already registered

---

### POST /auth/login

Authenticate and get JWT token.

**Request Body:**
```json
{
  "email": "user@example.com",
  "password": "securepassword123"
}
```

**Response (200):** Same as register

**Errors:** `401` — Invalid credentials

---

### GET /auth/me 🔒

Get current user profile.

**Response (200):**
```json
{
  "id": 1,
  "email": "user@example.com",
  "full_name": "John Doe",
  "created_at": "2024-01-15T10:30:00"
}
```

---

## Documents

### POST /documents/upload 🔒

Upload a document (PDF, TXT, DOCX). Processing happens in the background.

**Request:** `multipart/form-data` with `file` field

**Constraints:**
- Max file size: 10MB
- Allowed types: `.pdf`, `.txt`, `.docx`

**Response (201):**
```json
{
  "id": 3,
  "filename": "research_paper.pdf",
  "file_type": "pdf",
  "file_size": 245760,
  "chunk_count": 0,
  "status": "processing",
  "uploaded_at": "2024-01-15T11:00:00"
}
```

---

### GET /documents/list 🔒

List all documents for the current user.

**Response (200):**
```json
{
  "documents": [
    {
      "id": 3,
      "filename": "research_paper.pdf",
      "file_type": "pdf",
      "file_size": 245760,
      "chunk_count": 12,
      "status": "completed",
      "uploaded_at": "2024-01-15T11:00:00"
    }
  ],
  "total": 1
}
```

---

### DELETE /documents/{id} 🔒

Delete a document, its chunks, and associated vectors.

**Response:** `204 No Content`

**Errors:** `404` — Document not found

---

## Chat

### POST /chat/query 🔒

Send a RAG query. Returns a Server-Sent Events (SSE) stream.

**Request Body:**
```json
{
  "question": "What are the key findings?",
  "session_id": null
}
```

**Response:** `text/event-stream` with events:

```
data: {"type": "session", "session_id": 5}

data: {"type": "token", "content": "Based"}
data: {"type": "token", "content": " on"}
data: {"type": "token", "content": " the"}
...

data: {"type": "sources", "sources": [{"filename": "paper.pdf", "chunk_index": 3, "text_preview": "...", "score": 0.92}]}

data: {"type": "done"}
```

---

### POST /chat/sessions 🔒

Create a new chat session.

**Request Body:**
```json
{ "title": "Research Q&A" }
```

**Response (200):**
```json
{
  "id": 5,
  "title": "Research Q&A",
  "created_at": "2024-01-15T12:00:00",
  "message_count": 0
}
```

---

### GET /chat/history 🔒

List all chat sessions.

**Response (200):**
```json
[
  {
    "id": 5,
    "title": "What are the key findings?...",
    "created_at": "2024-01-15T12:00:00",
    "message_count": 4
  }
]
```

---

### GET /chat/history/{session_id} 🔒

Get all messages in a session.

**Response (200):**
```json
{
  "id": 5,
  "title": "What are the key findings?...",
  "created_at": "2024-01-15T12:00:00",
  "messages": [
    {
      "id": 10,
      "role": "user",
      "content": "What are the key findings?",
      "sources": null,
      "created_at": "2024-01-15T12:01:00"
    },
    {
      "id": 11,
      "role": "assistant",
      "content": "Based on the uploaded documents...",
      "sources": [{"filename": "paper.pdf", "chunk_index": 3, "text_preview": "...", "score": 0.92}],
      "created_at": "2024-01-15T12:01:05"
    }
  ]
}
```

---

## Health

### GET /health

**Response (200):**
```json
{
  "status": "healthy",
  "version": "1.0.0",
  "database": "sqlite",
  "timestamp": "2024-01-15T12:00:00"
}
```
