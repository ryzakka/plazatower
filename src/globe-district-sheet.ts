import './globe-district-sheet.css';

export const DISTRICT_SHEET_MEDIA='(max-width:700px), (orientation:landscape) and (pointer:coarse) and (max-height:520px)';
export type DistrictSheetState='closed'|'peek'|'expanded';

interface DistrictSheetOptions {
 media:MediaQueryList;
 model:{state:DistrictSheetState};
 layout:HTMLElement;
 panel:HTMLElement;
 grip:HTMLButtonElement;
 close:HTMLButtonElement;
 onLayout:(mobile:boolean)=>void;
 onClose:()=>void;
 onRelease:()=>void;
}

export function mountDistrictSheet({media,model,layout,panel,grip,close,onLayout,onClose,onRelease}:DistrictSheetOptions){
 let pointer:{id:number;y:number}|undefined;
 let skipClick=false,releaseTimer:number|undefined;

 function update(){
  const expanded=model.state==='expanded';
  layout.dataset.districtSheet=model.state;
  panel.inert=media.matches&&model.state==='closed';
  grip.setAttribute('aria-expanded',String(expanded));
  grip.setAttribute('aria-label',expanded?'Ringkaskan rincian distrik':'Perluas rincian distrik');
 }
 function set(state:DistrictSheetState){
  if(state===model.state)return;
  model.state=state;
  if(state==='closed'&&media.matches)onClose();
  update();
 }
 function syncLayout(){
  onLayout(media.matches);
  update();
 }
 function keydown(event:KeyboardEvent){
  if(event.key!=='Escape'||!media.matches||model.state==='closed'||document.querySelector('dialog[open]'))return;
  event.preventDefault();
  set('closed');
 }
 function release(event:PointerEvent){
  if(pointer?.id!==event.pointerId)return;
  const dy=event.clientY-pointer.y;
  pointer=undefined;
  if(event.type==='pointerup'&&Math.abs(dy)>12){
   skipClick=true;
   if(dy < -28)set('expanded');
   if(dy > 28)set(model.state==='expanded'?'peek':'closed');
  }
  window.clearTimeout(releaseTimer);
  releaseTimer=window.setTimeout(()=>{skipClick=false;onRelease();},0);
 }
 grip.onpointerdown=event=>{
  if(!media.matches||!event.isPrimary||event.button!==0)return;
  pointer={id:event.pointerId,y:event.clientY};
  skipClick=false;
  grip.setPointerCapture(event.pointerId);
 };
 grip.onpointerup=grip.onpointercancel=grip.onlostpointercapture=release;
 grip.onclick=()=>{if(!skipClick)set(model.state==='expanded'?'peek':'expanded');};
 close.onclick=()=>set('closed');
 layout.addEventListener('keydown',keydown);
 media.addEventListener('change',syncLayout);
 syncLayout();
 return {
  open(){if(model.state==='closed')set('peek');},
  expand(){set('expanded');},
  close(){set('closed');},
  interacting:()=>pointer!==undefined,
  stop(){
   window.clearTimeout(releaseTimer);
   layout.removeEventListener('keydown',keydown);
   media.removeEventListener('change',syncLayout);
  },
 };
}
