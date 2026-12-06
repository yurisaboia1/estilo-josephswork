# Estudo dos 15 reels mais recentes do @josephswork (03/12/2026)

Fonte: 15 reels do Instagram (perfil /reels), baixados em `rea/joseph15/` (vistos de 16 mil a 130 mil). Medição quadro a quadro dos 28.392 quadros (`medir.py`, `eventos.py`, `medidas/*.csv`, `eventos.json`) + inspeção de 10 quadros seguidos em cada evento forte (`tiras/*.jpg`).

## Números (todos os quadros)
| Medida | Valor |
|---|---|
| Tempo em card claro | 0–59% por vídeo (mediana ~30%); trecho de card mediano 5,3 s, de fala 7,4 s |
| Desfoque nas transições | ~4 quadros até o máximo de desfoque, ~9 quadros até voltar ao foco (entrar em foco é mais lento que sair) |
| Abertura | 13 de 15 abrem DESFOCADOS e ganham foco em ~12 quadros (0,4 s), afastando ~20–25% em 24–38 quadros (zoom out + lente) |
| "Socos" de câmera | ~40 por minuto; mediana 7 quadros e ~5% de escala; alternam aproximar/afastar; curva mais comum "começa rápido, termina devagar" |
| Deriva contínua | quase zero: a câmera não fica aproximando sem parar, ela dá socos curtos e para |

## Técnicas vistas quadro a quadro
1. **Fala → card:** corte seco para o fundo VAZIO (3–4 quadros parados), depois o elemento entra com desfoque + opacidade (6–8 quadros) ou nasce de um ponto e cresce (5 quadros).
2. **Círculo branco:** um círculo cresce do centro sobre a fala e cobre a tela em 3 quadros; o card entra desfocado em seguida.
3. **Painel que desce do topo:** a área branca desce sobre a fala em ~4 quadros.
4. **Botão que vira tela:** um botão/pílula cresce até cobrir a tela inteira e vira o fundo da cena seguinte.
5. **Card → fala:** o card desfoca e some em ~8 quadros, corte seco para a fala, que volta com um soco de zoom.
6. **Atrás da cabeça:** palavra gigante OU print/card de interface deslizando por trás da cabeça, no alto do quadro.
7. **No peito:** contador de dinheiro grande (sobe rápido), ícones em vidro ($, ampulheta, gráfico), ícone de app, card de print.
8. **Fundo alternativo:** cor da marca em degradê com faixas de luz diagonais (sombra de janela), alternando com o papel claro.
9. **Profundidade:** carrossel de cards inclinados com os das pontas desfocados; prints em camadas; objeto 3D crescendo do nada.
10. **Destaque:** elipse desenhada à mão em volta de um número ("20 days left").
11. **Legenda:** pequena, 1–2 linhas no peito, sans negrito + uma palavra em itálico serifado; entra palavra por palavra.
12. **HUD fixo:** contador redondo ("59") preso no canto de baixo durante o vídeo todo.
13. **Variante escura** (vídeo mais longo): caixa-alta itálica pesada branca, prints em fundo cinza, título 3D com brilho.
