import {facilityCategoryName} from './facility-category';
import {GAME_ICONS,type GameIcon} from './ui-icon-catalog';
export type {GameIcon} from './ui-icon-catalog';
import {OPERATIONS_OFFICE,TECHNICIAN_WORKSHOP,type RoomType} from './catalog';
import {externalCapacity,externalRate,TICKET_OFFICE,facility,facilityUnits} from './facilities';
import {BALANCE,electricalGeneratorBoost,providerCapacity,roomUtilityDemand,source,type Utility} from './management';
import {BURNER,DEPOT,ELECTRICAL,RECYCLER} from './resources';
import {housingCapacity,housingComfortBonus,housingPowerFactor,roomProfile} from './room-profile';
import {FLOOR_COMFORT_BONUS} from './floor-services';
import {warehouseCapacity} from './supply-chain';

export function gameImage(path:string,className:string){
 const img=document.createElement('img');
 img.src=import.meta.env.BASE_URL+'assets/'+path;
 img.alt='';
 img.className=className;
 return img;
}
export function gameIcon(name:GameIcon){
 return gameImage(GAME_ICONS[name],'game-icon');
}

export function setGameIcon(control:HTMLElement,name:GameIcon){
 let image=control.querySelector<HTMLImageElement>(':scope > img.game-icon');
 if(!image){image=gameIcon(name);control.prepend(image);}
 const source=import.meta.env.BASE_URL+'assets/'+GAME_ICONS[name];
 if(image.getAttribute('src')!==source)image.src=source;
}

export function iconControl(button:HTMLButtonElement,icon:GameIcon,label:string){
 button.classList.add('icon-control');
 button.setAttribute('aria-label',label);
 button.title=label;
 setGameIcon(button,icon);
 return button;
}

export function iconField(control:HTMLInputElement|HTMLSelectElement,icon:GameIcon){
 const field=document.createElement('span');
 field.className='game-icon-field';
 field.append(gameIcon(icon),control);
 return field;
}

export function iconValue(icon:GameIcon,label:string,value:string){
 const item=document.createElement('span');
 item.className='icon-value';
 item.title=`${label} · ${value}`;
 const caption=document.createElement('span');
 caption.className='icon-label';
 caption.textContent=label+' ';
 item.append(gameIcon(icon),caption,value);
 return item;
}

type Benefit={icon:GameIcon;value:string;label:string};
type BuildingIdentity={category:string;benefits:Benefit[]};
const benefit=(icon:GameIcon,value:string,label:string):Benefit=>({icon,value,label});
export function buildingIdentity(t:RoomType,level=1,central=true):BuildingIdentity{
 const category=facilityCategoryName(t);
 const support=facility(t);
 if(support?.kind==='storage')return {category,benefits:[benefit('stock',`+${warehouseCapacity(facilityUnits(support,level))} unit`,'Kapasitas gudang')]};
 if(support?.kind==='loading')return {category,benefits:[benefit('truck',central?'+4 slot':`+${facilityUnits(support,level)*5} unit`,central?'Pesanan truk':'Penerimaan harian')]};
 if(support?.kind==='transit')return {category,benefits:[benefit('access',
  t.id===TICKET_OFFICE?'Stasiun Induk':`+${externalRate(t.id,level)}% pembeli`,t.id===TICKET_OFFICE?'Akses kereta distrik':`Maks. ${externalCapacity(t.id,level)} per hari`)]};
 if(t.id==='power'||t.id==='water'){
  const k=t.id;
  return {category,
   benefits:[benefit(k,`+${providerCapacity(t,k,level)} unit`,k==='power'?'Daya dasar genset':'Produksi air maks.')]};
 }
 if(t.id===ELECTRICAL)return {category,benefits:[benefit('power',`+${electricalGeneratorBoost(level)}%`,'Daya genset')]};
 if(t.id===OPERATIONS_OFFICE)return {category,benefits:[benefit('operator',`+${2*level}`,'Slot operator')]};
 if(t.id===TECHNICIAN_WORKSHOP)return {category,benefits:[benefit('technician',`+${level}`,'Slot teknisi'),benefit('clock','−25%','Durasi oleh tim bengkel, dibulatkan ke atas')]};
 if(t.id==='clean'||t.id==='security'){
  const k=t.id;
  return {category,
   benefits:[benefit(k,`${providerCapacity(t,k,level)} unit`,'Kapasitas layanan lantai'),
    benefit('relax',`+${FLOOR_COMFORT_BONUS[k]} poin`,'Kenyamanan di lantai dengan cakupan penuh')]};
 }
 if([DEPOT,BURNER,RECYCLER].includes(t.id)){
  const benefits=central
   ?[benefit(t.id===RECYCLER?'recycle':'waste',`+${level*(t.id===DEPOT?80:t.id===BURNER?20:12)} unit`,
    t.id===DEPOT?'Kapasitas depo':t.id===BURNER?'Pembakaran / hari':'Daur ulang / hari')]
   :[benefit('clean',`+${providerCapacity(t,'clean',level)} unit`,'Layanan kebersihan')];
  return {category,benefits};
 }
 const factor=1+(level-1)*.25;
 const profile=roomProfile(t);
 if(t.kind==='housing')return {category,benefits:[
  benefit('housing',`${housingCapacity(t,level)} orang`,'Kapasitas penghuni'),
  ...(level>1?[
   benefit('relax',`+${housingComfortBonus(level)} poin`,'Kenyamanan dari upgrade'),
   benefit('power',`−${Math.round((1-housingPowerFactor(level))*100)}%`,'Kebutuhan listrik sebelum pembulatan'),
  ]:[]),
 ]};
 if(t.kind==='business')return {category,benefits:[
  benefit('operator',`+${Math.round(t.width*profile.staff*factor)}`,'Lapangan kerja'),
  benefit(profile.office?'money':'business',profile.office?'Pendapatan':'Penjualan',profile.office?'Dari pekerja':'Dari pelanggan'),
 ]};
 if(t.kind==='relaxation')return {category,benefits:[
  benefit('relax',`+${t.width*BALANCE.relaxPerBlock}%`,'Bonus dekat fasilitas'),
  benefit('access',`${BALANCE.radius[level-1]} blok`,'Radius layanan'),
 ]};
 if(t.kind==='entry')return {category,benefits:[benefit('access','Pintu masuk','Akses gedung')]};
 if(['lift','stairs','escalator'].includes(t.kind))return {category,
  benefits:[benefit('access','Antarlantai','Jalur akses')]};
 return {category,benefits:[]};
}
export function managementTab(t:RoomType):GameIcon|undefined{
 if(t.id===ELECTRICAL||t.id==='power')return 'power';
 if(t.id==='water'||t.id==='clean'||t.id==='security')return t.id;
 if([DEPOT,BURNER,RECYCLER].includes(t.id))return 'waste';
 const support=facility(t);
 if(support?.kind==='storage'||support?.kind==='loading')return 'stock';
}
export function buildingEffects(t:RoomType,level=1,central=true,includeSupply=true){
 const identity=buildingIdentity(t,level,central);
 const block=document.createElement('span');
 block.className='building-effects';
 const category=document.createElement('span');
 category.className='building-category';
 category.textContent=identity.category;
 block.append(category);
 const effects=document.createElement('span');
 effects.className='building-benefits';
 for(const delta of identity.benefits){
  if(!includeSupply&&delta.icon===source(t,central))continue;
  const item=document.createElement('span');
  item.className='building-benefit';
  item.title=delta.label;
  const value=document.createElement('strong');
  value.textContent=delta.value;
  const label=document.createElement('small');
  label.textContent=delta.label;
  item.append(gameIcon(delta.icon),value,label);
  effects.append(item);
 }
 if(effects.childElementCount)block.append(effects);
 return block;
}

export const utilityLabels:Record<Utility,string>={power:'Listrik',water:'Air',clean:'Kebersihan',security:'Keamanan'};
const utilityLevels=['Ringan','Boros','Sangat boros'] as const;
export function utilityLevelIcons(t:RoomType,central:boolean){
 const demand=roomUtilityDemand(t,central,1,1);
 const block=document.createElement('span');
 block.className='build-utility-levels';
 for(const kind of ['power','water'] as const){
  const units=demand[kind];
  if(!units)continue;
  const count=units<=2?1:units<=5?2:3;
  const tier=utilityLevels[count-1];
  const group=document.createElement('span');
  group.className='build-utility-level';
  group.dataset.utility=kind;
  group.setAttribute('role','img');
  group.setAttribute('aria-label',`${utilityLabels[kind]} · ${tier.toLowerCase()}`);
  group.title=`${utilityLabels[kind]} · ${tier}`;
  for(let i=0;i<count;i++)group.append(gameIcon(kind));
  block.append(group);
 }
 return block;
}
export function utilityPreview(t:RoomType,level:number,central:boolean,showLabels=false){
 const demand=roomUtilityDemand(t,central,1,level);
 const provider=source(t,central);
 const entries=(['power','water'] as const).filter(k=>demand[k]);
 const block=document.createElement('span');block.className='utility-preview';
 const add=(k:Utility,value:string,label:string)=>{
  const chip=document.createElement('span');chip.className='utility-preview-chip';
  chip.title=label;chip.setAttribute('aria-label',label);
  const text=document.createElement('strong');text.textContent=showLabels?`${utilityLabels[k]} · ${value} unit`:value;
  chip.append(gameIcon(k),text);block.append(chip);
 };
 for(const k of entries)add(k,String(demand[k]),`${utilityLabels[k]} diperlukan saat beban penuh · ${demand[k]} unit`);
 if(provider){
  const capacity=providerCapacity(t,provider,level);
  add(provider,`+${capacity}`,`${t.id==='power'?'Daya dasar genset':utilityLabels[provider]+' kapasitas layanan'} · ${capacity} unit`);
 }
 return block;
}
