# ai_backend.py
import os
import json
import time
import re
import logging
import requests
from flask import Flask, request, jsonify
from flask_cors import CORS
from flask_socketio import SocketIO, emit
from dotenv import load_dotenv

# Load environment variables from .env file
load_dotenv()

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(message)s"
)

# Flask app setup
app = Flask(__name__)
CORS(app)  # Allow CORS for frontend
socketio = SocketIO(app, cors_allowed_origins="*")

# API setup
API_KEY = os.getenv("GOOGLE_API_KEY")
if not API_KEY:
    raise ValueError("Missing GOOGLE_API_KEY in environment variables")

url = f"https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key={API_KEY}"
headers = {"Content-Type": "application/json"}

# Available functions
AVAILABLE_FUNCTIONS = ['take_screenshot()', 'google_search(string to search)' , 'make_a_file()', 'edit_a_file()', 'create_canvas(prompt to generate canvas code)  [canvas is a feature which will display code per the user requirement, in the params you should give the user requirement promp for ex: create_canvas(generate a list of 5 good movies) this will display a screen on which we will render the user requirement for example list of movies]']


def extract_response_parts(json_text: str):
    """Extract INTENT, ACTION, and OUTPUT from AI response."""
    try:
        response_data = json.loads(json_text)
        return {
            "intent": response_data.get("INTENT", "unknown"),
            "action": response_data.get("ACTION", "none"),
            "output": response_data.get("OUTPUT", "No output provided")
        }
    except json.JSONDecodeError:
        intent_match = re.search(r'"INTENT":\s*"([^"]+)"', json_text)
        action_match = re.search(r'"ACTION":\s*"([^"]+)"', json_text)
        output_match = re.search(r'"OUTPUT":\s*"([^"]+)"', json_text)

        return {
            "intent": intent_match.group(1) if intent_match else "unknown",
            "action": action_match.group(1) if action_match else "none",
            "output": output_match.group(1) if output_match else json_text
        }


def process_ai_input(prompt: str):
    """Send input to Gemini AI and parse response."""
    payload = {
        "contents": [
            {
                "parts": [
                    {
                        "text": f"""
                    You are an intelligent command processor and intent analyzer.

                    Available functions: {AVAILABLE_FUNCTIONS}
                    If user intent funciton is not in the available functions please try to give appropriate response because no action will be triggered then and if no action is required give action none
                    if you are unable to provide the information try using google_search function
                    User input: "{prompt}"

                    Respond ONLY in strict JSON format:
                    {{
                        "INTENT": "[what the user wants to do]",
                        "ACTION": "[specific command or steps]",
                        "OUTPUT": "[response to user]"
                    }}
                    """,

                    }
                ]
            }
        ]
    }

    try:
        response = requests.post(url, headers=headers, data=json.dumps(payload))
        if response.status_code != 200:
            return {
                "success": False,
                "error": f"API Error: {response.status_code}",
                "message": response.text
            }

        data = response.json()
        candidates = data.get("candidates", [])
        if not candidates:
            return {"success": False, "error": "No candidates returned from AI"}

        processed_data = candidates[0].get("content", {}).get("parts", [{}])[0]
        text = processed_data.get("text", "{}")
        logging.info(f"Raw AI Response: {text}")

        parsed_text = extract_response_parts(text)
        return {
            "success": True,
            "raw_response": text,
            "parsed_response": parsed_text,
            "timestamp": time.time()
        }

    except Exception as e:
        logging.error(f"Processing error: {str(e)}")
        return {
            "success": False,
            "error": "Processing Error",
            "message": str(e)
        }
  

# ------------------ Run Server + Console Mode ------------------
if __name__ == "__main__":
    print("Starting AI Backend Server...")
    try:
        inp = requests.get("http://localhost:3030/input").json()
        print(f"Input received: {inp['message']}")

        if inp['message'] in ["exit", "quit", ""]:
            print("Exiting console mode...")
            requests.get("http://localhost:3030/close")
            exit()

        result = process_ai_input(inp['message'])
        if result["success"]:
            try:
                import asyncio
                from text_to_speech import speak
                response = result["parsed_response"]["output"]
                action = result["parsed_response"]["action"]
                print(f"Action to execute: {action}")
                
                # Parse the action to extract function name and prompt

                if action == "none":

                    requests.get(f"http://localhost:3030/open?text={response}")
                    asyncio.run(speak(response))
                    requests.get("http://localhost:3030/close")
                else:
                    from execute_function import execute_function

                    prompt = result['parsed_response']['action']
                    print(prompt)
                    execute_function(prompt)
                    
            except Exception as e:
                print(f"Could not trigger action: {e}")
                import traceback
                traceback.print_exc()
        else:
            print("Error:", result.get("error"), "-", result.get("message"))
            
    except requests.exceptions.RequestException as e:
        print(f"Error connecting to input server: {e}")
    except KeyError as e:
        print(f"Missing key in response: {e}")
    except Exception as e:
        print(f"Unexpected error: {e}")
        import traceback
        traceback.print_exc()
                