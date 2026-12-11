import {avatar,showPublicProfile} from './player-identity-ui';
import {districtImage} from './immersion-ui';
import {gameIcon,type GameIcon} from './building-ui';
import type {NeighborActivity} from './district-mobility';
import {localMoney} from './currency-ui';
import {shopButton,shopNode} from './storefront-ui';
import {publicHoursBadge,updatePublicHoursBadge} from './public-hours-ui';
import type {PublicTower} from './competition';
import type {Projection} from './world';
import './district-neighbors-ui.css';

type Actions={visit:(tower:PublicTower)=>void;transfer:(id:string)=>void;block:(id:string,blocked:boolean)=>void;flows:()=>void;jobs:()=>void};
const fmt=(value:number)=>value.toLocaleString('id-ID');
const clock=(hour:number)=>String(hour).padStart(2,'0')+'.00';

function routeActivity(label:string,activity:NeighborActivity){
 const section=shopNode('div',undefined,'neighbor-route-direction');
 section.append(shopNode('strong',label));
 const list=shopNode('dl',undefined,'neighbor-route-metrics');
 const metric=(icon:GameIcon,label:string,value:number)=>{
  const item=shopNode('div'),name=shopNode('dt',label);
  name.prepend(gameIcon(icon));
  item.append(name,shopNode('dd',fmt(value)));list.append(item);
 };
 metric('operator','Pekerja tercatat',activity.workers);
 metric('market','Pembelian tercatat',activity.transactions);
 section.append(list);
 if(activity.peak){
  const [from,to]=activity.peak;
  const text=`Jam ramai belanja ${clock(from)}–${clock(to)}`;
  const tied=activity.tiedPeaks?` · +${activity.tiedPeaks} rentang setara`:'';
  const hours=shopNode('small',text+tied,'neighbor-route-hours');hours.prepend(gameIcon('clock'));
  section.append(hours);
 }else if(activity.transactions){
  section.append(shopNode('small','Jam belanja belum tercatat.','neighbor-route-coverage'));
 }
 if(activity.timed>0&&activity.timed<activity.transactions){
  section.append(shopNode('small',`Jam tercatat pada ${fmt(activity.timed)} dari ${fmt(activity.transactions)} transaksi.`,'neighbor-route-coverage'));
 }
 return section;
}

export function renderDistrictNeighbors(root:HTMLElement,view:Projection,actions:Actions){
 const me=view.me!,district=view.districts[me.district];
 const overview=shopNode('header',undefined,'neighbor-district');
 const summary=shopNode('div');
 summary.append(shopNode('h3',district.name),shopNode('small',`1 G = ${localMoney(view.rate)}`));
 overview.append(districtImage('logo',me.district),summary);
 const list=shopNode('ul',undefined,'neighbor-grid');
 const towers=new Map((view.competition?.towers??[]).map(tower=>[tower.id,tower]));
 const blocked=new Set(view.blocked?.map(player=>player.id));
 const neighbors=view.neighbors.filter(neighbor=>neighbor.id!==me.id).sort((a,b)=>a.slot-b.slot);
 root.replaceChildren(overview);
 const routes=view.neighborRoutes;
 const header=shopNode('header',undefined,'neighbor-route-header');
 const title=shopNode('div');
 title.append(shopNode('h3','Rute Tetangga'));
 if(routes){
  const outgoing=me.buildingPermit==='housing';
  const totals=neighbors.filter(neighbor=>!blocked.has(neighbor.id)).reduce((total,neighbor)=>{
   const pair=routes.neighbors[neighbor.id],direction=outgoing?pair?.outgoing:pair?.incoming;
   total.workers+=direction?.workers??0;
   total.transactions+=direction?.transactions??0;
   return total;
  },{workers:0,transactions:0});
  if(totals.workers||totals.transactions){
   title.append(shopNode('small',outgoing
    ?`${fmt(totals.workers)} warga bekerja di tetangga · ${fmt(totals.transactions)} pembelian di tetangga`
    :`${fmt(totals.workers)} pekerja dari tetangga · ${fmt(totals.transactions)} pembelian warga tetangga`));
  }
  title.append(shopNode('small','Laporan terakhir'));
 }
 header.append(title);
 if(view.mobilityPolicy?.enabled&&routes){
  const flows=shopButton('Peta arus',actions.flows,'neighbor-flows');
  flows.id='neighbor-flows';
  flows.prepend(gameIcon('overview'));header.append(flows);
 }
 root.append(header);
 if(!view.mobilityPolicy?.enabled)root.append(shopNode('p','Pencatatan rute distrik sedang nonaktif.','neighbor-route-note'));
 else if(!routes)root.append(shopNode('p','Rute tercatat akan tampil setelah penutupan hari virtual.','neighbor-route-note'));
 else if(!neighbors.some(n=>routes.neighbors[n.id]))root.append(shopNode('p','Belum ada warga yang tercatat bekerja atau berbelanja antargedung pada laporan terakhir.','neighbor-route-note'));
 if(view.jobMarket&&neighbors.length){
  const jobs=shopButton(me.buildingPermit==='housing'?'Cari lowongan untuk penghuni':'Kelola lowongan gerai',actions.jobs,'neighbor-jobs secondary');
  jobs.id='neighbor-jobs';
  jobs.prepend(gameIcon('openings'));
  root.append(jobs);
 }
 if(!neighbors.length){root.append(shopNode('p','Belum ada tetangga aktif di distrik ini.','manage-note'));return;}
 for(const n of neighbors){
  const card=shopNode('li',undefined,'neighbor-card');
  const isBlocked=blocked.has(n.id);
  const transferAllowed=!isBlocked&&(!view.transferTargets||view.transferTargets.includes(n.id));
  const profile=shopButton('',()=>showPublicProfile(n.playerProfile,n.identity.name,
   `${district.name} · Lahan ${n.slot+1} · ${fmt(n.height)} lantai · ${fmt(n.population)} jiwa`,[
    ...(transferAllowed?[{label:'Transfer Lokal',run:()=>actions.transfer(n.id)}]:[]),
    {label:isBlocked?'Buka blokir':'Blokir',run:()=>actions.block(n.id,isBlocked),secondary:true},
   ],n.id),'neighbor-profile');
  profile.id=`neighbor-profile-${n.id}`;
  profile.setAttribute('aria-label',`Lihat profil ${n.identity.name}`);
  profile.setAttribute('aria-haspopup','dialog');
  const identity=shopNode('span',undefined,'neighbor-identity');
  identity.append(shopNode('strong',n.identity.name),shopNode('small',`Lahan ${n.slot+1} · ${fmt(n.height)} lantai · ${fmt(n.population)} jiwa`));
  if(isBlocked)identity.append(shopNode('small','Diblokir','neighbor-blocked'));
  const hours=publicHoursBadge();
  hours.dataset.neighborHours=n.id;
  identity.append(hours);
  profile.append(avatar(n.playerProfile,'small',n.id),identity);
  const tower=towers.get(n.id);
  const visit=shopButton('',()=>{if(tower)actions.visit(tower);},'neighbor-visit labelled-action');
  visit.append(gameIcon('visitTower'),shopNode('span','Kunjungi'));
  visit.id=`neighbor-visit-${n.id}`;
  visit.dataset.towerName=n.identity.name;
  visit.setAttribute('aria-label',`Kunjungi ${n.identity.name}`);
  visit.disabled=!tower;
  card.append(profile,visit);
  const routesToNeighbor=routes?.neighbors[n.id];
  if(routesToNeighbor&&!isBlocked){
   const routePanel=shopNode('section',undefined,'neighbor-routes');
   routePanel.setAttribute('aria-label',`Rute dengan ${n.identity.name}`);
   if(routesToNeighbor.outgoing)routePanel.append(routeActivity('Warga Anda → Tetangga',routesToNeighbor.outgoing));
   if(routesToNeighbor.incoming)routePanel.append(routeActivity('Warga tetangga → Anda',routesToNeighbor.incoming));
   card.append(routePanel);
  }
  list.append(card);
 }
 root.append(list);
 updateDistrictNeighborHours(root,view,Date.now());
}
export function updateDistrictNeighborHours(root:HTMLElement,view:Projection,now:number){
 const towers=new Map((view.competition?.towers??[]).map(tower=>[tower.id,tower]));
 for(const badge of root.querySelectorAll<HTMLElement>('[data-neighbor-hours]')){
  const id=badge.dataset.neighborHours!;
  const state=updatePublicHoursBadge(badge,towers.get(id)?.publicHours,now);
  const visit=document.getElementById('neighbor-visit-'+id);
  const name=visit?.dataset.towerName;
  if(!visit||!name)continue;
  const label=state==='closed'?'Lihat gedung':'Kunjungi';
  const caption=visit.lastElementChild;
  if(caption&&caption.textContent!==label)caption.textContent=label;
  const accessibleLabel=state==='closed'?label+' '+name+' · Tutup untuk umum':label+' '+name;
  if(visit.getAttribute('aria-label')!==accessibleLabel)visit.setAttribute('aria-label',accessibleLabel);
 }
}
