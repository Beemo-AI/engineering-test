from datetime import datetime, timedelta, timezone
from typing import Any, Dict, List, Optional

from fastapi import APIRouter, HTTPException, Query
from pydantic import BaseModel

from storage.data_store import data_store

router = APIRouter()


class RecallRequest(BaseModel):
    user_id: str
    days_back: int = 5
    user_timezone: Optional[str] = None


class RecallResponse(BaseModel):
    success: bool
    items: List[Dict[str, Any]]
    query_info: Dict[str, Any]


def parse_timezone_offset(tz_string: Optional[str]) -> timezone:
    if not tz_string or tz_string == "Z":
        return timezone.utc
    
    try:
        sign = 1 if tz_string[0] == '+' else -1
        parts = tz_string[1:].split(':')
        hours = int(parts[0])
        minutes = int(parts[1]) if len(parts) > 1 else 0
        return timezone(timedelta(hours=sign * hours, minutes=sign * minutes))
    except (ValueError, IndexError):
        return timezone.utc


def parse_stored_datetime(datetime_str: str) -> datetime:
    if not datetime_str:
        return None
    
    try:
        if datetime_str.endswith('Z'):
            datetime_str = datetime_str[:-1] + '+00:00'
        
        parsed = datetime.fromisoformat(datetime_str)
        return parsed
        
    except ValueError:
        try:
            return datetime.strptime(datetime_str, "%Y-%m-%dT%H:%M:%S.%f")
        except ValueError:
            return datetime.strptime(datetime_str, "%Y-%m-%dT%H:%M:%S")


def filter_by_date_range(
    records: List[Dict[str, Any]], 
    days_back: int,
    user_timezone_str: Optional[str] = None
) -> List[Dict[str, Any]]:
    cutoff_date = datetime.now() - timedelta(days=days_back)
    
    filtered = []
    for record in records:
        try:
            created_at_str = record.get("created_at") or record.get("indexed_at")
            
            if not created_at_str:
                continue
            
            record_date = parse_stored_datetime(created_at_str)
            
            if record_date is None:
                continue
            
            try:
                if record_date.tzinfo is not None:
                    record_date_naive = record_date.replace(tzinfo=None)
                else:
                    record_date_naive = record_date
                
                if record_date_naive >= cutoff_date:
                    filtered.append(record)
            except TypeError:
                pass
                
        except Exception as e:
            pass
    
    return filtered


@router.post("/items")
def recall_items(request: RecallRequest):
    user_id = request.user_id
    days_back = request.days_back
    user_tz = request.user_timezone or "Z"
    
    print(f"\n🔍 Recall request: user={user_id}, days_back={days_back}, user_tz={user_tz}")
    
    all_records = data_store.get_records(user_id)
    
    if not all_records:
        return {
            "success": True,
            "items": [],
            "query_info": {
                "user_id": user_id,
                "days_back": days_back,
                "user_timezone": user_tz,
                "total_user_records": 0,
                "filtered_count": 0,
                "cutoff_date": (datetime.now() - timedelta(days=days_back)).isoformat(),
                "server_time": datetime.now().isoformat(),
            }
        }
    
    filtered_records = filter_by_date_range(all_records, days_back, user_tz)
    
    cutoff_display = datetime.now() - timedelta(days=days_back)
    
    print(f"   📊 Found {len(filtered_records)}/{len(all_records)} records in date range")
    
    sample_timezones = []
    for r in all_records[:3]:
        created_at = r.get("created_at", "N/A")
        sample_timezones.append(created_at)
    
    return {
        "success": True,
        "items": filtered_records,
        "query_info": {
            "user_id": user_id,
            "days_back": days_back,
            "user_timezone": user_tz,
            "total_user_records": len(all_records),
            "filtered_count": len(filtered_records),
            "cutoff_date": cutoff_display.isoformat(),
            "server_time_naive": datetime.now().isoformat(),
            "sample_record_timestamps": sample_timezones,
        }
    }


@router.get("/debug/records/{user_id}")
def debug_records(user_id: str):
    records = data_store.get_records(user_id)
    
    debug_info = []
    for record in records:
        created_at = record.get("created_at") or record.get("indexed_at")
        
        has_timezone = False
        tz_offset = "none (naive)"
        
        if created_at:
            if created_at.endswith('Z'):
                has_timezone = True
                tz_offset = "UTC (Z)"
            elif '+' in created_at[-6:] or (created_at[-6:].count('-') > 0 and ':' in created_at[-6:]):
                has_timezone = True
                for i in range(len(created_at) - 1, -1, -1):
                    if created_at[i] in ['+', '-'] and i > 10:
                        tz_offset = created_at[i:]
                        break
        
        debug_info.append({
            "id": record.get("id"),
            "content_preview": record.get("content", "")[:40] + "...",
            "created_at_raw": created_at,
            "has_timezone": has_timezone,
            "timezone_offset": tz_offset,
        })
    
    return {
        "user_id": user_id,
        "total_records": len(records),
        "server_time_naive": datetime.now().isoformat(),
        "server_time_utc": datetime.now(timezone.utc).isoformat(),
        "records": debug_info,
    }


@router.get("/debug/timezone-test")
def debug_timezone_test():
    now_naive = datetime.now()
    now_utc = datetime.now(timezone.utc)
    now_ist = datetime.now(timezone(timedelta(hours=5, minutes=30)))
    now_pst = datetime.now(timezone(timedelta(hours=-8)))
    
    return {
        "server_naive": now_naive.isoformat(),
        "server_utc": now_utc.isoformat(),
        "same_moment_in_ist": now_ist.isoformat(),
        "same_moment_in_pst": now_pst.isoformat(),
    }
