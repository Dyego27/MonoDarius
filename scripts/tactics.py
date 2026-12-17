"""Conservative bilingual candidate detection. A mention is not a recommendation."""
from __future__ import annotations

import re
import unicodedata
from collections import Counter
from pathlib import Path


def fold(text):
    text = unicodedata.normalize("NFKD", text.casefold()).replace("’", "'")
    return " ".join("".join(c for c in text if not unicodedata.combining(c)).split())


NAMES = Path(__file__).with_name("champions.txt").read_text(encoding="utf-8-sig").splitlines()
ALIASES = {fold(name): name for name in NAMES}
for name in NAMES:
    ALIASES[re.sub(r"[\s'.]", "", fold(name))] = name
ALIASES.update({
    "gp": "Gangplank", "mundo": "Dr. Mundo", "dr mundo": "Dr. Mundo", "dr. mundo": "Dr. Mundo",
    "k sante": "K'Sante", "ksante": "K'Sante", "tk": "Tahm Kench", "cho gath": "Cho'Gath",
    "morde": "Mordekaiser", "tryn": "Tryndamere", "trynd": "Tryndamere", "voli": "Volibear",
    "j4": "Jarvan IV", "jarvan": "Jarvan IV", "ww": "Warwick", "lb": "LeBlanc",
    "mf": "Miss Fortune", "bard": "Bardo", "nunu": "Nunu e Willump", "nunu & willump": "Nunu e Willump",
    "renata": "Renata Glasc", "yas": "Yasuo", "cassio": "Cassiopeia", "vlad": "Vladimir",
    "kha zix": "Kha'Zix", "lee": "Lee Sin", "asol": "Aurelion Sol",
})
CHAMP = re.compile(r"(?<!\w)(?:" + "|".join(re.escape(k) for k in sorted(ALIASES, key=len, reverse=True)) + r")(?!\w)")
VERSUS = re.compile(r"\b(?:vs\.?|x|versus|against|contra|enfrentando|facing|perder pra|matchup (?:de|da|do|com))\s+(?:(?:a|o|um|uma|the|an|fed|top|otp|mono|melhor|best|\d+|lp)\s+)*$")
NEGATIVE = re.compile(r"\b(?:vs\.?|versus|against|x|contra|destroy|bully|beat|counter|punish|amassar|counterar|destruir)\s+(?:(?:a|o|um|uma|the|an|fed|top|otp|mono|melhor|best|\d+|lp)\s+)*darius\b")
SPECIFIC = {"dariuschallengerreplays","chaverin2","bergxdxd"}
OTHER_ROLE = re.compile(r"\bdarius\s+(?:jungle|jg|support|sup|adc|bot|mid)\b")
LANE = re.compile(r"\b(?:top|lane|rota|matchup|melee|ranged|nível|nivel|level|punir|trade|troca)\b")


def mentions(line):
    for match in CHAMP.finditer(line):
        before = line[:match.start()]
        direct = bool(VERSUS.search(before))
        if match[0] in ("vi", "mel") and not direct:
            if not re.match(r"\s+(?:top|jungle|mid|vs|otp)\b", line[match.end():]):
                continue
        yield ALIASES[match[0]], direct


def matchup(handle, title, description, cues):
    """Return candidates and evidence type. Never turn a whole scoreboard into lanes."""
    title = fold(title)
    descr = [fold(line) for line in description.splitlines() if not re.search(r"https?://", line)]
    direct_title = {name for name, direct in mentions(title) if direct and name != "Darius"}
    participants = {n for n, _ in mentions(title) if n != "Darius"}
    if NEGATIVE.search(title) and not direct_title:
        return [], "perspectiva_adversaria"
    if OTHER_ROLE.search(title):
        return [], "outra_rota"
    if handle not in SPECIFIC and "darius" not in title:
        if not any(re.search(r"\bdarius (?:top )?(?:vs|x|contra|against)\b", s) for s in descr) and not any(
            re.search(r"\b(?:i(?:'m| am) playing|estou de|to de|jogando de) darius\b|\bdarius (?:top )?(?:vs|contra)\b", fold(line))
            for _, _, line in cues):
            return [], "sem_perspectiva_darius"
    if direct_title:
        return sorted(direct_title), "titulo_explicito"
    for line in descr:
        direct = {name for name, explicit in mentions(line) if explicit and name != "Darius"}
        if direct and "darius" in line and not NEGATIVE.search(line):
            return sorted(direct), "descricao_explicita"
    if len(participants) == 1 and ("darius" in title or "contra mim" in title or LANE.search(title)):
        return sorted(participants), "titulo_provavel"
    counts = Counter()
    for row in descr:
        if not NEGATIVE.search(row):
            counts.update(n for n, explicit in mentions(row) if explicit and n != "Darius")
    for seconds, lang, line in cues:
        s = fold(line)
        if NEGATIVE.search(s):
            continue
        for name, direct in mentions(s):
            if name != "Darius" and (direct or (seconds <= 480 and LANE.search(s))):
                counts[name] += 3 if direct else 1
    ranking = counts.most_common(2)
    if ranking and ranking[0][1] >= 3 and (len(ranking) == 1 or ranking[0][1] > 2 * ranking[1][1]):
        return [ranking[0][0]], "contexto_provavel"
    if participants or counts:
        return [], "ambiguo"
    return [], "sem_adversario"


TOPICS = {
    "estrategia": r"match ?up|lane|rota|nivel|lv[l]? ?[1-9]|level|trade|troca\w*|spacing|cooldown|tempo de recarga|alcance|mobilidade|mobility|counter|barril|barrel|duel\w*|dash|gank\w*|dodge|desviar|janela|window|man.fight",
    "punicoes": r"punish\w*|punir|puni\w*|castigar|aproveit\w*|all[ -]?in|errei|errou|whiff\w*|mistake|solo ?kill|sem (?:o |a )?(?:flash|ghost|fantasma|[qwer])|(?:pegar|matar) (?:ele|ela)|cooldown|outduel\w*|kills|first blood",
    "wave": r"wave\w*|onda\w*|minions?|creep\w*|slow ?push\w*|fast ?push|crash\w*|freez\w*|friz\w*|congel\w*|bounce\w*|rebote|puxar (?:a )?(?:rota|lane)|empurrar|zonear|zonar|last hit|resetar",
    "feiticos": r"ghost|fantasma|flash\w*|ignite|incendiar|teleport\w*",
    "mid_late": r"mid ?game|late ?game|late|fim de jogo|side(?:lane)?|split\w*|team ?fight\w*|frontline|engage|luta de equipe|front[ -]to[ -]back|flank\w*|flanc\w*|peel|objetivo\w*|objectives?|baron\w*|barao|nashor|arauto|herald|dragao|dragon|inibidor|rotacion\w*|agrupar|group up|pick ?off|roubar os campos",
    "itens": r"itens?|items?|build\w*|boots?|botas?|mercs|steelcaps|stride ?breaker|quebra[ -]?passos?|yomu|couraca|sterak\w*|trinity(?: force)?|trindade|dead man'?s plate|couraca do defunto|force of nature|forca da natureza|thornmail|espinhos|death'?s dance|danca da morte|randuin\w*|bramble vest|colete espinhoso|youmuu\w*|shojin|eclipse|maw of malmortius|malmortius|cutelo negro|black cleaver|spirit visage|semblante espiritual|qss|quicksilver sash|doran\w*|executioner\w*|tabi",
    "runas": r"run[ae]s?|conqueror|conquistador|phase rush|impeto gradual|impeto tempestuoso|stormraider\w*|nimbus cloak|manto de nimbus|celerity|celeridade|second wind|segundo folego|bone plating|osso revestido|inabalavel|unflinching|alacrity|espontaneidade|tenacidade|tenacity|triumph|triunfo|last stand|ate a morte|gathering storm|tempestade crescente|grasp|aftershock|aperto dos mortos vivos|lethal tempo|ritmo fatal|shards?",
}
PATTERNS = {k: re.compile(r"\b(?:" + r + r")\b") for k, r in TOPICS.items()}


def topics(text):
    s = fold(text)
    return {key: list(dict.fromkeys(found)) for key, regex in PATTERNS.items()
            if (found := regex.findall(s))}


def loadout(description):
    """Preserve unusual historical items and patches without guessing replacements."""
    fields = {}
    for label, key in (("Build", "itens"), ("Spells", "feiticos"), ("Runes", "runas"), ("Skill Order", "ordem")):
        m = re.search(r"(?i)\b" + label + r"\s*:\s*(.+?)(?=\s+(?:Build|Spells|Runes|Skill Order|Match detail|Timeline):|\n|$)", description)
        if m:
            separator = r"[\s,|]+" if key == "feiticos" else r"[,|]"
            fields[key] = [p.strip() for p in re.split(separator, m[1]) if p.strip()]
    return fields

