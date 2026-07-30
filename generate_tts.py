import os
from openai import OpenAI
from dotenv import load_dotenv

load_dotenv()

client = OpenAI(api_key=os.environ.get("OPENAI_API_KEY"))

output_dir = "frontend/public"
os.makedirs(output_dir, exist_ok=True)

phrases = {
    "dispatch.mp3": "Campaign parameters locked. Dispatching.",
    "success.mp3": "Mission accomplished. Standing by.",
    "fail.mp3": "Agent has failed. Please try again.",
    "save.mp3": "Draft saved successfully."
}

for filename, text in phrases.items():
    print(f"Generating {filename}...")
    response = client.audio.speech.create(
        model="tts-1",
        voice="onyx",
        input=text
    )
    response.stream_to_file(os.path.join(output_dir, filename))

print("All TTS files generated successfully!")
