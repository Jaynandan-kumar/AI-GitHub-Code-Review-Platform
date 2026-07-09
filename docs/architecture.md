# Platform Architecture & System Design Documentation

This document describes the structural architecture, sequence workflows, and database entity-relationships of the platform.

---

## 🏗️ 1. Architecture Flowchart

```mermaid
graph TD
    User([Developer Browser])
    NextJS[Next.js Client App - Port 3000]
    Express[Express Node.js Server - Port 5000]
    FastAPI[FastAPI Python Service - Port 8000]
    Postgres[(Neon PostgreSQL Cloud)]
    Qdrant[(Local Qdrant Vector DB)]
    Gemini[Google Gemini 2.5 & Embeddings API]

    User <-->|HTTP / WebSockets| NextJS
    NextJS <-->|API Calls| Express
    Express <-->|CRUD Queries| Postgres
    Express <-->|Queue Trigger| FastAPI
    FastAPI <-->|Local Vectors CRUD| Qdrant
    FastAPI <-->|Generative Prompts| Gemini
```

---

## 🔄 2. Code Review Sequence Workflow

```mermaid
sequenceDiagram
    autonumber
    actor Dev as Developer Browser
    participant Exp as Express Server
    participant DB as Postgres Database
    participant W as TaskQueue Worker
    participant Py as Python AI Service
    participant Gem as Gemini API

    Dev->>Exp: POST /api/repositories/:id/review
    Exp->>DB: Create Job status = PENDING
    Exp->>W: Enqueue job payload
    Exp-->>Dev: 202 Accepted (Job ID)
    
    W->>DB: Update Job status = PROCESSING
    W->>Exp: Broadcast "job_progress" (5%) via WebSockets
    W->>Py: POST /review (Code Content)
    Py->>Gem: Generate reviews (gemini-2.5-flash)
    Gem-->>Py: Structured JSON response
    Py-->>W: AI Quality Review Metrics
    
    W->>DB: Update Job status = COMPLETED & Save Result
    W->>Exp: Broadcast "job_progress" (100%) via WebSockets
```

---

## 🗄️ 3. Database Entity-Relationship (ER) Schema

```mermaid
erDiagram
    User {
        string id PK
        string githubId
        string name
        string email
        string avatar
        string githubToken
    }
    Workspace {
        string id PK
        string name
        string ownerId FK
    }
    WorkspaceMember {
        string id PK
        string workspaceId FK
        string userId FK
        string role
    }
    Repository {
        string id PK
        string name
        string fullName
        string workspaceId FK
        string ownerId FK
    }
    PullRequest {
        string id PK
        int number
        string title
        string repositoryId FK
    }
    Review {
        string id PK
        int score
        string summary
        string repositoryHealth
        string pullRequestId FK
    }
    Comment {
        string id PK
        string content
        string pullRequestId FK
        string userId FK
    }
    Job {
        string id PK
        string type
        string status
        int progress
        string result
        string userId FK
    }

    User ||--o{ Workspace : owns
    User ||--o{ WorkspaceMember : member
    Workspace ||--o{ WorkspaceMember : contains
    Workspace ||--o{ Repository : owns
    User ||--o{ Repository : imports
    Repository ||--o{ PullRequest : includes
    PullRequest ||--o{ Review : reviews
    PullRequest ||--o{ Comment : receives
    User ||--o{ Comment : writes
    User ||--o{ Job : triggers
```
