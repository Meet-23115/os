import speech_recognition as sr
import requests
from ai import process_ai_input


def recognize_speech_whisper():
    recognizer = sr.Recognizer()
    with sr.Microphone() as source:
        print("Listening...")
        recognizer.adjust_for_ambient_noise(source, duration=1)
        try:
            audio = recognizer.listen(source, timeout=3, phrase_time_limit=15) # Capture audio for 5 seconds
        
            text = recognizer.recognize_google(audio).strip()  # Use Google Web Speech API
            if text:
                print(text)

                #     user_inp = input("You: ")
                if text in ["exit", "quit"]:
                    print("Exiting console mode...")
                    requests.get("http://localhost:3030/close")

                result = process_ai_input(text)
                if result["success"]:
                    try:
                        import asyncio
                        from text_to_speech import speak
                        requests.get("http://localhost:3030/open", params={"text": result["parsed_response"]["output"]})
                        asyncio.run(speak(result["parsed_response"]["output"]))
                        requests.get("http://localhost:3030/close", params={"text": result["parsed_response"]["output"]})
                        
                    except Exception as e:
                        print("Could not trigger Electron:", e)
                else:
                    print("Error:", result.get("error"), "-", result.get("message"))
            else:
                print("No speech detected.")
            return text
        except sr.UnknownValueError:
            print("Could not understand audio.")
        except sr.RequestError:
            print("Could not request results, check your internet connection.")
            
        except sr.WaitTimeoutError:
            print("Phrase did not start")
        return ""
            
            

# Call function
if __name__ == "__main__":
    recognize_speech_whisper()
