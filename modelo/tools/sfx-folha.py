# Folha de espectrogramas (eixo x = tempo até 2 s, y = frequência log) para "ouvir com os olhos".
# uso: python sfx-folha.py <saida.png> <pasta> [max_seg=2.0]
import sys, os, glob, subprocess, numpy as np
from PIL import Image, ImageDraw, ImageFont
out, pasta = sys.argv[1:3]; T = float(sys.argv[3]) if len(sys.argv) > 3 else 2.0
fs = sorted([f for f in glob.glob(os.path.join(pasta, '*')) if f.lower().endswith(('.wav', '.mp3'))], key=lambda s: [int(t) if t.isdigit() else t for t in __import__('re').split(r'(\d+)', os.path.basename(s))])
W, H, cols = 240, 110, 6
rows = (len(fs) + cols - 1) // cols
img = Image.new('RGB', (cols * W, rows * (H + 18)), 'black'); dr = ImageDraw.Draw(img)
try: font = ImageFont.truetype('C:/Windows/Fonts/arial.ttf', 13)
except Exception: font = None
sr = 22050
for n, f in enumerate(fs):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-t', str(T), '-i', f, '-ac', '1', '-ar', str(sr), '-f', 's16le', '-'], capture_output=True).stdout
    x = np.frombuffer(raw, np.int16).astype(np.float32) / 32768
    x = np.pad(x, (0, max(0, int(T * sr) - len(x))))[: int(T * sr)]
    nfft, hop = 1024, int(T * sr / W)
    frames = [np.abs(np.fft.rfft(x[i:i + nfft] * np.hanning(nfft))) for i in range(0, len(x) - nfft, hop)][:W]
    S = 20 * np.log10(np.array(frames).T + 1e-6)  # (freq, tempo)
    freqs = np.fft.rfftfreq(nfft, 1 / sr)
    ys = np.geomspace(60, sr / 2 - 1, H)
    idx = np.searchsorted(freqs, ys)
    M = S[idx][::-1]
    M = np.clip((M + 80) / 80, 0, 1)
    rgb = np.stack([M ** 0.6 * 255, M ** 1.5 * 200, (1 - M) * M * 4 * 255], -1).astype(np.uint8)
    tile = Image.fromarray(rgb).resize((W, H))
    r, c = divmod(n, cols)
    img.paste(tile, (c * W, r * (H + 18) + 18))
    dr.text((c * W + 3, r * (H + 18) + 2), os.path.basename(f)[:34], fill='yellow', font=font)
img.save(out); print(out, len(fs))
