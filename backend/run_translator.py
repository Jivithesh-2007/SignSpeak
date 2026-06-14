import sys
import os

# Put root backend on python lookup path
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from app.cv.webcam_stream import run_webcam_loop

if __name__ == "__main__":
    try:
        run_webcam_loop()
    except KeyboardInterrupt:
        print("\nShutdown signal captured. Terminating SignSpeak Translation Stream.")
        sys.exit(0)
