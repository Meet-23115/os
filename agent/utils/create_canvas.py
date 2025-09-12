import requests
import json
import os
import logging
import time
import re
from dotenv import load_dotenv


load_dotenv()

API_KEY = os.getenv("GOOGLE_API_KEY")
if not API_KEY:
    raise ValueError("Missing GOOGLE_API_KEY in environment variables")

url = f"https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key={API_KEY}"
# Extract the prompt from create_canvas(prompt)

headers = {"Content-Type": "application/json"}

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(message)s"
)
  
def create_canvas(prompt: str):
    """Send input to Gemini AI and parse response."""
    # Remove the closing parenthesis from the prompt if it exists
    if prompt.endswith(")"):
        prompt = prompt[:-1]
    
    payload = {
        "contents": [
            {
                "parts": [
                    {
                        "text": f"""
                    You are an intelligent command processor and intent analyzer.
                    I need you to generate code according to the user commmand, we have a canvas feature we will render your code on a window. your code should fullfill user requirement, give code that goes inside a wrapper div in the body tag and inline css, code for the canvas

                    User input: "{prompt}"

                    Response should only be the code wrapped in ```html and ```
                    """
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
        return {
            "success": True,
            "raw_response": text,
            "timestamp": time.time()
        }

    except Exception as e:
        logging.error(f"Processing error: {str(e)}")
        return {
            "success": False,
            "error": "Processing Error",
            "message": str(e)
        }

def extract_html_code_simple(text):
    """Extract HTML code from markdown-wrapped text"""
    pattern = r'```html\n(.*?)\n```'
    match = re.search(pattern, text, re.DOTALL)
    if match:
        return match.group(1)
    return text  # Return the original text if no HTML blocks found


def send_canvas_code_to_server(canvas_code):
    """Send canvas code to the server with proper error handling"""
    try:
        # Extract HTML from the canvas code if it's wrapped in markdown
        extracted_html = extract_html_code_simple(canvas_code)
        
        if not extracted_html:
            print("No HTML code found in canvas response")
            return False
            
        # Send to server with proper JSON payload
        response = requests.post(
            "http://localhost:3030/canvas", 
            json={"code": extracted_html},  # FIXED: Proper dict structure
            headers={"Content-Type": "application/json"},
            timeout=10
        )
        
        print(f"Canvas response status: {response.status_code}")
        print(f"Canvas response: {response.text}")
        return response.status_code == 200
        
    except requests.exceptions.RequestException as e:
        print(f"Error sending to canvas server: {e}")
        return False
    except Exception as e:
        print(f"Unexpected error: {e}")
        return False



# Call create_canvas function
def execute_canvas(prompt):

    canvas_result = create_canvas(prompt)

    if canvas_result["success"]:
        # Send the canvas code to the server
        canvas_code = canvas_result["raw_response"]
        success = send_canvas_code_to_server(canvas_code)
        
        if success:
            print("Canvas created successfully!")
        else:
            print("Failed to send canvas code to server")
    else:
        print(f"Failed to create canvas: {canvas_result.get('error')}")


if __name__ == "__main__":
    execute_canvas("display a game of snakes")