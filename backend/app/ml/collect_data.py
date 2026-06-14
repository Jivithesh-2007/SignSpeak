import cv2
import os
import csv
import numpy as np
import time
from app.cv.hand_detector import HandDetector
from app.cv.feature_extractor import FeatureExtractor
from app.core.config import settings

def main():
    print("=========================================================")
    print("  SignSpeak Landmark Collector Started")
    print("=========================================================")
    print("Keyboard Controls:")
    print("  [0-9, A-Z] : Press alphanumeric keys to change labels")
    print("  [SPACE]    : Capture current frame landmarks once")
    print("  [R]        : Record 30 frames continuously (continuous flow)")
    print("  [N]        : Move to next label in standard list")
    print("  [C]        : Reset count of current label")
    print("  [Q]        : Quit and compile csv files")
    print("=========================================================")

    # Initialize MediaPipe Hands wrapper
    detector = HandDetector(
        min_detection_confidence=settings.MIN_DETECTION_CONFIDENCE,
        min_tracking_confidence=settings.MIN_TRACKING_CONFIDENCE
    )

    # Initialize OpenCV stream
    cap = cv2.VideoCapture(settings.WEBCAM_INDEX)
    if not cap.isOpened():
        print("ERROR: Could not open webcam structure. Check WEBCAM_INDEX in settings.")
        return

    # Define gestures vocabulary list
    labels_pool = [
        "A", "B", "C", "D", "E", "F", "G", "H", "I", "J",
        "K", "L", "M", "N", "O", "P", "Q", "R", "S", "T",
        "U", "V", "W", "X", "Y", "Z", "0", "1", "2", "3",
        "4", "5", "6", "7", "8", "9",
        "HELLO", "THANK YOU", "PLEASE", "SORRY", "YES", "NO", "HELP",
        "GOOD", "BAD", "WATER", "FOOD", "HOME", "NAME", "WHERE", "WHAT",
        "HOW", "I_ME", "YOU", "WE", "COME", "GO",
        "SPACE", "DELETE", "SPEAK", "CLEAR"
    ]
    label_idx = 0
    current_label = labels_pool[label_idx]

    # Create CSV saves folder
    raw_dir = "data/raw"
    os.makedirs(raw_dir, exist_ok=True)

    def get_sample_count(lbl):
        csv_path = os.path.join(raw_dir, f"{lbl}.csv")
        if not os.path.exists(csv_path):
            return 0
        try:
            with open(csv_path, "r") as f:
                return sum(1 for _ in csv)
        except:
            return 0

    recording_timer = 0
    is_recording_batches = False
    captured_sequence = 0

    while True:
        ret, frame = cap.read()
        if not ret:
            break

        # Flip horizontally for natural mirror feel
        frame = cv2.flip(frame, 1)
        h, w, c = frame.shape

        # Make a copy for MediaPipe RGB processing
        rgb_frame = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
        
        # Process and draw hand nodes skeleton
        annotated_frame, hands_lms, _ = detector.find_hands(rgb_frame, draw=True)
        # Convert annotated frame back to BGR for OpenCV display
        display_frame = cv2.cvtColor(annotated_frame, cv2.COLOR_RGB2BGR)

        num_hands = len(hands_lms)
        hand_detected = num_hands > 0

        # Feature vector calculations helper
        features = None
        if hand_detected:
            features = FeatureExtractor.extract_features(hands_lms)

        # Retrieve current totals recorded
        samples_recorded = get_sample_count(current_label)

        # Drawing overlays for guidelines
        cv2.putText(display_frame, f"LABEL: {current_label}", (20, 45), 
                    cv2.FONT_HERSHEY_SIMPLEX, 1, (241, 102, 99), 2)
        cv2.putText(display_frame, f"SAMPLES: {samples_recorded} (Target: 200+)", (20, 80), 
                    cv2.FONT_HERSHEY_SIMPLEX, 0.6, (255, 255, 255), 1)
        
        # Hand indicator dots
        status_color = (0, 255, 0) if hand_detected else (0, 0, 255)
        status_text = f"HANDS ACTIVE: {num_hands}" if hand_detected else "NO HAND DETECTED"
        cv2.circle(display_frame, (30, 115), 8, status_color, -1)
        cv2.putText(display_frame, status_text, (50, 120), 
                    cv2.FONT_HERSHEY_SIMPLEX, 0.5, (255, 255, 255), 1)

        # Batch record runner
        if is_recording_batches and hand_detected:
            if captured_sequence < 30:
                csv_path = os.path.join(raw_dir, f"{current_label}.csv")
                with open(csv_path, "a", newline="") as f:
                    writer = csv.writer(f)
                    row = list(features) + [current_label]
                    writer.writerow(row)
                captured_sequence += 1
                time.sleep(0.05) # Throttle capturing speed
            else:
                is_recording_batches = False
                print(f"Batch recording completed for: {current_label}")

        # Show frame
        cv2.imshow("SignSpeak - Data Collector Studio", display_frame)
        
        # Keyboard polling
        key = cv2.waitKey(1) & 0xFF
        
        if key == ord('q') or key == ord('Q'):
            break
        elif key == 32: # SPACE key -> record single landmark row
            if hand_detected:
                csv_path = os.path.join(raw_dir, f"{current_label}.csv")
                with open(csv_path, "a", newline="") as f:
                    writer = csv.writer(f)
                    row = list(features) + [current_label]
                    writer.writerow(row)
                print(f"Recorded single sample for: {current_label}")
            else:
                print("WARNING: Place hand in front of camera to capture.")
        elif key == ord('r') or key == ord('R'):
            if hand_detected:
                is_recording_batches = True
                captured_sequence = 0
                print(f"Starting batch-record (30 frames) for: {current_label}")
            else:
                print("WARNING: Hand must be present to start recording.")
        elif key == ord('n') or key == ord('N'):
            label_idx = (label_idx + 1) % len(labels_pool)
            current_label = labels_pool[label_idx]
            print(f"Switched label to: {current_label}")
        elif key == ord('c') or key == ord('C'):
            csv_path = os.path.join(raw_dir, f"{current_label}.csv")
            if os.path.exists(csv_path):
                os.remove(csv_path)
            print(f"Reset count for label: {current_label}")
        elif ord('a') <= key <= ord('z'):
            char_pressed = chr(key).upper()
            if char_pressed in labels_pool:
                current_label = char_pressed
                label_idx = labels_pool.index(char_pressed)
                print(f"Selected label via keypress: {current_label}")
        elif ord('0') <= key <= ord('9'):
            char_pressed = chr(key)
            if char_pressed in labels_pool:
                current_label = char_pressed
                label_idx = labels_pool.index(char_pressed)
                print(f"Selected label via keypress: {current_label}")

    cap.release()
    cv2.destroyAllWindows()
    print("Landmark collector terminated successfully.")

if __name__ == "__main__":
    main()
