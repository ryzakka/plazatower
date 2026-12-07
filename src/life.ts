import {type Building,type Cell,type Room,key,landings} from './building';
import {roomType} from './catalog';
import {profile,DAY} from './economy';
import {transportRole} from './transport-role';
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
export function routeFinder(b:Building,enabled:(r:Room)=>boolean,preferService=false){
 const cells=new Map(b.cells.map(c=>[key(c.x,c.f),c]));
 const links=new Map<string,{to:string;cost:number}[]>();
 const add=(a:Cell,z:Cell,cost:number)=>{
  const from=key(a.x,a.f),to=key(z.x,z.f);
  if(!cells.has(from)||!cells.has(to))return;
  const edges=links.get(from)??[];
  edges.push({to,cost});links.set(from,edges);
 };
 const link=(a:Cell,z:Cell,cost:number)=>{add(a,z,cost);add(z,a,cost);};
 for(const c of cells.values())link(c,{x:c.x+1,f:c.f},1);
 const lifts=new Map(b.rooms.filter(r=>r.type==='lift'&&enabled(r)).map(r=>[key(r.x,r.f),r]));
 for(const r of b.rooms){
  if(!enabled(r))continue;
  const t=roomType(r.type);
  const cost=(servesOperations:boolean)=>preferService&&!servesOperations?cells.size+1:1;
  if(t?.kind==='lift'){
   const upper=lifts.get(key(r.x,r.f+1));
   if(upper)link(r,upper,cost(transportRole(r)==='service'&&transportRole(upper)==='service'));
  }else if(t?.height===2){
   const [a,z]=landings(r);
   link(a,z,cost(transportRole(r)==='service'));
  }
 }
 const cache=new Map<string,Map<string,{prior:string|null;cost:number}>>();
 return (from:Cell,to:Cell):Cell[]=>{
  const a=key(from.x,from.f),z=key(to.x,to.f);
  if(!cells.has(a)||!cells.has(z))return [];
  let seen=cache.get(a);
  if(!seen){
   seen=new Map([[a,{prior:null,cost:0}]]);
   const queue=[a],queued=new Set(queue);
   for(let i=0;i<queue.length;i++){
    const current=queue[i],base=seen.get(current)!.cost;
    queued.delete(current);
    for(const edge of links.get(current)??[]){
     const total=base+edge.cost;
     if(total>=(seen.get(edge.to)?.cost??Infinity))continue;
     seen.set(edge.to,{prior:current,cost:total});
     if(!queued.has(edge.to)){queue.push(edge.to);queued.add(edge.to);}
    }
   }
   if(cache.size===8)cache.clear();
   cache.set(a,seen);
  }
  if(!seen.has(z))return [];
  const path:Cell[]=[];
  for(let cursor:string|null=z;cursor!==null;cursor=seen.get(cursor)!.prior)path.push(cells.get(cursor)!);
  return path.reverse();
 };
}
