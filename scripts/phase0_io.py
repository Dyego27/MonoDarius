"""Shared paths, atomic writes and basic validation for the channel pipeline."""
from __future__ import annotations

import html
import json
import re
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "data"
RAW = DATA / "raw_youtube"
CHANNELS = ("dariuschallengerreplays", "rank1cn", "chaverin2", "bergxdxd")
LANGUAGES = ("pt", "pt-BR", "en")
VIDEO_ID = re.compile(r"^[A-Za-z0-9_-]{11}$")
CUE = re.compile(
    r"(?m)^\s*(\d{1,3}):(\d{2}):(\d{2})[,.]\d{1,3}\s*-->\s*"
    r"\d{1,3}:\d{2}:\d{2}[,.]\d{1,3}[^\n]*\n"
)


def now():
    return datetime.now(timezone.utc).isoformat(timespec="seconds")


def read_json(path):
    return json.loads(path.read_text(encoding="utf-8-sig"))


def save_json(path, data):
    path.parent.mkdir(parents=True, exist_ok=True)
    tmp = path.with_suffix(path.suffix + ".tmp")
    with tmp.open("w", encoding="utf-8", newline="\n") as out:
        json.dump(data, out, ensure_ascii=False, indent=2)
        out.write("\n")
    tmp.replace(path)


def log(message, root=RAW):
    root.mkdir(parents=True, exist_ok=True)
    # Signed playback URLs have no place in a diagnostic log.
    line = re.sub(r"(https?://\S+?)\?\S+", r"\1?[omitido]", str(message))
    with (root / "progress.log").open("a", encoding="utf-8") as f:
        print(now(), line, file=f)
    print(line, flush=True)


def clean(text):
    text = re.sub(r"<[^>]+>|\{\\[^}]+\}|>>|\[(?:__|\s*__\s*|música|music|aplausos|risos|gemido)\]", " ", html.unescape(text), flags=re.I)
    return " ".join(text.split())


def read_srt(path):
    raw = path.read_text(encoding="utf-8-sig").replace("\r", "")
    cues = list(CUE.finditer(raw))
    for i, match in enumerate(cues):
        h, m, s = map(int, match.groups())
        end = cues[i + 1].start() if i + 1 < len(cues) else len(raw)
        body = re.sub(r"\n\s*\d+\s*$", "", raw[match.end():end])
        for line in body.splitlines():
            if text := clean(line):
                yield h * 3600 + m * 60 + s, text


def expected_languages(info):
    """yt-dlp discards requested_subtitles in the cleaned info.json."""
    available = {key for field in ("automatic_captions", "subtitles", "requested_subtitles")
                 for key, formats in (info.get(field) or {}).items() if formats}
    return [lang for lang in LANGUAGES if lang in available]


def is_video(info):
    return (isinstance(info, dict) and info.get("_type", "video") == "video"
            and isinstance(info.get("id"), str) and VIDEO_ID.fullmatch(info["id"])
            and bool(info.get("title")))


def valid_srt(path):
    try:
        return next(read_srt(path), None) is not None
    except (OSError, UnicodeError):
        return False


def verified_ids(root):
    valid = set()
    for path in root.rglob("*.info.json"):
        try:
            info = read_json(path)
            if not is_video(info) or path.name != info["id"] + ".info.json":
                continue
            if all(valid_srt(path.with_name(f"{info['id']}.{lang}.srt"))
                   for lang in expected_languages(info)):
                valid.add(info["id"])
        except (ValueError, OSError, TypeError, AttributeError):
            continue
    return valid
