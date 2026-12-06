# Corta respiros e repetições, acelera e refaz o tempo das palavras.
# uso: python tools/cortar.py <gravacao.MOV> <fa_src.json> <saida_dir> [velocidade=1.2]
#   fa_src.json: [[inicio, fim, "palavra", regiao], ...] em segundos da gravação original
#   (saída do alinhar.py por região, só com as tomadas que ficam; tire as palavras que não entram).
# Gera: rosto.mov (1080x1920, 30 fps, voz em -14 LUFS), voz.wav, words.json e cortes.json (cortes e duração).
import sys, json, subprocess, os
src, fa, out = sys.argv[1:4]
SP = float(sys.argv[4]) if len(sys.argv) > 4 else 1.2
PRE, POST, GAP = 0.05, 0.07, 0.2
W = json.load(open(fa, encoding='utf8'))
segs = []
for s, e, w, r in W:
    if segs and s - segs[-1][1] <= GAP and r == segs[-1][2]: segs[-1][1] = max(segs[-1][1], e)
    else: segs.append([s, e, r])
segs = [[round(a - PRE, 3), round(b + POST, 3)] for a, b, r in segs]
for i in range(1, len(segs)):
    if segs[i][0] < segs[i - 1][1]:
        m = (segs[i][0] + segs[i - 1][1]) / 2; segs[i - 1][1] = segs[i][0] = round(m, 3)
off, acc = [], 0
for a, b in segs: off.append(acc); acc += (b - a) / SP
words = []
for s, e, w, r in W:
    for k, (a, b) in enumerate(segs):
        if a <= s < b:
            words.append({'w': w, 's': round((s - a) / SP + off[k], 3), 'e': round((min(e, b) - a) / SP + off[k], 3)}); break
os.makedirs(out, exist_ok=True)
json.dump(words, open(f'{out}/words.json', 'w', encoding='utf8'), ensure_ascii=False)
json.dump({'segs': segs, 'cuts': [round(o, 3) for o in off[1:]], 'dur': round(acc, 3)}, open(f'{out}/cortes.json', 'w'), indent=0)
v, a, cc = [], [], ''
for i, (s, e) in enumerate(segs):
    v.append(f"[0:v]trim={s}:{e},setpts=(PTS-STARTPTS)/{SP},scale=1080:1920,fps=30[v{i}]")
    a.append(f"[0:a]atrim={s}:{e},asetpts=PTS-STARTPTS,afade=t=in:d=0.012,afade=t=out:st={e - s - 0.02:.3f}:d=0.02,atempo={SP}[a{i}]")
    cc += f"[v{i}][a{i}]"
fc = ';'.join(v + a) + f";{cc}concat=n={len(segs)}:v=1:a=1[v][ax];[ax]loudnorm=I=-14:TP=-1.5:LRA=11,aresample=48000[ao]"
open(f'{out}/fc.txt', 'w').write(fc)
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', src, '-/filter_complex', f'{out}/fc.txt', '-map', '[v]', '-map', '[ao]', '-c:v', 'libx264', '-crf', '16', '-preset', 'fast', '-c:a', 'pcm_s16le', f'{out}/rosto.mov'], check=True)
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', f'{out}/rosto.mov', '-vn', '-c:a', 'pcm_s16le', f'{out}/voz.wav'], check=True)
print(len(segs), 'trechos,', round(acc, 2), 's,', len(words), 'palavras; cortes em', [round(o, 2) for o in off[1:]])
