import asyncio
import json
import base64
import time
import cv2
import numpy as np
from fastapi import APIRouter, WebSocket, WebSocketDisconnect
from app.cv.hand_detector import HandDetector
from app.cv.feature_extractor import FeatureExtractor
from app.ml.classifier import ISLClassifier
from app.nlp.sentence_builder import SentenceBuilder
from app.core.config import settings

router = APIRouter()

@router.websocket("/ws")
async def websocket_endpoint(websocket: WebSocket):
    await websocket.accept()
    print("WebSocket client connected.")

    # Initialize processor states for this connection session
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

    # Variables for Temporal Smoothing (Requirement 3: 5 consecutive predictions)
    consecutive_predictions = 0
    current_prediction_run = None
    last_accepted_gesture = None
    
    prev_frame_time = time.time()

    try:
        while True:
            # Receive frame payload from React client
            data = await websocket.receive_text()
            payload = json.loads(data)
            
            # Read metadata toggle sliders
            auto_speak = payload.get("auto_speak", True)
            tts_speed = payload.get("tts_speed", 150)
            
            # Perform system trigger events from control clicks
            action = payload.get("action")
            if action == "speak":
                sentence_builder.trigger_speak()
            elif action == "clear":
                sentence_builder.clear_all()
            elif action == "clear_history":
                sentence_builder.clear_history()

            # Read raw webcam base64 frame from client
            img_b64 = payload.get("image")
            if not img_b64:
                continue

            # Decode base64 image to OpenCV BGR
            img_bytes = base64.b64decode(img_b64.split(",")[-1])
            np_arr = np.frombuffer(img_bytes, np.uint8)
            frame = cv2.imdecode(np_arr, cv2.IMREAD_COLOR)

            if frame is None:
                continue

            # Flip or check size
            h, w, c = frame.shape
            rgb_frame = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
            
            # Pass to MediaPipe Hands
            annotated_frame, hands_lms, _ = detector.find_hands(rgb_frame, draw=True)
            
            num_hands = len(hands_lms)
            hand_detected = num_hands > 0
            
            # Inform timer
            sentence_builder.update_hand_presence(hand_detected)

            active_label = ""
            confidence = 0.0

            if hand_detected:
                # Step 1: Feature Extraction (Requirement 4)
                features = FeatureExtractor.extract_features(hands_lms)
                
                # Step 2: Model Prediction
                active_label, confidence = classifier.predict(features)

                # Step 3: Temporal Smoothing (Requirement 3)
                if active_label and confidence >= settings.MIN_DETECTION_CONFIDENCE:
                    if active_label == current_prediction_run:
                        consecutive_predictions += 1
                    else:
                        current_prediction_run = active_label
                        consecutive_predictions = 1

                    # Trigger update once 5 consecutive frames confirm the same label
                    if consecutive_predictions >= 5:
                        if active_label != last_accepted_gesture:
                            sentence_builder.process_gesture(active_label)
                            last_accepted_gesture = active_label
                else:
                    consecutive_predictions = 0
                    current_prediction_run = None
            else:
                consecutive_predictions = 0
                current_prediction_run = None
                last_accepted_gesture = None

            # Run autocompletion and pause checks
            if auto_speak:
                sentence_builder.check_idle_timeouts()
            else:
                # Still check word building pause, but don't speak sentence automatically
                elapsed = time.time() - sentence_builder.last_hand_seen_time
                if not sentence_builder.word_completed_triggered and elapsed >= sentence_builder.word_pause_seconds:
                    sentence_builder.trigger_word_completion()

            # Encode processed/annotated OpenCV frame back to JPEG base64
            annotated_bgr = cv2.cvtColor(annotated_frame, cv2.COLOR_RGB2BGR)
            _, buffer = cv2.imencode(".jpg", annotated_bgr)
            out_b64 = base64.b64encode(buffer).decode("utf-8")

            # FPS calculation
            curr_time = time.time()
            fps = 1.0 / (curr_time - prev_frame_time) if curr_time > prev_frame_time else 30.0
            prev_frame_time = curr_time

            # Package output streaming payload (Requirement 3 WS Format)
            response_payload = {
                "frame": f"data:image/jpeg;base64,{out_b64}",
                "current_letter": last_accepted_gesture if (last_accepted_gesture and len(last_accepted_gesture) == 1) else "",
                "confidence": float(confidence),
                "current_word": sentence_builder.get_current_word(),
                "current_sentence": sentence_builder.get_current_sentence(),
                "history": sentence_builder.history,
                "hand_detected": hand_detected,
                "both_hands": num_hands >= 2,
                "status": "recording" if hand_detected else "searching",
                "fps": float(round(fps, 1))
            }

            # Send JSON response back to Client Web Page
            await websocket.send_text(json.dumps(response_payload))

            # Small sleep to prevent bottlenecking CPU cores
            await asyncio.sleep(0.01)

    except WebSocketDisconnect:
        print("WebSocket client disconnected. Cleaning resources.")
    except Exception as e:
        print(f"Error in WebSocket pipeline: {e}")
    finally:
        detector.close()
        try:
            await websocket.close()
        except:
            pass
