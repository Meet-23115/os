import os
from google import genai
from google.genai import types

# Check if API key is set
api_key = "AIzaSyAbfuaxUndWejSRrTmGfT22CiOe8WV2GNI"
if not api_key:
    print("Please set GOOGLE_API_KEY environment variable")
    exit(1)


# Configure the client with API key
client = genai.Client(api_key=api_key)
    
with open('./screenshot.jpg', 'rb') as f:
    image_bytes = f.read()

response = client.models.generate_content(
model='gemini-2.5-flash',
contents=[
    types.Part.from_bytes(
    data=image_bytes,
    mime_type='image/jpeg',
    ),
    'Caption this image.'
]
)

print(response.text)