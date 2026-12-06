// uso: node quadros.mjs <pasta> t1 t2 ... (segundos) -> PNGs em escala 0,4 com guias da área útil
import {bundle} from '@remotion/bundler';
import {renderStill, selectComposition} from '@remotion/renderer';
import path from 'path';
import {execFileSync} from 'child_process';
const [dir, ...ts] = process.argv.slice(2);
const serveUrl = await bundle({entryPoint: path.resolve('src/index.ts')});
const comp = await selectComposition({serveUrl, id: 'JosephWork', inputProps: {tema: 'B'}});
for (const t of ts) {
  const f = Math.round(parseFloat(t) * 30);
  const out = `${dir}/q_${t}.png`;
  await renderStill({composition: comp, serveUrl, output: out, frame: f, scale: 0.4, inputProps: {tema: 'B'}});
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', out, '-vf', 'drawbox=x=48:y=120:w=336:h=480:color=lime@0.9:t=2,drawbox=x=215:y=0:w=1:h=768:color=cyan@0.8:t=fill', out.replace('.png', 'g.png')]);
  console.log('ok', t);
}
