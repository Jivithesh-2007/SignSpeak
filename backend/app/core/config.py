import os
from typing import List, Union
from pydantic import Field

try:
    from pydantic_settings import BaseSettings, SettingsConfigDict
except ImportError:
    # Fallback to Pydantic v1 settings format if pydantic-settings isn't installed
    from pydantic import BaseSettings
    class SettingsConfigDict:
        def __init__(self, **kwargs):
            pass

class Settings(BaseSettings):
    APP_NAME: str = "SignSpeak"
    HOST: str = "localhost"
    PORT: int = 8000
    WEBCAM_INDEX: Union[int, str] = 0
    MODEL_PATH: str = "models/isl_classifier.onnx"
    LABELS_PATH: str = "models/labels.json"
    MIN_DETECTION_CONFIDENCE: float = 0.7
    MIN_TRACKING_CONFIDENCE: float = 0.7
    TTS_ENGINE: str = "pyttsx3"  # pyttsx3 or gtts
    TTS_RATE: int = 150
    TTS_VOLUME: float = 1.0
    SENTENCE_PAUSE_SECONDS: float = 2.0
    WORD_PAUSE_SECONDS: float = 1.0
    MAX_SENTENCE_HISTORY: int = 10
    CORS_ORIGINS: str = "http://localhost:5173"

    # SettingsConfigDict is used in Pydantic V2
    model_config = {
        "env_file": os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(__file__))), ".env"),
        "env_file_encoding": "utf-8",
        "extra": "ignore"
    }

    # Backward compatibility for Pydantic V1 config
    class Config:
        env_file = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(__file__))), ".env")
        env_file_encoding = "utf-8"
        extra = "ignore"

settings = Settings()
