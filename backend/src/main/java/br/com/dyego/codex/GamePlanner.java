package br.com.dyego.codex;

import static br.com.dyego.codex.Domain.*;

import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Stream;

/** Tactical profiles, not champion stats. Hybrid champions count when they can play at range in a 5v5. */
final class GamePlanner {
    private static Set<String> ids(String names) { return Set.of(names.split(" ")); }
    private static final Set<String> RANGED = ids(
        "Ahri Akshan Anivia Annie Aphelios Ashe AurelionSol Aurora Azir Bard Brand Caitlyn Cassiopeia Corki " +
        "Draven Elise Ezreal Fiddlesticks Gnar Graves Heimerdinger Hwei Ivern Janna Jayce Jhin Jinx Kaisa Kalista " +
        "Karma Karthus Kayle Kennen Kindred KogMaw Leblanc Lissandra Lucian Lulu Lux Malzahar Mel Milio MissFortune " +
        "Morgana Nami Neeko Nidalee Orianna Quinn Renata Ryze Samira Senna Seraphine Sivir Smolder Sona Soraka " +
        "Swain Syndra Taliyah Teemo Thresh Tristana TwistedFate Twitch Urgot Varus Vayne Veigar Velkoz Vex Viktor " +
        "Vladimir Xayah Xerath Yunara Yuumi Zeri Ziggs Zilean Zoe Zyra");
    private static final Set<String> ENGAGE = ids(
        "Alistar Amumu Annie Ashe Blitzcrank Briar Diana Fiddlesticks Galio Gragas Hecarim JarvanIV Kled Leona " +
        "Lissandra Malphite Maokai MonkeyKing Nautilus Neeko Nocturne Nunu Ornn Pantheon Poppy Rakan Rammus Rell " +
        "Sejuani Seraphine Sion Skarner Thresh Vi Warwick Zac");
    private static final Set<String> CATCH = ids(
        "Ahri Bard Camille Elise Ivern Jhin Karma Kennen Kled Leblanc LeeSin Lux Malzahar Morgana Nami " +
        "Pyke Qiyana Renata Ryze Swain Syndra Taliyah TwistedFate Varus Veigar Vex Xerath Zoe Zyra");
    private static final Set<String> DIVE = ids(
        "Aatrox Akali Alistar Ambessa Amumu Belveth Briar Camille Diana Ekko Evelynn Fizz Galio Gwen Hecarim " +
        "Irelia JarvanIV Jax Kassadin Katarina Kayn Khazix Kled Leona Locke Malphite MasterYi MonkeyKing Naafiri " +
        "Nautilus Nocturne Olaf Pantheon Qiyana Rakan RekSai Rell Renekton Rengar Riven Shyvana Sylas Talon " +
        "Tryndamere Vi Viego Volibear Warwick XinZhao Yasuo Yone Zac Zed");
    private static final Set<String> FRONT = ids(
        "Alistar Amumu Braum Chogath DrMundo Galio Gragas KSante Leona Malphite Maokai Nautilus Nunu Ornn Poppy " +
        "Rammus Rell Sejuani Sett Shen Sion Skarner TahmKench Taric Udyr Volibear Zac");
    private static final Set<String> PROTECT = ids(
        "Aphelios Ashe AurelionSol Azir Caitlyn Draven Hwei Jhin Jinx KogMaw Lux MissFortune Orianna Senna Smolder " +
        "Syndra Varus Veigar Velkoz Viktor Xerath Yunara Ziggs");
    private static final Set<String> SIDE = ids("Camille Fiora Gwen Jax Nasus Sion Trundle Tryndamere Yorick");
    private static final Set<String> POKE = ids("Caitlyn Ezreal Hwei Jayce Jhin Lux Nidalee Varus Velkoz Xerath Ziggs Zoe");
    private static final Map<String,String> PEEL = Map.ofEntries(
        Map.entry("Janna","o tornado ou a ult de Janna"), Map.entry("Lulu","a transfiguração de Lulu"),
        Map.entry("Milio","o Q de Milio"), Map.entry("Thresh","o E de Thresh"),
        Map.entry("Vayne","o Condenar de Vayne"), Map.entry("Alistar","a cabeçada de Alistar"),
        Map.entry("Gragas","a ult de Gragas"), Map.entry("Poppy","a ult de Poppy"),
        Map.entry("Anivia","a parede de Anivia"), Map.entry("Ahri","o encanto de Ahri"),
        Map.entry("Syndra","o empurrão de Syndra"), Map.entry("Veigar","a gaiola de Veigar"),
        Map.entry("Lux","a prisão de Lux"), Map.entry("Morgana","o escudo negro de Morgana"),
        Map.entry("Renata","o W de Renata"), Map.entry("TahmKench","o resgate de Tahm Kench"),
        Map.entry("Kayle","a invulnerabilidade de Kayle"), Map.entry("Kindred","a ult de Kindred"),
        Map.entry("Zilean","a ult de Zilean"), Map.entry("Braum","a ult de Braum"),
        Map.entry("Nami","a onda de Nami"), Map.entry("Azir","a parede de Azir"),
        Map.entry("Xayah","a ult de Xayah"), Map.entry("Seraphine","a ult de Seraphine"));

    private final Catalog catalog;
    private final Map<String,Champion> champions;

    GamePlanner(Catalog catalog, Map<String,Champion> champions) {
        this.catalog = catalog;
        this.champions = champions;
        Stream.of(RANGED, ENGAGE, CATCH, DIVE, FRONT, PROTECT, SIDE, POKE, PEEL.keySet()).forEach(group -> {
            if (!champions.keySet().containsAll(group)) throw new IllegalStateException("Unknown champion in draft profiles");
        });
    }

    private String name(String id) { return champions.get(id).name(); }
    private String first(List<String> team, Set<String> group) {
        return team.stream().filter(group::contains).findFirst().map(this::name).orElse("");
    }
    private String join(List<String> team) {
        return String.join(" e ", team.stream().limit(2).map(this::name).toList());
    }

    Plan plan(Draft draft) {
        var e = draft.enemies();
        var a = draft.allies();
        var top = e.getFirst();
        var guide = catalog.matchups().get(top);
        var enemy = e.stream().filter(id -> !id.isEmpty()).toList();
        var ranged = enemy.stream().filter(RANGED::contains).map(this::name).toList();
        var divers = enemy.stream().filter(DIVE::contains).toList();
        var poke = enemy.stream().filter(POKE::contains).toList();
        var shields = List.of(e.get(4), e.get(2), e.get(3), e.get(1), top).stream()
                .filter(PEEL::containsKey).map(PEEL::get).toList();
        var starter = first(List.of(a.get(0), a.get(3), a.get(1), a.get(2)), ENGAGE);
        var catcher = first(a, CATCH);
        var carry = first(List.of(a.get(2), a.get(1), a.get(0), a.get(3)), PROTECT);
        var front = first(enemy, FRONT);
        var marksman = e.get(3);
        var targetId = Stream.of(marksman, e.get(2), e.get(1), e.get(4), top)
                .filter(s -> !s.isEmpty() && !FRONT.contains(s) && !s.equals("Yuumi")).findFirst().orElse("");
        var target = targetId.isEmpty() ? "quem avançar sem cobertura" : name(targetId);
        boolean longRange = ranged.size() >= 3 || poke.size() >= 2;
        boolean peel = divers.size() >= 2 && !carry.isEmpty() && ranged.size() < 4;
        boolean noStarter = starter.isEmpty() && catcher.isEmpty();
        boolean teamFilled = a.stream().noneMatch(String::isEmpty);
        boolean needAccess = longRange || (ranged.size() >= 2 && (!shields.isEmpty() || (teamFilled && noStarter)));
        var laneSpell = guide == null ? "Ghost" : guide.spell();
        var spell = needAccess ? "Ghost" : laneSpell;
        String reason = guide == null ? "Use a velocidade para acertar a lâmina do Q e manter o E disponível para a fuga." : guide.spellReason();
        if (needAccess) {
            var obstacle = ranged.size() >= 3 ? ranged.size()+" inimigos podem jogar à distância"
                    : poke.size() >= 2 ? join(poke)+" conseguem desgastar seu time de longe"
                    : !shields.isEmpty() ? "você precisa passar por "+shields.getFirst()
                    : "seu time tem pouca iniciação para alcançar os alvos de longe";
            reason = (laneSpell.equals("Ignite") ? "Ignite ajuda no duelo contra "+name(top)+", mas " : "Mantenha Ghost porque ")
                    +obstacle+". "+(peel ? "Use a velocidade para voltar ao seu carry e perseguir na saída."
                    : "Use Ghost para acompanhar a fuga assim que tiver um caminho livre até o alvo.");
        }
        String lane = guide == null ? "Deixe a wave voltar quando estiver sem visão. Guarde o E para estender a troca ou cortar a fuga."
                : catalog.notes().get(guide.verdictNote()).body();
        if (!spell.equals(laneSpell)) lane += " Sem Ignite, espere mais dano da passiva antes de executar.";
        String danger = !shields.isEmpty()
            ? "Antes de gastar Flash, confira se "+shields.getFirst()+" ainda está disponível. Se estiver, ameace a entrada e recue."
            : !poke.isEmpty() ? "Evite esperar no rio sob o poke de "+join(poke)+". Mude o ângulo pela selva."
            : !divers.isEmpty() ? "Se "+name(divers.getFirst())+" sumir do mapa, proteja a entrada lateral até localizar a ameaça."
            : "Sem visão do outro lado da parede, guarde o Flash. Um alvo isolado pode ter cobertura.";
        String objective = SIDE.contains(top)
            ? "Empurre a lateral de "+name(top)+" antes de agrupar. Se a wave já passou do rio, combine quem volta para defender a torre."
            : "Empurre a wave mais próxima e chegue ao rio antes do objetivo. Limpe uma moita com a Lente e espere com um aliado.";
        String strategy, why, opening, fight;
        String followUp = first(a.stream().filter(id -> !id.isEmpty() && !name(id).equals(starter)).toList(), ENGAGE);
        String setup = !starter.isEmpty() ? "Espere "+starter+" iniciar e entre pelo lado assim que o controle acertar."
                + (followUp.isEmpty() ? "" : " Deixe "+followUp+" segurar o alvo quando o primeiro controle acabar.")
                : !catcher.isEmpty() ? "Entre na névoa com "+catcher+". Espere o controle acertar para encurtar a distância."
                : teamFilled ? "Sem iniciação confiável, esconda-se com um aliado na entrada do rio e espere alguém checar a moita."
                : "Ainda falta uma iniciação clara nos picks aliados. Espere fora da visão e deixe o inimigo entrar primeiro.";
        if (peel) {
            strategy = "Proteja "+carry+" e vire a luta";
            why = join(divers)+" podem chegar até "+carry+". O primeiro reset está em quem entrar na sua equipe.";
            opening = "Fique a um E de "+carry+". "+(!starter.isEmpty() ? "Se "+starter+" avançar, cubra o espaço que ficar atrás." :
                    !catcher.isEmpty() ? "Combine seu puxão com o controle de "+catcher+"." : "Deixe o primeiro inimigo gastar o avanço.");
            fight = "Puxe o primeiro mergulhador para longe de "+carry+". Aplique W, acerte o Q por fora e execute. Só avance quando seu aliado estiver seguro.";
        } else if (longRange) {
            strategy = "Busque um pickoff antes do 5v5";
            why = ranged.size() >= 3 ? "Com "+ranged.size()+" inimigos que atacam de longe, correr de frente dá tempo para eles baterem e recuarem. Corte a passagem de "+target+"."
                    : join(poke)+" desgastam o time antes da luta. Feche o caminho de "+target+" na rotação.";
            opening = setup;
            fight = "Se "+(targetId.isEmpty() ? "alguém" : target)+" passar sem proteção, aproxime-se pela lateral, use W e guarde E para a fuga. "
                + (front.isEmpty() ? "Execute com R e leve a passiva ao próximo alvo. Se ninguém se separar, recue." : "Se "+front+" bloquear, acumule a passiva ali antes de trocar de alvo.");
            objective = "Chegue cedo ao rio com "+(!starter.isEmpty()?starter:!catcher.isEmpty()?catcher:"um aliado")+
                ". Tire a visão do acesso. Depois do abate, faça o objetivo em vantagem em vez de perseguir o próximo alvo.";
        } else if (enemy.size() <= 1 && !teamFilled) {
            strategy = top.isEmpty() ? "Escolha o topo inimigo" : "Ganhe espaço contra "+name(top);
            why = guide == null ? "Adicione os adversários para avaliar alcance, proteção e ameaças." : guide.verdict()+".";
            opening = setup;
            fight = "Busque cinco marcas em um alvo acessível. Guarde o R para a execução e passe a passiva ao próximo alvo com um ataque ou a lâmina do Q.";
        } else if (!front.isEmpty() || divers.size() >= 2) {
            var focus = front.isEmpty() ? name(divers.getFirst()) : front;
            strategy = "Empilhe na linha de frente";
            why = focus+" precisa se aproximar para lutar. Use esse contato para ativar a passiva antes de procurar a retaguarda.";
            opening = setup;
            fight = "Bata em "+focus+" sem gastar o Flash. Depois da quinta marca, transfira a passiva para "+target+" se houver alcance. Reserve o R para um abate.";
        } else if (teamFilled && noStarter) {
            strategy = "Pressione a lateral e atraia uma resposta";
            why = "Sua equipe tem pouca iniciação direta. Faça alguém sair do grupo para defender a torre e mova primeiro.";
            opening = "Avance só com visão da selva. Quando alguém responder à wave, saia da visão e volte pelo rio com "+name(a.get(0))+".";
            fight = "Intercepte "+target+" na rotação. Se dois adversários vierem para a lateral, recue e sinalize o objetivo do outro lado.";
        } else {
            strategy = "Entre na segunda onda";
            why = !starter.isEmpty() ? starter+" pode forçar a primeira resposta. Preserve vida e mobilidade para a continuação."
                    : !catcher.isEmpty() ? catcher+" pode isolar um adversário. Aproveite esse controle para chegar sem gastar Flash."
                    : "O primeiro contato define a luta. Procure o alvo que já gastou o avanço.";
            opening = setup;
            fight = "Corte a saída de "+target+" e aplique W antes do Q. Se o alvo sair do alcance, volte para o inimigo mais próximo e complete as marcas.";
        }
        return new Plan(strategy, why, laneSpell, spell, reason, ranged, lane, opening, fight, objective, danger);
    }
}

