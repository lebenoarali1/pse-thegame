import { ST } from './store';
import { cam, getC, newState, selC } from './state';
import { mkUI, buildActs } from './ui';
import { update } from './logicLoop';
import { doAction } from './powers';
import { pcEffect } from './pcMenu';
import { spotNear } from './noise';
import { los } from './pathing';
import { iso } from './utils';
import { VW } from './renderLoop';
import type { Character, Enemy } from './types';

/** Séquence de la vidéo d'intro : de vraies actions du jeu rejouées sur le vrai moteur (vue isométrique réelle) */
export const TRAIL_BEATS: { t: number; run: () => void }[]=[];

const place=(c: Character,f: number,x: number,y: number)=>{c.joined=true;c.out=false;c.f=f;c.x=x;c.y=y;c.path=[];c.order=null;c.busy=null;c.hide=false;c.talking=null};
const focus=(id: string)=>{const c=getC(id);ST.S.sel=id;ST.view=c.f;cam.free=false;const p=iso(c.x,c.y,0);cam.x=p[0];cam.y=p[1]};
const staff=(f: number,types?: string[])=>ST.S.enemies.find((e: Enemy)=>e.f===f&&!e.ko&&e.type!=='camera'&&e.type!=='dg'&&e.type!=='drh'&&(!types||types.includes(e.type)));
/** Point libre en vue de l'ennemi, à environ d cases */
const seen=(e: Enemy,d: number)=>{for(const [dx,dy] of [[-1,0],[1,0],[0,1],[0,-1],[-.7,-.7],[.7,.7],[-.7,.7],[.7,-.7]]){const p=spotNear(e.f,e.x+dx*d,e.y+dy*d,0);if(los(e.f,p[0],p[1],e.x,e.y))return p}return spotNear(e.f,e.x-d,e.y,0)};

export function trailerStart(){
  ST.S=newState();ST.P=[];ST.PR=[];ST.pend=null;ST.zoom=VW<620?1.05:1.3;
  for(const c of ST.S.chars){c.joined=true}
  for(const e of ST.S.enemies){e.range=0}/* les gardes ne tuent personne pendant la bande-annonce */
  document.getElementById('vid')!.classList.add('trail');document.body.classList.add('trail');
  const e0=staff(0,['vigile'])||staff(0)!;const p=seen(e0,4);place(getC('kevin'),0,p[0],p[1]);focus('kevin')}
export function trailerStop(){
  document.getElementById('vid')!.classList.remove('trail');document.body.classList.remove('trail');
  ST.S=newState();ST.P=[];ST.PR=[];ST.view=0;ST.pend=null;ST.zoom=VW<620?.8:1;mkUI();buildActs();cam.free=false;{const c=selC(),p=iso(c.x,c.y);cam.x=p[0];cam.y=p[1]}}

/* beats : t = temps vidéo local de la course ; chacun met en scène une vraie action */
TRAIL_BEATS.push(
 {t:.6,run:()=>{const e=staff(0,['vigile'])||staff(0)!;const k=getC('kevin');focus('kevin');doAction(k,'throw',{x:e.x+1.6,y:e.y})}},
 {t:1.7,run:()=>{const e=staff(0,['vigile'])!;if(!e)return;const n=getC('nadege'),p=seen(e,4.5);place(n,0,p[0],p[1]);focus('nadege');doAction(n,'clope',{x:e.x,y:e.y,eid:e.id})}},
 {t:2.8,run:()=>{const e=staff(1,['manager','employe']);if(!e)return;const d=getC('marc'),p=seen(e,6);place(d,1,p[0],p[1]);d.disguise='vigile';focus('marc');doAction(d,'talk',{x:e.x,y:e.y,eid:e.id})}},
 {t:3.9,run:()=>{const n=getC('nadege');place(n,1,12.5,6.5);focus('nadege');doAction(n,'disco')}},
 {t:5.0,run:()=>{const n=getC('nadege');place(n,2,6.5,4.5);focus('nadege');pcEffect('cam',n)}},
 {t:6.1,run:()=>{const n=getC('nadege');pcEffect('lights',n)}}
);

/** Un pas de simulation de la bande-annonce : les gardes restent aveugles, aucune défaite possible */
export function trailerTick(dt: number){ST.S.over=null;ST.dlg=null;for(const e of ST.S.enemies){e.range=0;e.rangeS=0}update(dt)}
