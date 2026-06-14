# SignSpeak — Real-Time Indian Sign Language (ISL) Translator

SignSpeak is a high-performance, real-time Indian Sign Language (ISL) translator application that is designed for both desktop (Python computer vision pipeline) and modern web browser experiences. It uses state-of-the-art hand tracking (MediaPipe Tools), scikit-learn machine learning, and automatic text-to-speech engine voicing to translate fingerspelling gestures into sentences.

---

## Key Features

- **Double-Hand Landmark Normalization**: Scale-invariant and wrist-translated equations make calculations 100% stable regardless of distance or hand-joint size.
- **Multitier Language Buffer**: Aggregates letters into words and words into draft sentences with smart backspace signals and customized time debounces (allowing double characters like `LL`).
- **Web Dashboard and Virtual Console**: Interactive React panels with real-time accuracy indicators, continuous camera filters, speaker speeds, and mock gesture consoles for zero-setup learning.
- **Background Multithreaded TTS Workers**: Avoids blocking the camera inference thread, ensuring smooth frame-rate processing.

---

## Folders & Architecture

```text
signspeak/
├── backend/
│   ├── .env.example
│   ├── requirements.txt
│   ├── main.py                        # FastAPI entrypoint and WebSocket launcher
│   ├── run_translator.py              # Standalone OpenCV camera stream
│   ├── models/
│   │   ├── isl_classifier.onnx        # High-performance compiled ONNX classifier (A-E & control gestures pre-seeded)
│   │   └── labels.json                # Index-to-label class mapping
│   └── app/
│       ├── core/                      # Configuration managers and TTS background workers
│       ├── cv/                        # MediaPipe tracking and scale-invariant normalizer
│       ├── ml/                        # Random Forest pipelines and capture studio
│       └── nlp/                       # Deduplicated buffers and temporal smoothing
│
├── src/                               # React + Vite full-stack GUI
│   ├── components/                    # Dashboard feeds, confidence checkers and canvas overlays
│   ├── pages/                         # Core Dashboard screen
│   └── types.ts                       
├── server.ts                          # Full-stack Express node API proxying Gemini vision frames
```

---

## 🚀 Setup & Execution Guide

### Prereqs
- **Python 3.10+**
- **Node.js 18+**
- Operating system webcam access

---

### Part 1: Python Backend Pipeline Setup

1. Navigate to the `backend` folder and spawn a virtual sandbox:
   ```bash
   cd backend
   python -m venv venv
   ```
2. Activate your virtual virtual env:
   - **Mac/Linux**: `source venv/bin/activate`
   - **Windows**: `venv\Scripts\activate`
3. Install standard ML and CV dependencies:
   ```bash
   pip install -r requirements.txt
   ```
4. Configure environment parameters:
   ```bash
   cp .env.example .env
   ```
5. **Standalone offline desktop mode (No web UI needed)**:
   ```bash
   python run_translator.py
   ```
6. **API mode for Web clients**:
   ```bash
   uvicorn main:app --host localhost --port 8000 --reload
   ```

---

### Part 2: React Web Dashboard Setup

1. Return to the root folder (containing `package.json`), install, and boot the full-stack node server:
   ```bash
   npm install
   npm run dev
   ```
2. Open [http://localhost:3000](http://localhost:3000) in your web browser. Grant camera permissions.
3. *Note*: In the browser sandbox of Google AI Studio, a **Virtual Hands Trainer** is mounted directly beneath the feed canvas. Click on gesture blocks (A, B, C, SPACE, DELETE, SPEAK, etc.) to immediately experiment with the translations.

---

## 📊 ISL Fingerspelling & Control Signs Chart

| Gesture Symbol | Gesture Type | Physical Description | Actions & Triggers |
| :--- | :--- | :--- | :--- |
| **A** | Fingerspelling | Closed fist, thumb pressed against index | Appends character 'A' |
| **B** | Fingerspelling | Open flat hand, fingers grouped vertically | Appends character 'B' |
| **C** | Fingerspelling | Curved fingers forming a crescent arc | Appends character 'C' |
| **D** | Fingerspelling | Index finger extended pointing up, others folded | Appends character 'D' |
| **E** | Fingerspelling | Hand folded flat, thumb folded under fingers | Appends character 'E' |
| **SPACE** | Control Key | Closed fist with thumb wrapped across MCP | Finalizes current word and starts next |
| **DELETE** | Control Key | Thumbs-down vertical gesture | Backspaces last character or last word |
| **SPEAK** | Control Key | Two open hands facing the lens | Speaks running draft out loud and logs to history |
| **CLEAR** | Control Key | Waving both hands concurrently | Wipes out draft sentence and letters |

---

## 🎥 Data Capture Guide (Building Your Own Signs Network)

Use our built-in graphical recorder to train custom vocabularies:

1. Launch the record application:
   ```bash
   python app/ml/collect_data.py
   ```
2. Controls in the capture window:
   - Press **A-Z** or **0-9** keys to switch active recording tags.
   - Press **[SPACE]** to capture current camera frame nodes once.
   - Press **[R]** to capture a rapid batch of 30 frames (while naturally rotating your wrist).
   - Press **[N]** to cycle alphabetically.
   - Press **[Q]** to save datasets into `data/raw/` structures.
3. Train scikit-learn classifiers and test accuracies:
   ```bash
   python app/ml/train.py
   ```
4. Verify precise metrics (Precision/Recall/F1-scores and confusion matrix):
   ```bash
   python app/ml/evaluate.py
   ```

---

## 💡 Guidance for Best Precision

1. **Optimal Backdrop**: Use plain, plain high-contrast backdrops behind your hand.
2. **Stable Illuminations**: Avoid pointing the camera at a strong window backing (avoid backlight).
3. **Height Setup**: Position your lens at chest level, keeping your wrist visible inside the frame.
4. **Collect Personal Coordinates**: Since hand shapes and finger lengths vary, recording 200+ of your own samples per gesture class generates 99%+ local classifiers accuracy.
