# Catálogo de cenas (componentes de `modelo/src/JosephWork.tsx`)

Cada vídeo reescreve as cenas para a fala dele; os componentes ficam. Os nomes S1–S19 são do vídeo-modelo (IMG_4727, curso de VS).

## Fala (`Talk`)
| Peça | O que é | Quando |
|---|---|---|
| `Talk` | gravação + degradê preto + legenda; `behind` põe algo atrás da cabeça (liga o recorte), `blurOut` desfoca a saída, `circulo` fecha com círculo branco | toda fala |
| `Atras` | palavra(s) atrás da cabeça, no topo, em combinação de fontes, saindo em ~1,2 s | gancho e palavras de impacto (1–2 por vídeo) — ex.: PRODUTOR, QUALIDADE |
| `CardPeito` | card de vidro no peito com tópicos entrando um a um | quando a fala cita o produto/conteúdo (ex.: módulos do treinamento) |
| `Vidro` (cards de vidro no peito) | orçamento com total contando, lista de tracks com aviso | números, listas curtas, "problema" |
| `Pilula` | número + título do passo ("1 Configuração") | listas faladas (passo 1, 2, 3) |
| chips de vidro | ✓ Áudio / MIDI / Plugins; Mix / Master com medidores | detalhes do passo |
| `CTA` | botão "Saiba mais" + cursor que clica + ondinha | chamada do anúncio |

## Card (`Grafico`, fundo papel ou `FundoCor`)
| Peça | O que é | Quando |
|---|---|---|
| layout "GOOD enough" (`Cena3`) | frase pequena à esquerda, palavra gigante, complemento vermelho à direita + estrelas + celular no canto | a frase-tese do gancho |
| trilha de losangos (`Cena4`) | título "O TREINAMENTO / do zero a *produtor gospel*" + 4 losangos ligados | estrutura do curso/método |
| `Reaper` (tela dividida) | janela de DAW gravando, tracks crescendo, chip "Nenhum instrumento ao vivo" | mostrar o software |
| zoom para fora da tela (`Cena7`) | a fala encolhe para um card sobre o fundo vermelho, texto agrupado em cima | "direto da tela", virada de assunto |
| ao vivo (`Cena9`) | setlist "Culto de domingo" com AO VIVO e barra de progresso | uso real do produto |
| separador (`Cena10`) | música completa que se abre em 5 tracks | antes/depois, "faz a parte difícil" |
| cifra (`Cifra`, tela dividida) | folha com acordes em vermelho e letra (letra original, nunca de música real) | materiais extras |
| regravar (`Cena13`) | piano roll com notas surgindo + chip "regravado ✓" | ensinar a fazer |
| lista riscada (`Cena15`) | 3 cards que entram e são riscados com ✕ | "não precisa de…" |
| semana (`Cena17`) | SEG→DOM com barra vermelha correndo até DOM + chip | prazo/urgência |
| final (`Cena19`) | ACESSO *vitalício*, chip "R$ 0 de mensalidade" com elipse desenhada, botão | oferta/CTA final |

## Regras de plano
- Gancho: abre em fala (abertura desfocada + zoom out) com palavra atrás da cabeça ou card de vidro com número.
- Uma coisa mostrável por frase vira card; opinião/virada fica na fala com soco de zoom.
- Não repetir o mesmo tipo de card em seguida; alternar papel e `FundoCor` (1–2 cenas de fundo cor por vídeo).
- Toda cena de card tem estrelas (cantos opostos) e no máximo um elemento de profundidade (celular no canto).
- Termina com o card final + botão; anúncio diz "Saiba mais".


## Ajustes de layout pedidos depois da v3 (aplicar ao reescrever estas cenas)
| Cena | Como deve ficar |
|---|---|
| frase-tese (`Cena3`) | "pra poder fazer o" / **VS** / "da tua igreja" alinhados à esquerda na mesma margem, bloco ocupando a largura útil; VS gigante na mesma coluna |
| zoom para fora da tela (`Cena7`) | vídeo encolhido grande (≥ 700 px de altura), texto menor que a tela e colado nela |
| ao vivo (`Cena9`) | "como usar esse VS ao vivo" quase da largura do card; "na sua igreja" colado embaixo do card e grande |
| separador (`Cena10`) | mesmo padrão: título da largura do card, rodapé colado no card |
| lista riscada (`Cena15`) | "NÃO PRECISA" e "nem de" com o mesmo peso (mesma largura ou mesmo tamanho visual) |
| card no peito (`CardPeito`) | a legenda não pode passar por trás/na frente: legenda acima do card ou oculta enquanto ele está na tela |
| semana (`Cena17`) | "aplicar tudo nessa semana pra já usar domingo" maior e mais impactante, ocupando a tela |
| final (`Cena19`) | "ACESSO" e "vitalício" do mesmo tamanho visual; "R$ 0 de mensalidade" grande (R$ 0 mega + texto do mesmo peso), elipse em volta |
