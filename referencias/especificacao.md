# Especificação do estilo Joseph Work (1080×1920, 30 fps)

## Cores (cliente vermelho; trocar só estas constantes para outra marca)
| Uso | Cor |
|---|---|
| Destaque no papel (`RED`) | `#E3202F` |
| Título pesado (`DEEP`, papel do azul-marinho do Joseph) | `#9E0E1B` |
| Destaque sobre o vídeo (`VIVO`) | `#FF2E40` com brilho `0 0 22px rgba(255,46,64,.45)` |
| Texto escuro (`INK`) | `#17181C` |
| Cinza | `#8D8F96` |
| Papel | `#F4F1EC` + grade 68 px a 5% + miolo branco + faixa de sombra diagonal + grão 7% |
| Fundo cor (`FundoCor`) | degradê radial `#E8293A → #B10F1E → #6E0812` + faixas de luz diagonais 10% desfocadas |

## Escala tipográfica (`TIPO`, proporcional)
| Nível | px | Fonte |
|---|---|---|
| apoio (linha pequena acima/abaixo do título) | 60 | Aktiv Bold |
| título | 136 (encaixa em 760 px) | Aktiv Black |
| destaque serifado | 104 | Instrument Serif itálico |
| rodapé do card | 56 (+ serifa 84) | Aktiv Bold |
| mega (palavra-tese) | 220 | Aktiv Black |
Regra: apoio ≥ ~45% do título; nunca um título gigante com apoio minúsculo.

## Vidro (Liquid Glass)
Fundo `linear-gradient(160deg, branco 20% → 6% → preto 42%)`, `backdrop-filter: blur(26px) saturate(1.7)`, borda branca 30%, brilho interno em cima (`inset 0 1.5px 0` branco 55%) e um reflexo em degradê na metade de cima.

## Fontes (tema B, padrão)
- Títulos: **Aktiv Grotesk Black** (900), tracking −4,5%. Encolhem sozinhos para caber (`heavyFit`, máx. 760 px).
- Texto/legenda: **Aktiv Grotesk Bold** (700).
- Destaques: **Instrument Serif itálico** (1 palavra por frase, normalmente a que dá emoção: "*domingo*", "*tela*", "*vitalício*").
- Arquivos em `modelo/public/fonts` (copiados do Windows do usuário); carregados com `FontFace` + `delayRender`.
- Outros temas no código: A Helvetica (Bold engrossada), C Neue Plak Condensed + EB Garamond, D Aktiv XBold + Apple Garamond.

## Curvas (editor de curvas do usuário → bezier)
| Nome dele | Uso | Bezier |
|---|---|---|
| Freio longo ("começa rápido, termina devagar" do Joseph) | entradas, socos de zoom, texto | `0.25, 0.05, 0, 1` |
| Geo All Day | palavras, suave | `0.42, 0, 0.12, 1` |
| Pico | contadores, riscos, trocas | `0.85, 0, 0.15, 1` |
| Arranque tardio | saídas | `0.75, 0, 0.92, 0.55` |
| Passa e volta | pílulas, chips, ícones (overshoot leve) | `0.3, 0, 0.2, 1.35` |

## Tempos (medidos nos 15 reels)
- **Abertura:** vídeo começa desfocado (16 px → 0 em 12 quadros) e 25% mais perto, afastando em ~30 quadros.
- **Palavra/elemento entrando:** desfoque 15 → 0, sobe 16 px, opacidade, 0,22–0,24 s, Freio longo.
- **Transição padrão (estilo Apple / Liquid Glass, componente `Camada`):** a cena que sai desfoca até 28 px, cresce 3,5% e some em 0,24 s; a que entra começa 0,1 s antes do corte, desfocada (28 px) e 3,5% menor, e assenta em 0,32 s. Curva de mola da Apple `bezier(0.32, 0.72, 0, 1)`. Vale para fala↔card e card↔card; entre duas falas, corte seco com soco de zoom. Variante: **círculo branco** que cobre a fala (`circulo` no `Talk` + `ENTRADA: 'circulo'`).
- **Palavra atrás da cabeça** sai com desfoque 0,25 s depois de ~1,2 s (`sai`).
- **Socos de câmera:** nas palavras fortes, +5% em 7 quadros (Freio longo), o seguinte −3,5% (alterna); valem até o próximo corte/cena. Nos cortes de respiro, a escala alterna 1,00 ↔ 1,12 para esconder o pulo. Sem zoom contínuo.
- **Deriva dos cards:** +1% ao longo da cena (quase parado).
- **Estrelas:** grande desfocada (6 px) num canto de cima, pequena no canto oposto de baixo; flutuam em senoides lentas.
- **Ritmo:** troca de cena a cada 2–4 s; ~45% do tempo em cards.

## Layout e área útil (regra fixa do usuário)
- Zona crítica: **x 120–960, y 300–1500**, composição centrada em **x 540** (largura máx. 840). Feed corta 285 px em cima e embaixo; Reels cobre a base (420 px) e a direita (120 px). Em anúncio, o essencial de preferência acima de y ≈ 1250.
- Cards brancos centrados (`left: CX - 380`, largura 760–800). Blocos de texto `left: 120, width: 840`.
- Legenda na fala: centro em y ≈ 1090–1150 (peito), 1–2 linhas, 60 px, sombra; palavra forte 1,22×; destaque vermelho vivo.
- Atrás da cabeça: uma palavra só (encaixada em 820 px) no topo (y 300), ou um card de interface que desce por trás.
- Elementos de profundidade (estrelas, celular com o vídeo no canto) podem sair da zona: são cenário.
- **Conferência obrigatória:** render de quadros (`--scale=0.3`) de todas as cenas, inclusive no pico das animações, com:
  ```
  ffmpeg -i q.png -vf "drawbox=x=18:y=90:w=270:h=360:color=lime@0.9:t=2,drawbox=x=0:y=85:w=324:h=405:color=yellow@0.6:t=1,drawbox=x=161:y=0:w=1:h=576:color=cyan@0.8:t=fill" g.png
  ```
  (valores para escala 0,3; em 1080×1920 use 60/300/900/1200 e a linha em 539).

## Tratamento da gravação
- `contrast(1.08) saturate(0.9) brightness(0.93)`, degradê preto embaixo (0 → 93% de 46% a 100% da altura) + vinheta interna. Nada de luz colorida.
- `FACE` = ponto do rosto na gravação (origem dos zooms); medir na folha de quadros.

## Do tutorial "White Minimal Reels" do Joseph
Fundo = degradê suave + textura + sombra projetada; objeto principal com sombra; texto complementar com degradê leve; elementos de profundidade desfocados nas bordas com deriva sutil; texto entra com desfoque 15 → 0 + posição + opacidade no "começa rápido, termina devagar"; transição de cena com camada de ajuste (desfoque 30 → 0, escala 140 → 110); "zoom out para fora da tela" (o vídeo encolhe sobre um fundo); bordas desfocadas por máscara elíptica invertida.


## Layout: ocupar a tela (correções do usuário depois da v3, 03/12/2026)
A área útil (x 120–960, y 300–1500) é para ser **preenchida**, não só respeitada. Cada cena de card é um bloco que ocupa ~80–95% da largura útil (≈ 700–840 px). O bloco fica centrado no vídeo e, na vertical, no meio da área útil (centro em y ≈ 900).

1. **Frase-tese em bloco alinhado** (ex.: "pra poder fazer o / VS / da tua igreja"):
   - As três linhas começam no mesmo x, com margem esquerda comum (bloco alinhado à esquerda).
   - O bloco inteiro é centrado e ocupa a largura útil.
   - A palavra gigante ("VS") fica na mesma coluna das outras duas, só que bem maior.
   - Nada de linhas centradas soltas com tamanhos que não conversam.
   - As linhas de apoio são grandes (≈ 70–90 px), não 60.
2. **Mídia × texto proporcionais** (ex.: "tudo direto da *tela* / da sua MÁQUINA" com o vídeo encolhido):
   - O vídeo encolhido é o protagonista: ≥ 55–60% da altura útil (≈ 700+ px de altura) e o mais largo possível.
   - O texto ocupa no máximo ~1/3 da área.
   - Se o texto ficar maior que a tela que ele descreve, está errado.
3. **Texto em cima/embaixo de um card** (ex.: "como usar esse VS ao vivo" + setlist; "SEPARADOR / faz a parte difícil" + tracks; "aquele instrumento em específico" + piano roll):
   - O título de cima tem quase a largura do card (≈ 90–100% dele).
   - O texto de baixo fica colado no card (vão de 30–50 px, nunca ~200 px) e também é grande.
   - Título + card + rodapé formam UM grupo centrado na vertical da área útil.
4. **Pares de palavras importantes com o mesmo peso:**
   - "NÃO PRECISA / nem de", "ACESSO / vitalício" e "NESSA / semana" não podem ter uma palavra gigante e outra pequena.
   - Iguale a largura das duas linhas (as duas com ~mesma largura, como um bloco justificado) ou use o mesmo tamanho.
   - O itálico serifado precisa de ~1,3–1,5× o tamanho da sans para parecer do mesmo peso.
   - Frase importante = as duas partes grandes.
5. **Frases de impacto e oferta ocupam a tela:**
   - "aplicar tudo nessa semana / pra já usar domingo" vira composição grande (palavras-chave em título, linhas largas).
   - "R$ 0 de mensalidade" vira destaque grande: "R$ 0" em tamanho mega (~180–220 px) + "de mensalidade" do mesmo tamanho visual, com a elipse em volta. Nada de chip pequeno.
6. **Legenda com faixa própria:**
   - Cada cena define onde a legenda mora e onde os elementos moram, sem sobreposição. Folga mínima de 40 px entre a caixa da legenda e qualquer elemento.
   - Card no peito (ex.: "TREINAMENTO VS"): ou a legenda fica acima dele, ou o card desce e a legenda fica entre o rosto e o card. Nunca a legenda atrás ou na frente do card.
   - Quando não couber, a legenda some durante o card (a informação já está no card).
7. **Conferência:** além das guias da área útil, olhe cada quadro e pergunte:
   - (a) o bloco ocupa a área útil ou sobra muito vazio?
   - (b) os textos de um grupo têm tamanhos que "ornam"?
   - (c) há vão grande entre texto e card?
   - (d) a legenda encosta em algum elemento?
