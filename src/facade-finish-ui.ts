import type {Result} from './building';
import {roomType} from './catalog';
import {loadArunikaFacade,loadArunikaInteriors,paintDistrictFacade,type FacadeRoom} from './district-facade';
import {DEFAULT_FACADE_FINISH,FACADE_FINISHES,readFacadeFinish,type FacadeFinish} from './facade-finish';

const sampleCells=[0,1,2].flatMap(f=>[0,1,2,3].map(x=>({x,f})));
const sampleRooms:FacadeRoom[]=[
 {x:0,f:0,type:'entry',active:true},
 {x:2,f:0,type:'restaurant',active:true},
 {x:0,f:1,type:'home2',active:true,occupants:1},
 {x:2,f:1,type:'home2_tradisional',active:true,occupants:1},
 {x:0,f:2,type:'home3',active:true,occupants:1},
];

export function mountFacadeFinish(
 state:()=>{available:boolean;editable:boolean;finish?:FacadeFinish},
 submit:(operation:Record<string,unknown>)=>Promise<Result>,
 asset:(path:string)=>string,
){
 const $=<T extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id) as T;
 const open=$<HTMLButtonElement>('facadeFinishOpen'),close=$<HTMLButtonElement>('facadeFinishClose');
 const dialog=$<HTMLDialogElement>('facadeFinishDialog'),canvas=$<HTMLCanvasElement>('facadeFinishPreview');
 const caption=$('facadeFinishCaption'),status=$('facadeFinishStatus'),save=$<HTMLButtonElement>('facadeFinishSave');
 const selects={
  wall:$<HTMLSelectElement>('facadeFinishWall'),
  frame:$<HTMLSelectElement>('facadeFinishFrame'),
  roof:$<HTMLSelectElement>('facadeFinishRoof'),
 };
 const parts=['wall','frame','roof'] as const;
 let pending=false,image:HTMLImageElement|null=null;
 let loadInteriors:Promise<FacadeRoom[]>|undefined;
 let interiors=sampleRooms;
 let illustrations:HTMLImageElement|undefined;
 for(const part of parts){
  selects[part].append(...Object.entries(FACADE_FINISHES[part]).map(([id,label])=>new Option(label,id)));
  selects[part].onchange=()=>{status.textContent='';paint();refresh();};
 }
 const draft=()=>readFacadeFinish({wall:selects.wall.value,frame:selects.frame.value,roof:selects.roof.value});
 function paint(){
  if(!image||!dialog.open)return;
  const ctx=canvas.getContext('2d');
  if(!ctx)return;
  ctx.clearRect(0,0,canvas.width,canvas.height);
  ctx.imageSmoothingEnabled=false;
  paintDistrictFacade(ctx,null,image,sampleCells,interiors,34,16,149,draft(),{illustrations});
 }
 function refresh(){
  const {available,editable,finish}=state();
  open.hidden=!available;
  open.disabled=!editable||pending;
  if(!dialog.open)return;
  if(!available){dialog.close();return;}
  for(const part of parts)selects[part].disabled=!editable||pending;
  const current=draft();
  const saved=readFacadeFinish(finish)??DEFAULT_FACADE_FINISH;
  save.disabled=!editable||pending||!current||parts.every(part=>current[part]===saved[part]);
 }
 open.onclick=()=>{
  const {available,editable,finish}=state();
  if(!available||!editable||pending)return;
  const saved=readFacadeFinish(finish)??DEFAULT_FACADE_FINISH;
  for(const part of parts)selects[part].value=saved[part];
  status.textContent='';
  dialog.showModal();
  refresh();
  loadInteriors??=Promise.all(sampleRooms.map(async room=>{
   const type=roomType(room.type);
   if(!type)return room;
   const interior=new Image();
   interior.src=asset(type.asset);
   try{await interior.decode();return {...room,interior};}
   catch{return room;}
  }));
  void Promise.all([loadArunikaFacade(asset),loadInteriors,loadArunikaInteriors(asset)]).then(([atlas,rooms,art])=>{
   image=atlas;
   interiors=rooms;
   illustrations=art??undefined;
   if(atlas)paint();
   else caption.textContent='Pratinjau gagal dimuat.';
  });
 };
 close.onclick=()=>dialog.close();
 save.onclick=async()=>{
  const finish=draft();
  if(save.disabled||!finish)return;
  pending=true;
  status.textContent='Menyimpan…';
  refresh();
  try{
   const result=await submit({action:'setFacadeFinish',finish});
   status.textContent=result.ok?'Warna fasad tersimpan.':result.reason;
  }finally{
   pending=false;
   refresh();
  }
 };
 return refresh;
}
