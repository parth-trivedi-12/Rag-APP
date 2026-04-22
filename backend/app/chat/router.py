"""
Chat API routes with streaming support.

Endpoints:
- POST /chat/query              — Ask a question (streaming response via SSE)
- POST /chat/sessions           — Create a new chat session
- GET  /chat/history            — List all chat sessions
- GET  /chat/history/{session_id} — Get messages for a session
"""
import json
from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import User, ChatSession, ChatMessage
from app.schemas import (
    ChatQueryRequest,
    ChatMessageResponse,
    ChatSessionResponse,
    ChatSessionDetailResponse,
    CreateSessionRequest,
)
from app.auth.utils import get_current_user
from app.chat.rag_pipeline import (
    retrieve_context,
    generate_answer_stream,
    format_sources,
)

router = APIRouter()


@router.post("/query")
async def chat_query(
    request: ChatQueryRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    Process a RAG query with streaming response.
    
    Flow:
    1. Create or use existing chat session
    2. Save user message
    3. Retrieve relevant context from Pinecone
    4. Stream GPT-4o-mini response via Server-Sent Events
    5. Save complete assistant response with sources
    """
    # Get or create session
    if request.session_id:
        session = (
            db.query(ChatSession)
            .filter(
                ChatSession.id == request.session_id,
                ChatSession.user_id == current_user.id,
            )
            .first()
        )
        if not session:
            raise HTTPException(status_code=404, detail="Session not found")
    else:
        # Create a new session with the question as title
        title = request.question[:80] + "..." if len(request.question) > 80 else request.question
        session = ChatSession(user_id=current_user.id, title=title)
        db.add(session)
        db.commit()
        db.refresh(session)

    # Save user message
    user_message = ChatMessage(
        session_id=session.id,
        role="user",
        content=request.question,
    )
    db.add(user_message)
    db.commit()

    # Retrieve context from Pinecone
    context_chunks = retrieve_context(request.question, current_user.id)
    sources = format_sources(context_chunks)

    # Capture session_id to avoid DetachedInstanceError in generator
    session_id = session.id

    # Stream the response
    def stream_response():
        full_response = []

        # First event: session info
        yield f"data: {json.dumps({'type': 'session', 'session_id': session_id})}\n\n"

        # Stream answer tokens
        for token in generate_answer_stream(request.question, context_chunks):
            full_response.append(token)
            yield f"data: {json.dumps({'type': 'token', 'content': token})}\n\n"

        # Save assistant message to DB
        complete_answer = "".join(full_response)
        assistant_message = ChatMessage(
            session_id=session_id,
            role="assistant",
            content=complete_answer,
            sources=sources,
        )
        db.add(assistant_message)
        db.commit()

        # Final event: sources + done signal
        yield f"data: {json.dumps({'type': 'sources', 'sources': sources})}\n\n"
        yield f"data: {json.dumps({'type': 'done'})}\n\n"

    return StreamingResponse(
        stream_response(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
            "X-Accel-Buffering": "no",
        },
    )


@router.post("/sessions", response_model=ChatSessionResponse)
async def create_session(
    request: CreateSessionRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Create a new chat session."""
    session = ChatSession(user_id=current_user.id, title=request.title)
    db.add(session)
    db.commit()
    db.refresh(session)

    return ChatSessionResponse(
        id=session.id,
        title=session.title,
        created_at=session.created_at,
        message_count=0,
    )


@router.get("/history", response_model=list[ChatSessionResponse])
async def list_sessions(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """List all chat sessions for the current user."""
    sessions = (
        db.query(ChatSession)
        .filter(ChatSession.user_id == current_user.id)
        .order_by(ChatSession.created_at.desc())
        .all()
    )

    result = []
    for session in sessions:
        msg_count = (
            db.query(ChatMessage)
            .filter(ChatMessage.session_id == session.id)
            .count()
        )
        result.append(
            ChatSessionResponse(
                id=session.id,
                title=session.title,
                created_at=session.created_at,
                message_count=msg_count,
            )
        )
    return result


@router.get("/history/{session_id}", response_model=ChatSessionDetailResponse)
async def get_session_messages(
    session_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Get all messages for a specific chat session."""
    session = (
        db.query(ChatSession)
        .filter(
            ChatSession.id == session_id,
            ChatSession.user_id == current_user.id,
        )
        .first()
    )
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")

    messages = (
        db.query(ChatMessage)
        .filter(ChatMessage.session_id == session_id)
        .order_by(ChatMessage.created_at.asc())
        .all()
    )

    return ChatSessionDetailResponse(
        id=session.id,
        title=session.title,
        created_at=session.created_at,
        messages=[ChatMessageResponse.model_validate(msg) for msg in messages],
    )
