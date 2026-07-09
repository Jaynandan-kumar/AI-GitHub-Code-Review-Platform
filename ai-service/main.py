import os
import json
import uuid
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
from typing import List, Optional
from google import genai
from google.genai import types
from dotenv import load_dotenv
from qdrant_client import QdrantClient
from qdrant_client.models import Distance, VectorParams, PointStruct

load_dotenv()

app = FastAPI(title="AI Code Review & Chat Service")

# Qdrant Local File-based Vector Database Setup
qdrant_path = os.path.join(os.path.dirname(__file__), "qdrant_db")
qdrant_client = QdrantClient(path=qdrant_path)

# --- Schemas ---

class ReviewRequest(BaseModel):
    code: str

class BugItem(BaseModel):
    file: str
    line: Optional[int] = None
    description: str
    severity: str

class SecurityItem(BaseModel):
    file: str
    description: str
    severity: str

class PerformanceItem(BaseModel):
    file: str
    description: str
    suggestion: str

class ReviewResponse(BaseModel):
    score: float
    summary: str
    health: str
    strengths: List[str]
    improvements: List[str]
    bugs: List[BugItem]
    security: List[SecurityItem]
    performance: List[PerformanceItem]

# --- RAG Schemas ---

class FileItem(BaseModel):
    path: str
    content: str

class IndexRequest(BaseModel):
    repository_id: str
    files: List[FileItem]

class ChatMessage(BaseModel):
    role: str  # "user" or "assistant"
    content: str

class ChatRequest(BaseModel):
    repository_id: str
    query: str
    history: List[ChatMessage]

class ChatResponse(BaseModel):
    answer: str
    sources: List[str]

# --- AI Fix Generator Schemas ---

class FixRequest(BaseModel):
    code: str
    issue: str
    filename: str

class FixResponse(BaseModel):
    diff: str
    explanation: str

# --- PR Summary Generator Schemas ---

class PrSummaryRequest(BaseModel):
    diff: str

class PrSummaryResponse(BaseModel):
    files_changed: List[str]
    risks: List[str]
    improvements: List[str]
    readiness: str  # "READY_TO_MERGE" | "NEEDS_CHANGES" | "CRITICAL_ISSUES"

# --- AI Test Generator Schemas ---

class GenerateTestsRequest(BaseModel):
    code: str
    filename: str

class GenerateTestsResponse(BaseModel):
    tests: str
    edge_cases: List[str]
    mock_data: str

# --- AI Documentation Generator Schemas ---

class GenerateDocsRequest(BaseModel):
    code: str
    filename: str

class GenerateDocsResponse(BaseModel):
    readme: str
    api_docs: str
    function_docs: str

# --- Chunking Helper ---

def chunk_text(text: str, chunk_size: int = 1200, overlap: int = 150) -> List[str]:
    chunks = []
    if len(text) <= chunk_size:
        return [text]
    start = 0
    while start < len(text):
        end = start + chunk_size
        chunks.append(text[start:end])
        start += chunk_size - overlap
    return chunks

# --- Endpoints ---

@app.get("/health")
def health():
    return {"status": "ok", "message": "AI Service Running 🚀"}

@app.post("/review", response_model=ReviewResponse)
def review_code(req: ReviewRequest):
    api_key = os.getenv("GEMINI_API_KEY")
    if not api_key:
        raise HTTPException(
            status_code=500,
            detail="GEMINI_API_KEY is not configured in the environment."
        )

    if not req.code.strip():
        raise HTTPException(status_code=400, detail="Source code content cannot be empty.")

    try:
        client = genai.Client(api_key=api_key)

        prompt = f"""
You are coordinating a collaborative team of expert AI sub-agents to review this codebase:

1. **Security Agent**: Audits for OWASP Top 10 vulnerabilities, exposed secrets, SQL injections, XSS, SSRF, command injection, and insecure dependencies.
2. **Performance Agent**: Audits time/space complexity, database N+1 querying, redundant loops, and caching opportunities.
3. **Clean Code Agent**: Audits naming consistency, duplicate logic, style layout, and code modularization.
4. **Architecture & Testing Agent**: Audits modular encapsulation, interface decoupling, test coverage, and testability.

Compile their reviews, score the code quality (0.0 to 10.0), list strengths and improvements, and log all detected bug issues, security items, and performance improvements.

Here is the source code:
{req.code}
"""

        response = client.models.generate_content(
            model="gemini-2.5-flash",
            contents=prompt,
            config=types.GenerateContentConfig(
                response_mime_type="application/json",
                response_schema=ReviewResponse,
                system_instruction="You are an expert team of software engineers, testing leads, and security auditors. Provide accurate, helpful, and concise reviews."
            )
        )

        result_json = json.loads(response.text)
        return result_json

    except Exception as e:
        print("Error during Gemini API generation:", e)
        raise HTTPException(
            status_code=500,
            detail=f"Failed to generate AI code review report: {str(e)}"
        )

@app.post("/index")
def index_repository(req: IndexRequest):
    api_key = os.getenv("GEMINI_API_KEY")
    if not api_key:
        raise HTTPException(
            status_code=500,
            detail="GEMINI_API_KEY is not configured in the environment."
        )

    if not req.files:
        raise HTTPException(status_code=400, detail="No files provided for indexing.")

    try:
        client = genai.Client(api_key=api_key)
        collection_name = f"repo_{req.repository_id}"

        # 1. Recreate clean collection in Qdrant
        if qdrant_client.collection_exists(collection_name):
            qdrant_client.delete_collection(collection_name)
        
        qdrant_client.create_collection(
            collection_name=collection_name,
            vectors_config=VectorParams(size=768, distance=Distance.COSINE),
        )

        # 2. Split files into chunks
        all_chunks = []
        for file in req.files:
            chunks = chunk_text(file.content)
            for idx, chunk in enumerate(chunks):
                all_chunks.append({
                    "file_path": file.path,
                    "content": chunk,
                    "chunk_index": idx
                })

        if not all_chunks:
            return {"status": "success", "message": "No code chunks generated.", "indexed_chunks": 0}

        # 3. Generate embeddings in batches and upsert to Qdrant
        points = []
        batch_size = 25
        for i in range(0, len(all_chunks), batch_size):
            batch = all_chunks[i:i + batch_size]
            texts = [item["content"] for item in batch]

            # Generate vector embeddings using text-embedding-004
            embed_response = client.models.embed_content(
                model="text-embedding-004",
                contents=texts
            )

            # Map embeddings to Qdrant Points
            for idx, item in enumerate(batch):
                vector = embed_response.embeddings[idx].values
                point_id = str(uuid.uuid4())
                points.append(PointStruct(
                    id=point_id,
                    vector=vector,
                    payload={
                        "file_path": item["file_path"],
                        "content": item["content"],
                        "chunk_index": item["chunk_index"]
                    }
                ))

        # 4. Save points in local database
        qdrant_client.upsert(
            collection_name=collection_name,
            points=points
        )

        return {
            "status": "success",
            "message": f"Successfully indexed repository {req.repository_id}.",
            "indexed_chunks": len(points)
        }

    except Exception as e:
        print("Error indexing repository:", e)
        raise HTTPException(
            status_code=500,
            detail=f"Failed to index repository: {str(e)}"
        )

@app.post("/chat", response_model=ChatResponse)
def chat_repository(req: ChatRequest):
    api_key = os.getenv("GEMINI_API_KEY")
    if not api_key:
        raise HTTPException(
            status_code=500,
            detail="GEMINI_API_KEY is not configured in the environment."
        )

    try:
        client = genai.Client(api_key=api_key)
        collection_name = f"repo_{req.repository_id}"

        context_parts = []
        sources = []

        # 1. If vector store exists, retrieve context
        if qdrant_client.collection_exists(collection_name):
            # Embed user question
            embed_response = client.models.embed_content(
                model="text-embedding-004",
                contents=req.query
            )
            query_vector = embed_response.embeddings[0].values

            # Search top 5 context snippets
            search_results = qdrant_client.search(
                collection_name=collection_name,
                query_vector=query_vector,
                limit=5
            )

            for hit in search_results:
                path = hit.payload.get("file_path")
                chunk_content = hit.payload.get("content")
                context_parts.append(f"=== FILE: {path} ===\n{chunk_content}")
                if path not in sources:
                    sources.append(path)

        context = "\n\n".join(context_parts) if context_parts else "No matching file context found."

        # 2. Format query history
        history_text = ""
        for msg in req.history:
            role = "User" if msg.role == "user" else "Assistant"
            history_text += f"{role}: {msg.content}\n"

        system_instruction = f"""
You are a highly capable AI software developer assistant. You answer technical questions about this repository.
Use the following relevant source code snippets as context to answer the user's question. Citing specific file names and line regions is highly encouraged.
If the context does not contain enough information to answer, explain that but try your best to answer generally based on the context files.

---
RELEVANT FILE CONTEXT:
{context}
"""

        prompt = f"""
{history_text}
User: {req.query}
Assistant:
"""

        # 3. Generate response using gemini-2.5-flash
        response = client.models.generate_content(
            model="gemini-2.5-flash",
            contents=prompt,
            config=types.GenerateContentConfig(
                system_instruction=system_instruction
            )
        )

        return {
            "answer": response.text,
            "sources": sources
        }

    except Exception as e:
        print("Error during RAG repository chat:", e)
        raise HTTPException(
            status_code=500,
            detail=f"Failed to generate repository chat answer: {str(e)}"
        )

@app.post("/fix", response_model=FixResponse)
def generate_fix(req: FixRequest):
    api_key = os.getenv("GEMINI_API_KEY")
    if not api_key:
        raise HTTPException(
            status_code=500,
            detail="GEMINI_API_KEY is not configured in the environment."
        )

    try:
        client = genai.Client(api_key=api_key)

        prompt = f"""
Generate a unified Git diff block resolving the following code issue:
Issue: {req.issue}
Filename: {req.filename}

Here is the source code:
{req.code}
"""

        response = client.models.generate_content(
            model="gemini-2.5-flash",
            contents=prompt,
            config=types.GenerateContentConfig(
                response_mime_type="application/json",
                response_schema=FixResponse,
                system_instruction="You are an expert senior software engineer. Return only valid JSON adhering to the FixResponse schema containing the git diff (using + and - lines) and a brief technical explanation."
            )
        )

        result = json.loads(response.text)
        return result

    except Exception as e:
        print("Error during Gemini API generation:", e)
        raise HTTPException(
            status_code=500,
            detail=f"Failed to generate AI code fix: {str(e)}"
        )

@app.post("/pr-summary", response_model=PrSummaryResponse)
def summarize_pr(req: PrSummaryRequest):
    api_key = os.getenv("GEMINI_API_KEY")
    if not api_key:
        raise HTTPException(
            status_code=500,
            detail="GEMINI_API_KEY is not configured in the environment."
        )

    try:
        client = genai.Client(api_key=api_key)

        prompt = f"""
Summarize the following pull request code diff:
{req.diff}
"""

        response = client.models.generate_content(
            model="gemini-2.5-flash",
            contents=prompt,
            config=types.GenerateContentConfig(
                response_mime_type="application/json",
                response_schema=PrSummaryResponse,
                system_instruction="You are an expert tech lead. Read the diff, extract files changed, security/correctness risks, recommended improvements, and determine merge readiness."
            )
        )

        result = json.loads(response.text)
        return result

    except Exception as e:
        print("Error during Gemini API generation:", e)
        raise HTTPException(
            status_code=500,
            detail=f"Failed to generate PR summary: {str(e)}"
        )

@app.post("/generate-tests", response_model=GenerateTestsResponse)
def generate_tests(req: GenerateTestsRequest):
    api_key = os.getenv("GEMINI_API_KEY")
    if not api_key:
        raise HTTPException(
            status_code=500,
            detail="GEMINI_API_KEY is not configured in the environment."
        )

    try:
        client = genai.Client(api_key=api_key)

        prompt = f"""
Generate comprehensive unit tests and mock payloads for the following code file:
Filename: {req.filename}

Here is the source code:
{req.code}
"""

        response = client.models.generate_content(
            model="gemini-2.5-flash",
            contents=prompt,
            config=types.GenerateContentConfig(
                response_mime_type="application/json",
                response_schema=GenerateTestsResponse,
                system_instruction="You are an expert QA Engineer. Read the code, compose unit tests block, list edge cases, and define sample mock payloads JSON string."
            )
        )

        result = json.loads(response.text)
        return result

    except Exception as e:
        print("Error during Gemini API generation:", e)
        raise HTTPException(
            status_code=500,
            detail=f"Failed to generate tests: {str(e)}"
        )

@app.post("/generate-docs", response_model=GenerateDocsResponse)
def generate_docs(req: GenerateDocsRequest):
    api_key = os.getenv("GEMINI_API_KEY")
    if not api_key:
        raise HTTPException(
            status_code=500,
            detail="GEMINI_API_KEY is not configured in the environment."
        )

    try:
        client = genai.Client(api_key=api_key)

        prompt = f"""
Generate README summaries, API documentation, and function schemas for the following code file:
Filename: {req.filename}

Here is the source code:
{req.code}
"""

        response = client.models.generate_content(
            model="gemini-2.5-flash",
            contents=prompt,
            config=types.GenerateContentConfig(
                response_mime_type="application/json",
                response_schema=GenerateDocsResponse,
                system_instruction="You are an expert technical writer. Read the code, write a Markdown readme snippet, map API documentation, and explain function scopes."
            )
        )

        result = json.loads(response.text)
        return result

    except Exception as e:
        print("Error during Gemini API generation:", e)
        raise HTTPException(
            status_code=500,
            detail=f"Failed to generate documentation: {str(e)}"
        )
