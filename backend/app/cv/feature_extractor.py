import numpy as np

class FeatureExtractor:
    @staticmethod
    def normalize_hand_landmarks(landmarks_list) -> np.ndarray:
        """
        Normalizes a single hand's 21 landmarks.
        landmarks_list: List of dicts, objects, or arrays with x, y, z coordinates.
        Returns a normalized and flattened 63-dimensional numpy array.
        """
        if not landmarks_list or len(landmarks_list) != 21:
            return np.zeros(63)

        # Convert to numpy array of shape (21, 3)
        coords = np.zeros((21, 3))
        for i, lm in enumerate(landmarks_list):
            if hasattr(lm, 'x'):
                coords[i] = [lm.x, lm.y, lm.z]
            elif isinstance(lm, dict):
                coords[i] = [lm.get('x', 0), lm.get('y', 0), lm.get('z', 0)]
            else:
                coords[i] = [lm[0], lm[1], lm[2]]

        # 1. Translate all landmarks relative to wrist (landmark 0)
        wrist = coords[0]
        relative_coords = coords - wrist

        # 2. Scale by Euclidean distance between wrist (0) and middle finger MCP (9)
        middle_mcp = relative_coords[9]
        distance = np.linalg.norm(middle_mcp)

        if distance > 0:
            normalized_coords = relative_coords / distance
        else:
            normalized_coords = relative_coords

        # 3. Flatten to 63-dimensional vector
        return normalized_coords.flatten()

    @classmethod
    def extract_features(cls, hands_landmarks_list) -> np.ndarray:
        """
        Extracts features from detected hands.
        Supports up to 2 hands (left and right), padding the second hand with zeros if missing.
        hands_landmarks_list: List of hand landmarks returned by MediaPipe Hands.
        Returns a 126-dimensional numpy array (concatenation of two hands).
        """
        features_hand1 = np.zeros(63)
        features_hand2 = np.zeros(63)

        # Populate features for detected hands
        if len(hands_landmarks_list) >= 1:
            features_hand1 = cls.normalize_hand_landmarks(hands_landmarks_list[0])
        
        if len(hands_landmarks_list) >= 2:
            features_hand2 = cls.normalize_hand_landmarks(hands_landmarks_list[1])

        # Concatenate both hands = 126 features
        return np.concatenate([features_hand1, features_hand2])
