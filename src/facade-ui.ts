import {floorName,type Building,type Cell,type Result} from './building';
import {localMoney,setMoneyText} from './currency-ui';
import {FACADE_CATEGORIES,FACADE_MODULES,facadeModule,type FacadeModule} from './facade-catalog';
import {encodeFacadeEdit,facadeAvailable,facadeContains,facadeOrder,facadeOwned,facadePlacementKey,planBaseWalls,planFacadeEdit,planFacadeReplacement,type FacadeEdit,type FacadePlacement,type FacadeState} from './facade-modules';
import {openStoreDetail,shopButton,shopNode,shopTile} from './storefront-ui';
import type {FacadePreview} from './tower-facade';
import './facade-ui.css';

type ShopState={facade?:FacadeState;balance:number;editable:boolean};
type EditState=Pick<ShopState,'facade'|'editable'>&{building:Building};
type Submit=(operation:Record<string,unknown>)=>Promise<Result>;
const size=(module:FacadeModule)=>`${module.width} × ${module.height}`;
const name=(p:FacadePlacement)=>facadeModule(p.id)!.name;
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

type Tool='pan'|'place'|'select';
type Span={first:Cell;last:Cell};
const cellEqual=(a:Cell|undefined,b:Cell|undefined)=>a?.x===b?.x&&a?.f===b?.f;
const within=(p:Cell,{first,last}:Span)=>p.x>=Math.min(first.x,last.x)&&p.x<=Math.max(first.x,last.x)
 &&p.f>=Math.min(first.f,last.f)&&p.f<=Math.max(first.f,last.f);
const isBaseWall=(module:FacadeModule|undefined)=>module?.category==='material'&&module.width===1&&module.height===1;
function facadeOperation(edit:FacadeEdit){
 const [from]=edit.remove,[to]=edit.place;
 if(edit.remove.length>1||edit.place.length>1)return encodeFacadeEdit(edit);
 if(from&&to&&from.id===to.id)return {action:'moveFacade',...to,fromX:from.x,fromF:from.f};
 if(from&&!to)return {action:'removeFacade',id:from.id,fromX:from.x,fromF:from.f};
 if(to&&!from)return {action:'placeFacade',...to};
 return encodeFacadeEdit(edit);
}
function replacementNotice(remove:readonly FacadePlacement[],extending:readonly FacadePlacement[]){
 const [first]=remove;
 if(!first)return '';
 const module=facadeModule(first.id)!;
 const count=remove.length===1?`Lepas ${module.name} (${size(module)})`:`Lepas ${remove.length} modul`;
 if(!extending.length)return count+' · Kembali ke Koleksi.';
 if(remove.length===1)return count+' · Melampaui area pilihan.';
 if(extending.length===1){
  const outside=facadeModule(extending[0].id)!;
  return `${count} · ${outside.name} (${size(outside)}) melampaui area pilihan.`;
 }
 return `${count} · ${extending.length} modul melampaui area pilihan.`;
}

export function mountFacadeEditor(state:()=>EditState,paint:()=>void,submit:Submit,openShop:()=>void,focusBuilding:()=>void,focusedFloor:()=>number){
 const $=<T extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id) as T;
 const root=$('facadePane'),actions=$('facadeActions'),picker=$<HTMLDialogElement>('facadePicker');
 const grid=$('facadePickerGrid'),empty=$('facadePickerEmpty'),category=$<HTMLSelectElement>('facadePickerCategory');
 const chooseButton=$<HTMLButtonElement>('facadeChoose'),tools=[...root.querySelectorAll<HTMLButtonElement>('[data-facade-tool]')];
 const installed=$<HTMLSelectElement>('facadeInstalled'),installedLabel=$('facadeInstalledLabel');
 const layers=$<HTMLSelectElement>('facadeLayer'),layerLabel=$('facadeLayerLabel');
 const move=$<HTMLButtonElement>('facadeMove'),remove=$<HTMLButtonElement>('facadeRemove');
 const confirm=$<HTMLButtonElement>('facadeConfirm'),cancel=$<HTMLButtonElement>('facadeCancel'),undo=$<HTMLButtonElement>('facadeUndo');
 const details=$<HTMLDetailsElement>('facadeBulk'),whole=$<HTMLButtonElement>('facadeWhole'),floor=$<HTMLButtonElement>('facadeFloor');
 const floors=$<HTMLSelectElement>('facadeFloorNumber'),replace=$<HTMLInputElement>('facadeReplace');
 const includeGlass=$<HTMLInputElement>('facadeIncludeGlass'),replacement=$('facadeReplacement');
 const selection=$('facadeSelection'),feedback=$('facadeFeedback'),art=$<HTMLImageElement>('facadeSelectionArt');
 const selectedGroup=new Map<string,FacadePlacement>();
 let active=false,pending=false,session=0,tool:Tool='pan',notice='',pickerStamp='',installedStamp='',floorStamp='';
 let chosen:FacadeModule|undefined,selected:Cell|undefined,hovered:Cell|undefined,inspected:FacadePlacement|undefined;
 let range:Span|undefined,drag:Span|undefined,dragStartedMove=false;
 let moving:{parts:FacadePlacement[];anchor:Cell}|undefined;
 let scope:'whole'|'floor'|undefined,undoEdit:FacadeEdit|undefined;
 let pendingEdit:FacadeEdit|undefined,previews:FacadePreview[]=[];
 category.append(new Option('Semua modul','all'),...Object.entries(FACADE_CATEGORIES).map(([id,label])=>new Option(label,id)));
 layers.append(new Option('Semua lapisan','all'),new Option('Dinding & kaca','0'),new Option('Lis','1'),
  new Option('Kanopi','2'),new Option('Lampu','3'),new Option('Balkon','4'));

 const placements=()=>state().facade?.placements??[];
 const order=(p:FacadePlacement)=>facadeOrder(facadeModule(p.id)!);
 const at=(cell:Cell)=>placements().filter(p=>facadeContains(p,facadeModule(p.id)!,cell)).sort((a,b)=>order(b)-order(a));
 const filterLayer=(p:FacadePlacement)=>layers.value==='all'||String(order(p))===layers.value;
 const currentFloor=()=>Number(floors.value);
 function inside(span:Span,p:FacadePlacement){
  const {width,height}=facadeModule(p.id)!;
  return p.x<=Math.max(span.first.x,span.last.x)&&p.x+width-1>=Math.min(span.first.x,span.last.x)
   &&p.f<=Math.max(span.first.f,span.last.f)&&p.f+height-1>=Math.min(span.first.f,span.last.f);
 }
 function syncPicker(){
  const current=state();
  const items=FACADE_MODULES.filter(module=>(category.value==='all'||module.category===category.value)&&facadeAvailable(current.facade,module)>0);
  const stamp=JSON.stringify([items.map(module=>[module.id,facadeAvailable(current.facade,module)]),current.editable]);
  if(stamp===pickerStamp)return;
  pickerStamp=stamp;
  grid.replaceChildren();
  empty.hidden=!!items.length;
  for(const module of items){
   const tile=shopTile({id:'facade-picker-'+module.id,name:module.name,art:module.asset,wide:module.width>1,
    price:`${size(module)} petak`,mark:module.category==='material'?'Pakai ulang':`${facadeAvailable(current.facade,module)} siap`,tone:'facade'});
   tile.trigger.removeAttribute('aria-haspopup');
   tile.trigger.disabled=!current.editable;
   tile.trigger.onclick=()=>{picker.close();choose(module);chooseButton.focus({preventScroll:true});};
   grid.append(tile.root);
  }
 }
 function resetDraft(){
  selected=hovered=undefined;inspected=undefined;range=drag=undefined;moving=undefined;scope=undefined;dragStartedMove=false;
  selectedGroup.clear();notice='';
 }
 function refresh(){
  if(!active)return;
  const current=state(),editable=current.editable&&!pending;
  const material=tool==='place'&&isBaseWall(chosen);
  const parts=placements();
  const present=new Set(parts.map(facadePlacementKey));
  for(const id of selectedGroup.keys())if(!present.has(id))selectedGroup.delete(id);
  if(picker.open)syncPicker();
  for(const button of tools){
   button.setAttribute('aria-pressed',String(button.dataset.facadeTool===tool));
   button.disabled=pending;
  }
  chooseButton.disabled=!editable;
  layerLabel.hidden=tool!=='select'||!!moving;
  layers.disabled=pending;
  details.hidden=!material;
  for(const control of [whole,floor,replace,includeGlass,floors])control.disabled=!editable;
  whole.setAttribute('aria-pressed',String(scope==='whole'));
  floor.setAttribute('aria-pressed',String(scope==='floor'));
  floors.hidden=scope!=='floor';
  const levels=[...new Set(current.building.cells.filter(c=>c.f>=0).map(c=>c.f))].sort((a,b)=>a-b);
  const level=currentFloor();
  if(levels.join(',')!==floorStamp){
   floorStamp=levels.join(',');
   floors.replaceChildren(...levels.map(f=>new Option(floorName(f),String(f))));
   if(levels.includes(level))floors.value=String(level);
  }
  floor.disabled=!editable||!levels.length;
  const choices=tool==='pan'&&selected&&!moving?at(selected):[];
  if(!choices.some(p=>inspected&&facadePlacementKey(p)===facadePlacementKey(inspected)))inspected=choices[0];
  const stamp=choices.map(facadePlacementKey).join(';');
  if(stamp!==installedStamp){
   installedStamp=stamp;
   installed.replaceChildren(...choices.map(p=>new Option(name(p),facadePlacementKey(p))));
  }
  if(inspected)installed.value=facadePlacementKey(inspected);
  installedLabel.hidden=choices.length<=1;
  installed.disabled=pending;
  const staged=tool==='select'?Array.from(selectedGroup.values()):inspected?[inspected]:[];
  move.hidden=remove.hidden=!staged.length||!!moving||!!drag;
  move.disabled=remove.disabled=!editable;
  undo.hidden=!undoEdit;
  undo.disabled=!editable;
  pendingEdit=undefined;
  previews=[];
  let summary='',warning='',label='Pasang',replacementText='';
  const cell=drag?.last??selected??hovered;
  const ghost=(p:FacadePlacement,valid:boolean):FacadePreview=>({cell:p,id:p.id,ghost:true,valid});
  const removals=(edit:FacadeEdit):FacadePreview[]=>edit.remove.map(p=>({cell:p,id:p.id,removing:true}));
  if(moving){
   previews=moving.parts.filter(p=>present.has(facadePlacementKey(p))).map(p=>({cell:p,id:p.id}));
   let problem='';
   if(cell&&!cellEqual(cell,moving.anchor)){
    const dx=cell.x-moving.anchor.x,df=cell.f-moving.anchor.f;
    const place=moving.parts.map(p=>({...p,x:p.x+dx,f:p.f+df}));
    const edit={remove:moving.parts,place};
    const check=planFacadeEdit(current.building,current.facade,edit);
    previews.push(...place.map(p=>ghost(p,check.ok)));
    if(check.ok&&(selected||drag))pendingEdit=edit;
    if(!check.ok)problem=check.reason;
   }
   summary=`Pindah ${moving.parts.length} modul · ${cell&&!cellEqual(cell,moving.anchor)?floorName(cell.f)+' / '+(cell.x+1):'pilih tujuan'}`;
   warning=problem;
   label=`Pindahkan ${moving.parts.length}`;
  }else if(tool==='place'&&chosen){
   const area=drag??range;
   if(material&&(area||scope)){
    const cells=current.building.cells.filter(c=>c.f>=0&&(area?within(c,area):scope==='whole'||c.f===currentFloor()));
    const plan=planBaseWalls(current.facade,chosen,cells,replace.checked,includeGlass.checked);
    const count=plan.edit.place.length;
    if(count&&facadeAvailable(current.facade,chosen))pendingEdit=plan.edit;
    previews=plan.edit.place.map(p=>ghost(p,!!pendingEdit));
    if(pendingEdit){previews.push(...removals(plan.edit));replacementText=replacementNotice(plan.edit.remove,plan.extending);}
    const info=[count+' siap',plan.protectedGlass&&plan.protectedGlass+' panel kaca tetap',plan.skipped&&plan.skipped+' dinding tetap'].filter(Boolean);
    summary=`${chosen.name} · ${info.join(' · ')}`;
    if(!count)warning='Tidak ada petak yang bisa dilapisi pada pilihan ini.';
    label=plan.edit.remove.length?`Ganti & pasang ${count}`:`Pasang ${count} petak`;
   }else{
    summary=chosen.name+(selected?` · ${floorName(selected.f)} / ${selected.x+1}`:
     material?' · Seret area atau ketuk petak':' · Ketuk petak tujuan');
    if(cell){
     const target={id:chosen.id,x:cell.x,f:cell.f};
     const {edit,unchanged,extending}=planFacadeReplacement(current.facade,target);
     if(unchanged){
      previews=[{cell,id:chosen.id}];
      if(selected)warning='Modul ini sudah terpasang di petak ini.';
     }else{
      const check=planFacadeEdit(current.building,current.facade,edit);
      previews=[ghost(target,check.ok)];
      if(check.ok)previews.push(...removals(edit));
      if(selected&&check.ok){
       pendingEdit=edit;
       replacementText=replacementNotice(edit.remove,extending);
       if(edit.remove.length)label='Ganti & pasang';
      }
      if(selected&&!check.ok)warning=check.reason;
     }
    }
   }
  }else if(tool==='select'){
   const area=drag?parts.filter(p=>filterLayer(p)&&inside(drag!,p)):[];
   const selected=new Map(selectedGroup);
   for(const p of area)selected.set(facadePlacementKey(p),p);
   previews=[...selected.values()].map(p=>({cell:p,id:p.id}));
   if(drag&&!cellEqual(drag.first,drag.last)){
    const {first,last}=drag;
    previews.unshift({cell:{x:Math.min(first.x,last.x),f:Math.min(first.f,last.f)},
     width:Math.abs(first.x-last.x)+1,height:Math.abs(first.f-last.f)+1});
   }
   summary=selected.size?`${selected.size} modul dipilih`:'Ketuk modul atau seret area';
  }else{
   summary=inspected?`${name(inspected)} · ${floorName(inspected.f)}`:
    tool==='place'?'Pilih modul dari Koleksi':levels.length?'Ketuk fasad untuk melihat modul':'Bangun struktur di atas tanah dahulu';
   if(inspected)previews=[{cell:inspected,id:inspected.id}];
  }
  const module=tool==='place'?chosen:inspected&&facadeModule(inspected.id);
  const asset=module?import.meta.env.BASE_URL+'assets/'+module.asset:'';
  art.hidden=!asset;
  if(asset&&art.getAttribute('src')!==asset)art.src=asset;
  if(selection.textContent!==summary)selection.textContent=summary;
  confirm.hidden=!pendingEdit&&!moving;
  confirm.disabled=!pendingEdit||!editable||!!drag;
  confirm.textContent=label;
  confirm.classList.toggle('is-replacement',!!replacementText);
  if(replacement.textContent!==replacementText)replacement.textContent=replacementText;
  replacement.hidden=!replacementText;
  cancel.hidden=!(selected||selectedGroup.size||moving||range||scope);
  cancel.disabled=pending;
  actions.hidden=[move,remove,confirm,cancel,undo].every(button=>button.hidden);
  const status=pending?'Menyimpan…':notice||warning;
  if(feedback.textContent!==status)feedback.textContent=status;
  feedback.hidden=!status;
 }
 function redraw(){refresh();paint();}
 function setTool(next:Tool){
  resetDraft();
  tool=next;
  details.open=false;
  redraw();
 }
 function choose(module:FacadeModule){
  if(!active||pending)return;
  chosen=module;
  replace.checked=false;
  includeGlass.checked=false;
  setTool('place');
 }
 async function commit(edit:FacadeEdit,text:string,reverting=false){
  if(pending||!state().editable)return;
  const validation=planFacadeEdit(state().building,state().facade,edit);
  if(!validation.ok){notice=validation.reason;redraw();return;}
  const trigger=document.activeElement;
  let saved=false;
  pending=true;const version=session;redraw();
  try{
   const result=await submit(facadeOperation(edit));
   if(!active||version!==session)return;
   saved=result.ok;
   if(result.ok){
    undoEdit=reverting?undefined:{remove:edit.place,place:edit.remove};
    resetDraft();
    details.open=false;
   }
   notice=result.ok?text:result.reason;
  }finally{
   pending=false;redraw();
   if(saved&&trigger instanceof HTMLElement&&(root.contains(trigger)||actions.contains(trigger))){
    (undoEdit?undo:tools.find(button=>button.dataset.facadeTool===tool))?.focus({preventScroll:true});
   }
  }
 }
 function startMove(parts:FacadePlacement[],anchor:Cell){
  moving={parts,anchor};
  selected=hovered=undefined;notice='';
 }
 function setScope(next:'whole'|'floor'){
  scope=next;
  if(next==='floor'){
   const level=selected?.f??focusedFloor();
   const available=Array.from(floors.options,option=>Number(option.value));
   if(available.length)floors.value=String(available.reduce((a,b)=>Math.abs(b-level)<Math.abs(a-level)?b:a));
  }
  range=undefined;drag=undefined;notice='';
  redraw();
 }
 function openPicker(){syncPicker();picker.showModal();}
 for(const button of tools)button.onclick=()=>{
  const next=button.dataset.facadeTool as Tool;
  if(tool!==next)setTool(next);
  if(next==='place'&&!chosen)openPicker();
 };
 chooseButton.onclick=openPicker;
 category.onchange=syncPicker;
 $('facadePickerClose').onclick=()=>picker.close();
 $('facadePickerShop').onclick=()=>{picker.close();openShop();};
 $('facadeFocus').onclick=focusBuilding;
 installed.onchange=()=>{inspected=at(selected!).find(p=>facadePlacementKey(p)===installed.value);redraw();};
 layers.onchange=()=>{selectedGroup.clear();notice='';redraw();};
 whole.onclick=()=>setScope('whole');
 floor.onclick=()=>setScope('floor');
 floors.onchange=replace.onchange=includeGlass.onchange=()=>{notice='';redraw();};
 move.onclick=()=>{
  const parts=tool==='select'?[...selectedGroup.values()]:inspected?[inspected]:[];
  if(!parts.length)return;
  startMove(parts,{x:Math.min(...parts.map(p=>p.x)),f:Math.min(...parts.map(p=>p.f))});
  redraw();
 };
 remove.onclick=()=>{
  const parts=tool==='select'?[...selectedGroup.values()]:inspected?[inspected]:[];
  if(parts.length)void commit({remove:parts,place:[]},`${parts.length} modul dilepas.`);
 };
 confirm.onclick=()=>{
  const edit=pendingEdit;
  if(!edit)return;
  const result=moving?`${edit.place.length} modul dipindahkan.`:`${edit.place.length} modul terpasang.`;
  void commit(edit,!moving&&edit.remove.length?`${result} ${edit.remove.length} modul kembali ke Koleksi.`:result);
 };
 cancel.onclick=()=>{resetDraft();redraw();};
 undo.onclick=()=>{if(undoEdit)void commit(undoEdit,'Perubahan terakhir diurungkan.',true);};
 return {
  begin(){active=true;session++;root.hidden=false;chosen=undefined;undoEdit=undefined;setTool('pan');},
  end(){active=false;root.hidden=actions.hidden=true;resetDraft();previews=[];if(picker.open)picker.close();},
  choose,refresh,
  tap(cell:Cell){
   if(!active||pending)return;
   notice='';hovered=undefined;
   if(moving)selected=cell;
   else if(tool==='place'){selected=cell;scope=undefined;range=undefined;}
   else if(tool==='select'){
    const hits=at(cell).filter(filterLayer);
    const remove=hits.every(p=>selectedGroup.has(facadePlacementKey(p)));
    for(const p of hits){
     const id=facadePlacementKey(p);
     if(remove)selectedGroup.delete(id);else selectedGroup.set(id,p);
    }
   }else{
    inspected=undefined;
    selected=cell;
   }
   redraw();
  },
  dragStart(cell:Cell){
   if(!active||pending||!state().editable)return false;
   if(tool==='select'||tool==='place'&&isBaseWall(chosen)||!!moving){
    drag={first:cell,last:cell};
    dragStartedMove=false;
    return true;
   }
   return false;
  },
  dragMove(cell:Cell){
   if(!drag||cellEqual(drag.last,cell))return;
   if(cellEqual(drag.first,drag.last)&&!moving&&tool==='select'
     &&at(drag.first).some(p=>selectedGroup.has(facadePlacementKey(p)))){
    startMove([...selectedGroup.values()],drag.first);
    dragStartedMove=true;
   }
   drag.last=cell;
   notice='';
   redraw();
  },
  dragEnd(cell:Cell){
   if(!drag)return;
   const first=drag.first;
   this.dragMove(cell);
   const span=drag,startedMoving=dragStartedMove;
   drag=undefined;
   dragStartedMove=false;
   if(cellEqual(first,cell)){
    if(startedMoving){moving=undefined;redraw();}
    else this.tap(cell);
    return;
   }
   if(moving)selected=cell;
   else if(tool==='select'){
    for(const p of placements())if(filterLayer(p)&&inside(span,p))selectedGroup.set(facadePlacementKey(p),p);
   }else if(tool==='place'){
    range=span;selected=cell;scope=undefined;
   }
   redraw();
  },
  dragCancel(){
   if(!drag)return;
   drag=undefined;
   if(dragStartedMove)moving=undefined;
   dragStartedMove=false;
   redraw();
  },
  hover(cell?:Cell){
   if(!active||cellEqual(cell,hovered))return;
   hovered=cell;
   if(!selected&&!range&&!scope&&(tool==='place'||moving))redraw();
  },
  preview:()=>previews,
 };
}
