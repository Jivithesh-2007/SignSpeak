import time

class LetterBuffer:
    def __init__(self, debounce_duration=1.5):
        self.buffer = []
        self.debounce_duration = debounce_duration
        self.last_letter = None
        self.last_letter_time = 0

    def add_letter(self, letter: str) -> bool:
        """
        Processes a newly recognized letter.
        Returns True if a letter was actually appended to the buffer according to the filters.
        """
        if not letter:
            return False

        letter = letter.upper().strip()
        current_time = time.time()

        # Rule: Append if different from last letter,
        # OR if same letter held for 1.5 consecutive seconds (for double letters)
        if letter != self.last_letter:
            self.buffer.append(letter)
            self.last_letter = letter
            self.last_letter_time = current_time
            return True
        elif current_time - self.last_letter_time >= self.debounce_duration:
            # If same letter held for duration, we add it again
            self.buffer.append(letter)
            self.last_letter_time = current_time
            return True
            
        return False

    def remove_last(self):
        if self.buffer:
            removed = self.buffer.pop()
            # Clear last letter memory so they can type it again immediately if they want
            self.last_letter = None 
            return removed
        return None

    def get_word(self) -> str:
        return "".join(self.buffer)

    def clear(self):
        self.buffer = []
        self.last_letter = None
        self.last_letter_time = 0
