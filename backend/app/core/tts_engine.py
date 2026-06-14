import os
import threading
import queue
import time
import logging

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("TTSEngine")

class TTSEngine:
    def __init__(self, engine_type="pyttsx3", rate=150, volume=1.0):
        self.engine_type = engine_type.lower()
        self.rate = rate
        self.volume = volume or 1.0
        self.speaking_queue = queue.Queue()
        self.is_running = True
        
        # Initialize thread
        self.thread = threading.Thread(target=self._worker_loop, daemon=True)
        self.thread.start()
        logger.info(f"TTS Thread started. Engine: {self.engine_type}")

    def speak(self, text: str):
        if not text or not text.strip():
            return
        self.speaking_queue.put(text)
        logger.info(f"Text queued for speech: '{text}'")

    def stop(self):
        self.is_running = False
        self.speaking_queue.put(None)  # Wake up thread to terminate
        if self.thread.is_alive():
            self.thread.join(timeout=1.0)

    def _worker_loop(self):
        # Local imports inside thread to avoid blockages
        pyttsx3_engine = None
        if self.engine_type == "pyttsx3":
            try:
                import pyttsx3
                pyttsx3_engine = pyttsx3.init()
                pyttsx3_engine.setProperty("rate", self.rate)
                pyttsx3_engine.setProperty("volume", self.volume)
            except Exception as e:
                logger.error(f"Failed to initialize pyttsx3: {e}. Falling back to console only.")

        while self.is_running:
            try:
                text = self.speaking_queue.get(timeout=0.5)
                if text is None:
                    break
                
                logger.info(f"Speaking: '{text}'")
                
                if self.engine_type == "gtts":
                    self._speak_gtts(text)
                elif pyttsx3_engine:
                    try:
                        # Say the text
                        pyttsx3_engine.say(text)
                        pyttsx3_engine.runAndWait()
                    except Exception as e:
                        logger.error(f"pyttsx3 speech error: {e}")
                else:
                    # Generic simulated / console speak
                    print(f"[TTS AUDIO]: {text}")
                    time.sleep(0.5)
                    
                self.speaking_queue.task_done()
            except queue.Empty:
                continue
            except Exception as e:
                logger.error(f"Error in TTS worker: {e}")

    def _speak_gtts(self, text: str):
        try:
            from gtts import gTTS
            from playsound import playsound
            import tempfile
            
            tts = gTTS(text=text, lang="en")
            with tempfile.NamedTemporaryFile(suffix=".mp3", delete=False) as f:
                temp_filename = f.name
            
            tts.save(temp_filename)
            playsound(temp_filename)
            
            # Try to delete file
            try:
                os.remove(temp_filename)
            except:
                pass
        except Exception as e:
            logger.error(f"gTTS or playsound failed: {e}. Trying pyttsx3 fallback.")
            # Fallback to pyttsx3 locally inside thread
            try:
                import pyttsx3
                fallback = pyttsx3.init()
                fallback.setProperty("rate", self.rate)
                fallback.setProperty("volume", self.volume)
                fallback.say(text)
                fallback.runAndWait()
            except Exception as fe:
                logger.error(f"pyttsx3 fallback failed: {fe}")
                print(f"[FALLBACK TTS AUDIO]: {text}")

# Global instance
try:
    from app.core.config import settings
    tts_engine = TTSEngine(
        engine_type=settings.TTS_ENGINE,
        rate=settings.TTS_RATE,
        volume=settings.TTS_VOLUME
    )
except ImportError:
    # Allow import standalone without config
    tts_engine = TTSEngine()
