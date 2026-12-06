# Armadilhas desta máquina (já resolvidas)

- **Whisper com acento no caminho:** o `whisper-cli.exe` não abre arquivos em `G:\CLAUDE LÚCIO\...` (o "Ú"). Rode de dentro da pasta do whisper com caminhos relativos para o modelo e copie o wav para um caminho só ASCII (ex.: a pasta temporária da sessão):
  ```
  cd "G:/CLAUDE LÚCIO/_compartilhado/whisper" && ./bin/Release/whisper-cli.exe -m models/ggml-large-v3-turbo-q5_0.bin -l pt -f <wav ascii> -osrt -of <saida ascii>
  ```
- **Chrome do Remotion corrompido (spawn EFTYPE):** no Node 26 o extrator do Remotion grava o `chrome-headless-shell.exe` quebrado. Extraia o zip com Python:
  ```
  cd node_modules/.remotion/chrome-headless-shell && python -c "import zipfile;zipfile.ZipFile('chrome-headless-shell-win64.zip').extractall('x')" && rm -rf win64/chrome-headless-shell-win64 && mv x/chrome-headless-shell-win64 win64/
  ```
- **Versões do Remotion:** todas fixas em `4.0.250` (sem `^`), senão o npm mistura 4.0.548 e quebra.
- **ffmpeg com muitos cortes:** use `-/filter_complex arquivo.txt` (o `-filter_complex_script` não existe mais nesta versão).
- **Recorte (matte):**
  ```
  "$LOCALAPPDATA/Programs/Python/Python311/python.exe" tools/matte.py rosto.mov mask.mkv "C:/Users/Yuri Saboia/tools/rvm/rvm_mobilenetv3_fp32.onnx"
  ffmpeg -i rosto.mov -i mask.mkv -filter_complex "[1:v]scale=1080:1920,format=gray[m];[0:v][m]alphamerge,format=yuva420p[v]" -map "[v]" -c:v libvpx-vp9 -b:v 6M -an -auto-alt-ref 0 pessoa.webm
  ```
  No Remotion: `<OffthreadVideo transparent src=pessoa.webm />` com o MESMO transform e filtro da gravação de baixo.
- **Alinhador:** o modelo MMS_FA (1,2 GB) fica em `~/.cache/torch/hub`; alinhe por região (uma região por trecho contínuo de fala), não o arquivo inteiro, quando houver repetições.
- **Python com arquivos baixados:** rode com `-I`; scripts próprios que imprimem acento precisam de `PYTHONIOENCODING=utf-8` (sem `-I`, que ignora a variável).
- **Arquivo para o celular:** o envio para o celular aceita até 30 MB; gere `_celular` (720×1280, crf 26).
- **Instagram:** reels públicos baixam com `yt-dlp` sem login (`yt-dlp -o "%(id)s.%(ext)s" https://www.instagram.com/reel/<id>/`); a lista do perfil precisa do Chrome logado do usuário.

- **Disco C: cheio ("Failed to fetch … disk space is low"):** cada render/`quadros.mjs` deixa em `%LOCALAPPDATA%\Temp` uma pasta `remotion-v4-0-250-*` / `remotion-webpack-bundle-*` de ~260 MB. Com centenas delas o C: enche e o render cai. Apague as com mais de 1 h (com o OK do usuário): `Get-ChildItem "$env:LOCALAPPDATA\Temp" -Directory -Filter remotion* | ? LastWriteTime -lt (Get-Date).AddHours(-1) | Remove-Item -Recurse -Force`.

- **Dígitos na fala ("top 1"):** o MMS_FA ignora palavras sem letras e elas herdam o tempo do whisper, às vezes antes da palavra anterior; o `cortar.py` antigo encurtava o trecho e cortava o áudio ("comeu" o "1" no IMG_4807 v1). Dê o tempo à mão em `fa_src.json` (ou escreva por extenso só para alinhar).
- **Arquivo com acento no nome (NFD):** `ffmpeg -i "…Não…"` pode falhar com "No such file"; copie com glob (`cp Estranho*.mpeg tmp/musica.mp3`).
