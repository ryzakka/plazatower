export function initBuildResize(panel:HTMLElement,handle:HTMLButtonElement){
 const size='--build-sheet-size';
 let drag:{id:number;y:number;height:number;moved:boolean}|undefined;
 let skipClick=false;
 const resize=(height:number)=>panel.style.setProperty(size,`${Math.max(145,height)}px`);
 handle.onpointerdown=e=>{
  if(!e.isPrimary||e.button!==0)return;
  skipClick=false;
  drag={id:e.pointerId,y:e.clientY,height:panel.getBoundingClientRect().height,moved:false};
  handle.setPointerCapture(e.pointerId);
 };
 handle.onpointermove=e=>{
  if(!drag||e.pointerId!==drag.id)return;
  const distance=drag.y-e.clientY;
  if(!drag.moved&&Math.abs(distance)<5)return;
  drag.moved=true;
  resize(drag.height+distance);
 };
 handle.onlostpointercapture=e=>{
  if(!drag||drag.id!==e.pointerId)return;
  skipClick=drag.moved;
  drag=undefined;
 };
 handle.onclick=e=>{
  if(e.detail&&skipClick)return;
  if(panel.style.getPropertyValue(size))panel.style.removeProperty(size);
  else panel.style.setProperty(size,'var(--build-height-max)');
 };
 handle.onkeydown=e=>{
  if(e.key==='Home')panel.style.removeProperty(size);
  else if(e.key==='End')panel.style.setProperty(size,'var(--build-height-max)');
  else if(e.key==='ArrowUp'||e.key==='ArrowDown')resize(panel.getBoundingClientRect().height+(e.key==='ArrowUp'?48:-48));
  else return;
  e.preventDefault();
 };
}
