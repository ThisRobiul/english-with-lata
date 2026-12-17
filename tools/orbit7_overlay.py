"""Build the public asset overlay for the verified Orbit V7 layout.

Use a private output path. This tool does not connect to the server or database.
The existing deployment supplies the index shell, artwork, books, data and
paper6 assets. Retain those files in the new directory before switching index.
"""
import argparse
import base64
import hashlib
import json
from pathlib import Path
import re
import zlib


ASSETS = (
    "course.js syllabus.js parallel.js reader.js studio.js practice.js road.js lota.css "
    "learn-worker.js learn.webmanifest offline.html paper7.html paper8.html "
    "paper9.html second7.html second8.html second9.html"
).split()


def build():
    public = Path(__file__).resolve().parents[1] / "public"
    data = {n: (public / n).read_text(encoding="utf-8") for n in ASSETS}
    for name in ("studio.js", "practice.js"):
        text = re.sub(r'href="(paper|second)', r'href="/orbit-v7/\1', data[name])
        for asset in ("still.svg", "wings.svg"):
            text = text.replace("/" + asset, "/orbit-v7/" + asset)
        if "/orbit-v7/orbit-v7/" in text:
            raise ValueError("Duplicate version prefix")
        data[name] = text
    records = json.loads(data["course.js"].split("=", 1)[1].strip().rstrip(";"))
    if len({r["id"] for r in records}) != len(records):
        raise ValueError("Duplicate course IDs")
    for book, count in (("C08_EFT", 11), ("C0910_EFT", 16)):
        if {r["u"] for r in records if r["b"] == book} != set(range(1, count + 1)):
            raise ValueError(book)
    for name in ASSETS:
        if name.endswith(".html") and name != "offline.html":
            if name not in data["studio.js"] and not name.startswith("second"):
                raise ValueError(name)
    raw = json.dumps(data, separators=(",", ":"), ensure_ascii=False).encode()
    return raw, len(records)


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--output", type=Path)
    args = parser.parse_args()
    raw, count = build()
    print(count, hashlib.sha256(raw).hexdigest())
    if args.output:
        with args.output.open("xb") as f:
            f.write(base64.b64encode(zlib.compress(raw, 9)))
