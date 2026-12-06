# Mede efeitos sonoros: duração, pico, ataque, cauda, brilho (centróide) e volume.
# uso: python sfx-analise.py <saida.json> <pasta1> [pasta2 ...]
import sys, json, subprocess, os, glob, numpy as np
out = sys.argv[1]; pastas = sys.argv[2:]
res = {}
for p in pastas:
    for f in sorted(glob.glob(os.path.join(p, '*'))):
        if not f.lower().endswith(('.wav', '.mp3', '.aif', '.aiff', '.ogg', '.flac')): continue
        raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-ac', '1', '-ar', '22050', '-f', 's16le', '-'], capture_output=True).stdout
        x = np.frombuffer(raw, np.int16).astype(np.float32) / 32768
        if len(x) < 200: continue
        sr = 22050; hop = 220
        env = np.array([np.sqrt(np.mean(x[i:i + hop] ** 2) + 1e-12) for i in range(0, len(x) - hop, hop)])
        db = 20 * np.log10(env + 1e-9); pk = int(db.argmax()); top = db[pk]
        on = int(np.argmax(db > top - 20)); att = (pk - on) * hop / sr
        live = np.where(db > top - 30)[0]; fim = (live[-1] if len(live) else pk) * hop / sr
        spec = np.abs(np.fft.rfft(x[: min(len(x), sr * 2)] * np.hanning(min(len(x), sr * 2))))
        fr = np.fft.rfftfreq(min(len(x), sr * 2), 1 / sr); cen = float((spec * fr).sum() / (spec.sum() + 1e-9))
        res[f] = {'dur': round(len(x) / sr, 3), 'inicio': round(on * hop / sr, 3), 'pico': round(pk * hop / sr, 3), 'ataque': round(att, 3),
                  'fim_audivel': round(fim, 3), 'centroide_hz': round(cen), 'pico_db': round(float(20 * np.log10(np.abs(x).max() + 1e-9)), 1)}
json.dump(res, open(out, 'w', encoding='utf8'), ensure_ascii=False, indent=0)
print(len(res), 'sons medidos')
