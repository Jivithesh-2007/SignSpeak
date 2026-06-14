class WordBuffer:
    def __init__(self):
        self.words = []

    def add_word(self, word: str):
        if word and word.strip():
            self.words.append(word.upper().strip())

    def remove_last_word(self):
        if self.words:
            return self.words.pop()
        return None

    def get_sentence(self) -> str:
        return " ".join(self.words)

    def clear(self):
        self.words = []
