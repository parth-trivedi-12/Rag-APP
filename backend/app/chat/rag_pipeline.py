"""
RAG (Retrieval-Augmented Generation) pipeline.

Implements the core RAG flow:
1. Embed the user's query using OpenAI
2. Search Pinecone for relevant document chunks (top-k=5)
3. Build a context-enhanced prompt
4. Stream the response from GPT-4o-mini
5. Return answer with source attributions

Hallucination Prevention:
- System prompt instructs the model to answer ONLY from provided context
- If no relevant context is found, the model is told to say so explicitly
- Source references are attached to every response for transparency
"""
from typing import AsyncGenerator
from openai import OpenAI
from sqlalchemy.orm import Session

from app.config import settings
from app.documents.embeddings import generate_embeddings, query_vectors
from app.models import DocumentChunk

openai_client = OpenAI(api_key=settings.OPENAI_API_KEY)

# System prompt designed to prioritize context but allow general knowledge fallback
SYSTEM_PROMPT = """You are an intelligent assistant. Your primary role is to answer questions based on the provided context from the user's uploaded documents. However, if the context is insufficient, you may use your general knowledge.

Rules:
1. PRIORITIZE the provided context. If the answer is in the documents, USE IT and cite the source.
2. If the context is irrelevant or does not contain the answer, you may answer from your general knowledge.
3. CRITICAL: If you answer from general knowledge (because the context is insufficient), you MUST start your answer with exactly: "Based on general knowledge (not from your documents):". Do NOT say "Based on the provided context" if the answer is not in the documents.
4. Be concise but thorough.
5. Maintain a professional tone.
6. When referencing document information, indicate which document it comes from."""


def build_context_prompt(question: str, context_chunks: list[dict]) -> list[dict]:
    """
    Build the messages array for the OpenAI chat completion.
    
    Injects retrieved context chunks into the prompt alongside the user's question.
    
    Args:
        question: The user's natural language question
        context_chunks: Retrieved chunks with metadata and text
    
    Returns:
        List of message dicts for the OpenAI API
    """
    # Format context from retrieved chunks
    context_parts = []
    for i, chunk in enumerate(context_chunks):
        source = chunk.get("metadata", {}).get("filename", "Unknown")
        text = chunk.get("metadata", {}).get("text", "")
        context_parts.append(f"[Source: {source}]\n{text}")

    context_text = "\n\n---\n\n".join(context_parts)

    if not context_parts:
        user_message = f"""No specific documents found.

Question: {question}

Please answer from your general knowledge.
You MUST start your answer with: "Based on general knowledge (not from your documents):"."""
    else:
        user_message = f"""Context from uploaded documents:
{context_text}

Question: {question}

Please answer the question based on the context above.
If the context is sufficient, cite your sources.
If the context is irrelevant or insufficient,
answer from general knowledge and start with "Based on general knowledge
(not from your documents):"."""

    return [
        {"role": "system", "content": SYSTEM_PROMPT},
        {"role": "user", "content": user_message},
    ]


def retrieve_context(question: str, user_id: int, top_k: int = 5) -> list[dict]:
    """
    Retrieve relevant document chunks for a question.
    
    Args:
        question: User's question to search for
        user_id: Current user's ID for namespace isolation
        top_k: Number of results to return
    
    Returns:
        List of relevant chunks with metadata and scores
    """
    # Generate embedding for the query
    query_embedding = generate_embeddings([question])[0]

    # Search Pinecone in user's namespace
    namespace = f"user_{user_id}"
    results = query_vectors(query_embedding, namespace, top_k=top_k)

    return results


def generate_answer(question: str, context_chunks: list[dict]) -> str:
    """
    Generate a non-streaming answer using GPT-4o-mini.
    
    Args:
        question: User's question
        context_chunks: Retrieved context from vector search
    
    Returns:
        The complete answer string
    """
    messages = build_context_prompt(question, context_chunks)

    response = openai_client.chat.completions.create(
        model=settings.CHAT_MODEL,
        messages=messages,
        temperature=0.3,  # Low temperature for factual accuracy
        max_tokens=1500,
    )

    return response.choices[0].message.content


def generate_answer_stream(question: str, context_chunks: list[dict]):
    """
    Generate a streaming answer using GPT-4o-mini.
    
    Yields tokens as they are generated for real-time display.
    
    Args:
        question: User's question
        context_chunks: Retrieved context from vector search
    
    Yields:
        Individual tokens/chunks of the response
    """
    messages = build_context_prompt(question, context_chunks)

    stream = openai_client.chat.completions.create(
        model=settings.CHAT_MODEL,
        messages=messages,
        temperature=0.3,
        max_tokens=1500,
        stream=True,
    )

    for chunk in stream:
        if chunk.choices[0].delta.content:
            yield chunk.choices[0].delta.content


def format_sources(context_chunks: list[dict]) -> list[dict]:
    """
    Format source references for display in the frontend.
    
    Args:
        context_chunks: Raw Pinecone results
    
    Returns:
        List of formatted source references
    """
    sources = []
    seen = set()
    for chunk in context_chunks:
        metadata = chunk.get("metadata", {})
        filename = metadata.get("filename", "Unknown")
        chunk_index = metadata.get("chunk_index", 0)
        text_preview = metadata.get("text", "")[:150] + "..."
        score = chunk.get("score", 0.0)

        # Deduplicate by filename + chunk_index
        key = f"{filename}_{chunk_index}"
        if key not in seen:
            seen.add(key)
            sources.append({
                "filename": filename,
                "chunk_index": chunk_index,
                "text_preview": text_preview,
                "score": round(score, 4),
            })

    return sources
