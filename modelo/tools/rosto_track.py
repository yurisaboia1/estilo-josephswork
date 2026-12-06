# Face tracking: centro e altura do rosto por quadro (30 fps) em coordenadas 1080x1920, suavizado.
# uso: python tools/rosto_track.py <rosto.mov> <saida face.json>
# Saída: [[cx, cy, h], ...] um por quadro. Detecção Haar (OpenCV) a cada 3 quadros; buracos preenchidos; média móvel de ~0,5 s.
import sys, json, cv2, numpy as np
src, out = sys.argv[1:3]
cap = cv2.VideoCapture(src)
cas = cv2.CascadeClassifier(cv2.data.haarcascades + 'haarcascade_frontalface_default.xml')
pts, n, S = [], 0, 0.25
while True:
    ok, fr = cap.read()
    if not ok: break
    if n % 3 == 0:
        g = cv2.cvtColor(cv2.resize(fr, None, fx=S, fy=S), cv2.COLOR_BGR2GRAY)
        f = cas.detectMultiScale(g, 1.1, 5, minSize=(40, 40))
        if len(f):
            x, y, w, h = max(f, key=lambda r: r[2] * r[3])
            pts.append((n, (x + w / 2) / S, (y + h / 2) / S, h / S))
    n += 1
fr_idx = np.arange(n)
arr = np.array(pts)
# descarta saltos absurdos (falsos positivos)
med = np.median(arr[:, 1:], axis=0)
okm = (np.abs(arr[:, 1] - med[0]) < 300) & (np.abs(arr[:, 2] - med[1]) < 400)
arr = arr[okm]
res = [np.interp(fr_idx, arr[:, 0], arr[:, k]) for k in (1, 2, 3)]
win = 15
ker = np.ones(win) / win
res = [np.convolve(np.pad(r, (win // 2, win // 2), mode='edge'), ker, mode='valid') for r in res]
json.dump([[round(float(a), 1), round(float(b), 1), round(float(c), 1)] for a, b, c in zip(*res)], open(out, 'w'))
print('quadros', n, 'detecções', len(arr), 'mediana', med.round(1))
