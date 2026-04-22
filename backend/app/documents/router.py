"""
Document management API routes.

Endpoints:
- POST /documents/upload   — Upload and process a document
- GET  /documents/list     — List user's documents
- DELETE /documents/{id}   — Delete a document and its vectors
"""
import os
import uuid

from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, status, BackgroundTasks
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import User, Document, DocumentChunk
from app.schemas import DocumentResponse, DocumentListResponse
from app.auth.utils import get_current_user
from app.config import settings
from app.documents.processor import extract_text, chunk_text
from app.documents.embeddings import generate_embeddings, upsert_vectors, delete_document_vectors

router = APIRouter()


def process_document_background(
    document_id: int,
    file_path: str,
    file_type: str,
    user_id: int,
    filename: str,
):
    """
    Background task: extract text, chunk, embed, and store in Pinecone.
    Updates document status in DB on completion/failure.
    """
    from app.database import SessionLocal

    db = SessionLocal()
    try:
        document = db.query(Document).filter(Document.id == document_id).first()
        if not document:
            return

        # Step 1: Extract text
        full_text = extract_text(file_path, file_type)
        if not full_text.strip():
            document.status = "failed"
            db.commit()
            return

        # Step 2: Chunk text
        chunks = chunk_text(full_text)

        # Step 3: Generate embeddings
        embeddings = generate_embeddings(chunks)

        # Step 4: Prepare vectors for Pinecone
        namespace = f"user_{user_id}"
        vectors = []
        db_chunks = []

        for i, (chunk_text_content, embedding) in enumerate(zip(chunks, embeddings)):
            vector_id = f"doc_{document_id}_chunk_{i}"

            vectors.append({
                "id": vector_id,
                "values": embedding,
                "metadata": {
                    "user_id": user_id,
                    "document_id": document_id,
                    "chunk_index": i,
                    "filename": filename,
                    "text": chunk_text_content[:500],  # Store preview in metadata
                },
            })

            db_chunks.append(
                DocumentChunk(
                    document_id=document_id,
                    chunk_index=i,
                    chunk_text=chunk_text_content,
                    pinecone_vector_id=vector_id,
                )
            )

        # Step 5: Upsert to Pinecone
        upsert_vectors(vectors, namespace)

        # Step 6: Save chunks to DB
        db.add_all(db_chunks)
        document.chunk_count = len(chunks)
        document.status = "completed"
        db.commit()

    except Exception as e:
        document = db.query(Document).filter(Document.id == document_id).first()
        if document:
            document.status = "failed"
            db.commit()
        print(f"Error processing document {document_id}: {e}")
    finally:
        db.close()
        # Clean up uploaded file
        if os.path.exists(file_path):
            os.remove(file_path)


@router.post("/upload", response_model=DocumentResponse, status_code=status.HTTP_201_CREATED)
async def upload_document(
    background_tasks: BackgroundTasks,
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Upload a document for processing."""
    # Validate file extension
    file_ext = os.path.splitext(file.filename)[1].lower()
    if file_ext not in settings.ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"File type '{file_ext}' not allowed. Supported: {', '.join(settings.ALLOWED_EXTENSIONS)}",
        )

    # Read file content and validate size
    content = await file.read()
    if len(content) > settings.MAX_FILE_SIZE:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"File too large. Maximum size: {settings.MAX_FILE_SIZE // (1024*1024)}MB",
        )

    # Save file to disk
    safe_filename = f"{uuid.uuid4().hex}{file_ext}"
    file_path = os.path.join(settings.UPLOAD_DIR, safe_filename)
    with open(file_path, "wb") as f:
        f.write(content)

    # Create DB record
    document = Document(
        user_id=current_user.id,
        filename=file.filename,
        file_type=file_ext.lstrip("."),
        file_size=len(content),
        status="processing",
    )
    db.add(document)
    db.commit()
    db.refresh(document)

    # Process document in background
    background_tasks.add_task(
        process_document_background,
        document_id=document.id,
        file_path=file_path,
        file_type=file_ext.lstrip("."),
        user_id=current_user.id,
        filename=file.filename,
    )

    return DocumentResponse.model_validate(document)


@router.get("/list", response_model=DocumentListResponse)
async def list_documents(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """List all documents for the current user."""
    documents = (
        db.query(Document)
        .filter(Document.user_id == current_user.id)
        .order_by(Document.uploaded_at.desc())
        .all()
    )
    return DocumentListResponse(
        documents=[DocumentResponse.model_validate(doc) for doc in documents],
        total=len(documents),
    )


@router.delete("/{document_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_document(
    document_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Delete a document, its chunks, and associated Pinecone vectors."""
    document = (
        db.query(Document)
        .filter(Document.id == document_id, Document.user_id == current_user.id)
        .first()
    )
    if not document:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Document not found",
        )

    # Collect vector IDs for Pinecone deletion
    chunks = db.query(DocumentChunk).filter(DocumentChunk.document_id == document_id).all()
    vector_ids = [c.pinecone_vector_id for c in chunks if c.pinecone_vector_id]

    # Delete from Pinecone
    namespace = f"user_{current_user.id}"
    try:
        delete_document_vectors(document_id, namespace, vector_ids)
    except Exception as e:
        print(f"Warning: Failed to delete Pinecone vectors: {e}")

    # Delete from database (cascades to chunks)
    db.delete(document)
    db.commit()
