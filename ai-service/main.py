import os
import json
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
from typing import List, Optional
from google import genai
from google.genai import types
from dotenv import load_dotenv

load_dotenv()

app = FastAPI(title="AI Code Review Service")

# Request and response models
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
        # Initialize Google GenAI client
        client = genai.Client(api_key=api_key)

        prompt = f"""
Analyze the following source code files. Perform a thorough review checking for:
1. Code Quality, Readability, and Best Practices.
2. Bugs, Null Pointer risks, async/promise mistakes, race conditions, or logic errors.
3. Security vulnerabilities (SQL Injection, XSS, Hardcoded secrets/API keys, weak crypto).
4. Performance issues (inefficient loops, N+1 queries, missing caching).

Here is the source code:
{req.code}
"""

        # Request structured JSON output using Pydantic schema
        response = client.models.generate_content(
            model="gemini-2.5-flash",
            contents=prompt,
            config=types.GenerateContentConfig(
                response_mime_type="application/json",
                response_schema=ReviewResponse,
                system_instruction="You are an expert senior software engineer and security auditor. Provide accurate, helpful, and concise reviews."
            )
        )

        # Parse and return JSON response
        result_json = json.loads(response.text)
        return result_json

    except Exception as e:
        print("Error during Gemini API generation:", e)
        raise HTTPException(
            status_code=500,
            detail=f"Failed to generate AI code review report: {str(e)}"
        )
