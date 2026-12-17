"""Build the public asset overlay for the versioned Orbit layout.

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
    version = re.search(r"/orbit-v(\d+)/", data["road.js"])[1]
    if f"learning-orbit-{version}'" not in data["learn-worker.js"]:
        raise ValueError("Worker and release version differ")
    prefix = f"/orbit-v{version}/"
    for name in ("studio.js", "practice.js"):
        text = re.sub(r'href="(paper|second)', lambda m: 'href="' + prefix + m[1], data[name])
        for asset in ("still.svg", "wings.svg"):
            text = text.replace("/" + asset, prefix + asset)
        if prefix + prefix[1:] in text:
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
    # Ship each indexed chapter separately. Original pages are staged outside Git.
    meta=json.loads(data['parallel.js'].split('=',1)[1].strip().rstrip(';'))
    for book, pages in meta['books'].items():
        if not re.fullmatch(r'C0(?:6|7|8|910)_(?:EFT|GC)',book):raise ValueError(book)
        for unit in set(pages.values()):
            assert type(unit) is int
            name=f'texts/{book}/{unit}.json'
            data[name]=(public/name).read_text(encoding='utf8')
            part=json.loads(data[name])
            assert part['book']==book and part['unit']==unit
            assert set(part['pages'])=={k for k,v in pages.items() if v==unit}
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
