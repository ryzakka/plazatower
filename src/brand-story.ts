import type {BrandStoryEvent,PartnershipTerms} from './brand-licenses';
import {licensedStore} from './specialty-stores';
import {permitButton,renderPermitLine} from './permit-story';
import {iconControl,setGameIcon} from './building-ui';
import './brand-license-ui.css';

export function showBrandStory(event:BrandStoryEvent,action?:{label:string;run:()=>void},terms?:PartnershipTerms){
 const brand=licensedStore(event.room)?.brand??'Jenama';
 const modal=document.createElement('dialog');
 modal.className='manage-dialog permit-dialog brand-story';
 modal.setAttribute('aria-label',`Percakapan kontrak ${brand}`);
 const head=document.createElement('header');head.className='dialog-head';
 const title=document.createElement('h2');title.textContent=`Kemitraan ${brand}`;
 const dismiss=iconControl(permitButton('',()=>modal.close()),'close','Tutup percakapan');
 head.append(title,dismiss);
 const body=document.createElement('div');
 const official=(text:string)=>({speaker:'official' as const,text});
 const player=(text:string)=>({speaker:'player' as const,text});
 const deadline=terms?.schedule?`${terms.schedule.build} hari virtual`:'48 jam nyata';
 const lines=terms?[
  official(`Saya Maya dari ${brand}. Kami ingin membuka satu gerai di mal Anda. Selama kontrak berjalan, jenama kami dipesan untuk Anda di distrik ini.`),
  player('Apa yang harus saya siapkan sebelum bekerja sama?'),
  official(`Jaminan ${terms.deposit} G, dan gerai harus dibangun dalam ${deadline}. Setelah siap melayani, target kami ${terms.target} transaksi.`),
  official(`Bantuan material ${terms.support.toLocaleString('id-ID')} Lokal. Bonus ${terms.bonus.toLocaleString('id-ID')} Lokal jika target tercapai. Potongan jaminan jika tenggat terlewat adalah ${terms.missedBuildG??0} G. Silakan tinjau sebelum menandatangani.`),
 ]:[official(event.text)];
 const scene={official:'Maya',role:`Perwakilan ${brand}`,portrait:'arsitek-pr' as const,location:`Meja kemitraan ${brand}`,welcome:false,
  finishLabel:action?'Tinjau tindakan':'Selesai',lines};
 let index=0;
 const finish=()=>{
  if(!action){modal.close();return;}
  const text=document.createElement('p');text.textContent=lines.at(-1)!.text;
  const confirm=permitButton(action.label,()=>{modal.close();action.run();},'permit-primary');
  if(terms)setGameIcon(confirm,'sign');
  body.replaceChildren(text,confirm);confirm.focus();
 };
 function paint(){
  body.replaceChildren(renderPermitLine(scene,index,brand,()=>{if(index+1===lines.length)finish();else {index++;paint();}},
   ()=>{if(index){index--;paint();}},finish));
 }
 modal.append(head,body);
 (document.getElementById('app')??document.body).append(modal);
 modal.addEventListener('close',()=>modal.remove(),{once:true});
 paint();modal.showModal();
}
