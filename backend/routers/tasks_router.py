import asyncio
import time
import uuid
import random
from datetime import datetime, timezone, timedelta
from typing import Any, Dict, List, Optional

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

from storage.data_store import data_store

router = APIRouter()

MOCK_TIMEZONES = [
    timezone.utc,
    timezone(timedelta(hours=5, minutes=30)),
    timezone(timedelta(hours=-8)),
    timezone(timedelta(hours=-5)),
    timezone(timedelta(hours=9)),
    timezone(timedelta(hours=1)),
]


class WebhookPayload(BaseModel):
    stream_id: str
    user_id: str
    content: str
    metadata: Dict[str, Any] = {}
    source_timezone: Optional[str] = None


class ProcessResponse(BaseModel):
    success: bool
    record_id: str
    processing_time_ms: int


def get_random_timezone_datetime() -> str:
    tz = random.choice(MOCK_TIMEZONES)
    now_in_tz = datetime.now(tz)
    
    if tz == timezone.utc:
        if random.random() > 0.5:
            return now_in_tz.strftime("%Y-%m-%dT%H:%M:%S") + "Z"
        else:
            return now_in_tz.isoformat()
    else:
        return now_in_tz.isoformat()


async def simulate_embedding_generation(text: str) -> List[float]:
    await asyncio.sleep(2.5)
    return [0.1 * (i % 10) for i in range(len(text) % 100 + 50)]


async def simulate_database_write(record: Dict[str, Any]) -> str:
    await asyncio.sleep(1.5)
    
    record_id = str(uuid.uuid4())
    record["id"] = record_id
    record["created_at"] = get_random_timezone_datetime()
    
    data_store.add_record(record["user_id"], record)
    
    return record_id


async def process_single_webhook(payload: WebhookPayload) -> Dict[str, Any]:
    start_time = time.time()
    
    print(f"   📥 Processing stream {payload.stream_id}...")
    
    embedding = await simulate_embedding_generation(payload.content)
    
    record = {
        "user_id": payload.user_id,
        "stream_id": payload.stream_id,
        "content": payload.content,
        "metadata": payload.metadata,
        "embedding": embedding,
        "source_timezone": payload.source_timezone,
    }
    
    record_id = await simulate_database_write(record)
    
    elapsed_ms = int((time.time() - start_time) * 1000)
    print(f"   ✅ Stream {payload.stream_id} complete ({elapsed_ms}ms)")
    
    return {
        "success": True,
        "record_id": record_id,
        "processing_time_ms": elapsed_ms
    }


@router.post("/process")
async def process_webhooks(payloads: List[WebhookPayload]):
    print(f"\n{'='*50}")
    print(f"📨 Received {len(payloads)} webhook payloads")
    print(f"{'='*50}")
    
    start_time = time.time()
    results = []
    
    for payload in payloads:
        result = await process_single_webhook(payload)
        results.append(result)
    
    total_time_ms = int((time.time() - start_time) * 1000)
    
    print(f"\n{'='*50}")
    print(f"✅ All webhooks processed in {total_time_ms}ms")
    print(f"{'='*50}\n")
    
    return {
        "status": "completed",
        "total_processed": len(results),
        "total_time_ms": total_time_ms,
        "results": results
    }


@router.get("/status")
def get_status():
    return {
        "status": "ready",
        "records_count": data_store.get_total_count()
    }
