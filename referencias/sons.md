# Sons (banco F:\SFX do usuário, fluxo do Joseph)

Banco: `F:\SFX` (1.572 sons: POPS, FAST SWOOSHES, HI-TECH, TAKE IN (ABSORB), NOTIFICATIONS, SWIPE UP, RISERS, WHOOSH HITS, GLITCH, "05 - Efeitos Sonoros", "sonoros"…). Os nomes são genéricos ("Pop 14"): escolha medindo e olhando o espectrograma:
- `modelo/tools/sfx-analise.py <saida.json> <pastas...>` → duração, pico, ataque, fim audível, brilho;
- `modelo/tools/sfx-folha.py <saida.png> <pasta> [seg]` → folha de espectrogramas (som limpo = um transiente estreito; whoosh bom = "montanha" simétrica e curta).

Selecionados (em `modelo/public/sfx3`, com `picos.json`):

| Nome | Origem | Uso |
|---|---|---|
| pop1–pop5 | POPS 13, 16, 21, 25, 26 | cada palavra/elemento que entra num card (alternando) |
| pop_grave | POPS 10 | peso no título pesado ("VS", "NÃO PRECISA", "ACESSO") |
| whA–whD | FAST SWOOSHES 14, 9, 6, 13 | saída nas transições (pico no corte), alternando |
| whRedondo | FAST SWOOSHES 36 | zoom para fora da tela |
| take1–take3 | TAKE IN (ABSORB) 47, 46, 74 | chegada nas transições: o som "suga" até a cena nova ficar nítida |
| swipe1, swipe2 | SWIPE UP 2, 5 | tela dividida, círculo, card que sobe |
| chirp1–chirp3 | HI-TECH 66, 67, 68 | pílulas, tópicos, destaque serifado |
| sweepTom | HI-TECH 73 | títulos pesados / palavra atrás da cabeça |
| uiDesce | HI-TECH 30 | item riscado |
| uiGlitch | HI-TECH 31 | aviso/erro |
| uiTick | HI-TECH 37 | notas do piano roll, dias da semana |
| notif1–notif4 | NOTIFICATIONS 9, 24, 25, 27 | card chegando, "ao vivo", confirmação (encurtar com `ate` 1,0–1,6 s) |
| riserMetal | 05 - Efeitos Sonoros/Riser Metálico | fim do gancho, pico na palavra-tese |
| typing | 05 - Efeitos Sonoros/Typing | texto sendo escrito (encurtado 1,3 s, baixo) |
| mouse / click | sonoros 20 / 29 | clique do CTA / botão de gravar |
| dinheiro | sonoros 27 | contador de valor |

Regras do código (`add(t, nome, volume, ate?)`): o PICO do som cai em `t`; o som toca inteiro; com `ate` termina com fade de 0,12 s. Volumes: pops 0,15–0,2; transições 0,16 + 0,3; títulos 0,24–0,5 (pop_grave). Voz em −14 LUFS. Música: não colocar sem o usuário pedir.
