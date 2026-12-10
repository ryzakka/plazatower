import type {Room} from './building';
import {buildingEffects,gameIcon,iconValue,utilityPreview} from './building-ui';
import {roomType} from './catalog';
import {localMoney,setMoneyText} from './currency-ui';
import {LARGE_TERMINAL} from './facilities';
import {canUpgrade,hasUpgrade,roomKey,setting,terminalExpansion,upgradeCost,type Management} from './management';

type Offer={key:string;level:number;next:number;target:string;cost:string;central:boolean;blocked?:string};
export type UnitUpgrade={level:number;offer?:Offer};

export function unitUpgrade(room:Room,management:Management,balance:number,editable:boolean):UnitUpgrade|undefined{
 if(!canUpgrade(room))return;
 const {level}=setting(management,room);
 if(!hasUpgrade(management,room))return {level};
 const expansion=terminalExpansion(management,room);
 const cost=upgradeCost(management,room);
 return {level,offer:{key:roomKey(room),level,next:expansion?level:level+1,target:expansion?LARGE_TERMINAL:room.type,
  cost:localMoney(cost),central:!!management.resources,
  blocked:!editable?'Unit dalam mode lihat':balance<cost?'Saldo kurang':undefined}};
}

export function renderUnitUpgrade(upgrade:UnitUpgrade,apply:(level:number)=>Promise<void>){
 const panel=document.createElement('div');
 panel.className='upgrade-panel';
 const offer=upgrade.offer;
 if(!offer){
  panel.append(iconValue('levelMax','Level maksimum',`Lv. ${upgrade.level}`));
  return panel;
 }
 const target=roomType(offer.target)!;
 const expansion=offer.next===offer.level;
 const level=expansion?`${target.name} · Lv. ${offer.next}`:`Lv. ${offer.level} → ${offer.next}`;
 const control=document.createElement('button');
 control.type='button';
 control.className='upgrade-command';
 control.dataset.focusKey=`upgrade:${offer.key}`;
 const label=`Tingkatkan ${expansion?`ke ${target.name}`:`ke level ${offer.next}`} · ${offer.cost}`;
 control.setAttribute('aria-label',label+(offer.blocked?` · ${offer.blocked}`:''));
 control.title=offer.blocked??label;
 control.disabled=!!offer.blocked;
 const transition=document.createElement('strong');
 transition.textContent=level;
 const price=document.createElement('span');
 setMoneyText(price,offer.cost);
 control.append(gameIcon('upgrade'),transition,price);
 control.onclick=async()=>{
  if(control.disabled)return;
  control.disabled=true;
  try{await apply(offer.level);}
  finally{if(control.isConnected)control.disabled=!!offer.blocked;}
 };
 const preview=document.createElement('details');
 preview.className='upgrade-preview';
 preview.dataset.disclosure='upgrade-preview';
 const summary=document.createElement('summary');
 summary.textContent='Rincian upgrade';
 const benefits=buildingEffects(target,offer.next,offer.central,false);
 benefits.querySelector('.building-category')?.remove();
 preview.append(summary);
 if(benefits.childElementCount)preview.append(benefits);
 const utilities=utilityPreview(target,offer.next,offer.central);
 if(utilities.childElementCount)preview.append(utilities);
 panel.append(control,preview);
 if(offer.blocked){
  const reason=document.createElement('small');
  reason.textContent=offer.blocked;
  panel.append(reason);
 }
 return panel;
}
