# Mono Darius · Histórico da coleta inicial

**Estado da coleta em 17/12/2026 — parcial.** O Windows negou a conexão do terminal com o YouTube nos quatro canais (WinError 10013). A quantidade total de vídeos disponíveis permanece desconhecida. O arquivo de retomada está vazio. O processo de coleta terminou e pode ser retomado.

Há quatro fontes complementares verificadas no navegador, com três transcrições e 387 linhas após a limpeza. A pasta data inclui as observações revisadas e os tempos de referência dessa coleta inicial. A série de 21 episódios tem um índice próprio em data/playlist.json. As transcrições integrais ficaram fora do ZIP e do Git. O site usa somente observações revisadas. O fluxo de sincronização está em README.md.

## Rodar no Windows

Use o código-fonte em uma pasta com permissão de escrita e abra **Coletar.cmd**. Ou execute os comandos abaixo, um por vez, na pasta extraída.

| Ação | Comando |
| --- | --- |
| Coletar os quatro canais, retomar e consolidar | `./Coletar.cmd` |
| Reprocessar arquivos locais sem acessar a internet | `./Coletar.cmd --parse` |
| Preparar as ferramentas e executar os testes | `./Coletar.cmd --test` |
| Atualizar ferramentas e buscar novos vídeos | `./Coletar.cmd --update` |

O iniciador usa Python 3.11 ou superior com pip. Se não encontrar Python, tenta o WinGet no escopo do usuário. Na primeira execução da cópia extraída, precisa acessar o PyPI para instalar `yt-dlp[default]` e `imageio-ffmpeg` em `work/bin`. O coletor usa o FFmpeg incluído no pacote e habilita o Node quando disponível. Não execute duas coletas na mesma pasta ao mesmo tempo.

Em outros sistemas com Python, use `python3 scripts/run.py`. As opções acima são as mesmas. Para reprocessar diretamente, use `python3 scripts/parse_youtube_knowledge.py`.

Se precisar instalar as ferramentas separadamente no Windows, estes são os comandos. Com Python 3.11+ e pip já disponíveis, o iniciador instala os pacotes locais por conta própria.

```powershell
winget install --exact --id Python.Python.3.12 --scope user --source winget
winget install --exact --id yt-dlp.yt-dlp --source winget
winget install --exact --id Gyan.FFmpeg --source winget
winget install --exact --id OpenJS.NodeJS.LTS --source winget
```

## Como verificar o resultado

Abra `data/coverage.json`. A coleta só passa com `ingestao_completa` igual a `true` e quatro inventários concluídos. Cada ID listado deve ter JSON válido e SRT legível nos idiomas solicitados que o YouTube anunciou. Quando a listagem falha, `listados` fica nulo. O total é desconhecido, mesmo que a lista de pendências esteja vazia.

| Código da coleta | Significado |
| --- | --- |
| 0 | Inventários e arquivos conferidos. Revisar as evidências antes de elaborar os guias. |
| 1 | Falha de preparação ou execução. Consultar o terminal e o log. |
| 2 | Cobertura parcial. Conferir canais, IDs e erros no relatório. |
| 130 | Interrupção. Execute de novo na mesma pasta. |

O terminal precisa de acesso a YouTube e PyPI. Se aparecer 10013, use um ambiente com acesso permitido a essas origens. Em caso de limitação HTTP 429, o coletor aguarda 60, 120, 240, 480 e 900 segundos nas tentativas adicionais. Se a restrição persistir, registra a pendência e segue para o próximo canal. Vídeos que exigem assinatura ou outra permissão permanecem identificados se forem listados e não puderem ser coletados. Não há importação de cookies.

## Escopo e rastreabilidade

O coletor percorre a aba `/videos` de [Darius Challenger Replays](https://www.youtube.com/@dariuschallengerreplays/videos), [Rank 1 CN](https://www.youtube.com/@rank1cn/videos), [CHAVERIN](https://www.youtube.com/@chaverin2/videos) e [Berg](https://www.youtube.com/@bergxdxd/videos) sem limite de quantidade. Abas separadas de Shorts e transmissões não fazem parte das quatro URLs especificadas. O fluxo usa `--skip-download`, metadados, legendas manuais e automáticas em pt, pt-BR e en, conversão para SRT e pausa de um segundo entre requisições de extração.

| Caminho | Conteúdo |
| --- | --- |
| `data/raw_youtube/progress.log` | Histórico das tentativas, erros e resultados |
| `data/raw_youtube/inventory.json` | IDs e situação de acesso por canal na última rodada |
| `data/raw_youtube/archive.txt` | IDs com arquivos verificados para retomada |
| `data/raw_youtube/<canal>/` | Metadados e legendas geradas pelo yt-dlp |
| `data/raw_youtube/browser/` | Registros complementares. Um JSON real do yt-dlp tem precedência para o mesmo ID |
| `data/knowledge_by_matchup.json` | Fontes, confrontos, temas e referências às evidências |
| `data/review_queue.json` | Casos ambíguos, provável adversário, outras perspectivas ou pendências |
| `data/observations.json` | Observações de leitura associadas a vídeo e segundo |

Cada índice em `por_tema` aponta para uma posição em `evidencias` do mesmo confronto, iniciando em zero. O campo `video` referencia `fontes`. Para abrir o momento exato, acrescente `&t=313s` à URL do vídeo, substituindo 313 pelo valor de `segundo`. Ao limpar a legenda, o parser preserva o tempo em campo separado. Um tema vazio sinaliza falta de evidência classificada. Os índices do navegador usam `somente_indice` e nunca contam na cobertura do yt-dlp.

O parser usa regras de linguagem em português e inglês. Ele prioriza o adversário do título e da descrição, marca prováveis adversários e separa títulos em que Darius é o alvo. Pode haver erros de transcrição, nomes de aliados e hipóteses sobre itens. Confira a fala e o patch antes de transformar uma ocorrência em recomendação. Um replay sem narração não demonstra por si só a intenção do jogador.

## Amostra de conferência

| Vídeo | Trecho examinado |
| --- | --- |
| [Darius Challenger Replays · Dr. Mundo](https://www.youtube.com/watch?v=MMTA9Q7um7Y) | Inventário, feitiços e runas da descrição. A exportação da legenda expirou. |
| [Rank 1 CN · Olaf](https://www.youtube.com/watch?v=5K3ioGfhmLg&t=337s) | Conquistador aparece em um comentário hipotético. |
| [CHAVERIN · Gangplank](https://www.youtube.com/watch?v=DuX26acjaPM&t=299s) | Comparação dos tempos de retorno do Flash e oportunidade de iniciar. |
| [Berg · Vayne](https://www.youtube.com/watch?v=P0mEmW1X8As&t=681s) | Distribuição das rotas laterais entre Darius e Viktor. |

Os testes usam arquivos sintéticos temporários, inclusive uma conversão real de VTT para SRT com o yt-dlp e o FFmpeg. Eles não inferem cobertura da rede. O `.gitignore` exclui dependências, saídas automáticas, transcrições e dados brutos. Para versionar, mantenha scripts, testes, observações e documentação.

Referências técnicas — [yt-dlp](https://github.com/yt-dlp/yt-dlp), [catálogo de campeões da Riot](https://www.leagueoflegends.com/pt-br/champions/).


