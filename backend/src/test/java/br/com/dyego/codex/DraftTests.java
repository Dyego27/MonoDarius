package br.com.dyego.codex;

import static br.com.dyego.codex.Domain.*;
import static org.junit.jupiter.api.Assertions.*;
import java.util.List;
import java.util.Map;
import java.util.Set;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.web.server.ResponseStatusException;

@SpringBootTest
class DraftTests {
    @Autowired DraftService service;
    @Autowired GuideRepository repository;
    @Autowired ItemPolicy itemPolicy;

    private Draft example(String top, String mid, String alliedMid) {
        return new Draft(List.of(top, "LeeSin", mid, "Ashe", "Nautilus"),
                List.of("Rengar", alliedMid, "Jinx", "Senna"));
    }

    @Test void validatesDraft() {
        assertThrows(ResponseStatusException.class, () -> service.analyze(example("Vayne","Ahri","Vayne")));
        assertThrows(ResponseStatusException.class, () -> service.analyze(example("Darius","Ahri","Viktor")));
        assertThrows(ResponseStatusException.class, () -> service.analyze(example("INVALID","Ahri","Viktor")));
        assertThrows(ResponseStatusException.class, () -> service.analyze(new Draft(List.of("Olaf"), List.of())));
    }

    @Test void emptySlotsMustNotInventGuides() {
        var result = service.analyze(new Draft(List.of("Teemo","","","",""),List.of("","","","")));
        assertFalse(result.complete());
        assertEquals(2,result.picked());
        assertTrue(result.lane().isEmpty() && result.macro().isEmpty() && result.equipment().isEmpty());
    }

    @Test void lateralSwapOnlyInObservedContext() {
        var actual = service.analyze(example("Vayne","Ahri","Viktor"));
        assertTrue(actual.complete());
        assertTrue(actual.macro().contains("vSide"));
        assertTrue(actual.adaptations().contains("oCC"));
        assertFalse(service.analyze(example("Vayne","Zed","Viktor")).macro().contains("vSide"));
        assertFalse(service.analyze(example("Vayne","Ahri","Lux")).macro().contains("vSide"));
    }

    @Test void choosesOneDocumentedPath() {
        var ap = service.analyze(example("Gangplank","Ahri","Viktor"));
        assertEquals(List.of("youmuu","deadmans","cloak","dd"),ap.equipment());
        assertFalse(ap.adaptations().contains("gpA"));
        assertTrue(ap.macro().contains("gpFront"));
        var ad = service.analyze(example("Gangplank","Zed","Viktor"));
        assertEquals(List.of("youmuu","deadmans"),ad.equipment());
    }

    @Test void optionalOpeningRecalculatesOnePath() {
        var gp = example("Gangplank", "Ahri", "Viktor");
        var alt = service.analyze(new Draft(gp.enemies(), gp.allies(), "stride"));
        assertEquals(List.of("youmuu", "stride"), alt.availableCores());
        assertEquals(List.of("stride", "dd"), alt.equipment());
        assertFalse(alt.adaptations().contains("gpAP"));
        assertTrue(alt.adaptations().contains("gpB"));
        var other = example("Vayne", "Ahri", "Viktor");
        assertThrows(ResponseStatusException.class,
                () -> service.analyze(new Draft(other.enemies(), other.allies(), "stride")));
    }

    @Test void hypotheticalRunesAreNotRecommended() {
        assertTrue(service.analyze(example("Olaf","Ahri","Viktor")).runes().isEmpty());
        assertEquals(9,service.analyze(example("DrMundo","Ahri","Viktor")).runes().size());
    }

    @Test void neverForcesMercuryOrAddsUnsupportedItems() {
        var items = Map.of("mercury",new Item("mercury","Mercúrio",ItemGroup.BOOTS,null),
                "steelcaps",new Item("steelcaps","Aço",ItemGroup.BOOTS,null),
                "sterak",new Item("sterak","Sterak",ItemGroup.DEFENSE,null));
        var both = Set.of(Trait.AUTO_AD,Trait.REDUCIBLE_CC);
        assertEquals(List.of("steelcaps","sterak"),itemPolicy.choose(List.of("mercury","steelcaps","sterak"),both,items));
        assertTrue(itemPolicy.choose(List.of("mercury"),both,items).isEmpty());
        assertEquals(List.of("mercury"),itemPolicy.choose(List.of("steelcaps","mercury"),Set.of(Trait.REDUCIBLE_CC),items));
    }

    @Test void everyGuideHasPublishedEvidence() {
        var c=repository.data().catalog();
        assertEquals(173,c.champions().size());
        assertTrue(c.matchups().keySet().containsAll(Set.of("Vayne","Gangplank","Olaf","DrMundo")));
        assertTrue(c.notes().values().stream().allMatch(n -> c.sources().containsKey(n.ref().source())));
    }
}
