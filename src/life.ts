import {type Building,type Cell,type Room,key} from './building';
import {roomType} from './catalog';
import {profile,DAY} from './economy';
import type {LegKind} from './tower-motion';
export const hourAt=(nextAt:number,now:number,duration=DAY)=>Math.max(0,Math.min(23.999,24-24*(nextAt-now)/duration));
export function phase(h:number){return h<5||h>=20?'Malam':h<8?'Pagi':h<17?'Siang':'Sore';}
export function openAt(r:Room,h:number){const t=roomType(r.type)!;if(t.kind!=='business')return true;const p=profile(t);return ((h-p.start+24)%24)<p.hours;}
export function routeLegKind(b:Building,enabled:(r:Room)=>boolean){
 const escalators=new Set(b.rooms.filter(r=>roomType(r.type)?.kind==='escalator'&&enabled(r)).map(r=>{
  const t=roomType(r.type)!,back=t.direction===-1;
  return `${key(r.x+(back?t.width-1:0),r.f)}:${key(r.x+(back?0:t.width-1),r.f+1)}`;
 }));
 return (a:Cell,c:Cell):LegKind=>{
  if(a.f===c.f)return 'walk';
  if(a.x===c.x)return 'lift';
  const [lower,upper]=a.f<c.f?[a,c]:[c,a];
  return escalators.has(`${key(lower.x,lower.f)}:${key(upper.x,upper.f)}`)?'escalator':'stairs';
 };
}
export function routeFinder(b:Building,enabled:(r:Room)=>boolean){const cells=new Map(b.cells.map(c=>[key(c.x,c.f),c])),links=new Map<string,Cell[]>();const add=(a:Cell,c:Cell)=>{if(!cells.has(key(a.x,a.f))||!cells.has(key(c.x,c.f)))return;const k=key(a.x,a.f);links.set(k,[...(links.get(k)??[]),c]);};const link=(a:Cell,c:Cell)=>{add(a,c);add(c,a);};for(const c of cells.values())add(c,{x:c.x+1,f:c.f}),add(c,{x:c.x-1,f:c.f});const lifts=new Set(b.rooms.filter(r=>r.type==='lift'&&enabled(r)).map(r=>key(r.x,r.f)));for(const r of b.rooms){const t=roomType(r.type);if(!t||!enabled(r))continue;if(t.kind==='lift'&&lifts.has(key(r.x,r.f+1)))link(r,{x:r.x,f:r.f+1});if(t.height===2){link({x:r.x+(t.direction===-1?t.width-1:0),f:r.f},{x:r.x+(t.direction===-1?0:t.width-1),f:r.f+1});}}return (from:Cell,to:Cell):Cell[]=>{const a=key(from.x,from.f),z=key(to.x,to.f);if(!cells.has(a)||!cells.has(z))return [];const q=[a],prev=new Map<string,string|null>([[a,null]]);for(let i=0;i<q.length;i++){const k=q[i];if(k===z){const path:Cell[]=[];let cur:string|null=k;while(cur!==null){path.push(cells.get(cur)!);cur=prev.get(cur)??null;}return path.reverse();}for(const n of links.get(k)??[]){const next=key(n.x,n.f);if(!prev.has(next)){prev.set(next,k);q.push(next);}}}return [];};}
