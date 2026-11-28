/** Fichier : Effets sonores courts générés en Web Audio (fonction snd) */
import { ST } from './store';
import { SET } from './settings';
/* sons */
ST.AC = null;
/** Joue un bruit court */
export function snd(fr: number, d = 0.12, type: OscillatorType = 'square', v = 0.04, sl = 0) {
  if (ST.muted) return;
  try {
    if (!ST.AC) ST.AC = new (window.AudioContext || window.webkitAudioContext)();
    const o = ST.AC.createOscillator(),
      g = ST.AC.createGain(),
      t = ST.AC.currentTime;
    o.type = type as OscillatorType;
    o.frequency.setValueAtTime(fr, t);
    if (sl) o.frequency.exponentialRampToValueAtTime(Math.max(30, fr + sl), t + d);
    g.gain.setValueAtTime(v * SET.sfx, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(g);
    g.connect(ST.AC.destination);
    o.start(t);
    o.stop(t + d);
  } catch (e) {}
}
