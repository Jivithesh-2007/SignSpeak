import cv2
import mediapipe as mp
import numpy as np

class HandDetector:
    def __init__(self, min_detection_confidence=0.7, min_tracking_confidence=0.7):
        self.mp_hands = mp.solutions.hands
        self.hands = self.mp_hands.Hands(
            static_image_mode=False,
            max_num_hands=2,
            min_detection_confidence=min_detection_confidence,
            min_tracking_confidence=min_tracking_confidence
        )
        self.mp_draw = mp.solutions.drawing_utils
        self.mp_drawing_styles = mp.solutions.drawing_styles

    def find_hands(self, frame, draw=True):
        """
        Receives an RGB image, processes it with MediaPipe Hands,
        and optionally draws the skeletons and keypoints on-screen.
        Returns:
            processed_frame: RGB frame with or without drawing
            all_hands_landmarks: List of landmarks for each hand
            raw_results: MediaPipe Hands output object
        """
        # MediaPipe expects RGB
        results = self.hands.process(frame)
        
        all_hands_landmarks = []
        if results.multi_hand_landmarks:
            for hand_lms in results.multi_hand_landmarks:
                # Store original landmarks
                all_hands_landmarks.append(hand_lms.landmark)
                
                # Draw if requested
                if draw:
                    self.mp_draw.draw_landmarks(
                        frame,
                        hand_lms,
                        self.mp_hands.HAND_CONNECTIONS,
                        self.mp_drawing_styles.get_default_hand_landmarks_style(),
                        self.mp_drawing_styles.get_default_hand_connections_style()
                    )
                    
        return frame, all_hands_landmarks, results

    def close(self):
        self.hands.close()
