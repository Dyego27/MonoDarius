package br.com.dyego.codex;

import static br.com.dyego.codex.Domain.*;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Set;
import org.springframework.stereotype.Component;

@Component
public class ItemPolicy {
    // Never synthesize evidence. A policy can rank or suppress documented options only.
    public List<String> choose(List<String> candidates, Set<Trait> threats, Map<String, Item> items) {
        var ordered = new ArrayList<>(candidates.stream().distinct().toList());
        if (threats.contains(Trait.AUTO_AD)) {
            ordered.remove("mercury");
            if (ordered.remove("steelcaps")) ordered.addFirst("steelcaps");
            if (threats.contains(Trait.REDUCIBLE_CC) && ordered.remove("sterak")) ordered.add("sterak");
        } else if (threats.contains(Trait.REDUCIBLE_CC) && ordered.remove("mercury")) {
            ordered.addFirst("mercury");
        }
        boolean hasBoots = false;
        var result = new ArrayList<String>();
        for (var id : ordered) {
            if (items.get(id).group() == ItemGroup.BOOTS) {
                if (hasBoots) continue;
                hasBoots = true;
            }
            if (result.size() < 6) result.add(id);
        }
        return List.copyOf(result);
    }
}
