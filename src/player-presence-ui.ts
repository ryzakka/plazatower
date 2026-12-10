import './player-presence.css';

let players:Readonly<Record<string,number>>={};
let serverNow=0;
let receivedAt=0;

function paint(badge:HTMLElement,now:number){
 const online=(players[badge.dataset.playerPresence!]??0)>now;
 if(badge.hidden===online)badge.hidden=!online;
}
export function presenceBadge(id:string,label=false){
 const badge=document.createElement('span');
 badge.dataset.playerPresence=id;
 badge.className=label?'presence-label':'presence-dot';
 if(label)badge.textContent='Sedang daring';
 else{
  badge.title='Sedang daring';
  badge.setAttribute('role','img');
  badge.setAttribute('aria-label',badge.title);
 }
 paint(badge,serverNow+performance.now()-receivedAt);
 return badge;
}
export function refreshPresence(){
 const now=serverNow+performance.now()-receivedAt;
 for(const badge of document.querySelectorAll<HTMLElement>('[data-player-presence]'))paint(badge,now);
}
export function setPresence(snapshot?:{now:number;presence?:Readonly<Record<string,number>>}){
 players=snapshot?.presence??{};
 serverNow=snapshot?.now??0;
 receivedAt=performance.now();
 refreshPresence();
}
