/** Fichier : Missions des cartes : titre, briefing, fin, temps, messages minutés, et objectifs déduits des objets posés (objets à récupérer, fichiers à télécharger) (pur, sans dépendance au moteur) */
import type { MapDef } from './maps';

/** Message qui s'affiche à une seconde de jeu donnée : bandeau (who vide) ou bulle d'un héros */
export interface TimedMsg {
  t: number;
  who: string;
  text: string;
}
/** La mission portée par une carte */
export interface Mission {
  /** Nom de la mission (sinon le nom de la carte) */
  title: string;
  /** Briefing affiché avant la partie : paragraphes séparés par une ligne vide */
  briefing: string;
  /** Texte de fin, affiché à la victoire */
  outro: string;
  /** Temps de jeu en secondes ; 0 = durée du réglage de difficulté */
  limit: number;
  msgs: TimedMsg[];
}
/** Un objectif déduit d'un objet de la carte */
export interface Goal {
  id: string;
  kind: 'item' | 'dl';
  /** Obligatoire pour gagner ; sinon bonus */
  req: boolean;
  label: string;
  hint: string;
  icon: string;
  /** Héros seul autorisé (objets), vide = tous */
  who: string;
  f: number;
  x: number;
  y: number;
}
export const MISSION_LIMITS = {
  title: 60,
  briefing: 900,
  outro: 600,
  msg: 160,
  msgs: 12,
  maxTime: 3600,
  minTime: 60
};
/** Icônes proposées pour un objet à récupérer */
export const ITEM_ICONS: [string, string][] = [
  ['🔑', 'Clé'],
  ['🪪', 'Badge'],
  ['📁', 'Dossier'],
  ['💾', 'Clé USB'],
  ['📄', 'Document'],
  ['🧪', 'Échantillon']
];
/** Identifiants des quatre héros (les mêmes que HEROES de mapObjects.ts, copiés ici pour éviter une dépendance circulaire) */
const HERO_IDS = new Set(['kevin', 'nadege', 'marc', 'jordan']);
export const blankMission = (): Mission => ({ title: '', briefing: '', outro: '', limit: 0, msgs: [] });
const txt = (v: unknown, max: number) => (typeof v === 'string' ? v.slice(0, max) : '');
/** Ramène une mission importée dans des limites sûres ; null si elle est vide */
export function cleanMission(x: unknown): Mission | null {
  if (!x || typeof x !== 'object') return null;
  const o = x as Partial<Mission>,
    L = MISSION_LIMITS;
  const lim = Math.round(Number(o.limit)) || 0,
    msgs = (Array.isArray(o.msgs) ? o.msgs : [])
      .filter(q => q && Number.isFinite(Number(q.t)))
      .slice(0, L.msgs)
      .map(q => ({
        t: Math.min(L.maxTime, Math.max(0, Math.round(Number(q.t)))),
        who: HERO_IDS.has(String(q.who)) ? String(q.who) : '',
        text: txt(q.text, L.msg)
      }))
      .filter(q => q.text)
      .sort((a, b) => a.t - b.t);
  const m: Mission = {
    title: txt(o.title, L.title),
    briefing: txt(o.briefing, L.briefing),
    outro: txt(o.outro, L.outro),
    limit: lim === 0 ? 0 : Math.min(L.maxTime, Math.max(L.minTime, lim)),
    msgs
  };
  return m.title || m.briefing || m.outro || m.limit || m.msgs.length ? m : null;
}
/** La mission d'une carte, avec des valeurs par défaut */
export const missionOf = (m: MapDef): Mission => m.mission || blankMission();
/** Nom de la mission */
export const missionTitle = (m: MapDef): string => m.mission?.title || m.name;
/** Les objectifs d'une carte, dans l'ordre des objets ; les objets sans nom reçoivent un nom par défaut */
export function goalsOf(m: MapDef): Goal[] {
  const out: Goal[] = [];
  for (const o of m.objects) {
    const p = o.props || {};
    if (o.type === 'item') {
      const name = String(p.name || '').trim() || 'Objet';
      out.push({
        id: o.id,
        kind: 'item',
        req: p.req !== false,
        label: 'Récupérer « ' + name + ' »',
        hint: String(p.hint || ''),
        icon: String(p.icon || '📁'),
        who: HERO_IDS.has(String(p.who)) ? String(p.who) : '',
        f: o.f,
        x: o.x,
        y: o.y
      });
    } else if (o.type === 'pc' && p.a_dl === true) {
      const file = String(p.file || '').trim() || 'Fichier confidentiel';
      out.push({
        id: o.id,
        kind: 'dl',
        req: p.req !== false,
        label: 'Télécharger « ' + file + ' »',
        hint: String(p.hint || ''),
        icon: '💾',
        who: 'nadege',
        f: o.f,
        x: o.x,
        y: o.y
      });
    }
  }
  return out;
}
/** Durée de jeu choisie par la mission (0 : celle de la difficulté) */
export const missionLimit = (m: MapDef): number => m.mission?.limit || 0;
