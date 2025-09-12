import edge_tts
import asyncio
import pygame.mixer
import time

async def speak(text):
    tts = edge_tts.Communicate(text, voice="en-US-JennyNeural")
    await tts.save("output.mp3")
    
    pygame.mixer.init()
    pygame.mixer.music.load("output.mp3")
    pygame.mixer.music.play()
    while pygame.mixer.music.get_busy():
        time.sleep(0.1)
    pygame.mixer.quit()

async def introduce():
    asyncio.run(speak("Hello I am Barista"))

if __name__ == "__main__":
    asyncio.run(speak("Hello, I am Barista"))
