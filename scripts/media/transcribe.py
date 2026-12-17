"""Transcribe a hearing audio file with word timestamps.

Used only to find where known transcript lines fall in the committee video.
The govinfo transcript stays the source of every quote; this output is a locator.
"""
import json
import sys
import wave

import numpy as np

from faster_whisper import WhisperModel

audio, out_json, out_txt = sys.argv[1:4]
model = WhisperModel("base.en", device="cpu", compute_type="int8")
# Read the 16 kHz mono PCM wav ourselves; faster-whisper's own decoder breaks on newer PyAV.
with wave.open(audio, "rb") as w:
    assert w.getframerate() == 16000 and w.getnchannels() == 1 and w.getsampwidth() == 2
    pcm = np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(np.float32) / 32768.0
segments, info = model.transcribe(pcm, word_timestamps=True, vad_filter=True)
rows = []
with open(out_txt, "w") as txt:
    for s in segments:
        rows.append({
            "start": round(s.start, 2),
            "end": round(s.end, 2),
            "text": s.text.strip(),
            "words": [[round(w.start, 2), round(w.end, 2), w.word] for w in (s.words or [])],
        })
        m, sec = divmod(int(s.start), 60)
        h, m = divmod(m, 60)
        txt.write(f"{h:02d}:{m:02d}:{sec:02d} {s.text.strip()}\n")
with open(out_json, "w") as f:
    json.dump({"duration": info.duration, "segments": rows}, f)
print("segments", len(rows), "duration", info.duration)

# Print the segments around the demo lines in the job log, so the timestamps can be read from the run.
for i, r in enumerate(rows):
    t = r["text"].lower()
    if "retire" in t or "transitory" in t or "temporary" in t:
        for k in range(max(0, i - 1), min(len(rows), i + 2)):
            print(f'{rows[k]["start"]:9.2f} {rows[k]["end"]:9.2f}  {rows[k]["text"]}')
        print("--")
