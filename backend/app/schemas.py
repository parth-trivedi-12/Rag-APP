"""
Pydantic schemas for request/response validation.
"""
import datetime
from typing import Optional
from pydantic import BaseModel, EmailStr


# ─── Auth Schemas ─────────────────────────────────────────────
class UserRegister(BaseModel):
    email: str
    password: str
    full_name: str


class UserLogin(BaseModel):
    email: str
    password: str


class UserResponse(BaseModel):
    id: int
    email: str
    full_name: str
    created_at: datetime.datetime

    class Config:
        from_attributes = True


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserResponse


# ─── Document Schemas ────────────────────────────────────────
class DocumentResponse(BaseModel):
    id: int
    filename: str
    file_type: str
    file_size: int
    chunk_count: int
    status: str
    uploaded_at: datetime.datetime

    class Config:
        from_attributes = True


class DocumentListResponse(BaseModel):
    documents: list[DocumentResponse]
    total: int


# ─── Chat Schemas ────────────────────────────────────────────
class ChatQueryRequest(BaseModel):
    question: str
    session_id: Optional[int] = None


class SourceReference(BaseModel):
    filename: str
    chunk_index: int
    text_preview: str
    score: float


class ChatMessageResponse(BaseModel):
    id: int
    role: str
    content: str
    sources: Optional[list] = None
    created_at: datetime.datetime

    class Config:
        from_attributes = True


class ChatSessionResponse(BaseModel):
    id: int
    title: str
    created_at: datetime.datetime
    message_count: int = 0

    class Config:
        from_attributes = True


class ChatSessionDetailResponse(BaseModel):
    id: int
    title: str
    created_at: datetime.datetime
    messages: list[ChatMessageResponse]

    class Config:
        from_attributes = True


class CreateSessionRequest(BaseModel):
    title: Optional[str] = "New Chat"


# ─── Health Schemas ──────────────────────────────────────────
class HealthResponse(BaseModel):
    status: str
    version: str
    database: str
    timestamp: datetime.datetime
