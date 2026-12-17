# Mono Darius

[Abrir o site](https://mono-darius.vercel.app/) · [Darius contra Varus](https://mono-darius.vercel.app/#matchups/Varus) · [Simular um draft](https://mono-darius.vercel.app/#draft)

Guia de Darius top em português com 172 confrontos, busca de campeões, favoritos, duas skins e análise do draft 5v5. O site é estático e funciona também com o pacote opcional em Java 21.

## Como usar

1. Em **Matchups**, pressione `/` para buscar no computador ou toque em **Trocar adversário** no celular. A tecla Enter abre o primeiro resultado. É possível procurar por GP, Morde ou outro apelido cadastrado.
2. Veja as trocas, o controle da wave e o pós-6. Abra **Runas e itens** para ver os fragmentos, a saída da base, a primeira volta, o núcleo da rota e as alternativas. Clique em **Analisar draft** para manter o topo escolhido.
3. Preencha as posições em **Seu time** e **Adversários**. A seção **Como ganhar** se atualiza a cada escolha. No draft, **Runas e itens** calcula seis espaços e alternativas considerando os dois times. Leia a condição de vitória, os feitiços para a partida, a entrada, o alvo, a jogada de mapa e a habilidade que pode impedir a execução.
4. Use **Exemplo com 4 ranged** para testar. Contra Mordekaiser, a sugestão de duelo é Flash + Ignite. Com Kindred, Ahri, Caitlyn e Janna do outro lado, a sugestão muda para Flash + Ghost. A equipe pode entrar depois da Vi, manter o controle com Nautilus e buscar um pickoff antes do objetivo. **Voltar ao meu draft** recupera os picks anteriores.

O filtro **Ranged · todos** reúne 84 adversários, incluindo os que alternam entre formas. Os 12 destaques ficam no início da lista. O link do confronto preserva o adversário selecionado. Os guias complementares têm avaliações editoriais separadas dos 36 confrontos da série.

### Página contra ranged

A página de Feitiçaria permanece na rota e no 5v5 quando o topo é ranged. Na 26.24, a opção de mobilidade é **Avanço da Tempestade**. O seletor **Ímpeto Gradual** mostra a página histórica usada até a 26.8. A [atualização 26.9](https://www.leagueoflegends.com/pt-br/news/game-updates/league-of-legends-patch-26-9-notes/) explica a mudança na ativação. A página atual é uma escolha tática do projeto. Avalie os itens e o nível dos adversários durante a partida.

Na presença de um atacante físico de ataques básicos e controle redutível, a build do draft prioriza Galvanizadas de Aço, fragmento de tenacidade e Sinal de Sterak. A composição dos dois times determina se o plano prioriza chegar à retaguarda, proteger um carry ou aguentar a primeira entrada.

O navegador guarda os favoritos e a skin localmente. Os picks permanecem durante a sessão da aba. O servidor não precisa de conta nem de uma chave de API. Algumas artes, ícones e fontes dependem da internet.

## Executar

No pacote compilado, extraia a pasta e abra `Iniciar.cmd` no Windows com Java 21 instalado. Acesse [127.0.0.1:8097](http://127.0.0.1:8097/). Para encerrar, use Ctrl+C na janela do servidor. Em outro sistema, execute `java -jar MonoDarius.jar`. A variável de ambiente `PORT` permite mudar a porta.

Para compilar a partir deste repositório, use JDK 21, Node.js 22.12 ou superior compatível com Vite 7 e npm. Na raiz, execute no PowerShell:

```powershell
Set-Location frontend
npm.cmd install
npm.cmd run build
Set-Location ../backend
.\gradlew.bat test bootJar
java -jar build/libs/MonoDarius.jar
```

Em Linux ou macOS, use `npm` e `./gradlew`. Compile o frontend antes do JAR. O Gradle inclui o conteúdo de `frontend/dist` no executável. Para desenvolvimento web basta usar `npm run dev` em `frontend`. Na Vercel use o preset Vite, raiz `frontend`, saída `dist` e inclua arquivos externos à raiz para ler o catálogo compilado. Para testar o plano de compras, execute `node --test test/builds.test.mjs` em `frontend` com Node 22.18 ou posterior.

## Conteúdo e limites

Os 21 episódios da [série Darius Matchups de Federals1](https://www.youtube.com/playlist?list=PLC2w3MdktflnihkDY_YDCBfje634VVHB5) serviram de base para 144 dicas em português. Cada dica em `data/series.json` tem episódio e tempo de referência. O projeto também preserva 19 observações anteriores de outros criadores. Os vídeos e as transcrições integrais ficam fora do repositório.

As classificações de dificuldade, as escolhas de feitiços e os planos de composição são sugestões editoriais. Os episódios abrangem patches diferentes. Os padrões de troca foram adaptados e os efeitos de itens e runas podem mudar. O draft só considera os picks informados. Ouro, nível, visão, recargas reais e desempenho dos jogadores ficam por conta de quem está na partida.

O catálogo contém 173 campeões, com Darius fixo. O guia de Varus é complementar e usa as [habilidades de Varus](https://www.leagueoflegends.com/pt-br/champions/varus/) como referência. Os [136 confrontos fora da série](COBERTURA.md) têm guias complementares. Em duelos incomuns as sugestões são hipóteses a partir das habilidades. Os perfis de dano e os itens seguem escolhas comuns e não leem a partida ao vivo.

### Referências de jogo

- [Darius na Riot](https://www.leagueoflegends.com/pt-br/champions/darius/) e [atualização 26.24](https://www.leagueoflegends.com/pt-br/news/game-updates/league-of-legends-patch-26-24-notes/) para habilidades e contexto da revisão.
- [Índice de confrontos](https://www.lolmatchups.gg/Darius/matchups) e [páginas de runas e builds](https://metabot.gg/en/league/champion/Darius/build) para comparar aberturas e alternativas. Nenhuma taxa de vitória é inferida para duelos sem amostra.
- Discussões da comunidade sobre [alcance](https://www.reddit.com/r/Dariusmains/comments/1wfminv/), [lutadores](https://www.reddit.com/r/Dariusmains/comments/1y6oygo/), [Mundo](https://www.reddit.com/r/Dariusmains/comments/1uwdw0h/), [Urgot](https://www.reddit.com/r/Dariusmains/comments/1ie1yrx/), [Yorick e Illaoi](https://www.reddit.com/r/summonerschool/comments/1venaz6/), [primeiro item](https://www.reddit.com/r/Dariusmains/comments/1xyybkb/) e [lutas no fim do jogo](https://www.reddit.com/r/Dariusmains/comments/1ucwyxs/). São relatos de jogadores que ajudam a avaliar decisões, sem garantia de resultado.

## Projeto

- React, TypeScript, Tailwind e Vite em `frontend`. A interface usa `opponents.json` para janelas de troca, `planner.ts` para o draft e `builds.ts` para o inventário e as runas. O navegador importa o catálogo JSON no build.
- API original opcional em Spring Boot e Java em `backend`, com o recorte da série e sem o inventário novo da interface. `GamePlanner` calcula a condição de vitória, o papel do Darius e a troca de feitiços. Os perfis incluem alcance no 5v5, iniciação, ameaça de mergulho, proteção, pressão de lateral e poke.
- `GET /api/catalog` entrega campeões e confrontos. `POST /api/draft` recebe os cinco adversários e quatro aliados. A ordem é topo, selva, meio, atirador e suporte, com o topo aliado omitido. Cada vaga livre recebe uma string vazia. O campo opcional `core` seleciona uma das aberturas disponíveis. A resposta contém `plan` e as alternativas documentadas de itens, quando houver.
- Os perfis em `data/ranged.json` identificam os ranged no frontend e na API. Cada entrada contém uma decisão de perseguição. As mais detalhadas incluem controle de wave, feitiços, ganks e sequência inicial. `data/editorial.json` concentra as ameaças de ataques básicos e controle redutível.
- O catálogo compilado já faz parte do projeto. Para regenerá-lo, execute `python scripts/sync_codex.py` com Python 3.11 ou posterior. O script valida o vínculo entre os confrontos e os episódios, atualiza a lista de cobertura e usa o índice revisado de quatro fontes quando não existe uma coleta local.
- Os testes auxiliares rodam com `python -m unittest discover -s tests -v`. A integração de legendas requer yt-dlp e FFmpeg. A [coleta original](FASE0.md) é opcional e separada da edição dos guias da série.

Exemplo de corpo para a análise do draft

```json
{
  "enemies": ["Mordekaiser", "Kindred", "Ahri", "Caitlyn", "Janna"],
  "allies": ["Vi", "Viktor", "Jinx", "Nautilus"]
}
```

Projeto independente da comunidade, sem vínculo com a Riot Games. League of Legends, os campeões e as artes pertencem à Riot Games. Artes de jogo via [Data Dragon](https://developer.riotgames.com/docs/lol#data-dragon).
