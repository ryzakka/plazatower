import {billboardModel,BILLBOARD_MODELS,brandBanner,DEFAULT_EXTERIOR,EXTERIOR_COLLECTIONS,EXTERIOR_SLOTS,fitsExteriorSlot,type BillboardModel,type ExteriorCollection,type ExteriorSettings,type ExteriorSlot} from './exterior-catalog';
import {licensedStore} from './specialty-stores';
import './exterior-editor.css';

type EditingState={saved?:ExteriorSettings;brands:readonly string[];editable:boolean};
const asset=(path:string)=>import.meta.env.BASE_URL+'assets/'+path;
function preview(model:BillboardModel,className:string,banner?:string){
 const tile=document.createElement('span');
 tile.className=className;
 const image=(path:string)=>{
  const img=document.createElement('img');
  img.src=asset(path);img.alt='';img.loading='lazy';img.decoding='async';
  return img;
 };
 const board=document.createElement('span');
 board.className='exterior-preview-board';
 board.style.aspectRatio=model.width+'/'+model.height;
 board.append(image(model.blank));
 if(banner){
  const paper=image(banner);
  paper.className='exterior-preview-paper';
  Object.assign(paper.style,{left:100*model.x/model.width+'%',top:100*model.y/model.height+'%',width:25600/model.width+'%',height:51200/model.height+'%'});
  board.append(paper,image(model.frame));
 }
 tile.append(board);
 return tile;
}

export function mountExteriorEditor(root:HTMLElement,dialog:HTMLDialogElement,state:()=>EditingState,draw:(focus:boolean)=>void,save:(value:ExteriorSettings|null)=>Promise<boolean>){
 const $=<T extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id) as T;
 const choice=$<HTMLButtonElement>('exteriorModel');
 const art=$('exteriorCurrentArt'),name=$('exteriorCurrentName');
 const banners=$('exteriorBrands'),positions=$('exteriorPositions');
 const confirm=$<HTMLButtonElement>('exteriorSave'),restore=$<HTMLButtonElement>('exteriorReset');
 const status=$('exteriorFeedback');
 const grid=$('exteriorPickerGrid');
 const tabs=[...dialog.querySelectorAll<HTMLButtonElement>('[data-exterior-collection]')];
 let draft:ExteriorSettings|undefined,collection:ExteriorCollection='minimal',pending=false;
 let last='',pickerSignature='',notice='';
 const equal=(a?:ExteriorSettings,b?:ExteriorSettings)=>a?.model===b?.model&&a?.slot===b?.slot;

 function renderPicker(){
  if(!draft)return;
  for(const tab of tabs)tab.setAttribute('aria-pressed',String(tab.dataset.exteriorCollection===collection));
  const banner=state().brands.map(brandBanner).find(Boolean);
  const key=JSON.stringify([collection,draft.model,banner]);
  if(key===pickerSignature)return;
  pickerSignature=key;
  grid.replaceChildren();
  for(const model of BILLBOARD_MODELS.filter(model=>model.collection===collection)){
   const button=document.createElement('button');
   button.type='button';
   button.dataset.exteriorModel=model.id;
   button.setAttribute('aria-pressed',String(model.id===draft.model));
   const title=document.createElement('strong');
   title.textContent=model.name;
   const type=document.createElement('small');
   type.textContent=model.mounted?'Fasad':'Trotoar';
   button.append(preview(model,'exterior-tile-art',banner),title,type);
   button.onclick=()=>{
    if(!draft||pending)return;
    const right=draft.slot==='right'||draft.slot==='facadeRight';
    const slot=fitsExteriorSlot(model,draft.slot)?draft.slot
     :model.mounted?(right?'facadeRight':'facadeLeft'):(right?'right':'transit');
    draft={model:model.id,slot};
    notice='';
    dialog.close();
    render();
    draw(true);
    choice.focus();
   };
   grid.append(button);
  }
 }
 function render(){
  if(!draft||root.hidden)return;
  const next=state();
  const key=JSON.stringify([draft,next,pending,notice]);
  if(key===last)return;
  last=key;
  const model=billboardModel(draft.model)!;
  const poster=next.brands.map(brandBanner).find(Boolean);
  art.replaceChildren(preview(model,'exterior-current-art',poster));
  name.textContent=model.name;
  const active=next.brands.flatMap(id=>licensedStore(id)?.brand??[]);
  banners.textContent=active.length?active.join(' · '):'Papan kosong. Banner muncul saat kontrak jenama aktif.';
  for(const button of positions.querySelectorAll<HTMLButtonElement>('[data-exterior-slot]')){
   const slot=button.dataset.exteriorSlot as ExteriorSlot;
   button.hidden=!fitsExteriorSlot(model,slot);
   button.disabled=pending||!next.editable;
   button.setAttribute('aria-pressed',String(draft.slot===slot));
  }
  choice.disabled=pending||!next.editable;
  confirm.disabled=pending||!next.editable||!!next.saved&&equal(next.saved,draft);
  confirm.textContent=pending?'Menyimpan…':next.saved?'Simpan perubahan':'Pasang papan';
  restore.hidden=!next.saved;
  restore.disabled=pending||!next.editable;
  status.textContent=notice;
  status.hidden=!notice;
  if(dialog.open)renderPicker();
 }
 async function commit(value:ExteriorSettings|null){
  if(pending||!draft||!state().editable)return;
  pending=true;
  notice='';
  render();
  try{
   if(await save(value)){
    if(!draft)return;
    if(!value)draft={...DEFAULT_EXTERIOR};
    notice=value?'Papan tersimpan.':'Papan kembali mengikuti kontrak otomatis.';
    draw(false);
   }else notice='Perubahan belum tersimpan. Coba lagi.';
  }finally{
   pending=false;
   render();
  }
 }
 function selectSlot(slot:ExteriorSlot,focus=false){
  if(!draft||pending||!state().editable||!fitsExteriorSlot(billboardModel(draft.model)!,slot))return;
  draft={...draft,slot};
  notice='';
  render();
  draw(focus);
 }
 for(const [slot,label] of Object.entries(EXTERIOR_SLOTS) as [ExteriorSlot,string][]){
  const button=document.createElement('button');
  button.textContent=label;
  button.type='button';
  button.dataset.exteriorSlot=slot;
  button.onclick=()=>selectSlot(slot,true);
  positions.append(button);
 }
 choice.onclick=()=>{
  if(!draft)return;
  collection=billboardModel(draft.model)!.collection;
  renderPicker();
  grid.scrollTop=0;
  dialog.showModal();
 };
 for(const tab of tabs)tab.onclick=()=>{
  collection=tab.dataset.exteriorCollection as ExteriorCollection;
  renderPicker();
  grid.scrollTop=0;
 };
 $('exteriorPickerClose').onclick=()=>dialog.close();
 $('exteriorFocus').onclick=()=>draw(true);
 confirm.onclick=()=>void commit(draft??null);
 restore.onclick=()=>void commit(null);
 return {
  begin(){
   draft={...(state().saved??DEFAULT_EXTERIOR)};
   notice='';
   last='';
   render();
  },
  end(){
   draft=undefined;
   if(dialog.open)dialog.close();
  },
  refresh:render,
  selectSlot,
  preview:()=>draft,
 };
}
