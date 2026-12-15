import {REPUTATION_DAYS,type BuildingReputation} from './building-reputation';
import type {PublicTower} from './competition';
import {classifyUnitPermits,isBuildingPermit,type PermitClassification} from './building-permits';
import {gameIcon,type GameIcon} from './building-ui';
import type {PlayerIdentity} from './player-identity';
import {avatar} from './player-identity-ui';
import {presenceBadge} from './player-presence-ui';
import './building-sign.css';
import {DISTRICTS} from './world';

type PublicBuilding=Pick<PublicTower,'identity'|'population'|'height'|'district'|'buildingPermit'|'rooms'|'jobs'> & {playerProfile?:PlayerIdentity};
const kinds={
 mall:{label:'Mal',icon:'market'},
 housing:{label:'Apartemen',icon:'housing'},
 mixed:{label:'Campuran',icon:'structure'},
 unassigned:{label:'Belum bertipe',icon:'land'},
} as const satisfies Record<PermitClassification,{label:string;icon:GameIcon}>;

export function buildingSignKind(tower:PublicBuilding){
 if(isBuildingPermit(tower.buildingPermit))return tower.buildingPermit;
 return classifyUnitPermits([...tower.rooms.map(room=>room.type),
  ...(tower.jobs??[]).flatMap(job=>job.target.kind==='room'?[job.target.type]:[])]);
}

export function buildingSignLabel(tower:PublicBuilding){return kinds[buildingSignKind(tower)].label;}

export function buildingTypeBadge(tower:PublicBuilding){
 const type=buildingSignKind(tower),kind=kinds[type];
 const badge=document.createElement('span');
 badge.className='building-type';
 badge.dataset.kind=type;
 badge.append(gameIcon(kind.icon),kind.label);
 return badge;
}

export function districtNameplate(tower:PublicBuilding & Pick<PublicTower,'id'>,detailsId:string,detailsText:string){
 const plate=document.createElement('span');
 plate.className='district-nameplate';
 const name=document.createElement('strong');
 name.className='district-nameplate-name';
 name.textContent=tower.identity.name;
 const details=document.createElement('span');
 details.className='district-nameplate-details';
 details.id=detailsId;
 const info=document.createElement('span');
 info.className='district-nameplate-info';
 info.textContent=detailsText;
 const presence=presenceBadge(tower.id,true);
 const status=document.createElement('span');
 status.className='district-nameplate-status';
 status.textContent=presence.textContent;
 presence.replaceChildren(status);
 details.append(info,presence);
 plate.append(avatar(tower.playerProfile,'sign'),name,details);
 return plate;
}

export function visitorBuildingSign(tower:PublicBuilding & Pick<PublicTower,'id'>){
 const {identity,playerProfile,population,height,district}=tower;
 const sign=document.createElement('span');
 sign.className='building-sign';
 sign.dataset.kind=buildingSignKind(tower);
 sign.style.setProperty('--building-sign-color',identity.color);
 const portrait=document.createElement('span');
 portrait.className='building-sign-portrait';
 const emblem=document.createElement('span');
 emblem.className='building-sign-emblem';
 emblem.textContent=identity.emblem;
 emblem.setAttribute('aria-hidden','true');
 portrait.append(avatar(playerProfile,'sign'),emblem);
 const copy=document.createElement('span');
 copy.className='building-sign-copy';
 const name=document.createElement('strong');
 name.className='building-sign-name';
 name.textContent=identity.name;
 const meta=document.createElement('span');
 meta.className='building-sign-meta';
 const stats=document.createElement('small');
 stats.className='building-sign-stats';
 stats.textContent=population.toLocaleString('id-ID')+' jiwa · '+height+' lt.';
 meta.append(buildingTypeBadge(tower),stats);
 const scope=document.createElement('small');
 scope.className='building-sign-scope';
 scope.textContent=district===undefined?'Kunjungan':'Kunjungan · '+DISTRICTS[district].name;
 copy.append(scope,name,meta,presenceBadge(tower.id,true));
 sign.append(portrait,copy);
 return sign;
}

export function loveBoard(tower:PublicTower,onLike:(tower:PublicTower,liked:boolean)=>Promise<boolean>){
 const board=document.createElement(tower.canLike?'button':'span');
 board.className='mall-love';
 const liked=tower.liked===true,count=tower.likes??0;
 const total=document.createElement('span');
 total.textContent=count.toLocaleString('id-ID');
 board.append(gameIcon('relax'),total);
 board.title=`${count} orang menyukai ${tower.identity.name}`;
 if(board instanceof HTMLButtonElement){
  board.type='button';
  board.setAttribute('aria-pressed',String(liked));
  board.setAttribute('aria-label',`${liked?'Batal sukai':'Sukai'} ${tower.identity.name} · ${count} suka`);
  board.onclick=async()=>{
   board.disabled=true;
   try{await onLike(tower,!liked);}
   finally{board.disabled=false;}
  };
 }else board.setAttribute('aria-label',board.title);
 return board;
}

export function showDistrictBuildingDetails(tower:PublicBuilding & PublicTower,towerAt:()=>PublicTower|undefined,
 visit:()=>void,own:boolean,onLike:(tower:PublicTower,liked:boolean)=>Promise<boolean>,closed:()=>void){
 const dialog=document.createElement('dialog');
 dialog.className='manage-dialog district-building-details';
 const header=document.createElement('header');
 header.className='dialog-head';
 const title=document.createElement('h2');
 title.id='districtBuildingDetailsTitle';
 title.textContent=tower.identity.name;
 dialog.setAttribute('aria-labelledby',title.id);
 const close=document.createElement('button');
 close.type='button';
 close.setAttribute('aria-label','Tutup detail gedung');
 close.append(gameIcon('close'));
 close.onclick=()=>dialog.close();
 header.append(title,close);

 const identity=document.createElement('div');
 identity.className='district-detail-identity';
 const facts=document.createElement('div');
 const stats=document.createElement('p');
 stats.textContent=tower.population.toLocaleString('id-ID')+' jiwa · '+tower.height+' lantai · Lahan '+(tower.slot+1);
 facts.append(buildingTypeBadge(tower),stats);
 identity.append(avatar(tower.playerProfile,'sign'),facts);

 const actions=document.createElement('footer');
 const likes=document.createElement('span');
 function renderLikes(current:PublicTower){
  likes.replaceChildren();
  if(current.likes===undefined)return;
  likes.append(loveBoard(current,async(t,liked)=>{
   const ok=await onLike(t,liked);
   if(ok&&dialog.open)renderLikes(towerAt()??{...t,liked,likes:Math.max(0,(t.likes??0)+(liked?1:-1))});
   return ok;
  }));
 }
 renderLikes(tower);
 if(tower.stars){
  const stars=document.createElement('span');
  stars.textContent='★'.repeat(tower.stars);
  stars.setAttribute('aria-label',tower.stars+' bintang');
  actions.append(stars);
 }
 const reputation=reputationBadge(tower);
 const enter=document.createElement('button');
 enter.type='button';
 enter.textContent=own?'Buka gedung':'Kunjungi gedung';
 enter.onclick=()=>{dialog.close();visit();};
 actions.append(likes);
 if(reputation)actions.append(reputation);
 actions.append(enter);
 dialog.append(header,identity,actions);
 document.getElementById('app')!.append(dialog);
 dialog.addEventListener('close',()=>{dialog.remove();closed();},{once:true});
 dialog.showModal();
 close.focus();
 return dialog;
}

const reputationLabels={
 service:{label:'Pelayanan Lancar',icon:'clean'},
 retention:{label:'Penghuni Betah',icon:'items'},
} as const satisfies Record<BuildingReputation['kind'],{label:string;icon:GameIcon}>;
const percent=(value:number,total:number)=>total>0
 ?(100*value/total).toLocaleString('id-ID',{maximumFractionDigits:1})+'%':'—';

export function reputationBadge(tower:PublicTower){
 const reputation=tower.reputation;
 if(!reputation)return;
 const kind=reputationLabels[reputation.kind];
 const button=document.createElement('button');
 button.type='button';button.className='building-reputation-badge';
 button.dataset.kind=reputation.kind;
 button.setAttribute('aria-label',`${kind.label} · ${tower.identity.name}`);
 button.setAttribute('aria-haspopup','dialog');
 button.title=kind.label;
 button.append(gameIcon(kind.icon));
 button.onclick=()=>showReputation(tower.identity.name,reputation);
 return button;
}

function showReputation(name:string,reputation:BuildingReputation){
 const dialog=document.createElement('dialog');
 dialog.className='manage-dialog reputation-dialog';
 dialog.setAttribute('aria-labelledby','buildingReputationTitle');
 const kind=reputationLabels[reputation.kind];
 const header=document.createElement('header');header.className='dialog-head';
 const title=document.createElement('h2');title.id='buildingReputationTitle';
 title.append(gameIcon(kind.icon),kind.label);
 const close=document.createElement('button');
 close.type='button';close.textContent='×';close.setAttribute('aria-label','Tutup reputasi');
 close.onclick=()=>dialog.close();header.append(title,close);

 const building=document.createElement('strong');building.textContent=name;
 const period=document.createElement('p');
 period.className='reputation-period';
 period.textContent=`H${reputation.from}–H${reputation.through} · ${reputation.days} dari ${REPUTATION_DAYS} hari tercatat`;
 const list=document.createElement('dl');
 const row=(label:string,value:number,total:number)=>{
  const name=document.createElement('dt');name.textContent=label;
  const amount=document.createElement('dd');amount.textContent=`${value.toLocaleString('id-ID')}/${total.toLocaleString('id-ID')} · ${percent(value,total)}`;
  list.append(name,amount);
 };
 const rule=document.createElement('p');rule.className='reputation-period';
 if(reputation.kind==='service'){
  row('Antrean terlayani',reputation.served,reputation.arrived);
  rule.textContent=`Target pelayanan ${reputation.goal}% dari antrean yang tercatat.`;
 }else{
  if(reputation.due)row('Kontrak diperpanjang',reputation.renewed,reputation.due);
  row('Keluhan beruntun',reputation.recurring,reputation.assessed);
  rule.textContent=!reputation.due?`Belum ada kontrak jatuh tempo. Batas keluhan beruntun ${reputation.complaintLimit}%.`:`Target perpanjangan ${reputation.goal}%. Batas keluhan beruntun ${reputation.complaintLimit}% dari penilaian harian penghuni.`;
 }
 dialog.append(header,building,period,list,rule);
 if(reputation.grace){
  const note=document.createElement('p');
  note.textContent='Ikon berlaku satu hari tambahan setelah hasil turun dari syarat.';
  dialog.append(note);
 }
 document.getElementById('app')!.append(dialog);
 dialog.addEventListener('close',()=>dialog.remove(),{once:true});
 dialog.showModal();close.focus();
}
