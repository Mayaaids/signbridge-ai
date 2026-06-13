import os
import json
import uuid
from datetime import datetime
from typing import Dict, List, Optional
from app.config import settings

# Attempt to load Firebase Admin
firebase_db = None
try:
    if settings.FIREBASE_CREDENTIALS_PATH and os.path.exists(settings.FIREBASE_CREDENTIALS_PATH):
        import firebase_admin
        from firebase_admin import credentials, firestore
        if not firebase_admin._apps:
            cred = credentials.Certificate(settings.FIREBASE_CREDENTIALS_PATH)
            firebase_admin.initialize_app(cred)
        firebase_db = firestore.client()
        settings.USE_FIREBASE = True
        print("[SignBridge DB] Using live Firebase Firestore database.")
except Exception as e:
    print(f"[SignBridge DB] Failed to load Firebase: {e}. Falling back to Local Mock JSON Database.")
    firebase_db = None

# Fallback Local DB implementation
class LocalMockDB:
    def __init__(self, data_dir: str):
        self.data_dir = data_dir
        self.users_file = os.path.join(data_dir, "users.json")
        self.history_file = os.path.join(data_dir, "history.json")
        self.analytics_file = os.path.join(data_dir, "analytics.json")
        self.gestures_file = os.path.join(data_dir, "gestures.json")
        self._init_files()
        
    def _init_files(self):
        for path, default in [
            (self.users_file, {}),
            (self.history_file, {}),
            (self.analytics_file, {}),
            (self.gestures_file, {})
        ]:
            if not os.path.exists(path):
                with open(path, 'w') as f:
                    json.dump(default, f, indent=2)

    def _read(self, filepath: str) -> dict:
        try:
            with open(filepath, 'r') as f:
                return json.load(f)
        except Exception:
            return {}

    def _write(self, filepath: str, data: dict):
        try:
            with open(filepath, 'w') as f:
                json.dump(data, f, indent=2)
        except Exception as e:
            print(f"[Local DB Error] Failed to write to {filepath}: {e}")

    # Users
    def get_user(self, email: str) -> Optional[dict]:
        users = self._read(self.users_file)
        return users.get(email)

    def save_user(self, email: str, user_data: dict) -> dict:
        users = self._read(self.users_file)
        users[email] = user_data
        self._write(self.users_file, users)
        return user_data

    # History
    def get_history(self, user_id: str) -> List[dict]:
        history = self._read(self.history_file)
        user_history = history.get(user_id, [])
        # Return sorted by timestamp descending
        return sorted(user_history, key=lambda x: x.get("timestamp", ""), reverse=True)

    def save_history(self, user_id: str, entry: dict) -> dict:
        history = self._read(self.history_file)
        if user_id not in history:
            history[user_id] = []
        
        # Add id if missing
        if "id" not in entry:
            entry["id"] = str(uuid.uuid4())
        if "timestamp" not in entry:
            entry["timestamp"] = datetime.utcnow().isoformat()
            
        history[user_id].append(entry)
        self._write(self.history_file, history)
        return entry

    def delete_history_item(self, user_id: str, entry_id: str) -> bool:
        history = self._read(self.history_file)
        if user_id not in history:
            return False
        initial_len = len(history[user_id])
        history[user_id] = [x for x in history[user_id] if x.get("id") != entry_id]
        self._write(self.history_file, history)
        return len(history[user_id]) < initial_len

    # Custom Gestures
    def get_custom_gestures(self, user_id: str) -> List[dict]:
        gestures = self._read(self.gestures_file)
        return gestures.get(user_id, [])

    def save_custom_gesture(self, user_id: str, label: str, landmarks: List[List[float]]) -> dict:
        gestures = self._read(self.gestures_file)
        if user_id not in gestures:
            gestures[user_id] = []
            
        gesture_entry = {
            "id": str(uuid.uuid4()),
            "label": label,
            "landmarks": landmarks,
            "created_at": datetime.utcnow().isoformat()
        }
        gestures[user_id].append(gesture_entry)
        self._write(self.gestures_file, gestures)
        return gesture_entry

    def delete_custom_gesture(self, user_id: str, gesture_id: str) -> bool:
        gestures = self._read(self.gestures_file)
        if user_id not in gestures:
            return False
        initial_len = len(gestures[user_id])
        gestures[user_id] = [x for x in gestures[user_id] if x.get("id") != gesture_id]
        self._write(self.gestures_file, gestures)
        return len(gestures[user_id]) < initial_len

    # Analytics
    def get_analytics(self, user_id: str) -> dict:
        analytics = self._read(self.analytics_file)
        return analytics.get(user_id, {
            "accuracy_history": [],
            "most_used_phrases": {},
            "session_history": [],
            "total_predictions": 0,
            "correct_predictions": 0
        })

    def update_analytics(self, user_id: str, stats: dict):
        analytics = self._read(self.analytics_file)
        analytics[user_id] = stats
        self._write(self.analytics_file, analytics)

# Instantiate Database Service
local_db = LocalMockDB(settings.DATA_DIR)

class DatabaseService:
    def __init__(self):
        self.firebase = firebase_db
        self.local = local_db

    # User operations
    def get_user(self, email: str) -> Optional[dict]:
        if self.firebase:
            doc = self.firebase.collection("users").document(email).get()
            return doc.to_dict() if doc.exists else None
        return self.local.get_user(email)

    def save_user(self, email: str, user_data: dict) -> dict:
        if self.firebase:
            self.firebase.collection("users").document(email).set(user_data)
            return user_data
        return self.local.save_user(email, user_data)

    # History operations
    def get_history(self, user_id: str) -> List[dict]:
        if self.firebase:
            docs = self.firebase.collection("users").document(user_id).collection("history").order_by("timestamp", direction="DESCENDING").stream()
            return [doc.to_dict() for doc in docs]
        return self.local.get_history(user_id)

    def save_history(self, user_id: str, entry: dict) -> dict:
        if "id" not in entry:
            entry["id"] = str(uuid.uuid4())
        if "timestamp" not in entry:
            entry["timestamp"] = datetime.utcnow().isoformat()
            
        if self.firebase:
            self.firebase.collection("users").document(user_id).collection("history").document(entry["id"]).set(entry)
            return entry
        return self.local.save_history(user_id, entry)

    def delete_history_item(self, user_id: str, entry_id: str) -> bool:
        if self.firebase:
            try:
                self.firebase.collection("users").document(user_id).collection("history").document(entry_id).delete()
                return True
            except Exception:
                return False
        return self.local.delete_history_item(user_id, entry_id)

    # Custom Gesture operations
    def get_custom_gestures(self, user_id: str) -> List[dict]:
        if self.firebase:
            docs = self.firebase.collection("users").document(user_id).collection("custom_gestures").stream()
            return [doc.to_dict() for doc in docs]
        return self.local.get_custom_gestures(user_id)

    def save_custom_gesture(self, user_id: str, label: str, landmarks: List[List[float]]) -> dict:
        gesture_entry = {
            "id": str(uuid.uuid4()),
            "label": label,
            "landmarks": landmarks,
            "created_at": datetime.utcnow().isoformat()
        }
        if self.firebase:
            self.firebase.collection("users").document(user_id).collection("custom_gestures").document(gesture_entry["id"]).set(gesture_entry)
            return gesture_entry
        return self.local.save_custom_gesture(user_id, label, landmarks)

    def delete_custom_gesture(self, user_id: str, gesture_id: str) -> bool:
        if self.firebase:
            try:
                self.firebase.collection("users").document(user_id).collection("custom_gestures").document(gesture_id).delete()
                return True
            except Exception:
                return False
        return self.local.delete_custom_gesture(user_id, gesture_id)

    # Analytics operations
    def get_analytics(self, user_id: str) -> dict:
        if self.firebase:
            doc = self.firebase.collection("users").document(user_id).collection("analytics").document("summary").get()
            if doc.exists:
                return doc.to_dict()
            return {
                "accuracy_history": [],
                "most_used_phrases": {},
                "session_history": [],
                "total_predictions": 0,
                "correct_predictions": 0
            }
        return self.local.get_analytics(user_id)

    def update_analytics(self, user_id: str, stats: dict):
        if self.firebase:
            self.firebase.collection("users").document(user_id).collection("analytics").document("summary").set(stats)
        else:
            self.local.update_analytics(user_id, stats)

db = DatabaseService()
