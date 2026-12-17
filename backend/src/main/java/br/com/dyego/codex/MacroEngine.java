package br.com.dyego.codex;

import static br.com.dyego.codex.Domain.*;

import java.util.List;
import java.util.Set;
import org.springframework.stereotype.Component;

public interface MacroEngine {
    List<String> select(Draft draft, Set<Trait> traits, List<MacroRule> rules);
}

@Component
class EvidenceMacroEngine implements MacroEngine {
    @Override
    public List<String> select(Draft draft, Set<Trait> traits, List<MacroRule> rules) {
        return rules.stream().filter(rule -> rule.when().fits(draft, traits))
                .map(MacroRule::note).distinct().toList();
    }
}
