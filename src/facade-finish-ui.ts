import './facade-ui.css';
import type {Building,Result} from './building';
import {roomType} from './catalog';
import {ARUNIKA_ROOF_CLEARANCE,ARUNIKA_ROOF_OVERHANG,ARUNIKA_SIDE_DEPTH,loadArunikaFacade,loadArunikaInteriors,loadArunikaMaterials,loadArunikaRoofMaterials,
 paintDistrictFacade,type FacadeRoom} from './district-facade';
import {facadeFinishOptions,FACADE_FINISHES,readFacadeFinish,type FacadePackage} from './facade-finish';
import {mountFacadeLayout} from './facade-layout-ui';

export function mountFacadeFinish(
 state:()=>{available:boolean;editable:boolean;facade?:FacadePackage;building:Building},
 submit:(operation:Record<string,unknown>)=>Promise<Result>,
 asset:(path:string)=>string,
){
 const $=<T extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id) as T;
 const open=$<HTMLButtonElement>('facadeFinishOpen'),close=$<HTMLButtonElement>('facadeFinishClose');
 const dialog=$<HTMLDialogElement>('facadeFinishDialog'),canvas=$<HTMLCanvasElement>('facadeFinishPreview');
 const caption=$('facadeFinishCaption'),status=$('facadeFinishStatus'),save=$<HTMLButtonElement>('facadeFinishSave');
 const styleTab=$<HTMLButtonElement>('facadeStyleTab'),layoutTab=$<HTMLButtonElement>('facadeLayoutTab');
 const styleControls=$('facadeStyleControls'),layoutControls=$('facadeLayoutControls');
 const selects={
  wall:$<HTMLSelectElement>('facadeFinishWall'),
  frame:$<HTMLSelectElement>('facadeFinishFrame'),
  roof:$<HTMLSelectElement>('facadeFinishRoof'),
  roofModel:$<HTMLSelectElement>('facadeFinishRoofModel'),
  roofMaterial:$<HTMLSelectElement>('facadeFinishRoofMaterial'),
  roofEaves:$<HTMLSelectElement>('facadeFinishRoofEaves'),
  wallMaterial:$<HTMLSelectElement>('facadeFinishWallMaterial'),
  detail:$<HTMLSelectElement>('facadeFinishDetail'),
 };
 const parts=Object.keys(selects) as (keyof typeof selects)[];
 let pending=false,image:HTMLImageElement|null=null,loadId=0;
 let interiors:FacadeRoom[]=[];
 let illustrations:HTMLImageElement|undefined,materials:HTMLImageElement|undefined,roofMaterials:HTMLImageElement|undefined;
 const artCache=new Map<string,Promise<HTMLImageElement|undefined>>();
 const editor=mountFacadeLayout(()=>state().building,()=>state().editable&&!pending,()=>{
  status.textContent='';
  paint();
  refresh();
 });
 for(const part of parts){
  selects[part].append(...Object.entries(FACADE_FINISHES[part]).map(([id,label])=>new Option(label,id)));
  selects[part].onchange=()=>{status.textContent='';paint();refresh();};
 }
 const draft=()=>readFacadeFinish(Object.fromEntries(parts.map(part=>[part,selects[part].value])));
 const layoutSignature=(value:FacadePackage['layout'])=>JSON.stringify(value??[]);

 function paint(){
  if(!image||!dialog.open)return;
  const ctx=canvas.getContext('2d');
  if(!ctx)return;
  const cells=state().building.cells.filter(cell=>cell.f>=0);
  if(!cells.length){
   ctx.clearRect(0,0,canvas.width,canvas.height);
   caption.textContent='Bangun struktur untuk melihat fasad gedung.';
   return;
  }
  const first=Math.min(...cells.map(cell=>cell.x)),last=Math.max(...cells.map(cell=>cell.x));
  const floors=1+Math.max(...cells.map(cell=>cell.f)),span=last-first+1;
  const block=Math.min(43,Math.floor(440/(span+1)),Math.floor(245/(floors+ARUNIKA_ROOF_CLEARANCE)));
  const border=Math.max(3,Math.ceil(block*(ARUNIKA_SIDE_DEPTH+ARUNIKA_ROOF_OVERHANG)));
  const ground=Math.ceil(block*(floors+ARUNIKA_ROOF_CLEARANCE));
  canvas.width=span*block+2*border;
  canvas.height=ground+border;
  ctx.imageSmoothingEnabled=false;
  caption.textContent='Pratinjau gedung di peta Distrik';
  paintDistrictFacade(ctx,null,image,cells,interiors,block,border-first*block,ground,draft(),{
   illustrations,materials,roofMaterials,layout:editor.value(),
  });
 }

 function refresh(){
  const {available,editable,facade}=state();
  open.hidden=!available;
  open.disabled=!editable||pending;
  if(!dialog.open)return;
  if(!available){dialog.close();return;}
  for(const part of parts)selects[part].disabled=!editable||pending;
  const current=draft(),choices=facadeFinishOptions(current),saved=facadeFinishOptions(facade?.finish);
  save.disabled=!editable||pending||!current||(
   parts.every(part=>choices[part]===saved[part])&&layoutSignature(editor.value())===layoutSignature(facade?.layout)
  );
 }

 function tab(layout:boolean){
  styleTab.setAttribute('aria-pressed',String(!layout));
  layoutTab.setAttribute('aria-pressed',String(layout));
  styleControls.hidden=layout;
  layoutControls.hidden=!layout;
  if(layout)editor.refresh();
 }
 styleTab.onclick=()=>tab(false);
 layoutTab.onclick=()=>tab(true);

 function loadInterior(path:string){
  let loaded=artCache.get(path);
  if(!loaded){
   const interior=new Image();
   interior.src=asset(path);
   loaded=interior.decode().then(()=>interior,()=>undefined);
   artCache.set(path,loaded);
  }
  return loaded;
 }

 open.onclick=()=>{
  const {available,editable,facade,building}=state();
  if(!available||!editable||pending)return;
  const saved=facadeFinishOptions(facade?.finish);
  for(const part of parts)selects[part].value=saved[part];
  status.textContent='';
  editor.reset(facade?.layout);
  tab(false);
  dialog.showModal();
  refresh();
  const id=++loadId;
  interiors=building.rooms.map(room=>({...room,active:true}));
  paint();
  const loadRooms=Promise.all(interiors.map(async room=>{
   const type=roomType(room.type);
   const interior=type?await loadInterior(type.asset):undefined;
   return {...room,interior};
  }));
  void Promise.all([loadArunikaFacade(asset),loadRooms,loadArunikaInteriors(asset),loadArunikaMaterials(asset),loadArunikaRoofMaterials(asset)])
   .then(([atlas,rooms,art,surfaces,roofSurfaces])=>{
    if(id!==loadId)return;
    image=atlas;
    interiors=rooms;
    illustrations=art??undefined;
    materials=surfaces??undefined;
    roofMaterials=roofSurfaces??undefined;
    if(atlas)paint();
    else caption.textContent='Pratinjau gagal dimuat.';
   });
 };
 close.onclick=()=>dialog.close();
 save.onclick=async()=>{
  const finish=draft();
  if(save.disabled||!finish)return;
  const layout=editor.value();
  pending=true;
  status.textContent='Menyimpan…';
  editor.refresh();
  refresh();
  try{
   const result=await submit({action:'setFacadeFinish',finish,layout});
   const submitted=facadeFinishOptions(finish),saved=state().facade;
   const savedStyle=facadeFinishOptions(saved?.finish);
   const complete=parts.every(part=>submitted[part]===savedStyle[part])&&layoutSignature(layout)===layoutSignature(saved?.layout);
   status.textContent=!result.ok?result.reason:complete
    ?'Fasad tersimpan.':'Sebagian pilihan fasad belum tersimpan. Coba lagi setelah server diperbarui.';
  }finally{
   pending=false;
   editor.refresh();
   refresh();
  }
 };
 return refresh;
}
