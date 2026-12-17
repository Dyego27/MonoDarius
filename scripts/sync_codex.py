"""Publish only editor-reviewed observations. Keyword matches stay private."""
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "data"
TARGET = ROOT / "backend/src/main/resources/codex.json"


def read(file):
    return json.loads(file.read_text(encoding="utf-8-sig"))


def champion_id(name):
    exceptions = {"Bardo":"Bard","Nunu e Willump":"Nunu","Wukong":"MonkeyKing",
                  "Cho'Gath":"Chogath","Kha'Zix":"Khazix","Vel'Koz":"Velkoz","LeBlanc":"Leblanc",
                  "Renata Glasc":"Renata","Kai'Sa":"Kaisa","Bel'Veth":"Belveth"}
    return exceptions.get(name, re.sub(r"[ .']", "", name))


def add_series(catalog, names):
    playlist = read(DATA / "playlist.json")
    episodes = {row["episode"]: row for row in playlist["videos"]}
    series = read(DATA / "series.json")
    covered = {key for row in episodes.values() for key in row["champions"]}
    if set(series) != covered or not covered.issubset(names):
        raise ValueError("Playlist and guide roster differ")
    for video in episodes.values():
        vid = video["id"]
        catalog["sources"][vid] = dict(id=vid, name="Federals1", title=video["title"],
                                         date=None, patch=None, type="captions")
    cited = set()
    for key, entry in sorted(series.items()):
        ids = []
        for i, note in enumerate(entry["notes"]):
            video = episodes[note["episode"]]
            if key not in video["champions"] or note["seconds"] < 0 or not note["body"].strip():
                raise ValueError("Invalid note for " + key)
            cited.add(note["episode"])
            nid = f"series_{key}_{i}"
            ids.append(nid)
            catalog["notes"][nid] = dict(id=nid, topic=note["topic"], title=note["title"], body=note["body"],
                ref=dict(source=video["id"], seconds=note["seconds"]), items=[], runes=[])
        if len(ids) < 4 or entry["spell"] not in ("Ghost", "Ignite"):
            raise ValueError("Incomplete guide for " + key)
        prior = catalog["matchups"].get(key, {}).get("notes", [])
        catalog["matchups"][key] = dict(champion=key, difficulty=entry["difficulty"], verdict=entry["verdict"],
            verdictNote=ids[0], notes=ids + prior, skillOrder=[], spell=entry["spell"], spellReason=entry["reason"])
    if cited != set(episodes):
        raise ValueError("Missing episode")
    missing = sorted(set(names) - covered - {"Darius"}, key=lambda k: names[k].casefold())
    summary = ["# Cobertura do Mono Darius", "",
        f"Os {len(episodes)} episódios de [Darius Matchups](https://www.youtube.com/playlist?list={playlist['id']}) cobrem {len(covered)} adversários distintos.",
        f"Os outros {len(missing)} adversários do catálogo têm guias complementares de habilidades, trocas, runas e compras. A série não atribui dificuldade a esses duelos.", "",
        "## Confrontos fora da série", ""]
    for letter in sorted({names[k][0] for k in missing}):
        summary.append("- **" + letter + "** · " + ", ".join(names[k] for k in missing if names[k].startswith(letter)))
    (ROOT / "COBERTURA.md").write_text("\n".join(summary) + "\n", encoding="utf-8")


def build():
    corpus_path = DATA / "knowledge_by_matchup.json"
    corpus = read(corpus_path if corpus_path.exists() else DATA / "reviewed.json")
    editorial = read(DATA / "editorial.json")
    traits = editorial.pop("traits")
    catalog = editorial["catalog"]
    champions = []
    for name in (ROOT / "scripts/champions.txt").read_text(encoding="utf-8-sig").splitlines():
        key = champion_id(name)
        champions.append(dict(id=key, name=name, traits=[t for t, ids in traits.items() if key in ids]))
    catalog["champions"] = champions
    names = {c["id"]: c["name"] for c in champions}
    if len(names) != len(champions):
        raise ValueError("Duplicate champion id")
    for tag, ids in traits.items():
        if set(ids) - names.keys():
            raise ValueError("Unknown champions for " + tag)
    required = set()
    for key, note in catalog["notes"].items():
        note["id"] = key
        video = note["ref"]["source"]
        if not re.fullmatch(r"[A-Za-z0-9_-]{11}", video) or video not in corpus["fontes"]:
            raise ValueError("Missing approved video: " + video)
        required.add(video)
        at = note["ref"]["seconds"]
        if at is not None and (at < 0 or not corpus["fontes"][video]["linhas"]):
            raise ValueError("Check timestamp: " + key)
        if at is None and not corpus["fontes"][video]["escolhas_na_descricao"]:
            raise ValueError("Missing description evidence: " + key)
    channels = {"chaverin2":"Chaverin", "bergxdxd":"Berg", "rank1cn":"Rank 1 CN",
                "dariuschallengerreplays":"Darius Challenger Replays"}
    catalog["sources"] = {}
    for video in sorted(required):
        src = corpus["fontes"][video]
        catalog["sources"][video] = dict(id=video, name=channels[src["canal"]], title=src["titulo"],
            date=src["data"], patch=src["patch"], type="both" if src["linhas"] and src["escolhas_na_descricao"]
            else "captions" if src["linhas"] else "description")
    for key, guide in catalog["matchups"].items():
        group = corpus["matchups"][names[key]]
        reviewed = {(n["video"], n["segundo"], n["nota"]) for n in group["observacoes"]}
        for nid in guide["notes"]:
            note = catalog["notes"][nid]
            ref = note["ref"]
            if ref["source"] not in group["videos"]:
                raise ValueError("Wrong opponent: " + nid)
            if (ref["source"], ref["seconds"], note["body"]) not in reviewed:
                raise ValueError("Text or timestamp not in reviewed observations: " + nid)
    add_series(catalog, names)
    ranged = read(DATA / "ranged.json")
    for key, tip in ranged.items():
        if key not in names or key == "Darius" or not tip.get("chase", "").strip():
            raise ValueError("Invalid ranged guide for " + key)
        if key not in catalog["matchups"] and not tip.get("difficulty"):
            raise ValueError("Missing difficulty for " + key)
    catalog["ranged"] = ranged
    TARGET.parent.mkdir(parents=True, exist_ok=True)
    TARGET.write_text(json.dumps(editorial, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(len(champions), "champions,", len(catalog["sources"]), "videos,",len(catalog["notes"]), "approved notes")


if __name__ == "__main__":
    build()
