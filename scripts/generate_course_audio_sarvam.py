"""
ELVORA TECHNOLOGIES — Course Audio Narration & Mentor Briefing Generator
Using Sarvam AI Text-to-Speech (TTS) API (bulbul:v3)
"""

import os
import sys
import json
import base64
import urllib.request
import urllib.error
import wave
import io
import re

API_KEY = os.environ.get("SARVAM_API_KEY", "")
OUTPUT_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "assets", "audio"))
os.makedirs(OUTPUT_DIR, exist_ok=True)

NARRATIONS = {
    "mod1_mentor_brief": {
        "speaker": "shubh",
        "lang": "en-IN",
        "chunks": [
            "Welcome to Elvora Technologies Engineering Academy. I am Aarav Mehta, Principal Systems and AI Architect.",
            "In Module 1, we deconstruct Python from the CPU and memory level up.",
            "Many beginners treat Python as just a scripting tool. But at enterprise scale, understanding CPython bytecode, heap pointer mechanics, and the PyObject layout is what separates junior coders from production infrastructure engineers.",
            "Pay close attention to how immutable types behave when rebound in memory, and complete the three practical challenges before attempting the seven-question technical assessment. Let us begin."
        ]
    },
    "mod1_fun_activity": {
        "speaker": "priya",
        "lang": "en-IN",
        "chunks": [
            "Hey interns! Let's explore our live CPython Bytecode and Opcode Inspector below the theory notes.",
            "When you write a simple expression like x equals 10 plus 5, Python compiles it into stack virtual machine instructions.",
            "It executes LOAD_CONST 10, LOAD_CONST 5, BINARY_OP, and STORE_NAME x.",
            "Try toggling between the code snippets in the interactive widget to see how Python compiles your logic into opcodes!"
        ]
    },
    "mod2_mentor_brief": {
        "speaker": "shubh",
        "lang": "en-IN",
        "chunks": [
            "Welcome to Module 2. We explore conditional control flow, short-circuit evaluation, and high-throughput loops.",
            "In production microservices handling millions of concurrent requests, an unoptimized while loop or redundant check can trigger CPU throttling.",
            "Notice how Python optimizes the range object to consume constant O(1) memory, regardless of size. Dive into the practical challenges."
        ]
    },
    "mod3_mentor_brief": {
        "speaker": "priya",
        "lang": "en-IN",
        "chunks": [
            "In Module 3, we dive into Python's core data structures.",
            "Why do dictionaries and sets achieve average O(1) lookups while lists take O(n)? Because of open-addressing hash tables!",
            "Master hash collisions, tuple immutability, and write high-performance list and dictionary comprehensions."
        ]
    },
    "mod4_mentor_brief": {
        "speaker": "shubh",
        "lang": "en-IN",
        "chunks": [
            "Module 4 covers functions, variable scope, closures, and modular engineering.",
            "Learn how Python resolves identifiers using the LEGB rule, master variable-length args and kwargs, and author reusable latency timing decorators.",
            "Always wrap entry points in if __name__ == '__main__' to ensure your modules remain cleanly importable."
        ]
    },
    "mod5_mentor_brief": {
        "speaker": "shubh",
        "lang": "en-IN",
        "chunks": [
            "Welcome to Module 5 on Object-Oriented Programming and domain modeling.",
            "We treat classes as architectural blueprints. Master encapsulation with property decorators, single and multiple inheritance using super(), and implement dunder special methods like repr, str, and len."
        ]
    },
    "mod6_mentor_brief": {
        "speaker": "priya",
        "lang": "en-IN",
        "chunks": [
            "In Module 6, we tackle file streams, JSON serialization, and structured exception handling.",
            "Never leave file descriptors dangling: always use the with statement context manager. Catch specific exceptions first, and author custom business exception classes for fault-tolerant resilience."
        ]
    },
    "mod7_mentor_brief": {
        "speaker": "shubh",
        "lang": "en-IN",
        "chunks": [
            "Module 7 explores advanced language internals: iterators, generators, custom context managers, and regular expressions.",
            "Notice how generator functions yield values lazily, preserving gigabytes of memory when streaming large data feeds."
        ]
    },
    "mod8_mentor_brief": {
        "speaker": "shubh",
        "lang": "en-IN",
        "chunks": [
            "Welcome to the final capstone: Module 8. Here, we build real-world systems connecting to SQLite databases and HTTP REST APIs.",
            "Always use parameterized queries with question mark placeholders to prevent SQL injection vulnerabilities, and build clean REST endpoints following FastAPI architectural patterns."
        ]
    }
}

def generate_wav_for_narrations():
    url = "https://api.sarvam.ai/text-to-speech"
    headers = {
        "Content-Type": "application/json",
        "api-subscription-key": API_KEY
    }

    for track_name, item in NARRATIONS.items():
        out_wav_path = os.path.join(OUTPUT_DIR, f"{track_name}.wav")
        print(f"\nProcessing '{track_name}' ({len(item['chunks'])} chunks)...")
        
        all_frames = []
        sample_rate = 22050
        n_channels = 1
        samp_width = 2

        for i, text in enumerate(item["chunks"]):
            payload = {
                "inputs": [text.strip()],
                "target_language_code": item["lang"],
                "speaker": item["speaker"],
                "model": "bulbul:v3"
            }
            req = urllib.request.Request(url, data=json.dumps(payload).encode("utf-8"), headers=headers, method="POST")
            
            try:
                with urllib.request.urlopen(req, timeout=30) as resp:
                    resp_data = json.loads(resp.read().decode("utf-8"))
                    audio_b64 = resp_data.get("audios", [])[0]
                    raw_wav = base64.b64decode(audio_b64)
                    
                    # Parse WAV in memory to extract raw PCM audio frames
                    with wave.open(io.BytesIO(raw_wav), "rb") as w:
                        sample_rate = w.getframerate()
                        n_channels = w.getnchannels()
                        samp_width = w.getsampwidth()
                        frames = w.readframes(w.getnframes())
                        all_frames.append(frames)
                    print(f"  [+] Chunk {i+1}/{len(item['chunks'])} generated ({len(frames)} audio bytes)")
            except Exception as e:
                print(f"  [-] Failed chunk {i+1}: {e}")

        if all_frames:
            with wave.open(out_wav_path, "wb") as out_wav:
                out_wav.setnchannels(n_channels)
                out_wav.setsampwidth(samp_width)
                out_wav.setframerate(sample_rate)
                for frames in all_frames:
                    out_wav.writeframes(frames)
            
            # Check duration
            with wave.open(out_wav_path, "rb") as check_w:
                dur = check_w.getnframes() / check_w.getframerate()
            print(f"[SUCCESS] Combined '{track_name}.wav' created: {dur:.2f} seconds ({os.path.getsize(out_wav_path)} bytes)")

if __name__ == "__main__":
    generate_wav_for_narrations()
