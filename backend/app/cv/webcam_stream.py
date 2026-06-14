import cv2
import time
import sys
from app.cv.hand_detector import HandDetector
from app.cv.feature_extractor import FeatureExtractor
from app.ml.classifier import ISLClassifier
from app.nlp.sentence_builder import SentenceBuilder
from app.core.config import settings

def run_webcam_loop():
    print("=========================================================")
    print("  SignSpeak Offline Lens Streamer   ")
    print("=========================================================")
    print("Initializing webcam index...", settings.WEBCAM_INDEX)
    
    # Release any existing opencv grabs on initialization
    cap = cv2.VideoCapture(settings.WEBCAM_INDEX)
    if not cap.isOpened():
        print("ERROR: Could not capture webcam. Please verify connection and indices in settings.")
        sys.exit(1)

    # Initialize nodes
    detector = HandDetector(
        min_detection_confidence=settings.MIN_DETECTION_CONFIDENCE,
        min_tracking_confidence=settings.MIN_TRACKING_CONFIDENCE
    )
    classifier = ISLClassifier(
        model_path=settings.MODEL_PATH,
        labels_path=settings.LABELS_PATH
    )
    sentence_builder = SentenceBuilder(
        word_pause_seconds=settings.WORD_PAUSE_SECONDS,
        sentence_pause_seconds=settings.SENTENCE_PAUSE_SECONDS,
        max_history=settings.MAX_SENTENCE_HISTORY
    )

    # Variables for Temporal Smoothing (Requirement 3: "Temporal smoothing 5 consecutive same-label frames is mandatory")
    consecutive_predictions = 0
    current_prediction_run = None
    last_accepted_gesture = None
    
    # FPS tracking
    prev_frame_time = 0
    new_frame_time = 0

    print("Offline Webcam loop running. Press [ESC] to terminate.")

    while True:
        ret, frame = cap.read()
        if not ret:
            print("ERROR: Frame capture failed.")
            break

        # Flip horizontally for mirror effect
        frame = cv2.flip(frame, 1)
        h, w, c = frame.shape

        # MediaPipe expects RGB
        rgb_frame = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
        annotated_frame, hands_lms, _ = detector.find_hands(rgb_frame, draw=True)
        display_frame = cv2.cvtColor(annotated_frame, cv2.COLOR_RGB2BGR)

        num_hands = len(hands_lms)
        hand_detected = num_hands > 0
        sentence_builder.update_hand_presence(hand_detected)

        active_label = None
        confidence = 0.0

        if hand_detected:
            # Step 1: Feature Extraction
            features = FeatureExtractor.extract_features(hands_lms)
            
            # Step 2: Classifier Prediction
            active_label, confidence = classifier.predict(features)

            # Step 3: Temporal Smoothing (Requirement 3)
            if active_label and confidence >= settings.MIN_DETECTION_CONFIDENCE:
                if active_label == current_prediction_run:
                    consecutive_predictions += 1
                else:
                    current_prediction_run = active_label
                    consecutive_predictions = 1

                # Accept predicted sign only after 5 consecutive identical predictions
                if consecutive_predictions >= 5:
                    if active_label != last_accepted_gesture:
                        sentence_builder.process_gesture(active_label)
                        last_accepted_gesture = active_label
                        print(f"[RECOGNIZED SIGN ACCEPTED]: {active_label} ({confidence*100:.1f}%)")
            else:
                current_prediction_run = None
                consecutive_predictions = 0
        else:
            # Reset temporal states if hands disappear
            current_prediction_run = None
            consecutive_predictions = 0
            last_accepted_gesture = None

        # Check Idle timers for autocompleting word/sentences
        sentence_builder.check_idle_timeouts()

        # Compute real-time FPS
        new_frame_time = time.time()
        fps = 0.0
        if prev_frame_time > 0:
            fps = 1.0 / (new_frame_time - prev_frame_time)
        prev_frame_time = new_frame_time

        # Draw informational panel overlays (Requirement 7)
        curr_word = sentence_builder.get_current_word()
        curr_sentence = sentence_builder.get_current_sentence()

        cv2.putText(display_frame, f"FPS: {fps:.1f}", (w - 120, 30), 
                    cv2.FONT_HERSHEY_SIMPLEX, 0.5, (0, 255, 0), 1)

        # Drawing labels under video
        cv2.rectangle(display_frame, (0, h - 90), (w, h), (15, 23, 42), -1)
        cv2.putText(display_frame, f"ACTIVE: {last_accepted_gesture or 'NONE'}", (20, h - 55), 
                    cv2.FONT_HERSHEY_SIMPLEX, 0.6, (99, 102, 241), 2)
        cv2.putText(display_frame, f"WORD: {curr_word or '(building)'}", (20, h - 20), 
                    cv2.FONT_HERSHEY_SIMPLEX, 0.6, (255, 255, 255), 1)
        cv2.putText(display_frame, f"SENTENCE: {curr_sentence or '(waiting)'}", (w // 2, h - 35), 
                    cv2.FONT_HERSHEY_SIMPLEX, 0.6, (50, 200, 50), 1)

        # Show frame in OpenCV window
        cv2.imshow("SignSpeak Desktop", display_frame)

        # Key check
        key = cv2.waitKey(1) & 0xFF
        if key == 27: # ESC key to quit
            break

    # Resource releasing (Requirement 6)
    cap.release()
    detector.close()
    cv2.destroyAllWindows()
    print("Standalone stream closed gracefully.")

if __name__ == "__main__":
    run_webcam_loop()
