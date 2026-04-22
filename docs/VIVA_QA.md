# Viva Questions & Answers — RAG Application

> Comprehensive Q&A guide for Final Year Project viva examination.

---

## Section 1: RAG Fundamentals

### Q1: What is Retrieval-Augmented Generation (RAG)?

**A:** RAG is a technique that enhances Large Language Models by first retrieving relevant information from an external knowledge base, then injecting that retrieved context into the model's prompt before generating a response. This grounds the LLM's output in actual data, reducing hallucinations and enabling knowledge from private/custom documents.

### Q2: Why did you choose RAG over fine-tuning?

**A:** RAG is preferred because:
1. **No retraining**: Documents are embedded once; no expensive GPU-based model training
2. **Dynamic knowledge**: New documents are instantly available without retraining
3. **Cost-effective**: Embedding costs are minimal compared to fine-tuning
4. **Transparency**: Source attribution lets users verify answers
5. **Privacy**: Documents remain locally or in your vector DB, not used for model training

### Q3: How does RAG differ from a traditional chatbot?

**A:** Traditional chatbots use fixed responses (rule-based) or rely purely on the LLM's parametric memory (limited to training data). RAG chatbots retrieve real-time context from a document store and generate contextually accurate, source-backed responses. This makes them dynamic, accurate, and verifiable.

### Q4: What are the main components of a RAG pipeline?

**A:** 
1. **Document Loader**: Extracts text from various file formats
2. **Text Splitter**: Chunks documents into manageable pieces
3. **Embedding Model**: Converts text into numerical vectors
4. **Vector Store**: Stores and indexes embeddings for similarity search
5. **Retriever**: Finds relevant chunks for a given query
6. **LLM**: Generates natural language answers from retrieved context

---

## Section 2: Technical Implementation

### Q5: What embedding model did you use and why?

**A:** OpenAI's `text-embedding-3-small` (1536 dimensions). It offers:
- High-quality semantic embeddings
- Excellent cost-to-performance ratio (cheaper than `text-embedding-3-large`)
- 1536 dimensions which is standard for Pinecone
- Superior performance for English text retrieval tasks

### Q6: Explain your chunking strategy.

**A:** We use **RecursiveCharacterTextSplitter** with:
- **Chunk size: 1000 characters** — Balances context richness with embedding quality
- **Overlap: 200 characters (20%)** — Prevents information loss at boundaries
- **Separators: `\n\n` → `\n` → `. ` → ` ` → ``** — Respects document structure by splitting at paragraph breaks first, then sentences, then words

This ensures each chunk is semantically coherent and of optimal size for embedding.

### Q7: Why did you choose Pinecone for vector storage?

**A:** Pinecone was chosen for:
1. **Managed service**: No infrastructure management needed
2. **Scalability**: Handles millions of vectors efficiently
3. **Low latency**: Optimized for real-time similarity search
4. **Free tier**: Supports 1 index with 10K vectors, perfect for a project
5. **Namespace support**: Enables multi-tenant isolation per user
6. **Metadata filtering**: Allows filtering by user_id, document_id, etc.

### Q8: What is cosine similarity and why use it?

**A:** Cosine similarity measures the angle between two vectors, returning a value between -1 and 1. We use it because:
- It's direction-based, not magnitude-based — handles varying text lengths well
- OpenAI embeddings are normalized, making cosine ideal
- It's the default and recommended metric for most NLP tasks

### Q9: Explain how streaming responses work in your application.

**A:** 
1. Frontend sends a POST request to `/chat/query`
2. Backend sets up an OpenAI streaming completion call
3. Response is sent as **Server-Sent Events (SSE)** — `text/event-stream`
4. Frontend reads using `ReadableStream` and processes events:
   - `session` event → session ID for the conversation
   - `token` events → individual tokens streamed in real-time
   - `sources` event → source references for the answer
   - `done` event → stream complete, save to history
5. Each token is appended to the UI as it arrives, giving a "typing" effect

### Q10: How do you handle authentication?

**A:** JWT-based authentication:
1. User registers/logs in → server creates a JWT with `user.id` as subject
2. Token is signed with HMAC-SHA256 using a secret key
3. Token expires after 24 hours (configurable)
4. Frontend stores token in `localStorage` and attaches it as `Bearer` token
5. Every authenticated endpoint uses a FastAPI `Depends(get_current_user)` dependency
6. Passwords are hashed using bcrypt (one-way hash with salt)

---

## Section 3: Architecture & Design

### Q11: Explain the separation of concerns in your architecture.

**A:**
- **Frontend (Next.js)**: Only handles UI rendering, user interaction, and API calls
- **API Layer (FastAPI)**: Routes requests, validates input, orchestrates services
- **Service Layer**: Business logic — auth, document processing, RAG pipeline
- **Data Layer**: SQLite for structured data, Pinecone for vector data, OpenAI for intelligence

Each component can be scaled, replaced, or tested independently.

### Q12: Why SQLite and not PostgreSQL?

**A:** SQLite was chosen because:
1. **Zero configuration**: No database server setup needed
2. **Perfect for demo/academic projects**: Self-contained single file
3. **Production migration path**: SQLAlchemy ORM means switching to PostgreSQL requires only a connection string change
4. **Sufficient performance**: For the project scale (single-user demo), SQLite handles concurrent reads well

For production, we'd migrate to PostgreSQL for multi-user concurrency.

### Q13: How do you handle multi-user isolation?

**A:** Two levels:
1. **SQLite**: All queries filter by `user_id` (enforced in every endpoint)
2. **Pinecone**: Each user gets a unique namespace (`user_{id}`), so vector searches only return their own documents. Namespaces are completely isolated — no cross-user data leakage.

### Q14: Explain the background task pattern for document processing.

**A:** When a user uploads a document:
1. The file is saved to disk and a DB record created with `status: "processing"`
2. A FastAPI `BackgroundTask` is spawned for the heavy work
3. The API immediately returns `201 Created` so the user isn't blocked
4. In the background: text extraction → chunking → embedding → Pinecone upsert
5. On success: `status` updates to `"completed"`; on failure: `"failed"`
6. Frontend polls or refreshes to see updated status

---

## Section 4: Security

### Q15: How do you prevent prompt injection?

**A:** 
1. **System prompt design**: The model is instructed to answer ONLY from context
2. **Separation**: User input is clearly delimited from context and system instructions
3. **Context-only responses**: The model is told to refuse if context is insufficient
4. **Low temperature** (0.3): Reduces likelihood of the model deviating from instructions

### Q16: What security measures did you implement?

**A:**
- JWT authentication with expiration
- bcrypt password hashing (irreversible)
- File type whitelist (PDF, TXT, DOCX only)
- File size limit (10MB)
- Input validation via Pydantic schemas
- CORS restricted to frontend origin
- API keys in `.env` files (never committed to git)
- User namespace isolation in Pinecone

---

## Section 5: Challenges & Limitations

### Q17: What are the limitations of your project?

**A:**
1. **Token limits**: Very long documents may exceed embedding batch limits
2. **Language**: Optimized for English; multilingual support would require different models
3. **OCR**: Cannot process scanned PDFs (needs OCR preprocessing)
4. **Real-time updates**: Document processing is async; user must refresh to see status
5. **Cost**: OpenAI API calls incur costs (though minimal with text-embedding-3-small)
6. **SQLite**: Not suitable for high-concurrency production use

### Q18: What would you improve in a production version?

**A:**
1. **PostgreSQL** instead of SQLite for concurrency
2. **Redis** for caching frequent queries
3. **Celery/RQ** instead of background tasks for reliable job processing
4. **OCR integration** (Tesseract) for scanned documents
5. **Hybrid search** (vector + keyword) for better retrieval
6. **Rate limiting** with a token bucket algorithm
7. **WebSocket** instead of SSE for bidirectional streaming
8. **Docker** containerization for deployment

---

## Section 6: Real-World Applications

### Q19: What are real-world use cases for RAG?

**A:**
1. **Enterprise knowledge bases**: Internal document Q&A (HR policies, SOPs)
2. **Legal**: Search case law, contracts, and regulatory documents
3. **Healthcare**: Query medical literature and clinical guidelines
4. **Education**: Interactive study assistants from textbook content
5. **Customer support**: AI agents that answer from product documentation
6. **Research**: Literature review across thousands of papers

### Q20: How does your project compare to ChatGPT?

**A:** ChatGPT uses only its parametric memory (training data). Our project:
- Answers from **specific, private documents** (not general knowledge)
- Shows **sources** for every answer (ChatGPT doesn't cite private docs)
- Can be **updated instantly** by uploading new documents
- Is **domain-specific** — focused accuracy rather than broad generality
- Provides **multi-user isolation** — each user has their own knowledge base

---

## Section 7: Advanced Topics

### Q21: What is vector similarity and how does it work?

**A:** Text is converted into high-dimensional vectors (1536D in our case) using neural networks. Similar meanings map to nearby vectors. We measure "nearness" using cosine similarity — if two vectors point in the same direction, their content is semantically similar. This enables finding relevant chunks without keyword matching.

### Q22: What happens if no relevant context is found?

**A:** Our system prompt explicitly instructs the model: *"If the context does not contain enough information, say: I don't have enough information in the uploaded documents to answer this question."* The low temperature (0.3) reinforces this behavior.

### Q23: How does the top-k parameter affect results?

**A:** `top_k=5` means we retrieve the 5 most similar chunks. Trade-offs:
- **Higher k**: More context, but may include irrelevant chunks (noise)
- **Lower k**: More focused, but may miss relevant information
- **k=5**: Balanced choice — provides enough context without overwhelming the model's context window

### Q24: Explain the prompt template design.

**A:** Our prompt uses a structured format:
1. **System message**: Sets the model's role, rules, and constraints
2. **Context block**: Retrieved chunks with source filenames
3. **User question**: The actual query
4. **Instruction**: "Answer based on the context above"

This separation prevents the model from confusing user input with instructions.

### Q25: What is the role of temperature in generation?

**A:** Temperature controls randomness in the LLM's output:
- **0.0**: Deterministic, always picks the most likely token
- **0.3 (ours)**: Slightly creative but mostly factual — ideal for Q&A
- **1.0**: More creative, higher variation — good for stories
- **>1.0**: Very random, may produce nonsensical output

We use 0.3 because document Q&A requires factual accuracy.

---

## Section 8: Tools & Technologies

### Q26: Why FastAPI over Flask?

**A:** FastAPI offers:
- **Async support**: Native async/await for concurrent requests
- **Automatic docs**: Built-in Swagger UI at `/docs`
- **Type validation**: Pydantic schemas validate every request/response
- **Performance**: One of the fastest Python web frameworks
- **Streaming**: Native SSE and streaming response support
- **Dependencies**: Dependency injection pattern (our `get_current_user`)

### Q27: Why Next.js App Router?

**A:** Next.js 15 with App Router provides:
- **React Server Components**: Better performance
- **File-based routing**: Clean, organized page structure
- **TypeScript**: Type safety across the frontend
- **Built-in optimizations**: Image, font, and script optimization
- **Server-side rendering**: SEO benefits

### Q28: Explain the role of LangChain in your project.

**A:** We use LangChain specifically for its `RecursiveCharacterTextSplitter`, which provides:
- Intelligent text chunking with configurable separators
- Overlap handling to prevent information loss
- Automatic length management

We chose direct OpenAI API calls for embeddings and chat (not LangChain's wrappers) for simplicity and control.

---

## Quick Summary for Viva

**One-liner**: "A RAG application that lets users upload documents, asks AI-powered questions, and gets source-backed answers using vector similarity search."

**Three key innovations**:
1. Real-time streaming responses via SSE
2. Multi-user document isolation using Pinecone namespaces
3. Hallucination-resistant prompt design with forced context grounding
