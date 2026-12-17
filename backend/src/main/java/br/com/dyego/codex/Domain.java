package br.com.dyego.codex;

import java.util.List;
import java.util.Map;
import java.util.Set;

public final class Domain {
    private Domain() {}

    public enum Difficulty { FACIL, TRANQUILA, SKILL, DIFICIL, MUITO_DIFICIL }
    public enum Topic { LANE, SPELLS, ITEMS, RUNES, MACRO, SKILLS, WAVE }
    public enum Trait { AUTO_AD, REDUCIBLE_CC, MAGIC }
    public enum ItemGroup { BOOTS, CORE, DEFENSE, COMPONENT }
    public record Champion(String id, String name, Set<Trait> traits) {}
    public record Item(String id, String name, ItemGroup group, Integer icon) {}
    public record Rune(String id, String name, String tree) {}
    public record Source(String id, String name, String title, String date, String patch, String type) {}
    public record Reference(String source, Integer seconds) {}
    public record Note(String id, Topic topic, String title, String body, Reference ref,
                       List<String> items, List<String> runes) {}
    public record Matchup(String champion, Difficulty difficulty, String verdict, String verdictNote,
                          List<String> notes, List<String> skillOrder, String spell, String spellReason) {}
    public record Condition(String lane, Set<String> enemies, Set<String> allies, Set<Trait> threats) {
        boolean fits(Draft draft, Set<Trait> observed) {
            return (lane == null || lane.equals(draft.enemies.getFirst()))
                && draft.enemies.containsAll(enemies) && draft.allies.containsAll(allies)
                && observed.containsAll(threats);
        }
    }
    public record DraftRule(Condition when, String note, int priority, String group) {}
    public record MacroRule(Condition when, String note) {}
    public record RangedGuide(Difficulty difficulty, String chase, String wave, String spell, String gank,
                              String start, String priority) {}
    public record Catalog(List<Champion> champions, Map<String, Matchup> matchups,
                          Map<String, Source> sources, Map<String, Note> notes,
                          Map<String, Item> items, Map<String, Rune> runes, Map<String, RangedGuide> ranged) {}
    public record Seed(Catalog catalog, List<DraftRule> draftRules, List<MacroRule> macroRules) {}

    // Darius is fixed. Empty string denotes an unfilled role during champion select.
    public record Draft(List<String> enemies, List<String> allies, String core) {
        public Draft(List<String> enemies, List<String> allies) {
            this(enemies, allies, null);
        }
    }
    public record Plan(String strategy, String reason, String laneSpell, String spell, String spellReason,
                       List<String> ranged, String lane, String opening, String fight, String objective,
                       String danger) {}
    public record Analysis(boolean complete, int picked, List<String> lane, List<String> adaptations,
                           List<String> macro, List<String> equipment, List<String> runes,
                           List<String> availableCores, Plan plan) {}
}
