"""Prepare a private tool directory and run Phase 0. No global pip installs."""
from __future__ import annotations

import argparse
import os
from pathlib import Path
import shutil
import subprocess
import sys

from phase0_io import ROOT, log

TOOLS = ROOT / "work" / "bin"


def prepare(update):
    is_win = os.name == "nt"
    needed = [TOOLS / name / "__init__.py" for name in ("yt_dlp", "imageio_ffmpeg", "yt_dlp_ejs")]
    if update or not all(p.is_file() for p in needed):
        TOOLS.mkdir(exist_ok=True, parents=True)
        packages = ["yt-dlp[default]", "imageio-ffmpeg"]
        log("Preparando yt-dlp e FFmpeg em work/bin.")
        subprocess.run([sys.executable, "-m", "pip", "install", "--disable-pip-version-check",
                        "--upgrade", "--target", str(TOOLS), *packages], check=True)
    ff = TOOLS / ("ffmpeg.exe" if is_win else "ffmpeg")
    if not ff.is_file() or update:
        candidates = sorted((TOOLS / "imageio_ffmpeg" / "binaries").glob("ffmpeg-*"))
        if candidates:
            shutil.copy2(candidates[0], ff)
        elif not shutil.which("ffmpeg"):
            raise RuntimeError("Não encontrei o FFmpeg. Instale-o no PATH e tente novamente.")
    env = dict(os.environ, PYTHONPATH=str(TOOLS), PYTHONUTF8="1")
    env["PATH"] = str(TOOLS) + os.pathsep + env["PATH"]
    if not any(shutil.which(x) for x in ("node", "deno")):
        log("Sem Node ou Deno. Alguns vídeos podem exigir um runtime JavaScript.")
    return env


def main():
    parser = argparse.ArgumentParser(description="Coleta, retoma e audita os quatro canais.")
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument("--parse", action="store_true", help="Reprocessar a pasta local sem rede.")
    mode.add_argument("--test", action="store_true", help="Executar testes, incluindo conversão real.")
    parser.add_argument("--update", action="store_true", help="Atualizar as dependências na pasta local.")
    args = parser.parse_args()
    try:
        if args.parse:
            from parse_youtube_knowledge import main as parse
            return parse()
        env = prepare(args.update)
        cmd = ["-m","unittest","discover","-s","tests","-v"] if args.test else ["scripts/collect_youtube.py"]
        return subprocess.run([sys.executable, *cmd], cwd=ROOT, env=env).returncode
    except (RuntimeError, OSError, subprocess.CalledProcessError) as exc:
        log(f"Não foi possível preparar a coleta: {exc}")
        return 1
    except KeyboardInterrupt:
        return 130


if __name__ == "__main__":
    sys.exit(main())
