import {ownCurrency,setMoneyText} from './currency-ui';
import {DEFAULT_MOBILITY,filterMobilityRoutes,type MobilityDirection,type MobilityFilter,type MobilityRoom,type MobilityDay,type MobilityRoute,type MobilityPolicy,type MobilityGroup} from './district-mobility';
import {roomType} from './catalog';
import {profile,DAY} from './economy';
import {hourAt} from './life';
import {ALWAYS_OPEN,overlappingHours,publicHourAt,trafficHoursPhase,type OpeningWindow,type PublicBuildingHours} from './building-hours';
import type {PublicTower} from './competition';
import {floorName} from './building';
import {residentName,type PeopleView} from './people';
import {civilianNpc,npcBackgroundPosition,npcSeed,staffNpc} from './npc';
import './district-traffic.css';

type Mode='normal'|'flow'|'economy';
const groups:Record<MobilityGroup,{name:string;icon:string;color:string}>={work:{name:'Bekerja',icon:'▣',color:'#537cae'},food:{name:'Makan & minum',icon:'♨',color:'#c48142'},daily:{name:'Kebutuhan harian',icon:'▤',color:'#71974d'},health:{name:'Kesehatan',icon:'✚',color:'#c66b6b'},services:{name:'Layanan',icon:'✦',color:'#45989e'},leisure:{name:'Hiburan',icon:'♪',color:'#9474ba'},shopping:{name:'Belanja',icon:'◇',color:'#769650'},luxury:{name:'Kemewahan',icon:'✧',color:'#b5994b'}};
const fmt=(n:number)=>n.toLocaleString('id-ID');
const make=<K extends keyof HTMLElementTagNameMap>(tag:K,cls='',text='')=>{const e=document.createElement(tag);e.className=cls;setMoneyText(e,text);return e;};
const btn=(text:string,action:()=>void,cls='')=>{const b=make('button',cls,text);b.type='button';b.onclick=action;return b;};
const key=(r:MobilityRoute)=>JSON.stringify([r.from,r.to,r.group]);
function freshPreferences(scope:string,own:string,mode:Mode='normal'){
 return {scope,mode,day:null as number|null,tower:own,selected:null as string|null,follow:false,
  activity:'work' as MobilityFilter['activity'],direction:'incoming' as MobilityDirection,category:undefined as MobilityFilter['category']};
}
let preference=freshPreferences('','');
export function focusDistrictFlows(scope:string,own:string){
 if(preference.scope!==scope)preference=freshPreferences(scope,own,'flow');
 else if(preference.mode==='normal')preference.mode='flow';
}
export function sampleRoutes(routes:MobilityRoute[],limit:number):MobilityRoute[]{
 const cross=routes.filter(r=>r.from!==r.to&&r.count>0);if(!cross.length||limit<=0)return [];
 const sorted=[...cross].sort((a,b)=>b.count-a.count||key(a).localeCompare(key(b)));const selected=sorted.slice(0,limit),samples=[...selected],shown=selected.map(()=>1);
 // Weighted representatives, capped by the actual event count of each route.
 while(samples.length<limit){let best=-1,score=-1;for(let i=0;i<selected.length;i++){if(shown[i]>=selected[i].count)continue;const w=Math.sqrt(selected[i].count)/(shown[i]+1);if(w>score){best=i;score=w;}}if(best<0)break;shown[best]++;samples.push(selected[best]);}return samples;
}
interface Point{x:number;y:number}
interface TrafficInput{host:HTMLElement;scene:HTMLElement;street:HTMLElement;strip:HTMLElement;spriteSize:number;towers:PublicTower[];history:MobilityDay[];ambient?:MobilityRoute[];policy?:MobilityPolicy;own:string;scope:string;now:number;nextAt?:number;dayLengthMs?:number;door:(t:PublicTower)=>Point|null;inspect:(t:PublicTower)=>void;showMap:()=>void;online:boolean;people?:PeopleView}
export function mountDistrictTraffic(input:TrafficInput){
 const {host,scene,street,strip,spriteSize,towers,history,own,scope,door,inspect,online}=input,policy=input.policy??DEFAULT_MOBILITY;
 if(preference.scope!==scope)preference=freshPreferences(scope,own);
 const pref=preference;const towerMap=new Map(towers.map(t=>[t.id,t]));if(pref.tower&&!towerMap.has(pref.tower)){pref.tower=own;pref.direction='incoming';}
 const previous=host.querySelector('.traffic-route-list');
 const scroll=previous?.scrollTop??0;
 const focused=host.contains(document.activeElement)?document.activeElement as HTMLElement:undefined;
 const controls=make('div','traffic-tools');const panel=make('section','traffic-panel');panel.id='districtTrafficPanel';
 const layer=make('div','traffic-layer');scene.append(layer);host.replaceChildren(controls,panel);
 const activeHistory=policy.enabled?history:[];
 controls.hidden=!online||!policy.enabled;
 const current=activeHistory.at(-1);let day=activeHistory.find(d=>d.at===pref.day)??current;const modeButtons:HTMLButtonElement[]=[];
 const select=make('select','traffic-select');
 select.setAttribute('aria-label','Periode mobilitas');select.dataset.trafficFilter='period';
 for(const d of [...activeHistory].reverse()){
  const option=make('option','',d===current?'Hari virtual terakhir':`H-${Math.round((current!.at-d.at)/DAY)+1}`);
  option.value=String(d.at);select.append(option);
 }
 if(day)select.value=String(day.at);
 select.onchange=()=>selectDay(Number(select.value));
 const modes=make('div','traffic-modes');
 for(const [id,label] of [['flow','Arus NPC'],['economy','Arus ekonomi']] as [Mode,string][]){
  const b=btn(label,()=>{
   if(pref.mode!==id){pref.mode=id;resetSelection();render();}

  });
  b.dataset.trafficFilter=id;b.setAttribute('aria-controls',panel.id);
  modeButtons.push(b);modes.append(b);
 }
 controls.append(modes,select);
 let svg:SVGSVGElement|null=null;let agents:{route:MobilityRoute;el:HTMLButtonElement;sprite:HTMLElement;index:number;character:number;point:Point|null;phase:string;clock?:PublicBuildingHours;windows:readonly OpeningWindow[];standby:boolean}[]=[];let raf=0;let reducedTimer=0;let disposed=false;let info:HTMLElement|null=null;let tracking:HTMLButtonElement|null=null;const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
 const positions=new Map<string,Point>();let layoutWidth=0,layoutHeight=0;const measure=()=>{positions.clear();for(const t of towers){const p=door(t);if(p)positions.set(t.id,p);}layoutWidth=scene.clientWidth;layoutHeight=scene.clientHeight;};const point=(r:MobilityRoute,side:'from'|'to')=>positions.get(r[side])??null;
 const valid=(r:MobilityRoute)=>{const t=towerMap.get(r.to);return !!t&&!!towerMap.get(r.from)&&t.rooms.some(x=>x.active&&x.type===r.sample.type&&x.f===r.sample.f&&x.x===r.sample.x);};
 const currentRoutes=()=>day?.routes.filter(r=>towerMap.has(r.from)&&towerMap.has(r.to))??[];
 const filter=():MobilityFilter=>({
  tower:pref.tower||null,direction:pref.direction,activity:pref.mode==='economy'?'shopping':pref.activity,
  category:pref.mode==='economy'||pref.activity==='shopping'?pref.category:undefined,
 });
 const filteredRoutes=()=>pref.mode==='normal'?currentRoutes():filterMobilityRoutes(currentRoutes(),filter());
 const count=(routes:MobilityRoute[])=>routes.reduce((n,r)=>n+r.count,0);
 const unit=(group:MobilityGroup)=>group==='work'?'pegawai':'kunjungan';
 const routeName=(r:MobilityRoute)=>`${towerMap.get(r.from)!.identity.name} → ${towerMap.get(r.to)!.identity.name}`;
 const roomName=(r:MobilityRoom)=>`${roomType(r.type)?.name??r.type} · ${floorName(r.f)} · Blok ${r.x+1}`;
 const findNames=(r:MobilityRoute,room:MobilityRoom)=>r.group==='work'&&r.to===own
  ?(input.people?.shops.find(s=>s.room.x===room.x&&s.room.f===room.f&&s.room.type===room.type)?.staff??[])
   .filter(p=>p.building===r.from).map(p=>residentName(p.id))
  :[];
 const showOnMap=(r:MobilityRoute,side?:'from'|'to')=>{
  input.showMap();
  const a=point(r,'from'),b=point(r,'to');
  if(a&&b&&!side&&Math.abs(a.x-b.x)<=strip.clientWidth*.78){
   strip.scrollLeft=(a.x+b.x-strip.clientWidth)/2;
  }else{
   const tower=towerMap.get(side==='from'?r.from:r.to);
   const plot=tower&&scene.querySelector<HTMLElement>(`[data-slot="${tower.slot}"]`);
   if(plot)strip.scrollLeft=plot.offsetLeft+(plot.offsetWidth-strip.clientWidth)/2;
  }
  strip.scrollIntoView({block:'nearest'});
 };
 const setSelected=(r:MobilityRoute)=>{
  pref.selected=key(r);pref.follow=false;
  updateSelection();drawRoutes();
  if(pref.mode!=='normal'&&info&&!info.hidden)info.scrollIntoView({block:'nearest'});
 };
 const updateSelection=()=>{
  const r=currentRoutes().find(r=>key(r)===pref.selected);
  for(const control of panel.querySelectorAll<HTMLButtonElement>('[data-traffic-route]'))
   control.setAttribute('aria-pressed',String(control.dataset.trafficRoute===pref.selected));
  for(const plot of scene.querySelectorAll<HTMLElement>('[data-slot]')){
   const from=r&&towerMap.get(r.from),to=r&&towerMap.get(r.to);
   plot.classList.toggle('traffic-highlight',!!(from&&String(from.slot)===plot.dataset.slot||to&&String(to.slot)===plot.dataset.slot));
  }
  if(!info)return;
  info.replaceChildren();
  if(!r){info.hidden=true;tracking=null;panel.classList.remove('has-route');return;}
  info.hidden=false;panel.hidden=false;panel.classList.add('has-route');
  const to=towerMap.get(r.to)!;
  const g=groups[r.group],head=make('div','traffic-info-head');
  const close=btn('×',()=>{pref.selected=null;pref.follow=false;updateSelection();drawRoutes();if(pref.mode==='normal')panel.hidden=true;},'traffic-close');
  close.setAttribute('aria-label','Tutup rincian rute');
  head.append(make('strong','',`${g.icon} ${g.name}`),close);
  info.append(head,make('h3','traffic-route-name',routeName(r)),
   make('p','',`${fmt(r.count)} ${unit(r.group)}${r.group==='work'?'':` · ${ownCurrency().code} ${fmt(r.value)} omzet`}`));
  const actions=make('div','traffic-info-actions');
  actions.append(btn('Lihat rute di peta',()=>showOnMap(r)));
  if(r.from!==r.to)actions.append(btn('Ke asal',()=>showOnMap(r,'from')),btn('Ke tujuan',()=>showOnMap(r,'to')));
  tracking=btn(pref.follow?'Berhenti mengikuti':'Ikuti NPC',()=>{
   pref.follow=!pref.follow;tracking!.textContent=pref.follow?'Berhenti mengikuti':'Ikuti NPC';
   if(pref.follow)showOnMap(r,'from');
  });
  tracking.disabled=reduced||day!==current||r.from===r.to||!valid(r)||!agents.some(a=>key(a.route)===key(r));
  if(!tracking.disabled)actions.append(tracking);
  actions.append(btn('Buka gedung tujuan',()=>inspect(to)));info.append(actions);
  if(r.destinations?.length){
   const heading=make('h4','',r.group==='work'?'Tempat kerja':'Tujuan belanja');
   const rooms=make('ul','traffic-destinations');
   for(const dest of r.destinations){
    const row=make('li');
    row.append(make('strong','',roomName(dest.room)),make('span','',`${fmt(dest.count)} ${unit(r.group)}${r.group==='work'?'':` · ${ownCurrency().code} ${fmt(dest.value)}`}`));
    rooms.append(row);
   }
   info.append(heading,rooms);
  }else{
   info.append(make('p','traffic-muted',`Riwayat ini menyimpan contoh tujuan ${roomName(r.sample)}. Rincian per toko tersedia untuk hari yang dicatat setelah pembaruan.`));
  }
  const currentStaff=r.group==='work'&&r.to===own?input.people?.shops.flatMap(s=>{
   const names=findNames(r,s.room);
   return names.length?[{room:s.room,names}]:[];
  }):undefined;
  if(currentStaff?.length){
   const list=make('ul','traffic-destinations');
   for(const {room,names} of currentStaff){
    const row=make('li');row.append(make('strong','',roomName(room)),make('span','',names.join(', ')));list.append(row);
   }
   info.append(make('h4','','Pegawai saat ini di gedung sendiri'),list);
  }
  const note=r.group==='work'?(r.destinations?(r.estimatedWork?`${fmt(r.estimatedWork)} asal pegawai diperkirakan.`:'Dihitung dari penempatan kerja pada hari itu.'):'Asal pegawai pada riwayat ini mungkin diperkirakan.')
   :r.observed?.count===r.count?'Asal warga tercatat dari transaksi yang berhasil.'
    :r.observed?.count?`${fmt(r.observed.count)} asal tercatat · ${fmt(r.count-r.observed.count)} diperkirakan.`
    :'Kunjungan dihitung dari transaksi. Asal gedung diperkirakan dari pola belanja distrik.';
  info.append(make('small','traffic-muted',note));
 };
 function drawRoutes(){svg?.remove();svg=null;if(pref.mode==='normal'&&!pref.selected)return;const ns='http://www.w3.org/2000/svg';svg=document.createElementNS(ns,'svg');svg.classList.add('traffic-lines');svg.setAttribute('aria-hidden','true');const routes=filteredRoutes().filter(r=>r.from!==r.to&&point(r,'from')&&point(r,'to')&&(pref.mode!=='economy'||r.value>0));const chosen=routes.find(r=>key(r)===pref.selected);const ranked=[...routes].sort((a,b)=>(pref.mode==='economy'?b.value-a.value:b.count-a.count)).slice(0,12);const show=pref.mode==='normal'?(chosen?[chosen]:[]):chosen&&!ranked.includes(chosen)?[...ranked.slice(0,11),chosen]:ranked;const streetY=street.offsetTop;show.forEach((r,i)=>{const a=point(r,'from')!,b=point(r,'to')!,y=streetY+9+i%4*7,g=groups[r.group];const selected=key(r)===pref.selected;const path=document.createElementNS(ns,'path');path.setAttribute('d',`M${a.x} ${a.y} V${y} H${b.x} V${b.y}`);path.setAttribute('stroke',g.color);path.setAttribute('stroke-width',selected?'3':'1.7');path.setAttribute('stroke-dasharray',selected?'':'5 4');path.setAttribute('opacity',selected?'1':'.72');path.setAttribute('fill','none');svg!.append(path);const arrow=document.createElementNS(ns,'path');const mid=(a.x+b.x)/2,dir=Math.sign(b.x-a.x)||1;arrow.setAttribute('d',`M${mid-5*dir} ${y-4} L${mid+4*dir} ${y} L${mid-5*dir} ${y+4} Z`);arrow.setAttribute('fill',g.color);svg!.append(arrow);const t=document.createElementNS(ns,'text');t.setAttribute('x',String(mid));t.setAttribute('y',String(y-5));t.setAttribute('text-anchor','middle');t.setAttribute('fill','#fff7e2');t.setAttribute('stroke','#343b3b');t.setAttribute('stroke-width','2');t.setAttribute('paint-order','stroke');t.textContent=pref.mode==='economy'?`${ownCurrency().code} ${fmt(r.value)}`:fmt(r.count);svg!.append(t);});layer.prepend(svg);}
 function scheduleFrame(){
  if(reduced)reducedTimer=window.setTimeout(animate,1000);
  else raf=requestAnimationFrame(animate);
 }
 function animate(){
  if(disposed||!strip.isConnected||strip.closest<HTMLElement>('#worldOverlay')?.hidden){disposed=true;return;}
  if(document.hidden){scheduleFrame();return;}
  if(scene.clientWidth!==layoutWidth||scene.clientHeight!==layoutHeight){measure();drawRoutes();}
  const now=Date.now(),sec=now/1000,streetY=street.offsetTop;
  const districtHour=input.nextAt?hourAt(input.nextAt,now,input.dayLengthMs??DAY):((now%DAY)+DAY)%DAY/DAY*24;
  let tracked=false;
  for(const a of agents){
   const from=point(a.route,'from'),to=point(a.route,'to');
   const hour=a.clock?publicHourAt(a.clock,now):districtHour;
   const work=a.route.group==='work';
   const phase=hour===undefined?undefined:trafficHoursPhase(a.windows,hour,work,a.standby);
   if(!from||!to||!phase){a.el.style.visibility='hidden';a.point=null;continue;}
   const duration=Math.max(3,Math.min(19,Math.abs(to.x-from.x)/40+2));
   const lane=streetY+(9+(a.index%3)*4)*spriteSize/32;
   const wait=8+(a.index*17)%11;
   const cycle=work?duration+5:2*duration+wait;
   let elapsed=((sec+a.index*13.37)%cycle+cycle)%cycle;
   let returning=phase==='return';
   if(reduced)elapsed=duration/2;
   else if(work||phase==='return'){
    if(elapsed>=duration){a.el.style.visibility='hidden';a.point=null;continue;}
   }else{
    if(elapsed>=duration&&elapsed<duration+wait){a.el.style.visibility='hidden';a.point=null;continue;}
    returning=elapsed>=duration+wait;
    if(returning)elapsed-=duration+wait;
   }
   const start=returning?to:from,end=returning?from:to;
   const t=Math.max(0,Math.min(1,elapsed/duration)),f=.15;
   let x:number,y:number;
   if(t<f){x=start.x;y=start.y+(lane-start.y)*t/f;}
   else if(t>1-f){x=end.x;y=lane+(end.y-lane)*(t-1+f)/f;}
   else{x=start.x+(end.x-start.x)*(t-f)/(1-2*f);y=lane;}
   a.point={x,y};
   const newPhase=returning?'Pulang':'Berangkat';
   if(a.phase!==newPhase||!a.el.hasAttribute('aria-label')){
    a.phase=newPhase;
    a.el.setAttribute('aria-label',`${a.phase} · ${groups[a.route.group].name} · ${towerMap.get(returning?a.route.from:a.route.to)?.identity.name}`);
   }
   a.el.style.visibility='visible';
   a.el.style.transform=`translate(${Math.round(x-spriteSize/2)}px,${Math.round(y-spriteSize)}px)`;
   a.sprite.style.backgroundPosition=reduced?npcBackgroundPosition(a.character,'front',spriteSize):
    npcBackgroundPosition(a.character,end.x<start.x?'left':'right',spriteSize,Math.floor(sec*7));
   const selected=key(a.route)===pref.selected;
   a.el.classList.toggle('traffic-selected',selected);
   if(pref.follow&&selected&&!tracked){tracked=true;strip.scrollLeft=Math.max(0,x-strip.clientWidth/2);}
  }
  scheduleFrame();
 }
 function resetSelection(){pref.selected=null;pref.follow=false;}
 function selectDay(at:number,focus=false){
  if(!current)return;
  pref.day=at===current.at?null:at;
  day=activeHistory.find(d=>d.at===at)??current;
  select.value=String(day.at);
  resetSelection();render();
  if(focus)panel.querySelector<HTMLElement>(`[data-traffic-filter="day-${at}"]`)?.focus({preventScroll:true});
 }
 function updateFilters(action:()=>void,id:string){
  action();resetSelection();render();
  [...panel.querySelectorAll<HTMLElement>('[data-traffic-filter]')].find(e=>e.dataset.trafficFilter===id)?.focus({preventScroll:true});
 }
 function dashboard(routes:MobilityRoute[]){
  const f=filter();
  const controls=make('div','traffic-filters');
  const scopeSelect=make('select','traffic-select');
  scopeSelect.setAttribute('aria-label','Cakupan arus NPC');scopeSelect.dataset.trafficFilter='scope';
  const option=(text:string,id:string)=>{const o=make('option','',text);o.value=id;return o;};
  for(const t of towers)scopeSelect.append(option(t.id===own?`${t.identity.name} · Gedung saya`:t.identity.name,t.id));
  scopeSelect.append(option('Seluruh distrik',''));scopeSelect.value=pref.tower;
  scopeSelect.onchange=()=>updateFilters(()=>{
   pref.tower=scopeSelect.value;pref.direction=pref.tower?'incoming':'cross';
  },'scope');
  const toggles=<T extends string>(name:string,choices:ReadonlyArray<readonly [T,string]>,value:T,apply:(id:T)=>void)=>{
   const bar=make('div','traffic-filter-buttons');bar.setAttribute('role','group');bar.setAttribute('aria-label',name);
   for(const [id,label] of choices){
    const control=btn(label,()=>updateFilters(()=>apply(id),id));
    control.dataset.trafficFilter=id;control.setAttribute('aria-pressed',String(id===value));bar.append(control);
   }
   return bar;
  };
  const directions:ReadonlyArray<readonly [MobilityDirection,string]>=pref.tower
   ?[['incoming','Masuk'],['outgoing','Keluar'],['internal','Internal'],['all','Semua']]
   :[['cross','Antargedung'],['internal','Internal'],['all','Semua']];
  controls.append(scopeSelect,toggles('Arah perjalanan',directions,pref.direction,id=>{pref.direction=id;}));
  if(pref.mode!=='economy')controls.append(toggles('Tujuan perjalanan',[['work','Kerja'],['shopping','Belanja']] as const,
   pref.activity,id=>{pref.activity=id;}));
  if(f.activity==='shopping'){
   const category=make('select','traffic-select');
   category.setAttribute('aria-label','Kategori kunjungan');category.dataset.trafficFilter='category';
   category.append(option('Semua kategori',''));
   for(const [code,g] of Object.entries(groups))if(code!=='work')category.append(option(g.name,code));
   category.value=pref.category??'';
   category.onchange=()=>updateFilters(()=>{pref.category=(category.value||undefined) as MobilityFilter['category'];},'category');
   controls.append(category);
  }
  panel.append(make('h2','',pref.mode==='economy'?'Arus ekonomi':'Arus NPC'),controls);
  const metrics=make('div','traffic-metrics');
  const grouping=filterMobilityRoutes(currentRoutes(),{...f,direction:'all'});
  const measure=(rows:MobilityRoute[])=>pref.mode==='economy'?rows.reduce((n,r)=>n+r.value,0):count(rows);
  const format=(n:number)=>pref.mode==='economy'?`${ownCurrency().code} ${fmt(n)}`:fmt(n);
  for(const [direction,caption] of directions.filter(([d])=>d!=='all')){
   const metric=make('div');
   metric.append(make('small','',caption),make('strong','',format(measure(filterMobilityRoutes(grouping,{...f,direction})))));
   metrics.append(metric);
  }
  panel.append(metrics);
  const dailyLabel=f.activity==='work'?'pegawai':'kunjungan';
  const trend=make('section','traffic-trend');
  trend.append(make('h3','','Tren 7 hari'));
  const chart=make('div','traffic-chart');
  const byDay=new Map(activeHistory.map(d=>[Math.round((current!.at-d.at)/DAY),d]));
  const points=Array.from({length:7},(_,i)=>{
   const offset=6-i,point=byDay.get(offset);
   const applicable=point?.routes.filter(r=>towerMap.has(r.from)&&towerMap.has(r.to));
   return {offset,point,value:applicable?measure(filterMobilityRoutes(applicable,f)):null};
  });
  const max=Math.max(1,...points.map(p=>p.value??0));
  for(const {offset,point,value} of points){
   const short=offset===0?'H-1':`H-${offset+1}`;
   const control=btn('',()=>{if(point)selectDay(point.at,true);},'traffic-day');
   control.disabled=!point;
   const name=offset===0?'Hari virtual terakhir':`${offset+1} hari sebelum hari berjalan`;
   control.setAttribute('aria-label',value===null?`${name} · belum ada data`:`${name} · ${format(value)}${pref.mode==='economy'?'':` ${dailyLabel}`}`);
   control.setAttribute('aria-pressed',String(!!point&&point.at===day?.at));
   if(point)control.dataset.trafficFilter='day-'+point.at;
   const track=make('span','traffic-day-track');
   if(value!==null){const fill=make('span');fill.style.height=`${Math.max(value?5:0,value/max*100)}%`;track.append(fill);}
   control.append(make('strong','',value===null?'—':format(value)),track,make('small','',short));
   chart.append(control);
  }
  trend.append(chart);
  panel.append(trend);
  const body=make('div','traffic-result');
  const listSide=make('section','traffic-route-side');
  listSide.append(make('h3','',`Rute · ${format(measure(routes))}${pref.mode==='economy'?'':` ${dailyLabel}`}`));
  const list=make('div','traffic-route-list');
  const ranked=[...routes].sort((a,b)=>measure([b])-measure([a])||routeName(a).localeCompare(routeName(b),'id-ID'));
  const largest=Math.max(1,ranked[0]?measure([ranked[0]]):1);
  for(const r of ranked){
   const item=btn('',()=>setSelected(r),'traffic-route');
   item.dataset.trafficRoute=key(r);
   item.style.setProperty('--route-progress',measure([r])/largest*100+'%');
   const text=make('span');
   text.append(make('strong','',routeName(r)),make('small','',groups[r.group].name));
   item.append(text,make('strong','',pref.mode==='economy'?format(r.value):`${fmt(r.count)} ${unit(r.group)}`));
   list.append(item);
  }
  if(!ranked.length)list.append(make('p','traffic-empty','Belum ada rute pada pilihan ini.'));
  listSide.append(list);body.append(listSide,info!);panel.append(body);
 }

 function render(){
 cancelAnimationFrame(raf);clearTimeout(reducedTimer);measure();disposed=false;layer.replaceChildren();svg=null;agents=[];
 modeButtons.forEach((b,i)=>b.setAttribute('aria-pressed',String(['flow','economy'][i]===pref.mode)));
 select.hidden=pref.mode==='normal'||!day;
 panel.dataset.mode=pref.mode;
 panel.replaceChildren();
 panel.hidden=!online||!policy.enabled||pref.mode==='normal'&&!pref.selected;
 const ambient=pref.mode==='normal'?input.ambient??[]:[];
 if(!online||!policy.enabled||!day&&!ambient.length){
  if(!panel.hidden)panel.append(make('h2','','Arus NPC'),make('p','traffic-empty','Menunggu penyelesaian hari virtual berikutnya untuk mencatat perjalanan.'));
  return;
 }
 const routes=filteredRoutes();
 const currentRoutes=[...(day===current?routes:[]),...ambient];
 const sample=sampleRoutes(currentRoutes.filter(r=>valid(r)&&!!point(r,'from')&&!!point(r,'to')),
  Math.min(40,Math.ceil(Math.min(24,Math.sqrt(currentRoutes.reduce((n,r)=>n+(r.from!==r.to?r.count:0),0))*2)*policy.density)));
 for(const [index,route] of sample.entries()){
  const tower=towerMap.get(route.to)!;
  const room=tower.rooms.find(x=>x.type===route.sample.type&&x.f===route.sample.f&&x.x===route.sample.x);
  const type=roomType(route.sample.type);
  if(!room||!type)continue;
  const clock=tower.publicHours;
  const windows=room.serviceHours?.windows??overlappingHours(clock?.hours??ALWAYS_OPEN,profile(type));
  const el=btn('',()=>{
   if(ambient.includes(route)){inspect(tower);return;}
   setSelected(route);
   if(!host.closest('dialog[open]'))host.dispatchEvent(new Event('plaza:show-flows',{bubbles:true}));
  },'traffic-agent');
  el.style.visibility='hidden';
  el.style.setProperty('--traffic-color',groups[route.group].color);
  el.style.setProperty('--traffic-sprite-size',spriteSize+'px');
  const sprite=make('span','traffic-sprite'),bubble=make('span','traffic-bubble',groups[route.group].icon);
  el.append(sprite,bubble);layer.append(el);
  const character=route.group==='work'?staffNpc(type,npcSeed(route.sample)+index):civilianNpc(index);
  agents.push({route,el,sprite,index,character,point:null,phase:'',clock,windows,standby:!!room.serviceHours?.standby});
 }
 if(pref.selected&&!routes.some(r=>key(r)===pref.selected)){pref.selected=null;pref.follow=false;}if(day!==current)pref.follow=false;
 info=make('section','traffic-info');info.setAttribute('aria-label','Rincian rute');
 if(pref.mode!=='normal')dashboard(routes);
 else panel.append(info);
 updateSelection();drawRoutes();
 if(agents.length)scheduleFrame();
 }
 requestAnimationFrame(()=>{
  if(!strip.isConnected)return;
  render();
  const list=panel.querySelector('.traffic-route-list');
  if(list)list.scrollTop=scroll;
  if(focused)for(const e of host.querySelectorAll<HTMLElement>('[data-traffic-filter],[data-traffic-route]')){
   if(focused.dataset.trafficFilter?e.dataset.trafficFilter===focused.dataset.trafficFilter:e.dataset.trafficRoute&&e.dataset.trafficRoute===focused.dataset.trafficRoute){
    e.focus({preventScroll:true});break;
   }
  }
 });
}
