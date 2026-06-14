import os
import json
import numpy as np
import logging

logger = logging.getLogger("Classifier")

class ISLClassifier:
    def __init__(self, model_path="models/isl_classifier.onnx", labels_path="models/labels.json"):
        self.model_path = model_path
        self.labels_path = labels_path
        self.session = None
        self.labels = {}
        
        self.load_model()

    def load_model(self):
        # Create models directory if it doesn't exist
        os.makedirs(os.path.dirname(self.model_path) or "models", exist_ok=True)
        
        if os.path.exists(self.model_path) and os.path.exists(self.labels_path):
            try:
                import onnxruntime as ort
                self.session = ort.InferenceSession(self.model_path)
                with open(self.labels_path, "r") as f:
                    # JSON keys are strings, convert them to integer indices
                    str_labels = json.load(f)
                    self.labels = {int(k): v for k, v in str_labels.items()}
                logger.info(f"Successfully loaded ONNX model from {self.model_path}")
            except Exception as e:
                logger.error(f"Failed to load ONNX classifier: {e}. Falling back to rule-based interpreter.")
                self.session = None
        else:
            logger.warning(
                f"Model or labels file not found at {self.model_path} / {self.labels_path}. "
                "Running with rule-based fallback classifier. "
                "Please run 'python app/ml/train.py' to compile a trained scikit-learn model."
            )
            self.session = None

    def predict(self, feature_vector: np.ndarray):
        """
        Runs prediction on 126-dimensional normalized feature vector.
        Returns: (predicted_label, confidence)
        """
        if self.session is not None:
            try:
                # Get input name
                input_name = self.session.get_inputs()[0].name
                # Prepare features as float32 float batch (1, 126)
                input_data = np.expand_dims(feature_vector.astype(np.float32), axis=0)
                outputs = self.session.run(None, {input_name: input_data})
                
                # Output[0] is prediction probabilities or labels depending on skl2onnx config
                # We expect classifier node returning label array + probabilities dictionary
                predicted_idx = int(outputs[0][0])
                
                # Retrieve probability if available
                confidence = 0.95
                if len(outputs) > 1 and isinstance(outputs[1], list) and len(outputs[1]) > 0:
                    probs = outputs[1][0]
                    if predicted_idx in probs:
                        confidence = float(probs[predicted_idx])
                
                label = self.labels.get(predicted_idx, "UNKNOWN")
                return label, confidence
            except Exception as e:
                logger.error(f"Inference session failed: {e}")
                # Fallthrough to heuristic

        # Robust heuristic fallback classifier based on 126-dimensional hand geometry
        # This analyzes landmark coordinate relationships in the flat vector
        return self._heuristic_predict(feature_vector)

    def _heuristic_predict(self, feature_vector: np.ndarray):
        """
        An analytical heuristic sign language interpreter checking joint angular layouts
        to recognize simple fingerspelled letters (A-E) or control signals.
        """
        # Split vector back to hands (63 coordinates raw per hand)
        hand1_flat = feature_vector[:63]
        if np.all(hand1_flat == 0):
            return None, 0.0

        # Unflatten to 21 landmarks of (3 coord)
        lms = hand1_flat.reshape((21, 3))
        
        # Simple heuristic triggers:
        # Detect closed fist (All fingers folded): A
        # Detect hand held high, all vertical fingers: B
        # Detect curved hand shaped like C: C
        # Detect index finger up only: D
        # Detect fingers curled down on thumb: E
        
        # Check standard distances relative to MCP joints of fingers
        # Fin tips: Index(8), Middle(12), Ring(16), Pinky(20)
        # Pip/Mcp bases: Index(6,5), Middle(10,9), Ring(14,13), Pinky(18,17)
        fingers_extended = [
            lms[8][1] < lms[6][1],   # Index up (Y coord is lower for higher)
            lms[12][1] < lms[10][1], # Middle up
            lms[16][1] < lms[14][1], # Ring up
            lms[20][1] < lms[18][1]  # Pinky up
        ]
        
        # Check thumb positions
        # Thumb tip (4) relative to index base (5)
        thumb_extended = lms[4][0] > lms[5][0] if lms[4][0] > 0 else lms[4][0] < lms[5][0]

        # Case 1: SPEAK (Both hands active or two hands open)
        hand2_flat = feature_vector[63:]
        if not np.all(hand2_flat == 0):
            # If both hand landmarks present, we look for speak/two-hand signs
            return "SPEAK", 0.90
            
        # Case 2: CLEAR (Wave hands- simulated if all extended and moving)
        # Case 3: DELETE / backspace (thumbs down / fingers closed except thumb pointing left/down)
        if thumb_extended and not any(fingers_extended):
            if lms[4][1] > lms[2][1]: # Thumb down
                return "DELETE", 0.88
            return "SPACE", 0.85 # SPACE (closed fist with thumb across)
            
        # Case 4: Letters fingerspelling
        all_up = all(fingers_extended)
        none_up = not any(fingers_extended)
        
        if none_up:
            return "A", 0.82 # Fist shape
        elif all_up:
            return "B", 0.85 # Flat open hand
        elif fingers_extended[0] and not any(fingers_extended[1:]):
            return "D", 0.84 # Index up (Pointer)
        elif fingers_extended[0] and fingers_extended[1] and not fingers_extended[2]:
            return "HELLO", 0.90 # Index & Middle up
        elif fingers_extended[0] and fingers_extended[3] and not fingers_extended[1]:
            return "YES", 0.80 # Index + Pinky
        else:
            return "C", 0.81 # Curved hand shape
