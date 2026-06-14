import time
from typing import List, Dict, Any
from app.nlp.letter_buffer import LetterBuffer
from app.nlp.word_buffer import WordBuffer
from app.core.tts_engine import tts_engine

class SentenceBuilder:
    def __init__(self, word_pause_seconds=1.0, sentence_pause_seconds=2.0, max_history=10):
        self.letter_buffer = LetterBuffer()
        self.word_buffer = WordBuffer()
        
        self.word_pause_seconds = word_pause_seconds
        self.sentence_pause_seconds = sentence_pause_seconds
        self.max_history = max_history
        self.history: List[str] = []
        
        # Idle tracking
        self.last_hand_seen_time = time.time()
        self.is_hand_currently_present = False
        
        self.word_completed_triggered = True
        self.sentence_completed_triggered = True

    def update_hand_presence(self, present: bool):
        """
        Informs the sentence builder whether a hand was detected in the current frame.
        Useful for auto-idle timers.
        """
        self.is_hand_currently_present = present
        if present:
            self.last_hand_seen_time = time.time()
            self.word_completed_triggered = False
            self.sentence_completed_triggered = False

    def process_gesture(self, label: str):
        """
        Decodes recognized gesture and manages character-stream logic.
        """
        if not label:
            return

        label = label.upper().strip()

        # Handle special control gestures
        if label == "SPACE":
            self.trigger_word_completion()
        elif label == "DELETE" or label == "DEL":
            # If we have letters in buffer, delete last character
            if len(self.letter_buffer.buffer) > 0:
                self.letter_buffer.remove_last()
            else:
                # Else delete last word in sentence
                self.word_buffer.remove_last_word()
        elif label == "SPEAK":
            self.trigger_speak()
        elif label == "CLEAR":
            self.clear_all()
        else:
            # Standard fingerspelling characters, digits or direct vocabulary words
            if len(label) == 1:
                # Character fingerspelling
                self.letter_buffer.add_letter(label)
            else:
                # Direct word gesture (e.g. "HELLO"), immediately finalize word
                self.trigger_word_completion()
                self.word_buffer.add_word(label)

    def trigger_word_completion(self):
        """
        Compiles the letters currently in the letter buffer into a word
        and pushes it to the word buffer.
        """
        current_word = self.letter_buffer.get_word()
        if current_word:
            self.word_buffer.add_word(current_word)
            self.letter_buffer.clear()
        self.word_completed_triggered = True

    def trigger_speak(self) -> str:
        """
        Finalizes the sentence, triggers TTS in a separate thread,
        saves to history log, and clears running text.
        """
        # Complete any leftover word first
        self.trigger_word_completion()
        
        full_sentence = self.word_buffer.get_sentence()
        if full_sentence:
            # Trigger asynchronous TTS
            tts_engine.speak(full_sentence)
            
            # Save to history log
            self.history.insert(0, full_sentence)
            if len(self.history) > self.max_history:
                self.history = self.history[:self.max_history]
            
            # Clear text displays
            self.word_buffer.clear()
            self.letter_buffer.clear()
            
            self.sentence_completed_triggered = True
            return full_sentence
            
        return ""

    def check_idle_timeouts(self):
        """
        Checks if elapsed idle time requires auto-completion of word or speaking sentence.
        Should be called inside the main application loop.
        """
        if self.is_hand_currently_present:
            return

        elapsed = time.time() - self.last_hand_seen_time

        # Idle Timeout 1: Complete current word
        if not self.word_completed_triggered and elapsed >= self.word_pause_seconds:
            self.trigger_word_completion()
            
        # Idle Timeout 2: Speak total sentence
        if not self.sentence_completed_triggered and elapsed >= self.sentence_pause_seconds:
            self.trigger_speak()

    def get_current_word(self) -> str:
        return self.letter_buffer.get_word()

    def get_current_sentence(self) -> str:
        return self.word_buffer.get_sentence()

    def clear_all(self):
        self.letter_buffer.clear()
        self.word_buffer.clear()
        self.word_completed_triggered = True
        self.sentence_completed_triggered = True

    def clear_history(self):
        self.history = []
