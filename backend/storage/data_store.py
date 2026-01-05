"""
In-Memory Data Store

A simple in-memory storage for the hiring test.
In production, this would be Qdrant, PostgreSQL, etc.
"""

from typing import Any, Dict, List
from threading import Lock


class DataStore:
    """
    Thread-safe in-memory data store.
    
    Stores records by user_id (tenant) for multi-tenancy.
    Also has a separate store for Slack messages (bonus challenge).
    """
    
    def __init__(self):
        # Main records store: user_id -> list of records
        self._records: Dict[str, List[Dict[str, Any]]] = {}
        self._lock = Lock()
        
        # Slack messages store (for bonus challenge)
        self._slack_records: Dict[str, List[Dict[str, Any]]] = {}
        self._slack_lock = Lock()
    
    # ========================================
    # Main Records (Tasks 1 & 2)
    # ========================================
    
    def add_record(self, user_id: str, record: Dict[str, Any]) -> None:
        """Add a record for a user."""
        with self._lock:
            if user_id not in self._records:
                self._records[user_id] = []
            self._records[user_id].append(record)
    
    def get_records(self, user_id: str) -> List[Dict[str, Any]]:
        """Get all records for a user."""
        with self._lock:
            return self._records.get(user_id, []).copy()
    
    def get_all_records(self) -> List[Dict[str, Any]]:
        """Get all records across all users."""
        with self._lock:
            all_records = []
            for records in self._records.values():
                all_records.extend(records)
            return all_records
    
    def get_total_count(self) -> int:
        """Get total record count across all users."""
        with self._lock:
            return sum(len(records) for records in self._records.values())
    
    def clear_records(self, user_id: str = None) -> None:
        """Clear records for a user or all users."""
        with self._lock:
            if user_id:
                self._records.pop(user_id, None)
            else:
                self._records.clear()
    
    # ========================================
    # Slack Records (Bonus Challenge)
    # ========================================
    
    def add_slack_record(self, user_id: str, record: Dict[str, Any]) -> None:
        """Add a Slack record for a user."""
        with self._slack_lock:
            if user_id not in self._slack_records:
                self._slack_records[user_id] = []
            self._slack_records[user_id].append(record)
    
    def get_slack_records(self, user_id: str) -> List[Dict[str, Any]]:
        """Get Slack records for a specific user (properly isolated)."""
        with self._slack_lock:
            return self._slack_records.get(user_id, []).copy()
    
    def get_all_slack_records(self) -> List[Dict[str, Any]]:
        """
        Get ALL Slack records across ALL users.
        
        WARNING: This method returns data from all tenants.
        Using this in user-facing endpoints without filtering
        is a security vulnerability!
        """
        with self._slack_lock:
            all_records = []
            for records in self._slack_records.values():
                all_records.extend(records)
            return all_records
    
    def get_slack_record_count(self, user_id: str = None) -> int:
        """Get Slack record count for a user or all users."""
        with self._slack_lock:
            if user_id:
                return len(self._slack_records.get(user_id, []))
            return sum(len(records) for records in self._slack_records.values())
    
    def clear_slack_records(self, user_id: str = None) -> None:
        """Clear Slack records for a user or all users."""
        with self._slack_lock:
            if user_id:
                self._slack_records.pop(user_id, None)
            else:
                self._slack_records.clear()


# Global singleton instance
data_store = DataStore()
