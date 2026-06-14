from pydantic import BaseModel
from typing import List, Optional

class RecognitionResponse(BaseModel):
    current_letter: Optional[str] = ""
    confidence: float = 0.0
    current_word: Optional[str] = ""
    current_sentence: Optional[str] = ""
    history: List[str] = []
    hand_detected: bool = False
    both_hands: bool = False
    status: str = "recording"
    fps: float = 0.0
