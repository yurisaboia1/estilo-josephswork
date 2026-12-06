import React from 'react';
import {Composition} from 'remotion';
import {V27 as JosephWork, DUR27 as DURACAO} from './JosephWork';

// tema de fonte: 'B' é o padrão aprovado (Aktiv Grotesk Black + Instrument Serif itálico)
export const Root: React.FC = () => (
  <Composition id="JosephWork" component={JosephWork} durationInFrames={DURACAO} fps={30} width={1080} height={1920} defaultProps={{tema: 'B'}} />
);
