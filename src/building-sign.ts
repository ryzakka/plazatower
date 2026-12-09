import type {PublicTower} from './competition';
import {classifyUnitPermits,isBuildingPermit,type PermitClassification} from './building-permits';
import {gameIcon,type GameIcon} from './building-ui';
import type {PlayerIdentity} from './player-identity';
import {avatar} from './player-identity-ui';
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

export function buildingSign(tower:PublicBuilding,visiting=false){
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
 copy.append(name,meta);
 if(visiting){
  const scope=document.createElement('small');
  scope.className='building-sign-scope';
  scope.textContent=district===undefined?'Kunjungan':'Kunjungan · '+DISTRICTS[district].name;
  copy.prepend(scope);
 }
 sign.append(portrait,copy);
 return sign;
}

export function loveBoard(tower:PublicTower,onLike:(tower:PublicTower,liked:boolean)=>Promise<boolean>){
 const board=document.createElement(tower.canLike?'button':'span');
 board.className='mall-love';
 const liked=tower.liked===true,count=tower.likes??0;
 const heart=document.createElement('span');
 heart.textContent=liked?'♥':'♡';
 heart.setAttribute('aria-hidden','true');
 const total=document.createElement('span');
 total.textContent=count.toLocaleString('id-ID');
 board.append(heart,total);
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
