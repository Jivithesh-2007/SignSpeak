import sys
import os
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
import uvicorn

# Ensure backend root is on Python's module lookup path
current_dir = os.path.dirname(os.path.abspath(__file__))
if current_dir not in sys.path:
    sys.path.insert(0, current_dir)

from app.core.config import settings
from app.routers import ws

def create_app() -> FastAPI:
    app = FastAPI(
        title=settings.APP_NAME,
        description="Real-Time Indian Sign Language Translation API with MediaPipe Hands & ML",
        version="1.0.0"
    )

    # Configure CORS (Requirement 13)
    origins = [o.strip() for o in settings.CORS_ORIGINS.split(",") if o.strip()]
    app.add_middleware(
        CORSMiddleware,
        allow_origins=origins + ["*"], # Safe for localhost developer preview
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    # Mount routers
    app.include_router(ws.router)

    @app.get("/")
    def read_root():
        return {
            "app": settings.APP_NAME,
            "status": "online",
            "message": "Fingerspelling and Gestures Classifier API active. Bind to WebSocket /ws to stream frames.",
            "config": {
                "min_detection_confidence": settings.MIN_DETECTION_CONFIDENCE,
                "word_pause_seconds": settings.WORD_PAUSE_SECONDS,
                "sentence_pause_seconds": settings.SENTENCE_PAUSE_SECONDS,
                "tts_engine": settings.TTS_ENGINE,
                "model_path": settings.MODEL_PATH
            }
        }

    return app

app = create_app()

if __name__ == "__main__":
    # Load configuration
    uvicorn.run("main:app", host=settings.HOST, port=settings.PORT, reload=True)
