from typing import List, Dict, Tuple, Optional
import time
from app.models.gesture_model import classifier, normalize_hand_landmarks, resample_sequence
from app.database import db

class SessionPredictionState:
    def __init__(self, user_id: str):
        self.user_id = user_id
        self.sentence_words: List[str] = []
        self.rolling_letters: List[str] = []
        self.current_sequence: List[List[float]] = []
        self.last_letter: str = ""
        self.last_letter_time: float = 0.0
        self.last_word: str = ""
        self.last_word_time: float = 0.0
        self.custom_templates = db.get_custom_gestures(user_id)
        
    def refresh_custom_templates(self):
        self.custom_templates = db.get_custom_gestures(self.user_id)

class AIService:
    def __init__(self):
        self.sessions: Dict[str, SessionPredictionState] = {}
        
    def get_or_create_session(self, session_id: str, user_id: str) -> SessionPredictionState:
        if session_id not in self.sessions:
            self.sessions[session_id] = SessionPredictionState(user_id)
        return self.sessions[session_id]
        
    def close_session(self, session_id: str):
        if session_id in self.sessions:
            del self.sessions[session_id]

    def process_frame(self, session_id: str, user_id: str, landmarks: List[Dict[str, float]], mode: str = "alphabet") -> Dict:
        """
        Processes a single video frame containing hand landmarks:
        - mode="alphabet": Performs static ASL A-Z prediction with smoothing.
        - mode="word": Accumulates sequence landmarks for dynamic words/custom gestures.
        - mode="record": Accumulates coordinates for training a custom gesture.
        """
        state = self.get_or_create_session(session_id, user_id)
        
        # 1. Normalize input landmarks
        norm_lm = normalize_hand_landmarks(landmarks)
        
        # Check if hand is actually present
        hand_present = any(lm.get('x', 0) != 0 for lm in landmarks) if landmarks else False
        if not hand_present:
            # If hand disappears in 'word' mode, we treat it as the completion of a gesture!
            # We predict the sequence and clear it.
            if mode == "word" and len(state.current_sequence) > 10:
                word, confidence = classifier.predict_sequence(state.current_sequence, state.custom_templates)
                state.current_sequence = []
                if word and confidence > 0.6:
                    # Avoid duplicate rapid predictions
                    now = time.time()
                    if word != state.last_word or (now - state.last_word_time) > 2.0:
                        state.sentence_words.append(word)
                        state.last_word = word
                        state.last_word_time = now
                        return {
                            "event": "word_prediction",
                            "word": word,
                            "confidence": confidence,
                            "sentence": " ".join(state.sentence_words)
                        }
            return {"event": "no_hand", "sentence": " ".join(state.sentence_words)}

        # Hand IS present:
        if mode == "alphabet":
            # Classify A-Z
            letter, confidence = classifier.predict_alphabet(norm_lm)
            if not letter or confidence < 0.6:
                return {"event": "low_confidence", "sentence": " ".join(state.sentence_words)}
                
            # Smoothing: Append to rolling history
            state.rolling_letters.append(letter)
            if len(state.rolling_letters) > 5:
                state.rolling_letters.pop(0)
                
            # Check if letter is stable (e.g. 4 of last 5 frames are same letter)
            most_common = max(set(state.rolling_letters), key=state.rolling_letters.count)
            stability = state.rolling_letters.count(most_common) / len(state.rolling_letters)
            
            if stability >= 0.8:
                now = time.time()
                # Check if we should append letter to the sentence
                # Requires a small timeout or a new letter to avoid writing "AAAAAAA"
                if most_common != state.last_letter or (now - state.last_letter_time) > 1.5:
                    # If space letter (can represent as 'space' or ' '), append as word separator
                    if most_common == "Space" or most_common == "_":
                        state.sentence_words.append(" ")
                    else:
                        # If the last word was a letters block, append letter to it
                        if state.sentence_words and not state.sentence_words[-1].endswith(" "):
                            state.sentence_words[-1] += most_common
                        else:
                            state.sentence_words.append(most_common)
                            
                    state.last_letter = most_common
                    state.last_letter_time = now
                    
                    return {
                        "event": "alphabet_prediction",
                        "letter": most_common,
                        "confidence": confidence,
                        "sentence": "".join(state.sentence_words)
                    }
            
            return {
                "event": "tracking",
                "letter": letter,
                "confidence": confidence,
                "sentence": "".join(state.sentence_words)
            }
            
        elif mode == "word":
            # Accumulate landmarks for sequence prediction
            state.current_sequence.append(norm_lm)
            # Cap maximum sequence length to prevent overflow
            if len(state.current_sequence) > 90: # 3 seconds max
                word, confidence = classifier.predict_sequence(state.current_sequence, state.custom_templates)
                state.current_sequence = []
                if word and confidence > 0.6:
                    state.sentence_words.append(word)
                    return {
                        "event": "word_prediction",
                        "word": word,
                        "confidence": confidence,
                        "sentence": " ".join(state.sentence_words)
                    }
            return {
                "event": "capturing_sequence",
                "frames_captured": len(state.current_sequence)
            }
            
        elif mode == "record":
            # For recording custom gesture coordinates
            # Client triggers this and we just return count of frames captured
            state.current_sequence.append(norm_lm)
            return {
                "event": "recording",
                "frames_captured": len(state.current_sequence)
            }
            
        return {"event": "idle"}

    def stop_recording(self, session_id: str, user_id: str, label: str) -> Dict:
        """
        Stops recording and saves accumulated sequence as a custom gesture in Firestore/Mock DB
        """
        state = self.get_or_create_session(session_id, user_id)
        sequence = state.current_sequence
        state.current_sequence = [] # Clear sequence
        
        if len(sequence) < 10:
            return {"status": "error", "message": "Recording too short. Please record for at least 1-2 seconds."}
            
        # Resample to 30 frames for normalized storage
        resampled = resample_sequence(sequence, target_len=30)
        
        # Save to DB
        entry = db.save_custom_gesture(user_id, label, resampled)
        
        # Refresh session cache
        state.refresh_custom_templates()
        
        return {
            "status": "success",
            "gesture_id": entry["id"],
            "label": label,
            "frames": len(resampled)
        }

    def clear_sentence(self, session_id: str, user_id: str) -> str:
        state = self.get_or_create_session(session_id, user_id)
        state.sentence_words = []
        state.rolling_letters = []
        state.current_sequence = []
        state.last_letter = ""
        state.last_word = ""
        return ""

ai_service = AIService()
