import React, {useEffect, useState} from 'react';
import {AbsoluteFill, Audio, Freeze, OffthreadVideo, Sequence, interpolate, staticFile, useCurrentFrame, Easing, delayRender, continueRender} from 'remotion';
import '@fontsource/instrument-serif/400-italic.css';
import W from './words.json';
import PK from './sfx3.json';

// ================= estilo (modelo josephswork, cor do cliente) =================
const RED = '#E3202F';
const DEEP = '#9E0E1B';
const INK = '#17181C';
const GRAY = '#8D8F96';
const VIVO = '#FF2E40';      // destaque vermelho vivo sobre o vídeo
const PAPER = '#F4F1EC';
type Tema = {nome: string; head: string; headW: number; fake: boolean; body: string; bodyW: number; serif: string; serifScale: number; track: number};
export const TEMAS: Record<string, Tema> = {
  A: {nome: 'Helvetica + Instrument Serif', head: 'Helv', headW: 700, fake: true, body: 'Helv', bodyW: 700, serif: '"Instrument Serif"', serifScale: 1, track: -0.035},
  B: {nome: 'Aktiv Grotesk Black + Instrument Serif', head: 'Aktiv', headW: 900, fake: false, body: 'Aktiv', bodyW: 700, serif: '"Instrument Serif"', serifScale: 1, track: -0.045},
  C: {nome: 'Neue Plak Condensed + Aktiv + EB Garamond', head: 'PlakC', headW: 900, fake: false, body: 'Aktiv', bodyW: 700, serif: 'EBG', serifScale: 0.86, track: -0.005},
  D: {nome: 'Aktiv Grotesk XBold + Apple Garamond', head: 'Aktiv', headW: 800, fake: false, body: 'Aktiv', bodyW: 500, serif: 'AGar', serifScale: 0.92, track: -0.04},
};
let TM: Tema = TEMAS.B;
let HELV = 'Aktiv, Helv, Helvetica, Arial, sans-serif';
let SERIF = '"Instrument Serif", serif';
const FPS = 30;
export const DUR27 = 1678;
// escala tipográfica proporcional: linha de apoio ~45% do título, destaque serifado ~80%
const TIPO = {apoio: 60, titulo: 136, serifa: 104, rodape: 56, mega: 220};
const CX = 540; // composição centrada no meio do vídeo; área útil x 120–960 (largura 840), y 300–1500

const words = W as {w: string; s: number; e: number}[];
const ws = (i: number) => words[i].s;
const we = (i: number) => words[i].e;
const txt = (a: number, b: number) => words.slice(a, b + 1).map((w) => w.w).join(' ');

// curvas do editor de curvas
const E = {
  pico: Easing.bezier(0.85, 0, 0.15, 1),
  freio: Easing.bezier(0.25, 0.05, 0, 1),
  geo: Easing.bezier(0.42, 0, 0.12, 1),
  arranque: Easing.bezier(0.75, 0, 0.92, 0.55),
  passa: Easing.bezier(0.3, 0, 0.2, 1.35),
};
const cl = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const k = (t: number, t0: number, d: number, e = E.geo) => interpolate(t, [t0, t0 + d], [0, 1], {...cl, easing: e});

// cortes da fala (jump cuts) e cenas
const CUTS = [7.475, 14.167, 15.937, 17.656, 21.127, 23.863, 28.017, 31.502, 33.971, 38.273, 42.877, 43.911, 45.028, 48.381, 50.799, 51.967];
const S = {
  s1: [0, 2.84], s2: [2.84, 5.4], s3: [5.4, 7.475], s4: [7.475, 9.58], s5: [9.58, 11.95], s6: [11.95, 15.937],
  s7: [15.937, 17.656], s8: [17.656, 20.0], s9: [20.0, 23.863], s10: [23.863, 28.017], s11: [28.017, 31.502],
  s12: [31.502, 33.971], s13: [33.971, 37.1], s14: [37.1, 40.95], s15: [40.95, 45.028], s16: [45.028, 47.7],
  s17: [47.7, 50.799], s18: [50.799, 52.65], s19: [52.65, 99],
} as const;
type K = keyof typeof S;
const on = (t: number, s: K) => t >= S[s][0] && t < S[s][1];

// ================= fontes =================
const useFonts = () => {
  const [h] = useState(() => delayRender('fontes'));
  useEffect(() => {
    const ff = (fam: string, file: string, weight: string, style = 'normal') => new FontFace(fam, `url(${staticFile('fonts/' + file)})`, {weight, style});
    const f = [
      ff('Helv', 'Helvetica.ttf', '400'), ff('Helv', 'Helvetica-Bold.ttf', '700'),
      ff('Aktiv', 'AktivGrotesk-Medium.otf', '500'), ff('Aktiv', 'AktivGrotesk-Bold.otf', '700'), ff('Aktiv', 'AktivGrotesk-XBold.otf', '800'), ff('Aktiv', 'AktivGrotesk-Black.otf', '900'),
      ff('PlakC', 'Neue Plak Condensed Bold.ttf', '700'), ff('PlakC', 'Neue Plak Condensed Black.ttf', '900'),
      ff('EBG', 'EBGaramond-Italic.ttf', '400', 'italic'), ff('AGar', 'AppleGaramond-Italic.ttf', '400', 'italic'),
    ];
    Promise.all(f.map((x) => x.load())).then((l) => {
      l.forEach((x) => (document.fonts as any).add(x));
      return document.fonts.ready;
    }).then(() => continueRender(h));
  }, [h]);
};
const heavy = (size: number, color: string): React.CSSProperties => ({
  fontFamily: `${TM.head}, ${HELV}`, fontWeight: TM.headW, fontSize: size, color, letterSpacing: size * TM.track, lineHeight: 0.92,
  WebkitTextStroke: TM.fake ? `${size * 0.028}px ${color}` : undefined,
});
// encolhe o título até caber na largura (padrão 800 px, dentro da área útil)
let cv: CanvasRenderingContext2D | null = null;
const largura = (s: string, size: number) => {
  if (!cv) cv = document.createElement('canvas').getContext('2d');
  cv!.font = `${TM.headW} ${size}px ${TM.head}`;
  return cv!.measureText(s).width + size * TM.track * (s.length - 1) + (TM.fake ? size * 0.03 : 0);
};
const fit = (s: string, size: number, max = 800) => Math.min(size, (size * max) / Math.max(1, largura(s, size)));
const heavyFit = (s: string, size: number, color: string, max = 760) => heavy(fit(s, size, max), color);
const bold = (size: number, color = INK): React.CSSProperties => ({fontFamily: HELV, fontWeight: TM.bodyW, fontSize: size, color, letterSpacing: -size * 0.02});
const serif = (size: number, color = RED): React.CSSProperties => ({fontFamily: SERIF, fontStyle: 'italic', fontWeight: 400, fontSize: size * TM.serifScale, color});

// ================= gravação (sem luz artificial; recorte só onde há texto atrás da cabeça) =================
const FACE = '450px 600px';
const GRADE = 'contrast(1.08) saturate(0.9) brightness(0.93)';
const LIMITES = [...CUTS, ...Object.values(S).map((x) => x[0] as number)].sort((a, b) => a - b);
const SOCOS = [5, 9, 15, 19, 36, 38, 66, 68, 71, 116, 122, 139, 145, 167, 172, 186, 188];
const camScale = (t: number, base: number) => {
  const i = CUTS.filter((c) => c <= t + 0.001).length;
  let s = base * (i % 2 ? 1.12 : 1);
  // socos: cada palavra forte aproxima ~5% em 7 quadros (começa rápido, freia); os seguintes alternam
  SOCOS.forEach((w, n) => {
    const fim = LIMITES.find((b) => b > ws(w) + 0.01) ?? 999; // o soco vale até o próximo corte ou troca de cena
    if (t >= ws(w) - 0.04 && t < fim) s *= 1 + (n % 2 ? -0.035 : 0.05) * k(t, ws(w) - 0.04, 7 / FPS, E.freio);
  });
  // abertura do vídeo: começa 25% mais perto e afasta em ~30 quadros
  s *= 1 + 0.25 * (1 - k(t, 0, 1.0, E.freio));
  return Math.min(s, base * 1.4);
};
// lim: limites da cena. Na transição, o vídeo fica parado no 1º quadro da tomada que entra / no último da que sai,
// para a cena nova nunca mostrar a tomada anterior e pular no meio do efeito.
const Cam: React.FC<{t: number; base: number; cut?: boolean; bump?: number; lim?: readonly [number, number]}> = ({t, base, cut, bump = 0, lim}) => {
  const f0 = Math.round(t * FPS);
  let f = f0;
  if (lim) f = Math.max(Math.ceil(lim[0] * FPS - 1e-6), Math.min(Math.ceil(lim[1] * FPS - 1e-6) - 1, f0));
  const v = (
    <AbsoluteFill style={{transform: `scale(${camScale(f / FPS, base) * (1 + bump)})`, transformOrigin: FACE, filter: GRADE}}>
      {cut ? <OffthreadVideo src={staticFile('video/pessoa.webm')} transparent muted /> : <OffthreadVideo src={staticFile('video/rosto.mov')} muted />}
    </AbsoluteFill>
  );
  return f === f0 ? v : <Freeze frame={f}>{v}</Freeze>;
};
const Degrade: React.FC = () => (
  <>
    <AbsoluteFill style={{background: 'linear-gradient(180deg, rgba(0,0,0,0.30) 0%, rgba(0,0,0,0) 18%, rgba(0,0,0,0) 46%, rgba(0,0,0,0.72) 76%, rgba(0,0,0,0.93) 100%)'}} />
    <AbsoluteFill style={{boxShadow: 'inset 0 0 200px rgba(0,0,0,0.45)'}} />
  </>
);
const Talk: React.FC<{t: number; s: K; base?: number; behind?: React.ReactNode; blurOut?: boolean; bump?: number; circulo?: boolean; children?: React.ReactNode}> = ({t, s, base = 1.0, behind, blurOut, bump, circulo, children}) => {
  const [t0, t1] = S[s];
  // saída: desfoca em ~4 quadros; abertura do vídeo: entra desfocado e ganha foco em ~12 quadros
  const b = (blurOut ? 0 : 0) + (t0 === 0 ? 16 * (1 - k(t, 0, 0.4, E.freio)) : 0);
  const circ = circulo ? k(t, t1 - 0.12, 0.12, E.arranque) : 0;
  return (
    <AbsoluteFill style={{backgroundColor: '#000', filter: b ? `blur(${b}px)` : undefined}}>
      <Cam t={t} base={base} bump={bump} lim={S[s]} />
      {behind}
      {behind && <Cam t={t} base={base} bump={bump} cut lim={S[s]} />}
      <Degrade />
      {children}
      {circ > 0 && <div style={{position: 'absolute', left: 540 - 1200 * circ, top: 900 - 1200 * circ, width: 2400 * circ, height: 2400 * circ, borderRadius: '50%', background: PAPER}} />}
    </AbsoluteFill>
  );
};

// ================= legenda: entra de baixo com desfoque (pop-up blur) =================
type Frase = {a: number; b: number; y: number; ser?: number[]; big?: number[]; red?: number[]; size?: number; claro?: boolean}; // claro: texto escuro sobre a parede clara (acima da cabeça)
const Legenda: React.FC<{t: number; frases: Frase[]; fim: number}> = ({t, frases, fim}) => {
  const i = frases.findIndex((f, j) => t >= ws(f.a) - 0.05 && t < (j + 1 < frases.length ? ws(frases[j + 1].a) - 0.05 : fim));
  if (i < 0) return null;
  const f = frases[i];
  const size = f.size ?? 60;
  return (
    <div style={{position: 'absolute', left: 120, width: 840, top: f.y - size, textAlign: 'center', lineHeight: 1.15}}>
      {words.slice(f.a, f.b + 1).map((w, n) => {
        const j = f.a + n;
        const p = k(t, w.s - 0.06, 0.22, E.freio);
        const sr = f.ser?.includes(j);
        const sz = (f.big?.includes(j) ? 1.22 : 1) * (sr ? size * 1.2 : size);
        return (
          <span key={j} style={{display: 'inline-block', margin: '0 9px', opacity: p, filter: `blur(${(1 - p) * 12}px)`, transform: `translateY(${(1 - p) * 18}px)`, fontFamily: sr ? SERIF : HELV, fontStyle: sr ? 'italic' : 'normal', fontWeight: sr ? 400 : TM.bodyW, fontSize: sr ? sz * TM.serifScale : sz, color: f.claro ? (f.red?.includes(j) ? RED : INK) : f.red?.includes(j) ? VIVO : '#fff', letterSpacing: sr ? 0 : -1, textShadow: f.claro ? '0 2px 12px rgba(255,255,255,0.35)' : f.red?.includes(j) ? '0 0 22px rgba(255,46,64,0.45), 0 3px 14px rgba(0,0,0,0.6)' : '0 3px 14px rgba(0,0,0,0.55)'}}>
            {w.w}
          </span>
        );
      })}
    </div>
  );
};

// ================= gráficos =================
// fundo do Joseph: degradê suave + textura leve + sombra projetada
const Papel: React.FC = () => (
  <AbsoluteFill style={{backgroundColor: PAPER}}>
    <AbsoluteFill style={{backgroundImage: 'linear-gradient(rgba(23,24,28,0.045) 2px, transparent 2px), linear-gradient(90deg, rgba(23,24,28,0.045) 2px, transparent 2px)', backgroundSize: '68px 68px', backgroundPosition: '22px 10px'}} />
    <AbsoluteFill style={{background: 'radial-gradient(ellipse 62% 48% at 50% 46%, rgba(255,255,255,0.9) 0%, rgba(255,255,255,0) 72%)'}} />
    <AbsoluteFill style={{background: 'linear-gradient(118deg, rgba(60,40,30,0) 40%, rgba(60,40,30,0.07) 55%, rgba(60,40,30,0) 70%), radial-gradient(ellipse 120% 90% at 50% 50%, rgba(0,0,0,0) 58%, rgba(60,40,30,0.12) 100%)'}} />
    <svg width="1080" height="1920" style={{position: 'absolute', opacity: 0.07, mixBlendMode: 'multiply'}}>
      <filter id="grao"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="3" /><feColorMatrix type="saturate" values="0" /></filter>
      <rect width="1080" height="1920" filter="url(#grao)" />
    </svg>
  </AbsoluteFill>
);

const Estrela: React.FC<{x: number; y: number; size: number; t: number; t0: number; blur: number; seed: number}> = ({x, y, size, t, t0, blur, seed}) => {
  const p = k(t, t0, 0.45, E.freio);
  const fx = Math.sin(t * 1.2 + seed) * 12, fy = Math.cos(t * 1.0 + seed) * 16, r = Math.sin(t * 0.8 + seed) * 10;
  return (
    <svg style={{position: 'absolute', left: x - size / 2 + fx, top: y - size / 2 + fy, opacity: p, transform: `scale(${0.6 + 0.4 * p}) rotate(${r + (1 - p) * -30}deg)`, filter: `blur(${blur}px)`}} width={size} height={size} viewBox="-50 -50 100 100">
      <defs><linearGradient id={`e${seed}`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#FF8A8F" /><stop offset="1" stopColor={RED} /></linearGradient></defs>
      <path d="M0,-50 C5,-12 12,-5 50,0 C12,5 5,12 0,50 C-5,12 -12,5 -50,0 C-12,-5 -5,-12 0,-50Z" fill={`url(#e${seed})`} />
    </svg>
  );
};
const Estrelas: React.FC<{t: number; t0: number; lado?: 'e' | 'd'; seed: number}> = ({t, t0, lado = 'e', seed}) => (
  <>
    <Estrela x={lado === 'e' ? 120 : 950} y={250} size={280} t={t} t0={t0} blur={6} seed={seed} />
    <Estrela x={lado === 'e' ? 970 : 100} y={1610} size={80} t={t} t0={t0 + 0.12} blur={2} seed={seed + 1} />
  </>
);

// celular no canto com o vídeo, para profundidade
const CelularCanto: React.FC<{t: number; t0: number}> = ({t, t0}) => {
  const p = k(t, t0 + 0.05, 0.55, E.freio);
  const drift = Math.sin(t * 0.9) * 6;
  return (
    <div style={{position: 'absolute', left: 790, top: 1390 + (1 - p) * 260 + drift, width: 380, height: 760, borderRadius: 56, background: '#0A0A0C', padding: 14, transform: `rotate(${-9 + (1 - p) * -6 + drift * 0.2}deg)`, boxShadow: '0 40px 80px rgba(0,0,0,0.35)', filter: 'blur(2px)', opacity: p}}>
      <div style={{position: 'relative', width: '100%', height: '100%', borderRadius: 44, overflow: 'hidden'}}>
        <div style={{position: 'absolute', left: -270, top: -250, width: 1080, height: 1920, transform: 'scale(0.62)', transformOrigin: '450px 600px', filter: GRADE}}>
          <OffthreadVideo src={staticFile('video/rosto.mov')} muted />
        </div>
      </div>
    </div>
  );
};

const Grafico: React.FC<{t: number; s: K; out?: boolean; fundo?: React.ReactNode; children: React.ReactNode}> = ({t, s, out = true, fundo, children}) => {
  const [t0, t1] = S[s];
  const i = out ? 1 : 1, o = 0;
  const drift = 0.01 * Math.min(1, (t - t0) / Math.max(1, t1 - t0));
  return (
    <AbsoluteFill>
      {fundo ?? <Papel />}
      <AbsoluteFill style={{transform: `scale(${1.04 - 0.04 * i + drift})`, filter: `blur(${(1 - i) * 18 + o * 16}px)`, opacity: 1 - o}}>{children}</AbsoluteFill>
    </AbsoluteFill>
  );
};
// fundo alternativo do Joseph: cor da marca com faixas de luz diagonais
const FundoCor: React.FC<{t: number}> = ({t}) => (
  <AbsoluteFill style={{background: 'radial-gradient(ellipse 90% 70% at 40% 35%, #E8293A 0%, #B10F1E 55%, #6E0812 100%)'}}>
    <AbsoluteFill style={{background: `repeating-linear-gradient(118deg, rgba(255,255,255,0) 0px, rgba(255,255,255,0) 90px, rgba(255,255,255,0.10) 140px, rgba(255,255,255,0) 210px)`, filter: 'blur(18px)', transform: `translateX(${t * 6}px)`}} />
    <AbsoluteFill style={{boxShadow: 'inset 0 0 260px rgba(40,0,6,0.55)'}} />
  </AbsoluteFill>
);

// elemento que entra no lugar: posição de baixo + desfoque + opacidade (começa rápido, termina devagar)
const Rev: React.FC<{t: number; at: number; d?: number; y?: number; sc?: number; style?: React.CSSProperties; children: React.ReactNode}> = ({t, at, d = 0.24, y = 16, sc = 0, style, children}) => {
  const p = k(t, at, d, E.freio);
  return <div style={{...style, opacity: p, filter: `blur(${(1 - p) * 15}px)`, transform: `translateY(${(1 - p) * y}px) scale(${1 - sc * (1 - p)})`}}>{children}</div>;
};
const Pal: React.FC<{t: number; i: number; style?: React.CSSProperties; lower?: boolean; children?: React.ReactNode}> = ({t, i, style, lower = true, children}) => (
  <Rev t={t} at={ws(i) - 0.06} style={{display: 'inline-block', margin: '0 8px', ...style}}>{children ?? (lower ? words[i].w.toLowerCase() : words[i].w)}</Rev>
);

// ================= ícones e peças =================
const ico = {stroke: '#fff', strokeWidth: 5, fill: 'none', strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const};
const Icone: React.FC<{k: string; c?: string}> = ({k: n, c}) => {
  const st = c ? {...ico, stroke: c} : ico;
  switch (n) {
    case 'voz': return <g {...st}><rect x="-12" y="-30" width="24" height="38" rx="12" /><path d="M-22,-2 A22,22 0 0 0 22,-2" /><path d="M0,20 V30 M-12,30 H12" /></g>;
    case 'guitarra': return <g {...st}><circle cx="-8" cy="14" r="14" /><circle cx="6" cy="0" r="10" /><path d="M10,-6 L30,-28" /><path d="M26,-32 l8,8" /></g>;
    case 'teclado': return <g {...st}><rect x="-30" y="-20" width="60" height="40" rx="5" /><path d="M-15,-20 V20 M0,-20 V20 M15,-20 V20" /><path d="M-8,-20 V4 M8,-20 V4" strokeWidth={8} /></g>;
    case 'bateria': return <g {...st}><ellipse cx="0" cy="-10" rx="26" ry="9" /><path d="M-26,-10 V14 A26,9 0 0 0 26,14 V-10" /><path d="M-30,-34 L-8,-16 M30,-34 L8,-16" /></g>;
    case 'baixo': return <g {...st}><circle cx="-10" cy="16" r="12" /><circle cx="2" cy="4" r="8" /><path d="M6,0 L32,-32" /><path d="M28,-36 l8,8" /><path d="M-16,12 l10,8" /></g>;
    case 'musica': return <g {...st}><path d="M-10,18 V-26 L24,-32 V12" /><circle cx="-18" cy="18" r="9" /><circle cx="16" cy="12" r="9" /></g>;
    case 'monitor': return <g {...st}><rect x="-22" y="-32" width="44" height="64" rx="6" /><circle cx="0" cy="10" r="12" /><circle cx="0" cy="-16" r="6" /></g>;
    case 'placa': return <g {...st}><rect x="-32" y="-16" width="64" height="32" rx="6" /><circle cx="-14" cy="0" r="7" /><circle cx="8" cy="0" r="7" /><path d="M22,-6 V6" /></g>;
    case 'mix': return <g {...st}><path d="M-20,-28 V28 M0,-28 V28 M20,-28 V28" /><rect x="-27" y="4" width="14" height="10" rx="3" fill={c ?? '#fff'} /><rect x="-7" y="-14" width="14" height="10" rx="3" fill={c ?? '#fff'} /><rect x="13" y="10" width="14" height="10" rx="3" fill={c ?? '#fff'} /></g>;
    case 'master': return <g {...st}><circle r="26" /><path d="M0,0 L14,-16" /><path d="M-30,24 h60" /></g>;
    case 'down': return <g {...st}><path d="M0,-28 V18 M-16,4 L0,20 L16,4" /><path d="M-26,28 H26" /></g>;
    default: return <g {...st}><circle r="20" /></g>;
  }
};
const Disco: React.FC<{k: string; d: number; off?: boolean}> = ({k: n, d, off}) => (
  <div style={{width: d, height: d, borderRadius: d, background: off ? '#C9CBD1' : 'radial-gradient(circle at 35% 28%, #FF7A82 0%, #E3202F 52%, #A50F1D 100%)', boxShadow: off ? 'none' : '0 14px 32px rgba(227,32,47,0.30), inset 0 2px 0 rgba(255,255,255,0.4)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0}}>
    <svg width={d * 0.6} height={d * 0.6} viewBox="-40 -40 80 80"><Icone k={n} /></svg>
  </div>
);
const Card: React.FC<{style?: React.CSSProperties; children: React.ReactNode}> = ({style, children}) => (
  <div style={{background: '#fff', borderRadius: 32, boxShadow: '0 26px 60px rgba(23,24,28,0.13), 0 2px 0 rgba(255,255,255,0.8) inset', ...style}}>{children}</div>
);
const Vidro: React.FC<{style?: React.CSSProperties; children: React.ReactNode}> = ({style, children}) => (
  <div style={{position: 'relative', background: 'linear-gradient(160deg, rgba(255,255,255,0.20) 0%, rgba(255,255,255,0.06) 38%, rgba(20,20,24,0.42) 100%)', border: '1.5px solid rgba(255,255,255,0.30)', borderRadius: 34, backdropFilter: 'blur(26px) saturate(1.7)', boxShadow: '0 30px 60px rgba(0,0,0,0.40), inset 0 1.5px 0 rgba(255,255,255,0.55), inset 0 -1px 0 rgba(255,255,255,0.10), inset 0 0 30px rgba(255,255,255,0.05)', fontFamily: HELV, color: '#fff', overflow: 'hidden', isolation: 'isolate', ...style}}>
    <div style={{position: 'absolute', left: 0, top: 0, right: 0, height: '55%', zIndex: -1, background: 'linear-gradient(180deg, rgba(255,255,255,0.16), rgba(255,255,255,0))', pointerEvents: 'none'}} />
    {children}
  </div>
);
const Barras: React.FC<{n: number; seed: number; color: string; h: number; t: number; w?: number; vivo?: boolean}> = ({n, seed, color, h, t, w = 6, vivo = true}) => (
  <div style={{display: 'flex', alignItems: 'center', gap: 4, height: h}}>
    {Array.from({length: n}).map((_, i) => {
      const v = 0.22 + 0.78 * Math.abs(Math.sin(i * 1.7 + seed) * Math.cos(i * 0.6 + seed * 2));
      const live = vivo ? 0.82 + 0.18 * Math.sin(t * 9 + i) : 1;
      return <div key={i} style={{width: w, height: Math.max(4, h * v * live), borderRadius: w, background: color}} />;
    })}
  </div>
);
const Pilula: React.FC<{t: number; at: number; n: string; label: string; top: number}> = ({t, at, n, label, top}) => {
  const p = k(t, at, 0.32, E.passa);
  return (
    <div style={{position: 'absolute', left: CX, top, transform: `translateX(-50%) scale(${0.7 + 0.3 * Math.min(1.1, p)})`, opacity: Math.min(1, p * 1.4), filter: `blur(${Math.max(0, 1 - p) * 12}px)`}}>
      <Vidro style={{display: 'flex', alignItems: 'center', gap: 18, padding: '14px 30px 14px 14px', borderRadius: 60, border: '1.5px solid rgba(255,120,128,0.45)', boxShadow: '0 0 36px rgba(227,32,47,0.30), 0 20px 40px rgba(0,0,0,0.4)'}}>
        <div style={{width: 58, height: 58, borderRadius: 58, background: RED, display: 'flex', alignItems: 'center', justifyContent: 'center', ...bold(32, '#fff')}}>{n}</div>
        <div style={{...bold(40, '#fff'), whiteSpace: 'nowrap'}}>{label}</div>
      </Vidro>
    </div>
  );
};
const Atras: React.FC<{t: number; linhas: [string, number, string, 'heavy' | 'serif', number][]; top: number; sai?: number}> = ({t, linhas, top, sai}) => {
  const o = sai ? k(t, sai, 0.25, APPLE) : 0;
  return (
    <div style={{position: 'absolute', left: 120, width: 840, top, textAlign: 'center', opacity: 1 - o, filter: o ? `blur(${o * 22}px)` : undefined}}>
      {linhas.map(([s, at, color, tipo, size], i) => {
        const p = k(t, at - 0.06, 0.28, E.freio);
        const st = tipo === 'serif' ? {...serif(size, color), lineHeight: 0.9} : heavyFit(s, size, color, 820);
        return <div key={i} style={{...st, opacity: p, filter: `blur(${(1 - p) * 16}px)`, transform: `scale(${1.18 - 0.18 * p})`}}>{s}</div>;
      })}
    </div>
  );
};

// card de interface que desliza por trás da cabeça, no alto do quadro (técnica do Joseph)
const CardAtras: React.FC<{t: number; at: number}> = ({t, at}) => {
  const p = k(t, at, 0.4, E.freio);
  const mods = ['Instalação e configuração', 'Gravação no Reaper', 'Mix & Master', 'VS ao vivo'];
  return (
    <div style={{position: 'absolute', left: 540 - 330, width: 660, top: 300 - (1 - p) * 120, opacity: p, filter: `blur(${(1 - p) * 14}px)`}}>
      <Card style={{padding: '22px 26px'}}>
        <div style={{...bold(30, RED), letterSpacing: 2}}>TREINAMENTO VS</div>
        {mods.map((m, i) => (
          <div key={m} style={{display: 'flex', alignItems: 'center', gap: 14, marginTop: 12, opacity: k(t, at + 0.15 + i * 0.08, 0.25)}}>
            <div style={{width: 40, height: 40, borderRadius: 40, background: RED, ...bold(22, '#fff'), display: 'flex', alignItems: 'center', justifyContent: 'center'}}>{i + 1}</div>
            <div style={bold(30)}>{m}</div>
          </div>
        ))}
      </Card>
    </div>
  );
};
// elipse desenhada à mão em volta de um destaque
// elipse desenhada em volta da palavra, junto com ela: mede a palavra (serifada) e desenha o traço em movimento circular
// (o tracejado com vectorEffect não animava: a elipse aparecia inteira antes da palavra)
const largS = (s: string, size: number) => {
  if (!cv) cv = document.createElement('canvas').getContext('2d');
  cv!.font = `italic 400 ${size * TM.serifScale}px ${SERIF}`;
  return cv!.measureText(s).width;
};
const ElipseFit: React.FC<{t: number; at: number; palavra: string; size: number}> = ({t, at, palavra, size}) => {
  const p = k(t, at, 0.55, E.geo);
  if (p <= 0) return null;
  const w = largS(palavra, size) * 1.16, h = size * 0.95;
  const gira = -14 * (1 - p); // a elipse gira um pouco enquanto é desenhada
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} style={{position: 'absolute', left: '50%', top: '54%', marginLeft: -w / 2, marginTop: -h / 2, overflow: 'visible', pointerEvents: 'none', transform: `rotate(${gira}deg)`}}>
      <path d={`M ${w * 0.55} ${h * 0.04} C ${w * 1.04} ${h * 0.02}, ${w * 1.06} ${h * 0.98}, ${w * 0.5} ${h} C ${w * -0.02} ${h * 1.02}, ${w * -0.04} ${h * 0.08}, ${w * 0.6} ${h * 0.1}`}
        fill="none" stroke={RED} strokeWidth={6} strokeLinecap="round" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - p} />
    </svg>
  );
};

// R$ 127 atrás da cabeça: pílula vermelha que entra com impulso, número contando até 127 e um brilho passando
const Preco: React.FC<{t: number; at: number; sai: number}> = ({t, at, sai}) => {
  const p = k(t, at - 0.06, 0.42, E.passa);
  const n = Math.round(interpolate(t, [at, at + 0.6], [0, 127], {...cl, easing: E.pico}));
  const fim = at + 0.6;
  const bate = k(t, fim, 0.22, E.passa) - k(t, fim + 0.22, 0.25, E.geo); // pulso quando chega em 127
  const brilho = interpolate(t, [fim + 0.05, fim + 0.55], [-40, 140], cl);
  const o = k(t, sai, 0.25, APPLE);
  return (
    <div style={{position: 'absolute', left: 0, width: 1080, top: 300, display: 'flex', justifyContent: 'center', opacity: Math.min(1, p * 1.5) * (1 - o), filter: `blur(${Math.max(0, 1 - p) * 16 + o * 22}px)`}}>
      <div style={{position: 'relative', display: 'flex', alignItems: 'baseline', gap: 14, padding: '6px 44px 14px', borderRadius: 44, overflow: 'hidden',
        background: 'linear-gradient(180deg, #FF3B4C, #C9121F)', boxShadow: `0 0 ${40 + 40 * bate}px rgba(255,46,64,${0.45 + 0.35 * bate}), 0 24px 50px rgba(0,0,0,0.35), inset 0 2px 0 rgba(255,255,255,0.4)`,
        transform: `scale(${(0.55 + 0.45 * Math.min(1.12, p)) * (1 + 0.08 * bate)}) rotate(${-3 * (1 - Math.min(1, p))}deg)`}}>
        <span style={bold(92, '#fff')}>R$</span>
        <span style={{...heavy(210, '#fff'), fontVariantNumeric: 'tabular-nums', minWidth: 330, textAlign: 'left'}}>{n}</span>
        <div style={{position: 'absolute', top: 0, bottom: 0, left: `${brilho}%`, width: '28%', background: 'linear-gradient(100deg, rgba(255,255,255,0), rgba(255,255,255,0.55), rgba(255,255,255,0))', transform: 'skewX(-18deg)'}} />
      </div>
    </div>
  );
};
const Elipse: React.FC<{t: number; at: number; w: number; h: number}> = ({t, at, w, h}) => {
  const p = k(t, at, 0.4, E.freio);
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} style={{position: 'absolute', left: -w * 0.08, top: -h * 0.18, overflow: 'visible', pointerEvents: 'none'}}>
      <path d={`M ${w * 0.55} ${h * 0.06} C ${w * 1.05} ${h * 0.02}, ${w * 1.08} ${h * 1.0}, ${w * 0.5} ${h * 1.02} C ${w * -0.02} ${h * 1.04}, ${w * -0.04} ${h * 0.08}, ${w * 0.6} ${h * 0.12}`}
        fill="none" stroke={RED} strokeWidth={6} strokeLinecap="round" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - p} />
    </svg>
  );
};

const CardPeito: React.FC<{t: number; at: number}> = ({t, at}) => {
  const p = k(t, at, 0.4, APPLE);
  const mods: [string, number][] = [['Instalação e configuração', ws(166)], ['Gravação no Reaper', ws(168)], ['Mix & Master', ws(170)], ['VS ao vivo na igreja', ws(172)]];
  return (
    <Vidro style={{position: 'absolute', left: CX - 330, width: 660, top: 1130, padding: '20px 26px', opacity: p, filter: `blur(${(1 - p) * 16}px)`, transform: `translateY(${(1 - p) * 40}px) scale(${0.96 + 0.04 * p})`}}>
      <div style={{...bold(26, '#FF8A94'), letterSpacing: 3}}>TREINAMENTO VS</div>
      {mods.map(([m, a], i) => {
        const q = k(t, a - 0.06, 0.3, E.passa);
        return (
          <div key={m} style={{display: 'flex', alignItems: 'center', gap: 14, marginTop: 10, opacity: Math.min(1, q * 1.4), filter: `blur(${Math.max(0, 1 - q) * 10}px)`, transform: `translateX(${(1 - Math.min(1, q)) * -24}px)`}}>
            <div style={{width: 38, height: 38, borderRadius: 38, background: RED, ...bold(22, '#fff'), display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 0 16px rgba(227,32,47,0.6)'}}>{i + 1}</div>
            <div style={bold(32, '#fff')}>{m}</div>
          </div>
        );
      })}
    </Vidro>
  );
};

// ================= cenas =================
// S2: orçamento do estúdio (vidro sobre o peito)
const CardOrcamento: React.FC<{t: number}> = ({t}) => {
  const p = k(t, ws(13) - 0.1, 0.4, E.freio);
  const itens: [string, string, number][] = [['Placa de áudio', 'R$ 4.800', ws(14)], ['Monitores', 'R$ 6.200', ws(15)], ['Instrumentos', 'R$ 37.000', ws(16)]];
  const total = interpolate(t, [ws(17) - 0.1, we(19)], [0, 48000], {...cl, easing: E.pico});
  return (
    <Vidro style={{position: 'absolute', left: CX - 390, width: 780, top: 1150, padding: '24px 30px', opacity: p, filter: `blur(${(1 - p) * 14}px)`, transform: `translateY(${(1 - p) * 50}px) scale(${0.94 + 0.06 * p})`}}>
      <div style={{...bold(26, '#A1A3AB'), letterSpacing: 2}}>ORÇAMENTO DO ESTÚDIO</div>
      {itens.map(([a, b, at]) => {
        const r = k(t, at - 0.05, 0.22, E.freio);
        return <div key={a} style={{display: 'flex', justifyContent: 'space-between', marginTop: 10, opacity: r, filter: `blur(${(1 - r) * 8}px)`, ...bold(30, '#E6E7EA')}}><span>{a}</span><span style={{color: '#B4B6BD'}}>{b}</span></div>;
      })}
      <div style={{height: 1.5, background: 'rgba(255,255,255,0.15)', margin: '14px 0 8px'}} />
      <div style={{display: 'flex', alignItems: 'baseline', justifyContent: 'space-between'}}>
        <span style={bold(30, '#fff')}>Total</span>
        <span style={heavy(68, '#fff')}>R$ {Math.round(total).toLocaleString('pt-BR')}</span>
      </div>
    </Vidro>
  );
};

// S3: layout "GOOD enough"
const Cena3: React.FC<{t: number}> = ({t}) => (
  <Grafico t={t} s="s3">
    <Estrelas t={t} t0={S.s3[0]} seed={1} />
    <CelularCanto t={t} t0={S.s3[0]} />
    <div style={{position: 'absolute', left: 120, width: 840, top: 640}}>
      <div style={{...bold(TIPO.apoio), textAlign: 'center'}}>{[20, 21, 22, 23].map((i) => <Pal key={i} t={t} i={i} />)}</div>
      <Rev t={t} at={ws(24) - 0.07} d={0.26} sc={0.06} style={{textAlign: 'center'}}><span style={heavy(TIPO.mega, DEEP)}>VS</span></Rev>
      <div style={{textAlign: 'center', marginTop: 4}}>
        {[25, 26].map((i) => <Pal key={i} t={t} i={i} style={{...bold(TIPO.apoio * 1.2, RED), margin: '0 8px'}} />)}<Pal t={t} i={27} style={{...serif(TIPO.serifa, RED), margin: '0 8px'}}>igreja.</Pal>
      </div>
    </div>
  </Grafico>
);

// S4: trilha do treinamento (losangos numerados)
const Cena4: React.FC<{t: number}> = ({t}) => {
  const t0 = S.s4[0];
  const nos: [string, number, number][] = [['Instalação', 600, 720], ['Gravação', 480, 900], ['Mix & Master', 600, 1080], ['Ao vivo', 480, 1260]];
  const hi = k(t, ws(32) - 0.05, 0.25);
  return (
    <Grafico t={t} s="s4">
      <Estrelas t={t} t0={t0} lado="d" seed={3} />
      <div style={{position: 'absolute', left: 120, width: 840, top: 320, textAlign: 'center'}}>
        <Rev t={t} at={ws(28) - 0.06}><div style={{...bold(34, GRAY), letterSpacing: 10}}>O TREINAMENTO</div></Rev>
        <Rev t={t} at={ws(29) - 0.02}><div style={{...bold(TIPO.titulo * 0.62), marginTop: 10, letterSpacing: -2}}>do zero a</div></Rev>
        <Rev t={t} at={ws(30) - 0.02}><div style={{...serif(TIPO.serifa, RED), marginTop: -8}}>produtor gospel</div></Rev>
      </div>
      <svg width="1080" height="1920" style={{position: 'absolute', left: 0, top: 0}}>
        {nos.slice(1).map(([, x, y], i) => {
          const [, px, py] = nos[i];
          const d = k(t, t0 + 0.3 + i * 0.12, 0.25, E.freio);
          return <line key={i} x1={px} y1={py} x2={px + (x - px) * d} y2={py + (y - py) * d} stroke="rgba(227,32,47,0.45)" strokeWidth={4} strokeLinecap="round" />;
        })}
      </svg>
      {nos.map(([l, x, y], i) => {
        const p = k(t, t0 + 0.2 + i * 0.12, 0.32, E.passa);
        const ativo = i === 0 ? hi : 0;
        const dir = x > 540;
        return (
          <React.Fragment key={l}>
            <div style={{position: 'absolute', left: x - 56, top: y - 56, width: 112, height: 112, transform: `rotate(45deg) scale(${(0.5 + 0.5 * Math.min(1.1, p)) * (1 + 0.12 * ativo)})`, borderRadius: 22, background: 'linear-gradient(135deg, #FF6A74, #E3202F 55%, #A50F1D)', boxShadow: `0 16px 34px rgba(227,32,47,${0.3 + 0.3 * ativo}), 0 0 0 6px rgba(255,255,255,0.9), 0 0 0 8px rgba(227,32,47,0.25)`, opacity: Math.min(1, p * 1.5), display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
              <div style={{transform: 'rotate(-45deg)', ...bold(44, '#fff')}}>{i + 1}</div>
            </div>
            <div style={{position: 'absolute', top: y - 26, left: dir ? x + 84 : undefined, right: dir ? undefined : 1080 - x + 84, opacity: k(t, t0 + 0.3 + i * 0.12, 0.3), filter: `blur(${(1 - k(t, t0 + 0.3 + i * 0.12, 0.3)) * 10}px)`, ...bold(38, i === 0 ? interpolateColor(ativo) : '#9EA1A8'), whiteSpace: 'nowrap'}}>{l}</div>
          </React.Fragment>
        );
      })}
    </Grafico>
  );
};
const interpolateColor = (p: number) => (p > 0.5 ? RED : INK);

// S5: pílula 1 + checklist
const Cena5: React.FC<{t: number}> = ({t}) => (
  <Talk t={t} s="s5" base={1.0}>
    <Legenda t={t} fim={S.s5[1]} frases={[{a: 33, b: 36, y: 1090, big: [36]}, {a: 37, b: 39, y: 1090, ser: [37], big: [38], red: [38]}]} />
    <Pilula t={t} at={ws(38) - 0.08} n="1" label="Configuração" top={1180} />
    <div style={{position: 'absolute', left: 120, width: 840, top: 1300, display: 'flex', justifyContent: 'center', gap: 16}}>
      {['Áudio', 'MIDI', 'Plugins'].map((l, i) => {
        const p = k(t, ws(39) - 0.1 + i * 0.1, 0.25, E.passa);
        return <Vidro key={l} style={{padding: '12px 22px', borderRadius: 40, opacity: Math.min(1, p * 1.4), transform: `scale(${0.7 + 0.3 * Math.min(1.1, p)})`, ...bold(30, '#fff')}}><span style={{color: VIVO}}>✓</span> {l}</Vidro>;
      })}
    </div>
  </Talk>
);

// S6: dividida com o Reaper
const Reaper: React.FC<{t: number}> = ({t}) => {
  const t0 = S.s6[0];
  const c = k(t, t0 + 0.1, 0.4, E.freio);
  const rec = t >= ws(44) - 0.05;
  const ph = interpolate(t, [ws(44), S.s6[1]], [0, 1], cl);
  const tracks = [['bateria', 'Bateria', 0.9], ['baixo', 'Baixo', 0.7], ['teclado', 'Teclado', 0.55], ['guitarra', 'Guitarra', 0.35]] as const;
  const sem = k(t, ws(51) - 0.06, 0.3, E.passa);
  return (
    <>
      <div style={{position: 'absolute', left: 140, width: 800, top: 330, borderRadius: 22, overflow: 'hidden', background: '#1C1D22', boxShadow: '0 30px 70px rgba(23,24,28,0.30)', opacity: c, filter: `blur(${(1 - c) * 14}px)`, transform: `scale(${0.94 + 0.06 * c})`, fontFamily: HELV}}>
        <div style={{display: 'flex', alignItems: 'center', gap: 10, padding: '14px 20px', background: '#26272D'}}>
          {['#FF5F57', '#FEBC2E', '#28C840'].map((x) => <div key={x} style={{width: 16, height: 16, borderRadius: 16, background: x}} />)}
          <div style={{...bold(24, '#C9CBD1'), marginLeft: 14}}>REAPER · <span style={{color: rec && Math.floor(t * 3) % 2 === 0 ? '#FF6B72' : '#C9CBD1'}}>VS_Domingo.rpp</span></div>
        </div>
        <div style={{display: 'flex', alignItems: 'center', gap: 16, padding: '14px 20px', borderBottom: '1px solid #2E3036'}}>
          <div style={{width: 40, height: 40, borderRadius: 40, background: rec ? RED : '#3A3C43', boxShadow: rec ? `0 0 ${18 + 8 * Math.sin(t * 8)}px rgba(227,32,47,0.9)` : 'none'}} />
          <div style={{...bold(30, '#fff'), fontVariantNumeric: 'tabular-nums'}}>{`0:${String(Math.floor(ph * 42)).padStart(2, '0')}.${String(Math.floor((ph * 4200) % 100)).padStart(2, '0')}`}</div>
          <div style={{...bold(22, rec ? VIVO : '#7C7F87'), marginLeft: 'auto', letterSpacing: 2}}>{rec ? '● GRAVANDO' : 'PARADO'}</div>
        </div>
        {tracks.map(([n, l, o], i) => (
          <div key={n} style={{display: 'flex', alignItems: 'center', height: 92, borderBottom: '1px solid #2A2C32'}}>
            <div style={{width: 210, display: 'flex', alignItems: 'center', gap: 12, padding: '0 16px', background: '#222329', height: '100%'}}>
              <Disco k={n} d={46} />
              <div style={bold(24, '#E6E7EA')}>{l}</div>
            </div>
            <div style={{position: 'relative', flex: 1, height: '100%'}}>
              <div style={{position: 'absolute', left: 10, top: 14, bottom: 14, width: `${Math.min(96, ph * 130 * (1 - i * 0.12))}%`, borderRadius: 10, background: `rgba(227,32,47,${o})`, overflow: 'hidden', display: 'flex', alignItems: 'center', paddingLeft: 8}}>
                <Barras n={40} seed={i + 2} color="rgba(255,255,255,0.75)" h={44} t={t} w={4} vivo={false} />
              </div>
            </div>
          </div>
        ))}
        <div style={{position: 'absolute', left: 210 + 10 + ph * 520, top: 140, bottom: 0, width: 3, background: '#fff', opacity: rec ? 0.9 : 0}} />
      </div>
      <div style={{position: 'absolute', left: CX, top: 860, transform: `translateX(-50%) scale(${0.7 + 0.3 * Math.min(1.1, sem)})`, opacity: Math.min(1, sem * 1.4)}}>
        <Card style={{display: 'flex', alignItems: 'center', gap: 14, padding: '14px 26px', borderRadius: 50, whiteSpace: 'nowrap'}}>
          <div style={{width: 40, height: 40, borderRadius: 40, background: RED, ...bold(26, '#fff'), display: 'flex', alignItems: 'center', justifyContent: 'center'}}>✕</div>
          <span style={bold(34)}>Nenhum instrumento <span style={serif(44)}>ao vivo</span></span>
        </Card>
      </div>
    </>
  );
};

const Dividida: React.FC<{t: number; s: K; top: React.ReactNode; frases: Frase[]}> = ({t, s, top, frases}) => {
  const sl = k(t, S[s][0], 0.32, E.freio);
  return (
    <AbsoluteFill style={{backgroundColor: '#000'}}>
      <div style={{position: 'absolute', left: 0, top: 1000, width: 1080, height: 920, overflow: 'hidden'}}>
        <div style={{position: 'absolute', left: 20, top: -380, width: 1080, height: 1920}}>
          <Cam t={t} base={1.0} lim={S[s]} />
          <Degrade />
        </div>
      </div>
      <div style={{position: 'absolute', left: 0, top: 0, width: 1080, height: 1000, overflow: 'hidden', transform: `translateY(${(1 - sl) * -1000}px)`, filter: `blur(${(1 - sl) * 16}px)`, boxShadow: '0 16px 50px rgba(0,0,0,0.45)'}}>
        <Papel />
        <Estrela x={960} y={150} size={170} t={t} t0={S[s][0]} blur={5} seed={9} />
        {top}
      </div>
      <Legenda t={t} fim={S[s][1]} frases={frases} />
    </AbsoluteFill>
  );
};

// S7: zoom para fora da tela
const Cena7: React.FC<{t: number}> = ({t}) => {
  const t0 = S.s7[0];
  const z = k(t, t0, 0.5, E.freio);
  const sc = 1 - 0.55 * z; // vídeo encolhe para 45% (afastar para fora da tela)
  const o = k(t, S.s7[1] - 0.15, 0.15, E.arranque);
  return (
    <AbsoluteFill style={{filter: `blur(${o * 20}px)`, transform: `scale(${1 + 0.03 * o})`}}>
      <FundoCor t={t} />
      <div style={{position: 'absolute', left: 0, top: 0, width: 1080, height: 1920, transform: `translateY(${95 * z}px) scale(${sc})`, transformOrigin: '540px 960px', borderRadius: 50 / Math.max(sc, 0.3) * z, overflow: 'hidden', boxShadow: `0 ${50 * z}px ${110 * z}px rgba(30,0,4,${0.45 * z})`}}>
        <Cam t={t} base={1.0} />
      </div>
      <div style={{position: 'absolute', left: 120, width: 840, top: 330, textAlign: 'center'}}>
        <div style={bold(TIPO.apoio, '#fff')}>{[55, 56, 57].map((i) => <Pal key={i} t={t} i={i} />)}<Pal t={t} i={58} style={serif(TIPO.serifa * 0.85, '#fff')}>tela</Pal></div>
        <div style={{...bold(TIPO.apoio, 'rgba(255,255,255,0.85)'), marginTop: 2}}>{[59, 60].map((i) => <Pal key={i} t={t} i={i} />)}<Pal t={t} i={61} style={heavy(TIPO.titulo * 0.62, '#fff')}>MÁQUINA</Pal></div>
      </div>
    </AbsoluteFill>
  );
};

// S8: pílula 2 + mix e master
const Cena8: React.FC<{t: number}> = ({t}) => (
  <Talk t={t} s="s8" base={1.0} circulo>
    <Legenda t={t} fim={S.s8[1] - 0.1} frases={[{a: 62, b: 66, y: 1090}, {a: 67, b: 71, y: 1090, big: [68, 71], red: [68, 71]}]} />
    <Pilula t={t} at={ws(68) - 0.1} n="2" label="Mix & Master" top={1180} />
    <div style={{position: 'absolute', left: 120, width: 840, top: 1300, display: 'flex', justifyContent: 'center', gap: 18}}>
      {([['mix', 'Mix', ws(68)], ['master', 'Master', ws(71)]] as const).map(([n, l, at]) => {
        const p = k(t, at, 0.28, E.passa);
        return (
          <Vidro key={n} style={{display: 'flex', alignItems: 'center', gap: 14, padding: '12px 22px 12px 12px', borderRadius: 40, opacity: Math.min(1, p * 1.4), transform: `scale(${0.7 + 0.3 * Math.min(1.1, p)})`}}>
            <Disco k={n} d={52} />
            <span style={bold(30, '#fff')}>{l}</span>
            <Barras n={8} seed={n.length} color="#FF8A8F" h={34} t={t} w={5} />
          </Vidro>
        );
      })}
    </div>
  </Talk>
);

// S9: ao vivo na igreja
const Cena9: React.FC<{t: number}> = ({t}) => {
  const t0 = S.s9[0];
  const live = k(t, ws(81) - 0.06, 0.3, E.passa);
  const prog = interpolate(t, [t0 + 0.4, S.s9[1]], [0.08, 0.62], cl);
  const musicas = ['Abertura', 'Louvor', 'Adoração'];
  return (
    <Grafico t={t} s="s9">
      <Estrelas t={t} t0={t0} lado="d" seed={7} />
      <div style={{position: 'absolute', left: 120, width: 840, top: 330, textAlign: 'center', ...bold(TIPO.apoio)}}>
        {[77, 78, 79].map((i) => <Pal key={i} t={t} i={i} />)}
      </div>
      <div style={{position: 'absolute', left: 120, width: 840, top: 420, textAlign: 'center'}}>
        <Pal t={t} i={80} style={heavy(TIPO.titulo, RED)}>VS</Pal>
        <Pal t={t} i={81} style={serif(TIPO.serifa * 1.1, DEEP)}>ao vivo</Pal>
      </div>
      <Rev t={t} at={t0 + 0.15} d={0.35} y={40} style={{position: 'absolute', left: CX - 380, width: 760, top: 650}}>
        <Card style={{padding: '26px 30px'}}>
          <div style={{display: 'flex', alignItems: 'center', justifyContent: 'space-between'}}>
            <div style={bold(36)}>Culto de domingo</div>
            <div style={{display: 'flex', alignItems: 'center', gap: 10, padding: '8px 16px', borderRadius: 30, background: `rgba(227,32,47,${0.1 + 0.9 * live})`, transform: `scale(${0.8 + 0.2 * Math.min(1.1, live)})`, ...bold(24, live > 0.5 ? '#fff' : RED)}}>
              <div style={{width: 14, height: 14, borderRadius: 14, background: live > 0.5 ? '#fff' : RED, opacity: 0.5 + 0.5 * Math.abs(Math.sin(t * 4))}} />AO VIVO
            </div>
          </div>
          {musicas.map((m, i) => (
            <div key={m} style={{display: 'flex', alignItems: 'center', gap: 18, marginTop: 18, padding: '14px 16px', borderRadius: 20, background: i === 0 ? 'rgba(227,32,47,0.07)' : '#F6F6F7'}}>
              <div style={{width: 54, height: 54, borderRadius: 54, background: i === 0 ? RED : '#D7D9DE', display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
                <svg width="22" height="22" viewBox="0 0 10 10">{i === 0 ? <path d="M2,1 h2 v8 h-2z M6,1 h2 v8 h-2z" fill="#fff" /> : <path d="M2,1 L9,5 L2,9z" fill="#fff" />}</svg>
              </div>
              <div style={{flex: 1}}>
                <div style={bold(30)}>{`Música ${i + 1} · ${m}`}</div>
                <div style={{marginTop: 8, height: 8, borderRadius: 8, background: '#E4E5E8', overflow: 'hidden'}}><div style={{width: `${i === 0 ? prog * 100 : 0}%`, height: '100%', background: RED}} /></div>
              </div>
              <div style={bold(24, GRAY)}>VS</div>
            </div>
          ))}
        </Card>
      </Rev>
      <div style={{position: 'absolute', left: 120, width: 840, top: 1290, textAlign: 'center', ...bold(TIPO.rodape)}}>
        {[83, 84].map((i) => <Pal key={i} t={t} i={i} />)}
        <Pal t={t} i={85} style={serif(TIPO.rodape * 1.5)}>igreja</Pal>
      </div>
    </Grafico>
  );
};

// S10: o separador
const Cena10: React.FC<{t: number}> = ({t}) => {
  const t0 = S.s10[0];
  const tr = [['voz', 'Voz'], ['bateria', 'Bateria'], ['baixo', 'Baixo'], ['teclado', 'Teclado'], ['guitarra', 'Guitarra']] as const;
  const split = k(t, ws(93) - 0.05, 0.35, E.freio);
  return (
    <Grafico t={t} s="s10">
      <Estrelas t={t} t0={t0} seed={11} />
      <div style={{position: 'absolute', left: 120, width: 840, top: 320, textAlign: 'center'}}>
        <Pal t={t} i={87} style={heavyFit('SEPARADOR', TIPO.titulo, DEEP)}>SEPARADOR</Pal>
        <div style={{...bold(TIPO.apoio), marginTop: 6}}>{[88, 89, 90].map((i) => <Pal key={i} t={t} i={i} />)}<Pal t={t} i={91} style={serif(TIPO.serifa * 0.85)}>difícil</Pal></div>
      </div>
      <Rev t={t} at={t0 + 0.12} d={0.35} y={40} style={{position: 'absolute', left: CX - 380, width: 760, top: 640}}>
        <Card style={{padding: '22px 28px'}}>
          <div style={{display: 'flex', alignItems: 'center', gap: 18}}>
            <Disco k="musica" d={62} />
            <div style={{flex: 1}}>
              <div style={bold(30)}>Música completa</div>
              <Barras n={36} seed={1} color={`rgba(23,24,28,${0.75 - 0.5 * split})`} h={44} t={t} w={7} />
            </div>
          </div>
          {tr.map(([n, l], i) => {
            const r = k(t, ws(93) + i * 0.1, 0.32, E.freio);
            return (
              <div key={n} style={{display: 'flex', alignItems: 'center', gap: 16, marginTop: 12 * r, height: 70 * r, overflow: 'hidden', opacity: r, filter: `blur(${(1 - r) * 10}px)`, transform: `translateY(${(1 - r) * -18}px)`}}>
                <Disco k={n} d={54} />
                <div style={{width: 150, ...bold(28)}}>{l}</div>
                <Barras n={26} seed={i + 3} color={RED} h={40} t={t} w={7} />
              </div>
            );
          })}
        </Card>
      </Rev>
      <div style={{position: 'absolute', left: 120, width: 840, top: 1370, textAlign: 'center', ...bold(TIPO.rodape)}}>
        {[96, 97, 98].map((i) => <Pal key={i} t={t} i={i} />)}
        <Pal t={t} i={99} style={serif(TIPO.rodape * 1.5)}>track</Pal>
      </div>
    </Grafico>
  );
};

// S11: cifras e letras (letra original, só ilustração)
const Cifra: React.FC<{t: number}> = ({t}) => {
  const c = k(t, S.s11[0] + 0.1, 0.4, E.freio);
  const acordes = k(t, ws(107) - 0.08, 0.3, E.freio);
  const letras = k(t, ws(110) - 0.08, 0.3, E.freio);
  const scroll = interpolate(t, [ws(110), S.s11[1]], [0, 70], cl);
  const linhas: [string, string][] = [['G            D', 'Tua graça me alcançou'], ['Em          C', 'e hoje eu vivo em louvor'], ['G       D/F#     Em', 'nada vai me separar'], ['C            D', 'do Teu amor, Senhor']];
  return (
    <div style={{position: 'absolute', left: CX - 390, width: 780, top: 320, height: 560, opacity: c, filter: `blur(${(1 - c) * 14}px)`, transform: `scale(${0.94 + 0.06 * c})`}}>
      <Card style={{height: '100%', padding: '26px 34px', overflow: 'hidden'}}>
        <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'baseline'}}>
          <div style={bold(38)}>Tua Graça</div>
          <div style={{padding: '6px 16px', borderRadius: 20, background: 'rgba(227,32,47,0.1)', ...bold(24, RED)}}>Tom: G</div>
        </div>
        <div style={{marginTop: 14, height: 440, overflow: 'hidden', WebkitMaskImage: 'linear-gradient(180deg, transparent 0px, black 70px, black 380px, transparent 440px)', maskImage: 'linear-gradient(180deg, transparent 0px, black 70px, black 380px, transparent 440px)'}}>
        <div style={{transform: `translateY(${60 - scroll * 1.6}px)`}}>
          {linhas.map(([a, l], i) => (
            <div key={i} style={{marginTop: 14}}>
              <div style={{fontFamily: 'Consolas, monospace', fontWeight: 700, fontSize: 30, color: RED, whiteSpace: 'pre', opacity: k(t, ws(107) - 0.08 + i * 0.07, 0.25), filter: `blur(${(1 - acordes) * 8}px)`}}>{a}</div>
              <div style={{...bold(36), opacity: k(t, ws(110) - 0.08 + i * 0.07, 0.25), filter: `blur(${(1 - letras) * 8}px)`}}>{l}</div>
            </div>
          ))}
        </div>
        </div>
      </Card>
    </div>
  );
};

// S12: vidro com as tracks e um aviso de qualidade
const CardTracks: React.FC<{t: number}> = ({t}) => {
  const p = k(t, S.s12[0] + 0.1, 0.4, E.freio);
  const bad = k(t, ws(122) - 0.05, 0.25, E.passa);
  const rows = [['voz', 'Voz'], ['baixo', 'Baixo'], ['bateria', 'Bateria']] as const;
  return (
    <Vidro style={{position: 'absolute', left: CX - 380, width: 760, top: 1170, padding: '20px 26px', opacity: p, filter: `blur(${(1 - p) * 14}px)`, transform: `translateY(${(1 - p) * 50}px)`}}>
      {rows.map(([n, l], i) => {
        const isB = n === 'baixo';
        return (
          <div key={n} style={{display: 'flex', alignItems: 'center', gap: 16, marginTop: i ? 10 : 0, padding: '8px 10px', borderRadius: 18, background: isB ? `rgba(227,32,47,${0.22 * bad})` : 'transparent', transform: `translateX(${isB && bad > 0 && bad < 1 ? Math.sin(t * 90) * 5 : 0}px)`}}>
            <Disco k={n} d={48} off={isB && bad > 0.5} />
            <div style={{width: 120, ...bold(28, '#fff')}}>{l}</div>
            <Barras n={20} seed={i + 5} color={isB && bad > 0.5 ? 'rgba(255,255,255,0.3)' : VIVO} h={34} t={t} w={5} />
            <div style={{marginLeft: 'auto', ...bold(24, isB && bad > 0.5 ? VIVO : '#9EF0B0'), whiteSpace: 'nowrap'}}>{isB && bad > 0.5 ? '! qualidade baixa' : '✓ ok'}</div>
          </div>
        );
      })}
    </Vidro>
  );
};

// S13: regravar (piano roll)
const Cena13: React.FC<{t: number}> = ({t}) => {
  const t0 = S.s13[0];
  const notas = [[0, 3, 2], [2, 5, 1], [3.2, 2, 2], [4, 7, 1.5], [5.6, 4, 1], [6.8, 6, 2], [8.9, 3, 1.4], [10.4, 5, 2]];
  const ph = interpolate(t, [ws(133) - 0.1, S.s13[1]], [0, 12.5], cl);
  const ok = k(t, ws(136) - 0.05, 0.3, E.passa);
  return (
    <Grafico t={t} s="s13">
      <Estrelas t={t} t0={t0} lado="d" seed={13} />
      <div style={{position: 'absolute', left: 120, width: 840, top: 320, textAlign: 'center'}}>
        <div style={bold(TIPO.apoio)}>{[127, 128, 129, 130, 131].map((i) => <Pal key={i} t={t} i={i} />)}</div>
        <Pal t={t} i={132} style={heavyFit('REGRAVAR', TIPO.titulo, DEEP)}>REGRAVAR</Pal>
      </div>
      <Rev t={t} at={t0 + 0.12} d={0.35} y={40} style={{position: 'absolute', left: CX - 390, width: 780, top: 640}}>
        <div style={{position: 'relative', height: 470, borderRadius: 26, overflow: 'hidden', background: '#1C1D22', boxShadow: '0 30px 70px rgba(23,24,28,0.30)'}}>
          <div style={{position: 'absolute', left: 0, top: 0, bottom: 0, width: 80, background: '#EDEEF0'}}>
            {Array.from({length: 12}).map((_, i) => <div key={i} style={{height: 470 / 12, borderBottom: '1px solid #C9CBD1', background: [1, 3, 6, 8, 10].includes(i) ? '#2A2B31' : 'transparent', width: [1, 3, 6, 8, 10].includes(i) ? 50 : 80}} />)}
          </div>
          {Array.from({length: 12}).map((_, i) => <div key={i} style={{position: 'absolute', left: 80, right: 0, top: (i * 470) / 12, height: 1, background: '#2C2E34'}} />)}
          {Array.from({length: 13}).map((_, i) => <div key={i} style={{position: 'absolute', top: 0, bottom: 0, left: 80 + i * 54, width: 1, background: i % 4 === 0 ? '#3A3C43' : '#2A2C32'}} />)}
          {notas.map(([x, y, w], i) => {
            const vis = k(t, ws(133) - 0.1 + (x / 12.5) * (S.s13[1] - ws(133)), 0.15);
            return <div key={i} style={{position: 'absolute', left: 84 + x * 54, top: (y * 470) / 12 + 4, width: w * 54 * vis, height: 470 / 12 - 8, borderRadius: 6, background: RED, boxShadow: '0 0 14px rgba(227,32,47,0.7)', opacity: vis}} />;
          })}
          <div style={{position: 'absolute', top: 0, bottom: 0, left: 80 + ph * 54, width: 3, background: '#fff', opacity: ph > 0 ? 0.9 : 0}} />
        </div>
        <div style={{position: 'absolute', right: 20, top: -28, transform: `scale(${0.7 + 0.3 * Math.min(1.1, ok)})`, opacity: Math.min(1, ok * 1.4)}}>
          <Card style={{display: 'flex', alignItems: 'center', gap: 12, padding: '10px 20px', borderRadius: 40}}>
            <Disco k="baixo" d={44} /><span style={bold(28)}>Baixo · regravado</span><span style={bold(28, RED)}>✓</span>
          </Card>
        </div>
      </Rev>
      <div style={{position: 'absolute', left: 120, width: 840, top: 1210, textAlign: 'center', ...bold(TIPO.rodape)}}>
        {[133, 134, 135].map((i) => <Pal key={i} t={t} i={i} />)}
        <Pal t={t} i={136} style={serif(TIPO.rodape * 1.5)}>específico</Pal>
      </div>
    </Grafico>
  );
};

// S15: o que não precisa (riscado)
const Cena15: React.FC<{t: number}> = ({t}) => {
  const t0 = S.s15[0];
  const itens: [string, string, number, number][] = [['monitor', 'Equipamento caro', ws(152), we(153)], ['placa', 'Placa de áudio', ws(156), we(158)], ['guitarra', 'Instrumento ao vivo', ws(160), we(163)]];
  return (
    <Grafico t={t} s="s15">
      <Estrelas t={t} t0={t0} seed={15} />
      <div style={{position: 'absolute', left: 120, width: 840, top: 330, textAlign: 'center'}}>
        <div>{[148, 149].map((i) => <Pal key={i} t={t} i={i} style={heavy(fit('NÃO PRECISA', TIPO.titulo, 760), INK)}>{words[i].w.toUpperCase()}</Pal>)}</div>
        <div style={{marginTop: 0}}>{[150, 151].map((i) => <Pal key={i} t={t} i={i} style={serif(TIPO.serifa, RED)} />)}</div>
      </div>
      {itens.map(([n, l, a, b], i) => {
        const p = k(t, a - 0.08, 0.3, E.freio);
        const x = k(t, b - 0.05, 0.28, E.pico);
        return (
          <div key={n} style={{position: 'absolute', left: CX - 380, width: 760, top: 640 + i * 190, opacity: p, filter: `blur(${(1 - p) * 14}px)`, transform: `translateY(${(1 - p) * 30}px)`}}>
            <Card style={{display: 'flex', alignItems: 'center', gap: 24, padding: '24px 30px', opacity: 1 - 0.35 * x}}>
              <Disco k={n} d={84} off={x > 0.6} />
              <div style={{position: 'relative', ...bold(46, x > 0.6 ? GRAY : INK)}}>
                {l}
                <div style={{position: 'absolute', left: -6, top: '52%', height: 6, width: `${x * 104}%`, background: RED, borderRadius: 6}} />
              </div>
              <div style={{marginLeft: 'auto', width: 60, height: 60, borderRadius: 60, background: RED, display: 'flex', alignItems: 'center', justifyContent: 'center', ...bold(34, '#fff'), transform: `scale(${x < 0.05 ? 0 : 0.6 + 0.4 * Math.min(1.15, k(t, b, 0.25, E.passa))})`}}>✕</div>
            </Card>
          </div>
        );
      })}
    </Grafico>
  );
};

// S17: a semana até domingo
const Cena17: React.FC<{t: number}> = ({t}) => {
  const t0 = S.s17[0];
  const dias = ['SEG', 'TER', 'QUA', 'QUI', 'SEX', 'SÁB', 'DOM'];
  const prog = interpolate(t, [ws(178), ws(183) + 0.1], [0, 1], {...cl, easing: E.geo});
  const dom = k(t, ws(183) - 0.05, 0.3, E.passa);
  return (
    <Grafico t={t} s="s17">
      <Estrelas t={t} t0={t0} lado="d" seed={17} />
      <div style={{position: 'absolute', left: 120, width: 840, top: 340, textAlign: 'center'}}>
        <div style={bold(TIPO.apoio)}>{[174, 175, 176].map((i) => <Pal key={i} t={t} i={i} />)}</div>
        <div style={{marginTop: 4}}><Pal t={t} i={177} style={heavy(fit('NESSA', TIPO.titulo, 420), INK)}>NESSA</Pal><Pal t={t} i={178} style={serif(TIPO.serifa * 1.15)}>semana</Pal></div>
      </div>
      <Rev t={t} at={t0 + 0.12} d={0.35} y={40} style={{position: 'absolute', left: CX - 400, width: 800, top: 760}}>
        <Card style={{padding: '30px 26px'}}>
          <div style={{display: 'flex', justifyContent: 'space-between', position: 'relative'}}>
            <div style={{position: 'absolute', left: 40, right: 40, top: 46, height: 8, borderRadius: 8, background: '#E4E5E8'}} />
            <div style={{position: 'absolute', left: 40, top: 46, height: 8, borderRadius: 8, width: `${prog * (800 - 52 - 80)}px`, background: RED, boxShadow: '0 0 12px rgba(227,32,47,0.6)'}} />
            {dias.map((d, i) => {
              const ativo = prog >= i / 6 - 0.001;
              const isDom = i === 6;
              return (
                <div key={d} style={{position: 'relative', width: 96, textAlign: 'center'}}>
                  <div style={{width: isDom ? 100 : 72, height: isDom ? 100 : 72, margin: isDom ? '-14px auto 0' : '0 auto', borderRadius: 100, background: ativo ? RED : '#fff', border: `4px solid ${ativo ? RED : '#E4E5E8'}`, transform: `scale(${isDom ? 1 + 0.2 * Math.sin(Math.PI * Math.min(1, dom)) : 1})`, boxShadow: ativo ? '0 10px 24px rgba(227,32,47,0.35)' : 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', ...bold(isDom ? 36 : 26, ativo ? '#fff' : GRAY)}}>{ativo && !isDom ? '✓' : isDom ? '★' : ''}</div>
                  <div style={{marginTop: 14, ...bold(26, isDom ? RED : INK)}}>{d}</div>
                </div>
              );
            })}
          </div>
        </Card>
      </Rev>
      <div style={{position: 'absolute', left: CX, top: 1050, transform: `translateX(-50%) scale(${0.7 + 0.3 * Math.min(1.1, dom)})`, opacity: Math.min(1, dom * 1.4)}}>
        <Card style={{padding: '14px 28px', borderRadius: 50, whiteSpace: 'nowrap', ...bold(34)}}><span style={{color: RED}}>✓</span> VS pronto pro culto</Card>
      </div>
      <div style={{position: 'absolute', left: 120, width: 840, top: 1260, textAlign: 'center', ...bold(TIPO.rodape)}}>
        {[180, 181, 182].map((i) => <Pal key={i} t={t} i={i} />)}
        <Pal t={t} i={183} style={serif(TIPO.rodape * 1.5)}>domingo</Pal>
      </div>
    </Grafico>
  );
};

// S18: botão saiba mais com cursor
const CTA: React.FC<{t: number}> = ({t}) => {
  const p = k(t, S.s18[0] + 0.05, 0.35, E.freio);
  const tc = ws(188);
  const mv = k(t, tc - 0.45, 0.4, E.freio);
  const press = t > tc && t < tc + 0.18 ? 0.93 : 1;
  const ripple = k(t, tc, 0.45, E.freio);
  return (
    <>
      <div style={{position: 'absolute', left: CX - 260, width: 520, top: 1230, opacity: p, filter: `blur(${(1 - p) * 14}px)`, transform: `translateY(${(1 - p) * 40}px) scale(${press})`}}>
        <div style={{position: 'relative', height: 110, borderRadius: 60, background: 'linear-gradient(180deg, #F03140, #C9121F)', boxShadow: '0 0 40px rgba(227,32,47,0.45), 0 20px 40px rgba(0,0,0,0.45), inset 0 2px 0 rgba(255,255,255,0.35)', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 16, ...bold(46, '#fff'), overflow: 'hidden'}}>
          Saiba mais <span style={{fontSize: 50}}>→</span>
          <div style={{position: 'absolute', left: 300, top: 60, width: 600 * ripple, height: 600 * ripple, marginLeft: -300 * ripple, marginTop: -300 * ripple, borderRadius: 600, background: `rgba(255,255,255,${0.35 * (1 - ripple)})`}} />
        </div>
      </div>
      <svg width="64" height="64" viewBox="0 0 24 24" style={{position: 'absolute', left: 900 - 330 * mv, top: 1520 - 210 * mv, opacity: Math.min(1, mv * 3), transform: `scale(${press === 1 ? 1 : 0.85})`, filter: 'drop-shadow(0 4px 8px rgba(0,0,0,0.5))'}}>
        <path d="M4 2 L4 20 L9 15 L12.5 22 L15.5 20.6 L12 14 L19 14 Z" fill="#fff" stroke="#111" strokeWidth="1.2" strokeLinejoin="round" />
      </svg>
    </>
  );
};

// S19: final
const Cena19: React.FC<{t: number}> = ({t}) => {
  const t0 = S.s19[0];
  const btn = k(t, we(203) - 0.3, 0.35, E.passa);
  return (
    <Grafico t={t} s="s19" out={false}>
      <Estrelas t={t} t0={t0} seed={19} />
      <CelularCanto t={t} t0={t0} />
      <div style={{position: 'absolute', left: 120, width: 840, top: 380, textAlign: 'center'}}>
        <div style={bold(TIPO.apoio)}>{[194, 195, 196, 197].map((i) => <Pal key={i} t={t} i={i} />)}</div>
        <div><Pal t={t} i={198} style={heavyFit('ACESSO', TIPO.titulo * 1.2, INK)}>ACESSO</Pal></div>
        <div style={{marginTop: -10}}><Pal t={t} i={199} style={serif(TIPO.serifa * 1.3)}>vitalício</Pal></div>
      </div>
      <div style={{position: 'absolute', left: CX, top: 960, transform: 'translateX(-50%)', whiteSpace: 'nowrap'}}>
        <Rev t={t} at={ws(201) - 0.08} y={20}>
          <Card style={{display: 'flex', alignItems: 'center', gap: 16, padding: '18px 32px', borderRadius: 60}}>
            <span style={{position: 'relative', display: 'inline-block'}}><span style={heavy(52, RED)}>R$ 0</span><Elipse t={t} at={ws(202)} w={150} h={80} /></span>
            <span style={bold(36)}>de <span style={serif(52, INK)}>mensalidade</span></span>
          </Card>
        </Rev>
      </div>
      <div style={{position: 'absolute', left: CX - 230, width: 460, top: 1160, opacity: Math.min(1, btn * 1.4), transform: `scale(${(0.7 + 0.3 * Math.min(1.1, btn)) * (1 + 0.03 * Math.sin(t * 6))})`}}>
        <div style={{height: 100, borderRadius: 60, background: 'linear-gradient(180deg, #F03140, #C9121F)', boxShadow: '0 20px 40px rgba(227,32,47,0.35), inset 0 2px 0 rgba(255,255,255,0.35)', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 14, ...bold(42, '#fff')}}>Saiba mais <span>→</span></div>
      </div>
    </Grafico>
  );
};

// ================= transições (estilo Apple / Liquid Glass) =================
// a cena que sai desfoca, cresce um pouco e some; a que entra vem desfocada, um pouco menor, e assenta (mola da Apple)
const APPLE = Easing.bezier(0.32, 0.72, 0, 1);
const PRE = 0.1, D_IN = 0.32, D_OUT = 0.24;
type Tr = 'dissolve' | 'corte' | 'circulo';
const ENTRADA: Partial<Record<K, Tr>> = {s1: 'corte', s2: 'corte', s9: 'circulo', s17: 'circulo'}; // padrão: dissolve
const ORDEM = Object.keys(S) as K[];
const trEntrada = (s: K): Tr => ENTRADA[s] ?? 'dissolve';
const Camada: React.FC<{t: number; s: K; children: React.ReactNode}> = ({t, s, children}) => {
  const [t0, t1] = S[s];
  const prox = ORDEM[ORDEM.indexOf(s) + 1];
  const tin = trEntrada(s), tout = prox ? trEntrada(prox) : 'corte';
  const ini = tin === 'dissolve' ? t0 - PRE : t0;
  const fim = tout === 'dissolve' ? t1 - PRE + D_IN : t1; // a que sai fica por baixo até a nova estar inteira
  if (t < ini || t >= fim) return null;
  let op = 1, blur = 0, sc = 1;
  if (tin === 'dissolve') { const p = k(t, t0 - PRE, D_IN, APPLE); op *= p; blur += (1 - p) * 28; sc *= 0.965 + 0.035 * p; }
  if (tout === 'dissolve') { const q = k(t, t1 - PRE, D_OUT, APPLE); blur += q * 28; sc *= 1 + 0.035 * q; }
  return <AbsoluteFill style={{opacity: op, filter: blur > 0.3 ? `blur(${blur}px)` : undefined, transform: sc !== 1 ? `scale(${sc})` : undefined}}>{children}</AbsoluteFill>;
};

// ================= efeitos sonoros (banco F:\SFX, fluxo do Joseph) =================
// cada som toca inteiro (nada de corte seco); quando encurtado, termina com fade de 0,12 s
const PKS = PK as Record<string, {pico: number; dur: number}>;
type Fx = {ini: number; n: string; v: number; ate?: number};
const fx: Fx[] = [];
// add: o PICO do som cai no tempo t
const add = (t: number, n: string, v: number, ate?: number) => fx.push({ini: t - PKS[n].pico, n, v, ate});
const pops = ['pop1', 'pop2', 'pop3', 'pop4', 'pop5'];
let np = 0;
const pop = (t: number, v = 0.2) => add(t, pops[np++ % pops.length], v);
const palavra = (i: number, v = 0.2) => pop(ws(i) - 0.02, v);
const takes = ['take1', 'take2', 'take3'], whs = ['whA', 'whB', 'whC', 'whD'];
let nt = 0;
// transição que some e aparece: whoosh curto na saída + "take in" chegando quando a cena nova fica nítida
ORDEM.forEach((s) => {
  if (trEntrada(s) !== 'dissolve') return;
  const b = S[s][0];
  add(b - 0.06, whs[nt % 4], 0.16);
  add(b - PRE + D_IN * 0.8, takes[nt++ % 3], 0.3);
});
// gancho
add(ws(5) - 0.04, 'sweepTom', 0.26); add(ws(5) - 0.02, 'pop_grave', 0.45);
add(ws(13) - 0.08, 'notif1', 0.22, 1.0); [14, 15, 16].forEach((i) => palavra(i, 0.17)); add(we(19), 'dinheiro', 0.28);
add(ws(24) - 0.04, 'riserMetal', 0.34); // pico do riser metálico no "VS"
// S3
[20, 21, 22, 23].forEach((i) => palavra(i)); add(ws(24) - 0.04, 'pop_grave', 0.55); [25, 26, 27].forEach((i) => palavra(i, 0.17));
// S4
[0, 1, 2, 3].forEach((i) => pop(S.s4[0] + 0.2 + i * 0.12, 0.16)); add(ws(30), 'chirp2', 0.22); add(ws(32), 'notif3', 0.2, 1.0);
// S5
add(ws(38) - 0.08, 'chirp3', 0.28); [0, 1, 2].forEach((i) => pop(ws(39) - 0.1 + i * 0.1, 0.18));
// S6
add(S.s6[0] + 0.05, 'swipe1', 0.3); add(ws(44), 'click', 0.4); add(ws(51) - 0.06, 'notif1', 0.2, 1.0);
// S7
add(S.s7[0] + 0.3, 'whRedondo', 0.28); [55, 56, 57, 58].forEach((i) => palavra(i, 0.18)); add(ws(61), 'chirp2', 0.22);
// S8
add(ws(68) - 0.1, 'chirp3', 0.28); add(ws(68), 'pop3', 0.2); add(ws(71), 'pop4', 0.2); add(S.s8[1] - 0.06, 'swipe2', 0.3);
// S9
[77, 78, 79].forEach((i) => palavra(i, 0.17)); add(ws(80) - 0.04, 'sweepTom', 0.26); add(ws(81), 'notif3', 0.22, 1.1); [83, 84, 85].forEach((i) => palavra(i, 0.17));
// S10
add(ws(87) - 0.04, 'sweepTom', 0.26); add(ws(87) - 0.02, 'pop_grave', 0.4); [88, 89, 90, 91].forEach((i) => palavra(i, 0.16)); add(ws(93) - 0.03, 'whB', 0.2); [0, 1, 2, 3, 4].forEach((i) => pop(ws(93) + 0.1 + i * 0.1, 0.15));
// S11
add(S.s11[0] + 0.05, 'swipe1', 0.3); fx.push({ini: ws(107) - 0.05, n: 'typing', v: 0.12, ate: 1.3});
// S12
add(S.s12[0] + 0.15, 'notif1', 0.2, 1.0); add(ws(122), 'uiGlitch', 0.3);
// S13
[127, 129, 131].forEach((i) => palavra(i, 0.16)); add(ws(132) - 0.04, 'sweepTom', 0.26); [0, 1, 2, 3].forEach((i) => add(ws(133) + i * 0.35, 'uiTick', 0.1)); add(ws(136), 'notif1', 0.2, 1.0);
// S14
add(ws(138) - 0.05, 'chirp1', 0.24); add(ws(139) - 0.04, 'pop_grave', 0.5); add(ws(139) - 0.04, 'sweepTom', 0.24); add(ws(139) + 1.15, 'whA', 0.12);
// S15
add(ws(148) - 0.04, 'pop_grave', 0.45); add(ws(150), 'chirp1', 0.2); [[152, 153], [156, 158], [160, 163]].forEach(([a, b]) => { pop(ws(a) - 0.06, 0.18); add(we(b) + 0.02, 'uiDesce', 0.3); });
// S16
add(ws(165) - 0.05, 'swipe2', 0.26); [166, 168, 170, 172].forEach((i, j) => add(ws(i), ['chirp1', 'chirp2', 'chirp3', 'chirp2'][j], 0.18)); add(S.s16[1] - 0.06, 'swipe2', 0.28);
// S17
[174, 175, 176].forEach((i) => palavra(i, 0.16)); add(ws(177) - 0.04, 'pop_grave', 0.4); add(ws(178), 'chirp2', 0.2); [0, 1, 2, 3, 4, 5].forEach((d) => add(ws(178) + (ws(183) + 0.1 - ws(178)) * (d / 6), 'uiTick', 0.1)); add(ws(183), 'notif3', 0.24, 1.2);
// S18
add(S.s18[0] + 0.1, 'pop3', 0.22); add(ws(188), 'mouse', 0.6); add(ws(188) + 0.1, 'notif4', 0.2, 1.2);
// S19
[194, 195, 196, 197].forEach((i) => palavra(i, 0.16)); add(ws(198) - 0.04, 'pop_grave', 0.5); add(ws(198) - 0.04, 'sweepTom', 0.24); add(ws(199), 'chirp2', 0.22); add(ws(201), 'pop5', 0.24); add(we(203) - 0.25, 'notif3', 0.26, 1.6);

// ================= composição =================
export const V27: React.FC<{tema?: string}> = ({tema = 'B'}) => {
  TM = TEMAS[tema] ?? TEMAS.B;
  HELV = `${TM.body}, Helv, Helvetica, Arial, sans-serif`;
  SERIF = `${TM.serif}, serif`;
  useFonts();
  const frame = useCurrentFrame();
  const t = frame / FPS;
  return (
    <AbsoluteFill style={{backgroundColor: '#000'}}>
      <Camada t={t} s="s1">
        <Talk t={t} s="s1" behind={<Atras t={t} top={300} linhas={[['PRODUTOR', ws(5), RED, 'heavy', 150]]} sai={ws(9) + 0.3} />}>
          <Legenda t={t} fim={S.s1[1]} frases={[{a: 0, b: 4, y: 1120}, {a: 5, b: 9, y: 1120, ser: [7], big: [9]}]} />
        </Talk>
      </Camada>
      <Camada t={t} s="s2">
        <Talk t={t} s="s2" base={1.0}>
          <Legenda t={t} fim={S.s2[1] - 0.1} frases={[{a: 10, b: 15, y: 1060, big: [15]}, {a: 16, b: 19, y: 1060, ser: [17], big: [19], red: [17, 18, 19]}]} />
          <CardOrcamento t={t} />
        </Talk>
      </Camada>
      <Camada t={t} s="s3"><Cena3 t={t} /></Camada>
      <Camada t={t} s="s4"><Cena4 t={t} /></Camada>
      <Camada t={t} s="s5"><Cena5 t={t} /></Camada>
      <Camada t={t} s="s6"><Dividida t={t} s="s6" top={<Reaper t={t} />} frases={[{a: 40, b: 44, y: 1090, big: [44]}, {a: 45, b: 47, y: 1090, big: [47], red: [47]}, {a: 48, b: 50, y: 1090}, {a: 51, b: 52, y: 1090, big: [52]}, {a: 53, b: 54, y: 1090, ser: [53, 54]}]} /></Camada>
      <Camada t={t} s="s7"><Cena7 t={t} /></Camada>
      <Camada t={t} s="s8"><Cena8 t={t} /></Camada>
      <Camada t={t} s="s9"><Cena9 t={t} /></Camada>
      <Camada t={t} s="s10"><Cena10 t={t} /></Camada>
      <Camada t={t} s="s11"><Dividida t={t} s="s11" top={<Cifra t={t} />} frases={[{a: 100, b: 104, y: 1090}, {a: 105, b: 110, y: 1090, big: [107, 110], red: [107, 110]}, {a: 111, b: 115, y: 1090, ser: [115]}]} /></Camada>
      <Camada t={t} s="s12">
        <Talk t={t} s="s12" base={1.0}>
          <Legenda t={t} fim={S.s12[1] - 0.1} frases={[{a: 116, b: 122, y: 1070, big: [122], red: [122]}, {a: 123, b: 126, y: 1070, ser: [126]}]} />
          <CardTracks t={t} />
        </Talk>
      </Camada>
      <Camada t={t} s="s13"><Cena13 t={t} /></Camada>
      <Camada t={t} s="s14">
        <Talk t={t} s="s14" base={1.0} behind={<Atras t={t} top={300} linhas={[['altíssima', ws(138), RED, 'serif', 112], ['QUALIDADE', ws(139), DEEP, 'heavy', 138]]} sai={ws(139) + 1.15} />}>
          <Legenda t={t} fim={S.s14[1] - 0.1} frases={[{a: 140, b: 145, y: 1150, ser: [142], big: [145]}, {a: 146, b: 147, y: 1150, big: [147]}]} />
        </Talk>
      </Camada>
      <Camada t={t} s="s15"><Cena15 t={t} /></Camada>
      <Camada t={t} s="s16">
        <Talk t={t} s="s16" base={1.0} circulo>
          <Legenda t={t} fim={S.s16[1] - 0.1} frases={[{a: 164, b: 168, y: 1040, big: [168]}, {a: 169, b: 173, y: 1040, ser: [170], big: [172, 173], red: [172, 173]}]} />
          <CardPeito t={t} at={ws(165) - 0.05} />
        </Talk>
      </Camada>
      <Camada t={t} s="s17"><Cena17 t={t} /></Camada>
      <Camada t={t} s="s18">
        <Talk t={t} s="s18" base={1.0}>
          <Legenda t={t} fim={S.s18[1] - 0.1} frases={[{a: 184, b: 189, y: 1110, big: [188, 189], red: [188, 189]}, {a: 190, b: 193, y: 1110, ser: [191]}]} />
          <CTA t={t} />
        </Talk>
      </Camada>
      <Camada t={t} s="s19"><Cena19 t={t} /></Camada>
      <Audio src={staticFile('video/voz.wav')} />
      {fx.map(({ini, n, v, ate}, i) => {
        const len = ate ?? PKS[n].dur;
        return (
          <Sequence key={i} from={Math.max(0, Math.round(ini * FPS))} durationInFrames={Math.ceil(len * FPS) + 1}>
            <Audio src={staticFile(`sfx3/${n}.wav`)} volume={(f) => v * (ate ? interpolate(f / FPS, [ate - 0.12, ate], [1, 0], cl) : 1)} />
          </Sequence>
        );
      })}
    </AbsoluteFill>
  );
};
