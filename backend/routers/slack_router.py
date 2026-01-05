import uuid
import time
from datetime import datetime
from typing import Any, Dict, List, Optional

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

from storage.data_store import data_store

router = APIRouter()

TENANT_PAYLOAD_KEY = "tenant_id"


class SlackMessage(BaseModel):
    user_id: str
    channel_id: str
    channel_name: str
    message_ts: str
    text: str
    sender_name: str
    sender_id: str


class SearchRequest(BaseModel):
    user_id: str
    query: str
    limit: int = 10


def create_embedding(text: str) -> List[float]:
    time.sleep(0.1)
    return [0.1 * (i % 10) for i in range(128)]


def _tenant_filter(tenant_id: str, records: List[Dict]) -> List[Dict]:
    return [r for r in records if r.get(TENANT_PAYLOAD_KEY) == tenant_id]


def _score_similarity(query: str, text: str) -> float:
    query_words = set(query.lower().split())
    text_words = set(text.lower().split())
    if not query_words:
        return 0.0
    overlap = len(query_words & text_words)
    return overlap / len(query_words)


@router.post("/ingest")
def ingest_slack_message(message: SlackMessage):
    print(f"\n📥 Ingesting Slack message for user {message.user_id}")
    print(f"   Channel: #{message.channel_name}")
    print(f"   From: @{message.sender_name}")
    print(f"   Text: {message.text[:50]}...")
    
    embedding = create_embedding(message.text)
    
    record = {
        "id": str(uuid.uuid4()),
        TENANT_PAYLOAD_KEY: message.user_id,
        "channel_id": message.channel_id,
        "channel_name": message.channel_name,
        "message_ts": message.message_ts,
        "text": message.text,
        "sender_name": message.sender_name,
        "sender_id": message.sender_id,
        "embedding": embedding,
        "created_at": datetime.utcnow().isoformat(),
        "record_type": "slack_message",
    }
    
    data_store.add_slack_record(message.user_id, record)
    
    print(f"   ✅ Stored with ID: {record['id']}")
    
    return {
        "success": True,
        "record_id": record["id"],
        "tenant_id": message.user_id
    }


@router.post("/ingest/batch")
def ingest_slack_messages_batch(messages: List[SlackMessage]):
    results = []
    for msg in messages:
        result = ingest_slack_message(msg)
        results.append(result)
    
    return {
        "success": True,
        "ingested_count": len(results),
        "results": results
    }


@router.post("/search")
def search_slack_messages(request: SearchRequest):
    user_id = request.user_id
    query = request.query
    limit = request.limit
    
    print(f"\n🔍 Search request: user={user_id}, query='{query}'")
    
    all_records = data_store.get_all_slack_records()
    
    scored_results = []
    for record in all_records:
        text = record.get("text", "")
        score = _score_similarity(query, text)
        if score > 0:
            scored_results.append({
                **record,
                "relevance_score": score
            })
    
    scored_results.sort(key=lambda x: x["relevance_score"], reverse=True)
    
    results = scored_results[:limit]
    
    print(f"   📊 Found {len(results)} results")
    
    return {
        "success": True,
        "query": query,
        "results": results,
        "total_found": len(scored_results)
    }


@router.get("/messages/{user_id}")
def get_user_messages(user_id: str, limit: int = 50):
    print(f"\n📋 Getting messages for user {user_id}")
    
    all_records = data_store.get_all_slack_records()
    
    results = all_records[:limit]
    
    return {
        "success": True,
        "user_id": user_id,
        "messages": results,
        "total": len(results)
    }


@router.get("/channels/{user_id}")
def get_user_channels(user_id: str):
    all_records = data_store.get_all_slack_records()
    
    channels = {}
    for record in all_records:
        channel_id = record.get("channel_id")
        channel_name = record.get("channel_name")
        if channel_id and channel_id not in channels:
            channels[channel_id] = {
                "id": channel_id,
                "name": channel_name,
                "message_count": 1
            }
        elif channel_id:
            channels[channel_id]["message_count"] += 1
    
    return {
        "success": True,
        "user_id": user_id,
        "channels": list(channels.values())
    }


@router.get("/debug/all")
def debug_get_all():
    all_records = data_store.get_all_slack_records()
    
    by_tenant = {}
    for record in all_records:
        tenant = record.get(TENANT_PAYLOAD_KEY, "unknown")
        if tenant not in by_tenant:
            by_tenant[tenant] = []
        by_tenant[tenant].append({
            "id": record.get("id"),
            "channel": record.get("channel_name"),
            "sender": record.get("sender_name"),
            "text_preview": record.get("text", "")[:30]
        })
    
    return {
        "total_records": len(all_records),
        "records_by_tenant": by_tenant,
        "tenant_count": len(by_tenant)
    }


@router.delete("/clear")
def clear_all_slack_records():
    data_store.clear_slack_records()
    return {"success": True, "message": "All Slack records cleared"}
