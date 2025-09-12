import os
from google import genai
from google.genai import types
import requests 
import asyncio
from text_to_speech import speak

# Check if API key is set
api_key = "AIzaSyAbfuaxUndWejSRrTmGfT22CiOe8WV2GNI"
def google(content="today's news"):
    result = "sorry something did not go as planned"

    if not api_key:
        print("Please set GOOGLE_API_KEY environment variable")
        exit(1)

    try:
        # Configure the client with API key
        client = genai.Client(api_key=api_key)
        
        try:
            # Define the grounding tool
            grounding_tool = types.Tool(
                google_search=types.GoogleSearch()
            )

            # Configure generation settings
            config = types.GenerateContentConfig(
                tools=[grounding_tool]
            )

            # Make the request
            response = client.models.generate_content(
                model="gemini-2.0-flash-exp",  # Updated model name
                contents=content,
                config=config,
            )

            # Print the grounded response
            result = response.text
            
            # Check for citations/grounding metadata
            if hasattr(response, 'candidates') and response.candidates:
                candidate = response.candidates[0]
                
            

            
        except Exception as e:
            print(f"Method 1 failed: {e}")
            
            # Try with different model names
            print("\nMethod 2: Try with different model")
            try:
                response = client.models.generate_content(
                    model="gemini-1.5-flash",
                    contents=content,
                    config=config,
                )

                result = response.text
                
            except Exception as e2:
                print(f"Method 2 failed: {e2}")
                
                # Try without grounding
                print("\nMethod 3: Basic request without grounding")
                try:
                    basic_response = client.models.generate_content(
                        model="gemini-1.5-flash",
                        contents=content,
                    )
                    result = response.text
                    
                except Exception as e3:
                    print(f"Method 3 failed: {e3}")
        print(result)

        requests.get(f"http://localhost:3030/open?text={result}")
        asyncio.run(speak(result))
        requests.get("http://localhost:3030/close")

    except ImportError as import_error:
        print(f"Import error: {import_error}")
        
    except Exception as main_error:
        print(f"Main error: {main_error}")

