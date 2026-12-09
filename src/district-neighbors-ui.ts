import {avatar,showPublicProfile} from './player-identity-ui';
import {districtImage} from './immersion-ui';
import {localMoney} from './currency-ui';
import {shopButton,shopNode} from './storefront-ui';
import {publicHoursBadge,updatePublicHoursBadge} from './public-hours-ui';
import type {PublicTower} from './competition';
import type {Projection} from './world';
import './district-neighbors-ui.css';

type Actions={visit:(tower:PublicTower)=>void;transfer:(id:string)=>void;block:(id:string,blocked:boolean)=>void};
const fmt=(value:number)=>value.toLocaleString('id-ID');

export function renderDistrictNeighbors(root:HTMLElement,view:Projection,actions:Actions){
 const me=view.me!,district=view.districts[me.district];
 const overview=shopNode('header',undefined,'neighbor-district');
 const summary=shopNode('div');
 summary.append(shopNode('h3',district.name),shopNode('small',`Pekerja tersedia ${fmt(view.workers.available)} / ${fmt(view.workers.capacity)} · 1 G = ${localMoney(view.rate)}`));
 overview.append(districtImage('logo',me.district),summary);
 const list=shopNode('ul',undefined,'neighbor-grid');
 const towers=new Map((view.competition?.towers??[]).map(tower=>[tower.id,tower]));
 const blocked=new Set(view.blocked?.map(player=>player.id));
 const neighbors=view.neighbors.filter(neighbor=>neighbor.id!==me.id).sort((a,b)=>a.slot-b.slot);
 root.replaceChildren(overview,shopNode('h3','Tetangga','neighbor-list-title'));
 if(!neighbors.length){root.append(shopNode('p','Belum ada tetangga aktif di distrik ini.','manage-note'));return;}
 for(const n of neighbors){
  const card=shopNode('li',undefined,'neighbor-card');
  const isBlocked=blocked.has(n.id);
  const transferAllowed=!isBlocked&&(!view.transferTargets||view.transferTargets.includes(n.id));
  const profile=shopButton('',()=>showPublicProfile(n.playerProfile,n.identity.name,
   `${district.name} · Lahan ${n.slot+1} · ${fmt(n.height)} lantai · ${fmt(n.population)} jiwa`,[
    ...(transferAllowed?[{label:'Transfer Lokal',run:()=>actions.transfer(n.id)}]:[]),
    {label:isBlocked?'Buka blokir':'Blokir',run:()=>actions.block(n.id,isBlocked),secondary:true},
   ]),'neighbor-profile');
  profile.id=`neighbor-profile-${n.id}`;
  profile.setAttribute('aria-label',`Lihat profil ${n.identity.name}`);
  profile.setAttribute('aria-haspopup','dialog');
  const identity=shopNode('span',undefined,'neighbor-identity');
  identity.append(shopNode('strong',n.identity.name),shopNode('small',`Lahan ${n.slot+1} · ${fmt(n.height)} lantai · ${fmt(n.population)} jiwa`));
  if(isBlocked)identity.append(shopNode('small','Diblokir','neighbor-blocked'));
  const hours=publicHoursBadge();
  hours.dataset.neighborHours=n.id;
  identity.append(hours);
  profile.append(avatar(n.playerProfile),identity);
  const tower=towers.get(n.id);
  const visit=shopButton('Kunjungi',()=>{if(tower)actions.visit(tower);},'neighbor-visit');
  visit.id=`neighbor-visit-${n.id}`;
  visit.dataset.towerName=n.identity.name;
  visit.setAttribute('aria-label',`Kunjungi ${n.identity.name}`);
  visit.disabled=!tower;
  card.append(profile,visit);list.append(card);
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
  if(visit.textContent!==label)visit.textContent=label;
  const accessibleLabel=state==='closed'?label+' '+name+' · Tutup untuk umum':label+' '+name;
  if(visit.getAttribute('aria-label')!==accessibleLabel)visit.setAttribute('aria-label',accessibleLabel);
 }
}
