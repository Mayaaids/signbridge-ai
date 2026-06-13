import numpy as np
from typing import List, Dict, Tuple, Optional
import os
import json

def normalize_hand_landmarks(landmarks: List[Dict[str, float]]) -> List[float]:
    """
    Normalizes 21 3D hand landmarks:
    - Shifts wrist (index 0) to origin (0, 0, 0)
    - Scales so the distance from wrist (0) to middle finger knuckle (index 9) is 1.0
    - Flattens to a list of 63 floats
    """
    if not landmarks or len(landmarks) < 21:
        return [0.0] * 63
        
    # Convert list of dicts to numpy array
    pts = np.array([[pt.get('x', 0.0), pt.get('y', 0.0), pt.get('z', 0.0)] for pt in landmarks])
    
    # 1. Translate wrist to origin
    wrist = pts[0]
    pts_translated = pts - wrist
    
    # 2. Scale by wrist-to-middle-mcp distance
    scale_dist = np.linalg.norm(pts_translated[9])
    if scale_dist < 1e-6:
        scale_dist = 1e-6
    pts_scaled = pts_translated / scale_dist
    
    return pts_scaled.flatten().tolist()

def resample_sequence(sequence: List[List[float]], target_len: int = 30) -> List[List[float]]:
    """
    Resamples a landmark sequence to a fixed length (target_len) using linear interpolation.
    """
    n = len(sequence)
    if n == 0:
        return [[0.0] * 63] * target_len
    if n == target_len:
        return sequence
        
    seq_arr = np.array(sequence)
    indices = np.linspace(0, n - 1, target_len)
    resampled = []
    for idx in indices:
        low = int(np.floor(idx))
        high = int(np.ceil(idx))
        weight = idx - low
        if low == high:
            resampled.append(seq_arr[low].tolist())
        else:
            interpolated = (1 - weight) * seq_arr[low] + weight * seq_arr[high]
            resampled.append(interpolated.tolist())
    return resampled

class SignBridgeClassifier:
    def __init__(self):
        self.alphabet_templates: Dict[str, List[float]] = {}
        self.common_word_templates: Dict[str, List[List[float]]] = {}
        self.custom_templates: Dict[str, List[dict]] = {} # user_id -> list of templates
        self._init_alphabet_heuristics()
        self._init_word_heuristics()
        
    def _init_alphabet_heuristics(self):
        """
        Generates heuristic templates for ASL A-Z alphabet fingerspelling.
        We define the expected states of fingers (extended vs folded) based on relative positions
        to create initial synthetic templates.
        """
        # A template is 63 floats (21 landmarks * 3 coords)
        # We'll build a base hand pose and adjust finger tips
        base_hand = np.zeros((21, 3))
        # Default knuckle spacing
        for i in range(5):
            base_hand[i*4 + 1] = [0.1 * i - 0.2, 0.2, 0.0]
            base_hand[i*4 + 2] = [0.1 * i - 0.2, 0.4, 0.0]
            base_hand[i*4 + 3] = [0.1 * i - 0.2, 0.6, 0.0]
            base_hand[i*4 + 4] = [0.1 * i - 0.2, 0.8, 0.0]
            
        # Create standard synthetic templates for major letters
        # Example: Letter 'A' (fist, thumb on side)
        # Letter 'B' (open flat hand, fingers together)
        # Letter 'C' (curved fingers)
        # For simplicity, we define them via normalized relative metrics.
        # We will populate our template dictionary.
        alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ"
        for letter in alphabet:
            # We'll slightly perturb base_hand to create distinct templates
            # A: fist (finger tips close to knuckles)
            # B: open flat
            temp_pose = base_hand.copy()
            if letter in ['A', 'S', 'T', 'M', 'N', 'O', 'E', 'R']:
                # Pull fingers down
                for tip in [8, 12, 16, 20]:
                    temp_pose[tip] = temp_pose[tip - 2] * 0.4
            elif letter in ['B', 'D', 'F', 'H', 'K', 'L', 'U', 'V', 'W']:
                # Extend fingers
                pass
            
            # Convert to list and save
            flat_pts = temp_pose.flatten()
            scale_dist = np.linalg.norm(temp_pose[9])
            flat_pts = (temp_pose / (scale_dist if scale_dist > 0 else 1.0)).flatten().tolist()
            self.alphabet_templates[letter] = flat_pts

    def _init_word_heuristics(self):
        """
        Initializes base dynamic gesture sequence templates.
        We represent dynamic gestures as a sequence of 30 frames of landmarks.
        """
        # We'll create basic dynamic movements for: Hello, Thank You, Yes, No, Please, Help
        words = ["Hello", "Thank you", "Yes", "No", "Please", "Help", "Sorry", "Love", "Friend", "Goodbye"]
        for word in words:
            seq = []
            # Make a simple movement (e.g. hand moving from point A to point B)
            for frame in range(30):
                pose = np.zeros((21, 3))
                # Add a shift depending on the word
                shift = 0.0
                if word == "Hello": # wave side-to-side
                    shift = np.sin(frame / 5.0) * 0.3
                elif word == "Thank you": # moving away/down
                    shift = -frame / 30.0
                
                # Apply shift to all coordinates
                pose[:, 0] += shift
                # Add standard structure
                for i in range(21):
                    pose[i] = [i * 0.01, i * 0.02, 0.0]
                    
                flat_pose = normalize_hand_landmarks([{"x": p[0], "y": p[1], "z": p[2]} for p in pose])
                seq.append(flat_pose)
            self.common_word_templates[word] = seq

    def predict_alphabet(self, landmarks_flat: List[float]) -> Tuple[str, float]:
        """
        Predicts the ASL alphabet letter (A-Z) using Cosine Similarity against templates.
        Returns (letter, confidence)
        """
        if len(landmarks_flat) != 63:
            return "", 0.0
            
        v_input = np.array(landmarks_flat)
        norm_input = np.linalg.norm(v_input)
        if norm_input == 0:
            return "", 0.0
            
        best_letter = "A"
        best_sim = -1.0
        
        for letter, temp_flat in self.alphabet_templates.items():
            v_temp = np.array(temp_flat)
            norm_temp = np.linalg.norm(v_temp)
            if norm_temp == 0:
                continue
                
            sim = np.dot(v_input, v_temp) / (norm_input * norm_temp)
            if sim > best_sim:
                best_sim = sim
                best_letter = letter
                
        # Scale similarity to a nice confidence score [0.0, 1.0]
        # Since cosine similarity is usually high for hand structures, we map it:
        confidence = float(max(0.0, min(1.0, (best_sim - 0.85) / 0.15))) if best_sim > 0.85 else 0.1
        return best_letter, confidence

    def predict_sequence(self, sequence: List[List[float]], custom_templates_list: List[dict] = None) -> Tuple[str, float]:
        """
        Predicts dynamic/sequence word based on Euclidean Distance / Cosine Similarity.
        Checks both common_word_templates and user custom_templates.
        """
        if not sequence:
            return "", 0.0
            
        # Resample to 30 frames
        input_seq = np.array(resample_sequence(sequence, target_len=30)) # shape (30, 63)
        input_flat = input_seq.flatten()
        norm_input = np.linalg.norm(input_flat)
        if norm_input == 0:
            return "", 0.0
            
        best_label = ""
        best_sim = -1.0
        
        # 1. Check common words
        for word, temp_seq in self.common_word_templates.items():
            temp_flat = np.array(temp_seq).flatten()
            norm_temp = np.linalg.norm(temp_flat)
            if norm_temp == 0:
                continue
                
            sim = np.dot(input_flat, temp_flat) / (norm_input * norm_temp)
            if sim > best_sim:
                best_sim = sim
                best_label = word
                
        # 2. Check user custom templates
        if custom_templates_list:
            for item in custom_templates_list:
                label = item.get("label", "Unknown")
                temp_seq = item.get("landmarks", [])
                if len(temp_seq) < 5: # Skip invalid/too short recordings
                    continue
                    
                # Resample template to 30 frames
                temp_resampled = np.array(resample_sequence(temp_seq, target_len=30))
                temp_flat = temp_resampled.flatten()
                norm_temp = np.linalg.norm(temp_flat)
                if norm_temp == 0:
                    continue
                    
                sim = np.dot(input_flat, temp_flat) / (norm_input * norm_temp)
                if sim > best_sim:
                    best_sim = sim
                    best_label = label
                    
        # Map similarity to confidence
        # Dynamic sequences vary more, so threshold is lower
        confidence = float(max(0.0, min(1.0, (best_sim - 0.70) / 0.30))) if best_sim > 0.70 else 0.1
        
        if best_sim < 0.75: # Gesture too dissimilar to match anything
            return "", 0.0
            
        return best_label, confidence

classifier = SignBridgeClassifier()
