package br.com.dyego.codex;

import static br.com.dyego.codex.Domain.*;

import java.util.Comparator;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;
import java.util.stream.Stream;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

@Service
public class DraftService {
    private final Seed seed;
    private final MacroEngine macro;
    private final ItemPolicy itemPolicy;
    private final Map<String,Champion> champions;
    private final GamePlanner planner;

    public DraftService(GuideRepository repository, MacroEngine macro, ItemPolicy itemPolicy) {
        seed = repository.data();
        this.macro = macro;
        this.itemPolicy = itemPolicy;
        champions = seed.catalog().champions().stream().collect(Collectors.toMap(Champion::id, Function.identity()));
        planner = new GamePlanner(seed.catalog(), champions);
    }

    public Analysis analyze(Draft draft) {
        if (draft == null || draft.enemies() == null || draft.allies() == null
            || draft.enemies().size() != 5 || draft.allies().size() != 4) throw invalid();
        var used = new HashSet<>(List.of("Darius"));
        Stream.concat(draft.enemies().stream(), draft.allies().stream()).forEach(id -> {
            if (id == null || (!id.isEmpty() && (!champions.containsKey(id) || !used.add(id)))) throw invalid();
        });
        var traits = draft.enemies().stream().filter(id -> !id.isEmpty())
                .flatMap(id -> champions.get(id).traits().stream()).collect(Collectors.toSet());
        var catalog = seed.catalog();
        var guide = catalog.matchups().get(draft.enemies().getFirst());
        List<String> lane = guide == null ? List.of() : guide.notes().stream()
                .filter(id -> switch (catalog.notes().get(id).topic()) {
                    case LANE, SPELLS, WAVE, SKILLS -> true;
                    default -> false;
                }).toList();
        var eligible = seed.draftRules().stream().filter(r -> r.when().fits(draft, traits))
                .sorted(Comparator.comparingInt(DraftRule::priority).reversed()).toList();
        var cores = eligible.stream().filter(r -> "core".equals(r.group()))
                .map(this::openingItem).distinct().toList();
        if (draft.core() != null && !cores.contains(draft.core())) throw invalid();
        var selectedGroups = new HashSet<String>();
        List<String> matches = eligible.stream()
                .filter(r -> draft.core() == null || !"core".equals(r.group()) || draft.core().equals(openingItem(r)))
                .filter(r -> r.group() == null || selectedGroups.add(r.group()))
                .map(DraftRule::note).distinct().toList();
        var itemIds = matches.stream().flatMap(k -> catalog.notes().get(k).items().stream()).toList();
        var runes = matches.stream().flatMap(k -> catalog.notes().get(k).runes().stream()).distinct().toList();
        // A página do patch é editorial e não altera as observações da série.
        if (catalog.ranged().containsKey(draft.enemies().getFirst())) {
            boolean control = traits.contains(Trait.REDUCIBLE_CC);
            runes = List.of("surge", "nimbus", "celerity", "storm", "wind", "growth",
                    "speed", "adaptive", control ? "tenacity" : "life");
            if (traits.contains(Trait.AUTO_AD)) {
                var defense = control ? List.of("steelcaps", "sterak") : List.of("steelcaps");
                itemIds = Stream.concat(defense.stream(), itemIds.stream()).toList();
            }
        }
        return new Analysis(used.size() == 10, used.size(), lane, matches,
                macro.select(draft, traits, seed.macroRules()), itemPolicy.choose(itemIds, traits, catalog.items()), runes, cores, planner.plan(draft));
    }

    private String openingItem(DraftRule rule) {
        return seed.catalog().notes().get(rule.note()).items().getFirst();
    }

    private static ResponseStatusException invalid() {
        return new ResponseStatusException(HttpStatus.BAD_REQUEST, "Seleção inválida ou duplicada");
    }
}
