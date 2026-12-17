"""Offline regression tests. Synthetic records only exist in temporary directories."""
import json
import shutil
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
import collect_youtube as collector
from parse_youtube_knowledge import consolidate, deduplicate, evidence
from phase0_io import CHANNELS, read_json, read_srt, save_json, verified_ids
from tactics import matchup, topics, loadout, NAMES

VIDEO = "abcdefghijk"
SRT = """1
00:00:01,000 --> 00:00:03,500
<i>Congela a wave.</i>

2
00:00:03,500 --> 00:00:04,700
Congela a wave.
Puna sem Flash.

3
00:00:05,000 --> 00:00:10,000
[ __ ] >> Puna sem Flash.
"""


class Cases(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.data = Path(self.tmp.name) / "data"
        self.root = self.data / "raw_youtube"
        self.root.mkdir(parents=True)
        self.meta = {"id": VIDEO, "title": "Darius Top vs Jax - Patch 26.24",
                     "channel": "DariusFixture", "subtitles": {"pt": [{"ext": "vtt"}]}}

    def test_srt(self):
        p = self.root / f"{VIDEO}.pt.srt"
        p.write_text(SRT, encoding="utf-8-sig")
        self.assertEqual(list(deduplicate(read_srt(p))), [(1, "Congela a wave."), (3, "Puna sem Flash.")])

    def test_rolling(self):
        self.assertEqual(list(deduplicate([(0, "Eu uso Ghost"), (2, "uso Ghost agora"),
                                          (4, "EU USO GHOST")])), [(0, "Eu uso Ghost"), (2, "agora")])

    def test_champions_and_aliases(self):
        self.assertGreaterEqual(len(NAMES), 170)
        for champ in NAMES:
            if champ != "Darius":
                self.assertEqual(matchup("rank1cn", "Darius vs " + champ, "", [])[0], [champ], champ)
        for name, expected in [("GP","Gangplank"), ("KSante","K'Sante"), ("Cho Gath","Cho'Gath"),
                               ("Dr Mundo","Dr. Mundo"), ("Kha’Zix","Kha'Zix")]:
            self.assertEqual(matchup("bergxdxd", "Partida contra " + name, "", [])[0], [expected])

    def test_no_false_adversaries(self):
        for title in ["How to DESTROY Darius with Aatrox", "Vayne vs Darius",
                      "Rank 1 Jayce vs Sett", "Darius jungle vs Lee Sin"]:
            self.assertEqual(matchup("rank1cn",title,"",[])[0], [], title)
        self.assertFalse(matchup("chaverin2","Eu vi essa play", "", [])[0])
        self.assertEqual(matchup("rank1cn","Rank 1 Darius: How to BULLY Olaf OTP with Darius!",
                                 "", [(2,"en","Hecarim and Nautilus are here")])[0], ["Olaf"])

    def test_source_priority(self):
        self.assertEqual(matchup("rank1cn","Darius top vs Vayne", "Darius vs Sett",
                                 [(2,"pt","contra Jax")])[0], ["Vayne"])
        self.assertEqual(matchup("rank1cn","Uma partida", "Darius top vs Sett\nTop: Jax", [])[0], ["Sett"])
        self.assertEqual(matchup("chaverin2","Partida ranqueada", "",
                                 [(2,"pt","estou contra a Fiora")])[0], ["Fiora"])
        self.assertEqual(matchup("bergxdxd", "jogando", "", [(2,"pt","contra a Fiora"),
                                                           (9,"pt","contra Jax")])[0], [])

    def test_topics(self):
        self.assertEqual(set(topics("Troca, punir sem Flash. Freeze, Sterak, Conqueror e flank.")),
                         {"estrategia","punicoes","feiticos","wave","itens","runas","mid_late"})
        self.assertEqual(loadout("Build: Item A, Item B\nRunes: Runa A")["itens"], ["Item A","Item B"])
        records = list(evidence(dict(self.meta,description="05:30 Team fight"), []))
        self.assertEqual((records[0]["origem"],records[0]["segundo"]), ("evento",330))

    def test_resume_excludes_missing_language(self):
        archive = self.root / "archive.txt"
        archive.write_text(f"youtube {VIDEO}\nother 123\n", encoding="utf-8")
        save_json(self.root / f"{VIDEO}.info.json", self.meta)
        collector.reconcile(archive, verified_ids(self.root))
        self.assertEqual(archive.read_text().strip(), "other 123")
        self.assertEqual(consolidate(self.root,self.data)["fontes"][VIDEO]["idiomas_pendentes"],["pt"])
        (self.root / f"{VIDEO}.pt.srt").write_text(SRT,encoding="utf-8")
        collector.reconcile(archive, verified_ids(self.root))
        self.assertEqual(archive.read_text().splitlines(), ["other 123", "youtube " + VIDEO])

    def test_bad_json_and_orphan_srt(self):
        (self.root / "bad.info.json").write_text("{")
        (self.root / "bad.pt.srt").write_text("bad")
        self.assertEqual(len(consolidate(self.root, self.data)["cobertura"]["erros"]),2)

    def test_browser_never_counts_as_download(self):
        save_json(self.root / f"{VIDEO}.browser.json", dict(self.meta, captions={"pt":[[0,"freeze"]]}))
        d = consolidate(self.root,self.data)
        self.assertEqual(d["status"], "PARCIAL")
        self.assertEqual(d["cobertura"]["ids_verificados"], 0)
        self.assertNotIn("trecho",d["matchups"]["Jax"]["evidencias"][0])
        save_json(self.root / f"{VIDEO}.info.json", self.meta)
        self.assertEqual(consolidate(self.root,self.data)["fontes"][VIDEO]["origem"], "yt-dlp")

    def test_coverage_requires_four_inventories(self):
        manifest = {"channels":{}, "finished":"now"}
        for i, name in enumerate(CHANNELS):
            vid = f"abcdefghij{i}"
            manifest["channels"][name] = {"index":"ok","download":"ok","entries":{vid:"public"}}
            save_json(self.root / f"{vid}.info.json", {"id":vid, "title":"Darius vs Jax"})
        path = self.root / "inventory.json"
        save_json(path, manifest)
        self.assertTrue(consolidate(self.root,self.data)["cobertura"]["ingestao_completa"])
        manifest["channels"][name]["entries"][VIDEO] = "public"
        save_json(path, manifest)
        result = consolidate(self.root,self.data)
        self.assertFalse(result["cobertura"]["ingestao_completa"])
        self.assertEqual(result["cobertura"]["canais"][name]["pendentes"], [VIDEO])

    def test_backoff(self):
        self.assertTrue(collector.RATE_LIMIT.search("HTTP Error 429: Too Many Requests"))
        delays = []
        outcomes = iter(["throttled","throttled","ok"])
        with patch.object(collector,"log"):
            self.assertEqual(collector.with_backoff(lambda: next(outcomes), delays.append), "ok")
            self.assertEqual(delays,[60,120])
            self.assertEqual(collector.with_backoff(lambda:"denied", delays.append),"denied")
            self.assertEqual(delays,[60,120])


@unittest.skipUnless(shutil.which("ffmpeg") and (collector.find_spec("yt_dlp") or shutil.which("yt-dlp")),
                     "Instale yt-dlp e FFmpeg para o teste de integração.")
class OfflineIntegration(unittest.TestCase):
    def test_yt_dlp_archive_ffmpeg_and_parser(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            info = {"id":VIDEO, "title":"Darius vs Jax", "channel":"Fixture",
                    "webpage_url":"https://example.invalid/test","extractor":"youtube",
                    "extractor_key":"Youtube","ext":"webm","url":"https://example.invalid/test.webm",
                    "subtitles":{"pt":[{"ext":"vtt","data":"WEBVTT\n\n00:00:01.000 --> 00:00:05.000\n<i>Freeza a wave.</i>\n\n00:00:05.000 --> 00:00:07.000\nFreeza a wave.\nPuna sem Flash.\n\n"}]}}
            config = root / "input.json"
            args = collector.executable() + collector.BASE
            save_json(config,{"_type":"playlist","id":"mock","title":"teste","extractor":"youtube:tab",
                              "extractor_key":"YoutubeTab","entries":[{"_type":"url","id":VIDEO,
                              "url":info["webpage_url"],"title":info["title"],"availability":"public","ie_key":"Youtube"}]})
            index = {"entries":{}}
            with patch.object(collector,"log"):
                status = collector.invoke(args+collector.INDEX+["--no-clean-info-json","--load-info-json",str(config)],
                                          "fixture",index)
            self.assertEqual(status,"ok")
            self.assertEqual(index, {"entries":{VIDEO:"public"},"reported_count":1})
            save_json(config, info)
            args.extend(collector.DETAILS)
            archive = root / "archive.txt"
            args[args.index("--download-archive")+1] = str(archive)
            args[args.index("-o")+1] = str(root / "%(channel)s" / "%(id)s.%(ext)s")
            args += ["--load-info-json",str(config)]
            for i in range(2):
                subprocess.run(args,capture_output=True,check=True,timeout=35)
                self.assertEqual(archive.read_text().splitlines(), ["youtube " + VIDEO])
                if i == 0:
                    before = next(root.rglob("*.srt")).stat().st_mtime_ns
            self.assertEqual(before,next(root.rglob("*.srt")).stat().st_mtime_ns)
            self.assertFalse(list(root.rglob("*.webm"))+list(root.rglob("*.mp4")))
            self.assertEqual(verified_ids(root), {VIDEO})
            d = consolidate(root, root)
            self.assertEqual(d["fontes"][VIDEO]["linhas"], {"pt":2})
            self.assertEqual(d["matchups"]["Jax"]["por_tema"]["wave"], [0])
            self.assertEqual(read_json(root / "knowledge_by_matchup.json"),d)
