from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel
from typing import List, Optional
from app.auth import get_current_user
from app.database import db

router = APIRouter(prefix="/history", tags=["history"])

class HistoryEntry(BaseModel):
    title: str
    transcript: List[dict] # list of {"speaker": "deaf"|"hearing", "text": str, "timestamp": str}
    duration_seconds: int

@router.get("", response_model=List[dict])
async def get_history(current_user: dict = Depends(get_current_user)):
    user_id = current_user.get("id")
    return db.get_history(user_id)

@router.post("", status_code=status.HTTP_201_CREATED)
async def create_history(entry: HistoryEntry, current_user: dict = Depends(get_current_user)):
    user_id = current_user.get("id")
    # Save history
    entry_dict = entry.model_dump() if hasattr(entry, "model_dump") else entry.dict()
    saved = db.save_history(user_id, entry_dict)

    
    # Also trigger analytics update!
    analytics = db.get_analytics(user_id)
    analytics["total_predictions"] = analytics.get("total_predictions", 0) + len(entry.transcript)
    analytics["session_history"].append({
        "session_id": saved["id"],
        "timestamp": saved["timestamp"],
        "message_count": len(entry.transcript),
        "duration": entry.duration_seconds
    })
    
    # Count phrases
    most_used = analytics.get("most_used_phrases", {})
    for item in entry.transcript:
        text = item.get("text", "").strip()
        if text:
            most_used[text] = most_used.get(text, 0) + 1
    analytics["most_used_phrases"] = most_used
    
    db.update_analytics(user_id, analytics)
    return saved

@router.delete("/{entry_id}")
async def delete_history(entry_id: str, current_user: dict = Depends(get_current_user)):
    user_id = current_user.get("id")
    success = db.delete_history_item(user_id, entry_id)
    if not success:
        raise HTTPException(status_code=404, detail="Conversation not found")
    return {"status": "success", "message": "Conversation history deleted"}
