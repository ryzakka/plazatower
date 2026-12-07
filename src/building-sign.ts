import type {PublicTower} from './competition';
import type {PlayerIdentity} from './player-identity';
import {avatar} from './player-identity-ui';
import './building-sign.css';
import {DISTRICTS} from './world';

type PublicBuilding = Pick<PublicTower,'identity'|'population'|'height'|'district'> & {playerProfile?:PlayerIdentity};

export function buildingSign({identity,playerProfile,population,height,district}:PublicBuilding,visiting=false){
 const sign=document.createElement('span');
 sign.className='building-sign';
 sign.style.setProperty('--building-sign-color',identity.color);
 const photo=avatar(playerProfile,'sign');
 const copy=document.createElement('span');
 copy.className='building-sign-copy';
 const name=document.createElement('strong');
 name.className='building-sign-name';
 name.textContent=identity.name;
 const stats=document.createElement('small');
 stats.className='building-sign-stats';
 stats.textContent=`${population.toLocaleString('id-ID')} jiwa · ${height} lt.`;
 const emblem=document.createElement('span');
 emblem.className='building-sign-emblem';
 emblem.textContent=identity.emblem;
 emblem.setAttribute('aria-hidden','true');
 if(visiting){
  const scope=document.createElement('small');
  scope.className='building-sign-scope';
  scope.textContent=district===undefined?'Kunjungan':'Kunjungan · '+DISTRICTS[district].name;
  copy.append(scope);
 }
 copy.append(name,stats);
 sign.append(photo,copy,emblem);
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
