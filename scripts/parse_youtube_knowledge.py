"""Read every local metadata file and every SRT, and audit coverage separately."""
from __future__ import annotations

import re
import sys
from collections import Counter, defaultdict

from phase0_io import (CHANNELS, DATA, RAW, clean, expected_languages, is_video,
                       log, now, read_json, read_srt, save_json)
from tactics import TOPICS, fold, loadout, matchup, topics

STAMP = re.compile(r"^\s*(?:\[|\()?((?:\d{1,2}:)?\d{1,2}:\d{2})(?:\]|\))?\s*[-–—:]?\s*")


def seconds(stamp):
    value = 0
    for number in stamp.split(":"):
        value = 60 * value + int(number)
    return value


def deduplicate(lines):
    """Drop repeated lines and rolling prefixes, retaining the first timestamp."""
    seen, previous = set(), []
    for offset, line in lines:
        text = clean(line)
        tokens = fold(text).split()
        if not tokens or not any(t.isalnum() for t in "".join(tokens)) or tuple(tokens) in seen:
            continue
        seen.add(tuple(tokens))
        for length in range(min(len(previous), len(tokens)), 1, -1):
            if previous[-length:] == tokens[:length]:
                text = " ".join(text.split()[length:])
                break
        previous = tokens
        if text:
            yield int(offset), text


def video_rows(root, issues):
    files, subtitles = {}, defaultdict(list)
    # A downloaded .info.json always supersedes a manual browser record.
    for pattern in ("*.browser.json", "*.info.json"):
        for path in sorted(root.rglob(pattern)):
            try:
                d = read_json(path)
                if isinstance(d, dict) and d.get("_type") in ("playlist", "multi_video"):
                    continue
                if not is_video(d) or not path.name.startswith(d["id"] + "."):
                    raise ValueError("metadados inválidos ou nome e ID divergentes")
                if d["id"] in files and files[d["id"]].name.endswith(".info.json"):
                    issues.append({"path": str(path.relative_to(root)), "error": "json_duplicado"})
                files[d["id"]] = path
            except (OSError, ValueError, TypeError) as exc:
                issues.append({"path": str(path.relative_to(root)), "error": str(exc)})
    for path in sorted(root.rglob("*.srt")):
        vid = path.name.split(".")[0]
        if vid not in files:
            issues.append({"path": str(path.relative_to(root)), "error": "srt_sem_metadados"})
            continue
        subtitles[vid].append(path)
    for vid, path in sorted(files.items()):
        info = read_json(path)
        data = defaultdict(list)
        browser = path.name.endswith(".browser.json")
        if browser:
            for lang, values in info.get("captions", {}).items():
                data[lang].extend(values)
        actual = set()
        for caption in subtitles[vid]:
            lang = caption.name[len(vid):-4].strip(".") or "und"
            try:
                lines = list(read_srt(caption))
                if not lines:
                    raise ValueError("srt_sem_falas")
                data[lang].extend(lines)
                if caption.parent == path.parent:
                    actual.add(lang)
            except (OSError, ValueError) as exc:
                issues.append({"path": str(caption.relative_to(root)), "error": str(exc)})
        cues = [(at, lang, line) for lang in sorted(data)
                for at, line in deduplicate(sorted(data[lang], key=lambda row: row[0]))]
        missing = sorted(set(expected_languages(info)) - actual)
        yield info, browser, cues, missing


def evidence(info, cues, include_text=True):
    """Index topics without inventing advice. Do not treat timelines as instructions."""
    vid = info["id"]
    raw = [("titulo", None, None, info["title"])]
    for row in (info.get("description") or "").splitlines():
        if not row.strip() or re.search(r"https?://", row):
            continue
        match = STAMP.search(row)
        raw.append(("evento" if match else "descricao",
                    seconds(match[1]) if match else None, None, STAMP.sub("", row)))
    raw.extend(("legenda", t, lang, line) for t, lang, line in cues)
    seen = set()
    for kind, at, lang, row in raw:
        text = clean(row)
        key = (kind, lang, fold(text))
        if key in seen:
            continue
        seen.add(key)
        found = topics(text)
        if not found:
            continue
        rec = {"video": vid, "origem": kind, "segundo": at, "idioma": lang, "termos": found}
        if include_text:
            rec["trecho"] = text
        yield rec


def coverage(root, manifest, verified, sources, issues):
    rows = {}
    for handle in CHANNELS:
        info = manifest.get("channels", {}).get(handle, {})
        ids = set(info.get("entries", {}))
        missing = sorted(ids - verified)
        complete = (bool(ids) and info.get("index") == "ok" and info.get("download") == "ok"
                    and not missing and len(ids) >= info.get("reported_count", 0))
        rows[handle] = {
            "inventario": info.get("index", "ausente"), "coleta": info.get("download", "ausente"),
            "listados": len(ids) if info.get("index") == "ok" else None,
            "verificados": len(ids & verified), "pendentes": missing,
            "acesso_pendente": {vid: info["entries"][vid] for vid in missing
                                if info["entries"][vid] not in ("NA", "public","unlisted")},
            "complementares": sum(s["canal"] == handle and s["origem"] == "navegador"
                                   for s in sources.values()),
            "completo": complete,
        }
    done = bool(manifest.get("finished")) and all(v["completo"] for v in rows.values()) and not issues
    return {"ingestao_completa": done, "canais": rows, "erros": issues,
            "arquivos_info_json": sum(1 for _ in root.rglob("*.info.json")),
            "arquivos_srt": sum(1 for _ in root.rglob("*.srt")),
            "videos_com_legenda": sum(bool(s["linhas"]) for s in sources.values()),
            "linhas_limpas": sum(sum(s["linhas"].values()) for s in sources.values()),
            "ids_verificados": len(verified)}


def consolidate(root=RAW, data=DATA):
    sources, matches, issues, queue, verified = {}, {}, [], [], set()
    manifest = read_json(root / "inventory.json") if (root / "inventory.json").exists() else {}
    by_id = {vid: handle for handle, entry in manifest.get("channels", {}).items()
             for vid in entry["entries"]}
    notes_path = data / "observations.json"
    notes = read_json(notes_path) if notes_path.exists() else {}
    for info, browser, cues, missing in video_rows(root, issues):
        vid, title = info["id"], info["title"]
        desc = info.get("description") or ""
        handle = by_id.get(vid) or (info.get("uploader_id") or info.get("channel") or "").lower().lstrip("@")
        patch = re.search(r"(?i)\bpatch\s*(\d{1,2}\.\d{1,2})", title + "\n" + desc)
        opponents, basis = matchup(handle, title, desc, cues)
        if not browser and not missing:
            verified.add(vid)
        indexed = browser and "indice_publico" in info and not cues
        lines = (info["indice_publico"]["linhas"] if indexed else
                 dict(Counter(lang for _, lang, _ in cues)))
        reason = ("legendas_pendentes" if missing else "com_legenda" if lines else
                  info.get("transcript_status", "sem_legenda_nos_idiomas_pedidos"))
        sources[vid] = {
            "canal": handle, "titulo": title, "url": f"https://www.youtube.com/watch?v={vid}",
            "data": info.get("upload_date"), "patch": patch[1] if patch else None,
            "origem": "navegador" if browser else "yt-dlp", "associacao": basis,
            "linhas": lines, "legenda": reason, "somente_indice": indexed,
            "tipo_legenda": info.get("caption_kind") if browser else {
                lang: "manual" if lang in (info.get("subtitles") or {}) else
                "automatica" if lang in (info.get("automatic_captions") or {}) else "indefinido"
                for lang in lines
            },
            "idiomas_pendentes": missing, "escolhas_na_descricao": loadout(desc),
        }
        if not opponents or len(opponents) > 1 or "provavel" in basis or missing:
            queue.append({"video": vid, "motivo": basis, "candidatos": opponents, "pendentes": missing})
        if not opponents:
            continue
        records = (info["indice_publico"]["evidencias"] if indexed
                   else list(evidence(info, cues, include_text=not browser)))
        for enemy in opponents:
            group = matches.setdefault(enemy, {"videos": [], "observacoes": [], "evidencias": [],
                                                "por_tema": {k: [] for k in TOPICS}})
            group["videos"].append(vid)
            for note in notes.get(vid, []):
                if note["adversario"] == enemy:
                    group["observacoes"].append({"video": vid, **note})
            for record in records:
                if len(opponents) > 1 and fold(enemy) not in fold(record.get("trecho", "")):
                    continue
                pointer = len(group["evidencias"])
                group["evidencias"].append(record)
                for topic in record["termos"]:
                    group["por_tema"][topic].append(pointer)
    audit = coverage(root, manifest, verified, sources, issues)
    audit.update(videos_processados=len(sources), grupos=len(matches), para_revisar=len(queue))
    result = {
        "versao": 1, "gerado_em": now(),
        "status": "COLETA_CONCLUIDA_REVISAR" if audit["ingestao_completa"] else "PARCIAL",
        "observacao": "Candidatos para revisão. As menções incluem hipóteses e ações de terceiros.",
        "cobertura": audit, "fontes": sources, "matchups": dict(sorted(matches.items())),
    }
    save_json(data / "review_queue.json", queue)
    save_json(data / "coverage.json", audit)
    save_json(data / "knowledge_by_matchup.json", result)
    return result


def main():
    result = consolidate()
    audit = result["cobertura"]
    log(f"Parser {result['status']}: {len(result['fontes'])} vídeos, {audit['ids_verificados']} IDs "
        f"verificados por yt-dlp, {len(result['matchups'])} grupos, {len(audit['erros'])} erros locais.")
    return 0 if audit["ingestao_completa"] else 2


if __name__ == "__main__":
    sys.exit(main())
