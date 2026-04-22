"""
Document text extraction and chunking service.

Supports PDF, DOCX, and TXT files.
Uses a recursive character text splitter with configurable chunk size and overlap.

Chunking Strategy:
- Chunk size: 1000 characters — balances context richness with embedding quality
- Overlap: 200 characters — prevents information loss at chunk boundaries
- Separator priority: paragraphs > sentences > words
"""
import os
from typing import Optional

from langchain_text_splitters import RecursiveCharacterTextSplitter
from pypdf import PdfReader
from docx import Document as DocxDocument

from app.config import settings


def extract_text_from_pdf(file_path: str) -> str:
    """Extract text content from a PDF file."""
    reader = PdfReader(file_path)
    text_parts = []
    for page in reader.pages:
        page_text = page.extract_text()
        if page_text:
            text_parts.append(page_text)
    return "\n\n".join(text_parts)


def extract_text_from_docx(file_path: str) -> str:
    """Extract text content from a DOCX file."""
    doc = DocxDocument(file_path)
    return "\n\n".join(para.text for para in doc.paragraphs if para.text.strip())


def extract_text_from_txt(file_path: str) -> str:
    """Extract text content from a plain text file."""
    with open(file_path, "r", encoding="utf-8", errors="ignore") as f:
        return f.read()


def extract_text(file_path: str, file_type: str) -> str:
    """
    Extract text from a file based on its type.
    
    Args:
        file_path: Absolute path to the file
        file_type: File extension without dot (pdf, docx, txt)
    
    Returns:
        Extracted text content as a string
    
    Raises:
        ValueError: If file type is not supported
    """
    extractors = {
        "pdf": extract_text_from_pdf,
        "docx": extract_text_from_docx,
        "txt": extract_text_from_txt,
    }

    extractor = extractors.get(file_type.lower())
    if not extractor:
        raise ValueError(f"Unsupported file type: {file_type}")

    return extractor(file_path)


def chunk_text(text: str) -> list[str]:
    """
    Split text into overlapping chunks using LangChain's text splitter.
    
    Uses recursive character splitting with paragraph > sentence > word priority.
    
    Args:
        text: The full document text to split
    
    Returns:
        List of text chunks
    """
    splitter = RecursiveCharacterTextSplitter(
        chunk_size=settings.CHUNK_SIZE,
        chunk_overlap=settings.CHUNK_OVERLAP,
        length_function=len,
        separators=["\n\n", "\n", ". ", " ", ""],
    )
    return splitter.split_text(text)
