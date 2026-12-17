"""Uncapped /videos inventory and resumable metadata-only collection."""
from __future__ import annotations

import os
import re
import shutil
import subprocess
import sys
import time
from importlib.util import find_spec

from phase0_io import CHANNELS, RAW, ROOT, VIDEO_ID, log, now, save_json, verified_ids

ARCHIVE = RAW / "archive.txt"
MANIFEST = RAW / "inventory.json"
RATE_LIMIT = re.compile(r"(?:HTTP(?: Error)?[: ]+429\b|too many requests|rate[- ]limit(?:ed)?\b)", re.I)
NETWORK_DENIED = re.compile(r"WinError 10013|network is unreachable|permission denied.*socket", re.I)
BASE = [
    "--ignore-config", "--encoding", "utf-8", "--no-color", "--no-progress",
    "--skip-download", "--sleep-requests", "1", "--socket-timeout", "35",
    "--retries", "4", "--extractor-retries", "4",
    "--retry-sleep", "http:exp=3:120", "--retry-sleep", "extractor:exp=3:120",
    "--ignore-errors", "--no-write-playlist-metafiles",
]
INDEX = ["--flat-playlist", "--print", "INDEX|%(id)s|%(availability)s|%(playlist_count)s"]
DETAILS = [
    "--lazy-playlist", "--write-info-json", "--write-auto-sub", "--write-sub", "--sub-lang", "pt,pt-BR,en",
    "--convert-subs", "srt", "--sleep-subtitles", "2", "--ignore-no-formats-error",
    "--download-archive", str(ARCHIVE), "--force-write-archive",
    "-o", str(RAW / "%(channel)s" / "%(id)s.%(ext)s"),
]


def executable():
    if find_spec("yt_dlp"):
        return [sys.executable, "-m", "yt_dlp"]
    if path := shutil.which("yt-dlp"):
        return [path]
    raise RuntimeError("Instale yt-dlp ou use Coletar.cmd.")


def reconcile(archive, good):
    """An archived ID without its metadata or advertised SRT must be retried."""
    archive.parent.mkdir(parents=True, exist_ok=True)
    previous = archive.read_text(encoding="utf-8-sig").splitlines() if archive.exists() else []
    others = [line for line in previous if line and not line.startswith("youtube ")]
    rows = others + ["youtube " + vid for vid in sorted(good)]
    if rows != previous or not archive.exists():
        tmp = archive.with_suffix(".tmp")
        tmp.write_text("".join(row + "\n" for row in rows), encoding="utf-8")
        tmp.replace(archive)


def invoke(argv, handle, inventory=None):
    """Stop a throttled channel promptly, even under --ignore-errors."""
    mode = "inventário" if inventory is not None else "metadados e legendas"
    log(f"@{handle} {mode} iniciado")
    failed = False
    with subprocess.Popen(argv, cwd=ROOT, stdout=subprocess.PIPE, stderr=subprocess.STDOUT,
                          text=True, encoding="utf-8", errors="replace",
                          env={**os.environ, "PYTHONUNBUFFERED": "1", "PYTHONUTF8": "1"}) as proc:
        try:
            for raw_line in proc.stdout:
                line = raw_line.rstrip()
                if line.startswith("INDEX|") and inventory is not None:
                    _, vid, availability, count = line.split("|", 3)
                    if VIDEO_ID.fullmatch(vid):
                        inventory["entries"][vid] = availability
                        if count.isdecimal():
                            inventory["reported_count"] = int(count)
                        if len(inventory["entries"]) % 100 == 0:
                            log(f"@{handle} {len(inventory['entries'])} IDs")
                    else:
                        failed = True
                    continue
                log(f"@{handle} {line}")
                diagnostic = line.startswith(("ERROR", "WARNING"))
                if diagnostic and (RATE_LIMIT.search(line) or NETWORK_DENIED.search(line)):
                    proc.terminate()
                    return "denied" if NETWORK_DENIED.search(line) else "throttled"
                if line.startswith("ERROR") or "Unable to download video subtitles" in line:
                    failed = True
        except BaseException:
            proc.terminate()
            raise
        status = proc.wait()
    return "failed" if failed or status else "ok"


def with_backoff(action, sleep=time.sleep):
    for delay in (60, 120, 240, 480, 900, None):
        status = action()
        if status != "throttled" or delay is None:
            return status
        log(f"Limite de requisições. Nova tentativa em {delay}s.")
        sleep(delay)


def collect():
    RAW.mkdir(parents=True, exist_ok=True)
    if not shutil.which("ffmpeg"):
        raise RuntimeError("FFmpeg ausente no PATH. Use Coletar.cmd.")
    command = executable()
    for binary in (command + ["--version"], ["ffmpeg", "-version"]):
        result = subprocess.run(binary, capture_output=True, check=True)
        log(result.stdout.decode(errors="replace").splitlines()[0])
    base = command + BASE
    if shutil.which("node"):
        base += ["--js-runtimes", "node"]
    good = verified_ids(RAW)
    reconcile(ARCHIVE, good)
    report = {"started": now(), "channels": {}}
    save_json(MANIFEST, report)
    for handle in CHANNELS:
        url = f"https://youtube.com/@{handle}/videos"
        row = {"url": url, "entries": {}, "index": "pending", "download": "pending"}
        report["channels"][handle] = row
        save_json(MANIFEST, report)

        def index():
            row["entries"] = {}
            row.pop("reported_count", None)
            return invoke(base + INDEX + [url], handle, row)

        row["index"] = with_backoff(index)
        entries = row["entries"]
        if row["index"] == "ok" and (not entries or len(entries) < row.get("reported_count", 0)):
            row["index"] = "incomplete"
        save_json(MANIFEST, report)
        log(f"@{handle} inventário={row['index']} listados={len(entries)}")
        if row["index"] in ("denied", "throttled"):
            row["download"] = row["index"]
        else:
            def download():
                result = invoke(base + DETAILS + [url], handle)
                if result != "ok":
                    reconcile(ARCHIVE, verified_ids(RAW))
                return result

            row["download"] = with_backoff(download)
            good = verified_ids(RAW)
            reconcile(ARCHIVE, good)
            # Retry only missing public entries. Successful IDs stay archived.
            if (row["download"] not in ("denied", "throttled") and
                    any(key not in good and value in ("NA", "public", "unlisted")
                        for key, value in entries.items())):
                log(f"@{handle} nova passagem para pendências em 30s")
                time.sleep(30)
                row["download"] = with_backoff(download)
                good = verified_ids(RAW)
                reconcile(ARCHIVE, good)
        row["finished"] = now()
        log(f"@{handle} coleta={row['download']} verificados={len(good.intersection(entries))}/{len(entries)}")
        save_json(MANIFEST, report)
    report["finished"] = now()
    save_json(MANIFEST, report)


if __name__ == "__main__":
    try:
        collect()
    except KeyboardInterrupt:
        log("Interrompido. O inventário não foi concluído. Rode novamente para retomar.")
        sys.exit(130)
    except (OSError, RuntimeError, subprocess.CalledProcessError) as exc:
        log(f"Coleta interrompida: {exc}")
        sys.exit(1)
    from parse_youtube_knowledge import main
    sys.exit(main())
