package br.com.dyego.codex;

import static br.com.dyego.codex.Domain.*;
import static org.junit.jupiter.api.Assertions.*;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;

@SpringBootTest
class PlannerTests {
    @Autowired DraftService service;
    @Autowired GuideRepository repo;
    final List<String> allies = List.of("Vi","Viktor","Jinx","Nautilus");
    final List<String> empty = List.of("","","","");
    final List<String> ranged = List.of("Mordekaiser","Kindred","Ahri","Caitlyn","Janna");
    Plan plan(List<String> enemies, List<String> team) {
        return service.analyze(new Draft(enemies,team)).plan();
    }

    @Test void fourRangedChangeTheSpellAndThePlan() {
        var p = plan(ranged,allies);
        assertEquals(4,p.ranged().size());
        assertEquals("Ignite",p.laneSpell());
        assertEquals("Ghost",p.spell());
        assertTrue(p.spellReason().contains("Mordekaiser"));
        assertTrue(p.strategy().contains("pickoff"));
        assertTrue(p.opening().contains("Vi"));
        assertTrue(p.fight().contains("Caitlyn"));
        assertTrue(p.danger().contains("Janna"));
        assertEquals("Ignite",plan(List.of("Mordekaiser","","","",""), empty).spell());
    }

    @Test void honorsTheAlliedLineup() {
        var different = plan(ranged, List.of("Graves","Zed","Ezreal","Sona"));
        assertNotEquals(plan(ranged,allies).opening(),different.opening());
        var melee = List.of("Olaf","JarvanIV","Zed","Nilah","Braum");
        var protect = plan(melee,allies);
        assertEquals("Ignite",protect.spell());
        assertTrue(protect.strategy().contains("Proteja Jinx"));
        assertTrue(plan(melee,List.of("Kayn","Fizz","Samira","Rakan")).strategy().contains("Empilhe"));
    }

    @Test void worksForEveryOpponentEvenWithoutGuide() {
        var c = repo.data().catalog();
        assertEquals(36,c.matchups().size());
        assertEquals(144,c.notes().keySet().stream().filter(n -> n.startsWith("series_")).count());
        for (var champ : c.champions()) {
            if (champ.id().equals("Darius")) continue;
            var p = plan(List.of(champ.id(),"","","",""),empty);
            assertFalse(p.strategy().isBlank() || p.lane().isBlank() || p.spell().isBlank());
        }
        assertFalse(plan(List.of("","","","",""),empty).strategy().isBlank());
        assertEquals(4,plan(List.of("Jayce","Elise","Kayle","Vayne","Rakan"),empty).ranged().size());
    }

    @Test void rangedLaneKeepsMobilityWithAndWithoutTheRestOfTheDraft() {
        var c = repo.data().catalog();
        assertEquals(84, c.ranged().size());
        for (var top : c.ranged().keySet()) {
            var result = service.analyze(new Draft(List.of(top,"","","",""), empty));
            assertEquals("surge", result.runes().getFirst());
            assertEquals("Ghost", result.plan().spell());
            assertTrue(c.runes().keySet().containsAll(result.runes()));
        }
        var varus = service.analyze(new Draft(List.of("Varus","Gragas","Ahri","Caitlyn","Janna"), allies));
        assertTrue(varus.plan().lane().contains("Varus"));
        assertTrue(varus.runes().contains("tenacity"));
        assertEquals(List.of("steelcaps", "sterak"), varus.equipment());
        assertTrue(varus.plan().strategy().contains("pickoff"));
    }

    @Test void unsupportedTopStillGetsAPickoffPlan() {
        var p = plan(List.of("Teemo","Graves","Lux","Jhin","Thresh"),allies);
        assertTrue(p.strategy().contains("pickoff"));
        assertEquals(5,p.ranged().size());
        assertTrue(p.opening().contains("Vi"));
    }
}
