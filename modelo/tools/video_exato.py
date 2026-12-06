# Refaz o rosto.mov com cada trecho cortado no quadro exato (sem quadros repetidos/atrasados no início de cada corte).
# O concat do ffmpeg com trim+setpts+fps deixava 3-8 quadros do trecho anterior no começo do seguinte.
# uso: python tools/video_exato.py <gravacao.MOV> <pasta_corte> [velocidade=1.2]
#   lê cortes.json (segs) e voz.wav da pasta; grava rosto.mov (vídeo exato + a mesma voz)
import sys, json, subprocess, os
src, d = sys.argv[1:3]
SP = float(sys.argv[3]) if len(sys.argv) > 3 else 1.2
FPS = 30
c = json.load(open(f'{d}/cortes.json'))
segs = c['segs']
off, acc = [], 0.0
for a, b in segs: off.append(acc); acc += (b - a) / SP
lista = []
for k, (a, b) in enumerate(segs):
    f0 = round(off[k] * FPS); f1 = round((off[k + 1] if k + 1 < len(segs) else acc) * FPS)
    out = f'{d}/seg_{k:03d}.mp4'
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-ss', f'{a:.3f}', '-i', src, '-an', '-vf', f'setpts=(PTS-STARTPTS)/{SP},fps={FPS},scale=1080:1920',
                    '-frames:v', str(f1 - f0), '-c:v', 'libx264', '-crf', '16', '-preset', 'fast', '-pix_fmt', 'yuv420p', out], check=True)
    lista.append(f"file '{os.path.basename(out)}'")
open(f'{d}/segs.txt', 'w').write('\n'.join(lista))
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', f'{d}/segs.txt', '-i', f'{d}/voz.wav', '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-c:a', 'pcm_s16le', f'{d}/rosto.mov'], check=True)
for k in range(len(segs)): os.remove(f'{d}/seg_{k:03d}.mp4')
os.remove(f'{d}/segs.txt')
print('ok', len(segs), 'trechos', round(acc, 3), 's')
