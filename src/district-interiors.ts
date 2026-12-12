import type {RoomType} from './catalog';
import {roomProfile} from './room-profile';

export const ARUNIKA_INTERIOR_ASSET='exterior/district/arunika-interiors.webp';
const width=320,height=144;
const panels={
 office:[0,0],shop:[1,0],home:[0,1],cafe:[1,1],lobby:[0,2],utility:[1,2],
} as const;

function interiorPanel(type:RoomType){
 switch(type.kind){
  case 'entry':case 'relaxation':return panels.lobby;
  case 'housing':return panels.home;
  case 'utility':return panels.utility;
  case 'business':{
   const profile=roomProfile(type);
   if(profile.office||profile.group==='services'||profile.group==='health')return panels.office;
   if(profile.group==='food')return panels.cafe;
   return panels.shop;
  }
 }
}

export function paintIllustratedInterior(ctx:CanvasRenderingContext2D,atlas:HTMLImageElement|undefined,type:RoomType,
 x:number,y:number,w:number,h:number){
 if(!atlas)return false;
 const panel=interiorPanel(type);
 if(!panel)return false;
 const cropWidth=Math.min(width,height*w/h);
 const x0=panel[0]*width+(width-cropWidth)/2,y0=panel[1]*height;
 ctx.drawImage(atlas,x0,y0,cropWidth,height,Math.round(x),Math.round(y),Math.max(1,Math.round(w)),Math.max(1,Math.round(h)));
 return true;
}
