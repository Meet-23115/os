import pvporcupine  # type: ignore
import pyaudio  # type: ignore
import struct
import threading
import time
import sys
from typing import Optional, Callable
import requests


class WakeWordDetector:
    def __init__(self, access_key: str, keywords: list = None, on_wake_word: Optional[Callable] = None):
        self.access_key = access_key
        self.keywords = keywords or ["computer"]
        self.on_wake_word = on_wake_word or self.default_wake_word_handler
        self.porcupine = None
        self.pa = None
        self.stream = None
        self.is_listening = False
        self.thread = None
        
    def default_wake_word_handler(self, keyword_index: int):
        """Default handler when wake word is detected"""
        keyword = self.keywords[keyword_index] if keyword_index < len(self.keywords) else "unknown"
        print(f"Wake word detected: '{keyword}'")
    
    def initialize_audio(self):
        """Initialize Porcupine and PyAudio"""
        try:
            # Initialize Porcupine
            self.porcupine = pvporcupine.create(
                access_key=self.access_key, 
                keywords=self.keywords
            )
            
            # Initialize PyAudio
            self.pa = pyaudio.PyAudio()
            
            # Check if audio input device is available
            if self.pa.get_device_count() == 0:
                raise RuntimeError("No audio input devices found")
            
            # Create audio stream
            self.stream = self.pa.open(
                format=pyaudio.paInt16,
                channels=1,
                rate=self.porcupine.sample_rate,
                input=True,
                frames_per_buffer=self.porcupine.frame_length,
                input_device_index=None  # Use default input device
            )
            
            return True
            
        except Exception as e:
            print(f"Failed to initialize audio: {e}")
            self.cleanup()
            return False
    
    def listen_for_wake_word(self):
        """Main listening loop"""
        print(f"Listening for wake words: {self.keywords}")
        print("Press Ctrl+C to stop...")
        
        try:
            while self.is_listening:
                try:
                    # Read audio data
                    pcm = self.stream.read(
                        self.porcupine.frame_length, 
                        exception_on_overflow=False
                    )
                    
                    # Convert to PCM format
                    pcm = struct.unpack_from("h" * self.porcupine.frame_length, pcm)
                    
                    # Process audio for wake word
                    keyword_index = self.porcupine.process(pcm)
                    
                    if keyword_index >= 0:
                        # Wake word detected
                        self.on_wake_word(keyword_index)
                        
                except Exception as e:
                    if self.is_listening:  # Only print error if we're supposed to be listening
                        print(f"Error processing audio: {e}")
                        time.sleep(0.1)  # Brief pause before retrying
                        
        except KeyboardInterrupt:
            print("\nStopping wake word detection...")
        except Exception as e:
            print(f"Unexpected error in listening loop: {e}")
        finally:
            self.cleanup()
    
    def start_listening(self, threaded: bool = True):
        """Start listening for wake words"""
        if self.is_listening:
            print("Already listening for wake words")
            return False
        
        if not self.initialize_audio():
            return False
        
        self.is_listening = True
        
        if threaded:
            self.thread = threading.Thread(target=self.listen_for_wake_word, daemon=True)
            self.thread.start()
            return True
        else:
            self.listen_for_wake_word()
            return True
    
    def stop_listening(self):
        """Stop listening for wake words"""
        self.is_listening = False
        
        if self.thread and self.thread.is_alive():
            print("Waiting for listening thread to stop...")
            self.thread.join(timeout=2.0)
        
        self.cleanup()
    
    def cleanup(self):
        """Clean up resources"""
        try:
            if self.stream:
                self.stream.stop_stream()
                self.stream.close()
                self.stream = None
                
            if self.pa:
                self.pa.terminate()
                self.pa = None
                
            if self.porcupine:
                self.porcupine.delete()
                self.porcupine = None
                
        except Exception as e:
            print(f"Error during cleanup: {e}")
    
    def is_active(self):
        """Check if detector is currently active"""
        return self.is_listening and (self.thread is None or self.thread.is_alive())


def custom_wake_word_handler(keyword_index: int):
    """Custom handler - you can replace this with your own logic"""
    keywords = ["computer"]
    keyword = keywords[keyword_index] if keyword_index < len(keywords) else "unknown"
    print(f"🎤 Wake word '{keyword}' detected! Ready for command...")
    requests.get("http://localhost:3030/listening")
    from listener import recognize_speech_whisper
    recognize_speech_whisper()    
    
    # Add your custom logic here
    # For example: start recording, send signal to main app, etc.


def main():
    """Main function with example usage"""
    access_key = "MD3+JiA8V4q+3Wn7FFWpaiMpWLRxkFPtY8KGNtZr9m/45FXFlZh/Lw=="
    
    # Create detector with custom handler
    detector = WakeWordDetector(
        access_key=access_key,
        keywords=["computer"],
        on_wake_word=custom_wake_word_handler
    )
    
    try:
        # Start listening in background thread
        if detector.start_listening(threaded=True):
            print("Wake word detector started successfully!")
            
            # Keep main thread alive
            while detector.is_active():
                time.sleep(1)
                
        else:
            print("Failed to start wake word detector")
            
    except KeyboardInterrupt:
        print("\nShutting down...")
    except Exception as e:
        print(f"Error: {e}")
    finally:
        detector.stop_listening()
        print("Wake word detector stopped")


if __name__ == "__main__":
    main()