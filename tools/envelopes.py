"""Read the promotional streams through FFmpeg. Retain only amplitude envelopes."""

import json
import subprocess
from pathlib import Path
import numpy as np

home = Path(__file__).resolve().parents[1]
records = json.loads((home / "src/previews.json").read_text())


def measure(track):
    # Read one short frame at a time. Keep neither the compressed stream nor PCM.
    levels = []
    with subprocess.Popen(
        [
            "ffmpeg",
            "-loglevel",
            "error",
            "-i",
            track["src"],
            "-f",
            "f32le",
            "-ac",
            "1",
            "-ar",
            "16000",
            "pipe:1",
        ],
        stdout=subprocess.PIPE,
    ) as process:
        while True:
            frame = np.frombuffer(process.stdout.read(4 * 320), np.float32)
            if len(frame) < 320:
                break
            levels.append(np.sqrt(np.mean(frame**2)) + 0.08 * np.abs(frame).max())
    if len(levels) < 1450 or process.returncode:
        raise ValueError(track["id"])
    bars = np.interp(np.linspace(0, len(levels) - 1, 750), np.arange(len(levels)), levels)
    bars = np.clip((bars / np.percentile(bars, 98)) ** 0.82 * 94, 1, 100)
    return bars.round().astype(int).tolist()


out = [measure(t) for t in records]
(home / "src/envelopes.json").write_text(
    "[\n" + ",\n".join(json.dumps(row, separators=(",", ":")) for row in out) + "\n]\n"
)
