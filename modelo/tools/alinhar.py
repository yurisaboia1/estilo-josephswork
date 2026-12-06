# alinhamento forçado (torchaudio MMS_FA): tempo real de cada palavra da fala
# uso: python tools/alinhar.py <voz 16k mono wav> <ws.json do whisper> <saida.json>
# ws.json: [[s, e, "texto"], ...] (tempo original). Saída: mesmo formato, com s/e do alinhador.
import sys, json, re, unicodedata
import numpy as np, torch, torchaudio
from torchaudio.pipelines import MMS_FA as B

wav_p, ws_p, out_p = sys.argv[1:4]
ws = json.load(open(ws_p, encoding='utf8'))

# como cada palavra é falada (siglas e marcas soletradas para o alinhador)
FALA = {'hdc': 'aga de ce', 'vst': 've esse te', 'vs': 've esse', 'vsts': 've esse tes', 'daw': 'dau', 'leobatera': 'leo batera',
        'ratoj': 'ratoje', 'drones': 'drums', 'contact': 'kontakt'}
def rom(t):
    t = unicodedata.normalize('NFD', t.lower())
    t = ''.join(c for c in t if unicodedata.category(c) != 'Mn')
    return re.sub(r'[^a-z]', '', t)

pal = []  # (indice no ws, sub-palavra romanizada)
for i, (_, _, t) in enumerate(ws):
    r = rom(t)
    if not r: continue
    for sub in FALA.get(r, r).split():
        pal.append((i, sub))

import subprocess
raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', wav_p, '-ac', '1', '-ar', '16000', '-f', 's16le', '-'], capture_output=True, check=True).stdout
data = np.frombuffer(raw, dtype=np.int16).astype(np.float32) / 32768
wave = torch.from_numpy(data)[None]
SR = 16000
model = B.get_model(); tok = B.get_tokenizer(); ali = B.get_aligner()
with torch.inference_mode():
    # em blocos de 30 s com 1 s de sobra para não estourar memória
    em = []; step = 30 * SR; i = 0
    while i < wave.size(1):
        e, _ = model(wave[:, i:i + step]); em.append(e[0]); i += step
    emis = torch.cat(em)[None]
    spans = ali(emis[0], tok([p[1] for p in pal]))
ratio = wave.size(1) / emis.size(1) / SR
res = [[None, None, t] for (_, _, t) in ws]
for (i, _), sp in zip(pal, spans):
    s, e = sp[0].start * ratio, sp[-1].end * ratio
    res[i][0] = s if res[i][0] is None else min(res[i][0], s)
    res[i][1] = e if res[i][1] is None else max(res[i][1], e)
# Leo Batera: guarda onde começa "batera"
for k, (i, sub) in enumerate(pal):
    if sub == 'batera' and k and pal[k - 1][1] == 'leo': res[i].append(round(spans[k][0].start * ratio, 3))
for k, r in enumerate(res):  # palavra sem letras (não deve acontecer): herda o whisper
    if r[0] is None: r[0], r[1] = ws[k][0], ws[k][1]
    r[0], r[1] = round(r[0], 3), round(r[1], 3)
json.dump(res, open(out_p, 'w', encoding='utf8'), ensure_ascii=False)
d = [r[0] - w[0] for r, w in zip(res, ws)]
print('palavras', len(res), 'desvio medio vs whisper %.3f s, max %.3f s' % (float(np.mean(d)), float(np.max(np.abs(d)))))
