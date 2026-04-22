"""
Embedding generation and Pinecone vector database operations.

Uses OpenAI's text-embedding-3-small model for generating embeddings
and Pinecone for vector storage with user-namespaced isolation.

Pinecone Strategy:
- One index for the entire application
- Namespaces per user (user_{id}) for data isolation
- Metadata includes: user_id, document_id, chunk_index, filename
- Vectors are upserted in batches of 100 for efficiency
"""
from typing import Optional
from openai import OpenAI
from pinecone import Pinecone

from app.config import settings

# Initialize clients
openai_client = OpenAI(api_key=settings.OPENAI_API_KEY)


def get_pinecone_index():
    """Get or create the Pinecone index."""
    pc = Pinecone(api_key=settings.PINECONE_API_KEY)
    return pc.Index(settings.PINECONE_INDEX_NAME)


def generate_embeddings(texts: list[str]) -> list[list[float]]:
    """
    Generate embeddings for a list of text chunks using OpenAI.
    
    Args:
        texts: List of text strings to embed
    
    Returns:
        List of embedding vectors (each is a list of floats)
    """
    response = openai_client.embeddings.create(
        model=settings.EMBEDDING_MODEL,
        input=texts,
    )
    return [item.embedding for item in response.data]


def upsert_vectors(
    vectors: list[dict],
    namespace: str,
) -> None:
    """
    Upsert vectors to Pinecone in batches.
    
    Args:
        vectors: List of dicts with 'id', 'values', and 'metadata'
        namespace: Pinecone namespace (typically user_{id})
    """
    index = get_pinecone_index()
    batch_size = 100

    for i in range(0, len(vectors), batch_size):
        batch = vectors[i : i + batch_size]
        index.upsert(vectors=batch, namespace=namespace)


def query_vectors(
    query_embedding: list[float],
    namespace: str,
    top_k: int = 5,
) -> list[dict]:
    """
    Query Pinecone for similar vectors.
    
    Args:
        query_embedding: The query vector
        namespace: Pinecone namespace to search in
        top_k: Number of results to return
    
    Returns:
        List of matches with id, score, and metadata
    """
    index = get_pinecone_index()
    results = index.query(
        vector=query_embedding,
        namespace=namespace,
        top_k=top_k,
        include_metadata=True,
    )
    return [
        {
            "id": match.id,
            "score": match.score,
            "metadata": match.metadata,
        }
        for match in results.matches
    ]


def delete_document_vectors(
    document_id: int,
    namespace: str,
    vector_ids: list[str],
) -> None:
    """
    Delete vectors for a specific document from Pinecone.
    
    Args:
        document_id: The document ID
        namespace: Pinecone namespace
        vector_ids: List of vector IDs to delete
    """
    if not vector_ids:
        return
    index = get_pinecone_index()
    index.delete(ids=vector_ids, namespace=namespace)
