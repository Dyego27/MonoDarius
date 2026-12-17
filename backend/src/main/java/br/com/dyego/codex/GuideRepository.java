package br.com.dyego.codex;

import static br.com.dyego.codex.Domain.*;

import com.fasterxml.jackson.databind.ObjectMapper;
import java.io.IOException;
import java.util.HashSet;
import java.util.Set;
import java.util.function.Consumer;
import java.util.stream.Collectors;
import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Repository;

@Repository
public class GuideRepository {
    private final Seed seed;

    public GuideRepository(ObjectMapper mapper) throws IOException {
        try (var stream = new ClassPathResource("codex.json").getInputStream()) {
            seed = mapper.readValue(stream, Seed.class);
        }
        validate(seed);
    }

    public Seed data() { return seed; }

    static void validate(Seed seed) {
        Catalog catalog = seed.catalog();
        Set<String> champions = catalog.champions().stream().map(Champion::id).collect(Collectors.toSet());
        check(champions.contains("Darius") && champions.size() == catalog.champions().size(), "champions");
        catalog.sources().forEach((key, source) -> check(key.matches("[a-zA-Z0-9_-]{11}") &&
                source.id().equals(key) && !source.title().isBlank(), key));
        catalog.notes().forEach((key, note) -> {
            check(note.id().equals(key) && !note.body().isBlank() && note.topic() != null, key);
            check(note.ref() != null && catalog.sources().containsKey(note.ref().source()), key);
            check(note.ref().seconds() == null ? !catalog.sources().get(note.ref().source()).type().equals("captions")
                                              : note.ref().seconds() >= 0, key);
            check(catalog.items().keySet().containsAll(note.items()) && catalog.runes().keySet().containsAll(note.runes()), key);
        });
        catalog.ranged().forEach((id, guide) -> {
            check(champions.contains(id) && !"Darius".equals(id) && !guide.chase().isBlank(), id);
            check(guide.difficulty() != null || catalog.matchups().containsKey(id), id);
        });
        catalog.matchups().forEach((id, m) -> {
            check(champions.contains(id) && id.equals(m.champion()) && !id.equals("Darius"), id);
            check(Set.of("Ghost", "Ignite").contains(m.spell()) && !m.spellReason().isBlank(), id);
            check(!m.notes().isEmpty() && catalog.notes().keySet().containsAll(m.notes()), id);
            check(m.verdictNote() == null || m.notes().contains(m.verdictNote()), id);
            check(m.difficulty() == null || m.verdictNote() != null, id);
            check(m.skillOrder().isEmpty() || m.notes().stream().anyMatch(n -> catalog.notes().get(n).topic() == Topic.SKILLS),id);
        });
        Consumer<Condition> validateCondition = c -> {
            check(c.lane() == null || champions.contains(c.lane()), "lane");
            check(champions.containsAll(c.enemies()) && champions.containsAll(c.allies()), "draft");
            Set<String> overlap = new HashSet<>(c.enemies());
            overlap.retainAll(c.allies());
            check(overlap.isEmpty(), "overlap");
        };
        seed.draftRules().forEach(r -> {
            validateCondition.accept(r.when());
            check(catalog.notes().containsKey(r.note()), r.note());
            if ("core".equals(r.group())) {
                var items = catalog.notes().get(r.note()).items();
                check(!items.isEmpty() && catalog.items().get(items.getFirst()).group() == ItemGroup.CORE, r.note());
            }
        });
        seed.macroRules().forEach(r -> {
            validateCondition.accept(r.when());
            check(catalog.notes().containsKey(r.note()) && catalog.notes().get(r.note()).topic() == Topic.MACRO, r.note());
        });
    }

    private static void check(boolean valid, String key) {
        if (!valid) throw new IllegalStateException("Invalid reference in codex.json: " + key);
    }
}
