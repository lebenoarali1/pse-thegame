/** Fichier : Musique procédurale (Web Audio) : basses, mélodie et rythme selon l'ambiance calme, tension, poursuite ou disco */
import { ST } from './store';
import { SET } from './settings';
import { TL } from './state';
import { musicMode } from './musicMode';
import type { Mode } from './musicMode';

/* Musique d'ambiance procédurale : une basse et quelques notes synthétisées, plus vives quand la tension monte (E7-6). */
const BPM: Record<Mode, number> = { calm: 80, tension: 100, chase: 128, disco: 116 };
const BASS: Record<Mode, number[]> = {
  calm: [220, 0, 0, 0, 261.6, 0, 0, 0, 196, 0, 0, 0, 246.8, 0, 0, 0],
  tension: [220, 0, 220, 0, 233.2, 0, 220, 0, 196, 0, 196, 0, 233.2, 0, 220, 0],
  chase: [220, 220, 440, 220, 233.2, 233.2, 466, 233.2, 196, 196, 392, 196, 233.2, 233.2, 466, 233.2],
  disco: [110, 0, 110, 220, 0, 110, 0, 165, 130.8, 0, 130.8, 261.6, 0, 130.8, 98, 0]
};
const ARP = [220, 261.6, 329.6, 261.6, 233.1, 277.2, 349.2, 277.2];
let mode: Mode = 'calm';
let step = 0;
let next = 0;
let timer = 0;
let master: GainNode | null = null;

let intro: Mode | null = null;
/** Musique de la vidéo d'introduction : suspense, puis action pendant la course (null pour l'arrêter). */
export function setIntroMusic(m: Mode | null) {
  intro = m;
}
/** Ambiance musicale actuelle d'après l'état du jeu */
export function currentMode(): Mode {
  return mode;
}

/** Joue une note */
function note(fr: number, t: number, d: number, type: OscillatorType, v: number) {
  const ac = ST.AC!,
    o = ac.createOscillator(),
    g = ac.createGain();
  o.type = type;
  o.frequency.setValueAtTime(fr, t);
  g.gain.setValueAtTime(v, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + d);
  o.connect(g);
  g.connect(master!);
  o.start(t);
  o.stop(t + d + 0.02);
}

/** Analyse la situation (alerte, poursuite, disco) pour la musique */
function situation() {
  const S = ST.S;
  let maxDet = 0,
    chase = false;
  for (const e of S.enemies) {
    if (e.ko) continue;
    if (e.state === 'chase') chase = true;
    if (e.det > maxDet) maxDet = e.det;
  }
  return { chase, maxDet, alert: S.alertT > 0, left: TL - S.t };
}

/** Avance la séquence musicale */
function tick() {
  if (intro) mode = intro;
  else {
    if (!ST.S || ST.S.t < 0.2 || ST.S.over || !ST.started) return;
    mode =
      (ST.S.team.discoUntil || 0) > ST.S.t && ST.S.team.discoF === ST.view ? 'disco' : musicMode(situation());
  }
  if ((ST.paused && !intro) || ST.muted || SET.music <= 0) return;
  try {
    if (!ST.AC) ST.AC = new (window.AudioContext || window.webkitAudioContext)();
    const ac = ST.AC;
    if (ac.state === 'suspended') void ac.resume();
    if (!master) {
      master = ac.createGain();
      master.connect(ac.destination);
    }
    master.gain.value = SET.music * 0.5;
    const dur = 60 / BPM[mode] / 2;
    if (next < ac.currentTime) next = ac.currentTime + 0.05;
    while (next < ac.currentTime + 0.25) {
      const i = step % 16,
        b = BASS[mode][i];
      if (b) note(b, next, dur * 1.8, 'triangle', 0.3);
      if (mode === 'calm' && i === 0) {
        for (const f of [440, 523.3, 659.3]) note(f, next, dur * 14, 'sine', 0.06);
      }
      if (mode === 'tension' && i % 4 === 2) note(ARP[(step >> 2) % 8], next, dur * 2, 'sine', 0.08);
      if (mode === 'disco') {
        if (i % 4 === 0) note(55, next, 0.18, 'sine', 0.5);
        if (i % 2 === 1) note(9000, next, 0.03, 'square', 0.03);
        if (i % 8 === 4) for (const f of [440, 554.4, 659.3]) note(f, next, dur * 1.4, 'sawtooth', 0.045);
      }
      if (mode === 'chase') {
        note(ARP[step % 8], next, dur * 0.9, 'sawtooth', 0.04);
        if (i % 4 === 0) note(110, next, 0.12, 'square', 0.1);
      }
      step++;
      next += dur;
    }
  } catch {
    /* audio indisponible */
  }
}

/** Démarre la musique */
export function startMusic() {
  window.addEventListener('pointerdown', () => {
    if (ST.AC && ST.AC.state === 'suspended') void ST.AC.resume();
  });
  if (!timer) timer = window.setInterval(tick, 80);
}
