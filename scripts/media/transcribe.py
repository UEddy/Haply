"""Transcribe a hearing audio file with word timestamps.

Used only to find where known transcript lines fall in the committee video.
The govinfo transcript stays the source of every quote; this output is a locator.
"""
import json
import sys

from faster_whisper import WhisperModel

audio, out_json, out_txt = sys.argv[1:4]
model = WhisperModel("base.en", device="cpu", compute_type="int8")
segments, info = model.transcribe(audio, word_timestamps=True, vad_filter=True)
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
