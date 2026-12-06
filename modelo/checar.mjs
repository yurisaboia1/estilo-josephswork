// uso: node checar.mjs  -> confere a margem (x 120–960, y 300–1500) de todos os textos no meio e no fim de cada cena
// lê o objeto S de src/JosephWork.tsx; o componente mede cada texto (prop checar) e avisa no console do Chrome
import {bundle} from '@remotion/bundler';
import {renderStill, selectComposition} from '@remotion/renderer';
import fs from 'fs';
import path from 'path';
const src = fs.readFileSync('src/JosephWork.tsx', 'utf8');
const corpo = src.match(/const S = \{([\s\S]*?)\} as const;/)[1];
const cenas = [...corpo.matchAll(/(s\d+): \[([\d.]+), ([\d.]+)\]/g)].map((m) => [m[1], +m[2], +m[3]]);
const serveUrl = await bundle({entryPoint: path.resolve('src/index.ts')});
const inputProps = {tema: 'B', checar: true};
const comp = await selectComposition({serveUrl, id: 'JosephWork', inputProps});
fs.mkdirSync('tmp/checar', {recursive: true});
let erros = 0;
for (const [s, a, b] of cenas) {
  for (const t of [(a + b) / 2, Math.min(b - 0.2, comp.durationInFrames / 30 - 0.05)]) {
    const f = Math.round(t * 30);
    const avisos = [];
    await renderStill({composition: comp, serveUrl, output: `tmp/checar/${s}_${f}.png`, frame: f, scale: 0.25, inputProps,
      onBrowserLog: (l) => { if (l.text.startsWith('MARGEM')) avisos.push(l.text); }});
    for (const x of new Set(avisos)) { console.log(s, x); erros++; }
  }
}
console.log(erros ? `${erros} textos fora da margem` : 'margem ok em todas as cenas');
