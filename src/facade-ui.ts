import {floorName,hasCell,type Building,type Cell,type Result} from './building';
import {localMoney,setMoneyText} from './currency-ui';
import {FACADE_CATEGORIES,FACADE_MODULES,facadeModule,type FacadeModule} from './facade-catalog';
import {checkFacadePlacement,facadeAvailable,facadeContains,facadeOrder,facadeOwned,sameFacadePlacement,type FacadePlacement,type FacadeState} from './facade-modules';
import {openStoreDetail,shopButton,shopNode,shopTile} from './storefront-ui';
import type {FacadePreview} from './tower-facade';
import './facade-ui.css';

type ShopState={facade?:FacadeState;balance:number;editable:boolean};
type EditState=Pick<ShopState,'facade'|'editable'>&{building:Building};
type Submit=(operation:Record<string,unknown>)=>Promise<Result>;
const size=(module:FacadeModule)=>`${module.width} × ${module.height}`;
const name=(p:FacadePlacement)=>facadeModule(p.id)!.name;
const placementKey=(p:FacadePlacement)=>`${p.id}:${p.x}:${p.f}`;

export function mountFacadeShop(root:HTMLElement,state:()=>ShopState,submit:Submit,openEditor:(module:FacadeModule)=>void){
 const header=shopNode('div',undefined,'facade-shop-tools');
 const label=shopNode('label','Kategori');
 const categories=shopNode('select');
 categories.setAttribute('aria-label','Kategori kustomisasi');
 categories.append(new Option('Semua modul','all'),...Object.entries(FACADE_CATEGORIES).map(([id,label])=>new Option(label,id)));
 label.append(categories);
 const balance=shopNode('strong');
 header.append(label,balance);
 const grid=shopNode('div',undefined,'store-grid facade-store-grid');
 root.append(header,grid);
 let pending=false,refreshDetail:(()=>void)|undefined;
 const cards=FACADE_MODULES.map(module=>{
  const tile=shopTile({id:'facade-'+module.id,name:module.name,art:module.asset,price:localMoney(module.price),wide:module.width>1,tone:'facade'});
  tile.root.dataset.facadeModule=module.id;
  tile.trigger.onclick=()=>{
   const detail=openStoreDetail(tile.trigger,{name:module.name,art:module.asset,wide:module.width>1,tone:'facade'});
   const count=shopNode('p',undefined,'facade-ownership');
   detail.body.append(shopNode('p',`${FACADE_CATEGORIES[module.category]} · ${size(module)} petak`),count);
   if(module.category==='material')detail.body.append(shopNode('p','Buka sekali, lalu pakai di petak dinding yang tersedia.'));
   const buy=shopButton('',async()=>{
    if(buy.disabled)return;
    pending=true;
    refresh();
    try{
     const result=await submit({action:'buyFacade',id:module.id,expectedCost:module.price});
     detail.status.textContent=result.ok?(module.category==='material'?'Bahan dinding dibuka.':'Satu modul masuk koleksi.'):result.reason;
    }finally{pending=false;refresh();}
   });
   const place=shopButton('Pasang di gedung',()=>{detail.close(false);openEditor(module);},'secondary');
   function update(){
    const current=state(),owned=facadeOwned(current.facade,module),available=facadeAvailable(current.facade,module);
    count.textContent=module.category==='material'?(owned?'Sudah dibuka':'Belum dibuka'):`${available} siap dipasang · ${owned-available} terpasang`;
    setMoneyText(buy,module.category==='material'&&owned?'Sudah dibuka':`Beli · ${localMoney(module.price)}`);
    buy.disabled=pending||!current.editable||current.balance<module.price||module.category==='material'&&owned>0;
    place.disabled=pending||!current.editable||!available;
   }
   detail.actions.append(buy,place);
   refreshDetail=update;
   detail.modal.addEventListener('close',()=>{if(refreshDetail===update)refreshDetail=undefined;},{once:true});
   update();
  };
  grid.append(tile.root);
  return {module,tile};
 });
 function refresh(){
  const current=state();
  setMoneyText(balance,`Saldo ${localMoney(current.balance)}`);
  for(const {module,tile} of cards){
   tile.root.hidden=categories.value!=='all'&&categories.value!==module.category;
   const owned=facadeOwned(current.facade,module);
   tile.setPrice(localMoney(module.price));
   tile.setMark(owned?(module.category==='material'?'Dibuka':`${facadeAvailable(current.facade,module)} siap`):size(module));
  }
  refreshDetail?.();
 }
 categories.onchange=refresh;
 refresh();
 return refresh;
}

export function mountFacadeEditor(state:()=>EditState,paint:()=>void,submit:Submit,openShop:()=>void,focusBuilding:()=>void){
 const $=<T extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id) as T;
 const root=$('facadePane'),picker=$<HTMLDialogElement>('facadePicker');
 const grid=$('facadePickerGrid'),empty=$('facadePickerEmpty');
 const chooseButton=$<HTMLButtonElement>('facadeChoose'),shop=$<HTMLButtonElement>('facadeShop');
 const installed=$<HTMLSelectElement>('facadeInstalled'),installedLabel=$('facadeInstalledLabel');
 const move=$<HTMLButtonElement>('facadeMove'),remove=$<HTMLButtonElement>('facadeRemove');
 const confirm=$<HTMLButtonElement>('facadeConfirm'),cancel=$<HTMLButtonElement>('facadeCancel');
 const selection=$('facadeSelection'),feedback=$('facadeFeedback');
 let active=false,pending=false,selectionVersion=0,notice='',pickerStamp='',installedStamp='';
 let chosen:FacadeModule|undefined,selected:Cell|undefined,hovered:Cell|undefined;
 let origin:FacadePlacement|undefined,inspected:FacadePlacement|undefined;
 const at=(c?:Cell)=>c?(state().facade?.placements??[]).filter(p=>facadeContains(p,facadeModule(p.id)!,c))
  .sort((a,b)=>facadeOrder(facadeModule(b.id)!)-facadeOrder(facadeModule(a.id)!)):[];
 function destination(c:Cell):FacadePlacement|undefined{return chosen?{id:chosen.id,x:c.x,f:c.f}:undefined;}
 function check(p:FacadePlacement){const current=state();return checkFacadePlacement(current.building,current.facade,p,origin);}
 function refreshPicker(){
  const current=state();
  const list=FACADE_MODULES.flatMap(module=>{
   const available=facadeAvailable(current.facade,module);
   return available?[{module,available}]:[];
  });
  const stamp=JSON.stringify([list.map(({module,available})=>[module.id,available]),current.editable]);
  if(stamp===pickerStamp)return;
  pickerStamp=stamp;
  grid.replaceChildren();empty.hidden=!!list.length;
  for(const {module,available} of list){
   const tile=shopTile({id:'facade-picker-'+module.id,name:module.name,art:module.asset,wide:module.width>1,
    price:`${size(module)} petak`,mark:module.category==='material'?'Dibuka':`${available} siap`,tone:'facade'});
   tile.trigger.removeAttribute('aria-haspopup');
   tile.trigger.disabled=!current.editable;
   tile.trigger.onclick=()=>{picker.close();choose(module);chooseButton.focus({preventScroll:true});};
   grid.append(tile.root);
  }
 }
 function refresh(){
  if(!active)return;
  const current=state(),choices=chosen?[]:at(selected),position=selected?`${floorName(selected.f)} · Petak ${selected.x+1}`:'';
  if(picker.open)refreshPicker();
  if(!choices.some(p=>inspected&&sameFacadePlacement(p,inspected)))inspected=choices[0];
  const stamp=choices.map(placementKey).join(';');
  if(stamp!==installedStamp){
   installedStamp=stamp;
   installed.replaceChildren(...choices.map(p=>new Option(name(p),placementKey(p))));
  }
  if(inspected)installed.value=placementKey(inspected);
  const destinationValue=selected&&destination(selected);
  const validation=destinationValue?check(destinationValue):undefined;
  selection.textContent=chosen?`${origin?'Pindah':'Pasang'} ${chosen.name} · ${position||'Pilih petak tujuan'}`
   :inspected?`${name(inspected)} · ${position}`:selected?position:current.building.cells.some(cell=>cell.f>=0)?'Pilih modul atau ketuk fasad yang terpasang.':'Bangun struktur di atas tanah untuk memasang fasad.';
  installedLabel.hidden=choices.length<=1;
  installed.disabled=pending;
  move.hidden=!inspected||!!chosen;
  remove.hidden=move.hidden;
  move.disabled=pending||!current.editable;
  remove.disabled=move.disabled;
  chooseButton.disabled=pending||!current.editable;
  shop.disabled=pending;
  confirm.hidden=!chosen;
  confirm.disabled=pending||!current.editable||!validation?.ok;
  confirm.textContent=origin?'Pindahkan':'Pasang';
  cancel.hidden=!chosen;
  cancel.disabled=pending;
  feedback.hidden=false;
  feedback.textContent=pending?'Menyimpan…':notice||(validation&&!validation.ok?validation.reason:
   chosen?.height===2&&!selected?'Ketuk petak paling bawah untuk panel dua lantai.':'');
  feedback.hidden=!feedback.textContent;
 }
 function choose(module:FacadeModule){
  if(!active||pending)return;
  chosen=module;selected=undefined;origin=undefined;inspected=undefined;hovered=undefined;notice='';
  refresh();paint();
 }
 function reset(){chosen=undefined;origin=undefined;selected=undefined;inspected=undefined;hovered=undefined;notice='';}
 async function commit(operation:Record<string,unknown>,text:string,after:Cell){
  if(pending||!state().editable)return;
  pending=true;const version=selectionVersion;refresh();
  try{
   const result=await submit(operation);
   if(!active||version!==selectionVersion)return;
   if(result.ok){
    const repeat=operation.action==='placeFacade'&&chosen?.category==='material'?chosen:undefined;
    reset();
    if(repeat)chosen=repeat;
    else selected=after;
   }
   notice=result.ok?text:result.reason;
  }finally{
   pending=false;refresh();paint();
  }
 }
 chooseButton.onclick=()=>{refreshPicker();picker.showModal();};
 $('facadePickerClose').onclick=()=>picker.close();
 $('facadePickerShop').onclick=()=>{picker.close();openShop();};
 $('facadeFocus').onclick=focusBuilding;
 shop.onclick=openShop;
 installed.onchange=()=>{inspected=at(selected).find(p=>placementKey(p)===installed.value);refresh();paint();};
 move.onclick=()=>{
  if(!inspected)return;
  origin=inspected;chosen=facadeModule(origin.id);selected=undefined;hovered=undefined;notice='';refresh();paint();
 };
 remove.onclick=()=>{
  if(inspected)void commit({action:'removeFacade',id:inspected.id,fromX:inspected.x,fromF:inspected.f},'Modul dilepas.',inspected);
 };
 confirm.onclick=()=>{
  if(!selected||!chosen)return;
  const p=destination(selected)!;
  if(!check(p).ok)return;
  void commit({action:origin?'moveFacade':'placeFacade',...p,fromX:origin?.x,fromF:origin?.f},
   origin?'Modul dipindahkan.':'Modul terpasang.',p);
 };
 cancel.onclick=()=>{reset();refresh();paint();};
 return {
  begin(){active=true;selectionVersion++;reset();root.hidden=false;refresh();},
  end(){active=false;root.hidden=true;reset();if(picker.open)picker.close();},
  choose,refresh,
  tap(cell:Cell){
   if(!active||pending)return;
   const current=state();
   if(cell.f<0||!hasCell(current.building,cell.x,cell.f)){
    notice='Pilih petak struktur yang sudah selesai di atas tanah.';
    selected=undefined;inspected=undefined;hovered=undefined;
   }else{selected=cell;inspected=undefined;notice='';}
   refresh();paint();
  },
  hover(cell?:Cell){hovered=cell;paint();},
  preview():FacadePreview|undefined{
   if(!active)return;
   const cell=selected??(chosen?hovered:undefined);
   if(!cell)return origin?{cell:origin,id:origin.id}:undefined;
   const p=destination(cell);
   if(p)return {cell,id:p.id,ghost:true,valid:check(p).ok};
   return inspected?{cell:inspected,id:inspected.id}:{cell};
  },
 };
}
