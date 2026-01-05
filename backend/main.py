"""
Hiring Test Backend - FastAPI Server

Run with: python main.py
"""

import uvicorn
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from routers import tasks_router, recall_router, slack_router

app = FastAPI(
    title="Hiring Test API",
    description="Backend API for the full-stack developer hiring test",
    version="1.0.0"
)

# CORS middleware for frontend communication
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include routers
app.include_router(tasks_router.router, prefix="/api/tasks", tags=["tasks"])
app.include_router(recall_router.router, prefix="/api/recall", tags=["recall"])
app.include_router(slack_router.router, prefix="/api/slack", tags=["slack-bonus"])


@app.get("/")
def root():
    return {"message": "Hiring Test API is running", "docs": "/docs"}


@app.get("/health")
def health():
    return {"status": "healthy"}


if __name__ == "__main__":
    print("\n" + "="*50)
    print("🚀 Starting Hiring Test Backend Server")
    print("="*50)
    print("   API Docs: http://localhost:8000/docs")
    print("   Health:   http://localhost:8000/health")
    print("="*50 + "\n")
    
    uvicorn.run(
        "main:app",
        host="0.0.0.0",
        port=8000,
        reload=True
    )
