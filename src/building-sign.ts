import type {PublicTower} from './competition';
import type {PlayerIdentity} from './player-identity';
import {avatar} from './player-identity-ui';
import './building-sign.css';

type PublicBuilding = Pick<PublicTower,'identity'|'population'|'height'> & {playerProfile?:PlayerIdentity};

export function buildingSign({identity,playerProfile,population,height}:PublicBuilding,visiting=false){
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
  scope.textContent='Kunjungan';
  copy.append(scope);
 }
 copy.append(name,stats);
 sign.append(photo,copy,emblem);
 return sign;
}
