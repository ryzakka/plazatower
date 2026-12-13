import {localWorkerFee} from './economic-policy.ts';
import {facility,transitPlot,transitWingRoom} from './facilities.ts';
import {roomProfile} from './room-profile.ts';
import { type Building, type Result, type Cell, emptyBuilding, decodeBuilding, checkStructure, checkRoom, checkRemoveStructure, exactRoom, isTransportLayer, removeRoom, addStructure, addRoom, expand, key, MAX_LAND,MIN_FLOOR,MAX_FLOOR,isFrontTransport,transportConflict } from './building.ts';
import {roomType} from './catalog.ts';
import {transportRole,validTransportRole,type TransportRole} from './transport-role.ts';
// Provisional balancing values; local prototype, not authoritative multiplayer data.
export const RULES={initialLocal:100000,workerFee:120,baseLand:2000,minimumSeconds:5};
export type Target=({kind:'structure'}&Cell)|({kind:'room';type:string;role?:TransportRole}&Cell);
export interface Job {id:number;target:Target;workers?:number;cost:number;globalCost?:number;started:number;ends:number}
export interface Game {version:2;building:Building;local:number;nextId:number;jobs:Job[]}
export const newGame=(building=emptyBuilding()):Game=>({version:2,building,local:RULES.initialLocal,nextId:1,jobs:[]});
const no=(reason:string):Result=>({ok:false,reason});
const yes:Result={ok:true};
export function footprint(t:Target):Cell[]{const type=t.kind==='room'?roomType(t.type):undefined;const out:Cell[]=[];if(!Number.isSafeInteger(t.x)||!Number.isSafeInteger(t.f)||(t.x<0&&!(t.kind==='room'&&transitWingRoom(t)))||t.x>=MAX_LAND||t.f<MIN_FLOOR||t.f>MAX_FLOOR||t.kind==='room'&&!type)return out;for(let f=t.f;f<t.f+(type?.height??1);f++)for(let x=t.x;x<t.x+(type?.width??1);x++)out.push({x,f});return out;}
export function targetsConflict(a:Target,b:Target):boolean{const af=a.kind==='room'&&isFrontTransport(a.type),bf=b.kind==='room'&&isFrontTransport(b.type);if(af&&bf&&a.kind==='room'&&b.kind==='room')return transportConflict(a,b);if(af!==bf&&a.kind==='room'&&b.kind==='room')return false;const keys=new Set(footprint(a).map(c=>key(c.x,c.f)));return footprint(b).some(c=>keys.has(key(c.x,c.f)));}
export function legacyQuote(t:Target,workers:number){const area=footprint(t).length;const type=t.kind==='room'?roomType(t.type):undefined;const band=t.f<0?2:1+Math.floor(t.f/10);const material=t.kind==='structure'?800*band:area*({business:1600,housing:1300,utility:1800,entry:900,lift:1400,stairs:700,escalator:1400,relaxation:1000}[type?.kind??'business']);const labor=workers*RULES.workerFee;const work=t.kind==='structure'?40*band:area*({business:65,housing:55,utility:75,entry:35,lift:50,stairs:35,escalator:55,relaxation:45}[type?.kind??'business']);return {material,labor,cost:material+labor,seconds:Math.max(RULES.minimumSeconds,Math.ceil(work/Math.max(1,workers)))};}
// Reprice only new projects. Existing projects retain their accepted cost and end timestamp.
function baseQuote(t:Target,workers:number){const q=legacyQuote(t,workers),type=t.kind==='room'?roomType(t.type):undefined;if(!type)return q;const p=roomProfile(type),support=facility(type);let factor=1,workFactor=1;if(type.kind==='business'){factor=Math.max(.75,Math.min(1.65,.82+p.power*.045+p.water*.035+p.staff*.045+p.segment*.08));workFactor=Math.max(.8,Math.min(1.55,.82+p.staff*.09+p.power*.045+p.segment*.04));}else if(support){factor=.8+support.power*.08+support.units*.015;workFactor=.85+support.power*.07;}const material=Math.round(q.material*factor);return {...q,material,cost:material+q.labor,seconds:Math.max(RULES.minimumSeconds,Math.ceil(q.seconds*workFactor))};}
export function legacyCrewQuote(t:Target,workers:number,costFactor=1){
 const q=baseQuote(t,workers),material=Math.round(q.material*costFactor),labor=workers*localWorkerFee(costFactor);
 return {...q,material,labor,cost:material+labor};
}
export function quote(t:Target,costFactor=1,technology=0){
 // Use the previous default construction pace and cost for every new project.
 const q=legacyCrewQuote(t,2,costFactor);
 return {...q,seconds:Math.max(RULES.minimumSeconds,Math.ceil(q.seconds*(1-.05*technology)))};
}
export function constructionPayment(q:ReturnType<typeof quote>,support:number,global:number){
 if(global>0)return {...q,material:0,labor:0,cost:0,support:0,global};
 return {...q,material:q.material-support,cost:q.cost-support,support,global};
}
export function liftShaft(g:Game,unit:Cell){
 const units=[...g.building.rooms,...g.jobs.flatMap(j=>j.target.kind==='room'?[j.target]:[])]
  .filter(r=>r.type==='lift'&&r.x===unit.x);
 const byFloor=new Map(units.map(r=>[r.f,r]));
 let low=unit.f,high=unit.f;
 while(byFloor.has(low-1))low--;
 while(byFloor.has(high+1))high++;
 return units.filter(r=>r.f>=low&&r.f<=high).sort((a,b)=>a.f-b.f);
}
export function checkTransportBuild(g:Game,t:Target):Result{
 if(t.kind!=='room')return yes;
 if(t.role!==undefined&&!validTransportRole(t.type,t.role))return no('Fungsi transportasi tidak tersedia.');
 if(t.type==='lift'){
  const roles=new Set(liftShaft(g,t).map(transportRole));
  if(roles.size>1)return no('Samakan fungsi kedua rangkaian lift sebelum menyambungkannya.');
  if(t.role!==undefined&&roles.size&&!roles.has(t.role))return no('Fungsi harus mengikuti rangkaian lift yang tersambung. Buka ulang konfirmasi.');
 }
 return yes;
}
export function constructionTarget(g:Game,t:Target):Target{
 if(t.kind!=='room'||t.type!=='lift'||t.role!==undefined)return {...t};
 const shaft=liftShaft(g,t);
 return shaft.length?{...t,role:transportRole(shaft[0])}:{...t};
}
export function checkStart(g:Game,t:Target,cost=quote(t).cost,legacyPlacement=false):Result{
 const roleCheck=checkTransportBuild(g,t);if(!roleCheck.ok)return roleCheck;
 if(!legacyPlacement&&t.kind==='room'&&transitWingRoom(t))return no('Ketuk fasilitas di sayap kiri untuk membukanya.');
 if(!legacyPlacement&&t.kind==='room'&&t.f!==0){const type=roomType(t.type);if(type&&facility(type)?.groundOnly)return no('Fasilitas ini hanya dapat dibangun di lantai 1.');}
 const b=g.building;const check=t.kind==='structure'?checkStructure(b,t.x,t.f):checkRoom(b,t.type,t.x,t.f,legacyPlacement);if(!check.ok)return check;
 if(g.jobs.some(j=>targetsConflict(j.target,t)))return no('Blok telah dicadangkan oleh proyek konstruksi.');
 return g.local<cost?no('Saldo lokal tidak mencukupi.'):yes;
}
export function start(g:Game,t:Target,now:number,order:ReturnType<typeof quote>&{global?:number}=quote(t)):Result{
 const check=checkStart(g,t,order.cost);
 if(!check.ok)return check;
 g.local-=order.cost;
 g.jobs.push({id:g.nextId++,target:constructionTarget(g,t),cost:order.cost,
  ...(order.global&&{globalCost:order.global}),started:now,ends:now+order.seconds*1000});
 return yes;
}
export function checkTransitUnlock(g:Game,type:unknown):Result{
 const plot=transitPlot(type);
 if(!plot)return no('Fasilitas sayap kiri tidak tersedia.');
 const room=checkRoom(g.building,plot.type,plot.x,plot.f);
 if(!room.ok)return room;
 if(g.jobs.some(j=>targetsConflict(j.target,{kind:'room',...plot})))return no('Pembangunan fasilitas ini masih berjalan.');
 if(g.local<plot.cost)return no('Saldo lokal belum cukup untuk membuka fasilitas.');
 return yes;
}
export function unlockTransit(g:Game,type:unknown,expectedCost:unknown):Result{
 const check=checkTransitUnlock(g,type);
 if(!check.ok)return check;
 const plot=transitPlot(type)!;
 if(expectedCost!==plot.cost)return no('Harga berubah. Buka kembali konfirmasi fasilitas.');
 const result=addRoom(g.building,plot.type,plot.x,plot.f);
 if(result.ok)g.local-=plot.cost;
 return result;
}
export type DemolitionTarget=({kind:'structure'}&Cell)|({kind:'room'|'layer';type:string}&Cell);
export function checkDemolition(g:Game,target:DemolitionTarget):Result{
 const {kind,x,f}=target;
 if(kind!=='structure'){
  const room=exactRoom(g.building,x,f,target.type);
  if(!room||isTransportLayer(room.type)!==(kind==='layer'))return no('Objek pada lapis pilihan sudah tidak tersedia.');
  return yes;
 }
 const check=checkRemoveStructure(g.building,x,f);
 if(!check.ok)return check;
 if(g.jobs.some(({target:job})=>job.kind==='room'
  ?footprint(job).some(cell=>cell.x===x&&cell.f===f)
  :job.x===x&&((f>=0&&job.f===f+1)||(f<=0&&job.f===f-1))))
  return no('Struktur masih dipakai proyek konstruksi aktif. Selesaikan atau batalkan proyek dahulu.');
 return yes;
}
export function demolish(g:Game,target:DemolitionTarget):Result{
 const check=checkDemolition(g,target);
 if(!check.ok)return check;
 const {kind,x,f}=target;
 if(kind!=='structure')return removeRoom(g.building,x,f,target.type);
 const cells=g.building.cells;
 cells.splice(cells.findIndex(cell=>cell.x===x&&cell.f===f),1);
 return yes;
}
export function cancel(g:Game,id:number):Result{const i=g.jobs.findIndex(j=>j.id===id);if(i<0)return no('Proyek tidak ditemukan.');g.jobs.splice(i,1);return yes;}
export function settle(g:Game,now:number):{finished:number;failed:number}{let finished=0,failed=0;for(const j of g.jobs.slice().sort((a,b)=>a.ends-b.ends||a.id-b.id)){if(j.ends>now)continue;const t=j.target;const r=t.kind==='structure'?addStructure(g.building,t.x,t.f):addRoom(g.building,t.type,t.x,t.f,true,t.role);if(r.ok)finished++;else failed++;g.jobs.splice(g.jobs.indexOf(j),1);}return {finished,failed};}
export function landPrice(block:number){return block<=13?RULES.baseLand+(block-7)*1000:Math.round(8000*Math.pow(1.5,block-13));}
export function landQuote(g:Game,count:number){if(!Number.isInteger(count)||count<1||g.building.land+count>MAX_LAND)return null;let total=0;for(let i=1;i<=count;i++)total+=landPrice(g.building.land+i);return total;}
export function landPurchaseQuote(g:Game,count:number,permitFees?:Readonly<Record<string,number>>){
 const local=landQuote(g,count);
 if(local===null)return null;
 let global=0;
 for(let block=g.building.land+1;block<=g.building.land+count;block++)global+=permitFees?.[block]??0;
 return {local,global};
}
export function buyLand(g:Game,count:number):Result{const cost=landQuote(g,count);if(cost===null)return no('Jumlah blok perluasan tidak valid.');if(g.local<cost)return no('Saldo lokal tidak mencukupi.');for(let i=0;i<count;i++)expand(g.building);g.local-=cost;return yes;}
export function decodeGame(raw:string):Game{
 const v=JSON.parse(raw);
 if(v?.version!==2||!Number.isSafeInteger(v.local)||!Number.isSafeInteger(v.nextId)||v.nextId<1||!Array.isArray(v.jobs))
  throw Error('Format simpanan konstruksi tidak valid');
 const g=newGame(decodeBuilding(JSON.stringify(v.building)));
 g.nextId=v.nextId;
 g.local=Number.MAX_SAFE_INTEGER;
 const ids=new Set<number>();
 for(const j of v.jobs){
  const t=j?.target;
  if(!t||!['room','structure'].includes(t.kind)||!Number.isSafeInteger(j.id)||j.id<1||j.id>=g.nextId||ids.has(j.id)
   ||!Number.isSafeInteger(j.started)||!Number.isSafeInteger(j.ends)||j.ends<=j.started||!Number.isInteger(j.cost))
   throw Error('Proyek tidak valid');
  if(j.workers!==undefined&&(!Number.isInteger(j.workers)||j.workers<1||j.workers>footprint(t).length*2))
   throw Error('Proyek tidak valid');
  const quotes=j.workers===undefined?[quote(t)]:[legacyCrewQuote(t,j.workers),legacyQuote(t,j.workers)];
  if(!quotes.some(q=>j.cost===q.cost&&j.ends-j.started===q.seconds*1000))
   throw Error('Biaya/durasi proyek tidak valid');
  const check=checkStart(g,t,j.cost,true);
  if(!check.ok)throw Error(check.reason);
  ids.add(j.id);
  g.jobs.push(j);
 }
 g.local=v.local;
 return g;
}

/** Atomic single-floor range; no implicit queue or support from unfinished structures. */
export function structureRange(a:Cell,z:Cell,land:number):Cell[]{
 if(![a.x,a.f,z.x,z.f,land].every(Number.isSafeInteger)||a.f!==z.f||a.f<MIN_FLOOR||a.f>MAX_FLOOR||Math.min(a.x,z.x)<0||Math.max(a.x,z.x)>=land||land>MAX_LAND)return [];
 return Array.from({length:Math.abs(z.x-a.x)+1},(_,i)=>({x:Math.min(a.x,z.x)+i,f:a.f}));
}
export type BatchPlan={ok:true;local:number;seconds:number;jobs:Job[];nextId:number}|{ok:false;reason:string};
export function planStructureBatch(g:Game,a:Cell,z:Cell,now:number,costFactor=1,technology=0):BatchPlan{
 const cells=structureRange(a,z,g.building.land);
 if(!cells.length)return {ok:false,reason:'Pilih rentang dalam satu lantai.'};
 let local=0,seconds=0,nextId=g.nextId;
 const jobs:Job[]=[];
 for(const cell of cells){
  const target:Target={kind:'structure',...cell};
  const q=quote(target,costFactor,technology);
  const check=checkStart(g,target,q.cost);
  if(!check.ok)return {ok:false,reason:check.reason};
  local+=q.cost;
  seconds=Math.max(seconds,q.seconds);
  jobs.push({id:nextId++,target,cost:q.cost,started:now,ends:now+q.seconds*1000});
 }
 if(g.local<local)return {ok:false,reason:'Saldo lokal tidak cukup untuk seluruh rentang.'};
 return {ok:true,local,seconds,jobs,nextId};
}
export function commitStructureBatch(g:Game,p:Extract<BatchPlan,{ok:true}>){g.local-=p.local;g.jobs.push(...p.jobs);g.nextId=p.nextId;}
